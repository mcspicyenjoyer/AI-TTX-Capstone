import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { TSchema, Static } from '@sinclair/typebox';
import type { Actor } from '../contracts/profile.js';
import {
  ApprovalSchema,
  FollowUpSelectionSchema,
  ReleaseSchema,
  RunSchema,
  type ApproveRequest,
  type Approval,
  type BriefingView,
  type FollowUpSelection,
  type FollowUpSelectRequest,
  type Inbox,
  type Inject,
  type Member,
  type Release,
  type ReleaseRequest,
  type Review,
  type Run,
  type RunList,
  type StartRequest,
  type StateRequest,
  type Track,
} from '../contracts/exercise.js';
import { Store } from './storage.js';
import { AppError } from './errors.js';
import { checkRunBinding } from './exercise-validation.js';
import { interpretationStale } from './interpretation-source.js';
import { fingerprint } from './integrity.js';
import {
  expectedActionMatches,
  legacyReadingBody,
  objectiveActions,
  releasedPromptStart,
} from './generation-content.js';
import { readStored } from './validation.js';

function conflict(message: string): never {
  throw new AppError(409, 'RUN_CONFLICT', message);
}

// Rebuild the same role-specific copy on delivery and on participant reads.
// Image metadata is private to the roles named on that image, not the whole update.
function roleDeliveries(inject: Inject, recipients: string[], members: Member[]) {
  return recipients.map((actorId) => {
    const roleId = members.find((m) => m.actorId === actorId && m.kind === 'participant')?.roleId;
    const message = inject.roleBodies?.find((item) => item.roleId === roleId);
    if (!roleId || !inject.recipientRoleIds.includes(roleId) || !message)
      conflict('The update does not match the assigned roles.');
    const images = inject.images
      ?.filter((image) => image.recipientRoleIds.includes(roleId))
      .map(({ id, sha256, mimeType, width, height, byteLength, title }) => ({
        id,
        sha256,
        mimeType,
        width,
        height,
        byteLength,
        title,
      }));
    return { actorId, body: message.body, ...(images ? { images } : {}) };
  });
}

export class ExerciseService {
  constructor(private readonly store: Store) {}

  context(actor: Actor, track: Track, runId: string, facilitator: boolean) {
    const member = this.store.exercises.member(runId, actor.id);
    if (!member || member.kind !== actor.role || (facilitator && member.kind !== 'facilitator'))
      throw new AppError(403, 'FORBIDDEN', 'This account cannot access that exercise operation.');
    const run = this.store.exercises.run(runId);
    if (!run || run.track !== track)
      throw new AppError(404, 'NOT_FOUND', 'That exercise is unavailable in this track.');
    const { definition, hash } = this.store.exercises.package(run.packageId, run.packageRevisionId);
    if (
      definition.kind === 'generated-five-inject' &&
      !this.store.generation.isFrozen(definition.id, hash, run.id)
    )
      conflict('The facilitator must approve and lock the exercise materials before play.');
    const members = this.store.exercises.members(runId);
    checkRunBinding(run, definition, members);
    return { run, definition, hash, members, member, assignmentHash: fingerprint(members) };
  }

  list(actor: Actor, track: Track, room?: string, includeCompletion = false): RunList {
    const ids = room
      ? track === 'technical'
        ? [room]
        : []
      : this.store.exercises.listRunIds(actor.id, track);
    return ids.map((id) => {
      const { run, definition } = this.context(actor, track, id, false);
      // Older clients reject extra fields. Only the facilitator's history asks for this date.
      const completedAt =
        includeCompletion && actor.role === 'facilitator' && run.state === 'completed'
          ? this.store.outcomes.completion(id)?.recordedAt
          : undefined;
      return {
        id,
        track,
        title: definition.title,
        state: run.state,
        kind: definition.kind,
        ...(completedAt && { completedAt }),
      };
    });
  }

  private profileConfirmed(context: ReturnType<ExerciseService['context']>): boolean {
    const definition = context.definition;
    const profile = this.store.profile(definition.profileId, definition.profileRevisionId);
    const confirmation = this.store.confirmation(
      definition.profileId,
      definition.profileRevisionId,
    );
    return (
      !!profile &&
      !!confirmation &&
      this.store.isCurrent(definition.profileId, definition.profileRevisionId) &&
      profile.contentHash === definition.profileHash &&
      confirmation.contentHash === definition.profileHash
    );
  }

