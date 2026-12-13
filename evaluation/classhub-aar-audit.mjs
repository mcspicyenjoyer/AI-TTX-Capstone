// Offline audit of the archived 9 December 2026 synthetic rehearsal only.
/* global structuredClone */
import assert from 'node:assert/strict';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { argv } from 'node:process';
import { openArchive } from './classhub-archive.mjs';
import { validateAar, validateReviewedAar, AarReviewProblem } from '../src/server/aar-content.js';
import { aarReviewChecks, responseLimits } from '../src/contracts/aar-review-checks.js';

const root = argv[2];
assert(root && isAbsolute(root), 'Provide an absolute path to the closed ClassHub archive.');
const id = 'aar-44bb7c41-81e4-4065-bade-c705526fae0c';
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const read = (name) => JSON.parse(readFileSync(join(root, name + '.json'), 'utf8'));
const snapshot = read('snapshot');
const draft = read('aar-' + id);
const { report } = snapshot;
const { record } = draft.view;
const { proposal } = record;

assert.equal(hash(report), 'f57dcb3736ee30606bc18592a57fb56269520c102a3b767e7c559814d3786d41');
assert.equal(hash(record), 'c84f529959ef0607e1d8eea20514a0a2911552e2f633601266437d1d19da183d');
assert.equal(snapshot.hash, hash(report));
assert.equal(draft.view.hash, hash(record));
assert.equal(record.id, id);
assert.equal(record.runId, report.runId);
assert.equal(record.snapshotId, report.id);
assert.equal(record.snapshotHash, snapshot.hash);
assert.equal(hash(draft.result.output), hash(proposal));
assert(record.review === null && record.status === 'ready');

const db = openArchive(root);
try {
  const saved = db
    .prepare('SELECT payload, content_hash FROM record_reports WHERE id=?')
    .get(report.id);
  const latest = db
    .prepare(
      'SELECT payload, content_hash FROM aar_revisions WHERE id=? ORDER BY revision DESC LIMIT 1',
    )
    .get(id);
  assert(saved?.content_hash === snapshot.hash && saved.payload === JSON.stringify(report));
  assert(latest?.content_hash === draft.view.hash && latest.payload === JSON.stringify(record));
} finally {
  db.close();
}

validateAar(proposal, snapshot);
// Run only the validation functions, not an approval or a live job.
assert.deepEqual(aarReviewChecks(proposal, snapshot), []);
const validateForReview = (candidate, links) =>
  validateReviewedAar(candidate, snapshot, new Set(), links);
validateForReview(proposal);
const strengths = proposal.objectives.flatMap((o) => o.strengths);
const gaps = proposal.objectives.flatMap((o) => o.areasForImprovement);
const citations = [...strengths, ...gaps].flatMap((finding) => finding.evidence);
const records = new Map(report.records.map((r) => [r.id, r]));
let fullFields = 0;
for (const { recordId, field, quote } of citations) {
  const matches = records.get(recordId).fields.filter((f) => f.label === field);
  assert(matches.length === 1 && matches[0].value.includes(quote));
  if (matches[0].value === quote) fullFields++;
}
const released = report.records
  .filter((r) => r.kind === 'release')
  .flatMap((r) =>
    r.fields.filter((f) => /^releasedProfileGap\.\d+$/.test(f.label)).map((f) => f.value),
  );
const cited = gaps
  .filter((g) => g.category === 'profile-gap')
  .flatMap((g) => g.evidence.map((e) => e.quote));
