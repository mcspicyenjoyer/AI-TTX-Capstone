import type { ReviewedAarOutput } from './aar.js';

export type AarActionCheck =
  | { kind: 'outcome'; actionId: string; message: string }
  | { kind: 'link'; actionId: string; findingId: string; suggestedId: string; message: string };

// An exercise proposal cannot establish an actual test result or recovery.
// Only challenge explicit outcome statements, not questions or conditional plans.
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
const qualified =
  /\b(?:whether|if|until|unless|when|once|after|before|not|never|no|without|cannot|unknown|unclear|unconfirmed|check|verify|establish|confirm|can be|will be|should be|to be)\b/;

function assertsOutcome(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .match(/[^.!?;]+[.!?;]?/g) ?? []
  ).some((sentence) => {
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
    if (term && terms[i + 1] && term !== terms[i + 1]) phrases.add(term + ' ' + terms[i + 1]);
  }
  if (!phrases.size) return;
  const findings = output.objectives.flatMap((o) => o.areasForImprovement);
  const linked = findings.find((f) => f.id === findingId);
  const vocabulary = new Set(terms.filter(Boolean));
  if (!linked || linked.evidence.some((e) => words(e.quote).some((word) => vocabulary.has(word))))
    return;
  const matches = findings.filter((f) =>
    f.evidence.some((e) => {
      const tokens = words(e.quote);
      return tokens.some((term, i) => term && phrases.has(term + ' ' + tokens[i + 1]));
    }),
  );
  if (matches.length === 1) return matches[0]!.id;
}

export function aarActionChecks(output: ReviewedAarOutput): AarActionCheck[] {
  const checks: AarActionCheck[] = [];
  for (const { id: actionId, proposal, findingIds } of output.improvementActions) {
    if (assertsOutcome(proposal)) {
      checks.push({
        kind: 'outcome',
        actionId,
        message:
          'This reads as a completed action, test or recovery. Describe the next check, not a result.',
      });
      continue;
    }
    if (findingIds.length !== 1) continue;
    const findingId = findingIds[0]!;
    const suggestedId = suggestedLink(output, findingId, proposal);
    if (suggestedId)
      checks.push({
        kind: 'link',
        actionId,
        findingId,
        suggestedId,
        message: 'Another finding mentions this topic. Which finding supports the proposed action?',
      });
  }
  return checks;
}
