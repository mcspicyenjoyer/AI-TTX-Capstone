// Preparation only. Generate a single fictional interview exercise in a NEW local workspace.
// No source document, plan extraction, paid API, approval, participant or real exercise.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { argv } from 'node:process';
import { fileURLToPath } from 'node:url';
import { initialiseDemo } from '../dist/server/access.js';
import { EXTRACTION_MODEL, resolveCodexExecutable } from '../dist/server/codex-extraction.js';
import { runCodexGeneration } from '../dist/server/codex-generation.js';
import { auditCodexBoundary } from '../dist/server/codex-isolation.js';
import { prepareDataDirectory } from '../dist/server/config.js';
import { generationPrompt, generationPromptVersionFor } from '../dist/server/generation-content.js';
import { GenerationService } from '../dist/server/generation-service.js';
import { initialisePackagePlayers } from '../dist/server/generation-setup.js';
import { contentHash } from '../dist/server/integrity.js';
import { Store } from '../dist/server/storage.js';
import { assertMinimised, interviewTarget } from './print-interview.mjs';

const actor = { id: 'demo-facilitator', role: 'facilitator', displayName: 'Demo facilitator' };
const root = fileURLToPath(new URL('../', import.meta.url));
function save(directory, name, value) {
  const text = JSON.stringify(value, null, 2);
  writeFileSync(join(directory, name + '.json'), text, { flag: 'wx', mode: 0o600 });
  return contentHash(text);
}
function generationTask(store, target, historical = false) {
  const service = new GenerationService(store, target, true);
  const queued = service.generate(actor, { ...target, commandId: randomUUID() }).draft;
  // Only the pinned receipt below gets its original wording in a disposable store.
  if (historical)
    store.transaction(() =>
      store.generation.save(
        { ...queued, revision: queued.revision + 1, branchWordingVersion: 'decision-evidence-5' },
        'historical-replay',
      ),
    );
  const job = service.claim();
  assert.equal(job.id, queued.id);
  assert.equal(
    job.branchWordingVersion,
    historical ? 'decision-evidence-5' : 'decision-evidence-6',
  );
  assert(job.profile.sources.every((s) => s.kind === 'setup'));
  const prompt = generationPrompt(job.profile, target, job.familyId, job.branchWordingVersion);
  assert.match(prompt, /No written plan was supplied for review/);
  assertMinimised(prompt);
  return { service, job, promptHash: contentHash(prompt) };
}
function inspect(ready) {
  const { preview, draft, coverage } = ready;
  assert.equal(draft.status, 'review', draft.error);
  assert.equal(draft.runId, null);
  assert.equal(draft.preparation.exercisedPlanSourceId, null);
  assert.match(preview.briefing.references.join(' '), /Response practice.*No written plan/);
  assert.deepEqual([...draft.reviews, ...draft.followUpReviews], Array(11).fill('pending'));
  assert.equal(preview.injects.flatMap((i) => i.roleBodies).length, 33);
  assertMinimised(JSON.stringify(preview));
  console.log(
    preview.title,
    '|',
    draft.reviews.length,
    'main |',
    draft.followUpReviews.length,
    'options | unapproved',
  );
  console.log('Coverage issues:', coverage);
  console.log(
    'Decision positions:',
    preview.injects.filter((i) => i.decisionPoint).map((i) => i.position),
  );
  console.log(
    'Information-only options:',
    preview.injects.filter((i) => i.followUpOf?.response === 'information-only').length,
  );
}

// Replay only the inspected, fictional interview receipt. Never open the staged SQLite file.
export async function withPrintExercise(path, run) {
  const text = readFileSync(path, 'utf8');
  assert.equal(
    contentHash(text),
    '7e9826f5f74ad6fc3e5e127f933424f3dcc92f917ad2aa178ce3ddc9d6a1124b',
  );
  const receipt = JSON.parse(text);
  const { profile, target } = receipt.job;
  assert(receipt.saved && profile.synthetic);
  const store = new Store(':memory:');
  try {
    store.addActor(actor, actor.id, 'not-a-login');
    store.transaction(() => store.publishIntakeProfile(profile, actor));
    const { service, job, promptHash } = generationTask(store, target, true);
    assert.equal(promptHash, receipt.promptHash);
    assert(
      service.complete({
        id: job.id,
        failed: false,
        output: receipt.output,
        inputTokens: -1,
        outputTokens: -1,
      }).saved,
    );
    const ready = service.get(actor, job.id);
    inspect(ready);
    assert.deepEqual(ready.coverage, []);
    return await run({ store, actor, service, ready });
  } finally {
    store.close();
  }
}

async function main() {
  const [, , mode, path] = argv;
  const live = mode === '--generate';
  assert(argv.length === 2 || (live && argv.length === 4 && isAbsolute(path) && !existsSync(path)));
  const directory = live ? prepareDataDirectory(path, root) : null;
  const workspace = live ? prepareDataDirectory(join(directory, 'workspace'), root) : null;
  const store = new Store(workspace ? join(workspace, 'ttx.sqlite') : ':memory:');
  try {
    if (workspace) {
      initialiseDemo(store, workspace);
      initialisePackagePlayers(store, workspace);
    } else store.addActor(actor, actor.id, 'not-a-login');
    const target = await interviewTarget(store, actor);
    const { service, job, promptHash } = generationTask(store, target);
    const { profile, familyId, branchWordingVersion } = job;
    const promptVersion = generationPromptVersionFor(profile, familyId, branchWordingVersion);
    console.log(
      promptVersion,
      '|',
      profile.sources.map((s) => s.kind),
      '|',
      profile.environment.entities.map((e) => e.name),
    );
    if (!live) {
      console.log(profile.exerciseAim, profile.exerciseNotes);
      console.log(profile.environment.claims.map((c) => [c.predicate, c.explanation]));
      console.log('Offline only. No document or provider.');
      return;
    }
    save(workspace, 'package-target', target);
    const worker = prepareDataDirectory(join(directory, 'worker'), root);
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
    const digest = save(directory, 'generation', {
      job,
      promptVersion,
      promptHash,
      model: EXTRACTION_MODEL,
      codexVersion,
      codexSha256,
      elapsedMs,
      saved,
      ...result,
    });
    console.log('Generated in', elapsedMs, 'ms. Saved:', saved, 'receipt SHA-256:', digest);
    const ready = service.get(actor, job.id);
    if (ready.preview) save(directory, 'preview', ready.preview);
    inspect(ready);
  } finally {
    store.close();
  }
}
if (import.meta.main) await main();
