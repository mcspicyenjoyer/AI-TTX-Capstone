import {
  PackageSchema,
  type ExercisePackage,
  type Member,
  type Run,
} from '../contracts/exercise.js';
import { readStored } from './validation.js';

export function readPackage(value: unknown): ExercisePackage {
  const definition = readStored(PackageSchema, value);
  const roles = new Set(definition.roles.map((role) => role.id));
  const injects = new Set(definition.injects.map((inject) => inject.id));
  const gaps = new Set(definition.briefing.gaps.map((gap) => gap.id));
  if (
    roles.size !== definition.roles.length ||
    injects.size !== definition.injects.length ||
    gaps.size !== definition.briefing.gaps.length
  )
    throw new Error('Duplicate exercise reference.');
  if (definition.injects.some((inject) => inject.recipientRoleIds.some((role) => !roles.has(role))))
    throw new Error('Unknown recipient role.');
  for (const inject of definition.injects) {
    if (
      inject.images &&
      (new Set(inject.images.map((image) => image.id)).size !== inject.images.length ||
        inject.images.some((image) =>
          image.recipientRoleIds.some((role) => !inject.recipientRoleIds.includes(role)),
        ))
    )
      throw new Error('Image recipients must belong to the inject.');
    if (
      inject.roleBodies &&
      (new Set(inject.roleBodies.map((body) => body.roleId)).size !== inject.roleBodies.length ||
        inject.roleBodies.length !== inject.recipientRoleIds.length ||
        inject.roleBodies.some((body) => !inject.recipientRoleIds.includes(body.roleId)))
    )
      throw new Error('Role-specific bodies must match the exact recipient roles.');
  }
  // Follow-ups hang off main injects only, and a main inject has either none or exactly an
  // 'a' and a 'b' option.
  const mains = definition.injects.filter((inject) => !inject.followUpOf);
  const followUps = definition.injects.filter((inject) => inject.followUpOf);
  if (followUps.some((item) => !mains.some((main) => main.id === item.followUpOf!.injectId)))
    throw new Error('A follow-up must belong to a main inject in this package.');
  for (const main of mains) {
    const options = followUps
      .filter((item) => item.followUpOf!.injectId === main.id)
      .map((item) => item.followUpOf!.option)
      .sort();
    if (options.length && options.join() !== 'a,b')
      throw new Error('An inject with follow-ups needs exactly options a and b.');
  }
  // With no response to assess, an information-only follow-up carries no assessment content.
  if (
    followUps.some(
      (item) =>
        item.followUpOf!.response === 'information-only' &&
        (item.expectedActions || item.evaluationCriteria || item.decisionPoint),
    )
  )
    throw new Error('An information-only follow-up cannot carry actions, criteria or a decision.');
  if (
    definition.kind === 'generated-five-inject' &&
    (mains.length !== 5 ||
      definition.roles.length !== 3 ||
      !definition.objectives ||
      !definition.scenario ||
      !definition.sourceReviewHash ||
      !definition.facilitatorSupplierIds ||
      mains.some((inject, index) => inject.position !== index + 1) ||
      // Generated follow-ups belong to decision injects and share their parent's position.
      followUps.some((item) => {
        const parent = mains.find((main) => main.id === item.followUpOf!.injectId)!;
        return !parent.decisionPoint || item.position !== parent.position;
      }) ||
      (followUps.length > 0 &&
        mains.some(
          (main) =>
            !!main.decisionPoint &&
            !followUps.some((item) => item.followUpOf!.injectId === main.id),
        )) ||
      definition.injects.some(
        (inject) =>
          !inject.roleBodies ||
          inject.roleBodies.length !== 3 ||
          (inject.followUpOf?.response !== 'information-only' &&
            (!inject.expectedActions || !inject.evaluationCriteria)) ||
          !inject.groundingClaimIds,
      ))
  )
    throw new Error('Generated package content is incomplete.');
  if ((definition.kind === 'development-skeleton') !== (definition.injects.length === 0))
    throw new Error(
      'A skeleton cannot contain playable injects; an engineering fixture needs content.',
    );
  return definition;
}

export function checkRunBinding(run: Run, definition: ExercisePackage, members: Member[]): void {
  if (
    run.track !== definition.track ||
    run.packageId !== definition.id ||
    run.packageRevisionId !== definition.revisionId
  )
    throw new Error('Run and package binding mismatch.');
  const roles = new Set(definition.roles.map((role) => role.id));
  if (
    new Set(members.map((member) => member.actorId)).size !== members.length ||
    !members.some((member) => member.kind === 'facilitator') ||
    members.some((member) =>
      member.kind === 'participant'
        ? !member.roleId || !roles.has(member.roleId)
        : member.roleId !== null,
    )
  )
    throw new Error('Invalid exercise membership.');
}
