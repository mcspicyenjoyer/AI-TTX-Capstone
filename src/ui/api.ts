import { FormatRegistry, type TSchema, type Static } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';
import { fullFormats } from 'ajv-formats/dist/formats.js';
import type { FormatDefinition } from 'ajv';
import { reviewHeader } from '../contracts/ai-review.js';
import { MeSchema, type Actor } from '../contracts/profile.js';
import { NetworkMeSchema, seatHeader } from '../contracts/room.js';

// Only the participant listener marks its page. A URL must not change the
// sign-in flow, and another tab's cookie must not change this tab's role.
export const networkParticipant =
  typeof document !== 'undefined' && document.documentElement.dataset.participant === 'lan';
let networkSeat: { revision?: string } = {};

// On an HTTP LAN address browsers offer getRandomValues, but not randomUUID.
// One key identifies a submission and is reused when that submission is retried.
export function submissionKey() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
}

export function pinNetworkSeat(revision?: string) {
  // A lock must also invalidate a pending initial check, before any revision
  // is known. Compare the binding object, not just the revision string.
  if (networkParticipant) networkSeat = { revision };
}

const dateTime = fullFormats['date-time'] as FormatDefinition<string>;
FormatRegistry.Set(
  'date-time',
  (value) => typeof dateTime.validate === 'function' && dateTime.validate(value),
);

export function readResponse<T extends TSchema>(schema: T, value: unknown): Static<T> {
  // Interpreted validation preserves strict CSP without runtime code generation.
  if (!Value.Check(schema, value))
    throw new Error(
      'The app could not read the reply from the server. Reload to check whether your change was saved.',
    );
  return value;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function prepareRequest(path: string) {
  const seat = networkSeat;
  const headers = new Headers();
  if (seat.revision) headers.set(seatHeader, seat.revision);
  else if (networkParticipant && path !== '/api/me' && path !== '/api/room/join')
    throw new ApiError(401, 'Sign in to open this exercise.');
  function check(response?: Response) {
    if (seat !== networkSeat) throw new Error('Your sign-in changed.');
    if (seat.revision && (response?.status === 401 || response?.status === 403))
      throw new ApiError(401, 'Your participant access has ended.');
  }
  return { headers, check };
}

export async function request<T extends TSchema>(
  schema: T,
  path: string,
  body?: unknown,
  reviewHash?: string,
): Promise<Static<T>> {
  const { headers, check } = prepareRequest(path);
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    if (reviewHash) headers.set(reviewHeader, reviewHash);
  }
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers,
    ...(networkParticipant && path === '/api/me' ? { signal: AbortSignal.timeout(4000) } : {}),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  check(response);
  const value: unknown = await response.json();
  check();
  if (!response.ok) {
    const message =
      value &&
      typeof value === 'object' &&
      'error' in value &&
      value.error &&
      typeof value.error === 'object' &&
      'message' in value.error &&
      typeof value.error.message === 'string'
        ? value.error.message
        : 'The request could not be completed.';
    throw new ApiError(response.status, message);
  }
  return readResponse(schema, value);
}

export async function loadSession(
  path = '/api/me',
  body?: unknown,
): Promise<{ actor: Actor; revision?: string }> {
  if (!networkParticipant) return request(MeSchema, path, body);
  const session = await request(NetworkMeSchema, path, body);
  if (
    session.actor.role !== 'participant' ||
    (networkSeat.revision && session.revision !== networkSeat.revision)
  )
    throw new ApiError(401, 'Your participant access has changed.');
  return session;
}

export async function signOut(): Promise<void> {
  const { headers, check } = prepareRequest('/api/session');
  const response = await fetch('/api/session', {
    method: 'DELETE',
    credentials: 'same-origin',
    headers,
  });
  check(response);
  if (!response.ok) throw new Error('Sign out failed. Please try again.');
}