assert(released.every((text) => cited.includes(text)));
const dispositionGaps = report.records.filter(
  (r) => r.kind === 'disposition' && r.fields.some((f) => f.label === 'unresolvedGaps' && f.value),
);
const citedDispositions = dispositionGaps.filter((r) =>
  citations.some((e) => e.recordId === r.id && e.field === 'unresolvedGaps'),
);
const supplemental = [...responseLimits(proposal, snapshot).values()];
assert.equal(supplemental.length, 4);
assert.deepEqual(
  new Set([...supplemental, ...citedDispositions].map((r) => r.id)),
  new Set(dispositionGaps.map((r) => r.id)),
);
assert(supplemental.some((n) => n.text === 'No approval or disconnection was observed.'));
assert(supplemental.some((n) => n.text === 'No restore, reconciliation or approval was observed.'));
const actions = proposal.improvementActions;
assert(
  actions.every(
    (a) => a.status === 'proposed' && !a.owner && !a.dueDate && a.findingIds.length === 1,
  ),
);
assert(gaps.every((g) => actions.filter((a) => a.findingIds.includes(g.id)).length === 1));
console.log({
  revision: record.revision,
  objectives: proposal.objectives.length,
  strengths: strengths.length,
  improvementFindings: gaps.length,
  literalCitations: citations.length,
  distinctRecords: new Set(citations.map((e) => e.recordId)).size,
  fullFields,
  releasedGapOccurrences: released.length,
  distinctGapsCited: new Set(cited).size,
  nonemptyDispositionGaps: dispositionGaps.length,
  directlyCitedDispositionGaps: citedDispositions.length,
  supplementalContextOnly: supplemental.length,
  linkedUnassignedProposals: actions.length,
});

// Each probe changes a fresh copy. The final three test meaning, not just referential integrity.
function probe(name, edit, expectedError, expectedCheck) {
  const altered = structuredClone(proposal);
  edit(altered);
  try {
    validateAar(altered, snapshot);
  } catch (error) {
    if (error.constructor !== Error) throw error;
    assert(expectedError, name + ': unexpected structural rejection');
    assert.match(error.message, expectedError);
    console.log(name + ': rejected');
    return;
  }
  assert(!expectedError, name + ': expected rejection');
  const checks = aarReviewChecks(altered, snapshot);
  assert.deepEqual(
    checks.map((c) => c.kind),
    [expectedCheck],
  );
  assert.throws(() => validateForReview(altered), AarReviewProblem);
  const [check] = checks;
  if (check.kind === 'link') {
    assert.equal(check.suggestedId, 'r-i1');
    assert.equal(check.findingId, 'm-i1');
    altered.improvementActions[3].findingIds = [check.suggestedId];
  } else if (check.kind === 'context') {
    assert.equal(check.context, 'Hold normal use.');
    altered.objectives[2].strengths[1].evidence[0].quote = check.context;
  } else {
    altered.improvementActions[3].proposal = 'Check whether the restore test succeeded.';
  }
  validateForReview(altered);
  console.log(name + ': draft retained; review stopped; corrected copy passed');
}
probe(
  'Invented quote',
  (p) => {
    p.objectives[0].strengths[0].evidence[0].quote = 'The test succeeded.';
  },
  /invented quotation/,
);
probe(
  'Wrong objective',
  (p) => {
    p.objectives[0].strengths[1].evidence[0] = p.objectives[1].strengths[0].evidence[0];
  },
  /another objective position/,
);
probe(
  'Truncated profile gap',
  (p) => {
    p.objectives[2].areasForImprovement[0].evidence[0].quote = 'An annual test is required';
  },
  /profile gap origin/,
);
probe(
  'Missing finding',
  (p) => {
    p.improvementActions[3].findingIds = ['missing'];
  },
  /unresolved finding/,
);
probe(
  'Assigned draft owner',
  (p) => {
    p.improvementActions[3].owner = 'duty-lead';
  },
  /schema/,
);
probe(
  'Unrelated but valid finding',
  (p) => {
    p.improvementActions[3].findingIds = ['m-i1'];
  },
  null,
  'link',
);
probe(
  'Unsupported recommendation',
  (p) => {
    p.improvementActions[3].proposal = 'Record that the restore test succeeded.';
  },
  null,
  'outcome',
);
probe(
  'Quote without the decision',
  (p) => {
    p.objectives[2].strengths[1].evidence[0].quote = 'normal use.';
  },
  null,
  'context',
);
assert.equal(hash(record), draft.view.hash);
assert.equal(hash(report), snapshot.hash);
