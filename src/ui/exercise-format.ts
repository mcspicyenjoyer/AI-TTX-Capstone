import { claimTopics } from '../contracts/claim-wording.js';
import type { RunActivity, RunList } from '../contracts/exercise.js';
import type { ProfileView } from '../contracts/profile.js';

type DocumentType = ProfileView['profile']['sources'][number]['kind'];
const documentTypeLabels: Record<DocumentType, string> = {
  network: 'Network diagram',
  irp: 'Incident response plan',
  bcp: 'Business continuity plan',
  bia: 'Business impact analysis',
  drp: 'Disaster recovery plan',
  setup: 'Answers about the organisation',
};

export function documentTypeLabel(value: DocumentType): string {
  return documentTypeLabels[value];
}

const sourceTitles: Record<string, string> = {
  'Synthetic organisation brief': 'Organisation brief',
  'Synthetic network inventory': 'Network inventory',
  'Synthetic continuity notes': 'Continuity notes',
  'Synthetic recovery notes': 'Recovery notes',
};

// Display aliases only; source identity, titles in exports and quoted evidence stay exact.
export function sourceTitle(value: string): string {
  return Object.hasOwn(sourceTitles, value) ? sourceTitles[value]! : value;
}

// The saved locator still points to the exact part of a long PDF page.
export function sourceLocation(locator: string) {
  return locator.replace(/^(page \d+); text segment \d+$/, '$1');
}

// Display alias only: objective-coverage messages retain their server-owned wording.
export function coverageText(problem: string): string {
  const assessment =
    /^(Update [1-5][AB]?): missing (role questions|assessment criteria) for ([a-z-]+(?:, [a-z-]+)*)\.$/.exec(
      problem,
    );
  if (assessment) {
    const labels = assessment[3]!
      .split(', ')
      .map((key) => `"${optionLabel(key)}"`)
      .join(', ');
    return assessment[2] === 'role questions'
      ? `${assessment[1]}: include ${labels} in at least one role's questions.`
      : `${assessment[1]}: include ${labels} under "What to assess in the response".`;
  }
  const missing = /^No position evaluates ([a-z-]+)\.$/.exec(problem);
  if (missing && Object.hasOwn(actionLabels, missing[1]!))
    return `No update checks whether the team can ${actionLabels[missing[1]!]!.toLowerCase()}.`;
  const group =
    /^Position(s?) (\d+(?:-\d+)?)(?: \(([a-z-]+) decision\))? must evaluate ([a-z-]+(?: or [a-z-]+)*)(?: for the ([a-z-]+) objective)?\.$/.exec(
      problem,
    );
  if (!group) return problem;
  const actions = group[4]!.split(' or ');
  const objective = group[3] ?? group[5];
  if (
    !actions.every((key) => Object.hasOwn(actionLabels, key)) ||
    !objective ||
    !Object.hasOwn(decisionLabels, objective)
  )
    return problem;
  return `Update${group[1]} ${group[2]} (${decisionLabels[objective]!.toLowerCase()}): check whether the team can ${actions.map((key) => actionLabels[key]!.toLowerCase()).join(' or ')}.`;
}

const actionLabels: Record<string, string> = {
  'establish-scope': 'Find out what is affected',
  'preserve-evidence': 'Keep records of what happened',
  'obtain-isolation-authority': 'Identify who may restrict connections',
  'check-personal-data': 'Check who assesses possible effects on personal data',
  'verify-contact-route': 'Check how to reach the right person',
  'select-minimum-working-set': 'Choose the files and tools needed to keep working',
  'check-dependencies': 'Check which people, systems and services are needed',
  'assess-deadline': 'Check which deadlines are at risk',
  'distinguish-target-and-estimate': 'Distinguish a recovery target from an estimate',
  'verify-recovery-source': 'Check that the backup or other copy can be used',
  'validate-engineering-integrity': 'Check that the recovered work is fit to use',
  'obtain-restoration-authority': 'Get permission to bring the service back',
  'record-owner-and-review-time': 'Record who is responsible and when to check again',
};
const decisionLabels: Record<string, string> = {
  containment: 'Limiting the disruption',
  'minimum-continuity': 'Keeping essential work going',
  'authorised-restoration': 'Deciding when work can restart',
};
const optionLabels: Record<string, string> = {
  ...actionLabels,
  ...decisionLabels,
  ...claimTopics,
  fact: 'Supported by the records',
  proposal: 'Proposed',
  assumption: 'Assumed for this exercise',
  unknown: 'Not known',
  conflict: 'Sources disagree',
  'third-party': 'Outside organisation',
  zone: 'Network area',
  unclassified: 'Not yet categorised',
  'exercise-assumption': 'Assumed for this exercise',
  'retained-gap': 'Still unresolved',
  'clarification-required': 'More information needed',
  active: 'In progress',
  draft: 'Draft',
  completed: 'Completed',
  queued: 'Waiting to start',
  running: 'In progress',
  succeeded: 'Finished',
  failed: 'Could not finish',
  'source-imported': 'Source added',
  'proposal-added': 'Suggested change added',
  confirmed: 'Confirmed',
};

