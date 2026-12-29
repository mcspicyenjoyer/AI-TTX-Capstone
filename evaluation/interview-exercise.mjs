// Fictional HTTP intakes. Staging is offline. Each explicitly authorised
// generation needs the exact hash of an inspected preview and a new receipt.
import assert from 'node:assert/strict';
import console from 'node:console';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { aimQuestions } from '../dist/contracts/intake-guidance.js';
import { reviewHeader } from '../dist/contracts/ai-review.js';
import {
  generationProviderSchema,
  generationSchemaVersion,
  previousGenerationSchemaVersion,
} from '../dist/contracts/generation.js';
import { buildApp } from '../dist/server/app.js';
import { requireAiReview } from '../dist/server/ai-review.js';
import { aiInstructions, codexOutputSchema } from '../dist/server/ai-settings.js';
import { GenerationService } from '../dist/server/generation-service.js';
import { generationPrompt, generationPromptVersionFor } from '../dist/server/generation-content.js';
import { prepareDataDirectory } from '../dist/server/config.js';
import { EXTRACTION_MODEL, resolveCodexExecutable } from '../dist/server/codex-extraction.js';
import { auditCodexBoundary } from '../dist/server/codex-isolation.js';
import { runCodexGeneration } from '../dist/server/codex-generation.js';
import { contentHash } from '../dist/server/integrity.js';
import { Store } from '../dist/server/storage.js';
import {
  examples,
  gradingExamples,
  cases,
  conversation,
  checkPrivacy as checkInterviewPrivacy,
} from './interview-profiles.mjs';
import { plans, checkPlanPrivacy, irpText } from './irp-first-profiles.mjs';
import { withPlanExercise } from './irp-first-replay.mjs';

export function checkPrivacy(key, value) {
  if (key.startsWith('irp-')) checkPlanPrivacy(key.slice(4), value);
  else checkInterviewPrivacy(key, value);
}

export const root = fileURLToPath(new URL('../', import.meta.url));
const read = (folder, name) => JSON.parse(readFileSync(join(folder, name + '.json'), 'utf8'));
export function record(folder, name, data) {
  const text = JSON.stringify(data, null, 2);
  writeFileSync(join(folder, name + '.json'), text, { flag: 'wx', mode: 0o600 });
  return contentHash(text);
}
export async function withApp(directory, task) {
  const app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    subscriptionEnabled: true,
  });
  const store = new Store(join(directory, 'ttx.sqlite'));
  try {
    const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
    const login = await app.inject({
      method: 'POST',
      url: '/api/session',
      headers,
      payload: { username: 'facilitator', accessCode: read(directory, 'demo-access').facilitator },
    });
    assert.equal(login.statusCode, 200);
    const cookie = 'ttx_session=' + login.cookies[0].value;
    const post = async (url, payload, hash, status = 200) => {
      const result = await app.inject({
        method: 'POST',
        url,
        payload,
        headers: {
          ...headers,
          cookie,
          ...(hash && { [reviewHeader]: hash }),
        },
      });
      if (result.statusCode !== status)
        throw new Error(
          url + ' returned ' + result.statusCode + ': ' + result.json().error?.message,
        );
      return result.json();
    };
    return await task({ post, store, actor: store.loginIdentity('facilitator').actor });
  } finally {
    store.close();
    await app.close();
  }
}

