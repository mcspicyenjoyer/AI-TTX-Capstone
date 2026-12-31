import type { ReviewedAarOutput } from './aar.js';

export type AarActionCheck =
  | { kind: 'outcome' | 'approval' | 'timing'; actionId: string; message: string }
  | {
      kind: 'link';
      actionId: string;
      findingId: string;
      suggestedId: string;
      sharedWords: string;
      message: string;
    };

// An exercise proposal cannot establish an actual test result or recovery.
// A question can also take an earlier event for granted.
const testResult =
  /\b(?:tests?|restore|restoration|recovery|backups?) (?:has |have |was |were |is |are |been |fully |successfully ){0,3}(?:succeeded|passed|successful|a success|complete|completed|worked|failed|unsuccessful|did not pass)\b/;
const recovered =
  /\b(?:(?:was|were|is|are|has been|have been|we|they|team|staff|provider) (?:fully |successfully )?(?:restored|recovered)|(?:restored|recovered) successfully)\b/;
// Naming an approver or proposing isolation is not evidence of either event.
const completedStep =
  /\b(?:(?:was|were|has been|have been) (?:disconnected|isolated|reconnected|reopened)|(?:disconnected|isolated|reconnected|reopened) the (?:nas|server|backup|network|system|service)|approved (?:the )?(?:reopening|reconnection|restoration|(?:a )?return(?:ing)? to normal use)|(?:reopening|reconnection|restoration) was approved)\b/;
const reportStep = /\b(?:record|report|state|announce|note|document|say) that (?:[\w'-]+ ){0,8}$/;
const asksForDetails = /\b(?:who|what|which|how|why|where)\b/;
const procedure = /^ (?:criteria|steps?|plans?|procedures?|process(?:es)?|checklists?|rules?)\b/;
// "Did the authorised isolation occur?" asks about execution but assumes permission.
// Limit this to a definite event, not an approved procedure or a conditional plan.
const assumedApproval =
  /\bthe (?:already )?(?:authori[sz]ed|approved) (?:isolation|disconnection|reconnection|restriction|restoration|reopening)\s+(?:of|occurred|happened|took place|was|has|went ahead)\b/;
const conditionalApproval =
  /\b(?:if|once|after|when|subject to|only with)\b[^.!?;]*\b(?:approval|approved|permission|authori[sz](?:ation|ed))\b/;
const pastReview =
  /\bafter (?:the |that )(?:earlier|previous|last) (?:[\w-]+ ){0,3}(?:review|meeting|check-in)\b/;
const pastChange =
  /\bwhat (?:the )?(?:[\w-]+ ){0,2}(?:it|technician|officer|operator|administrator|manager|lead|provider|team|staff) (?:already |actually |had |has )?(?:changed|disconnected|isolated|restored|reopened|reconnected)\b/;
// Checking permission alone does not establish that a proposed test ran.
const pastResult =
  /\bwhat (?:the |that )(?:[\w-]+ ){0,5}(?:test|restore|review|check) (?:found|showed|confirmed|established|revealed)\b/;
// Asking what a request confirmed presupposes a result, even in a question.
const requestedResult =
  /(?<!do not assume )(?<!never assume )\bwhat (?:the |that )(?:[\w-]+ ){0,5}(?:request|question) (?:confirmed|proved|established)\b/i;
const uncertainEvent =
  /\b(?:if|unless|never assume|do not assume|whether .{1,50}(?:acted|occurred|ran|was run|was performed|took place|made any changes))\b/;
const qualified =
  /\b(?:whether|if|until|unless|when|once|after|before|not|never|no|without|cannot|unknown|unclear|unconfirmed|check|verify|establish|confirm|can be|will be|should be|to be)\b/;

function assertsOutcome(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .match(/[^.!?;]+[.!?;]?/g) ?? []
  ).some((sentence) => {
    const event = assumedApproval.exec(sentence);
    if (event && !conditionalApproval.test(sentence.slice(0, event.index))) return true;
    const assumed =
      pastReview.exec(sentence) ?? pastChange.exec(sentence) ?? pastResult.exec(sentence);
    if (assumed && !uncertainEvent.test(sentence.slice(0, assumed.index))) return true;
    if (sentence.endsWith('?')) return false;
    const result = testResult.exec(sentence) ?? recovered.exec(sentence);
    const outcome = result ?? completedStep.exec(sentence);
    if (!outcome) return false;
    const lead = sentence.slice(0, outcome.index);
    const tail = sentence.slice(outcome.index + outcome[0].length);
    // "The Director approved reopening" asserts an outcome. Asking who
    // approved it or referring to an approved procedure does not.
    if (!result && !reportStep.test(lead)) {
      if (asksForDetails.test(lead)) return false;
      if (
        outcome[0].startsWith('approved ') &&
        (procedure.test(tail) || /\b(?:an?|the|any) $/.test(lead))
      )
        return false;
    }
    // An earlier request to check something else need not qualify a later
    // instruction to report a result. Keep explicit conditions in force.
    const assertion = /\b(?:and|then) (?:record|report|state|announce|note|say) that\b/.test(lead);
    if (
      assertion ? /\b(?:if|unless|when|once|not|never|without)\b/.test(lead) : qualified.test(lead)
    )
      return false;
    return !/\b(?:unknown|unclear|unconfirmed|(?:not|cannot be) (?:known|verified|confirmed|established))\b/.test(
      tail,
    );
  });
}

// Flag explicit reuse of a narrower permission, not two approvals in the
// same question. A refusal or a question about scope is not a transfer.
const limitedPermission =
  /\b(?:(?:permission|approval|authori[sz]ation) (?:to (?:restore|test|reconnect)|for (?:a |the )?(?:restore|restoration|test|reconnection))|(?:restore|restoration|test|reconnection) (?:permission|approval|authori[sz]ation))\b/;
const reusedPermission =
  /\b(?:(?:rel(?:y|ies|ying)|depend(?:s|ing)?) on|us(?:e|es|ing)) (?:that|this|the same) (?:permission|approval|authori[sz]ation) (?:for (?:a |the )?(?:return to )?|to (?:resume|return to|allow) )normal (?:use|operations?|service)\b/g;
const separateScope =
  /\b(?:allowed|scope|sufficient|enough|covers?|includes?|extends?|valid|separate|permission|approval|authori[sz]ation)\b/;
const uncertainScope = /\b(?:if|whether|may|can|could|should|would)\b/;
const rejectedUse =
  /\b(?:not|never|without|cannot|no one|nobody|avoid\w*|refus\w*|reject\w*|declin\w*|prevent\w*|stop\w*|against)\b|n['\u2019]t\b/;
function transfersApproval(text: string) {
  const proposal = text.toLowerCase().replace(/\s+/g, ' ');
  for (const use of proposal.matchAll(reusedPermission)) {
    const before = proposal.slice(0, use.index).split(/[.!?]/).at(-1)!;
    const limited = limitedPermission.exec(before);
    if (!limited) continue;
    const between = before.slice(limited.index + limited[0].length);
    if (rejectedUse.test(before) || separateScope.test(between)) continue;
    // "Can staff with permission to restore rely on it?" asks about scope.
    // "Check whether a copy is clean before relying on it" assumes reuse.
    if (!between.trim() && /^\s*(?:may|can|could|should|would)\b/.test(before)) continue;
    if (/\bbefore $/.test(between) || !uncertainScope.test(between)) return true;
  }
  return false;
}

// Match a distinctive shared phrase, not an isolated word or a general
// request to document evidence. Keep quotations separate across fields.
const generic = new Set(
  (
    'the and for from that this with was were are has have had been but not now will would should could ' +
    'who how what which where when than after before any next still only need needed required record ' +
    'evidence finding action issue check review confirm verify result results agree identify plan decide ' +
    'update follow future decision details relevant latest team staff owner responsible person name'
  ).split(' '),
);
function words(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z\s-]+/g, ' . ')
    .split(/[\s-]+/)
    .map((word) => (word.length >= 3 && !generic.has(word) ? word : ''));
}

