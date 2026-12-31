import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test, type TestContext } from 'node:test';
import { reviewHeader } from '../src/contracts/ai-review.js';
import type { InterpretationInput } from '../src/contracts/interpretation.js';
import { requireAiReview } from '../src/server/ai-review.js';
import { packagePlayers } from '../src/server/generation-service.js';
import { fingerprint } from '../src/server/integrity.js';
import { InterpretationService } from '../src/server/interpretation-service.js';
import { Store } from '../src/server/storage.js';
import { withFollowUps } from './generation-fixture.js';
import { prepareInterpretationRun, startInterpretationRun } from './interpretation-fixture.js';

function setup(t: TestContext) {
  const store = new Store(':memory:');
  t.after(() => store.close());
  for (const id of ['facilitator', ...packagePlayers.map((p) => p.actorId)])
    store.addActor(
      { id, displayName: id, role: id === 'facilitator' ? 'facilitator' : 'participant' },
      id,
      'not-a-login',
    );
  return { store, service: new InterpretationService(store, true) };
}
const approval = (hash: string) => requireAiReview({ headers: { [reviewHeader]: hash } });
const command = (releaseId: string, responseId: string) => ({
  commandId: randomUUID(),
  releaseId,
  responseId,
  mode: 'ai' as const,
});

// An assessed follow-up shares a number with its main update. Only the business
// role receives this one; in the second case its question is not assessed.
function revised(t: TestContext, unasked = false) {
  const { store, service } = setup(t);
  const plan = withFollowUps();
  const option = plan.followUps![0]!;
  option.response = 'required';
  option.expectedActions = unasked
    ? ['preserve-evidence']
    : ['establish-scope', 'preserve-evidence'];
  option.evaluationCriteria = [...option.expectedActions];
  for (const message of option.messages)
    message.questions = [
      message.roleId === 'business-leadership' ? 'establish-scope' : 'preserve-evidence',
    ];
  const { actor, runId, exercises, outcomes, state } = startInterpretationRun(store, plan);
  const args = [actor, 'technical', runId] as const;
  function send(recipientIds: string[] = packagePlayers.map((p) => p.actorId)) {
    const review = exercises.review(...args);
    const next = review.nextInject!;
    const item = review.package.injects.find((i) => i.id === next.id)!;
    const approved = exercises.approve(...args, {
      ...state(),
      packageHash: review.packageHash,
      injectId: item.id,
      injectRevisionId: item.revisionId,
      contentHash: next.contentHash,
      recipientIds,
    });
    return exercises.release(...args, { ...state(), approvalId: approved.id });
  }
  const participant = store.actor('player-business')!;
  function answer(releaseId: string, actions: string, previousResponseId: string | null = null) {
    return outcomes.respond(participant, 'technical', runId, {
      ...state(),
      releaseId,
      previousResponseId,
      actions,
      rationale: 'Keep operating safely.',
      informationRequests: '',
    });
  }
  function close(releaseId: string, responseId: string) {
    outcomes.reviewAndClose(...args, {
      ...state(),
      releaseId,
      responseId,
      note: 'Private review note.',
      unresolvedGaps: 'Private gap.',
    });
  }
  const first = send();
  const replaced = answer(first.id, 'Withdrawn decision.');
  const final = answer(first.id, 'Keep the two affected desks on hold.', replaced.id);
  close(first.id, final.id);
  const { followUpChoice, packageHash } = exercises.review(...args);
  exercises.selectFollowUp(...args, {
    ...state(),
    packageHash,
    parentReleaseId: first.id,
    injectId: followUpChoice!.optionIds.find((id) => id.endsWith('-a'))!,
    rationale: 'Private follow-up choice.',
  });
  const follow = send([participant.id]);
  const next = answer(follow.id, 'Ask the desk leads to check paper records.');
  close(follow.id, next.id);
  const current = send();
  const response = answer(current.id, 'Maintain the hold.');
  return {
    store,
    service,
    actor,
    runId,
    first,
    final,
    next,
    participant,
    exercises,
    outcomes,
    input: command(current.id, response.id),
  };
}

