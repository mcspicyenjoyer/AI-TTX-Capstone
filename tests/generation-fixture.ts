import type { Profile, Claim, Entity } from '../src/contracts/profile.js';
import {
  familyContent,
  followUpEvents,
  playerRoles,
  type GeneratedPlan,
  type PackageTarget,
} from '../src/contracts/generation.js';
import { contentHash } from '../src/server/integrity.js';
import { objectiveActions } from '../src/server/generation-content.js';
import type { Store } from '../src/server/storage.js';

// A five-update plan with no follow-ups is the shape stored before ADR-055 (package-15 and the
// rehearsal packages still have it). The provider path now requires follow-ups, so such a
// proposal is written as it was stored then; review, freeze and play still use the services.
export function saveStoredProposal(store: Store, id: string, plan: GeneratedPlan): void {
  const running = store.generation.get(id)!.draft;
  if (!plan.followUps) delete running.branchWordingVersion;
  store.transaction(() =>
    store.generation.save(
      {
        ...running,
        revision: running.revision + 1,
        status: 'review',
        plan,
        familyId: plan.scenario.family,
        reviews: Array(5).fill('pending'),
        ...(plan.followUps
          ? { followUpReviews: plan.followUps.map(() => 'pending' as const) }
          : {}),
        updatedAt: new Date().toISOString(),
        inputTokens: 1,
        outputTokens: 1,
      },
      'proposal-saved',
    ),
  );
}

