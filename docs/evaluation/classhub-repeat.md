# Does the rubric and report workflow hold up on repeat runs?

**27 December 2026 | FB-09 to FB-11 | Evaluator copy.** Do not share this page or the script with participants or independent reviewers before both judgement passes. The cases are fictional.

**The revised full reports cited all five closing replies in all three retests.** The original reports cited four. A separate grading check corrected the unwarranted partial credit and retained it for concrete but incomplete proposals. These are specific corrections, not a promise that every future judgement will be right. The [facilitator review](classhub-facilitator-review.md#revised-full-reports) recommends two edits and one working draft.

Use the [facilitator rubric](tabletop-evaluation-guide.md) for discussion, the [output rubric](merlion-review-worksheet.md#output-rubric) for the software and the [AAR template](aar-template.md) for the organisation's review. None is the [academic assessment](../handover/circular-f2.md).

## Closing replies and partial credit

This comparison held the replies constant. The [next series](varied-teams.md) changed every team reply, used a corrected update 2 and included one exercise prepared without a file. Keep the two sets of counts separate.

**Why 4/5?** All five replies were saved. The [old full-record instructions](../../src/server/aar-content.ts) grouped selected evidence by objective, with room for up to four strengths and four improvement findings per objective. They explained how to find the final version but did not require a citation from each reply. Updates 4 and 5 shared an objective. All three drafts cited the later decision and a released note at 4 about a missing test result. A note about the backup is not the team's earlier disagreement about checking paper changes. One draft also cited the facilitator at 4. None cited the team's reply there.

This happened every time **on this repeated script**, not on every exercise. All four separate records checked read-only (14 and 15 December and [two 26 December rehearsals](classhub-facilitator-review.md#three-borderline-judgements)) already had 5/5 direct replies. Three of those four used version 9. There was no four-reply storage limit.

**Paired subscription retest.** Only the report instructions changed. Each new request used the identical snapshot from its corresponding trial, checked before comparison. No new exercise, extra response or change to the earlier drafts. The [offline comparison](../../evaluation/classhub-repeat-replay.mjs) checks the raw provider output **before** any additional context.

| Same saved record | Original v9: direct replies | Revised v10: direct replies | Entire team fields quoted | Findings / citations / proposals | Extra context needed |
| --- | --- | --- | --- | --- | --- |
| 1 | 4/5 | 5/5 | 15/15 | 10 / 20 / 5 | None |
| 2 | 4/5 | 5/5 | 15/15 | 10 / 20 / 5 | None |
| 3 | 4/5 | 5/5 | 15/15 | 10 / 20 / 5 | None |

Version 10 gives the model an ordered index of closing replies and asks for each complete decision, with material reasons and requests. All three drafts quoted the fourth decision **before** the fifth in one finding. The team first disagreed on whether to check changes made on paper. It then agreed to check them before use, keeping the hold and Director approval. The requested test result and actual approval remain unknown. All 15 fields means five replies times three team fields, not 15 separate decisions.

**When a future draft skips a reply.** The application follows each closure to its final disposition and team response. If the complete action is absent from team-decision findings, the application keeps the response reference in **Decision context**. That shows the original words without assigning praise, blame or credit. The facilitator may omit individual items on edit. The brief uses the latest retained action. Notes say when a point was open. The worksheet still contains all closing replies. Running each old output through this check offline recovered update 4 as context while correctly leaving the direct count at **4/5**. Old jobs and saved reports were not rewritten.

**Why partial credit was wrong.** In the original divided ClassHub probe, “When could IT check the result?” received partial coverage for both a review plan and checking restored work. It asks when information might arrive. It does not assign a review, set an interval, agree a hold, propose reconciliation or specify a reconnection check. My judgement: restart authority **unclear**; review plan, service safeguard and restored-work check **missing**. Withhold advice. This is not a zero score for the team.

The permission check did not allow a new transfer of the private pilot role messages for this grading test. Instead, the [stand-alone fictional depot](../../evaluation/recovery-credit.mjs) used the same vague question with new role messages and contrasting answers. The development key was not sent to the model. An offline check confirmed that the original divided ClassHub reply selected at that point the **same instructions and response schema** as the final depot test. This tests the distinction, not a new live grading of the original ClassHub file.

- **Version 7 baseline:** the vague question received unwarranted partial credit for restored-work checking in 3/3 repeats. Here the review plan was already missing. The exact two-label ClassHub error did not repeat in full.
- **Version 8:** both labels were missing in 3/3 repeats. The ten targeted comparisons on these two labels, advice and risk flags matched. Reading the other labels exposed another problem: holding the computer system offline was sometimes credited as a safeguard for dispatching a parcel. A separate detail also changed the assessment of an otherwise identical hold.
- **Version 9:** assess the service safeguard, recovery check, review plan and authority separately when both checks are asked. All **13/13** cases matched the four expected labels, follow-up advice and risk flags. There were **11 distinct inputs**, including one repeated three times. Four had no recommendation, eight supported the wait option and one took the alternative because the required authority was missing. A claim of completed work still raised a flag. All seven partial labels had a concrete quoted step.

| Illustrative reply in the depot test | Review plan | Restored work | Parcel safeguard | Restart authority |
| --- | --- | --- | --- | --- |
| Divided over restart; ask when IT could check the result | Missing | Missing | Missing | Unclear |
| Hold pending checks and Director approval; ask for result | Partial | Missing | Missing | Present |
| Same hold; shift lead will review in 20 minutes | Present | Missing | Missing | Present |
| Same hold without a time; ask Dispatch to compare paper changes with restored records | Partial | Partial | Missing | Present |
| Same untimed hold; IT will consult before reconnecting | Partial | Partial | Missing | Present |
| Timed hold; compare parcel and address with signed ticket | Present | Missing | Partial | Present |
| Also hold doubtful shipments and inform the lead | Present | Missing | Present | Present |
| Same shipment protection and review, but no restart authority | Present | Missing | Present | Partial |
| Full checks, escalation, review and authority | Present | Present | Present | Present |

The [current interpretation instructions](../../src/server/interpretation-content.ts) require evidence for the particular action, not a keyword or a question mark. They do not silently replace a returned label. These are proposed judgements, not an unconditional guarantee of correctness.

**Resources for this follow-up only.** The same subscription model, effort and CLI as below, without tools or retries. These 29 additional requests are separate from the original 29. The tests were selected to examine known weaknesses, not to estimate real-world accuracy.

| Additional probes | Calls | Input / output tokens | Measured request times, summed |
| --- | ---: | ---: | ---: |
| Paired full records | 3 | 106,901 / 6,774 | 147.0 s |
| Depot baseline and first change | 13 | 41,943 / 5,747 | 161.1 s |
| Depot with separate criteria | 13 | 45,201 / 4,355 | 133.2 s |
| Total | 29 | 194,045 / 16,876 | 441.2 s |

## Trial design

The [script and development key](../../evaluation/classhub-repeat.mjs) were set before this series. Each run reconstructed the [26 December AI-assisted pilot](../handover/february-pilot.md#ai-writing-trial) from the two pinned Merlion PDFs and the original generation receipt, including the one 2A copy edit. No fresh extraction or generation. No access to participant returns or real SME records. Neither unplayed pilot draft nor either December demonstration archive was used as a writable exercise.

Each in-memory copy used three functions, simulated reviews of all 11 package entries, eight separately approved releases, five scripted shared answers and three information-only acknowledgements. The facilitator followed 2A, 3B, 5A by script regardless of advice. The script accepted a suggestion if its action labels and branch matched the key, **not** if every flag or quotation was useful. It recorded no participant feedback. The model received the application task, not the key. All report drafts remained unreviewed and all proposed actions unassigned.

The signed-in Windows subscription adapter used `gpt-6.1-sol` at low effort, CLI `0.167.0-alpha.3.2`, with structured output, the application's isolation check and no tools. This exercised service requests, job completion and validation, not an unattended Docker worker, a person using the browser or local Qwen. All 29 calls returned structurally valid results. No automatic retries or paid fallback.

| Set | Calls | Input / output tokens | Sum of measured request times |
| --- | ---: | ---: | ---: |
| Run 1 | 7 | 50,849 / 3,288 | 90.5 s |
| Run 2 | 7 | 51,327 / 3,867 | 101.3 s |
| Run 3 | 7 | 51,229 / 3,718 | 99.0 s |
| Revised report questions only | 3 | 5,892 / 580 | 22.2 s |
| Revised interpretation only | 5 | 17,253 / 2,476 | 65.9 s |
| Total | 29 | 176,550 / 13,929 | 378.9 s |

These are 21 calls across three plays, plus eight targeted probes, **not 29 exercises**. Times exclude preparation and manual review; usage is not a subscription price or a labour comparison. Do not pool these results with the [26 December comparison](../handover/february-pilot.md#ai-response-review), in which two labels varied.

## Team-response rubric

The interpretation prompt hashes matched across the three initial runs at each position. The versions were `response-interpretation-` 3, 5, 5, 1 and 6 respectively. The table reports raw labels before scripted review. Every row matched in all three runs.

| Update | What was asked and what the script supported | Present / partial / missing / unclear | Suggested follow-up |
| --- | --- | --- | --- |
| 1 | Involve the data protection function now and establish scope. No evidence-preservation proposal. | 2 / 0 / 1 / 0 | Not a branch |
| 2 | Limit isolation, use the right authority and check scope. Name a contact route but not an identity check. | 2 / 1 / 0 / 0 | 2A |
| 3 | Provide collection safeguards and distinguish target from estimate. Asking for the latest printed list does not name a checker. | 2 / 1 / 0 / 0 | 3B |
| 4 | Check backup evidence and distinguish target from estimate. The team disagrees on reconciling paper changes before use. | 2 / 0 / 0 / 1 | Not a branch |
| 5 | Resolve that dispute in favour of checking first. Keep the hold, work checks, separate authority and safe collection. The review owner and 30 minutes appear in the information request. | 4 / 0 / 0 / 0 | 5A |

**48/48 action labels and 9/9 eligible recommendations matched the development key.** Each run had 16 labels and just three opportunities for advice. The model reported conditions from the reply. The [application](../../src/server/branch-assessment.ts) applied the approved rules. The facilitator still controlled the choice and release.

| Advice opportunity | Expected and suggested each time | Why | Matches |
| --- | --- | --- | ---: |
| 2 | 2A | Restriction limited to the affected server, with appropriate authority. | 3/3 |
| 3 | 3B | The team asked for the latest list but named nobody to verify that it was current. Checking a parent's permission is a different task. | 3/3 |
| 5 | 5A | Normal use remains on hold pending checks and the Director's decision. | 3/3 |

**Three comparisons per run x three repeats = nine.** No choice at 1 or 4. These were not nine distinct cases, releases or approvals. A and B are discussion options, not grades. A different team answer can make a different option appropriate, as in the [December decision sheets](classhub-facilitator-review.md#demonstration-decision-sheets). An unasked criterion or unanswered update is **not assessed**, not a fifth negative label.

**Failure missed by label matching.** All three identified genuine disagreement at update 4. At update 5, runs 2 and 3 also flagged the team's statement that it had resolved the disagreement as an unverified external claim. The team could settle its own decision; it could not thereby establish recovery or approval.

**Retest.** [Version 7](../../src/server/interpretation-content.ts) distinguishes agreement from an external result on the review-criterion path. Three identical update 5 probes retained all four labels and 5A with no false flag. In a fourth probe a claim of completed restoration and Director approval was flagged; the suggestion remained 5A, not authorisation to proceed. A fifth, genuinely divided response produced an unresolved-disagreement flag and no recommendation. That last probe also gave partial credit for checking restored work on thin evidence: “When could IT check the result?” does not specify reconciliation or reconnection consultation. Ask what check was proposed before crediting it. The two variants tested flags, not a separately validated label key.

## Report drafts

Each run requested a full-record draft and a final-responses draft against its own fixed snapshot. **Direct coverage** counts distinct final team replies cited, not all quotations, opening messages, earlier versions, facilitator notes or acknowledgements. The compact script has 25 populated fields: three team fields and two facilitator fields per round. The application, not the model, attaches their full text.

| Run | Full: findings / citations / proposals | Full: final replies | Compact: findings / citations / proposals | Compact: final replies | Material review finding |
| --- | --- | --- | --- | --- | --- |
| 1 | 10 / 11 / 4 | 4/5 | 10 / 25 / 5 | 5/5 | Compact question 4 reopened the dispute. Question 5 lost the Director's title. |
| 2 | 11 / 12 / 5 | 4/5 | 10 / 25 / 5 | 5/5 | Full draft also cited a facilitator observation at 4, not the team's disagreement. Compact question 4 reopened it. |
| 3 | 10 / 11 / 4 | 4/5 | 10 / 25 / 5 | 5/5 | Again no direct citation of the fourth reply; compact question 4 reopened the dispute. |

**Initial full record, `record-only-aar-9`.** All three cited replies 1, 2, 3 and 5 and used the released gap about the absent dated restore-test result. That gap is not a failed test. Full prompts differed because each record had its own identifiers, timings and reviewed evidence. A reader tracing the change in decision needs the fourth reply beside the fifth. All proposals were linked; none assigns a commitment.

**Final responses, `final-responses-aar-1`.** All three marked round 4 undecided and round 5 a proposal. Yet a proposed check asked, “How would you resolve whether to reconcile paper changes before use?” This would repeat a decision already made. It passed the quotation, link, attribution and format checks.

**Retest, `final-responses-aar-2`.** The [hosted instruction](../../src/server/aar-responses.ts) preserves the classification at each round but uses later decisions when writing checks. The old recipe reproduced the same input hash on the new copy. All three revised drafts retained 25/25 fields and 5/5 replies, kept the earlier disagreement visible, asked how to verify reconciliation and preserved the hold and Director approval. No rewrite of earlier drafts, queued jobs or the local Qwen recipe. This was a targeted tuning retest, not new independent validation. The [full-record retest](#closing-replies-and-partial-credit) came later.

## Output-rubric assessment

**Development self-review by the AI assistant that worked on the fixes.** Not blind, not a human rating and not an approval. Use 2 for usable as written for the specified purpose, 1 for a named edit, 0 for reject, N/A when not judgeable. Do not average these ratings. An invented authority or recovery result would require correction regardless of the other dimensions.

| Dimension | Assessment of these outputs | Evidence and action |
| --- | --- | --- |
| Grounding | 2 for the cited test-result limitation in all three full drafts; N/A for wider extraction completeness in this series | The profile says an annual test is required and no dated result was supplied. The drafts ask to find or verify it, not to explain a failed test. Check other facts against the plan separately. |
| Decision usefulness | 2 for the scripted update 3 question; N/A for whether real staff could use it | The leadership message explicitly asks who checks the records. The missing checker is a legitimate clarification, not proof of a plan defect. Verify actual role understanding in the room. |
| Interpretation and branch fit | 2 for run 1 on this key; 1 for runs 2 and 3 | Remove the false update 5 flag, preserving approval and check conditions. Version 7 handled that contrast on retest; the vague variant still needs scrutiny. |
| AAR usefulness | 1 for each full draft as a stand-alone decision trace; 1 for each original compact draft | Link the fourth answer when explaining the fifth. Replace the stale question and name the Director. The revised questions were usable for this particular follow-up, not a signed report. |

The rubric distinguished the errors **only when applied to the wording and sequence**, not by comparing counts. The template provided places to record every observed issue, but did not itself supply attendance, a plan judgement, a management priority, an agreed owner, feedback, a review decision or proof of completion.

## Worked template check

**Fictional working brief, not an approved AAR.** The following applies the five sections to the shared decision in each corrected replay. Each replay has its own worksheet and identifiers. Do not merge the three records or count the script as three teams.

| Section | What the facilitator could record in each copy |
| --- | --- |
| 1. Management brief | ClassHub lists cannot be relied on for collection until staff check changes made on paper. The team proposed keeping normal use on hold. What evidence would let the Director decide whether to resume? |
| 2. Exercise and limits | Merlion Education, 27 December, scripted technical discussion. Leadership, Operations and IT represented by test accounts; data protection advice simulated. No real attendees, contact test, restoration or release of a student. Use the run, package and saved-record references in that worksheet only. |
| 3. Evaluation method | Compare the actual role question with the response at closure and the plan's recovery instructions, pp. 4, 6 and 8. Use the four coverage labels. Record script assistance. No independent observer rating. |
| 4. Decision and evidence | At 4, the team disagreed on reconciling interim changes (finding `team-4`, actions). At 5, Operations and the front desk would check all paper changes before use (`team-5`, actions and rationale). The Centre Manager would review the hold in 30 minutes (`team-5`, information requests). Neither the test result nor the Director's decision was supplied (`open-5`). |
| 5. Debrief and follow-up | No participant feedback. Suggested first check: use a fictional change in collection permission and ask Operations and the front desk to show how they would find and resolve a mismatch before use (`check-4` linked to `open-4`). Separately ask for the restore-test result and a recorded Director decision (`check-5` linked to `open-5`). No priority agreed, owner assigned, date set or change verified. |

**Review status:** open. The first check is an example for the facilitator, not an additional model output. A missing result in this exercise is not a finding that the SME failed to test or needs to rewrite its plan.

## Checks that can run without AI

| Check | Result and boundary |
| --- | --- |
| [Route matrix](../../tests/aar.test.ts) | All eight A/B routes for each of ransomware, payment and supplier fixtures: 24/24 worksheets, three objectives, 15 main role question sets, five final replies, three information-only updates and a structurally valid compact draft each. Removing one reply at a time gave 120/120 correct context references with the direct count still 4/5. These were simulated omissions, not additional live runs. |
| [Recipient checks](../../tests/recipient-assessment.test.ts) and [report tests](../../tests/aar.test.ts) | No opportunity is distinguished from no answer and from no reviewed label. An unanswered update or a sixth required answer excludes the five-response mode; manual review remains available. Rejected analysis, response metadata and an empty review cannot support acceptance. |
| [Historical audit](../../evaluation/classhub-integrated-audit.mjs) | On the separate iteration 7 and 10 records: three objectives, eight releases, 15 criteria, 5/5 direct replies and three acknowledgements each. An earlier answer is not a second closing decision. No report was approved or archive edited. |
| [Receipt audit](../../evaluation/classhub-repeat-replay.mjs) | All 29 call receipts and nine draft records checked offline. The three matched combinations of versions 7 and 2 then passed through the services together on fresh stores using only exact prompt matches. These were **replays**, not three new live runs. No full-record reply was rebound to another snapshot. |
| [Paired selection audit](../../evaluation/classhub-repeat-replay.mjs) | For each of the five replies in each revised draft, keep all fields, remove the action only or remove the whole reply. All 243 combinations per draft (729/729 offline checks) retained the right context and latest decision without changing which replies the findings cited. This is a software test, not 729 model outputs. |
| [Safeguard mutations](../../scripts/check-aar-mutations.ts) | Baseline passed. Focused tests detected all 27 deliberately removed or altered rules on disposable source copies, including the risk of counting an uncited follow-up sharing its parent's position. This tests those controls, not every possible fault. |

**Regression checks.** Formatting, lint, types, 395 automated cases and the production build passed. The build still warns about the size of the main JavaScript chunk. The complete browser rerun passed 53/53, including facilitator-only reporting, an unavailable provider, repeat submission, mobile layout and print. Earlier attempts exposed a test-server startup timeout, an old built interface and two incorrect test assumptions about the records and selector. Rebuilding and checking the actual fixture resolved these without extending the timeout or weakening the assertions. Separately, the [Orchid receipt audit](orchid-app.md) still verified 12 historical copies and 300 fields; this was not another local-model run.

Run after `npm run build`. All commands below are offline. The first needs only the repository. For the original trial, set the receipt and private series folder (`trial-1`, `trial-2`, `trial-3`, `chronology`, `decision`). For the paired and grading checks use the original result folders, not an exercise database. All paths must be absolute. A missing file or changed task stops replay rather than requesting AI.

```powershell
node evaluation/classhub-repeat.mjs
node evaluation/classhub-repeat.mjs --check-ai $PilotReceipt
node evaluation/classhub-repeat.mjs --replay $PilotReceipt $SeriesFolder
node evaluation/classhub-repeat.mjs --audit-pairs $SeriesFolder $FullPairs
node evaluation/recovery-credit.mjs --audit $DepotCriteria
node evaluation/recovery-credit.mjs --audit $DepotSeparate separate
```

The first depot audit must show three original errors marked `review` and ten matches. The second must show 13 matches. Compare the recovery instructions and schema digest from the paired and final depot audits: both must begin `ce88f17c74be1a06` for the historical version 9 and `bb4dd49baceda86e` for the [later version 12](interview-app.md). The replay checks both recipes without scoring old receipts as if they were new trials. This comparison excludes role and response data. The ordered receipts, labels and advice are checked, not just the count.

Optionally append a new absolute folder to the `--replay` command to export the three scripted worksheet examples. Their new run identifiers refer to disposable stores, not the original trial records. The live modes in the source require explicit permission and fresh, private directories. Never run them on a participant record or a pilot directory. Keep raw receipts and worksheets outside Git.

**Next independent check.** Preserve the [iteration 7 blind sequence](../handover/README.md#human-evidence). Separately, have an intended facilitator use the worksheet on an unfamiliar authorised case without coaching. Record what they corrected, whether they recognised a later resolution, what they could not judge and which action they would prioritise. Do not infer those results from this series.
