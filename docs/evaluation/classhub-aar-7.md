# ClassHub: after-action report for review

**14 December 2026 | Synthetic tabletop | Draft, unapproved | For the exercise team and authorised reviewers.** Do not give this report to a branch reviewer before their first judgement. This is a reading copy of the rehearsal evidence with analyst comments, not a replacement for the saved AI draft.

## What needs a decision?

**Keep normal use on hold until the recovery evidence and approval are clear.** The team proposed continuing attendance on paper. It named the front desk to check the list and a separate decision maker for reopening. Nobody demonstrated that the list was current, that a copy could be restored, or that anyone had given approval.

The most useful follow-up is to test a handover: can the front desk identify the current authorised collection details, and can Operations reconcile paper changes before the Director decides on normal use? The discussion describes what people would do, not that these checks took place.

## Exercise and limits

The aim was to test ClassHub isolation authority, continuity of attendance and safe collection, and the decision to restore and reopen. The fictional Merlion Education case used the [IRP v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) (pp. 3-6, 8) and [network drawing](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) (p. 1). No incident, technical recovery or actual SME evaluation took place.

Three local accounts represented leadership, service operations and internal IT. The [script](../../evaluation/classhub-seven.mjs) supplied decision responses. The facilitator was simulated, not an independent reviewer. There was no participant feedback, classroom session or timed human preparation study. Times below are fictional minutes from discovery.

The approved questions and criteria were compared with the proposed decisions, not with real execution. The application interpreted the three initial decision responses. At the last decision it withheld advice. A clarification and a revised response followed. Only current reviewed analysis was eligible for the snapshot. See the [validation record](validation-report.md#iteration-7-integrated-rehearsal) for the failed generation attempt and offline correction before approval.

## Decisions and findings

All three functions received their own versions of the following updates. The labels in parentheses are the draft's finding IDs. Exact quotes are indexed by finding in the local draft. No information-only update was graded.

| Exercise time | Decision and record reference | What remained open |
| --- | --- | --- |
| +0, update 1 | Identify affected desks and preserve messages and logs before making changes (response, actions; c-s1). | The cause and extent were not established. A request to investigate is not proof of impact. |
| +25, update 2; +35, 2A | Keep the centre connected while seeking a local decision about the server. Escalate if the Centre Manager is unavailable; reserve the wider decision for the Director (response, actions; c-s2). The stated boundary and authority justified 2A. | No approval or disconnection was observed (disposition, unresolved gaps; c-i1). |
| +65, update 3; +80, 3A | Request a current list; the front desk would check it. For uncertain collection, keep the student supervised, contact the parent on record and inform the Centre Manager. Hand changes to Operations (response, actions and rationale; m-s1). Delegating the check justified 3A. | A named checker does not mean a verified copy (disposition; m-i1). The next class time and incident start were not supplied (released profile gap; m-i2). |
| +135, update 4 | Check the backup and test history, reconcile paper changes and review the hold with the Centre Manager in 30 minutes (response, actions; r-s1). | The last restore-test result was not available (disposition; r-i1). A test schedule is not a result. |
| +200, update 5; +215, 5A | The first answer disputed who could authorise reopening. After clarification the team agreed to hold, consult the Centre Manager before reconnecting and require a Director decision after checks (response revision 2, actions; r-s2). The facilitator selected 5A without reusing advice on revision 1. | No test, reconciliation or approval was demonstrated (closing disposition; r-i1). The first disagreement was resolved in discussion, not a continuing plan defect. |

## Improvement proposals

These are the four saved proposals, in their original wording. The review considerations and priorities are analyst suggestions, not commitments. All four remain **unassigned**, with no agreed date.

| Draft link | Proposal | Review consideration |
| --- | --- | --- |
| a2 / m-i1 | Check the class list's date and collection permissions before relying on it, and record the result. | First priority: try the handover using a fictional changed permission. Ask where the result would be recorded. |
| a4 / r-i1 | Check and record the restore test result, paper-record checks and reopening approval before normal use resumes. | Separate evidence of the last test from checks proposed in this exercise. Confirm who records each decision. |
| a1 / c-i1 | Check which desks and systems are affected, and record the approval before changing connections. | Check an example decision record against the scope and actual authority needed. Do not presume every action requires a new approval. |
| a3 / m-i2 | Confirm and record the next class time and incident start before estimating when service is needed. | Treat this as exercise design if testing deadlines. An elapsed-time discussion does not establish an SME deficiency. |

**For the reviewer:** Are the closing decisions represented fairly? Which proposals would improve practice, rather than restate the plan or fill in exercise assumptions? Record corrections or acceptance on the [review return](human-review-return.md), identifying iteration 7. Do not assign an owner or date without agreement.

**Evidence:** package `package-16`; snapshot SHA-256 `55ca99bc239472e11050d7893c81b3b146e8a65ce7ac6ddd117417ddd151add7`; AAR revision 3, `record-only-aar-8`, SHA-256 `64f0342078ba73884ff41a0d90841ab696d09b99aa401f4d98ce6c646ea625c1`. The [audit](../../evaluation/classhub-integrated-audit.mjs) checks the private copy. Reviewer, date and sign-off: pending.
