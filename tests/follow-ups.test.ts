import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/server/app.js';
import { readPackage } from '../src/server/exercise-validation.js';
import { technicalPackage } from '../src/server/technical-fixture.js';
import { Store } from '../src/server/storage.js';
import {
  ReviewSchema,
  RunActivitySchema,
  type ExercisePackage,
  type Review,
} from '../src/contracts/exercise.js';
import { OutcomeReviewSchema } from '../src/contracts/outcomes.js';
import { readResponse } from '../src/ui/api.js';
import { prepareInterpretationRun } from './interpretation-fixture.js';
import { generationTarget } from './generation-fixture.js';

// A hand-written package: one inject with two approved follow-ups, then a closing inject.
// Option a is for information only; option b brings a new action and needs a team response.
const base = technicalPackage.injects[0]!;
const followUp = (option: 'a' | 'b', trigger: string) => ({
  ...base,
  id: `follow-${option}`,
  title: `Follow-up ${option.toUpperCase()}`,
  body: `SIMULATION. FOLLOW_${option.toUpperCase()}_ONLY: the supplier replies.`,
  followUpOf: {
    injectId: 'main-1',
    option,
    trigger,
    response: option === 'a' ? ('information-only' as const) : ('required' as const),
  },
});
const definition: ExercisePackage = {
  ...technicalPackage,
  id: 'follow-up-check',
  injects: [
    { ...base, id: 'main-1', title: 'Decision inject' },
    followUp('a', 'The team asked the supplier for evidence.'),
    followUp('b', 'The team did not ask for evidence.'),
    { ...base, id: 'main-2', title: 'Closing inject' },
  ],
};
const path = '/api/tracks/technical/runs/follow-up-run';
const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
let directory: string;
let app: FastifyInstance;
let cookies: Record<string, string>;

