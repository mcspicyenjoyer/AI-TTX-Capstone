import { Type, type Static } from '@sinclair/typebox';
import { actionKinds, legacyActionKinds } from './generation.js';
import { TeamResponseSchema } from './outcomes.js';
import { IdSchema } from './profile.js';

const strict = { additionalProperties: false };
const choice = <T extends string>(values: readonly T[]) =>
  Type.Union(values.map((value) => Type.Literal(value)));

export const InterpretationResponseSchema = Type.Pick(TeamResponseSchema, [
  'actions',
  'rationale',
  'informationRequests',
]);
export const ResponseQuoteSchema = Type.Object(
  {
    field: choice(['actions', 'rationale', 'informationRequests'] as const),
    quote: Type.String({ minLength: 1, maxLength: 3000, pattern: '\\S' }),
  },
  strict,
);
// One assessed action. The provider schemas evaluated in October list exactly the original
// twelve keys (ADR-051 pins them); stored records and later families use every key (ADR-054).
function actionAssessment<T extends string>(keys: readonly T[]) {
  return Type.Object(
    {
      actionKey: choice(keys),
      label: choice(['present', 'partial', 'missing', 'unclear'] as const),
      evidence: Type.Union([
        Type.Array(ResponseQuoteSchema, { minItems: 1, maxItems: 3, uniqueItems: true }),
        Type.Literal('no supporting text'),
      ]),
    },
    strict,
  );
}
export const ActionAssessmentSchema = actionAssessment(actionKinds);
const actionAssessments = <T extends string>(keys: readonly T[]) =>
  Type.Array(actionAssessment(keys), { minItems: 1, maxItems: 6 });
export const ActionAssessmentsSchema = actionAssessments(actionKinds);
export const ResponseEvidenceSchema = ActionAssessmentSchema.properties.evidence;
export const EvaluationCaseIdSchema = Type.String({ pattern: '^[A-Za-z0-9][A-Za-z0-9-]{0,63}$' });
const shortQuote = Type.Object(
  {
    ...ResponseQuoteSchema.properties,
    quote: Type.String({ minLength: 1, maxLength: 500, pattern: '\\S' }),
  },
  strict,
);
const decisionRef = {
  update: Type.Integer({ minimum: 1, maximum: 5 }),
  followUp: Type.Boolean(),
};
// A reference to earlier discussion explains wording; it is not evidence of
// a new decision. Keep it separate from the current reply's assessment.
export const ResponseFitSchema = Type.Object(
  {
    kind: choice([
      'expected',
      'alternative',
      'incomplete',
      'disagreement',
      'off-topic',
      'no-fit',
    ] as const),
    evidence: Type.Union([shortQuote, Type.Null()]),
    context: Type.Union([
      Type.Object({ ...decisionRef, ...shortQuote.properties }, strict),
      Type.Null(),
    ]),
    question: Type.Union([
      Type.String({ minLength: 1, maxLength: 240, pattern: '\\S' }),
      Type.Null(),
    ]),
  },
  strict,
);
export type ResponseFit = Static<typeof ResponseFitSchema>;
const shortEvidence = (maxItems: number) =>
  Type.Union([
    Type.Array(shortQuote, { minItems: 1, maxItems, uniqueItems: true }),
    Type.Literal('no supporting text'),
  ]);
const summaryEvidence = shortEvidence(2);
const assessmentFor = <T extends string>(keys: readonly T[]) => ({
  actions: actionAssessments(keys),
  summary: Type.Object({ decision: summaryEvidence, rationale: summaryEvidence }, strict),
  risks: Type.Array(
    Type.Object(
      {
        kind: choice([
          'unverified-team-claim',
          'unresolved-disagreement',
          'ai-directed-instruction',
        ] as const),
        evidence: Type.Array(ResponseQuoteSchema, {
          minItems: 1,
          maxItems: 3,
          uniqueItems: true,
        }),
      },
      strict,
    ),
    { maxItems: 6 },
  ),
});
const plainOutput = <T extends string>(keys: readonly T[]) =>
  Type.Object({ ...assessmentFor(keys), recommendedFollowUpId: Type.Null() }, strict);
