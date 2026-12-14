import type { Actor } from '../contracts/profile.js';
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

// Reviews, reports and follow-up choices must agree on which questions actually reached the team.
export function interpretationSource(
  store: Store,
  exercises: ExerciseService,
  actor: Actor,
  runId: string,
  releaseId: string,
) {
  const context = exercises.context(actor, 'technical', runId, true);
  if (context.definition.kind !== 'generated-five-inject')
    conflict('Interpretation requires a frozen generated package.');
  const release = store.exercises.releases(runId).find((item) => item.id === releaseId);
  const response = store.outcomes.responses(releaseId).at(-1);
  const inject = context.definition.injects.find((item) => item.id === release?.injectId);
  if (!release || !response || !inject?.expectedActions || !inject.evaluationCriteria)
    conflict('A released position and recorded team response are required.');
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
  if (!eligible.length)
    conflict(
      'No assessment questions reached these recipients. Record the discussion without an assessment.',
    );
  const followUps = context.definition.injects.flatMap((item) =>
    item.followUpOf?.injectId === inject.id
      ? [{ id: item.id, option: item.followUpOf.option, trigger: item.followUpOf.trigger }]
      : [],
  );
  const input = readStored(InterpretationInputSchema, {
    releasedRoleBodies,
    expectedActions: eligible.map(({ key, action }) => ({ key, text: action })),
    evaluationCriteria: inject.evaluationCriteria.filter((_, index) =>
      eligible.some(({ criterionIndex }) => criterionIndex === index),
    ),
    response: {
      actions: response.actions,
      rationale: response.rationale,
      informationRequests: response.informationRequests,
    },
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
    }),
  };
}

export function interpretationStale(
  store: Store,
  exercises: ExerciseService,
  record: InterpretationRecord,
): boolean {
  try {
    const source = interpretationSource(
      store,
      exercises,
      store.actor(record.ownerId)!,
      record.runId,
      record.releaseId,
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
