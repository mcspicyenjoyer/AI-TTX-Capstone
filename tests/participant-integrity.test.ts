import assert from 'node:assert/strict';
import { mkdtempDisposableSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test, type TestContext } from 'node:test';
import type { Release } from '../src/contracts/exercise.js';
import { packagePlayers } from '../src/server/generation-service.js';
import { Store } from '../src/server/storage.js';
import { startInterpretationRun } from './interpretation-fixture.js';

function setup(t: TestContext) {
  const directory = mkdtempDisposableSync(join(tmpdir(), 'ttx-participant-'));
  const path = join(directory.path, 'test.sqlite');
  const store = new Store(path);
  const db = new DatabaseSync(path);
  t.after(() => {
    db.close();
    store.close();
    directory.remove();
  });
  for (const id of ['facilitator', ...packagePlayers.map((p) => p.actorId)])
    store.addActor(
      { id, displayName: id, role: id === 'facilitator' ? 'facilitator' : 'participant' },
      id,
      'not-a-login',
    );
  const { actor, exercises, outcomes, state, runId } = startInterpretationRun(store);
  const args = [actor, 'technical', runId] as const;
  const send = () => {
    const review = exercises.review(...args);
    const inject = review.package.injects.find((item) => item.id === review.nextInject!.id)!;
    const approval = exercises.approve(...args, {
      ...state(),
      packageHash: review.packageHash,
      injectId: inject.id,
      injectRevisionId: inject.revisionId,
      contentHash: review.nextInject!.contentHash,
      recipientIds: ['player-business', 'player-it'],
    });
    const release = exercises.release(...args, { ...state(), approvalId: approval.id });
    return { release, approval };
  };
  const { release, approval } = send();
  const inbox = (id = 'player-it') => exercises.inbox(store.actor(id)!, 'technical', runId);
  const team = () => outcomes.team(store.actor('player-business')!, 'technical', runId);
  const respond = (actions: string, previousResponseId: string | null = null) => {
    const request = {
      ...state(),
      releaseId: release.id,
      actions,
      rationale: 'The cause is unknown.',
      informationRequests: '',
      previousResponseId,
    };
    const submit = () =>
      outcomes.respond(store.actor('player-engineering')!, 'technical', runId, request);
    return { submit, request };
  };
  return { db, store, send, approval, release, inbox, team, respond, args, state, outcomes };
}

test('a role message must match the approved title, text, recipients and images', (t) => {
  const { db, release, approval, inbox, team } = setup(t);
  const write = db.prepare('UPDATE inject_releases SET payload = ? WHERE id = ?');
  const original = inbox();
  assert.equal(original.length, 1);
  const [other, mine] = release.deliveries!;
  assert.equal(original[0]!.body, mine!.body);
  assert.notEqual(mine!.body, other!.body);
  const image = {
    id: 'other-image',
    sha256: '1'.repeat(64),
    title: 'Private message',
    width: 10,
    height: 10,
    byteLength: 123,
    mimeType: 'image/png' as const,
  };
  const changes: Partial<Release>[] = [
    { title: 'Another role' },
    { body: 'A different update' },
    { injectRevisionId: 'other-version' },
    { recipientIds: [mine!.actorId] },
    { deliveries: [other!, { ...mine!, body: other!.body }] },
    { deliveries: [other!, { ...mine!, images: [image] }] },
    { deliveries: [mine!, mine!] },
    { deliveries: [other!] },
  ];
  for (const change of changes) {
    write.run(JSON.stringify({ ...release, ...change }), release.id);
    assert.throws(inbox, { status: 409, code: 'RUN_CONFLICT' });
    assert.throws(team, { status: 409, code: 'RUN_CONFLICT' });
  }
  write.run(JSON.stringify(release), release.id);
  assert.deepEqual(inbox(), original);
  const replace = db.prepare('UPDATE inject_approvals SET payload = ? WHERE id = ?');
  for (const change of [
    { assignmentHash: '2'.repeat(64) },
    { packageHash: '3'.repeat(64) },
    { contentHash: '4'.repeat(64) },
    { actorId: 'player-it' },
    { recipientIds: ['player-business'] },
  ]) {
    replace.run(JSON.stringify({ ...approval, ...change }), approval.id);
    assert.throws(inbox, { status: 409, code: 'RUN_CONFLICT' });
  }
});

