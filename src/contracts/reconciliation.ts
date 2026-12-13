import type { Intake } from './intake.js';
import type { Evidence } from './profile.js';

export type ClaimCheck = {
  claimId: string;
  kind: 'ambiguous' | 'contact' | 'restore';
  reason: string;
  evidence: Evidence;
  clearer?: Evidence;
};

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();
const normal = (text: string) => clean(text).toLowerCase();

function repeated(text: string, quote: string) {
  return !!quote && text.indexOf(quote) !== text.lastIndexOf(quote);
}

// Only suggest a longer citation when a unique row label precedes the
// fragment. A wrapped PDF row may span lines; never cross another system.
function longerQuote(text: string, name: string, quote: string, systems: string[]) {
  const rows = text.split(/\r?\n/).map(clean);
  const starts = rows.filter((row) => normal(row).startsWith(name + ' '));
  if (starts.length !== 1) return;
  const index = rows.indexOf(starts[0]!);
  const block = clean(rows.slice(index, index + 4).join(' '));
  const end = block.indexOf(quote);
  if (end < name.length || end + quote.length > 300) return;
  const prefix = block.slice(name.length, end).toLowerCase();
  if (/[;!?]|\. /.test(prefix) || systems.some((system) => system && prefix.includes(system)))
    return;
  const result = block.slice(0, end + quote.length);
  if (!repeated(clean(text), result)) return result;
}

const responsibility =
  /\b(?:supports|maintains|manages|operates|responsible for|managed by|supported by|provides? (?:technical )?support)\b/i;
const contactHeading =
  /\b(?:contact (?:list|directory|details)|when to contact|external contacts?)\b/i;
const contactRoute =
  /\b(?:problems?|issues?|helpline|hotline|contact|call|help\s?desk|support requests?)\b/i;
const plannedTest =
  /\b(?:must|shall|(?:is|are) to|should|plan(?:s|ned)? to|scheduled to|required to)\b.{0,70}\btest\w*\b/i;

// These are narrow source checks, not a score for every candidate. A
// second citation can distinguish a register row or document a real duty.
export function claimChecks(draft: Pick<Intake, 'claims' | 'entities' | 'sources'>): ClaimCheck[] {
  const checks: ClaimCheck[] = [];
  const entities = new Map(draft.entities.map((item) => [item.id, item]));
  const systems = draft.entities
    .filter((item) => item.kind === 'system')
    .map((item) => normal(item.name));
  for (const claim of draft.claims) {
    if (claim.review === 'rejected' || claim.status !== 'fact' || !claim.evidence.length) continue;
    const { id: claimId, predicate } = claim;
    if (predicate === 'restore-tested') {
      if (
        claim.evidence.every(({ excerpt }) => {
          const quote = clean(excerpt);
          return (
            plannedTest.test(quote) &&
            /\brestor\w*\b/i.test(quote) &&
            !/\b(?:tested|completed|passed|failed|not done|not performed|results?)\b/i.test(quote)
          );
        })
      )
        checks.push({
          claimId,
          kind: 'restore',
          evidence: claim.evidence[0]!,
          reason:
            'A planned restore test does not say whether it took place. Cite a result or leave it unknown.',
        });
      continue;
    }
    if (predicate !== 'supported-by' || !claim.objectId) continue;
    const subject = entities.get(claim.subjectId);
    if (!subject?.name.trim()) continue;
    const name = normal(subject.name);
    const refs = claim.evidence.map((evidence) => {
      const source = draft.sources.find((s) => s.id === evidence.sourceId);
      const text = source?.units.find((u) => u.locator === evidence.locator)?.text ?? '';
      return { evidence, text, quote: clean(evidence.excerpt) };
    });
    if (
      entities.get(claim.objectId)?.kind === 'third-party' &&
      refs.every(
        ({ text, quote }) =>
          contactHeading.test(clean(text)) &&
          contactRoute.test(quote) &&
          !responsibility.test(quote),
      )
    ) {
      checks.push({
        claimId,
        kind: 'contact',
        evidence: claim.evidence[0]!,
        reason:
          'The contact list says who to call, not who supports this system. Cite a support duty or keep the link unconfirmed.',
      });
      continue;
    }
    if (refs.some(({ quote }) => normal(quote).includes(name))) continue;
    const weak = refs.find(({ text, quote }) => repeated(clean(text), quote));
    if (!weak) continue;
    const { text, quote, evidence } = weak;
    const longer = longerQuote(text, name, quote, systems);
    checks.push({
      claimId,
      kind: 'ambiguous',
      evidence,
      reason:
        'The same words appear more than once here. Check which system this entry belongs to.',
      ...(longer ? { clearer: { ...evidence, excerpt: longer } } : {}),
    });
  }
  return checks;
}

// A correction is another candidate, never a decision on the reviewer's behalf.
export function leaveUnconfirmed(item: Intake['claims'][number], kind: ClaimCheck['kind']) {
  item.review = 'pending';
  if (kind === 'restore') {
    item.status = 'unknown';
    item.value = null;
    item.explanation = 'The plan describes a test. Whether it took place is unknown.';
  } else {
    item.status = 'proposal';
    item.explanation =
      kind === 'contact'
        ? 'Listed as a contact. A support responsibility has not been confirmed.'
        : 'The quoted words appear in multiple entries. This assignment is unconfirmed.';
  }
}
