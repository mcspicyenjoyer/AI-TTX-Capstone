import { createHash, randomUUID } from 'node:crypto';
import {
  IntakeSchema,
  intakeSourceLimit,
  IntakeSourceSchema,
  ProposalSchema,
  type Intake,
  type IntakeView,
  type IntakeSource,
  type Proposal,
  type PlanChange,
  type IntakeCommand,
  type CreateIntake,
  type AnswerIntake,
  type InterviewIntake,
  type UploadSource,
  type ReviewIntake,
  type ConfirmIntake,
} from '../contracts/intake.js';
import { exerciseOptions, type PackageTarget } from '../contracts/generation.js';
import { assessIntake, internalSupportLinks, parseReferenceTime } from './threat-library.js';
import { boundedGenerationInput } from './generation-input.js';
import {
  distinctRoleNames,
  type Actor,
  type Profile,
  type ProfileView,
} from '../contracts/profile.js';
import { Store } from './storage.js';
import { ProfileService } from './profile-service.js';
import { AppError } from './errors.js';
import { fingerprint } from './integrity.js';
import { readStored } from './validation.js';
import { validateProposal } from './organisation-validation.js';
import { parseInWorker } from './intake-parser.js';
import {
  aimQuestions,
  sharedFilesGuide,
  notesExceedBudget,
  supplierStartLine,
  type GuidedLine,
} from '../contracts/intake-guidance.js';
import { recheckedItems } from '../contracts/intake-review.js';
import { interviewGuide } from '../contracts/interview.js';
import { claimChecks, scalarContradictions } from '../contracts/reconciliation.js';
import { aiInstructions } from './ai-settings.js';
import { aiPreview, type AiApproval } from './ai-review.js';
import {
  extractionPacket,
  extractionPrompt,
  extractionProviderSchema,
} from './extraction-prompt.js';

function reviewedEnvironment(draft: Intake) {
  const entities = draft.entities
    .filter((item) => item.review === 'accepted')
    .map(({ id, kind, name, evidence }) => ({ id, kind, name, evidence }));
  const claims = draft.claims
    .filter((item) => item.review === 'accepted')
    .map(({ id, subjectId, predicate, objectId, value, status, explanation, evidence }) => ({
      id,
      subjectId,
      predicate,
      objectId,
      value,
      status,
      explanation,
      evidence,
    }));
  return { entities, claims };
}

function profileSources(draft: Intake): Profile['sources'] {
  return draft.sources.map(({ id, title, version, kind, format, synthetic, contentHash }) => ({
    id,
    title,
    version,
    kind: format === 'guided' ? 'setup' : kind,
    synthetic,
    contentHash,
  }));
}

const sizeProblem =
  'This profile is too large for AI drafting. Shorten the planning notes or review the statements and quotes before confirming.';

function checkScenarios(
  draft: Intake,
  environment: NonNullable<Profile['environment']>,
  ai: boolean,
): NonNullable<IntakeView['scenarioCheck']> {
  const { families, supplierServices } = assessIntake({ environment });
  const { eligible, paths } = exerciseOptions(families);
  if (eligible.length) {
    if (!ai && paths.length) return { status: 'ready', gaps: [] };
    // UUID and hash fields have a fixed encoded size. These stand-ins are only
    // used for measuring the packet, never for selecting or saving a profile.
    const input = boundedGenerationInput(
      { ...draft, sources: profileSources(draft), environment },
      {
        profileId: draft.id,
        profileRevisionId: 'profile-' + '0'.repeat(36),
        profileHash: '0'.repeat(64),
        reviewRevision: draft.revision,
        reviewHash: '0'.repeat(64),
      },
    );
    if (!input)
      return paths.length
        ? { status: 'ready', gaps: [], offlineOnly: true }
        : { status: 'too-large', gaps: [] };
    if (!ai) return { status: 'needs-ai', gaps: [] };
    return {
      status: 'ready',
      gaps: [],
      ...(aimQuestions(draft).length
        ? { noteBudget: { bytes: input.remainingBytes, offline: paths.length > 0 } }
        : {}),
    };
  }
  return {
    status: 'needs-details',
    gaps: families.map(({ title, unmet }) => ({ title, unmet })),
    ...(supplierServices.length && !families.some((family) => family.referenceClaimIds.length)
      ? { awaitingStart: supplierServices }
      : {}),
    ...(supplierServices.length && distinctRoleNames(environment.entities).size < 3
      ? { needsRoles: true }
      : {}),
  };
}

