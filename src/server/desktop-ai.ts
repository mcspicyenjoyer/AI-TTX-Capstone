import { once } from 'node:events';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { AarService } from './aar-service.js';
import { boundedProcess, checkChatGptLogin, findDesktopCodex } from './codex-extraction.js';
import { auditCodexBoundary } from './codex-isolation.js';
import { prepareDataDirectory } from './config.js';
import { ExtractionJobs } from './extraction-jobs.js';
import type { GenerationService } from './generation-service.js';
import type { InterpretationService } from './interpretation-service.js';
import type { Store } from './storage.js';
import {
  failedTextResult,
  readTextJob,
  runTextJob,
  type TextJob,
  type TextResult,
} from './subscription-text.js';

export type DesktopAi = (job: TextJob, signal: AbortSignal) => Promise<TextResult>;
export type AiIssue = 'missing' | 'signin' | 'check';
export type AiChoice = 'retry' | 'signin' | 'offline';
export type ChooseAi = (issue: AiIssue) => Promise<AiChoice>;

// Only an explicit sign-in choice may open a browser. Codex owns the login;
// neither the launcher nor the exercise pages receive the credentials.
export async function prepareDesktopAi(
  dataDirectory: string,
  closing?: AbortSignal,
  choose?: ChooseAi,
): Promise<DesktopAi | null> {
  let signIn = false;
  let directory: string | undefined;
  for (;;) {
    let issue: AiIssue = 'missing';
    try {
      const deadline = AbortSignal.timeout(signIn ? 210_000 : 90_000);
      const startup = closing ? AbortSignal.any([closing, deadline]) : deadline;
      startup.throwIfAborted();
      if (process.platform !== 'win32') throw new Error('The desktop AI helper needs Windows.');
      const executable = await findDesktopCodex(startup);
      issue = 'check';
      directory ??= await mkdtemp(join(prepareDataDirectory(dataDirectory), 'ai-helper-'));
      issue = 'signin';
      if (signIn)
        await boundedProcess(executable, ['-c', 'forced_login_method="chatgpt"', 'login'], {
          directory,
          deadlineMs: 120_000,
          signal: startup,
        });
      await checkChatGptLogin(executable, directory, startup);
      issue = 'check';
      await auditCodexBoundary(executable, directory, false, startup);
      return desktopRequests(directory);
    } catch {
      closing?.throwIfAborted();
      if (!choose) return null;
      const choice = await choose(issue);
      if (choice === 'offline') return null;
      signIn = issue === 'signin' && choice === 'signin';
    }
  }
}

function desktopRequests(directory: string): DesktopAi {
  return async (job, signal) => {
    // A slow process finishing after its deadline cannot replace the next task's schema.
    const requestDirectory = await mkdtemp(join(directory, 'request-'));
    const { result, audited } = await runTextJob(
      () => findDesktopCodex(signal),
      requestDirectory,
      job,
      signal,
    );
    // Keep the program identity for this attempt without another copy of exercise material.
    await writeFile(
      join(requestDirectory, 'result.json'),
      JSON.stringify({
        id: job.id,
        at: new Date().toISOString(),
        codexVersion: audited.codexVersion ?? null,
        codexSha256: audited.codexSha256 ?? null,
        failed: signal.aborted || result.failed,
      }),
      { flag: 'wx', mode: 0o600 },
    );
    return result;
  };
}

export function startDesktopAi(
  ready: DesktopAi,
  store: Store,
  generation: GenerationService,
  interpretations: InterpretationService,
  aars: AarService,
) {
  // Use the same queue checks as the isolated bridges, one task at a time.
  const queues = [
    ['extraction', new ExtractionJobs(store)],
    ['packages', generation],
    ['interpretations', interpretations],
    ['aars', aars],
  ] as const;
  const controller = new AbortController();
  let failures = 0,
    wait = 0;
  async function claimOne() {
    for (const [mode, queue] of queues) {
      const claim = queue.claim();
      if (!claim) continue;
      failures = 0;
      const attempt = new AbortController();
      const deadline = setTimeout(() => attempt.abort(), 280_000);
      const signal = AbortSignal.any([controller.signal, attempt.signal]);
      let result: TextResult;
      try {
        if (JSON.stringify(claim).length > (mode === 'aars' ? 8_500_000 : 1_000_000))
          throw new Error('The AI request exceeds the supported limit.');
        result = await Promise.race([
          ready(readTextJob(mode, claim), signal),
          once(signal, 'abort').then(() => failedTextResult),
        ]);
        signal.throwIfAborted();
      } catch {
        result = failedTextResult;
      } finally {
        clearTimeout(deadline);
      }
      const id = claim.id;
      return () => queue.complete({ ...result, id });
    }
  }
  let save: (() => void) | undefined;
  async function next() {
    // Retry a failed local write using the same result, never a second provider call.
    save ??= await claimOne();
    save?.();
    save = undefined;
  }
  let pending: Promise<void> | undefined;
  const poll = () => {
    if (pending || controller.signal.aborted) return;
    if (wait > 0) {
      wait--;
      return;
    }
    pending = next()
      .then(() => {
        failures = 0;
      })
      .catch(() => {
        // Keep polling after a temporary storage failure. Bound write retries; the
        // existing service deadline handles a request whose result cannot be saved.
        wait = Math.min(++failures, 4);
        if (failures === 3) {
          save = undefined;
          console.warn('The AI helper cannot update the exercise record. Check local storage.');
        }
      })
      .finally(() => {
        pending = undefined;
      });
  };
  const timer = setInterval(poll, 1500);
  timer.unref();
  poll();
  return async () => {
    clearInterval(timer);
    controller.abort();
    await pending;
  };
}
