import type { Intake, Proposal } from './intake.js';
import { scalarDisagreements, type ClaimCheck } from './reconciliation.js';

type Item = Intake['entities'][number];
type Statement = Intake['claims'][number];
export type Suggestion = Item | Statement;
type GroupKind = 'service' | 'system' | 'role' | 'dependencies';
type Group = { kind: GroupKind; rows: Suggestion[] };

const normal = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');
const words = (text: string) =>
  ' ' +
  normal(text)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim() +
  ' ';

// Bulk review needs a standalone statement. Splitting a passage into sentences
// can hide a question mark or the qualification immediately before or after it.
function directLink(source: string, quote: string, service: string, system: string) {
  const text = normal(quote).replace(/\.$/, '');
  if (normal(source).replace(/\.$/, '') !== text) return false;
  const start = normal(service);
  const end = normal(system);
  if (!text.startsWith(start + ' ') || !text.endsWith(' ' + end)) return false;
  return /^(depends? on|rel(?:y|ies) on|runs? on|(?:is|are) hosted on) (the )?$/.test(
    text.slice(start.length + 1, -end.length),
  );
}

// A label in a quotation is a reason to show names together, not proof of a duty.
export function reviewQueue(draft: Intake, saved: Intake, checks: ClaimCheck[]) {
  const pages = new Map<string, Group>();
  const separate: Suggestion[] = [];
  const reviewingItems = draft.entities.some((item) => item.review === 'pending');
  const documents = new Map(
    saved.sources.filter((s) => s.kind !== 'setup' && s.format !== 'guided').map((s) => [s.id, s]),
  );
  const names = new Set<string>();
  const duplicate = new Set<string>();
  for (const item of draft.entities) {
    const key = words(item.name);
    if (names.has(key)) duplicate.add(key);
    names.add(key);
  }
  function documented(item: Item) {
    const before = saved.entities.find((other) => other.id === item.id);
    const label = words(item.name);
    return (
      before &&
      before.name === item.name &&
      before.kind === item.kind &&
      JSON.stringify(before.evidence) === JSON.stringify(item.evidence) &&
      label.trim() &&
      !duplicate.has(label) &&
      item.evidence.every((ref) => documents.has(ref.sourceId)) &&
      item.evidence.some(
        (ref) =>
          normal(ref.excerpt).includes(normal(item.name)) && words(ref.excerpt).includes(label),
      )
    );
  }
  function together(row: Suggestion): GroupKind | undefined {
    if ('name' in row) {
      if (
        (row.kind === 'service' || row.kind === 'system' || row.kind === 'role') &&
        documented(row) &&
        saved.entities.some((item) => item.id === row.id && item.review === 'pending')
      )
        return row.kind;
      return;
    }
    // Only a simple service dependency can share a decision. Free text, support,
    // permissions, recovery conditions and every non-fact need their own decision.
    if (
      row.predicate !== 'depends-on' ||
      row.status !== 'fact' ||
      checks.some((check) => check.claimId === row.id) ||
      JSON.stringify(row) !== JSON.stringify(saved.claims.find((c) => c.id === row.id)) ||
      draft.claims.some(
        (c) => c.id !== row.id && c.subjectId === row.subjectId && c.predicate === row.predicate,
      )
    )
      return;
    const service = draft.entities.find((item) => item.id === row.subjectId);
    const system = draft.entities.find((item) => item.id === row.objectId);
    if (
      service?.kind !== 'service' ||
      system?.kind !== 'system' ||
      service.review !== 'accepted' ||
      system.review !== 'accepted' ||
      !documented(service) ||
      !documented(system)
    )
      return;
    const quote = row.evidence[0];
    if (!quote || row.evidence.length !== 1) return;
    const unit = documents
      .get(quote.sourceId)
      ?.units.find((unit) => unit.locator === quote.locator);
    if (
      unit &&
      directLink(unit.text, quote.excerpt, service.name, system.name) &&
      !/[!?]|\b(no|not|never|unless|may|might|could|would|should|must|if|except|cannot|unknown|unclear|uncertain|unconfirmed|possibl\w*|assum\w*|approv\w*|authori[sz]\w*|authority|permission|recover\w*|restor\w*|backups?)\b/i.test(
        quote.excerpt + ' ' + row.explanation,
      )
    )
      return 'dependencies';
  }

  // Keep the saved boundaries even when an item changes type or is left out.
  // Never pull an unseen name from the next group into the current decision.
  const positions = new Map<string, number>();
  const pageFor = new Map<string, number>();
  for (const row of reviewingItems ? saved.entities : saved.claims) {
    const category = 'name' in row ? row.kind : row.predicate;
    const position = positions.get(category) ?? 0;
    positions.set(category, position + 1);
    pageFor.set(row.id, Math.floor(position / 6));
  }
  for (const row of reviewingItems ? draft.entities : draft.claims) {
    if (row.review !== 'pending') continue;
    const kind = together(row);
    if (!kind) {
      separate.push(row);
      continue;
    }
    const key = kind + ':' + pageFor.get(row.id);
    const group = pages.get(key);
    if (group) group.rows.push(row);
    else pages.set(key, { kind, rows: [row] });
  }
  const groups = [...pages.values()];
  for (const group of groups) if (group.rows.length === 1) separate.push(...group.rows);
  const disagreements = scalarDisagreements(
    draft.entities,
    draft.claims.filter((row) => row.review !== 'rejected'),
  );
  const attention = new Set([
    ...checks.map((check) => check.claimId),
    ...disagreements.flatMap((conflict) => conflict.ids),
  ]);
  if (!reviewingItems)
    separate.sort((a, b) => Number(attention.has(b.id)) - Number(attention.has(a.id)));
  return {
    groups: groups.filter((group) => group.rows.length > 1),
    separate,
    reviewingItems,
    disagreements,
  };
}

export function decideSuggestions(draft: Intake, rows: Suggestion[], review: Suggestion['review']) {
  for (const row of rows) {
    const candidates = 'name' in row ? draft.entities : draft.claims;
    const item = candidates.find((entry) => entry.id === row.id);
    if (item && (item.review === 'pending' || review === 'pending')) item.review = review;
  }
}

// Compare both ends of a link, even if the same edit also moved the statement.
function affectedAcceptances(before: Intake, next: Proposal) {
  const previous = new Map(before.entities.map((item) => [item.id, item]));
  const changed = new Set<string>();
  for (const item of next.entities) {
    const original = previous.get(item.id);
    if (original?.review !== 'accepted') continue;
    if (item.name !== original.name || item.kind !== original.kind || item.review !== 'accepted')
      changed.add(item.id);
  }
  const linked = (c: Statement) =>
    changed.has(c.subjectId) || (c.objectId !== null && changed.has(c.objectId));
  const oldLinks = new Set(before.claims.filter(linked).map((c) => c.id));
  return {
    entities: next.entities.filter((item) => item.review === 'accepted' && changed.has(item.id)),
    claims: next.claims.filter((c) => c.review === 'accepted' && (linked(c) || oldLinks.has(c.id))),
  };
}

export function revisitChangedItems(before: Intake, next: Intake) {
  const { entities, claims } = affectedAcceptances(before, next);
  for (const item of [...entities, ...claims]) item.review = 'pending';
}

// Edits reopen decisions immediately. Only explicitly kept rows can appear here at save time.
export function recheckedItems(before: Intake, next: Proposal) {
  const { entities, claims } = affectedAcceptances(before, next);
  if (!entities.length && !claims.length) return;
  return { entityIds: entities.map((e) => e.id), claimIds: claims.map((c) => c.id) };
}
