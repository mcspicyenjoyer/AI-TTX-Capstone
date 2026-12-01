import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { buildApp } from '../src/server/app.js';
import { ExerciseService } from '../src/server/exercise-service.js';
import { packagePlayers } from '../src/server/generation-service.js';
import { OutcomeService } from '../src/server/outcome-service.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import { Store } from '../src/server/storage.js';
import { generationTarget, withFollowUps } from './generation-fixture.js';
import { prepareInterpretationRun } from './interpretation-fixture.js';

const privateMarkers = ['LEADERSHIP_ONLY', 'ENGINEERING_ONLY', 'IT_ONLY'];

test('all eight routes from one frozen ransomware package preserve roles, rounds and the record', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'ttx-branch-paths-'));
  try {
    const seedFile = join(directory, 'ttx.sqlite');
    const app = await buildApp({
      dataDirectory: directory,
      publicPort: 3000,
      packageTarget: generationTarget,
    });
    const seed = new Store(seedFile);
    let runId: string, packageHash: string;
    try {
      const initial = prepareInterpretationRun(
        seed,
        false,
        undefined,
        [],
        withFollowUps(),
        undefined,
        undefined,
        (id) => {
          for (const { actorId } of packagePlayers)
            assert.deepEqual(
              new ExerciseService(seed).inbox(seed.actor(actorId)!, 'technical', id),
              [],
            );
        },
      );
      runId = initial.runId;
      const review = initial.exercises.review(initial.actor, 'technical', runId);
      assert.equal(review.package.injects.length, 11);
      packageHash = review.packageHash;
    } finally {
      seed.close();
      await app.close();
    }

    // Fork the same closed SQLite checkpoint after the first response but before any choice.
    // These are predetermined control paths, not assessments of the fixture team's answers.
    for (const route of ['aaa', 'aab', 'aba', 'abb', 'baa', 'bab', 'bba', 'bbb']) {
      await t.test(route.toUpperCase(), () => {
        const path = join(directory, route + '.sqlite');
        copyFileSync(seedFile, path);
        const store = new Store(path);
        try {
          replay(store, runId, packageHash, route);
        } finally {
          store.close();
        }
      });
    }
  } finally {
    assert(resolve(directory).startsWith(join(resolve(tmpdir()), 'ttx-branch-paths-')));
    rmSync(directory, { recursive: true, force: true });
  }
});

