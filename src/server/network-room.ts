import { randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Actor } from '../contracts/profile.js';
import type {
  CloseNetwork,
  NetworkPasses,
  ReplaceNetworkPass,
  RoomRequest,
  RoomStatus,
} from '../contracts/room.js';
import { sessionSeconds, type Sessions } from './access.js';
import { AppError } from './errors.js';
import type { ExerciseService } from './exercise-service.js';
import { contentHash } from './integrity.js';

type Context = ReturnType<ExerciseService['context']>;
export function matchesRoom(current: Context, binding: RoomRequest) {
  return (
    current.definition.kind === 'generated-five-inject' &&
    current.run.id === binding.runId &&
    current.run.state !== 'completed' &&
    current.hash === binding.packageHash &&
    current.assignmentHash === binding.assignmentHash
  );
}

export function assignedRoles(current: Context) {
  const roles = current.members
    .filter((member) => member.kind === 'participant')
    .map((member) => {
      const role = current.definition.roles.find((r) => r.id === member.roleId);
      if (!role) changed();
      return { actorId: member.actorId, roleId: role.id, role: role.name };
    });
  if (!roles.length || roles.length > 4) changed();
  return roles;
}

type Role = ReturnType<typeof assignedRoles>[number];
type Seat = Role & {
  revision: string;
  admitUntil: number;
  pass: Buffer | null;
  session: string | null;
};
type Room = {
  id: string;
  owner: Actor;
  binding: RoomRequest;
  expires: number;
  seats: Seat[];
  issued: Set<string>;
};

function changed(): never {
  throw new AppError(409, 'ROOM_CHANGED', 'Check the exercise and its assigned roles again.');
}
function expired(): never {
  throw new AppError(401, 'SIGN_IN_REQUIRED', 'Access ended. Ask the facilitator for a new pass.');
}

// Independent of both the facilitator login and the shared-browser cookie.
// At most one participant session per seat, in one locked exercise per listener.
export class NetworkRoom {
  private room: Room | undefined;
  private attempts = new Map<string, number>();
  private failures = 0;
  private retryAt = 0;

  constructor(
    readonly address: string,
    private readonly exercises: ExerciseService,
    private readonly sessions: Sessions,
    private readonly now: () => number = Date.now,
  ) {}

  private current() {
    const room = this.room;
    if (!room) return;
    if (this.now() < room.expires) {
      try {
        const current = this.exercises.context(room.owner, 'technical', room.binding.runId, true);
        if (matchesRoom(current, room.binding)) return room;
      } catch (error) {
        this.room = undefined;
        if (!(error instanceof AppError)) throw error;
      }
    }
    this.room = undefined;
  }

  status(runId: string): NonNullable<RoomStatus['network']> {
    const room = this.current();
    const active = room?.binding.runId === runId;
    return {
      address: this.address,
      active,
      elsewhere: !!room && !active,
      roomId: active ? room.id : null,
      seats: active
        ? room.seats.map(({ roleId, role, revision, session, pass, admitUntil }) => ({
            roleId,
            role,
            revision,
            state: session ? 'joined' : pass && this.now() < admitUntil ? 'waiting' : 'ended',
          }))
        : [],
    };
  }

  private issue(room: Room, role: Role) {
    let pass: string;
    let digest: string;
    do {
      pass = String(randomInt(100_000_000)).padStart(8, '0');
      digest = contentHash(room.id + pass);
    } while (room.issued.has(digest));
    room.issued.add(digest);
    const revision = randomUUID();
    const { actorId, roleId } = role;
    const seat: Seat = {
      actorId,
      roleId,
      role: role.role,
      revision,
      admitUntil: Math.min(room.expires, this.now() + 15 * 60_000),
      pass: Buffer.from(digest, 'hex'),
      session: null,
    };
    return { seat, invitation: { roleId, role: role.role, pass, revision } };
  }

  open(owner: Actor, binding: RoomRequest, current: Context): NetworkPasses {
    if (this.current() || !matchesRoom(current, binding)) changed();
    const roles = assignedRoles(current);
    if (new Set(roles.map((role) => role.roleId)).size !== roles.length) changed();
    const room: Room = {
      id: randomUUID(),
      owner,
      binding,
      seats: [],
      expires: this.now() + sessionSeconds * 1000,
      issued: new Set(),
    };
    const passes = roles.map((role) => {
      const { seat, invitation } = this.issue(room, role);
      room.seats.push(seat);
      return invitation;
    });
    this.room = room;
    return { passes };
  }

  replace(input: ReplaceNetworkPass): NetworkPasses {
    const room = this.current();
    if (!room || room.binding.runId !== input.runId) changed();
    const index = room.seats.findIndex(
      (seat) => seat.roleId === input.roleId && seat.revision === input.revision,
    );
    if (index < 0) changed();
    const { seat, invitation } = this.issue(room, room.seats[index]!);
    room.seats[index] = seat;
    return { passes: [invitation] };
  }

  close(input: CloseNetwork) {
    const room = this.current();
    if (!room || room.binding.runId !== input.runId || room.id !== input.roomId) changed();
    this.room = undefined;
  }

  join(pass: string, ip: string, cookie?: string) {
    const now = this.now();
    if (now >= this.retryAt) {
      this.attempts.clear();
      this.failures = 0;
      this.retryAt = now + 60_000;
    }
    const failed = this.attempts.get(ip) ?? 0;
    if (failed >= 5 || this.failures >= 20)
      throw new AppError(429, 'RATE_LIMITED', 'Too many incorrect passes. Try again in a minute.');
    const pending = this.room;
    if (
      pending &&
      cookie &&
      pending.seats.some((s) => s.session === contentHash(cookie)) &&
      this.current()
    )
      throw new AppError(409, 'SIGN_OUT_FIRST', 'Sign out before joining with another pass.');
    const digest = Buffer.from(contentHash((pending?.id ?? '') + pass), 'hex');
    const seat = pending?.seats.find((s) => s.pass && timingSafeEqual(s.pass, digest));
    if (!seat || seat.admitUntil <= now || !pending || !this.current()) {
      this.attempts.set(ip, failed + 1);
      this.failures++;
      throw new AppError(
        401,
        'INVALID_PASS',
        'This pass is not available. Ask the facilitator to check it.',
      );
    }
    const actor = this.sessions.participant(seat.actorId);
    const token = randomBytes(32).toString('hex');
    seat.pass = null;
    seat.session = contentHash(token);
    return {
      actor,
      revision: seat.revision,
      token,
      maxAge: Math.ceil((pending.expires - now) / 1000),
    };
  }

  // The cookie is a capability, while the seat revision only protects old tabs.
  // Revalidate the exercise and the exact assignment even for read-only requests.
  access(
    cookie: string | undefined,
    revision: string | string[] | undefined,
    allowUnpinned = false,
  ) {
    if (!cookie) expired();
    const digest = contentHash(cookie);
    const seat = this.room?.seats.find((s) => s.session === digest);
    if (!seat || ((!allowUnpinned || revision !== undefined) && seat.revision !== revision))
      expired();
    const room = this.current();
    if (!room) expired();
    const actor = this.sessions.participant(seat.actorId);
    return { actor, runId: room.binding.runId, revision: seat.revision };
  }

  signOut(cookie: string | undefined, revision: string | string[] | undefined) {
    const current = this.access(cookie, revision);
    this.room!.seats.find((seat) => seat.revision === current.revision)!.session = null;
  }
}
