import { Type, type Static } from '@sinclair/typebox';
import { IdSchema } from './profile.js';
import { DeliveredImageSchema, InjectImageSchema } from './artefact-images.js';

const strict = { additionalProperties: false };
const text = (maxLength = 1000) => Type.String({ minLength: 1, maxLength, pattern: '\\S' });
const hash = Type.String({ pattern: '^[a-f0-9]{64}$' });
const at = Type.String({ format: 'date-time' });
const revision = Type.Integer({ minimum: 1 });
export const TrackSchema = Type.Union([Type.Literal('technical'), Type.Literal('operational')]);
export const RunStateSchema = Type.Union([
  Type.Literal('draft'),
  Type.Literal('active'),
  Type.Literal('paused'),
  Type.Literal('completed'),
]);
export const PackageKindSchema = Type.Union([
  Type.Literal('engineering-fixture'),
  Type.Literal('development-skeleton'),
  Type.Literal('generated-five-inject'),
]);
export const RoleSchema = Type.Object(
  { id: IdSchema, name: text(120), briefing: text(3000) },
  strict,
);
export const InjectSchema = Type.Object(
  {
    id: IdSchema,
    revisionId: IdSchema,
    title: text(160),
    body: text(6000),
    recipientRoleIds: Type.Array(IdSchema, { minItems: 1, maxItems: 20, uniqueItems: true }),
    facilitatorNotes: text(3000),
    roleBodies: Type.Optional(
      Type.Array(Type.Object({ roleId: IdSchema, body: text(6000) }, strict), {
        minItems: 1,
        maxItems: 3,
      }),
    ),
    position: Type.Optional(Type.Integer({ minimum: 1, maximum: 15 })),
    decisionPoint: Type.Optional(Type.Union([text(80), Type.Null()])),
    expectedActions: Type.Optional(Type.Array(text(500), { minItems: 1, maxItems: 6 })),
    evaluationCriteria: Type.Optional(Type.Array(text(700), { minItems: 1, maxItems: 6 })),
    groundingClaimIds: Type.Optional(Type.Array(IdSchema, { minItems: 1, maxItems: 30 })),
    images: Type.Optional(Type.Array(InjectImageSchema, { maxItems: 2 })),
    // A reviewed follow-up to a main inject (ADR-049). After the parent is closed the
    // facilitator chooses one of its two options; the other never reaches participants.
    followUpOf: Type.Optional(
      Type.Object(
        {
          injectId: IdSchema,
          option: Type.Union([Type.Literal('a'), Type.Literal('b')]),
          trigger: text(500),
          // Information-only follow-ups are read and acknowledged; they take no team
          // response. 'required' is for a follow-up that brings a new action to assess.
          response: Type.Union([Type.Literal('information-only'), Type.Literal('required')]),
        },
        strict,
      ),
    ),
  },
  strict,
);
export const PackageSchema = Type.Object(
  {
    id: IdSchema,
    revisionId: IdSchema,
    track: TrackSchema,
    kind: PackageKindSchema,
    title: text(160),
    synthetic: Type.Literal(true),
    profileId: IdSchema,
    profileRevisionId: IdSchema,
    profileHash: hash,
    objectives: Type.Optional(Type.Array(text(700), { minItems: 3, maxItems: 3 })),
    scenario: Type.Optional(text(3000)),
    sourceReviewHash: Type.Optional(hash),
    facilitatorSupplierIds: Type.Optional(
      Type.Union([
        Type.Array(IdSchema, { maxItems: 0 }),
        Type.Array(IdSchema, { minItems: 2, maxItems: 2 }),
      ]),
    ),
    briefing: Type.Object(
      {
        revisionId: IdSchema,
        common: text(4000),
        references: Type.Array(text(500), { minItems: 1, maxItems: 20 }),
        gaps: Type.Array(
          Type.Object(
            {
              id: IdSchema,
              description: text(),
              disposition: Type.Union([
                Type.Literal('exercise-assumption'),
                Type.Literal('retained-gap'),
                Type.Literal('hold'),
              ]),
              rationale: text(),
            },
            strict,
          ),
          { maxItems: 20 },
        ),
      },
      strict,
    ),
    roles: Type.Array(RoleSchema, { minItems: 1, maxItems: 20 }),
    injects: Type.Array(InjectSchema, { maxItems: 15 }),
  },
  strict,
);
export const MemberSchema = Type.Object(
  {
    actorId: IdSchema,
    displayName: text(120),
    kind: Type.Union([Type.Literal('facilitator'), Type.Literal('participant')]),
    roleId: Type.Union([IdSchema, Type.Null()]),
  },
  strict,
);
export const RunSchema = Type.Object(
  {
    id: IdSchema,
    track: TrackSchema,
    packageId: IdSchema,
    packageRevisionId: IdSchema,
    revision,
    state: RunStateSchema,
  },
  strict,
);
export const RunListSchema = Type.Array(
  Type.Object(
    {
      id: IdSchema,
      track: TrackSchema,
      title: text(160),
      state: RunStateSchema,
      kind: PackageKindSchema,
      completedAt: Type.Optional(at),
    },
    strict,
  ),
  { maxItems: 100 },
);
export const PreparationSchema = Type.Object(
  {
    actorId: IdSchema,
    confirmedAt: at,
    packageHash: hash,
    assignmentHash: hash,
    briefingRevisionId: IdSchema,
  },
  strict,
);
export const ApprovalSchema = Type.Object(
  {
    id: IdSchema,
    runId: IdSchema,
    runRevision: revision,
    packageRevisionId: IdSchema,
    packageHash: hash,
    assignmentHash: hash,
    injectId: IdSchema,
    injectRevisionId: IdSchema,
    contentHash: hash,
    recipientIds: Type.Array(IdSchema, { minItems: 1, maxItems: 50, uniqueItems: true }),
    actorId: IdSchema,
    approvedAt: at,
  },
  strict,
);
export const ReleaseSchema = Type.Object(
  {
    id: IdSchema,
    runId: IdSchema,
    approvalId: IdSchema,
    injectId: IdSchema,
    injectRevisionId: IdSchema,
    title: text(160),
    body: text(6000),
    releasedAt: at,
    recipientIds: Type.Array(IdSchema, { minItems: 1, maxItems: 50, uniqueItems: true }),
    // Facilitator evidence only. Never include these in the participant inbox.
    unassessedActions: Type.Optional(Type.Array(text(500), { minItems: 1, maxItems: 6 })),
    deliveries: Type.Optional(
      Type.Array(
        Type.Object(
          {
            actorId: IdSchema,
            body: text(6000),
            images: Type.Optional(Type.Array(DeliveredImageSchema, { maxItems: 2 })),
          },
          strict,
        ),
        {
          minItems: 1,
          maxItems: 50,
        },
      ),
    ),
  },
  strict,
);
// The facilitator-reviewed interpretation in force when a choice is made. A null follow-up
// id means that reviewed interpretation abstained.
export const FollowUpRecommendationSchema = Type.Object(
  {
    interpretationId: IdSchema,
    interpretationRevision: revision,
    recommendedInjectId: Type.Union([IdSchema, Type.Null()]),
  },
  strict,
);
export const FollowUpSelectionSchema = Type.Object(
  {
    id: IdSchema,
    runId: IdSchema,
    runRevision: revision,
    packageHash: hash,
    parentInjectId: IdSchema,
    parentReleaseId: IdSchema,
    injectId: IdSchema,
    rationale: text(2000),
    // Absent when no reviewed interpretation existed: the facilitator chose unaided.
    recommendation: Type.Optional(FollowUpRecommendationSchema),
    actorId: IdSchema,
    selectedAt: at,
  },
  strict,
);
export const InboxSchema = Type.Array(
  Type.Object(
    {
      ...Type.Pick(ReleaseSchema, [
        'id',
        'runId',
        'injectId',
        'injectRevisionId',
        'title',
        'body',
        'releasedAt',
      ]).properties,
      // Optional reading copy of this recipient's already-released update. Never evidence.
      readingBody: Type.Optional(text(9000)),
      // Start of the verified closing prompt in readingBody (or body if no reading copy).
      promptStart: Type.Optional(Type.Integer({ minimum: 1, maximum: 9000 })),
      images: Type.Optional(Type.Array(DeliveredImageSchema, { maxItems: 2 })),
    },
    strict,
  ),
  { maxItems: 15 },
);
export const BriefingViewSchema = Type.Object(
  {
    runId: IdSchema,
    track: TrackSchema,
    state: RunStateSchema,
    revisionId: IdSchema,
    common: text(4000),
    references: Type.Array(text(500), { maxItems: 20 }),
    role: RoleSchema,
  },
  strict,
);
export const ReviewSchema = Type.Object(
  {
    run: RunSchema,
    package: PackageSchema,
    packageHash: hash,
    assignmentHash: hash,
    members: Type.Array(MemberSchema, { maxItems: 50 }),
    profileConfirmed: Type.Boolean(),
    preparation: Type.Union([PreparationSchema, Type.Null()]),
    approval: Type.Union([ApprovalSchema, Type.Null()]),
    nextInject: Type.Union([
      Type.Object(
        {
          id: IdSchema,
          contentHash: hash,
          assessment: Type.Optional(
            Type.Array(
              Type.Object(
                {
                  action: text(500),
                  roleIds: Type.Array(IdSchema, { maxItems: 3, uniqueItems: true }),
                },
                strict,
              ),
              { maxItems: 6 },
            ),
          ),
        },
        strict,
      ),
      Type.Null(),
    ]),
    // Present while a closed inject's follow-up is still to be chosen or released.
    followUpChoice: Type.Union([
      Type.Object(
        {
          parentInjectId: IdSchema,
          parentReleaseId: IdSchema,
          optionIds: Type.Array(IdSchema, { minItems: 2, maxItems: 2, uniqueItems: true }),
          selectedInjectId: Type.Union([IdSchema, Type.Null()]),
          recommendation: Type.Union([FollowUpRecommendationSchema, Type.Null()]),
        },
        strict,
      ),
      Type.Null(),
    ]),
    followUpSelections: Type.Array(FollowUpSelectionSchema, { maxItems: 100 }),
    releases: Type.Array(ReleaseSchema, { maxItems: 15 }),
  },
  strict,
);
const command = { expectedRunRevision: revision, idempotencyKey: IdSchema };
export const StartRequestSchema = Type.Object(
  {
    ...command,
    packageHash: hash,
    assignmentHash: hash,
    acknowledgeBriefing: Type.Literal(true),
    acknowledgeGaps: Type.Literal(true),
    acknowledgeSimulation: Type.Literal(true),
  },
  strict,
);
export const StateRequestSchema = Type.Object({ ...command }, strict);
export const ApproveRequestSchema = Type.Object(
  {
    ...command,
    packageHash: hash,
    injectId: IdSchema,
    injectRevisionId: IdSchema,
    contentHash: hash,
    recipientIds: Type.Array(IdSchema, { minItems: 1, maxItems: 50, uniqueItems: true }),
  },
  strict,
);
export const ReleaseRequestSchema = Type.Object({ ...command, approvalId: IdSchema }, strict);
export const FollowUpSelectRequestSchema = Type.Object(
  {
    ...command,
    packageHash: hash,
    parentReleaseId: IdSchema,
    injectId: IdSchema,
    rationale: text(2000),
  },
  strict,
);
export const RunActivitySchema = Type.Array(
  Type.Object(
    {
      sequence: Type.Integer({ minimum: 1 }),
      runId: IdSchema,
      kind: Type.Union([
        // Read-only legacy kind: written only by builds before ADR-053 withdrew that
        // preparation check. Nothing records it now; it stays so earlier activity still loads.
        Type.Literal('step0-recorded'),
        Type.Literal('briefing-confirmed'),
        Type.Literal('inject-approved'),
        Type.Literal('inject-released'),
        Type.Literal('run-paused'),
        Type.Literal('run-resumed'),
        Type.Literal('run-recovered'),
        Type.Literal('response-recorded'),
        Type.Literal('disposition-recorded'),
        Type.Literal('position-closed'),
        Type.Literal('follow-up-selected'),
        Type.Literal('run-completed'),
      ]),
      actorId: Type.Union([IdSchema, Type.Null()]),
      occurredAt: at,
      referenceId: Type.Union([IdSchema, Type.Null()]),
      runRevision: revision,
    },
    strict,
  ),
  { maxItems: 100 },
);

export type Track = Static<typeof TrackSchema>;
export type ExercisePackage = Static<typeof PackageSchema>;
export type Inject = Static<typeof InjectSchema>;
export type Member = Static<typeof MemberSchema>;
export type Run = Static<typeof RunSchema>;
export type RunList = Static<typeof RunListSchema>;
export type Preparation = Static<typeof PreparationSchema>;
export type Approval = Static<typeof ApprovalSchema>;
export type Release = Static<typeof ReleaseSchema>;
export type Inbox = Static<typeof InboxSchema>;
export type BriefingView = Static<typeof BriefingViewSchema>;
export type Review = Static<typeof ReviewSchema>;
export type StartRequest = Static<typeof StartRequestSchema>;
export type StateRequest = Static<typeof StateRequestSchema>;
export type ApproveRequest = Static<typeof ApproveRequestSchema>;
export type ReleaseRequest = Static<typeof ReleaseRequestSchema>;
export type FollowUpSelection = Static<typeof FollowUpSelectionSchema>;
export type FollowUpSelectRequest = Static<typeof FollowUpSelectRequestSchema>;
export type RunActivity = Static<typeof RunActivitySchema>;
