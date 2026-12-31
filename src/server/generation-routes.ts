import { Type } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';
import { AiReviewSchema } from '../contracts/ai-review.js';
import { requireAiReview } from './ai-review.js';
import { ErrorSchema, IdSchema } from '../contracts/profile.js';
import {
  GenerationContextSchema,
  PackageDraftViewSchema,
  SelectPackageTargetSchema,
  OpenExampleSchema,
  OpenTemplateSchema,
  GeneratePackageSchema,
  ReviewPositionSchema,
  ReviewFollowUpSchema,
  ReviewPreparationSchema,
  FreezePackageSchema,
  type GeneratePackage,
  type SelectPackageTarget,
  type OpenExample,
  type OpenTemplate,
  type ReviewPosition,
  type ReviewFollowUp,
  type ReviewPreparation,
  type FreezePackage,
} from '../contracts/generation.js';
import type { Sessions } from './access.js';
import type { GenerationService } from './generation-service.js';

export function registerGenerationRoutes(
  app: FastifyInstance,
  sessions: Sessions,
  service: GenerationService,
): void {
  const errors = Object.fromEntries(
    [400, 401, 403, 404, 409, 413, 500].map((code) => [code, ErrorSchema]),
  );
  const params = Type.Object({ id: IdSchema }, { additionalProperties: false });
  app.get(
    '/api/packages',
    { schema: { response: { 200: GenerationContextSchema, ...errors } } },
    async (request) => service.context(sessions.actor(request.cookies.ttx_session)),
  );
  app.post<{ Body: SelectPackageTarget }>(
    '/api/packages/selection',
    {
      schema: {
        body: SelectPackageTargetSchema,
        response: { 200: GenerationContextSchema, ...errors },
      },
    },
    async (request) => service.select(sessions.actor(request.cookies.ttx_session), request.body),
  );
  app.post<{ Body: OpenExample }>(
    '/api/packages/example',
    {
      schema: { body: OpenExampleSchema, response: { 200: PackageDraftViewSchema, ...errors } },
    },
    async (request) =>
      service.openExample(sessions.actor(request.cookies.ttx_session), request.body),
  );
  app.post<{ Body: OpenTemplate }>(
    '/api/packages/template',
    {
      schema: { body: OpenTemplateSchema, response: { 200: PackageDraftViewSchema, ...errors } },
    },
    async (request) =>
      service.openTemplate(sessions.actor(request.cookies.ttx_session), request.body),
  );
  app.post<{ Body: GeneratePackage }>(
    '/api/packages/preview',
    { schema: { body: GeneratePackageSchema, response: { 200: AiReviewSchema, ...errors } } },
    async (request) => service.preview(sessions.actor(request.cookies.ttx_session), request.body),
  );
  app.post<{ Body: GeneratePackage }>(
    '/api/packages',
    {
      schema: { body: GeneratePackageSchema, response: { 200: PackageDraftViewSchema, ...errors } },
    },
    async (request) =>
      service.generate(
        sessions.actor(request.cookies.ttx_session),
        request.body,
        requireAiReview(request),
      ),
  );
  app.get<{ Params: { id: string } }>(
    '/api/packages/:id',
    { schema: { params, response: { 200: PackageDraftViewSchema, ...errors } } },
    async (request) => service.get(sessions.actor(request.cookies.ttx_session), request.params.id),
  );
  app.post<{ Params: { id: string }; Body: ReviewPosition }>(
    '/api/packages/:id/review',
    {
      schema: {
        params,
        body: ReviewPositionSchema,
        response: { 200: PackageDraftViewSchema, ...errors },
      },
    },
    async (request) =>
      service.review(sessions.actor(request.cookies.ttx_session), request.params.id, request.body),
  );
  app.post<{ Params: { id: string }; Body: ReviewFollowUp }>(
    '/api/packages/:id/follow-ups',
    {
      schema: {
        params,
        body: ReviewFollowUpSchema,
        response: { 200: PackageDraftViewSchema, ...errors },
      },
    },
    async (request) =>
      service.reviewFollowUp(
        sessions.actor(request.cookies.ttx_session),
        request.params.id,
        request.body,
      ),
  );
  app.post<{ Params: { id: string }; Body: ReviewPreparation }>(
    '/api/packages/:id/preparation',
    {
      schema: {
        params,
        body: ReviewPreparationSchema,
        response: { 200: PackageDraftViewSchema, ...errors },
      },
    },
    async (request) =>
      service.reviewPreparation(
        sessions.actor(request.cookies.ttx_session),
        request.params.id,
        request.body,
      ),
  );
  app.post<{ Params: { id: string }; Body: FreezePackage }>(
    '/api/packages/:id/freeze',
    {
      schema: {
        params,
        body: FreezePackageSchema,
        response: { 200: PackageDraftViewSchema, ...errors },
      },
    },
    async (request) =>
      service.freeze(sessions.actor(request.cookies.ttx_session), request.params.id, request.body),
  );
}