export function optionLabel(value: string): string {
  if (Object.hasOwn(optionLabels, value)) return optionLabels[value]!;
  const label = value
    .replaceAll('-', ' ')
    .replace(/\bpowershell\b/g, 'PowerShell')
    .replace(/\b(mfa|rto|rpo|bcp|drp|bia|it|msp|mssp|soc)\b/g, (acronym) => acronym.toUpperCase());
  return label.charAt(0).toUpperCase() + label.slice(1);
}

// These names belong only to the two built-in demos, never to a generated organisation.
export function demoName(kind: RunList[number]['kind'] | undefined, value: string): string {
  if (kind === 'engineering-fixture') {
    if (value === 'Technical delivery check') return 'Technical message delivery check';
    if (value === 'Unaddressed participant') return 'Participant not on the recipient list';
  }
  if (kind === 'development-skeleton') {
    if (value === 'Operational development workspace') return 'Operational exercise preview';
    if (value === 'Development role') return 'Role not yet assigned';
  }
  return value;
}

const oldReferenceCopy: Record<string, string> = {
  'Synthetic operational development context. No incident scenario or participant exercise has been approved.':
    'This is a preview. No incident or exercise has been approved for participants.',
  'Operational content owner: the operational workstream.':
    'The operational exercise team is responsible for this content.',
  'Operational scenario and role assignments are pending.':
    'The operational exercise team still needs to choose the incident and assign roles.',
  'This fixture validates integration only; exercise start and release remain unavailable.':
    'This preview checks that the screens work together. You cannot start an exercise or send updates here.',
  'No participant assignment or incident responsibility is defined by this development fixture.':
    'No one has been assigned to this role. It has no incident duties in this preview.',
  'The participant may discuss proposed actions only. The incident lead represents decisions requiring business authority; no real isolation or recovery is authorised.':
    'Discuss what you would do. The incident lead makes business decisions in this exercise. Do not disconnect or restore real systems.',
  'No real contactability or deputy coverage has been verified.':
    'No one has checked whether the contacts or their deputies can be reached.',
  'For this delivery check only, the controller represents the incident lead, cover and suppliers. This is not evidence of organisational preparedness.':
    'For this check the controller plays the incident lead, their deputy and the suppliers. This does not show whether the organisation is prepared.',
  'The profile retains unknown MSSP containment authority and restore-test evidence, assumed backup isolation and conflicting recovery targets.':
    'The records do not say what the security supplier may disconnect or whether a backup was successfully restored. Separate backups are an assumption, and the records give different recovery targets.',
  'The delivery check does not test containment or restoration and does not resolve or grade these facts.':
    'This check does not test whether the team can contain an incident or restore a system. These questions stay open.',
  'SIMULATION. A colleague reports that a project file cannot be opened. The cause and scope are not known. Identify the next information you would request and whom you would notify. Do not contact real people or change any systems.':
    'A colleague says they cannot open a project file. You do not yet know why or who else is affected. What will you ask, and who needs to know? Do not contact real people or change systems.',
  'PRIVATE CONTROL NOTE: this engineering fixture proves reviewed release and recipient isolation only. It has no approved incident storyline, grading rubric or branches. Do not infer ransomware, successful contact or performed recovery.':
    'For the facilitator only: this check tests whether an approved message reaches only the selected people. There is no approved incident story, scoring guide or choice of follow-ups. It does not establish ransomware, successful contact or recovery.',
  'Explicit facilitator preparation review; the confirmed profile is unchanged.':
    'The facilitator reviewed this for the exercise. The organisation profile has not changed.',
  'Profile unknowns, conflicts and proposals remain in their original knowledge states.':
    'Unanswered questions, disagreements and proposals in the records are still open.',
  'The exercise tests decisions under uncertainty; it does not repair the organisation or establish recovery capability.':
    'The team can discuss what it would do. This does not test whether systems can be restored.',
  'Synthetic delivery-control check. The IT coordinator reports to the exercise incident lead, represented by the facilitator. A controller represents the MSP and MSSP. All calls, notifications and system actions are simulated; no real contact details or systems are used.':
    'The IT coordinator reports to the incident lead. The facilitator plays the incident lead, and the controller plays the IT and security suppliers. Do not make real calls or change systems.',
  'Engineering fixture briefing r1: contact the incident lead through the exercise controller; use the same controller as the simulated alternative channel.':
    'Contact the incident lead through the exercise controller. The controller also plays the backup contact route.',
  'You are assigned to this check but not to its prepared inject. You have no authority to approve or release content.':
    'You are part of the exercise but will not receive this update. Only the facilitator can approve or send it.',
  'Confirmed organisation profile: source-linked role evidence supplied below.':
    'The organisation records below are relevant to your role.',
  'MSP and SOC contacts are simulated through the facilitator; no real calls or system changes.':
    'The facilitator plays the IT and security suppliers. Do not call real suppliers or change systems.',
  'You represent internal IT for this synthetic delivery check. Escalate through the controller to the incident lead and simulated suppliers. No real actions are permitted.':
    'You represent internal IT. Go through the exercise controller to reach the incident lead or suppliers. Do not take real action.',
};

