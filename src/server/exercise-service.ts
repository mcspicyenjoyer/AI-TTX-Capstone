import { randomUUID } from 'node:crypto';
import type { TSchema, Static } from '@sinclair/typebox';
import type { Actor } from '../contracts/profile.js';
import {
  ApprovalSchema,
  FollowUpSelectionSchema,
  ReleaseSchema,
  RunSchema,
  Step0CheckSchema,
  type Step0Check,
  type Step0Request,
  type ApproveRequest,
  type Approval,
  type BriefingView,
  type FollowUpSelection,
  type FollowUpSelectRequest,
  type Inbox,
  type Inject,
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
import { fingerprint } from './integrity.js';
import { readStored } from './validation.js';

function conflict(message: string): never {
  throw new AppError(409, 'RUN_CONFLICT', message);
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
      !this.store.generation.isFrozen(definition.id, hash)
    )
      conflict('The generated package has not been approved and frozen.');
    const members = this.store.exercises.members(runId);
    checkRunBinding(run, definition, members);
    return { run, definition, hash, members, member, assignmentHash: fingerprint(members) };
  }

  list(actor: Actor, track: Track): RunList {
    return this.store.exercises.listRunIds(actor.id, track).map((id) => {
      const { run, definition } = this.context(actor, track, id, false);
      return { id, track, title: definition.title, state: run.state, kind: definition.kind };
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
      conflict('This development fixture has no approved playable content.');
    if (!this.profileConfirmed(context))
      conflict('Confirm the bound profile revision before exercise play.');
  }

  requirePreparation(context: ReturnType<ExerciseService['context']>): void {
    this.requirePlayable(context);
    this.requireStep0(context);
    const preparation = this.store.exercises.preparation(context.run.id);
    if (
      !preparation ||
      preparation.packageHash !== context.hash ||
      preparation.assignmentHash !== context.assignmentHash ||
      preparation.briefingRevisionId !== context.definition.briefing.revisionId
    )
      conflict('The starting arrangements have changed or have not been confirmed.');
  }

  private currentStep0(context: ReturnType<ExerciseService['context']>): Step0Check | null {
    const check = this.store.exercises.step0Checks(context.run.id).at(-1);
    return check?.packageHash === context.hash &&
      check.assignmentHash === context.assignmentHash &&
      context.definition.roles.every((role) =>
        context.members.some(
          (member) =>
            member.kind === 'participant' &&
            member.roleId === role.id &&
            check.respondentIds.includes(member.actorId),
        ),
      )
      ? check
      : null;
  }

  private requireStep0(context: ReturnType<ExerciseService['context']>): void {
    if (context.run.track !== 'technical') return;
    if (this.currentStep0(context)?.decision !== 'ready')
      conflict('Record the team contact-route evidence and a current Ready decision before play.');
  }

  recordStep0(actor: Actor, track: Track, runId: string, request: Step0Request): Step0Check {
    const input = { ...request, respondentIds: [...request.respondentIds].sort() };
    return this.execute(actor, track, runId, 'step0', input, Step0CheckSchema, (context) => {
      if (track !== 'technical')
        conflict('The technical contact-route check does not apply to this track.');
      this.requirePlayable(context);
      if (!['draft', 'paused'].includes(context.run.state))
        conflict('Pause the exercise before recording a new Step 0 decision.');
      if (input.packageHash !== context.hash || input.assignmentHash !== context.assignmentHash)
        conflict('The package or assignments have changed. Review them again.');
      const respondents = context.members.filter((member) =>
        input.respondentIds.includes(member.actorId),
      );
      const requiredRoles = context.definition.roles.map((role) => role.id);
      if (
        respondents.length !== input.respondentIds.length ||
        respondents.some((member) => member.kind !== 'participant') ||
        requiredRoles.some((role) => !respondents.some((member) => member.roleId === role))
      )
        throw new AppError(
          400,
          'INVALID_RESPONDENTS',
          'Record respondents representing every participant role in the package.',
        );
      const run = this.store.exercises.updateRun(context.run);
      const check: Step0Check = {
        id: `step0-${randomUUID()}`,
        runId,
        runRevision: run.revision,
        actorId: actor.id,
        recordedAt: new Date().toISOString(),
        packageHash: context.hash,
        assignmentHash: context.assignmentHash,
        respondentIds: input.respondentIds,
        firstContact: input.firstContact,
        contactRoute: input.contactRoute,
        fallback: input.fallback,
        decision: input.decision,
        rationale: input.rationale,
      };
      this.store.exercises.saveStep0(check);
      this.store.exercises.event(run, 'step0-recorded', actor.id, check.id);
      return check;
    });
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

  // Only an interpretation the facilitator has reviewed counts, and only for the closed
  // inject's current response under this exact package. An unreviewed AI proposal is ignored.
  private recommendation(
    context: ReturnType<ExerciseService['context']>,
    parentReleaseId: string,
  ): NonNullable<Review['followUpChoice']>['recommendation'] {
    const responseId = this.store.outcomes.responses(parentReleaseId).at(-1)?.id;
    const reviewed = this.store.interpretations
      .list(context.run.id)
      .filter(
        (record) =>
          record.purpose === 'run' &&
          record.releaseId === parentReleaseId &&
          record.responseId === responseId &&
          record.packageHash === context.hash &&
          !!record.review?.output,
      )
      .sort((a, b) => a.review!.recordedAt.localeCompare(b.review!.recordedAt))
      .at(-1);
    return reviewed
      ? {
          interpretationId: reviewed.id,
          interpretationRevision: reviewed.revision,
          recommendedInjectId: reviewed.review!.output!.recommendedFollowUpId,
        }
      : null;
  }

  review(actor: Actor, track: Track, runId: string): Review {
    const context = this.context(actor, track, runId, true);
    const releases = this.store.exercises.releases(runId);
    const { next, choice } = this.sequence(context, releases);
    const approval = this.store.exercises.latestApproval(runId);
    return {
      run: context.run,
      package: context.definition,
      packageHash: context.hash,
      assignmentHash: context.assignmentHash,
      members: context.members,
      profileConfirmed: this.profileConfirmed(context),
      preparation: this.store.exercises.preparation(runId),
      step0Checks: this.store.exercises.step0Checks(runId),
      step0Ready: track !== 'technical' || this.currentStep0(context)?.decision === 'ready',
      approval:
        approval?.runRevision === context.run.revision &&
        approval.packageHash === context.hash &&
        approval.assignmentHash === context.assignmentHash &&
        context.run.state === 'active'
          ? approval
          : null,
      nextInject: next ? { id: next.id, contentHash: fingerprint(next) } : null,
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
    const step0Status =
      track === 'technical' ? (this.currentStep0(context)?.decision ?? 'pending') : 'not-required';
    const ready = step0Status === 'ready' || step0Status === 'not-required';
    return {
      runId,
      track,
      state: run.state,
      step0Status,
      revisionId: definition.briefing.revisionId,
      common: ready
        ? definition.briefing.common
        : 'Before the exercise, discuss your first incident contact, how you would find or use the contact route, and your fallback with the facilitator. State any uncertainty. All actions are simulated; do not contact real people or change systems.',
      references:
        ready || definition.kind === 'generated-five-inject'
          ? definition.briefing.references
          : [
              'You may consult the synthetic reference material supplied by the facilitator; this is not a memory test.',
            ],
      role: ready
        ? role
        : {
            id: role.id,
            name: role.name,
            briefing:
              'Bring your role-specific contact and escalation references to the discussion. Identify missing or unclear arrangements rather than guessing.',
          },
    };
  }

  inbox(actor: Actor, track: Track, runId: string): Inbox {
    const { member } = this.context(actor, track, runId, false);
    if (member.kind !== 'participant')
      throw new AppError(403, 'FORBIDDEN', 'This account has no participant inbox.');
    return this.store.exercises.releases(runId, actor.id).map((release) => ({
      id: release.id,
      runId,
      injectId: release.injectId,
      injectRevisionId: release.injectRevisionId,
      title: release.title,
      body: release.deliveries
        ? (release.deliveries.find((delivery) => delivery.actorId === actor.id)?.body ?? '')
        : release.body,
      releasedAt: release.releasedAt,
      ...(release.deliveries?.find((delivery) => delivery.actorId === actor.id)?.images
        ? {
            images: release.deliveries.find((delivery) => delivery.actorId === actor.id)!.images,
          }
        : {}),
    }));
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
      this.requireStep0(context);
      if (context.run.state !== 'draft') conflict('Only a draft exercise can be started.');
      if (context.hash !== input.packageHash || context.assignmentHash !== input.assignmentHash)
        conflict('The package or assignments have changed. Review the briefing again.');
      if (!input.acknowledgeBriefing || !input.acknowledgeGaps || !input.acknowledgeSimulation)
        conflict('Confirm the briefing, gap dispositions and simulation boundary.');
      if (
        context.definition.briefing.gaps.some((gap) => gap.disposition === 'hold') ||
        context.definition.roles.some(
          (role) => !context.members.some((member) => member.roleId === role.id),
        )
      )
        conflict('Resolve the preparation hold or missing role assignments before starting.');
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
        if (outstanding) conflict('Close the released position before choosing its follow-up.');
        if (
          !choice ||
          input.packageHash !== context.hash ||
          input.parentReleaseId !== choice.parentReleaseId ||
          !choice.optionIds.includes(input.injectId)
        )
          conflict('That is not an approved follow-up for the inject awaiting a choice.');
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
      if (outstanding) conflict('Close the released position before approving the next inject.');
      if (choice && !inject)
        conflict('Choose the follow-up for the closed inject before approving the next inject.');
      if (
        !inject ||
        input.injectId !== inject.id ||
        input.injectRevisionId !== inject.revisionId ||
        input.contentHash !== fingerprint(inject) ||
        input.packageHash !== context.hash
      )
        conflict('The selected inject is stale, already released or not next in this package.');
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
          'Choose only assigned recipients for this inject.',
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
      if (outstanding) conflict('Close the released position before releasing the next inject.');
      if (choice && !inject)
        conflict('Choose the follow-up for the closed inject before releasing the next inject.');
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
        conflict('A current approval for the exact next inject and recipients is required.');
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
        conflict('The approved recipients are no longer eligible.');
      const run = this.store.exercises.updateRun(context.run);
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
        ...(inject.roleBodies
          ? {
              deliveries: recipients.map((actorId) => ({
                actorId,
                body: inject.roleBodies!.find(
                  (body) =>
                    body.roleId ===
                    context.members.find((member) => member.actorId === actorId)!.roleId,
                )!.body,
                ...(inject.images
                  ? {
                      images: inject.images
                        .filter((image) =>
                          image.recipientRoleIds.includes(
                            context.members.find((member) => member.actorId === actorId)!.roleId!,
                          ),
                        )
                        .map(({ id, sha256, mimeType, width, height, byteLength, title }) => ({
                          id,
                          sha256,
                          mimeType,
                          width,
                          height,
                          byteLength,
                          title,
                        })),
                    }
                  : {}),
              })),
            }
          : {}),
      };
      this.store.exercises.saveRelease(release);
      this.store.exercises.event(run, 'inject-released', actor.id, release.id);
      return release;
    });
  }
}
