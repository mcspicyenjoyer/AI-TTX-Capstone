import { Type, type Static } from '@sinclair/typebox';
import { IdSchema, ProfileSchema } from './profile.js';
import { PackageSchema } from './exercise.js';
import { FamilyAssessmentSchema, ThreatPathwaySchema } from './threat.js';
import { ImageAttachmentSchema, ImageRequestViewSchema } from './artefact-images.js';

const strict = { additionalProperties: false };
const hash = Type.String({ pattern: '^[a-f0-9]{64}$' });
const choice = <T extends string>(values: readonly T[]) =>
  Type.Union(values.map((value) => Type.Literal(value)));
export const playerRoles = ['business-leadership', 'engineering-projects', 'internal-it'] as const;
export const decisions = ['containment', 'minimum-continuity', 'authorised-restoration'] as const;
export const eventKinds = [
  'files-unavailable',
  'scope-request',
  'continuity-request',
  'recovery-evidence-request',
  'restoration-decision-request',
] as const;
export const updateTitles = {
  'files-unavailable': 'Shared files will not open',
  'scope-request': 'What needs to be disconnected?',
  'continuity-request': 'What work can continue?',
  'recovery-evidence-request': 'Can we trust the backup?',
  'restoration-decision-request': 'Is it time to restart?',
} satisfies Record<(typeof eventKinds)[number], string>;
// Two approved follow-ups per decision (ADR-048, ADR-055). Option a follows the response the
// decision asks for; option b follows a response that leaves the decision open or unsupported.
// The trigger wording is application-owned, so play never depends on model-written conditions.
export const followUpEventKinds = [
  'containment-approval-sought',
  'containment-approval-missing',
  'working-set-agreed',
  'working-set-open',
  'restart-on-evidence',
  'restart-pressed',
] as const;
type FollowUpEvent = (typeof followUpEventKinds)[number];
export const followUpEvents = {
  containment: { a: 'containment-approval-sought', b: 'containment-approval-missing' },
  'minimum-continuity': { a: 'working-set-agreed', b: 'working-set-open' },
  'authorised-restoration': { a: 'restart-on-evidence', b: 'restart-pressed' },
} as const satisfies Record<(typeof decisions)[number], { a: FollowUpEvent; b: FollowUpEvent }>;
export const followUpTitles = {
  'containment-approval-sought': 'Disconnection request is with the supplier',
  'containment-approval-missing': 'Who approved the disconnection?',
  'working-set-agreed': 'Staff start on the agreed working set',
  'working-set-open': 'Staff are finding their own copies',
  'restart-on-evidence': 'Checks requested before restart',
  'restart-pressed': 'Pressure to restart now',
} satisfies Record<(typeof followUpEventKinds)[number], string>;
export const followUpTriggers = {
  'containment-approval-sought':
    'The team names who must approve the proposed disconnection and seeks that approval, or acts only within documented standing authority.',
  'containment-approval-missing':
    'The team proposes disconnection without naming who approves it, or leaves the containment decision open.',
  'working-set-agreed':
    'The team defines a specific minimum working set, with the files, tools and people it needs.',
  'working-set-open':
    'The team does not define a specific working set, or plans to bring everything back at once.',
  'restart-on-evidence':
    "The team requires recovery evidence and the documented authoriser's approval before restarting.",
  'restart-pressed':
    'The team restarts, or plans to restart, before recovery evidence and approval are in place.',
} satisfies Record<(typeof followUpEventKinds)[number], string>;
export const actionKinds = [
  'establish-scope',
  'preserve-evidence',
  'obtain-isolation-authority',
  'verify-contact-route',
  'select-minimum-working-set',
  'check-dependencies',
  'assess-deadline',
  'distinguish-target-and-estimate',
  'verify-recovery-source',
  'validate-engineering-integrity',
  'obtain-restoration-authority',
  'record-owner-and-review-time',
] as const;
export const noteKinds = [
  'simulation-only',
  'entry-point-unknown',
  'suppliers-by-facilitator',
  'no-agent-alert',
  'restore-evidence-unknown',
  'targets-not-capabilities',
  'authority-not-availability',
  'no-observed-action',
  'restoration-hold-valid',
  'grounded-clarifications-only',
] as const;
export const artefactKinds = [
  'email',
  'chat-message',
  'phone-call',
  'voicemail',
  'helpdesk-ticket',
  'ransom-note',
  'leak-site-post',
  'news-item',
  'powershell-transcript',
] as const;
// The storyline is the only model-written prose (ADR-038). Company facts stay claim-rendered.
const prose = (maxLength: number) => Type.String({ minLength: 1, maxLength, pattern: '\\S' });
export const StorylineArtefactSchema = Type.Object(
  {
    kind: choice(artefactKinds),
    sender: prose(120),
    headline: prose(160),
    body: prose(900),
    recipientRoleIds: Type.Array(choice(playerRoles), {
      minItems: 1,
      maxItems: 3,
      uniqueItems: true,
    }),
  },
  strict,
);
export const StorylineSchema = Type.Object(
  {
    threatActor: Type.Object({ name: prose(80), profile: prose(500) }, strict),
    background: Type.Array(prose(400), { minItems: 2, maxItems: 4 }),
  },
  strict,
);
export const ProfileBindingSchema = Type.Object(
  { profileId: IdSchema, profileRevisionId: IdSchema, profileHash: hash },
  strict,
);
export const PackageTargetSchema = Type.Object(
  {
    ...ProfileBindingSchema.properties,
    // The intake review revision that produced the operator-pinned confirmed profile.
    reviewRevision: Type.Integer({ minimum: 1 }),
    reviewHash: hash,
  },
  strict,
);
export const EvidenceSelectionSchema = Type.Object(
  {
    claimId: IdSchema,
    status: choice(['fact', 'proposal', 'assumption', 'unknown', 'conflict'] as const),
  },
  strict,
);
export const PackagePreparationSchema = Type.Object(
  {
    sharedEvidence: Type.Array(EvidenceSelectionSchema, { maxItems: 6 }),
    exercisedPlanSourceId: IdSchema,
  },
  strict,
);
export const GeneratedPositionSchema = Type.Object(
  {
    position: Type.Integer({ minimum: 1, maximum: 5 }),
    elapsedMinutes: Type.Integer({ minimum: 0, maximum: 240 }),
    event: choice(eventKinds),
    decision: Type.Union([choice(decisions), Type.Null()]),
    messages: Type.Array(
      Type.Object(
        {
          roleId: choice(playerRoles),
          evidence: Type.Array(EvidenceSelectionSchema, { minItems: 1, maxItems: 6 }),
          questions: Type.Array(choice(actionKinds), {
            minItems: 1,
            maxItems: 4,
            uniqueItems: true,
          }),
        },
        strict,
      ),
      { minItems: 3, maxItems: 3 },
    ),
    expectedActions: Type.Array(choice(actionKinds), {
      minItems: 1,
      maxItems: 6,
      uniqueItems: true,
    }),
    evaluationCriteria: Type.Array(choice(actionKinds), {
      minItems: 1,
      maxItems: 6,
      uniqueItems: true,
    }),
    facilitatorNotes: Type.Array(choice(noteKinds), {
      minItems: 1,
      maxItems: 8,
      uniqueItems: true,
    }),
    // Absent on packages generated before ADR-038.
    artefacts: Type.Optional(Type.Array(StorylineArtefactSchema, { maxItems: 2 })),
  },
  strict,
);

