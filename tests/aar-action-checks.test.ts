import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aarActionChecks } from '../src/contracts/aar-action-checks.js';
import { reviewTimingIssues } from '../src/contracts/aar-review-timing.js';
import type { ReviewedAarOutput } from '../src/contracts/aar.js';
import type { ReportRecord } from '../src/contracts/record-report.js';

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
    'How would you check whether the parent update went out and establish what the backup usability request confirmed?',
    'Record what that question proved.',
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
    'How would you check whether anyone answered the backup question and what, if anything, they confirmed?',
    'If there was a reply, ask what the reply confirmed.',
    'Do not assume what the backup request confirmed.',
    'What would a request for an update establish?',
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

test('the approval check flags explicit reuse without grading the reply or rewriting the action', () => {
  for (const text of [
    "How would you verify the lead's permission to restore and check the backup, and set a review time before relying on that permission for normal use?",
    'How would staff verify approval to restore and rely on that approval for normal use?',
    'How would you verify permission to restore and whether the copy is clean before relying on that permission for normal use?',
    'Who would verify test approval before using the same approval to resume normal operations?',
    'What would you check about the authorisation to reconnect before relying on that authorisation for a return to normal use?',
  ]) {
    const output = draft(text, ['restore', 'scope']);
    const before = structuredClone(output);
    assert.deepEqual(aarActionChecks(output), [], text);
    const checks = aarActionChecks(output, true);
    assert.equal(checks.length, 1, text);
    assert.equal(checks[0]?.kind, 'approval', text);
    assert.equal(checks[0]?.actionId, 'next-step');
    assert.match(checks[0]!.message, /Ask separately who can approve normal use/);
    assert.deepEqual(output, before);
  }
});

test('the approval check leaves separate decisions, refusals and questions of scope alone', () => {
  for (const text of [
    'How would you check permission to restore and separately confirm who can approve normal use?',
    'How would you verify permission to restore and a separate approval before relying on that approval for normal use?',
    'How would you check permission to restore without relying on that permission for normal use?',
    'How would you confirm approval to restore and avoid using that approval for normal use?',
    'Who would verify permission to restore and refuse to rely on that permission for normal use?',
    'Confirm approval to restore but do not rely on that approval for normal use.',
    "How would you make sure staff won't rely on permission to restore by using that permission for normal use?",
    'How would you check approval to restore and whether staff can rely on that approval for normal use?',
    'How would you check the scope of permission to restore to see if staff may rely on that permission for normal use?',
    'Does permission to restore also cover normal use?',
    'Can a team with permission to restore rely on that permission for normal use?',
    'How would you check permission to restore before relying on that permission to restore?',
    'Who would check approval for normal use before relying on that approval for normal use?',
    'How would you set a review time before relying on that permission for normal use?',
  ])
    assert.deepEqual(aarActionChecks(draft(text), true), [], text);
});

function decision(key: string, update: string, minutes: number, request: string) {
  const source = (
    id: string,
    kind: ReportRecord['kind'],
    label: string,
    value: string,
  ): ReportRecord => ({
    id,
    kind,
    fields: [{ label, value, citations: [id] }],
    position: 1,
    revision: 1,
    recordedAt: null,
    actorId: null,
  });
  return {
    update,
    release: source(
      'message-' + key,
      'release',
      'fictionalExerciseClock',
      '+' + minutes + ' elapsed minutes / exercise time unavailable',
    ),
    disposition: source(
      'case-' + key,
      'disposition',
      'unresolvedGaps',
      'Who would review the decision?',
    ),
    response: source('reply-' + key, 'response', 'informationRequests', request),
  };
}

