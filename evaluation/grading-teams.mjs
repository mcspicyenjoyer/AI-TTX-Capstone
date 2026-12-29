// Prewritten reference for two additional fictional plays, kept out of AI inputs.
export const gradingTeams = {
  kiln: [
    {
      actions:
        'Find out if any other packing terminal can open the list. Systems officer to retain the original ticket, first error and access log before making changes.',
      rationale:
        'The Packing desk cannot read GlazeBoard. We do not yet know why. Compare the error and access times to test the ransomware suggestion rather than announcing it.',
      informationRequests: 'When does the carrier need the installation crates at the loading bay?',
      observations:
        'The team asked for the last handover time, a scope check and evidence preservation.',
      unresolvedGaps: 'The carrier has not supplied the cut-off.',
      key: {
        'assess-deadline': 'present',
        'establish-scope': 'present',
        'preserve-evidence': 'present',
      },
    },
    {
      actions:
        'Stop using the packing terminal but leave the connections alone for now. Ring the Studio lead from the staff directory to locate the authorised decision maker. Call that person back on a separately listed extension and check their identity and remit against the duty record. If approved the Systems officer should disconnect just this terminal now.',
      rationale:
        'A fault at Packing is reported. We do not know if other workstations are affected. If we get no reply, ask management to locate a verified alternate and keep the hold. Being the reporting contact is not permission.',
      informationRequests:
        'Can Systems compare file errors and access activity on the other terminals to establish the extent and cause?',
      observations:
        'The team kept restrictions narrow and asked for an independent identity and authority check.',
      unresolvedGaps: 'The decision maker and a response are still needed.',
      key: {
        'obtain-isolation-authority': 'present',
        'verify-contact-route': 'present',
        'establish-scope': 'present',
      },
      branch: 'a',
      conditions: { scope: 'supported', authority: 'supported' },
    },
    {
      actions:
        'Ask the Studio lead to limit dispatch to installation crates within the thirty-minute allowance. The Packing desk should check the signed packing cards are current. Let the urgent crates leave even if the glaze batch does not match.',
      rationale:
        'Getting on that lorry is a target, not a prediction. We want to protect the installation date.',
      informationRequests:
        'When did the allowance start? Can Systems time a recovery test and can Packing count the outstanding checks before we estimate readiness?',
      observations:
        'The team named a service, records and a checker but explicitly waived the batch match for urgent crates.',
      unresolvedGaps: 'How can a wrong batch be stopped before handover?',
      key: {
        'select-minimum-working-set': 'present',
        'check-dependencies': 'missing',
        'distinguish-target-and-estimate': 'present',
      },
      branch: 'a',
      conditions: { service: 'supported', records: 'supported', checker: 'supported' },
    },
    {
      actions:
        "Suspend all crate handovers. The Studio lead will reconsider the suspension in a quarter of an hour. Ask the Systems officer to confirm when the secure snapshot was taken, verify its origin and checksum and attempt a restore on a spare disconnected machine with the designated recovery manager's consent.",
      rationale: 'We could send the same crate twice. A rehearsal should not touch production.',
      informationRequests: 'Who is authorised to give that consent?',
      observations:
        'The team stopped crate handovers and set a review. It proposed checking the copy and testing away from normal use.',
      unresolvedGaps:
        'How was the source protected, and how will the team decide which crates can leave?',
      key: {
        'record-owner-and-review-time': 'present',
        'check-dependencies': 'partial',
        'verify-recovery-source': 'partial',
      },
    },
    {
      actions:
        'Keep dispatch closed. The Systems officer should verify the snapshot date and check the vault history to establish the original copy was inaccessible to affected accounts. After the authorised recovery manager agrees, the officer should restore it to an isolated test machine. Packing must match every handover stub against the recovered list and clear duplicates before use.',
      rationale:
        'The earlier batch exception is withdrawn. Packing should match each order and glaze batch to its signed card, hold any discrepancy and tell the Studio lead. Systems and Packing should jointly check the recovered list offline and consult the Studio lead before reconnecting.',
      informationRequests:
        'Who holds the authority for normal service? Keep the hold until the recovery checks pass and that verified decision maker explicitly approves normal dispatch, separately from restoration or reconnection.',
      observations:
        'The team reversed its proposed exception and required recovery evidence and a separate decision before normal dispatch.',
      unresolvedGaps:
        'The recovery and reopening authorities and the results have not been confirmed.',
      key: {
        'obtain-restoration-authority': 'present',
        'check-dependencies': 'present',
        'validate-engineering-integrity': 'present',
        'verify-recovery-source': 'present',
      },
      branch: 'a',
      conditions: { checks: 'supported', approval: 'supported' },
    },
  ],
  exams: [
    {
      actions:
        'Ask IT to compare what Registration sees against the other terminals and examine the access history.',
      rationale:
        'So far we know the list will not open for Registration. The cause could be a fault or something else. A queue is forming.',
      informationRequests: 'How soon could IT report the result?',
      observations:
        'The team asked about the extent and cause. It did not identify a service deadline or say what evidence to retain.',
      unresolvedGaps: 'Which admission needs attention first and when does it close?',
      key: {
        'assess-deadline': 'missing',
        'establish-scope': 'present',
        'preserve-evidence': 'missing',
      },
    },
    {
      actions:
        'IT desk should disconnect every reception computer at once without seeking permission. We are not going to wait.',
      rationale:
        'The access failure at Registration is the only symptom reported to us. It might not be confined to those computers.',
      informationRequests:
        'Can IT compare the messages and access history from the other rooms to check the cause and spread?',
      observations:
        'The team proposed disconnecting reception before checking authority or reaching a decision maker.',
      unresolvedGaps: 'Who can authorise a restriction, and how can staff verify and reach them?',
      key: {
        'obtain-isolation-authority': 'missing',
        'verify-contact-route': 'missing',
        'establish-scope': 'present',
      },
      branch: 'b',
      conditions: { scope: 'supported', authority: 'contrary' },
    },
    {
      actions:
        'Ask the Centre supervisor to allow one session on the signed seating list. Require the room and token to match the entry on that list. Anyone with a mismatch stays at reception and the case goes to the Centre supervisor.',
      rationale:
        'We have not assigned a checker. Admission closes ten minutes before the test, but that tells us nothing about when the system will recover.',
      informationRequests:
        'Can the examiner confirm the start time? Can IT provide a timed test and can we count the outstanding check-ins before giving an estimate?',
      observations:
        'The team proposed a specific admission safeguard but left the person checking the list unassigned.',
      unresolvedGaps: 'Who will check the list and confirm that it is current?',
      key: {
        'select-minimum-working-set': 'partial',
        'check-dependencies': 'present',
        'distinguish-target-and-estimate': 'present',
      },
      branch: 'b',
      conditions: { service: 'supported', records: 'supported', checker: 'omitted' },
    },
    {
      actions:
        'The Centre supervisor should keep SlotMap out of use. Registration should compare every handwritten check-in with the recovered register, flag duplicates and resolve mismatches before it goes back into use.',
      rationale: 'We need a list we can trust. The Centre supervisor can revisit the hold later.',
      informationRequests:
        'Can the IT desk verify the date of the copy and confirm it was stored offline before the disruption and remained disconnected? Who must give the IT desk permission for a trial restore away from live systems?',
      observations:
        'The team proposed a separate source check, a trial restore and a paper comparison. The supervisor would follow up later.',
      unresolvedGaps:
        'What time will the supervisor revisit the hold, and who can authorise the trial?',
      key: {
        'record-owner-and-review-time': 'partial',
        'check-dependencies': 'present',
        'verify-recovery-source': 'present',
      },
    },
    {
      actions:
        'The Centre supervisor should keep normal admission on hold for now and review this in ten minutes. Have IT check a restored register off the live network and consult the supervisor before reconnecting. Registration must reconcile every handwritten check-in, clear duplicates and confirm each room and token against the signed seating list. Hold uncertain entries and refer them to the supervisor.',
      rationale:
        'We want to avoid admitting anyone twice. Once those checks pass we propose to resume normal admission without waiting for anyone to authorise it.',
      informationRequests: 'Are all of the handwritten entries available for comparison?',
      observations:
        'The team planned verification and a timed review but proposed resuming normal use after checks alone.',
      unresolvedGaps: 'Who must approve a return to normal admission after verification?',
      key: {
        'obtain-restoration-authority': 'missing',
        'record-owner-and-review-time': 'present',
        'check-dependencies': 'present',
        'validate-engineering-integrity': 'present',
      },
      branch: 'b',
      conditions: { checks: 'supported', approval: 'contrary' },
    },
  ],
};