function evidenceQuestions(draft: Intake): string[] {
  if (draft.confirmedProfile) return [];
  const checks = claimChecks({
    ...draft,
    claims: draft.claims.filter((claim) => claim.review === 'accepted'),
  });
  return [...new Set(checks.map((check) => check.reason))];
}

// Compare against the first saved suggestion, never a client-supplied "before"
// value. A second extraction or an intermediate edit must not hide an omission.
function changedPlanClaims(draft: Intake, proposals: Iterable<Intake>): PlanChange[] {
  const plans = new Set(
    draft.sources
      .filter((source) => ['irp', 'bcp', 'bia', 'drp'].includes(source.kind))
      .map((source) => source.id),
  );
  const retained = new Map(
    draft.entities.filter((item) => item.review === 'accepted').map((item) => [item.id, item.name]),
  );
  // A historical review shows only the decisions recorded at confirmation.
  const recorded = draft.confirmedProfile ? new Set(draft.planReview?.map((r) => r.claimId)) : null;
  if (!plans.size || recorded?.size === 0) return [];
  const originals = new Map<string, PlanChange>();
  for (const proposal of proposals) {
    const names = new Map(proposal.entities.map((item) => [item.id, item.name]));
    for (const original of proposal.claims) {
      if (
        original.review === 'pending' &&
        !originals.has(original.id) &&
        original.evidence.some((e) => plans.has(e.sourceId))
      )
        originals.set(original.id, {
          original,
          subjectName: names.get(original.subjectId)!,
          objectName: original.objectId ? names.get(original.objectId)! : null,
        });
    }
  }
  const changes: PlanChange[] = [];
  for (const current of draft.claims) {
    const before = originals.get(current.id);
    if (!before || current.review === 'pending') continue;
    if (recorded) {
      if (recorded.has(current.id)) changes.push(before);
      continue;
    }
    // Excluding an unrelated service need not reopen all of its details.
    if (
      current.review === 'rejected' &&
      !retained.has(before.original.subjectId) &&
      before.original.predicate !== 'authority'
    )
      continue;
    if (
      current.review === 'rejected' ||
      (before.original.predicate === 'authority' &&
        retained.get(current.subjectId) !== before.subjectName) ||
      fingerprint({ ...before.original, review: current.review }) !== fingerprint(current)
    )
      changes.push(before);
  }
  return changes;
}

// Offline tests inject this interface; live subscription extraction uses the durable worker queue.
export interface ExtractionProvider {
  extract(sources: readonly IntakeSource[], signal: AbortSignal): Promise<unknown>;
}
function invalid(message: string): never {
  throw new AppError(400, 'INVALID_REVIEW', message);
}
const evidence = (source: IntakeSource, unit: IntakeSource['units'][number]) => [
  { sourceId: source.id, locator: unit.locator, excerpt: unit.text.slice(0, 1000) },
];
const idFor = (sourceId: string, unitId: string) =>
  `entity-${createHash('sha256').update(`${sourceId}:${unitId}`).digest('hex').slice(0, 24)}`;