async function boot() {
  app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    packageTarget: generationTarget,
  });
  const codes = {
    ...JSON.parse(readFileSync(join(directory, 'demo-access.json'), 'utf8')),
    ...JSON.parse(readFileSync(join(directory, 'demo-track-access.json'), 'utf8')),
  };
  cookies = {};
  for (const username of Object.keys(codes)) {
    const response = await app.inject({
      method: 'POST',
      url: '/api/session',
      headers,
      payload: { username, accessCode: codes[username] },
    });
    assert.equal(response.statusCode, 200, response.body);
    cookies[username] = `ttx_session=${response.cookies[0]!.value}`;
  }
}
function query(url: string, payload?: Record<string, unknown>, actor = 'facilitator') {
  return app.inject({
    method: payload === undefined ? 'GET' : 'POST',
    url,
    headers: { ...headers, cookie: cookies[actor] ?? '' },
    ...(payload === undefined ? {} : { payload }),
  });
}
async function review(): Promise<Review> {
  const response = await query(`${path}/review`);
  assert.equal(response.statusCode, 200, response.body);
  return readResponse(ReviewSchema, response.json());
}
async function command(extra: Record<string, unknown> = {}) {
  return {
    expectedRunRevision: (await review()).run.revision,
    idempotencyKey: randomUUID(),
    ...extra,
  };
}
async function post(action: string, extra: Record<string, unknown> = {}, actor = 'facilitator') {
  return query(`${path}/${action}`, await command(extra), actor);
}
async function ok(action: string, extra: Record<string, unknown> = {}, actor = 'facilitator') {
  const response = await post(action, extra, actor);
  assert.equal(response.statusCode, 200, response.body);
  return response.json();
}
function database<T>(operation: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(join(directory, 'ttx.sqlite'));
  try {
    return operation(db);
  } finally {
    db.close();
  }
}
async function approveNext() {
  const view = await review();
  const inject = view.package.injects.find((item) => item.id === view.nextInject!.id)!;
  return ok('approvals', {
    packageHash: view.packageHash,
    injectId: inject.id,
    injectRevisionId: inject.revisionId,
    contentHash: view.nextInject!.contentHash,
    recipientIds: ['demo-participant'],
  });
}
async function releaseNext() {
  const approval = await approveNext();
  const response = await query(`${path}/releases`, {
    approvalId: approval.id,
    expectedRunRevision: approval.runRevision,
    idempotencyKey: randomUUID(),
  });
  assert.equal(response.statusCode, 200, response.body);
  return response.json();
}
// Closes the open inject with an explicit unanswered finding; no team answer is invented.
async function closeOpen() {
  const releaseId = (await review()).releases.at(-1)!.id;
  const disposition = await ok('dispositions', {
    releaseId,
    responseId: null,
    decision: 'reviewed',
    observations: 'No answer supplied in this engineering check.',
    unresolvedGaps: 'Unanswered; no successful response is inferred.',
  });
  await ok('closures', { releaseId, dispositionId: disposition.id, rationale: 'Carry the gap.' });
  return releaseId;
}
const choose = async (injectId: string, extra: Record<string, unknown> = {}) => {
  const view = await review();
  return {
    packageHash: view.packageHash,
    parentReleaseId: view.followUpChoice?.parentReleaseId ?? view.releases[0]!.id,
    injectId,
    rationale: 'The team asked for supplier evidence before deciding.',
    ...extra,
  };
};

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'ttx-follow-up-test-'));
  await boot();
  const members = (await query('/api/tracks/technical/runs/technical-check-01/review')).json()
    .members;
  const store = new Store(join(directory, 'ttx.sqlite'));
  try {
    store.transaction(() => {
      store.exercises.seedPackage(definition);
      store.exercises.seedRun('follow-up-run', definition, members);
    });
  } finally {
    store.close();
  }
  const profile = (await query('/api/profiles/example-sme-01/revisions/profile-r1')).json();
  assert.equal(
    (
      await query('/api/profile-confirmations', {
        profileId: 'example-sme-01',
        revisionId: 'profile-r1',
        contentHash: profile.contentHash,
        acknowledgeUncertainties: true,
      })
    ).statusCode,
    200,
  );
  const view = await review();
  await ok('step0', {
    packageHash: view.packageHash,
    assignmentHash: view.assignmentHash,
    respondentIds: ['demo-participant', 'demo-observer'],
    firstContact: 'Controller.',
    contactRoute: 'Synthetic card.',
    fallback: 'Alternate controller route.',
    decision: 'ready',
    rationale: 'Both fixture roles represented.',
  });
  await ok('start', {
    packageHash: view.packageHash,
    assignmentHash: view.assignmentHash,
    acknowledgeBriefing: true,
    acknowledgeGaps: true,
    acknowledgeSimulation: true,
  });
});
afterEach(async () => {
  await app.close();
  rmSync(directory, { recursive: true, force: true });
});

test('package validation requires exactly options a and b on a main inject', () => {
  const [main, a, b, last] = definition.injects as [
    ExercisePackage['injects'][number],
    ExercisePackage['injects'][number],
    ExercisePackage['injects'][number],
    ExercisePackage['injects'][number],
  ];
  const withInjects = (injects: ExercisePackage['injects']) => ({ ...definition, injects });
  assert.equal(readPackage(definition).injects.length, 4);
  // A package without follow-ups is unchanged.
  assert.equal(readPackage(technicalPackage).injects.length, 1);
  assert.throws(() => readPackage(withInjects([main, a, last])), /exactly options a and b/);
  assert.throws(
    () =>
      readPackage(withInjects([main, a, { ...b, followUpOf: { ...b.followUpOf!, option: 'a' } }])),
    /exactly options a and b/,
  );
  assert.throws(
    () =>
      readPackage(
        withInjects([
          main,
          a,
          b,
          { ...a, id: 'follow-c', followUpOf: { ...a.followUpOf!, option: 'b' } },
        ]),
      ),
    /exactly options a and b/,
  );
  assert.throws(
    () =>
      readPackage(
        withInjects([main, a, { ...b, followUpOf: { ...b.followUpOf!, injectId: 'absent' } }]),
      ),
    /must belong to a main inject/,
  );
  // A follow-up cannot have follow-ups of its own.
  assert.throws(
    () =>
      readPackage(
        withInjects([
          main,
          a,
          b,
          { ...a, id: 'nested-a', followUpOf: { ...a.followUpOf!, injectId: 'follow-a' } },
          { ...b, id: 'nested-b', followUpOf: { ...b.followUpOf!, injectId: 'follow-a' } },
        ]),
      ),
    /must belong to a main inject/,
  );
  assert.throws(() =>
    readPackage(withInjects([main, a, { ...b, followUpOf: { ...b.followUpOf!, trigger: ' ' } }])),
  );
  // Every follow-up states whether it takes a response, and an information-only one has
  // nothing to assess.
  const unstated: Record<string, unknown> = { ...b.followUpOf! };
  delete unstated.response;
  assert.throws(() =>
    readPackage(withInjects([main, a, { ...b, followUpOf: unstated } as typeof b, last])),
  );
  for (const extra of [
    { expectedActions: ['Ask for evidence.'] },
    { evaluationCriteria: ['Evidence requested.'] },
    { decisionPoint: 'containment' },
  ])
    assert.throws(
      () => readPackage(withInjects([main, { ...a, ...extra }, b, last])),
      /information-only follow-up cannot carry/,
    );
  assert.equal(
    readPackage(withInjects([main, a, { ...b, expectedActions: ['Ask for evidence.'] }, last]))
      .injects.length,
    4,
  );
});

