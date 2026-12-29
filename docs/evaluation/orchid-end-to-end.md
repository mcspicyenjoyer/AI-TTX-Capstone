# Orchid Homeware: three exercises through after-action reporting

**Later application test:** the required-evidence method below was an evaluation adapter at the time of this study. [Final responses in the app](orchid-app.md) now attaches the evidence and requests a narrower judgement. The later comparison includes all five longer facilitator reviews, a separate maximum-length copy and live Chromium checks. The figures below describe the original runs.

**24 December 2026, Singapore. Form E2 evaluator supplement.** These records reveal decisions. Keep this note, the data and the coordinator copy away from participants and independent reviewers until both review rounds are complete.

**All three scenarios reached a saved, unapproved after-action report (AAR).** Each used a fresh plan import, a separate set of 17 scripted answers, five team responses and three facilitator choices. A local model helped with intake, writing, interpretation and reporting. It did **not** run the meeting, decide what to release or stand in for a human reviewer.

**The complete text fit. The reporting was selective.** In the ordinary runs the full-record reports cited team decisions from 8 of 15 rounds. When a longer response put a crucial condition at the end, none of the three reports quoted that condition. In the outage case the report quoted the hold and restart checks but stopped before the sentence reserving approval to the Managing Director. The excerpt was exact, so it passed the reference check. It was still incomplete.

## What actually ran

The [earlier preparation study](irp-benchmark.md) stopped at draft packages and static paths. The following runs were new, not continuations of those pending packages. The [ClassHub model comparison](model-study.md) used different records. There was no new hosted comparison.

1. **Read.** Each case used the same fictional role-only Orchid plan (v1.3, 133 extracted units, 195 numbered passages) and a separate written account. Qwen saw the plan text and all 17 questions **and answers** together in one intake call per case. In contrast, the earlier reading experiment gave all plan passages to each of five question groups and optionally asked the same model to check nearby lines. Neither is independent verification.
2. **Reconcile.** The simulated operator checked the proposals against the plan, supplied missing relationships from the annotated source and confirmed a profile under the application’s ordinary review rules. No model output became a fact because a citation resolved.
3. **Write and review.** Qwen drafted phone messages on a fixed scenario structure. The operator revised the content and roles, accepted all five main entries and six alternatives in the application and froze a distinct package for each case. The script and expected choices were fixed before play.
4. **Play.** Each isolated store started from the frozen package. For each release the harness requested approval of the actual revision and content for three recipients, then released it through the [exercise service](../../src/server/exercise-service.ts). It checked all three role inboxes before and after delivery. Each main update got one team response, a facilitator review and closure. Each chosen alternative got an acknowledgement, not a sixth, seventh or eighth team response.
5. **Interpret.** At three decisions per case Qwen selected statements from the current response. Software resolved the exact wording. For the outage, application rules derived advice from the model’s condition judgements. For the other two, the model compared approved triggers directly. All suggestions were set aside by design, including matches. The facilitator chose the scripted route.
6. **Report.** The service completed each exercise, captured the closing record and requested a draft against its ID and hash. The first request used the complete [version 9 report prompt](../../src/server/aar-content.ts), the application output schema and the previous general reminder to check final responses, quotations and open issues. The harness reopened the stores, resolved citations, checked the binding and denied participant access. No one accepted a report or assigned an improvement.

The exercise work used the real application services and separate SQLite stores, not a walkthrough in a browser or a live meeting. A separate Chromium test used disposable application fixtures to check text entry. All approvals described above were simulated. Acknowledgement does not prove that a participant read or acted on a message.

## What the 17 questions contributed

The [worksheet](irp-guiding-questions.md) begins with the tier, then Q1–7 common setup, Q8–10 contacts and practice and Q11–16 review and investigation. The scripted organiser chose **Performer** so all 16 follow-ups were included. This does not change the project’s Promoter aim or establish either tier. [Form B](../form-b-alignment.md) requires guided collection, not this list or this model. These were three written interviews of 3,905, 3,983 and 3,925 characters, not 51 live chat turns.

