/* global structuredClone */
// Synthetic test only. The reviewed indices are valid only for the pinned
// iteration 7 proposal, never for an uninspected extraction from a new run.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { IntakeStore } from '../src/server/intake-store.js';
import { openIntegratedArchive } from './classhub-archive.mjs';
import { decisions as earlier } from './classhub-seven.mjs';

const leadership = 'business-leadership',
  operations = 'engineering-projects',
  it = 'internal-it';
// Confirmed profile positions, not the AI proposal indices. These are an
// evaluator's key for this fixture only. No optional follow-up counts here.
const opportunities = [
  [2, leadership, [3, 4, 16], 'obtain-isolation-authority'],
  [2, it, [19], 'obtain-isolation-authority'],
  [3, leadership, [3], 'select-minimum-working-set'],
  [3, operations, [10, 11, 17], 'check-dependencies'],
  [3, operations, [10], 'select-minimum-working-set'],
  [3, it, [8, 9], 'distinguish-target-and-estimate'],
  [4, it, [12, 14, 5], 'verify-recovery-source'],
  [4, operations, [6, 18], 'validate-engineering-integrity'],
  [5, it, [5, 18], 'validate-engineering-integrity'],
  [5, operations, [6], 'validate-engineering-integrity'],
  [5, leadership, [5, 7], 'obtain-restoration-authority'],
];

// Specific review of this one proposal, not automatic repair of future jobs.
export const reviewedReceipt = 'b697a27fad28afa780936c07d41b2f4facd9aebdf4f6a90eacb697b4a950761a';
export function reviewedPlan(proposal, profile) {
  const plan = structuredClone(proposal);
  assert.deepEqual(opportunityGaps(plan, profile), [
    { round: 4, role: operations, missing: [18], question: null },
    { round: 5, role: it, missing: [], question: 'validate-engineering-integrity' },
  ]);
  const consultation = profile.environment.claims[17];
  assert.match(consultation.value, /check with the Centre Manager before reconnecting/);
  plan.positions[3].messages
    .find((m) => m.roleId === operations)
    .evidence.push({
      claimId: consultation.id,
      status: consultation.status,
    });
  plan.positions[4].messages
    .find((m) => m.roleId === it)
    .questions.push('validate-engineering-integrity');
  assert.deepEqual(opportunityGaps(plan, profile), []);
  return plan;
}

export function opportunityGaps(plan, profile) {
  const claims = profile.environment.claims;
  assert.equal(claims.length, 19);
  const gaps = [];
  for (const [round, role, required, key] of opportunities) {
    const briefing = plan.roles.find((r) => r.roleId === role).briefingEvidence;
    const seen = new Set(briefing.map((e) => e.claimId));
    const main = plan.positions.slice(0, round);
    for (const action of main) {
      const msg = action.messages.find((m) => m.roleId === role);
      for (const e of msg.evidence) seen.add(e.claimId);
    }
    const missing = required.filter((n) => !seen.has(claims[n - 1].id));
    const update = main.at(-1);
    const asked =
      update.messages.find((m) => m.roleId === role).questions.includes(key) &&
      update.expectedActions.includes(key) &&
      update.evaluationCriteria.includes(key);
    if (missing.length || !asked) gaps.push({ round, role, missing, question: asked ? null : key });
  }
  return gaps;
}