  private requirePlayable(context: ReturnType<ExerciseService['context']>): void {
    if (context.definition.kind === 'development-skeleton')
      conflict('This example has no approved updates to send.');
    if (!this.profileConfirmed(context))
      conflict(
        'Confirm the version of the organisation profile used for this exercise before you start.',
      );
  }

  requirePreparation(context: ReturnType<ExerciseService['context']>): void {
    this.requirePlayable(context);
    const preparation = this.store.exercises.preparation(context.run.id);
    if (
      !preparation ||
      preparation.packageHash !== context.hash ||
      preparation.assignmentHash !== context.assignmentHash ||
      preparation.briefingRevisionId !== context.definition.briefing.revisionId
    )
      conflict('The starting arrangements have changed or have not been confirmed.');
  }

  // The one place that decides what may be released next. Main injects run in package order.
  // After a closed inject that has follow-up options, the facilitator's latest selection for
  // this exact package decides which option is next; the other is never released.
  sequence(
    context: ReturnType<ExerciseService['context']>,
    releases: Release[] = this.store.exercises.releases(context.run.id),
  ): {
    outstanding: boolean;
    next: Inject | undefined;
    choice: Review['followUpChoice'];
    exhausted: boolean;
  } {
    const { definition, run } = context;
    const outstanding =
      run.track === 'technical' &&
      releases.some((release) => !this.store.outcomes.closure(release.id));
    if (outstanding) return { outstanding, next: undefined, choice: null, exhausted: false };
    const released = (id: string) => releases.find((release) => release.injectId === id);
    const selections = this.store.exercises
      .followUpSelections(run.id)
      .filter((item) => item.packageHash === context.hash);
    for (const main of definition.injects.filter((inject) => !inject.followUpOf)) {
      const parent = released(main.id);
      if (!parent) return { outstanding, next: main, choice: null, exhausted: false };
      const options = definition.injects.filter(
        (inject) => inject.followUpOf?.injectId === main.id,
      );
      if (!options.length) continue;
      const selected = selections.findLast((item) => item.parentReleaseId === parent.id);
      const chosen = options.find((inject) => inject.id === selected?.injectId);
      if (chosen && released(chosen.id)) continue;
      return {
        outstanding,
        next: chosen,
        choice: {
          parentInjectId: main.id,
          parentReleaseId: parent.id,
          optionIds: options.map((inject) => inject.id),
          selectedInjectId: chosen?.id ?? null,
          recommendation: this.recommendation(context, parent.id),
        },
        exhausted: false,
      };
    }
    return { outstanding, next: undefined, choice: null, exhausted: true };
  }

  // Select the latest review before checking its result. A rejection or stale assessment
  // must not bring an earlier recommendation back to life.
  private recommendation(
    context: ReturnType<ExerciseService['context']>,
    parentReleaseId: string,
  ): NonNullable<Review['followUpChoice']>['recommendation'] {
    const reviewed = this.store.interpretations
      .list(context.run.id)
      .filter(
        (record) =>
          record.purpose === 'run' &&
          record.ownerId === context.member.actorId &&
          record.releaseId === parentReleaseId &&
          !!record.review,
      )
      .sort((a, b) => a.review!.recordedAt.localeCompare(b.review!.recordedAt))
      .at(-1);
    if (
      !reviewed?.input.followUps ||
      !reviewed.review?.output ||
      reviewed.review.decision === 'reject' ||
      interpretationStale(this.store, this, reviewed)
    )
      return null;
    return {
      interpretationId: reviewed.id,
      interpretationRevision: reviewed.revision,
      recommendedInjectId: reviewed.review.output.recommendedFollowUpId,
    };
  }

