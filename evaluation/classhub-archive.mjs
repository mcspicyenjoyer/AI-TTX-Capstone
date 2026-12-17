// Only pinned, closed, synthetic research copies. Never open a running app's data
// with immutable=1: SQLite would ignore uncheckpointed changes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

export function openArchive(directory, retry = false) {
  return closedArchive(
    directory,
    retry
      ? '5a348741d96a18394b968f8ad3b8b35d97a43c297f2d1076e5f6771909ad18d6'
      : '0fef82a942f6e83a6d971ca29f2de6242f5051fd32c9bfc42b570feb842797dc',
    '9 December',
  );
}

export function openIntegratedArchive(directory) {
  return closedArchive(
    directory,
    '6e8f3d9e79ff98deb8cd1c576a3c2e0cbea1906adc8a9bef70ee37821707596f',
    'iteration 7',
  );
}

export function openGenerationRetest(directory) {
  return closedArchive(
    directory,
    '5e8ad3142b05c8021140e79a2382139cda86f607c08f237c7a87348c4bfc2f72',
    'iteration 8 generation',
  );
}

export function openCorrectedArchive(directory) {
  return closedArchive(
    directory,
    'a5e9b97045bfd9fd0fd5a67a7677d5d69f5c3d93c750ce034f476f39a58ca90c',
    'iteration 10',
  );
}

function closedArchive(directory, expected, label) {
  assert(/^[a-f0-9]{64}$/.test(expected), 'Archive hash not pinned.');
  assert(
    directory && isAbsolute(directory),
    'Supply the absolute path to the closed ClassHub archive.',
  );
  const file = join(directory, 'rehearsal.sqlite');
  assert(!['-wal', '-journal', '-shm'].some((s) => existsSync(file + s)), 'Use a closed archive.');
  const digest = createHash('sha256').update(readFileSync(file)).digest('hex');
  assert(
    digest === expected,
    'Not the exact ' + label + ' research archive. Do not use live data.',
  );
  return new DatabaseSync(pathToFileURL(file).href + '?mode=ro&immutable=1', { readOnly: true });
}
