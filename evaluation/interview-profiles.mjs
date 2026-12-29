// Synthetic organiser conversations only. None of the organisations or roles represent a customer.
import assert from 'node:assert/strict';

export const examples = {
  chilled: {
    name: 'Reefline Foods',
    tier: 'promoter',
    answers: {
      service: 'chilled order dispatch',
      system: 'the ChillPick shared files',
      support: 'Systems desk',
      business: 'Cold room lead',
      decision: 'Dispatch supervisor',
    },
    aim: 'Practise the paper fallback and deciding when chilled order dispatch may resume before collection. Check authority.',
    shared: {
      1: 'The last refrigerated collection is the most difficult time to lose the picking list.',
      2: 'The Systems desk looks after ChillPick in house. No supplier handles recovery.',
      3: 'Use the last signed picking list for up to forty minutes. Match the order code and batch before loading. Hold unmatched totes. Before normal use, compare the paper departures to the restored list and check for duplicate batch entries.',
      8: 'Report the interruption to the Dispatch supervisor on the shift radio.',
    },
    private: [
      'The warehouse director decides on isolation and reopening. The customer desk speaks externally. No deputies.',
      'A skipped tote was caught at the east loading bay.',
      'Decide whether to release a part load while the last driver waits.',
      'Only the Systems desk, Cold room lead and Dispatch supervisor will attend.',
      'The roster clerk last tried the list on a public holiday. One extension was unanswered.',
      'An autumn rehearsal found two sets of delivery stamps.',
    ],
  },
  hire: {
    name: 'Lightwell Event Hire',
    tier: 'performer',
    answers: {
      service: 'equipment returns',
      system: 'the StageLedger shared files',
      support: 'IT technician',
      business: 'Returns desk',
      decision: 'Hire supervisor',
    },
    aim: 'Practise the minimum service for equipment returns when another event needs the same kit. Decide how to check authority and avoid a duplicate allocation.',
    shared: {
      1: 'Equipment comes back just before the evening event crews collect their reserved kits.',
      2: 'The IT technician manages StageLedger during each shift. It has no support supplier.',
      3: 'Record the kit tag on a numbered return slip. The Returns desk must check the tag against the signed hire sheet. Set unverified kits aside. This can last one shift. Reconcile all slips with the restored reservations before reissuing a kit.',
      8: 'Report a disruption to the Hire supervisor by the staff desk phone.',
      15: 'IT keeps the original file activity log and the first error screen. The Returns desk retains numbered slips.',
    },
    private: [
      'The operations director controls shutdown and reopening. The marketing lead approves public messages. No deputy.',
      'Two lighting stands nearly went to the wrong hall.',
      'Decide whether an unreturned spotlight can be promised to a festival organiser.',
      'Only the Returns desk, IT technician and Hire supervisor will attend.',
      'Administration tried the contact list last spring. The night desk did not answer.',
      'The January rehearsal found a problem with duplicate receipt pads.',
      'A programme lead convenes all departments after exercises as well as incidents and ranks changes by lost bookings.',
      'The last review retired yellow carbon copies. Nobody has tested that change.',
      'The yard manager checks the new pads before the next seasonal sale.',
      'The director commissions an investigation and a separate analyst follows a written checklist.',
      'Access to external carrier scans requires separate agreement.',
      'An analyst compares handover times. Open items and a second assessment stay in the backstage ledger.',
    ],
  },
  repair: {
    name: 'Fernbridge Repairs',
    tier: 'unsure',
    answers: {
      service: 'repaired device collection',
      system: 'the BenchQueue shared files',
      support: 'In-house IT lead',
      business: 'Service counter',
      decision: 'Workshop supervisor',
    },
    aim: 'Decide whether to keep the service counter open when collection records cannot be read. Explore a manual workaround and the limits of authority.',
    shared: {
      1: 'Most customers arrive to collect repaired devices at lunch.',
      2: 'The In-house IT lead supports BenchQueue during opening hours. There is no outside support arrangement.',
      3: 'Continue taking enquiries on paper for an hour but hold devices if the signed repair docket cannot be matched to the collection token. Check device serials against paper handovers after a test restore. Resolve mismatches before normal collections.',
      8: 'The Service counter calls the Workshop supervisor on the internal extension list.',
    },
    private: [
      'The branch manager authorises service suspension, reopening and customer updates. Wait if absent.',
      'Two dockets in the west drawer had the same serial suffix.',
      'Decide whether a rush collection for a visiting technician can proceed without a matching token.',
      'The Service counter, In-house IT lead and Workshop supervisor are the only attendees.',
      'A roster assistant maintains contacts. Last test date and coverage are unknown.',
      'A rehearsal in the old showroom left the escalation question open.',
    ],
  },
};

