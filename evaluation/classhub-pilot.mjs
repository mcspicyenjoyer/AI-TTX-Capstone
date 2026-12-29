// Offline only. Prepare a profile or the authored backup in a new folder, or
// replay the one private AI receipt in memory. Never start a provider or approve play.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { argv } from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import {
  familyContent,
  followUpEvents,
  playerRoles,
  ransomwareFamilyId,
} from '../dist/contracts/generation.js';
import { reconnectionChecks } from '../dist/contracts/reconciliation.js';
import { initialiseDemo } from '../dist/server/access.js';
import { prepareDataDirectory } from '../dist/server/config.js';
import { internalReviewActions, restrictionActions } from '../dist/server/exercise-wording.js';
import { generationPromptVersionFor } from '../dist/server/generation-content.js';
import { GenerationService } from '../dist/server/generation-service.js';
import { initialisePackagePlayers } from '../dist/server/generation-setup.js';
import { IntakeService } from '../dist/server/intake-service.js';
import { Store } from '../dist/server/storage.js';

const digest = (data) => createHash('sha256').update(data).digest('hex');
// Exercise material and controls from the completed browser rehearsal. This
// comparison is independent of the application's own revision and approval checks.
const backup = '217ea3e36f4a0b338a85ba53b91916b069d333c7a3fc17042490c9d2c3ce9e2e';
const aiPilot = '8ce9f388573462e8593ee37512511d452340c68652d4949375a6741e2fa3690f';
const contactPilot = '410e3fda7639f764abddae2e3588a654030ab73e3d2614d7062c5a0e4ffbfb62';
const [lead, ops, it] = playerRoles;
const deskQuery = {
  headline: 'Advice for the counter',
  body: 'Can we keep using the front desk computer?',
};
const inputs = [
  [
    '01-Merlion-Network-Diagram.pdf',
    'network',
    'Tampines network',
    '20 November 2026',
    '962595a403125646e46c9092be0a35ebcc558c7ee92baf17038fc4ca62b1eb0f',
  ],
  [
    '02-Merlion-Incident-Response-Plan-v1.2.pdf',
    'irp',
    'Merlion Cyber Incident Response Plan',
    '1.2',
    '18dabd86eb9eed05e6714eded2b71248f000eea71e2d83f9ad8d7669aa6aebff',
  ],
];