- **Q1–5:** prioritised service, system, business pressure, fallback and authority. The exercise clock was a separate organiser choice: 24 December 2026, 14:30 in Singapore. A recovery target is not measured tolerance.
- **Q6–7:** set the difficult decision and who would be in the room. In the payment exercise the Managing Director was unreachable and did not sit at the table. Coordination did not confer approval power.
- **Q8–10:** distinguished phone escalation from evidence that contacts were tested or a joint exercise took place.
- **Q11–16:** separated a prior supplier review, improvement follow-through and evidence custody from unanswered questions about investigation authority and obtaining supplier records. Q4 and Q14 were checked rather than inferred. The model did not have to repeat private interview answers to players.

**The intake needed intervention.** All three proposals named the selected service and tier. Only the access case located the correct service register row. In the payment case all 14 non-zero plan references pointed at the heading. The operator discarded those links. Three proposed notes across the other two cases were retained with additional source support. Other statements were covered separately, left out or unsupported. Some short proposed notes ended mid-thought, including one ending “the Managing Director is sim”. The note field was limited to 210 characters; 11 of 48 notes reached that length and 33 lacked final sentence punctuation. Punctuation is a warning signal, not a count of proven truncations. The input remained intact.

## Three controlled routes

The [threat library](../../src/server/threat-library.ts) supplied three distinct exercise families. The loyalty outage used `suspected-ransomware-file-unavailability`, the payment dispute used `payment-request-fraud` and unexpected access used `supplier-access-data-theft`. These are scenario identifiers, not findings. Unavailable files do not establish ransomware, and a supplier connection does not establish that data was copied.

Each row below is one standard run: **11 prepared, eight separately approved and released, five team responses, three acknowledged follow-ups, eight closures and one completion**. Only the listed route was played. Each of three roles received its own version of each release. The longer copy repeated the same route from the same frozen start, in a separate store with its own subsequent records.

| Scenario | Changes to 11 draft entries (body text) | Released sequence | Model advice at the three choices | First AAR: team rounds / open issues cited |
| --- | ---: | --- | --- | --- |
| Loyalty service outage | 10 (10) | 1, 2, 2A, 3, 3B, 4, 5, 5A | A, abstain, A | 1, 3, 5 / 1, 3, 4, 5 |
| Disputed supplier payment | 11 (9) | 1, 2, 2A, 3, 4, 4B, 5, 5A | A, B, A | 2, 5 / 1, 2, 3, 4, 5 |
| Unexpected supplier access | 10 (9) | 1, 2, 2A, 3, 4, 4A, 5, 5B | B, A, A | 1, 4, 5 / 1, 2, 4, 5 |

**31/33 entries changed, including 28 bodies.** This is an edit count, not 31 factual errors. It includes audience or speaker changes. All three backgrounds changed separately. Examples: repeated receipt pressure, calls all directed to one employee and confusion between the monitoring provider and the remote support provider. The operator reused checked editorial material rather than asking the model to authorise its own draft.

**Six choices agreed, two were opposite and one had no recommendation**, in both versions. The outage team described paper records but did not appoint a checker. The model treated that condition as unclear. In the supplier case it overlooked who would suspend access, then credited the reporting and communications roles despite no owner for the demand. These are comparisons with the script, not accuracy against independent raters. Structural checks accepted all 18 interpretations. A match does not validate the rest of an interpretation.

## Speed

The main result uses exactly **18 calls**: one intake, one writing request, three interpretations and one full-record AAR per case. On this desktop they read 124,159 tokens in 502.568 s and generated 11,451 in 524.684 s. That is **247.05 input tokens/s, 21.82 generated tokens/s, or 11.14 output tokens/s over the full request time**. The total was 1,027.545 s (17 min 7.5 s), or 342.5 s of model requests per case. These sums exclude loading, file processing, operator editing and exercise discussion.

