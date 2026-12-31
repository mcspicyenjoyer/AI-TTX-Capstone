import { randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { Type, type TSchema } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';
import { IdSchema, MeSchema, type Actor } from '../contracts/profile.js';
import {
  CloseNetworkSchema,
  JoinRoomSchema,
  NetworkPassesSchema,
  PassesSchema,
  ReplaceNetworkPassSchema,
  RoomRequestSchema,
  RoomStatusSchema,
  SharedRequestSchema,
  type CloseNetwork,
  type JoinRoom,
  type ReplaceNetworkPass,
  type RoomRequest,
  type SharedRequest,
} from '../contracts/room.js';
import { sessionCookie, sessionSeconds, type Sessions } from './access.js';
import { contentHash } from './integrity.js';
import { AppError } from './errors.js';
import type { ExerciseService } from './exercise-service.js';
import { assignedRoles, matchesRoom, type NetworkRoom } from './network-room.js';

type Room = {
  id: string;
  binding: RoomRequest;
  device: string;
  expires: number;
  failed: number;
  retryAt: number;
  seats: { actorId: string; digest: Buffer }[];
};
const roomPath = '/api/room';
const tracks = '/api/tracks/:track/runs';
const allowed = new Set(
  ['briefing', 'inbox', 'team-responses'].map((action) => tracks + '/:runId/' + action),
);

// A pass only works with the private browser cookie that created it. Neither the
// cookie nor the pass can sign in to the facilitator's account or another exercise.
export function registerRoomAccess(
  app: FastifyInstance,
  sessions: Sessions,
  exercises: ExerciseService,
  errors: Record<number, TSchema>,
  network?: NetworkRoom,
) {
  const rooms = new Map<string, Room>();
  function remove(runId: string) {
    sessions.revokeRoom(runId);
    rooms.delete(runId);
  }
  function liveRoom(runId: string) {
    const room = rooms.get(runId);
    if (room && room.expires <= Date.now()) {
      remove(runId);
      return;
    }
    return room;
  }
  function roomFor(cookie: string | undefined) {
    if (!cookie) return;
    const key = contentHash(cookie);
    for (const [runId, room] of rooms) if (room.device === key) return liveRoom(runId);
  }
  function stillAssigned(room: Room, actor: Actor) {
    const { runId } = room.binding;
    try {
      if (matchesRoom(exercises.context(actor, 'technical', runId, false), room.binding))
        return true;
    } catch (error) {
      if (!(error instanceof AppError) || ![403, 404, 409].includes(error.status)) throw error;
    }
    remove(runId);
    return false;
  }

  // Deny other API routes by default. The list route applies the same scope
  // before looking up exercises; the normal role and membership checks still run.
  app.addHook('preHandler', async (request) => {
    const url = request.routeOptions.url;
    if (!url?.startsWith('/api/')) return;
    const scope = sessions.room(request.cookies.ttx_session);
    if (!scope || url === '/api/session') return;
    // Completion in another browser or changed assignments end all passes together.
    const room = liveRoom(scope);
    if (!room || !stillAssigned(room, sessions.actor(request.cookies.ttx_session))) {
      throw new AppError(
        401,
        'SIGN_IN_REQUIRED',
        'This participant pass has ended. Ask the facilitator to check it.',
      );
    }
    if (url === '/api/me' || url === tracks) return;
    const params = request.params as { runId?: string; track?: string };
    if (params.track === 'technical' && params.runId === scope && allowed.has(url)) return;
    throw new AppError(403, 'FORBIDDEN', 'This pass only opens your part of this exercise.');
  });

  function review(actor: Actor, binding: RoomRequest) {
    const current = exercises.context(actor, 'technical', binding.runId, true);
    if (!matchesRoom(current, binding))
      throw new AppError(
        409,
        'ROOM_CHANGED',
        'Check the exercise and its assigned roles before sharing access.',
      );
    return current;
  }
  function status(current: ReturnType<typeof review>, cookie: string | undefined) {
    const runId = current.run.id;
    let room = liveRoom(runId);
    if (room && !matchesRoom(current, room.binding)) {
      remove(runId);
      room = undefined;
    }
    return {
      active: room?.device === contentHash(cookie ?? ''),
      sharedId: room?.id,
      ...(network ? { network: network.status(runId) } : {}),
    };
  }
  function checkSharedSet(binding: SharedRequest) {
    if (liveRoom(binding.runId)?.id !== binding.sharedId)
      throw new AppError(
        409,
        'ROOM_CHANGED',
        'Participant access changed. Check the current passes.',
      );
  }
  app.get<{ Params: { runId: string } }>(
    roomPath + '/:runId/status',
    {
      schema: {
        params: Type.Object({ runId: IdSchema }, { additionalProperties: false }),
        response: { 200: RoomStatusSchema, ...errors },
      },
    },
    async (req) => {
      const { runId } = req.params;
      const current = exercises.context(
        sessions.actor(req.cookies.ttx_session),
        'technical',
        runId,
        true,
      );
      return status(current, req.cookies.ttx_room);
    },
  );
  app.post<{ Body: SharedRequest }>(
    roomPath + '/passes',
    {
      schema: { body: SharedRequestSchema, response: { 200: PassesSchema, ...errors } },
    },
    async (req, reply) => {
      const binding = req.body;
      const current = review(sessions.actor(req.cookies.ttx_session), binding);
      checkSharedSet(binding);
      if (network?.status(binding.runId).active)
        throw new AppError(
          409,
          'ROOM_CHANGED',
          'End network access before using one shared computer.',
        );
      const device = randomBytes(32).toString('hex');
      const sharedId = randomUUID();
      const used = new Set<string>();
      const seats = assignedRoles(current).map(({ role, actorId }) => {
        let pass: string;
        do {
          pass = String(randomInt(100_000_000)).padStart(8, '0');
        } while (used.has(pass));
        used.add(pass);
        return { role, actorId, pass };
      });
      const previous = contentHash(req.cookies.ttx_room ?? '');
      for (const [id, room] of rooms)
        if (id === binding.runId || room.expires <= Date.now() || room.device === previous)
          remove(id);
      rooms.set(binding.runId, {
        id: sharedId,
        device: contentHash(device),
        binding,
        expires: Date.now() + sessionSeconds * 1000,
        failed: 0,
        retryAt: 0,
        seats: seats.map(({ actorId, pass }) => ({
          actorId,
          digest: Buffer.from(contentHash(device + pass), 'hex'),
        })),
      });
      reply.setCookie('ttx_room', device, {
        path: roomPath,
        httpOnly: true,
        sameSite: 'strict',
        maxAge: sessionSeconds,
      });
      return { sharedId, passes: seats.map(({ role, pass }) => ({ role, pass })) };
    },
  );
  app.post<{ Body: SharedRequest }>(
    roomPath + '/close',
    {
      schema: { body: SharedRequestSchema, response: { 200: RoomStatusSchema, ...errors } },
    },
    async (req, reply) => {
      const current = exercises.context(
        sessions.actor(req.cookies.ttx_session),
        'technical',
        req.body.runId,
        true,
      );
      if (
        current.hash !== req.body.packageHash ||
        current.assignmentHash !== req.body.assignmentHash
      )
        throw new AppError(
          409,
          'ROOM_CHANGED',
          'Check the exercise before closing participant access.',
        );
      checkSharedSet(req.body);
      remove(req.body.runId);
      if (!roomFor(req.cookies.ttx_room)) reply.clearCookie('ttx_room', { path: roomPath });
      return status(current, req.cookies.ttx_room);
    },
  );
  app.post<{ Body: JoinRoom }>(
    roomPath + '/join',
    {
      schema: { body: JoinRoomSchema, response: { 200: MeSchema, ...errors } },
    },
    async (req, reply) => {
      if (sessions.signedIn(req.cookies.ttx_session))
        throw new AppError(
          409,
          'SIGN_OUT_FIRST',
          'Hand over the computer before another person signs in.',
        );
      const device = req.cookies.ttx_room;
      const room = roomFor(device);
      const invalid = () =>
        new AppError(
          401,
          'INVALID_PASS',
          'This pass is not valid on this browser. Ask the facilitator to check it.',
        );
      if (!room || !device) throw invalid();
      const now = Date.now();
      if (now < room.retryAt)
        throw new AppError(
          429,
          'RATE_LIMITED',
          'Too many incorrect passes. Try again in a minute.',
        );
      const digest = Buffer.from(contentHash(device + req.body.pass), 'hex');
      const seat = room.seats.find((s) => timingSafeEqual(s.digest, digest));
      if (!seat) {
        if (++room.failed >= 5) {
          room.failed = 0;
          room.retryAt = now + 60_000;
        }
        throw invalid();
      }
      const actor = sessions.participant(seat.actorId);
      if (!stillAssigned(room, actor)) throw invalid();
      const session = sessions.joinRoom(actor, room.binding.runId, room.expires);
      sessionCookie(reply, session.token, Math.ceil((room.expires - now) / 1000));
      return { actor: session.actor };
    },
  );
  // Only the loopback facilitator app has these controls. The participant service
  // has no route to create, replace or inspect passes.
  if (!network) return;
  app.post<{ Body: RoomRequest }>(
    roomPath + '/network/passes',
    { schema: { body: RoomRequestSchema, response: { 200: NetworkPassesSchema, ...errors } } },
    async (req) => {
      const owner = sessions.actor(req.cookies.ttx_session);
      const current = review(owner, req.body);
      if (status(current, req.cookies.ttx_room).sharedId)
        throw new AppError(
          409,
          'ROOM_CHANGED',
          'End shared computer access before using the local network.',
        );
      return network.open(owner, req.body, current);
    },
  );
  app.post<{ Body: ReplaceNetworkPass }>(
    roomPath + '/network/replace',
    {
      schema: { body: ReplaceNetworkPassSchema, response: { 200: NetworkPassesSchema, ...errors } },
    },
    async (req) => {
      review(sessions.actor(req.cookies.ttx_session), req.body);
      return network.replace(req.body);
    },
  );
  app.post<{ Body: CloseNetwork }>(
    roomPath + '/network/close',
    { schema: { body: CloseNetworkSchema, response: { 200: RoomStatusSchema, ...errors } } },
    async (req) => {
      const current = review(sessions.actor(req.cookies.ttx_session), req.body);
      network.close(req.body);
      return status(current, req.cookies.ttx_room);
    },
  );
}