// Hand-authored miniature test context, not a copy of the live organisation profile.
const evidence = [
  {
    sourceId: 'test-source',
    locator: 'Synthetic test paragraph',
    excerpt: 'Deliberately small test evidence.',
  },
];
const entity = (id: string, kind: Entity['kind'], name: string): Entity => ({
  id,
  kind,
  name,
  evidence,
});
const claim = (
  id: string,
  subjectId: string,
  status: Claim['status'],
  value: Claim['value'],
  predicate: Claim['predicate'] = 'description',
  objectId: string | null = null,
): Claim => ({
  id,
  subjectId,
  predicate,
  objectId,
  value,
  status,
  explanation: `Test evidence ${id}.`,
  evidence: status === 'unknown' ? [] : evidence,
});
export const generationProfile: Profile = {
  profileId: 'test-teralqen-review8',
  revisionId: 'confirmed-test-r8',
  revisionNumber: 8,
  organisationName: 'Teralqen test context',
  synthetic: true,
  createdAt: '2026-10-27T01:00:00Z',
  sources: [
    {
      id: 'test-source',
      title: 'Synthetic generation test',
      version: '1',
      kind: 'setup',
      synthetic: true,
    },
    {
      id: 'test-plan',
      title: 'Synthetic draft BCP',
      version: 'draft-1',
      kind: 'bcp',
      synthetic: true,
    },
  ],
  statements: [
    {
      id: 'test-statement',
      category: 'organisation',
      label: 'Test purpose',
      status: 'fact',
      value: 'Synthetic test only.',
      explanation: 'No real source documents.',
      evidence,
    },
  ],
  environment: {
    entities: [
      entity('fs', 'system', 'TE-FS01'),
      entity('service', 'service', 'Engineering service'),
      entity('ethan', 'role', 'Ethan'),
      entity('nadia', 'role', 'Nadia'),
      entity('imran', 'role', 'Imran'),
      entity('msp', 'third-party', 'Goh & Mercer Technology'),
      entity('soc', 'third-party', 'Beacon Nine Security'),
      entity('vpn', 'system', 'TE-VPN01'),
    ],
    claims: [
      // Pathway links in the same shape as the confirmed profile: the MSP supports the server,
      // the SOC monitors a VPN with access to it, and the server itself has no monitoring.
      claim('fs-support', 'fs', 'fact', null, 'supported-by', 'msp'),
      claim('vpn-access', 'vpn', 'fact', null, 'access-to', 'fs'),
      claim('vpn-monitor', 'vpn', 'fact', null, 'monitored-by', 'soc'),
      claim('vpn-mfa', 'vpn', 'unknown', null, 'mfa'),
      claim(
        'shared-route',
        'soc',
        'fact',
        'SHARED_ROUTE: use the facilitator for simulated supplier contact.',
      ),
      claim('dependency', 'service', 'fact', null, 'depends-on', 'fs'),
      claim('reference', 'service', 'fact', '2026-09-28T09:00:00+08:00'),
      claim(
        'leadership',
        'ethan',
        'fact',
        'LEADERSHIP_ONLY: approve server isolation and restoration.',
        'authority',
      ),
      claim('engineering', 'nadia', 'fact', 'ENGINEERING_ONLY: validate the working set.'),
      claim('it', 'imran', 'fact', 'IT_ONLY: no current TE-FS01 agent; laptop isolation only.'),
      claim('restore', 'fs', 'unknown', null, 'restore-tested'),
      claim('target', 'service', 'proposal', 4, 'rto-hours'),
      claim('comparison', 'service', 'conflict', null, 'rto-hours'),
    ],
  },
};
export const generationTarget: PackageTarget = {
  profileId: generationProfile.profileId,
  profileRevisionId: generationProfile.revisionId,
  profileHash: contentHash(JSON.stringify(generationProfile)),
  reviewRevision: 8,
  reviewHash: '8'.repeat(64),
};
// Each position keeps 'record-owner-and-review-time' first and adds the actions that cover its
// objective: decisions at positions 1 (containment), 3 (continuity) and 5 (restoration).
const coveredActions: GeneratedPlan['positions'][number]['expectedActions'][] = [
  [
    'record-owner-and-review-time',
    'establish-scope',
    'preserve-evidence',
    'obtain-isolation-authority',
  ],
  ['record-owner-and-review-time', 'check-dependencies'],
  ['record-owner-and-review-time', 'select-minimum-working-set', 'distinguish-target-and-estimate'],
  ['record-owner-and-review-time', 'verify-recovery-source'],
  [
    'record-owner-and-review-time',
    'validate-engineering-integrity',
    'obtain-restoration-authority',
  ],
];
export function roleQuestions(
  actions: GeneratedPlan['positions'][number]['expectedActions'],
  roleIndex: number,
) {
  const questions = actions.filter((_, index) => index % playerRoles.length === roleIndex);
  return questions.length ? questions : [actions[0]!];
}
export function generationPlan(target: PackageTarget = generationTarget): GeneratedPlan {
  const claimIds = ['leadership', 'engineering', 'it'];
  return {
    profileId: target.profileId,
    profileRevisionId: target.profileRevisionId,
    profileHash: target.profileHash,
    storyline: {
      threatActor: {
        name: 'Quiet Ledger',
        profile:
          'ACTOR_ONLY: a test extortion group that encrypts shared files and threatens leaks.',
      },
      background: [
        'BACKGROUND_SHARED: a sector advisory last week warned design firms about file-server ransomware.',
        'Both project teams worked late on Friday to meet the next deadline.',
      ],
    },
    objectives: ['containment', 'minimum-continuity', 'authorised-restoration'],
    scenario: {
      family: 'suspected-ransomware-file-unavailability',
      systemId: 'fs',
      serviceId: 'service',
      referenceClaimId: 'reference',
      entryPoint: 'unknown',
      disruptionAtReference: true,
    },
    roles: playerRoles.map((roleId, index) => ({
      roleId,
      personIds: [['ethan'], ['nadia'], ['imran']][index]!,
      briefingEvidence: [{ claimId: claimIds[index]!, status: 'fact' }],
    })),
    facilitatorSupplierIds: ['msp', 'soc'],
    positions: Array.from({ length: 5 }, (_, index) => ({
      position: index + 1,
      elapsedMinutes: index * 30,
      event: (
        [
          'files-unavailable',
          'scope-request',
          'continuity-request',
          'recovery-evidence-request',
          'restoration-decision-request',
        ] as const
      )[index]!,
      decision: (
        ['containment', null, 'minimum-continuity', null, 'authorised-restoration'] as const
      )[index]!,
      messages: playerRoles.map((roleId, roleIndex) => ({
        roleId,
        evidence: [{ claimId: claimIds[roleIndex]!, status: 'fact' }],
        questions: roleQuestions(coveredActions[index]!, roleIndex),
      })),
      expectedActions: [...coveredActions[index]!],
      evaluationCriteria: [...coveredActions[index]!],
      facilitatorNotes: [
        'simulation-only',
        'no-agent-alert',
        'restore-evidence-unknown',
        'suppliers-by-facilitator',
      ],
      // Position 1's message reaches engineering only; later ones reach every role.
      artefacts: [
        {
          kind: 'chat-message',
          sender: 'Project team chat',
          headline: `Story update ${index + 1}`,
          body: `STORY_${index + 1}: test in-story message.`,
          recipientRoleIds: index === 0 ? ['engineering-projects'] : [...playerRoles],
        },
      ],
    })),
  };
}
// Current provider output (ADR-055): the plan plus an a and b follow-up at each decision.
// Information-only by default; `required` makes option b of the restoration decision assessed.
export function withFollowUps(plan: GeneratedPlan = generationPlan(), required = false) {
  const claimIds = ['leadership', 'engineering', 'it'];
  const next = structuredClone(plan);
  // An a and a b after each decision update, on the events approved for that decision.
  const parents = plan.positions.filter((position) => position.decision);
  next.followUps = parents.flatMap((position) =>
    (['a', 'b'] as const).map((option) => {
      const parent = position.position;
      const decision = position.decision!;
      const assessed = required && position === parents.at(-1) && option === 'b';
      const action = objectiveActions[decision].decision;
      return {
        parent,
        option,
        event: followUpEvents[decision][option],
        response: assessed ? ('required' as const) : ('information-only' as const),
        elapsedMinutes: position.elapsedMinutes + 15,
        messages: playerRoles.map((roleId, index) => ({
          roleId,
          evidence: [{ claimId: claimIds[index]!, status: 'fact' as const }],
          questions: assessed ? [action] : [],
        })),
        expectedActions: assessed ? [action] : [],
        evaluationCriteria: assessed ? [action] : [],
        facilitatorNotes: ['simulation-only' as const, 'suppliers-by-facilitator' as const],
        artefacts: [
          {
            kind: 'chat-message' as const,
            sender: 'Project team chat',
            headline: `Follow-up ${parent}${option}`,
            body: `FOLLOW_UP_${parent}${option.toUpperCase()}: test in-story message.`,
            recipientRoleIds: [...playerRoles],
          },
        ],
      };
    }),
  );
  return next;
}