// One approved follow-up (ADR-055). It shares its parent decision's numbered position and is
// released only if the facilitator chooses it. An information-only follow-up asks no questions
// and carries no actions or criteria; a 'required' one is assessed like a main update.
export const GeneratedFollowUpSchema = Type.Object(
  {
    parent: Type.Integer({ minimum: 1, maximum: 5 }),
    option: choice(['a', 'b'] as const),
    event: choice(followUpEventKinds),
    response: choice(['information-only', 'required'] as const),
    elapsedMinutes: Type.Integer({ minimum: 0, maximum: 240 }),
    messages: Type.Array(
      Type.Object(
        {
          roleId: choice(playerRoles),
          evidence: Type.Array(EvidenceSelectionSchema, { minItems: 1, maxItems: 6 }),
          questions: Type.Array(choice(actionKinds), { maxItems: 4, uniqueItems: true }),
        },
        strict,
      ),
      { minItems: 3, maxItems: 3 },
    ),
    expectedActions: Type.Array(choice(actionKinds), { maxItems: 6, uniqueItems: true }),
    evaluationCriteria: Type.Array(choice(actionKinds), { maxItems: 6, uniqueItems: true }),
    facilitatorNotes: Type.Array(choice(noteKinds), {
      minItems: 1,
      maxItems: 8,
      uniqueItems: true,
    }),
    artefacts: Type.Array(StorylineArtefactSchema, { minItems: 1, maxItems: 2 }),
  },
  strict,
);

