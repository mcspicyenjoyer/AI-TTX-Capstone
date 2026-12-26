import type { Static } from '@sinclair/typebox';
import { generationProviderSchema, type GenerationJobSchema } from '../contracts/generation.js';
import {
  GENERATION_DEADLINE_MS,
  GENERATION_REASONING_EFFORT,
  prepareCodex,
  runCodexStructured,
} from './codex-extraction.js';
import { generationPrompt } from './generation-content.js';

// The subscription helper and authorised rehearsals use the same package request.
// Each caller audits the CLI before handing it a claimed job.
export async function runCodexGeneration(
  executable: string,
  directory: string,
  job: Static<typeof GenerationJobSchema>,
  signal?: AbortSignal,
) {
  await prepareCodex(
    executable,
    directory,
    generationProviderSchema(job.familyId),
    'Compose structured synthetic tabletop packages from confirmed profile evidence, with a realistic storyline. Do not use tools. Return only the requested JSON.',
  );
  return runCodexStructured(
    executable,
    directory,
    generationPrompt(
      job.profile,
      job.target,
      job.familyId,
      job.branchWordingVersion ?? 'decision-evidence-2',
    ),
    signal,
    { effort: GENERATION_REASONING_EFFORT, deadlineMs: GENERATION_DEADLINE_MS },
  );
}
