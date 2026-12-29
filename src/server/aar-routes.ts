import { Type } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';
import { AiReviewSchema } from '../contracts/ai-review.js';
import { requireAiReview } from './ai-review.js';
import { ErrorSchema, IdSchema } from '../contracts/profile.js';
import {
  AarListSchema,
  AarViewSchema,
  RequestAarSchema,
  ReviewAarSchema,
  WorksheetRequestSchema,
  WorksheetSchema,
  type RequestAar,
  type ReviewAar,
  type WorksheetRequest,
} from '../contracts/aar.js';
import type { Sessions } from './access.js';
import type { AarService } from './aar-service.js';

export function registerAarRoutes(
  app: FastifyInstance,
  sessions: Sessions,
  service: AarService,
): void {
  const errors = Object.fromEntries(
    [400, 401, 403, 404, 409, 413, 500].map((code) => [code, ErrorSchema]),
  );
  const params = Type.Object({ runId: IdSchema }, { additionalProperties: false });
  const base = '/api/tracks/technical/runs/:runId/aars';
  app.get<{ Params: { runId: string } }>(
    base,
    { schema: { params, response: { 200: AarListSchema, ...errors } } },
    async (request) =>
      service.list(sessions.actor(request.cookies.ttx_session), request.params.runId),
  );
  app.post<{ Params: { runId: string }; Body: RequestAar }>(
    base + '/preview',
    { schema: { params, body: RequestAarSchema, response: { 200: AiReviewSchema, ...errors } } },
    async (request) =>
      service.preview(
        sessions.actor(request.cookies.ttx_session),
        request.params.runId,
        request.body,
      ),
  );
  app.post<{ Params: { runId: string }; Body: RequestAar }>(
    base,
    { schema: { params, body: RequestAarSchema, response: { 200: AarViewSchema, ...errors } } },
    async (request) =>
      service.request(
        sessions.actor(request.cookies.ttx_session),
        request.params.runId,
        request.body,
        requireAiReview(request),
      ),
  );
  app.post<{ Params: { runId: string }; Body: WorksheetRequest }>(
    base + '/worksheet',
    {
      schema: {
        params,
        body: WorksheetRequestSchema,
        response: { 200: WorksheetSchema, ...errors },
      },
    },
    async (request) => ({
      text: service.worksheet(
        sessions.actor(request.cookies.ttx_session),
        request.params.runId,
        request.body,
      ),
    }),
  );
  app.post<{ Params: { runId: string; id: string }; Body: ReviewAar }>(
    base + '/:id/review',
    {
      // A Final draft can repeat five of its 25 fields as context. Allow
      // for full multibyte quotations; the request limit is in bytes.
      bodyLimit: 512_000,
      schema: {
        params: Type.Object({ runId: IdSchema, id: IdSchema }, { additionalProperties: false }),
        body: ReviewAarSchema,
        response: { 200: AarViewSchema, ...errors },
      },
    },
    async (request) =>
      service.review(
        sessions.actor(request.cookies.ttx_session),
        request.params.runId,
        request.params.id,
        request.body,
      ),
  );
}
