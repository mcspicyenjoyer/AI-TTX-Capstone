// Offline forensic replay of two fixed synthetic outputs. Never run the live trial here.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { argv } from 'node:process';
import { URL } from 'node:url';
import { openArchive } from './classhub-archive.mjs';
import { parseSource } from '../dist/server/intake-parsers.js';
import { IntakeStore } from '../dist/server/intake-store.js';
import {
  extractionPacket,
  resolveExtraction,
  extractionProviderSchema,
} from '../dist/server/extraction-prompt.js';
import { validateProposal } from '../dist/server/organisation-validation.js';
import { readStored } from '../dist/server/validation.js';
import { claimChecks, leaveUnconfirmed } from '../dist/contracts/reconciliation.js';
import { decisionPassages, proposedDetail } from '../dist/contracts/decision-passages.js';

const root = argv[2];
assert(root && isAbsolute(root), 'Supply the absolute path of the closed 9 December archive.');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const normal = (value) => value.replace(/\s+/g, ' ').trim();
const folder = new URL('../docs/organisation/example-sme-02/', import.meta.url);
const inputs = [
  [
    '01-Merlion-Network-Diagram.pdf',
    '962595a403125646e46c9092be0a35ebcc558c7ee92baf17038fc4ca62b1eb0f',
  ],
  [
    '02-Merlion-Incident-Response-Plan-v1.2.pdf',
    '18dabd86eb9eed05e6714eded2b71248f000eea71e2d83f9ad8d7669aa6aebff',
  ],
];
const parsed = [];
for (const [filename, digest] of inputs) {
  const bytes = readFileSync(new URL(filename, folder));
  assert.equal(hash(bytes), digest);
  parsed.push((await parseSource({ format: 'pdf', content: bytes.toString('base64') })).units);
}

function quoteCounts(items, units) {
  const refs = items.flatMap((i) => i.evidence);
  let repeated = 0;
  for (const evidence of refs) {
    const text = units.get(evidence.ref);
    const quote = normal(evidence.quote);
    assert(quote && text?.includes(quote), 'Evidence did not match its cited source unit.');
    if (text.indexOf(quote) !== text.lastIndexOf(quote)) repeated++;
  }
  return { matched: refs.length, repeatedInUnit: repeated };
}

// Apply today's review rules only to a detached, pre-confirmation revision.
// This is a regression test, not a fresh model return or an SME decision.
function replayChecks(next, retry) {
  const draft = globalThis.structuredClone(next);
  const checks = claimChecks(draft);
  const flags = checks.map((check) => [
    draft.claims.findIndex((c) => c.id === check.claimId) + 1,
    check.kind,
  ]);
  assert.deepEqual(
    flags,
    retry
      ? [
          [6, 'ambiguous'],
          [19, 'contact'],
          [24, 'contact'],
        ]
      : [[4, 'authority']],
  );
  // The historical review accepted item 4 without the internet restriction.
  // Only today's detached replay returns it to the reviewer as a proposal.
  if (!retry) {
    assert.equal(draft.claims[3].value, 'Approves disconnection of the whole centre.');
    assert.match(normal(checks[0].evidence.excerpt), /whole centre from the internet/);
    assert.match(checks[0].reason, /internet/);
  }
  const kinds = (input) =>
    decisionPassages(input)
      .map((p) => p.kind)
      .sort();
  const expected = retry
    ? ['fallback', 'reconciliation', 'verification']
    : ['fallback', 'verification'];
  assert.deepEqual(kinds(draft), expected);
  assert.deepEqual(
    kinds({ ...draft, exerciseAim: 'Test minimum service for ClassHub.' }),
    expected,
  );
  assert.deepEqual(kinds({ ...draft, exerciseAim: 'Test recovery time only.' }), []);
  assert.deepEqual(
    kinds({ ...draft, exerciseAim: 'Rehearse escalation and restoration.' }),
    retry ? ['escalation', 'reconciliation', 'reconnection'] : ['escalation', 'reconnection'],
  );
  for (const check of checks) {
    const claim = draft.claims.find((c) => c.id === check.claimId);
    if (check.kind === 'ambiguous') {
      assert.match(check.clearer.excerpt, /^ClassHub .*Office server IT Executive$/);
      claim.evidence[claim.evidence.indexOf(check.evidence)] = check.clearer;
    } else leaveUnconfirmed(claim, check.kind);
  }
  const subject = draft.claims[retry ? 32 : 9].subjectId;
  for (const passage of decisionPassages(draft)) {
    const detail = proposedDetail('test-' + passage.kind, subject, passage);
    assert(detail.review === 'pending' && detail.status === 'proposal');
    if (passage.kind === 'verification')
      assert.match(
        detail.value,
        /remain with a staff member.*contact number on record.*Centre Manager is to be informed/,
      );
    draft.claims.push(detail);
  }
  validateProposal(draft, draft.sources);
  assert.deepEqual(claimChecks(draft), []);
  assert.deepEqual(kinds(draft), []);
  if (!retry) {
    assert.equal(draft.claims[3].review, 'pending');
    assert.equal(draft.claims[3].status, 'proposal');
  }
  const accepted = (input) => input.claims.filter((c) => c.review === 'accepted').length;
  assert.equal(accepted(next), retry ? 0 : 15);
  assert.equal(accepted(draft), retry ? 0 : 14);
  log(retry ? 'Retry checks' : 'Manual draft checks', {
    flags,
    optional: expected,
    timingOnly: 0,
    archivedAccepted: accepted(next),
    replayAccepted: accepted(draft),
  });
}

