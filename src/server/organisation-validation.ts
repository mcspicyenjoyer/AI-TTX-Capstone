import type { Claim, Entity, Evidence } from '../contracts/profile.js';
import { claimTopics } from '../contracts/claim-wording.js';
import type { IntakeSource, Proposal } from '../contracts/intake.js';

export const relationPredicates = new Set([
  'diagram-link',
  'connects-to',
  'depends-on',
  'owned-by',
  'supported-by',
  'backup-to',
  'identity-sync-to',
  'access-to',
  'monitored-by',
  'uses-data',
  'payment-request-via',
  'authorises-payments-for',
]);
export const integerPredicates = new Set([
  'quantity',
  'recovery-priority',
  'backup-retention-days',
]);
const numeric = new Set([...integerPredicates, 'rto-hours', 'rpo-hours']);
const boolean = new Set(['mfa', 'backup-isolation', 'restore-tested']);
export function scalarType(predicate: string) {
  return numeric.has(predicate) ? 'number' : boolean.has(predicate) ? 'boolean' : 'string';
}
const normalise = (value: string) => value.replace(/\s+/g, ' ').trim();

export function validateEnvironment(entities: Entity[], claims: Claim[]): void {
  const ids = new Set(entities.map((entity) => entity.id));
  if (
    ids.size !== entities.length ||
    new Set(claims.map((claim) => claim.id)).size !== claims.length
  )
    throw new Error('Entity and claim identifiers must be unique.');
  for (const claim of claims) {
    if (!ids.has(claim.subjectId) || (claim.objectId !== null && !ids.has(claim.objectId)))
      throw new Error('A claim refers to an unavailable entity.');
    if (claim.status === 'unknown' || claim.status === 'conflict') {
      if (claim.value !== null || claim.objectId !== null)
        throw new Error('Unknown or conflicting claims cannot select a value or target.');
    } else if (relationPredicates.has(claim.predicate)) {
      if (claim.objectId === null || claim.value !== null)
        throw new Error(
          'Select a second item to show what this item is linked to. Do not enter a separate value.',
        );
      if (
        claim.predicate === 'payment-request-via' ||
        claim.predicate === 'authorises-payments-for'
      ) {
        const channel = claim.predicate === 'payment-request-via';
        if (
          entities.find((e) => e.id === claim.subjectId)?.kind !== (channel ? 'service' : 'role') ||
          entities.find((e) => e.id === claim.objectId)?.kind !== (channel ? 'system' : 'service')
        )
          throw new Error(
            channel
              ? 'Link the business service receiving payment requests to the system it receives them through.'
              : 'Link the role authorised to approve payments to the business service those payments belong to.',
          );
      }
    } else {
      if (claim.objectId !== null || claim.value === null)
        throw new Error('Enter a value for this detail instead of linking it to another item.');
      const expected = scalarType(claim.predicate);
      if (typeof claim.value !== expected)
        throw new Error(
          `${claimTopics[claim.predicate]}: enter ${expected === 'number' ? 'a number' : expected === 'boolean' ? 'yes or no' : 'text'}.`,
        );
      if (integerPredicates.has(claim.predicate) && !Number.isInteger(claim.value))
        throw new Error('Counts, priorities and retention days must be whole numbers.');
    }
    if (['fact', 'proposal', 'conflict'].includes(claim.status) && claim.evidence.length === 0)
      throw new Error('Sourced claims and conflicts need evidence.');
    if (
      ['rto-hours', 'rpo-hours', 'recovery-priority'].includes(claim.predicate) &&
      entities.find((entity) => entity.id === claim.subjectId)?.kind !== 'service'
    )
      throw new Error('Recovery requirements must identify a business service.');
  }
}

// A subject has one value for these attributes. Different accepted values, or a value that is
// also recorded as unknown, need an explicit conflict claim rather than silent confirmation.
export const singleValuePredicates = new Set([
  'quantity',
  'rto-hours',
  'rpo-hours',
  'recovery-priority',
  'mfa',
  'backup-isolation',
  'restore-tested',
]);

export function scalarContradictions(entities: Entity[], claims: Claim[]): string[] {
  const groups = new Map<string, Claim[]>();
  for (const claim of claims.filter((item) => singleValuePredicates.has(item.predicate))) {
    const key = JSON.stringify([claim.subjectId, claim.predicate]);
    groups.set(key, [...(groups.get(key) ?? []), claim]);
  }
  const problems: string[] = [];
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
    if (values.length > 1)
      problems.push(
        `${topic} The entries disagree: ${values.slice(0, 4).map(displayValue).join(' and ')}. Correct or reject an entry, or record the disagreement.`,
      );
    else if (
      group.some((claim) => claim.status === 'fact') &&
      group.some((claim) => claim.status === 'unknown')
    )
      problems.push(
        `${topic} One entry says this is known. Another says it is unknown. Reject an entry or record the disagreement.`,
      );
  }
  return problems;
}

export function validateEvidence(evidence: Evidence[], sources: IntakeSource[]): void {
  for (const reference of evidence) {
    const source = sources.find((item) => item.id === reference.sourceId);
    const unit = source?.units.find((item) => item.locator === reference.locator);
    if (!unit || !normalise(unit.text).includes(normalise(reference.excerpt)))
      throw new Error('Evidence must quote a stored source at its exact locator.');
  }
}

export function validateProposal(proposal: Proposal, sources: IntakeSource[]): void {
  validateEnvironment(proposal.entities, proposal.claims);
  for (const item of [...proposal.entities, ...proposal.claims])
    validateEvidence(item.evidence, sources);
  const acceptedIds = new Set(
    proposal.entities.filter((entity) => entity.review === 'accepted').map((entity) => entity.id),
  );
  const untyped = proposal.entities.findIndex(
    (entity) => entity.review === 'accepted' && entity.kind === 'unclassified',
  );
  if (untyped !== -1)
    throw new Error(
      `People and resources: item ${untyped + 1} needs a type. Choose Role for a person or job, System for an application, or another matching type. Otherwise leave the decision Pending.`,
    );
  for (const claim of proposal.claims.filter((item) => item.review === 'accepted')) {
    if (
      !acceptedIds.has(claim.subjectId) ||
      (claim.objectId !== null && !acceptedIds.has(claim.objectId))
    )
      throw new Error('Accept the items named in this statement before accepting the statement.');
  }
}
