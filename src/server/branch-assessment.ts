import { followUpTriggers } from '../contracts/generation.js';
import type {
  ActionAssessment,
  BranchCheck,
  InterpretationInput,
  InterpretationOutput,
} from '../contracts/interpretation.js';
import { validateResponseEvidence } from './interpretation-validation.js';
import { paymentPracticeActions } from './exercise-wording.js';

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
  {
    decision: 'decide-who-to-tell',
    supported: followUpTriggers['notices-prepared'],
    open: followUpTriggers['notices-undecided'],
    conditions: {
      audience:
        'Who should receive an update, or whose update is deliberately being held back. A stated internal audience can qualify.',
      coordinator:
        'Who owns the proposed update. Coordinating an internal update and being authorised to speak publicly are separate responsibilities. Do not infer an owner from a recipient, a bank contact or a request to appoint someone.',
      bank: 'Who handles contact with the bank if a transfer may have occurred. A named conditional proposal can qualify without knowing that money moved.',
    },
  },
] as const;

export function branchRule(input: InterpretationInput, includeNotices = true) {
  const pair = input.followUps;
  if (!pair) return;
  const rule = rules.find(
    ({ supported, open }) =>
      pair.some((item) => item.trigger === supported) && pair.some((item) => item.trigger === open),
  );
  if (!rule) return;
  // A payment discussion may ask the bank question at a different update.
  // Never require its answer here unless both criteria were actually delivered.
  if (rule.decision === 'decide-who-to-tell') {
    if (!includeNotices) return;
    for (const key of ['decide-who-to-tell', 'contact-bank'] as const) {
      const [, text, criterion] = paymentPracticeActions[key];
      if (
        !input.expectedActions.some((a) => a.key === key && a.text === text) ||
        !input.evaluationCriteria.includes(criterion)
      )
        return;
    }
  }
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
  const conflicts = (action: ActionAssessment | undefined, covered: boolean) =>
    !action ||
    action.label === 'unclear' ||
    (covered ? action.label === 'missing' : action.label === 'present');
  // The notification trigger spans two actions. A complete communication plan
  // cannot substitute for a missing bank decision (or vice versa).
  const bank = checks.find((c) => c.key === 'bank');
  if (
    checks.some((c) => c.status === 'unclear') ||
    conflicts(
      decision,
      checks.every((c) => c.key === 'bank' || c.status === 'supported'),
    ) ||
    (bank &&
      conflicts(
        actions.find((a) => a.actionKey === 'contact-bank'),
        bank.status === 'supported',
      ))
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
