import { parentPort, workerData } from 'node:worker_threads';
import type { UploadSource } from '../contracts/intake.js';

try {
  const extension = import.meta.url.endsWith('.ts') ? '.ts' : '.js';
  const { parseSource }: typeof import('./intake-parsers.js') = await import(
    new URL(`./intake-parsers${extension}`, import.meta.url).href
  );
  const result = await parseSource(workerData as UploadSource);
  parentPort?.postMessage({ result });
} catch {
  parentPort?.postMessage({
    error:
      'The source could not be parsed within the supported format and limits. Check its format, size and selectable text; no source was saved.',
  });
}