async function profileFromSources(store, actor) {
  const service = new IntakeService(store);
  const organisationName = 'Merlion Education';
  let view = service.create(actor, {
    commandId: randomUUID(),
    organisationName,
    synthetic: true,
    exerciseAim:
      'February pilot: keep attendance and authorised collection running during a ClassHub outage. Practise escalation and reconnection checks. Decide restrictions at update 2, continuity at 3 and normal use at 5. Information-only follow-ups. In 2A the front desk asks if it can still use its computer.',
  });
  const id = view.draft.id;
  const command = () => ({
    commandId: randomUUID(),
    expectedHash: view.contentHash,
    expectedRevision: view.draft.revision,
  });
  for (const [name, kind, title, version, hash] of inputs) {
    const file = readFileSync(
      new URL('../docs/organisation/example-sme-02/' + name, import.meta.url),
    );
    assert.equal(digest(file), hash, 'Review the changed source: ' + name);
    view = await service.upload(actor, id, {
      ...command(),
      kind,
      title,
      version,
      synthetic: true,
      format: 'pdf',
      content: file.toString('base64'),
    });
  }
  const [network, plan] = view.draft.sources;
  const cite = (page, excerpt, source = plan) => ({
    sourceId: source.id,
    locator: 'page ' + page + '; text segment 1',
    excerpt,
  });
  const server = cite(
    1,
    'Office server: ClassHub Class lists, attendance, pick-up details and shared files',
    network,
  );
  const register = cite(
    3,
    'ClassHub Class lists, attendance, student records and authorised pick-up details Office server IT Executive',
  );
  const escalation =
    'If the Centre Manager cannot be reached, staff are to report directly to the Director.';
  const consulted = 'check with the Centre Manager before reconnecting any device to the network.';
  const restore = cite(
    6,
    "Data is restored by the IT Executive with the Centre Manager's approval.",
  );
  const normal = cite(
    6,
    "Systems may only be returned to normal use with the Director's approval.",
  );
  const reconcile = cite(
    6,
    'The Operations Executive and front desk are to check restored class lists, attendance and pick-up details and update them with changes recorded on paper during the incident.',
  );
  const privacy = cite(
    4,
    'Assesses whether personal data is affected. Decides whether PDPC and affected individuals must be notified (Section 8).',
  );
  const target = cite(
    6,
    'recovery target for ClassHub is 4 hours, with not more than 1 day of data loss.',
  );
  const entities = [
    ['attendance', 'service', 'attendance and authorised collection', register],
    ['classhub', 'system', 'the ClassHub office server', server, register],
    [
      'manager',
      'role',
      'Centre Manager',
      cite(4, 'Centre Manager Leads the response and decides the severity level.'),
    ],
    ['director', 'role', 'Director', normal],
    ['operations', 'role', 'Operations Executive', reconcile],
    ['it', 'role', 'IT Executive', register],
    ['dpo', 'role', 'Data Protection Officer', cite(4, 'Data Protection Officer (DPO)'), privacy],
  ].map(([id, kind, name, ...evidence]) => ({ id, kind, name, evidence, review: 'accepted' }));

  const claims = [];
  function fact(id, subjectId, predicate, value, ...evidence) {
    const link = predicate === 'depends-on' || predicate === 'supported-by';
    claims.push({
      id,
      subjectId,
      predicate,
      objectId: link ? value : null,
      value: link ? null : value,
      status: 'fact',
      evidence,
      review: 'accepted',
      explanation: link
        ? 'See the system register on page 3.'
        : typeof value === 'number'
          ? 'This is a target.'
          : value,
    });
  }
  fact('dependency', 'attendance', 'depends-on', 'classhub', register, server);
  fact('support', 'classhub', 'supported-by', 'it', register);
  fact(
    'incident-lead',
    'manager',
    'authority',
    'Leads the response, decides severity and keeps the incident log.',
    cite(4, 'Leads the response and decides the severity level.'),
    cite(4, 'Keeps the incident log and updates the Director.'),
  );
  fact(
    'assess-data',
    'dpo',
    'authority',
    'Assesses whether personal data is affected and decides whether the Personal Data Protection Commission and affected people must be notified.',
    privacy,
    cite(7, 'Personal Data Protection Commission (PDPC)'),
  );
  fact(
    'alert-team',
    'manager',
    'description',
    'The plan lists a ClassHub outage as High. Inform the full incident response team, including the Data Protection Officer, at that level. Also inform the officer whenever personal data may be involved.',
    cite(
      5,
      'High Affects ClassHub, the office server or many systems, disrupts lessons, or involves a large amount of personal data. Ransomware. ClassHub unavailable. Student records accessed by an outsider or published online. Full IRT',
    ),
    cite(5, 'decide the severity level (Section 4) and inform the persons listed;'),
    cite(5, 'inform the DPO if personal data may be involved.'),
    cite(4, 'Data Protection Officer (DPO)'),
  );
  fact(
    'report',
    'operations',
    'description',
    'Tell the Centre Manager immediately in person or by phone. Note the time, what was affected and what you saw.',
    cite(
      5,
      'inform the Centre Manager immediately, in person or by phone; and d. note the time, the device or system affected and what was seen.',
    ),
  );
  fact(
    'evidence',
    'it',
    'description',
    'Save relevant logs and screen messages before further changes.',
    cite(
      6,
      'Before making further changes, the IT Executive is to save relevant logs (firewall, antivirus and Microsoft 365 sign-in logs) and take photos of any messages on screen.',
    ),
  );
  fact(
    'local',
    'manager',
    'authority',
    'May direct isolation of an affected device or system, including the office server.',
    cite(
      5,
      'The Centre Manager may direct that any affected device or system, including the office server, be disconnected from the network.',
    ),
  );
  fact(
    'wide',
    'director',
    'authority',
    'Approves disconnecting the whole centre from the internet.',
    cite(5, "Disconnecting the whole centre from the internet requires the Director's approval."),
  );
  fact('escalate', 'manager', 'description', escalation, cite(4, escalation));
  fact(
    'backup',
    'classhub',
    'description',
    'If ransomware is suspected, disconnect the network storage (NAS) backup drive from the network.',
    cite(5, 'If ransomware is suspected, disconnect the NAS backup drive from the network.'),
  );
  fact(
    'contain',
    'it',
    'description',
    'Investigates and contains technical issues.',
    cite(4, 'Investigates and contains technical issues.'),
  );
  fact(
    'continue',
    'manager',
    'authority',
    'Decides which work can continue during the incident.',
    cite(4, 'Decides which work can continue during the incident.'),
  );
  fact(
    'desk',
    'operations',
    'description',
    'Arranges front desk staff and tutors to keep lessons running.',
    cite(4, 'Arranges front desk staff and tutors to keep lessons running.'),
  );
  fact(
    'paper',
    'attendance',
    'description',
    'Use the latest printed class lists. Record attendance on paper. Keep paper records at the front desk and hand them to Operations to update ClassHub after recovery.',
    cite(
      6,
      'front desk staff are to use the latest printed class lists and record attendance on paper;',
    ),
    cite(
      6,
      'paper records are to be kept at the front desk and handed to the Operations Executive for updating ClassHub after recovery;',
    ),
  );
  fact(
    'collection',
    'attendance',
    'description',
    'Release students only to parents, guardians or people they authorise. If unsure, keep the student with staff while the front desk confirms with the parent on the recorded number. Inform the Centre Manager.',
    cite(
      6,
      'students are only to be released to their parents or guardians, or to persons authorised by them. If staff are unsure, the student is to remain with a staff member while the front desk confirms with the parent using the contact number on record, and the Centre Manager is to be informed;',
    ),
  );
  fact('time', 'attendance', 'rto-hours', 4, target);
  fact('loss', 'attendance', 'rpo-hours', 24, target);
  fact(
    'copy',
    'classhub',
    'backup-frequency',
    'Nightly at 11 pm to local network storage (NAS).',
    cite(
      6,
      'The office server, including ClassHub and the shared folders, is backed up to the NAS every night at 11.00 pm.',
    ),
  );
  fact(
    'location',
    'classhub',
    'description',
    'The backup is kept at the same centre.',
    cite(1, 'The backup is kept at the same centre.', network),
  );
  claims.push({
    id: 'test',
    subjectId: 'classhub',
    predicate: 'restore-tested',
    value: null,
    objectId: null,
    status: 'unknown',
    explanation: 'An annual test is required. No dated result was supplied.',
    evidence: [
      cite(8, 'The IT Executive is to test restoring data from backup at least once a year.'),
    ],
    review: 'accepted',
  });
  fact('restore', 'it', 'authority', 'Restores data with Centre Manager approval.', restore);
  fact(
    'verify',
    'classhub',
    'description',
    'Check restored systems and data before use, on a computer off the centre network where possible.',
    cite(
      6,
      'Restored systems and data are to be checked before use, on a computer not connected to the centre network where possible.',
    ),
  );
  fact(
    'consult',
    'it',
    'description',
    'Check with the Centre Manager before reconnecting any device to the network.',
    cite(6, 'The IT Executive is to:'),
    cite(6, consulted),
  );
  fact(
    'records',
    'operations',
    'description',
    'With the front desk, check the restored class lists, attendance and pick-up details. Enter any changes recorded on paper.',
    reconcile,
  );
  fact(
    'normal',
    'director',
    'authority',
    'Approves returning systems to normal use after the checks.',
    normal,
    cite(6, 'Restored systems and data are to be checked before use'),
  );
  view = service.review(actor, id, {
    ...command(),
    organisationName,
    entities,
    claims,
    rationale:
      'Offline February pilot preparation from the two fictional sources. No independent review. No test result, data breach or approval is assumed.',
  });
  const { profile } = service.confirm(actor, id, {
    ...command(),
    acknowledgeUncertainties: true,
    exerciseNotes: [
      {
        topic: 'continuity',
        status: 'reported',
        detail:
          'Practise attendance and safe collection. The facilitator speaks for the Data Protection Officer only if consulted.',
      },
      {
        topic: 'restoration',
        status: 'reported',
        detail:
          'Distinguish restoring, checking paper changes, consulting before reconnection and approving normal use.',
      },
    ],
  });
  return {
    profileId: id,
    profileRevisionId: profile.profile.revisionId,
    profileHash: profile.contentHash,
    reviewRevision: view.draft.revision,
    reviewHash: view.contentHash,
  };
}

