import { readFileSync } from 'node:fs';
import type { ServerOptions } from 'node:https';
import { join } from 'node:path';
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import staticFiles from '@fastify/static';
import { Type } from '@sinclair/typebox';
import { BriefingViewSchema, InboxSchema, RunListSchema } from '../contracts/exercise.js';
import {
  ResponseRequestSchema,
  ResponseViewSchema,
  TeamOutcomesSchema,
  type ResponseRequest,
} from '../contracts/outcomes.js';
import { ErrorSchema, IdSchema } from '../contracts/profile.js';
import { JoinRoomSchema, NetworkMeSchema, seatHeader, type JoinRoom } from '../contracts/room.js';
import type { ArtefactImageService } from './artefact-image-service.js';
import { AppError } from './errors.js';
import type { ExerciseService } from './exercise-service.js';
import { privateHeaders, publicError } from './http-policy.js';
import {
  NetworkError,
  privateIPv4,
  verifyNetworkCertificate,
  type NetworkConfig,
} from './network-config.js';
import type { NetworkRoom } from './network-room.js';
import type { OutcomeService } from './outcome-service.js';

const root = '/api/tracks/technical/runs';
const params = Type.Object({ runId: IdSchema }, { additionalProperties: false });
type Path = { runId: string };
type SeatRequest = {
  headers: Record<string, string | string[] | undefined>;
  cookies: Record<string, string | undefined>;
};
type Services = {
  room: NetworkRoom;
  exercises: ExerciseService;
  outcomes: OutcomeService;
  images: ArtefactImageService;
};