async function intake(key, workspace, folder) {
  const example = cases[key];
  const exerciseAim =
    key === 'linen'
      ? example.aim
      : example.aim + ' Use decisions at updates 2, 3 and 5 and information-only follow-ups.';
  return withApp(workspace, async ({ post, store }) => {
    let view = await post('/api/intakes', {
      commandId: randomUUID(),
      organisationName: example.name,
      exerciseAim,
      synthetic: true,
    });
    const url = '/api/intakes/' + view.draft.id;
    const command = () => ({
      commandId: randomUUID(),
      expectedRevision: view.draft.revision,
      expectedHash: view.contentHash,
    });
    const interview = conversation(key);
    view = await post(url + '/interview', {
      ...command(),
      interview,
      synthetic: true,
      reviewedAnswers: false,
    });
    assert.equal(view.draft.sources.length, 0);
    assert.deepEqual(view.draft.interview, interview);
    view = await post(url + '/interview', {
      ...command(),
      interview,
      synthetic: true,
      reviewedAnswers: true,
    });
    assert.deepEqual(
      view.draft.sources.map((s) => [s.kind, s.format]),
      [['setup', 'guided']],
    );
    const body = command();
    const extraction = await post(url + '/extract/preview', body);
    checkPrivacy(key, extraction);
    assert.equal(store.extractions.count(view.draft.id), 0);
    if (interview.format === 'account') {
      assert.equal(view.draft.entities.length + view.draft.claims.length, 0);
      assert.deepEqual(
        JSON.parse(extraction.data).units.map((u) => u.text),
        Object.values(example.shared),
      );
      record(folder, 'extraction', { path: url + '/extract', body, review: extraction });
      console.log(key, 'written account staged. No extraction or profile confirmation.');
      return null;
    }
    const notes = aimQuestions(view.draft).map(({ topic }) =>
      topic === 'authority'
        ? { topic, status: 'private' }
        : {
            topic,
            status: 'reported',
            detail:
              'Plan the discussion around the stated limits on manual work. Do not assume checks were successful.',
          },
    );
    assert.deepEqual(
      notes.map((n) => n.topic),
      ['authority', 'continuity'],
    );
    const result = await post(url + '/confirm', {
      ...command(),
      acknowledgeUncertainties: true,
      exerciseNotes: notes,
    });
    const { profile, contentHash: profileHash } = result.profile;
    assert.deepEqual(
      profile.environment.entities.map((e) => e.name),
      Object.values(example.answers),
    );
    assert.equal(profile.environment.claims.length, 2 + Object.keys(example.shared).length);
    checkPrivacy(key, profile);
    const target = {
      profileId: profile.profileId,
      profileRevisionId: profile.revisionId,
      profileHash,
      reviewRevision: view.draft.revision,
      reviewHash: view.contentHash,
    };
    record(workspace, 'package-target', target);
    return target;
  });
}

async function stage(folder, key) {
  const workspace = prepareDataDirectory(join(folder, 'workspace'), root);
  const target = await intake(key, workspace, folder);
  if (!target) return;
  const { profileId, profileRevisionId, profileHash } = target;
  const command = { profileId, profileRevisionId, profileHash, commandId: randomUUID() };
  await withApp(workspace, async ({ post, store }) => {
    const preview = await post('/api/packages/preview', command);
    assert.equal(preview.operation, 'exercise');
    assert.equal(preview.model, EXTRACTION_MODEL);
    assert.equal(preview.destination, 'subscription');
    checkPrivacy(key, preview);
    assert.match(preview.prompt, /No written plan was supplied/);
    for (const statement of Object.values(cases[key].shared))
      assert(preview.prompt.includes(statement));
    await post('/api/packages', command, undefined, 409);
    await post('/api/packages', { ...command, commandId: randomUUID() }, preview.hash, 409);
    assert.deepEqual(store.generation.list(), []);
    record(folder, 'review', { key, command, preview });
    console.log(key, 'offline, no documents, no calls, review:', preview.hash);
  });
}

// A failed provider output is not a package. Permit only the reviewed retry of the
// identified payment case and preserve its first receipt outside the new worker.
export function verifyQueue(folder, key, store) {
  const trials = store.generation.list();
  if (!existsSync(join(folder, 'generation-rejected.json'))) {
    assert.deepEqual(trials, []);
    return 'worker';
  }
  assert.equal(key, 'irp-signs');
  const raw = readFileSync(join(folder, 'generation-rejected.json'), 'utf8');
  assert.equal(
    contentHash(raw),
    'b2c70dedd1198a18918f10e9444e17955b13b68346bc754af0a2c91ea3497c29',
  );
  const rejected = JSON.parse(raw);
  assert(!rejected.saved && rejected.key === key);
  assert.deepEqual(
    trials.map((t) => [t.id, t.status]),
    [[rejected.job.id, 'failed']],
  );
  return 'reviewed-worker';
}