function appendReportedSource(draft: Intake, lines: GuidedLine[], title: string) {
  if (draft.sources.length >= intakeSourceLimit) invalid('A draft can contain up to ten sources.');
  const source: IntakeSource = {
    id: 'source-' + randomUUID(),
    kind: 'setup',
    title,
    version: 'review-' + (draft.revision + 1),
    format: 'guided',
    synthetic: true,
    contentHash: createHash('sha256')
      .update(lines.map((line) => line.text).join('\n'))
      .digest('hex'),
    units: lines.map(({ text, question }, index) => ({
      id: 'answer-' + (index + 1),
      kind: 'text',
      locator: question
        ? 'Interview Q' + question + ', statement ' + (index + 1)
        : 'Reviewed answer ' + (index + 1),
      text,
    })),
    warnings: [
      'These answers describe the fictional exercise. They are not a reviewed plan or a test of capability.',
    ],
  };
  draft.sources.push(source);
  // Only the statements shown and explicitly accepted by the author are
  // added. Existing document and extraction candidates are never approved here.
  const added = new Map<string, string>();
  lines.forEach((line, index) => {
    const refs = evidence(source, source.units[index]!);
    const ids = line.items.map((item) => {
      if (item.id) return item.id;
      const key = item.kind + ':' + item.name;
      const previous = added.get(key);
      if (previous) return previous;
      const id = 'entity-' + randomUUID();
      added.set(key, id);
      draft.entities.push({ ...item, id, evidence: refs, review: 'accepted' });
      return id;
    });
    if (line.predicate || line.description)
      draft.claims.push({
        id: 'claim-' + randomUUID(),
        subjectId: ids[0]!,
        predicate: line.predicate ?? 'description',
        objectId: ids[1] ?? null,
        value: line.description ?? null,
        status: 'fact',
        explanation:
          'Reported by the exercise author for this fictional case. No plan passage verified.',
        evidence: refs,
        review: 'accepted',
      });
  });
  return source.id;
}

