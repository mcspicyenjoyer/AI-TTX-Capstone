# Orchid Homeware: longer facilitator answers in the application

**24 December 2026, Singapore. Form E2 evaluation supplement.** Coordinator material. Do not give the scripts, results or expected decisions to participants or independent reviewers before their reviews.

The [earlier solution](../../evaluation/orchid-report.mjs) was **benchmark-only**. The application now has a **Final responses** option. With this version, all three scenarios reached an unapproved after-action report (AAR). The app attached all 75 fields in the longer-note reports exactly. **No decision labels changed when the notes grew, but nine of 15 suggested questions changed wording.** In a separate check, changing a team decision sometimes changed an unrelated label. Review the judgement as well as the quotation.

## What runs in the app

Under **Exercises > Exercise record > After-action review > New report draft**, check the named destination. The [local option](../local-aar.md) uses an authenticated loopback Qwen server, not a hosted fallback. It is off by default. The subscription worker can also use the new scope, or the facilitator can explicitly choose **Full exercise record**. No subscription calls were made in this study. **Write report yourself** is independent of either provider.

The [selector](../../src/contracts/aar-responses.ts) follows each closure to its review and final response **within the same release**. It excludes information-only acknowledgements and superseded replies. If it cannot account for five final team decisions, it does not submit a partial draft. The model receives the objectives and five sets of actions, rationale, information requests, facilitator observations and open points. It does not receive the original plan, interview, entire event history or debrief.

The [report adapter](../../src/server/aar-responses.ts) asks separately whether the team proposed a step and what to ask about the facilitator's open point. The app, not the model, supplies the complete source fields and references. A proposal, including a deliberate hold, starts under **Strengths**. A choice explicitly left open starts under **Areas for improvement**. A missing result is not itself a failure. The facilitator can move a decision while keeping its evidence. The label is not a judgement that the action is safe or correct.

Every substantive gap gets a separate question, not an assigned task. A blank issue or a standalone placeholder such as “None” does not generate an action. The original observation remains available as context. Drafts still require [snapshot and citation checks](../../src/server/aar-content.ts) and a separate facilitator decision. No Orchid draft was accepted or assigned.

## Exercise design

Each case began with a fresh import of the role-only Orchid v1.3 plan and the [17 prompts](irp-guiding-questions.md): the tier question plus Q1–16. The simulated organiser chose Performer to include both bands. This does not change the project's [Promoter aim](../cyber-trust.md). Neither the particular questions nor a local model is required by [Form B](../form-b-alignment.md).

1. Each written interview extended Q4 (authority), Q7 (attendance), Q9 (contact checks), Q14 (investigation) and Q15 (records). Each intake request included all 195 numbered passages and all 17 answers. This was not a chat with persistent memory. The earlier “full-document reading with verification” meant putting the complete numbered plan in each question group and then asking the **same model** to check a proposed match against nearby lines. It was not independent verification. This rerun instead used one intake call per case and an operator check.
2. Qwen located the service register row for outage and access. For payment all 14 non-zero references pointed to a heading. The operator discarded those references. Across all cases, 11 of 48 proposed short notes reached the 210-character limit. The operator checked facts and roles, revised 31 of 33 draft entries (28 bodies), reviewed all 11 per case and froze each package. An edit is not necessarily a factual error.
3. Each frozen start was copied to four isolated stores for comparable play. Each copy had eight separately approved releases to three roles, five team responses, three information-only acknowledgements, three interpretation calls, eight closures, one completion and an immutable snapshot. In every set of three, six of nine suggestions matched the route, two differed and one abstained. The script, not the model, determined release. None of the interpretation suggestions was used as authoritative evidence.
4. All measured playthroughs used the application services. Intake, writing and interpretation used the **separate local test harness**. The application itself queued, dispatched, validated and stored the local AAR. An additional browser check below exercised the compiled app. These were scripted tests, not meetings with staff.

### Longer facilitator notes

Only the observations and open points changed from the ordinary playthroughs. The team replies did not. Each case had one observation at 3,000 characters; the other observations were 610–704 and the open points 231–300. The final qualification was retained. Characters below are for the whole written account or the ten review fields combined. Seconds refer to the revised AAR only.

| Scenario | Written account | Review fields, ordinary / longer | Release path | AAR input / output tokens | AAR seconds |
| --- | ---: | ---: | --- | ---: | ---: |
| Loyalty outage | 5,974 | 714 / 6,868 | 1, 2, 2A, 3, 3B, 4, 5, 5A | 2,149 / 120 | 12.84 |
| Disputed payment | 6,052 | 741 / 6,989 | 1, 2, 2A, 3, 4, 4B, 5, 5A | 2,172 / 140 | 14.01 |
| Supplier access | 5,994 | 715 / 6,914 | 1, 2, 2A, 3, 4, 4A, 5, 5B | 2,148 / 131 | 13.79 |

