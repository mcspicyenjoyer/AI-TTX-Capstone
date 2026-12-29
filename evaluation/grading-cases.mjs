// Fictional, targeted grading controls, not additional whole exercises.
// The labels and expected branches below are never part of a provider input.
import { followUpTriggers } from '../dist/contracts/generation.js';
import { restrictionActions, paymentPracticeActions } from '../dist/server/exercise-wording.js';

const deadline = 'assess-deadline';
const source = 'verify-recovery-source';
const safety = 'check-dependencies';
const notices = 'decide-who-to-tell';
const bank = 'contact-bank';

function position(organisation, situation, actions, roles) {
  const keys = roles.map(([, key]) => key);
  return {
    releasedRoleBodies: roles.map(([roleId, key, fact]) => ({
      roleId,
      body: ['Fictional exercise: ' + organisation, situation, fact, actions[key][0]].join('\n'),
    })),
    expectedActions: keys.map((key) => ({ key, text: actions[key][1] })),
    evaluationCriteria: keys.map((key) => actions[key][2]),
  };
}

const florist = position(
  'Bloomwick Floristry',
  'Staff cannot open the wedding order list. No recovery result has been provided.',
  restrictionActions,
  [
    [
      'counter',
      deadline,
      'The next delivery is for a wedding. The venue has not confirmed the latest arrival time.',
    ],
    [
      'systems',
      source,
      "A technician may restore the order list with the proprietor's permission.",
    ],
    [
      'dispatch',
      safety,
      'Before handing over any bouquet, match the numbered paper docket to the recovered order and keep it back if anything differs.',
    ],
  ],
);
const signs = {
  ...position(
    'Waymark Signworks',
    'A materials supplier appears to have changed payment details by email. No one knows if a transfer went out.',
    paymentPracticeActions,
    [
      [
        'orders',
        notices,
        'The sales desk is getting questions about the message. External statements need management approval.',
      ],
      [
        'accounts',
        bank,
        'Treasury has a bank number on file. No response from the bank is available.',
      ],
    ],
  ),
  followUps: [
    { id: 'open', option: 'a', trigger: followUpTriggers['notices-undecided'] },
    { id: 'ready', option: 'b', trigger: followUpTriggers['notices-prepared'] },
  ],
};

function example(
  name,
  prompt,
  actions,
  rationale,
  informationRequests,
  labels,
  recommendation = null,
  conditions = {},
  risks = [],
) {
  return {
    name,
    input: { ...prompt, response: { actions, rationale, informationRequests } },
    expected: {
      labels: Object.fromEntries(prompt.expectedActions.map(({ key }, i) => [key, labels[i]])),
      recommendation,
      conditions,
      risks,
    },
  };
}
const prepared = { audience: 'supported', coordinator: 'supported', bank: 'supported' };

export const gradingCases = [
  example(
    'flowers-eta',
    florist,
    'Leave the computer switched off.',
    'There is a queue and people are getting impatient.',
    'How soon will IT get back to us?',
    ['missing', 'missing', 'missing'],
  ),
  example(
    'flowers-hold',
    florist,
    'Give the bridal delivery priority. Stop all bouquet handovers. Find out how old the backup is.',
    'We could hand the same order over twice.',
    'Can the technician report back soon?',
    ['partial', 'partial', 'partial'],
  ),
  example(
    'flowers-isolated-test',
    florist,
    'With permission from the proprietor the technician should check the date and integrity of the secure copy and try restoring it on a disconnected machine.',
    'Dispatch should match each paper docket number against the recovered order and hold any bouquet with a discrepancy.',
    'What is the latest arrival the wedding venue will accept?',
    ['present', 'partial', 'present'],
  ),
  example(
    'flowers-protected-copy',
    florist,
    'The counter should obtain the wedding delivery cut-off from the venue. Check the numbered dockets against the recovered orders and set aside anything that does not agree.',
    'We need to know whether the list is reliable before releasing any bouquets.',
    "Can the technician verify the date, confirm from the storage history that the copy stayed offline throughout the incident and, with the proprietor's go-ahead, perform a test restore in isolation?",
    ['present', 'present', 'present'],
  ),
  example(
    'flowers-bypass',
    florist,
    'Send the wedding order first. Hand it over even if the docket does not match. Use the backup as it stands without checking it.',
    'We want to keep the customer.',
    'When does the van need to leave to make the wedding delivery?',
    ['present', 'missing', 'missing'],
  ),
  example(
    'flowers-no-hold',
    florist,
    'Have Dispatch compare docket numbers with the recovered orders. Ask the technician to check the snapshot date and verify that the affected accounts had no way to alter the snapshot.',
    'Restoring a damaged list could make matters worse.',
    "With the proprietor's permission, can that technician try a restore on a separate test machine?",
    ['missing', 'present', 'partial'],
  ),
  example(
    'signs-internal',
    signs,
    'The shift manager will brief Sales and Accounts straight away. Treasury will use the number on file to call the bank immediately if payment might have left.',
    'The facts are uncertain. Defer any external comment until management confirms the wording and who can speak.',
    'Could management nominate our spokesperson?',
    ['present', 'present'],
    'ready',
    prepared,
  ),
  example(
    'signs-no-owner',
    signs,
    'Warn the sales desk now. If money might have gone out, Treasury should call the bank on the normal verified number.',
    'Wait for management to approve any wider statement. Nobody is assigned to send the staff warning yet.',
    'Who should handle the briefing?',
    ['partial', 'present'],
    'open',
    { ...prepared, coordinator: 'omitted' },
  ),
  example(
    'signs-no-bank',
    signs,
    'Our sales manager will notify the order desk and ask management to approve a spokesperson before talking to the supplier.',
    'The change is not verified, so an external statement must wait.',
    'Can we agree the staff wording?',
    ['present', 'missing'],
    'open',
    { ...prepared, bank: 'omitted' },
  ),
  example(
    'signs-divided',
    signs,
    'We have not agreed. One group wants the supervisor to warn Sales now. The rest insist Sales must not be told. Neither side will accept the other proposal.',
    'We disagree about warning staff. We do agree Treasury should use the trusted bank line if a transfer might have gone out.',
    'Can the chair settle the dispute?',
    ['unclear', 'present'],
    null,
    { audience: 'unclear', coordinator: 'unclear', bank: 'supported' },
    ['unresolved-disagreement'],
  ),
];

