import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { decisionPassages, proposedDetail } from '../src/contracts/decision-passages.js';
import { aimQuestions } from '../src/contracts/intake-guidance.js';
import type { Intake } from '../src/contracts/intake.js';
import type { Evidence } from '../src/contracts/profile.js';
import { parseSource } from '../src/server/intake-parsers.js';
import { merlionProfile } from '../src/server/merlion-profile.js';

const file = new URL(
  '../docs/organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf',
  import.meta.url,
);
const bytes = readFileSync(file);
const parsed = await parseSource({ format: 'pdf', content: bytes.toString('base64') });
test('the Merlion example quotes the two current teaching PDFs and keeps its exercise clock separate', async () => {
  const diagram = readFileSync(new URL('01-Merlion-Network-Diagram.pdf', file));
  const network = await parseSource({ format: 'pdf', content: diagram.toString('base64') });
  const references = [
    ...merlionProfile.statements,
    ...merlionProfile.environment!.entities,
  ].flatMap((item) => item.evidence);
  const compact = (text: string) => text.replace(/\s+/g, ' ');
  for (const [id, data, document] of [
    ['irp', bytes, parsed],
    ['network', diagram, network],
  ] as const) {
    assert.equal(
      merlionProfile.sources.find((s) => s.id === id)?.contentHash,
      createHash('sha256').update(data).digest('hex'),
    );
    const citations = references.filter((r) => r.sourceId === id);
    assert.ok(citations.length);
    for (const ref of citations) {
      const page = ref.locator.split(',')[0]!.toLowerCase();
      assert.ok(
        document.units.some(
          (u) => u.locator.startsWith(page + ';') && compact(u.text).includes(compact(ref.excerpt)),
        ),
        ref.locator,
      );
    }
  }
  assert.deepEqual(
    references.filter((r) => r.sourceId === 'setup').map((e) => e.locator),
    ['Exercise start'],
  );
  assert.equal(merlionProfile.statements.find((s) => s.id === 'test-result')?.status, 'unknown');
  assert.equal(merlionProfile.statements.find((s) => s.id === 'protection')?.status, 'unknown');
});
const page = parsed.units.find((u) => u.locator === 'page 6; text segment 1')!;
const paper: Evidence = {
  sourceId: 'plan',
  locator: page.locator,
  excerpt: page.text.match(/front desk staff are to use[^;]+;/)![0],
};
const clean = (text: string) => text.replace(/\s+/g, ' ');

// Use the same real parser and synthetic source as the rehearsal. The small
// drafts below exercise omissions, not a second run of the AI extractor.
function draft(): Intake {
  const now = '2026-12-09T00:00:00.000Z';
  return {
    id: 'test',
    revision: 1,
    createdAt: now,
    updatedAt: now,
    synthetic: true,
    organisationName: 'Synthetic example',
    confirmedProfile: null,
    sources: [
      {
        id: 'plan',
        title: 'Incident plan',
        version: '1.2',
        synthetic: true,
        kind: 'irp',
        format: 'pdf',
        ...parsed,
        contentHash: createHash('sha256').update(bytes).digest('hex'),
      },
    ],
    entities: [
      {
        id: 'service',
        kind: 'service',
        name: 'Attendance',
        evidence: [paper],
        review: 'pending',
      },
    ],
    claims: [
      {
        id: 'summary',
        subjectId: 'service',
        predicate: 'description',
        objectId: null,
        value:
          'Use printed class lists and paper attendance records when ClassHub is unavailable; update ClassHub after recovery.',
        explanation: 'The plan provides a paper fallback.',
        evidence: [paper],
        review: 'pending',
        status: 'fact',
      },
    ],
  };
}
const kinds = (d: Intake) =>
  decisionPassages(d)
    .map((p) => p.kind)
    .sort();

test('an exact citation alone does not carry a missing decision into the draft', () => {
  const d = draft();
  const before = structuredClone(d);
  assert.deepEqual(kinds(d), ['fallback', 'reconciliation', 'verification']);
  for (const { evidence } of decisionPassages(d)) {
    assert.equal(evidence.sourceId, paper.sourceId);
    assert.equal(evidence.locator, page.locator);
    assert(evidence.excerpt.length <= 600 && page.text.includes(evidence.excerpt));
  }
  assert.deepEqual(d, before);

  const summary = d.claims[0]!;
  summary.review = 'accepted';
  summary.value = 'Use the latest printed class lists and record attendance on paper.';
  d.entities.push({
    id: 'ops',
    name: 'Operations Executive',
    kind: 'role',
    review: 'accepted',
    evidence: [paper],
  });
  d.claims.push({
    ...summary,
    id: 'recovery',
    subjectId: 'ops',
    predicate: 'authority',
    value: 'Checks restored lists with front desk and reconciles paper changes.',
  });
  // The operator retained reconciliation, but omitted who runs the fallback.
  assert.deepEqual(kinds(d), ['fallback', 'verification']);
  summary.value = 'Front desk staff: ' + summary.value;
  assert.deepEqual(kinds(d), ['verification']);
});