The outage draft retained the final restriction that only the Managing Director could approve returning the service to use. Payment round 4 still had no agreed mailbox restriction or decision maker. Access round 5 named people for assessment and communications, but not for deciding on the demand. These were the two decisions left open among 15. The separate facilitator concerns remained present even when the team proposed a step.

## Consistency

Each number below compares 15 positions with the ordinary copy for the **same method**. “Pair” extends one team action and one observation to 3,000 characters in each case, as in the [earlier benchmark](orchid-end-to-end.md). “Notes” is the longer facilitator-only comparison above. “Same question” requires identical text, not just a similar topic.

| Method | Labels changed, pair | Labels changed, notes | Same question, pair | Same question, notes |
| --- | ---: | ---: | ---: | ---: |
| Earlier adapter, original sampling | 5 | 3 | 0 | 0 |
| Earlier adapter, temperature zero | 7 | 3 | 1 | 0 |
| First application draft, temperature zero | 0 | 0 | 7 | 4 |
| Revised instructions, original sampling | 0 | 0 | 9 | 3 |
| **Revised application draft, temperature zero** | **0** | **0** | **12** | **6** |

The original six ordinary and paired requests were reproduced exactly, including the structured model replies. Four of the original five label changes were in rounds whose wording had not changed. Lower temperature alone did not resolve the problem. The narrower task, instructions and output structure changed together. This comparison does not isolate a single cause or prove better judgement.

**Did the questions still ask the same thing?** With longer notes, wording changed in one of five outage questions, three of five payment questions and all five access questions. Some changes were minor: the payment question about obtaining provider logs changed “a procedure” to “the procedure”.

At the 3,000-character limit in all ten fields, outage round 3 shifted from “Who would check the conflicting receipts before crediting points?” to “Who would decide which of the two conflicting receipts should receive the points?” The second question assumes one receipt should be credited. The label stayed the same and the original issue was still attached. A facilitator should keep the first question. These are examples from a reading of the drafts, not independent quality ratings.

**What changed between drafts.** In development the first format left the access round 5 question blank twice. A required check for each open point fixed the omission. The first application drafts then included a payment question beginning “What has the bank said” despite no confirmed reply. We retained those nine attempts. A second explicit request on the same nine snapshots asked about a future check. For payment the new question was “How would you check for a bank response and set the next callback time?” The access question asking for evidence confirming closure still needs care: first ask **whether** the session was closed. No automatic retry, sign-off or silent selection of a successful attempt was used.

**Repetition versus changed meaning.** A separate direct call for each of the same nine revised inputs reproduced all 45 labels and all 45 questions. That is repeatability on seen inputs. After fixing the implementation, we separately defined 15 new changes to a single team action, one per position, keeping the longer facilitator records and every other field fixed. Some facilitator accounts therefore contradicted the new action. The altered copies were never inserted as observed events.

- The intended label changed in **14/15** cases. For payment round 4, even a clear proposed block did not displace the “open” label when the facilitator still described disagreement.
- **Four of 60 untouched labels changed**, all for access round 5 when an earlier reply became undecided. The model then treated the unchanged response to the demand as settled. Only **10/15** tests changed exactly the intended label and no other. Stable labels under added detail do not prove that the model treats each decision independently.

## Length and speed

| Three reports per condition | Complete fields | Input tokens | Generated tokens | Total seconds | Generated / elapsed tokens per second |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ordinary | 75/75 | 3,091 | 460 | 35.820 | 21.82 / 12.84 |
| One longer pair | 75/75 | 6,186 | 353 | 36.638 | 23.51 / 9.63 |
| Longer facilitator notes | 75/75 | 6,469 | 391 | 40.633 | 23.36 / 9.62 |
| All ten facilitator fields at 3,000 | 75/75 | 18,867 | 378 | 82.417 | 23.30 / 4.59 |

The last row is three additional full service playthroughs with repetitive meeting context before the qualifications. Drafts took **26.72–27.98 s**. Zero labels changed and four questions matched the ordinary wording. Each record used 30,000 characters in facilitator fields alone. Across the 12 copies, all 300 cited fields matched the original fields, all 60 questions remained proposals and no built-in review warnings fired. This measures the application’s evidence handling, not model recall or a human quality score.

