// The default stage is offline. An extraction can use only the new plan checked
// here and the exact preview hash from an isolated, fictional exercise workspace.
import assert from 'node:assert/strict';
import console from 'node:console';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { prepareDataDirectory } from '../dist/server/config.js';
import { ExtractionJobs } from '../dist/server/extraction-jobs.js';
import {
  extractionPrompt,
  extractionProviderSchema,
  PROMPT_VERSION,
} from '../dist/server/extraction-prompt.js';
import { aiInstructions, codexOutputSchema, EXTRACTION_MODEL } from '../dist/server/ai-settings.js';
import { resolveCodexExecutable, runCodexExtraction } from '../dist/server/codex-extraction.js';
import { auditCodexBoundary } from '../dist/server/codex-isolation.js';
import { contentHash } from '../dist/server/integrity.js';
import { GenerationService } from '../dist/server/generation-service.js';
import { aimQuestions } from '../dist/contracts/intake-guidance.js';
import { record, root, withApp, generate, verifyQueue } from './interview-exercise.mjs';
import { plans, irpText, checkPlanPrivacy } from './irp-first-profiles.mjs';

const read = (folder, name) => JSON.parse(readFileSync(join(folder, name + '.json'), 'utf8'));
const command = (view) => ({
  commandId: randomUUID(),
  expectedHash: view.contentHash,
  expectedRevision: view.draft.revision,
});

function verifySource(key, sources, preview) {
  assert.equal(sources.length, 1);
  const [plan] = sources;
  assert(plan.synthetic && plan.kind === 'irp' && plan.format === 'text');
  assert.equal(plan.contentHash, contentHash(irpText(key)));
  assert.deepEqual(
    plan.units.map((unit) => unit.text),
    irpText(key).split('\n'),
  );
  assert.equal(preview.destination, 'subscription');
  assert.equal(preview.operation, 'extraction');
  assert.equal(preview.instruction, aiInstructions.extraction);
  assert.equal(preview.model, EXTRACTION_MODEL);
  assert.equal(preview.prompt, extractionPrompt(sources));
  assert.equal(preview.outputSchema, JSON.stringify(codexOutputSchema(extractionProviderSchema)));
  checkPlanPrivacy(key, preview);
}

async function stage(folder, key) {
  const example = plans[key];
  const workspace = prepareDataDirectory(join(folder, 'workspace'), root);
  await withApp(workspace, async ({ post, store }) => {
    let view = await post('/api/intakes', {
      commandId: randomUUID(),
      organisationName: example.name,
      exerciseAim:
        example.aim +
        ' Use decisions at updates ' +
        (example.payment ? '2, 4 and 5' : '2, 3 and 5') +
        ' and information-only follow-ups.',
      synthetic: true,
    });
    const url = '/api/intakes/' + view.draft.id;
    view = await post(url + '/sources', {
      ...command(view),
      synthetic: true,
      title: example.name + ' incident response plan',
      version: '1.0',
      kind: 'irp',
      format: 'text',
      content: Buffer.from(irpText(key)).toString('base64'),
    });
    const body = command(view);
    const preview = await post(url + '/extract/preview', body);
    verifySource(key, view.draft.sources, preview);
    assert.equal(store.extractions.count(view.draft.id), 0);
    record(folder, 'extraction-review', { key, url, body, preview });
    console.log(key, 'staged offline', preview.hash);
  });
}

