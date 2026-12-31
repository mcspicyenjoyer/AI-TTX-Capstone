import {
  decisions,
  familyContent,
  followUpEvents,
  playerRoles,
  ransomwareFamilyId,
  type EvidenceSelection,
  type GeneratedPlan,
  type GeneratedFollowUp,
  type GeneratedPosition,
  type OpenTemplate,
  type PackageTarget,
  type StorylineArtefact,
} from '../contracts/generation.js';
import type { Profile } from '../contracts/profile.js';
import { AppError } from './errors.js';
import { generationWordingFor, validateGeneratedPlan } from './generation-content.js';
import { assessFamily, internalSupportLinks } from './threat-library.js';

export function message(
  kind: StorylineArtefact['kind'],
  sender: string,
  headline: string,
  body: string,
  recipientRoleIds: StorylineArtefact['recipientRoleIds'] = [...playerRoles],
): StorylineArtefact {
  return { kind, sender, headline, body, recipientRoleIds };
}

type Prompt = [EvidenceSelection, GeneratedPosition['expectedActions'][number]];
export function update(
  position: number,
  elapsedMinutes: number,
  decision: GeneratedPosition['decision'],
  facilitatorNotes: GeneratedPosition['facilitatorNotes'],
  prompts: [leadership: Prompt, operations: Prompt, it: Prompt],
  ...artefacts: StorylineArtefact[]
): GeneratedPosition {
  const messages = prompts.map(([evidence, question], index) => ({
    roleId: playerRoles[index]!,
    evidence: [evidence],
    questions: [question],
  }));
  const actions = messages.flatMap((entry) => entry.questions);
  return {
    position,
    elapsedMinutes,
    event: familyContent[ransomwareFamilyId].events[position - 1]!,
    decision,
    messages,
    expectedActions: actions,
    evaluationCriteria: [...actions],
    facilitatorNotes,
    artefacts,
  };
}

// Both options add pressure without assuming the team carried out its proposal.
// Only the facilitator chooses a branch. Neither message requires a fresh decision.
export function alternatives(
  parent: GeneratedPosition,
  evidence: EvidenceSelection,
  a: StorylineArtefact,
  b: StorylineArtefact,
): GeneratedFollowUp[] {
  return (['a', 'b'] as const).map((option) => ({
    parent: parent.position,
    option,
    event: followUpEvents[parent.decision!][option],
    response: 'information-only',
    elapsedMinutes: parent.elapsedMinutes + 5,
    messages: playerRoles.map((roleId) => ({ roleId, evidence: [evidence], questions: [] })),
    expectedActions: [],
    evaluationCriteria: [],
    facilitatorNotes: ['no-observed-action'],
    artefacts: [option === 'a' ? a : b],
  }));
}

