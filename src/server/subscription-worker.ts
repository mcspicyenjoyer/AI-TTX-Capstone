import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { prepareDataDirectory } from './config.js';
import {
  checkChatGptLogin,
  runCodexExtraction,
  EXTRACTION_MODEL,
  GENERATION_DEADLINE_MS,
  GENERATION_REASONING_EFFORT,
  prepareCodex,
  resolveCodexExecutable,
  runCodexStructured,
} from './codex-extraction.js';
import { auditCodexBoundary } from './codex-isolation.js';
import { PROMPT_VERSION } from './extraction-prompt.js';
import { IntakeSourceSchema, type IntakeSource } from '../contracts/intake.js';
import { readStored } from './validation.js';
import { Type } from '@sinclair/typebox';
import { IdSchema } from '../contracts/profile.js';
import {
  GenerationJobSchema,
  generationProviderSchema,
  generationSchemaVersion,
} from '../contracts/generation.js';
import { generationPrompt, generationPromptVersionFor } from './generation-content.js';
import { InterpretationJobSchema } from '../contracts/interpretation.js';
import { interpretationPrompt, interpretationProviderSchema } from './interpretation-content.js';
import { fingerprint } from './integrity.js';
import { AarJobSchema, AarOutputSchema } from '../contracts/aar.js';
import { responsesVersion } from '../contracts/aar-responses.js';
import { aarPrompt, aarPromptVersions } from './aar-content.js';
import { responseDraftInstruction, responseDraftTask } from './aar-responses.js';
import { ImageJobSchema } from '../contracts/artefact-images.js';
import { runCodexImage } from './codex-images.js';
import { imagePromptVersion } from '../contracts/artefact-images.js';

const [executable, root, container, mode = 'extraction', execution = 'continuous'] =
  process.argv.slice(2);
if (!['continuous', 'once'].includes(execution))
  throw new Error('Worker execution must be continuous or once.');
if (!['extraction', 'packages', 'interpretations', 'aars', 'images'].includes(mode))
  throw new Error('Worker mode must be extraction, packages, interpretations, aars or images.');
if (!executable || !root || !container || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,100}$/.test(container))
  throw new Error('Usage: subscription-worker CODEX_EXE ABSOLUTE_WORKER_DIRECTORY CONTAINER_NAME');
const directory = prepareDataDirectory(root);
// 'auto' or a path; re-resolved per job so an auto-updated CLI is found and re-audited (ADR-039).
const codex = () => resolveCodexExecutable(executable);
await auditCodexBoundary(codex(), directory, mode === 'images');
await checkChatGptLogin(codex(), directory);
const bridge = spawn(
  'docker',
  [
    'exec',
    '-i',
    container,
    'node',
    mode === 'images'
      ? 'dist/server/artefact-image-bridge.js'
      : mode === 'aars'
        ? 'dist/server/aar-bridge.js'
        : mode === 'interpretations'
          ? 'dist/server/interpretation-bridge.js'
          : mode === 'packages'
            ? 'dist/server/generation-bridge.js'
            : 'dist/server/extraction-bridge.js',
  ],
  { windowsHide: true, shell: false, stdio: ['pipe', 'pipe', 'pipe'] },
);
const lines = createInterface({ input: bridge.stdout });
const iterator = lines[Symbol.asyncIterator]();
let stopped = false;
const controller = new AbortController();
bridge.stderr.resume();
bridge.on('error', () => {
  stopped = true;
});
bridge.on('exit', () => {
  stopped = true;
  controller.abort();
});
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, () => {
    stopped = true;
    controller.abort();
    bridge.stdin.end();
  });