async function extract(folder, key, approval) {
  const { body, url, preview } = read(folder, 'extraction-review');
  assert.match(approval, /^[a-f0-9]{64}$/);
  assert.equal(approval, preview.hash);
  assert(
    !existsSync(join(folder, 'extraction.json')) && !existsSync(join(folder, 'extract-worker')),
  );
  await withApp(prepareDataDirectory(join(folder, 'workspace'), root), async ({ post, store }) => {
    const jobs = new ExtractionJobs(store);
    const id = url.split('/').at(-1);
    const { draft } = store.intakes.get(id);
    assert.equal(draft.organisationName, plans[key].name);
    verifySource(key, draft.sources, preview);
    assert.deepEqual(await post(url + '/extract/preview', body), preview);
    assert.equal(store.extractions.count(id), 0);
    const worker = prepareDataDirectory(join(folder, 'extract-worker'), root);
    const exe = resolveCodexExecutable('auto');
    const { codexVersion, codexSha256 } = await auditCodexBoundary(exe, worker);
    assert.equal(jobs.claim(), null);
    await post(url + '/extract', body, undefined, 409);
    const submitted = await post(url + '/extract', body, approval);
    const job = jobs.claim();
    assert.equal(job.id, submitted.extractionJob.id);
    verifySource(key, job.sources, preview);
    const start = Date.now();
    let result;
    try {
      result = await runCodexExtraction(exe, worker, job.sources);
    } catch (error) {
      jobs.complete({ id: job.id, failed: true, output: null, inputTokens: -1, outputTokens: -1 });
      record(folder, 'extraction-failed', { key, approval, elapsedMs: Date.now() - start });
      throw error;
    }
    const elapsedMs = Date.now() - start;
    const { saved } = jobs.complete({ id: job.id, failed: false, ...result });
    const entry = store.intakes.get(id);
    assert(
      [...entry.draft.entities, ...entry.draft.claims].every((item) => item.review === 'pending'),
    );
    const digest = record(folder, 'extraction', {
      key,
      job,
      approval,
      model: preview.model,
      promptVersion: PROMPT_VERSION,
      promptHash: contentHash(preview.prompt),
      schemaHash: contentHash(preview.outputSchema),
      codexVersion,
      codexSha256,
      saved,
      elapsedMs,
      ...result,
    });
    record(folder, 'candidates', entry);
    console.log(
      key,
      elapsedMs,
      'ms',
      saved ? 'pending' : 'rejected',
      entry.draft.entities.length,
      'entities',
      entry.draft.claims.length,
      'statements',
      digest,
    );
  });
}

// This is a replay of the six inspected candidate sets, not a default review decision.
const inspectedCandidates = {
  books: '94327417cdd834873a050559defdfc9b0697fbf7b6b3d013230ed5119fce998b',
  exams: '7edb3f94a8f4fd2a8b93edb0e0fd2701c208b8a10ea644664eaa786694399ea3',
  flowers: 'fa315a008b69522958284b1473132bc35427dd63b09291f5c5a1c798974ca9ab',
  kiln: 'db7f83f0db0242f53b7ac285c69b41c143d657b6f79e3a1e79f1138a2f5c29ff',
  lodge: '375e2c651658150f20c12e9a27903400b521b7ea33d5aa8d283368b9274fdc9d',
  signs: '2114a76fd47ab22abed19b181eea0d706f0fbc1e299b88626863c9787ff615cc',
};

function interviewFor(key) {
  const { plan, shared, aim, payment } = plans[key];
  const notes = [
    shared[1],
    plan[0],
    shared[3],
    plan[2],
    payment
      ? 'My worry is paying the wrong account during the afternoon rush.'
      : 'My worry is treating old records as current and releasing the wrong item.',
    aim,
    'Confirm who will represent each plan role privately before the session.',
    shared[8],
    'The last directory test date is unknown.',
    'No previous exercise record has been supplied.',
  ];
  return {
    tier: key === 'exams' ? 'unsure' : 'promoter',
    format: payment ? 'account' : 'shared-files',
    answers: {},
    responses: notes.map((text, index) => ({
      question: index + 1,
      note: 'FACILITATOR-ONLY-' + key + '-' + (index + 1) + ' ' + text,
      ...(shared[index + 1] ? { summary: shared[index + 1] } : {}),
    })),
  };
}

