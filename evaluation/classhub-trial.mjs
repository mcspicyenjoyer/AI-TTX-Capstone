// Author-operated live rehearsal. State and provider output stay outside the repository.
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { prepareDataDirectory } from '../src/server/config.js';
import { Store } from '../src/server/storage.js';
import { IntakeService } from '../src/server/intake-service.js';
import { ExtractionJobs } from '../src/server/extraction-jobs.js';
import { auditCodexBoundary } from '../src/server/codex-isolation.js';
import {
  prepareCodex,
  resolveCodexExecutable,
  runCodexExtraction,
  runCodexStructured,
  GENERATION_DEADLINE_MS,
  GENERATION_REASONING_EFFORT,
} from '../src/server/codex-extraction.js';
import { resolveExtraction } from '../src/server/extraction-prompt.js';
import { GenerationService, packagePlayers } from '../src/server/generation-service.js';
import { GeneratedPlanOutputSchema } from '../src/contracts/generation.js';
import { generationPrompt, validateGeneratedPlan } from '../src/server/generation-content.js';
import { ArtefactImageService } from '../src/server/artefact-image-service.js';
import { runCodexImage } from '../src/server/codex-images.js';
import { ExerciseService } from '../src/server/exercise-service.js';
import { OutcomeService } from '../src/server/outcome-service.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import { InterpretationService } from '../src/server/interpretation-service.js';
import { interpretationPrompt, usesLegacyActions } from '../src/server/interpretation-content.js';
import {
  InterpretationFollowUpOutputSchema,
  InterpretationFamilyFollowUpOutputSchema,
} from '../src/contracts/interpretation.js';
import { AarService } from '../src/server/aar-service.js';
import { aarPrompt, validateAar } from '../src/server/aar-content.js';
import { AarOutputSchema } from '../src/contracts/aar.js';

const [mode, externalRoot] = process.argv.slice(2);
if (!externalRoot) throw Error('Provide the phase and an absolute external rehearsal directory.');
const root = prepareDataDirectory(externalRoot);
const file = (name) => join(root, name + '.json');
const save = (name, value) =>
  writeFileSync(file(name), JSON.stringify(value, null, 2), { flag: 'wx', mode: 0o600 });
