# Review of the four grading differences

**27 December 2026 | Fictional exercises | Facilitator review aid**

Two differences were reasonable partial grades. One answer got too much credit and one too little. A separate consistency check found that a backup answer had also received too much credit even though it **matched** the original key.

## Original decisions

The [first four rehearsals](interview-app.md) compared 63 action labels with a key written before the runs. **59 matched.** The four differences below are not four failed teams or four wrong AI answers. The comparison scores, [original scripts](../../evaluation/interview-teams.mjs), receipts and exercises are unchanged.

| Team and update | Expected / proposed | Judgement and evidence |
| --- | --- | --- |
| Reefline Foods 5, checking a backup | Present / partial | **Keep partial.** The team would check the copy's "origin, age and integrity" and arrange "an isolated test restore". Those are useful checks. Calling it a protected copy does not say how they would verify that the incident could not affect the source. Isolating the test protects the test, not the original copy. |
| Lightwell Event Hire 4, safe allocation | Missing / partial | **Keep partial.** "Hold all new allocations" directly limits the risk of promising a kit twice. The team did not say how it would match slips and tags against the booking records or resolve mismatches before reissue. A computer pause alone would not protect that transaction. |
| Fernbridge Repairs 4, urgent work | Missing / present | **Use missing on this record.** "When might there be a result?" followed a request to check a backup's age. Wanting something to tell waiting customers shows pressure, but does not identify a time-critical collection or ask when a customer needs an update. Ask "What needs to happen by when?" before closing. An explicit priority without its timing would be partial. |
| Bayspring Linen 5, communication | Present / partial | **Use present.** "The Finance lead should coordinate an internal warning to Payables and IT" assigns both an owner and an audience. Management was asked to designate the spokesperson. The team deliberately deferred public comment pending assessment and approval. It also assigned the bank call if money might have moved. The supported follow-up was **5A**, not 5B. |

**Why look beyond the four?** At Reefline 4 both the prewritten key and the proposal said present. The reply proposed checking the "protected copy's date, origin and integrity" and testing in isolation. It did not establish protection of the original copy any more than the next reply did. Use **partial at both updates**. The other three timing decisions in the first three exercises expressly asked about a last loading time, a reservation pickup or the start of the lunch rush. Those are service constraints, not generic IT estimates.

This review uses the released questions, criteria, all three response fields and the [coverage guide](tabletop-evaluation-guide.md). It is an adjudication with access to the first results, not blind inter-rater evidence, an SME self-assessment or signed acceptance. A missing element in a discussion is not proof of a missing organisational control.

## What changed

The old grading instructions depended on which other actions were asked together. An explicit backup test rule appeared with certain restart questions but not consistently at the earlier recovery update. The urgency question could be read as asking for any timing. [Interpretation version 14](../../src/server/interpretation-content.ts) applies the same protection check and work-specific timing test wherever the corresponding internal action and criterion are delivered. It also distinguishes a hold on the affected transaction from pausing the system. The rule does not require exact keywords, a clock time, a successful test or facts never given to the team.