function pilotPlan({ target, profile }) {
  const family = familyContent[ransomwareFamilyId];
  const claims = new Map(profile.environment.claims.map((c) => [c.id, c.status]));
  const evidence = (ids) => ids.map((claimId) => ({ claimId, status: claims.get(claimId) }));
  const role = (roleId, personIds, ids) => ({ roleId, personIds, briefingEvidence: evidence(ids) });
  const message = (roleId, ids, ...questions) => ({ roleId, evidence: evidence(ids), questions });
  const item = (sender, headline, body, recipientRoleIds, kind = 'chat-message') => ({
    kind,
    sender,
    headline,
    body,
    recipientRoleIds,
  });
  function main(position, elapsedMinutes, decision, messages, artefacts, ...facilitatorNotes) {
    const expectedActions = [...new Set(messages.flatMap((m) => m.questions))];
    return {
      position,
      elapsedMinutes,
      event: family.events[position - 1],
      decision,
      messages,
      artefacts,
      expectedActions,
      evaluationCriteria: [...expectedActions],
      facilitatorNotes,
    };
  }
  const positions = [
    main(
      1,
      0,
      null,
      [
        message(lead, ['incident-lead'], 'establish-scope', 'check-personal-data'),
        message(ops, ['report'], 'establish-scope'),
        message(it, ['evidence'], 'preserve-evidence'),
      ],
      [
        item(
          'Front desk',
          'Two classes at the counter',
          'ClassHub will not open. We can see the class names on a printout, but cannot check the latest pick-up details.',
          [lead, ops],
          'phone-call',
        ),
        item(
          'Front desk',
          'ClassHub and shared files',
          'The attendance screen will not load. A tutor also cannot open the shared lesson files. What should we leave untouched?',
          [it],
          'helpdesk-ticket',
        ),
      ],
      'simulation-only',
      'entry-point-unknown',
      'grounded-clarifications-only',
    ),
    main(
      2,
      10,
      'containment',
      [
        message(lead, ['local', 'wide', 'escalate'], 'obtain-isolation-authority'),
        message(ops, ['dependency'], 'establish-scope'),
        message(it, ['backup', 'contain', 'local'], 'obtain-isolation-authority'),
      ],
      [
        item(
          'Tutor',
          'Classroom access',
          'My class has started. The shared lesson folder will not open here either. Can I use another computer?',
          [ops, it],
        ),
        item(
          'Front desk',
          'What can we use?',
          'A parent is asking about a make-up booking. We need to know which equipment we can use while you check ClassHub.',
          [lead, ops],
        ),
      ],
      'authority-not-availability',
      'no-observed-action',
    ),
    main(
      3,
      25,
      'minimum-continuity',
      [
        message(lead, ['continue'], 'select-minimum-working-set'),
        message(ops, ['paper', 'collection'], 'check-dependencies', 'select-minimum-working-set'),
        message(it, ['time', 'loss'], 'distinguish-target-and-estimate'),
      ],
      [
        item(
          'Front desk',
          'A change to collection',
          'Someone at the desk says a parent changed the collection arrangement this morning. The printed list does not show the change.',
          [ops, lead],
          'phone-call',
        ),
        item(
          'Tutor',
          'Next attendance check',
          'My class register is due. When can I tell the next tutor to expect ClassHub back?',
          [it],
        ),
      ],
      'targets-not-capabilities',
      'grounded-clarifications-only',
    ),
    main(
      4,
      55,
      null,
      [
        message(lead, ['restore', 'time'], 'verify-recovery-source'),
        message(ops, ['records'], 'check-dependencies'),
        message(it, ['copy', 'location', 'test', 'restore'], 'verify-recovery-source'),
      ],
      [
        item(
          'Front desk',
          'Changes since last night',
          'Several families changed arrangements today. How will we account for changes made after the last copy?',
          [ops, it],
        ),
        item(
          'Tutor',
          'Before the next class',
          'Parents are asking when online attendance will be available. Is there a time we can rely on?',
          [lead],
        ),
      ],
      'restore-evidence-unknown',
      'targets-not-capabilities',
    ),
    main(
      5,
      90,
      'authorised-restoration',
      [
        message(
          lead,
          ['normal', 'restore'],
          'obtain-restoration-authority',
          'record-owner-and-review-time',
        ),
        message(ops, ['records', 'paper'], 'check-dependencies'),
        message(it, ['verify'], 'validate-engineering-integrity'),
      ],
      [
        item(
          'Front desk',
          'The next shift is arriving',
          'My shift ends soon. The next colleague needs to know which register to use and what to do with changes on paper.',
          [lead, ops],
        ),
        item(
          'Tutor',
          'Another sign-in attempt?',
          'The next group wants to use the classroom computer. Can I try opening ClassHub again?',
          [it],
          'phone-call',
        ),
      ],
      'restoration-hold-valid',
      'no-observed-action',
    ),
  ];
  function follow(parent, option, artefact) {
    const point = positions[parent - 1];
    return {
      parent,
      option,
      event: followUpEvents[point.decision][option],
      response: 'information-only',
      elapsedMinutes: point.elapsedMinutes + 5,
      messages: point.messages.map((m) => ({ ...m, questions: [] })),
      expectedActions: [],
      evaluationCriteria: [],
      facilitatorNotes: ['no-observed-action'],
      artefacts: [artefact],
    };
  }
  return {
    profileId: target.profileId,
    profileRevisionId: target.profileRevisionId,
    profileHash: target.profileHash,
    objectives: [...family.decisions],
    scenario: {
      family: ransomwareFamilyId,
      systemId: 'classhub',
      serviceId: 'attendance',
      referenceClaimId: null,
      entryPoint: 'unknown',
      disruptionAtReference: true,
    },
    roles: [
      role(lead, ['manager', 'director'], ['alert-team', 'assess-data']),
      role(ops, ['operations'], ['desk']),
      role(it, ['it'], ['support', 'consult']),
    ],
    facilitatorSupplierIds: [],
    storyline: {
      threatActor: {
        name: 'Unidentified actor',
        profile:
          'Ransomware is one possibility. No attacker, entry point or access to personal data has been established.',
      },
      background: [
        'A handover between front desk shifts is due during the next few classes.',
        'Several parents have recently changed who collects their children. Tutors have been referring these changes to the front desk.',
      ],
    },
    positions,
    followUps: [
      follow(2, 'a', item('Front desk', deskQuery.headline, deskQuery.body, [lead, ops, it])),
      follow(
        2,
        'b',
        item(
          'Tutor',
          'Two different requests',
          'One colleague wants to change computers and another wants to wait. Who can clarify the limits for our classroom?',
          [lead, ops, it],
        ),
      ),
      follow(
        3,
        'a',
        item(
          'Tutor',
          'Late arrival',
          'A student has just arrived for a make-up lesson. The front desk needs the attendance change for the handover.',
          [lead, ops],
        ),
      ),
      follow(
        3,
        'b',
        item(
          'Front desk',
          'Two printed lists',
          'A second list has turned up at the counter. The collection details differ and the print times are hard to read.',
          [lead, ops],
        ),
      ),
      follow(
        5,
        'a',
        item(
          'Parent',
          'Change of collection time',
          'I am leaving work shortly. When can I expect an update about the change I requested this morning?',
          [lead, ops],
          'voicemail',
        ),
      ),
      follow(
        5,
        'b',
        item(
          'Tutor',
          'Change of shift',
          'My colleague is about to take over and wants a restart time. Who will tell us when we can use ClassHub?',
          [lead, ops, it],
        ),
      ),
    ],
  };
}