  // The approved plan holds the question keys. Never infer them from free text in an
  // artefact, borrow another update's questions, or assume criteria are in action order.
  assessment(context: ReturnType<ExerciseService['context']>, inject: Inject) {
    if (context.definition.kind !== 'generated-five-inject' || !inject.expectedActions) return [];
    const frozen = this.store.generation.get(context.definition.id)?.draft;
    const plan = frozen?.plan;
    if (
      !plan ||
      frozen.status !== 'frozen' ||
      frozen.frozenPackageHash !== context.hash ||
      frozen.runId !== context.run.id
    )
      conflict('The approved question set is unavailable.');
    const branch = inject.followUpOf;
    const update = branch
      ? plan.followUps?.find(
          (item) => item.parent === inject.position && item.option === branch.option,
        )
      : plan.positions.find((item) => item.position === inject.position);
    if (
      !update ||
      update.expectedActions.length !== inject.expectedActions.length ||
      update.evaluationCriteria.length !== inject.evaluationCriteria?.length
    )
      conflict('The approved assessment does not match this update.');
    const decisionKey =
      'decision' in update && update.decision ? objectiveActions[update.decision].decision : null;
    return inject.expectedActions.map((action, index) => {
      const key = update.expectedActions[index]!;
      if (!expectedActionMatches(key, action))
        conflict('The approved action does not match this update.');
      const criterionIndex = update.evaluationCriteria.indexOf(key);
      const roleIds = update.messages
        .filter((m) => criterionIndex >= 0 && m.questions.includes(key))
        .map((m) => m.roleId);
      return { key, action, roleIds, criterionIndex, decision: key === decisionKey };
    });
  }

  review(actor: Actor, track: Track, runId: string): Review {
    const context = this.context(actor, track, runId, true);
    const releases = this.store.exercises.releases(runId);
    const { next, choice } = this.sequence(context, releases);
    const approval = this.store.exercises.latestApproval(runId);
    const assessment = next ? this.assessment(context, next) : [];
    return {
      run: context.run,
      package: context.definition,
      packageHash: context.hash,
      assignmentHash: context.assignmentHash,
      members: context.members,
      profileConfirmed: this.profileConfirmed(context),
      preparation: this.store.exercises.preparation(runId),
      approval:
        approval?.runRevision === context.run.revision &&
        approval.packageHash === context.hash &&
        approval.assignmentHash === context.assignmentHash &&
        context.run.state === 'active'
          ? approval
          : null,
      nextInject: next
        ? {
            id: next.id,
            contentHash: fingerprint(next),
            ...(assessment.length
              ? { assessment: assessment.map(({ action, roleIds }) => ({ action, roleIds })) }
              : {}),
          }
        : null,
      followUpChoice: choice,
      followUpSelections: this.store.exercises.followUpSelections(runId),
      releases,
    };
  }

  briefing(actor: Actor, track: Track, runId: string): BriefingView {
    const context = this.context(actor, track, runId, false);
    const { run, definition, member } = context;
    const role = definition.roles.find((role) => role.id === member.roleId);
    if (member.kind !== 'participant' || !role)
      throw new AppError(403, 'FORBIDDEN', 'This account has no participant briefing.');
    return {
      runId,
      track,
      state: run.state,
      revisionId: definition.briefing.revisionId,
      common: definition.briefing.common,
      references: definition.briefing.references,
      role,
    };
  }

  // The shared response refers to this release too, even for a participant
  // whose role did not receive its private message.
  participantApproval(context: ReturnType<ExerciseService['context']>, release: Release) {
    const { definition, members, run } = context;
    const inject = definition.injects.find((item) => item.id === release.injectId);
    const approval = this.store.exercises.approval(release.approvalId);
    if (
      !inject ||
      !approval ||
      release.runId !== run.id ||
      approval.runId !== run.id ||
      approval.runRevision >= run.revision ||
      approval.packageRevisionId !== definition.revisionId ||
      approval.packageHash !== context.hash ||
      approval.assignmentHash !== context.assignmentHash ||
      !members.some((m) => m.actorId === approval.actorId && m.kind === 'facilitator') ||
      approval.injectId !== inject.id ||
      approval.injectRevisionId !== inject.revisionId ||
      approval.contentHash !== fingerprint(inject) ||
      release.injectRevisionId !== inject.revisionId ||
      release.title !== inject.title ||
      release.body !== inject.body ||
      !isDeepStrictEqual(release.recipientIds, approval.recipientIds) ||
      !isDeepStrictEqual(release.deliveries, roleDeliveries(inject, approval.recipientIds, members))
    )
      conflict('The saved update does not match what the facilitator approved.');
    return approval;
  }

