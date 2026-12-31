import assert from 'node:assert/strict';
import { mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { ErrorSchema, type Actor } from '../src/contracts/profile.js';
import { seatHeader, type NetworkPasses, type RoomStatus } from '../src/contracts/room.js';
import { initialiseDemo, Sessions, sessionSeconds } from '../src/server/access.js';
import { ArtefactImageService } from '../src/server/artefact-image-service.js';
import { initialisePackagePlayers } from '../src/server/generation-setup.js';
import { publicError } from '../src/server/http-policy.js';
import { participantApp } from '../src/server/network-app.js';
import { NetworkRoom } from '../src/server/network-room.js';
import { registerRoomAccess } from '../src/server/room-access.js';
import { Store } from '../src/server/storage.js';
import { fakeImage } from './artefact-image-fixture.js';
import { startInterpretationRun } from './interpretation-fixture.js';

const host = '192.168.12.7:8443';
const origin = 'https://' + host;
const ip = '192.168.12.8';
const joinPath = '/api/room/join';
const network = '/api/room/network';
const passes = network + '/passes';
const base = '/api/tracks/technical/runs';
const sessionName = '__Host-ttx_participant';
type Invitation = NetworkPasses['passes'][number];

// Both services use the same exercise and independent cookie stores. Injection
// exercises the HTTP routes without opening a port or needing a certificate.
async function setup(t: TestContext, secure = true) {
  const address = secure ? origin : 'http://' + host;
  const temp = mkdtempDisposableSync(join(tmpdir(), 'ttx-network-'));
  const store = new Store(':memory:');
  t.after(() => {
    store.close();
    temp.remove();
  });
  initialiseDemo(store, temp.path);
  initialisePackagePlayers(store, temp.path);
  const first = startInterpretationRun(store);
  const { actor, runId, exercises, outcomes, generator } = first;
  const { packageHash, assignmentHash } = exercises.review(actor, 'technical', runId);
  const binding = { runId, packageHash, assignmentHash };
  const sessions = new Sessions(store);
  const codes = JSON.parse(readFileSync(join(temp.path, 'demo-access.json'), 'utf8'));
  const facilitator = 'ttx_session=' + sessions.login('facilitator', codes.facilitator).token;
  const participant = 'ttx_session=' + sessions.login('participant', codes.participant).token;
  let now = Date.now();
  const room = new NetworkRoom(address + '/', exercises, sessions, () => now);
  const local = Fastify({ ajv: { customOptions: { removeAdditional: false } } });
  await local.register(cookie);
  local.setErrorHandler((error, _req, reply) => {
    const { status, code, message } = publicError(error);
    return reply.code(status).send({ error: { code, message } });
  });
  registerRoomAccess(local, sessions, exercises, { 409: ErrorSchema }, room);
  const assets = join(temp.path, 'assets');
  mkdirSync(assets);
  writeFileSync(join(temp.path, 'index.html'), '<html lang="en"></html>');
  writeFileSync(join(assets, 'app-test.js'), '/* test */');
  writeFileSync(join(assets, 'app-test.js.map'), 'Private source map');
  const images = new ArtefactImageService(store, generator, false);
  const app = await participantApp({ origin: address, https: secure ? {} : undefined }, temp.path, {
    room,
    exercises,
    outcomes,
    images,
  });
  t.after(async () => {
    await app.close();
    await local.close();
  });
  function manage(url: string, payload?: object, cookie = facilitator) {
    return local.inject({ method: payload ? 'POST' : 'GET', url, headers: { cookie }, payload });
  }
  async function status(id = runId) {
    const response = await manage('/api/room/' + id + '/status');
    assert.equal(response.statusCode, 200);
    return response.json<RoomStatus>().network!;
  }
  async function issue() {
    const response = await manage(passes, binding);
    assert.equal(response.statusCode, 200);
    assert.equal(response.cookies.length, 0);
    assert.ok(!response.body.includes(codes.facilitator));
    const issued = response.json<NetworkPasses>().passes;
    assert.equal(new Set(issued.map((seat) => seat.pass)).size, 3);
    return issued;
  }
  function request(
    url: string,
    headers: Record<string, string> = {},
    payload?: object,
    remoteAddress = ip,
  ) {
    return app.inject({
      method: payload ? 'POST' : url === '/api/session' ? 'DELETE' : 'GET',
      remoteAddress,
      url,
      headers: { host, origin: address, ...headers },
      payload,
    });
  }
  async function signIn({ pass, revision }: Invitation, remaining = sessionSeconds) {
    const response = await request(joinPath, {}, { pass });
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().actor.role, 'participant');
    assert.equal(response.json().revision, revision);
    const session = response.cookies[0]!;
    assert.equal(session.name, secure ? sessionName : 'ttx_lan_8443');
    assert.equal(session.httpOnly, true);
    assert.equal(!!session.secure, secure);
    assert.equal(session.sameSite, 'Strict');
    assert.equal(session.path, secure ? '/' : '/api');
    assert.equal(session.domain, undefined);
    assert.equal(session.maxAge, remaining);
    return { cookie: session.name + '=' + session.value, [seatHeader]: revision };
  }
  return {
    first,
    images,
    store,
    app,
    binding,
    facilitator,
    participant,
    current: base + '/' + runId,
    manage,
    status,
    issue,
    request,
    signIn,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

test('only the participant page and assets load at the private address; writes require its exact origin', async (t) => {
  const { app, request, issue, facilitator } = await setup(t);
  const page = await app.inject({ url: '/', headers: { host }, remoteAddress: ip });
  assert.equal(page.statusCode, 200);
  assert.match(page.body, /data-participant="lan"/);
  assert.equal(page.headers['cache-control'], 'no-store');
  assert.equal(page.headers['cross-origin-resource-policy'], 'same-origin');
  assert.match(String(page.headers['content-security-policy']), /frame-ancestors 'none'/);
  assert.equal((await request('/assets/app-test.js')).statusCode, 200);
  for (const path of ['/assets/app-test.js.map', '/demo-access.json', '/healthz', '/index.html'])
    assert.equal((await request(path)).statusCode, 404, path);
  assert.equal((await request('/', { host: 'localhost:8443' })).statusCode, 403);
  assert.equal(
    (await request('/', { 'x-forwarded-for': ip }, undefined, '203.0.113.2')).statusCode,
    403,
  );
  assert.equal((await request('/api/me', { cookie: facilitator })).statusCode, 401);
  const seat = (await issue())[0]!;
  const payload = { pass: seat.pass };
  const missing = await app.inject({
    method: 'POST',
    url: joinPath,
    headers: { host },
    remoteAddress: ip,
    payload,
  });
  assert.equal(missing.statusCode, 403);
  for (const from of ['null', 'http://' + host, origin + '.invalid']) {
    assert.equal((await request(joinPath, { origin: from }, payload)).statusCode, 403);
    assert.equal((await request('/api/me', { origin: from })).statusCode, 403);
  }
  const invalid = await request(joinPath, {}, { ...payload, actorId: 'demo-facilitator' });
  assert.equal(invalid.statusCode, 400);
  assert.ok(!invalid.body.includes(seat.pass));
  assert.equal((await request(joinPath, {}, { pass: '0'.repeat(140) })).statusCode, 413);
  const race = await Promise.all([request(joinPath, {}, payload), request(joinPath, {}, payload)]);
  assert.deepEqual(race.map((r) => r.statusCode).sort(), [200, 401]);
});

test('the HTTP port only accepts its own participant session, host, private address and origin', async (t) => {
  const { current, request, issue, signIn, binding, status, facilitator } = await setup(t, false);
  const seats = await issue();
  const seat = seats.find((s) => s.roleId === 'internal-it')!;
  const payload = { pass: seat.pass };
  assert.equal((await status()).address, 'http://' + host + '/');
  assert.equal((await request('/api/me', { cookie: facilitator })).statusCode, 401);
  assert.equal((await request('/', { host: 'localhost:8443' })).statusCode, 403);
  assert.equal((await request('/', {}, undefined, '203.0.113.2')).statusCode, 403);
  assert.equal((await request(joinPath, { origin }, payload)).statusCode, 403);
  const it = await signIn(seat);
  assert.equal((await request(joinPath, {}, payload)).statusCode, 401);
  const other = it.cookie.replace('ttx_lan_8443', sessionName);
  assert.equal((await request('/api/me', { cookie: other })).statusCode, 401);
  const briefing = await request(current + '/briefing', it);
  assert.equal(briefing.statusCode, 200);
  assert.match(briefing.body, /IT_ONLY/);
  assert.doesNotMatch(briefing.body, /ACTOR_ONLY|LEADERSHIP_ONLY|ENGINEERING_ONLY|assignmentHash/);
  for (const path of ['/review', '/aars', '/activity', '/record-reports'])
    assert.equal((await request(current + path, it)).statusCode, 404);
  for (const path of ['/api/session', passes, current + '/approvals', current + '/releases'])
    assert.equal((await request(path, it, binding)).statusCode, 404);
  assert.equal((await request('/api/session', it)).statusCode, 204);
  assert.equal((await request('/api/me', it)).statusCode, 401);
});

test('a pass grants one role in one exercise, never account login or facilitator operations', async (t) => {
  const { first, store, current, request, issue, signIn, binding, manage, status } = await setup(t);
  const other = startInterpretationRun(store);
  const seats = await issue();
  const it = await signIn(seats.find((s) => s.roleId === 'internal-it')!);
  const list = await request(base, it);
  assert.deepEqual(
    list.json().map((r: { id: string }) => r.id),
    [first.runId],
  );
  const briefing = await request(current + '/briefing', it);
  assert.match(briefing.body, /IT_ONLY/);
  assert.doesNotMatch(briefing.body, /ACTOR_ONLY|LEADERSHIP_ONLY|ENGINEERING_ONLY|assignmentHash/);
  for (const path of ['briefing', 'inbox', 'team-responses'])
    assert.equal((await request(base + '/' + other.runId + '/' + path, it)).statusCode, 403);
  for (const path of [
    '/api/profiles',
    '/api/tracks/operational/runs',
    '/api/intakes',
    '/api/packages',
    current + '/review',
    current + '/activity',
    '/api/room/' + first.runId + '/status',
  ])
    assert.equal((await request(path, it)).statusCode, 404, path);
  for (const path of [
    '/api/session',
    passes,
    network + '/replace',
    network + '/close',
    current + '/approvals',
    current + '/releases',
  ])
    assert.equal((await request(path, it, binding)).statusCode, 404, path);
  const elsewhere = await status(other.runId);
  assert.equal(elsewhere.elsewhere, true);
  assert.deepEqual(elsewhere.seats, []);
  assert.equal(elsewhere.roomId, null);
  const { packageHash, assignmentHash } = other.exercises.review(
    other.actor,
    'technical',
    other.runId,
  );
  assert.equal(
    (await manage(passes, { runId: other.runId, packageHash, assignmentHash })).statusCode,
    409,
  );
});

test('a role can load only images in its current inbox, not those from other exercises', async (t) => {
  const { first, images, request, issue, signIn } = await setup(t);
  const seats = await issue();
  const it = await signIn(seats.find((s) => s.roleId === 'internal-it')!);
  const lead = await signIn(seats.find((s) => s.roleId === 'business-leadership')!);
  // The image service checks account access separately. Simulate a file available
  // to that account in an earlier exercise and check it never reaches the reader.
  const png = fakeImage();
  const read = t.mock.method(images, 'read', () => png);
  t.mock.method(first.exercises, 'inbox', (actor: Actor, track: string, id: string) =>
    actor.id === 'player-it' && track === 'technical' && id === first.runId
      ? [{ images: [{ id: 'current-image' }] }]
      : [],
  );
  const path = '/api/artefact-images/current-image';
  assert.equal((await request(path)).statusCode, 401);
  assert.equal((await request(path, { cookie: lead.cookie })).statusCode, 403);
  assert.equal((await request('/api/artefact-images/previous-image', it)).statusCode, 403);
  assert.equal(read.mock.callCount(), 0);
  const image = await request(path, { cookie: it.cookie });
  assert.equal(image.statusCode, 200);
  assert.equal(image.headers['content-type'], 'image/png');
  assert.deepEqual(image.rawPayload, png);
  assert.equal(read.mock.callCount(), 1);
});

test('released messages are private; the latest team reply, not review notes, is shared with all three roles', async (t) => {
  const { first, current, request, issue, signIn } = await setup(t);
  const { exercises, actor, runId, state, outcomes } = first;
  const seats = await issue();
  const it = await signIn(seats.find((s) => s.roleId === 'internal-it')!);
  const lead = await signIn(seats.find((s) => s.roleId === 'business-leadership')!);
  const ops = await signIn(seats.find((s) => s.roleId === 'engineering-projects')!);
  const args = [actor, 'technical', runId] as const;
  const review = exercises.review(...args);
  const update = review.package.injects.find((item) => item.id === review.nextInject!.id)!;
  const approval = exercises.approve(...args, {
    ...state(),
    packageHash: review.packageHash,
    injectId: update.id,
    injectRevisionId: update.revisionId,
    contentHash: review.nextInject!.contentHash,
    recipientIds: ['player-it', 'player-business'],
  });
  const inbox = current + '/inbox';
  assert.deepEqual((await request(inbox, it)).json(), []);
  const release = exercises.release(...args, { ...state(), approvalId: approval.id });
  const privateMessage = await request(inbox, it);
  const leadership = await request(inbox, lead);
  assert.equal(
    privateMessage.json()[0].body,
    release.deliveries!.find((r) => r.actorId === 'player-it')!.body,
  );
  assert.notEqual(privateMessage.json()[0].body, leadership.json()[0].body);
  assert.doesNotMatch(privateMessage.body, /recipientIds|deliveries|unassessedActions|approvalId/);
  assert.deepEqual((await request(inbox, ops)).json(), []);
  const team = current + '/team-responses';
  const reply = {
    releaseId: release.id,
    previousResponseId: null,
    actions: 'Withdrawn suggestion.',
    rationale: 'Missing evidence.',
    informationRequests: '',
  };
  exercises.changeState(...args, state(), 'pause');
  assert.equal((await request(team, it, { ...state(), ...reply })).statusCode, 409);
  exercises.changeState(...args, state(), 'resume');
  const initial = { ...state(), ...reply };
  assert.equal(
    (await request(team, it, { ...initial, actorId: 'player-business' })).statusCode,
    400,
  );
  assert.equal(
    (await request(team, { ...it, [seatHeader]: lead[seatHeader] }, initial)).statusCode,
    401,
  );
  const sent = await request(team, it, initial);
  assert.equal(sent.statusCode, 200);
  assert.equal(sent.json().actorId, 'player-it');
  assert.doesNotMatch(sent.body, /assignmentHash/);
  const revision = {
    ...state(),
    ...reply,
    previousResponseId: sent.json().id,
    actions: 'Use the paper log.',
  };
  const revised = await request(team, ops, revision);
  assert.equal(revised.statusCode, 200);
  assert.equal(revised.json().actorId, 'player-engineering');
  outcomes.reviewAndClose(...args, {
    ...state(),
    releaseId: release.id,
    responseId: revised.json().id,
    note: 'Private observation.',
    unresolvedGaps: 'Private question.',
  });
  for (const session of [it, ops, lead]) {
    const shared = await request(team, session);
    assert.deepEqual(shared.json().positions[0].response, revised.json());
    assert.doesNotMatch(shared.body, /Private|Withdrawn|assignmentHash|dispositions|deliveries/);
  }
});

test('network and shared computer access are mutually exclusive and only the facilitator can manage them', async (t) => {
  const { manage, participant, binding, status, issue, request, signIn } = await setup(t);
  assert.equal((await manage(passes, binding, '')).statusCode, 401);
  assert.equal((await manage(passes, binding, participant)).statusCode, 403);
  for (const key of ['assignmentHash', 'packageHash'])
    assert.equal((await manage(passes, { ...binding, [key]: '0'.repeat(64) })).statusCode, 409);
  const shared = await manage('/api/room/passes', binding);
  assert.equal(shared.statusCode, 200);
  const sharedId = shared.json().sharedId;
  assert.ok(sharedId);
  assert.equal((await manage('/api/room/' + binding.runId + '/status')).json().sharedId, sharedId);
  assert.equal((await manage(passes, binding)).statusCode, 409);
  assert.equal((await manage('/api/room/close', { ...binding, sharedId })).statusCode, 200);
  const seats = await issue();
  const joined = await signIn(seats[0]!);
  const active = await status();
  assert.equal(active.address, origin + '/');
  assert.equal(active.active, true);
  assert.deepEqual(
    active.seats.map((s) => s.state),
    ['joined', 'waiting', 'waiting'],
  );
  assert.doesNotMatch(JSON.stringify(active), /"pass"|"actorId"|"session"/);
  assert.equal((await manage('/api/room/passes', binding)).statusCode, 409);
  const close = network + '/close';
  const end = { ...binding, roomId: active.roomId };
  assert.equal((await manage(close, end, participant)).statusCode, 403);
  assert.equal((await manage(close, { ...end, roomId: 'other' })).statusCode, 409);
  assert.equal((await request(base, joined)).statusCode, 200);
  assert.equal((await manage(close, end)).statusCode, 200);
  assert.equal((await request(base, joined)).statusCode, 401);
  assert.equal((await request(joinPath, {}, { pass: seats[1]!.pass })).statusCode, 401);
  await issue();
  assert.equal((await manage(close, end)).statusCode, 409);
});

test('replacing one pass revokes only that role and a stale tab cannot read, replace or sign out the new session', async (t) => {
  const { manage, participant, request, binding, issue, signIn, status } = await setup(t);
  const seats = await issue();
  const first = seats[0]!;
  const previous = await signIn(first);
  assert.equal((await request(joinPath, previous, { pass: seats[1]!.pass })).statusCode, 409);
  const other = await signIn(seats[1]!);
  const replace = network + '/replace';
  const change = { ...binding, roleId: first.roleId, revision: first.revision };
  assert.equal((await manage(replace, change, participant)).statusCode, 403);
  assert.equal(
    (await manage(replace, { ...change, assignmentHash: '0'.repeat(64) })).statusCode,
    409,
  );
  const response = await manage(replace, change);
  assert.equal(response.statusCode, 200);
  const replacements = response.json<NetworkPasses>().passes;
  assert.equal(replacements.length, 1);
  assert.equal(replacements[0]!.roleId, first.roleId);
  assert.notEqual(replacements[0]!.pass, first.pass);
  assert.equal((await manage(replace, change)).statusCode, 409);
  assert.equal((await request('/api/me', previous)).statusCode, 401);
  const fresh = await signIn(replacements[0]!);
  assert.equal((await request('/api/me', { cookie: fresh.cookie })).statusCode, 200);
  assert.equal((await request(base, { cookie: fresh.cookie })).statusCode, 401);
  const stale = { ...fresh, [seatHeader]: first.revision };
  for (const path of [base, '/api/me', '/api/session'])
    assert.equal((await request(path, stale)).statusCode, 401);
  const logout = await request('/api/session', fresh);
  assert.equal(logout.statusCode, 204);
  assert.equal(logout.headers['set-cookie'], undefined);
  assert.equal((await request(base, fresh)).statusCode, 401);
  assert.equal((await request(joinPath, {}, { pass: replacements[0]!.pass })).statusCode, 401);
  assert.equal((await request(base, other)).statusCode, 200);
  assert.equal((await status()).seats[0]!.state, 'ended');
  const waiting = seats[2]!;
  const next = await manage(replace, {
    ...binding,
    roleId: waiting.roleId,
    revision: waiting.revision,
  });
  assert.equal(next.statusCode, 200);
  assert.equal((await request(joinPath, {}, { pass: waiting.pass })).statusCode, 401);
  await signIn(next.json<NetworkPasses>().passes[0]!);
});

test('failed joins are limited by address and room, not by a forwarded address; valid passes recover after a minute', async (t) => {
  const { request, signIn, issue, advance } = await setup(t);
  const seats = await issue();
  const consumed = seats[0]!;
  const joined = await signIn(consumed);
  const valid = { pass: seats[1]!.pass };
  for (let i = 0; i < 4; i++) {
    const address = '192.168.12.' + (10 + i);
    for (let j = 0; j < 5; j++) {
      const failed = await request(
        joinPath,
        { 'x-forwarded-for': '10.0.0.' + j },
        { pass: consumed.pass },
        address,
      );
      assert.equal(failed.statusCode, 401);
    }
    assert.equal((await request(joinPath, {}, valid, address)).statusCode, 429);
  }
  assert.equal((await request(joinPath, {}, valid)).statusCode, 429);
  assert.equal((await request(base, joined)).statusCode, 200);
  advance(60_000);
  await signIn(seats[1]!, sessionSeconds - 60);
});

test('unused passes expire before existing sessions; joining later cannot extend the exercise access window', async (t) => {
  const { request, issue, advance, signIn, status } = await setup(t);
  const seats = await issue();
  advance(14 * 60_000);
  const joined = await signIn(seats[0]!, sessionSeconds - 14 * 60);
  advance(60_000);
  assert.equal((await request(joinPath, {}, { pass: seats[1]!.pass })).statusCode, 401);
  assert.deepEqual(
    (await status()).seats.map((s) => s.state),
    ['joined', 'ended', 'ended'],
  );
  assert.equal((await request(base, joined)).statusCode, 200);
  advance(sessionSeconds * 1000 - 15 * 60_000);
  assert.equal((await request(base, joined)).statusCode, 401);
  assert.equal((await status()).active, false);
});

for (const reason of ['completion', 'reassignment', 'changed package', 'changed package run ID']) {
  test(reason + ' ends existing network sessions and unused passes', async (t) => {
    const { store, first, request, issue, signIn, current } = await setup(t);
    const seats = await issue();
    const joined = await signIn(seats[0]!);
    if (reason === 'completion')
      store.exercises.updateRun(store.exercises.run(first.runId)!, 'completed');
    else if (reason === 'reassignment') {
      const members = store.exercises.members(first.runId);
      const one = members.find((m) => m.roleId === seats[0]!.roleId)!;
      const two = members.find((m) => m.roleId === seats[1]!.roleId)!;
      [one.roleId, two.roleId] = [two.roleId, one.roleId];
      t.mock.method(store.exercises, 'members', () => members);
    } else if (reason === 'changed package run ID') {
      const saved = store.generation.get(first.draftId)!;
      assert.equal(saved.draft.runId, first.runId);
      t.mock.method(store.generation, 'get', () => ({
        ...saved,
        draft: { ...saved.draft, runId: 'another-exercise' },
      }));
    } else t.mock.method(store.generation, 'isFrozen', () => false);
    assert.equal((await request(current + '/briefing', joined)).statusCode, 401);
    t.mock.restoreAll();
    assert.equal((await request('/api/me', joined)).statusCode, 401);
    assert.equal((await request(joinPath, {}, { pass: seats[1]!.pass })).statusCode, 401);
  });
}
