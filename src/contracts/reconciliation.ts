import type { Intake } from './intake.js';
import type { Claim, Entity, Evidence, Profile } from './profile.js';
import { claimTopics } from './claim-wording.js';
import { usesInternalReview, type PackageDraft } from './generation.js';

// A subject has one value for these attributes. Different accepted values, or a value that is
// also recorded as unknown, need an explicit conflict claim rather than silent confirmation.
const singleValuePredicates = new Set([
  'quantity',
  'rto-hours',
  'rpo-hours',
  'recovery-priority',
  'mfa',
  'backup-isolation',
  'restore-tested',
]);

export function scalarDisagreements(entities: Entity[], claims: Claim[]) {
  const groups = new Map<string, Claim[]>();
  for (const claim of claims.filter((item) => singleValuePredicates.has(item.predicate))) {
    const key = JSON.stringify([claim.subjectId, claim.predicate]);
    groups.set(key, [...(groups.get(key) ?? []), claim]);
  }
  const problems: { ids: string[]; message: string }[] = [];
  for (const group of groups.values()) {
    if (group.some((claim) => claim.status === 'conflict')) continue;
    const { subjectId, predicate } = group[0]!;
    const subject = entities.find((entity) => entity.id === subjectId)?.name ?? subjectId;
    const values = [
      ...new Set(group.flatMap((claim) => (claim.value === null ? [] : [claim.value]))),
    ];
    const topic = `${subject}: ${claimTopics[predicate]}.`;
    const displayValue = (value: string | number | boolean) =>
      typeof value === 'boolean'
        ? value
          ? 'yes'
          : 'no'
        : ['rto-hours', 'rpo-hours'].includes(predicate)
          ? `${value} ${value === 1 ? 'hour' : 'hours'}`
          : predicate === 'backup-retention-days'
            ? `${value} ${value === 1 ? 'day' : 'days'}`
            : String(value);
    let message: string | undefined;
    if (values.length > 1)
      message = `${topic} The entries disagree: ${values.slice(0, 4).map(displayValue).join(' and ')}. Correct or reject an entry, or record the disagreement.`;
    else if (
      group.some((claim) => claim.status === 'fact') &&
      group.some((claim) => claim.status === 'unknown')
    )
      message = `${topic} One entry says this is known. Another says it is unknown. Reject an entry or record the disagreement.`;
    if (message) problems.push({ ids: group.map((claim) => claim.id), message });
  }
  return problems;
}

export function scalarContradictions(entities: Entity[], claims: Claim[]) {
  return scalarDisagreements(entities, claims).map((problem) => problem.message);
}