export async function generate(folder, key, approval) {
  const plan = key.startsWith('irp-') ? plans[key.slice(4)] : null;
  const example = plan ?? cases[key];
  assert(example);
  if (plan) {
    const { profile } = read(folder, 'profile');
    assert.equal(profile.sources[0].contentHash, contentHash(irpText(key.slice(4))));
    assert.equal(profile.organisationName, plan.name);
    checkPrivacy(key, profile);
  }
  assert.match(approval, /^[a-f0-9]{64}$/);
  const { preview, command } = read(folder, 'review');
  assert.equal(approval, preview.hash);
  const workspace = prepareDataDirectory(join(folder, 'workspace'), root);
  assert(!existsSync(join(folder, 'generation.json')));
  await withApp(workspace, async ({ post, store, actor }) => {
    const workerName = verifyQueue(folder, key, store);
    assert(!existsSync(join(folder, workerName)));
    const current = await post('/api/packages/preview', command);
    assert.deepEqual(current, preview);
    checkPrivacy(key, current);
    const queued = await post('/api/packages', command, approval);
    const service = new GenerationService(store, read(workspace, 'package-target'), true);
    const job = service.claim();
    assert.equal(job.id, queued.draft.id);
    const { profile, target, familyId, branchWordingVersion } = job;
    assert(profile.synthetic && profile.organisationName === example.name);
    assert.deepEqual(
      profile.sources.map((s) => s.kind),
      plan ? ['irp', 'setup'] : ['setup'],
    );
    if (plan) assert.deepEqual(profile, read(folder, 'profile').profile);
    const prompt = generationPrompt(profile, target, familyId, branchWordingVersion);
    assert.equal(contentHash(prompt), contentHash(preview.prompt));
    assert.equal(job.schemaVersion, generationSchemaVersion);
    const schema = JSON.stringify(
      codexOutputSchema(generationProviderSchema(familyId, profile, job)),
    );
    assert.equal(schema, preview.outputSchema);
    assert.equal(preview.instruction, aiInstructions.exercise);
    checkPrivacy(key, job);
    const promptVersion = generationPromptVersionFor(profile, familyId, branchWordingVersion);
    const worker = prepareDataDirectory(join(folder, workerName), root);
    const exe = resolveCodexExecutable('auto');
    const { codexVersion, codexSha256 } = await auditCodexBoundary(exe, worker);
    const start = Date.now();
    let result;
    try {
      result = await runCodexGeneration(exe, worker, job);
    } catch (error) {
      service.complete({
        id: job.id,
        failed: true,
        output: null,
        inputTokens: -1,
        outputTokens: -1,
      });
      throw error;
    }
    const elapsedMs = Date.now() - start;
    const { saved } = service.complete({ id: job.id, failed: false, ...result });
    const digest = record(folder, 'generation', {
      key,
      job,
      approval,
      model: EXTRACTION_MODEL,
      promptVersion,
      promptHash: contentHash(prompt),
      schemaVersion: generationSchemaVersion,
      schemaHash: contentHash(schema),
      codexVersion,
      codexSha256,
      elapsedMs,
      saved,
      ...result,
    });
    const view = service.get(actor, job.id);
    console.log(key, 'generation', {
      saved,
      elapsedMs,
      digest,
      coverage: view.coverage,
      error: view.draft.error,
    });
    assert.equal(saved, true);
    assert.equal(view.draft.status, 'review');
    assert.equal(view.draft.runId, null);
    assert.deepEqual(
      [...view.draft.reviews, ...view.draft.followUpReviews],
      Array(11).fill('pending'),
    );
    if (plan) assert(!view.draft.preparation?.exercisedPlanSourceId);
    else assert.equal(view.draft.preparation.exercisedPlanSourceId, null);
    assert.equal(view.preview.injects.length, 11);
    assert.equal(view.preview.injects.flatMap((i) => i.roleBodies).length, 33);
    checkPrivacy(key, view.preview);
    record(folder, 'preview', view.preview);
    console.log(
      view.preview.title,
      'decisions:',
      view.preview.injects.filter((i) => i.decisionPoint).map((i) => i.position),
      'information-only:',
      view.preview.injects.filter((i) => i.followUpOf?.response === 'information-only').length,
    );
  });
}

