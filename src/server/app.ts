import { join } from 'node:path';
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import staticFiles from '@fastify/static';
import { Type } from '@sinclair/typebox';
import {
  ActivitySchema,
  ConfirmRequestSchema,
  ConfirmationSchema,
  ErrorSchema,
  IdSchema,
  LoginSchema,
  MeSchema,
  ProfileListSchema,
  ProfileViewSchema,
  type ConfirmRequest,
  type Login,
} from '../contracts/profile.js';
import { Store } from './storage.js';
import { Sessions, initialiseDemo, sessionCookie } from './access.js';
import { registerRoomAccess } from './room-access.js';
import { privateHeaders, publicError } from './http-policy.js';
import { NetworkRoom } from './network-room.js';
import { startNetwork } from './network-app.js';
import type { NetworkConfig } from './network-config.js';
import { ProfileService } from './profile-service.js';
import { AppError } from './errors.js';
import { initialiseExercises } from './exercise-demo.js';
import { ExerciseService } from './exercise-service.js';
import { registerExerciseRoutes } from './exercise-routes.js';
import { OutcomeService } from './outcome-service.js';
import { registerOutcomeRoutes } from './outcome-routes.js';
import { IntakeService, type ExtractionProvider } from './intake-service.js';
import { registerIntakeRoutes } from './intake-routes.js';
import { GenerationService } from './generation-service.js';
import { readPackageTarget, initialisePackagePlayers } from './generation-setup.js';
import { registerGenerationRoutes } from './generation-routes.js';
import type { PackageTarget } from '../contracts/generation.js';
import type { DesktopAi } from './desktop-ai.js';
import { InterpretationService } from './interpretation-service.js';
import { registerInterpretationRoutes } from './interpretation-routes.js';
import { RecordReportService } from './record-report-service.js';
import { registerRecordReportRoutes } from './record-report-routes.js';
import { AarService } from './aar-service.js';
import { registerAarRoutes } from './aar-routes.js';
import { startLocalAar, type LocalAar } from './local-aar.js';
import { ClarificationService, registerClarificationRoutes } from './clarification-service.js';
import { DebriefService, registerDebriefRoutes } from './debrief-service.js';
import { ArtefactImageService } from './artefact-image-service.js';
import { registerArtefactImageRoutes } from './artefact-image-routes.js';