test('the saved update cannot point the inbox or responses at a different release', (t) => {
  const { db, release, inbox, team } = setup(t);
  db.prepare('INSERT INTO release_recipients VALUES (?, ?)').run(release.id, 'player-engineering');
  assert.throws(() => inbox('player-engineering'), /delivery record/);
  for (const field of ['id', 'runId', 'injectId', 'approvalId']) {
    db.prepare('UPDATE inject_releases SET payload = ? WHERE id = ?').run(
      JSON.stringify({ ...release, [field]: 'elsewhere' }),
      release.id,
    );
    assert.throws(inbox, /delivery record/);
    assert.throws(team, /delivery record/);
  }
});

test('an assigned participant without a private update can record the shared reply, not read earlier versions or reviews', (t) => {
  const { db, release, inbox, team, respond, args, state, outcomes } = setup(t);
  assert.deepEqual(inbox('player-engineering'), []);
  const first = respond('Withdrawn decision.').submit();
  const next = respond('Keep the affected desks on hold.', first.id);
  const current = next.submit();
  const closure = outcomes.reviewAndClose(...args, {
    ...state(),
    releaseId: release.id,
    responseId: current.id,
    note: 'Private review.',
    unresolvedGaps: 'Private question.',
  });
  assert.equal(team().positions[0]?.response?.actions, current.actions);
  assert.doesNotMatch(JSON.stringify(team()), /Withdrawn|Private|assignmentHash|dispositions/);
  assert.deepEqual(next.submit(), current);
  db.prepare('UPDATE run_commands SET result = ? WHERE run_id = ? AND key = ?').run(
    JSON.stringify({ ...current, actions: 'Not the submitted text.' }),
    current.runId,
    next.request.idempotencyKey,
  );
  assert.throws(next.submit, { status: 409 });
  for (const change of [{ runId: 'another-exercise' }, { actorId: 'player-business' }]) {
    db.prepare('UPDATE position_closures SET payload = ? WHERE id = ?').run(
      JSON.stringify({ ...closure, ...change }),
      closure.id,
    );
    assert.throws(team, { status: 409 });
  }
});

test('a missing earlier closure does not reopen the discussion for participants', (t) => {
  const { store, send, release, team, respond, args, state, outcomes } = setup(t);
  const first = respond('Hold the affected desks.').submit();
  outcomes.reviewAndClose(...args, {
    ...state(),
    releaseId: release.id,
    responseId: first.id,
    note: 'The team agreed on a temporary hold.',
    unresolvedGaps: '',
  });
  send();
  assert.deepEqual(
    team().positions.map((item) => item.closed),
    [true, false],
  );
  t.mock.method(store.outcomes, 'closure', () => null);
  assert.throws(team, { status: 409 });
  assert.throws(respond('Change the earlier decision.', first.id).submit, { status: 409 });
});

test('an inconsistent team response chain cannot be shared, replayed or extended', (t) => {
  const { db, approval, team, respond, state } = setup(t);
  const first = respond('Initial response.').submit();
  const second = respond('Revised response.', first.id);
  const latest = second.submit();
  const before = state().expectedRunRevision;
  const replace = db.prepare('UPDATE team_responses SET payload = ? WHERE id = ?');
  for (const change of [
    { runId: 'another-exercise' },
    { teamId: 'another-team' },
    { assignmentHash: '0'.repeat(64) },
    { runRevision: approval.runRevision + 1 },
    { runRevision: latest.runRevision },
    { runRevision: before + 1 },
  ]) {
    replace.run(JSON.stringify({ ...first, ...change }), first.id);
    assert.throws(team, { status: 409 });
    assert.throws(second.submit, { status: 409 });
    assert.throws(respond('A further edit.', latest.id).submit, { status: 409 });
    assert.equal(state().expectedRunRevision, before);
  }
  replace.run(JSON.stringify(first), first.id);
  assert.equal(team().positions[0]?.response?.id, latest.id);
  db.prepare('UPDATE team_responses SET actor_id = ?, payload = ? WHERE id = ?').run(
    'facilitator',
    JSON.stringify({ ...latest, actorId: 'facilitator' }),
    latest.id,
  );
  assert.throws(team, { status: 409 });
});