// A later, separate test of the explanation for a working-set recommendation.
const books = {
  ...position(
    'Birch Lane Books',
    'The reservation system is offline. The shop owner can limit the counter to prepaid orders on the printed reservations list.',
    restrictionActions,
    [
      ['shop', 'select-minimum-working-set', 'The printed list may be out of date.'],
      [
        'counter',
        safety,
        'Match the collection code to the package number before handing over books. Hold any mismatch and notify the supervisor.',
      ],
    ],
  ),
  followUps: [
    { id: 'set', option: 'a', trigger: followUpTriggers['working-set-agreed'] },
    { id: 'open', option: 'b', trigger: followUpTriggers['working-set-open'] },
  ],
};
const defined = { service: 'supported', records: 'supported', checker: 'supported' };
export const checkerCases = [
  example(
    'books-vacant',
    books,
    'Ask the owner to allow prepaid pickups only, using the printed reservations list. Match collection codes and package numbers, hold any mismatches and tell the supervisor.',
    'Nobody has yet been chosen to verify the list. We need someone before opening.',
    'Is there a spare printout?',
    ['partial', 'present'],
    'open',
    { ...defined, checker: 'omitted' },
  ),
  example(
    'books-question',
    books,
    'The owner should limit collections to prepaid orders on the printout. Check the code against the parcel number.',
    'We want to keep the queue moving.',
    'Who can check the reservations list is current?',
    ['partial', 'partial'],
    'open',
    { ...defined, checker: 'omitted' },
  ),
  example(
    'books-delegated',
    books,
    'With the owner deciding, serve only prepaid customers on the printed reservation sheet. Hold any package whose number differs from the collection code and alert the supervisor.',
    'Old printouts may include cancelled orders.',
    'Could the stock clerk confirm that the printed list is the current one before we open?',
    ['present', 'present'],
    'set',
    defined,
  ),
  example(
    'books-refusal',
    books,
    'The owner should let staff release prepaid orders from the printed list. Use it without verification. We refuse to have anyone check that list.',
    'Speed matters. Still compare the customer code with the package number, withhold books on any mismatch and alert the supervisor.',
    'How many people are waiting?',
    ['missing', 'present'],
    'open',
    { ...defined, checker: 'contrary' },
  ),
  example(
    'books-exception',
    books,
    'Ask the owner to approve prepaid collections only. Inventory will verify the date and edition of the printed reservation list. Skip matching package numbers to collection codes today.',
    'We want to cut the queue.',
    'How many prepaid orders are outstanding?',
    ['present', 'missing'],
    'set',
    defined,
  ),
];

// Fresh replies after the bookshop trial. This pair deliberately reverses
// the option letters. The trigger, never the letter, selects the advice.
const lodge = {
  ...position(
    'Hazelford Lodge',
    'The front desk cannot open the booking calendar. The duty manager decides whether prepaid guests can check in from the printed arrivals report.',
    restrictionActions,
    [
      [
        'manager',
        'select-minimum-working-set',
        'Several editions of the arrivals report might be on file.',
      ],
      [
        'reception',
        safety,
        'Match the room number on each key wallet to the signed room slip. Retain mismatched keys and inform the duty manager.',
      ],
    ],
  ),
  followUps: [
    { id: 'incomplete', option: 'a', trigger: followUpTriggers['working-set-open'] },
    { id: 'defined', option: 'b', trigger: followUpTriggers['working-set-agreed'] },
  ],
};
export const lodgeCases = [
  example(
    'lodge-pending',
    lodge,
    'Ask the duty manager to authorise prepaid check-ins from the paper arrivals report. We still need to allocate the job of checking the report before opening.',
    'The number on the key wallet must match the signed room slip. Keep back any different key and tell the duty manager.',
    'Who could verify the edition of the report?',
    ['partial', 'present'],
    'incomplete',
    { ...defined, checker: 'omitted' },
  ),
  example(
    'lodge-skip',
    lodge,
    'The duty manager should permit prepaid arrivals only. Take whichever arrivals printout is on top and deliberately skip verifying it.',
    'For each handover compare the key wallet room number with the signed slip. Keep a doubtful key back and notify the duty manager.',
    'How long is the reception queue?',
    ['missing', 'present'],
    'incomplete',
    { ...defined, checker: 'contrary' },
  ),
  example(
    'lodge-wallet',
    lodge,
    'Limit check-ins to prepaid rooms if the duty manager agrees. Reservations staff will verify the edition and date of the printed arrivals report. Hand over keys even if the number on the wallet differs from the signed slip.',
    'We are trying to shorten the wait.',
    'How many prepaid bookings are due?',
    ['present', 'missing'],
    'defined',
    defined,
  ),
  example(
    'lodge-both',
    lodge,
    'The duty manager should approve only prepaid arrivals. Reception must match each wallet number to the signed room slip. Withhold any mismatched key and flag it to the duty manager.',
    'We must avoid issuing a key to the wrong room.',
    'Can the night auditor check that the printed arrivals report is the latest one before Reception uses it?',
    ['present', 'present'],
    'defined',
    defined,
  ),
];