  inbox(actor: Actor, track: Track, runId: string): Inbox {
    const context = this.context(actor, track, runId, false);
    const { member, definition, hash } = context;
    if (member.kind !== 'participant')
      throw new AppError(403, 'FORBIDDEN', 'This account has no participant inbox.');
    const releases = this.store.exercises.releases(runId, actor.id);
    if (!releases.length) return [];
    const draft =
      definition.kind === 'generated-five-inject'
        ? this.store.generation.get(definition.id)?.draft
        : undefined;
    const frozen =
      draft?.status === 'frozen' && draft.runId === runId && draft.frozenPackageHash === hash;
    if (definition.kind === 'generated-five-inject' && !frozen)
      conflict('This exercise does not match the locked package.');
    const source =
      frozen && !draft.wordingVersion
        ? this.store.profile(definition.profileId, definition.profileRevisionId)
        : undefined;
    return releases.map((release) => {
      const delivery = release.deliveries?.find((entry) => entry.actorId === actor.id);
      if (frozen) {
        this.participantApproval(context, release);
        if (delivery?.actorId !== actor.id)
          conflict('This update does not match your assigned role.');
      }
      const body = release.deliveries ? (delivery?.body ?? '') : release.body;
      const inject = definition.injects.find(
        (item) => item.id === release.injectId && item.revisionId === release.injectRevisionId,
      );
      const approvedRoleBody = inject?.roleBodies?.find((item) => item.roleId === member.roleId);
      let readingBody: string | undefined;
      let promptStart: number | undefined;
      if (
        frozen &&
        member.roleId &&
        inject?.position !== undefined &&
        delivery &&
        approvedRoleBody?.body === body
      ) {
        if (source?.contentHash === definition.profileHash)
          readingBody = legacyReadingBody(
            draft,
            source.profile,
            inject.position,
            member.roleId,
            body,
          );
        promptStart = releasedPromptStart(draft, inject, member.roleId, body, readingBody);
      }
      return {
        id: release.id,
        runId,
        injectId: release.injectId,
        injectRevisionId: release.injectRevisionId,
        title: release.title,
        body,
        releasedAt: release.releasedAt,
        ...(readingBody ? { readingBody } : {}),
        ...(promptStart !== undefined ? { promptStart } : {}),
        ...(delivery?.images ? { images: delivery.images } : {}),
      };
    });
  }

  activity(actor: Actor, track: Track, runId: string) {
    this.context(actor, track, runId, true);
    return this.store.exercises.activity(runId);
  }

  // State, receipt, inbox and audit writes share one immediate SQLite transaction.
  private execute<T extends TSchema>(
    actor: Actor,
    track: Track,
    runId: string,
    operation: string,
    input: StateRequest,
    resultSchema: T,
    apply: (context: ReturnType<ExerciseService['context']>) => Static<T>,
  ): Static<T> {
    return this.store.transaction(() => {
      const context = this.context(actor, track, runId, true);
      const requestHash = fingerprint({ operation, actorId: actor.id, input });
      const previous = this.store.exercises.command(runId, input.idempotencyKey);
      if (previous) {
        if (previous.hash !== requestHash)
          conflict('This request key was already used for different content.');
        return readStored(resultSchema, previous.result);
      }
      if (input.expectedRunRevision !== context.run.revision)
        conflict('The exercise has changed. Refresh and review it again.');
      const result = readStored(resultSchema, apply(context));
      this.store.exercises.saveCommand(runId, input.idempotencyKey, requestHash, result);
      return result;
    });
  }

