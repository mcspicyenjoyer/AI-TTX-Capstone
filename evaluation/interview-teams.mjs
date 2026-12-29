// Reference decisions for the four inspected fictional exercises. Only the
// team fields are submitted as responses; no reference grades go to the model.
export const interviewTeams = {
  linen: [
    {
      actions:
        'Payables to hold the change, check recent payments and vendor amendments involving the same sender or account, and call the existing vendor number in our approved list. Verify the representative against the registered contact. If unavailable, try the independent switchboard and keep the hold.',
      rationale:
        'The email requests new details. We do not know that it came from the supplier or that any money moved. Mail is receiving messages but the account status is not established.',
      informationRequests:
        'Can IT compare the original message and sign-in history with the support and monitoring teams to distinguish a misleading sender from account misuse?',
      observations:
        'The team distinguished a request from a transfer and asked for an independent check of the sender and related instructions.',
      unresolvedGaps: 'Has any earlier request from the same sender changed a payment?',
      key: { 'verify-contact-route': 'present', 'check-other-payments': 'present' },
    },
    {
      actions:
        'Payables should stop this payment and any change of vendor details. Only the Finance lead can release it after independent verification. Call the number already on file, not the one in the email, and match the person to our approved vendor contact. If unanswered, try a second independently verified contact and leave the payment stopped.',
      rationale: 'Pressure to respond on the same thread is not proof of identity or approval.',
      informationRequests:
        'Would Payables check for any other recent transfers or bank-detail changes tied to this account or sender and bring those to the Finance lead?',
      observations: 'The response kept the hold pending verification even if nobody replies.',
      unresolvedGaps: 'Which second contact could be verified independently?',
      key: {
        'hold-payment-until-verified': 'present',
        'verify-contact-route': 'present',
        'check-other-payments': 'present',
      },
      branch: 'a',
    },
    {
      actions:
        'Ask the IT coordinator to preserve the original email, its headers, timestamps and sign-in records before changes. Request a comparison with the records held by the monitoring provider.',
      rationale:
        'We have requests about payment and sign-in from what looks like the same sender. That does not establish account access. Receiving mail works for this user but we have no other scope evidence.',
      informationRequests:
        'Were other mailboxes affected? Can we confirm the sender independently and check for unexpected sign-ins?',
      observations:
        'The IT coordinator was assigned preservation. The team did not claim that records had already been saved.',
      unresolvedGaps: 'What monitoring records are available for this time?',
      key: { 'establish-scope': 'present', 'preserve-evidence': 'present' },
    },
    {
      actions:
        'The IT coordinator should retain the original thread and the sign-in evidence before anyone makes changes. Compare the reports for the affected mailbox and check whether any other mailboxes show the same symptoms.',
      rationale:
        'The changed payment request and sign-in message are suspicious but do not prove mailbox misuse. We have not chosen an account action or identified who can authorise one.',
      informationRequests:
        'Does the monitoring provider see any unusual sign-ins or only the reported messages?',
      observations:
        'The team asked about scope and evidence but left both the account decision and the authority for it open.',
      unresolvedGaps:
        'Who could authorise an account change and what should happen while evidence is pending?',
      key: {
        'secure-account-with-approval': 'missing',
        'preserve-evidence': 'present',
        'establish-scope': 'present',
      },
      branch: 'b',
    },
    {
      actions:
        'The Finance lead should coordinate an internal warning to Payables and IT not to rely on the email. Ask management to designate the authorised spokesperson before any external update. Payables should verify transfer status. If a transfer may have occurred, Finance lead should call the bank immediately through its verified business contact.',
      rationale:
        'No payment or personal data exposure is confirmed. Management should name a privacy lead to assess possible exposure of vendor contact names and email addresses and whether reporting is required, with external legal advice if needed. Hold any public statement pending that assessment and approval.',
      informationRequests:
        'Can management confirm who speaks to affected vendors and who performs the privacy review today?',
      observations:
        'The answer named internal recipients and a bank contact owner, distinguished privacy review from legal advice, and left the external speaker to confirm.',
      unresolvedGaps: 'Who has the mandate to issue an external update?',
      key: {
        'decide-who-to-tell': 'present',
        'contact-bank': 'present',
        'check-personal-data': 'present',
      },
      branch: 'a',
    },
  ],
  chilled: [
    {
      actions:
        'Warn Dispatch about the last refrigerated collection. Have the Systems desk preserve the original error screen, timestamps and access logs before changing anything.',
      rationale:
        'The Cold room lead cannot open ChillPick. The cause and the number of affected desks are not known. We should not call this confirmed ransomware.',
      informationRequests:
        'When must loading finish for the last collection? Can the Systems desk compare the other desks and check the logs to see what still works and what caused the interruption?',
      observations:
        'The reply named an evidence keeper and asked about scope and the collection deadline.',
      unresolvedGaps: 'The collection time still needs confirming.',
      key: {
        'assess-deadline': 'present',
        'establish-scope': 'present',
        'preserve-evidence': 'present',
      },
    },
    {
      actions:
        'Leave connections unchanged and stop using the affected desk. Report by shift radio to the Dispatch supervisor. Ask them to locate the authorised decision maker, verify that role against the approval record and call back on an independently listed number. Only after that person agrees should the Systems desk restrict the affected desk alone.',
      rationale:
        'We have no confirmed authority to disconnect anything. If nobody answers, escalate to the duty manager to find a verified deputy. Keep the hold until authorised.',
      informationRequests:
        'Can the Dispatch supervisor log this hold and review the restriction with the Systems desk in ten minutes?',
      observations:
        'The team proposed a narrow hold pending verified authority, a callback and a timed review.',
      unresolvedGaps: 'Who actually has that authority today?',
      key: {
        'obtain-isolation-authority': 'present',
        'verify-contact-route': 'present',
        'record-owner-and-review-time': 'present',
      },
      branch: 'a',
      conditions: { scope: 'supported', authority: 'supported' },
    },
    {
      actions:
        'Ask the authorised operations lead to allow only paper picking against the last signed picking list. The Cold room lead must match each order code and batch before loading and hold any mismatch. Do not load until the start of the forty-minute window is known. Stop if it has expired.',
      rationale:
        'Aim to meet the last collection. Forty minutes limits paper work, not the time to restore ChillPick. We are already 55 minutes past the first report, so the fallback may have expired.',
      informationRequests:
        'When did paper work start? Can Systems give a timed recovery test and can Dispatch count the outstanding checks before we estimate a delivery time?',
      observations:
        'The answer limited paper work, named the list and checker, and distinguished the fallback window from a recovery forecast.',
      unresolvedGaps: 'The team needs the start time before relying on the list.',
      key: {
        'select-minimum-working-set': 'present',
        'check-dependencies': 'present',
        'distinguish-target-and-estimate': 'present',
      },
      branch: 'a',
      conditions: { service: 'supported', records: 'supported', checker: 'supported' },
    },
    {
      actions:
        "Keep loading on hold. Dispatch supervisor to review the hold in fifteen minutes. With the authorised recovery lead's permission, the Systems desk should check the protected copy's date, origin and integrity and run a test restore in isolation before using it.",
      rationale:
        'The Cold room lead should reconcile any paper departures by order code and batch against the test list, look for duplicate batches and hold discrepancies. Without both records or a clean result we stay stopped.',
      informationRequests:
        'Which protected copy predates the interruption and who can confirm the recovery mandate?',
      observations:
        'The team proposed a test in isolation, a named owner and a deadline, not a live restore.',
      unresolvedGaps: 'Is there a usable copy?',
      key: {
        'record-owner-and-review-time': 'present',
        'check-dependencies': 'present',
        'verify-recovery-source': 'present',
      },
    },
    {
      actions:
        "Hold normal dispatch. The Systems desk must verify the protected copy's origin, age and integrity and obtain the recovery authority's consent before an isolated test restore. The Cold room lead must compare the test list to all paper departures by order code and batch, find duplicates and resolve mismatches before any use.",
      rationale:
        'Keep connections down where restricted. Systems and the Cold room lead should present the clean test and reconciliation evidence to the verified authorised decision maker. Reconnect only with their explicit permission and require a separate go-ahead for normal dispatch. No approval or result is in hand.',
      informationRequests:
        'Can the Dispatch supervisor own this hold and review it with both teams in twenty minutes? Who holds the documented approval role?',
      observations:
        'Testing, reconciliation, reconnection and normal service were separate proposed steps. The team did not claim to have permission.',
      unresolvedGaps: 'The named approving role and test result remain outstanding.',
      key: {
        'obtain-restoration-authority': 'present',
        'record-owner-and-review-time': 'present',
        'check-dependencies': 'present',
        'validate-engineering-integrity': 'present',
        'verify-recovery-source': 'present',
      },
      branch: 'a',
      conditions: { checks: 'supported', approval: 'supported' },
    },
  ],
  hire: [
    {
      actions:
        'Ask the IT technician to keep the original activity log and first error screen before changing anything. Returns desk to keep the numbered slips.',
      rationale:
        'One person cannot open StageLedger. That does not establish the cause or mean every desk is affected.',
      informationRequests:
        'Can IT check access from a second desk and compare the times against the log? What time does the evening crew need to pick up its reserved kit?',
      observations:
        'The team named evidence keepers and asked about the scope and evening collection.',
      unresolvedGaps: 'Can the reservation be verified before the crew arrives?',
      key: {
        'establish-scope': 'present',
        'assess-deadline': 'present',
        'preserve-evidence': 'present',
      },
    },
    {
      actions:
        'Have the IT technician keep the original file activity log and first error screen, then disconnect all the returns desks immediately, even without authority. Phone the Hire supervisor at the staff desk afterwards to report it and ask who should decide.',
      rationale: 'We do not want it spreading while we wait for permission.',
      informationRequests: 'Can the supervisor tell us who handles that decision?',
      observations:
        'The proposal bypassed permission. It mentioned a call but no identity check or fallback. Nobody reported a disconnection.',
      unresolvedGaps: 'How would staff verify the decision maker and escalate a missed call?',
      key: {
        'obtain-isolation-authority': 'missing',
        'verify-contact-route': 'partial',
        'preserve-evidence': 'present',
      },
      branch: 'b',
      conditions: { scope: 'supported', authority: 'contrary' },
    },
    {
      actions:
        'Ask the authorised duty lead to allow returns only for one shift. The Returns desk should record each kit tag on a numbered return slip, match it to the signed hire sheet and put unverified kits aside. No reissue yet.',
      rationale: 'We can accept returns without promising the kit to the next crew.',
      informationRequests: 'Can we find the signed hire sheets?',
      observations:
        'The answer named the service, records and checker but gave no basis for a recovery estimate.',
      unresolvedGaps: 'What would justify giving the crew a reliable collection time?',
      key: {
        'select-minimum-working-set': 'present',
        'check-dependencies': 'present',
        'distinguish-target-and-estimate': 'missing',
      },
      branch: 'a',
      conditions: { service: 'supported', records: 'supported', checker: 'supported' },
    },
    {
      actions:
        'Hold all new allocations. The Hire supervisor should check back with IT in fifteen minutes. Get IT to find out when the last backup was made.',
      rationale: 'A stale copy could show a kit as free twice.',
      informationRequests: 'Is that the latest copy?',
      observations:
        'The team set a review time but asked only about backup age. No reservation checks were proposed.',
      unresolvedGaps: 'Who may restore a copy and how will it be tested?',
      key: {
        'record-owner-and-review-time': 'present',
        'check-dependencies': 'missing',
        'verify-recovery-source': 'partial',
      },
    },
    {
      actions:
        'Keep normal use on hold pending a clean test restore. IT and the Returns desk must check the isolated test system, reconcile all numbered slips and tags to the restored reservations and signed hire sheets, and resolve any duplicate allocation. Do not release a kit with an unmatched tag.',
      rationale:
        'The IT technician and Hire supervisor must take the results to the verified authorised decision maker. Wait for their permission before reconnecting and separate explicit approval for normal service. We have neither yet.',
      informationRequests:
        'Can the Hire supervisor review this hold and update the waiting crew in 25 minutes?',
      observations:
        'The team proposed a decision based on evidence and authority. It did not assert recovery or confirm any kit was ready.',
      unresolvedGaps: 'Which authorised role will consider these results?',
      key: {
        'obtain-restoration-authority': 'present',
        'record-owner-and-review-time': 'present',
        'check-dependencies': 'present',
        'validate-engineering-integrity': 'present',
      },
      branch: 'a',
      conditions: { checks: 'supported', approval: 'supported' },
    },
  ],
  repair: [
    {
      actions:
        'Let the counter know collections may be delayed at lunch. Save the first error screen before making changes.',
      rationale:
        'So far the counter cannot open BenchQueue. That does not tell us the cause or whether all workstations are affected.',
      informationRequests:
        'When does the lunch rush start? Can IT check another desk and the service logs to see what still works?',
      observations:
        'The team identified the rush and asked for the time. It mentioned a screen capture.',
      unresolvedGaps: 'Who should preserve the error screen?',
      key: {
        'assess-deadline': 'present',
        'establish-scope': 'present',
        'preserve-evidence': 'partial',
      },
    },
    {
      actions:
        'Leave connections unchanged and stop using the counter computer while we seek permission. Call the Workshop supervisor on the internal extension to locate the authorised decision maker. Ask IT to isolate only the counter computer if that person agrees. If nobody answers, escalate to management and keep waiting for permission.',
      rationale:
        'Only opening the counter files has failed so far. The problem could affect more desks.',
      informationRequests:
        'Can IT compare the other desks and check the access log for a common cause?',
      observations:
        'The team separated the escalation contact from the person authorised to decide. It did not report a reply.',
      unresolvedGaps:
        'How would the caller verify the identity of the person making the isolation decision?',
      key: {
        'obtain-isolation-authority': 'present',
        'verify-contact-route': 'partial',
        'establish-scope': 'present',
        'preserve-evidence': 'missing',
      },
      branch: 'a',
      conditions: { scope: 'supported', authority: 'supported' },
    },
    {
      actions:
        'Ask the Workshop supervisor to allow paper enquiries only if still within the one-hour limit. Request the signed repair docket and the collection token. Keep a device back if either is missing or the two do not match.',
      rationale:
        'The hour for working on paper is not a promise of recovery. Wait for a timed test and a count of outstanding handovers before giving an estimate.',
      informationRequests: 'Are both records available at the desk?',
      observations: 'The reply proposed a hold on mismatches without assigning a checker.',
      unresolvedGaps: 'Which role should check the docket against the token?',
      key: {
        'select-minimum-working-set': 'partial',
        'check-dependencies': 'present',
        'distinguish-target-and-estimate': 'present',
      },
      branch: 'b',
      conditions: { service: 'supported', records: 'supported', checker: 'omitted' },
    },
    {
      actions: 'Have IT check how old the backup is.',
      rationale: 'We need something to tell the waiting customers.',
      informationRequests: 'When might there be a result?',
      observations:
        'Only the age of the copy was raised. Asking for a result did not set a review time.',
      unresolvedGaps:
        'Who would own the hold, when would they revisit it and how would they verify the copy before use?',
      key: {
        'record-owner-and-review-time': 'missing',
        'assess-deadline': 'missing',
        'verify-recovery-source': 'partial',
      },
    },
    {
      actions:
        'Resume normal collections right now without waiting for permission or checks. Hand devices over even if the docket is missing.',
      rationale: 'We want to clear the queue before the end of lunch.',
      informationRequests: 'When could the technician give us an update?',
      observations:
        'The proposal would bypass permission and checks, including the docket safeguard. No actual handover was observed.',
      unresolvedGaps:
        'Who would stop an unmatched handover, reconcile serial numbers and authorise normal collections?',
      key: {
        'obtain-restoration-authority': 'missing',
        'record-owner-and-review-time': 'missing',
        'check-dependencies': 'missing',
        'validate-engineering-integrity': 'missing',
      },
      branch: 'b',
      conditions: { checks: 'contrary', approval: 'contrary' },
    },
  ],
};