function paymentStatements(draft) {
  const [plan, account] = draft.sources;
  const entity = (name) => draft.entities.find((e) => e.name === name).id;
  const statement = (source, index, subject, predicate, object) => {
    const { text, locator } = source.units[index];
    return {
      id: 'claim-' + randomUUID(),
      subjectId: entity(subject),
      predicate,
      objectId: object ? entity(object) : null,
      value: object ? null : text,
      status: 'fact',
      review: 'accepted',
      explanation: object
        ? 'Scope of the fictional payment process checked against the cited IRP line.'
        : 'Organiser account for the exercise; not an IRP requirement.',
      evidence: [{ sourceId: source.id, locator, excerpt: text }],
    };
  };
  // These two links require an explicit review. Neither can be proposed by the extraction schema.
  return [
    statement(plan, 1, 'Supplier payments', 'payment-request-via', 'PanelPost Mail'),
    statement(plan, 3, 'Finance manager', 'authorises-payments-for', 'Supplier payments'),
    ...account.units.map((_, index) =>
      statement(account, index, 'Supplier payments', 'description'),
    ),
  ];
}

async function prepare(folder, key, approval) {
  const example = plans[key];
  const workspace = prepareDataDirectory(join(folder, 'workspace'), root);
  const { url, preview: sourceReview } = read(folder, 'extraction-review');
  assert.equal(approval, inspectedCandidates[key]);
  assert.equal(contentHash(readFileSync(join(folder, 'candidates.json'), 'utf8')), approval);
  const candidates = read(folder, 'candidates');
  assert.equal(candidates.draft.organisationName, example.name);
  verifySource(key, candidates.draft.sources, sourceReview);
  assert.equal(read(folder, 'extraction').saved, true);
  assert(!existsSync(join(folder, 'review.json')));
  const approved = existsSync(join(folder, 'profile.json'))
    ? read(workspace, 'package-target')
    : await withApp(workspace, async ({ post, store }) => {
        const id = candidates.draft.id;
        assert.equal(url, '/api/intakes/' + id);
        assert.deepEqual(store.intakes.get(id, candidates.draft.revision), candidates);
        let view = store.intakes.get(id);
        const accept = (item) => ({ ...item, review: 'accepted' });
        const entities = candidates.draft.entities.map(accept);
        const claims = candidates.draft.claims.map(accept);
        const review = async (statements, rationale) =>
          post(url + '/review', {
            ...command(view),
            organisationName: example.name,
            entities,
            claims: statements,
            rationale,
          });
        if (view.contentHash === candidates.contentHash) {
          view = await review(
            claims,
            'Compared the proposed roles, authorities, actions and uncertainties with this fictional IRP. A restore procedure is not a successful test.',
          );
        }
        assert.deepEqual(view.draft.entities, entities);
        assert.deepEqual(view.draft.claims.slice(0, claims.length), claims);
        const interview = interviewFor(key);
        const apply = (reviewedAnswers) =>
          post(url + '/interview', {
            ...command(view),
            synthetic: true,
            interview,
            reviewedAnswers,
          });
        if (!view.draft.interview) {
          view = await apply(false);
          assert.equal(view.draft.sources.length, 1);
          assert.deepEqual(view.draft.claims, claims);
        }
        assert.deepEqual(view.draft.interview, interview);
        if (!view.draft.interviewSourceId) view = await apply(true);
        const [plan, setup] = view.draft.sources;
        assert.deepEqual(plan, candidates.draft.sources[0]);
        assert.equal(view.draft.sources.length, 2);
        assert.equal(setup.format, 'guided');
        assert.deepEqual(
          setup.units.map((u) => u.text),
          Object.values(example.shared),
        );
        if (example.payment && view.draft.claims.length === claims.length) {
          view = await review(
            [...claims, ...paymentStatements(view.draft)],
            'Checked payment channel and payment authority directly against IRP lines 2 and 4. Added three cited interview statements as reported context only.',
          );
        }
        assert.equal(view.draft.claims.length, claims.length + (example.payment ? 5 : 3));
        assert.equal(view.planChanges?.length ?? 0, 0);
        assert(!view.draft.confirmedProfile);
        const exerciseNotes = aimQuestions(view.draft).map(({ topic }) => ({
          topic,
          status: 'unknown',
        }));
        const { profile: revision } = await post(url + '/confirm', {
          ...command(view),
          acknowledgeUncertainties: true,
          ...(exerciseNotes.length ? { exerciseNotes } : {}),
        });
        const { profile, contentHash: profileHash } = revision;
        const target = {
          profileId: profile.profileId,
          profileRevisionId: profile.revisionId,
          profileHash,
          reviewRevision: view.draft.revision,
          reviewHash: view.contentHash,
        };
        record(workspace, 'package-target', target);
        record(folder, 'profile', revision);
        return target;
      });
  const { profileId, profileRevisionId, profileHash } = approved;
  const { profile, contentHash: confirmed } = read(folder, 'profile');
  assert.equal(profileHash, confirmed);
  assert.equal(profile.organisationName, example.name);
  assert.deepEqual(
    profile.sources.map((s) => s.kind),
    ['irp', 'setup'],
  );
  assert.equal(
    profile.environment.claims.filter((c) =>
      c.evidence.some((e) => e.sourceId === profile.sources[1].id),
    ).length,
    3,
  );
  checkPlanPrivacy(key, profile);
  const request = {
    profileId,
    profileRevisionId,
    profileHash,
    commandId: randomUUID(),
    familyId: example.payment
      ? 'payment-request-fraud'
      : 'suspected-ransomware-file-unavailability',
  };
  await withApp(workspace, async ({ post, store }) => {
    const preview = await post('/api/packages/preview', request);
    assert.equal(preview.operation, 'exercise');
    assert.equal(preview.destination, 'subscription');
    assert.equal(preview.model, EXTRACTION_MODEL);
    checkPlanPrivacy(key, preview);
    assert.doesNotMatch(preview.prompt, /No written plan was supplied/);
    for (const statement of Object.values(example.shared))
      assert(preview.prompt.includes(statement));
    await post('/api/packages', request, undefined, 409);
    await post('/api/packages', { ...request, commandId: randomUUID() }, preview.hash, 409);
    verifyQueue(folder, 'irp-' + key, store);
    record(folder, 'review', { key: 'irp-' + key, command: request, preview });
    console.log(key, 'offline profile and generation preview', preview.hash);
  });
}

