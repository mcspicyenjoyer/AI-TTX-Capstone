// Targeted grading only. Never opens a live database, approves a proposal or
// changes an exercise. The restart series and first checker trial are archived.
// The reference key stays local and is frozen with the preview.
import assert from 'node:assert/strict';
import console from 'node:console';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import process from 'node:process';
import { isDeepStrictEqual } from 'node:util';
import { aiInstructions, codexOutputSchema } from '../dist/server/ai-settings.js';
import { auditCodexBoundary } from '../dist/server/codex-isolation.js';
import {
  EXTRACTION_MODEL,
  prepareCodex,
  resolveCodexExecutable,
  runCodexStructured,
} from '../dist/server/codex-extraction.js';
import { prepareDataDirectory } from '../dist/server/config.js';
import { contentHash } from '../dist/server/integrity.js';
import {
  AssessmentConflict,
  interpretationPrompt,
  interpretationPromptVersionFor,
  interpretationProviderSchema,
  interpretProviderOutput,
} from '../dist/server/interpretation-content.js';
import { record, root } from './interview-exercise.mjs';
import { gradingCases, checkerCases, lodgeCases } from './grading-cases.mjs';
import { plans, checkPlanPrivacy } from './irp-first-profiles.mjs';
import { planTeams, planHashes } from './irp-first-teams.mjs';

function restartCases(folder) {
  assert(isAbsolute(folder));
  return Object.keys(plans)
    .filter((name) => !plans[name].payment)
    .map((name) => {
      const key = 'irp-' + name;
      const rows = planTeams[key];
      assert.equal(contentHash(JSON.stringify(rows)), planHashes[key].case);
      const row = rows[4];
      const receipt = JSON.parse(
        readFileSync(join(folder, name, 'play', 'position-5.json'), 'utf8'),
      );
      const { input, promptVersion } = receipt.job;
      checkPlanPrivacy(name, input);
      assert.equal(promptVersion, 'response-interpretation-12');
      assert.equal(receipt.saved, true);
      const request = {
        operation: 'interpretation',
        destination: 'subscription',
        model: EXTRACTION_MODEL,
        instruction: aiInstructions.interpretation,
        prompt: interpretationPrompt(input, promptVersion),
        data: JSON.stringify(input),
        outputSchema: JSON.stringify(
          codexOutputSchema(interpretationProviderSchema(input, promptVersion)),
        ),
      };
      assert.equal(contentHash(JSON.stringify(request)), planHashes[key]['position-5']);
      const { actions, rationale, informationRequests } = row;
      assert.deepEqual(input.response, { actions, rationale, informationRequests });
      if (name === 'kiln') {
        // Challenge only the new validator with the archived inconsistent
        // assessment. It must not become either a rating or a follow-up.
        const prior = interpretProviderOutput(receipt.output, input, promptVersion);
        assert.equal(prior.proposal.recommendedFollowUpId, 'position-5-b');
        assert.throws(
          () =>
            interpretProviderOutput(receipt.output, input, interpretationPromptVersionFor(input)),
          AssessmentConflict,
        );
      }
      return {
        name,
        input,
        expected: {
          labels: row.key,
          recommendation: 'position-5-' + row.branch,
          conditions: row.conditions,
          risks: row.risks ?? [],
        },
      };
    });
}

