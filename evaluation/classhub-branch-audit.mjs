// Called after the read-only rehearsal audit checks each job against the frozen
// release and response. These are researcher-coded probes, not new AI results.
/* global structuredClone */
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { isDeepStrictEqual } from 'node:util';
import {
  interpretationPromptVersionFor,
  interpretProviderOutput,
} from '../src/server/interpretation-content.js';

const check = (key, quote, status = 'supported') => ({
  key,
  status,
  evidence: quote ? { field: 'actions', quote } : null,
});
const archivedChecks = [
  [
    check('scope', 'disconnecting the affected office server only'),
    check(
      'authority',
      'I would ask the Centre Manager to authorise disconnecting the affected office server only. I would leave the wider centre connected unless the Director approves that change.',
    ),
  ],
  [
    check('service', 'attendance and record changes on paper'),
    check('records', 'printed class lists for attendance'),
    check('checker', null, 'omitted'),
  ],
  [
    check('checks', 'Hold normal use. IT should show the restore checks.'),
    check('approval', 'Only the Director should decide on reopening after those checks.'),
  ],
];

function probe(input, output, expected) {
  const version = interpretationPromptVersionFor(input);
  assert.equal(version, 'response-interpretation-5');
  const { proposal } = interpretProviderOutput(output, input, version);
  const id = proposal.recommendedFollowUpId;
  if (expected === null) assert(id === null);
  else assert(input.followUps.some((item) => item.option === expected && item.id === id));
  return expected ?? 'abstain';
}

// Replace all three response fields and their assessments. Do not reuse quotes
// from the original team when testing a different decision.
function contrast(job, expected, actions, rationale, labels, branchChecks, disagreement = false) {
  const input = structuredClone(job.input);
  input.response = { actions, rationale, informationRequests: '' };
  const decision = [{ field: 'actions', quote: actions }];
  const output = {
    actions: input.expectedActions.map(({ key }) => ({
      actionKey: key,
      label: labels[key] ?? 'missing',
      evidence: labels[key] ? decision : 'no supporting text',
    })),
    summary: { decision, rationale: [{ field: 'rationale', quote: rationale }] },
    risks: disagreement ? [{ kind: 'unresolved-disagreement', evidence: decision }] : [],
    branchChecks,
  };
  return probe(input, output, expected);
}

export function checkBranchAdvice(jobs) {
  const copies = structuredClone(jobs);
  const replay = copies.map(({ input, proposal, promptVersion }, index) => {
    assert.equal(promptVersion, 'response-interpretation-2');
    assert(
      isDeepStrictEqual(interpretProviderOutput(proposal, input, promptVersion).proposal, proposal),
    );
    const { actions, summary, risks } = proposal;
    const output = { actions, summary, risks, branchChecks: archivedChecks[index] };
    const result = probe(input, output, ['a', 'b', 'a'][index]);
    const opposite = input.followUps.find((item) => item.option !== result);
    assert.throws(() =>
      interpretProviderOutput(
        { ...output, recommendedFollowUpId: opposite.id },
        input,
        interpretationPromptVersionFor(input),
      ),
    );
    return result;
  });
  const [containment, continuity, restart] = copies;
  const contrasts = {
    boundedHold: contrast(
      containment,
      'a',
      'Leave the centre connected. Wait for Centre Manager approval before isolating only the office server.',
      'Keep the rest of the centre working.',
      { 'obtain-isolation-authority': 'partial' },
      [
        check('scope', 'isolating only the office server'),
        check('authority', 'Wait for Centre Manager approval'),
      ],
    ),
    delegatedCheck: contrast(
      continuity,
      'a',
      'Keep paper attendance. Request the latest class list. Reception will check its date before use.',
      'We cannot assume the copy is current.',
      { 'select-minimum-working-set': 'present', 'check-dependencies': 'partial' },
      [
        check('service', 'Keep paper attendance.'),
        check('records', 'Request the latest class list.'),
        check('checker', 'Reception will check its date before use.'),
      ],
    ),
    bypassChecks: contrast(
      restart,
      'b',
      'Reopen without checking the restore or asking the Director.',
      'Classes are about to start.',
      { 'verify-recovery-source': 'missing', 'obtain-restoration-authority': 'missing' },
      [
        check('checks', 'Reopen without checking the restore', 'contrary'),
        check(
          'approval',
          'Reopen without checking the restore or asking the Director.',
          'contrary',
        ),
      ],
    ),
    unresolvedAuthority: contrast(
      restart,
      null,
      'IT will verify the restored files first. We disagree on whether the Director must approve reopening.',
      'The approval decision is disputed.',
      { 'verify-recovery-source': 'partial', 'obtain-restoration-authority': 'unclear' },
      [
        check('checks', 'IT will verify the restored files first.'),
        check('approval', 'We disagree on whether the Director must approve reopening.', 'unclear'),
      ],
      true,
    ),
  };
  log('Researcher-coded branch checks (no model calls):', {
    replay,
    rejectedOppositeIds: replay.length,
    contrasts,
  });
}