function replay(store: Store, runId: string, packageHash: string, route: string) {
  const actor = store.loginIdentity('facilitator')!.actor;
  const exercises = new ExerciseService(store);
  const outcomes = new OutcomeService(store, exercises);
  const review = () => exercises.review(actor, 'technical', runId);
  const state = () => ({
    expectedRunRevision: store.exercises.run(runId)!.revision,
    idempotencyKey: randomUUID(),
  });
  const expected = [
    'position-1',
    'position-1-' + route[0],
    'position-2',
    'position-3',
    'position-3-' + route[1],
    'position-4',
    'position-5',
    'position-5-' + route[2],
  ];
  const initial = review();
  assert.equal(initial.packageHash, packageHash);
  const injects = new Map(initial.package.injects.map((item) => [item.id, item]));
  const checkInboxes = (count: number) => {
    for (const [roleIndex, { actorId, roleId }] of packagePlayers.entries()) {
      const inbox = exercises.inbox(store.actor(actorId)!, 'technical', runId);
      assert.deepEqual(
        inbox.map((item) => item.injectId),
        expected.slice(0, count),
      );
      for (const item of inbox) {
        const frozen = injects.get(item.injectId)!;
        assert.equal(item.body, frozen.roleBodies!.find((entry) => entry.roleId === roleId)!.body);
        for (const [i, marker] of privateMarkers.entries())
          assert.equal(item.body.includes(marker), i === roleIndex);
        assert.ok(!item.body.includes('ACTOR_ONLY'));
        if (item.injectId === 'position-1')
          assert.equal(item.body.includes('STORY_1:'), roleId === 'engineering-projects');
      }
    }
  };
  const initialRelease = store.exercises.releases(runId)[0]!;
  for (const [index, injectId] of expected.entries()) {
    const inject = injects.get(injectId)!;
    let release = initialRelease;
    if (index > 0) {
      if (inject.followUpOf) {
        const choice = review().followUpChoice!;
        assert.ok(choice.optionIds.includes(injectId));
        assert.equal(review().nextInject, null);
        exercises.selectFollowUp(actor, 'technical', runId, {
          ...state(),
          packageHash,
          parentReleaseId: choice.parentReleaseId,
          injectId,
          rationale: 'Predetermined routing rehearsal ' + route + '.',
        });
        checkInboxes(index);
      }
      const next = review().nextInject!;
      assert.equal(next.id, injectId);
      const approval = exercises.approve(actor, 'technical', runId, {
        ...state(),
        packageHash,
        injectId,
        injectRevisionId: inject.revisionId,
        contentHash: next.contentHash,
        recipientIds: packagePlayers.map((p) => p.actorId),
      });
      checkInboxes(index);
      const request = { ...state(), approvalId: approval.id };
      release = exercises.release(actor, 'technical', runId, request);
      assert.deepEqual(exercises.release(actor, 'technical', runId, request), release);
    }
    assert.equal(release.injectId, injectId);
    checkInboxes(index + 1);
    if (inject.followUpOf) {
      assert.equal(inject.followUpOf.response, 'information-only');
      outcomes.acknowledge(actor, 'technical', runId, {
        ...state(),
        releaseId: release.id,
        note: 'Facilitator acknowledgement for the routing rehearsal.',
      });
      assert.deepEqual(store.outcomes.responses(release.id), []);
    } else {
      const answer =
        index === 0
          ? store.outcomes.responses(release.id)[0]!
          : outcomes.respond(store.actor('player-business')!, 'technical', runId, {
              ...state(),
              releaseId: release.id,
              previousResponseId: null,
              actions: 'Hold pending a decision by the accountable owner.',
              rationale: 'This is a simulated decision, not evidence of completed work.',
              informationRequests: 'What evidence remains outstanding?',
            });
      const disposition = outcomes.disposition(actor, 'technical', runId, {
        ...state(),
        releaseId: release.id,
        responseId: answer.id,
        decision: 'reviewed',
        observations: 'Test response recorded; no performance judgement.',
        unresolvedGaps: '',
      });
      outcomes.close(actor, 'technical', runId, {
        ...state(),
        releaseId: release.id,
        dispositionId: disposition.id,
        rationale: 'Routing rehearsal.',
      });
    }
  }
  outcomes.complete(actor, 'technical', runId, {
    ...state(),
    rationale: 'Five main discussions and three information updates closed.',
  });
  const reports = new RecordReportService(store),
    command = randomUUID();
  const snapshot = reports.capture(actor, runId, command);
  assert.deepEqual(reports.capture(actor, runId, command), snapshot);
  const byKind = (kind: (typeof snapshot.report.records)[number]['kind']) =>
    snapshot.report.records.filter((item) => item.kind === kind);
  const values = (kind: (typeof snapshot.report.records)[number]['kind'], field: string) =>
    byKind(kind).map((item) => item.fields.find((f) => f.label === field)!.value);
  assert.deepEqual(values('release', 'injectId'), expected);
  assert.deepEqual(
    values('follow-up-selection', 'chosenInjectId'),
    expected.filter((id) => injects.get(id)!.followUpOf),
  );
  assert.deepEqual(
    byKind('follow-up-selection').map((item) => item.position),
    [1, 3, 5],
  );
  assert.equal(byKind('response').length, 5);
  assert.equal(byKind('closure').length, 8);
  assert.equal(byKind('completion').length, 1);
  const dispositions = values('disposition', 'responseId');
  assert.equal(dispositions.length, 8);
  assert.equal(dispositions.filter((value) => value === '[no response required]').length, 3);
  assert.ok(!dispositions.includes('[unanswered]'));
}
