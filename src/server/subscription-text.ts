import { Type } from '@sinclair/typebox';
import { IdSchema } from '../contracts/profile.js';
import { IntakeSourceSchema } from '../contracts/intake.js';
import { GenerationJobSchema } from '../contracts/generation.js';
import { InterpretationJobSchema } from '../contracts/interpretation.js';
import { AarJobSchema, AarOutputSchema } from '../contracts/aar.js';
import { isHostedResponseDraft } from '../contracts/aar-responses.js';
import { aiInstructions } from './ai-settings.js';
import { aarPrompt, aarPromptVersions } from './aar-content.js';
import { responseDraftInstruction, responseDraftTask } from './aar-responses.js';
import { prepareCodex, runCodexExtraction, runCodexStructured } from './codex-extraction.js';
import { runCodexGeneration } from './codex-generation.js';
import { auditCodexBoundary } from './codex-isolation.js';
import { interpretationPrompt, interpretationProviderSchema } from './interpretation-content.js';
import { readStored } from './validation.js';

const tasks = {
  extraction: Type.Object(
    { id: IdSchema, sources: Type.Array(IntakeSourceSchema, { minItems: 1, maxItems: 10 }) },
    { additionalProperties: false },
  ),
  packages: GenerationJobSchema,
  interpretations: InterpretationJobSchema,
  aars: AarJobSchema,
};

export function readTextJob(mode: string, value: unknown) {
  if (!Object.hasOwn(tasks, mode)) throw new Error('Unknown AI helper task.');
  return readStored(tasks[mode as keyof typeof tasks], value);
}

export type TextJob = ReturnType<typeof readTextJob>;
export type TextResult = {
  output: unknown;
  inputTokens: number;
  outputTokens: number;
  failed: boolean;
};
export const failedTextResult = { output: null, inputTokens: -1, outputTokens: -1, failed: true };

// Both transports use the same audited, text-only request and stored prompt version.
export async function runTextJob(
  codex: () => string | Promise<string>,
  directory: string,
  job: TextJob,
  signal: AbortSignal,
) {
  let audited: { codexVersion?: string; codexSha256?: string } = {};
  let result: TextResult;
  try {
    signal.throwIfAborted();
    const exe = await codex();
    audited = await auditCodexBoundary(exe, directory, false, signal);
    signal.throwIfAborted();
    const responses =
      'snapshot' in job && isHostedResponseDraft(job.promptVersion)
        ? responseDraftTask(job.snapshot, job.promptVersion)
        : undefined;
    if ('snapshot' in job) {
      if (!responses && !aarPromptVersions.includes(job.promptVersion))
        throw new Error('AAR prompt version mismatch.');
      await prepareCodex(
        exe,
        directory,
        responses?.schema ?? AarOutputSchema,
        responses ? responseDraftInstruction : aiInstructions.report,
        signal,
      );
    }
    if ('input' in job) {
      await prepareCodex(
        exe,
        directory,
        interpretationProviderSchema(job.input, job.promptVersion),
        aiInstructions.interpretation,
        signal,
      );
    }
    result = {
      ...('snapshot' in job
        ? await runCodexStructured(
            exe,
            directory,
            responses?.prompt ?? aarPrompt(job.snapshot, job.promptVersion),
            signal,
          )
        : 'input' in job
          ? await runCodexStructured(
              exe,
              directory,
              interpretationPrompt(job.input, job.promptVersion),
              signal,
            )
          : 'profile' in job
            ? await runCodexGeneration(exe, directory, job, signal)
            : await runCodexExtraction(exe, directory, job.sources, signal)),
      failed: false,
    };
  } catch {
    result = failedTextResult;
  }
  return { result, audited };
}
