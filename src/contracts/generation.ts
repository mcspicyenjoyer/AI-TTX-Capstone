import { CloneType, Type, type Static } from '@sinclair/typebox';
import { distinctRoleNames, IdSchema, ProfileSchema, type Profile } from './profile.js';
import { PackageSchema } from './exercise.js';
import { FamilyAssessmentSchema, ThreatPathwaySchema, threatFamilyIds } from './threat.js';
import { ImageAttachmentSchema, ImageRequestViewSchema } from './artefact-images.js';

const strict = { additionalProperties: false };
const hash = Type.String({ pattern: '^[a-f0-9]{64}$' });
const choice = <T extends string>(values: readonly T[]) =>
  Type.Union(values.map((value) => Type.Literal(value)));
export const playerRoles = ['business-leadership', 'engineering-projects', 'internal-it'] as const;
export const ctmResponseGroups = [
  'senior management',
  'incident response and/or cybersecurity team',
  'legal team',
  'communications team',
] as const;
// Decisions, events, actions and notes of every library family (ADR-037, ADR-054). Keys are
// unique across families, so stored plans and reports stay readable as families are added.
// `decisions` remains the ransomware family's three, as stored before ADR-054.
export const decisions = ['containment', 'minimum-continuity', 'authorised-restoration'] as const;
export const decisionKinds = [
  ...decisions,
  'payment-hold',
  'account-containment',
  'notify-and-recover',
  'supplier-access',
  'data-exposure',
  'disclosure',
] as const;
export const eventKinds = [
  'files-unavailable',
  'scope-request',
  'continuity-request',
  'recovery-evidence-request',
  'restoration-decision-request',
  'payment-request-received',
  'request-check',
  'mailbox-activity',
  'account-decision',
  'notice-decision',
  'supplier-alert',
  'access-decision',
  'data-claim',
  'exposure-decision',
  'disclosure-decision',
] as const;
export const updateTitles = {
  'files-unavailable': 'Shared files will not open',
  'scope-request': 'What needs to be disconnected?',
  'continuity-request': 'What work can continue?',
  'recovery-evidence-request': 'Can we trust the backup?',
  'restoration-decision-request': 'Is it time to restart?',
  'payment-request-received': 'An urgent payment request',
  'request-check': 'Is the request genuine?',
  'mailbox-activity': 'Something odd in the mailbox',
  'account-decision': 'Secure the account?',
  'notice-decision': 'Who needs to be told?',
  'supplier-alert': 'A supplier reports odd access',
  'access-decision': "Limit the supplier's access?",
  'data-claim': 'Someone says they have our data',
  'exposure-decision': 'What data might be affected?',
  'disclosure-decision': 'Who needs to be told?',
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
  'payment-held',
  'payment-pressed',
  'account-change-requested',
  'account-left-open',
  'notices-prepared',
  'notices-undecided',
  'access-change-requested',
  'access-left-open',
  'data-listed',
  'claim-unchecked',
  'disclosure-owned',
  'deadline-passes',
] as const;
type FollowUpEvent = (typeof followUpEventKinds)[number];
export const followUpEvents = {
  containment: { a: 'containment-approval-sought', b: 'containment-approval-missing' },
  'minimum-continuity': { a: 'working-set-agreed', b: 'working-set-open' },
  'authorised-restoration': { a: 'restart-on-evidence', b: 'restart-pressed' },
  'payment-hold': { a: 'payment-held', b: 'payment-pressed' },
  'account-containment': { a: 'account-change-requested', b: 'account-left-open' },
  'notify-and-recover': { a: 'notices-prepared', b: 'notices-undecided' },
  'supplier-access': { a: 'access-change-requested', b: 'access-left-open' },
  'data-exposure': { a: 'data-listed', b: 'claim-unchecked' },
  disclosure: { a: 'disclosure-owned', b: 'deadline-passes' },
} as const satisfies Record<(typeof decisionKinds)[number], { a: FollowUpEvent; b: FollowUpEvent }>;
// Keep earlier in-review drafts bound to the exact cards the facilitator saw.
export const legacyFollowUpTitles = {
  'containment-approval-sought': 'Disconnection request is with the supplier',
  'containment-approval-missing': 'Who approved the disconnection?',
  'working-set-agreed': 'Staff start on the agreed working set',
  'working-set-open': 'Staff are finding their own copies',
  'restart-on-evidence': 'Checks requested before restart',
  'restart-pressed': 'Pressure to restart now',
  'payment-held': 'Payment on hold',
  'payment-pressed': 'The requester is chasing',
  'account-change-requested': 'Account changes requested',
  'account-left-open': 'The account is still in use',
  'notices-prepared': 'Messages being prepared',
  'notices-undecided': 'A customer is asking',
  'access-change-requested': 'Access change requested',
  'access-left-open': "The supplier's access is unchanged",
  'data-listed': 'Checking what was there',
  'claim-unchecked': "The attacker's list is going round",
  'disclosure-owned': 'Reporting check under way',
  'deadline-passes': 'The deadline passes',
} satisfies Record<(typeof followUpEventKinds)[number], string>;
export const legacyFollowUpTriggers = {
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
  'payment-held':
    'The team holds the payment and checks the request through a known contact before anything is paid.',
  'payment-pressed':
    'The team pays, or plans to pay, before checking the request through a known contact.',
  'account-change-requested':
    'The team names who approves securing the account and asks for specific changes.',
  'account-left-open':
    'The team leaves the account as it is, or changes it without naming who approves.',
  'notices-prepared':
    'The team decides who to tell, who sends the messages and who contacts the bank.',
  'notices-undecided': 'The team leaves telling people, or contacting the bank, undecided.',
  'access-change-requested':
    "The team names who approves limiting the supplier's access and asks for a specific change.",
  'access-left-open':
    "The team leaves the supplier's access as it is, or changes it without naming who approves.",
  'data-listed':
    'The team works out what data could have been reached and asks whether it includes personal data.',
  'claim-unchecked':
    "The team relies on the attacker's claims, or does not work out what data could be affected.",
  'disclosure-owned':
    'The team names who checks whether this must be reported, who decides on the demand and who tells whom.',
  'deadline-passes':
    'The team leaves reporting, telling people or the response to the demand undecided.',
} satisfies Record<(typeof followUpEventKinds)[number], string>;
export const followUpTitles = {
  'containment-approval-sought': 'Containment scope and authority',
  'containment-approval-missing': 'Containment decision pending',
  'working-set-agreed': 'Checking the proposed working set',
  'working-set-open': 'A request for a work priority',
  'restart-on-evidence': 'Next recovery update',
  'restart-pressed': 'Pressure for a restart decision',
  'payment-held': 'Payment status check',
  'payment-pressed': 'Pressure over the payment',
  'account-change-requested': 'Mailbox arrangements',
  'account-left-open': 'Mailbox status check',
  'notices-prepared': 'Timing of the next update',
  'notices-undecided': 'A customer asks about a message',
  'access-change-requested': 'Urgent supplier support',
  'access-left-open': 'Supplier access check',
  'data-listed': 'Checking the scope of possible exposure',
  'claim-unchecked': 'A request to check the claim',
  'disclosure-owned': 'A customer asks for an update',
  'deadline-passes': 'A press enquiry',
} satisfies Record<FollowUpEvent, string>;
export const followUpTriggers = {
  'containment-approval-sought':
    'The team states what to isolate or leave connected and keeps the decision within documented authority, or seeks approval before widening it. An explicit hold can qualify.',
  'containment-approval-missing':
    'The response leaves the scope or authority for containment unresolved, or proposes acting outside that authority. Do not infer that equipment was disconnected.',
  'working-set-agreed':
    'The team identifies a limited service, the specific records or tools it needs, and who will check them. Requesting those records qualifies; possession or validation is not required.',
  'working-set-open':
    'The response does not identify a limited service, its essential records or tools, or who will check them. Do not infer that staff used other copies.',
  'restart-on-evidence':
    'The team makes restart conditional on recovery checks and the documented decision maker. Holding while those checks are pending qualifies.',
  'restart-pressed':
    'The team does not say that both recovery evidence and authorised approval are needed, or proposes restarting without both. A named check awaiting its result is not a missing condition.',
  'payment-held':
    'The team decides to hold the payment pending independent verification, even if the trusted contact is unavailable, or decides using information already independently verified.',
  'payment-pressed':
    'The response leaves the payment decision unresolved or proposes proceeding without independent verification. Do not infer that a transfer took place.',
  'account-change-requested':
    'The team names who decides and either specifies an account action or holds changes pending named evidence that the account is involved.',
  'account-left-open':
    'The response leaves the account decision or its authority unclear. An unverified change is not evidence that the account stayed open or was secured.',
  'notices-prepared':
    'The team identifies whom to inform or deliberately not inform yet, who owns the update, and who handles the bank question if a transfer may have occurred.',
  'notices-undecided':
    'The response leaves the audience, update owner or handling of a possible transfer unresolved. Silence does not establish that no one was contacted.',
  'access-change-requested':
    'The team names who decides and what supplier access to restrict, allow under limits, or hold pending a specified check. Confirmation that a change took effect is not required.',
  'access-left-open':
    'The response leaves the access decision or its authority unresolved. A reported change without a named approver fits here; the actual permissions remain a separate question.',
  'data-listed':
    'The team identifies the relevant data or records to check, distinguishes possible exposure from proof of copying, and addresses whether personal data may be involved.',
  'claim-unchecked':
    'The response relies on the claim alone, does not identify relevant data or records to check, or does not address whether personal data needs checking. Awaiting a named check is not an omission.',
  'disclosure-owned':
    'The team identifies who assesses reporting, who decides on the demand and who owns communications. A reasoned decision to wait for evidence qualifies.',
  'deadline-passes':
    'The response leaves responsibility for reporting, the demand or communications unresolved. Do not infer that a deadline or a legal obligation was missed.',
} satisfies Record<FollowUpEvent, string>;
// The original twelve actions. Interpretation recipes 1 and 2 were evaluated with exactly this
// list in their provider schema, so it stays unchanged (ADR-051, ADR-054).
export const legacyActionKinds = [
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
export const actionKinds = [
  ...legacyActionKinds,
  'hold-payment-until-verified',
  'check-other-payments',
  'secure-account-with-approval',
  'contact-bank',
  'decide-who-to-tell',
  'check-personal-data',
  'limit-supplier-access',
  'assess-affected-data',
  'separate-claims-from-evidence',
  'decide-response-to-demand',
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
  'payment-outcome-unknown',
  'takeover-not-confirmed',
  'attacker-claims-unverified',
  'supplier-fault-unknown',
] as const;
type Decision = (typeof decisionKinds)[number];
type Event = (typeof eventKinds)[number];
type Action = (typeof actionKinds)[number];
type Note = (typeof noteKinds)[number];
// What each family may use. A plan's decisions are its family's three, in this order.
export const familyContent = {
  'suspected-ransomware-file-unavailability': {
    decisions: decisions,
    events: eventKinds.slice(0, 5),
    actions: legacyActionKinds,
    notes: noteKinds.slice(0, 10),
  },
  'payment-request-fraud': {
    decisions: ['payment-hold', 'account-containment', 'notify-and-recover'],
    events: [
      'payment-request-received',
      'request-check',
      'mailbox-activity',
      'account-decision',
      'notice-decision',
    ],
    actions: [
      'establish-scope',
      'preserve-evidence',
      'verify-contact-route',
      'record-owner-and-review-time',
      'hold-payment-until-verified',
      'check-other-payments',
      'secure-account-with-approval',
      'contact-bank',
      'decide-who-to-tell',
      'check-personal-data',
    ],
    notes: [
      'simulation-only',
      'suppliers-by-facilitator',
      'authority-not-availability',
      'no-observed-action',
      'grounded-clarifications-only',
      'payment-outcome-unknown',
      'takeover-not-confirmed',
    ],
  },
  'supplier-access-data-theft': {
    decisions: ['supplier-access', 'data-exposure', 'disclosure'],
    events: [
      'supplier-alert',
      'access-decision',
      'data-claim',
      'exposure-decision',
      'disclosure-decision',
    ],
    actions: [
      'establish-scope',
      'preserve-evidence',
      'verify-contact-route',
      'record-owner-and-review-time',
      'decide-who-to-tell',
      'check-personal-data',
      'limit-supplier-access',
      'assess-affected-data',
      'separate-claims-from-evidence',
      'decide-response-to-demand',
    ],
    notes: [
      'simulation-only',
      'suppliers-by-facilitator',
      'authority-not-availability',
      'no-observed-action',
      'grounded-clarifications-only',
      'attacker-claims-unverified',
      'supplier-fault-unknown',
    ],
  },
} as const satisfies Record<
  (typeof threatFamilyIds)[number],
  {
    decisions: readonly [Decision, Decision, Decision];
    events: readonly Event[];
    actions: readonly Action[];
    notes: readonly Note[];
  }
>;
export type ThreatFamilyId = (typeof threatFamilyIds)[number];
export const ransomwareFamilyId: ThreatFamilyId = 'suspected-ransomware-file-unavailability';

// Profile review and scenario selection must agree on what can be prepared without AI.
export function exerciseOptions(families: GenerationContext['families']) {
  const eligible = families.filter((item) => item.reviewed && item.applicable);
  const fileScenario = eligible.find((item) => item.familyId === ransomwareFamilyId);
  const paths = fileScenario?.targets.filter((item) => item.internalSupportRoleIds?.length) ?? [];
  return { eligible, fileScenario, paths };
}
export function distinctRoleAssignments(profile: Profile, roles: ReviewPreparation['roles']) {
  const assigned = roles.flatMap((role) => role.personIds);
  return distinctRoleNames(profile.environment?.entities ?? [], assigned).size === assigned.length;
}
export function usesInternalReview(version: PackageDraft['branchWordingVersion']) {
  return (
    version === 'decision-evidence-4' ||
    version === 'decision-evidence-5' ||
    version === 'decision-evidence-6'
  );
}
// The new internal exercise can ask who assesses possible exposure without
// assuming that an outage is a breach. Keep the older review choices intact.
export function contentForWording(
  family: ThreatFamilyId,
  version: PackageDraft['branchWordingVersion'],
) {
  const content = familyContent[family];
  return family === ransomwareFamilyId && usesInternalReview(version)
    ? { ...content, actions: [...legacyActionKinds, 'check-personal-data'] as const }
    : content;
}
export function draftContent(draft?: PackageDraft) {
  const plan = draft?.plan;
  return contentForWording(
    plan?.scenario.family ?? ransomwareFamilyId,
    plan?.facilitatorSupplierIds.length === 0 ? draft?.branchWordingVersion : undefined,
  );
}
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
    // The source review that produced the confirmed profile.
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
export function isPlanSource(source: Profile['sources'][number]): boolean {
  return source.kind === 'irp' || source.kind === 'bcp' || source.kind === 'drp';
}
export const PackagePreparationSchema = Type.Object(
  {
    sharedEvidence: Type.Array(EvidenceSelectionSchema, { maxItems: 6 }),
    // Null is response practice without a plan; absent preparation is not a selection.
    exercisedPlanSourceId: Type.Union([IdSchema, Type.Null()]),
  },
  strict,
);
export const GeneratedPositionSchema = Type.Object(
  {
    position: Type.Integer({ minimum: 1, maximum: 5 }),
    elapsedMinutes: Type.Integer({ minimum: 0, maximum: 240 }),
    event: choice(eventKinds),
    decision: Type.Union([choice(decisionKinds), Type.Null()]),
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
    objectives: Type.Array(choice(decisionKinds), { minItems: 3, maxItems: 3, uniqueItems: true }),
    scenario: Type.Object(
      {
        family: choice(threatFamilyIds),
        systemId: IdSchema,
        serviceId: IdSchema,
        referenceClaimId: Type.Union([IdSchema, Type.Null()]),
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
    facilitatorSupplierIds: Type.Union([
      Type.Array(IdSchema, { maxItems: 0 }),
      Type.Array(IdSchema, { minItems: 2, maxItems: 2, uniqueItems: true }),
    ]),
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
// Narrow the provider's choices without relaxing admission or rewriting stored plans.
// Queued jobs before family-actions-3 carry no schema version. Their approved
// schema still applies. Earlier family-notes-1 audits do not supply a profile.
export const previousGenerationSchemaVersion = 'profile-entities-2';
export const generationSchemaVersion = 'family-actions-3';
export function generationProviderSchema(
  family: ThreatFamilyId = ransomwareFamilyId,
  profile?: Profile,
  recipe: Pick<PackageDraft, 'schemaVersion' | 'branchWordingVersion'> = {
    schemaVersion: generationSchemaVersion,
  },
) {
  const schema = CloneType(GeneratedPlanOutputSchema);
  const allowed = contentForWording(family, recipe.branchWordingVersion);
  for (const entries of [schema.properties.positions, schema.properties.followUps]) {
    const entry = entries.items.properties;
    entry.facilitatorNotes.items = choice(allowed.notes);
    if (profile && recipe.schemaVersion === generationSchemaVersion) {
      entry.messages.items.properties.questions.items = choice(allowed.actions);
      entry.expectedActions.items = choice(allowed.actions);
      entry.evaluationCriteria.items = choice(allowed.actions);
    }
  }
  if (profile?.environment) {
    const { entities } = profile.environment;
    const ids = (kind: 'role' | 'system' | 'service') => {
      const values = entities.filter((entity) => entity.kind === kind).map((entity) => entity.id);
      return values.length ? Type.String({ enum: values }) : IdSchema;
    };
    schema.properties.roles.items.properties.personIds.items = ids('role');
    schema.properties.scenario.properties.systemId = ids('system');
    schema.properties.scenario.properties.serviceId = ids('service');
  }
  return schema;
}
// Store only what the app can establish, never AI output or diagnostic text.
export const draftFailures = {
  start: 'The app could not start the draft.',
  profile: 'The app could not verify the confirmed profile for this request.',
  helper: 'The AI helper did not return a draft. The app could not confirm why.',
  format: 'The AI draft did not follow the required format.',
  checks: 'The app could not verify that the draft met the profile and exercise requirements.',
  save: 'The app could not save the draft for review.',
  timeout: 'The AI helper did not finish the draft within five minutes. No automatic retry.',
  notSent: 'The app closed before sending this request. Review a new request to try again.',
  stopped: 'The AI helper stopped before the draft was ready. Review a new request to try again.',
} as const;

export const PackageDraftSchema = Type.Object(
  {
    id: IdSchema,
    origin: Type.Optional(choice(['example', 'template', 'ai'] as const)),
    // Absent on older drafts: their exact approved wording must not change on upgrade.
    wordingVersion: Type.Optional(Type.Literal('plain-1')),
    schemaVersion: Type.Optional(Type.Literal(generationSchemaVersion)),
    branchWordingVersion: Type.Optional(
      choice([
        'decision-evidence-1',
        'decision-evidence-2',
        'decision-evidence-3',
        'decision-evidence-4',
        'decision-evidence-5',
        'decision-evidence-6',
        'supplier-practice-1',
      ] as const),
    ),
    // The library family requested (ADR-054). Absent on drafts made before it: ransomware.
    familyId: Type.Optional(choice(threatFamilyIds)),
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
    // Up to 12 objective gaps plus two grouped assessment gaps per main update or follow-up.
    coverage: Type.Array(Type.String({ minLength: 1, maxLength: 300 }), { maxItems: 34 }),
    // Facilitator-only threat pathway derived from the plan and confirmed profile (ADR-037).
    pathway: Type.Union([ThreatPathwaySchema, Type.Null()]),
    imageRequests: Type.Optional(Type.Array(ImageRequestViewSchema, { maxItems: 10 })),
    promptStarts: Type.Optional(
      Type.Array(
        Type.Object(
          { injectId: IdSchema, roleId: IdSchema, start: Type.Integer({ minimum: 0 }) },
          strict,
        ),
        { maxItems: 33 },
      ),
    ),
  },
  strict,
);
export const merlionProfileId = 'classhub-merlion';
export const GenerationContextSchema = Type.Object(
  {
    example: Type.Optional(Type.Literal(merlionProfileId)),
    // Omitted when the installation fixes the profile or the account cannot choose one.
    selectionRevision: Type.Optional(Type.Integer({ minimum: 0 })),
    target: Type.Union([PackageTargetSchema, Type.Null()]),
    profile: Type.Union([ProfileSchema, Type.Null()]),
    families: Type.Array(FamilyAssessmentSchema, { maxItems: 10 }),
    // Assistance can be enabled before a profile is ready for a draft.
    aiEnabled: Type.Boolean(),
    ready: Type.Boolean(),
    imageReady: Type.Optional(Type.Boolean()),
    reason: Type.String({ maxLength: 300 }),
    drafts: Type.Array(PackageDraftViewSchema, { maxItems: 10 }),
  },
  strict,
);
export const GeneratePackageSchema = Type.Object(
  {
    commandId: IdSchema,
    ...ProfileBindingSchema.properties,
    // Absent: the ransomware family, as requested before ADR-054.
    familyId: Type.Optional(choice(threatFamilyIds)),
  },
  strict,
);
export const SelectPackageTargetSchema = Type.Object(
  {
    commandId: IdSchema,
    expectedSelectionRevision: Type.Integer({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER - 1 }),
    // Only an explicit null returns to the local example.
    target: Type.Union([PackageTargetSchema, Type.Null()]),
  },
  strict,
);
export const OpenExampleSchema = Type.Object(
  { ...GeneratePackageSchema.properties, fresh: Type.Optional(Type.Literal(true)) },
  strict,
);
export const OpenTemplateSchema = Type.Object(
  {
    commandId: IdSchema,
    ...ProfileBindingSchema.properties,
    serviceId: IdSchema,
    systemId: IdSchema,
    leadershipId: IdSchema,
    operationsId: IdSchema,
    itId: IdSchema,
  },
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
  {
    id: IdSchema,
    target: PackageTargetSchema,
    profile: ProfileSchema,
    familyId: Type.Optional(choice(threatFamilyIds)),
    branchWordingVersion: PackageDraftSchema.properties.branchWordingVersion,
    schemaVersion: PackageDraftSchema.properties.schemaVersion,
  },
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
export type SelectPackageTarget = Static<typeof SelectPackageTargetSchema>;
export type OpenExample = Static<typeof OpenExampleSchema>;
export type OpenTemplate = Static<typeof OpenTemplateSchema>;
export type ReviewPosition = Static<typeof ReviewPositionSchema>;
export type ReviewPreparation = Static<typeof ReviewPreparationSchema>;
export type PackagePreparation = Static<typeof PackagePreparationSchema>;
export type FreezePackage = Static<typeof FreezePackageSchema>;
export type EvidenceSelection = Static<typeof EvidenceSelectionSchema>;
