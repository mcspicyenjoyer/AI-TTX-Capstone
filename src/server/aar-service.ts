import { randomUUID } from 'node:crypto';
import type { Actor } from '../contracts/profile.js';
import {
  AarResultSchema,
  AarOutputSchema,
  reviewVersion,
  type AarRecord,
  type RequestAar,
  type ReviewAar,
  type WorksheetRequest,
} from '../contracts/aar.js';
import type { Store } from './storage.js';
import { ExerciseService } from './exercise-service.js';
import { releasedPromptStart } from './generation-content.js';
import { RecordReportService } from './record-report-service.js';
import {
  AarReviewProblem,
  aarPrompt,
  aarPromptVersion,
  fullRecordDraft,
  validateReviewedAar,
} from './aar-content.js';
import { fingerprint } from './integrity.js';
import { readStored } from './validation.js';
import { AppError } from './errors.js';
import {
  finalResponses,
  isResponseDraft,
  localResponsesVersion,
  responsesVersion,
} from '../contracts/aar-responses.js';
import {
  expandResponseDraft,
  responseDraftTask,
  responseDraftInstruction,
} from './aar-responses.js';
import { aiInstructions } from './ai-settings.js';
import { aiPreview, type AiApproval } from './ai-review.js';
import { aarWorksheet } from './aar-worksheet.js';

