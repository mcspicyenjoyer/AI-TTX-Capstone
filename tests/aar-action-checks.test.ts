import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aarActionChecks } from '../src/contracts/aar-action-checks.js';
import type { ReviewedAarOutput } from '../src/contracts/aar.js';

function draft(proposal: string, findingIds = ['restore']): ReviewedAarOutput {
  const gap = (id: string, quote: string) => ({
    id,
    category: 'origin-not-established' as const,
    evidence: [{ recordId: 'case-' + id, field: 'unresolvedGaps', quote }],
  });
  return {
    scope: 'discussion-only',
    objectives: [
      {
        objectiveId: 'containment',
        strengths: [],
        areasForImprovement: [gap('scope', 'The affected workstations are unknown.')],
      },
      {
        objectiveId: 'minimum-continuity',
        strengths: [],
        areasForImprovement: [
          gap('dispatch', 'Dispatch staff did not name a checker for the printed manifest.'),
        ],
      },
      {
        objectiveId: 'authorised-restoration',
        strengths: [],
        areasForImprovement: [
          gap('restore', 'The restore test is required annually. No result is available.'),
        ],
      },
    ],
    improvementActions: [{ id: 'next-step', status: 'proposed', owner: '', proposal, findingIds }],
  };
}

test('a proposal is not proof of action, approval or a recovery result', () => {
  for (const text of [
    'The Director approved reopening.',
    'The report says the Director approved the reopening.',
    'The team requested checks. The Director approved reopening.',
    'The backup was disconnected.',
    'IT disconnected the backup drive.',
    'Staff reopened the service.',
    'Reconnection was approved.',
    'How would we verify whether the authorised isolation of the terminal took place?',
    'Did the approved reconnection of the office happen as planned or was it postponed?',
    'Check whether the authorized disconnection occurred.',
    'After the earlier half-hour review, agree when to meet again.',
    'What did you decide after the previous meeting?',
    'Check whether permission was given and separately what the IT officer changed.',
    'Check whether permission was obtained and what the later proposed isolated integrity test found.',
    'What did staff request and what the recovery check revealed?',
    'How would we establish what the technician reconnected?',
    'Record that the NAS was disconnected.',
    'Check the incident log and record that the NAS was disconnected.',
    'Report that the Director approved reopening.',
    'Note that IT disconnected the backup drive.',
    'State that reconnection was approved.',
    'Record that the restore test succeeded.',
    'Check the log and record that the restore test succeeded.',
    'The restore test did not pass. Ask who can arrange a new test.',
    'Record that the restore test failed.',
    'Tell dispatch the backups were successfully restored.',
    'Inform the manager that recovery is complete.',
    'The restore-test passed. File the result.',
    'Note that the team successfully recovered the account.',
    'Restore was a success.',
    'Record the time. The service has been fully recovered.',
  ]) {
    const checks = aarActionChecks(draft(text));
    assert.equal(checks.length, 1, text);
    assert.equal(checks[0]?.kind, 'outcome', text);
    assert.equal(checks[0]?.actionId, 'next-step');
  }
});

test('leave future steps, missing evidence and uncertain results alone', () => {
  for (const text of [
    'Record whether the Director approved reopening.',
    'How would you confirm whether isolation was authorised and whether IT acted?',
    'If permission is given, check whether the approved isolation of that device occurred.',
    'Check whether the earlier review took place and set the next one.',
    'At the requested review, ask what, if anything, the team changed.',
    'What would the officer change if given permission?',
    'If the operator acted, check what the operator changed.',
    'Check whether the test ran and what the recovery test showed.',
    'If the test was performed, ask what that test established.',
    'Check what, if anything, the test revealed.',
    'After the next review, record the decision.',
    'Which checks are in the approved isolation procedure?',
    'Ask who approved reopening.',
    'Find out which staff member approved the return to normal use.',
    'Review the approved reopening criteria.',
    'Record the approved reopening procedure.',
    'Use approved reopening criteria.',
    'Follow approved reconnection procedures.',
    'Keep an approved reopening checklist.',
    'Who disconnected the backup drive?',
    'The team has not confirmed whether the backup was disconnected.',
    'It is unclear who reopened the service.',
    'Before using the service, check if reconnection was approved.',
    'If ransomware is suspected, ask IT to disconnect the NAS.',
    'Check whether the NAS was disconnected.',
    'Record who can approve reopening.',
    'If written approval is available, record that the Director approved reopening.',
    'Do not report that the NAS was disconnected without evidence.',
    'Record that IT proposed disconnecting the backup drive.',
    'Record that it is unclear whether the NAS was disconnected.',
    'Check whether the latest restore test succeeded.',
    'Ask if the restore test passed and obtain its report.',
    'No evidence shows that recovery is complete.',
    'A missing result does not mean the restore test failed.',
    'Verify whether the recovery was unsuccessful.',
    'Do not assume the restore test passed.',
    'If documented, check the date and record that the restore test succeeded.',
    'After service is restored, reconcile outstanding orders.',
    'Whether the backups were successfully restored is unclear.',
    'Schedule an approved restore test and record its results.',
    'Check that orders can be restored successfully.',
    'The claim that the test passed cannot be verified.',
    'Has the service been restored?',
    'Define who can sign off a successful recovery.',
  ])
    assert.deepEqual(aarActionChecks(draft(text)), [], text);
});

test('only one clearly stronger finding merits a link question; never change the report', () => {
  const d = draft('Look for the latest restore-test result and record what it shows.', [
    'dispatch',
  ]);
  const original = structuredClone(d);
  const checks = aarActionChecks(d);
  assert.equal(checks.length, 1);
  assert.equal(checks[0]?.kind, 'link');
  assert.equal(checks[0].actionId, 'next-step');
  assert.equal(checks[0].findingId, 'dispatch');
  assert.equal(checks[0].suggestedId, 'restore');
  assert.equal(checks[0].sharedWords, 'restore test');
  assert.deepEqual(d, original);
  d.improvementActions[0]!.findingIds = ['restore'];
  assert.deepEqual(aarActionChecks(d), []);

  const other = draft('Name the owner of the printed manifest.', ['scope']);
  const [suggestion] = aarActionChecks(other);
  assert(suggestion?.kind === 'link' && suggestion.suggestedId === 'dispatch');
  assert.equal(suggestion.sharedWords, 'printed manifest');
});

test('no guesses for competing matches, generic follow-up, partial overlap, or multiple links', () => {
  const text = 'Arrange a restore test.';
  const d = draft(text, ['dispatch']);
  d.objectives[0]!.areasForImprovement[0]!.evidence[0]!.quote =
    'When was the restore test last performed?';
  assert.deepEqual(aarActionChecks(d), []);
  assert.deepEqual(aarActionChecks(draft('Agree what evidence is required.', ['dispatch'])), []);
  assert.deepEqual(
    aarActionChecks(draft('Give dispatch the latest restore test results.', ['dispatch'])),
    [],
  );
  assert.deepEqual(aarActionChecks(draft(text, ['scope', 'restore'])), []);
  assert.deepEqual(aarActionChecks(draft(text, ['missing'])), []);
  const role = draft('Ask the service manager to check the latest list.', ['dispatch']);
  role.objectives[0]!.areasForImprovement[0]!.evidence[0]!.quote =
    'Consult the service manager before reconnection.';
  assert.deepEqual(aarActionChecks(role), []);
});
