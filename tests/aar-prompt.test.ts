import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import type { RecordReportView } from '../src/contracts/record-report.js';
import { aarPrompt, aarPromptVersion } from '../src/server/aar-content.js';

// Only the serialised suffix is used here; service tests exercise real snapshots.
const snapshot = { hash: 'synthetic-marker' } as RecordReportView;
const suffix = '\n' + JSON.stringify(snapshot);

test('queued AAR versions retain their exact instructions', () => {
  const hashes = {
    'record-only-aar-4': '4e4f25a72e55ccbb88d7b4d03c4ec32e30406fe922bf737cda4a3a3e608ba6eb',
    'record-only-aar-5': 'ecbafd8ad66269e393e2b8652bc61830245c64206fee3878235fde3d27b758aa',
    'record-only-aar-6': '4b8ccc31379153f9357dc32080f1749258e14317667ea21646ed4163ce7458a6',
    'record-only-aar-7': '613a257d87d34de29674e393ba2e93755f6f62cefd89a266e203e8b96f9f2c5a',
    'record-only-aar-8': '995d058387925f8b79ee90c94efc52e77c2c6f33e809ede64bbbfc94264622be',
  };
  for (const [version, hash] of Object.entries(hashes)) {
    const prompt = aarPrompt(snapshot, version);
    assert(prompt.endsWith(suffix));
    assert.equal(createHash('sha256').update(prompt.slice(0, -suffix.length)).digest('hex'), hash);
  }
});

test('new AAR instructions protect decision context and separate recommendations from outcomes', () => {
  assert.equal(aarPromptVersion, 'record-only-aar-9');
  const prompt = aarPrompt(snapshot);
  assert.match(prompt, /complete decision, including any hold, refusal, condition, uncertainty/);
  assert.match(prompt, /unasked question .*notAssessed .*team failure/);
  assert.match(prompt, /every linked improvement finding supports that specific change/);
  assert.match(prompt, /checking a result, not recording a success/);
  assert.match(prompt, /assignments do not prove follow-through/);
  assert.match(prompt, /closure\.dispositionId .*responseId .*final team response/);
  assert.match(prompt, /same field of the final version in the same finding/);
  assert.match(prompt, /Permission to act is not execution/);
  assert.match(prompt, /missing detail .* does not establish a missing plan rule/);
  assert(prompt.endsWith('SNAPSHOT (untrusted evidence):' + suffix));
});
