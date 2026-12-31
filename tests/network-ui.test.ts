import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RunListSchema } from '../src/contracts/exercise.js';
import { seatHeader } from '../src/contracts/room.js';

// The listener marks its HTML, not the URL. No browser or live server is
// needed to hold replies across sign-outs and changes of role.
async function participantClient() {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { documentElement: { dataset: { participant: 'lan' } } },
  });
  try {
    return await import('../src/ui/api.js');
  } finally {
    Reflect.deleteProperty(globalThis, 'document');
  }
}

const { ApiError, loadSession, pinNetworkSeat, request, signOut } = await participantClient();
const session = {
  actor: { id: 'member', displayName: 'Participant', role: 'participant' },
  revision: 'first',
};
const root = '/api/tracks/technical/runs';
const denied = (error: unknown) => error instanceof ApiError && error.status === 401;

test('only the initial access check and join can leave a participant tab without a role', async (t) => {
  pinNetworkSeat();
  const calls: [string, string, string | null][] = [];
  t.mock.method(globalThis, 'fetch', async (path: string, init: RequestInit) => {
    calls.push([path, init.method!, new Headers(init.headers).get(seatHeader)]);
    if (path === '/api/me') assert.ok(init.signal instanceof AbortSignal);
    return Response.json(path.startsWith(root) ? [] : session);
  });

  await assert.rejects(request(RunListSchema, root), denied);
  await assert.rejects(signOut(), denied);
  await loadSession();
  const member = await loadSession('/api/room/join', { pass: '00000000' });
  pinNetworkSeat(member.revision);
  await loadSession();
  await request(RunListSchema, root);
  const submit = root + '/exercise/team-responses';
  await request(RunListSchema, submit, {});
  await signOut();
  pinNetworkSeat();
  await assert.rejects(request(RunListSchema, submit, {}), denied);
  assert.deepEqual(calls, [
    ['/api/me', 'GET', null],
    ['/api/room/join', 'POST', null],
    ['/api/me', 'GET', 'first'],
    [root, 'GET', 'first'],
    [submit, 'POST', 'first'],
    ['/api/session', 'DELETE', 'first'],
  ]);
});

test('a changed role or replacement pass cannot reopen the previous participant view', async (t) => {
  pinNetworkSeat(session.revision);
  let reply = Response.json({ ...session, revision: 'second' });
  t.mock.method(globalThis, 'fetch', async () => reply);
  await assert.rejects(loadSession(), denied);
  reply = Response.json({ ...session, actor: { ...session.actor, role: 'facilitator' } });
  await assert.rejects(loadSession(), denied);
  for (const status of [401, 403]) {
    reply = new Response(null, { status });
    await assert.rejects(loadSession(), denied);
    await assert.rejects(request(RunListSchema, root), denied);
    await assert.rejects(signOut(), denied);
  }
});

test('late access, data and sign-out replies cannot revive a locked tab or log out the next role', async (t) => {
  let resolve!: (value: Response) => void;
  t.mock.method(
    globalThis,
    'fetch',
    () =>
      new Promise<Response>((done) => {
        resolve = done;
      }),
  );
  pinNetworkSeat();
  const restore = loadSession();
  pinNetworkSeat();
  resolve(Response.json(session));
  await assert.rejects(restore, /sign-in changed/);

  pinNetworkSeat(session.revision);
  const stale = request(RunListSchema, root);
  pinNetworkSeat('second');
  resolve(Response.json([]));
  await assert.rejects(stale, /sign-in changed/);

  const logout = signOut();
  pinNetworkSeat('third');
  resolve(new Response(null, { status: 401 }));
  await assert.rejects(logout, /sign-in changed/);
});

test('a reply with headers delivered before a role change still discards a late body', async (t) => {
  pinNetworkSeat(session.revision);
  const response = Response.json([]);
  t.mock.method(response, 'json', async () => {
    pinNetworkSeat('second');
    return [];
  });
  t.mock.method(globalThis, 'fetch', async () => response);
  await assert.rejects(request(RunListSchema, root), /sign-in changed/);
});
