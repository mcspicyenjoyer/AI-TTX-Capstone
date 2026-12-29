// One fictional conversation, following docs/evaluation/irp-guiding-questions.md.
// The full interview and the facilitator key are NOT a model prompt.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { IntakeService } from '../dist/server/intake-service.js';

const service = 'print job dispatch';
const system = 'the Job Shelf shared files';
const support = 'IT Coordinator';
const business = 'Dispatch Desk';
const decision = 'Shift Lead';
const reported = {
  shift: 'The last courier collection of the day is the busiest period for dispatch.',
  limit:
    'The desk can work manually for up to 90 minutes. The service recovery target is two hours, not a promise.',
  fallback:
    'The desk uses the last signed packing list and records each departure in the paper register. Check the job number and delivery address against the signed list. Hold mismatches and alert the Shift Lead.',
  recovery:
    'Dispatch checks the restored queue against the paper register and resolves duplicate job numbers before sending work. IT checks recovered files in a separate test area before use.',
  contact:
    'Report a disruption to the Shift Lead in person or by a call to the staff directory number.',
  evidence: 'IT keeps original error screens and access logs before changes.',
};
export const interview = [
  'Performer, to include the review and investigation discussion.',
  service + '. ' + reported.shift,
  system +
    ', supported by the ' +
    support +
    ' during business hours. No support supplier for this service. Backup test history unknown.',
  [reported.limit, reported.fallback, reported.recovery].join(' '),
  'The Shift Lead may direct IT to isolate the share and authorise a test restore. The General Manager alone approves normal dispatch after checks. No deputy: wait. The Service Desk handles customer statements; if absent, defer them.',
  'A duplicate pallet almost departed on the north run. No allegation of an attack.',
  'Decide whether to resume dispatch before the van leaves, despite the backlog. Do not give the room the approval answer.',
  decision +
    ', ' +
    business +
    ' and ' +
    support +
    ' will attend. The General Manager will not attend.',
  reported.contact,
  'Office Services keeps the call list. We have not tried calling everyone since the roster changed.',
  'A short discussion in August found two copies of the dispatch register.',
  'The shift supervisor convenes the three functions after exercises and incidents. They prioritise by dispatch impact.',
  'The August review retired the blue register. Nobody has checked that change yet.',
  'The dispatch supervisor owns the register check by the next month end. Rehearse a handover.',
  'The General Manager can ask IT to investigate. No procedure was provided for this interview.',
  reported.evidence +
    ' The carrier liaison can request delivery receipts; release terms are unknown.',
  'IT builds an event timeline and the shift supervisor challenges the explanation. Open items stay in the orange ledger.',
];

// These local-only details should not occur anywhere in the generation, assessment or report
// requests. This checks the test data flow, not a general-purpose PII detector.
export function assertMinimised(text) {
  assert.equal(interview.length, 17);
  for (const n of [0, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16])
    assert(!text.includes(interview[n]));
  assert.doesNotMatch(
    text,
    /north run|General Manager|blue register|orange ledger|carrier liaison|Office Services|van leaves|August review/i,
  );
}

export async function interviewTarget(store, actor) {
  const intake = new IntakeService(store);
  const organisationName = 'Hillgate Print';
  let view = intake.create(actor, {
    commandId: randomUUID(),
    synthetic: true,
    organisationName,
    exerciseAim:
      'Practise the paper fallback and whether to restart print job dispatch as courier collection approaches. Seek authority and respect scope limits. Use decisions at updates 2, 3 and 5 and information-only follow-ups.',
  });
  const id = view.draft.id;
  const command = () => ({
    commandId: randomUUID(),
    expectedHash: view.contentHash,
    expectedRevision: view.draft.revision,
  });
  view = intake.answer(actor, id, {
    ...command(),
    synthetic: true,
    reviewedAnswers: true,
    answers: { service, system, support, business, decision },
  });
  // Same text-only path as typing a Written account. No file, plan, diagram or extraction job.
  view = await intake.upload(actor, id, {
    ...command(),
    kind: 'setup',
    format: 'guided',
    synthetic: true,
    title: 'Reported dispatch practice',
    version: 'interview-1',
    content: Object.values(reported).join('\n'),
  });
  assert(view.draft.sources.every((s) => s.kind === 'setup' && s.format === 'guided'));
  const { entities, claims, sources } = view.draft;
  const source = sources[1];
  const unit = source.units[0];
  const claim = (key, subject, text, predicate = 'description', value = text) => {
    assert(unit.text.includes(text) && interview.some((answer) => answer.includes(text)));
    return {
      id: key,
      subjectId: entities.find((e) => e.name === subject).id,
      predicate,
      objectId: null,
      value,
      status: 'fact',
      review: 'accepted',
      evidence: [{ sourceId: source.id, locator: unit.locator, excerpt: text }],
      explanation:
        predicate === 'rto-hours' ? 'A reported target, not the manual working limit.' : text,
    };
  };
  view = intake.review(actor, id, {
    ...command(),
    organisationName,
    entities,
    claims: [
      ...claims,
      claim('timing', service, reported.shift),
      claim('target', service, reported.limit, 'rto-hours', 2),
      claim('fallback', service, reported.fallback),
      claim('manual-limit', service, reported.limit),
      claim('recovery', system, reported.recovery),
      claim('first-contact', business, reported.contact),
      claim('preserve', support, reported.evidence),
    ],
    rationale:
      'Reviewed fictional interview excerpts only. The manual limit is not the service target. Authority and test results are not established by this account.',
  });
  const {
    profile: { profile, contentHash },
  } = intake.confirm(actor, id, {
    ...command(),
    acknowledgeUncertainties: true,
    exerciseNotes: [
      {
        topic: 'continuity',
        status: 'reported',
        detail:
          'Discuss the risk of duplicate dispatch as collection approaches. Ask for a checker and a handover.',
      },
      { topic: 'authority', status: 'private' },
      {
        topic: 'exclusions',
        status: 'reported',
        detail:
          'No supplier role, named approver or real customer details. The team should seek confirmation of authority. Do not assume a completed backup or test.',
      },
    ],
  });
  assert.equal(profile.sources.length, 2);
  assert(profile.sources.every((s) => s.kind === 'setup'));
  assertMinimised(JSON.stringify(profile));
  return {
    profileId: id,
    profileRevisionId: profile.revisionId,
    profileHash: contentHash,
    reviewRevision: view.draft.revision,
    reviewHash: view.contentHash,
  };
}
