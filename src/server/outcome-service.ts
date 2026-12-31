import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { Static, TSchema } from '@sinclair/typebox';
import type { Actor } from '../contracts/profile.js';
import type { Release, StateRequest, Track } from '../contracts/exercise.js';
import {
  TeamResponseSchema,
  DispositionSchema,
  ClosureSchema,
  CompletionSchema,
  type TeamResponse,
  type ResponseView,
  type Disposition,
  type Closure,
  type Completion,
  type ResponseRequest,
  type DispositionRequest,
  type ClosureRequest,
  type ReviewAndCloseRequest,
  type CompletionRequest,
  type AcknowledgeRequest,
  type OutcomeReview,
  type TeamOutcomes,
} from '../contracts/outcomes.js';
import type { Store } from './storage.js';
import type { ExerciseService } from './exercise-service.js';
import { AppError } from './errors.js';
import { fingerprint } from './integrity.js';
import { readStored } from './validation.js';

type Context = ReturnType<ExerciseService['context']>;
function conflict(message: string): never {
  throw new AppError(409, 'OUTCOME_CONFLICT', message);
}
function responseView(value: TeamResponse | undefined): ResponseView | null {
  if (!value) return null;
  return {
    id: value.id,
    runId: value.runId,
    releaseId: value.releaseId,
    teamId: value.teamId,
    actorId: value.actorId,
    recordedAt: value.recordedAt,
    runRevision: value.runRevision,
    revision: value.revision,
    actions: value.actions,
    rationale: value.rationale,
    informationRequests: value.informationRequests,
  };
}

export class OutcomeService {
  constructor(
    private readonly store: Store,
    private readonly exercises: ExerciseService,
  ) {}

  private context(actor: Actor, track: Track, runId: string, facilitator: boolean): Context {
    const context = this.exercises.context(actor, track, runId, facilitator);
    if (track !== 'technical') conflict('You cannot record team responses in this exercise track.');
    if (context.definition.kind === 'development-skeleton')
      conflict('This example is not open for play.');
    return context;
  }

  // An information-only follow-up is acknowledged by the facilitator instead of answered.
  private informationOnly(context: Context, injectId: string): boolean {
    return (
      context.definition.injects.find((inject) => inject.id === injectId)?.followUpOf?.response ===
      'information-only'
    );
  }

  private checkTeamHistory(
    context: Context,
    release: Release,
    responses: TeamResponse[],
    closure: Closure | null,
    review: Disposition | undefined,
  ) {
    const approval = this.exercises.participantApproval(context, release);
    // The release immediately follows approval. Any assigned participant can
    // then record the shared reply, even without a role message of their own.
    let after = approval.runRevision + 1;
    if (responses.length && this.informationOnly(context, release.injectId))
      conflict('An update for information only cannot have a team response.');
    for (const [index, reply] of responses.entries()) {
      if (
        reply.releaseId !== release.id ||
        reply.runId !== context.run.id ||
        reply.teamId !== context.run.id ||
        reply.assignmentHash !== context.assignmentHash ||
        reply.revision !== index + 1 ||
        reply.runRevision <= after ||
        reply.runRevision > context.run.revision ||
        !context.members.some((m) => m.actorId === reply.actorId && m.kind === 'participant')
      )
        conflict('The saved team responses do not match this exercise.');
      after = reply.runRevision;
    }
    if (
      closure &&
      (!review ||
        closure.runId !== context.run.id ||
        review.runId !== context.run.id ||
        !context.members.some((m) => m.actorId === closure.actorId && m.kind === 'facilitator') ||
        !context.members.some((m) => m.actorId === review.actorId && m.kind === 'facilitator') ||
        closure.dispositionId !== review.id ||
        review.decision !== 'reviewed' ||
        review.responseId !== (responses.at(-1)?.id ?? null) ||
        review.runRevision <= after ||
        closure.runRevision <= review.runRevision ||
        closure.runRevision > context.run.revision)
    )
      conflict('The saved review does not match the final team response.');
  }

