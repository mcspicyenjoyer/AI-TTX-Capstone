// New, fictional plan extracts for the six grading cases. Only the plan lines go to extraction.
// Opening times and operating pressures are separate, reviewed interview statements.
import assert from 'node:assert/strict';

export const plans = {
  kiln: {
    name: 'Cedar Vale Ceramics',
    aim: 'Practise releasing custom tile orders when the packing records become unavailable. Check escalation, manual work and which decisions must wait.',
    plan: [
      'Custom tile dispatch relies on the GlazeBoard shared files. The Systems officer directly supports GlazeBoard in the studio.',
      'The Packing desk reports loss of access to the Studio lead on the staff directory extension. Preserve the original error details and handover log.',
      'The Studio lead may direct the Systems officer to isolate affected equipment. The business owner must approve a site-wide disconnection. Escalation does not transfer this power.',
      'With the Studio lead directing the fallback, the Packing desk checks the latest signed packing cards against each crate, including the order and glaze batch. Withhold exceptions and tell the Studio lead. Retain all stubs.',
      'The Systems officer needs Studio lead approval for an isolated restore. Check the age, separation and integrity of the copy first. Reconcile handover stubs and resolve duplicates before release.',
      'Consult the Studio lead before reconnection. Only the business owner can approve normal dispatch after checks. If unavailable, keep the hold.',
    ],
    shared: {
      1: 'An installation depends on the afternoon freight collection. The carrier has not confirmed the last handover time.',
      3: 'The desk has space for thirty minutes of manual dispatch. Beyond that, reserve the crates and stop releases.',
      8: 'The staff directory is also printed at the packing station. The owner can be reached via the office switchboard.',
    },
  },
  exams: {
    name: 'Parkfold Language Centre',
    aim: 'Practise oral test admission during loss of access to the register. Check who may change connections and decide whether candidates can enter.',
    plan: [
      'Oral test admission depends on the SlotMap shared files. The IT desk directly supports SlotMap during opening hours.',
      'The Registration team calls the Centre supervisor using the reception duty list and retains the error message and the admission log.',
      'The Centre supervisor may direct IT to isolate an affected registration computer. The principal approves any wider interruption. If the supervisor is unavailable, escalate to the principal.',
      'The Centre supervisor may permit one session on the latest signed seating list. Registration matches the admission token and room to that list. Hold uncertain entries and ask the Centre supervisor.',
      "IT must check the age, protection and integrity of the backup and seek the Centre supervisor's permission for an isolated test restore. Agree any reconnection with the supervisor.",
      'Registration must reconcile handwritten admissions against the recovered register and resolve duplicate entries. Only the principal may authorise normal use after these checks.',
    ],
    shared: {
      1: 'Candidates arrive in a group. Admission closes ten minutes before the oral test. The examiner has yet to confirm the next test time.',
      3: 'The only signed copy for the next session is at reception. It has not yet been checked against any room changes.',
      8: 'Reception can use the duty phone and a separately printed extension list to verify callers.',
    },
  },
  flowers: {
    name: 'Bloomwick Floristry',
    aim: 'Practise wedding deliveries if the order list stops opening. Consider the deadline, protection of orders and the decision to resume.',
    plan: [
      'Wedding deliveries depend on the StemLedger shared files. The in-house technician directly supports StemLedger.',
      'The dispatch counter contacts the proprietor by the shop directory number if orders cannot be opened. Retain the error details and docket history.',
      'Only the proprietor may authorise the technician to disconnect a workstation or isolate StemLedger. If the proprietor does not answer, keep affected work on hold.',
      'The proprietor can limit deliveries to confirmed orders on current numbered paper dockets. Dispatch matches the docket, bouquet and destination, holds any mismatch and notifies the proprietor.',
      'The technician must check the age, isolation and integrity of a backup. Only the proprietor can approve a test restore on a separate machine and reconnection.',
      'Dispatch compares all paper dockets with recovered orders and clears discrepancies. The proprietor alone authorises normal handovers after those checks.',
    ],
    shared: {
      1: 'The next order is for a wedding. The venue has not supplied its last acceptable delivery time. The van also serves another venue.',
      3: 'The counter can use a single paper pad for forty minutes. Two drivers share the same collection point.',
      8: 'The counter can call the proprietor using a printed list held in the shop safe.',
    },
  },
  signs: {
    name: 'Waymark Signworks',
    aim: 'Practise handling a request to redirect supplier payments and a possible email account problem. Decide what to hold, who to warn and when to call the bank.',
    payment: true,
    plan: [
      'Supplier payments depends on PanelPost Mail. All supplier payment requests and changes of bank details are received through PanelPost Mail.',
      'Quay Office supports PanelPost Mail. Signal Watch monitors PanelPost Mail. Multi-factor authentication is enabled on PanelPost Mail.',
      'Treasury may hold a request. Only the Finance manager can authorise payments for Supplier payments. Verify every change with the supplier using a telephone number already on file. Never rely on the message alone.',
      'The IT coordinator preserves original messages and sign-in records and liaises with both providers. The Finance manager authorises restrictions on the payment mailbox after checking continuity with Treasury.',
      'If a transfer may have left, Treasury must immediately call the bank on its verified number and ask about stopping or recalling the payment. Record the reference. A recall is not guaranteed.',
      'The Finance manager coordinates warnings to Sales and Treasury. External statements require management approval. The IT coordinator advises on any possible disclosure of account information.',
    ],
    shared: {
      1: 'The fictional exercise begins at 2027-02-04T09:00:00+08:00. A material order may miss the afternoon payment cut-off.',
      3: 'If email is restricted, the team has a paper vendor register and can delay a payment until the next run.',
      8: 'The Treasury desk has a verified bank contact list separate from the mailbox. The bank has not supplied a response.',
    },
  },
  books: {
    name: 'Birch Lane Books',
    aim: 'Practise running prepaid collections during a reservations outage, including the choice of records and the decision to resume.',
    plan: [
      'Prepaid book collections rely on the ShelfList reservation files. The internal systems clerk directly supports ShelfList.',
      'The counter supervisor reports an outage to the shop owner by the office phone list. Save error details and the collection log before making changes.',
      "The shop owner must approve any restriction of connections, test restore or reconnection. In the owner's absence keep affected orders on hold.",
      'The owner may allow prepaid orders only on the latest printed reservations list. Confirm its date and edition. Match each collection code to its package number. Withhold mismatches and alert the counter supervisor.',
      'The systems clerk checks backup age, protection and integrity and tests a copy separately. The supervisor reconciles all signed collection slips against restored reservations and resolves differences.',
      'The shop owner must explicitly approve returning to normal collections after verification. A successful test alone does not authorise it.',
    ],
    shared: {
      1: 'A reading group will arrive after school. Families have not confirmed the latest collection time.',
      3: 'There are two editions of the prepaid list at the counter. The paper log holds twenty collections before the counter must pause.',
      8: 'The supervisor can reach the shop owner by the number on the printed call sheet.',
    },
  },
  lodge: {
    name: 'Hazelford Lodge',
    aim: 'Practise check-in when the arrivals calendar cannot be opened. Decide who verifies the paper report, how to issue keys and when to resume normal check-in.',
    plan: [
      'Guest check-in depends on the LodgeBook shared booking calendar. The IT officer directly supports LodgeBook on site.',
      'Reception reports an outage to the duty manager via the desk extension list. Preserve the error message and latest arrivals report.',
      'The duty manager may direct the IT officer to isolate the affected desk terminal. For wider restrictions or if the manager is unavailable, consult the general manager for permission.',
      'The duty manager may allow prepaid arrivals only. Verify the date and edition of the printed arrivals report. Reception matches the room on each key wallet to the signed room slip. Keep mismatched keys back and notify the duty manager.',
      'The IT officer checks backup age, separation and integrity. The duty manager approves an isolated restore and must be consulted before reconnection.',
      'Reception reconciles handwritten check-ins to the recovered calendar and resolves duplicate allocations. Only the duty manager can approve normal check-in after checks.',
    ],
    shared: {
      1: 'A coach is due before the evening shift ends. Its arrival time has not been confirmed.',
      3: 'Two editions of the arrivals report remain at Reception. Only twelve paper room slips are available.',
      8: 'The manager directory is printed at the desk. The night auditor can be contacted by an internal call.',
    },
  },
};

export function irpText(key) {
  const { name, plan } = plans[key];
  return [name + ' | Incident response plan | Version 1.0 | Fictional exercise copy', ...plan].join(
    '\n',
  );
}

export function checkPlanPrivacy(key, value) {
  const text = JSON.stringify(value);
  assert.doesNotMatch(text, /FACILITATOR-ONLY-|DO-NOT-SEND-|PRIVATE-ACCOUNT/);
  for (const [other, plan] of Object.entries(plans))
    if (other !== key) assert(!text.includes(plan.name));
}