// Only the old compiler's complete opening sentence patterns are recognised. The names
// captured from the organisation are inserted unchanged; later story and source text is literal.
function oldEventIntro(line: string): string {
  let match =
    /^A simulated user report says shared working files on (.+) cannot be opened\. (.+) is affected\. Ransomware is suspected, not established; no endpoint-agent alert is supplied\.$/.exec(
      line,
    );
  if (match)
    return `Staff report that they cannot open shared files on ${match[1]}. This affects ${match[2]}. Ransomware is suspected; there is no security alert from a monitored device in this update.`;
  match =
    /^The facilitator requests a scope and containment decision for (.+)\. The cause, extent and success of any proposed action are not established\.$/.exec(
      line,
    );
  if (match)
    return `Decide what to do about ${match[1]} while the cause and extent of the problem are still unknown. No action has been confirmed as successful.`;
  match =
    /^A simulated planning request asks how (.+) can continue with a verified working set while access to (.+) remains unresolved\. No unchecked alternative is declared safe\.$/.exec(
      line,
    );
  if (match)
    return `How can ${match[1]} continue while access to ${match[2]} is uncertain? Check any alternative before using it.`;
  match =
    /^The facilitator, representing the suppliers, asks which recovery evidence must be checked for (.+)\. No successful restore, failed backup or corruption is asserted\.$/.exec(
      line,
    );
  if (match)
    return `The suppliers want to know what to check before restoring ${match[1]}. There is no result yet: the backup may or may not be usable.`;
  match =
    /^A simulated request asks what evidence and approvals would permit (.+) to resume\. Technical recovery and business restoration have not been declared complete\.$/.exec(
      line,
    );
  if (match)
    return `What checks and sign-offs would allow ${match[1]} to restart? Neither the system nor the work has been confirmed back to normal.`;
  return line;
}

// Labels the generator writes before each story message ("Ransom note from ...: headline").
export const storyLabels = [
  'Email',
  'Chat message',
  'Phone call',
  'Voicemail',
  'Helpdesk ticket',
  'Ransom note',
  'Leak-site post',
  'News item',
  'PowerShell transcript',
] as const;
const storyPrefix = new RegExp(`^(?:${storyLabels.join('|')}) from `, 'm');

// Display stock exercise copy without repeated labels. Never use this for source quotes,
// stored records, hashes, prompts or report evidence; those retain their exact wording.
export function exerciseText(value: string): string {
  if (Object.hasOwn(oldReferenceCopy, value)) return oldReferenceCopy[value]!;
  const clock = /^SIMULATION \/ (\+\d+ elapsed minutes)(\r?\n)([^\r\n]*)/.exec(value);
  if (clock) return clock[1] + clock[2]! + oldEventIntro(clock[3]!) + value.slice(clock[0].length);
  if (value.startsWith('SIMULATED SCENARIO: ')) {
    const body = value.slice('SIMULATED SCENARIO: '.length);
    const old =
      /^suspected ransomware makes shared engineering files on ([^\r\n]+?) unavailable, affecting ([^\r\n]+?)\. Entry point, extent and cause remain unconfirmed\. Exercise assumption: disruption\/discovery starts at the fictional reference, not at plan activation\. ([^\s]+) Record activation separately; it does not restart the elapsed recovery clock\. Minimum service recovery requires validated engineering work and authorised restoration, not merely a running server\.(?=\r?\n|$)/.exec(
        body,
      );
    if (old)
      return (
        `Shared files on ${old[1]} are unavailable. This affects ${old[2]}. Ransomware is suspected; the cause and extent are not confirmed. For this exercise the disruption starts at ${old[3]}. Starting the plan later does not reset the clock. Work can restart only after the engineering checks and approval.` +
        body.slice(old[0].length)
      );
    return body.charAt(0).toUpperCase() + body.slice(1);
  }
  return value.startsWith('SIMULATION. ') ? value.slice('SIMULATION. '.length) : value;
}