export type ClaimCheck = {
  claimId: string;
  kind: 'ambiguous' | 'contact' | 'restore' | 'authority';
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
  /\b(?:must|shall|should|will|(?:is|are) to|plan(?:s|ned)? to|scheduled|required|due)\b/i;

// "Must be tested" and "record the results" are instructions. Another
// citation only resolves the question if it concerns a restore test too.
function restoreScheduleOnly(evidence: Evidence[]) {
  let schedule: Evidence | undefined;
  for (const citation of evidence) {
    for (const clause of clean(citation.excerpt).split(/[.;!?]/)) {
      if (!/\btest\w*\b/i.test(clause)) continue;
      const restore = /\b(?:restor\w*|recovery)\b/i.test(clause);
      if (!restore && !/\bbackups?\b/i.test(clause)) continue;
      const requirement = clause.search(plannedTest);
      const record = clause.search(
        /\b(?:tested|completed|performed|conducted|carried out|passed|failed|not done|never|no tests?)\b/i,
      );
      if (restore && record >= 0 && (requirement < 0 || record < requirement)) return;
      if (requirement >= 0) schedule ??= citation;
    }
  }
  return schedule;
}

const centreDisconnection =
  /\b(?:disconnect(?:s|ing|ion)? (?:of )?(?:the )?(?:(?:whole|entire) )?centre|(?:(?:whole|entire)[ -]centre|centre[ -]wide) disconnection)\b/;
const grant = /\b(?:approv\w*|authori[sz]\w*|permission)\b/;
const negative = /\b(?:no|not|without|never)\b/;
const consultation = /\b(?:check with|consult) [^,]{1,60} before reconnect\w*\b/;

// An invitation to review the team discussion, not a requirement to disclose
// the plan to everyone. Only the main route is guaranteed before a decision.
export function reconnectionChecks(draft: PackageDraft, profile: Profile) {
  const findings: {
    position: number;
    roleId: string;
    claimId: string;
    missing: 'evidence' | 'question';
  }[] = [];
  const { plan, preparation } = draft;
  if (
    !plan ||
    (draft.branchWordingVersion !== 'decision-evidence-3' &&
      !usesInternalReview(draft.branchWordingVersion))
  )
    return findings;
  const sources = profile.sources.filter(
    (s) => s.kind === 'irp' && (!preparation || preparation.exercisedPlanSourceId === s.id),
  );
  for (const claim of profile.environment?.claims ?? []) {
    if (
      claim.status !== 'fact' ||
      typeof claim.value !== 'string' ||
      !consultation.test(normal(claim.value)) ||
      !claim.evidence.some((e) => sources.some((s) => s.id === e.sourceId))
    )
      continue;
    const owner = plan.roles.find((r) => r.personIds.includes(claim.subjectId));
    if (!owner) continue;
    const instruction = (e: { claimId: string }) => e.claimId === claim.id;
    const shared = preparation?.sharedEvidence.some(instruction);
    const informed = new Set(
      plan.roles.filter((r) => shared || r.briefingEvidence.some(instruction)).map((r) => r.roleId),
    );
    for (const update of plan.positions) {
      for (const message of update.messages)
        if (message.evidence.some(instruction)) informed.add(message.roleId);
      const asked = update.messages.filter((m) =>
        m.questions.includes('validate-engineering-integrity'),
      );
      const item = { position: update.position, roleId: owner.roleId, claimId: claim.id };
      const finalDecision = update.decision === 'authorised-restoration';
      if (!asked.length) {
        if (finalDecision && usesInternalReview(draft.branchWordingVersion))
          findings.push({ ...item, missing: 'question' });
        continue;
      }
      const ownerAsked = asked.some((m) => m.roleId === owner.roleId);
      const informedRespondent = asked.some((m) => informed.has(m.roleId));
      if (finalDecision && !ownerAsked && (informed.has(owner.roleId) || informedRespondent))
        findings.push({ ...item, missing: 'question' });
      else if (finalDecision ? !informed.has(owner.roleId) : !informedRespondent)
        findings.push({ ...item, missing: 'evidence' });
    }
  }
  return findings;
}

function reconnectionApproval(clause: string) {
  if (negative.test(clause)) return false;
  return (
    /\b(?:approve[sd]?|authori[sz]e[sd]?) (?:the )?reconnect\w*\b/.test(clause) ||
    /\b(?:approval|permission) (?:is (?:required|needed) |(?:from|of) [^,]{1,60} )?(?:before|to|for) (?:the )?reconnect\w*\b/.test(
      clause,
    ) ||
    /\breconnect\w* (?:requires?|needs?) [^,]{0,60}\b(?:approval|permission)\b/.test(clause)
  );
}

function authorityCheck(
  claim: Intake['claims'][number],
  sources: Intake['sources'],
  subject: Intake['entities'][number] | undefined,
): ClaimCheck | undefined {
  if (typeof claim.value !== 'string') return;
  const statements = normal(claim.value).split(/[.;!?]/);
  const broader = (s: string) =>
    centreDisconnection.test(s) && !/\binternet\b/.test(s) && !negative.test(s);
  const scope = statements.some(
    (s) => broader(s) && (claim.predicate === 'authority' || grant.test(s)),
  );
  const approval = statements.some(reconnectionApproval);
  if (!scope && !approval) return;

  // A short excerpt can stop just before a restriction. Only extend it to
  // clauses it actually touches, and only when its location is unambiguous.
  const refs = claim.evidence.flatMap((evidence) => {
    const source = sources.find((s) => s.id === evidence.sourceId);
    if (!source || source.format === 'guided') return [];
    const text = clean(source.units.find((u) => u.locator === evidence.locator)?.text ?? '');
    const quote = clean(evidence.excerpt);
    const start = text.indexOf(quote);
    if (start < 0 || !quote) return [];
    const clauses = repeated(text, quote)
      ? quote.split(/[.;!?]/)
      : [...text.matchAll(/[^.;!?]+/g)]
          .filter((m) => m.index < start + quote.length && m.index + m[0].length > start)
          .map((m) => m[0]);
    return clauses.map((clause) => ({
      evidence,
      clause: normal(clause),
      irp: source.kind === 'irp',
    }));
  });
  // A separate grant to a different role does not support this role's authority.
  const support =
    claim.predicate === 'authority' && subject?.kind === 'role'
      ? refs.filter(({ clause }) => clause.includes(normal(subject.name)))
      : refs;
  if (scope && !support.some(({ clause }) => broader(clause) && grant.test(clause))) {
    const ref = refs.find(
      ({ irp, clause }) =>
        irp && centreDisconnection.test(clause) && /\bcentre from (?:the )?internet\b/.test(clause),
    );
    if (ref)
      return {
        claimId: claim.id,
        kind: 'authority',
        evidence: ref.evidence,
        reason:
          'This passage refers to disconnecting the whole centre from the internet. Keep that limit or cite wider authority.',
      };
  }
  if (approval && !support.some(({ clause }) => reconnectionApproval(clause))) {
    const ref = refs.find(({ irp, clause }) => irp && consultation.test(clause));
    if (ref)
      return {
        claimId: claim.id,
        kind: 'authority',
        evidence: ref.evidence,
        reason:
          'The plan says to check with someone before reconnecting. Keep that wording or cite a requirement for approval.',
      };
  }
}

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
    if (predicate === 'authority' || predicate === 'description') {
      const check = authorityCheck(claim, draft.sources, entities.get(claim.subjectId));
      if (check) checks.push(check);
      continue;
    }
    if (predicate === 'restore-tested') {
      const schedule = restoreScheduleOnly(claim.evidence);
      if (schedule)
        checks.push({
          claimId,
          kind: 'restore',
          evidence: schedule,
          reason:
            'A test schedule does not show whether a restore test took place. Cite a test record or leave this unconfirmed.',
        });
      continue;
    }
    if (predicate !== 'supported-by' || !claim.objectId) continue;
    const subject = entities.get(claim.subjectId);
    if (!subject?.name.trim()) continue;
    const name = normal(subject.name);
    const refs = claim.evidence.map((evidence) => {
      const source = draft.sources.find((s) => s.id === evidence.sourceId);
      const units = source?.units ?? [];
      const index = units.findIndex((u) => u.locator === evidence.locator);
      const text = units[index]?.text ?? '';
      // Plain text and Word can put a directory heading in a separate source unit.
      const previous =
        index > 0 && (source?.format === 'text' || source?.format === 'docx')
          ? units[index - 1]!.text
          : '';
      const contactList =
        contactHeading.test(clean(text)) ||
        (previous.length <= 80 && contactHeading.test(clean(previous)));
      return { evidence, text, quote: clean(evidence.excerpt), contactList };
    });
    if (
      entities.get(claim.objectId)?.kind === 'third-party' &&
      refs.every(
        ({ quote, contactList }) =>
          contactList && contactRoute.test(quote) && !responsibility.test(quote),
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
  } else if (kind === 'authority') {
    item.status = 'proposal';
    item.explanation = 'The scope of this authority has not been confirmed.';
  } else {
    item.status = 'proposal';
    item.explanation =
      kind === 'contact'
        ? 'Listed as a contact. A support responsibility has not been confirmed.'
        : 'The quoted words appear in multiple entries. This assignment is unconfirmed.';
  }
}