test('preview, saved input and AI job use the exact final shared replies and nothing from private reviews', (t) => {
  const { service, actor, runId, first, final, next, input, participant, outcomes, exercises } =
    revised(t);
  const before = outcomes.team(participant, 'technical', runId);
  const preview = service.preview(actor, runId, input);
  const packet = JSON.parse(preview.data) as InterpretationInput;
  assert.deepEqual(
    packet.previousDecisions,
    [final, next].map(({ actions, rationale, informationRequests }, i) => ({
      update: 1,
      followUp: i === 1,
      actions,
      rationale,
      informationRequests,
    })),
  );
  for (const hidden of [
    first.id,
    final.id,
    runId,
    participant.id,
    'Withdrawn decision.',
    'Private review note.',
    'Private gap.',
    'Private follow-up choice.',
    'STORY_1',
    'FOLLOW_UP_1A',
    'FOLLOW_UP_1B',
  ])
    assert(!preview.data.includes(hidden));
  assert.throws(() => service.preview(participant, runId, input), { status: 403 });
  const saved = service.request(actor, runId, input, undefined, approval(preview.hash));
  assert.deepEqual(saved.record.input, packet);
  const job = service.claim()!;
  assert.deepEqual(job.input, packet);
  assert.equal(job.promptVersion, 'response-interpretation-20');
  assert.throws(() => service.get(participant, runId, saved.record.id), { status: 403 });
  assert.deepEqual(outcomes.team(participant, 'technical', runId), before);
  assert(
    !JSON.stringify(exercises.inbox(participant, 'technical', runId)).includes('previousDecisions'),
  );
});

test('a response to an unasked assessment is not sent as earlier decision evidence', (t) => {
  const { service, actor, runId, input, final } = revised(t, true);
  const packet = JSON.parse(service.preview(actor, runId, input).data) as InterpretationInput;
  assert.deepEqual(
    packet.previousDecisions?.map((item) => item.actions),
    [final.actions],
  );
});

test('a completed exercise still excludes later updates, acknowledgements and unanswered questions', (t) => {
  const { store, service } = setup(t);
  const { actor, runId } = prepareInterpretationRun(store, true, undefined, [3], withFollowUps());
  const releases = store.exercises.releases(runId);
  function preview(index: number) {
    const id = releases[index]!.id;
    return JSON.parse(
      service.preview(actor, runId, command(id, store.outcomes.responses(id).at(-1)!.id)).data,
    ) as InterpretationInput;
  }
  assert.deepEqual(preview(0).previousDecisions, []);
  assert.deepEqual(
    preview(5).previousDecisions?.map(({ update, followUp }) => [update, followUp]),
    [
      [1, false],
      [3, false],
    ],
  );
});

test('changing an earlier reply invalidates approval and pending work, without applying it twice', (t) => {
  const { store, service, actor, runId, first, input } = revised(t);
  const original = service.preview(actor, runId, input);
  const responses = store.outcomes.responses.bind(store.outcomes);
  let text = 'Revised decision.';
  t.mock.method(store.outcomes, 'responses', (id: string) => {
    const rows = responses(id);
    if (id === first.id) rows.at(-1)!.actions = text;
    return rows;
  });
  const revisedPreview = service.preview(actor, runId, input);
  assert.notEqual(original.hash, revisedPreview.hash);
  assert.throws(() => service.request(actor, runId, input, undefined, approval(original.hash)), {
    code: 'AI_REVIEW_REQUIRED',
  });
  assert.equal(store.interpretations.list().length, 0);
  const queued = service.request(actor, runId, input, undefined, approval(revisedPreview.hash));
  text = 'Another decision.';
  assert.equal(service.claim(), null);
  const replay = service.request(actor, runId, input, undefined, approval(original.hash));
  assert.equal(replay.record.id, queued.record.id);
  assert.equal(replay.stale, true);
  assert.equal(replay.record.status, 'failed');
  assert.equal(store.interpretations.list().length, 1);
});