  private positions(context: Context) {
    const runId = context.run.id;
    return this.store.exercises.releases(runId).map((release, index, releases) => {
      const responses = this.store.outcomes.responses(release.id);
      const closure = this.store.outcomes.closure(release.id);
      const dispositions = this.store.outcomes.dispositions(release.id);
      if (
        context.member.kind === 'participant' &&
        context.definition.kind === 'generated-five-inject'
      ) {
        if (!closure && (index < releases.length - 1 || context.run.state === 'completed'))
          conflict('An earlier update is missing its closing review.');
        this.checkTeamHistory(context, release, responses, closure, dispositions.at(-1));
      }
      const inject = context.definition.injects.find((item) => item.id === release.injectId);
      return {
        releaseId: release.id,
        position: index + 1,
        injectPosition: inject?.position ?? index + 1,
        followUp: !!inject?.followUpOf,
        responses,
        response: responseView(responses.at(-1)),
        responseExpected: !this.informationOnly(context, release.injectId),
        dispositions,
        closure,
        closed: !!closure,
      };
    });
  }

  review(actor: Actor, track: Track, runId: string): OutcomeReview {
    const context = this.context(actor, track, runId, true);
    const { run } = context;
    const positions = this.positions(context);
    return {
      run,
      positions,
      completion: this.store.outcomes.completion(runId),
      canComplete:
        run.state === 'active' &&
        positions.length > 0 &&
        this.exercises.sequence(context).exhausted &&
        positions.every((item) => item.closed),
    };
  }

  team(actor: Actor, track: Track, runId: string): TeamOutcomes {
    const context = this.context(actor, track, runId, false);
    const { run, member } = context;
    if (member.kind !== 'participant')
      throw new AppError(403, 'FORBIDDEN', 'Participant access required.');
    // Team discussion is shared; inject bodies and facilitator observations are not.
    return {
      run,
      positions: this.positions(context).map(
        ({
          releaseId,
          position,
          injectPosition,
          followUp,
          response,
          responseExpected,
          closed,
        }) => ({
          releaseId,
          position,
          injectPosition,
          followUp,
          response,
          responseExpected,
          closed,
        }),
      ),
    };
  }

  private execute<T extends TSchema>(
    actor: Actor,
    track: Track,
    runId: string,
    operation: string,
    input: StateRequest,
    schema: T,
    participant: boolean,
    apply: (context: Context) => Static<T>,
  ): Static<T> {
    return this.store.transaction(() => {
      const context = this.context(actor, track, runId, !participant);
      if (participant && context.member.kind !== 'participant')
        throw new AppError(
          403,
          'FORBIDDEN',
          'Only assigned participants may submit the team response.',
        );
      const hash = fingerprint({ operation, actorId: actor.id, input });
      const previous = this.store.exercises.command(runId, input.idempotencyKey);
      if (previous) {
        if (previous.hash !== hash)
          conflict('This request key was already used for different content.');
        if (participant && context.definition.kind === 'generated-five-inject') {
          const receipt = readStored(TeamResponseSchema, previous.result);
          const saved = this.responsePosition(context, receipt.releaseId).responses[
            receipt.revision - 1
          ];
          if (
            receipt.actorId !== actor.id ||
            receipt.runRevision !== input.expectedRunRevision + 1 ||
            !isDeepStrictEqual(saved, receipt)
          )
            conflict('The saved response does not match this request.');
        }
        return readStored(schema, previous.result);
      }
      if (input.expectedRunRevision !== context.run.revision)
        conflict('The exercise has changed. Refresh and review before submitting again.');
      if (context.run.state !== 'active')
        conflict('Resume the exercise before recording responses or outcomes.');
      this.exercises.requirePreparation(context);
      const result = readStored(schema, apply(context));
      this.store.exercises.saveCommand(runId, input.idempotencyKey, hash, result);
      return result;
    });
  }