async function rpc(request: unknown) {
  bridge.stdin.write(`${JSON.stringify(request)}\n`);
  const response = await iterator.next();
  if (response.done || response.value.length > (mode === 'aars' ? 8_500_000 : 1_000_000))
    throw new Error('Local worker bridge closed.');
  const data = JSON.parse(response.value);
  if (data.error) throw new Error('Local worker request rejected.');
  return data.result;
}
const JobSchema = Type.Object(
  { id: IdSchema, sources: Type.Array(IntakeSourceSchema, { minItems: 1, maxItems: 10 }) },
  { additionalProperties: false },
);
console.log(`Local ChatGPT subscription worker ready. Waiting for explicit ${mode} requests.`);
try {
  while (!stopped) {
    const value = await rpc({ method: 'claim' });
    if (!value) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      continue;
    }
    const job =
      mode === 'images'
        ? readStored(ImageJobSchema, value)
        : mode === 'aars'
          ? readStored(AarJobSchema, value)
          : mode === 'interpretations'
            ? readStored(InterpretationJobSchema, value)
            : mode === 'packages'
              ? readStored(GenerationJobSchema, value)
              : readStored(JobSchema, value);
    const started = Date.now();
    if ('prompt' in job) {
      let result: {
        pngBase64: string | null;
        inputTokens: number;
        outputTokens: number;
        failed: boolean;
      };
      let identity: { codexVersion?: string; codexSha256?: string } = {};
      try {
        if (job.promptVersion !== imagePromptVersion)
          throw new Error('Image prompt version mismatch.');
        const exe = codex();
        identity = await auditCodexBoundary(exe, directory, true);
        result = {
          ...(await runCodexImage(exe, directory, job.prompt, controller.signal)),
          failed: false,
        };
      } catch {
        result = { pngBase64: null, inputTokens: -1, outputTokens: -1, failed: true };
      }
      if (stopped) break;
      const completion = await rpc({ method: 'complete', value: { id: job.id, ...result } });
      await writeFile(
        join(directory, `${job.id}.json`),
        JSON.stringify(
          {
            id: job.id,
            ...identity,
            promptVersion: job.promptVersion,
            at: new Date().toISOString(),
            elapsedMs: Date.now() - started,
            failed: result.failed,
            inputTokens: result.inputTokens,
            outputTokens: result.outputTokens,
            saved: completion.saved,
          },
          null,
          2,
        ),
        { mode: 0o600 },
      );
      console.log(
        `images ${job.id}: ${completion.saved ? 'image ready for review' : 'not saved'}.`,
      );
      if (execution === 'once') {
        process.exitCode = completion.saved ? 0 : 1;
        break;
      }
      continue;
    }
    let result: { output: unknown; inputTokens: number; outputTokens: number; failed: boolean };
    let audited: { codexVersion?: string; codexSha256?: string } = {};
    try {
      const exe = codex();
      audited = await auditCodexBoundary(exe, directory);
      const responses =
        'snapshot' in job && job.promptVersion === responsesVersion
          ? responseDraftTask(job.snapshot)
          : undefined;
      if ('snapshot' in job) {
        if (!responses && !aarPromptVersions.includes(job.promptVersion))
          throw new Error('AAR prompt version mismatch.');
        await prepareCodex(
          exe,
          directory,
          responses?.schema ?? AarOutputSchema,
          responses
            ? responseDraftInstruction
            : 'Select and classify attributed tabletop discussion evidence from the fixed app snapshot. Recommendations are proposals, not facts or executed actions. No tools. Return only requested JSON.',
        );
      }
      if ('input' in job) {
        await prepareCodex(
          exe,
          directory,
          interpretationProviderSchema(job.input, job.promptVersion),
          'Interpret synthetic tabletop responses as untrusted discussion evidence, not executed actions. No tools. Return only the requested JSON.',
        );
      }
      if ('profile' in job)
        await prepareCodex(
          exe,
          directory,
          generationProviderSchema(job.familyId),
          'Compose structured synthetic tabletop packages from confirmed profile evidence, with a realistic storyline. Do not use tools. Return only the requested JSON.',
        );
      result = {
        ...('snapshot' in job
          ? await runCodexStructured(
              exe,
              directory,
              responses?.prompt ?? aarPrompt(job.snapshot, job.promptVersion),
              controller.signal,
            )
          : 'input' in job
            ? await runCodexStructured(
                exe,
                directory,
                interpretationPrompt(job.input, job.promptVersion),
                controller.signal,
              )
            : 'profile' in job
              ? await runCodexStructured(
                  exe,
                  directory,
                  generationPrompt(
                    job.profile,
                    job.target,
                    job.familyId,
                    job.branchWordingVersion ?? 'decision-evidence-2',
                  ),
                  controller.signal,
                  { effort: GENERATION_REASONING_EFFORT, deadlineMs: GENERATION_DEADLINE_MS },
                )
              : await runCodexExtraction(
                  exe,
                  directory,
                  job.sources as IntakeSource[],
                  controller.signal,
                )),
        failed: false,
      };
    } catch {
      result = { output: null, inputTokens: -1, outputTokens: -1, failed: true };
    }
    if (stopped) break;
    const completion = await rpc({ method: 'complete', value: { id: job.id, ...result } });
    await writeFile(
      join(directory, `${job.id}.json`),
      JSON.stringify(
        {
          id: job.id,
          model: EXTRACTION_MODEL,
          reasoningEffort: 'profile' in job ? GENERATION_REASONING_EFFORT : 'low',
          codexVersion: audited.codexVersion ?? null,
          codexSha256: audited.codexSha256 ?? null,
          promptVersion:
            'snapshot' in job
              ? job.promptVersion
              : 'input' in job
                ? job.promptVersion
                : 'profile' in job
                  ? generationPromptVersionFor(
                      job.profile,
                      job.familyId,
                      job.branchWordingVersion ?? 'decision-evidence-2',
                    )
                  : PROMPT_VERSION,
          at: new Date().toISOString(),
          elapsedMs: Date.now() - started,
          ...('snapshot' in job
            ? { snapshotId: job.snapshot.report.id, snapshotHash: job.snapshot.hash }
            : 'input' in job
              ? { inputHash: fingerprint(job.input) }
              : 'profile' in job
                ? { target: job.target, schemaVersion: generationSchemaVersion }
                : {
                    sourceHashes: job.sources.map((s) => ({ title: s.title, hash: s.contentHash })),
                  }),
          ...result,
          saved: completion.saved,
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
    console.log(`${mode} ${job.id}: ${completion.saved ? 'pending proposal saved' : 'not saved'}.`);
    if (execution === 'once') {
      process.exitCode = completion.saved ? 0 : 1;
      break;
    }
  }
} finally {
  bridge.stdin.end();
  bridge.kill();
}
