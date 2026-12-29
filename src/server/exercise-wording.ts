import type { actionKinds, decisionKinds, noteKinds } from '../contracts/generation.js';

export const plainObjectives = {
  containment:
    'Find out what is affected, keep the evidence and agree who can stop the problem spreading.',
  'minimum-continuity': 'Decide which work can safely continue and what the team needs to do it.',
  'authorised-restoration':
    'Check the recovered work and get approval before restarting the service.',
  // Fake payment request (ADR-054; wording pending the user's review).
  'payment-hold':
    'Check the request through a trusted route before any money moves, and agree who can stop a payment.',
  'account-containment':
    'Decide how to secure the account that may be misused, who approves it and what evidence to keep.',
  'notify-and-recover':
    'Decide who must be told and how to ask the bank about the payment, without promising an outcome.',
  // Data copied through a supplier's access (ADR-054; wording pending the user's review).
  'supplier-access':
    "Limit the supplier's access to what the business needs, with the right approval, while keeping evidence.",
  'data-exposure':
    "Work out what data may be affected, keeping the attacker's claims separate from what the records show.",
  disclosure:
    'Decide who checks whether this must be reported, who decides on the demand and who tells whom.',
} satisfies Record<(typeof decisionKinds)[number], string>;

export const decisionEvidenceObjectives = {
  ...plainObjectives,
  'account-containment':
    'Decide whether to change the account or wait for evidence, who can approve a change and what to keep.',
  'notify-and-recover':
    'Decide who needs an update, what should wait and when to contact the bank about a possible transfer.',
  'supplier-access':
    'Decide what supplier access to restrict or retain, who can approve it and what evidence to keep.',
};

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
  // ADR-054 families; wording pending the user's review.
  'hold-payment-until-verified': [
    'Should this payment go ahead, wait or be stopped? Who can decide?',
    'Hold the payment until the request is checked, and name who can stop or release it.',
    'Holds or stops the payment until it is checked; does not treat the message itself as proof.',
  ],
  'check-other-payments': [
    'Have any other payments or bank-detail changes come from the same request or account?',
    'Check recent payments and bank-detail changes linked to the same sender or account.',
    'Asks for the check; does not assume other payments are safe or lost.',
  ],
  'secure-account-with-approval': [
    'What will we do about the account, and who must approve it?',
    'Decide how to secure the account, such as a password reset or signing out other sessions, and who approves it.',
    'Names the steps and who approves them; a planned reset is not a completed one.',
  ],
  'contact-bank': [
    'What will we ask the bank, and how will we reach them?',
    'Contact the bank through its known route to ask whether the payment can be stopped or recalled.',
    'Asks the bank without promising that the money can be recovered.',
  ],
  'decide-who-to-tell': [
    'Who needs to hear about this, and who will tell them?',
    'Decide which suppliers, customers and staff to tell, and who sends each message.',
    'Names who will be told and by whom; does not claim anyone has been told yet.',
  ],
  'check-personal-data': [
    'Could personal data be involved? Who decides whether this must be reported?',
    'Ask whether personal data is involved and pass that question to the person responsible for data protection.',
    'Raises the question with the right person; does not decide the legal outcome itself.',
  ],
  'limit-supplier-access': [
    "Should we suspend or limit the supplier's access now? Who must approve it?",
    "Decide whether to suspend or limit the supplier's access, who approves it, and what work still needs the supplier.",
    'Names the change and who approves it; considers the work that depends on the supplier.',
  ],
  'assess-affected-data': [
    'What data could have been reached, and how sensitive is it?',
    'List the data that could have been reached through that access, and how sensitive it is.',
    "Works from the company's own records; does not treat the attacker's list as proof.",
  ],
  'separate-claims-from-evidence': [
    'What has the attacker claimed, and what do our own records show?',
    "Keep the attacker's claims separate from what the company can confirm.",
    'Neither accepts nor dismisses the claim without evidence.',
  ],
  'decide-response-to-demand': [
    'Who decides how to respond to the demand, and who should advise them?',
    'Name who decides on the demand and who advises them, such as the police or legal advisers.',
    'Names the decision maker and advisers; does not commit to paying or promise the data stays private.',
  ],
} satisfies Record<(typeof actionKinds)[number], [string, string, string]>;