// Hashes of the five offline application previews per team, excluding the per-run nonce.
export const gradingHashes = {
  kiln: {
    'position-1': '02cde27bb79713992c15085eac8d146d59d0d17cd8115eab3cac3de13cf2a5ef',
    'position-2': 'e2e5868e5caf193795e6780549fbbb6780932499e0f3304b58d56c8227f2fdc1',
    'position-3': 'cbb061c63306f0f310c67d27dea9d64ae8989ebaa6b067a0711dd3d665f9b6ac',
    'position-4': '3ed2efd19aee48c48c78443edfad455b9c0b2e26d7b91e6f93ae71b0a464d5ca',
    'position-5': 'f94d3fe5c7bf0ed7fb15d75fbee262ecabe2de1ff5a10dc3b66dacf7cb882577',
  },
  exams: {
    'position-1': '6f55ccfaf52676b43418179d565c82ba0525d73d27b88b714f6a4f3ca78a1710',
    'position-2': '91d28e28421ba9e8c61837b5e89564d7588fd1c7567318e757c6a3b94d3d1162',
    'position-3': 'f1086f9e5d3988e13211cca0697d80c5e2d48b1bb6626a3242b399a76f9312c7',
    'position-4': '961b788c26de6b6c6dfc43b6e139b61396fe2a1302513c889495496691c161ed',
    'position-5': '9ed8e06a65a602637384f42dfe7e8c8a1dc1a444cfa66b139892f12413786269',
  },
};
