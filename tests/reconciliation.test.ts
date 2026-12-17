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

test('a contact heading on the preceding text line is not an assignment of support', () => {
  const contact = 'Tech team: booking problems';
  const d = sample(contact, contact, 'third-party');
  const source = d.sources[0]!;
  source.format = 'text';
  source.units[0]!.locator = 'line 2';
  source.units.unshift({
    id: 'header',
    kind: 'text',
    locator: 'line 1',
    text: 'External contacts:',
  });
  const claim = d.claims[0]!;
  claim.evidence[0]!.locator = 'line 2';
  assert.equal(claimChecks(d)[0]?.kind, 'contact');
  source.units[0]!.text = 'Support assignments';
  assert.deepEqual(claimChecks(d), []);
});

test('an instruction to test or document results is not a record of a restore test', () => {
  for (const schedule of [
    'Backups must be tested for restoration annually.',
    'The IT lead must test restoration and record the results.',
    'Recovery from backup must be tested every year.',
    'Backups should be tested at least twice a year.',
    'Restore tests are scheduled annually.',
    'The restore test must be completed in June.',
  ]) {
    const job = 'A backup job completed on Friday.';
    const result = 'The restore test failed on Friday.';
    const d = sample([schedule, job, result].join(' '), schedule);
    const claim = d.claims[0]!;
    claim.predicate = 'restore-tested';
    claim.objectId = null;
    claim.review = 'accepted';
    for (const value of [true, false]) {
      claim.value = value;
      assert.equal(claimChecks(d)[0]?.kind, 'restore', schedule);
    }
    claim.value = true;
    claim.evidence.unshift(quote(job));
    const check = claimChecks(d)[0];
    assert.equal(check?.kind, 'restore');
    assert.equal(check?.evidence.excerpt, schedule);
    claim.evidence.push(quote(result));
    assert.deepEqual(claimChecks(d), [], 'A failed test still took place.');
  }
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

const internet =
  "Disconnecting the whole centre from the internet requires the Director's approval.";
const consult = 'Check with the Centre Manager before reconnecting any device to the network.';
function authority(text: string, excerpt: string, value: string, role: string) {
  const d = sample(text, excerpt);
  d.entities[2]!.name = role;
  const claim = d.claims[0]!;
  claim.subjectId = 'it';
  claim.predicate = 'authority';
  claim.review = 'accepted';
  claim.objectId = null;
  claim.value = value;
  claim.explanation = 'Documented responsibility.';
  validateProposal(d, d.sources);
  return d;
}

test('a centre-wide disconnection must retain the internet limit even if the quote stops early', () => {
  for (const excerpt of [internet, 'Disconnecting the whole centre']) {
    const d = authority(
      internet.replace('from the', 'from\nthe'),
      excerpt,
      'Approves disconnection of the whole centre.',
      'Director',
    );
    const claim = d.claims[0]!;
    const before = structuredClone(d);
    const [check] = claimChecks(d);
    assert.deepEqual(d, before);
    assert.equal(check?.kind, 'authority');
    assert.match(check.reason, /from the internet/);
    assert.equal(check.evidence, claim.evidence[0]);
    claim.value = 'Approves disconnection of the whole centre from the internet.';
    assert.deepEqual(claimChecks(d), []);
    claim.value = 'Does not approve disconnection of the whole centre.';
    assert.deepEqual(claimChecks(d), []);
    claim.predicate = 'description';
    claim.value = 'Whole-centre disconnection could affect bookings.';
    assert.deepEqual(claimChecks(d), []);
  }
  const roleTable = 'Director approves disconnecting the centre from the internet.';
  const d = authority(roleTable, roleTable, 'Approves disconnecting the whole centre.', 'Director');
  assert.equal(claimChecks(d)[0]?.kind, 'authority');
});

test('consultation is not approval to reconnect; keeping the proposal does not confirm it', () => {
  const restore = "Data is restored by the IT Executive with the Centre Manager's approval.";
  const d = authority(
    restore + ' ' + consult,
    consult,
    'Approves reconnecting devices.',
    'Centre Manager',
  );
  const claim = d.claims[0]!;
  claim.evidence.unshift(quote(restore));
  for (const predicate of ['authority', 'description'] as const) {
    claim.predicate = predicate;
    for (const value of [
      'Approves reconnecting devices.',
      'Centre Manager approval is required before reconnecting.',
      'Get approval from the Centre Manager before reconnecting.',
      'Reconnection requires Centre Manager approval.',
    ]) {
      claim.value = value;
      const [check] = claimChecks(d);
      assert.equal(check?.kind, 'authority');
      assert.match(check.reason, /before reconnecting/);
      assert.equal(check.evidence, claim.evidence[1]);
    }
    for (const value of [
      consult,
      'Get approval to restore data and consult the Centre Manager before reconnecting.',
      'The plan does not require approval before reconnecting.',
    ]) {
      claim.value = value;
      assert.deepEqual(claimChecks(d), []);
    }
  }
  claim.value = 'Approves reconnection.';
  leaveUnconfirmed(claim, claimChecks(d)[0]!.kind);
  assert.equal(claim.review, 'pending');
  assert.equal(claim.status, 'proposal');
  assert.equal(claim.value, 'Approves reconnection.');
  assert.match(claim.explanation, /authority/);
  assert.deepEqual(claim.evidence, [quote(restore), quote(consult)]);
  validateProposal(d, d.sources);
  assert.deepEqual(claimChecks(d), []);
});

test('only relevant cited clauses support broader authority, not unrelated policies on the same page', () => {
  for (const [limit, broader, value, role] of [
    [
      internet,
      'The Director may approve disconnecting the whole centre.',
      'Approves centre-wide disconnection.',
      'Director',
    ],
    [
      consult,
      'The Centre Manager must approve reconnection.',
      'Approves reconnection.',
      'Centre Manager',
    ],
  ] as const) {
    const other = 'The Director approves normal use.';
    const unrelated = broader.replace(role, 'Supervisor');
    const d = authority([limit, other, unrelated, broader].join(' '), other, value, role);
    const claim = d.claims[0]!;
    assert.deepEqual(claimChecks(d), []);
    claim.evidence.push(quote(limit), quote(unrelated));
    assert.equal(claimChecks(d)[0]?.kind, 'authority');
    claim.evidence.push(quote(broader));
    assert.deepEqual(claimChecks(d), []);
    claim.evidence.pop();
    claim.review = 'rejected';
    assert.deepEqual(claimChecks(d), []);
    claim.review = 'accepted';
    d.sources[0]!.kind = 'setup';
    d.sources[0]!.format = 'guided';
    assert.deepEqual(claimChecks(d), []);
  }
});