export async function buildApp(options: {
  dataDirectory: string;
  publicPort: number;
  port?: number;
  staticDirectory?: string;
  network?: NetworkConfig;
  extractionProvider?: ExtractionProvider;
  subscriptionEnabled?: boolean;
  desktop?: boolean;
  desktopAi?: DesktopAi;
  localAar?: LocalAar;
  packageTarget?: PackageTarget;
}) {
  const subscription = !!(options.subscriptionEnabled || options.desktopAi);
  if (
    (subscription && options.localAar) ||
    (options.desktopAi && !options.desktop) ||
    (options.desktop &&
      (options.subscriptionEnabled || options.localAar || options.extractionProvider))
  )
    throw new Error('Select only one AI destination.');
  const packageTarget = options.packageTarget ?? readPackageTarget(options.dataDirectory);
  const store = new Store(join(options.dataDirectory, 'ttx.sqlite'));
  try {
    initialiseDemo(store, options.dataDirectory, !packageTarget);
    initialiseExercises(store, options.dataDirectory);
    initialisePackagePlayers(store, options.dataDirectory, !packageTarget);
    store.extractions.recover();
    // Reopening the desktop app never sends a request left by a previous session.
    store.transaction(() => {
      store.generation.recover(!!options.desktop);
      store.interpretations.recover(!!options.desktop);
      store.aars.recover(!!options.desktop);
      store.artefactImages.expire(true, !!options.desktop);
    });
  } catch (error) {
    store.close();
    throw error;
  }
  const profiles = new ProfileService(store);
  const sessions = new Sessions(store);
  const exercises = new ExerciseService(store);
  const outcomes = new OutcomeService(store, exercises);
  const network = options.network
    ? new NetworkRoom(options.network.origin + '/', exercises, sessions)
    : undefined;
  const images = subscription && !options.desktop;
  const generation = new GenerationService(store, packageTarget, subscription, images);
  const artefacts = new ArtefactImageService(store, generation, images);
  const interpretations = new InterpretationService(store, subscription);
  const aars = new AarService(store, options.localAar ? 'local' : subscription);
  const app = Fastify({
    logger: false,
    bodyLimit: 131_072,
    requestTimeout: 15_000,
    ajv: { customOptions: { removeAdditional: false, coerceTypes: false, useDefaults: false } },
  });
  let stopLocal: (() => Promise<void>) | undefined;
  let stopNetwork: (() => Promise<void>) | undefined;
  app.addHook('onClose', async () => {
    try {
      await stopNetwork?.();
      await stopLocal?.();
    } finally {
      store.close();
    }
  });
  await app.register(cookie);
  const origins = new Set([
    `http://localhost:${options.publicPort}`,
    `http://127.0.0.1:${options.publicPort}`,
  ]);
  const hosts = new Set([...origins].map((origin) => new URL(origin).host));
  hosts.add(`127.0.0.1:${options.port ?? options.publicPort}`);
  const errors = {
    400: ErrorSchema,
    401: ErrorSchema,
    403: ErrorSchema,
    404: ErrorSchema,
    409: ErrorSchema,
    413: ErrorSchema,
    429: ErrorSchema,
    500: ErrorSchema,
  };

  app.addHook('onRequest', async (request, reply) => {
    reply.headers(privateHeaders);
    if (!hosts.has(request.headers.host ?? ''))
      throw new AppError(
        403,
        'INVALID_HOST',
        'This demo is available only through its local address.',
      );
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      if (!origins.has(request.headers.origin ?? ''))
        throw new AppError(
          403,
          'INVALID_ORIGIN',
          'The request must come from the local application.',
        );
    }
  });
  app.setErrorHandler((error, _request, reply) => {
    const { status, code, message } = publicError(error);
    return reply.code(status).send({ error: { code, message } });
  });
  registerRoomAccess(app, sessions, exercises, errors, network);
  app.get('/healthz', async () => ({ status: 'ok', aiEnabled: subscription }));
  app.post<{ Body: Login }>(
    '/api/session',
    { schema: { body: LoginSchema, response: { 200: MeSchema, ...errors } } },
    async (request, reply) => {
      const result = sessions.login(request.body.username, request.body.accessCode);
      sessions.logout(request.cookies.ttx_session);
      sessionCookie(reply, result.token);
      return { actor: result.actor };
    },
  );
  app.delete('/api/session', async (request, reply) => {
    sessions.logout(request.cookies.ttx_session);
    return reply.clearCookie('ttx_session', { path: '/' }).code(204).send();
  });
  app.get('/api/me', { schema: { response: { 200: MeSchema, ...errors } } }, async (request) => ({
    actor: sessions.actor(request.cookies.ttx_session),
  }));
  app.get(
    '/api/profiles',
    { schema: { response: { 200: ProfileListSchema, ...errors } } },
    async (request) => {
      const actor = sessions.actor(request.cookies.ttx_session);
      if (actor.role !== 'facilitator')
        throw new AppError(403, 'FORBIDDEN', 'Organisation profiles are restricted to reviewers.');
      const selected = generation.selectedProfileId(actor);
      return store
        .listProfiles(actor.id)
        .sort((a, b) => Number(b.profileId === selected) - Number(a.profileId === selected));
    },
  );
  app.get<{ Params: { profileId: string; revisionId: string } }>(
    '/api/profiles/:profileId/revisions/:revisionId',
    {
      schema: {
        params: Type.Object(
          { profileId: IdSchema, revisionId: IdSchema },
          { additionalProperties: false },
        ),
        response: { 200: ProfileViewSchema, ...errors },
      },
    },
    async (request) =>
      profiles.get(
        sessions.actor(request.cookies.ttx_session),
        request.params.profileId,
        request.params.revisionId,
      ),
  );
  app.post<{ Body: ConfirmRequest }>(
    '/api/profile-confirmations',
    { schema: { body: ConfirmRequestSchema, response: { 200: ConfirmationSchema, ...errors } } },
    async (request) => profiles.confirm(sessions.actor(request.cookies.ttx_session), request.body),
  );
  app.get<{ Params: { profileId: string } }>(
    '/api/profiles/:profileId/activity',
    {
      schema: {
        params: Type.Object({ profileId: IdSchema }, { additionalProperties: false }),
        response: { 200: ActivitySchema, ...errors },
      },
    },
    async (request) => {
      profiles.requireReviewer(
        sessions.actor(request.cookies.ttx_session),
        request.params.profileId,
      );
      return store.activity(request.params.profileId);
    },
  );
  registerGenerationRoutes(app, sessions, generation);
  registerArtefactImageRoutes(app, sessions, artefacts);
  registerInterpretationRoutes(app, sessions, interpretations);
  registerExerciseRoutes(app, sessions, exercises, errors);
  registerRecordReportRoutes(app, sessions, new RecordReportService(store));
  registerAarRoutes(app, sessions, aars);
  registerClarificationRoutes(app, sessions, new ClarificationService(store));
  registerDebriefRoutes(app, sessions, new DebriefService(store));
  registerOutcomeRoutes(app, sessions, outcomes, errors);
  registerIntakeRoutes(
    app,
    sessions,
    new IntakeService(store, options.extractionProvider, 5000, subscription),
  );
  if (options.staticDirectory)
    await app.register(staticFiles, {
      root: options.staticDirectory,
      index: ['index.html'],
      dotfiles: 'deny',
    });
  app.setNotFoundHandler((_request, reply) =>
    reply
      .code(404)
      .send({ error: { code: 'NOT_FOUND', message: 'This resource is unavailable.' } }),
  );
  await app.ready();
  try {
    if (options.network && network) {
      if (!options.staticDirectory) throw new Error('Participant pages are missing.');
      stopNetwork = await startNetwork(options.network, options.staticDirectory, {
        room: network,
        exercises,
        outcomes,
        images: artefacts,
      });
    }
    if (options.localAar) stopLocal = startLocalAar(aars, options.localAar);
    if (options.desktopAi) {
      const { startDesktopAi } = await import('./desktop-ai.js');
      stopLocal = startDesktopAi(options.desktopAi, store, generation, interpretations, aars);
    }
  } catch (error) {
    await app.close();
    throw error;
  }
  return app;
}