function replayProposal(job, file) {
  const bytes = readFileSync(file);
  assert(
    digest(bytes) === '3934709d11990a388b65786b9440908d9c43ccf45826f8d866fff8c73174bd9b',
    'Expected the original 26 December package receipt.',
  );
  const { output, saved, failed, promptVersion, schemaVersion } = JSON.parse(bytes);
  assert(saved && !failed && schemaVersion === 'family-notes-1');
  assert.equal(
    promptVersion,
    generationPromptVersionFor(job.profile, job.familyId, 'decision-evidence-4'),
  );
  // Rebind only the fresh copy to the checked profile. Keep the original receipt unchanged.
  const { profileId, profileRevisionId, profileHash } = job.target;
  return { ...output, profileId, profileRevisionId, profileHash };
}

function checkMaterial(preview, expected, revised = false) {
  const { title, objectives, scenario, roles, briefing, injects } = preview;
  const content = { title, objectives, scenario, roles, briefing, injects };
  let material = JSON.stringify(content, (key, value) =>
    key === 'revisionId' ? undefined : value,
  );
  const hash = digest(material);
  if (revised) {
    // Compare every other byte with the reviewed exercise, including the other 32 role views.
    const scope = injects.find((i) => i.id === 'position-2');
    const changed = restrictionActions['verify-contact-route'];
    const earlier = internalReviewActions['verify-contact-route'];
    assert.ok(scope.roleBodies.find((r) => r.roleId === ops).body.includes(changed[0]));
    assert.ok(scope.expectedActions.includes(changed[1]));
    assert.ok(scope.evaluationCriteria.includes(changed[2]));
    changed.forEach((field, i) => {
      assert.equal(material.split(field).length, 2);
      material = material.replace(field, earlier[i]);
    });
  }
  assert.equal(
    digest(material),
    expected,
    'The material has changed since rehearsal. Review and rehearse the changes before staging.',
  );
  return hash;
}