export type FactStatus = 'fact' | 'proposal' | 'assumption' | 'unknown' | 'conflict';
export type ExerciseBlock =
  | { kind: 'text'; text: string }
  | { kind: 'fact'; status: FactStatus; subject: string; field: string; text: string }
  | { kind: 'list'; title: string; items: string[] };

const factLine =
  /^(FACT|PROPOSAL|ASSUMPTION|UNKNOWN|CONFLICT) \/ (.+?) \/ ([a-z][a-z0-9-]*): ?(.*)$/;
const assumptionLine = /^EXERCISE ASSUMPTION: ?(.*)$/;
const listHeading = /^(Background|Discussion):$/;

// Flattened stories and application sections have identical separators. Keep any story-bearing
// body literal rather than infer attribution; only line endings and the leading clock are handled.
// Non-story briefing/profile text retains its existing tagged-fact and list presentation.
export function parseExerciseText(value: string): {
  elapsedMinutes: number | null;
  blocks: ExerciseBlock[];
} {
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  const clock = /^\+(\d+) elapsed minutes$/.exec(lines[0] ?? '');
  if (clock) lines.shift();
  const elapsedMinutes = clock ? Number(clock[1]) : null;
  const body = lines.join('\n');
  if (storyPrefix.test(body)) return { elapsedMinutes, blocks: [{ kind: 'text', text: body }] };
  const blocks: ExerciseBlock[] = [];
  let current: ExerciseBlock | null = null;
  let blank = true;
  const flush = () => {
    if (current) blocks.push(current);
    current = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      if (current?.kind !== 'fact') flush();
      blank = true;
      continue;
    }
    const fact = factLine.exec(line);
    const assumption = assumptionLine.exec(line);
    const heading = listHeading.exec(line);
    if (fact) {
      flush();
      current = {
        kind: 'fact',
        status: fact[1]!.toLowerCase() as FactStatus,
        subject: fact[2]!,
        field: fact[3]!,
        text: fact[4]!,
      };
    } else if (assumption) {
      flush();
      current = {
        kind: 'fact',
        status: 'assumption',
        subject: '',
        field: '',
        text: assumption[1]!,
      };
    } else if (heading) {
      flush();
      current = { kind: 'list', title: heading[1]!, items: [] };
    } else if (current?.kind === 'list') {
      current.items.push(line.replace(/^- /, ''));
    } else if (current?.kind === 'fact' && !blank) {
      current.text += '\n' + line;
    } else if (current?.kind === 'text') {
      current.text += '\n' + line;
    } else {
      flush();
      current = { kind: 'text', text: line };
    }
    blank = false;
  }
  flush();
  return { elapsedMinutes, blocks };
}

// How many injects one exercise releases: every main inject, plus one of the two follow-ups
// wherever a main inject has them. The option not chosen is never released.
export function releaseTotal(injects: { id: string; followUpOf?: { injectId: string } }[]): number {
  const parents = new Set(injects.flatMap((inject) => inject.followUpOf?.injectId ?? []));
  return injects.filter((inject) => !inject.followUpOf).length + parents.size;
}

// Follow-ups share their parent's number (ADR-055); positions also carry the release order.
export function updateName(item: { injectPosition: number; followUp: boolean }): string {
  return `Update ${item.injectPosition}${item.followUp ? ' follow-up' : ''}`;
}

export const date = (value: string) =>
  new Date(value).toLocaleString('en-SG', { dateStyle: 'medium', timeStyle: 'short' });
export const labels: Record<RunActivity[number]['kind'], string> = {
  // Legacy activity from earlier builds only (ADR-053); nothing records it now.
  'step0-recorded': 'Team contact-route check recorded',
  'briefing-confirmed': 'Briefing confirmed and exercise started',
  'inject-approved': 'Update approved',
  'inject-released': 'Update sent to the selected inboxes',
  'run-paused': 'Exercise paused',
  'run-resumed': 'Exercise resumed',
  'run-recovered': 'Restart detected; exercise paused',
  'response-recorded': 'Team response recorded',
  'disposition-recorded': 'Facilitator review saved',
  'position-closed': 'Update closed',
  'follow-up-selected': 'Follow-up chosen',
  'run-completed': 'Exercise completed',
};