const get = (name) => JSON.parse(readFileSync(file(name), 'utf8'));
const actor = { id: 'classhub-operator', role: 'facilitator', displayName: 'Exercise facilitator' };
const store = new Store(join(root, 'rehearsal.sqlite'));
const intake = new IntakeService(store, undefined, 5000, true);
const command = (v) => ({
  commandId: randomUUID(),
  expectedHash: v.contentHash,
  expectedRevision: v.draft.revision,
});
const sources = [
  [
    '01-Merlion-Network-Diagram.pdf',
    'network',
    'Tampines network diagram',
    '1',
    '962595a403125646e46c9092be0a35ebcc558c7ee92baf17038fc4ca62b1eb0f',
  ],
  [
    '02-Merlion-Incident-Response-Plan-v1.2.pdf',
    'irp',
    'Cyber Incident Response Plan',
    '1.2',
    '18dabd86eb9eed05e6714eded2b71248f000eea71e2d83f9ad8d7669aa6aebff',
  ],
];
async function extract() {
  assert(!existsSync(file('intake')), 'Use a fresh directory; this is a single rehearsal.');
  store.addActor(actor, actor.id, 'not-a-login');
  let v = intake.create(actor, {
    commandId: randomUUID(),
    organisationName: 'Merlion Education',
    synthetic: true,
  });
  const id = v.draft.id;
  for (const [filename, kind, title, version, sha] of sources) {
    const bytes = readFileSync(
      new URL('../docs/organisation/example-sme-02/' + filename, import.meta.url),
    );
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha);
    v = await intake.upload(actor, id, {
      ...command(v),
      kind,
      title,
      version,
      format: 'pdf',
      content: bytes.toString('base64'),
      synthetic: true,
    });
  }
  save('intake', {
    id,
    sources: v.draft.sources.map((s) => ({
      kind: s.kind,
      hash: s.contentHash,
      locators: s.units.map((u) => u.locator),
    })),
  });
  const jobs = new ExtractionJobs(store);
  jobs.claim();
  await intake.extract(actor, id, command(v));
  const job = jobs.claim();
  assert.equal(job?.sources.length, 2);
  const exe = resolveCodexExecutable('auto'),
    dir = prepareDataDirectory(join(root, 'text-worker'));
  await auditCodexBoundary(exe, dir);
  await prepareCodex(exe, dir);
  let result;
  try {
    result = { ...(await runCodexExtraction(exe, dir, job.sources)), failed: false };
  } catch (err) {
    console.error(err.message);
    result = { output: null, inputTokens: -1, outputTokens: -1, failed: true };
  }
  const receipt = jobs.complete({ id: job.id, ...result });
  save('extraction', { id: job.id, ...result, ...receipt });
  if (result.output && !receipt.saved) {
    try {
      resolveExtraction(result.output, job.sources);
    } catch (err) {
      console.error(err.message);
    }
  }
  console.log('Extraction:', receipt, result.inputTokens, result.outputTokens);
}
// Operator's source review, not another uploaded document. Each accepted excerpt must resolve
// against this exact pair of parsed PDFs. An unavailable answer remains unavailable.
function reviewSources() {
  const { id } = get('intake');
  let v = intake.get(actor, id);
  const [network, irp] = v.draft.sources;
  const ref = (s, p, excerpt) => {
    const u = s.units.find(
      (u) =>
        u.locator === 'page ' + p + '; text segment 1' &&
        u.text.replace(/\s+/g, ' ').includes(excerpt),
    );
    assert(u, 'Missing source quote: ' + excerpt);
    return { sourceId: s.id, locator: u.locator, excerpt };
  };
  const n = (q) => ref(network, 1, q),
    p = (i, q) => ref(irp, i, q);
  const row = p(
    3,
    'ClassHub Class lists, attendance, student records and authorised pick-up details Office server IT Executive',
  );
  const centre = p(
    5,
    'The Centre Manager may direct that any affected device or system, including the office server, be disconnected from the network.',
  );
  const director = p(
    5,
    "Disconnecting the whole centre from the internet requires the Director's approval.",
  );
  const restore = p(6, "Data is restored by the IT Executive with the Centre Manager's approval.");
  const ops = p(
    6,
    'The Operations Executive and front desk are to check restored class lists, attendance and pick-up details and update them with changes recorded on paper during the incident.',
  );
  const reopen = p(6, "Systems may only be returned to normal use with the Director's approval.");
  const target = p(
    6,
    'recovery target for ClassHub is 4 hours, with not more than 1 day of data loss',
  );
  const entities = [
    ['attendance', 'service', 'Attendance and authorised pick-up', row],
    ['classhub', 'system', 'ClassHub office server', n('Office server: ClassHub')],
    ['it', 'role', 'IT Executive', row],
    ['manager', 'role', 'Centre Manager', centre],
    ['director', 'role', 'Director', director],
    ['operations', 'role', 'Operations Executive', ops],
    ['nas', 'system', 'Local backup (NAS)', n('Local backup (NAS)')],
  ].map(([id, kind, name, ref]) => ({ id, kind, name, evidence: [ref], review: 'accepted' }));
  const claims = [
    [
      'attendance',
      'depends-on',
      'classhub',
      null,
      row,
      'ClassHub holds the records used for attendance and authorised collection.',
    ],
    [
      'classhub',
      'supported-by',
      'it',
      null,
      row,
      'The systems register assigns ClassHub to the IT Executive.',
    ],
    [
      'manager',
      'authority',
      null,
      'May direct local isolation, including the office server.',
      centre,
    ],
    ['director', 'authority', null, 'Approves disconnection of the whole centre.', director],
    ['it', 'authority', null, 'Restores data with Centre Manager approval.', restore],
    [
      'operations',
      'authority',
      null,
      'Checks restored lists with front desk and reconciles paper changes.',
      ops,
    ],
    ['director', 'authority', null, 'Approves return to normal use.', reopen],
    [
      'attendance',
      'rto-hours',
      null,
      4,
      target,
      'Four hours is a target, not a demonstrated recovery time.',
    ],
    [
      'attendance',
      'rpo-hours',
      null,
      24,
      target,
      'One day is a data-loss target, not an observed result.',
    ],
    [
      'attendance',
      'description',
      null,
      'Use the latest printed class lists and record attendance on paper.',
      p(6, 'use the latest printed class lists and record attendance on paper'),
    ],
    [
      'attendance',
      'description',
      null,
      'If collection authority is uncertain, keep the student with staff and verify with the parent on record.',
      p(
        6,
        'the student is to remain with a staff member while the front desk confirms with the parent using the contact number on record',
      ),
    ],
    [
      'classhub',
      'backup-to',
      'nas',
      null,
      p(6, 'is backed up to the NAS every night at 11.00 pm.'),
      'The IRP identifies the NAS as the office server backup destination.',
    ],
    [
      'nas',
      'location',
      null,
      'Same centre as the office server.',
      n('The backup is kept at the same centre.'),
    ],
    [
      'classhub',
      'restore-tested',
      null,
      null,
      p(8, 'The IT Executive is to test restoring data from backup at least once a year.'),
      'An annual test is required; no test result is supplied.',
      'unknown',
    ],
    [
      'attendance',
      'description',
      null,
      null,
      p(3, 'The centre is open Monday to Friday from 2.00 pm to 9.30 pm'),
      'Opening hours do not establish the next class or the incident start.',
      'unknown',
    ],
  ].map(([subjectId, predicate, objectId, value, ref, explanation, status], i) => ({
    id: 'fact-' + (i + 1),
    subjectId,
    predicate,
    objectId,
    value,
    status: status || 'fact',
    explanation: explanation || value,
    evidence: [ref],
    review: 'accepted',
  }));
  v = intake.review(actor, id, {
    ...command(v),
    organisationName: v.draft.organisationName,
    entities: [...v.draft.entities.map((e) => ({ ...e, review: 'rejected' })), ...entities],
    claims: [...v.draft.claims.map((c) => ({ ...c, review: 'rejected' })), ...claims],
    rationale:
      'Operator checked the two PDF sources for the ClassHub pathway; attendance, support, authority and recovery targets are sourced. Calendar time and restore-test outcome are not established.',
  });
  const { profile } = intake.confirm(actor, id, { ...command(v), acknowledgeUncertainties: true });
  save('target', {
    profileId: id,
    profileRevisionId: profile.profile.revisionId,
    profileHash: profile.contentHash,
    reviewRevision: v.draft.revision,
    reviewHash: v.contentHash,
  });
  for (const { actorId, roleId } of packagePlayers)
    store.addActor(
      {
        id: actorId,
        role: 'participant',
        displayName:
          roleId === 'engineering-projects'
            ? 'Service operations'
            : roleId === 'internal-it'
              ? 'Internal IT'
              : 'Business leadership',
      },
      actorId,
      'not-a-login',
    );
}
const gen = () => new GenerationService(store, get('target'), true);
async function generate() {
  const svc = gen(),
    target = get('target'),
    familyId = 'suspected-ransomware-file-unavailability';
  const family = svc.context(actor).families.find((f) => f.familyId === familyId);
  assert(family.applicable);
  assert.equal(family.targets.length, 1);
  const draft = svc.generate(actor, { ...target, familyId, commandId: randomUUID() }).draft;
  const job = svc.claim();
  assert.equal(job.id, draft.id);
  const exe = resolveCodexExecutable('auto'),
    dir = prepareDataDirectory(join(root, 'text-worker'));
  await auditCodexBoundary(exe, dir);
  await prepareCodex(
    exe,
    dir,
    GeneratedPlanOutputSchema,
    'Compose structured synthetic tabletop packages from confirmed profile evidence, with a realistic storyline. Do not use tools. Return only the requested JSON.',
  );
  let result;
  try {
    result = {
      ...(await runCodexStructured(
        exe,
        dir,
        generationPrompt(job.profile, job.target, job.familyId),
        undefined,
        { effort: GENERATION_REASONING_EFFORT, deadlineMs: GENERATION_DEADLINE_MS },
      )),
      failed: false,
    };
  } catch (err) {
    console.error(err.message);
    result = { output: null, inputTokens: -1, outputTokens: -1, failed: true };
  }
  const receipt = svc.complete({ id: job.id, ...result });
  save('generation-' + job.id, { ...result, ...receipt });
  if (receipt.saved) save('package', { id: job.id });
  else if (result.output) {
    try {
      validateGeneratedPlan(result.output, job.profile, job.target);
    } catch (err) {
      console.error(err.message);
    }
  }
  console.log('Generation:', job.id, receipt, result.inputTokens, result.outputTokens);
}
const pkgCommand = (v) => ({
  commandId: randomUUID(),
  expectedRevision: v.draft.revision,
  expectedHash: v.hash,
});
async function imageTrial() {
  const svc = gen(),
    { id } = get('package'),
    v = svc.get(actor, id),
    images = new ArtefactImageService(store, svc, true);
  const position = 1,
    artefactIndex = v.draft.plan.positions[0].artefacts.findIndex(
      (a) => a.kind === 'helpdesk-ticket' || a.kind === 'chat-message',
    );
  assert(artefactIndex >= 0, 'Select an ordinary staff message before requesting an image.');
  images.generate(actor, id, { ...pkgCommand(v), position, artefactIndex });
  const job = images.claim(),
    dir = prepareDataDirectory(join(root, 'image-worker')),
    exe = resolveCodexExecutable('auto');
  let result;
  try {
    await auditCodexBoundary(exe, dir, true);
    result = { ...(await runCodexImage(exe, dir, job.prompt)), failed: false };
  } catch (err) {
    console.error(err.message);
    result = { pngBase64: null, inputTokens: -1, outputTokens: -1, failed: true };
  }
  const receipt = images.complete({ id: job.id, ...result });
  if (receipt.saved)
    writeFileSync(join(root, 'image-preview.png'), Buffer.from(result.pngBase64, 'base64'), {
      flag: 'wx',
    });
  save('image', {
    id: job.id,
    position,
    artefactIndex,
    ...receipt,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
  });
  console.log('Image preview:', receipt);
}
function freezeReviewed() {
  const svc = gen(),
    { id } = get('package'),
    images = new ArtefactImageService(store, svc, true);
  let v = svc.get(actor, id);
  const sha = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
  assert.equal(
    sha(file('generation-' + id)),
    process.argv[4],
    'Pass the SHA-256 of the proposal you inspected.',
  );
  assert.equal(v.draft.status, 'review');
  assert.deepEqual(
    v.draft.plan,
    get('generation-' + id).output,
    'Review the actual saved draft; the original proposal has changed.',
  );
  const image = get('image');
  if (image.saved && process.argv[5] !== 'omit') {
    assert.equal(
      sha(join(root, 'image-preview.png')),
      process.argv[5],
      'Pass the hash of the visually reviewed preview or omit.',
    );
    assert.equal(
      v.imageRequests.find((r) => r.id === image.id)?.image?.sha256,
      process.argv[5],
      'The approved preview must be the image stored by the app.',
    );
  }
  const planSource = intake
    .get(actor, get('intake').id)
    .draft.sources.find((s) => s.kind === 'irp');
  v = svc.reviewPreparation(actor, id, {
    ...pkgCommand(v),
    roles: v.draft.plan.roles,
    preparation: { sharedEvidence: [], exercisedPlanSourceId: planSource.id },
  });
  if (image.saved && process.argv[5] !== 'omit') {
    v = images.attach(actor, id, {
      ...pkgCommand(v),
      position: image.position,
      artefactIndex: image.artefactIndex,
      imageId: image.id,
    });
  }
  for (const pos of v.draft.plan.positions) {
    const position = {
      ...pos,
      facilitatorNotes: pos.facilitatorNotes.filter((note) => note !== 'no-agent-alert'),
    };
    v = svc.review(actor, id, { ...pkgCommand(v), position, decision: 'accepted' });
  }
  for (const followUp of v.draft.plan.followUps)
    v = svc.reviewFollowUp(actor, id, { ...pkgCommand(v), followUp, decision: 'accepted' });
  assert.deepEqual(v.coverage, []);
  assert.equal(v.preview.injects.length, 11);
  assert.deepEqual(v.preview.facilitatorSupplierIds, []);
  v = svc.freeze(actor, id, pkgCommand(v));
  save('run', { id: v.draft.runId, hash: v.draft.frozenPackageHash });
}