test('review timing follows the cited decision, not another clock or an unrelated deadline', () => {
  // A follow-up can share the update number without sharing the decision.
  const rows = [
    decision('scope', 'Update 1', 35, 'When should we revisit the restriction?'),
    decision(
      'restore',
      'Update 1B',
      60,
      'Review the list in half an hour. Ask the duty manager to meet at 14:00.',
    ),
    decision('dispatch', 'Update 2', 75, 'Who would contact dispatch?'),
  ];
  const check = (proposal: string, id = 'restore') =>
    reviewTimingIssues(draft(proposal, [id]), rows).get('next-step');
  for (const question of [
    'How would you verify whether the later 30-minute review took place and who can lift the restriction?',
    'What would you ask at the 2:00 pm meeting?',
    'How would you use the half-hour review to lift the restriction?',
  ])
    assert.match(check(question, 'scope')!, /Update 1B/, question);
  for (const question of [
    'How would you check whether the proposed 30-minute review took place?',
    'How would you check if the next review was held?',
    'What did the proposed review decide?',
  ])
    assert.match(check(question)!, /after the last update/, question);
  for (const question of [
    'What would staff check at the proposed 30-minute review?',
    'How would you check whether an earlier annual test took place?',
    'How would staff check whether the payment was completed?',
    'If the review took place, ask what the team agreed.',
    'What would happen if the test was completed?',
    'Check whether the review took place before asking about its result.',
    'How would you check the latest test record?',
  ])
    assert.equal(check(question), undefined, question);
  for (const question of [
    'Would a 30-minute review work for the restriction?',
    'How would you arrange a new review in 30 minutes?',
    'Should staff keep this review separate from the 14:00 meeting?',
    'How would you check whether the 30-minute target is realistic?',
    'Who would review the restriction before the payment deadline?',
  ])
    assert.equal(check(question, 'scope'), undefined, question);
  for (const question of [
    'Record that the review took place.',
    'What did the test show?',
    'What was agreed at the review?',
    'How would you check what review time was confirmed?',
  ])
    assert.match(check(question)!, /already took place/, question);
  // An elapsed interval does not establish that anyone met. A missing
  // clock does not establish the opposite either.
  const after = 'How would you check whether the proposed 30-minute review took place?';
  for (const clock of [
    '+90 elapsed minutes / exercise time unavailable',
    'elapsed minutes unavailable / exercise time unavailable',
    '+10 elapsed minutes / exercise time unavailable',
  ]) {
    rows[2]!.release.fields[0]!.value = clock;
    assert.equal(check(after), undefined);
    assert.match(check('Record that the 30-minute review took place.')!, /already took place/);
  }
});

test('an exercise minute is not a delay, a parent update deadline or proof of a completed review', () => {
  const rows = [
    decision('scope', 'Update 3', 165, 'When should we revisit the restriction?'),
    decision(
      'restore',
      'Update 4',
      200,
      'At +165 we kept the system offline. Review access at +220 and update parents by +240.',
    ),
  ];
  const check = (proposal: string, id = 'restore') =>
    reviewTimingIssues(draft(proposal, [id]), rows).get('next-step');
  const question = 'How would you check whether the proposed +220 review took place?';
  for (const text of [
    question,
    'The review at +220 was completed.',
    'We completed the +220 review.',
    'The team held the review at +220.',
    'The review of access at +220 confirmed the decision.',
    'How would you check if the review at +220 took place and tell parents by +240?',
    'What did staff decide at the +220 review?',
  ])
    assert.match(check(text)!, /after the last update/, text);
  assert.match(check('Who would lift the restriction at the +220 review?', 'scope')!, /Update 4/);
  for (const text of [
    'What would staff check at the proposed +220 review?',
    'At +220, review access and set the next check.',
    'If the review at +220 was completed, ask for the results.',
    'What would happen if the review at +220 was completed?',
    'We have not completed the +220 review.',
    'How would you check whether an earlier meeting took place and plan a review at +220?',
    'How would you check whether parents got an update at +240?',
    'How would you check whether the 220-minute review took place?',
  ])
    assert.equal(check(text), undefined, text);
  for (const text of [
    'Who would attend a +240 review?',
    'Who would attend a +165 review?',
    'How would you arrange a new review at +220?',
    'When would you review access and send an update at +220?',
    'How would you check whether parents got an update at +220?',
    'Review the contact list and call +220 555 0100.',
    'Review the number on file at +220 555 0100.',
  ])
    assert.equal(check(text, 'scope'), undefined, text);
  rows.push(decision('dispatch', 'Update 5', 220, 'At +240, review the call list.'));
  assert.equal(check(question), undefined);
  assert.match(check('The review at +220 was completed.')!, /already took place/);
  assert.match(check('Who would attend the +240 review?', 'scope')!, /Update 5/);
  rows[2]!.release.fields[0]!.value = 'elapsed minutes unavailable / exercise time unavailable';
  assert.equal(check(question), undefined);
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
