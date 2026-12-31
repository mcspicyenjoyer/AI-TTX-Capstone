import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Actor } from '../contracts/profile.js';
import { AppError } from './errors.js';
import { Store, contentHash } from './storage.js';
import { syntheticProfile } from './fixture.js';
import { merlionProfile } from './merlion-profile.js';
import type { FastifyReply } from 'fastify';

type AccessCodes = { facilitator: string; participant: string };
export const accessFilename = 'demo-access.json';

export function initialiseDemo(store: Store, directory: string, includeExample = false): void {
  const path = join(directory, accessFilename);
  if (!existsSync(path)) {
    if (store.hasActors())
      throw new Error(
        'Demo access file is missing. Restore it from the data backup; existing identities were not replaced.',
      );
    writeFileSync(
      path,
      JSON.stringify({
        facilitator: randomBytes(24).toString('hex'),
        participant: randomBytes(24).toString('hex'),
      }),
      { flag: 'wx', mode: 0o600 },
    );
  }
  const value: unknown = JSON.parse(readFileSync(path, 'utf8'));
  if (
    !value ||
    typeof value !== 'object' ||
    !('facilitator' in value) ||
    !('participant' in value) ||
    Object.keys(value).length !== 2 ||
    typeof value.facilitator !== 'string' ||
    !/^[a-f0-9]{48}$/.test(value.facilitator) ||
    typeof value.participant !== 'string' ||
    !/^[a-f0-9]{48}$/.test(value.participant)
  ) {
    throw new Error('Invalid demo access file.');
  }
  const codes = value as AccessCodes;
  const accounts: { actor: Actor; username: string; codeHash: string }[] = [
    {
      actor: { id: 'demo-facilitator', displayName: 'Demo facilitator', role: 'facilitator' },
      username: 'facilitator',
      codeHash: contentHash(codes.facilitator),
    },
    {
      actor: { id: 'demo-participant', displayName: 'Demo participant', role: 'participant' },
      username: 'participant',
      codeHash: contentHash(codes.participant),
    },
  ];
  // The technical control and operational handoff still need their original profile.
  store.seed(syntheticProfile, accounts);
  if (includeExample) store.seed(merlionProfile, accounts);
}

export const sessionSeconds = 8 * 60 * 60;
export function sessionCookie(reply: FastifyReply, token: string, maxAge = sessionSeconds) {
  return reply.setCookie('ttx_session', token, {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: false,
    maxAge,
  });
}

export class Sessions {
  private readonly sessions = new Map<string, { actor: Actor; expires: number; room?: string }>();
  private attempts = 0;
  private windowEnds = 0;
  constructor(
    private readonly store: Store,
    private readonly now: () => number = Date.now,
  ) {}

  login(username: string, accessCode: string): { token: string; actor: Actor } {
    const now = this.now();
    if (now >= this.windowEnds) {
      this.attempts = 0;
      this.windowEnds = now + 60_000;
    }
    if (++this.attempts > 15)
      throw new AppError(429, 'RATE_LIMITED', 'Too many sign-in attempts. Try again in a minute.');
    const identity = this.store.loginIdentity(username);
    const expected = Buffer.from(identity?.codeHash ?? '0'.repeat(64), 'hex');
    const actual = Buffer.from(contentHash(accessCode), 'hex');
    if (!timingSafeEqual(expected, actual) || !identity)
      throw new AppError(401, 'INVALID_SIGN_IN', 'The username or access code is incorrect.');
    return this.issue(identity.actor, now + sessionSeconds * 1000);
  }

  private issue(actor: Actor, expires: number, room?: string) {
    const now = this.now();
    for (const [key, session] of this.sessions)
      if (session.expires <= now) this.sessions.delete(key);
    if (this.sessions.size >= 100)
      throw new AppError(429, 'SESSION_LIMIT', 'Too many active demo sessions.');
    const token = randomBytes(32).toString('hex');
    this.sessions.set(contentHash(token), { actor, expires, room });
    return { token, actor };
  }

  participant(actorId: string) {
    const actor = this.store.actor(actorId);
    if (!actor || actor.role !== 'participant')
      throw new AppError(403, 'FORBIDDEN', 'This participant is no longer available.');
    return actor;
  }

  joinRoom(actor: Actor, room: string, expires: number) {
    if (actor.role !== 'participant' || expires <= this.now())
      throw new AppError(403, 'FORBIDDEN', 'This participant pass is no longer available.');
    return this.issue(actor, expires, room);
  }

  room(token: string | undefined) {
    return this.sessions.get(contentHash(token ?? ''))?.room;
  }

  revokeRoom(room: string) {
    for (const [key, session] of this.sessions)
      if (session.room === room) this.sessions.delete(key);
  }

  signedIn(token: string | undefined) {
    return (this.sessions.get(contentHash(token ?? ''))?.expires ?? 0) > this.now();
  }

  actor(token: string | undefined): Actor {
    const key = contentHash(token ?? '');
    const session = this.sessions.get(key);
    if (!session || session.expires <= this.now()) {
      this.sessions.delete(key);
      throw new AppError(401, 'SIGN_IN_REQUIRED', 'Sign in to continue.');
    }
    return session.actor;
  }

  logout(token: string | undefined): void {
    this.sessions.delete(contentHash(token ?? ''));
  }
}