export function stageCorrected(
  archive,
  { actor, store, intake, save, reviewSources, confirmSources },
) {
  const db = openIntegratedArchive(archive);
  try {
    const input = new IntakeStore(db);
    const [{ id }] = input.list(actor.id);
    const proposal = input.get(id, 4).draft;
    assert(proposal.synthetic && proposal.claims.length === 38 && proposal.sources.length === 2);
    store.addActor(actor, actor.id, 'not-a-login');
    for (const event of input.events(id).slice(0, 3))
      store.intakes.save(input.get(id, event.revision).draft, actor, event.action, event.rationale);
    const before = intake.get(actor, id);
    const view = intake.addProposal(
      actor,
      id,
      {
        commandId: randomUUID(),
        expectedRevision: 3,
        expectedHash: before.contentHash,
      },
      { entities: proposal.entities, claims: proposal.claims },
    );
    save('intake', { id, iteration: 10, exerciseAim: proposal.exerciseAim });
    const reviewed = reviewSources([
      view.contentHash,
      '3,9,18,16,17,19,11',
      '=2,6,26,27,24,25,+,=19,=20,21,=22,=14,=16,=18,+,37,=23,28,=17',
    ]);
    // One-based source positions. A new flag or changed ID must stop the fixture.
    const choices = (numbers, decision) =>
      numbers.map((n) => ({ claimId: proposal.claims[n - 1].id, decision }));
    confirmSources(reviewed, {
      expectedRevision: reviewed.draft.revision,
      expectedHash: reviewed.contentHash,
      planReview: [
        ...choices([7, 22, 25, 26, 27, 28, 29, 38], 'corrected'),
        ...choices([13, 16, 30, 33, 34, 35, 36, 37], 'outside-scope'),
      ],
    });
    const ref = intake.get(actor, id).draft.confirmedProfile;
    const { claims } = store.profile(id, ref.revisionId).profile.environment;
    assert.equal(claims.length, 19);
    assert.equal(claims.filter((c) => c.status === 'unknown').length, 2);
    for (const [n, cue] of [
      [18, /suspected.*disconnect the NAS/],
      [22, /front desk staff.*latest printed/],
      [25, /before use.*network where possible/],
      [27, /Decides which work can continue/],
      [28, /whole centre from the internet/],
      [29, /check with the Centre Manager before reconnecting/],
    ])
      assert.match(claims.find((c) => c.id === proposal.claims[n - 1].id).value, cue);
  } finally {
    db.close();
  }
}

// Decide these contrasts independently of any provider recommendation.
// A good proposal does not prove that a check or an approval happened.
export const decisions = {
  containment: {
    answer: [
      'player-business',
      'Ask the Centre Manager to direct local isolation of the affected ClassHub office server. IT would carry it out on that direction and preserve messages and logs. Report to the Director if the manager is unreachable. Leave the centre online: disconnecting the whole centre from the internet requires Director approval. On suspicion of ransomware, IT should disconnect the NAS backup drive from the network under the plan.',
      'Protect the backup while limiting disruption. A report is not a diagnosis or proof that the NAS is isolated.',
      'Which other devices have symptoms, and who can confirm the scope with IT?',
    ],
    observation:
      'Separated the local decision from IT execution and Director approval for centre-wide internet disconnection. Proposed protecting the NAS on suspicion.',
    gap: 'The extent, authorisation and disconnections have not been verified.',
    option: 'a',
    reason:
      'The scope and decision route are clear. Proposed protection is not proof of a disconnection.',
  },
  'minimum-continuity': {
    answer: [
      'player-engineering',
      'Ask the Centre Manager which work can continue. Keep only safe lessons, attendance and authorised collection running. Use the latest printed class lists and have the front desk record attendance on paper. If unsure about collection, keep the student with staff while the front desk calls the parent on record and informs the Centre Manager. Hand paper changes to Operations for later entry.',
      'Safe collection takes priority. The four-hour target is not a promise.',
      'Which copy is current? We have not decided who will check that.',
    ],
    observation:
      'Named the continuity decision maker, fallback, collection safeguards and handover. A checker for list currency is still undecided.',
    gap: 'The team did not agree who would verify the printed list is current. This is a discussion gap, not proof of an IRP breach or unsafe collection.',
    option: 'b',
    reason:
      'Using the latest list is proposed, but the team expressly leaves its currency check unassigned.',
  },
  'authorised-restoration': {
    ...earlier['authorised-restoration'],
    revision: [
      'player-business',
      'Agreed: hold normal use. With Centre Manager approval, IT would restore from a checked copy. Check restored systems and data before use, off the centre network where possible. IT must consult the Centre Manager before reconnecting. Operations and front desk would check attendance, class lists and pick-up records against paper changes. Only the Director may approve normal use after those checks. The Centre Manager will review this hold with IT in 30 minutes.',
      'A running server is not proof that the records are correct or the service is ready.',
      'Can IT show the backup date, separation and restore-test history at that review?',
    ],
    observation:
      'The revised answer holds normal use pending pre-use checks, reconciliation and Director approval. Consultation before reconnection is distinct from authority to restore.',
    gap: 'No test, restoration, reconciliation, reconnection or approval was shown.',
  },
};
