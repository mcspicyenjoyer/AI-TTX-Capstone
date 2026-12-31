import type { Actor } from '../contracts/profile.js';
import type { Inject, Release } from '../contracts/exercise.js';
import type { TeamResponse } from '../contracts/outcomes.js';
import {
  InterpretationInputSchema,
  type InterpretationInput,
  type InterpretationRecord,
} from '../contracts/interpretation.js';
import type { Store } from './storage.js';
import type { ExerciseService } from './exercise-service.js';
import { AppError } from './errors.js';
import { fingerprint } from './integrity.js';
import { readStored } from './validation.js';

function conflict(message: string): never {
  throw new AppError(409, 'INTERPRETATION_CONFLICT', message);
}

type Context = ReturnType<ExerciseService['context']>;
function sharedReply({ actions, rationale, informationRequests }: TeamResponse) {
  return { actions, rationale, informationRequests };
}

// Reviews, reports and follow-up choices must agree on which questions actually reached the team.
function askedQuestions(
  exercises: ExerciseService,
  context: Context,
  release: Release,
  inject: Inject,
) {
  const releasedRoleBodies: InterpretationInput['releasedRoleBodies'] = [];
  for (const delivery of release.deliveries ?? []) {
    const member = context.members.find((item) => item.actorId === delivery.actorId);
    if (!member?.roleId || !release.recipientIds.includes(delivery.actorId))
      conflict('Released role evidence is inconsistent.');
    if (inject.roleBodies?.find((body) => body.roleId === member.roleId)?.body !== delivery.body)
      conflict('The delivered questions differ from the approved update.');
    const previous = releasedRoleBodies.find((item) => item.roleId === member.roleId);
    if (previous && previous.body !== delivery.body) conflict('Released role bodies disagree.');
    if (!previous) releasedRoleBodies.push({ roleId: member.roleId, body: delivery.body });
  }
  const eligible = exercises
    .assessment(context, inject)
    .filter(({ roleIds }) =>
      releasedRoleBodies.some(({ roleId }) => roleIds.some((id) => id === roleId)),
    );
  return { releasedRoleBodies, eligible };
}

function approvedUpdate(store: Store, context: Context, release: Release) {
  const inject = context.definition.injects.find((item) => item.id === release.injectId);
  const approval = store.exercises.approval(release.approvalId);
  const recipients = fingerprint(release.recipientIds);
  if (
    !inject?.position ||
    inject.position > 5 ||
    !approval ||
    release.runId !== context.run.id ||
    approval.runId !== context.run.id ||
    approval.packageHash !== context.hash ||
    approval.assignmentHash !== context.assignmentHash ||
    approval.packageRevisionId !== context.definition.revisionId ||
    approval.injectId !== inject.id ||
    approval.injectRevisionId !== inject.revisionId ||
    release.injectRevisionId !== inject.revisionId ||
    approval.contentHash !== fingerprint(inject) ||
    fingerprint(approval.recipientIds) !== recipients ||
    fingerprint(release.deliveries?.map((item) => item.actorId) ?? []) !== recipients
  )
    conflict('The saved updates do not match the approved exercise.');
  return { inject, update: inject.position, approval };
}

