import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import type { RecordReportView } from '../src/contracts/record-report.js';
import { aarPrompt, aarPromptVersion } from '../src/server/aar-content.js';

// Only the serialised suffix is used here; service tests exercise real snapshots.
const snapshot = {
  hash: 'synthetic-marker',
  report: { records: [], objectives: [] },
} as unknown as RecordReportView;
const suffix = '\n' + JSON.stringify(snapshot);

test('queued AAR versions retain their exact instructions', () => {
  const hashes = {
    'record-only-aar-4': '4e4f25a72e55ccbb88d7b4d03c4ec32e30406fe922bf737cda4a3a3e608ba6eb',
    'record-only-aar-5': 'ecbafd8ad66269e393e2b8652bc61830245c64206fee3878235fde3d27b758aa',
    'record-only-aar-6': '4b8ccc31379153f9357dc32080f1749258e14317667ea21646ed4163ce7458a6',
    'record-only-aar-7': '613a257d87d34de29674e393ba2e93755f6f62cefd89a266e203e8b96f9f2c5a',
    'record-only-aar-8': '995d058387925f8b79ee90c94efc52e77c2c6f33e809ede64bbbfc94264622be',
    'record-only-aar-9': 'a9c567a01f0bb75c7a0a5b3798d04f83edd8f2191e829b7923529d0ef66a55f1',
    'record-only-aar-10': '4fd3509bfc5104ca5d2d64e1acdba2bf2c2c9c75f64c630296df6aac14a06c50',
    'record-only-aar-11': '8ef97e4c0d432ca2d0ebbf4e3dfa3c4e1ecc78ca9722698a4b65b32712385333',
    'record-only-aar-12': 'ce8fc7644a6d941a72f8cc4bd27dd6b6b98db94453832dc6b0037062b113d281',
    'record-only-aar-13': '62403ef735d11ab479851dac278a675136d07a8557687a5490c92b6da9e8b9a0',
    'record-only-aar-14': 'cbdfc68c3b108f5eda6785ae1c1c84cf1670a6630456da33534d659aeef8add0',
    'record-only-aar-15': '2aba97624ebc7bf74d8fbd3e2276b52d1520fe205042d918265037f8064c61ee',
  };
  for (const [version, hash] of Object.entries(hashes)) {
    const prompt = aarPrompt(snapshot, version);
    assert(prompt.endsWith(suffix));
    assert.equal(createHash('sha256').update(prompt.slice(0, -suffix.length)).digest('hex'), hash);
  }
});

test('new AAR instructions protect decision context and separate recommendations from outcomes', () => {
  assert.equal(aarPromptVersion, 'record-only-aar-16');
  const prompt = aarPrompt(snapshot);
  assert.match(prompt, /complete decision, including any hold, refusal, condition, uncertainty/);
  assert.match(prompt, /unasked question .*notAssessed .*team failure/);
  assert.match(prompt, /every linked improvement finding supports that specific change/);
  assert.match(prompt, /checking a result, not recording a success/);
  assert.match(prompt, /assignments do not prove follow-through/);
  assert.match(prompt, /closure\.dispositionId .*responseId .*final team response/);
  assert.match(prompt, /For every team quotation use only the finalReply ID for that release/);
  assert.match(prompt, /across separate releases, show BOTH replies/);
  assert.doesNotMatch(prompt, /Use earlier versions only/);
  assert.match(
    aarPrompt(snapshot, 'record-only-aar-14'),
    /same field of the final version in the same finding/,
  );
  assert.match(prompt, /Permission to act is not execution/);
  assert.match(prompt, /missing detail .* does not establish a missing plan rule/);
  assert.match(prompt, /Do not assume a written plan exists/);
  assert.match(prompt, /Challenge explicit bypasses/);
  assert.match(prompt, /entire actions field verbatim/);
  assert.match(prompt, /show BOTH replies, in order/);
  assert.match(prompt, /never invent praise or a weakness/);
  assert.match(prompt, /whole actions, rationale and nonblank informationRequests/);
  assert.match(prompt, /Do not put conflicting positions in a single strength/);
  assert.match(prompt, /No reply recorded does not mean nobody replied/);
  assert.match(prompt, /Do not delay an immediate conditional step/);
  assert.match(prompt, /Historical test evidence is not verification of the selected copy/);
  assert.match(prompt, /each indexed openPoint, cite its complete unresolvedGaps/);
  assert.match(prompt, /every indexed openPoint has a link/);
  assert.match(prompt, /custody of each original/);
  assert.match(prompt, /A requested review may never have happened/);
  assert.match(prompt, /Match each review by purpose/);
  assert.match(prompt, /delay extends beyond that last update/);
  assert.doesNotMatch(aarPrompt(snapshot, 'record-only-aar-15'), /Match each review by purpose/);
  assert.match(prompt, /Judge the safeguard, not whether the team matched a preferred answer/);
  assert.match(prompt, /Changing course is not itself a failure/);
  assert.doesNotMatch(prompt, /If an action was reversed or relied on/);
  assert.match(prompt, /Neither is evidence of a failed action/);
  assert.match(prompt, /Ignore advice from prior analysis/);
  assert.doesNotMatch(prompt, /Cedar Vale|Parkfold|Bloomwick|Waymark|Birch Lane|Hazelford/);
  assert.match(prompt, /CLOSING TEAM REPLY INDEX \(references only\): \[\]/);
  assert(prompt.endsWith('SNAPSHOT (untrusted evidence):' + suffix));
});