// Only the selected dependency and direct support link are supplied as evidence.
// The story creates pressure without inventing a plan, backup, deadline or approver.
export function sharedFilesTemplate(profile: Profile, target: PackageTarget, input: OpenTemplate) {
  const { serviceId, systemId, leadershipId, operationsId, itId } = input;
  const family = assessFamily(profile, ransomwareFamilyId);
  const eligible = family.targets.some(
    (t) =>
      t.systemId === systemId &&
      t.serviceId === serviceId &&
      t.internalSupportRoleIds?.includes(itId),
  );
  const needsFiles = profile.environment?.claims.find(
    (c) =>
      c.subjectId === serviceId &&
      c.predicate === 'depends-on' &&
      c.objectId === systemId &&
      c.status === 'fact',
  );
  const supportsFiles = internalSupportLinks(profile, systemId, serviceId).find(
    (c) => c.objectId === itId,
  );
  if (!family.reviewed || !family.applicable || !eligible || !needsFiles || !supportsFiles)
    throw new AppError(
      400,
      'INVALID_TEMPLATE',
      'Choose a confirmed service, its shared file system and the internal role that supports it.',
    );
  const roles = [leadershipId, operationsId, itId];
  const known = new Set(
    profile.environment?.entities.filter((e) => e.kind === 'role').map((e) => e.id),
  );
  if (new Set(roles).size !== 3 || roles.some((id) => !known.has(id)))
    throw new AppError(400, 'INVALID_TEMPLATE', 'Choose three different roles from this profile.');

  const [lead, operations, it] = playerRoles;
  const dependency: EvidenceSelection = { claimId: needsFiles.id, status: needsFiles.status };
  const support: EvidenceSelection = { claimId: supportsFiles.id, status: supportsFiles.status };
  const opening = update(
    1,
    0,
    null,
    ['simulation-only', 'entry-point-unknown'],
    [
      [support, 'record-owner-and-review-time'],
      [dependency, 'establish-scope'],
      [support, 'preserve-evidence'],
    ],
    message(
      'helpdesk-ticket',
      'A member of staff',
      'Files will not open',
      'I was updating a record when the screen stopped responding. The file names look different now. I cannot open them.',
      [lead, it],
    ),
    message(
      'ransom-note',
      'Cobalt Ledger',
      'A message on the screen',
      'We have locked your files. Pay to get them back.',
    ),
  );
  const containment = update(
    2,
    15,
    'containment',
    ['authority-not-availability', 'no-observed-action'],
    [
      [support, 'obtain-isolation-authority'],
      [dependency, 'verify-contact-route'],
      [support, 'establish-scope'],
    ],
    message(
      'chat-message',
      'A colleague',
      'A second report',
      'Another colleague cannot open a shared file. We need to know which devices we can still use.',
      [lead, it],
    ),
  );
  const continuity = update(
    3,
    35,
    'minimum-continuity',
    ['targets-not-capabilities'],
    [
      [dependency, 'distinguish-target-and-estimate'],
      [dependency, 'select-minimum-working-set'],
      [support, 'check-dependencies'],
    ],
    message(
      'phone-call',
      'A colleague',
      'An urgent request',
      'Someone needs a decision today. I have an older copy of the details but cannot tell whether they have changed. When can I give an update?',
      [lead, operations],
    ),
  );
  const recovery = update(
    4,
    65,
    null,
    ['restore-evidence-unknown', 'targets-not-capabilities'],
    [
      [dependency, 'record-owner-and-review-time'],
      [dependency, 'assess-deadline'],
      [support, 'verify-recovery-source'],
    ],
    message(
      'chat-message',
      'Operations',
      'Recent changes',
      'Several records changed before the problem started. If we use an earlier copy, how will we know what is missing?',
      [lead, it],
    ),
  );
  const restart = update(
    5,
    100,
    'authorised-restoration',
    ['restoration-hold-valid', 'authority-not-availability'],
    [
      [dependency, 'obtain-restoration-authority'],
      [dependency, 'record-owner-and-review-time'],
      [support, 'validate-engineering-integrity'],
    ],
    message(
      'voicemail',
      'A colleague',
      'Unconfirmed news',
      'Someone said the files might be back. We have new work waiting. Can we start entering changes?',
      [lead, operations],
    ),
  );
  const plan: GeneratedPlan = {
    profileId: target.profileId,
    profileRevisionId: target.profileRevisionId,
    profileHash: target.profileHash,
    scenario: {
      family: ransomwareFamilyId,
      systemId,
      serviceId,
      referenceClaimId: null,
      entryPoint: 'unknown',
      disruptionAtReference: true,
    },
    objectives: [...decisions],
    roles: playerRoles.map((roleId, i) => ({
      roleId,
      personIds: [roles[i]!],
      briefingEvidence: [roleId === it ? support : dependency],
    })),
    facilitatorSupplierIds: [],
    storyline: {
      threatActor: {
        name: 'Cobalt Ledger',
        profile:
          'A fictional group claims it can unlock files in return for money. Its identity and claims are unconfirmed.',
      },
      background: [
        'For this exercise, staff have been updating shared records throughout the morning.',
        'Other colleagues need the latest details before they can deal with urgent requests.',
      ],
    },
    positions: [opening, containment, continuity, recovery, restart],
    followUps: [
      ...alternatives(
        containment,
        support,
        message(
          'chat-message',
          'Operations',
          'Staff waiting for instructions',
          'People need a clear message about which devices they can use.',
          [lead, it],
        ),
        message(
          'chat-message',
          'IT',
          'Conflicting advice',
          'Some staff want all connections turned off. Others are still waiting for instructions.',
          [lead, operations],
        ),
      ),
      ...alternatives(
        continuity,
        dependency,
        message(
          'phone-call',
          'A colleague',
          'Two copies',
          'Two copies of the same record show different details. Neither has a clear date.',
          [lead, operations],
        ),
        message(
          'chat-message',
          'Operations',
          'More work waiting',
          'Two urgent requests now need the same staff. Both depend on details in the shared files.',
          [lead, it],
        ),
      ),
      ...alternatives(
        restart,
        dependency,
        message(
          'phone-call',
          'A colleague',
          'When to check again',
          'The people waiting for their records would like a time for the next update.',
          [lead, operations],
        ),
        message(
          'chat-message',
          'Operations',
          'Mixed messages',
          'A colleague says normal work can resume. The team has not seen confirmation of that decision.',
          [lead, it],
        ),
      ),
    ],
  };
  const branchWordingVersion = generationWordingFor(family.targets);
  return {
    branchWordingVersion,
    plan: validateGeneratedPlan(plan, profile, target, true, branchWordingVersion),
  } as const;
}
