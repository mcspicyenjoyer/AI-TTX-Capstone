import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Intake } from '../src/contracts/intake.js';
import { claimChecks, leaveUnconfirmed } from '../src/contracts/reconciliation.js';
import { validateProposal } from '../src/server/organisation-validation.js';

const quote = (excerpt: string) => ({ sourceId: 'register', locator: 'page 1', excerpt });
function sample(text: string, excerpt: string, kind: 'role' | 'third-party' = 'role') {
  const evidence = [quote(excerpt)];
  return {
    sources: [
      {
        id: 'register',
        kind: 'irp',
        synthetic: true,
        title: 'Test plan',
        version: '1',
        format: 'pdf',
        contentHash: 'a'.repeat(64),
        warnings: [],
        units: [{ id: 'one', kind: 'text', locator: 'page 1', text }],
      },
    ],
    entities: [
      { id: 'book', kind: 'system', name: 'Booking', evidence, review: 'accepted' },
      { id: 'files', kind: 'system', name: 'Records', evidence, review: 'accepted' },
      { id: 'it', kind, name: 'Tech team', evidence, review: 'accepted' },
    ],
    claims: [
      {
        id: 'claim',
        review: 'pending',
        subjectId: 'book',
        predicate: 'supported-by',
        objectId: 'it',
        status: 'fact',
        value: null,
        explanation: 'Responsibility in the register.',
        evidence,
      },
    ],
  } as Pick<Intake, 'sources' | 'entities' | 'claims'>;
}

test('a repeated register fragment needs the system row, not a second role citation', () => {
  const fragment = 'Office server Tech team';
  const d = sample(
    'Booking   Lessons and\nattendance\nOffice server   Tech team\nRecords ' +
      fragment +
      '\nTech team (IT)',
    fragment,
  );
  const claim = d.claims[0]!;
  claim.evidence.push(quote('Tech team (IT)'));
  const before = structuredClone(d);
  const [check] = claimChecks(d);
  assert.deepEqual(d, before);
  assert.equal(check?.kind, 'ambiguous');
  assert.deepEqual(check.clearer, quote('Booking Lessons and attendance Office server Tech team'));
  claim.evidence[0] = check.clearer;
  validateProposal(d, d.sources);
  assert.deepEqual(claimChecks(d), []);
});

test('no fabricated row across systems or repeated labels, no warning for a unique citation', () => {
  const fragment = 'Server Tech team';
  for (const text of [
    'Booking Lessons\nRecords ' + fragment + '\nOther ' + fragment,
    'Booking A ' + fragment + '\nBooking B ' + fragment,
    'Booking A; Records ' + fragment + '; Other ' + fragment,
  ]) {
    const d = sample(text, fragment);
    assert.equal(claimChecks(d).length, 1);
    assert.equal(claimChecks(d)[0]!.clearer, undefined);
    d.claims[0]!.review = 'rejected';
    assert.deepEqual(claimChecks(d), []);
  }
  const unique = sample('Booking ' + fragment, fragment);
  unique.sources[0]!.units.push({
    id: 'two',
    kind: 'text',
    locator: 'page 2',
    text: 'Records ' + fragment,
  });
  assert.deepEqual(claimChecks(unique), []);
});

test('only a claimed supplier duty, not an ordinary contact or documented duty, needs a check', () => {
  const contact = 'Tech team: booking problems';
  const d = sample(
    'Contact list\n' + contact + '\nTech team maintains Booking.',
    contact,
    'third-party',
  );
  const claim = d.claims[0]!;
  claim.review = 'accepted';
  const [check] = claimChecks(d);
  assert.equal(check?.kind, 'contact');
  claim.evidence.push(quote('Tech team maintains Booking.'));
  assert.deepEqual(claimChecks(d), []);
  claim.evidence.pop();
  leaveUnconfirmed(claim, check.kind);
  assert.equal(claim.status, 'proposal');
  assert.equal(claim.review, 'pending');
  assert.deepEqual(claimChecks(d), []);
  assert.deepEqual(claim.evidence, [quote(contact)]);
  validateProposal(d, d.sources);
  claim.predicate = 'description';
  claim.objectId = null;
  claim.value = contact;
  claim.status = 'fact';
  assert.deepEqual(claimChecks(d), []);
});

test('a scheduled restore test is not evidence of either outcome; an unknown stays quiet', () => {
  const schedule = 'The team is to test restoring data from backup at least once a year.';
  const result = 'Restore test completed on Friday.';
  const d = sample(schedule + ' ' + result, schedule);
  const claim = d.claims[0]!;
  claim.predicate = 'restore-tested';
  claim.objectId = null;
  for (const value of [true, false]) {
    claim.value = value;
    assert.equal(claimChecks(d)[0]?.kind, 'restore');
  }
  claim.evidence.push(quote(result));
  assert.deepEqual(claimChecks(d), []);
  claim.evidence.pop();
  leaveUnconfirmed(claim, 'restore');
  assert.equal(claim.status, 'unknown');
  assert.equal(claim.value, null);
  assert.deepEqual(claimChecks(d), []);
  validateProposal(d, d.sources);
});