// Check the released prefix only. Keep the links used to identify a final answer
// in the local source hash, never in the text sent to the AI helper.
function decisionHistory(
  store: Store,
  exercises: ExerciseService,
  context: Context,
  prefix: Release[],
  currentResponse: TeamResponse,
) {
  const decisions: NonNullable<InterpretationInput['previousDecisions']> = [];
  const links: string[] = [];
  const runId = context.run.id;
  const selections = store.exercises.followUpSelections(runId);
  let main = 0;
  let parent: Release | undefined;
  let closedAt = 0;
  for (const release of prefix) {
    const { inject, update, approval } = approvedUpdate(store, context, release);
    if (approval.runRevision <= closedAt) conflict('The saved updates are out of order.');
    // One numbered update can have only one delivered follow-up.
    if (inject.followUpOf) {
      const selected = selections.findLast(
        (item) => item.parentReleaseId === parent?.id && item.packageHash === context.hash,
      );
      if (
        main !== update ||
        parent?.injectId !== inject.followUpOf.injectId ||
        selected?.injectId !== inject.id ||
        selected.runRevision <= closedAt ||
        selected.runRevision >= approval.runRevision
      )
        conflict('The saved follow-up does not match the one the facilitator chose.');
      parent = undefined;
    } else {
      if (update !== ++main) conflict('The saved updates are out of order.');
      parent = release;
    }
    const current = release === prefix.at(-1);
    const reply = current ? currentResponse : store.outcomes.responses(release.id).at(-1);
    if (
      reply &&
      (reply.runId !== runId ||
        reply.teamId !== runId ||
        reply.assignmentHash !== context.assignmentHash ||
        reply.runRevision <= approval.runRevision ||
        reply.runRevision > context.run.revision ||
        !context.members.some(
          (member) => member.actorId === reply.actorId && member.kind === 'participant',
        ))
    )
      conflict('The saved team response does not match this exercise.');
    if (current) break;
    const closure = store.outcomes.closure(release.id);
    const review = store.outcomes.dispositions(release.id).at(-1);
    if (
      !closure ||
      !review ||
      closure.runId !== runId ||
      review.runId !== runId ||
      closure.dispositionId !== review.id ||
      review.decision !== 'reviewed' ||
      review.responseId !== (reply?.id ?? null) ||
      closure.runRevision <= review.runRevision ||
      review.runRevision <= (reply?.runRevision ?? approval.runRevision)
    )
      conflict('Check the final team response for each earlier update.');
    closedAt = closure.runRevision;
    if (
      !reply ||
      inject.followUpOf?.response === 'information-only' ||
      !askedQuestions(exercises, context, release, inject).eligible.length
    )
      continue;
    decisions.push({
      update,
      followUp: !!inject.followUpOf,
      ...sharedReply(reply),
    });
    links.push(
      fingerprint({
        releaseId: release.id,
        approvalId: approval.id,
        reply,
        reviewId: review.id,
        closureId: closure.id,
      }),
    );
  }
  return { decisions, links };
}

export function interpretationSource(
  store: Store,
  exercises: ExerciseService,
  actor: Actor,
  runId: string,
  releaseId: string,
  includeHistory = false,
) {
  const context = exercises.context(actor, 'technical', runId, true);
  if (context.definition.kind !== 'generated-five-inject')
    conflict('Interpretation requires an exercise from a locked package.');
  const releases = store.exercises.releases(runId);
  const index = releases.findIndex((item) => item.id === releaseId);
  const release = releases[index];
  const response = release && store.outcomes.responses(releaseId).at(-1);
  const inject = context.definition.injects.find((item) => item.id === release?.injectId);
  if (!release || !response || !inject?.expectedActions || !inject.evaluationCriteria)
    conflict('A released update and recorded team response are required.');
  const { releasedRoleBodies, eligible } = askedQuestions(exercises, context, release, inject);
  if (!eligible.length)
    conflict(
      'No assessment questions reached these recipients. Record the discussion without an assessment.',
    );
  const followUps = context.definition.injects.flatMap((item) =>
    item.followUpOf?.injectId === inject.id
      ? [{ id: item.id, option: item.followUpOf.option, trigger: item.followUpOf.trigger }]
      : [],
  );
  const history = includeHistory
    ? decisionHistory(store, exercises, context, releases.slice(0, index + 1), response)
    : null;
  const input = readStored(InterpretationInputSchema, {
    releasedRoleBodies,
    expectedActions: eligible.map(({ key, action }) => ({ key, text: action })),
    evaluationCriteria: inject.evaluationCriteria.filter((_, index) =>
      eligible.some(({ criterionIndex }) => criterionIndex === index),
    ),
    response: sharedReply(response),
    ...(history ? { previousDecisions: history.decisions } : {}),
    // Do not infer a negative branch from silence on an undelivered decision.
    ...(followUps.length && eligible.some((item) => item.decision) ? { followUps } : {}),
  });
  return {
    context,
    response,
    input,
    sourceHash: fingerprint({
      release,
      response,
      input,
      packageHash: context.hash,
      assignmentHash: context.assignmentHash,
      ...(history ? { previousLinks: history.links } : {}),
    }),
  };
}

export function interpretationStale(
  store: Store,
  exercises: ExerciseService,
  record: InterpretationRecord,
): boolean {
  try {
    const withHistory = record.input.previousDecisions !== undefined;
    if (withHistory && (record.purpose !== 'run' || record.status === 'manual')) return true;
    const source = interpretationSource(
      store,
      exercises,
      store.actor(record.ownerId)!,
      record.runId,
      record.releaseId,
      withHistory,
    );
    return (
      source.response.id !== record.responseId ||
      source.sourceHash !== record.sourceHash ||
      source.context.hash !== record.packageHash ||
      (record.purpose === 'run' && fingerprint(source.input) !== record.inputHash)
    );
  } catch {
    return true;
  }
}