const args = process.argv.slice(2);
const group = ['--checker', '--lodge', '--restart'].includes(args[0]) ? args.shift() : 'controls';
const batches = {
  controls: {
    cases: gradingCases,
    digest: '84a802f0c802d367039e217b77b2045427f4f731f551ff1296d32cf857821463',
  },
  '--checker': {
    cases: checkerCases,
    digest: '5a1af0977db51132679e714e0d532c2f92aad0cfb9552e20fc6b94f6a9af61e0',
  },
  '--lodge': {
    cases: lodgeCases,
    digest: '773c7b598de135c6a6df207569b54d9989302d03e0e1b6d56f0a6ce5dfc15f09',
  },
  '--restart': {
    cases: group === '--restart' ? restartCases(args.shift()) : [],
    digest: 'e544db5e2eeeb364d1a8761a4537984b126d299507dc779a1a3553779fbd24fd',
  },
};
const batch = batches[group];
const [mode, path, approval] = args;
const live = mode === '--live-fictional';
const audit = mode === '--audit';
assert(
  (mode === '--preview' && args.length === 1) ||
    ((live || audit) &&
      path &&
      isAbsolute(path) &&
      existsSync(path) === audit &&
      args.length === (live ? 3 : 2)),
  'Use [--checker|--lodge|--restart <plan series>] then --preview, --audit <receipts> or --live-fictional <new private directory> <review hash>.',
);
assert(
  !live || !['--checker', '--restart'].includes(group),
  'Use the offline audit or preview for these archived trials.',
);
const instruction = aiInstructions.interpretation;
const tasks = batch.cases.map(({ name, input, expected }) => {
  assert.deepEqual(
    Object.keys(expected.labels),
    input.expectedActions.map((a) => a.key),
  );
  const version =
    group === '--checker' ? 'response-interpretation-15' : interpretationPromptVersionFor(input);
  if (group === '--restart') assert.equal(version, 'response-interpretation-17');
  const schema = interpretationProviderSchema(input, version);
  const prompt = interpretationPrompt(input, version);
  const outputSchema = JSON.stringify(codexOutputSchema(schema));
  const task = { model: EXTRACTION_MODEL, instruction, prompt, outputSchema };
  return {
    name,
    input,
    version,
    schema,
    task,
    taskHash: contentHash(JSON.stringify(task)),
    expected,
  };
});
assert.equal(new Set(tasks.map((t) => JSON.stringify(t.input.response))).size, tasks.length);
const batchHash = contentHash(
  JSON.stringify(
    tasks.map(({ name, version, taskHash, expected }) => ({ name, version, taskHash, expected })),
  ),
);
if (!live && !audit) {
  for (const { name, version, task } of tasks) console.log(JSON.stringify({ name, version, task }));
  console.log('Review hash:', batchHash);
} else {
  if (live) assert.equal(approval, batchHash, 'The approved requests or reference labels changed.');
  const directory = live ? prepareDataDirectory(path, root) : path;
  const receipts = [];
  const exe = live && resolveCodexExecutable('auto');
  for (const { name, input, version, schema, task, taskHash, expected } of tasks) {
    let receipt;
    if (live) {
      const { codexVersion, codexSha256 } = await auditCodexBoundary(exe, directory);
      await prepareCodex(exe, directory, schema, instruction);
      const start = Date.now();
      const result = await runCodexStructured(exe, directory, task.prompt);
      receipt = {
        name,
        version,
        taskHash,
        batchHash,
        model: EXTRACTION_MODEL,
        codexVersion,
        codexSha256,
        elapsedMs: Date.now() - start,
        ...result,
      };
      record(directory, name, receipt);
    } else receipt = JSON.parse(readFileSync(join(directory, name + '.json'), 'utf8'));
    assert.deepEqual(
      [receipt.name, receipt.version, receipt.taskHash, receipt.batchHash, receipt.model],
      [name, version, taskHash, batchHash, EXTRACTION_MODEL],
    );
    receipts.push(receipt);
    const { proposal, branchChecks = [] } = interpretProviderOutput(receipt.output, input, version);
    const observed = {
      labels: Object.fromEntries(proposal.actions.map((a) => [a.actionKey, a.label])),
      recommendation: proposal.recommendedFollowUpId,
      conditions: Object.fromEntries(branchChecks.map((c) => [c.key, c.status])),
      risks: [...new Set(proposal.risks.map((r) => r.kind))].sort(),
    };
    const match = isDeepStrictEqual(observed, expected);
    if (audit) {
      if (group === '--restart' && name === 'flowers') {
        // The script proposed skipping reconciliation. Keep the original key
        // and the stricter result visible rather than scoring a retrospective match.
        const key = 'validate-engineering-integrity';
        assert.equal(expected.labels[key], 'partial');
        assert.deepEqual(observed, {
          ...expected,
          labels: { ...expected.labels, [key]: 'missing' },
        });
      } else if (name === 'books-refusal') {
        // Keep the observed v15 error in the denominator. Separately challenge
        // today's validator with that response, without making a provider call.
        const key = 'select-minimum-working-set';
        assert.equal(expected.labels[key], 'missing');
        assert.deepEqual(observed, {
          ...expected,
          labels: { ...expected.labels, [key]: 'partial' },
        });
        assert.throws(
          () =>
            interpretProviderOutput(receipt.output, input, interpretationPromptVersionFor(input)),
          AssessmentConflict,
        );
      } else assert.deepEqual(observed, expected, 'Result changed for ' + name);
    }
    console.log(
      name,
      match ? 'matched' : 'review',
      JSON.stringify({ observed, ...(!match && { expected }) }),
    );
  }
  const digest = contentHash(JSON.stringify(receipts));
  console.log('Ordered receipts:', digest);
  if (audit) assert.equal(digest, batch.digest);
}
