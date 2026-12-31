import { Type, type Static, type TSchema } from '@sinclair/typebox';
import { IdSchema } from './profile.js';
import { decisionKinds } from './generation.js';
import { RecordReportViewSchema } from './record-report.js';

const strict = { additionalProperties: false };
const choice = <T extends string>(values: readonly T[]) =>
  Type.Union(values.map((value) => Type.Literal(value)));
const text = (maxLength: number) => Type.String({ minLength: 1, maxLength, pattern: '\\S' });
const hash = Type.String({ pattern: '^[a-f0-9]{64}$' });
const at = Type.String({ format: 'date-time' });
export const findingCategories = [
  'team-decision',
  'facilitator-observation',
  'reviewed-analysis',
  'profile-gap',
  'exercise-gap',
  'origin-not-established',
] as const;
export const AarEvidenceSchema = Type.Object(
  {
    recordId: IdSchema,
    field: text(160),
    quote: text(3000),
  },
  strict,
);
const FindingSchema = Type.Object(
  {
    id: IdSchema,
    category: choice(findingCategories),
    evidence: Type.Array(AarEvidenceSchema, { minItems: 1, maxItems: 4 }),
  },
  strict,
);
const actionBase = {
  id: IdSchema,
  findingIds: Type.Array(IdSchema, { minItems: 1, maxItems: 4, uniqueItems: true }),
  proposal: text(800),
};
// AI drafts can only propose: the owner stays blank for a person to decide.
export const ProposedActionSchema = Type.Object(
  { ...actionBase, status: Type.Literal('proposed'), owner: Type.Literal('') },
  strict,
);
// Only a facilitator review assigns an owner (a person in the run's confirmed profile) and a
// due date. Assignment is not completion; action-closure tracking remains out of scope.
export const AssignedActionSchema = Type.Object(
  {
    ...actionBase,
    status: Type.Literal('assigned'),
    owner: IdSchema,
    dueDate: Type.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' }),
  },
  strict,
);
const outputProperties = <T extends TSchema>(action: T) => ({
  scope: Type.Literal('discussion-only'),
  objectives: Type.Array(
    Type.Object(
      {
        objectiveId: choice(decisionKinds),
        strengths: Type.Array(FindingSchema, { maxItems: 4 }),
        areasForImprovement: Type.Array(FindingSchema, { maxItems: 4 }),
      },
      strict,
    ),
    { minItems: 3, maxItems: 3 },
  ),
  improvementActions: Type.Array(action, { maxItems: 12 }),
});
export const AarOutputSchema = Type.Object(outputProperties(ProposedActionSchema), strict);
// A question can refer to a team field already quoted under another objective.
// This is navigation, not another finding, a model-written quote or an assignment.
const relatedReply = Type.Optional(
  Type.Object(
    { recordId: IdSchema, field: choice(['actions', 'rationale', 'informationRequests'] as const) },
    strict,
  ),
);
const linkedProposal = Type.Object({ ...ProposedActionSchema.properties, relatedReply }, strict);
const linkedAssignment = Type.Object({ ...AssignedActionSchema.properties, relatedReply }, strict);
export const ResponseAarSchema = Type.Object(outputProperties(linkedProposal), strict);
// Only the app can attach closing replies outside the selected findings. Keep
// their text in the immutable snapshot and never ask the model for these IDs.
const decisionContext = Type.Optional(
  Type.Array(IdSchema, { minItems: 1, maxItems: 15, uniqueItems: true }),
);
const storedProposal = Type.Object({ ...ResponseAarSchema.properties, decisionContext }, strict);
export const ReviewedAarOutputSchema = Type.Object(
  {
    ...outputProperties(Type.Union([linkedProposal, linkedAssignment])),
    decisionContext,
  },
  strict,
);
const nullableOutput = Type.Union([storedProposal, Type.Null()]);
const nullableReviewedOutput = Type.Union([ReviewedAarOutputSchema, Type.Null()]);
// Facilitator decisions about a disputed link, never model-supplied fields.
const confirmedLinks = Type.Optional(
  Type.Array(Type.Object({ actionId: IdSchema, findingId: IdSchema }, strict), {
    minItems: 1,
    maxItems: 48,
    uniqueItems: true,
  }),
);
export const AarRecordSchema = Type.Object(
  {
    id: IdSchema,
    runId: IdSchema,
    ownerId: IdSchema,
    snapshotId: IdSchema,
    snapshotHash: hash,
    revision: Type.Integer({ minimum: 1 }),
    status: choice(['queued', 'running', 'ready', 'failed', 'manual'] as const),
    promptVersion: text(100),
    createdAt: at,
    updatedAt: at,
    startedAt: Type.Union([at, Type.Null()]),
    finishedAt: Type.Union([at, Type.Null()]),
    error: Type.Union([text(300), Type.Null()]),
    inputTokens: Type.Union([Type.Integer({ minimum: 0 }), Type.Null()]),
    outputTokens: Type.Union([Type.Integer({ minimum: 0 }), Type.Null()]),
    proposal: nullableOutput,
    review: Type.Union([
      Type.Object(
        {
          decision: choice(['accept', 'edit', 'reject', 'override'] as const),
          notes: text(1500),
          actorId: IdSchema,
          recordedAt: at,
          output: nullableReviewedOutput,
          confirmedLinks,
        },
        strict,
      ),
      Type.Null(),
    ]),
  },
  strict,
);
export const AarViewSchema = Type.Object({ record: AarRecordSchema, hash }, strict);
export const AarListSchema = Type.Object(
  {
    enabled: Type.Boolean(),
    localOnly: Type.Boolean(),
    remainingCalls: Type.Integer({ minimum: 0, maximum: 3 }),
    records: Type.Array(AarViewSchema, { maxItems: 20 }),
    // People in the run's confirmed profile who may be assigned improvement actions.
    people: Type.Array(Type.Object({ id: IdSchema, name: text(160) }, strict), { maxItems: 150 }),
  },
  strict,
);
export const RequestAarSchema = Type.Object(
  {
    commandId: IdSchema,
    snapshotId: IdSchema,
    snapshotHash: hash,
    mode: choice(['ai', 'responses', 'local-responses', 'manual'] as const),
  },
  strict,
);
export const WorksheetRequestSchema = Type.Object(
  {
    snapshotId: IdSchema,
    snapshotHash: hash,
    draft: Type.Optional(Type.Object({ id: IdSchema, hash }, strict)),
  },
  strict,
);
export type WorksheetRequest = Static<typeof WorksheetRequestSchema>;
export const WorksheetSchema = Type.Object({ text: Type.String({ minLength: 1 }) }, strict);
export const ReviewAarSchema = Type.Object(
  {
    commandId: IdSchema,
    expectedRevision: Type.Integer({ minimum: 1 }),
    expectedHash: hash,
    decision: choice(['accept', 'edit', 'reject', 'override'] as const),
    notes: text(1500),
    output: nullableReviewedOutput,
    confirmedLinks,
  },
  strict,
);
export const AarJobSchema = Type.Object(
  {
    id: IdSchema,
    snapshot: RecordReportViewSchema,
    promptVersion: text(100),
  },
  strict,
);
export const AarResultSchema = Type.Object(
  {
    id: IdSchema,
    failed: Type.Boolean(),
    output: Type.Unknown(),
    inputTokens: Type.Integer({ minimum: -1 }),
    outputTokens: Type.Integer({ minimum: -1 }),
  },
  strict,
);
export type AarOutput = Static<typeof storedProposal>;
export type ReviewedAarOutput = Static<typeof ReviewedAarOutputSchema>;
export type ImprovementAction = ReviewedAarOutput['improvementActions'][number];
export type AarFinding = AarOutput['objectives'][number]['strengths'][number];
export type AarRecord = Static<typeof AarRecordSchema>;
export const closingRepliesAarVersion = 'record-only-aar-15';
export const timedReviewsAarVersion = 'record-only-aar-16';

// A manual report or manual recovery after a failed draft has no AI proposal to check.
export function reviewVersion(record: Pick<AarRecord, 'promptVersion' | 'proposal'>) {
  return record.proposal ? record.promptVersion : undefined;
}
export type AarView = Static<typeof AarViewSchema>;
export type RequestAar = Static<typeof RequestAarSchema>;
export type ReviewAar = Static<typeof ReviewAarSchema>;