function conflict(message: string): never {
  throw new AppError(409, 'AAR_CONFLICT', message);
}
export class AarService {
  private readonly reports: RecordReportService;
  private readonly exercises: ExerciseService;
  constructor(
    private readonly store: Store,
    private readonly enabled: boolean | 'local' = false,
  ) {
    this.reports = new RecordReportService(store);
    this.exercises = new ExerciseService(store);
  }
  private source(actor: Actor, record: Pick<AarRecord, 'runId' | 'snapshotId' | 'snapshotHash'>) {
    const view = this.reports.get(actor, record.runId, record.snapshotId);
    if (view.hash !== record.snapshotHash)
      conflict('The saved record does not match the version you selected.');
    return view;
  }
  get(actor: Actor, runId: string, id: string) {
    this.exercises.context(actor, 'technical', runId, true);
    const view = this.store.aars.get(id);
    if (!view || view.record.runId !== runId || view.record.ownerId !== actor.id)
      throw new AppError(403, 'FORBIDDEN', 'This account cannot read that AAR.');
    this.source(actor, view.record);
    return view;
  }
  // People in the run's bound confirmed profile; the only valid improvement owners.
  private people(actor: Actor, runId: string) {
    const { definition } = this.exercises.context(actor, 'technical', runId, true);
    const saved = this.store.profile(definition.profileId, definition.profileRevisionId);
    if (!saved || saved.contentHash !== definition.profileHash) return [];
    return (saved.profile.environment?.entities ?? [])
      .filter((entity) => entity.kind === 'role')
      .map(({ id, name }) => ({ id, name }));
  }
  list(actor: Actor, runId: string) {
    this.exercises.context(actor, 'technical', runId, true);
    this.store.transaction(() => this.expire());
    return {
      people: this.people(actor, runId),
      enabled: !!this.enabled,
      localOnly: this.enabled === 'local',
      remainingCalls: Math.max(0, 3 - this.store.aars.list().filter((r) => r.startedAt).length),
      records: this.store.aars
        .list()
        .filter((r) => r.runId === runId && r.ownerId === actor.id)
        .map((r) => this.get(actor, runId, r.id)),
    };
  }
  worksheet(actor: Actor, runId: string, input: WorksheetRequest) {
    const snapshot = this.source(actor, { ...input, runId });
    const view = input.draft && this.get(actor, runId, input.draft.id);
    if (view && (view.hash !== input.draft!.hash || view.record.snapshotId !== input.snapshotId))
      conflict('The saved report or its exercise record changed. Refresh reports first.');
    const context = this.exercises.context(actor, 'technical', runId, true);
    const { definition } = context;
    const frozen = this.store.generation.get(definition.id)?.draft;
    if (
      !frozen ||
      frozen.frozenPackageHash !== context.hash ||
      frozen.runId !== runId ||
      snapshot.report.packageHash !== context.hash ||
      snapshot.report.packageId !== definition.id ||
      snapshot.report.packageRevisionId !== definition.revisionId
    )
      conflict('The approved exercise does not match this saved record.');
    const assigned = view?.record.review?.output?.improvementActions.some(
      (action) => action.status === 'assigned',
    );
    const owners = assigned ? this.people(actor, runId) : [];
    // The snapshot supplies the recipients and final answers. Recover the criteria from
    // the exact locked package, never from the current writing templates or later reviews.
    return aarWorksheet(snapshot, view, owners, (release) => {
      const fields = new Map(release.fields.map((f) => [f.label, f.value]));
      const inject = definition.injects.find((item) => item.id === fields.get('injectId'));
      if (!inject || inject.revisionId !== fields.get('injectRevisionId'))
        conflict('The released update does not match the approved exercise.');
      const recipients = (fields.get('recipientIds') ?? '').split(', ').map((id) => {
        const role = context.members.find((member) => member.actorId === id)?.roleId;
        const body = inject.roleBodies?.find((item) => item.roleId === role)?.body;
        if (!role || !body || body !== fields.get('delivery.' + id))
          conflict('The delivered role questions could not be verified.');
        const start = releasedPromptStart(frozen, inject, role, body);
        return {
          role,
          name: definition.roles.find((item) => item.id === role)?.name ?? role,
          prompt: start === undefined ? undefined : body.slice(start),
        };
      });
      const criteria = this.exercises
        .assessment(context, inject)
        .map(({ key, action, roleIds, criterionIndex }) => ({
          key,
          action,
          criterion: inject.evaluationCriteria?.[criterionIndex],
          roles: recipients
            .filter((r) => roleIds.some((role) => role === r.role))
            .map((r) => r.name),
        }));
      return { recipients, criteria };
    });
  }
  preview(actor: Actor, runId: string, input: RequestAar) {
    const snapshot = this.source(actor, { runId, ...input });
    if (!this.enabled || input.mode === 'manual') conflict('No AI report is selected.');
    const local = input.mode === 'local-responses';
    if (local !== (this.enabled === 'local'))
      conflict('The AI destination changed. Check the current report options.');
    return aiPreview(actor, { runId, input }, () => {
      if (input.mode === 'ai')
        return {
          operation: 'full-report',
          instruction: aiInstructions.report,
          prompt: aarPrompt(snapshot, aarPromptVersion),
          data: snapshot,
          schema: AarOutputSchema,
        };
      const { prompt, evidence, schema } = responseDraftTask(
        snapshot,
        local ? localResponsesVersion : responsesVersion,
      );
      return {
        operation: 'responses',
        instruction: responseDraftInstruction,
        prompt,
        data: evidence,
        schema,
        local,
      };
    });
  }
  request(actor: Actor, runId: string, input: RequestAar, approve?: AiApproval) {
    return this.store.transaction(() => {
      const snapshot = this.source(actor, { runId, ...input });
      const hash = fingerprint({ operation: 'aar-request', actorId: actor.id, input });
      const previous = this.store.exercises.command(runId, input.commandId);
      if (previous) {
        if (previous.hash !== hash) conflict('This AAR request key has different content.');
        return this.get(actor, runId, (previous.result as { id: string }).id);
      }
      const all = this.store.aars.list();
      if (all.filter((r) => r.runId === runId).length >= 20)
        conflict('The bounded AAR record limit is reached.');
      if (input.mode !== 'manual') {
        if (!this.enabled) conflict('AI AAR is disabled. Manual review remains available.');
        if ((input.mode === 'local-responses') !== (this.enabled === 'local'))
          conflict('The AI destination changed. Check the current report options.');
        if (input.mode !== 'ai' && !finalResponses(snapshot))
          conflict(
            'The final responses cannot be grouped safely. Review the full record manually.',
          );
        if (all.some((r) => ['queued', 'running'].includes(r.status)))
          conflict('An AAR attempt is already pending.');
        if (all.filter((r) => r.startedAt).length >= 3)
          conflict('The three-call AAR budget is exhausted. Continue manually.');
      }
      if (!snapshot.report.records.some((r) => r.kind === 'completion'))
        conflict('A saved record of the completed exercise is required.');
      const at = new Date().toISOString();
      const record: AarRecord = {
        id: 'aar-' + randomUUID(),
        runId,
        ownerId: actor.id,
        snapshotId: input.snapshotId,
        snapshotHash: input.snapshotHash,
        revision: 1,
        status: input.mode === 'manual' ? 'manual' : 'queued',
        promptVersion:
          input.mode === 'local-responses'
            ? localResponsesVersion
            : input.mode === 'responses'
              ? responsesVersion
              : aarPromptVersion,
        createdAt: at,
        updatedAt: at,
        startedAt: null,
        finishedAt: null,
        error: null,
        inputTokens: null,
        outputTokens: null,
        proposal: null,
        review: null,
      };
      if (input.mode !== 'manual') approve?.(this.preview(actor, runId, input));
      this.store.aars.save(record);
      this.store.exercises.saveCommand(runId, input.commandId, hash, { id: record.id });
      return this.get(actor, runId, record.id);
    });
  }
  claim() {
    if (!this.enabled) return null;
    return this.store.transaction(() => {
      this.expire();
      const all = this.store.aars.list();
      if (
        all.some((r) => r.status === 'running') ||
        this.store.extractions.active() ||
        this.store.generation.list().some((r) => r.status === 'running') ||
        this.store.interpretations.list().some((r) => r.status === 'running')
      )
        return null;
      const record = all.find((r) => r.status === 'queued');
      if (!record) return null;
      // A change of worker or app configuration must never redirect a queued record.
      if ((record.promptVersion === localResponsesVersion) !== (this.enabled === 'local'))
        return null;
      if (all.filter((r) => r.startedAt).length >= 3) {
        this.store.aars.fail(record, 'The three-call AAR budget is exhausted.');
        return null;
      }
      const snapshot = this.source(this.store.actor(record.ownerId)!, record);
      const at = new Date().toISOString();
      this.store.aars.save({
        ...record,
        revision: record.revision + 1,
        status: 'running',
        startedAt: at,
        updatedAt: at,
      });
      return { id: record.id, snapshot, promptVersion: record.promptVersion };
    });
  }
  complete(value: unknown, localContextLimit = false) {
    const input = readStored(AarResultSchema, value);
    return this.store.transaction(() => {
      this.expire();
      const record = this.store.aars.get(input.id)?.record;
      if (!record || record.status !== 'running') return { saved: false };
      if (
        !this.enabled ||
        (record.promptVersion === localResponsesVersion) !== (this.enabled === 'local')
      )
        return { saved: false };
      const usage = {
        inputTokens: input.inputTokens < 0 ? null : input.inputTokens,
        outputTokens: input.outputTokens < 0 ? null : input.outputTokens,
      };
      try {
        if (input.failed) throw new Error('Provider failed.');
        const snapshot = this.source(this.store.actor(record.ownerId)!, record);
        const proposal = isResponseDraft(record.promptVersion)
            ? expandResponseDraft(input.output, snapshot, record.promptVersion)
            : fullRecordDraft(input.output, snapshot, record.promptVersion),
          at = new Date().toISOString();
        this.store.aars.save({
          ...record,
          ...usage,
          proposal,
          status: 'ready',
          revision: record.revision + 1,
          updatedAt: at,
          finishedAt: at,
        });
        return { saved: true };
      } catch {
        this.store.aars.fail(
          { ...record, ...usage },
          this.enabled === 'local' && localContextLimit
            ? 'The final responses and space for a reply exceed the local model limit. No draft was generated. The original record is intact. Continue manually.'
            : 'The report draft failed or its evidence did not match the saved record. Continue manually; no automatic retry.',
        );
        return { saved: false };
      }
    });
  }
  private expire() {
    for (const record of this.store.aars
      .list()
      .filter(
        (r) =>
          ['queued', 'running'].includes(r.status) &&
          Date.now() - Date.parse(r.updatedAt) > 300_000,
      ))
      this.store.aars.fail(
        record,
        'The AI helper did not finish the report within five minutes. Usage may be unknown. Continue manually; no automatic retry.',
      );
  }
  review(actor: Actor, runId: string, id: string, input: ReviewAar) {
    return this.store.transaction(() => {
      const view = this.get(actor, runId, id),
        record = view.record;
      const hash = fingerprint({ operation: 'aar-review', actorId: actor.id, id, input });
      const previous = this.store.exercises.command(runId, input.commandId);
      if (previous) {
        if (previous.hash !== hash) conflict('This review key has different content.');
        return view;
      }
      if (record.revision !== input.expectedRevision || view.hash !== input.expectedHash)
        conflict('The AAR changed. Review its current revision.');
      if (['queued', 'running'].includes(record.status))
        conflict('Wait for this attempt or continue with a separate manual draft.');
      let output = input.output;
      if (input.decision === 'accept') {
        if (!record.proposal || output !== null)
          conflict('Accept the existing proposal without a replacement.');
        output = record.proposal;
      } else if (input.decision === 'reject') {
        if (output !== null || input.confirmedLinks) conflict('Rejection has no accepted output.');
      } else if (!output || (input.decision === 'edit') !== !!record.proposal)
        conflict('Edited or overridden output is required.');
      if (output) {
        try {
          output = validateReviewedAar(
            output,
            this.source(actor, record),
            new Set(this.people(actor, runId).map((person) => person.id)),
            input.confirmedLinks,
            record.proposal?.decisionContext,
            reviewVersion(record),
          );
        } catch (error) {
          throw new AppError(
            400,
            'INVALID_AAR',
            error instanceof AarReviewProblem
              ? error.message
              : 'The AAR has invalid findings, citations, origin or action ownership.',
          );
        }
      }
      const at = new Date().toISOString();
      this.store.aars.save({
        ...record,
        revision: record.revision + 1,
        updatedAt: at,
        review: {
          decision: input.decision,
          notes: input.notes,
          actorId: actor.id,
          recordedAt: at,
          output,
          ...(input.confirmedLinks ? { confirmedLinks: input.confirmedLinks } : {}),
        },
      });
      this.store.exercises.saveCommand(runId, input.commandId, hash, { id });
      return this.get(actor, runId, id);
    });
  }
}