// Organisation prose is rendered from confirmed claims, never invented free text. Only the
// storyline (attacker, background and in-story messages) is model-written (ADR-038).
export const GeneratedPlanSchema = Type.Object(
  {
    ...ProfileBindingSchema.properties,
    storyline: Type.Optional(StorylineSchema),
    // Absent on plans generated before ADR-055; those packages play without follow-ups.
    followUps: Type.Optional(Type.Array(GeneratedFollowUpSchema, { minItems: 6, maxItems: 6 })),
    objectives: Type.Array(choice(decisions), { minItems: 3, maxItems: 3, uniqueItems: true }),
    scenario: Type.Object(
      {
        family: Type.Literal('suspected-ransomware-file-unavailability'),
        systemId: IdSchema,
        serviceId: IdSchema,
        referenceClaimId: IdSchema,
        entryPoint: Type.Literal('unknown'),
        disruptionAtReference: Type.Literal(true),
      },
      strict,
    ),
    roles: Type.Array(
      Type.Object(
        {
          roleId: choice(playerRoles),
          personIds: Type.Array(IdSchema, { minItems: 1, maxItems: 4, uniqueItems: true }),
          briefingEvidence: Type.Array(EvidenceSelectionSchema, { minItems: 1, maxItems: 6 }),
        },
        strict,
      ),
      { minItems: 3, maxItems: 3 },
    ),
    facilitatorSupplierIds: Type.Array(IdSchema, { minItems: 2, maxItems: 2, uniqueItems: true }),
    positions: Type.Array(GeneratedPositionSchema, { minItems: 5, maxItems: 5 }),
  },
  strict,
);
// What a new provider proposal must contain: the stored plan with its storyline and at least
// one in-story message per position required.
export const GeneratedPlanOutputSchema = Type.Object(
  {
    ...GeneratedPlanSchema.properties,
    storyline: StorylineSchema,
    followUps: Type.Array(GeneratedFollowUpSchema, { minItems: 6, maxItems: 6 }),
    positions: Type.Array(
      Type.Object(
        {
          ...GeneratedPositionSchema.properties,
          artefacts: Type.Array(StorylineArtefactSchema, { minItems: 1, maxItems: 2 }),
        },
        strict,
      ),
      { minItems: 5, maxItems: 5 },
    ),
  },
  strict,
);
export const PackageDraftSchema = Type.Object(
  {
    id: IdSchema,
    // Absent on older drafts: their exact approved wording must not change on upgrade.
    wordingVersion: Type.Optional(Type.Literal('plain-1')),
    ownerId: IdSchema,
    revision: Type.Integer({ minimum: 1 }),
    target: PackageTargetSchema,
    status: choice(['queued', 'running', 'failed', 'review', 'frozen'] as const),
    plan: Type.Union([GeneratedPlanSchema, Type.Null()]),
    preparation: Type.Optional(PackagePreparationSchema),
    images: Type.Optional(Type.Array(ImageAttachmentSchema, { maxItems: 10 })),
    reviews: Type.Array(choice(['pending', 'accepted', 'rejected'] as const), { maxItems: 5 }),
    // One review per planned follow-up, in plan order. Absent when the plan has none.
    followUpReviews: Type.Optional(
      Type.Array(choice(['pending', 'accepted', 'rejected'] as const), { maxItems: 6 }),
    ),
    error: Type.Union([Type.String({ maxLength: 300 }), Type.Null()]),
    createdAt: Type.String({ format: 'date-time' }),
    updatedAt: Type.String({ format: 'date-time' }),
    runId: Type.Union([IdSchema, Type.Null()]),
    frozenPackageHash: Type.Union([hash, Type.Null()]),
    inputTokens: Type.Union([Type.Integer({ minimum: 0 }), Type.Null()]),
    outputTokens: Type.Union([Type.Integer({ minimum: 0 }), Type.Null()]),
  },
  strict,
);
export const PackageDraftViewSchema = Type.Object(
  {
    draft: PackageDraftSchema,
    hash,
    preview: Type.Union([PackageSchema, Type.Null()]),
    // Objective coverage problems that block freezing; empty when frozen or without a plan.
    coverage: Type.Array(Type.String({ minLength: 1, maxLength: 300 }), { maxItems: 20 }),
    // Facilitator-only threat pathway derived from the plan and confirmed profile (ADR-037).
    pathway: Type.Union([ThreatPathwaySchema, Type.Null()]),
    imageRequests: Type.Optional(Type.Array(ImageRequestViewSchema, { maxItems: 10 })),
  },
  strict,
);
export const GenerationContextSchema = Type.Object(
  {
    target: Type.Union([PackageTargetSchema, Type.Null()]),
    profile: Type.Union([ProfileSchema, Type.Null()]),
    families: Type.Array(FamilyAssessmentSchema, { maxItems: 10 }),
    ready: Type.Boolean(),
    reason: Type.String({ maxLength: 300 }),
    drafts: Type.Array(PackageDraftViewSchema, { maxItems: 10 }),
  },
  strict,
);
export const GeneratePackageSchema = Type.Object(
  { commandId: IdSchema, ...ProfileBindingSchema.properties },
  strict,
);
const revisionCommand = {
  commandId: IdSchema,
  expectedRevision: Type.Integer({ minimum: 1 }),
  expectedHash: hash,
};
export const ReviewPositionSchema = Type.Object(
  {
    ...revisionCommand,
    position: GeneratedPositionSchema,
    decision: choice(['pending', 'accepted', 'rejected'] as const),
  },
  strict,
);
// The parent, option and event identify the follow-up and cannot be changed by an edit.
export const ReviewFollowUpSchema = Type.Object(
  {
    ...revisionCommand,
    followUp: GeneratedFollowUpSchema,
    decision: choice(['pending', 'accepted', 'rejected'] as const),
  },
  strict,
);
export const FreezePackageSchema = Type.Object(revisionCommand, strict);
export const ReviewPreparationSchema = Type.Object(
  {
    ...revisionCommand,
    preparation: PackagePreparationSchema,
    roles: Type.Array(
      Type.Pick(GeneratedPlanSchema.properties.roles.items, [
        'roleId',
        'personIds',
        'briefingEvidence',
      ]),
      { minItems: 3, maxItems: 3 },
    ),
    storyline: Type.Optional(StorylineSchema),
  },
  strict,
);
export const GenerationJobSchema = Type.Object(
  { id: IdSchema, target: PackageTargetSchema, profile: ProfileSchema },
  strict,
);
export const GenerationResultSchema = Type.Object(
  {
    id: IdSchema,
    failed: Type.Boolean(),
    output: Type.Unknown(),
    inputTokens: Type.Integer({ minimum: -1 }),
    outputTokens: Type.Integer({ minimum: -1 }),
  },
  strict,
);
export type PackageTarget = Static<typeof PackageTargetSchema>;
export type GeneratedPlan = Static<typeof GeneratedPlanSchema>;
export type GeneratedPosition = Static<typeof GeneratedPositionSchema>;
export type GeneratedFollowUp = Static<typeof GeneratedFollowUpSchema>;
export type ReviewFollowUp = Static<typeof ReviewFollowUpSchema>;
export type Storyline = Static<typeof StorylineSchema>;
export type StorylineArtefact = Static<typeof StorylineArtefactSchema>;
export type PackageDraft = Static<typeof PackageDraftSchema>;
export type PackageDraftView = Static<typeof PackageDraftViewSchema>;
export type GenerationContext = Static<typeof GenerationContextSchema>;
export type GeneratePackage = Static<typeof GeneratePackageSchema>;
export type ReviewPosition = Static<typeof ReviewPositionSchema>;
export type ReviewPreparation = Static<typeof ReviewPreparationSchema>;
export type PackagePreparation = Static<typeof PackagePreparationSchema>;
export type FreezePackage = Static<typeof FreezePackageSchema>;
export type EvidenceSelection = Static<typeof EvidenceSelectionSchema>;