function checkDraft(view, profile, replay, revised) {
  const { draft, preview, coverage } = view;
  assert.equal(draft.status, 'review');
  assert.equal(draft.runId, null);
  assert.equal(
    draft.branchWordingVersion,
    replay && !revised ? 'decision-evidence-4' : 'decision-evidence-5',
  );
  assert.equal(
    draft.preparation.exercisedPlanSourceId,
    profile.sources.find((s) => s.kind === 'irp').id,
  );
  assert.deepEqual([...draft.reviews, ...draft.followUpReviews], Array(11).fill('pending'));
  assert.deepEqual(coverage, []);
  assert.deepEqual(reconnectionChecks(draft, profile), []);
  const { injects, roles } = preview;
  assert.equal(injects.length, 11);
  assert.equal(roles.length, 3);
  assert.equal(injects.filter((i) => i.followUpOf?.response === 'information-only').length, 6);
  assert.deepEqual(
    injects.filter((i) => i.decisionPoint).map((i) => i.position),
    [2, 3, 5],
  );
  const bodies = injects.flatMap((i) => i.roleBodies);
  assert.equal(bodies.length, 33);
  const forRole = (position, roleId) =>
    injects.find((i) => i.id === 'position-' + position).roleBodies.find((m) => m.roleId === roleId)
      .body;
  const privacy = 'Who would you ask to check whether personal data is affected, and when?';
  assert.deepEqual(
    bodies.filter((m) => m.body.includes(privacy)).map((m) => m.roleId),
    [lead],
  );
  assert.ok(forRole(1, lead).includes(privacy));
  const briefing = (roleId) => roles.find((r) => r.id === roleId).briefing;
  assert.match(briefing(lead), /High.*full incident response team/);
  assert.match(briefing(lead), /Data Protection Officer.*Assesses whether personal data/);
  assert.match(briefing(it), /Check with the Centre Manager before reconnecting/);
  assert.doesNotMatch(briefing(ops), /Data Protection Officer|before reconnecting/);
  for (const role of replay ? [lead] : [lead, it])
    assert.match(forRole(2, role), /Which connections, if any, should we restrict\?/);
  for (const role of playerRoles) {
    assert.equal(
      forRole('2-a', role).includes('Can we keep using the front desk computer?'),
      !replay || role !== lead,
    );
    assert.doesNotMatch(forRole('2-a', role), /Which connections, if any/);
  }
  const reconnect = 'Who needs to be involved before reconnecting?';
  assert.deepEqual(
    bodies.filter((m) => m.body.includes(reconnect)).map((m) => m.roleId),
    [it],
  );
  assert.ok(forRole(5, it).includes(reconnect));
  assert.doesNotMatch(forRole(5, it), /Centre Manager/i);
  assert.match(forRole(5, lead), /Director.*Approves returning systems to normal use/);
  assert.match(forRole(5, ops), /front desk.*restored class lists/);
  assert.doesNotMatch(forRole(5, ops), /before reconnecting/);
  assert.doesNotMatch(
    bodies.map((m) => m.body).join('\n'),
    /stay off|approve reconnecting|approval to reconnect|data protection officer|\bDPO\b|check with the Centre Manager before reconnecting/i,
  );
  return checkMaterial(preview, replay ? aiPilot : backup, revised);
}