export function internalRubricFixture() {
  const profile = structuredClone(generationProfile);
  profile.profileId = 'test-internal-rubric';
  profile.environment!.claims.find((item) => item.id === 'fs-support')!.objectId = 'imran';
  profile.exerciseNotes = [{ topic: 'timing', status: 'private' }];
  const target = {
    ...generationTarget,
    profileId: profile.profileId,
    profileHash: contentHash(JSON.stringify(profile)),
  };
  const output = withFollowUps(generationPlan(target));
  output.facilitatorSupplierIds = [];
  output.roles.find((r) => r.roleId === 'internal-it')!.briefingEvidence = [
    { claimId: 'fs-support', status: 'fact' },
  ];
  for (const item of [...output.positions, ...output.followUps!])
    item.facilitatorNotes = item.facilitatorNotes.filter((n) => n !== 'suppliers-by-facilitator');
  return { profile, target, output };
}

// ADR-054: a hand-authored context with a pathway for each library family. The payments
// service needs the mail system, whose sign-in checks are recorded as unknown; a supplier has
// confirmed access to the payroll system, which holds staff data.
export const familiesProfile: Profile = (() => {
  const profile = structuredClone(generationProfile);
  profile.profileId = 'test-families-r1';
  profile.revisionId = 'confirmed-families-r1';
  profile.revisionNumber = 1;
  const environment = profile.environment!;
  environment.entities.push(
    entity('mail', 'system', 'TE-MAIL'),
    entity('payments', 'service', 'Supplier payments'),
    entity('payroll', 'system', 'TE-PAY'),
    entity('pay', 'service', 'Staff pay'),
    entity('staff-data', 'data', 'Staff pay records'),
  );
  environment.claims.push(
    claim('payments-mail', 'payments', 'fact', null, 'depends-on', 'mail'),
    claim('payment-channel', 'payments', 'fact', null, 'payment-request-via', 'mail'),
    claim('payment-mandate', 'ethan', 'fact', null, 'authorises-payments-for', 'payments'),
    claim('mail-support', 'mail', 'fact', null, 'supported-by', 'msp'),
    claim('mail-monitor', 'mail', 'fact', null, 'monitored-by', 'soc'),
    claim('mail-mfa', 'mail', 'unknown', null, 'mfa'),
    claim('pay-payroll', 'pay', 'fact', null, 'depends-on', 'payroll'),
    claim('payroll-access', 'msp', 'fact', null, 'access-to', 'payroll'),
    claim('payroll-monitor', 'payroll', 'fact', null, 'monitored-by', 'soc'),
    claim('payroll-data', 'payroll', 'fact', null, 'uses-data', 'staff-data'),
  );
  return profile;
})();
export const familiesTarget: PackageTarget = {
  profileId: familiesProfile.profileId,
  profileRevisionId: familiesProfile.revisionId,
  profileHash: contentHash(JSON.stringify(familiesProfile)),
  reviewRevision: 1,
  reviewHash: '1'.repeat(64),
};
// A five-update plan for a library family added by ADR-054, with its follow-ups. Decisions sit
// at updates 2, 4 and 5; every objective is covered.
function familyPlan(
  family: 'payment-request-fraud' | 'supplier-access-data-theft',
  systemId: string,
  serviceId: string,
  covered: GeneratedPlan['positions'][number]['expectedActions'][],
  notes: GeneratedPlan['positions'][number]['facilitatorNotes'],
): GeneratedPlan {
  const plan = generationPlan(familiesTarget);
  const content = familyContent[family];
  plan.storyline!.threatActor = {
    name: 'Quiet Ledger',
    profile: 'ACTOR_ONLY: a test group that impersonates trusted senders and extorts victims.',
  };
  plan.objectives = [...content.decisions];
  plan.scenario = { ...plan.scenario, family, systemId, serviceId };
  if (family === 'payment-request-fraud')
    plan.roles.find((role) => role.roleId === 'business-leadership')!.briefingEvidence = [
      { claimId: 'payment-channel', status: 'fact' },
      { claimId: 'payment-mandate', status: 'fact' },
    ];
  const decisionsAt = [
    null,
    content.decisions[0],
    null,
    content.decisions[1],
    content.decisions[2],
  ];
  plan.positions.forEach((position, index) => {
    position.elapsedMinutes = [0, 20, 40, 60, 90][index]!;
    position.event = content.events[index]!;
    position.decision = decisionsAt[index]!;
    position.expectedActions = [...covered[index]!];
    position.evaluationCriteria = [...covered[index]!];
    position.messages.forEach((message, role) => {
      message.questions = roleQuestions(position.expectedActions, role);
    });
    position.facilitatorNotes = [...notes];
  });
  return withFollowUps(plan);
}
export function paymentPlan(): GeneratedPlan {
  return familyPlan(
    'payment-request-fraud',
    'mail',
    'payments',
    [
      ['record-owner-and-review-time', 'verify-contact-route', 'check-other-payments'],
      ['record-owner-and-review-time', 'hold-payment-until-verified'],
      ['record-owner-and-review-time', 'establish-scope', 'preserve-evidence'],
      ['record-owner-and-review-time', 'secure-account-with-approval'],
      ['record-owner-and-review-time', 'decide-who-to-tell', 'contact-bank', 'check-personal-data'],
    ],
    [
      'simulation-only',
      'suppliers-by-facilitator',
      'payment-outcome-unknown',
      'takeover-not-confirmed',
    ],
  );
}
export function dataTheftPlan(): GeneratedPlan {
  return familyPlan(
    'supplier-access-data-theft',
    'payroll',
    'pay',
    [
      ['record-owner-and-review-time', 'establish-scope', 'preserve-evidence'],
      ['record-owner-and-review-time', 'limit-supplier-access'],
      ['record-owner-and-review-time', 'separate-claims-from-evidence', 'check-personal-data'],
      ['record-owner-and-review-time', 'assess-affected-data'],
      ['record-owner-and-review-time', 'decide-who-to-tell', 'decide-response-to-demand'],
    ],
    [
      'simulation-only',
      'suppliers-by-facilitator',
      'attacker-claims-unverified',
      'supplier-fault-unknown',
    ],
  );
}
// Preserve the original inputs to the two byte-for-byte historical compiler checks.
export function historicalQuestionPlan(target: PackageTarget = generationTarget): GeneratedPlan {
  const plan = generationPlan(target);
  for (const position of plan.positions)
    for (const message of position.messages) message.questions = ['record-owner-and-review-time'];
  return plan;
}

