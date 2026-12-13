import assert from 'node:assert/strict';
import { test } from 'node:test';
import { claimTopics, claimWording } from '../src/contracts/claim-wording.js';
import type { Claim } from '../src/contracts/profile.js';

const render = (
  predicate: Claim['predicate'],
  status: Claim['status'],
  value: Claim['value'],
  object: string | null = null,
  explanation = 'Check the current record.',
) => claimWording({ predicate, status, value, explanation }, 'Drawing service', object);

test('every supported subject and property is readable, including missing and disputed relationships', () => {
  const statuses = ['fact', 'proposal', 'assumption', 'unknown', 'conflict'] as const;
  for (const predicate of Object.keys(claimTopics) as Claim['predicate'][]) {
    for (const status of statuses) {
      const text = render(predicate, status, null, 'Archive');
      assert.match(text, /Drawing service/);
      assert.match(text, /Archive/);
      assert.match(text, /Check the current record\./);
      assert.doesNotMatch(
        text,
        /\b(?:FACT|PROPOSAL|UNKNOWN|CONFLICT|ASSUMPTION) \/|\b(?:rto-hours|supported-by|access-to|restore-tested)\b/,
      );
      if (status === 'unknown')
        assert.match(text, /^Not confirmed in the records:.*listed as Archive/);
      if (status === 'conflict') assert.match(text, /^The records disagree:.*listed as Archive/);
      if (status === 'proposal') assert.match(text, /^Proposed, not confirmed:/);
      if (status === 'assumption') assert.match(text, /^Working assumption:/);
    }
  }
  assert.match(
    render('depends-on', 'fact', null, 'CAD files'),
    /^Drawing service depends on CAD files\./,
  );
  assert.match(
    render('supported-by', 'fact', null, 'Service desk'),
    /Support for Drawing service comes from Service desk/,
  );
  assert.match(
    render('monitored-by', 'unknown', null),
    /^Not confirmed in the records: Who monitors Drawing service\./,
  );
});

test('numeric and boolean claims keep their meaning and repeated explanations appear once', () => {
  assert.match(render('rto-hours', 'proposal', 1), /1 hour\./);
  assert.match(render('rpo-hours', 'proposal', 0), /0 hours\./);
  assert.match(render('backup-retention-days', 'fact', '7'), /7 days\./);
  assert.match(render('restore-tested', 'fact', true), /A restore test is recorded/);
  assert.doesNotMatch(render('restore-tested', 'fact', true), /succeeded|successfully/);
  assert.match(render('restore-tested', 'fact', false), /no restore test/);
  assert.doesNotMatch(render('restore-tested', 'unknown', null), /failed|corrupt|no restore test/);
  assert.equal(
    render('description', 'fact', 'Files will not open.', null, 'Files will not open.'),
    'Drawing service: Files will not open.',
  );
});