test('a generated package takes two follow-ups at every decision inject or none at all', () => {
  const store = new Store(join(directory, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store);
    const run = store.exercises.run(context.runId)!;
    const generated = store.exercises.package(run.packageId, run.packageRevisionId).definition;
    const decisions = generated.injects.filter((inject) => inject.decisionPoint);
    assert.equal(decisions.length, 3);
    // Option a is information-only and so has no actions or criteria; option b keeps them.
    const options = (parent: ExercisePackage['injects'][number]) =>
      (['a', 'b'] as const).map((option) => {
        const item: ExercisePackage['injects'][number] = {
          ...parent,
          id: `${parent.id}-${option}`,
          decisionPoint: null,
          followUpOf: {
            injectId: parent.id,
            option,
            trigger: `Trigger ${option}.`,
            response: option === 'a' ? 'information-only' : 'required',
          },
        };
        if (option === 'a') {
          delete item.expectedActions;
          delete item.evaluationCriteria;
        }
        return item;
      });
    const all = [...generated.injects, ...decisions.flatMap(options)];
    assert.equal(readPackage({ ...generated, injects: all }).injects.length, 11);
    // Five main injects stay required; follow-ups do not count towards them.
    assert.throws(
      () => readPackage({ ...generated, injects: all.filter((item) => item.position !== 5) }),
      /Generated package content is incomplete/,
    );
    // Every decision inject needs its pair once any follow-up exists.
    assert.throws(
      () =>
        readPackage({
          ...generated,
          injects: all.filter((item) => item.followUpOf?.injectId !== decisions[2]!.id),
        }),
      /Generated package content is incomplete/,
    );
    const plain = generated.injects.find((inject) => !inject.decisionPoint)!;
    assert.throws(
      () => readPackage({ ...generated, injects: [...all, ...options(plain)] }),
      /Generated package content is incomplete/,
    );
    assert.throws(
      () =>
        readPackage({
          ...generated,
          injects: all.map((item) => (item.followUpOf ? { ...item, position: 5 } : item)),
        }),
      /Generated package content is incomplete/,
    );
    assert.throws(
      () =>
        readPackage({
          ...generated,
          injects: all.map((item) => {
            if (item.followUpOf?.response !== 'required') return item;
            const rest = { ...item };
            delete rest.expectedActions;
            return rest;
          }),
        }),
      /Generated package content is incomplete/,
    );
    // An information-only follow-up still needs its three role messages and grounding.
    assert.throws(
      () =>
        readPackage({
          ...generated,
          injects: all.map((item) => {
            if (item.followUpOf?.response !== 'information-only') return item;
            const rest = { ...item };
            delete rest.groundingClaimIds;
            return rest;
          }),
        }),
      /Generated package content is incomplete/,
    );
  } finally {
    store.close();
  }
});

