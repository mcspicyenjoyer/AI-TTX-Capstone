import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Intake } from '../src/contracts/intake.js';
import {
  decideSuggestions,
  reviewQueue,
  revisitChangedItems,
} from '../src/contracts/intake-review.js';

function suggestions(count = 2): Intake {
  const excerpt = (n: number) => 'Bookings ' + n + ' depends on Office server.';
  const passage = (n: number) => ({ sourceId: 'plan', locator: 'Row ' + n, excerpt: excerpt(n) });
  const numbers = Array.from({ length: count }, (_, i) => i + 1);
  return {
    id: 'draft',
    revision: 1,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    organisationName: 'Fictional office',
    synthetic: true,
    confirmedProfile: null,
    sources: [
      {
        id: 'plan',
        kind: 'irp',
        format: 'text',
        title: 'Plan',
        version: '1',
        synthetic: true,
        warnings: [],
        contentHash: '0'.repeat(64),
        units: numbers.map((n) => ({
          id: 'row-' + n,
          kind: 'text',
          locator: passage(n).locator,
          text: excerpt(n),
        })),
      },
    ],
    entities: [
      {
        id: 'office',
        kind: 'system',
        name: 'Office server',
        review: 'accepted',
        evidence: [passage(1)],
      },
      ...numbers.map((n) => ({
        id: 'service-' + n,
        kind: 'service' as const,
        name: 'Bookings ' + n,
        review: 'pending' as const,
        evidence: [passage(n)],
      })),
    ],
    claims: numbers.map((n) => ({
      id: 'link-' + n,
      subjectId: 'service-' + n,
      predicate: 'depends-on',
      objectId: 'office',
      status: 'fact',
      value: null,
      explanation: excerpt(n),
      evidence: [passage(n)],
      review: 'pending',
    })),
  };
}

test('only the displayed names change, not another group, earlier decisions or their statements', () => {
  const saved = suggestions(13);
  const draft = structuredClone(saved);
  const { groups, separate } = reviewQueue(draft, saved, []);
  assert.deepEqual(
    groups.map((g) => g.rows.length),
    [6, 6],
  );
  assert.deepEqual(
    separate.map((item) => item.id),
    ['service-13'],
  );
  decideSuggestions(draft, groups[0]!.rows, 'accepted');
  assert.deepEqual(draft.entities.slice(7), saved.entities.slice(7));
  assert.deepEqual(draft.claims, saved.claims);
  assert.equal(draft.entities.filter((item) => item.review === 'accepted').length, 7);
  decideSuggestions(draft, groups[0]!.rows, 'pending');
  assert.deepEqual(draft, saved);
  decideSuggestions(draft, [draft.entities[2]!], 'rejected');
  const revised = reviewQueue(draft, saved, []);
  assert.deepEqual(
    revised.groups[0]!.rows.map((item) => item.id),
    ['service-1', 'service-3', 'service-4', 'service-5', 'service-6'],
  );
  assert.deepEqual(revised.groups[1], groups[1]);
  assert.deepEqual(revised.separate, separate);
  draft.entities[3]!.kind = 'role';
  const moved = reviewQueue(draft, saved, []);
  assert.equal(moved.groups[0]!.rows.length, 4);
  assert.deepEqual(moved.groups[1], groups[1]);
});

test('changed, duplicate, uncited, manually added, unclassified and reported names stay separate', () => {
  const saved = suggestions(10);
  saved.entities[2]!.name = ' bookings   1 ';
  saved.entities[3]!.kind = 'unclassified';
  saved.entities[4]!.evidence = saved.entities[5]!.evidence;
  saved.entities[6]!.review = 'rejected';
  saved.entities[7]!.evidence[0]!.sourceId = 'answers';
  saved.sources.push({ ...saved.sources[0]!, id: 'answers', kind: 'setup', format: 'guided' });
  const draft = structuredClone(saved);
  draft.entities[5]!.name = 'Bookings';
  draft.entities[8]!.kind = 'role';
  draft.entities.push({ ...draft.entities[1]!, id: 'extra', name: 'Office' });
  const { groups, separate } = reviewQueue(draft, saved, []);
  assert.deepEqual(
    groups.map((g) => g.rows.map((item) => item.id)),
    [['service-9', 'service-10']],
  );
  assert.deepEqual(
    separate.map((item) => item.id),
    [
      'service-1',
      'service-2',
      'service-3',
      'service-4',
      'service-5',
      'service-7',
      'service-8',
      'extra',
    ],
  );
});