  // Returns whether the open release is an information-only follow-up.
  private openRelease(context: Context, releaseId: string): boolean {
    const release = this.store.exercises
      .releases(context.run.id)
      .find((item) => item.id === releaseId);
    if (!release)
      throw new AppError(404, 'NOT_FOUND', 'That update is not available in this exercise.');
    if (this.store.outcomes.closure(releaseId)) conflict('This update is already closed.');
    return this.informationOnly(context, release.injectId);
  }

  private stamp(context: Context, actor: Actor, kind: string) {
    const run = this.store.exercises.updateRun(context.run);
    return {
      id: `${kind}-${randomUUID()}`,
      runId: run.id,
      actorId: actor.id,
      recordedAt: new Date().toISOString(),
      runRevision: run.revision,
    };
  }

  private responsePosition(context: Context, releaseId: string) {
    const position = this.positions(context).find((item) => item.releaseId === releaseId);
    if (!position)
      throw new AppError(404, 'NOT_FOUND', 'That update is not available in this exercise.');
    return position;
  }

  respond(actor: Actor, track: Track, runId: string, input: ResponseRequest): TeamResponse {
    return this.execute(
      actor,
      track,
      runId,
      'response',
      input,
      TeamResponseSchema,
      true,
      (context) => {
        const position = this.responsePosition(context, input.releaseId);
        if (position.closed) conflict('This update is already closed.');
        if (!position.responseExpected)
          conflict('This follow-up is for information only; it takes no team response.');
        const previous = position.responses.at(-1);
        if ((previous?.id ?? null) !== input.previousResponseId)
          conflict('Review the latest team response before revising it.');
        const value: TeamResponse = {
          ...this.stamp(context, actor, 'response'),
          releaseId: input.releaseId,
          teamId: runId,
          revision: (previous?.revision ?? 0) + 1,
          assignmentHash: context.assignmentHash,
          actions: input.actions,
          rationale: input.rationale,
          informationRequests: input.informationRequests,
        };
        this.store.outcomes.saveResponse(value);
        this.store.exercises.event(
          { ...context.run, revision: value.runRevision },
          'response-recorded',
          actor.id,
          value.id,
        );
        return value;
      },
    );
  }

  disposition(actor: Actor, track: Track, runId: string, input: DispositionRequest): Disposition {
    return this.execute(
      actor,
      track,
      runId,
      'disposition',
      input,
      DispositionSchema,
      false,
      (context) => {
        if (this.openRelease(context, input.releaseId))
          conflict('Acknowledge an information-only follow-up; it has no response to review.');
        const response = this.store.outcomes.responses(input.releaseId).at(-1);
        if ((response?.id ?? null) !== input.responseId)
          conflict('Review the latest saved team response.');
        if (!response && !input.unresolvedGaps.trim())
          conflict('If the team did not answer, record what remains open.');
        const value: Disposition = {
          ...this.stamp(context, actor, 'disposition'),
          releaseId: input.releaseId,
          responseId: input.responseId,
          decision: input.decision,
          observations: input.observations,
          unresolvedGaps: input.unresolvedGaps,
        };
        this.store.outcomes.saveDisposition(value);
        this.store.exercises.event(
          { ...context.run, revision: value.runRevision },
          'disposition-recorded',
          actor.id,
          value.id,
        );
        return value;
      },
    );
  }

  close(actor: Actor, track: Track, runId: string, input: ClosureRequest): Closure {
    return this.execute(actor, track, runId, 'close', input, ClosureSchema, false, (context) => {
      if (this.openRelease(context, input.releaseId))
        conflict('Acknowledge an information-only follow-up to close it.');
      const disposition = this.store.outcomes.dispositions(input.releaseId).at(-1);
      const response = this.store.outcomes.responses(input.releaseId).at(-1);
      if (
        !disposition ||
        disposition.id !== input.dispositionId ||
        disposition.responseId !== (response?.id ?? null) ||
        disposition.decision !== 'reviewed'
      )
        conflict(
          'Before you close this update, mark the latest team response as reviewed. If the team did not answer, review what remains open.',
        );
      const value: Closure = {
        ...this.stamp(context, actor, 'closure'),
        releaseId: input.releaseId,
        dispositionId: input.dispositionId,
        rationale: input.rationale,
      };
      this.store.outcomes.saveClosure(value);
      this.store.exercises.event(
        { ...context.run, revision: value.runRevision },
        'position-closed',
        actor.id,
        value.id,
      );
      return value;
    });
  }

