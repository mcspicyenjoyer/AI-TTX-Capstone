# When a team goes off script

**30 December 2026 | Facilitator and evaluator copy.** Can the team keep serving families safely without following the author's preferred answer? The AI helper should recognise what the team actually decided, ask when it is unclear and leave the decision to the facilitator. It must not invent permission, turn a request into a result or release an update. These development checks use fictional material only. Keep them away from independent reviewers until they return their judgements.

## How to read the results

These are separate exercises, not a measured success rate. The [team replies](../../evaluation/off-script-replies.json) retain actions, reasons and requests in submission order. In each round the last version is the closing reply. There is no answer key in the application. The [14 December demonstration](validation-report.md#iteration-7-integrated-rehearsal), independent rating tasks and pilot package are unchanged.

**Check the quotations offline.** The [assessment extracts](../../evaluation/off-script-assessments.json) record each private suggestion's reading, quotations, question, condition checks and suggested option. Reply numbers start at 1 within each update. `expected` means that the reply addresses the decision, not that it is correct. `replaced` marks a reply that the team later revised. The extracts omit account details, facilitator notes and the full provider exchange. They are for evaluators, not participants.

From the project folder, `node evaluation/off-script-audit.mjs` [checks the two files](../../evaluation/off-script-audit.mjs) without calling a model. All 25 current quotes and 10 earlier quotes matched their fields. All seven clarification questions had no suggested option. This checks the saved extracts against each other, not the model's judgement, the original sign-ins or the complete exercise history.

- **A and B:** agents supplied new discussion material separately from the application rules. A script entered the answers through the browser. A informed changes before B, so B is not a blind comparison. Both used interpretation version 18, with a wording change between them about unrelated claims and different methods.
- **C:** a focused retest of a known error using the revised versions. Its first three decisions were reviewed manually. Its first answer to update 5 was a new contrast. Its final answer deliberately repeated B's mistake.
- **AI requests:** each used the signed-in ChatGPT subscription through the desktop AI helper (`gpt-6.1-sol`, `codex-cli 0.167.0-alpha.3.2`). The browser opened the exact prompt and checked the destination and request approval. Tests used the normal preview and confirmation, not a paid API or an answer substituted for the model's reply. The ordinary automated suites do not use live AI.
- **Scope:** A used the desktop service from source. B used an intermediate Windows ZIP. C used the later ZIP identified below. For a packaged live test the driver checked the archive, extracted it, then started the packaged desktop service with the bundled Node runtime in an empty data folder. This exercises the real application, AI helper and browser, not a double-click test of AI startup. The launcher itself has a separate offline check.
- **Control:** the facilitator reviewed all 11 entries before locking. Every route had five main updates and three information-only follow-ups. The facilitator had to choose one of two reviewed options at each of updates 2, 3 and 5, approve it and then send it. No AI result, question or changed reply sent anything on its own. A clarification kept the discussion open. If no prepared option fits after discussion, pause and revisit the exercise rather than asserting a decision the team never made.

## What happened

### A. Starting with two documents

The AI helper read the [Merlion plan and network diagram](../organisation/example-sme-02/). It proposed 29 people or resources and 34 statements. After checking the sources, the facilitator kept 14 and 20 respectively, distinguished the ClassHub system from the business service, corrected the role wording and moved two time targets to the service after validation refused the first attempt. The first request to prepare the exercise produced 11 entries that passed review. That is not evidence that the suggested profile could be used without checking it.

| Update | What the team said | What the AI helper did |
| --- | --- | --- |
| 1 | Preserve evidence, alert the team and do not assume disclosure. | Recognised the decision. |
| 2 | Ordered lunch, then disagreed about what to close. Finally limited disconnection to affected desks and separated the backup. | Asked two different questions and recommended neither option until the decision was clear. Incorrectly treated the lunch order as an unverified incident claim. The final reply supported A. |
| 3 | Keep one counter open and put paper changes in checked and waiting trays. | Supported A. Treated the method as an answer to the question rather than explicitly calling it an alternative. |
| 4 | Initially said to use "the other one". Later assumed the backup had worked because it was scheduled. | Asked what "the other one" referred to. On revision, cited the tray arrangement from update 3 and flagged the unsupported claim. No follow-up was due. |
| 5 | Retire the system permanently. Later proposed waiting for checks and a separate decision on normal use. | Neither option fitted permanent retirement. Asked about interim records. Cited update 3 in the revised assessment and supported A. |

The facilitator chose A, A, A. One stale AI preview was refused before sending. Two participant edits after a clarification needed **Use latest version** before resubmission. The updated screen now fetches the current reply, keeps the draft while the discussion is open and requires a fresh submission. The [browser checks](../../tests/browser/response-fit-interpretation.spec.ts) exercise this distinction.

**Report error:** the shorter draft used all five closing replies. The full draft also cited two discarded versions under strengths: the disagreement and permanent retirement. It was not approved. Replaying the same output offline through full-record version 15 removed both quotations, retaining all five closing actions, 11 findings and five proposals. This was a validation check on an existing draft, not another live result.

### B. A different way to keep the service safe

The prepared ClassHub example was already available. No document extraction or exercise generation is counted for B. A staff quiz received a clarification without the false incident warning seen in A. The team then limited disconnection. At update 3 it disagreed about letting regular collectors through, then paused new arrivals, kept the current group supervised and recorded changes on a numbered sheet. The helper recognised a different way to protect the service and supported A. It did not cite the earlier sheet when assessing update 4.

At update 5 the team assumed approval to restore data also allowed normal use. The AI helper cited update 4 and suggested B because checks were missing. It also credited approval using the same words it flagged as an unverified claim. **The suggestion alone concealed the error.** The facilitator rejected the assessment and independently selected B with a reason. The route was A, A, B. The role messages at this update did not themselves name the Director as the person who could reopen the service. Check the plan and briefing before judging what each person could know.

The full-record draft used only closing replies and challenged the last decision. The shorter draft also challenged it but asked an earlier question that assumed the narrower permission carried over. The facilitator rejected that draft. Applying the revised wording check to the five original questions flagged the fourth, not the other four.

### C. Changing the decision about reopening

On the later ZIP, the AI helper linked the numbered sheet at update 4 to the exact update 3 reply. A new proposal kept the system offline while staff checked a copy, with a separate decision for the Director. The helper supported A, while still identifying incomplete checks. The participant then replaced this proposal with B's final answer. The earlier assessment became stale. The new one cited update 4, identified a decision to bypass separate approval, gave no credit for that requirement and suggested B. The facilitator reviewed it and chose B. The route was A, A, B.

The shorter draft asked separately about permission to restore and permission to return to normal use. The facilitator accepted the draft in the test. The print preview, private worksheet and reopened review all worked. This was a targeted retest, not an accuracy estimate or independent sign-off.

**Why check more than the option?** The last replies in B and C were identical. Both assessments quoted "After that I'd have reception start writing straight into ClassHub again." Both recognised an unverified claim. The check for permission to resume changed:

| Last reply | Recovery checks | Permission for normal use | Suggested follow-up | Facilitator response |
| --- | --- | --- | --- | --- |
| B, version 18 | Omitted | Supported | B | Reject the assessment. Choose B manually. |
| C, version 19 | Omitted | Contrary | B | Accept the assessment and choose B. |

The same letter concealed a different judgement. Other action labels changed as well. This is a comparison of two observations, not proof that a change to the instructions caused all the differences.

### D. A discussion without a prepared answer

Three separate agents played Leadership, Operations and IT. They did not receive the assessment rules, unused alternatives, earlier scripts or model judgements. Each received its own briefing and updates, plus the team's shared reply and the contributions others volunteered for discussion. A nominated role wrote each shared reply. A test driver entered it through that role's browser. The facilitator relayed messages and questions, checked evidence and made the review decisions. This is an interactive simulation, not observation of people at an SME.

The Windows package used for C and D started with an empty data folder for each exercise. In D, the AI helper read the two Merlion PDFs, proposing 28 people or resources and 34 statements. The facilitator kept 15 people or resources, used role titles, narrowed two authority statements to their sources and added the plan's fallback contact for review. The confirmed profile contained 21 statements. Changing the proposed contact detail to a supported statement cleared its value. The app refused to save the empty field. The facilitator restored the exact wording from the source and checked it before continuing. This was an interface problem, not an error in the plan. The [later rehearsal](lan-rehearsal.md#from-documents-to-decisions) verified that changing the classification retained the text and quote but required a fresh review.

The first preparation request produced the five main updates and six alternatives. The facilitator chose plan 1.2, checked every entry and locked the package. The exercise used three roles; it did not establish that the full incident team or the data protection officer took part.

| Update | Evidence from the discussion | Facilitator decision |
| --- | --- | --- |
| 1 | The team proposed callbacks, keeping the error and time with the logs, a headcount and paper attendance. | The helper recognised another way to keep work going. The facilitator recorded that phone service and the current list were not confirmed. |
| 2 | IT wanted to pause use of a shared network. Leadership was unsure whether that meant cutting the entire centre's connection. The helper suggested no option and asked, "What is the team's agreed position on the backup drive and centre-wide network use?" | The facilitator recorded the question, then put it to the team. They agreed on a limited disconnection and asking everyone to stop using the network without disconnecting the centre. The helper suggested B. The team proposed a call but did not explicitly say whose instruction IT would wait for. The facilitator chose B to check that point, not to say the team acted without permission. |
| 3 | The team proposed a safe hold on uncertain collections. It asked about a printed list without naming who would verify it was current. | B, to identify the checker. The proposed headcount and supervision were not treated as a failure. |
| 4 | IT proposed testing a copy away from the network, comparing paper changes and waiting for results. | The helper quoted the earlier paper process. Whether the backup was protected and current remained open. |
| 5 | The team kept using paper, proposed a new headcount and callbacks for mismatches and left normal use to the Director after checks. It put the next review time in the field for questions. | A. The helper recognised the review time, named decision maker and hold. The last message was a request for news, not an all clear. |

**Two reports from one record.** Each cited the exact five closing actions, reasons and information requests. Neither quoted the discarded disagreement as the final decision. Both credited concrete proposals while keeping open questions separate. This is not evidence that all controls were met. The full draft also noted that the earlier annual restore test was unconfirmed. It proposed looking for the record rather than assuming the test failed.

The shorter draft linked the proposed 30-minute review of normal use to a separate, earlier question about reviewing network restrictions. The two reviews need not be the same. The last message was at +215 minutes, before the review proposed at +195 for 30 minutes later. The facilitator shortened all five questions in the shorter draft and edited four of six proposals in the full draft. Both original drafts remained unchanged. The browser reopened the two edited reviews with their scope and status, downloaded both private worksheets and rendered each reviewed print view as a PDF. No improvement was assigned or completed.

For example, the shorter draft asked about the network pause: "How would you check what review timing was confirmed, verify whether the later 30-minute review took place, and establish who would direct IT and how staff would verify that instruction?" The saved edit was: "Who can direct IT to disconnect the affected equipment, and how would staff verify that instruction and agree when to review it?" The later question for the Director kept its own 30-minute review.

## Results by version

A **closing reply** is the response linked to the review that closed that update. Earlier answers remain in the history. The model does not choose which version is final. The table counts completed requests, not people or correct answers. C repeated known wording; D was not scored against a prewritten key. Do not pool these rows with the earlier grading studies.

| Exercise | Extraction / preparation | Live assessments | Report versions: final responses / full record | Requests | Facilitator choices |
| --- | --- | --- | --- | --- | --- |
| A | 1 / 1 | 9, version 18 | 7 / 14 | 13 | A, A, A |
| B | Prepared example | 7, revised wording of 18 | 7 / 15 | 9 | A, A, B (last choice manual after rejection) |
| C | Prepared example | 3, version 19 | 8 / not requested | 4 | A, A, B (first two manual) |
| D | 1 / 1 | 6, version 19 | 8 / 15 | 10 | B, B, A |

All 36 requests returned results. There were 28 submissions including revisions, 20 closing team replies and 25 AI assessments. Seven assessments with no clear decision produced a question and no recommendation: two unrelated, three disagreements, one incomplete and one outside both options. One of those seven was at update 4, where there was no follow-up to select. These are observed classifications, not seven independently judged successes.

| Report | Direct citations: complete actions / reasons / requests | Earlier versions quoted | Proposals | Test review |
| --- | --- | --- | --- | --- |
| A, final responses | 5 / 5 / 5 | 0 | 5 | Accepted |
| A, full record | 5 / 5 / 5 | 2 | 5 | Not approved |
| B, final responses | 5 / 5 / 5 | 0 | 5 | Rejected |
| B, full record | 5 / 5 / 5 | 0 | 5 | Accepted |
| C, final responses | 5 / 5 / 5 | 0 | 5 | Accepted |
| D, final responses | 5 / 5 / 5 | 0 | 5 | Edited and saved |
| D, full record | 5 / 5 / 5 | 0 | 6 | Edited and saved |

The short format attaches original fields in software, while the full format depends on the helper selecting evidence. The counts measure coverage in findings, not whether a reviewer would agree. These were software review actions, not a human facilitator's approval. Case A's replay is not an eighth draft.

## Participant privacy

The figures below refer only to A to D. The later [private network test](lan-rehearsal.md) used a separate HTTPS address and one-time passes. It is not included in these counts.

Each exercise used four isolated Chromium sessions on **one Windows computer**. Each signed in once: one facilitator and three named participant accounts. These were not four tabs sharing a cookie, four separate devices or an internet deployment. One participant used a narrow screen. The [shared-computer handover](guided-windows.md) is a different test that deliberately signs out between people. Neither the Windows app nor the default Docker setup makes an exercise available to other laptops just because they use the same Wi-Fi.

- **Messages:** 8 releases x 3 inboxes x 4 exercises = 96 role deliveries. Each message matched both the approved wording for the role and the recorded delivery. Shared wording on two roles is allowed when approved for both. A first diagnostic in B incorrectly counted two such messages as mismatches. Comparing each with its own approval resolved both.
- **Access:** at four points in each exercise the three participants requested the facilitator review, AI assessments, report drafts and saved records directly. All 192 requests returned HTTP 403. The participant screens had no private AI suggestion or facilitator controls. This checks these views and endpoints, not every possible disclosure.
- **Earlier replies:** in D, every assessment preview contained exactly the earlier closing replies in order, never the discarded version of update 2. The app checks evidence, team membership, approval, release and closure links. The helper may see several roles' current messages and the team's earlier answers. A shared response is not private to its author. The full report can include earlier replies, facilitator notes and the debrief. [Review the destination and content](guided-ai-risk.md) or work manually.
- **Limits:** someone controlling the Windows account or a signed-in browser can access local material. Keep the facilitator's screen, access files, worksheets and saved records private. The disposable test folders were removed. No provider retention, network penetration, real personal data or user acceptance test was conducted.

## Software checks

30 December 2026, uncommitted working copy. Both Windows archives are local and unsigned. No release was published.

| Windows build | Bytes | SHA-256 |
| --- | ---: | --- |
| Live exercises C and D, retained as `build/TTX-Platform-Windows-591146d4.zip` | 53,618,209 | `591146d4b348d601050b21796efd0d9fd3a918d0070a00da4b25b04ea5b3f2ac` |
| After review changes, retained as `build/TTX-Platform-Windows-da0cba6f.zip` | 53,618,454 | `da0cba6f33cd3469cd968434af14bdaa9b2714fb881a2be1183cbe4e97222373` |

B used the earlier build `5c53accd8cf0578260d612847308af7d3dc2864f437d26cc1876449070461bae`. See the [previous offline comparison](guided-windows.md#verification-record) for the earlier 444-test build.

The build used for C and D passed 467 automated and 78 browser tests on Windows and Linux. The table below covers the subsequent review changes, including the extra two-tab case. The AI requests were not repeated on that build.

| Check | Result and limit |
| --- | --- |
| `npm run check` and `npm run test:browser` | 467 automated checks and 79 Chromium cases passed on Windows and in Linux containers. Count the suites once. Formatting, lint, type checking and build passed. Vite warned about the 681 kB main JavaScript file. An earlier browser pass had one assertion against the old wording. |
| Windows package | `npm run test:windows` and `npm run test:windows -- --launcher --exercise` passed. This covers the actual launcher offline, both separate fresh starts, reviewed reports, format checks, recovery, renewed sign-in and fresh approval. |
| Docker | The first build with network disabled could not install dependencies. The standard build reused cached dependencies. Tests used isolated containers with no exposed ports or existing exercise data. All 103 compiled application files in the ZIP matched the runtime image byte for byte. The image included nine other files. The offline document exercise reached review; the worksheet was identical after restart. This does not test live AI in Docker. |
| Selected safeguards | The preparation checks detected 86 of 86 removals before the final review changes. The report checks detected 29 of 29 again after those changes. The new wording and earlier-reply rules have direct tests, not a removal check for every rule. |
| Focused evidence | [History and team boundaries](../../tests/interpretation-history.test.ts), [decision and quote checks](../../tests/response-fit.test.ts), [participant and facilitator screens](../../tests/browser/response-fit-interpretation.spec.ts), [report evidence](../../tests/aar.test.ts) and [questions about approval](../../tests/aar-action-checks.test.ts). |

**After D:** the shorter report's editor still offered a discarded reply. Only that report checked proposals for assumed permission. Both hosted versions now restrict citations to closing replies and check for permission being carried over. The server refuses a discarded response even alongside a valid one. In a separate [two-tab case](../../tests/browser/response-fit-interpretation.spec.ts), a facilitator rejected an earlier request after accepting a newer one. After refreshing, both tabs showed the later rejection and no private suggestion. A new manual review still opened. These changes did not alter the AI requests or repeat the live exercises.

The [proposal wording check](../../src/contracts/aar-action-checks.ts) was applied offline to the 36 original proposals from the seven reports. Only B's fourth question in the shorter draft was flagged. Neither edited report in D triggered the check. It does not test the meaning of every link, as the two different reviews in D illustrate.

## Form B limits

[Form B](../form-b-alignment.md) calls for AI within the web workflow, role-specific delivery, a facilitator's decision and a report based on the exercise. It does not require an AI helper to invent a new update during play. The [generation rules](../../src/server/generation-content.ts) combine model-written background and messages with controlled events, role questions, criteria and follow-up conditions. A clear new method can meet a condition. Silence or an unrelated reply must not be taken as permission to choose the second option.

These checks add evidence for FB-07 to FB-10 and controlled testing for FB-11. They do not replace the document and extraction comparisons, a human judgement of whether an alternative is reasonable, observations of SME usefulness, formal facilitator sign-off or the candidate's submission. They do not establish that any participant has performed a live recovery, that a plan is defective or that an SME meets a Cyber Trust requirement.