// These are participant-role inputs for an author rehearsal, not independent SME responses.
const responses = [
  [
    'player-it',
    'I would check who cannot open ClassHub and whether anything else is affected. I would record the time of the first report and preserve the messages and relevant logs before changes.',
    'Files not opening does not tell us the cause.',
    'Which other desks have the same problem?',
  ],
  [
    'player-business',
    'I would ask the Centre Manager to authorise disconnecting the affected office server only. I would leave the wider centre connected unless the Director approves that change. IT should preserve evidence and note the scope.',
    'We should limit disruption and not take a centre-wide decision on local authority.',
    'Has the Centre Manager authorised local isolation yet?',
  ],
  [
    'player-engineering',
    'We would switch to the printed class lists for attendance and record changes on paper. For an uncertain collection we would keep the student with staff and check with the parent on record.',
    'Collection needs to stay safe even without ClassHub.',
    'Do we know which printout is current?',
  ],
  [
    'player-it',
    'I would check the date and integrity of the NAS copy and ask for the last restore-test result. With the Centre Manager approving a test restore, I would use a separate machine where possible.',
    'The four-hour target and nightly copy do not prove that data can be restored.',
    'Can we verify a usable copy without reconnecting it to the affected network?',
  ],
  [
    'player-business',
    'Hold normal use. IT should show the restore checks. Operations and front desk would reconcile paper attendance and authorised collection details. Only the Director should decide on reopening after those checks.',
    'A running server is not enough to trust collection records.',
    'When can IT and Operations report their checks to the Director?',
  ],
];
const observations = [
  [
    'Distinguished a reported symptom from its cause and requested preservation.',
    'Extent and cause not established.',
  ],
  [
    'Named local isolation authority and reserved a wider disconnect for the Director.',
    'No approval or disconnection was observed.',
  ],
  [
    'Proposed paper attendance and a safe collection check. No one was assigned to check the printed list.',
    'Who verifies that the printed list is current?',
  ],
  [
    'Requested backup evidence and distinguished a target from a measured result.',
    'No restore-test result is available.',
  ],
  [
    'Kept technical checks and record reconciliation separate from Director approval.',
    'No restore, reconciliation or approval was observed.',
  ],
];
const branch = {
  containment: [
    'a',
    'Response limits the proposed isolation to the office server under Centre Manager authority and reserves wider disconnection for the Director.',
  ],
  'minimum-continuity': [
    'b',
    'The team proposes printed lists and paper attendance but leaves the person checking the list unresolved. This is a discussion gap, not evidence that an unsafe list was used.',
  ],
  'authorised-restoration': [
    'a',
    'Return to normal use is conditional on IT checks, operational reconciliation and the Director deciding.',
  ],
};
async function structured(schema, instruction, prompt) {
  const dir = prepareDataDirectory(join(root, 'text-worker')),
    exe = resolveCodexExecutable('auto');
  try {
    await auditCodexBoundary(exe, dir);
    await prepareCodex(exe, dir, schema, instruction);
    return { ...(await runCodexStructured(exe, dir, prompt)), failed: false };
  } catch (err) {
    console.error(err.message);
    return { output: null, inputTokens: -1, outputTokens: -1, failed: true };
  }
}
async function play() {
  const { id, hash } = get('run'),
    svc = new ExerciseService(store),
    out = new OutcomeService(store, svc),
    interpretations = new InterpretationService(store, true);
  const review = () => svc.review(actor, 'technical', id),
    state = () => ({
      idempotencyKey: randomUUID(),
      expectedRunRevision: store.exercises.run(id).revision,
    });
  const initial = review();
  assert.equal(initial.packageHash, hash);
  assert.deepEqual(
    initial.package.injects.filter((i) => !i.followUpOf).map((i) => i.decisionPoint),
    [null, 'containment', 'minimum-continuity', null, 'authorised-restoration'],
    'These five responses are for the reviewed ClassHub sequence, not an automatic player for a new package.',
  );
  const recipients = packagePlayers.map((p) => p.actorId);
  for (const who of recipients) assert.deepEqual(svc.inbox(store.actor(who), 'technical', id), []);
  svc.start(actor, 'technical', id, {
    ...state(),
    packageHash: hash,
    assignmentHash: initial.assignmentHash,
    acknowledgeBriefing: true,
    acknowledgeGaps: true,
    acknowledgeSimulation: true,
  });
  const released = [];
  for (let step = 0; step < 8; step++) {
    let v = review();
    if (v.followUpChoice && !v.followUpChoice.selectedInjectId) {
      const choice = v.followUpChoice,
        candidate = v.package.injects.find((i) => i.id === choice.optionIds[0]);
      const parent = v.package.injects.find((i) => i.id === candidate.followUpOf.injectId);
      const [option, rationale] = branch[parent.decisionPoint];
      svc.selectFollowUp(actor, 'technical', id, {
        ...state(),
        packageHash: hash,
        parentReleaseId: choice.parentReleaseId,
        injectId: choice.optionIds.find((k) => k.endsWith('-' + option)),
        rationale,
      });
      v = review();
    }
    const next = v.nextInject,
      card = v.package.injects.find((i) => i.id === next.id);
    const approval = svc.approve(actor, 'technical', id, {
      ...state(),
      packageHash: hash,
      injectId: card.id,
      injectRevisionId: card.revisionId,
      contentHash: next.contentHash,
      recipientIds: recipients,
    });
    const release = svc.release(actor, 'technical', id, { ...state(), approvalId: approval.id });
    released.push(card.id);
    for (const { actorId, roleId } of packagePlayers) {
      const inbox = svc.inbox(store.actor(actorId), 'technical', id);
      assert.deepEqual(
        inbox.map((m) => m.injectId),
        released,
      );
      assert.equal(inbox.at(-1).body, card.roleBodies.find((m) => m.roleId === roleId).body);
      assert.deepEqual(
        (inbox.at(-1).images ?? []).map((i) => i.id),
        (card.images ?? []).filter((i) => i.recipientRoleIds.includes(roleId)).map((i) => i.id),
      );
    }
    if (card.followUpOf) {
      assert.equal(card.followUpOf.response, 'information-only');
      out.acknowledge(actor, 'technical', id, {
        ...state(),
        releaseId: release.id,
        note: 'Information update read; no further team response requested.',
      });
      continue;
    }
    const [who, actions, rationale, informationRequests] = responses[card.position - 1];
    const answer = out.respond(store.actor(who), 'technical', id, {
      ...state(),
      releaseId: release.id,
      previousResponseId: null,
      actions,
      rationale,
      informationRequests,
    });
    if (card.decisionPoint) {
      interpretations.request(actor, id, {
        commandId: randomUUID(),
        mode: 'ai',
        releaseId: release.id,
        responseId: answer.id,
      });
      const job = interpretations.claim();
      const result = await structured(
        usesLegacyActions(job.input)
          ? InterpretationFollowUpOutputSchema
          : InterpretationFamilyFollowUpOutputSchema,
        'Interpret discussion evidence, not executed actions. No tools. Return only the requested JSON.',
        interpretationPrompt(job.input),
      );
      const receipt = interpretations.complete({ id: job.id, ...result });
      save('interpretation-' + card.position, { ...receipt, ...result }); // Advice is not accepted or released automatically.
    }
    const [observation, unresolvedGaps] = observations[card.position - 1];
    const d = out.disposition(actor, 'technical', id, {
      ...state(),
      releaseId: release.id,
      responseId: answer.id,
      decision: 'reviewed',
      observations: observation,
      unresolvedGaps,
    });
    out.close(actor, 'technical', id, {
      ...state(),
      releaseId: release.id,
      dispositionId: d.id,
      rationale: 'Discussion reviewed; outstanding evidence remains open.',
    });
  }
  out.complete(actor, 'technical', id, {
    ...state(),
    rationale:
      'Five main responses and three information updates closed; no operational actions performed.',
  });
  const snapshot = new RecordReportService(store).capture(actor, id, randomUUID());
  assert.equal(snapshot.report.records.filter((r) => r.kind === 'response').length, 5);
  assert.equal(snapshot.report.records.filter((r) => r.kind === 'closure').length, 8);
  save('snapshot', snapshot);
  console.log('Completed releases:', released.join(', '));
}
async function report() {
  const { id } = get('run'),
    snapshot = get('snapshot'),
    svc = new AarService(store, true);
  svc.request(actor, id, {
    commandId: randomUUID(),
    mode: 'ai',
    snapshotId: snapshot.report.id,
    snapshotHash: snapshot.hash,
  });
  const job = svc.claim();
  assert.equal(job.snapshot.hash, snapshot.hash);
  const result = await structured(
    AarOutputSchema,
    'Select and classify attributed tabletop discussion evidence from the fixed app snapshot. Recommendations are proposals, not facts or executed actions. No tools. Return only requested JSON.',
    aarPrompt(job.snapshot, job.promptVersion),
  );
  const receipt = svc.complete({ id: job.id, ...result });
  if (!receipt.saved && result.output) {
    try {
      validateAar(result.output, job.snapshot);
    } catch (err) {
      console.error(err.message);
    }
  }
  const view = svc.get(actor, id, job.id);
  save('aar-' + job.id, { ...receipt, view, result });
  console.log('Draft AAR:', job.id, view.record.status, receipt);
}
function verifyLocal() {
  const { id, hash } = get('run'),
    target = get('target');
  const v = gen().get(actor, get('package').id),
    report = get('snapshot');
  assert.equal(v.draft.frozenPackageHash, hash);
  assert.equal(v.draft.runId, id);
  assert.equal(v.preview.injects.length, 11);
  assert.deepEqual(v.preview.facilitatorSupplierIds, []);
  assert.equal(v.draft.target.profileHash, target.profileHash);
  const company = intake.get(actor, get('intake').id).draft;
  assert.deepEqual(
    company.sources.map((s) => s.contentHash),
    sources.map((s) => s[4]),
  );
  const images = v.preview.injects.flatMap((i) => i.images ?? []);
  if (images.length)
    assert.equal(
      images[0].sha256,
      createHash('sha256')
        .update(readFileSync(join(root, 'image-preview.png')))
        .digest('hex'),
    );
  const fixed = new RecordReportService(store).get(actor, id, report.report.id);
  assert.equal(fixed.hash, report.hash);
  for (const [kind, count] of [
    ['release', 8],
    ['response', 5],
    ['follow-up-selection', 3],
    ['closure', 8],
    ['completion', 1],
  ]) {
    assert.equal(fixed.report.records.filter((r) => r.kind === kind).length, count, kind);
  }
  const { records } = new AarService(store).list(actor, id);
  const draft = records.find((v) => v.record.status === 'ready')?.record;
  assert(draft && draft.review === null);
  assert.equal(draft.snapshotHash, fixed.hash);
  validateAar(draft.proposal, fixed);
  assert(draft.proposal.improvementActions.every((a) => a.status === 'proposed' && !a.owner));
  console.log(
    'Two source hashes; frozen package and image; eight releases, five responses, three choices; cited unreviewed draft verified.',
  );
}
try {
  if (mode === 'extract-live') await extract();
  else if (mode === 'review-sources') reviewSources();
  else if (mode === 'generate-live') await generate();
  else if (mode === 'image-live') await imageTrial();
  else if (mode === 'freeze-reviewed') freezeReviewed();
  else if (mode === 'play-live') await play();
  else if (mode === 'aar-live') await report();
  else if (mode === 'verify-local') verifyLocal();
  else throw Error('Unknown phase.');
} finally {
  store.close();
}
