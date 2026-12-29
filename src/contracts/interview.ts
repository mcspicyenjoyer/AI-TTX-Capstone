import type { GuidedAnswers, Intake, Interview } from './intake.js';
import { sharedFilesGuide, type GuidedLine } from './intake-guidance.js';

// Index 0 is the organiser's choice, not a scored question or a finding about the SME.
export const interviewQuestions = [
  'Which Cyber Trust mark tier are you preparing for, Promoter or Performer?',
  'Which service would hurt most if it stopped, and when would be the worst time?',
  'What does it run on, and who looks after it?',
  'How long could you manage without it, and what would you do meanwhile?',
  'Who can shut it down, approve reopening it and speak to customers? Who decides if they cannot be reached?',
  'What has gone wrong before, or nearly did? If nothing, what worries you most?',
  'Which decision do you want to practise, and what makes it hard?',
  'Who will be in the room, and which role will each person take?',
  'Who would staff contact first, and how?',
  'Who keeps the contact list up to date? When did you last try reaching everyone, and did anyone not pick up?',
  'When did you last run through the plan together, and how did it go?',
  'After an incident or exercise, who leads the review, who joins in, and how do you decide what to change?',
  'What did your last review pick up, and what changed afterwards?',
  'Who owns each improvement, and by when? How do you check that it worked?',
  'Who decides when to investigate, who leads it, and which written steps do they follow?',
  'Which records would you need, who keeps them safe, and how would you get the ones a supplier holds?',
  'How would you work out the cause, who checks the findings, and where do you note what is still unclear?',
] as const;

export const interviewField: Record<keyof GuidedAnswers, { question: number; label: string }> = {
  service: { question: 1, label: 'Business service' },
  system: { question: 2, label: 'System the service relies on' },
  support: { question: 2, label: 'Internal role that directly supports the system' },
  business: { question: 7, label: 'Role representing affected staff' },
  decision: { question: 7, label: 'Other role discussing whether to resume work' },
};

export const lastQuestion = (tier: Interview['tier']) => (tier === 'performer' ? 16 : 10);
// Decisions, concerns, pressures and attendance notes are never profile evidence.
export const maySummarise = (question: number) =>
  (question >= 1 && question <= 3) || (question >= 8 && question <= 16);

export function interviewGuide(draft: Intake, interview: Interview) {
  const { tier, answers, responses } = interview;
  const account = interview.format === 'account';
  const guide = account
    ? { fields: [], lines: [], service: undefined, system: undefined, problem: '' }
    : sharedFilesGuide(draft, answers);
  const { fields, service, system } = guide;
  const lines: GuidedLine[] = guide.lines.map((line) => ({
    ...line,
    question: line.predicate ? 2 : 7,
  }));
  const seen = new Set<number>();
  let invalid = '';
  for (const { question, note, summary } of responses) {
    if (seen.has(question) || question < 1 || question > lastQuestion(tier))
      invalid = 'Keep one response per question for the selected tier.';
    seen.add(question);
    if (!note.trim()) invalid = 'Clear blank notes before saving.';
    if (summary === undefined) continue;
    if (!maySummarise(question)) invalid = 'Keep decisions, concerns and attendance notes private.';
    if (!summary.trim()) invalid = 'Enter a profile summary or keep that response private.';
    // A general account supplies passages, not an inferred relationship or an accepted fact.
    const subject = question === 2 ? system : service;
    if (account && maySummarise(question))
      lines.push({ question, text: summary.trim(), items: [] });
    else if (subject && maySummarise(question))
      lines.push({
        question,
        text: summary.trim(),
        items: [subject],
        description: summary.trim(),
      });
  }
  // Match only visible fields. A document may already establish a dependency or a role.
  const incomplete = fields.find(({ key }) => !answers[key]?.trim());
  const superseded =
    account || incomplete || guide.problem
      ? []
      : (Object.keys(answers) as (keyof GuidedAnswers)[]).filter(
          (key) => !fields.some((field) => field.key === key),
        );
  const problem =
    invalid ||
    guide.problem ||
    (incomplete
      ? 'Complete Q' +
        interviewField[incomplete.key].question +
        ': ' +
        interviewField[incomplete.key].label +
        '.'
      : '') ||
    (superseded.length ? 'Check the profile fields against the reviewed sources.' : '') ||
    (!lines.length
      ? account
        ? 'Select at least one summary for the written account.'
        : 'There are no new statements to add to the profile.'
      : '');
  return { fields, lines, invalid, problem, superseded, service, system, blocked: guide.problem };
}