  // A combined action still has two separate, ordered records. Both writes and the
  // retry receipt share execute's transaction; neither changes the next update.
  private recordAndClose(
    context: Context,
    actor: Actor,
    fields: Pick<Disposition, 'releaseId' | 'responseId' | 'observations' | 'unresolvedGaps'>,
    rationale: string,
  ): Closure {
    const disposition: Disposition = {
      ...this.stamp(context, actor, 'disposition'),
      ...fields,
      decision: 'reviewed',
    };
    this.store.outcomes.saveDisposition(disposition);
    const noted = { ...context.run, revision: disposition.runRevision };
    this.store.exercises.event(noted, 'disposition-recorded', actor.id, disposition.id);
    const value: Closure = {
      ...this.stamp({ ...context, run: noted }, actor, 'closure'),
      releaseId: disposition.releaseId,
      dispositionId: disposition.id,
      rationale,
    };
    this.store.outcomes.saveClosure(value);
    this.store.exercises.event(
      { ...noted, revision: value.runRevision },
      'position-closed',
      actor.id,
      value.id,
    );
    return value;
  }

  reviewAndClose(actor: Actor, track: Track, runId: string, input: ReviewAndCloseRequest): Closure {
    return this.execute(
      actor,
      track,
      runId,
      'review-and-close',
      input,
      ClosureSchema,
      false,
      (context) => {
        if (context.definition.kind !== 'generated-five-inject')
          conflict('Review and close this update in separate steps.');
        if (this.openRelease(context, input.releaseId))
          conflict('Acknowledge an information-only follow-up; it has no response to review.');
        const response = this.store.outcomes.responses(input.releaseId).at(-1);
        if (!response || response.id !== input.responseId)
          conflict('Review the latest saved team response.');
        return this.recordAndClose(
          context,
          actor,
          {
            releaseId: input.releaseId,
            responseId: response.id,
            observations: input.note,
            unresolvedGaps: input.unresolvedGaps,
          },
          input.note,
        );
      },
    );
  }

  // One facilitator step for an information-only follow-up: it records that the follow-up was
  // delivered and noted, then closes it. No team response exists, and none is implied missing.
  acknowledge(actor: Actor, track: Track, runId: string, input: AcknowledgeRequest): Closure {
    return this.execute(
      actor,
      track,
      runId,
      'acknowledge',
      input,
      ClosureSchema,
      false,
      (context) => {
        if (!this.openRelease(context, input.releaseId))
          conflict('Only an information-only follow-up is closed by acknowledgement.');
        return this.recordAndClose(
          context,
          actor,
          {
            releaseId: input.releaseId,
            responseId: null,
            observations: input.note,
            unresolvedGaps: '',
          },
          'Information-only follow-up acknowledged; no team response was required.',
        );
      },
    );
  }

  complete(actor: Actor, track: Track, runId: string, input: CompletionRequest): Completion {
    return this.execute(
      actor,
      track,
      runId,
      'complete',
      input,
      CompletionSchema,
      false,
      (context) => {
        const positions = this.positions(context);
        if (
          !positions.length ||
          !this.exercises.sequence(context).exhausted ||
          positions.some((p) => !p.closure)
        )
          conflict('Send and close each required update before you finish the exercise.');
        const run = this.store.exercises.updateRun(context.run, 'completed');
        const value: Completion = {
          id: `completion-${randomUUID()}`,
          runId,
          actorId: actor.id,
          recordedAt: new Date().toISOString(),
          runRevision: run.revision,
          closureIds: positions.map((p) => p.closure!.id),
          rationale: input.rationale,
        };
        this.store.outcomes.saveCompletion(value);
        this.store.exercises.event(run, 'run-completed', actor.id, value.id);
        return value;
      },
    );
  }
}