test('the facilitator chooses one approved follow-up after closure; the other is never released', async () => {
  let view = await review();
  assert.equal(view.nextInject!.id, 'main-1');
  assert.equal(view.followUpChoice, null);
  await releaseNext();
  // No choice is offered, and none is accepted, while the parent inject is still open.
  view = await review();
  assert.equal(view.nextInject, null);
  assert.equal(view.followUpChoice, null);
  assert.equal((await post('follow-ups', await choose('follow-a'))).statusCode, 409);
  const parentReleaseId = await closeOpen();

  view = await review();
  assert.equal(view.nextInject, null);
  assert.deepEqual(view.followUpChoice, {
    parentInjectId: 'main-1',
    parentReleaseId,
    optionIds: ['follow-a', 'follow-b'],
    selectedInjectId: null,
    recommendation: null,
  });
  // Nothing can be approved, released or completed past an unanswered choice.
  for (const id of ['follow-a', 'main-2']) {
    const inject = view.package.injects.find((item) => item.id === id)!;
    const refused = await post('approvals', {
      packageHash: view.packageHash,
      injectId: inject.id,
      injectRevisionId: inject.revisionId,
      contentHash: '0'.repeat(64),
      recipientIds: ['demo-participant'],
    });
    assert.equal(refused.statusCode, 409);
    assert.match(refused.json().error.message, /Choose the follow-up/);
  }
  assert.equal((await post('complete', { rationale: 'Too early.' })).statusCode, 409);
  const outcomes = async () =>
    readResponse(OutcomeReviewSchema, (await query(`${path}/outcomes`)).json());
  assert.equal((await outcomes()).canComplete, false);

  // Only this package's two options for this parent are accepted, from the facilitator.
  for (const wrong of [
    await choose('main-2'),
    await choose('absent'),
    await choose('follow-a', { parentReleaseId: 'release-absent' }),
    await choose('follow-a', { packageHash: 'f'.repeat(64) }),
  ])
    assert.equal((await post('follow-ups', wrong)).statusCode, 409);
  assert.equal(
    (await post('follow-ups', await choose('follow-a', { rationale: ' ' }))).statusCode,
    400,
  );
  assert.equal((await post('follow-ups', await choose('follow-a'), 'participant')).statusCode, 403);
  assert.equal((await review()).followUpSelections.length, 0);

  const request = await command(await choose('follow-b'));
  const first = await query(`${path}/follow-ups`, request);
  assert.equal(first.statusCode, 200, first.body);
  // An exact retry returns the same record; the key cannot carry different content.
  assert.deepEqual((await query(`${path}/follow-ups`, request)).json(), first.json());
  assert.equal(
    (await query(`${path}/follow-ups`, { ...request, injectId: 'follow-a' })).statusCode,
    409,
  );
  view = await review();
  assert.equal(view.nextInject!.id, 'follow-b');
  assert.equal(view.followUpChoice!.selectedInjectId, 'follow-b');
  assert.equal(view.followUpSelections.length, 1);
  assert.equal(view.followUpSelections[0]!.parentInjectId, 'main-1');
  assert.equal(view.followUpSelections[0]!.actorId, 'demo-facilitator');

  // A later choice is allowed until release, and makes the earlier approval stale.
  const stale = await approveNext();
  assert.equal((await review()).approval!.injectId, 'follow-b');
  await ok('follow-ups', await choose('follow-a'));
  view = await review();
  assert.equal(view.approval, null);
  assert.equal(view.nextInject!.id, 'follow-a');
  assert.equal(view.followUpSelections.length, 2);
  assert.equal(
    (
      await query(`${path}/releases`, {
        approvalId: stale.id,
        expectedRunRevision: view.run.revision,
        idempotencyKey: randomUUID(),
      })
    ).statusCode,
    409,
  );
  await releaseNext();
  // Once released, the choice is fixed.
  assert.equal((await post('follow-ups', await choose('follow-b'))).statusCode, 409);
  assert.equal((await review()).followUpChoice, null);

  // The participant receives the parent and the chosen follow-up, never the other option.
  const inbox = (await query(`${path}/inbox`, undefined, 'participant')).json();
  assert.deepEqual(
    inbox.map((item: { injectId: string }) => item.injectId),
    ['main-1', 'follow-a'],
  );
  assert.doesNotMatch(JSON.stringify(inbox), /FOLLOW_B_ONLY|Follow-up B/);
  assert.equal((await query(`${path}/review`, undefined, 'participant')).statusCode, 403);
  assert.doesNotMatch(
    (await query(`${path}/team-responses`, undefined, 'participant')).body,
    /FOLLOW_B_ONLY|follow-b/,
  );

  // An information-only follow-up takes no team response and no separate review; one
  // facilitator acknowledgement closes it.
  const followRelease = (await review()).releases.at(-1)!.id;
  const answer = {
    releaseId: followRelease,
    previousResponseId: null,
    actions: 'Review the supplier evidence with the incident lead.',
    rationale: 'The follow-up supplied what the team asked for.',
    informationRequests: '',
  };
  const refusedAnswer = await post('team-responses', answer, 'participant');
  assert.equal(refusedAnswer.statusCode, 409);
  assert.match(refusedAnswer.json().error.message, /information only/);
  assert.equal(
    (
      await post('dispositions', {
        releaseId: followRelease,
        responseId: null,
        decision: 'reviewed',
        observations: 'Read.',
        unresolvedGaps: 'None.',
      })
    ).statusCode,
    409,
  );
  let positions = (await outcomes()).positions;
  assert.deepEqual(
    positions.map((item) => [item.responseExpected, item.closed, item.responses.length]),
    [
      [true, true, 0],
      [false, false, 0],
    ],
  );
  const team = (await query(`${path}/team-responses`, undefined, 'participant')).json();
  assert.equal(team.positions[1].responseExpected, false);
  const note = { releaseId: followRelease, note: 'Read aloud; the team noted the reply.' };
  assert.equal((await post('acknowledgements', note, 'participant')).statusCode, 403);
  assert.equal((await post('acknowledgements', { ...note, note: ' ' })).statusCode, 400);
  // A main inject cannot be closed this way.
  assert.equal(
    (await post('acknowledgements', { ...note, releaseId: parentReleaseId })).statusCode,
    409,
  );
  const acknowledge = await command(note);
  const closed = await query(`${path}/acknowledgements`, acknowledge);
  assert.equal(closed.statusCode, 200, closed.body);
  assert.deepEqual((await query(`${path}/acknowledgements`, acknowledge)).json(), closed.json());
  assert.equal((await post('acknowledgements', note)).statusCode, 409);
  positions = (await outcomes()).positions;
  assert.equal(positions[1]!.closed, true);
  assert.equal(positions[1]!.responses.length, 0);
  // The record says what happened: a note, no response, and no gap implied.
  assert.equal(positions[1]!.dispositions.length, 1);
  assert.equal(positions[1]!.dispositions[0]!.responseId, null);
  assert.equal(positions[1]!.dispositions[0]!.observations, note.note);
  assert.equal(positions[1]!.dispositions[0]!.unresolvedGaps, '');
  assert.equal(positions[1]!.closure!.dispositionId, positions[1]!.dispositions[0]!.id);
  assert.match(positions[1]!.closure!.rationale, /no team response was required/);
  view = await review();
  assert.equal(view.nextInject!.id, 'main-2');
  assert.equal(view.followUpChoice, null);
  assert.equal((await outcomes()).canComplete, false);
  await releaseNext();
  await closeOpen();
  view = await review();
  assert.equal(view.nextInject, null);
  assert.equal((await outcomes()).canComplete, true);
  const completion = await ok('complete', {
    rationale: 'Both main injects and the chosen follow-up closed.',
  });
  assert.equal(completion.closureIds.length, 3);
  assert.deepEqual(
    database((db) =>
      db
        .prepare(
          "SELECT inject_id FROM inject_releases WHERE run_id = 'follow-up-run' ORDER BY rowid",
        )
        .all()
        .map((row) => row.inject_id),
    ),
    ['main-1', 'follow-a', 'main-2'],
  );
  const activity = readResponse(RunActivitySchema, (await query(`${path}/activity`)).json());
  assert.equal(activity.filter((event) => event.kind === 'follow-up-selected').length, 2);
});