function audit(folder, retry, digest) {
  const bytes = readFileSync(join(folder, 'extraction.json'));
  assert.equal(hash(bytes), digest, 'Unexpected extraction output.');
  const receipt = JSON.parse(bytes);
  const { output } = receipt;
  const db = openArchive(folder, retry);
  try {
    const job = db
      .prepare(
        'SELECT intake_id, revision, input_hash, status, result FROM extraction_jobs WHERE id=?',
      )
      .get(receipt.id);
    assert.equal(job.revision, 3);
    assert.equal(job.status, retry ? 'succeeded' : 'failed');
    assert.equal(receipt.saved, retry);
    const store = new IntakeStore(db);
    const input = store.get(job.intake_id, job.revision);
    assert.equal(input.contentHash, job.input_hash);
    const { sources } = input.draft;
    assert.equal(sources.length, 2);
    for (const [i, s] of sources.entries()) {
      assert(
        s.synthetic &&
          s.contentHash === inputs[i][1] &&
          hash(JSON.stringify(s.units)) === hash(JSON.stringify(parsed[i])),
        'Stored PDF evidence differs from a fresh parse.',
      );
    }
    const units = new Map(extractionPacket(sources).units.map((u) => [u.ref, normal(u.text)]));
    const stats = {
      entities: output.entities.length,
      claims: output.claims.length,
      entityRefs: quoteCounts(output.entities, units),
      claimRefs: quoteCounts(output.claims, units),
    };
    const { draft: next, contentHash } = store.get(job.intake_id, 4);
    replayChecks(next, retry);
    if (retry) {
      readStored(extractionProviderSchema, output);
      const candidate = resolveExtraction(output, sources);
      const saved = { entities: next.entities, claims: next.claims };
      // The resolver generates fresh IDs, so compare all fields with just that prefix removed.
      const stable = (value) =>
        hash(
          JSON.stringify(value, (name, field) => {
            if (!['id', 'subjectId', 'objectId'].includes(name) || !field) return field;
            return field.replace(/^ai-[a-f0-9]{8}-(entity|claim)-/, 'ai-$1-');
          }),
        );
      assert.equal(stable(saved), stable(candidate));
      assert.equal(stable(saved), stable(JSON.parse(job.result)));
      assert([...saved.entities, ...saved.claims].every((item) => item.review === 'pending'));
      assert.equal(store.get(job.intake_id).draft.confirmedProfile, null);
      log('Retry: pending only.', stats);
    } else {
      assert.equal(job.result, null);
      assert.equal(contentHash, 'e7b2eef940d4fea1df86f833c441cb575bdb3b66333b3d13d1178074682f20be');
      assert.equal(next.claims.length, 15);
      assert(next.claims.every((item) => item.review === 'accepted'));
      assert.equal(next.claims.filter((item) => item.status === 'fact').length, 13);
      assert.equal(next.claims.filter((item) => item.status === 'unknown').length, 2);
      validateProposal(next, sources);
      const final = store.get(job.intake_id, 5).draft;
      assert(
        final.confirmedProfile &&
          hash(JSON.stringify(final.claims)) === hash(JSON.stringify(next.claims)),
      );
      // One-at-a-time negative controls and one joint repair on copies, never saved.
      for (const keys of [[], ['c17'], ['c22'], ['c17', 'c22']]) {
        const copy = globalThis.structuredClone(output);
        for (const key of keys) {
          const c = copy.claims.find((item) => item.key === key);
          assert(c.predicate === 'location' && c.object === 'centre' && c.value === null);
          c.value = copy.entities.find((item) => item.key === c.object).name;
          c.object = null;
        }
        if (keys.length === 2) {
          readStored(extractionProviderSchema, copy);
          resolveExtraction(copy, sources);
        } else {
          assert.throws(() => readStored(extractionProviderSchema, copy), /Invalid stored/);
          assert.throws(() => resolveExtraction(copy, sources), /value for this detail/);
        }
      }
      log(
        'Original: rejected. Only joint location repair resolved. Author review separate.',
        stats,
      );
    }
  } finally {
    db.close();
  }
}

audit(root, false, 'bc5e60b89cc5d593335fb50cf672544b7432128648043d40b11e340e590fd661');
audit(
  join(root, 'extractor-verification'),
  true,
  'a96397b150a532d627bb67b324c7ecc7ef0f768e3f01d5dc721c3d4c7fa7c270',
);