  start(actor: Actor, track: Track, runId: string, input: StartRequest): Run {
    return this.execute(actor, track, runId, 'start', input, RunSchema, (context) => {
      this.requirePlayable(context);
      if (context.run.state !== 'draft') conflict('Only a draft exercise can be started.');
      if (context.hash !== input.packageHash || context.assignmentHash !== input.assignmentHash)
        conflict('The package or assignments have changed. Review the briefing again.');
      if (!input.acknowledgeBriefing || !input.acknowledgeGaps || !input.acknowledgeSimulation)
        conflict(
          'Confirm that the team has read the briefing, knows what is still open, and will discuss actions rather than carry them out.',
        );
      if (
        context.definition.briefing.gaps.some((gap) => gap.disposition === 'hold') ||
        context.definition.roles.some(
          (role) => !context.members.some((member) => member.roleId === role.id),
        )
      )
        conflict('Before you start, clear any hold and assign someone to every required role.');
      this.store.exercises.savePreparation(runId, {
        actorId: actor.id,
        confirmedAt: new Date().toISOString(),
        packageHash: context.hash,
        assignmentHash: context.assignmentHash,
        briefingRevisionId: context.definition.briefing.revisionId,
      });
      const run = this.store.exercises.updateRun(context.run, 'active');
      this.store.exercises.event(
        run,
        'briefing-confirmed',
        actor.id,
        context.definition.briefing.revisionId,
      );
      return run;
    });
  }

  changeState(
    actor: Actor,
    track: Track,
    runId: string,
    input: StateRequest,
    action: 'pause' | 'resume',
  ): Run {
    return this.execute(actor, track, runId, action, input, RunSchema, (context) => {
      if (action === 'pause' && context.run.state !== 'active')
        conflict('Only an active exercise can be paused.');
      if (action === 'resume') {
        if (context.run.state !== 'paused') conflict('Only a paused exercise can be resumed.');
        this.requirePreparation(context);
      }
      const run = this.store.exercises.updateRun(
        context.run,
        action === 'pause' ? 'paused' : 'active',
      );
      this.store.exercises.event(run, action === 'pause' ? 'run-paused' : 'run-resumed', actor.id);
      return run;
    });
  }

  // Records which approved follow-up comes next. It releases nothing: the chosen inject still
  // needs its own exact approval and release, and a later choice (allowed until that release)
  // changes the run revision, so an approval for the earlier choice is no longer current.
  selectFollowUp(
    actor: Actor,
    track: Track,
    runId: string,
    input: FollowUpSelectRequest,
  ): FollowUpSelection {
    return this.execute(
      actor,
      track,
      runId,
      'follow-up',
      input,
      FollowUpSelectionSchema,
      (context) => {
        this.requirePreparation(context);
        if (context.run.state !== 'active')
          conflict('Choosing a follow-up requires an active exercise.');
        const { outstanding, choice } = this.sequence(context);
        if (outstanding) conflict('Close the current update before choosing its follow-up.');
        if (
          !choice ||
          input.packageHash !== context.hash ||
          input.parentReleaseId !== choice.parentReleaseId ||
          !choice.optionIds.includes(input.injectId)
        )
          conflict('Choose an approved follow-up for the current update.');
        const run = this.store.exercises.updateRun(context.run);
        const selection: FollowUpSelection = {
          id: `follow-up-${randomUUID()}`,
          runId,
          runRevision: run.revision,
          packageHash: context.hash,
          parentInjectId: choice.parentInjectId,
          parentReleaseId: choice.parentReleaseId,
          injectId: input.injectId,
          rationale: input.rationale,
          ...(choice.recommendation ? { recommendation: choice.recommendation } : {}),
          actorId: actor.id,
          selectedAt: new Date().toISOString(),
        };
        this.store.exercises.saveFollowUpSelection(selection);
        this.store.exercises.event(run, 'follow-up-selected', actor.id, selection.id);
        return selection;
      },
    );
  }