// The staged workspaces remain unapproved. Only inspected generation receipts
// can be replayed for scripted releases in a separate, in-memory exercise.
const inspected = {
  exams: '1ca9943fb7099bd30904bee761eb5afa57b7d7f5220e79cf2473ba8eeadf73a4',
  kiln: '60d3e552ac01b2509c271ad33b9983b1b8d235fa56febb484948781861ed7da9',
  linen: 'f1147e8644f27cefbb434b5a40d7547f284740ee670f532e298e1895f62964b6',
  chilled: '975fe5288a5fe3a19e9278e050b66c1cf278becefb7d8d78441d20f53b1f3cbc',
  hire: '5e97ac369673bb465f49a26f986af150354e5137e37317286602cac5be4884e1',
  repair: '20857146187c191ea2e212a09d64525eff7e414d0bbf3effdd7bb98958d84581',
};
export async function withInterviewExercise(key, path, run) {
  if (key.startsWith('irp-')) return withPlanExercise(key, path, run);
  assert(Object.hasOwn(inspected, key));
  const raw = readFileSync(path, 'utf8');
  assert.equal(contentHash(raw), inspected[key]);
  const receipt = JSON.parse(raw);
  const { profile, target } = receipt.job;
  assert(
    receipt.saved &&
      profile.synthetic &&
      receipt.key === key &&
      profile.organisationName === cases[key].name,
  );
  checkPrivacy(key, receipt);
  const actor = { id: 'demo-facilitator', role: 'facilitator', displayName: 'Demo facilitator' };
  const store = new Store(':memory:');
  try {
    store.addActor(actor, actor.id, 'not-a-login');
    store.transaction(() => store.publishIntakeProfile(profile, actor));
    const service = new GenerationService(store, target, true);
    const { profileId, profileRevisionId, profileHash } = target;
    const command = {
      profileId,
      profileRevisionId,
      profileHash,
      familyId: receipt.job.familyId,
      commandId: randomUUID(),
    };
    const preview = service.preview(actor, command);
    assert.equal(contentHash(preview.prompt), receipt.promptHash);
    const previous = generationProviderSchema(receipt.job.familyId, profile, receipt.job);
    assert.equal(contentHash(JSON.stringify(codexOutputSchema(previous))), receipt.schemaHash);
    assert.equal(
      receipt.schemaVersion,
      receipt.job.schemaVersion ?? previousGenerationSchemaVersion,
    );
    const queued = service.generate(
      actor,
      command,
      requireAiReview({ headers: { [reviewHeader]: preview.hash } }),
    );
    const job = service.claim();
    assert.equal(job.id, queued.draft.id);
    assert.equal(
      job.branchWordingVersion,
      key === 'linen' ? 'supplier-practice-1' : 'decision-evidence-6',
    );
    assert.equal(
      contentHash(generationPrompt(profile, target, job.familyId, job.branchWordingVersion)),
      receipt.promptHash,
    );
    assert(
      service.complete({
        id: job.id,
        output: receipt.output,
        inputTokens: -1,
        outputTokens: -1,
        failed: false,
      }).saved,
    );
    const ready = service.get(actor, job.id);
    assert.deepEqual(ready.coverage, []);
    const pkg = ready.preview;
    checkPrivacy(key, pkg);
    assert.doesNotMatch(
      JSON.stringify(pkg),
      /The contact list says who may approve|shared files on the [A-Za-z]+ shared files/,
    );
    assert.deepEqual(
      pkg.injects.filter((i) => i.decisionPoint).map((i) => i.position),
      key === 'linen' ? [2, 4, 5] : [2, 3, 5],
    );
    assert.equal(
      pkg.injects.filter((i) => i.followUpOf?.response === 'information-only').length,
      6,
    );
    return await run({ store, actor, service, ready });
  } finally {
    store.close();
  }
}

if (import.meta.main) {
  const [mode, path, key, approval] = process.argv.slice(2);
  assert(path && isAbsolute(path));
  if (mode === '--stage' || mode === '--stage-grading') {
    assert(process.argv.length === 4 && !existsSync(path));
    const base = prepareDataDirectory(path, root);
    const keys =
      mode === '--stage' ? [...Object.keys(examples), 'linen'] : Object.keys(gradingExamples);
    for (const name of keys) await stage(prepareDataDirectory(join(base, name), root), name);
  } else {
    assert(
      mode === '--generate' &&
        process.argv.length === 6 &&
        (Object.hasOwn(examples, key) || Object.hasOwn(gradingExamples, key)),
    );
    await generate(prepareDataDirectory(join(path, key), root), key, approval);
  }
}
