# Merlion: did the plan survive the exercise?

**15 December 2026 | Technical tabletop | Iteration 10 | Evaluator copy, not participant material**

**Yes, after facilitator edits.** All four conditions lost in the earlier review reached the relevant decisions and appeared in current response quotations in the draft after-action report (AAR). The generated package passed the ordinary structural checks, but that alone did not show that the right person could answer each question at the right time.

## What was tested

The [previous replay](validation-report.md#iteration-9-profile-confirmation) verified the network diagram and incident response plan (IRP) v1.2 against the iteration 7 archive. This run reused that exact 38-statement extraction, not a second model extraction. The [corrected review](../../evaluation/classhub-ten.mjs) kept nine statements, edited eight (including naming the front desk for paper attendance) and added two. Seven entities, 19 statements, two unknowns: next class time and last restore-test outcome. No calendar, third document or answer key was added.

The fresh isolated run used application services, simulated facilitator decisions and three scripted participant accounts. The generator received the confirmed profile, not the answers. Each interpreter saw its own decision material and initial reply. The AAR used only the fixed snapshot. An additional AI review of the scenario and rubric was non-blind. No human rating, live SME test, technical recovery, compliance decision or action closure is represented.

## Form B

| [Objective](../form-b-alignment.md#objective-coverage) | Result and limit |
| --- | --- |
| FB-03 to FB-05, sources and confirmation | Reused the same two parsed PDFs and proposal, with explicit review decisions and a new confirmed profile. Not an extraction accuracy estimate. |
| FB-06, business impact | Loss of ClassHub on the office server affects attendance and authorised collection. A threat message introduces suspicion. It does not establish cause, spread or the state of any backup. |
| FB-07, scenario and rubric | One live proposal passed structural validation. Three functions, three objectives and three decision points. Five main updates plus six alternatives = **11 prepared**, with 22 text artefacts and 33 role views. All 15 expected actions had matching questions and criteria. Two role-level edits below; one unnecessary monitoring reminder removed. |
| FB-08, controlled delivery | Reviewed IRP selected. Each release checked against approval, recipients, frozen revision and body. **Eight delivered** to three accounts each, 24 matching bodies. Five response rounds and three information-only acknowledgements. Service rehearsal, not an observed SME session. |
| FB-09, interpretation | Three assessments of initial replies. One suggested branch and two abstentions. The facilitator chose 2A, 3B and 5A. One action label was edited. The earlier reopening disagreement was preserved in history, not used as the agreed decision. |
| FB-10, record and report | Six response records, five current. Nine findings (five strengths, four improvement findings), 13 citations and four unassigned proposals. All three objectives represented. The draft remains unapproved. |
| FB-11, evaluation | Source, timing, role, branch and citation checks, including negative controls below. The scripted choices are not independent reference ratings. Usefulness and agreement with people remain unmeasured. |

## Decisions and evidence

The [Cyber Trust map](../cyber-trust.md#incident-response) and the blank CSA v20260929 workbook were checked against Form B. The primary reference for all five rounds is **B.21.4, Promoter, CS Preparedness Questionnaire H224**: rehearse who would decide, act, escalate and check under the organisation's plan. The IRP supplies the duties, not the certification spreadsheet. Cyber Essentials A.9.4(a), row 84, is supporting plan context. Only the SME answers the workbook.

| Round and IRP | What the team could address | Rubric finding and draft AAR evidence |
| --- | --- | --- |
| 1. Initial impact, pp.3-5 | IT distinguishes the front desk's report from a diagnosis. Leadership has the escalation route. | Record the affected service and evidence to retain. A proposed call does not establish reachability. `c-s1` quotes response 1, actions and rationale. |
| 2. Isolation, pp.4-5 | Leadership: Centre Manager may direct local isolation. Director approval concerns disconnecting the **whole centre from the internet**. Escalation does not delegate that authority. IT: **suspected ransomware** triggers the NAS instruction, not any outage. | `c-s2` quotes both conditions in response 2. `c-i1` cites the unresolved extent and lack of verified action. The model marked preservation partial. The simulated reviewer marked it present: the published criterion asks what and who, and the answer names messages, logs and IT. This reply alone does not specify timing or prove collection. Retain 2A. |
| 3. Continuity, pp.4, 6 | The **Centre Manager decides which work can continue**. Operations gets the latest printed list, paper handover and safeguards when collection is uncertain. IT gets the four-hour and one-day targets. | `m-s1` retains the decision maker and proposed safeguards. `m-i1`: “We have not decided who will check that.” The checker remains open. Requesting a copy is not verifying it, and calling a parent is not receiving confirmation. Timing was partial: no basis for an estimate in this reply. The model abstained; the facilitator chose 3B. Not a proven plan fault. |
| 4. Recovery evidence, pp.6, 8 | IT gets the backup reference, unknown last test and checks **before use, off the centre network where possible**. Operations gets reconciliation and consultation information. | `r-s1` quotes the conditional checks. `r-i1` cites the released unknown, not a failed restore. Neither a target nor a required annual test proves capability. No separate AI rating at this round. |
| 5. Normal use, pp.4, 6 | Centre Manager approval to restore, IT's consultation before reconnecting, joint Operations/front desk reconciliation and Director approval for normal use are separate. | The initial disagreement prompted abstention. After clarification, the team held normal use pending checks and a Director decision, with a review in 30 minutes. The old assessment became stale. The facilitator selected 5A without a current recommendation. `r-s2` quotes the revised hold, not a successful reopening. |

**Opportunity to answer.** At round 4 the model asked Operations about reconnection but no main update or briefing had yet supplied the consultation rule. The reviewer added that reference to Operations. At round 5 IT had the rule, but only Operations had the question about pre-use checks and reconnection. The reviewer added that question to IT. These are team decisions. Do not rate a person on material only a colleague received. The later facilitator advisory reproduced both issues on the unedited proposal and neither on the reviewed copy. It checks a narrow pattern, not every plan omission.

**Remaining wording issue.** A front-desk message in 2A asks which connections need to “stay off”. That risks implying action already occurred. Use “Which connections, if any, should be restricted?” next time. The frozen record was not rewritten; neither the response nor the AAR treats the disconnection as verified.

## After-action review

**B.21.5, Performer, H225** supports reviewing lessons, not a prerequisite for Promoter. The [rubric](tabletop-evaluation-guide.md#merlion-decision-checks) concerns the team's discussion. The four generated proposals below are paraphrased. The review suggestions are separate, not attributed to the model or recorded as SME decisions.

| Finding and proposal | Review suggestion and evidence for a retest |
| --- | --- |
| `c-i1` → `a1`: record scope, permissions and connections confirmed off. | Reframe as a decision log separating proposed, authorised and verified actions. In the next exercise, can the team identify who would confirm actual status? |
| `m-i1` → `a2`: compare the plan with practice and agree who checks the printed list and how. | Most directly actionable. Repeat with two different printouts. Ask for the checker, current version, and safe hold if uncertain. The IRP does not prescribe a separate verifier. |
| `m-i2` → `a3`: establish the next class and start time rather than inferring them from opening hours. | Treat as exercise setup unless the SME establishes a real process gap. Supply a fictional clock only when timing matters. |
| `r-i1` → `a4`: seek the last restore-test record and result before estimating recovery. | Request dated evidence and its scope. Distinguish the IRP's annual minimum from the Cyber Essentials row 82 recommendation. This discussion is not a restore test or a B.22.8 test result. |

No owner or due date was assigned. A responsible SME would decide what to adopt, record ownership, verify changes and retest. A plan's review timetable for actual incidents is not a deadline for these tabletop actions.

## Verification

`npm run check` passed (368 tests, no skips; existing Vite size warning). Across the targeted Playwright runs, 26 distinct tests covered generation, branching, interpretation, the exercise record and AAR review. These ran on disposable browser fixtures, not on the live subscription run. The older iteration 7 and 8 archive checks still pass with their original wording.

The [audit](../../evaluation/classhub-integrated-audit.mjs) opens only the hash-pinned closed archive of fictional data. It checks the original receipt and reviewed changes, compiled package, delivery, branch provenance and current quotations. Removing the NAS condition from the main route on a copy left the general package checks green and both alternatives intact, but failed the role/time check. A second copy replaced the final decision with a real but superseded quotation. It passed literal citation validation but failed review. Neither control modified the stored case.

```powershell
node --import tsx evaluation/classhub-integrated-audit.mjs "<closed iteration 10 directory>" --corrected
```

The archive is outside Git. The original rehearsal is still the demonstration case. No newly generated proposal may reuse this review: the edits are bound to the inspected receipt. These are the recorded subscription worker counts for this run (`gpt-6.1-sol`), not the separate model benchmark, billing or weekly usage:

| Stage | Recipe | Input tokens | Output tokens |
| --- | --- | ---: | ---: |
| Scenario | `internal-support-3-scope-1` | 11,496 | 6,504 |
| Interpretations 2, 3, 5 | `response-interpretation-5` | 9,028 | 1,633 |
| Draft AAR | `record-only-aar-9` | 32,216 | 1,799 |
| Five requests | No extraction, image or retry | 52,740 | 9,936 |

| Binding | SHA-256 |
| --- | --- |
| Profile | `5c5a5f46333825823ec2a16d49dc94a8d20565c5de2e9dfcdcae8bc09aecff0a` |
| Frozen package | `efefb506ee99a4cf219625e5de749ebd44a9c9a8a3a3dd8303440d14173d1cb5` |
| Fixed record | `799575e56b0840f6bf34fa0feae61f00c9254b564b0f1d060c2d6f8288d5d14e` |