  approve(actor: Actor, track: Track, runId: string, request: ApproveRequest): Approval {
    const input = { ...request, recipientIds: [...request.recipientIds].sort() };
    return this.execute(actor, track, runId, 'approve', input, ApprovalSchema, (context) => {
      this.requirePreparation(context);
      if (context.run.state !== 'active') conflict('Approval requires an active exercise.');
      const { outstanding, next: inject, choice } = this.sequence(context);
      if (outstanding) conflict('Close the current update before you approve the next one.');
      if (choice && !inject)
        conflict(
          'Choose a follow-up for the update you closed before you approve the next update.',
        );
      if (
        !inject ||
        input.injectId !== inject.id ||
        input.injectRevisionId !== inject.revisionId ||
        input.contentHash !== fingerprint(inject) ||
        input.packageHash !== context.hash
      )
        conflict(
          'Check the latest exercise plan. This update has changed, was already sent, or is not next.',
        );
      const allowed = context.members
        .filter(
          (member) =>
            member.kind === 'participant' &&
            member.roleId &&
            inject.recipientRoleIds.includes(member.roleId),
        )
        .map((member) => member.actorId);
      if (
        !input.recipientIds.length ||
        new Set(input.recipientIds).size !== input.recipientIds.length ||
        input.recipientIds.some((id) => !allowed.includes(id))
      )
        throw new AppError(
          400,
          'INVALID_RECIPIENTS',
          'Choose only assigned recipients for this update.',
        );
      const run = this.store.exercises.updateRun(context.run);
      const approval: Approval = {
        id: `approval-${randomUUID()}`,
        runId,
        runRevision: run.revision,
        packageRevisionId: context.definition.revisionId,
        packageHash: context.hash,
        assignmentHash: context.assignmentHash,
        injectId: inject.id,
        injectRevisionId: inject.revisionId,
        contentHash: fingerprint(inject),
        recipientIds: input.recipientIds,
        actorId: actor.id,
        approvedAt: new Date().toISOString(),
      };
      this.store.exercises.saveApproval(approval);
      this.store.exercises.event(run, 'inject-approved', actor.id, approval.id);
      return approval;
    });
  }

  release(actor: Actor, track: Track, runId: string, input: ReleaseRequest): Release {
    return this.execute(actor, track, runId, 'release', input, ReleaseSchema, (context) => {
      this.requirePreparation(context);
      if (context.run.state !== 'active') conflict('Release requires an active exercise.');
      const approval = this.store.exercises.approval(input.approvalId);
      const { outstanding, next: inject, choice } = this.sequence(context);
      if (outstanding) conflict('Close the current update before you send the next one.');
      if (choice && !inject)
        conflict('Choose a follow-up for the update you closed before you send the next update.');
      if (
        !approval ||
        !inject ||
        approval.runId !== runId ||
        approval.runRevision !== context.run.revision ||
        approval.packageRevisionId !== context.definition.revisionId ||
        approval.packageHash !== context.hash ||
        approval.assignmentHash !== context.assignmentHash ||
        approval.injectId !== inject.id ||
        approval.injectRevisionId !== inject.revisionId ||
        approval.contentHash !== fingerprint(inject)
      )
        conflict(
          'Approve the current version of the next update and its list of recipients before sending it.',
        );
      const recipients = approval.recipientIds;
      if (
        recipients.some(
          (id) =>
            !context.members.some(
              (member) =>
                member.actorId === id &&
                member.kind === 'participant' &&
                member.roleId &&
                inject.recipientRoleIds.includes(member.roleId),
            ),
        )
      )
        conflict(
          'The approved list of recipients is no longer valid. Check who can receive this update.',
        );
      const run = this.store.exercises.updateRun(context.run);
      const deliveredRoles = new Set(
        context.members.filter((m) => recipients.includes(m.actorId)).map((m) => m.roleId),
      );
      const unassessedActions = this.assessment(context, inject)
        .filter(({ roleIds }) => !roleIds.some((id) => deliveredRoles.has(id)))
        .map(({ action }) => action);
      const release: Release = {
        id: `release-${randomUUID()}`,
        runId,
        approvalId: approval.id,
        injectId: inject.id,
        injectRevisionId: inject.revisionId,
        title: inject.title,
        body: inject.body,
        releasedAt: new Date().toISOString(),
        recipientIds: [...recipients],
        ...(unassessedActions.length ? { unassessedActions } : {}),
        ...(inject.roleBodies
          ? { deliveries: roleDeliveries(inject, recipients, context.members) }
          : {}),
      };
      this.store.exercises.saveRelease(release);
      this.store.exercises.event(run, 'inject-released', actor.id, release.id);
      return release;
    });
  }
}