export class IntakeService {
  private busy = false;
  constructor(
    private readonly store: Store,
    private readonly provider?: ExtractionProvider,
    private readonly providerTimeoutMs = 5000,
    private readonly subscriptionEnabled = false,
  ) {}
  private reviewer(actor: Actor, id?: string): void {
    if (actor.role !== 'facilitator' || (id && this.store.intakes.owner(id) !== actor.id))
      throw new AppError(403, 'FORBIDDEN', 'This account cannot access that preparation draft.');
  }
  list(actor: Actor) {
    this.reviewer(actor);
    return this.store.intakes.list(actor.id);
  }
  packageTarget(actor: Actor, id: string): PackageTarget {
    this.reviewer(actor, id);
    const draft = this.store.intakes.get(id)?.draft;
    if (!draft?.confirmedProfile)
      throw new AppError(409, 'NOT_CONFIRMED', 'Confirm the profile before exporting it.');
    const { profileId, revisionId } = draft.confirmedProfile;
    const profile = new ProfileService(this.store).get(actor, profileId, revisionId);
    // Confirmation adds one immutable revision. Pin the review the facilitator accepted.
    const review = this.store.intakes.get(id, draft.revision - 1);
    if (
      !review ||
      profileId !== id ||
      !this.store.isCurrent(profileId, revisionId) ||
      profile.confirmation?.contentHash !== profile.contentHash
    )
      throw new AppError(
        409,
        'STALE_REVISION',
        'The confirmed profile or source review has changed.',
      );
    return {
      profileId,
      profileRevisionId: revisionId,
      profileHash: profile.contentHash,
      reviewRevision: review.draft.revision,
      reviewHash: review.contentHash,
    };
  }
  get(actor: Actor, id: string, revision?: number): IntakeView {
    this.reviewer(actor, id);
    this.store.extractions.expire();
    const result = this.store.intakes.get(id, revision);
    if (!result) throw new AppError(404, 'NOT_FOUND', 'Preparation draft not found.');
    const { draft } = result;
    const environment = reviewedEnvironment(draft);
    const { entities: accepted, claims } = environment;
    const pending = [...draft.entities, ...draft.claims].some((item) => item.review === 'pending');
    // Contradictions block confirmation, so they come first.
    const questions = scalarContradictions(accepted, claims).map((q) => q.slice(0, 500));
    questions.push(...evidenceQuestions(draft));
    const scenarioCheck =
      !draft.confirmedProfile && draft.sources.length && !pending && !questions.length
        ? checkScenarios(draft, environment, this.subscriptionEnabled)
        : undefined;
    if (pending) {
      questions.push('Review the pending items and statements before filling any gaps.');
    } else if (!claims.length) {
      questions.push('Which service is affected, and what does it depend on?');
    } else {
      const services = accepted.filter((item) => item.kind === 'service');
      const systems = accepted.filter(
        (item) =>
          item.kind === 'system' &&
          claims.some(
            (c) =>
              c.predicate === 'depends-on' &&
              c.status === 'fact' &&
              c.objectId === item.id &&
              services.some((s) => s.id === c.subjectId),
          ),
      );
      if (!services.length) questions.push('Which business service is affected?');
      else if (!systems.length) questions.push('Which system does the affected service rely on?');
      else if (
        systems.length === 1 &&
        scenarioCheck?.status === 'needs-details' &&
        !scenarioCheck.awaitingStart &&
        !scenarioCheck.needsRoles &&
        !services.some(
          (service) => internalSupportLinks({ environment }, systems[0]!.id, service.id).length,
        )
      )
        questions.push(
          'Who directly supports ' +
            systems[0]!.name +
            '? Do not assume that a general IT role covers it.',
        );
      if (distinctRoleNames(accepted).size < 3)
        questions.push('Which three functions will take part in the exercise?');
      // Legacy drafts have no aim. With an aim, only request a target the exercise needs.
      questions.push(...aimQuestions(draft).map((item) => item.question));
      for (const service of draft.exerciseAim ? [] : services) {
        const topics = new Set(
          claims.filter((c) => c.subjectId === service.id).map((c) => c.predicate),
        );
        if (topics.has('rto-hours') && !topics.has('rpo-hours'))
          questions.push(
            service.name +
              ': How many hours of recent work could this service afford to lose? Leave this open if unknown.',
          );
        if (topics.has('rpo-hours') && !topics.has('rto-hours'))
          questions.push(
            service.name + ': How soon should this service return? Leave this open if unknown.',
          );
      }
    }
    const events = this.store.intakes.events(id);
    const changes = changedPlanClaims(draft, this.store.intakes.proposals(draft, events));
    return {
      ...result,
      ...(scenarioCheck ? { scenarioCheck } : {}),
      ...(changes.length ? { planChanges: changes } : {}),
      questions:
        questions.length <= 20
          ? questions
          : [...questions.slice(0, 19), `${questions.length - 19} more review items remain.`],
      extractionAvailable:
        !!this.provider || (this.subscriptionEnabled && this.store.extractions.available()),
      extractionJob: this.store.extractions.latest(id),
      events,
    };
  }
  private replay(actor: Actor, requestHash: string, commandId: string): IntakeView | null {
    const receipt = this.store.intakes.receipt(actor.id, commandId);
    if (!receipt) return null;
    if (receipt.requestHash !== requestHash)
      throw new AppError(
        409,
        'COMMAND_REUSED',
        'That command identifier was already used for different content.',
      );
    return this.get(actor, receipt.id, receipt.revision);
  }
  create(actor: Actor, input: CreateIntake): IntakeView {
    this.reviewer(actor);
    const requestHash = fingerprint({ action: 'create', input });
    return this.store.transaction(() => {
      const prior = this.replay(actor, requestHash, input.commandId);
      if (prior) return prior;
      if (this.list(actor).length >= 20)
        throw new AppError(
          409,
          'DRAFT_LIMIT',
          'This local prototype supports twenty preparation drafts per reviewer.',
        );
      const at = new Date().toISOString();
      const draft: Intake = {
        id: `intake-${randomUUID()}`,
        revision: 1,
        organisationName: input.organisationName,
        ...(input.exerciseAim ? { exerciseAim: input.exerciseAim } : {}),
        synthetic: true,
        createdAt: at,
        updatedAt: at,
        sources: [],
        entities: [],
        claims: [],
        confirmedProfile: null,
      };
      this.store.intakes.save(draft, actor, 'created', 'New fictional organisation preparation.');
      this.store.intakes.saveReceipt(actor.id, input.commandId, requestHash, draft);
      return this.get(actor, draft.id);
    });
  }
  private current(actor: Actor, id: string, input: IntakeCommand): IntakeView {
    const view = this.get(actor, id);
    if (view.draft.revision !== input.expectedRevision || view.contentHash !== input.expectedHash)
      throw new AppError(
        409,
        'STALE_REVISION',
        'The draft changed. Reload and review it before making another change.',
      );
    if (view.draft.confirmedProfile)
      throw new AppError(
        409,
        'FROZEN_PROFILE',
        'This intake is confirmed and immutable. Start a new preparation draft for changed inputs.',
      );
    if (view.draft.revision >= 200)
      throw new AppError(
        409,
        'REVISION_LIMIT',
        'The draft reached the local prototype revision limit.',
      );
    return view;
  }
  private commit(
    actor: Actor,
    id: string,
    input: IntakeCommand,
    action: string,
    requestHash: string,
    change: (
      draft: Intake,
      changes: PlanChange[],
      scenarioCheck: IntakeView['scenarioCheck'],
    ) => void,
    rationale: string,
  ): IntakeView {
    return this.store.transaction(() => {
      this.reviewer(actor, id);
      const prior = this.replay(actor, requestHash, input.commandId);
      if (prior) return prior;
      const { draft, planChanges, scenarioCheck } = this.current(actor, id, input);
      change(draft, planChanges ?? [], scenarioCheck);
      draft.revision++;
      draft.updatedAt = new Date().toISOString();
      try {
        readStored(IntakeSchema, draft);
        validateProposal(draft, draft.sources);
        if (JSON.stringify(draft).length > 1_500_000)
          invalid('The preparation draft exceeds its supported size.');
      } catch (error) {
        invalid(error instanceof Error ? error.message : 'Invalid draft.');
      }
      this.store.intakes.save(draft, actor, action, rationale);
      this.store.intakes.saveReceipt(actor.id, input.commandId, requestHash, draft);
      return this.get(actor, id);
    });
  }
  async upload(actor: Actor, id: string, input: UploadSource): Promise<IntakeView> {
    this.reviewer(actor, id);
    const requestHash = fingerprint({ action: 'source-imported', id, input });
    const prior = this.replay(actor, requestHash, input.commandId);
    if (prior) return prior;
    this.current(actor, id, input);
    if (input.kind === 'network' && !['pdf', 'drawio', 'drawio-svg'].includes(input.format))
      invalid('Network input must be a text-bearing diagram PDF or editable draw.io XML.');
    if (input.kind !== 'network' && ['drawio', 'drawio-svg'].includes(input.format))
      invalid('Classify diagram sources as network inputs.');
    if (input.format === 'guided' && input.kind !== 'setup')
      invalid('Written answers are reported practice, not an uploaded plan.');
    if (this.busy)
      throw new AppError(
        429,
        'INTAKE_BUSY',
        'Another source operation is running. Retry this same command later.',
      );
    this.busy = true;
    try {
      const parsed = await parseInWorker(input);
      if (input.kind === 'network' && input.format === 'pdf')
        parsed.warnings.push(
          'Diagram labels are page-linked text. Check lines, boundaries and relationships against the drawing before recording them; text order does not establish connectivity.',
        );
      const source: IntakeSource = {
        id: `source-${randomUUID()}`,
        title: input.title,
        version: input.version,
        kind: input.kind,
        synthetic: true,
        format: input.format,
        contentHash: createHash('sha256')
          .update(
            input.format === 'guided'
              ? Buffer.from(input.content)
              : Buffer.from(input.content, 'base64'),
          )
          .digest('hex'),
        ...parsed,
      };
      readStored(IntakeSourceSchema, source);
      return this.commit(
        actor,
        id,
        input,
        'source-imported',
        requestHash,
        (draft) => {
          if (
            draft.sources.some(
              (item) => item.contentHash === source.contentHash && item.format === source.format,
            )
          )
            invalid('This exact source is already imported.');
          draft.sources.push(source);
          const nodeIds = new Map<string, string>();
          for (const unit of source.units.filter((item) => item.kind === 'node')) {
            const entityId = idFor(source.id, unit.id);
            if (unit.nodeId) nodeIds.set(unit.nodeId, entityId);
            draft.entities.push({
              id: entityId,
              kind: 'unclassified',
              name: unit.text.split('\n')[0]!.slice(0, 160),
              evidence: evidence(source, unit),
              review: 'pending',
            });
          }
          for (const unit of source.units.filter((item) => item.kind === 'edge')) {
            const subjectId = nodeIds.get(unit.from ?? '');
            const objectId = nodeIds.get(unit.to ?? '');
            if (!subjectId || !objectId) continue;
            draft.claims.push({
              id: `claim-${randomUUID()}`,
              subjectId,
              predicate: 'diagram-link',
              objectId,
              value: null,
              status: 'proposal',
              explanation:
                'Explicit drawing connector only; review its meaning, direction and endpoints before acceptance.',
              evidence: evidence(source, unit),
              review: 'pending',
            });
          }
        },
        `Imported fictional source: ${source.title}. Native extraction is not reviewer acceptance.`,
      );
    } finally {
      this.busy = false;
    }
  }
  answer(actor: Actor, id: string, input: AnswerIntake): IntakeView {
    return this.commit(
      actor,
      id,
      input,
      'answers-reviewed',
      fingerprint({ action: 'answers-reviewed', id, input }),
      (draft, _changes, scenarioCheck) => {
        if (!input.synthetic || !input.reviewedAnswers || !draft.exerciseAim)
          invalid('Check the exercise aim and the fictional answers first.');
        const { answers } = input;
        if ('start' in answers) {
          const service = draft.entities.find((item) => item.id === answers.serviceId);
          if (!service || !scenarioCheck?.awaitingStart?.includes(service.id))
            invalid('Choose a service that needs a supplier exercise start time.');
          if (Object.keys(answers).length !== 2 || !parseReferenceTime(answers.start, true))
            invalid(
              'Enter a valid start date, time and time zone, for example 2026-11-20T09:00+08:00.',
            );
          appendReportedSource(
            draft,
            [supplierStartLine(service, answers.start)],
            'Fictional exercise start',
          );
          return;
        }
        const { fields, lines, problem } = sharedFilesGuide(draft, answers);
        if (problem) invalid(problem);
        if (
          !lines.length ||
          fields.length !== Object.keys(answers).length ||
          fields.some(({ key }) => !answers[key]?.trim())
        )
          invalid('Answer only the outstanding questions and check the statements.');
        appendReportedSource(draft, lines, 'Reported practice: shared files');
      },
      'Facilitator checked and accepted the displayed answers for the fictional exercise. No plan was verified by this step.',
    );
  }
  interview(actor: Actor, id: string, input: InterviewIntake): IntakeView {
    const apply = input.reviewedAnswers;
    return this.commit(
      actor,
      id,
      input,
      apply ? 'interview-reviewed' : 'interview-saved',
      fingerprint({ action: 'interview', id, input }),
      (draft) => {
        if (!draft.exerciseAim || !input.synthetic)
          invalid('Check the exercise aim and fictional organisation first.');
        if (draft.interviewSourceId)
          invalid('The interview has been added. Review its items and statements instead.');
        const { lines, invalid: issue, problem } = interviewGuide(draft, input.interview);
        if (issue) invalid(issue);
        draft.interview = input.interview;
        if (apply) {
          if (problem) invalid(problem);
          draft.interviewSourceId = appendReportedSource(
            draft,
            lines,
            input.interview.format === 'account'
              ? 'Written account: organiser interview'
              : 'Reported practice: organiser interview',
          );
        }
      },
      apply
        ? 'The facilitator checked the selected interview statements. No plan was verified.'
        : 'The facilitator saved interview notes. No source or profile statement was added.',
    );
  }
  review(actor: Actor, id: string, input: ReviewIntake): IntakeView {
    return this.commit(
      actor,
      id,
      input,
      'reviewed',
      fingerprint({ action: 'reviewed', id, input }),
      (draft) => {
        const entityIds = new Set(input.entities.map((item) => item.id));
        const claimIds = new Set(input.claims.map((item) => item.id));
        if (
          draft.entities.some((item) => !entityIds.has(item.id)) ||
          draft.claims.some((item) => !claimIds.has(item.id))
        )
          invalid('Retain rejected candidates in the review record rather than deleting them.');
        const required = recheckedItems(draft, input);
        if (fingerprint(input.rechecked ?? null) !== fingerprint(required ?? null))
          invalid('Review the changed items and linked statements before keeping them.');
        draft.organisationName = input.organisationName;
        draft.entities = input.entities;
        draft.claims = input.claims;
      },
      input.rationale,
    );
  }
  previewExtraction(actor: Actor, id: string, input: IntakeCommand) {
    const { draft } = this.current(actor, id, input);
    if (!this.subscriptionEnabled) invalid('Subscription suggestions are off.');
    if (!draft.sources.length) invalid('Import a source first.');
    return aiPreview(actor, { id, input }, () => ({
      operation: 'extraction',
      instruction: aiInstructions.extraction,
      prompt: extractionPrompt(draft.sources),
      data: extractionPacket(draft.sources),
      schema: extractionProviderSchema,
    }));
  }
  async extract(
    actor: Actor,
    id: string,
    input: IntakeCommand,
    approve?: AiApproval,
  ): Promise<IntakeView> {
    this.reviewer(actor, id);
    const requestHash = fingerprint({ action: 'proposal-added', id, input });
    if (this.subscriptionEnabled) {
      return this.store.transaction(() => {
        const job = this.store.extractions.receipt(actor.id, input.commandId);
        if (job) {
          if (job.requestHash !== requestHash)
            throw new AppError(409, 'COMMAND_REUSED', 'Command content changed.');
          return this.get(actor, id);
        }
        const prior = this.replay(actor, requestHash, input.commandId);
        if (prior) return prior;
        const { draft } = this.current(actor, id, input);
        if (!draft.sources.length) invalid('Import a source first.');
        if (!this.store.extractions.available())
          throw new AppError(
            503,
            'AI_UNAVAILABLE',
            'The AI helper is offline. Manual review remains available.',
          );
        if (this.store.extractions.active())
          throw new AppError(429, 'INTAKE_BUSY', 'An extraction job is already queued or running.');
        if (this.store.extractions.count(id) >= 10)
          throw new AppError(
            429,
            'JOB_LIMIT',
            'Ten extraction requests per draft is the local prototype limit.',
          );
        approve?.(this.previewExtraction(actor, id, input));
        this.store.extractions.create(
          `extraction-${randomUUID()}`,
          actor.id,
          id,
          input,
          requestHash,
        );
        return this.get(actor, id);
      });
    }
    const prior = this.replay(actor, requestHash, input.commandId);
    if (prior) return prior;
    const { draft } = this.current(actor, id, input);
    if (!this.provider || approve)
      throw new AppError(
        503,
        'AI_UNAVAILABLE',
        'No extraction provider is connected. Source review and guided completion remain available.',
      );
    if (!draft.sources.length) invalid('Import a source first.');
    if (this.busy) throw new AppError(429, 'INTAKE_BUSY', 'Another source operation is running.');
    this.busy = true;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const output = await Promise.race([
        this.provider.extract(structuredClone(draft.sources), controller.signal),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            controller.abort();
            reject(new Error('timeout'));
          }, this.providerTimeoutMs);
        }),
      ]);
      return this.addProposal(actor, id, input, output);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        503,
        'EXTRACTION_FAILED',
        'Extraction failed or timed out. No proposal was saved; manual review remains available.',
      );
    } finally {
      clearTimeout(timer);
      controller.abort();
      this.busy = false;
    }
  }
  addProposal(
    actor: Actor,
    id: string,
    input: IntakeCommand,
    output: unknown,
    onCommit?: () => void,
  ): IntakeView {
    const { draft } = this.current(actor, id, input);
    let proposal: Proposal;
    try {
      proposal = readStored(ProposalSchema, output);
      if (!proposal.entities.length && !proposal.claims.length) throw new Error('Empty proposal.');
      if ([...proposal.entities, ...proposal.claims].some((item) => item.review !== 'pending'))
        throw new Error('Provider attempted acceptance.');
      validateProposal(
        {
          entities: [...draft.entities, ...proposal.entities],
          claims: [...draft.claims, ...proposal.claims],
        },
        draft.sources,
      );
    } catch {
      throw new AppError(
        502,
        'INVALID_PROPOSAL',
        'The provider returned an invalid or ungrounded proposal. Nothing was accepted.',
      );
    }
    return this.commit(
      actor,
      id,
      input,
      'proposal-added',
      fingerprint({ action: 'proposal-added', id, input }),
      (current) => {
        current.entities.push(...proposal.entities);
        current.claims.push(...proposal.claims);
        onCommit?.();
      },
      'Untrusted extraction proposal stored for human review.',
    );
  }
  confirm(
    actor: Actor,
    id: string,
    input: ConfirmIntake,
  ): { intake: IntakeView; profile: ProfileView } {
    const intake = this.commit(
      actor,
      id,
      input,
      'confirmed',
      fingerprint({ action: 'confirmed', id, input }),
      (draft, changes, scenarioCheck) => {
        if (!input.acknowledgeUncertainties) invalid('Acknowledge unresolved uncertainty.');
        if ([...draft.entities, ...draft.claims].some((item) => item.review === 'pending'))
          invalid('Review or reject every pending candidate before confirmation.');
        const { entities, claims } = reviewedEnvironment(draft);
        if (!entities.length || !claims.length)
          invalid(
            'Confirm at least one sourced entity and claim; do not invent information to fill gaps.',
          );
        if (!claims.some((claim) => claim.evidence.length))
          invalid('Cite a source for at least one statement before confirming.');
        const contradictions = scalarContradictions(entities, claims);
        if (contradictions.length)
          invalid(
            (
              contradictions[0]! +
              (contradictions.length > 1 ? ` ${contradictions.length - 1} more remain.` : '')
            ).slice(0, 300),
          );
        const [problem] = evidenceQuestions(draft);
        if (problem) invalid(problem);
        if (input.forExercise && scenarioCheck?.status !== 'ready') {
          if (scenarioCheck?.status === 'too-large') invalid(sizeProblem);
          if (scenarioCheck?.status === 'needs-ai')
            invalid(
              'This scenario needs AI. Open this draft with AI on or review the offline option.',
            );
          invalid(
            'Complete the missing exercise details in Review before confirming this profile.',
          );
        }
        const decisions = input.planReview ?? [];
        const accepted = new Set(claims.map((claim) => claim.id));
        if (
          decisions.length !== changes.length ||
          changes.some(
            ({ original }) => !decisions.some((decision) => decision.claimId === original.id),
          ) ||
          decisions.some(
            (decision) => decision.decision === 'corrected' && !accepted.has(decision.claimId),
          )
        )
          invalid('Review each changed or excluded plan statement before confirming the profile.');
        if (decisions.length) draft.planReview = decisions;
        const questions = aimQuestions(draft);
        const notes = input.exerciseNotes ?? [];
        if (
          notes.length !== questions.length ||
          questions.some(({ topic }) => !notes.some((note) => note.topic === topic))
        )
          invalid(
            'Review the outstanding questions for this exercise aim. An unknown or private detail can stay open.',
          );
        const budget = scenarioCheck?.noteBudget;
        if (
          input.forExercise &&
          budget &&
          !budget.offline &&
          notesExceedBudget(notes, budget.bytes)
        )
          invalid(sizeProblem);
        if (notes.length) draft.exerciseNotes = notes;
        const profile: Profile = {
          profileId: draft.id,
          revisionId: `profile-${randomUUID()}`,
          revisionNumber: 1,
          organisationName: draft.organisationName,
          ...(draft.exerciseAim ? { exerciseAim: draft.exerciseAim } : {}),
          ...(draft.exerciseNotes ? { exerciseNotes: draft.exerciseNotes } : {}),
          synthetic: true,
          createdAt: new Date().toISOString(),
          sources: profileSources(draft),
          environment: { entities, claims },
          statements: claims.map((claim) => ({
            id: claim.id,
            category: ['rto-hours', 'rpo-hours', 'recovery-priority'].includes(claim.predicate)
              ? 'continuity'
              : ['supported-by', 'authority', 'owned-by'].includes(claim.predicate)
                ? 'responsibilities'
                : claim.predicate === 'depends-on'
                  ? 'organisation'
                  : 'network',
            label:
              `${entities.find((entity) => entity.id === claim.subjectId)!.name}: ${claim.predicate}`.slice(
                0,
                120,
              ),
            status: claim.status,
            value: claim.objectId
              ? entities.find((entity) => entity.id === claim.objectId)!.name
              : claim.value === null
                ? null
                : String(claim.value),
            explanation: claim.explanation,
            evidence: claim.evidence,
          })),
        };
        this.store.publishIntakeProfile(profile, actor);
        draft.confirmedProfile = { profileId: profile.profileId, revisionId: profile.revisionId };
      },
      'Reviewer confirmed the exact typed profile and acknowledged remaining uncertainty.',
    );
    const reference = intake.draft.confirmedProfile!;
    const snapshot = this.store.profile(reference.profileId, reference.revisionId)!;
    return {
      intake,
      profile: {
        ...snapshot,
        confirmation: this.store.confirmation(reference.profileId, reference.revisionId),
      },
    };
  }
}
