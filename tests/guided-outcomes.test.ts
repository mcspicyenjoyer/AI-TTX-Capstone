import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { Store } from '../src/server/storage.js';
import { packagePlayers } from '../src/server/generation-service.js';
import { withFollowUps } from './generation-fixture.js';
import { prepareInterpretationRun } from './interpretation-fixture.js';

function setup(t: TestContext, unanswered = false) {
  const store = new Store(':memory:');
  t.after(() => store.close());
  for (const id of ['facilitator', ...packagePlayers.map((p) => p.actorId)])
    store.addActor(
      { id, displayName: id, role: id === 'facilitator' ? 'facilitator' : 'participant' },
      id,
      'not-a-login',
    );
  const play = prepareInterpretationRun(
    store,
    false,
    undefined,
    unanswered ? [1] : [],
    withFollowUps(),
  );
  const args = [play.actor, 'technical', play.runId] as const;
  const input = () => ({
    ...play.state(),
    releaseId: play.release.id,
    responseId: play.response?.id ?? 'absent',
    note: 'The team is waiting for approval and has named who will check.',
    unresolvedGaps: 'Approval remains open.',
  });
  return { ...play, store, args, input };
}

test('guided review closes only the latest reply and keeps both records private and replayable', (t) => {
  const { exercises, outcomes, player, runId, args, state, input, response, release } = setup(t);
  const before = input();
  assert.throws(() => outcomes.reviewAndClose(player, 'technical', runId, before), /cannot access/);
  const revised = outcomes.respond(player, 'technical', runId, {
    ...state(),
    releaseId: release.id,
    previousResponseId: response.id,
    actions: 'Hold until the manager approves.',
    rationale: 'The scope is still unclear.',
    informationRequests: '',
  });
  assert.throws(() => outcomes.reviewAndClose(...args, before), /has changed/);
  assert.throws(() => outcomes.reviewAndClose(...args, input()), /latest saved team response/);
  exercises.changeState(...args, state(), 'pause');
  assert.throws(
    () => outcomes.reviewAndClose(...args, { ...input(), responseId: revised.id }),
    /Resume the exercise/,
  );
  exercises.changeState(...args, state(), 'resume');
  const request = { ...input(), responseId: revised.id };
  const closed = outcomes.reviewAndClose(...args, request);
  assert.deepEqual(outcomes.reviewAndClose(...args, request), closed);
  assert.throws(
    () => outcomes.reviewAndClose(...args, { ...request, note: 'Changed' }),
    /different content/,
  );
  assert.throws(
    () => outcomes.reviewAndClose(...args, { ...request, ...state() }),
    /already closed/,
  );

  const position = outcomes.review(...args).positions[0]!;
  assert.equal(position.dispositions.length, 1);
  const review = position.dispositions[0]!;
  assert.equal(review.responseId, revised.id);
  assert.equal(review.observations, request.note);
  assert.equal(review.unresolvedGaps, request.unresolvedGaps);
  assert.equal(closed.dispositionId, review.id);
  assert.equal(closed.rationale, request.note);
  assert.equal(closed.runRevision, request.expectedRunRevision + 2);
  assert.deepEqual(
    exercises
      .activity(...args)
      .slice(-2)
      .map((e) => e.kind),
    ['disposition-recorded', 'position-closed'],
  );
  const next = exercises.review(...args);
  assert.equal(next.releases.length, 1);
  assert.equal(next.followUpChoice?.selectedInjectId, null);
  assert.equal(next.approval, null);
  assert.equal(
    JSON.stringify(outcomes.team(player, 'technical', runId)).includes(request.note),
    false,
  );
});

test('failed combined closure rolls back both history and review; retry writes exactly once', (t) => {
  const { store, exercises, outcomes, args, input } = setup(t);
  const command = input();
  const events = exercises.activity(...args);
  const original = t.mock.method(store.outcomes, 'saveClosure', () => {
    throw new Error('Not saved');
  });
  assert.throws(() => outcomes.reviewAndClose(...args, command), /Not saved/);
  original.mock.restore();
  assert.deepEqual(exercises.activity(...args), events);
  assert.deepEqual(outcomes.review(...args).positions[0]?.dispositions, []);
  outcomes.reviewAndClose(...args, command);
  assert.equal(outcomes.review(...args).positions[0]?.dispositions.length, 1);
});

test('an unanswered update cannot be closed as a reviewed team reply', (t) => {
  const { outcomes, args, input } = setup(t, true);
  assert.throws(() => outcomes.reviewAndClose(...args, input()), /latest saved team response/);
  assert.equal(outcomes.review(...args).positions[0]?.closed, false);
});

test('information-only follow-ups require acknowledgement, not a combined review', (t) => {
  const { exercises, outcomes, args, input, state, release } = setup(t);
  outcomes.reviewAndClose(...args, input());
  const decision = exercises.review(...args);
  const injectId = decision.followUpChoice!.optionIds[0]!;
  exercises.selectFollowUp(...args, {
    ...state(),
    packageHash: decision.packageHash,
    parentReleaseId: release.id,
    injectId,
    rationale: 'The team chose to wait for approval.',
  });
  const next = exercises.review(...args);
  const approval = exercises.approve(...args, {
    ...state(),
    packageHash: next.packageHash,
    injectId,
    injectRevisionId: next.package.injects.find((i) => i.id === injectId)!.revisionId,
    contentHash: next.nextInject!.contentHash,
    recipientIds: release.recipientIds,
  });
  const sent = exercises.release(...args, { ...state(), approvalId: approval.id });
  assert.throws(
    () => outcomes.reviewAndClose(...args, { ...input(), releaseId: sent.id }),
    /information-only/,
  );
  const ack = outcomes.acknowledge(...args, {
    ...state(),
    releaseId: sent.id,
    note: 'The team noted this update.',
  });
  assert.equal(ack.releaseId, sent.id);
  assert.equal(outcomes.review(...args).positions[1]?.dispositions[0]?.responseId, null);
});