const followUpOutput = <T extends string>(keys: readonly T[]) =>
  Type.Object(
    {
      ...assessmentFor(keys),
      recommendedFollowUpId: Type.Union([IdSchema, Type.Null()]),
      followUpEvidence: summaryEvidence,
    },
    strict,
  );
// What the provider returns for an inject without follow-ups. Unchanged from
// response-interpretation-1, whose evaluation used exactly this schema.
export const InterpretationPlainOutputSchema = plainOutput(legacyActionKinds);
// What the provider returns when the inject has two approved follow-ups (ADR-051): one of
// their ids or null to abstain, with response evidence or "no supporting text".
export const InterpretationFollowUpOutputSchema = followUpOutput(legacyActionKinds);
// The same two shapes listing every library family's actions (ADR-054), for injects whose
// expected actions are not all among the original twelve.
export const InterpretationFamilyPlainOutputSchema = plainOutput(actionKinds);
export const InterpretationFamilyFollowUpOutputSchema = followUpOutput(actionKinds);
// Only the provider supplies these observations. The service derives the option;
// facilitator edits never replace the original observations.
const continuity = [
  'scope',
  'authority',
  'service',
  'records',
  'checker',
  'checks',
  'approval',
] as const;
const notices = ['audience', 'coordinator', 'bank'] as const;
function checksFor<T extends string>(keys: readonly T[], minItems = 2) {
  return Type.Array(
    Type.Object(
      {
        key: choice(keys),
        status: choice(['supported', 'omitted', 'contrary', 'unclear'] as const),
        evidence: Type.Union([shortQuote, Type.Null()]),
      },
      strict,
    ),
    { minItems, maxItems: 3 },
  );
}
const branchChecks = checksFor([...continuity, ...notices]);
export type BranchCheck = Static<typeof branchChecks>[number];
// Keep the older provider's exact list of allowed keys and schema fingerprint.
export const InterpretationConditionsSchema = Type.Object(
  { ...assessmentFor(actionKinds), branchChecks: checksFor(continuity) },
  strict,
);
export const InterpretationNoticesSchema = Type.Object(
  { ...assessmentFor(actionKinds), branchChecks: checksFor(notices, 3) },
  strict,
);
// The stored form covers both; earlier records have no follow-up evidence.
export const InterpretationOutputSchema = Type.Object(
  {
    ...assessmentFor(actionKinds),
    recommendedFollowUpId: Type.Union([IdSchema, Type.Null()]),
    followUpEvidence: Type.Optional(shortEvidence(3)),
  },
  strict,
);
export const InterpretationInputSchema = Type.Object(
  {
    releasedRoleBodies: Type.Array(
      Type.Object(
        { roleId: IdSchema, body: Type.String({ minLength: 1, maxLength: 6000 }) },
        strict,
      ),
      { minItems: 1, maxItems: 3 },
    ),
    expectedActions: Type.Array(
      Type.Object(
        { key: choice(actionKinds), text: Type.String({ minLength: 1, maxLength: 500 }) },
        strict,
      ),
      { minItems: 1, maxItems: 6 },
    ),
    evaluationCriteria: Type.Array(Type.String({ minLength: 1, maxLength: 700 }), {
      minItems: 1,
      maxItems: 6,
    }),
    response: InterpretationResponseSchema,
    // Present only on new assisted exercise requests, including an empty
    // history for the first update. Old and evaluation inputs keep their shape.
    previousDecisions: Type.Optional(
      Type.Array(
        Type.Object({ ...decisionRef, ...InterpretationResponseSchema.properties }, strict),
        { maxItems: 7 },
      ),
    ),
    // The inject's two approved follow-ups, by id and trigger only; never their content.
    followUps: Type.Optional(
      Type.Array(
        Type.Object(
          {
            id: IdSchema,
            option: choice(['a', 'b'] as const),
            trigger: Type.String({ minLength: 1, maxLength: 500 }),
          },
          strict,
        ),
        { minItems: 2, maxItems: 2 },
      ),
    ),
  },
  strict,
);
const hash = Type.String({ pattern: '^[a-f0-9]{64}$' });
const at = Type.String({ format: 'date-time' });
const nullableAt = Type.Union([at, Type.Null()]);
const nullableOutput = Type.Union([InterpretationOutputSchema, Type.Null()]);
const reviewDecision = choice(['accept', 'edit', 'reject', 'override'] as const);
export const InterpretationRecordSchema = Type.Object(
  {
    id: IdSchema,
    ownerId: IdSchema,
    runId: IdSchema,
    releaseId: IdSchema,
    responseId: IdSchema,
    packageHash: hash,
    sourceHash: hash,
    inputHash: hash,
    input: InterpretationInputSchema,
    purpose: choice(['run', 'development', 'holdout'] as const),
    caseId: Type.Union([EvaluationCaseIdSchema, Type.Null()]),
    revision: Type.Integer({ minimum: 1 }),
    status: choice(['queued', 'running', 'ready', 'failed', 'manual'] as const),
    promptVersion: Type.String({ minLength: 1, maxLength: 100 }),
    createdAt: at,
    updatedAt: at,
    startedAt: nullableAt,
    finishedAt: nullableAt,
    error: Type.Union([Type.String({ maxLength: 300 }), Type.Null()]),
    inputTokens: Type.Union([Type.Integer({ minimum: 0 }), Type.Null()]),
    outputTokens: Type.Union([Type.Integer({ minimum: 0 }), Type.Null()]),
    proposal: nullableOutput,
    branchChecks: Type.Optional(branchChecks),
    responseFit: Type.Optional(ResponseFitSchema),
    review: Type.Union([
      Type.Object(
        {
          decision: reviewDecision,
          actorId: IdSchema,
          recordedAt: at,
          notes: Type.String({ minLength: 1, maxLength: 1500, pattern: '\\S' }),
          output: nullableOutput,
        },
        strict,
      ),
      Type.Null(),
    ]),
  },
  strict,
);
export const InterpretationViewSchema = Type.Object(
  { record: InterpretationRecordSchema, hash, stale: Type.Boolean() },
  strict,
);
export const InterpretationListSchema = Type.Object(
  {
    supported: Type.Boolean(),
    enabled: Type.Boolean(),
    remainingCalls: Type.Integer({ minimum: 0, maximum: 30 }),
    records: Type.Array(InterpretationViewSchema, { maxItems: 200 }),
  },
  strict,
);
export const RequestInterpretationSchema = Type.Object(
  {
    commandId: IdSchema,
    releaseId: IdSchema,
    responseId: IdSchema,
    mode: choice(['ai', 'manual'] as const),
  },
  strict,
);
export const ReviewInterpretationSchema = Type.Object(
  {
    commandId: IdSchema,
    expectedRevision: Type.Integer({ minimum: 1 }),
    expectedHash: hash,
    decision: reviewDecision,
    notes: Type.String({ minLength: 1, maxLength: 1500, pattern: '\\S' }),
    output: nullableOutput,
  },
  strict,
);
export const InterpretationJobSchema = Type.Object(
  { id: IdSchema, input: InterpretationInputSchema, promptVersion: Type.String() },
  strict,
);
export const InterpretationResultSchema = Type.Object(
  {
    id: IdSchema,
    failed: Type.Boolean(),
    output: Type.Unknown(),
    inputTokens: Type.Integer({ minimum: -1 }),
    outputTokens: Type.Integer({ minimum: -1 }),
  },
  strict,
);
export type InterpretationResponse = Static<typeof InterpretationResponseSchema>;
export type ActionAssessment = Static<typeof ActionAssessmentSchema>;
export type InterpretationOutput = Static<typeof InterpretationOutputSchema>;
export type InterpretationInput = Static<typeof InterpretationInputSchema>;
export type InterpretationRecord = Static<typeof InterpretationRecordSchema>;
export type InterpretationView = Static<typeof InterpretationViewSchema>;
export type RequestInterpretation = Static<typeof RequestInterpretationSchema>;
export type ReviewInterpretation = Static<typeof ReviewInterpretationSchema>;
