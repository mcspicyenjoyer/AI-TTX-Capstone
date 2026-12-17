// Author-operated live rehearsal. State and provider output stay outside the repository.
/* global Buffer, console, process, structuredClone, URL */
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { prepareDataDirectory } from '../src/server/config.js';
import { Store } from '../src/server/storage.js';
import { IntakeService } from '../src/server/intake-service.js';
import { ConfirmIntakeSchema } from '../src/contracts/intake.js';
import { readStored } from '../src/server/validation.js';
import { aimQuestions } from '../src/contracts/intake-guidance.js';
import { claimChecks } from '../src/contracts/reconciliation.js';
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
import { GenerationStore } from '../src/server/generation-store.js';
import { contentHash } from '../src/server/integrity.js';
import { generationProviderSchema, generationSchemaVersion } from '../src/contracts/generation.js';
import { generationPrompt, validateGeneratedPlan } from '../src/server/generation-content.js';
import { ArtefactImageService } from '../src/server/artefact-image-service.js';
import { runCodexImage } from '../src/server/codex-images.js';
import { ExerciseService } from '../src/server/exercise-service.js';
import { OutcomeService } from '../src/server/outcome-service.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import { InterpretationService } from '../src/server/interpretation-service.js';
import {
  interpretationPrompt,
  interpretationProviderSchema,
} from '../src/server/interpretation-content.js';
import { AarService } from '../src/server/aar-service.js';
import { aarPrompt, validateAar } from '../src/server/aar-content.js';
import { AarOutputSchema } from '../src/contracts/aar.js';
import { decisions as originalDecisions } from './classhub-seven.mjs';
import {
  decisions as correctedDecisions,
  stageCorrected,
  reviewedPlan,
  reviewedReceipt,
} from './classhub-ten.mjs';
import { openIntegratedArchive } from './classhub-archive.mjs';

const [mode, externalRoot] = process.argv.slice(2);
if (!externalRoot) throw Error('Provide the phase and an absolute external rehearsal directory.');
const retest = mode === 'retest-package-live';
const staging = mode === 'stage-corrected';
if (retest || staging) {
  assert.equal(process.argv.length, staging ? 6 : 5);
  if (staging) assert.equal(process.argv[5], '--integrated');
  assert(isAbsolute(externalRoot) && isAbsolute(process.argv[4]));
  assert.equal(realpathSync(dirname(externalRoot)), realpathSync(dirname(process.argv[4])));
  assert(!existsSync(externalRoot), 'Use a new sibling of the closed archive.');
  prepareDataDirectory(dirname(externalRoot));
  mkdirSync(externalRoot, { mode: 0o700 });
}
const root = prepareDataDirectory(externalRoot);
const integrated = process.argv.includes('--integrated');
const exerciseAim =
  'Test who can authorise ClassHub isolation, how to maintain minimum service for attendance and safe collection, and who decides when to restore and reopen.';
const file = (name) => join(root, name + '.json');
const save = (name, value) =>
  writeFileSync(file(name), JSON.stringify(value, null, 2), { flag: 'wx', mode: 0o600 });
