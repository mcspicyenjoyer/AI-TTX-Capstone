import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test, type TestContext } from 'node:test';
import {
  assessmentActions,
  decisionEvidenceActions as wording,
} from '../src/server/exercise-wording.js';
import { packagePlayers } from '../src/server/generation-service.js';
import { InterpretationService } from '../src/server/interpretation-service.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import { AarService } from '../src/server/aar-service.js';
import { Store } from '../src/server/storage.js';
import { withFollowUps } from './generation-fixture.js';
import { fakeHostedInterpretation, startInterpretationRun } from './interpretation-fixture.js';

function setup(t: TestContext, plan: ReturnType<typeof withFollowUps>) {
  const store = new Store(':memory:');
  t.after(() => store.close());
  for (const id of ['facilitator', ...packagePlayers.map((p) => p.actorId)])
    store.addActor(
      { id, displayName: id, role: id === 'facilitator' ? 'facilitator' : 'participant' },
      id,
      'not-a-login',
    );
  const { actor, runId, state, exercises, outcomes } = startInterpretationRun(store, plan);
  const interpreter = new InterpretationService(store, true);
  const args = [actor, 'technical', runId] as const;
  const review = () => exercises.review(...args);
  function approve(recipientIds: string[]) {
    const { nextInject, package: pkg, packageHash } = review();
    const inject = pkg.injects.find((i) => i.id === nextInject!.id)!;
    return exercises.approve(...args, {
      ...state(),
      packageHash,
      injectId: inject.id,
      injectRevisionId: inject.revisionId,
      contentHash: nextInject!.contentHash,
      recipientIds,
    }).id;
  }
  const release = (approvalId: string) => exercises.release(...args, { ...state(), approvalId });
  function answer(releaseId: string, playerId: string) {
    const response = outcomes.respond(store.actor(playerId)!, 'technical', runId, {
      ...state(),
      releaseId,
      previousResponseId: null,
      actions: 'We would wait for approval.',
      rationale: 'Avoid disruption.',
      informationRequests: 'Who can approve?',
    });
    const request = (mode: 'manual' | 'ai') =>
      interpreter.request(actor, runId, {
        commandId: randomUUID(),
        releaseId,
        responseId: response.id,
        mode,
      }).record.input;
    const close = () => {
      const disposition = outcomes.disposition(...args, {
        ...state(),
        releaseId,
        responseId: response.id,
        decision: 'reviewed',
        observations: 'A hold was proposed.',
        unresolvedGaps: 'No decision yet.',
      });
      outcomes.close(...args, {
        ...state(),
        releaseId,
        dispositionId: disposition.id,
        rationale: 'Discussion closed.',
      });
    };
    return { request, close };
  }
  return { store, interpreter, args, review, approve, release, answer, exercises, outcomes, state };
}

for (let mask = 1; mask < 2 ** packagePlayers.length; mask++) {
  const audience = packagePlayers.filter((_, i) => mask & (1 << i));
  const ids = audience.map((p) => p.actorId);
  test('assess only questions released to ' + ids.join(', '), (t) => {
    const plan = withFollowUps();
    const first = plan.positions[0]!;
    // Criteria can be in a different order from actions. Match by key, not array index.
    first.evaluationCriteria.reverse();
    const { store, interpreter, review, approve, release, answer, exercises, args } = setup(
      t,
      plan,
    );
    const roles = audience.map((p) => p.roleId);
    const asked = new Set(
      first.messages.filter((m) => roles.includes(m.roleId)).flatMap((m) => m.questions),
    );
    const included = first.expectedActions.filter((key) => asked.has(key));
    const excluded = first.expectedActions
      .filter((key) => !asked.has(key))
      .map((key) => wording[key][1]);
    assert.deepEqual(
      review().nextInject!.assessment,
      first.expectedActions.map((key) => ({
        action: wording[key][1],
        roleIds: first.messages.filter((m) => m.questions.includes(key)).map((m) => m.roleId),
      })),
    );
    const previous = approve(packagePlayers.map((p) => p.actorId));
    const current = approve(ids);
    assert.throws(() => release(previous), /Approve the current version/);
    const sent = release(current);
    assert.deepEqual(sent.unassessedActions ?? [], excluded);
    assert.deepEqual(review().releases[0], sent);
    for (const { actorId, roleId } of packagePlayers) {
      const inbox = exercises.inbox(store.actor(actorId)!, args[1], args[2]);
      assert.equal(inbox.length, ids.includes(actorId) ? 1 : 0);
      assert.doesNotMatch(JSON.stringify(inbox), /unassessedActions|assessment|evaluationCriteria/);
      if (inbox.length) {
        const questions = first.messages.find((m) => m.roleId === roleId)!.questions;
        for (const key of first.expectedActions)
          assert.equal(inbox[0]!.body.includes(assessmentActions[key][0]), questions.includes(key));
      }
    }
    const { request } = answer(sent.id, ids[0]!);
    const manual = request('manual');
    assert.deepEqual(
      manual.expectedActions.map((a) => a.key),
      included,
    );
    assert.deepEqual(new Set(manual.releasedRoleBodies.map((r) => r.roleId)), new Set(roles));
    assert.deepEqual(
      new Set(manual.evaluationCriteria),
      new Set(included.map((key) => wording[key][2])),
    );
    assert.equal('previousDecisions' in manual, false);
    const assisted = request('ai');
    assert.deepEqual(assisted, { ...manual, previousDecisions: [] });
    const job = interpreter.claim()!;
    assert.deepEqual(job.input, assisted);
    assert.equal(job.input.followUps?.length ?? 0, asked.has('obtain-isolation-authority') ? 2 : 0);
    const plain = fakeHostedInterpretation(job.input);
    const output = job.input.followUps
      ? {
          actions: plain.actions,
          summary: plain.summary,
          risks: plain.risks,
          responseFit: plain.responseFit,
          branchChecks: [
            { key: 'scope', status: 'omitted', evidence: null },
            {
              key: 'authority',
              status: 'supported',
              evidence: { field: 'actions', quote: 'We would wait for approval.' },
            },
          ],
        }
      : plain;
    assert.equal(
      interpreter.complete({ id: job.id, failed: false, output, inputTokens: 1, outputTokens: 1 })
        .saved,
      true,
    );
    const { record } = interpreter.get(args[0], args[2], job.id);
    assert.deepEqual(record.responseFit, plain.responseFit);
    assert.equal(
      record.proposal!.recommendedFollowUpId,
      job.input.followUps?.find((item) => item.option === 'b')?.id ?? null,
    );
    assert.equal(!!record.branchChecks, asked.has('obtain-isolation-authority'));
  });
}

