import type { actionKinds, decisions, noteKinds } from '../contracts/generation.js';

export const plainObjectives = {
  containment:
    'Find out what is affected, keep the evidence and agree who can stop the problem spreading.',
  'minimum-continuity': 'Decide which work can safely continue and what the team needs to do it.',
  'authorised-restoration':
    'Check the recovered work and get approval before restarting the service.',
} satisfies Record<(typeof decisions)[number], string>;

// Each row is a participant question, the action to look for, and what would count as evidence.
export const plainActions = {
  'establish-scope': [
    'What stopped working? What still works? What would confirm the cause?',
    'Separate the reported problems from the possible causes.',
    'Names what is affected and what still needs checking.',
  ],
  'preserve-evidence': [
    'What should we keep before anyone makes changes, and who will keep it?',
    'Name the evidence to keep and who will keep it before changes are made.',
    'Identifies what to keep and who will do it; does not claim it was already collected.',
  ],
  'obtain-isolation-authority': [
    'What can we disconnect now? Who must approve anything wider?',
    'Identify who can disconnect the affected equipment and who can approve wider action.',
    'Separates actions staff can take now from actions that need approval, including what to do if the approver cannot be reached.',
  ],
  'verify-contact-route': [
    'Who will you contact, how will you check it is the right person, and what if they do not reply?',
    'Choose a contact method, an identity check and a backup contact method.',
    'Uses the contact plan without treating a planned call as a reply.',
  ],
  'select-minimum-working-set': [
    'Which files, tools and people do we need for the first piece of work?',
    'Choose the smallest set of checked files, tools and people needed to continue.',
    'Names work that can proceed safely; an old copy or a running server is not enough.',
  ],
  'check-dependencies': [
    'What does that work need before it can start? What can wait?',
    'Check what the chosen work needs before it can start.',
    'Identifies the access, files, devices or software needed for the work and what can wait.',
  ],
  'assess-deadline': [
    'What work and checks are left before the customer deadline?',
    'Compare the work and checks still needed with the time left.',
    'Uses the exercise time and the deadline without declaring a delay before the work is assessed.',
  ],
  'distinguish-target-and-estimate': [
    'What time are we aiming for? What evidence would let us give a reliable estimate?',
    'Distinguish the target from an estimate supported by checks.',
    'Does not promise a time just because the plan gives a target.',
  ],
  'verify-recovery-source': [
    'Before using a backup, how will we check its date, whether it was kept separate, and whether it can be restored?',
    'Check the backup date, how it was protected and whether it can be restored.',
    'Asks for the checks; missing test results do not mean the backup failed.',
  ],
  'validate-engineering-integrity': [
    'Who will check the recovered work, and who can approve using it again?',
    'Name who will check the recovered work and who can clear it for release.',
    'Keeps approval to use the work separate from permission to reconnect the service.',
  ],
  'obtain-restoration-authority': [
    'Who can approve restarting the service, and what do they need to see first?',
    "Take the technical checks and the service owner's findings to the person who can approve restarting.",
    'Names the checks and approval still needed; a proposed restart is not a completed one.',
  ],
  'record-owner-and-review-time': [
    'What have we decided, who will follow up, and when will we check again?',
    'Record the decision, who approved it, the work owner, any limits and the next check.',
    'Records an owner, remaining restrictions and a time to check again.',
  ],
} satisfies Record<(typeof actionKinds)[number], [string, string, string]>;

export const plainNotes = {
  'simulation-only':
    'Discuss what you would do. Do not contact anyone outside the exercise or change a real system.',
  'entry-point-unknown':
    'Nobody has established how this started. Do not suggest a supplier caused it.',
  'suppliers-by-facilitator': 'The facilitator answers for the suppliers.',
  'no-agent-alert':
    'No security alert is supplied for {system}. Do not invent one or infer there is no monitoring.',
  'restore-evidence-unknown':
    'A missing restore-test result does not show that a backup is damaged or a test failed.',
  'targets-not-capabilities': 'A time or data-loss target is not proof the team can meet it.',
  'authority-not-availability':
    'The contact list says who may approve an action, not whether they have answered.',
  'no-observed-action': 'Keep proposed actions, approvals and completed work separate.',
  'restoration-hold-valid':
    'Keeping the service on hold is a valid decision. Record what is missing, who will check it and when.',
  'grounded-clarifications-only':
    'Answer from the reviewed material. If it does not say, record the question instead of inventing an answer.',
} satisfies Record<(typeof noteKinds)[number], string>;