// Separate follow-up batch. Keep the original four profiles and results intact.
export const gradingExamples = {
  kiln: {
    name: 'Cedar Vale Ceramics',
    tier: 'promoter',
    answers: {
      service: 'custom tile dispatch',
      system: 'the GlazeBoard shared files',
      support: 'Systems officer',
      business: 'Packing desk',
      decision: 'Studio lead',
    },
    aim: 'Test the paper fallback. Decide what can leave the studio before the freight cut-off, what evidence is needed for recovery and how to check authority.',
    shared: {
      1: 'A missed freight collection would delay an installation. The carrier has not confirmed the last time to hand over crates.',
      2: 'The Systems officer runs GlazeBoard in the studio. There is no support supplier.',
      3: 'For up to thirty minutes use the signed packing cards. The Packing desk checks the order and glaze batch on the crate against the card before handover. Keep a doubtful crate back and inform the Studio lead. Match all handover stubs to the recovered list and resolve duplicates before normal dispatch.',
      8: 'The Packing desk reports a problem to the Studio lead using the extension on the staff directory.',
    },
    private: [
      'The business owner authorises reopening. The commercial manager handles press calls.',
      'An unlabelled box reached the upper loading ramp.',
      'Decide whether a customer may collect a box intended for a carrier.',
      'Only the daytime packer and two managers will attend.',
      'The shift secretary checked the directory last Thursday.',
      'The last rehearsal used a red binder with missing pages.',
    ],
  },
  exams: {
    name: 'Parkfold Language Centre',
    tier: 'unsure',
    answers: {
      service: 'oral test admission',
      system: 'the SlotMap shared files',
      support: 'IT desk',
      business: 'Registration team',
      decision: 'Centre supervisor',
    },
    aim: 'Practise the manual workaround for admission to oral tests during an outage. Decide who checks authority and when staff can trust the recovered register.',
    shared: {
      1: 'Most candidates arrive together. Admission closes ten minutes before each oral test. The next start time needs confirmation from the examiner.',
      2: 'The IT desk manages SlotMap internally during opening hours. There is no outside support.',
      3: 'For one session the Registration team may use a signed seating list. Match the admission token and room to the list, withhold entry when uncertain and refer the case to the Centre supervisor. Reconcile handwritten check-ins with the recovered register and resolve duplicate entries before using the system again.',
      8: 'The Registration team uses a call from the reception phone to reach the Centre supervisor on the duty list.',
    },
    private: [
      'The principal is the only person who can approve reopening.',
      'An unused badge was left in the upstairs waiting room.',
      'Decide whether to seat a late arrival without a room assignment.',
      'Two registrars will attend but no examiners.',
      'A visiting coordinator tried the reception number in June.',
      'A previous exercise ran over the break between tests.',
    ],
  },
};

// The fourth original profile followed the written-account route, including a separate
// extraction and reviewer mappings. Do not auto-confirm it with the other three.
export const cases = {
  ...examples,
  ...gradingExamples,
  linen: {
    name: 'Bayspring Linen',
    aim: 'Decide how to handle a changed payment request and a possible email account problem.',
    tier: 'promoter',
    answers: { system: 'Eastdesk Mail' },
    shared: {
      1: 'Supplier payments is our critical service. Disruption just before the afternoon payment cut-off is particularly difficult. The fictional exercise starts at 2027-01-14T09:00:00+08:00.',
      2: 'Supplier payments depends on Eastdesk Mail. Supplier payments receives all payment requests through Eastdesk Mail. Cloudward Office supports Eastdesk Mail. BeaconWatch monitors Eastdesk Mail. Multi-factor authentication is enabled on Eastdesk Mail.',
      3: 'Payables officer holds unverified requests and checks the approved vendor list. Finance lead alone authorises payments for Supplier payments. Changes to payment details must be checked with the vendor using a number already on file. Do not use the number in the new message.',
      8: 'Payables officer calls Finance lead on the internal office phone about payment decisions. Payables officer reports suspicious sign-ins to IT coordinator. IT coordinator liaises with Cloudward Office and BeaconWatch.',
    },
    private: ['unpublished roster'],
  },
};

export function conversation(key) {
  const { tier, answers, shared, private: notes } = cases[key];
  if (key === 'linen') {
    const responses = Array.from({ length: 10 }, (_, i) => {
      const question = i + 1;
      const summary = shared[question];
      return {
        question,
        note: 'DO-NOT-SEND-' + question + ' ' + (summary ?? notes[0]),
        ...(summary && { summary }),
      };
    });
    return { tier, format: 'account', answers: {}, responses };
  }
  const local = Object.fromEntries(
    [4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16].map((n, i) => [n, notes[i]]),
  );
  const responses = Array.from({ length: tier === 'performer' ? 16 : 10 }, (_, i) => {
    const question = i + 1;
    assert(shared[question] || local[question]);
    return {
      question,
      note: [shared[question], local[question], 'FACILITATOR-ONLY-' + key + '-' + question]
        .filter(Boolean)
        .join(' '),
      ...(shared[question] && { summary: shared[question] }),
    };
  });
  return { tier, answers, responses };
}

export function checkPrivacy(key, value) {
  const text = JSON.stringify(value);
  assert.doesNotMatch(text, /FACILITATOR-ONLY-|DO-NOT-SEND|PRIVATE-ACCOUNT/);
  for (const [id, example] of Object.entries(cases)) {
    for (const note of example.private) assert(!text.includes(note));
    if (id !== key) {
      assert(!text.includes(example.name));
      assert(!text.includes(example.answers.system));
    }
  }
  assert.doesNotMatch(
    text,
    /east loading bay|lighting stands|backstage ledger|west drawer|old showroom/i,
  );
}