test('the final record keeps audience exclusions separate from response gaps', (t) => {
  const { store, args, review, approve, release, answer, exercises, state, outcomes } = setup(
    t,
    withFollowUps(),
  );
  const player = 'player-it';
  for (let i = 0; i < 5; i++) {
    const sent = release(approve(i ? packagePlayers.map((p) => p.actorId) : [player]));
    answer(sent.id, player).close();
    const { packageHash, followUpChoice } = review();
    if (followUpChoice) {
      exercises.selectFollowUp(...args, {
        ...state(),
        packageHash,
        parentReleaseId: sent.id,
        injectId: followUpChoice.optionIds[0]!,
        rationale: 'Facilitator selection for the record test.',
      });
      const info = release(approve([player]));
      outcomes.acknowledge(...args, { ...state(), releaseId: info.id, note: 'Read.' });
    }
  }
  outcomes.complete(...args, { ...state(), rationale: 'Discussion complete.' });
  const { report, hash } = new RecordReportService(store).capture(args[0], args[2], randomUUID());
  const exclusions = report.records.flatMap((r) =>
    r.fields.filter((f) => f.label === 'notAssessed'),
  );
  assert.equal(exclusions.length, 1);
  assert.deepEqual(exclusions[0]!.citations, [review().releases[0]!.id]);
  assert.match(exclusions[0]!.value, /Not a team omission/);
  assert.ok(exclusions[0]!.value.includes(wording['establish-scope'][1]));
  assert.ok(!exclusions[0]!.value.includes(wording['preserve-evidence'][1]));
  const text = new AarService(store).worksheet(args[0], args[2], {
    snapshotId: report.id,
    snapshotHash: hash,
  });
  assert.match(text, /establish-scope \/ Not assessed: no matching question/);
  assert.match(text, /preserve-evidence \/ No reviewed label/);
  assert.match(text, /Facilitator selection for the record test/);
  assert.equal(text.match(/^Information only\./gm)?.length, 3);
});

for (const mode of ['information-only', 'required', 'unasked'] as const) {
  test('follow-up assessment uses its own audience: ' + mode, (t) => {
    const plan = withFollowUps();
    const option = plan.followUps![0]!;
    if (mode !== 'information-only') {
      option.response = 'required';
      option.expectedActions =
        mode === 'required' ? ['establish-scope', 'preserve-evidence'] : ['preserve-evidence'];
      option.evaluationCriteria = [...option.expectedActions];
      for (const message of option.messages)
        message.questions = [
          message.roleId === 'business-leadership' ? 'establish-scope' : 'preserve-evidence',
        ];
    }
    const { review, approve, release, answer, exercises, args, state, outcomes } = setup(t, plan);
    const player = 'player-business';
    const first = release(approve(['player-it']));
    const initial = answer(first.id, 'player-it');
    assert.equal(initial.request('manual').followUps, undefined);
    initial.close();
    const { packageHash, followUpChoice } = review();
    exercises.selectFollowUp(...args, {
      ...state(),
      packageHash,
      parentReleaseId: first.id,
      injectId: followUpChoice!.optionIds.find((id) => id.endsWith('-a'))!,
      rationale: 'The team proposed a hold.',
    });
    const sent = release(approve([player]));
    if (mode === 'information-only') {
      assert.equal(sent.unassessedActions, undefined);
      outcomes.acknowledge(...args, { ...state(), releaseId: sent.id, note: 'Update noted.' });
    } else {
      assert.deepEqual(sent.unassessedActions, [wording['preserve-evidence'][1]]);
      const { request, close } = answer(sent.id, player);
      if (mode === 'unasked') {
        assert.throws(() => request('manual'), /No assessment questions/);
        assert.throws(() => request('ai'), /No assessment questions/);
      } else {
        assert.deepEqual(
          request('manual').expectedActions.map((a) => a.key),
          ['establish-scope'],
        );
      }
      close();
    }
    assert.equal(review().nextInject!.id, 'position-2');
  });
}