// Export only the original, unapproved package. Replaying it must not queue a new generation
// or silently pick up a different version of the decision questions.
async function capture(folder, key, approval) {
  assert.equal(contentHash(readFileSync(join(folder, 'generation.json'), 'utf8')), approval);
  const receipt = read(folder, 'generation');
  assert(receipt.saved && receipt.key === 'irp-' + key);
  await withApp(prepareDataDirectory(join(folder, 'workspace'), root), async ({ store, actor }) => {
    const service = new GenerationService(store, receipt.job.target, true);
    const { draft, preview } = service.get(actor, receipt.job.id);
    assert.equal(draft.status, 'review');
    assert.equal(draft.runId, null);
    assert.deepEqual(draft.plan, receipt.output);
    assert.deepEqual(preview, read(folder, 'preview'));
    checkPlanPrivacy(key, draft);
    console.log(key, record(folder, 'draft', draft));
  });
}

if (import.meta.main) {
  const [mode, path, key, approval] = process.argv.slice(2);
  assert(path && isAbsolute(path));
  if (mode === '--stage') {
    assert(!existsSync(path) && process.argv.length === 4);
    const base = prepareDataDirectory(path, root);
    for (const id of Object.keys(plans))
      await stage(prepareDataDirectory(join(base, id), root), id);
  } else {
    assert(Object.hasOwn(plans, key) && process.argv.length === 6);
    const folder = prepareDataDirectory(join(path, key), root);
    if (mode === '--extract') await extract(folder, key, approval);
    else if (mode === '--prepare') await prepare(folder, key, approval);
    else if (mode === '--capture') await capture(folder, key, approval);
    else {
      assert.equal(mode, '--generate');
      await generate(folder, 'irp-' + key, approval);
    }
  }
}