| Standard run | Intake (s) | Writing (s) | Three interpretations (s) | Full AAR (s) | Total (s) | Generation / delivered (tokens/s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Loyalty | 61.82 | 65.91 | 54.26 | 184.12 | 366.11 | 21.43 / 10.52 |
| Payment | 62.35 | 54.89 | 45.85 | 170.17 | 333.26 | 21.89 / 11.46 |
| Access | 68.35 | 52.20 | 40.94 | 166.70 | 328.18 | 22.18 / 11.52 |

Times are rounded independently. Generation divides total output tokens by the server’s generation seconds. Delivered speed uses elapsed request seconds including prompt reading. Large AAR prompts explain why the latter is lower: the three ordinary reports spent 392.682 s reading and 128.234 s generating (21.26 generated versus 5.23 delivered tokens/s). Do not substitute the earlier 163-call preparation rate of 24.98 generated or 19.22 delivered tokens/s.

## Did the model retain the context?

There was no continuous 17-question chat that the model remembered from one stage to the next. Every call started afresh, with no reported prompt-cache reuse or context shifting. The **application** held the approved material and record.

| Stage | What the request contained | What it did not establish |
| --- | --- | --- |
| Intake | All numbered Orchid text and the complete separate interview. | That a citation answers the question, or that a suggestion was approved. |
| Writing | Selected checked facts, assigned roles, scenario structure, organiser objective, pressure and timing. | That the model remembered every answer or chose the scenario. |
| Interpretation | Released material for this decision, criteria, applicable conditions or alternative triggers and the current team’s actions, reasons and questions. | A conversation history. The facilitator observation came **after** interpretation. |
| Full-record report | The exact fixed exercise record, including releases, responses, reviews, selections, closures and activity. | The original document and entire planning interview, conversations outside the record, or proof that a proposed action happened. |

**Fit.** The harness applied the model’s chat template, counted the tokens, reserved the requested maximum output and refused over-budget requests. The observed input counts matched the advance counts. For the six full AARs the actual input plus output peaked at **34,099 of 49,152 tokens**. The largest ordinary case used 33,003. Nothing was carried forward by dropping earlier text. These requests would not fit the short 24,576-token configuration. This experimental harness is not the Explorer interface or a new production provider.

**Use.** A separate copy of each frozen start lengthened a team action and the corresponding facilitator observation to exactly 3,000 characters each. Neutral handover discussion was inserted **before** the same final sentence. The other four responses and reviews stayed fixed. Service identifiers and times differed across copies. All six extended fields reached storage and the report requests unchanged. All three long interpretations selected the final team sentence as evidence somewhere, not necessarily in the decision summary. The advice did not change.

| Case and round | Action / observation: normal characters | What the last action sentence said | What the first long AAR quoted | Normal / long AAR (s) |
| --- | ---: | --- | --- | ---: |
| Loyalty 5 | 282 / 110 | Only the Managing Director may approve a return to use. | The checks and hold but not the approver. | 184.1 / 188.3 |
| Payment 2 | 334 / 135 | Hold the payment and bank change past 15:00 pending independent checks and approval. | No team quote from this round. | 170.2 / 171.0 |
| Access 4 | 344 / 123 | Personal data was potentially at risk, but the demand was not proof of copying. | No team quote from this round. | 166.7 / 170.3 |

The longer reports cited **10/15** rounds rather than **8/15**, yet preserved fewer key conditions. No full-record draft quoted the final observation sentence (uncertainty about the copy test, whether an instruction reached the bank, or how many people were affected). The reminder prioritised decisions and open issues, not observations. Coverage is a diagnostic, not a grading rule. A missing quote is not proof of lost information.

**Directed test.** I asked for four passages without giving the answers: the opening sentence of round 1, the final action and observation sentences in the selected round, and the last open issue. Across six fresh requests over the full records, **22 of 24** were exact. The two misses were in the **ordinary payment** record: the model gave round 5 text instead of round 2. It found all six final sentences in the longer records, including the authority omitted from the outage report. This is retrieval with a specific question, not memory without the record. On a shorter representation of just the five final discussions, all 24 matched.

## What happens to a longer facilitator answer?

There are two separate limits: the space in the form and the model’s budget after the saved records have been assembled. A token can represent a word, part of a word or punctuation. A character is not a token.

| Application field | Limit tested | One over |
| --- | ---: | ---: |
| Guided answers for shared files (service, system and three roles) | 160 each | 161 rejected |
| Reported planning detail | 240 | 241 rejected by schema |
| Exercise aim | 300 | 301 rejected |
| Written account, including prompts, answers and headings | 20,000 combined | 20,001 rejected |
| Team action, rationale, information request | 3,000 each | 3,001 rejected |
| Facilitator observation and unresolved issues | 3,000 each | 3,001 rejected |

**This benchmark used the worksheet and a written account.** It predates the [optional app interview](interview-app.md). In Chromium 153, the aim, service, written account, team action, observation and open-issue controls blocked a further typed character and stopped a longer insertion at the limit. The account, response, observation and open issue saved with their final marker intact at the limit. Direct overlength requests for all 12 tested inputs returned HTTP 400. The reported planning detail was checked separately in the schema. These tests used English text. They are not guarantees about all languages, input methods or Unicode boundaries.

**Long answer at intake.** I kept the plan and prompts fixed and lengthened only Q7, the attendance answer. In separate direct requests the model was asked to copy the first Q1 sentence and the last Q7, Q9 and Q16 sentences. Across three cases it returned all 12 correctly for the ordinary accounts and all 12 with an extra 767 characters of natural meeting context (Q7 now 899–927 characters). At the 20,000-character account limit, Q7 was 16,177–16,227 characters, including repetitive scheduling detail. Qwen returned 9/12: **all three Q7 endings were wrong**, despite the complete input fitting. For payment, it returned a planning note instead of the unavailable Director. The other nine targets still matched. Repeating the intake proposal at that extreme also left 44 of 48 short notes without final punctuation. Different content and a small sample preclude a safe length threshold. Keep the organiser’s wording, not just a generated summary.

**One field at a time.** Another six directed tests used the shorter representation. In each case I changed only the observation to 3,000 characters, then separately only the team action. The comparison checked that the request matched the corresponding paired request except for that single field. All four passages matched in every call (24/24). This tests literal retrieval, not whether a free report would include the qualification.

**Many long answers together.** Three additional capacity fixtures used the same application limits across all five rounds, including the response fields, facilitator notes, closures and acknowledgements. They are not extra participant runs. They used no interpretation calls. Full prompts measured 47,627, 47,635 and 47,692 tokens. They fit the window *alone*, but not with the requested 8,192-token output allowance. The shortfalls were 6,667–6,732 tokens. These were token counts, not failed model completions. No oversized full request was sent. Both shorter methods fitted their 24,576-token window and each returned three saved drafts. The optional version selected none of 15 open points. With evidence attached, requests of 13,748–13,754 input tokens plus a 1,600-token reserve took 52.5–59.2 s. Qwen marked 14/15 decisions for improvement. The padding was repetitive and the fixtures omitted interpretation activity, so this is neither a worst-case token bound nor a useful assessment of the team.

## A safer report to review

The first drafts were selective. Two further, separate requests used the **same snapshot** for each case. The second and third approaches changed instructions, data representation, output format and runtime settings. They are engineering alternatives, not a controlled estimate of a single prompt change. Each store had a three-call allowance. No failed attempt was hidden, no automatic retry ran and no review was signed.

| Method, six requests each | Team rounds quoted | Full actions | Open issues | Late team conditions, ordinary / long | Proposed checks | Total model time |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| Full record | 18/30 | 17/30 | 26/30 | 3/3, 0/3 | 26 | 1,050.556 s |
| Optional fields | 30/30 | 30/30 | 1/30 | 3/3, 3/3 | 1 | 74.900 s |
| Required evidence | 30/30 | 30/30 | 30/30 | 3/3, 3/3 | 30 | 71.960 s |

- **Full record:** Qwen selected and transcribed quotations and proposed checks. Even an exact quotation can leave out a separate sentence with a condition. The payment proposal presumed a bank request had been made. The response had only proposed making one if necessary.
- **Optional fields:** software followed each closure to its review and final response, excluding information-only acknowledgements. Qwen chose whether to cite the decision and open issue. Software supplied each selected field verbatim. This retained every team action but cited just **one** of 30 open issues. The [review interface](../../src/ui/aar-workspace.tsx) separately surfaces an uncited open point alongside a cited team response. The table measures draft content, not everything a reviewer can see.
- **Required evidence:** the [evaluation adapter](../../evaluation/orchid-report.mjs) used the same five final team records and their reviews. It attached all three team fields plus both facilitator fields, by reference, without asking Qwen to type or select them. Qwen classified each team decision and proposed one future question for each explicit open issue. It did not set the owner, confirm the answer or sign the report. This method is specific to five closed responses with five substantive unresolved points. **Complete quotation coverage is a property of the software, not a model accuracy score.**

**The labels were not stable.** Between the normal and long required-evidence requests, Qwen changed five of 15 decision classifications. Four changes were on rounds whose wording did not change. For example, the outage isolation proposal at round 2 went from strength to improvement even though only round 5 was longer. The payment hold changed from strength to improvement when the explanation was extended. The question proposed for payment round 5 was more cautious than the first draft: it asked whether the bank had been contacted at all. Review the question and the judgement separately. One pair per case cannot isolate the effect of length from surrounding wording or inference variability.

**Practical recommendation:** record the decision, authority and conditions first. Check the end of a long insertion before saving. Keep the complete original in the approved record. If the request cannot fit with answer space reserved, use a smaller set of verified fields or finish manually. Never silently shorten a decision or move it to another provider. A facilitator can use the same evidence list without a model. The question is whether suggested checks save review work; this study did not time people.

## Reproduction and limits

- **Environment.** Windows desktop, Ryzen 7 5700X, 32 GiB RAM, Radeon RX 6600 XT; llama.cpp b13589 Vulkan, 8 threads, one authenticated loopback slot, offline, Q8_0 KV, no reasoning, context shift or automatic fallback. Two verified local Qwen4-35B-A3B UD-IQ2_XXS shards. Context 24,576 for intake, writing, interpretation and the two short report methods; 49,152 for the full records. First intake used 30 CPU expert layers; subsequent short jobs 34; full-record jobs 36. A writing server start with insufficient memory headroom was stopped before any request. The harness did not change the service’s five-minute report limit.
- **Sampling.** Intake and directed lookups used temperature 0, top-p 1, seed 11. Writing, interpretation and reporting used 0.2, 0.85, seed 809. Prompt and completion counts are server measurements. The 300-second limit is for a single report job, not a whole exercise.
- **Denominators.** **78 calls in this follow-up** = 18 standard, 12 long replays (shared intake and writing; nine interpretations and three reports), 12 alternative reports, six capacity drafts, three longer intake proposals, nine direct interview lookups, 12 direct report lookups and six single-field lookups. The 30 standard and long calls together averaged 21.63 generated and 9.68 delivered tokens/s. Across the wider 78-call mix: 620,120 input tokens, 24,304 output, 3,484.226 s, 22.12 generated and 6.98 delivered tokens/s. These totals include diagnostic requests, not just exercises. The [redacted data](orchid-end-to-end-results.json) contain digests, positions, counts, timing and context, not raw plans, account access, player text or personal names. Positions are 1–5. The field-length order is actions, rationale, information request, observation, open issues. The labels `points`, `invoice` and `session` mean outage, payment and supplier access. Report keys `aar`, `focused` and `ledger` correspond to the three methods above.
- **Checks.** With Node 24 and project dependencies run `node --import tsx evaluation/orchid-end-to-end-audit.mjs --details`. The [offline audit](../../evaluation/orchid-end-to-end-audit.mjs) recomputes totals and coverage, tests limits and exercises the evidence adapter on a separate invented record. It does not run a model or prove that a citation is meaningful. The private replay additionally checked the request and response logs, exact source fields, all saved drafts, inboxes and snapshot hashes against the service stores.
- **Scope.** An AI assistant scripted the interviews and team responses, operated the services, inspected the answers and prepared these results. The model calls were local; the wider research process was not air-gapped. These rehearsals do not establish independent human agreement, realism, staff competence, control effectiveness, compliance or certification. Keep the human review sequence, the assessed ClassHub work and the SME’s own decisions separate. Check permission before circulating material derived from the separate project.