// Register only participant operations here. Do not proxy to the local app:
// that would also make facilitator sign-in and future routes network reachable.
export async function participantApp(
  config: { origin: string; https: ServerOptions | undefined },
  directory: string,
  { room, exercises, outcomes, images }: Services,
) {
  const endpoint = new URL(config.origin);
  const secure = config.https !== undefined;
  if (
    endpoint.protocol !== (secure ? 'https:' : 'http:') ||
    (!secure && !privateIPv4(endpoint.hostname))
  )
    throw new NetworkError('settings');
  // A browser will not send a Secure cookie to an HTTP IP address. Keep the
  // HTTPS cookie unchanged and never read it as an HTTP participant session.
  const sessionName = secure ? '__Host-ttx_participant' : 'ttx_lan_' + endpoint.port;
  const sessionOptions = {
    path: secure ? '/' : '/api',
    httpOnly: true,
    sameSite: 'strict',
    secure,
  } as const;
  const app = Fastify({
    ...(config.https ? { https: config.https } : {}),
    logger: false,
    bodyLimit: 131_072,
    requestTimeout: 15_000,
    forceCloseConnections: true,
    ajv: { customOptions: { removeAdditional: false, coerceTypes: false, useDefaults: false } },
  });
  app.server.maxConnections = 100;
  const errors = Object.fromEntries(
    [400, 401, 403, 404, 409, 413, 429, 500].map((code) => [code, ErrorSchema]),
  );
  const authority = endpoint.host;
  app.addHook('onRequest', async (req, reply) => {
    reply.headers(privateHeaders).header('Cross-Origin-Resource-Policy', 'same-origin');
    if (!privateIPv4(req.ip) || req.headers.host !== authority)
      throw new AppError(403, 'INVALID_HOST', 'Use the participant address on the local network.');
    if (
      (req.headers.origin !== undefined || !['GET', 'HEAD'].includes(req.method)) &&
      req.headers.origin !== config.origin
    )
      throw new AppError(403, 'INVALID_ORIGIN', 'Use the participant address for this exercise.');
  });
  app.setErrorHandler((error, _request, reply) => {
    const { status, code, message } = publicError(error);
    return reply.code(status).send({ error: { code, message } });
  });
  app.setNotFoundHandler((_request, reply) =>
    reply
      .code(404)
      .send({ error: { code: 'NOT_FOUND', message: 'This resource is unavailable.' } }),
  );
  await app.register(cookie);
  function access(request: SeatRequest, runId?: string) {
    const member = room.access(request.cookies[sessionName], request.headers[seatHeader]);
    if (runId !== undefined && member.runId !== runId)
      throw new AppError(403, 'FORBIDDEN', 'This pass only opens your part of this exercise.');
    return member;
  }
  app.post<{ Body: JoinRoom }>(
    '/api/room/join',
    {
      bodyLimit: 128,
      schema: { body: JoinRoomSchema, response: { 200: NetworkMeSchema, ...errors } },
    },
    async (req, reply) => {
      const { token, actor, maxAge, revision } = room.join(
        req.body.pass,
        req.ip,
        req.cookies[sessionName],
      );
      reply.setCookie(sessionName, token, { ...sessionOptions, maxAge });
      return { actor, revision };
    },
  );
  app.delete('/api/session', async (req, reply) => {
    room.signOut(req.cookies[sessionName], req.headers[seatHeader]);
    // The token is now unusable. A delayed deletion header could otherwise
    // erase a newer sign-in on another tab before that tab can check its seat.
    return reply.code(204).send();
  });
  app.get('/api/me', { schema: { response: { 200: NetworkMeSchema, ...errors } } }, async (req) => {
    const { actor, revision } = room.access(
      req.cookies[sessionName],
      req.headers[seatHeader],
      true,
    );
    return { actor, revision };
  });
  app.get(root, { schema: { response: { 200: RunListSchema, ...errors } } }, async (req) => {
    const { actor, runId } = access(req);
    return exercises.list(actor, 'technical', runId);
  });
  app.get<{ Params: Path }>(
    root + '/:runId/briefing',
    { schema: { params, response: { 200: BriefingViewSchema, ...errors } } },
    async (req) =>
      exercises.briefing(access(req, req.params.runId).actor, 'technical', req.params.runId),
  );
  app.get<{ Params: Path }>(
    root + '/:runId/inbox',
    { schema: { params, response: { 200: InboxSchema, ...errors } } },
    async (req) =>
      exercises.inbox(access(req, req.params.runId).actor, 'technical', req.params.runId),
  );
  app.get<{ Params: Path }>(
    root + '/:runId/team-responses',
    { schema: { params, response: { 200: TeamOutcomesSchema, ...errors } } },
    async (req) =>
      outcomes.team(access(req, req.params.runId).actor, 'technical', req.params.runId),
  );
  app.post<{ Params: Path; Body: ResponseRequest }>(
    root + '/:runId/team-responses',
    {
      schema: {
        params,
        body: ResponseRequestSchema,
        response: { 200: ResponseViewSchema, ...errors },
      },
    },
    async (req) =>
      outcomes.respond(
        access(req, req.params.runId).actor,
        'technical',
        req.params.runId,
        req.body,
      ),
  );
  app.get<{ Params: { id: string } }>(
    '/api/artefact-images/:id',
    { schema: { params: Type.Object({ id: IdSchema }), response: errors } },
    async (req, reply) => {
      // Image elements cannot supply a seat header. Require the exact image
      // in this role's current exercise, not a previous use of the same account.
      const { actor, runId } = room.access(req.cookies[sessionName], req.headers[seatHeader], true);
      const id = req.params.id;
      if (
        !exercises.inbox(actor, 'technical', runId).some((r) => r.images?.some((i) => i.id === id))
      )
        throw new AppError(403, 'FORBIDDEN', 'Image unavailable to this account.');
      return reply.type('image/png').send(images.read(actor, id));
    },
  );
  const index = readFileSync(join(directory, 'index.html'), 'utf8');
  const page = index.replace('<html ', '<html data-participant="lan" ');
  if (page === index) throw new NetworkError('settings');
  app.get('/', async (_req, reply) => reply.type('text/html').send(page));
  await app.register(staticFiles, {
    root: join(directory, 'assets'),
    prefix: '/assets/',
    dotfiles: 'deny',
    index: false,
    allowedPath: (path) => /^\/?[A-Za-z0-9_-]+\.(?:js|css)$/.test(path),
  });
  return app;
}

export async function startNetwork(config: NetworkConfig, directory: string, services: Services) {
  const app = await participantApp(config, directory, services);
  try {
    await app.listen({ host: config.host, port: config.port });
    if (config.https) await verifyNetworkCertificate(config);
    return () => app.close();
  } catch (error) {
    await app.close();
    if (error instanceof NetworkError) throw error;
    throw new NetworkError('port');
  }
}