// A plan as stored before ADR-038: no storyline or in-story messages.
export function legacyPlan(target: PackageTarget = generationTarget): GeneratedPlan {
  const plan = historicalQuestionPlan(target);
  delete plan.storyline;
  for (const position of plan.positions) delete position.artefacts;
  return plan;
}

// A second hand-authored context (ADR-037): different names, supplier layout, authority policy
// and reference wording. The SOC monitors the target directly and the MSP has its own access
// to it; IT holds standing authority to isolate servers, and leadership approves restoration.
// The reference has no seconds, a Z offset and no Teralqen phrasing.
const secondNames: Record<string, string> = {
  fs: 'QF-NAS2',
  service: 'Client design delivery',
  ethan: 'Mara',
  nadia: 'Theo',
  imran: 'Ines',
  msp: 'Northgate IT Partners',
  soc: 'Lumen Watch',
};
export const secondProfile: Profile = (() => {
  const profile = structuredClone(generationProfile);
  profile.profileId = 'test-quillfern-r3';
  profile.revisionId = 'confirmed-test-r3';
  profile.revisionNumber = 3;
  profile.organisationName = 'Quillfern Studio test context';
  const environment = profile.environment!;
  environment.entities = environment.entities
    .filter((item) => item.id !== 'vpn')
    .map((item) => ({ ...item, name: secondNames[item.id]! }));
  environment.claims = [
    ...environment.claims.filter((item) => item.subjectId !== 'vpn'),
    claim('fs-monitor', 'fs', 'fact', null, 'monitored-by', 'soc'),
    claim('msp-access', 'msp', 'fact', null, 'access-to', 'fs'),
  ];
  environment.claims.find((item) => item.id === 'reference')!.value =
    'Studio exercise start, 2 November 2026 08:30 GMT (2026-11-02T08:30Z)';
  environment.claims.find((item) => item.id === 'leadership')!.value =
    'LEADERSHIP_ONLY: approve restoration; server isolation is delegated to IT.';
  Object.assign(
    environment.claims.find((item) => item.id === 'it')!,
    {
      predicate: 'authority',
      value: 'IT_ONLY: Ines may isolate any affected server or laptop under standing authority.',
    },
  );
  return profile;
})();
export const secondTarget: PackageTarget = {
  profileId: secondProfile.profileId,
  profileRevisionId: secondProfile.revisionId,
  profileHash: contentHash(JSON.stringify(secondProfile)),
  reviewRevision: 3,
  reviewHash: '3'.repeat(64),
};
// The second target is monitored, so its plan cannot use the no-agent-alert note. Business
// leadership receives the reference claim at position 1, so the report can derive its clock.
export function secondPlan(): GeneratedPlan {
  const plan = generationPlan(secondTarget);
  for (const position of plan.positions)
    position.facilitatorNotes = position.facilitatorNotes.filter((key) => key !== 'no-agent-alert');
  plan.positions[0]!.messages[0]!.evidence.push({ claimId: 'reference', status: 'fact' });
  return plan;
}