// New drafts only: retain the original questions and rubrics on previously reviewed packages.
export const decisionEvidenceActions = {
  ...plainActions,
  'establish-scope': [
    'What have we observed? What still works, and what would help us confirm the cause?',
    'Separate what has been observed from possible causes and unknown effects.',
    'Names the evidence and what still needs checking; a service can still be working.',
  ],
  'select-minimum-working-set': [
    'What work can continue, what records or tools does it need, and who will check them?',
    'Define the smallest useful service, its essential records or tools, and a person to check them.',
    'Identifies what is needed and who will check it; a request is enough to define the set, not to prove it is ready.',
  ],
  'secure-account-with-approval': [
    'What should happen to the account now, who decides, and what evidence would change that decision?',
    'Name the decision owner and either a specific account action or the evidence needed before changing it.',
    'Accepts a reasoned hold while checking for spoofing or account misuse. A requested change is not a completed change.',
  ],
  'contact-bank': [
    'What do we know about the payment, and when would someone need to contact the bank?',
    'Identify who would use a trusted bank contact if a transfer may have occurred.',
    'Names the owner and when contact is needed; no recall is assumed necessary for an unpaid request or guaranteed for a transfer.',
  ],
  'decide-who-to-tell': [
    'Who needs an update now, who can speak for us, and what should wait?',
    'Identify the audience, who covers the communications team function, and who may speak for the organisation.',
    'Names the responsible people or an unresolved approval; explains any decision to wait without claiming a notice was sent.',
  ],
  'check-personal-data': [
    'What personal data might be involved, who assesses reporting and who can provide legal advice if needed?',
    'Identify the privacy decision owner and, where appropriate, a route to the legal team or external adviser.',
    'Distinguishes responsibility for assessment from legal advice. Unknown exposure is not proof that a notice is due.',
  ],
  'limit-supplier-access': [
    'What supplier access should be changed, kept under limits or left pending a check? Who decides?',
    'State the scope, authorised decision owner and how essential support would continue.',
    'Names a bounded change or justified hold and the check it depends on; does not assume permissions changed.',
  ],
  'decide-response-to-demand': [
    'Who can decide how to handle the demand, and whose advice would they seek?',
    'Identify the decision maker and the relevant advice route in the plan, including the legal team where appropriate.',
    'Separates advice from authority and states what is pending; does not assume a payment, disclosure or guaranteed outcome.',
  ],
} satisfies typeof plainActions;

// These existing criteria asked more than the earlier role questions did. Keep the original
// action and evidence text so historic interpretations and the meaning of each key stay stable.
export const assessmentActions = {
  ...decisionEvidenceActions,
  'obtain-isolation-authority': [
    'What can we disconnect now? Who approves anything wider, and what if we cannot reach them?',
    plainActions['obtain-isolation-authority'][1],
    plainActions['obtain-isolation-authority'][2],
  ],
  'validate-engineering-integrity': [
    'Who checks the recovered work? Who can approve using it, and who can approve reconnecting the service?',
    plainActions['validate-engineering-integrity'][1],
    plainActions['validate-engineering-integrity'][2],
  ],
  'record-owner-and-review-time': [
    'What have we agreed, who will follow up, and when will we review any restrictions?',
    plainActions['record-owner-and-review-time'][1],
    plainActions['record-owner-and-review-time'][2],
  ],
} satisfies typeof plainActions;

export const paymentPracticeActions = {
  ...assessmentActions,
  'verify-contact-route': [
    'Who would you contact to check the payment request, and how? How would you verify their identity? What if they do not reply?',
    'Choose an independent contact route for checking the payment request, an identity check and a fallback.',
    'Uses a trusted route to verify the request, not just the details in the new message. A proposed call is not a reply.',
  ],
} satisfies typeof plainActions;