// Rehearsals get a fresh, checked copy, never the facilitator's saved pilot.
export function withPilot(receipt, run) {
  return prepare(undefined, false, receipt, run);
}

export function withRevisedPilot(receipt, run) {
  assert(receipt);
  return prepare(undefined, false, receipt, run, true);
}

async function prepare(directory, profileOnly, receipt, run, revised = false) {
  const store = new Store(directory ? join(directory, 'ttx.sqlite') : ':memory:');
  try {
    const actor = { id: 'demo-facilitator', role: 'facilitator', displayName: 'Demo facilitator' };
    if (directory) {
      initialiseDemo(store, directory);
      initialisePackagePlayers(store, directory);
    } else store.addActor(actor, actor.id, 'not-a-login');
    const target = await profileFromSources(store, actor);
    if (directory)
      writeFileSync(join(directory, 'package-target.json'), JSON.stringify(target), {
        flag: 'wx',
        mode: 0o600,
      });
    if (profileOnly) {
      assert.equal(store.generation.list().length, 0);
      return;
    }
    // Go through normal validation. Offline replay incurs no provider usage.
    const service = new GenerationService(store, target, true);
    const queued = service.generate(actor, { ...target, commandId: randomUUID() }).draft;
    const { id } = queued;
    if (receipt && !revised) {
      // Historical regression runs must still reconstruct the original wording in memory.
      assert(!directory);
      store.transaction(() =>
        store.generation.save(
          {
            ...queued,
            revision: queued.revision + 1,
            branchWordingVersion: 'decision-evidence-4',
          },
          'historical-replay',
        ),
      );
    }
    const job = service.claim();
    assert.equal(job.id, id);
    const output = receipt ? replayProposal(job, receipt) : pilotPlan(job);
    assert.ok(
      service.complete({ id, failed: false, output, inputTokens: -1, outputTokens: -1 }).saved,
    );
    const view = service.get(actor, id);
    assert.equal(view.draft.status, 'review', view.draft.error);
    if (receipt)
      checkMaterial(
        view.preview,
        '71352e07b0c26ec7e631fcfd9ab888633a27d4c77e87bd875528de26a18c92f6',
        revised,
      );
    let ready = service.reviewPreparation(actor, id, {
      commandId: randomUUID(),
      expectedRevision: view.draft.revision,
      expectedHash: view.hash,
      roles: view.draft.plan.roles,
      preparation: {
        sharedEvidence: [],
        exercisedPlanSourceId: job.profile.sources.find((s) => s.kind === 'irp').id,
      },
    });
    if (receipt) {
      // Reproduce the single copy edit after checking the untouched proposal.
      const followUp = ready.draft.plan.followUps.find((f) => f.parent === 2 && f.option === 'a');
      assert.equal(followUp.artefacts.length, 1);
      assert.equal(followUp.artefacts[0].sender, 'Front desk');
      ready = service.reviewFollowUp(actor, id, {
        commandId: randomUUID(),
        expectedRevision: ready.draft.revision,
        expectedHash: ready.hash,
        followUp: { ...followUp, artefacts: [{ ...followUp.artefacts[0], ...deskQuery }] },
        decision: 'pending',
      });
    }
    const hash = checkDraft(ready, job.profile, !!receipt, revised);
    if (revised) assert.equal(hash, contactPilot, 'Review any further exercise changes first.');
    if (run) return await run({ store, actor, service, ready });
    return hash;
  } finally {
    store.close();
  }
}