test('a follow-up marked as needing a response is answered and reviewed like any inject', async () => {
  await releaseNext();
  await closeOpen();
  await ok('follow-ups', await choose('follow-b'));
  await releaseNext();
  const releaseId = (await review()).releases.at(-1)!.id;
  const outcomes = async () =>
    readResponse(OutcomeReviewSchema, (await query(`${path}/outcomes`)).json());
  assert.equal((await outcomes()).positions[1]!.responseExpected, true);
  const refused = await post('acknowledgements', { releaseId, note: 'Read.' });
  assert.equal(refused.statusCode, 409);
  assert.match(refused.json().error.message, /Only an information-only follow-up/);
  const response = await ok(
    'team-responses',
    {
      releaseId,
      previousResponseId: null,
      actions: 'Ask the supplier for the restore evidence now.',
      rationale: 'The follow-up shows it was never requested.',
      informationRequests: '',
    },
    'participant',
  );
  const disposition = await ok('dispositions', {
    releaseId,
    responseId: response.id,
    decision: 'reviewed',
    observations: 'Discussed, not performed.',
    unresolvedGaps: '',
  });
  await ok('closures', { releaseId, dispositionId: disposition.id, rationale: 'Reviewed.' });
  assert.equal((await review()).nextInject!.id, 'main-2');
});

