import { on, once } from 'node:events';
import { existsSync, lstatSync } from 'node:fs';
import { createServer } from 'node:net';
import { isAbsolute, join, resolve } from 'node:path';
import type { Readable } from 'node:stream';
import { buildApp } from './app.js';
import { prepareDataDirectory } from './config.js';
import { prepareDesktopAi, type AiChoice, type AiIssue, type ChooseAi } from './desktop-ai.js';
import { networkConfig, NetworkError, type NetworkConfig } from './network-config.js';

const host = '127.0.0.1';
// .NET Framework can write a UTF-8 preamble when redirecting standard input.
// Keep the pipe byte-preserving so other non-ASCII bytes still fail validation.
const utf8Preamble = '\xef\xbb\xbf';

// Stdin stays in flowing mode so that closing the launcher stops the service.
// Mixing resume() and successive Readable iterators can drop the next reply.
async function launcherLine(input: Readable, limit: number) {
  if (!input.readable) return '';
  let line = '';
  for await (const [chunk] of on(input, 'data', { close: ['end', 'close'] })) {
    line += chunk.toString('latin1');
    const start = line.startsWith(utf8Preamble) ? utf8Preamble.length : 0;
    if (line.length - start > limit) break;
    if (line.includes('\n')) return line.slice(start);
  }
  return '';
}

// Network settings come first. Never put the password in argv or the environment.
export async function desktopNetwork(input: Readable) {
  try {
    const line = await launcherLine(input, 48_000);
    if (!/^[A-Za-z0-9+/]+={0,2}\r?\n$/.test(line)) throw new NetworkError('settings');
    const decoded = Buffer.from(line, 'base64');
    try {
      return networkConfig(JSON.parse(decoded.toString('utf8')));
    } finally {
      decoded.fill(0);
    }
  } catch (error) {
    if (error instanceof NetworkError) throw error;
  }
  throw new NetworkError('settings');
}

// The private launcher pipe also carries a bounded reply to an AI setup
// question. No sign-in command or credential is accepted over HTTP.
export async function desktopAiChoice(input: Readable, issue: AiIssue): Promise<AiChoice> {
  const line = await launcherLine(input, 9);
  const choice = line.replace(/\r?\n$/, '');
  if (choice === 'retry' || choice === 'offline' || (issue === 'signin' && choice === 'signin'))
    return choice;
  throw new Error('The launcher did not confirm an AI choice.');
}

export function desktopDataDirectory(local = process.env.LOCALAPPDATA): string {
  if (
    !local ||
    !isAbsolute(local) ||
    (process.platform === 'win32' && !/^[a-z]:[\\/]/i.test(local))
  )
    throw new Error('Windows local storage is not available.');
  const root = join(local, 'TTX Platform');
  const directory = join(root, 'Data');
  for (const path of [
    root,
    directory,
    ...['demo-track-access.json', 'package-player-access.json', 'package-target.json'].map((name) =>
      join(directory, name),
    ),
  ]) {
    if (existsSync(path) && lstatSync(path).isSymbolicLink())
      throw new Error('The exercise data folder cannot use links.');
  }
  return prepareDataDirectory(directory);
}

// The app needs its exact origin for request checks before it starts listening.
async function freePort() {
  const probe = createServer();
  probe.listen(0, host);
  await once(probe, 'listening');
  const address = probe.address();
  await new Promise<void>((done) => probe.close(() => done()));
  if (!address || typeof address === 'string') throw new Error('No local port available.');
  return address.port;
}

export async function startDesktop(
  local: string | undefined,
  useChatgpt: boolean,
  closing: AbortSignal,
  network?: NetworkConfig,
  chooseAi?: ChooseAi,
) {
  closing.throwIfAborted();
  const dataDirectory = desktopDataDirectory(local);
  const ai = useChatgpt ? await prepareDesktopAi(dataDirectory, closing, chooseAi) : null;
  for (let attempt = 0; ; attempt++) {
    closing.throwIfAborted();
    const port = await freePort();
    closing.throwIfAborted();
    const app = await buildApp({
      dataDirectory,
      publicPort: port,
      staticDirectory: resolve('dist/ui'),
      desktop: true,
      desktopAi: ai ?? undefined,
      network,
    });
    try {
      await app.listen({ host, port });
      return {
        app,
        port,
        status: ai ? 'connected' : useChatgpt && !chooseAi ? 'unavailable' : 'offline',
      };
    } catch (error) {
      await app.close();
      if ((error as NodeJS.ErrnoException).code !== 'EADDRINUSE' || attempt >= 2) throw error;
    }
  }
}

if (import.meta.main) {
  process.umask(0o077);
  // Closing the launcher also cancels a sign-in or local check during startup.
  const lifetime = new AbortController();
  const stop = () => lifetime.abort();
  process.stdin.once('end', stop);
  process.stdin.once('error', stop);
  try {
    const network = process.argv.includes('--lan')
      ? await desktopNetwork(process.stdin)
      : undefined;
    process.stdin.resume();
    const { app, port, status } = await startDesktop(
      process.env.LOCALAPPDATA,
      process.argv.includes('--chatgpt'),
      lifetime.signal,
      network,
      process.argv.includes('--ask-ai')
        ? (issue) => {
            const choice = desktopAiChoice(process.stdin, issue);
            console.log('TTX_AI_WAIT ' + issue);
            return choice;
          }
        : undefined,
    );
    if (!lifetime.signal.aborted) {
      console.log(`TTX_READY ${port} ${status}${network ? ' ' + network.origin + '/' : ''}`);
      await once(lifetime.signal, 'abort');
    }
    await app.close();
    process.exit(0);
  } catch (error) {
    if (lifetime.signal.aborted && error === lifetime.signal.reason) process.exit(0);
    if (error instanceof NetworkError) console.log('TTX_LAN_ERROR ' + error.reason);
    else console.error('TTX Platform could not open the local exercise data.');
    process.exit(1);
  }
}