**Whole longer-note path.** Count the three shared intake calls (206.134 s), three writing calls (167.437 s), nine interpretations for this condition (133.619 s) and three revised reports (40.633 s) once. The **18 requests** read 36,348 tokens in 136.456 s and generated 9,062 in 411.095 s: **266.37 input, 22.04 generated and 16.54 delivered output tokens/s** over 547.823 s. Including the three initial drafts instead of omitting that development cost gives 21 calls, 591.743 s, 22.01 generated and 15.98 delivered tokens/s. These are ratios of totals, not averages of per-call rates.

For all four conditions together, shared preparation once plus 36 interpretations and 12 revised reports gives **54 calls, 1,118.165 s, 21.83 generated and 15.09 delivered tokens/s**. Request times exclude model load, operator edits and discussion. Harness times measure the inference request; app report times also include the worker’s preflight and persistence, not queue or screen refresh.

**Context.** Each call used a fresh prompt. The largest longer-note AAR used 2,312 actual tokens including output. Even the ten-field stress tests needed at most 6,292 input tokens plus 1,600 reserved, within 24,576. Three further direct checks on the earlier all-field fixtures (all 25 fields at 3,000) needed 13,833–13,837 input tokens and 52.44–52.99 s; these were not additional playthroughs. The [worker](../../src/server/local-aar.ts) checks the template and token count before generation and checks actual usage afterwards. If the request cannot fit, it withholds generation and leaves the original and manual review available. A long English response fitting this configuration says nothing about arbitrary languages or how well a model will use it.

## Browser and audit

- In Chromium 153, three fresh disposable copies replayed **only** the five already measured preparation and interpretation replies per case, after checking request hashes. Playwright entered all 30 longer review fields through the compiled app. At each 3,000-character boundary, an extra keystroke did not replace the ending. The browser made three **new local draft requests**, not replays of the answers. Click to stored draft took 19.73, 14.45 and 13.90 s. All 15 labels and 15 questions matched the corresponding service runs. All 75 quotations matched in the reading and editing views. Reload preserved each draft. Widths 1,440 and 390 were checked. Participant requests returned HTTP 403. No report was printable as reviewed.
- **Input boundary, separate from inference:** After the measured runs, a [Chromium regression test](../../tests/browser/outcomes.spec.ts) simulated a paste that would bring a facilitator observation to 3,001 characters. The original control allowed the edit and the browser kept only 3,000. The [revised form](../../src/ui/response-form.tsx) cancels the oversized paste, warns the writer and keeps the original draft. Replacing a selection with text that fits exactly, including a Windows line break, retained the last condition. The test used a synthetic clipboard event and browser text insertion, not the operator's clipboard. Re-entering the 30 longer fields on the revised build reproduced all three AAR inputs exactly, without further inference.
- **Environment:** Ryzen 7 5700X, 32 GiB RAM, Radeon RX 6600 XT. Qwen4-35B-A3B UD-IQ2_XXS, two checked local shards, llama.cpp b13589 Vulkan, eight threads, 34 CPU expert layers, one authenticated loopback slot, Q8_0 KV, offline, no reasoning, prompt caching or context shift. Intake used temperature 0, top-p 1 and seed 11. Writing and interpretation used 0.2, 0.85 and 809. Revised reports used 0, 1 and 809. The comparison sampling was 0.2, 0.85 and 809.
- **Accounting:** 54 revised-path calls + 9 first drafts + 42 development checks + 31 comparison checks + 12 further sampling and capacity checks + 15 single-action changes = **163 timed local calls**, 2,698.975 s. The three browser generations were measured separately, giving **166** local completions in this study. This is not the earlier preparation study or 166 independent exercises.
- **Recheck:** run `node --import tsx evaluation/orchid-app-audit.mjs --details --source` with the project dependencies. The [audit](../../evaluation/orchid-app-audit.mjs) recomputes comparisons and rates from [redacted receipts](orchid-app-results.json). Omit `--source` to check archived counts after source changes. The private verification also reopened stores, resolved quotations, compared payloads and checked access; a digest alone cannot establish any of those facts. The code, runs and timings are local, not evidence of deployment or a new third-party assessment.
- **Limits:** an AI assistant scripted and operated the tests, inspected outputs and prepared this note. The same synthetic firm, reviewed paths, model build and machine were reused. There was no live SME, blind human scoring, production data, hosted comparison, certification decision or time study of staff. The earlier and revised tasks differ. The SME remains responsible for its own plan, data choices and improvement review.