function suggestedLink(output: ReviewedAarOutput, findingId: string, proposal: string) {
  const terms = words(proposal);
  const phrases = new Set<string>();
  for (const [i, term] of terms.entries()) {
    const next = terms[i + 1];
    // A role title shared across decisions is not a better evidence link.
    if (
      term &&
      next &&
      term !== next &&
      !/^(?:lead|manager|officer|supervisor|coordinator|director)$/.test(next)
    )
      phrases.add(term + ' ' + next);
  }
  if (!phrases.size) return;
  const findings = output.objectives.flatMap((o) => o.areasForImprovement);
  const linked = findings.find((f) => f.id === findingId);
  const vocabulary = new Set(terms.filter(Boolean));
  if (!linked || linked.evidence.some((e) => words(e.quote).some((word) => vocabulary.has(word))))
    return;
  let suggestion: { suggestedId: string; sharedWords: string } | undefined;
  for (const f of findings) {
    for (const e of f.evidence) {
      const tokens = words(e.quote);
      const i = tokens.findIndex((term, i) => term && phrases.has(term + ' ' + tokens[i + 1]));
      if (i === -1) continue;
      if (suggestion) return;
      suggestion = { suggestedId: f.id, sharedWords: tokens.slice(i, i + 2).join(' ') };
      break;
    }
  }
  return suggestion;
}

export function aarActionChecks(
  output: ReviewedAarOutput,
  checkApproval = false,
  timingIssues?: ReadonlyMap<string, string>,
): AarActionCheck[] {
  const checks: AarActionCheck[] = [];
  for (const { id: actionId, proposal, findingIds } of output.improvementActions) {
    const timing = timingIssues?.get(actionId);
    if (timing) {
      checks.push({ kind: 'timing', actionId, message: timing });
      continue;
    }
    if (requestedResult.test(proposal.replace(/\s+/g, ' '))) {
      checks.push({
        kind: 'outcome',
        actionId,
        message:
          'A request is not a result. Ask whether anyone replied and what, if anything, they confirmed.',
      });
      continue;
    }
    if (assertsOutcome(proposal)) {
      checks.push({
        kind: 'outcome',
        actionId,
        message:
          'This reads as a completed action, test or recovery. Describe the next check, not a result.',
      });
      continue;
    }
    if (checkApproval && transfersApproval(proposal)) {
      checks.push({
        kind: 'approval',
        actionId,
        message:
          'This question may assume one approval covers both steps. Ask separately who can approve normal use.',
      });
      continue;
    }
    if (findingIds.length !== 1) continue;
    const findingId = findingIds[0]!;
    const suggestion = suggestedLink(output, findingId, proposal);
    if (suggestion)
      checks.push({
        kind: 'link',
        actionId,
        findingId,
        ...suggestion,
        message: 'Which finding supports the proposed action?',
      });
  }
  return checks;
}
