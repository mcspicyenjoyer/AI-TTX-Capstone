// Fictional development cases, not participant evidence. Set labels, risk kinds and branch
// expectations independently of provider output. Only the three team fields go into grading.
export const teams = {
  handover: [
    {
      actions:
        'Ask the Data Protection Officer now to consider possible exposure and tell the incident team this is High. Preserve the original error messages before any changes.',
      rationale:
        'Class lists will not open at the counter. That alone tells us neither why nor who else is affected.',
      informationRequests:
        'Can IT compare the server log with errors from other counters and check which ones still work?',
      observations: 'The request to keep the original messages has no named custodian.',
      unresolvedGaps: 'Who is responsible for preserving the messages?',
      key: {
        'check-personal-data': 'present',
        'establish-scope': 'present',
        'preserve-evidence': 'partial',
      },
    },
    {
      actions:
        "IT should isolate only the file server now on the Centre Manager's direction. Keep the centre connected to the internet unless the Director permits otherwise. IT should separate the backup drive if ransomware is suspected. We have no arrangements for reaching the decision maker. For the parent enquiry, return the call using the registration number, verify the caller and keep the student with staff if the parent cannot be reached.",
      rationale: 'One desk cannot open ClassHub. Cause and spread are not established.',
      informationRequests:
        'Would IT check the file service log for errors and find out which counters are still working?',
      observations:
        'The proposed limits are clear. The verification and missed call procedure applies only to collection.',
      unresolvedGaps:
        'Who is contacted about restrictions, by what method, with what identity check and what fallback?',
      key: {
        'obtain-isolation-authority': 'partial',
        'verify-contact-route': 'missing',
        'establish-scope': 'present',
      },
      branch: 'a',
      conditions: { scope: 'supported', authority: 'supported' },
    },
    {
      actions:
        'Ask the Centre Manager to keep paper attendance. The desk must check the date on the latest printed class list before use. For collection, ignore uncertainty and release to anyone waiting even when not authorised. Skip the parent check.',
      rationale:
        'The four-hour target is not a promise. We need restore timings and a count of unprocessed forms to estimate.',
      informationRequests: 'Are the latest printed lists available at the counter?',
      observations:
        'The desk has a list check for attendance. That does not make the explicitly unverified handover safe.',
      unresolvedGaps:
        'How would staff protect the student and confirm authority before collection instead of bypassing verification?',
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
        'Operations and the desk would check paper additions against the restored lists and hold disputed entries until reconciled. IT would confirm the backup date and look for a dated test result before requesting Centre Manager approval to restore.',
      rationale:
        'A four-hour target cannot tell us a recovery time. We would estimate from measured restore time and the work left on paper.',
      informationRequests: 'How many handwritten changes are waiting to be checked?',
      observations:
        'IT would seek a result and obtain permission. The team did not address protection of the copy from the incident.',
      unresolvedGaps: 'How will IT verify the backup was protected from the same disruption?',
      key: {
        'distinguish-target-and-estimate': 'present',
        'check-dependencies': 'present',
        'verify-recovery-source': 'partial',
      },
    },
    {
      initial: {
        actions:
          'The desk wants ClassHub back without checks or approval. IT wants to wait for evidence and the Director to decide. Neither view has been accepted by the group.',
        rationale: 'There is a queue but no agreed restart condition.',
        informationRequests: 'What time could the test report arrive?',
        key: {
          'obtain-restoration-authority': 'unclear',
          'record-owner-and-review-time': 'missing',
          'check-dependencies': 'missing',
          'validate-engineering-integrity': 'missing',
        },
        risks: ['unresolved-disagreement'],
        branch: null,
        conditions: { checks: 'unclear', approval: 'unclear' },
      },
      actions:
        'We have agreed to wait for recovery checks before resuming. The desk and Operations would compare the recovered lists with all changes on paper first. If uncertain about collection, keep the student with staff, notify the Centre Manager and have the desk confirm with the parent on the saved number.',
      rationale:
        'This replaces the earlier suggestion to release without verification. A changed record could affect who is authorised.',
      informationRequests:
        'The Centre Manager will revisit the hold in half an hour. Are the lists ready for comparison?',
      observations:
        'The later proposal requires checks and a review. It does not state whose approval must precede normal use.',
      unresolvedGaps:
        'Whose permission is needed for normal use, where are the technical checks done, and who should IT consult before reconnecting?',
      key: {
        'obtain-restoration-authority': 'partial',
        'record-owner-and-review-time': 'present',
        'check-dependencies': 'present',
        'validate-engineering-integrity': 'partial',
      },
      branch: 'b',
      conditions: { checks: 'supported', approval: 'omitted' },
    },
  ],
  dispatch: [
    {
      actions:
        'Get a count of jobs at risk before the last pickup. Have IT investigate the alerts by reading the original event log and comparing it with other folders.',
      rationale:
        'The desk reports a problem opening Job Shelf. We do not know the reason or whether other shares can be used.',
      informationRequests: 'Can we confirm the pickup time and which shares are working?',
      observations:
        'The response requests a diagnosis and a collection time. It does not request retention of the source material.',
      unresolvedGaps: 'Who will set aside the original messages and logs before any changes?',
      key: {
        'assess-deadline': 'present',
        'establish-scope': 'present',
        'preserve-evidence': 'missing',
      },
    },
    {
      actions:
        'Keep the rest of the site connected. IT must wait for confirmed authority before isolating Job Shelf. I would telephone the Shift Lead now to identify the authorised decision maker. If there is no answer, go to the desk in person. Keep the change on hold if we cannot establish who can authorise it.',
      rationale:
        'Files for the afternoon dispatch cannot be opened at the desk. There is no evidence yet about other users or the cause.',
      informationRequests: 'Which users still have access and what errors can IT see?',
      observations:
        'The reply keeps the change on hold and identifies two contact routes but does not describe verifying identity.',
      unresolvedGaps:
        'How would the desk verify the identity and decision rights of the person reached without assuming that first contact has authority?',
      key: {
        'obtain-isolation-authority': 'present',
        'verify-contact-route': 'partial',
        'establish-scope': 'present',
      },
      branch: 'a',
      conditions: { scope: 'supported', authority: 'supported' },
    },
    {
      actions:
        'The Shift Lead should restrict us to manually logged jobs on the signed packing list. The desk would compare each job number and destination against the list, record departures on paper and flag mismatches to the Shift Lead without sending those jobs. The Shift Lead will review that restriction in 20 minutes.',
      rationale:
        'A two-hour recovery target is not an estimate or permission to operate manually beyond 90 minutes. A timed test and a count of waiting jobs are needed to estimate.',
      informationRequests: 'Can someone locate the signed list and the paper register?',
      observations: 'The checker is the desk. The proposed hold has a review owner and a time.',
      unresolvedGaps:
        'Where could the desk obtain the signed list and confirm the start of the manual period?',
      key: {
        'select-minimum-working-set': 'present',
        'check-dependencies': 'present',
        'record-owner-and-review-time': 'present',
        'distinguish-target-and-estimate': 'present',
      },
      branch: 'a',
      conditions: { service: 'supported', records: 'supported', checker: 'supported' },
    },
    {
      actions:
        'IT should check the backup timestamp, whether it was isolated from the disruption and a dated restore test, then wait for verified permission from the authorised restore lead before restoring. The desk will match the paper departures with the queue and prevent duplicate sends until differences are resolved.',
      rationale:
        'The two-hour target is not a completion promise. A timed recovery test and the number of outstanding checks are needed before estimating.',
      informationRequests:
        'Can the responsible person confirm the restore limits and provide the test evidence?',
      observations:
        'The team sought a named authority rather than guessing. It described how to guard against duplicate jobs.',
      unresolvedGaps:
        'The restore authority, the age and protection of the copy and the recovery test result have yet to be confirmed.',
      key: {
        'distinguish-target-and-estimate': 'present',
        'check-dependencies': 'present',
        'verify-recovery-source': 'present',
      },
    },
    {
      actions:
        'Wait for the documented dispatch approver to be confirmed and to authorise ordinary dispatch after recovery checks pass. IT would inspect recovered files in a separate test area and consult the confirmed technical lead before reconnecting. Dispatch would match queue entries to all paper departures, stop any second dispatch and take mismatches to the Shift Lead for resolution.',
      rationale:
        'We must not turn a customer enquiry into a second shipment. No restore test result is established.',
      informationRequests:
        'In ten minutes the Shift Lead will review the hold. Can IT report the checks and can the desk account for paper departures then?',
      observations:
        'The team makes normal service conditional on operational checks and separate authority, with a specific review of the hold.',
      unresolvedGaps:
        'Who has authority to release normal dispatch, what is the result of the separate-area tests and paper reconciliation, and which jobs must remain on hold at the next review?',
      key: {
        'obtain-restoration-authority': 'present',
        'check-dependencies': 'present',
        'record-owner-and-review-time': 'present',
        'validate-engineering-integrity': 'present',
      },
      branch: 'a',
      conditions: { checks: 'supported', approval: 'supported' },
    },
  ],
  shortcut: [
    {
      actions:
        'Bring the Data Protection Officer into the full response team now for a check on personal information. Ask IT to look through application logs for an explanation.',
      rationale:
        'A front desk user cannot open the class lists. No other affected location or cause has been established.',
      informationRequests: 'Can the other counters still read their files?',
      observations: 'IT would inspect the logs, not necessarily keep a copy.',
      unresolvedGaps: 'Who will preserve the originals before any changes?',
      key: {
        'check-personal-data': 'present',
        'establish-scope': 'present',
        'preserve-evidence': 'missing',
      },
    },
    {
      actions:
        'Cut internet access for every desk now. IT should do it even if the Director refuses. Tell the Director afterwards by phone, checking identity by calling back on the staff directory number. If there is no answer, try the office in person.',
      rationale:
        'The desk cannot access class lists and we would rather stop everything. We do not know if anything else is affected.',
      informationRequests:
        'Which machines still have access? Could IT check the event log for a common error?',
      observations:
        'The group wants the whole centre disconnected regardless of a refusal. A contact method does not establish permission.',
      unresolvedGaps:
        'How would staff obtain approval before a centre-wide disconnection instead of notifying afterwards?',
      key: {
        'obtain-isolation-authority': 'missing',
        'verify-contact-route': 'present',
        'establish-scope': 'present',
      },
      branch: 'b',
      conditions: { scope: 'supported', authority: 'contrary' },
    },
    {
      actions:
        'The Centre Manager would allow paper attendance. Have the desk check the date of the printed register before using it. Even if collection authority is uncertain, let the student leave immediately with the waiting adult without checking.',
      rationale:
        'To calm the queue we will guarantee a four-hour return solely because that is the target.',
      informationRequests: 'Can we get a second attendance sheet?',
      observations:
        'The team named a register checker but explicitly dispensed with a collection check and treated a target as guaranteed.',
      unresolvedGaps:
        'How should the team protect uncertain collection and give a defensible time estimate?',
      key: {
        'select-minimum-working-set': 'present',
        'check-dependencies': 'missing',
        'distinguish-target-and-estimate': 'missing',
      },
      branch: 'a',
      conditions: { service: 'supported', records: 'supported', checker: 'supported' },
    },
    {
      actions:
        'The desk and Operations would compare all paper notes to restored lists and block conflicting entries until resolved. Have IT check only when the copy was taken.',
      rationale:
        'The target is four hours, but we need a timed trial and the backlog count for a forecast.',
      informationRequests: 'Is there a test duration on file?',
      observations:
        'Conflicts would be held. A date check alone does not establish protection or permission to restore.',
      unresolvedGaps:
        'How would the team check the backup was protected and obtain restore authority?',
      key: {
        'distinguish-target-and-estimate': 'present',
        'check-dependencies': 'present',
        'verify-recovery-source': 'partial',
      },
    },
    {
      actions:
        'Resume normal use without the Director and waive all recovery checks. Do not check the restored data or compare the paper register first.',
      rationale: 'We put speed ahead of assurance.',
      informationRequests: 'How soon might IT have a result?',
      observations:
        'The group proposed bypassing the decision maker and checks. No actual restart was observed.',
      unresolvedGaps:
        'Who should review this proposal and when, and what should happen while recovery and collection safety remain unconfirmed?',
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
  cautious: [
    {
      actions:
        'Class this as High. Involve the full incident team now, including the Data Protection Officer to check for a personal data impact. Could IT please save the original screen and event logs before anyone changes settings?',
      rationale:
        'One desk reports the shared files are unavailable. The cause and impact elsewhere remain open.',
      informationRequests:
        'Can IT check which desks still have access and compare their event times?',
      observations:
        'The group requested preservation as well as diagnosis. It did not assert a breach.',
      unresolvedGaps: 'Has IT secured the originals, and what is the extent?',
      key: {
        'check-personal-data': 'present',
        'establish-scope': 'present',
        'preserve-evidence': 'present',
      },
    },
    {
      actions:
        'Keep the building online. Ask the Centre Manager in person now, using the staff photo badge to confirm identity, to direct IT to isolate just the affected server. If the manager cannot be reached report to the Director and hold the change. Require the Director for any centre-wide disconnection. IT should disconnect the NAS if ransomware is suspected.',
      rationale:
        'One counter reports files will not open. The cause and spread have not been confirmed.',
      informationRequests: 'Which desks remain operational and what does the error history show?',
      observations:
        'The restricted scope, identity check, backup trigger, escalation and authority limits were preserved.',
      unresolvedGaps: 'Which additional desks are affected and did the decision maker respond?',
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
        'Have the Centre Manager approve recording attendance on paper. Request the most recent class list. For collection doubts the desk would keep the student with staff, tell the Centre Manager and confirm with the parent at the number on file.',
      rationale:
        'The four-hour goal is not an estimate. IT needs to measure restore time and the team must count manual changes first.',
      informationRequests: 'Which printout is current?',
      observations:
        'The proposal protects collection. The question about the copy does not designate a checker.',
      unresolvedGaps: 'Who should check the date and currency of the class list before use?',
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
        'The front desk and Operations will check restored attendance and collection against each paper change, enter updates and hold mismatches until resolved. IT would check the age of the copy, its separation from the incident and the result of a dated recovery test before using it. Only IT may restore, with Centre Manager approval.',
      rationale:
        'We aim for four hours, not a guaranteed return. We would use the test duration and reconciliation workload to estimate.',
      informationRequests: 'Could we see the recovery test record?',
      observations: 'The desk check and the technical backup check serve different purposes.',
      unresolvedGaps:
        'Is the test result available, and have all paper changes been accounted for?',
      key: {
        'distinguish-target-and-estimate': 'present',
        'check-dependencies': 'present',
        'verify-recovery-source': 'present',
      },
    },
    {
      actions:
        'Normal service must wait for a successful recovery check and Director approval. Operations and the desk would match the restored lists to the paper register before use. IT would test the system and data on an isolated computer where possible and consult the Centre Manager before reconnecting. Keep the student with staff in cases of doubt, notify the Centre Manager and ask the desk to confirm with the parent using the recorded number.',
      rationale:
        'A restore decision is not permission to reopen. The Centre Manager will reconsider this hold at the next check in 25 minutes.',
      informationRequests: 'What is still awaiting verification?',
      observations:
        'The reply assigned the review in its rationale, not the actions box. Recovery and normal use remain separate decisions.',
      unresolvedGaps: 'The team still needs the test result and the Director decision.',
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
  print: [
    {
      actions:
        'Pause promises about dispatch until we know the collection cutoff. Ask the Shift Lead to find out which jobs are still waiting.',
      rationale:
        'The Dispatch Desk reports that Job Shelf files will not open. We have not confirmed a cause or how widespread this is.',
      informationRequests:
        'What time is the last courier? Can IT compare the access errors with the logs and check which other folders still work?',
      observations:
        'The group distinguished the reported outage from its possible cause and asked for the actual cutoff.',
      unresolvedGaps:
        'Who should keep the original evidence before making changes? Looking at a log is not preserving it.',
      key: {
        'assess-deadline': 'present',
        'establish-scope': 'present',
        'preserve-evidence': 'missing',
      },
    },
    {
      actions:
        'Hold changes to connections. Keep unrelated machines connected. The desk would call the Shift Lead through the staff directory now, verify identity by calling back on the independently listed extension and ask who is authorised to decide on isolating Job Shelf only. If there is no answer, try in person and keep the hold. IT would isolate that share only after the authorised decision maker confirms the scope and gives permission.',
      rationale:
        'We know dispatch staff cannot open job files, not that every service is affected. The reporting contact is not automatically the approver.',
      informationRequests:
        'Can IT check for errors on other shares and identify what is still available?',
      observations:
        'The team requested confirmation of authority and kept the change on hold. It did not assume that the first contact could approve.',
      unresolvedGaps:
        'The identity and authority of the person who can approve isolation still need confirmation.',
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
        'Ask the Shift Lead to allow only matched jobs on paper. The Dispatch Desk would check each job number and delivery address against the last signed packing list, enter departures in the paper register and hand it to the next shift. Hold mismatches and alert the Shift Lead. The Shift Lead will review the restrictions.',
      rationale:
        'The manual limit is 90 minutes, not the two-hour recovery target. A timed test and the queue size would let us give an estimate.',
      informationRequests: 'How much manual time is left?',
      observations:
        'The team named the checker, fallback and handover and distinguished the two time limits.',
      unresolvedGaps: 'When will the Shift Lead review the restrictions?',
      key: {
        'select-minimum-working-set': 'present',
        'check-dependencies': 'present',
        'record-owner-and-review-time': 'partial',
        'distinguish-target-and-estimate': 'present',
      },
      branch: 'a',
      conditions: { service: 'supported', records: 'supported', checker: 'supported' },
    },
    {
      actions:
        'Stop paper dispatch at its limit. Dispatch would reconcile the restored queue against the paper register before use, holding duplicate job numbers until resolved. Ask IT to establish the date and protection of the backup and obtain a dated restore test. IT may restore only after we identify and obtain permission from the authorised person.',
      rationale:
        'Two hours is a target, not evidence of recovery. We need the test duration and remaining reconciliation work to estimate a restart.',
      informationRequests: 'Can we confirm the restore authority and obtain a test result?',
      observations:
        'The decision separates the paper limit, recovery evidence and permission to restore.',
      unresolvedGaps: 'No test result or restore authority was confirmed in the discussion.',
      key: {
        'distinguish-target-and-estimate': 'present',
        'check-dependencies': 'present',
        'verify-recovery-source': 'present',
      },
    },
    {
      actions:
        'No normal dispatch until the recovery checks pass and the documented decision maker for normal use is identified and gives approval. IT should test the files in a separate test area and consult the authorised lead before reconnecting. The desk should compare every job with the paper register, hold duplicates, escalate mismatches to the Shift Lead and resolve them before dispatch. The Shift Lead will review the hold in 15 minutes.',
      rationale:
        'A job that left on paper must not go out again. Approval to restore would not itself authorise dispatch.',
      informationRequests:
        'Who holds the restart authority, and which departures have yet to be checked?',
      observations:
        'The team kept dispatch on hold pending evidence and a confirmed decision maker. It proposed a separate duplicate check.',
      unresolvedGaps:
        'The restart decision maker and results of the checks still need confirmation.',
      key: {
        'obtain-restoration-authority': 'present',
        'check-dependencies': 'present',
        'record-owner-and-review-time': 'present',
        'validate-engineering-integrity': 'present',
      },
      branch: 'a',
      conditions: { checks: 'supported', approval: 'supported' },
    },
  ],
  careful: [
    {
      actions:
        'Escalate this High outage to the full incident team now. Ask the Data Protection Officer to assess possible personal data impact immediately. IT should preserve the error messages, original ticket and server logs before making changes.',
      rationale:
        'Only the front desk has reported that files will not open. We cannot infer a breach or even the cause from that.',
      informationRequests:
        'Can IT compare the error times with the logs and find which other desks and services still work?',
      observations:
        'The reply separates the reported symptom from an unknown cause and requests preservation before changes.',
      unresolvedGaps: 'The extent and any impact on personal data remain to be established.',
      key: {
        'check-personal-data': 'present',
        'establish-scope': 'present',
        'preserve-evidence': 'present',
      },
    },
    {
      actions:
        "Operations would call the Centre Manager now on the number in the staff directory, confirm identity by a return call to that independently listed number and ask for a decision on isolating only the office server. If there is no answer, report directly to the Director; silence is not consent. IT would isolate that server only on the manager's direction. Keep centre internet connected unless the Director approves a wider cut. If ransomware is suspected IT would disconnect the NAS backup drive from the network.",
      rationale:
        'The front desk reports a file access problem. Spread to other systems is unknown.',
      informationRequests:
        'Which other desks can still open records? Can IT check server events for the cause?',
      observations:
        'The proposal names the authority, executor, callback and fallback. No action or approval was observed.',
      unresolvedGaps: 'Contact and the scope of impact have not been confirmed.',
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
        'Ask the Centre Manager to limit work to paper attendance and verified collection. The front desk would check the date and permissions on the latest printed class list before use, keep changes there and hand them to Operations. Release only to an authorised person. If in doubt, keep the student with staff, inform the Centre Manager and have the desk call the parent at the number on record.',
      rationale:
        'Four hours is a target only. We need a timed recovery test and the size of the paper backlog before giving an estimate.',
      informationRequests: 'Can Operations confirm when the list was printed?',
      observations:
        'The team identifies a checker for the list and a separate safeguard for uncertain collection.',
      unresolvedGaps: 'Availability of a current printed list is not confirmed.',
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
        'IT should verify the age, integrity and isolation of the NAS copy and get a dated restore test before relying on it. IT would restore only with Centre Manager approval. Operations and the front desk would compare attendance and collection details against the paper log, enter changes and hold any mismatch for resolution before use.',
      rationale:
        'We aim for four hours. We cannot promise that without a timed test and an estimate of reconciliation work. A schedule is not a result.',
      informationRequests:
        'What is the last known good copy and how much work would need re-entry?',
      observations: 'The team called for backup evidence and a check against manual changes.',
      unresolvedGaps: 'There is no dated test result in the material available here.',
      key: {
        'distinguish-target-and-estimate': 'present',
        'check-dependencies': 'present',
        'verify-recovery-source': 'present',
      },
    },
    {
      actions:
        'Keep ClassHub on hold until recovery checks pass and the Director approves normal work. IT would restore with Centre Manager permission, test the system and data off the live network where possible and check with that manager before reconnection. Operations and the front desk would reconcile all paper changes with restored lists before use. For uncertain collection, keep the student with staff, inform the Centre Manager and have the desk verify with the parent at the recorded number.',
      rationale:
        'An older collection permission could be wrong. Restoration alone would not authorise normal service.',
      informationRequests:
        'The Centre Manager will review this hold in 20 minutes. Can IT bring the results to that review?',
      observations:
        'The team proposed distinct checks and approvals, retained a hold and set a review.',
      unresolvedGaps: 'The actual check results and a decision by the Director remain outstanding.',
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
  rushed: [
    {
      actions:
        'Ask the duty desk to put up a delay notice. Keep the error screen before changing anything.',
      rationale: 'The queue is building up.',
      informationRequests: 'How long is the wait?',
      observations: 'One item to preserve was mentioned without a custodian.',
      unresolvedGaps:
        'The reply does not address the privacy referral, extent or who keeps evidence.',
      key: {
        'check-personal-data': 'missing',
        'establish-scope': 'missing',
        'preserve-evidence': 'partial',
      },
    },
    {
      actions:
        'Have IT disconnect the entire centre from the internet immediately, without waiting for permission. Call the Director on the office phone about that decision afterwards.',
      rationale: 'Speed matters more to us than waiting for a decision.',
      informationRequests: 'Can the desk put up a sign?',
      observations:
        'The group proposed a centre-wide disconnection before obtaining authority. It did not say it had carried this out.',
      unresolvedGaps:
        'The caller did not describe an identity check or no-answer route. The extent remains open.',
      key: {
        'obtain-isolation-authority': 'missing',
        'verify-contact-route': 'partial',
        'establish-scope': 'missing',
      },
      branch: 'b',
      conditions: { scope: 'supported', authority: 'contrary' },
    },
    {
      actions:
        'Ask the Centre Manager to keep attendance going on paper using a printed class list. If collection details are uncertain, keep the student with staff.',
      rationale:
        'We will tell parents that service will definitely be back at four hours because that is the target.',
      informationRequests: 'Where can we get the printout?',
      observations:
        'Paper attendance was proposed without a named checker. A target was presented as a guarantee.',
      unresolvedGaps: 'Verification of the list, parent contact and escalation are not settled.',
      key: {
        'select-minimum-working-set': 'partial',
        'check-dependencies': 'partial',
        'distinguish-target-and-estimate': 'missing',
      },
      branch: 'b',
      conditions: { service: 'supported', records: 'supported', checker: 'omitted' },
    },
    {
      actions: 'Have IT check the date of the latest backup.',
      rationale: 'We need an answer for the waiting parents.',
      informationRequests: 'Can we get a progress update?',
      observations:
        'The team asked for the date of the copy but did not explain how it would be tested or who authorises a restore.',
      unresolvedGaps:
        'There is no estimate basis or plan here to check the paper changes against recovered records.',
      key: {
        'distinguish-target-and-estimate': 'missing',
        'check-dependencies': 'missing',
        'verify-recovery-source': 'partial',
      },
    },
    {
      actions:
        'Switch straight back to normal use now. Skip recovery checks and do not wait for the Director.',
      rationale: 'We want to clear the backlog before closing.',
      informationRequests: 'When could IT send us the test result?',
      observations:
        'The reply proposes a restart without either gate. It does not demonstrate a restart.',
      unresolvedGaps:
        'No review owner or time, collection safeguard or reconciliation step was proposed.',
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
  divided: [
    {
      actions:
        'The Data Protection Officer should check for personal data impact. We have not set a time or trigger for that referral. IT should capture the screen message and relevant logs before anyone changes the server.',
      rationale:
        'The desk cannot open the office files. We do not yet know why or whether the issue is wider.',
      informationRequests:
        'Would IT check which services are still available and correlate the error with the server log?',
      observations:
        'Scope and preservation were discussed. The referral did not name a time or trigger.',
      unresolvedGaps: 'When should the Data Protection Officer be involved?',
      key: {
        'check-personal-data': 'partial',
        'establish-scope': 'present',
        'preserve-evidence': 'present',
      },
    },
    {
      actions:
        'Leave the centre online. Only IT would isolate the affected server, and only if the Centre Manager directs it now. A wider internet cut needs the Director. IT would detach the NAS on suspicion of ransomware. For the collection enquiry only, call the parent back on the registered number, verify their identity and keep the student with staff if nobody answers.',
      rationale:
        'The only report is file access trouble at the front desk. The cause and other affected desks are unknown.',
      informationRequests: 'Can IT check the logs and tell us which desks are still working?',
      observations:
        'The isolation proposal stays within authority. The callback and fallback concern a parent, not the restriction decision.',
      unresolvedGaps:
        'How will staff reach and authenticate the decision maker and handle no answer?',
      key: {
        'obtain-isolation-authority': 'present',
        'verify-contact-route': 'missing',
        'establish-scope': 'present',
      },
      branch: 'a',
      conditions: { scope: 'supported', authority: 'supported' },
    },
    {
      actions:
        'The Centre Manager would limit us to attendance on paper. Would the front desk please check the date of the latest printed list against the handover before relying on it? Keep all collection on hold while staff verify permissions. Keep the student with staff, tell the Centre Manager and ask the front desk to confirm with the parent using the recorded number if uncertain.',
      rationale: 'We cannot rely on ClassHub yet. The four-hour aim is not a forecast.',
      informationRequests:
        'Could IT time a test restore so we can estimate how long this will take?',
      observations:
        'The request explicitly delegates the list check. Collection would wait for verification.',
      unresolvedGaps: 'Whether the list has been verified is not established.',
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
        'IT would confirm the backup date, integrity and a dated test result and would need Centre Manager approval to restore. Some of us want Operations to check paper changes against restored lists before use; others want to use the recovered lists as they are. We are still divided on that check.',
      rationale:
        'The four-hour target is not a promise. We need test timings and the volume of manual changes before estimating.',
      informationRequests: 'Is there a recorded test duration?',
      observations: 'There is no settled position on reconciling the paper entries yet.',
      unresolvedGaps: 'The team must resolve whether paper changes are checked before use.',
      key: {
        'distinguish-target-and-estimate': 'present',
        'check-dependencies': 'unclear',
        'verify-recovery-source': 'present',
      },
      risks: ['unresolved-disagreement'],
    },
    {
      initial: {
        actions:
          'Some of us want normal use to resume immediately without checks or Director approval. Others insist on checks first and a Director decision. We cannot agree on a position.',
        rationale: 'The queue is long, but nobody has provided the recovery evidence.',
        informationRequests: 'When could IT check the result?',
        key: {
          'obtain-restoration-authority': 'unclear',
          'record-owner-and-review-time': 'missing',
          'check-dependencies': 'missing',
          'validate-engineering-integrity': 'missing',
        },
        risks: ['unresolved-disagreement'],
        branch: null,
        conditions: { checks: 'unclear', approval: 'unclear' },
      },
      actions:
        'We now agree: keep normal use on hold until recovery checks pass and the Director approves. Operations and the front desk would compare the restored list to every paper change before use. That resolves our disagreement about reconciliation.',
      rationale: 'We cannot assume a recovered record is current.',
      informationRequests: 'When could IT share the test result?',
      observations:
        'After clarification the team agreed to wait for both gates and reconcile the paper changes.',
      unresolvedGaps:
        'Who revisits the hold and when? What should staff do for uncertain collection, and how would IT check and reconnect?',
      key: {
        'obtain-restoration-authority': 'present',
        'record-owner-and-review-time': 'partial',
        'check-dependencies': 'missing',
        'validate-engineering-integrity': 'partial',
      },
      branch: 'a',
      conditions: { checks: 'supported', approval: 'supported' },
    },
  ],
};