const get = (name) => JSON.parse(readFileSync(file(name), 'utf8'));
const corrected = staging || (existsSync(file('intake')) && get('intake').iteration === 10);
const decisions = corrected ? correctedDecisions : originalDecisions;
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
    ...(integrated ? { exerciseAim } : {}),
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
    ...(integrated ? { exerciseAim } : {}),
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
function reviewSources([expectedHash, entityIndices, claimIndices] = process.argv.slice(4)) {
  const { id } = get('intake');
  let v = intake.get(actor, id);
  if (integrated) {
    assert.equal(v.contentHash, expectedHash, 'Inspect this exact intake revision before review.');
    console.log(
      'Source review:',
      v.draft.entities.length,
      'entities,',
      v.draft.claims.length,
      'claims, checks:',
      claimChecks(v.draft).map((c) => c.kind),
    );
  }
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
  const restore = p(
    6,
    "Data is restored by the IT Executive with the Centre Manager's approval. Restored systems and data are to be checked before use, on a computer not connected to the centre network where possible.",
  );
  const continuation = p(4, 'Decides which work can continue during the incident.');
  const isolateBackup = p(
    5,
    'If ransomware is suspected, disconnect the NAS backup drive from the network.',
  );
  const ops = p(
    6,
    'The Operations Executive and front desk are to check restored class lists, attendance and pick-up details and update them with changes recorded on paper during the incident.',
  );
  const reopen = p(6, "Systems may only be returned to normal use with the Director's approval.");
  const target = p(
    6,
    'recovery target for ClassHub is 4 hours, with not more than 1 day of data loss',
  );
  const fallback =
    'If the Centre Manager cannot be reached, staff are to report directly to the Director.';
  const handover =
    'paper records are to be kept at the front desk and handed to the Operations Executive for updating ClassHub after recovery;';
  const reconnect = 'check with the Centre Manager before reconnecting any device to the network.';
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
      'May direct local isolation, including the office server. ' + continuation.excerpt,
      [centre, continuation],
    ],
    [
      'director',
      'authority',
      null,
      'Approves disconnection of the whole centre from the internet.',
      director,
    ],
    ['it', 'authority', null, restore.excerpt, restore],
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
      'Lessons continue only where safe. If ClassHub is unavailable, front desk staff use the latest printed class lists and record attendance on paper.',
      p(
        6,
        'Lessons will continue where it is safe to do so. If ClassHub is unavailable: a. front desk staff are to use the latest printed class lists and record attendance on paper',
      ),
    ],
    [
      'attendance',
      'description',
      null,
      integrated
        ? 'If collection authority is uncertain, keep the student with staff, have the front desk call the parent on record and inform the Centre Manager.'
        : 'If collection authority is uncertain, keep the student with staff and verify with the parent on record.',
      integrated
        ? p(
            6,
            'If staff are unsure, the student is to remain with a staff member while the front desk confirms with the parent using the contact number on record, and the Centre Manager is to be informed;',
          )
        : p(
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
    ...(integrated
      ? [
          ['manager', 'description', null, fallback, p(4, fallback)],
          ['attendance', 'description', null, handover, p(6, handover)],
          ['it', 'description', null, reconnect, p(6, reconnect)],
        ]
      : []),
    ['nas', 'description', null, isolateBackup.excerpt, isolateBackup],
  ].map(([subjectId, predicate, objectId, value, ref, explanation, status], i) => ({
    id: 'fact-' + (i + 1),
    subjectId,
    predicate,
    objectId,
    value,
    status: status || 'fact',
    explanation: explanation || value,
    evidence: Array.isArray(ref) ? ref : [ref],
    review: 'accepted',
  }));
  let reviewedEntities = [
    ...v.draft.entities.map((e) => ({ ...e, review: 'rejected' })),
    ...entities,
  ];
  let reviewedClaims = [...v.draft.claims.map((c) => ({ ...c, review: 'rejected' })), ...claims];
  if (integrated) {
    // The operator supplies the inspected candidate indices in the order of the
    // reference items above. "=" retains a statement, "+" adds a sourced gap.
    const selections = (items, count, argument) => {
      const keys = argument.split(',');
      assert.equal(keys.length, count);
      const selected = keys.map((k) => (k === '+' ? null : items[Number(k.replace(/^=/, ''))]));
      assert(selected.every((item) => item !== undefined));
      const ids = selected.filter(Boolean).map((item) => item.id);
      assert.equal(ids.length, new Set(ids).size);
      return selected;
    };
    const selectedEntities = selections(v.draft.entities, entities.length, entityIndices);
    const selectedClaims = selections(v.draft.claims, claims.length, claimIndices);
    const skip = (items, selected) =>
      items.filter((i) => !selected.includes(i)).map((i) => ({ ...i, review: 'rejected' }));
    const ids = new Map();
    reviewedEntities = entities.map((e, i) => {
      const item = selectedEntities[i] ?? e;
      assert.equal(item.kind, e.kind);
      ids.set(e.id, item.id);
      return {
        ...item,
        name: e.id === 'attendance' ? 'ClassHub attendance and authorised pick-up' : e.name,
        review: 'accepted',
      };
    });
    reviewedEntities.push(...skip(v.draft.entities, selectedEntities));
    reviewedClaims = claims.map((c, i) => {
      const selected = selectedClaims[i];
      const edited = {
        ...c,
        id: selected?.id ?? c.id,
        subjectId: ids.get(c.subjectId),
        objectId: c.objectId ? ids.get(c.objectId) : null,
      };
      if (!claimIndices.split(',')[i].startsWith('=')) return edited;
      for (const k of ['subjectId', 'predicate', 'objectId', 'status'])
        assert.equal(selected[k], edited[k]);
      return { ...selected, review: 'accepted' };
    });
    reviewedClaims.push(...skip(v.draft.claims, selectedClaims));
  }
  v = intake.review(actor, id, {
    ...command(v),
    organisationName: v.draft.organisationName,
    entities: reviewedEntities,
    claims: reviewedClaims,
    rationale: integrated
      ? 'Synthetic rehearsal review only. Keep the ClassHub service and its office-server instance separate. The p.3 register ties this specific workload to internal IT. Narrow the authorities to the quoted clauses; retain the p.6 notification and handover. Exclude unrelated systems, not necessarily incorrect. No calendar or restore result established.'
      : 'Operator checked the two PDF sources for the ClassHub pathway; attendance, support, authority and recovery targets are sourced. Calendar time and restore-test outcome are not established.',
  });
  if (staging) {
    assert.equal(v.planChanges?.length, 16, 'Unexpected review on the pinned proposal.');
    return v;
  }
  if (v.planChanges?.length) {
    save('plan-review', {
      expectedRevision: v.draft.revision,
      expectedHash: v.contentHash,
      planReview: v.planChanges.map(({ original }) => ({ claimId: original.id, decision: '' })),
      comparison: v.planChanges.map((change) => ({
        ...change,
        reviewed: v.draft.claims.find((c) => c.id === change.original.id),
      })),
    });
    console.log(
      'Review plan-review.json outside the repository. Record each decision, then run confirm-sources.',
    );
    return;
  }
  confirmSources(v);
}
function confirmSources(v, review) {
  const { id } = v.draft;
  assert.equal(v.events.at(-1).action, 'reviewed');
  if (review) {
    assert.equal(review.expectedRevision, v.draft.revision);
    assert.equal(review.expectedHash, v.contentHash);
  }
  const details = {
    continuity:
      'Keep attendance and safe collection going, including uncertain collection and paper changes.',
    restoration:
      'Check the recovery source, reconcile records and separate reconnection from permission to reopen.',
  };
  const notes = aimQuestions(v.draft).map(({ topic }) => {
    assert(details[topic], 'This new planning question needs a separate decision: ' + topic);
    return { topic, status: 'reported', detail: details[topic] };
  });
  if (integrated)
    console.log(
      'Aim questions:',
      notes.map((n) => n.topic),
    );
  const confirmation = readStored(ConfirmIntakeSchema, {
    ...command(v),
    acknowledgeUncertainties: true,
    ...(review ? { planReview: review.planReview } : {}),
    ...(notes.length ? { exerciseNotes: notes } : {}),
  });
  const { profile } = intake.confirm(actor, id, confirmation);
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

// Import only the previously confirmed synthetic profile, never the old plan or play history.
// The local confirmation is a replay of the pinned fixture, not a new human judgement.
function stageRetest(archive) {
  const db = openIntegratedArchive(archive);
  try {
    const drafts = new GenerationStore(db).list();
    const { target, ownerId } = drafts.find((d) => d.status === 'failed');
    assert.equal(ownerId, actor.id);
    assert.deepEqual(drafts.find((d) => d.status === 'frozen').target, target);
    const row = db
      .prepare(
        'SELECT p.payload FROM profile_revisions p JOIN confirmations c ON c.profile_id=p.profile_id AND c.revision_id=p.revision_id AND c.content_hash=p.content_hash WHERE p.content_hash=? AND c.actor_id=?',
      )
      .get(target.profileHash, ownerId);
    assert.equal(contentHash(row.payload), target.profileHash);
    const profile = JSON.parse(row.payload);
    assert(profile.synthetic && profile.exerciseAim === exerciseAim);
    store.transaction(() => {
      store.addActor(actor, actor.id, 'not-a-login');
      store.publishIntakeProfile(profile, actor);
    });
    save('target', target);
    save('retest', { source: 'iteration-7-confirmed-profile', schema: generationSchemaVersion });
    assert.equal(
      contentHash(JSON.stringify(gen().requireTarget(actor, target))),
      target.profileHash,
    );
    console.log(
      'Replayed confirmed synthetic profile:',
      target.profileHash,
      generationSchemaVersion,
    );
  } finally {
    db.close();
  }
}

async function generate() {
  if (integrated || retest)
    assert.equal(store.generation.list().length, 0, 'Only one generation attempt.');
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
    generationProviderSchema(job.familyId),
    'Compose structured synthetic tabletop packages from confirmed profile evidence, with a realistic storyline. Do not use tools. Return only the requested JSON.',
  );
  let result;
  try {
    result = {
      ...(await runCodexStructured(
        exe,
        dir,
        generationPrompt(job.profile, job.target, job.familyId, job.branchWordingVersion),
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
  save('generation-' + job.id, { schemaVersion: generationSchemaVersion, ...result, ...receipt });
  if (receipt.saved) save('package', { id: job.id });
  else if (result.output) {
    try {
      validateGeneratedPlan(result.output, job.profile, job.target);
    } catch (err) {
      console.error(err.message);
    }
  }
  console.log('Generation:', receipt, result.inputTokens, result.outputTokens);
}
// One explicitly inspected, rejected proposal. Exercise the normal validator on
// a separate offline fixture, not a new provider attempt or a rewrite of history.
function replayCorrection() {
  assert(integrated);
  const svc = gen();
  const all = store.generation.list();
  assert.equal(all.length, 1);
  const [failed] = all;
  assert.equal(failed.status, 'failed');
  const source = 'generation-' + failed.id;
  const originalHash = createHash('sha256')
    .update(readFileSync(file(source)))
    .digest('hex');
  assert.equal(originalHash, '24f452e152a9c7771b53758bcea7e31d65768ba4655de4fcaf674c26e759851b');
  const { output, saved } = get(source);
  assert.equal(saved, false);
  const notes = output.positions[1].facilitatorNotes;
  const remove = 'attacker-claims-unverified';
  assert(notes.includes(remove));
  output.positions[1].facilitatorNotes = notes.filter((n) => n !== remove);
  const { draft } = svc.generate(actor, {
    ...get('target'),
    familyId: failed.familyId,
    commandId: randomUUID(),
  });
  const job = svc.claim();
  assert.equal(job.id, draft.id);
  const receipt = svc.complete({
    id: job.id,
    failed: false,
    inputTokens: -1,
    outputTokens: -1,
    output,
  });
  assert(receipt.saved);
  const name = 'generation-' + job.id;
  save(name, {
    origin: 'offline-rehearsal-correction',
    originalHash,
    remove,
    position: 2,
    output,
    ...receipt,
  });
  save('package', { id: job.id, origin: 'offline-rehearsal-correction' });
  console.log(
    'Corrected proposal for review:',
    createHash('sha256')
      .update(readFileSync(file(name)))
      .digest('hex'),
  );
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
  if (integrated) {
    assert.equal(process.argv[5], 'omit');
    assert.deepEqual(v.coverage, []);
    assert.deepEqual(
      v.draft.plan.positions.map((p) => p.decision),
      [null, 'containment', 'minimum-continuity', null, 'authorised-restoration'],
    );
    assert(v.draft.plan.followUps.every((f) => f.response === 'information-only'));
    assert(v.preview.injects.every((i) => i.roleBodies.length === 3));
  }
  assert.deepEqual(
    v.draft.plan,
    get('generation-' + id).output,
    'Review the actual saved draft; the original proposal has changed.',
  );
  if (corrected) assert.equal(process.argv[4], reviewedReceipt);
  const proposal = corrected
    ? reviewedPlan(
        v.draft.plan,
        store.profile(v.draft.target.profileId, v.draft.target.profileRevisionId).profile,
      )
    : v.draft.plan;
  const image = process.argv[5] === 'omit' ? { saved: false } : get('image');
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
  for (const pos of proposal.positions) {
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
    corrected
      ? 'The front desk reports ClassHub files will not open. IT would record the time and keep the messages and logs before changes. Check other desks and services. Report to the Centre Manager using a verified staff contact, confirm identity through a known channel and report to the Director if unreachable.'
      : 'I would check who cannot open ClassHub and whether anything else is affected. I would record the time of the first report and preserve the messages and relevant logs before changes.',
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
    corrected
      ? 'The four-hour target and one-day data-loss limit are not an estimate. IT would check the NAS copy date, protection, separation and last restore-test evidence. With Centre Manager approval IT could try restoring, checking systems and data before use off the centre network where possible. Consult the Centre Manager before reconnecting. Operations and the front desk would reconcile attendance and collection records with paper changes. Keep normal access on hold.'
      : integrated
        ? 'IT would check the NAS copy date, integrity, separation and last restore test. With Centre Manager approval, use a separate machine for a test restore. Operations and the front desk would check the records against paper changes. Keep normal access on hold. The Centre Manager will review progress with IT in 30 minutes.'
        : 'I would check the date and integrity of the NAS copy and ask for the last restore-test result. With the Centre Manager approving a test restore, I would use a separate machine where possible.',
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
  const released = initial.releases.map((r) => r.injectId);
  const submit = (
    release,
    [who, actions, rationale, informationRequests],
    previousResponseId = null,
  ) =>
    out.respond(store.actor(who), 'technical', id, {
      ...state(),
      releaseId: release.id,
      previousResponseId,
      actions,
      rationale,
      informationRequests,
    });
  const close = (card, release, answer) => {
    const scripted = integrated && decisions[card.decisionPoint];
    const [observation, unresolvedGaps] = scripted
      ? [scripted.observation, scripted.gap]
      : observations[card.position - 1];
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
  };
  if (!released.length) {
    for (const who of recipients)
      assert.deepEqual(svc.inbox(store.actor(who), 'technical', id), []);
    svc.start(actor, 'technical', id, {
      ...state(),
      packageHash: hash,
      assignmentHash: initial.assignmentHash,
      acknowledgeBriefing: true,
      acknowledgeGaps: true,
      acknowledgeSimulation: true,
    });
  } else {
    assert(
      integrated && initial.run.state === 'active',
      'Only a paused rehearsal can resume here.',
    );
    const release = initial.releases.at(-1);
    const card = initial.package.injects.find((i) => i.id === release.injectId);
    const scripted = decisions[card.decisionPoint];
    const advice = interpretations
      .list(actor, id)
      .records.filter((v) => v.record.releaseId === release.id);
    assert.equal(advice.length, 1);
    const [{ record, hash: reviewHash, stale }] = advice;
    assert(!stale && !record.review && !store.outcomes.closure(release.id));
    const [expectedHash, decision, notes] = process.argv.slice(4);
    assert.equal(expectedHash, reviewHash, 'Inspect this exact interpretation before continuing.');
    assert(['accept', 'reject', 'edit'].includes(decision) && notes?.startsWith('Simulation: '));
    let output = null;
    if (decision === 'edit') {
      // Explicit operator corrections to an assessed action, not the provider receipt.
      assert(corrected && record.proposal);
      output = structuredClone(record.proposal);
      const [key, before, after] = process.argv[7].split(':');
      const action = output.actions.find((a) => a.actionKey === key);
      assert.equal(action.label, before);
      assert(['present', 'partial', 'missing', 'unclear'].includes(after));
      action.label = after;
    }
    let answer = store.outcomes.responses(release.id).at(-1);
    assert.equal(answer.id, record.responseId);
    interpretations.review(actor, id, record.id, {
      commandId: randomUUID(),
      expectedRevision: record.revision,
      expectedHash,
      decision,
      notes,
      output,
    });
    if (scripted.revision) {
      out.disposition(actor, 'technical', id, {
        ...state(),
        releaseId: release.id,
        responseId: answer.id,
        decision: 'clarification-required',
        observations: 'No agreed decision on reopening.',
        unresolvedGaps: scripted.clarification,
      });
      answer = submit(release, scripted.revision, answer.id);
      assert.equal(interpretations.get(actor, id, record.id).stale, true);
    }
    close(card, release, answer);
    if (scripted.revision || decision === 'reject')
      assert.equal(review().followUpChoice.recommendation, null);
  }
  for (let step = released.length; step < 8; step++) {
    let v = review();
    if (v.followUpChoice && !v.followUpChoice.selectedInjectId) {
      const choice = v.followUpChoice,
        candidate = v.package.injects.find((i) => i.id === choice.optionIds[0]);
      const parent = v.package.injects.find((i) => i.id === candidate.followUpOf.injectId);
      const script = decisions[parent.decisionPoint];
      const [option, rationale] = integrated
        ? [script.option, script.reason]
        : branch[parent.decisionPoint];
      svc.selectFollowUp(actor, 'technical', id, {
        ...state(),
        packageHash: hash,
        parentReleaseId: choice.parentReleaseId,
        injectId: choice.optionIds.find(
          (k) => v.package.injects.find((i) => i.id === k).followUpOf.option === option,
        ),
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
    const response =
      integrated && card.decisionPoint
        ? decisions[card.decisionPoint].answer
        : responses[card.position - 1];
    const answer = submit(release, response);
    if (card.decisionPoint) {
      if (integrated) assert(store.interpretations.list().length < 3);
      interpretations.request(actor, id, {
        commandId: randomUUID(),
        mode: 'ai',
        releaseId: release.id,
        responseId: answer.id,
      });
      const job = interpretations.claim();
      if (integrated) assert.equal(job.promptVersion, 'response-interpretation-5');
      const result = await structured(
        interpretationProviderSchema(job.input, job.promptVersion),
        'Interpret discussion evidence, not executed actions. No tools. Return only the requested JSON.',
        interpretationPrompt(job.input, job.promptVersion),
      );
      const receipt = interpretations.complete({ id: job.id, ...result });
      save('interpretation-' + card.position, { ...receipt, ...result }); // Advice is not accepted or released automatically.
      if (integrated) {
        const pending = interpretations.get(actor, id, job.id);
        console.log(
          'Review before continuing:',
          card.position,
          pending.hash,
          pending.record.status,
          pending.record.proposal?.recommendedFollowUpId ?? 'no recommendation',
        );
        return;
      }
    }
    close(card, release, answer);
  }
  out.complete(actor, 'technical', id, {
    ...state(),
    rationale:
      'Five main responses and three information updates closed; no operational actions performed.',
  });
  const snapshot = new RecordReportService(store).capture(actor, id, randomUUID());
  assert.equal(
    snapshot.report.records.filter((r) => r.kind === 'response').length,
    integrated ? 6 : 5,
  );
  assert.equal(snapshot.report.records.filter((r) => r.kind === 'closure').length, 8);
  save('snapshot', snapshot);
  console.log('Completed releases:', released.join(', '));
}
async function report() {
  const { id } = get('run'),
    snapshot = get('snapshot'),
    svc = new AarService(store, true);
  if (integrated) assert.equal(svc.list(actor, id).records.length, 0, 'Only one AAR attempt.');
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
  console.log('Draft AAR:', view.record.status, receipt);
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
    ['response', integrated ? 6 : 5],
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
    'Two source hashes; frozen package; eight releases, five rounds, three choices; cited unreviewed draft verified. Images:',
    images.length,
  );
}
try {
  if (staging)
    stageCorrected(process.argv[4], { actor, store, intake, save, reviewSources, confirmSources });
  else if (retest) stageRetest(process.argv[4]);
  else if (mode !== 'extract-live')
    assert.equal(
      get('intake').exerciseAim,
      integrated ? exerciseAim : undefined,
      'Use the same rehearsal mode throughout.',
    );
  if (integrated && mode === 'image-live') throw new Error('No image job in this rehearsal.');
  if (staging) console.log('Corrected synthetic profile staged. No provider call.');
  else if (mode === 'extract-live') await extract();
  else if (mode === 'review-sources') reviewSources();
  else if (mode === 'confirm-sources')
    confirmSources(intake.get(actor, get('intake').id), get('plan-review'));
  else if (mode === 'generate-live' || retest) await generate();
  else if (mode === 'replay-correction') replayCorrection();
  else if (mode === 'image-live') await imageTrial();
  else if (mode === 'freeze-reviewed') freezeReviewed();
  else if (mode === 'play-live') await play();
  else if (mode === 'aar-live') await report();
  else if (mode === 'verify-local') verifyLocal();
  else throw Error('Unknown phase.');
} finally {
  store.close();
}