if (import.meta.main) await main();

async function main() {
  const [, , mode, path, destination] = argv;
  if (mode === '--contact') {
    assert(path && isAbsolute(path) && (argv.length === 4 || argv.length === 5));
    const hash = await withRevisedPilot(path);
    if (destination !== undefined) {
      assert(isAbsolute(destination) && !existsSync(destination), 'Use a new absolute folder.');
      const directory = prepareDataDirectory(
        destination,
        fileURLToPath(new URL('../', import.meta.url)),
      );
      writeFileSync(join(directory, 'ttx.sqlite'), '', { flag: 'wx', mode: 0o600 });
      assert.equal(await prepare(directory, false, path, undefined, true), hash);
    }
    log('Recompiled original proposal with 2A edit and clarified Update 2. SHA-256:', hash);
    log(destination ? 'All 11 entries await facilitator review.' : 'In-memory check only.');
    return;
  }
  if (mode !== undefined) {
    assert(
      ['--prepare', '--prepare-profile', '--check-ai'].includes(mode) &&
        path &&
        isAbsolute(path) &&
        argv.length === 4,
      'Supply a new absolute folder for --prepare or --prepare-profile, or an absolute receipt path for --check-ai.',
    );
    if (mode !== '--check-ai')
      assert(!existsSync(path), 'Choose a new directory. Never reuse an exercise or archive.');
  }
  // Check the sources and the built compiler before creating any runtime files.
  const profileOnly = mode === '--prepare-profile';
  const receipt = mode === '--check-ai' ? path : undefined;
  await prepare(undefined, profileOnly, receipt);
  if (path && !receipt) {
    const directory = prepareDataDirectory(path, fileURLToPath(new URL('../', import.meta.url)));
    writeFileSync(join(directory, 'ttx.sqlite'), '', { flag: 'wx', mode: 0o600 });
    await prepare(directory, profileOnly);
  }
  if (profileOnly) log('Checked both PDFs. Profile only: no exercise or AI request created.');
  else if (receipt)
    log('First AI proposal and 2A edit verified in memory. Rehearsed content SHA-256:', aiPilot);
  else {
    log('Authored backup SHA-256:', backup);
    log(
      'Checked both PDFs and 33 role messages.',
      path ? 'All 11 entries await facilitator review.' : 'In-memory check only.',
    );
  }
}