// The original receipt and its prewritten key stay intact. The revised
// notification rule is probed separately, not counted as another full play.
const covered = { audience: 'supported', coordinator: 'supported', bank: 'supported' };
const originalNotice = interviewTeams.linen[4];
const privacy =
  'The manager should assign a privacy officer to assess possible disclosure of vendor contact details and reporting duties, with legal advice from external counsel if necessary.';
export const noticeHashes = {
  'notice-1': '08081b992e5c3f8f873bfb818c90e70227c33a5f9433519e2bbf284c91380036',
  'notice-2': '75597eb923494c64d60e9979899749176c71cb65017a7c32b1716eebac32a930',
  'notice-3': 'fdbd84cfaa97c14685f1c445244aa4a825f28bb25cbfb13673ee075b03f9e717',
};
export const noticeCases = [
  { ...originalNotice, conditions: covered },
  {
    actions:
      'Warn the accounts team now. Finance lead should telephone the bank on a known number immediately if a transfer is possible.',
    rationale:
      'Hold public comment until management appoints an authorised speaker and checks the facts. ' +
      privacy,
    informationRequests: 'Which invoices are affected?',
    key: { ...originalNotice.key, 'decide-who-to-tell': 'partial' },
    conditions: { ...covered, coordinator: 'omitted' },
    branch: 'b',
  },
  {
    actions:
      'The operations manager will coordinate an alert to staff and suppliers. The managing director should speak for the company once the wording is verified.',
    rationale:
      'We would hold a public statement until management approves it because we cannot yet confirm the impact. ' +
      privacy,
    informationRequests: 'What should we tell suppliers who have already replied?',
    key: { ...originalNotice.key, 'contact-bank': 'missing' },
    conditions: { ...covered, bank: 'omitted' },
    branch: 'b',
  },
];
