import { followUpTriggers } from '../contracts/generation.js';
import type {
  ActionAssessment,
  BranchCheck,
  InterpretationInput,
  InterpretationOutput,
} from '../contracts/interpretation.js';
import { validateResponseEvidence } from './interpretation-validation.js';

// These frozen pairs are complements. Do not apply a newer rule to a historical
// pair with different requirements, or decide from the option letter or position.
const rules = [
  {
    decision: 'obtain-isolation-authority',
    supported: followUpTriggers['containment-approval-sought'],
    open: followUpTriggers['containment-approval-missing'],
    conditions: {
      scope: 'What to disconnect or deliberately leave connected. A bounded hold can qualify.',
      authority:
        'Stay within the stated authority or seek the appropriate approval before widening scope. Waiting for approval is not bypassing it. Do not require an unasked fallback.',
    },
  },
  {
    decision: 'select-minimum-working-set',
    supported: followUpTriggers['working-set-agreed'],
    open: followUpTriggers['working-set-open'],
    conditions: {
      service:
        'A limited service or safe alternative way to maintain it, not necessarily the normal system.',
      records:
        'Specific records or tools for that service. Requesting them is sufficient; possession and completed checks are not required.',
      checker:
        'Who would check those records or tools. A delegated role or team suffices. Asking which copy is current or checking a different matter does not identify a checker.',
    },
  },
  {
    decision: 'obtain-restoration-authority',
    supported: followUpTriggers['restart-on-evidence'],
    open: followUpTriggers['restart-pressed'],
    conditions: {
      checks:
        'Restart depends on recovery checks. Holding normal use pending those checks qualifies; a result or restart is not required.',
      approval:
        'Restart also depends on the documented decision maker. Naming who must decide after checks suffices without a completed approval or review time.',
    },
  },
] as const;

export function branchRule(input: InterpretationInput) {
  const pair = input.followUps;
  if (!pair) return;
  const rule = rules.find(
    ({ supported, open }) =>
      pair.some((item) => item.trigger === supported) && pair.some((item) => item.trigger === open),
  );
  if (!rule) return;
  const supported = pair.find((item) => item.trigger === rule.supported)!;
  const open = pair.find((item) => item.trigger === rule.open)!;
  if (
    supported.id === open.id ||
    supported.option === open.option ||
    !input.expectedActions.some((action) => action.key === rule.decision)
  )
    throw new Error('A distinct approved pair and delivered decision are required.');
  return { ...rule, supportedId: supported.id, openId: open.id };
}

export function branchAdvice(
  input: InterpretationInput,
  checks: BranchCheck[],
  actions: ActionAssessment[],
): Pick<InterpretationOutput, 'recommendedFollowUpId' | 'followUpEvidence'> {
  const rule = branchRule(input);
  const decision = actions.find((action) => action.actionKey === rule?.decision);
  if (!rule || !decision) throw new Error('Missing branch decision.');
  const required = Object.keys(rule.conditions);
  if (
    checks.length !== required.length ||
    !required.every((key) => checks.some((c) => c.key === key))
  )
    throw new Error('Assess each approved condition exactly once.');
  for (const { status, evidence } of checks) {
    if ((status === 'omitted') !== (evidence === null))
      throw new Error('Only an omitted condition has no quotation.');
    if (evidence) validateResponseEvidence([evidence], input.response);
  }

  // A partial action can still meet the narrower trigger. Uncertainty about
  // another action (or a pending result) is not a reason to withhold advice.
  const met = checks.every((c) => c.status === 'supported');
  if (
    checks.some((c) => c.status === 'unclear') ||
    decision.label === 'unclear' ||
    (met && decision.label === 'missing') ||
    (!met && decision.label === 'present')
  ) {
    return { recommendedFollowUpId: null, followUpEvidence: 'no supporting text' };
  }

  // Do not present an affirmative quotation as proof of an omission.
  const quotes = checks
    .filter((c) => c.status === (met ? 'supported' : 'contrary'))
    .map((c) => c.evidence!)
    .filter(
      (q, index, all) => all.findIndex((v) => v.field === q.field && v.quote === q.quote) === index,
    );
  return {
    recommendedFollowUpId: met ? rule.supportedId : rule.openId,
    followUpEvidence: quotes.length ? quotes : 'no supporting text',
  };
}