test('a choice needs an active, current exercise and is rolled back with its activity', async () => {
  await releaseNext();
  await closeOpen();
  const before = await review();
  const request = { ...(await choose('follow-a')), idempotencyKey: randomUUID() };
  assert.equal(
    (
      await query(`${path}/follow-ups`, {
        ...request,
        expectedRunRevision: before.run.revision - 1,
      })
    ).statusCode,
    409,
  );
  database((db) =>
    db.exec(
      "CREATE TRIGGER fail_choice BEFORE INSERT ON run_activity WHEN NEW.kind = 'follow-up-selected' BEGIN SELECT RAISE(FAIL, 'test failure'); END",
    ),
  );
  const failing = { ...request, expectedRunRevision: before.run.revision };
  assert.equal((await query(`${path}/follow-ups`, failing)).statusCode, 500);
  assert.deepEqual(await review(), before);
  database((db) => {
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM follow_up_selections').get()!.count, 0);
    db.exec('DROP TRIGGER fail_choice');
  });
  await ok('pause');
  assert.equal((await post('follow-ups', await choose('follow-a'))).statusCode, 409);
  assert.equal((await review()).followUpSelections.length, 0);
  await ok('resume');
  await ok('follow-ups', await choose('follow-a'));
  assert.equal((await review()).nextInject!.id, 'follow-a');
});

test('a recorded choice survives restart, and a v12 database gains the table without loss', async () => {
  await releaseNext();
  await closeOpen();
  const selection = await ok('follow-ups', await choose('follow-b'));
  await app.close();
  await boot();
  // Restart pauses the interrupted exercise; the choice and its consequence are unchanged.
  let view = await review();
  assert.equal(view.run.state, 'paused');
  assert.deepEqual(view.followUpSelections, [selection]);
  assert.equal(view.nextInject!.id, 'follow-b');
  assert.equal(view.followUpChoice!.selectedInjectId, 'follow-b');

  await app.close();
  database((db) => db.exec('DROP TABLE follow_up_selections; PRAGMA user_version = 12;'));
  await boot();
  database((db) => assert.equal(db.prepare('PRAGMA user_version').get()!.user_version, 13));
  view = await review();
  // The dropped choice is simply absent again; releases and closures are untouched.
  assert.deepEqual(view.followUpSelections, []);
  assert.equal(view.followUpChoice!.selectedInjectId, null);
  assert.equal(view.nextInject, null);
  assert.equal(view.releases.length, 1);
});