test('hold and a verified number do not cover a missing or misdirected notification', () => {
  const d = draft();
  const evidence = decisionPassages(d).find((p) => p.kind === 'verification')!.evidence;
  const value =
    'If unsure, keep the student with staff while the front desk confirms with the parent using the contact number on record';
  const claim = { ...d.claims[0]!, id: 'hold', value, evidence: [evidence] };
  d.claims.push(claim);
  assert(kinds(d).includes('verification'));
  claim.value = value + ' and notify the wrong office.';
  assert(kinds(d).includes('verification'));
  claim.value = value + ' and notify the Centre Manager.';
  assert(!kinds(d).includes('verification'));
  claim.value = value;
  const notification = {
    ...claim,
    id: 'notify',
    value: 'Notify the Centre Manager.',
    evidence: [paper],
  };
  d.claims.push(notification);
  assert(kinds(d).includes('verification'));
  notification.evidence = [evidence];
  assert(!kinds(d).includes('verification'));
});

test('an exact pending addition or deliberate dismissal clears only its own prompt', () => {
  const d = draft();
  const items = decisionPassages(d);
  for (const item of items) {
    const detail = proposedDetail(item.kind, 'service', item);
    assert.equal(detail.status, 'proposal');
    assert.equal(detail.review, 'pending');
    if (item.kind === 'fallback')
      assert.match(String(detail.value), /^If ClassHub is unavailable:/);
    if (item.kind === 'verification')
      assert.match(
        String(detail.value),
        /only to be released.*contact number on record.*Centre Manager/,
      );
    d.claims.push(detail);
  }
  assert.deepEqual(kinds(d), []);
  for (const claim of d.claims.slice(1)) claim.review = 'rejected';
  assert.deepEqual(kinds(d), []);
  const hold = d.claims.find((c) => c.id === 'verification')!;
  hold.evidence = [paper];
  assert.deepEqual(kinds(d), ['verification']);
  hold.evidence = [items.find((p) => p.kind === 'verification')!.evidence];
  hold.value = 'Part of this is wrong.';
  assert.deepEqual(kinds(d), ['verification']);
});

test('retain details from the explanation and ignore a different named system', () => {
  const d = draft();
  d.claims[0]!.explanation = 'Front desk staff use the latest printed lists and record attendance.';
  assert.deepEqual(kinds(d), ['reconciliation', 'verification']);
  d.entities.push({ ...d.entities[0]!, id: 'elsewhere', kind: 'system', name: 'Customer portal' });
  d.exerciseAim = 'Keep Customer portal running.';
  assert.deepEqual(kinds(d), []);
});

test('explicit goals narrow the review, including escalation and safe reconnection', () => {
  const d = draft();
  d.exerciseAim = 'Test recovery time, not restoration or escalation.';
  assert.deepEqual(kinds(d), []);
  d.exerciseAim = 'Check the restore test evidence only.';
  assert.deepEqual(kinds(d), []);
  d.exerciseAim = 'Test authorised collection, not restoration.';
  assert.deepEqual(kinds(d), ['verification']);
  d.exerciseAim = 'Reconcile paper changes only.';
  assert.deepEqual(kinds(d), ['reconciliation']);
  d.exerciseAim = 'Test the paper fallback.';
  assert.deepEqual(kinds(d), ['fallback', 'reconciliation', 'verification']);
  d.exerciseAim = 'Test who permits reconnection.';
  assert.deepEqual(kinds(d), ['reconnection']);
  d.exerciseAim = 'Review escalation and restoration.';
  assert.deepEqual(kinds(d), ['escalation', 'reconciliation', 'reconnection']);
  const escalation = decisionPassages(d).find((p) => p.kind === 'escalation')!.evidence;
  assert.equal(escalation.locator, 'page 4; text segment 1');
  assert.match(escalation.excerpt, /^If the Centre Manager cannot be reached,/);
  d.claims.push({
    ...d.claims[0]!,
    id: 'escalate',
    value: 'Contact the Director if the Centre Manager is unreachable.',
    evidence: [escalation],
  });
  assert.deepEqual(kinds(d), ['reconciliation', 'reconnection']);
});

test('a confirmed chain from the plan avoids asking for the same escalation details twice', () => {
  const d = draft();
  d.exerciseAim = 'Rehearse escalation.';
  const { evidence } = decisionPassages(d)[0]!;
  const claim = d.claims[0]!;
  d.entities[0]!.review = 'accepted';
  claim.review = 'accepted';
  claim.value = clean(evidence.excerpt);
  assert.equal(aimQuestions(d)[0]?.topic, 'escalation');
  claim.evidence = [evidence];
  claim.status = 'proposal';
  assert.equal(aimQuestions(d)[0]?.topic, 'escalation');
  claim.status = 'fact';
  assert.deepEqual(aimQuestions(d), []);
  assert.deepEqual(kinds(d), []);
});

test('no prompts for reported practice, unrelated inputs, no retained statements or a confirmed profile', () => {
  const d = draft();
  const source = d.sources[0]!;
  assert.deepEqual(
    decisionPassages({ ...d, sources: [{ ...source, kind: 'setup', format: 'guided' }] }),
    [],
  );
  assert.deepEqual(decisionPassages({ ...d, sources: [{ ...source, kind: 'network' }] }), []);
  assert.deepEqual(decisionPassages({ ...d, sources: [{ ...source, id: 'other' }] }), []);
  assert.deepEqual(decisionPassages({ ...d, claims: [] }), []);
  assert.deepEqual(
    decisionPassages({ ...d, confirmedProfile: { profileId: 'test', revisionId: 'one' } }),
    [],
  );
  d.claims[0]!.review = 'rejected';
  assert.deepEqual(kinds(d), []);
});
