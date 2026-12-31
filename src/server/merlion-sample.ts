import {
  decisions,
  playerRoles,
  ransomwareFamilyId,
  type EvidenceSelection,
  type GeneratedPlan,
  type PackageTarget,
} from '../contracts/generation.js';
import type { Claim, Profile } from '../contracts/profile.js';
import { generationWordingFor, validateGeneratedPlan } from './generation-content.js';
import { alternatives, message, update } from './generation-template.js';
import { roster } from './merlion-profile.js';
import { assessFamily } from './threat-library.js';

const [lead, operations, it] = playerRoles;

// The same fictional ClassHub exercise used in CTM TTX Explorer. No provider call.
export function merlionSample(profile: Profile, target: PackageTarget) {
  const family = assessFamily(profile, ransomwareFamilyId);
  const { targets, referenceClaimIds } = family;
  const { claims } = profile.environment!;
  const pathway = targets.find(
    (item) =>
      item.serviceId === 'lessons' &&
      item.systemId === 'classhub' &&
      item.internalSupportRoleIds?.includes('it'),
  );
  if (!family.reviewed || !family.applicable || !pathway || !referenceClaimIds.includes('clock'))
    throw new Error('The Merlion example requires its ClassHub pathway and exercise clock.');
  const { serviceId, systemId } = pathway;
  function evidence(
    subjectId: string,
    predicate: Claim['predicate'],
    id?: string,
  ): EvidenceSelection {
    const claim = claims.find(
      (item) =>
        item.subjectId === subjectId && item.predicate === predicate && (!id || item.id === id),
    );
    if (!claim) throw new Error('Missing Merlion evidence for ' + predicate);
    return { claimId: claim.id, status: claim.status };
  }

  const dependency = evidence(serviceId, 'depends-on');
  const support = evidence(systemId, 'supported-by');
  const downtime = evidence(serviceId, 'rto-hours');
  const dataLoss = evidence(serviceId, 'rpo-hours');
  const backup = evidence(systemId, 'backup-to');
  const schedule = evidence(systemId, 'backup-frequency');
  const testResult = evidence(systemId, 'restore-tested');
  const escalation = evidence('director', 'description', 'escalation');
  const checks = evidence(systemId, 'description', 'restart');
  // Keep both limits together: local isolation is not centre-wide internet disconnection.
  // Participants need these rules before a decision, not only in an optional follow-up.
  const briefing = {
    [lead]: [
      dependency,
      evidence('manager', 'authority'),
      evidence('director', 'authority'),
      escalation,
    ],
    [operations]: [dependency, escalation, evidence(serviceId, 'description', 'fallback'), checks],
    [it]: [
      support,
      backup,
      evidence('nas', 'location'),
      evidence(systemId, 'backup-isolation'),
      testResult,
    ],
  };
  const operationsName = roster[1].name;
  const itName = roster[2].name;

  // Story details belong to the exercise only, never to the organisation's source records.
  const opening = update(
    1,
    0,
    null,
    ['simulation-only', 'entry-point-unknown'],
    [
      [support, 'record-owner-and-review-time'],
      [dependency, 'establish-scope'],
      [dependency, 'preserve-evidence'],
    ],
    message(
      'helpdesk-ticket',
      operationsName,
      'Attendance list will not open',
      'I could see the class list before lunch. Now the file names look different and ClassHub stops responding when I try to open the register.',
      [lead, it],
    ),
    message(
      'ransom-note',
      'Violet Turnstile',
      'Your school files',
      'We locked your files. Pay for the key before the parents come to collect their children.',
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
      operationsName,
      'A second desk',
      'The same file names look odd at the other desk. A parent is waiting to change a pick-up arrangement. Can we use either computer?',
      [lead, it],
    ),
  );
  const continuity = update(
    3,
    35,
    'minimum-continuity',
    ['targets-not-capabilities'],
    [
      [downtime, 'select-minimum-working-set'],
      [dependency, 'check-dependencies'],
      [downtime, 'distinguish-target-and-estimate'],
    ],
    message(
      'phone-call',
      'Parent',
      'Change of collector',
      'My sister is downstairs to collect my daughter. I usually come myself, but I am stuck at work. What should I tell her?',
      [lead, operations],
    ),
  );
  const recovery = update(
    4,
    65,
    null,
    ['restore-evidence-unknown', 'targets-not-capabilities'],
    [
      [downtime, 'record-owner-and-review-time'],
      [dataLoss, 'select-minimum-working-set'],
      [schedule, 'verify-recovery-source'],
    ],
    message(
      'chat-message',
      operationsName,
      'Changes since last night',
      'Several families changed their pick-up arrangements this morning. If we go back to an earlier copy of the register, which details will we see?',
      [lead, it],
    ),
  );
  const restart = update(
    5,
    100,
    'authorised-restoration',
    ['restoration-hold-valid', 'authority-not-availability'],
    [
      [downtime, 'obtain-restoration-authority'],
      [dataLoss, 'record-owner-and-review-time'],
      [checks, 'validate-engineering-integrity'],
    ],
    message(
      'voicemail',
      'Parent',
      'Families arriving for the next class',
      "We are outside the centre. A message in our parents' chat says everything is back to normal. Should I bring my son in?",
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
      referenceClaimId: 'clock',
      entryPoint: 'unknown',
      disruptionAtReference: true,
    },
    objectives: [...decisions],
    roles: roster.map(({ id, roleId }) => ({
      roleId,
      personIds: [id],
      briefingEvidence: [evidence(id, 'description'), ...briefing[roleId]],
    })),
    facilitatorSupplierIds: [],
    storyline: {
      threatActor: {
        name: 'Violet Turnstile',
        profile:
          "A fictional extortion group that times demands to coincide with busy periods. It uses pressure from waiting customers to push small organisations into paying. The sender's identity and claims remain unverified.",
      },
      background: [
        'Last week, several families asked about changing who could collect their children during the school holidays.',
        'This morning, parents queued at the Tampines centre to update arrangements for the afternoon classes.',
      ],
    },
    positions: [opening, containment, continuity, recovery, restart],
    followUps: [
      ...alternatives(
        containment,
        support,
        message(
          'chat-message',
          operationsName,
          'At the front desk',
          'Parents are showing me changes on their phones. They want to know if I can enter them at the desk now.',
          [lead, it],
        ),
        message(
          'chat-message',
          itName,
          'Which equipment?',
          'People at the desk are asking about switching off the internet for the whole centre. Who can give them an answer?',
          [lead, operations],
        ),
      ),
      ...alternatives(
        continuity,
        dependency,
        message(
          'phone-call',
          'Parent',
          'A different surname',
          'My sister has a different surname from my daughter. She is still waiting downstairs and wants to know what she needs to show you.',
          [lead, operations],
        ),
        message(
          'chat-message',
          operationsName,
          'Two queues',
          'Families are arriving for the next class while others are waiting to collect their children. Both queues need someone at the desk.',
          [lead, it],
        ),
      ),
      ...alternatives(
        restart,
        testResult,
        message(
          'phone-call',
          'Parent',
          'Waiting for an update',
          'I can wait nearby with my son. When should I check back for news about the class?',
          [lead, operations],
        ),
        message(
          'chat-message',
          operationsName,
          'A rumour reaches the desk',
          'Parents are asking to sign in on ClassHub. They say someone has already given the all-clear. What can I tell them?',
          [lead, it],
        ),
      ),
    ],
  };
  const branchWordingVersion = generationWordingFor(targets);
  return {
    branchWordingVersion,
    plan: validateGeneratedPlan(plan, profile, target, true, branchWordingVersion),
  } as const;
}