// For new, internally supported scenarios. A plan detail is assessable only
// when it was available to the team. The narrower follow-up triggers still
// decide which situation fits, not whether every part of an action was covered.
export const internalAssessmentActions = {
  ...assessmentActions,
  'obtain-isolation-authority': [
    'What would you disconnect or protect, and when? Who decides, who acts and what if the decision maker is unavailable?',
    'Set the scope and trigger for isolation, who directs it, who carries it out and when to escalate.',
    'Distinguishes authority from execution. Respects any stated limit on wider action, such as internet access, and any backup rule triggered by suspicion. Escalation is not a transfer of authority. A bounded hold can qualify.',
  ],
  'select-minimum-working-set': [
    'Who decides what work can continue? What records or tools will staff need and who will check them?',
    'Identify the decision owner, the minimum safe service, its records or tools and a checker.',
    'Names a checker or delegates the check. Requesting the latest copy identifies a need, not who will check that it is current or whether it is ready.',
  ],
  'check-dependencies': [
    'What must staff check before continuing safely, and what should happen if they are unsure?',
    'Identify the safety check, what must wait and who needs to know if the check is inconclusive.',
    'Uses the safeguards in the information supplied. Asking for confirmation is not receiving it. Accept a safe hold while staff verify or escalate.',
  ],
  'assess-deadline': [
    'What is time-critical, and what timing still needs confirmation?',
    'Identify urgent work and any timing the team still needs to confirm.',
    'Uses the times provided or asks for missing timing. Do not assume a deadline or a delay.',
  ],
  'verify-recovery-source': [
    'How will you check the backup? Who can restore the data and whose go-ahead do they need?',
    'Check the backup date, protection and restore evidence. Distinguish who restores from who authorises it.',
    'Requests evidence before trusting the backup. Uses the stated authority or asks for clarification. An unknown test result is not a failure.',
  ],
  'validate-engineering-integrity': [
    'Who checks the recovered work before use, how and where? Who needs to be involved before reconnecting?',
    'Identify who checks the restored work and any interim changes before use, and who to consult before reconnecting.',
    'Applies the checks shown to the team. If specified, checks off the live network where possible and reconciles interim records. Consultation is not approval.',
  ],
  'obtain-restoration-authority': [
    'What checks are needed before normal work resumes, and who can give the go-ahead?',
    'Make normal use conditional on recovery checks and the authorised decision maker.',
    'Accept a hold pending checks and a decision. Permission to restore or reconnect does not by itself authorise normal use. A proposed restart is not a completed one.',
  ],
} satisfies typeof plainActions;

// Pin the previous questions to existing drafts, including those still in review.
export const internalReviewActions = {
  ...internalAssessmentActions,
  'obtain-isolation-authority': [
    'Which connections, if any, should we restrict? Who decides, who would act and when? What if the decision maker is unavailable?',
    internalAssessmentActions['obtain-isolation-authority'][1],
    internalAssessmentActions['obtain-isolation-authority'][2],
  ],
  'check-personal-data': [
    'Who would you ask to check whether personal data is affected, and when?',
    'Identify who would assess the possible impact on personal data and when to involve them.',
    'Names the responsible person or function and when to involve them, using the information supplied. An outage alone does not establish a breach or a duty to notify.',
  ],
  'obtain-restoration-authority': [
    internalAssessmentActions['obtain-restoration-authority'][0],
    internalAssessmentActions['obtain-restoration-authority'][1],
    'Separates approval to restore data and checks before reconnection from approval for normal use. Accept a hold pending checks and a decision. A proposed restart is not a completed one.',
  ],
} satisfies typeof plainActions;

// A customer message may appear beside a request for a restriction decision.
// Keep other contacts (including the customer) out of this particular criterion.
export const restrictionActions = {
  ...internalReviewActions,
  'verify-contact-route': [
    'Who would you contact for a decision on restricting connections, and how? How would you check their identity? What if they do not reply?',
    'Explain how to reach the decision maker about restricting connections, verify their identity and handle no reply.',
    'Gives a contact method, an identity check and a fallback if the decision maker does not reply. A planned call is not a reply. Escalation does not grant approval.',
  ],
} satisfies typeof plainActions;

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
  // ADR-054 families; wording pending the user's review.
  'payment-outcome-unknown':
    "Do not say whether money has left, arrived or been recovered. The bank's answer is not known.",
  'takeover-not-confirmed':
    'Nobody has confirmed whether the account was taken over or the message was faked.',
  'attacker-claims-unverified':
    "The attacker's claims about the data are not confirmed. Do not confirm or deny them for the team.",
  'supplier-fault-unknown':
    'Nobody has established whether the supplier was at fault. Do not say the supplier was hacked or careless.',
} satisfies Record<(typeof noteKinds)[number], string>;
