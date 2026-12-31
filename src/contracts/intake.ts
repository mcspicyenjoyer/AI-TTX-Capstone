import { Type, type Static } from '@sinclair/typebox';
import {
  ClaimSchema,
  EntitySchema,
  IdSchema,
  ProfileSchema,
  ProfileViewSchema,
  SourceSchema,
} from './profile.js';
import { ExtractionJobSchema } from './extraction.js';
import { FamilyAssessmentSchema } from './threat.js';

const strict = { additionalProperties: false };
const text = (maxLength: number) => Type.String({ minLength: 1, maxLength, pattern: '\\S' });
const review = Type.Union(
  (['pending', 'accepted', 'rejected'] as const).map((value) => Type.Literal(value)),
);
export const FileFormatSchema = Type.Union(
  (['drawio', 'drawio-svg', 'docx', 'pdf', 'text', 'guided'] as const).map((value) =>
    Type.Literal(value),
  ),
);
export const UnitSchema = Type.Object(
  {
    id: IdSchema,
    locator: text(240),
    text: text(4000),
    kind: Type.Union((['text', 'node', 'edge'] as const).map((value) => Type.Literal(value))),
    nodeId: Type.Optional(text(240)),
    from: Type.Optional(text(240)),
    to: Type.Optional(text(240)),
  },
  strict,
);
export const IntakeSourceSchema = Type.Object(
  {
    ...SourceSchema.properties,
    contentHash: Type.String({ pattern: '^[a-f0-9]{64}$' }),
    format: FileFormatSchema,
    units: Type.Array(UnitSchema, { minItems: 1, maxItems: 400 }),
    warnings: Type.Array(text(500), { maxItems: 20 }),
  },
  strict,
);
export const CandidateEntitySchema = Type.Object({ ...EntitySchema.properties, review }, strict);
export const CandidateClaimSchema = Type.Object({ ...ClaimSchema.properties, review }, strict);
export const ProposalSchema = Type.Object(
  {
    entities: Type.Array(CandidateEntitySchema, { maxItems: 150 }),
    claims: Type.Array(CandidateClaimSchema, { maxItems: 300 }),
  },
  strict,
);
const PlanChangeSchema = Type.Object(
  {
    original: CandidateClaimSchema,
    subjectName: EntitySchema.properties.name,
    objectName: Type.Union([EntitySchema.properties.name, Type.Null()]),
  },
  strict,
);
const PlanReviewSchema = Type.Array(
  Type.Object(
    {
      claimId: IdSchema,
      decision: Type.Union([
        Type.Literal('corrected'),
        Type.Literal('covered-elsewhere'),
        Type.Literal('outside-scope'),
        Type.Literal('unsupported'),
      ]),
    },
    strict,
  ),
  { minItems: 1, maxItems: 300 },
);
const answer = Type.Optional(text(160));
const AnswersSchema = Type.Object(
  { service: answer, system: answer, support: answer, business: answer, decision: answer },
  strict,
);
// Only the facilitator's preparation draft holds the complete interview.
export const InterviewSchema = Type.Object(
  {
    tier: Type.Union([Type.Literal('promoter'), Type.Literal('performer'), Type.Literal('unsure')]),
    format: Type.Optional(Type.Union([Type.Literal('shared-files'), Type.Literal('account')])),
    answers: AnswersSchema,
    responses: Type.Array(
      Type.Object(
        {
          question: Type.Integer({ minimum: 1, maximum: 16 }),
          note: text(1200),
          summary: Type.Optional(text(900)),
        },
        strict,
      ),
      { maxItems: 16 },
    ),
  },
  strict,
);
export const intakeSourceLimit = 10;
export const IntakeSchema = Type.Object(
  {
    id: IdSchema,
    revision: Type.Integer({ minimum: 1 }),
    organisationName: text(120),
    exerciseAim: ProfileSchema.properties.exerciseAim,
    exerciseNotes: ProfileSchema.properties.exerciseNotes,
    synthetic: Type.Literal(true),
    createdAt: Type.String({ format: 'date-time' }),
    updatedAt: Type.String({ format: 'date-time' }),
    interview: Type.Optional(InterviewSchema),
    interviewSourceId: Type.Optional(IdSchema),
    sources: Type.Array(IntakeSourceSchema, { maxItems: intakeSourceLimit }),
    ...ProposalSchema.properties,
    planReview: Type.Optional(PlanReviewSchema),
    confirmedProfile: Type.Union([
      Type.Object({ profileId: IdSchema, revisionId: IdSchema }, strict),
      Type.Null(),
    ]),
  },
  strict,
);
export const IntakeViewSchema = Type.Object(
  {
    draft: IntakeSchema,
    planChanges: Type.Optional(Type.Array(PlanChangeSchema, { maxItems: 300 })),
    contentHash: Type.String({ pattern: '^[a-f0-9]{64}$' }),
    extractionAvailable: Type.Boolean(),
    extractionJob: Type.Union([ExtractionJobSchema, Type.Null()]),
    scenarioCheck: Type.Optional(
      Type.Object(
        {
          status: Type.Union([
            Type.Literal('ready'),
            Type.Literal('needs-details'),
            Type.Literal('needs-ai'),
            Type.Literal('too-large'),
          ]),
          gaps: Type.Array(Type.Pick(FamilyAssessmentSchema, ['title', 'unmet']), { maxItems: 10 }),
          offlineOnly: Type.Optional(Type.Literal(true)),
          noteBudget: Type.Optional(
            Type.Object({ bytes: Type.Integer({ minimum: 0 }), offline: Type.Boolean() }, strict),
          ),
          awaitingStart: Type.Optional(Type.Array(IdSchema, { minItems: 1, maxItems: 150 })),
          needsRoles: Type.Optional(Type.Literal(true)),
        },
        strict,
      ),
    ),
    questions: Type.Array(text(500), { maxItems: 20 }),
    events: Type.Array(
      Type.Object(
        {
          revision: Type.Integer({ minimum: 1 }),
          action: text(80),
          actorName: text(120),
          at: Type.String({ format: 'date-time' }),
          rationale: text(1000),
        },
        strict,
      ),
      { maxItems: 500 },
    ),
  },
  strict,
);
export const IntakeListSchema = Type.Array(
  Type.Object(
    {
      id: IdSchema,
      organisationName: text(120),
      revision: Type.Integer({ minimum: 1 }),
      confirmed: Type.Boolean(),
    },
    strict,
  ),
  { maxItems: 20 },
);
export const CreateIntakeSchema = Type.Object(
  {
    organisationName: text(120),
    exerciseAim: ProfileSchema.properties.exerciseAim,
    synthetic: Type.Literal(true),
    commandId: IdSchema,
  },
  strict,
);
const command = {
  commandId: IdSchema,
  expectedRevision: Type.Integer({ minimum: 1 }),
  expectedHash: Type.String({ pattern: '^[a-f0-9]{64}$' }),
};
export const UploadSourceSchema = Type.Object(
  {
    ...command,
    title: text(120),
    version: text(30),
    kind: SourceSchema.properties.kind,
    format: FileFormatSchema,
    content: text(5_592_408),
    synthetic: Type.Literal(true),
  },
  strict,
);
export const InterviewIntakeSchema = Type.Object(
  {
    ...command,
    interview: InterviewSchema,
    synthetic: Type.Literal(true),
    reviewedAnswers: Type.Boolean(),
  },
  strict,
);
export const AnswerIntakeSchema = Type.Object(
  {
    ...command,
    answers: Type.Union([
      AnswersSchema,
      Type.Object({ serviceId: IdSchema, start: text(25) }, strict),
    ]),
    synthetic: Type.Literal(true),
    reviewedAnswers: Type.Literal(true),
  },
  strict,
);
export const ReviewIntakeSchema = Type.Object(
  {
    ...command,
    organisationName: text(120),
    ...ProposalSchema.properties,
    rationale: text(1000),
    rechecked: Type.Optional(
      Type.Object(
        {
          entityIds: Type.Array(IdSchema, { maxItems: 150, uniqueItems: true }),
          claimIds: Type.Array(IdSchema, { maxItems: 300, uniqueItems: true }),
        },
        strict,
      ),
    ),
  },
  strict,
);
export const ExtractIntakeSchema = Type.Object(command, strict);
export const ConfirmIntakeSchema = Type.Object(
  {
    ...command,
    acknowledgeUncertainties: Type.Literal(true),
    forExercise: Type.Optional(Type.Literal(true)),
    exerciseNotes: ProfileSchema.properties.exerciseNotes,
    planReview: Type.Optional(PlanReviewSchema),
  },
  strict,
);
export const ConfirmIntakeResultSchema = Type.Object(
  { intake: IntakeViewSchema, profile: ProfileViewSchema },
  strict,
);
export type SourceUnit = Static<typeof UnitSchema>;
export type IntakeSource = Static<typeof IntakeSourceSchema>;
export type Intake = Static<typeof IntakeSchema>;
export type PlanChange = Static<typeof PlanChangeSchema>;
export type PlanReview = Static<typeof PlanReviewSchema>;
export type IntakeView = Static<typeof IntakeViewSchema>;
export type Proposal = Static<typeof ProposalSchema>;
export type UploadSource = Static<typeof UploadSourceSchema>;
export type GuidedAnswers = Static<typeof AnswersSchema>;
export type Interview = Static<typeof InterviewSchema>;
export type InterviewIntake = Static<typeof InterviewIntakeSchema>;
export type AnswerIntake = Static<typeof AnswerIntakeSchema>;
export type ReviewIntake = Static<typeof ReviewIntakeSchema>;
export type IntakeCommand = Static<typeof ExtractIntakeSchema>;
export type CreateIntake = Static<typeof CreateIntakeSchema>;
export type ConfirmIntake = Static<typeof ConfirmIntakeSchema>;