test('approval also binds the closing record without including its identifier in the AI request', (t) => {
  const { store, service, actor, runId, first, input } = revised(t);
  const original = service.preview(actor, runId, input);
  const closure = store.outcomes.closure.bind(store.outcomes);
  t.mock.method(store.outcomes, 'closure', (id: string) => {
    const row = closure(id);
    if (row && id === first.id) row.id = 'different-closure';
    return row;
  });
  const changed = service.preview(actor, runId, input);
  assert.equal(original.data, changed.data);
  assert.equal(original.prompt, changed.prompt);
  assert.notEqual(original.hash, changed.hash);
  assert.throws(() => service.request(actor, runId, input, undefined, approval(original.hash)), {
    code: 'AI_REVIEW_REQUIRED',
  });
  assert.equal(service.claim(), null);
});

test('invalid closure links or an answer from another exercise cannot become prior evidence', (t) => {
  const { store, service, actor, runId, first, input } = revised(t);
  const closure = store.outcomes.closure.bind(store.outcomes);
  const broken = t.mock.method(store.outcomes, 'closure', (id: string) => {
    const row = closure(id);
    if (row && id === first.id) row.dispositionId = 'different-review';
    return row;
  });
  assert.throws(() => service.preview(actor, runId, input), { status: 409 });
  broken.mock.restore();
  const responses = store.outcomes.responses.bind(store.outcomes);
  t.mock.method(store.outcomes, 'responses', (id: string) => {
    const rows = responses(id);
    if (id === first.id) rows.at(-1)!.runId = 'another-exercise';
    return rows;
  });
  assert.throws(() => service.preview(actor, runId, input), { status: 409 });
  assert.equal(store.interpretations.list().length, 0);
});

test('a repeated update or changed approval cannot supply an earlier decision', (t) => {
  const { store, service, actor, runId, first, input } = revised(t);
  const releases = store.exercises.releases(runId);
  const duplicate = t.mock.method(store.exercises, 'releases', () => [first, ...releases]);
  assert.throws(() => service.preview(actor, runId, input), { status: 409 });
  duplicate.mock.restore();
  const read = store.exercises.approval.bind(store.exercises);
  t.mock.method(store.exercises, 'approval', (id: string) => {
    const row = read(id);
    if (row && id === first.approvalId) row.contentHash = '0'.repeat(64);
    return row;
  });
  assert.throws(() => service.preview(actor, runId, input), { status: 409 });
});

test('manual, development, holdout and historical records retain their original history-free contracts', (t) => {
  const { store, service, actor, runId, input, exercises } = revised(t);
  const manual = service.request(actor, runId, {
    ...input,
    commandId: randomUUID(),
    mode: 'manual',
  });
  assert.equal('previousDecisions' in manual.record.input, false);
  for (const purpose of ['development', 'holdout'] as const) {
    const saved = service.request(
      actor,
      runId,
      { ...input, commandId: randomUUID() },
      {
        purpose,
        caseId: 'test-' + purpose,
        response: {
          actions: 'Separate test.',
          rationale: 'Not the team answer.',
          informationRequests: '',
        },
      },
    );
    assert.equal('previousDecisions' in saved.record.input, false);
    assert.equal(saved.stale, false);
    store.interpretations.recover(true);
  }
  const { packageHash, assignmentHash } = exercises.review(actor, 'technical', runId);
  const historic = {
    ...manual.record,
    id: 'earlier-request',
    status: 'queued' as const,
    sourceHash: fingerprint({
      release: store.exercises.releases(runId).at(-1),
      response: store.outcomes.responses(input.releaseId).at(-1),
      input: manual.record.input,
      packageHash,
      assignmentHash,
    }),
  };
  store.interpretations.save(historic);
  store.exercises.saveCommand(
    runId,
    input.commandId,
    fingerprint({
      operation: 'interpretation-request',
      actorId: actor.id,
      input,
      evaluation: null,
    }),
    { id: historic.id },
  );
  const replay = service.request(actor, runId, input, undefined, () =>
    assert.fail('A replay must not make another request.'),
  );
  assert.equal(replay.stale, false);
  assert.deepEqual(replay.record, historic);
  assert.deepEqual(service.claim()?.input, historic.input);
});