test('grouping is limited to direct documented dependencies, never duties, recovery or uncertainty', () => {
  const saved = suggestions(14);
  for (const item of saved.entities) item.review = 'accepted';
  const claims = saved.claims;
  for (const [i, predicate] of (
    [
      'authority',
      'rto-hours',
      'rpo-hours',
      'restore-tested',
      'supported-by',
      'description',
    ] as const
  ).entries()) {
    claims[i]!.predicate = predicate;
  }
  for (const [i, status] of (
    ['conflict', 'proposal', 'assumption', 'unknown'] as const
  ).entries()) {
    claims[6 + i]!.status = status;
  }
  claims[10]!.explanation = 'This assumes the team can use the server.';
  claims.push({ ...claims[11]!, id: 'disputed', status: 'conflict', objectId: null });
  const { groups, separate } = reviewQueue(saved, saved, []);
  assert.deepEqual(
    groups.map((g) => g.rows.map((item) => item.id)),
    [['link-13', 'link-14']],
  );
  assert.equal(separate.length, 13);
  assert.equal(
    reviewQueue(saved, saved, [
      {
        claimId: 'link-13',
        kind: 'ambiguous',
        reason: 'Check the quote.',
        evidence: claims[12]!.evidence[0]!,
      },
    ]).groups.length,
    0,
  );
});

test('a change to a kept item reopens only its own linked decisions', () => {
  const before = suggestions();
  for (const item of [...before.entities, ...before.claims]) item.review = 'accepted';
  const next = structuredClone(before);
  next.entities[1]!.name = 'New service';
  revisitChangedItems(before, next);
  assert.equal(next.entities[1]!.review, 'pending');
  assert.equal(next.claims[0]!.review, 'pending');
  assert.deepEqual(next.claims[1], before.claims[1]);
  const other = structuredClone(before);
  other.entities[0]!.review = 'rejected';
  revisitChangedItems(before, other);
  assert.equal(other.entities[0]!.review, 'rejected');
  assert.ok(other.claims.every((c) => c.review === 'pending'));
});

test('a diagram label, a clipped qualification or an edited link cannot join direct statements', () => {
  const saved = suggestions(8);
  for (const item of saved.entities) item.review = 'accepted';
  const units = saved.sources[0]!.units;
  const links = saved.claims;
  units[0]!.text = links[0]!.evidence[0]!.excerpt = 'Bookings 1 | Office server';
  units[1]!.text = 'Bookings 2 depends on Office server only when the main service is down.';
  links[1]!.evidence[0]!.excerpt = 'Bookings 2 depends on Office server';
  units[2]!.text = 'It is not true that Bookings 3 depends on Office server.';
  links[3]!.explanation = 'This could be the primary server.';
  links[4]!.evidence.push(links[1]!.evidence[0]!);
  const edited = structuredClone(saved);
  edited.claims[5]!.explanation = 'Updated by the reviewer.';
  const { groups, separate } = reviewQueue(edited, saved, []);
  assert.deepEqual(
    groups.map((g) => g.rows.map((r) => r.id)),
    [['link-7', 'link-8']],
  );
  assert.equal(separate.length, 6);
});

test('bulk review keeps clipped questions and surrounding qualifications out of a group', () => {
  const saved = suggestions(6);
  for (const item of saved.entities) {
    item.review = 'accepted';
    item.evidence[0]!.excerpt = item.name;
  }
  const units = saved.sources[0]!.units;
  const links = saved.claims;
  for (const link of links) {
    const ref = link.evidence[0]!;
    ref.excerpt = ref.excerpt.slice(0, -1);
  }
  units[0]!.text = 'Bookings 1 depends on Office server? No, it moved to another system.';
  units[1]!.text = 'Bookings 2 depends on Office server! That was a mistake.';
  units[2]!.text = 'Previous arrangement. Bookings 3 depends on Office server.';
  units[3]!.text = 'Bookings 4 depends on Office server. Only during maintenance.';
  units[4]!.text = 'Bookings 5 depends on Office server';
  units[5]!.text = 'Bookings 6 depends on\nOffice server.';
  const draft = structuredClone(saved);
  const { groups, separate } = reviewQueue(draft, saved, []);
  assert.deepEqual(
    groups.map((group) => group.rows),
    [links.slice(4)],
  );
  assert.deepEqual(separate, links.slice(0, 4));
  decideSuggestions(draft, groups[0]!.rows, 'accepted');
  assert.deepEqual(draft.claims.slice(0, 4), links.slice(0, 4));
  links[4]!.explanation = 'Does this still rely on Office server?';
  assert.equal(reviewQueue(saved, saved, []).groups.length, 0);
});

test('the review flags incompatible targets before a save and clears them only after a decision', () => {
  const draft = suggestions();
  for (const item of draft.entities) item.review = 'accepted';
  const target = { ...draft.claims[0]!, objectId: null, predicate: 'rto-hours' as const };
  draft.claims.push({ ...target, id: 'a', value: 4 }, { ...target, id: 'b', value: 8 });
  const queue = () => reviewQueue(draft, draft, []);
  assert.match(queue().disagreements[0]!.message, /4 hours and 8 hours/);
  decideSuggestions(draft, queue().groups[0]!.rows, 'accepted');
  assert.deepEqual(queue().disagreements[0]!.ids, ['a', 'b']);
  const last = draft.claims.at(-1)!;
  last.value = null;
  last.status = 'unknown';
  assert.match(queue().disagreements[0]!.message, /unknown/);
  last.review = 'rejected';
  assert.deepEqual(queue().disagreements, []);
  last.review = 'pending';
  last.status = 'conflict';
  assert.equal(queue().groups.length, 0);
  assert.deepEqual(
    queue().separate.map((row) => row.id),
    ['a', 'b'],
  );
});
