import { expect } from '@playwright/test';
import type { ChildProcess } from 'node:child_process';

// Starting Node and a fresh database can take longer than a UI assertion on a hosted runner.
export async function waitForBrowserServer(server: ChildProcess, baseURL: string) {
  let startupError: Error | undefined;
  server.once('error', (error) => {
    startupError = error;
  });
  await expect
    .poll(
      async () => {
        if (startupError) throw startupError;
        if (server.exitCode !== null || server.signalCode !== null)
          throw new Error(
            `Browser test server stopped during startup: ${server.exitCode ?? server.signalCode}`,
          );
        try {
          return (await fetch(`${baseURL}/healthz`, { signal: AbortSignal.timeout(2_000) })).status;
        } catch {
          return 0;
        }
      },
      { timeout: 15_000, intervals: [100, 250, 500] },
    )
    .toBe(200);
}
