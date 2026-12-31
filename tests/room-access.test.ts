import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../src/server/app.js';
import { sessionSeconds } from '../src/server/access.js';
import { Store } from '../src/server/storage.js';
import { startInterpretationRun } from './interpretation-fixture.js';

const base = '/api/tracks/technical/runs';
const passesPath = '/api/room/passes';
const joinPath = '/api/room/join';

async function setup(t: TestContext) {
  const directory = mkdtempSync(join(tmpdir(), 'ttx-handover-'));
  const app = await buildApp({ dataDirectory: directory, publicPort: 3000 });
  const store = new Store(join(directory, 'ttx.sqlite'));
  t.after(async () => {
    store.close();
    await app.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const first = startInterpretationRun(store);
  const current = base + '/' + first.runId;
  const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
  function request(url: string, cookie: string, payload?: Record<string, unknown>) {
    return app.inject({
      method: payload ? 'POST' : 'GET',
      url,
      headers: { ...headers, cookie },
      payload,
    });
  }
  const codes = JSON.parse(readFileSync(join(directory, 'demo-access.json'), 'utf8'));
  const signedIn = await request('/api/session', '', {
    username: 'facilitator',
    accessCode: codes.facilitator,
  });
  const facilitator = 'ttx_session=' + signedIn.cookies[0]!.value;
  const { packageHash, assignmentHash } = first.exercises.review(
    first.actor,
    'technical',
    first.runId,
  );
  const issue = { runId: first.runId, packageHash, assignmentHash };
  const statusPath = '/api/room/' + first.runId + '/status';
  async function issuePasses() {
    const issued = await request(passesPath, facilitator, issue);
    assert.equal(issued.statusCode, 200);
    const browser = 'ttx_room=' + issued.cookies[0]!.value;
    const passes: string[] = issued.json().passes.map((seat: { pass: string }) => seat.pass);
    async function signIn() {
      const joined = await request(joinPath, browser, { pass: passes[0]! });
      assert.equal(joined.statusCode, 200);
      return {
        participant: 'ttx_session=' + joined.cookies[0]!.value,
        actorId: joined.json().actor.id as string,
        maxAge: joined.cookies[0]!.maxAge,
      };
    }
    return { issued, browser, passes, signIn };
  }
  return {
    directory,
    store,
    first,
    current,
    request,
    codes,
    facilitator,
    issue,
    statusPath,
    issuePasses,
  };
}

test('private passes bind a browser, participant, assignment and exercise without exposing saved account codes', async (t) => {
  const { directory, store, first, current, request, codes, facilitator, issue, issuePasses } =
    await setup(t);
  const other = base + '/' + startInterpretationRun(store).runId;
  assert.equal((await request(passesPath, '', issue)).statusCode, 401);
  assert.equal(
    (await request(passesPath, facilitator, { ...issue, actorId: 'demo-facilitator' })).statusCode,
    400,
  );
  assert.equal(
    (await request(passesPath, facilitator, { ...issue, assignmentHash: '0'.repeat(64) }))
      .statusCode,
    409,
  );
  assert.equal(
    (await request(passesPath, facilitator, { ...issue, packageHash: '0'.repeat(64) })).statusCode,
    409,
  );
  const { issued, browser, passes } = await issuePasses();
  assert.equal(issued.cookies[0]!.httpOnly, true);
  assert.equal(issued.cookies[0]!.sameSite, 'Strict');
  assert.equal(issued.cookies[0]!.path, '/api/room');
  assert.equal(passes.length, 3);
  assert.equal(new Set(passes).size, 3);
  const accounts: Record<string, string> = JSON.parse(
    readFileSync(join(directory, 'package-player-access.json'), 'utf8'),
  );
  for (const value of [codes.facilitator, ...Object.values(accounts)])
    assert.ok(!issued.body.includes(value));
  const pass = passes[0]!;
  assert.equal((await request(joinPath, '', { pass })).statusCode, 401);
  assert.equal((await request(joinPath, browser + '; ' + facilitator, { pass })).statusCode, 409);
  assert.equal(
    (await request(joinPath, browser, { pass, username: 'facilitator' })).statusCode,
    400,
  );
  const joined = await request(joinPath, browser, { pass });
  assert.equal(joined.statusCode, 200);
  assert.equal(joined.json().actor.role, 'participant');
  const participant = 'ttx_session=' + joined.cookies[0]!.value;
  const list = await request(base, participant);
  assert.deepEqual(
    list.json().map((item: { id: string }) => item.id),
    [first.runId],
  );
  assert.deepEqual((await request('/api/tracks/operational/runs', participant)).json(), []);
  assert.equal((await request(current + '/briefing', participant)).statusCode, 200);
  assert.equal((await request(current + '/inbox', participant)).statusCode, 200);
  assert.equal((await request(current + '/team-responses', participant)).statusCode, 200);
  for (const path of [
    other + '/briefing',
    other + '/inbox',
    other + '/team-responses',
    current + '/review',
    current + '/activity',
    '/api/profiles',
    '/api/packages',
    '/api/intakes',
  ]) {
    assert.equal((await request(path, participant)).statusCode, 403, path);
  }
  assert.equal((await request(passesPath, participant, issue)).statusCode, 403);
  const replaced = await request(passesPath, facilitator, {
    ...issue,
    sharedId: issued.json().sharedId,
  });
  assert.equal(replaced.statusCode, 200);
  assert.equal((await request('/api/me', participant)).statusCode, 401);
  assert.equal((await request(joinPath, browser, { pass })).statusCode, 401);
  assert.equal((await request('/api/me', facilitator)).json().actor.role, 'facilitator');
});

test('an older facilitator tab cannot close or replace a newer set using the current browser cookie', async (t) => {
  const { request, facilitator, issue, statusPath, issuePasses } = await setup(t);
  const { browser, issued } = await issuePasses();
  const original = { ...issue, sharedId: issued.json().sharedId };
  const replaced = await request(passesPath, facilitator + '; ' + browser, original);
  assert.equal(replaced.statusCode, 200);
  const current = 'ttx_room=' + replaced.cookies[0]!.value;
  const owner = facilitator + '; ' + current;
  assert.notEqual(replaced.json().sharedId, original.sharedId);
  for (const stale of [issue, original]) {
    for (const path of [passesPath, '/api/room/close'])
      assert.equal((await request(path, owner, stale)).statusCode, 409);
  }
  assert.deepEqual((await request(statusPath, owner)).json(), {
    active: true,
    sharedId: replaced.json().sharedId,
  });
  assert.equal(
    (await request(joinPath, current, { pass: replaced.json().passes[0].pass })).statusCode,
    200,
  );
});

test('only a facilitator can close access, ending both existing sessions and unused passes', async (t) => {
  const { request, facilitator, issue, statusPath, issuePasses } = await setup(t);
  const { browser, passes, signIn, issued } = await issuePasses();
  const { participant } = await signIn();
  const owner = facilitator + '; ' + browser;
  const sharedId = issued.json().sharedId;
  assert.deepEqual((await request(statusPath, owner)).json(), { active: true, sharedId });
  assert.equal(
    (await request('/api/room/close', participant, { ...issue, sharedId })).statusCode,
    403,
  );
  assert.equal(
    (await request('/api/room/close', owner, { ...issue, sharedId, packageHash: '0'.repeat(64) }))
      .statusCode,
    409,
  );
  assert.equal((await request('/api/me', participant)).statusCode, 200);
  assert.equal((await request('/api/room/close', owner, { ...issue, sharedId })).statusCode, 200);
  assert.deepEqual((await request(statusPath, owner)).json(), { active: false });
  assert.equal((await request('/api/me', participant)).statusCode, 401);
  assert.equal((await request(joinPath, browser, { pass: passes[1] })).statusCode, 401);
});

test('a completed exercise immediately ends access for signed-in participants', async (t) => {
  const { store, first, request, current, facilitator, issuePasses, statusPath } = await setup(t);
  const { browser, passes, signIn } = await issuePasses();
  const { participant } = await signIn();
  store.exercises.updateRun(store.exercises.run(first.runId)!, 'completed');
  assert.equal((await request(current + '/inbox', participant)).statusCode, 401);
  assert.equal((await request('/api/me', participant)).statusCode, 401);
  assert.deepEqual((await request(statusPath, facilitator + '; ' + browser)).json(), {
    active: false,
  });
  assert.equal((await request(joinPath, browser, { pass: passes[1] })).statusCode, 401);
});

test('status stops offering passes on completion even if no participant has signed in', async (t) => {
  const { store, first, request, facilitator, statusPath, issue, issuePasses } = await setup(t);
  const { browser, passes } = await issuePasses();
  store.exercises.updateRun(store.exercises.run(first.runId)!, 'completed');
  assert.deepEqual((await request(statusPath, facilitator + '; ' + browser)).json(), {
    active: false,
  });
  assert.equal((await request(joinPath, browser, { pass: passes[0] })).statusCode, 401);
  assert.equal((await request(passesPath, facilitator, issue)).statusCode, 409);
});

test('a changed assignment cannot disclose another private briefing to an existing session', async (t) => {
  const { directory, store, first, request, current, issuePasses } = await setup(t);
  const { signIn } = await issuePasses();
  const { participant, actorId } = await signIn();
  const other = store.exercises
    .members(first.runId)
    .find((m) => m.kind === 'participant' && m.actorId !== actorId)!;
  const database = new DatabaseSync(join(directory, 'ttx.sqlite'));
  try {
    database
      .prepare('UPDATE run_members SET role_id=? WHERE run_id=? AND actor_id=?')
      .run(other.roleId, first.runId, actorId);
  } finally {
    database.close();
  }
  assert.equal((await request(current + '/briefing', participant)).statusCode, 401);
  assert.equal((await request('/api/me', participant)).statusCode, 401);
});

test('five incorrect passes pause sign-in for a minute even with the right pass', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const { request, issuePasses } = await setup(t);
  const { browser, passes, signIn } = await issuePasses();
  const wrong = ['00000000', '11111111', '22222222', '33333333', '44444444'].find(
    (candidate) => !passes.includes(candidate),
  )!;
  for (let i = 0; i < 5; i++)
    assert.equal((await request(joinPath, browser, { pass: wrong })).statusCode, 401);
  t.mock.timers.tick(59_999);
  assert.equal((await request(joinPath, browser, { pass: passes[0] })).statusCode, 429);
  t.mock.timers.tick(1);
  await signIn();
});

test('joining later cannot extend the original eight-hour expiry', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const { request, issuePasses } = await setup(t);
  const { browser, passes, signIn } = await issuePasses();
  t.mock.timers.tick((sessionSeconds - 60) * 1000);
  const { participant, maxAge } = await signIn();
  assert.equal(maxAge, 60);
  t.mock.timers.tick(59_999);
  assert.equal((await request('/api/me', participant)).statusCode, 200);
  t.mock.timers.tick(1);
  assert.equal((await request('/api/me', participant)).statusCode, 401);
  assert.equal((await request(joinPath, browser, { pass: passes[1] })).statusCode, 401);
});