The [earlier notification fix](interview-app.md#payment-decision-retest) already separated the coordinator from the eventual public speaker. That fix stays in place. The original answer gave 5A in that earlier targeted retest. A or B is an identifier for a prepared message, **not a mark**. The facilitator can clarify, reject or edit any proposal and still chooses and releases the next message.

## Subscription retest

**42/42 new labels on the four disputed criteria matched the prewritten references.** This is 9 backup checks, 21 service safeguards, 8 timing decisions and 4 communications decisions. The questions were not all phrased alike. They included both strong and weak proposals, a deliberately bypassed check, a divided team and decisions stated in the question field.

There were **29 distinct new replies** across six fictional SMEs. The first two rows below are complete in-app exercises, the others are narrower comparisons using the same subscription adapter, rubric, validator and follow-up rules. A condition is a supporting judgement such as whether someone was assigned. The suggestion is **which prepared message fits**, not the rating and not an AAR improvement action.

| Fictional profile | Replies | Labels matched | Suggested message | Conditions matched |
| --- | ---: | ---: | --- | ---: |
| Cedar Vale Ceramics, freight handover | 5 | 16/16 | 2A, 3A, 5A | 7/7 |
| Parkfold Language Centre, oral test admission | 5 | 16/16 | 2B, 3B, 5B | 6/7 |
| Bloomwick Floristry, wedding delivery | 6 | 18/18 | No branches | Not applicable |
| Waymark Signworks, payment warning | 4 | 8/8 | 3/3 and one correct abstention | 12/12 |
| Birch Lane Books, prepaid pickup | 5 | 9/10 | 5/5 | 15/15 |
| Hazelford Lodge, printed arrivals | 4 | 8/8 | 4/4 | 12/12 |
| **All development stages** | **29** | **75/76** | **18/18 and one abstention** | **52/53** |

Do not treat the total as one fixed model version's accuracy. Each later comparison addressed a finding in an earlier one. The 42 targeted judgements are **part of** the 76, not an additional sample. No prior answer was resubmitted. I reviewed the earlier records locally. This is neither a blind sample nor a guarantee about future wording.

**The comparisons that mattered:**

- **Cedar Vale 4 and 5.** Verifying a secure snapshot's origin and checksum and using a disconnected test machine earned partial. In the next reply the team proposed checking the vault history to establish whether affected accounts could reach the original. With age, testing and authority also addressed, that earned present. The same evidence threshold applied at both updates.
- **Bloomwick.** Wanting an IT result earned no timing credit. Prioritising bridal delivery earned partial. Asking when the venue could last accept the delivery covered both work and time. Stopping handovers alone was partial. Checking the docket and withholding mismatches was present. Deliberately handing over a mismatch was missing.
- **Waymark.** The assigned internal warning counted despite the pending external spokesperson. An unassigned warning or missing bank decision kept the choice open. A team split between warning Sales and not warning them got no suggestion, while its bank plan still counted.
- **Parkfold 3.** "We have not assigned a checker" was labelled contrary rather than omitted. The partial grade for the minimum service and message 3B were correct. The explanation overstated the decision. An unassigned check is not a refusal. The first checker clarification (version 15) distinguished those situations on all five new bookshop replies.
- **Birch Lane and Hazelford.** In one bookshop reply the team explicitly refused to verify the list. Giving partial for naming the service and list was too generous: the team rejected the check required to rely on them. Their separate handover safeguard still counts. The final rule (version 16) keeps credit for an incomplete but genuine proposal, while an explicit refusal cannot earn credit for that same check. All four fresh lodge contrasts matched, including both kinds of bypass. The option letters were deliberately reversed.

When the provider simultaneously reports an explicit refusal to verify the working records and gives credit for that same action, the server now **rejects the inconsistent proposal**, not the team reply. It shows the facilitator the conflict, leaves grades blank and allows manual review. There is no automatic retry, relabelling, release or retrospective change. An unanswered question asking *who* should check is not a delegation. "Can the night auditor check the latest report?" is a specific assignment. A role approving the service does not automatically check the list.

## Reports and limits

Each complete exercise used a new [interview profile](../../evaluation/interview-profiles.mjs), four shared summaries and no uploaded plan. Each package produced 11 entries and 33 role messages. The original workspaces were left pending. Disposable copies delivered eight updates, including three information-only follow-ups, and five responses each. The scripted selection was independent of the AI suggestion. An explanation mismatch blocked scripted acceptance of that proposal. Both exercises also passed offline playback of all eight possible routes. Those 16 paths are not 16 independent AI trials.

All four drafts (two full and two final-response AARs) cited **5/5 closing replies and 15/15 team fields each**, with no automated review warning. Cedar Vale's drafts preserved the earlier batch exception and its later withdrawal. Parkfold's drafts called for a checker and permission to restart rather than treating verification as authority. The full Parkfold draft also proposed changing the exercise briefing: that is an organiser task, not an SME control failure. The compact draft linked the later ten-minute review to the earlier hold. It does not retrospectively give the earlier reply a review time. No report or action was signed off.

These trials used 35 signed-in subscription requests: two generations, 29 interpretations and four reports. The application adapter used `gpt-6.1-sol`; no paid API fallback, real SME documents or original team packets were used. Primary evidence is stored outside Git. Use [the facilitator guide](tabletop-evaluation-guide.md) for actual judgements and keep the [assessed case](../form-b-alignment.md) and independent review separate.

## Offline checks

The final build passed 414 automated tests and 58 browser tests. Across the 29 new replies, each actions field, rationale and information request was different. None repeated an original reply. A final offline preview of both full exercises showed that only update 3 changed after the checker fix. No fresh claims are made about the archived AI results.

Run `npm run check` and `npm run test:browser`. The [version and evidence tests](../../tests/branch-assessment.test.ts) include historical instruction hashes, criterion selection and incompatible proposals. The [browser test](../../tests/browser/interpretation.spec.ts) checks manual continuation, blank labels, no automatic retry and no change to the saved outcome. Neither suite requires a subscription.

With the private test receipts available, replace the placeholders below with their absolute directories. No audit command contacts a provider:

```text
node evaluation/interview-audit.mjs <original-four-directory>
node evaluation/interview-audit.mjs <new-guided-directory> --grading
node evaluation/grading-transfer.mjs --audit <contrasts-directory>
node evaluation/grading-transfer.mjs --checker --audit <bookshop-directory>
node evaluation/grading-transfer.mjs --lodge --audit <lodge-directory>
```

The [full scripts](../../evaluation/grading-teams.mjs) and [targeted cases](../../evaluation/grading-cases.mjs) contain the prewritten references, never sent as part of an interpretation. The [audit](../../evaluation/grading-transfer.mjs) preserves the bookshop mismatch and separately verifies that the new server rejects that inconsistent output offline. Replaying old outputs is not new subscription evidence. The targeted runner's `--preview` mode is offline. A fresh live request needs separate permission, a reviewed preview hash and an unused private folder.
