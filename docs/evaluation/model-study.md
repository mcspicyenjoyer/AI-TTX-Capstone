# Local and hosted inference in ClassHub

**Evaluator supplement to Form E2 | 22–23 December 2026 (Singapore).** All organisations, cases, participants and actions are fictional. This file discloses outcomes. Keep it, the figures, the raw drafts and the presentation away from reviewers until the initial and contextual decision reviews have both been returned. No external publication, exercise approval or SME rating is implied.

## Question and comparison

Can an organiser complete a local technical tabletop exercise through a saved after-action report (AAR)? Can a local model simply replace the hosted model in the existing workflow? These are separate claims. A successful supervised workflow is not evidence that the unmodified model can produce an entire exercise unaided.

The earlier [CPU study](model-benchmark.md) compared a different application, CTM TTX Explorer, and ran a limited transfer check. Its 16,384-token limit describes that configuration only. It did not attempt unabridged capstone AAR inference. The study below used new inference, the capstone's application rules and longer contexts. Explorer supplied model files and the structured-request adapter (checkout `4121c38`; the adapter file was unchanged from `342e0fb`). No application was moved to a different production provider.

**Result.** The tested GPT configuration produced outputs eligible for review on all 11 fixed tasks. The corresponding 4B, 9B and 35B counts were 5, 4 and 5. None of the local configurations produced an admissible extraction or exercise plan directly. With organiser input, application checks and a scripted team, all three local models contributed to exercises that reached a saved AAR. The local workflow did not operate unattended.

**Choice on this desktop.** Prefer GPT for open-ended first drafts when the destination is permitted. Where inference must stay local, 35B processed an entire closing record in a single call. The smaller models needed changes to the reporting task to meet the service deadline. They can be useful for short, structured steps, but the application or organiser must supply more of the structure. No configuration established an advantage over a facilitator working without AI.

[First attempts](#matched-results) | [Reports on the same records](#after-action-reports) | [Supervised exercises](#supervised-delivery) | [Remaining evaluation](#interpretation-and-remaining-evidence) | [Reproduction](#reproduction)

## Design

- **Fixed cases.** Reconstruct the initial model inputs from two closed ClassHub trials at capstone revision `c1889d7`: [14 December](validation-report.md#iteration-7-integrated-rehearsal) and [15 December](classhub-alignment-10.md). Include one extraction because the second trial reused it, two plans, three initial interpretations per trial, and the two complete report records. Plans and reports start from the archived profile or snapshot, not from earlier experimental outputs. Both trials concern the same education centre. The extra AAR is the closing record from the first new local exercise, not a third organisation.
- **Matching.** Compute SHA-256 over the UTF-8 JSON array [instruction, prompt, schema], without extra whitespace. Hash the ordered JSON array of [case ID, digest] pairs. All eleven primary identities were fixed first. The additional report was conditional on completed play and pinned before comparison. The interpretation inputs retain the original disagreement, not the later revised reply. No subsequent facilitator decision, reference label or model answer was inserted into those inputs. The operator had seen earlier archived results. The internal dated protocol was not externally registered.
- **Endpoint.** An output must parse, pass the full requested capstone schema and pass the applicable [source](../../src/server/extraction-prompt.ts), [plan](../../src/server/generation-content.ts), [interpretation](../../src/server/interpretation-content.ts) or [report](../../src/server/aar-content.ts) checks. A valid abstention counts as accepted. Also check compilation, coverage and the [review warnings](../../src/contracts/aar-review-checks.ts) without representing a structurally valid draft as an approved report. No rejected, incomplete or interrupted attempt was replaced in the matched comparison. Display failure reasons at the first applicable check; this need not be the only defect.
- **Sampling.** One fresh GPT call per case. The first local attempt used seed 211; repeats at 397 and 601 are sensitivity checks. Within the base and two-report groups, the second seed reverses the order and the third rotates it. The first 4B AAR on the earlier record was attempted before the other 4B tasks. Systems were not randomised. The three runs of a given task do not create independent cases. No best-of-three estimates, confidence intervals treating labels as independent, or claims of statistical superiority.
- **Scope.** Different synthesis tasks, adaptive engineering methods, archived results, new fixed-input trials and integrated service rehearsals are separate. A model can pass a schema and still be wrong. Agreement with GPT does not establish correctness.

## System

One Windows 11 Home workstation (build 26300), AMD Ryzen 7 5700X, 32 GiB installed RAM, AMD Radeon RX 6600 XT (8 GiB; Vulkan reported 8,176 MiB), driver 32.0.21045.5002. Windows-native [llama.cpp b13589](https://github.com/ggml-org/llama.cpp/releases/tag/b13589), Vulkan backend. SHA-256 of the downloaded distribution: `3a6023b99fdf03e4f40356007d9c19c4f194820ef3d87931a271f5ea2f64b673`. All four existing model files were checked against their expected hashes. This was inference configuration and workflow design, not fine-tuning of weights. It was not a laptop test.

One authenticated loopback server, one model and one request at a time. Eight inference and batch threads, 1,024-token batch, flash attention enabled, no reasoning, context shift or prompt reuse. Sampling temperature 0.2, top-p 0.85. Other sampling settings retained the build's model-specific defaults. Memory-mapped loading, lazy reads and no repacking for 35B. Calibrate using unrelated inventory summaries and short llama-bench tests, not the study scores. Selection balanced observed prompt and generation rates with capacity. There is no claim of a global optimum.

| Model | Short / long context (tokens) | GPU layers requested | CPU expert layers, short / long | KV cache | Microbatch |
| --- | ---: | ---: | ---: | --- | ---: |
| Qwen3.5-4B Q4_K_M | 24,576 / 49,152 | 99 (all) | N/A | F16 | 512 |
| Qwen3.5-9B Q4_K_M | 24,576 / 49,152 | 31 | N/A | Q8_0 | 256 |
| Qwen4-35B-A3B UD-IQ2_XXS | 24,576 / 49,152 | 99 (all eligible) | 29 / 30 | Q8_0 | 1,024 |

The selection screen included 12 short microbenchmark configurations with three samples per operation, followed by 35 runtime configurations on three fictional inventory prompts each (4B: 3, 9B: 11, 35B: 21). One 4B test compared native CPU generation averaging 7.5 tokens/s with 64.8 on Vulkan. On the 9B long-context profile, requesting 31 GPU layers instead of 32 increased the median decoding rate from 6.9 to 23.2 tokens/s on the short inventory tasks. These short rates are not long-record performance estimates. The three chosen short profiles had median decoding rates of 58.9, 25.7 and 23.5 tokens/s, respectively.

The longer context was used for the unabridged reports. The Explorer adapter removes pattern, uniqueness and format checks from the local decoding grammar. For larger requests the experimental envelope checker used the measured server context, not Explorer's hard-coded 16,384-token ceiling. It retained model, completion, message, tool, token and JSON checks. The original full capstone validators were reapplied. Output ceilings were 12,288 tokens for extraction and drafting, 2,048 for interpretation and 8,192 for direct reports. Offline timeouts were 1,800 s for 4B and 9B and 3,600 s for 35B; 360 s for the separate reference cases. These extended timeouts are not the application's five-minute job expiry.

Hosted configuration: `gpt-6.1-sol` through the existing subscription, CLI 0.167.0-alpha.3.2. Medium reasoning and a 240 s deadline for planning, low reasoning and 180 s otherwise. The adapter transformed the provider schema. The local fixture checked the tool boundary before each request; it is not an operating-system sandbox. Twelve authorised requests with fictional data, including the additional report. No paid API or automatic fallback. A model alias does not pin hosted weights or imply the same tokenizer, sampling or compute budget as local inference.

**Clock definition.** Elapsed milliseconds around each provider invocation, excluding local loading, hosted preflight, application-level review and subsequent operator work. Hosted times include client and communication overhead. A fixed wait budget is not a latency target, and the two providers did not have equal deadlines. Adapted tasks use the elapsed time through expansion and validation, not the sum of successful sections only. Integrated session time includes repeated server startup and shutdown, not the operator's total elapsed exercise time. Timings include unsuccessful attempts unless noted. Median of an even set is the arithmetic mean of the middle pair. An admitted output within 300 s of warm invocation is a screening result, not proof it would beat the in-service deadline. The models ran sequentially under ordinary desktop load. Machine usage and network conditions were not experimentally fixed.

Wall-time variation was material. Processing the same 7,314-token 35B plan prompt took 23.9 s at seed 211 and 130.0 s in the later 397 session. The outputs also differed in length. One system-wide Windows reading during the slower session showed 6.87 GiB of dedicated memory and 0.60 GiB of shared GPU memory in use. This is not per-model or peak usage. There was no controlled baseline for concurrent desktop use, so differences between repeats cannot be attributed to the seed or a particular hardware bottleneck.


### Long-record timing screen

After observing the long calls, a separate screen used an unrelated list of fictional stock checks. The first pass considered about 12,000 input tokens. For each configuration, we added its measured prompt time to 1,500 divided by the observed generation rate to shortlist one alternative per model. The resulting projection was used for selection only. The next table gives **measured prompt times** at about 33,000 tokens on two calls per setting, not projected AAR latencies. The decode column gives the server's generation rate over the short replies, excluding the first token. The original configuration is the one used in the direct comparison. Each setting used a separate server with no prompt reuse.

| System | Setting | GPU / CPU experts | Cache | Flash | Batch / micro | Initial, s | Repeat, s | Decode, tokens/s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4B | Original | All / - | F16 | on | 1024 / 512 | 260.6 | 258.7 | 35.8 / 44.3 |
| 4B | Alternative | All / - | Q8_0 | on | 1024 / 1024 | 258.3 | 257.9 | 44.1 / 48.6 |
| 9B | Original | 31 / - | Q8_0 | on | 1024 / 256 | 303.3 | 301.6 | 7.5 / 8.0 |
| 9B | Alternative | 31 / - | Q4_0 | on | 1024 / 512 | 292.8 | 291.9 | 9.8 / 10.2 |
| 35B | Original | All / 30 | Q8_0 | on | 1024 / 1024 | 112.2 | 108.9 | 19.8 / 22.3 |
| 35B | Alternative | All / 32 | Q8_0 | on | 1024 / 1024 | 112.2 | 109.4 | 22.3 / 23.3 |

The short screen included eight 4B, nine 9B and three 35B settings. Before the longer trials, a check against the reported rates exposed mixed seconds and milliseconds in the first implementation of the selection statistic. We corrected the units, retained the superseded shortlist and verified the equation against all 20 receipts. This changed the 4B alternative from 512 to 1,024 microbatch tokens (70.780 versus 70.724 s estimated). That difference is too small to demonstrate a reliable advantage. Neither other alternative changed. No 33,000-token selection trial was run on the superseded list.

GPU is the number of layers requested; all denotes 99, not a claim that every weight was resident on the card. CPU experts is the number of layers with expert computation retained on the CPU. The two timing columns use seeds 211 and 397. These measurements do not isolate desktop load, the cache format, memory pressure or individual changes in configuration. They do not change the first-attempt comparison.

## Matched results

The first eleven tasks admit **11 GPT, five 4B, four 9B and five 35B outputs**. The additional report is excluded. The schema column counts well-formed responses satisfying the original contract before checks against the specific input. The time columns show medians for a task type, followed by the sum across all eleven attempts. The sum is not elapsed time for an exercise. It includes two alternative plans and two alternative reports, even when earlier steps failed.

| System | Schema | Admitted | By 300 s | Extract, s | Plan, s | Interpret, s | AAR, s | Total, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT | 11/11 | 11/11 | 11/11 | 106.7 | 123.2 | 13.1 | 34.4 | 503.3 |
| 4B | 8/11 | 5/11 | 5/11 | 242.9 | 128.0 | 12.9 | 414.0 | 1402.6 |
| 9B | 9/11 | 4/11 | 4/11 | 474.7 | 282.3 | 29.1 | 1205.3 | 3618.4 |
| 35B | 11/11 | 5/11 | 5/11 | 343.3 | 295.9 | 24.5 | 189.3 | 1459.7 |

Both GPT plans compiled into eleven entries with no automated coverage issue. The fresh GPT extraction had 27 entities and 34 statements. These are proposal counts, not confirmation that the plan was followed. The 4B extraction reached the 12,288-token ceiling. Its two plans assigned one person to incompatible functions. The 9B extraction supplied 74 statements but only 16 distinct statement keys. Both plans omitted all three decision points. The 35B extraction referenced an unavailable entity. Its plans did not supply the required ordered decisions. Neither a valid JSON document nor a longer token allowance was sufficient.

### Sensitivity to the waiting limit

The local offline limits exceeded the hosted deadlines. As a post hoc check, we counted only admissible outputs returned within the hosted time allowances: 240 s for an exercise plan and 180 s for every other task. For the [revised local method](#what-changed-in-the-local-workflow), the limit applies to the complete logical task, including assembly, not to each component call. As before, these clocks exclude setup. The first numeric column covers the eleven original tasks once. The second includes all measured seeds on those tasks. The third isolates the two reports from that same set. The additional AAR remains separate. GPT had one attempt per task, not three.

| Method / model | First, original tasks | All, original tasks | Original AARs | Additional AAR |
| --- | ---: | ---: | ---: | ---: |
| Direct GPT | 11/11 | 11/11 | 2/2 | 1/1 |
| Direct 4B | 5/11 | 15/33 | 0/6 | 0/3 |
| Direct 9B | 4/11 | 14/33 | 0/6 | 0/3 |
| Direct 35B | 4/11 | 14/33 | 0/6 | 1/3 |
| Revised 4B | 11/11 | 33/33 | 6/6 | 3/3 |
| Revised 9B | 11/11 | 33/33 | 6/6 | 3/3 |
| Revised 35B | 11/11 | 31/33 | 6/6 | 3/3 |

The only change to the first direct counts was on 35B, from five of eleven to four. All five admissible direct 35B reports on the original records took between 186.206 and 206.096 s. Each met the 300 s screen but missed 180 s. The first 35B report on the additional record took 151.276 s and met both. All 18 revised local reports on the two original records finished within 180 s, but used reduced evidence. These are classifications of observed times, not new measurements under enforced timeouts. The comparison does not equalise the generation method or the underlying compute.

### Comparison with the earlier CPU calls

The CPU pilot and the present study used the same six capstone interpretation inputs. The replay verified the ordered digest of their instructions, prompts and schemas. Each row below uses the six original CPU calls and the six direct accelerated calls at seed 211, **including failed outputs**. These are not the twelve shorter Explorer reviews. Only this subset had comparable capstone attempts on the CPU.

| Model | CPU admitted | Vulkan admitted | CPU median, s | Vulkan median, s | Paired reduction, s | Median time ratio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 4B | 5/6 | 5/6 | 109.2 | 12.9 | 97.7 | 8.12 |
| 9B | 2/6 | 4/6 | 142.0 | 29.1 | 114.5 | 5.16 |
| 35B | 4/6 | 4/6 | 103.7 | 24.5 | 80.7 | 3.99 |

The last two columns are medians of the six paired differences (CPU minus Vulkan) and ratios (CPU divided by Vulkan). In all 18 pairs, the later native request finished sooner. Only 9B admitted more interpretations, from two to four. The earlier CPU server ran in a container with a different build, memory limit, context, deadline and invocation path. These differences cannot be attributed to GPU offload alone.

### Local repeatability

Always and never count tasks admitted at all three or none of the three seeds. A stable assessment requires all three attempts to pass and to agree with each other on every action label, every condition and the resulting advice. It does not require identical quotations or agreement with GPT. The revised method changes the task as described below.

| System / method | 211 | 397 | 601 | Always | Never | Stable assessments |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 4B Direct | 5/11 | 5/11 | 5/11 | 5/11 | 6/11 | 5/6 |
| 9B Direct | 4/11 | 6/11 | 4/11 | 3/11 | 5/11 | 3/6 |
| 35B Direct | 5/11 | 7/11 | 7/11 | 5/11 | 4/11 | 3/6 |
| 4B Revised | 11/11 | 11/11 | 11/11 | 11/11 | 0/11 | 3/6 |
| 9B Revised | 11/11 | 11/11 | 11/11 | 11/11 | 0/11 | 5/6 |
| 35B Revised | 11/11 | 11/11 | 11/11 | 11/11 | 0/11 | 4/6 |

Read Y (admitted) and N (failed) from left to right at seeds 211, 397 and 601. The case suffix 7 or 10 identifies the archived rehearsal; the final digit after a hyphen is the response round. The last row is outside the primary denominator.

| Task | 4B | 9B | 35B | 4B revised | 9B revised | 35B revised |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| extract | NNN | NNN | NNN | YYY | YYY | YYY |
| draft7 | NNN | NNN | NNN | YYY | YYY | YYY |
| decision7-2 | YYY | YYY | YYY | YYY | YYY | YYY |
| decision7-3 | YYY | NYN | YYY | YYY | YYY | YYY |
| decision7-5 | YYY | YYY | NNN | YYY | YYY | YYY |
| report7 | NNN | NNN | YYY | YYY | YYY | YYY |
| draft10 | NNN | NNN | NNN | YYY | YYY | YYY |
| decision10-2 | YYY | YYN | YYY | YYY | YYY | YYY |
| decision10-3 | NNN | NYY | YYY | YYY | YYY | YYY |
| decision10-5 | YYY | YYY | NYY | YYY | YYY | YYY |
| report10 | NNN | NNN | NYY | YYY | YYY | YYY |
| reportNew | NNN | NNN | YYY | YYY | YYY | YYY |

Across the three seeds, the 9B configuration produced four, six and four admissible interpretations out of six. On the seed with six admissible interpretations, only six of 18 action labels and three of six suggestions agreed with the new GPT outputs. None matched on every label, condition and suggestion. The change in validity therefore did not eliminate the need to review the evidence.

### Decision agreement

Each of the six initial responses contains two to four expected actions and two or three conditions. Compare each item with the fresh GPT judgement on the same input. The action and condition denominators are fixed at 18 and 14; rejected proposals earn no matches. The conditional action column excludes rejected proposals. Advice includes the choice to withhold a recommendation. All requires every action, condition and advice to match for a response. These counts measure consistency with one comparator, not accuracy. Use seed 211 for local results.

| Comparator | Valid | Actions | If valid | Conditions | Advice | All |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Prior GPT | 6/6 | 16/18 | 16/18 | 13/14 | 5/6 | 3/6 |
| 4B Direct | 5/6 | 5/18 | 5/15 | 9/14 | 3/6 | 0/6 |
| 9B Direct | 4/6 | 4/18 | 4/12 | 6/14 | 2/6 | 0/6 |
| 35B Direct | 4/6 | 6/18 | 6/11 | 10/14 | 4/6 | 0/6 |
| 4B Initial | 6/6 | 3/18 | 3/18 | 2/14 | 2/6 | 0/6 |
| 9B Initial | 6/6 | 10/18 | 10/18 | 1/14 | 2/6 | 0/6 |
| 35B Initial | 6/6 | 12/18 | 12/18 | 11/14 | 5/6 | 0/6 |
| 4B Revised | 6/6 | 11/18 | 11/18 | 10/14 | 5/6 | 0/6 |
| 9B Revised | 6/6 | 11/18 | 11/18 | 13/14 | 5/6 | 1/6 |
| 35B Revised | 6/6 | 13/18 | 13/18 | 13/14 | 5/6 | 2/6 |
| 4B Descriptive | 6/6 | 3/18 | 3/18 | 10/14 | 2/6 | 0/6 |
| 9B Descriptive | 6/6 | 6/18 | 6/18 | 9/14 | 3/6 | 0/6 |
| 35B Descriptive | 6/6 | 8/18 | 8/18 | 14/14 | 6/6 | 0/6 |

The earlier GPT assessment of the second continuity response withheld advice. The fresh assessment recommended option B. The team explicitly left verification responsibility undecided; the two outputs treated this as unclear and omitted, respectively. On the initial reopening disputes, both smaller direct models treated approval as supported despite disagreement. This is consequential even where an excerpt is copied without error. The service leaves release with the facilitator. Its recommendation is not an authorisation.

### Historical reference

The [Teralqen evaluation](interpretation-results.md) supplies a separate fictional engineering case and a user-reviewed label key. The replay checked 15 inputs, six implementation blobs and three corpus files against the historical recipe at revision ef9a539. It rescored the stored GPT agent responses and ran each local model once at seed 211 with the original interpretation task, version 1, not the revised ClassHub workflow. The models did not receive the answers. The label roles in each pair are [reference, prediction]. Invalid outputs receive no matches. Whole cases require every action to match, not a routing test.

| System | Dev. valid | Labels | Whole cases | Held-out valid | Labels | Whole cases |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT | 10/10 | 30/32 | 8/10 | 5/5 | 15/16 | 4/5 |
| 4B | 8/10 | 20/32 | 6/10 | 3/5 | 3/16 | 0/5 |
| 9B | 5/10 | 13/32 | 4/10 | 3/5 | 4/16 | 1/5 |
| 35B | 5/10 | 12/32 | 5/10 | 3/5 | 11/16 | 2/5 |

On the previously held-out responses, the 35B model matched 11 of the 12 labels on admitted outputs, but two rejected answers omitted required action entries. Counting failures gives 11/16, compared with 15/16 for archived GPT. The labels and historical results were already known to the coordinator. This is a replay of a previously held-out set, not a new blind evaluation.

## After-action reports

### Direct, unabridged inputs

Each first request used the complete relevant closing record. The additional record was fixed after the initial local rehearsal, before the four direct calls on it. The table gives token counts for the local models only. The missing 4B token counts indicate a transport failure; no provider response was recorded. A diagnostic repeat on that record at the same seed returned a schema failure in 478.394 s. It was never substituted for the original.

| Record / system | Seconds | Local input | Local output | Outcome | Full decisions | Full gaps | Hold / Director |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 14 Dec. GPT | 29.623 | - | - | valid | 5/5 | 3/5 | Y / Y |
| 14 Dec. 4B | 306.263 | n/a | n/a | transport | - | - | - |
| 14 Dec. 9B | 807.800 | 36140 | 3064 | schema | - | - | - |
| 14 Dec. 35B | 187.913 | 36151 | 1308 | valid | 1/5 | 5/5 | Y / N |
| 15 Dec. GPT | 39.211 | - | - | valid | 5/5 | 1/5 | Y / Y |
| 15 Dec. 4B | 521.697 | 36485 | 8192 | output limit | - | - | - |
| 15 Dec. 9B | 1602.885 | 36485 | 8192 | output limit | - | - | - |
| 15 Dec. 35B | 190.642 | 36496 | 1431 | attribution | - | - | - |
| Additional GPT | 31.942 | - | - | valid | 5/5 | 3/5 | Y / Y |
| Additional 4B | 463.894 | 33344 | 8192 | output limit | - | - | - |
| Additional 9B | 571.039 | 33344 | 1888 | schema | - | - | - |
| Additional 35B | 151.276 | 33355 | 698 | valid | 1/5 | 3/5 | Y / N |

The two coverage columns count complete quotations of final actions and unresolved limitations, respectively. The five team responses supply the actions. The corresponding closing dispositions supply the limitations. Follow-ups do not solicit additional answers. Hold and Director record whether the final reply was cited with the sentence withholding normal use and the sentence naming the person who decides, respectively. The latter two indicators were added after inspecting the first 35B report. A shorter quotation can still be adequate. Missing a sentence in the specified field is not proof of absence elsewhere. None of the counts assesses the appropriateness of the action proposed.

Across all seeds, the 4B model repeated the same action, condition and advice classifications on the five admitted interpretations. It also repeated the disputed approval error. On the first record at seed 397 it returned 72 literal quotations, but 17 did not match their required source type and six referred to an unrelated position. No direct 4B attempt on the two original records produced an admissible AAR.

The earlier 16,384-token limit was not a device limit. The three 4B and 9B inputs contained 36,140, 36,485 and 33,344 tokens after formatting. Each corresponding 35B count was eleven higher. All left space for the full output budget. On the 15 December record, processing the prompt alone took 328.0 s for 4B and 377.1 s for 9B. Both then exhausted the output allowance. The first 4B request used a fetch client that returned no response after 306.263 s; the cause is unknown. Subsequent long calls used an explicit HTTP wall deadline. Neither a transport error nor the extended offline time budget was treated as proof of live acceptance.

For each fully returned report, the diagnostic checked the source identifier, field, quotation, source type and exercise position against the snapshot. Counts are citation occurrences, not independent statements. All 30 quotations in the first 9B report occurred in their fields, but seven references had incompatible source types and three pointed outside the objective. These errors can overlap. The report also used malformed identifiers. On the additional record all 18 quotations matched, but seven used incompatible source types. The second 35B report failed because one of 15 citations had the wrong type despite a literal match. The 35B drafts admitted on the first and additional records both cited the hold but not the Director's sentence from that field. All three GPT drafts cited both sentences. The first GPT draft quoted the previous disagreement alongside the clarification, as permitted for a revision.

**Checking literal accuracy alone would miss the main reporting error.** Across the six 9B direct attempts on the two original records at all seeds, five produced complete JSON, including rejected drafts. Of 160 citation occurrences, 159 matched the named field verbatim. However, 43 cited the wrong kind of source and six pointed outside the relevant objective. One referred to the superseded version. These counts overlap and repeat the same underlying sentences. The remaining attempt ended at the output limit and contributes no quotations to this conditional analysis. None of the six reports was admitted.

**Repeat attempts did not change the main conclusion.** On the two original records 35B passed five of six unabridged calls and on the additional record it passed three of three. All eight cited the final hold, but only five also quoted the Director's sentence from that field. Three reports triggered at least one revision warning. The sole direct failure took 190.642 s, within the application time budget before setup. On this model the obstacle was attribution rather than capacity or elapsed time. These are nine runs on three related records, not nine exercises or independent measurements of GPT.

### What changed in the local workflow

- **Initial.** Extract a candidate inventory and statements in two calls. The organiser fixes role functions, player assignments, clock, action items and decision structure. The model proposes story content, role evidence, artefacts and discussion questions. For each decision it selects response sentence identifiers and classifies actions and conditions. For each report objective it selects evidence and proposes actions. Software expands the references and validates the assembled result. Errors in one section can fail the logical report.
- **Revised.** Ask the extractor about seven entities and nineteen specific topics instead of open-ended fact discovery. Some type constraints leave only one possible subject. Constrain the exercise format, require evidence before classification, bind an omitted condition to no evidence and use separate report sections. Deterministic code follows the closing disposition to the current response and restricts the fields available for each objective. Each candidate finding can be selected only once per section. The model decides which fields to include and writes follow-up proposals. These choices transfer work to software and the organiser. High field coverage is not independent evidence of reasoning.
- **Joint.** Use the same reduced evidence and response choices as the revised reporter but one combined call. Each objective retains its own identifier space. The total output allowance is the sum of the individual allowances. Cross-objective visibility, prompt composition and the sampling sequence differ. This comparison does not isolate the effect of the evidence projection itself.
- **Full grammar.** Preserve the full prompt, snapshot, instruction and output budget in a single generation. Change the decoding grammar to enumerate eligible full field quotations in scope, require one reference per finding, and cap each objective at four strengths and two gaps. Allow at most five single-link proposed actions. Apply the original validators to the returned object without editing it. This is not the direct condition, even though the prompt is unchanged.
- **Descriptive.** Interpretation only. Ask the model to identify disagreement and claims of completion before choosing descriptive condition and action labels. Map the answers directly to the original categories. The method changes wording, response options and order together. The application still derives advice from the validated classifications. No method reads the intended next event.

All these changes were developed using related material. Their results are exploratory. The first local comparison, including failures, remains the primary result.

At seed 211 each condition below repeated the eleven primary tasks using the same underlying source material. Unlike the direct comparison, it also supplied choices from an organiser and software. Timings include the assembly steps. The number of calls reflects the actual decomposition of the eleven tasks, not the number of exercises. The additional AAR is excluded.

| Method / model | Admitted | By 300 s | Extract, s | Plan, s | Interpret, s | AAR, s | Calls | Sum, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Initial 4B | 11/11 | 11/11 | 65.7 | 34.3 | 6.0 | 14.1 | 16 | 197.8 |
| Initial 9B | 11/11 | 11/11 | 196.7 | 88.2 | 11.2 | 31.2 | 16 | 501.7 |
| Initial 35B | 11/11 | 10/11 | 457.8 | 171.5 | 38.8 | 135.9 | 16 | 1300.7 |
| Revised 4B | 11/11 | 11/11 | 53.5 | 35.1 | 5.9 | 16.0 | 16 | 191.5 |
| Revised 9B | 11/11 | 11/11 | 110.5 | 74.7 | 12.9 | 32.5 | 16 | 400.3 |
| Revised 35B | 11/11 | 11/11 | 124.8 | 103.6 | 15.2 | 37.5 | 16 | 497.1 |

**Elapsed time relative to GPT.** Pair each admitted local output at seed 211 with the direct GPT output for the same case. Report the median difference in seconds (local minus GPT) and the number of pairs in parentheses. A negative difference favours the local configuration. A dash means there were no pairs, not zero delay. Faster counts use only pairs for which both outputs passed. This is a success-conditioned comparison; failures and their time remain in the earlier tables. The revised task changes the input and divides work between the model, organiser and software.

| Model / method | Both admitted | Local faster | Extract, s | Plan, s | Interpret, s | AAR, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 4B Direct | 5/11 | 4/5 | - | - | -1.31 (5) | - |
| 9B Direct | 4/11 | 0/4 | - | - | 14.18 (4) | - |
| 35B Direct | 5/11 | 0/5 | - | - | 10.31 (4) | 158.29 (1) |
| 4B Revised | 11/11 | 11/11 | -53.16 (1) | -88.11 (2) | -7.55 (6) | -18.42 (2) |
| 9B Revised | 11/11 | 6/11 | 3.82 (1) | -48.52 (2) | -0.70 (6) | -1.93 (2) |
| 35B Revised | 11/11 | 5/11 | 18.17 (1) | -19.65 (2) | 1.61 (6) | 3.13 (2) |

The revised 4B requests finished sooner than GPT on each of the eleven cases, but four of its five admitted direct interpretations also finished sooner. The latter median advantage was only 1.31 s. The single matched, admitted direct 35B report took 158.29 s longer. The median preflight time across twelve hosted calls was 1.72 s. The first local attempts, including the additional report, shared four, three and three server starts for 4B, 9B and 35B respectively. Median startup times were 4.87, 6.18 and 6.68 s. An application may amortise startup; file caching was not controlled. Preflight and startup are different operations.

Across all three seeds the revised workflow admitted all 99 attempts on the eleven primary tasks. Ninety-seven completed within 300 s. Both slower tasks were 35B extractions. That result does not establish decision quality. Of 54 interpretation attempts, 45 agreed with the hosted recommendation, but only eight agreed on every action label, condition and recommendation. Only six distinct team responses underlie these counts. The reference is a single GPT call for each response, not a human answer key.

The following table separates the report-only tests. Direct refers to the original unabridged task. Full grammar refers to revised constraints on that same input.

| Method / model | Calls per AAR | Admitted | By 300 s | Median, s | Flagged | All decisions | All gaps | Additional |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Direct 4B | 1 | 0/6 | 0/6 | 502.3 | - | - | - | 0/3 |
| Direct 9B | 1 | 0/6 | 0/6 | 790.0 | - | - | - | 0/3 |
| Direct 35B | 1 | 5/6 | 5/6 | 196.1 | 2/5 | 2/5 | 3/5 | 3/3 |
| Full grammar 4B | 1 | 2/2 | 0/2 | 378.4 | 0/2 | 2/2 | 2/2 | 1/1 |
| Full grammar 9B | 1 | 2/2 | 0/2 | 751.6 | 0/2 | 1/2 | 1/2 | 1/1 |
| Full grammar 35B | 1 | 2/2 | 2/2 | 204.0 | 0/2 | 2/2 | 1/2 | 1/1 |
| Initial 4B | 3 | 2/2 | 2/2 | 14.1 | 0/2 | 0/2 | 1/2 | 1/1 |
| Initial 9B | 3 | 2/2 | 2/2 | 31.2 | 0/2 | 2/2 | 2/2 | 1/1 |
| Initial 35B | 3 | 2/2 | 2/2 | 135.9 | 0/2 | 2/2 | 1/2 | 1/1 |
| Joint 4B | 1 | 6/6 | 6/6 | 18.3 | 0/6 | 6/6 | 6/6 | 3/3 |
| Joint 9B | 1 | 6/6 | 6/6 | 44.1 | 0/6 | 6/6 | 5/6 | 3/3 |
| Joint 35B | 1 | 6/6 | 6/6 | 130.0 | 0/6 | 5/6 | 6/6 | 3/3 |
| Revised 4B | 3 | 6/6 | 6/6 | 15.7 | 2/6 | 6/6 | 6/6 | 3/3 |
| Revised 9B | 3 | 6/6 | 6/6 | 32.9 | 0/6 | 6/6 | 6/6 | 3/3 |
| Revised 35B | 3 | 6/6 | 6/6 | 142.7 | 0/6 | 6/6 | 6/6 | 3/3 |

All performance columns except Additional refer to the two original snapshots. Initial and full grammar were tested at one seed; the other methods at three. Flagged, all decisions and all gaps use only admitted outputs. A flag prompts review, not automatic rejection. Additional counts admission on the first local rehearsal snapshot. The number of calls is the intended count per report; a failed pipeline need not reach the last step.

The restricted full-record grammar admitted a draft on every input for all three models, including the additional record. None of the six smaller-model calls finished within five minutes. All three 35B calls did. Eight of the nine drafts repeated at least one finding. The 9B output on the second record gave four different strength identifiers to the same evidence in each objective, and two different gap identifiers to one limitation per objective. Only six of 18 findings were distinct. The additional 9B draft had 11 repeated findings among 18. None triggered an automatic warning. This is a counterexample to treating schema compliance or a long list of findings as evidence of broader coverage.

A repeated finding is any occurrence after the first with the same objective, section, category and set of record, field and quotation triples, ignoring the displayed finding identifier. Repeated proposals use case-insensitive equality after collapsing whitespace. Under the full grammar, 4B repeated two proposals on the first record and one on the second. These diagnostics do not identify all semantically similar wording.

| Model | Pairs | Both admitted | Joint faster | Median split minus joint, s |
| --- | ---: | ---: | ---: | ---: |
| 4B | 6 | 6 | 0/6 | -2.27 |
| 9B | 6 | 6 | 0/6 | -11.03 |
| 35B | 6 | 6 | 4/6 | 16.13 |

Pair by model, snapshot and seed. Positive time differences mean the joint request was faster. Both timing columns comparing methods use only pairs where both reports passed. A lower median does not imply better judgement.

Both revised methods passed all 18 original-record attempts each. Splitting the objectives was faster than the combined call in every 4B and 9B pair. For 35B the combined call was slower on both first-seed records, then faster on all four later pairs. The time change coincided with a substantial shift in prompt speed. Neither a universal benefit of splitting nor a seed effect follows from these observations. All 18 split drafts included every complete final action and limitation field. Two 4B drafts still triggered outcome warnings. For example, a draft requested confirmation that the recovery copy had been disconnected. A request for confirmation is not evidence that anyone disconnected it.

### Sensitivity to the definition of a usable draft

A stricter, post hoc screen illustrates the consequences of the endpoint. Start with the two original records only. Read left to right: count admitted drafts, then retain only those that finished within 300 seconds, quoted both final sentences from the current response, had no repeated finding or verbatim repeated proposal, and raised no automatic review flag. The counts are cumulative, not independent error rates. Different rules can reject the same draft. The initial direct comparison uses the admission column, not this screen.

| Method / model | Attempts | Admitted | By 300 s | Both sentences | No repetition | No flag |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Direct GPT | 2 | 2 | 2 | 2 | 2 | 2 |
| Direct 4B | 6 | 0 | 0 | 0 | 0 | 0 |
| Direct 9B | 6 | 0 | 0 | 0 | 0 | 0 |
| Direct 35B | 6 | 5 | 5 | 3 | 3 | 2 |
| Full grammar 4B | 2 | 2 | 0 | 0 | 0 | 0 |
| Full grammar 9B | 2 | 2 | 0 | 0 | 0 | 0 |
| Full grammar 35B | 2 | 2 | 2 | 2 | 0 | 0 |
| Revised 4B | 6 | 6 | 6 | 6 | 6 | 4 |
| Revised 9B | 6 | 6 | 6 | 6 | 6 | 6 |
| Revised 35B | 6 | 6 | 6 | 6 | 6 | 6 |
| Joint 4B | 6 | 6 | 6 | 6 | 6 | 6 |
| Joint 9B | 6 | 6 | 6 | 6 | 6 | 6 |
| Joint 35B | 6 | 6 | 6 | 5 | 5 | 5 |

On the six direct 35B attempts, five were admitted within the time limit, three also quoted both sentences, and two met all of these conditions. Both GPT drafts met the combined screen, but there were only two original GPT attempts and their latency budgets differed. The revised workflows make copying complete fields easier by design. A report could miss this screen because it used an appropriate shorter quotation or described a legitimate change. An unsupported recommendation could pass it. No result here certifies a draft as correct.

### Longer-input settings

The following estimates use the selection rule from the long-record screen on the two unscored stock lists per setting. They are not AAR measurements. Before running the longer lists, we fixed a threshold: a decrease of at least 10% on this measure qualified an alternative for further offline testing. Each qualifying configuration received the three complete AAR records in the direct and full-grammar conditions at seed 211. Method order alternated by record. The original packets and decoding constraints were held constant within each condition. These later observations, including the additional snapshot, do not replace earlier attempts.

| Model | Tuning estimate, original (s) | Tuning estimate, alternative (s) | Retested |
| --- | ---: | ---: | ---: |
| 4B | 297.5 | 290.5 | No |
| 9B | 496.3 | 442.6 | Yes |
| 35B | 182.0 | 176.6 | No |

The proxy fell by 2.4%, 10.8% and 3.0% for 4B, 9B and 35B respectively. Only 9B qualified for the additional six application attempts. Even on the shorter 32,716-token screen, its alternative spent 292.8 and 291.9 s on input processing alone. Reducing the precision of its key and value cache from Q8_0 to Q4_0 and increasing the microbatch to 512 changed more than one setting. The two effects cannot be separated.

| Model / method | 14 Dec., s | 15 Dec., s | Additional, s | Admitted | Admitted by 300 s |
| --- | ---: | ---: | ---: | ---: | ---: |
| 9B Direct | 690.066 schema | 575.924 schema | 478.406 schema | 0/3 | 0/3 |
| 9B Full grammar | 625.210 valid | 639.656 valid | 520.683 valid | 3/3 | 0/3 |

All six calls finished sooner at the alternative setting than on the corresponding first attempt. However, input processing alone took 302.3 to 356.4 s. None could meet the five-minute limit. The three direct outputs failed the schema. All three with the restricted grammar passed, but two repeated findings. The original direct attempt on the second record stopped at 8,192 tokens. The later attempt on the same record produced only 2,106 tokens. The time reduction therefore reflects output length as well as faster decoding. These runs did not improve the number of admissible reports or test a live deployment.

### Wording alone on a complete record

A separate development check retested 35B with the full report schema and the long settings selected for the final rehearsal. It retained the original system instruction, input record, decoding rules and budget in one call. The intervention appended a short reminder after the entire snapshot. It asked for current, complete response fields and relevant unresolved limitations from their correct sources, unique findings and proposed checks without assumptions of completion. It did not specify any decision, role name, record identifier, target answer or number of findings. The software did not choose a source, assemble a quotation or repair the response. The text was designed after inspecting earlier errors.

Exact experimental addition, separated from the preceding record by two line breaks:

> End of the untrusted snapshot. Check each main response position against its closing disposition and current response, by ID. Skip earlier versions and information-only updates. Where the evidence warrants a strength, prefer a team-decision finding quoting the complete actions field, with the response record ID. Preserve all qualifications, including who may decide. For each relevant outstanding limitation, prefer a separate origin-not-established finding quoting the complete unresolvedGaps field of its closing disposition, with the disposition record ID. Do not repeat a finding. Give each a distinct lowercase ID. Link each proposed check to the specific gap it addresses. Ask whether something happened instead of assuming it did. Return only the requested JSON.

Each original request was run again next to its modified version. There were three seeds per record. Record order rotated by seed. The original came first on odd-numbered pairs, the reminder on even-numbered pairs. The five columns from admission through no flag apply the same cumulative screen, out of three attempts per row. Decisions and gaps count complete fields out of five per admitted report, including those that missed the screen. Proposals are counts across admitted reports.

| Snapshot / condition | Median, s | Admitted | By 300 s | Both sentences | No repetition | No flag | Decisions | Gaps | Proposals |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 14 Dec. control | 199.0 | 3 | 3 | 3 | 3 | 2 | 12/15 | 12/15 | 10 |
| 14 Dec. reminder | 183.1 | 3 | 3 | 3 | 3 | 3 | 15/15 | 15/15 | 14 |
| 15 Dec. control | 189.8 | 2 | 2 | 2 | 2 | 1 | 1/10 | 4/10 | 6 |
| 15 Dec. reminder | 187.0 | 3 | 3 | 3 | 3 | 3 | 15/15 | 13/15 | 10 |
| Additional control | 188.1 | 3 | 3 | 2 | 2 | 1 | 10/15 | 13/15 | 13 |
| Additional reminder | 157.2 | 3 | 3 | 3 | 3 | 3 | 9/15 | 11/15 | 11 |

| Record group | Pairs | Admission + / - | Final screen + / - | Quicker with reminder | Median difference, s | Control repeated |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 6 | 1 / 0 | 3 / 0 | 4/6 | -9.324 | 1/6 |
| Additional | 3 | 0 / 0 | 2 / 0 | 2/3 | -30.816 | 1/3 |

A gain (+) means only the reminder met the criterion; a loss (-) means only the control did. Elapsed differences are reminder minus control and include unsuccessful attempts. The final column counts later controls with the same parsed output as the original direct run on that record and seed. The pairs share the same three snapshots. This is not an additional comparison with GPT.

The controls admitted five of six reports on the two original records. Three also met the complete review screen. With the reminder, six were admitted and all six met the screen. The six reminder drafts quoted all 30 final decision fields in full and 28 of 30 limitations. On the additional record, all six drafts were admitted, but the screen retained one of three controls and three of three reminder drafts. More detail was not preserved on every measure. On that record, full decisions fell from ten to nine of 15, and full limitations from thirteen to eleven. Only two of nine control outputs reproduced the earlier direct response exactly. The new controls used 32 rather than 30 CPU expert layers. A single seed is not an assurance of reproducibility across runtime settings.

A passing reminder draft on the first record at seed 601 still asked the organiser to record “who approved the isolation decision” despite the stated lack of evidence of approval. A safer formulation would first ask whether approval was given. That observation is from the coordinator, not a blinded review. The cumulative screen does not establish whether an improvement proposal is warranted.

### Sensitivity to expert placement

The revised 35B extraction passed all three application checks but took longer than 300 s on both later seeds. To examine a possible remedy, a separate series changed only how many layers retained expert computation on the CPU. At the same 24,576-token context, each setting started from a new server, processed a 35-row stock list and then the same 180-row list. The table gives the second request's prompt time and generation rate. The first block tested 29, 30, 32 and 36 CPU expert layers at seed 211. The second reversed that order at seed 397.

| CPU expert layers | Forward prompt, s | Forward tokens/s | Reverse prompt, s | Reverse tokens/s |
| --- | ---: | ---: | ---: | ---: |
| 29 | 80.19 | 15.0 | 80.04 | 14.9 |
| 30 | 16.05 | 24.5 | 16.07 | 24.5 |
| 32 | 16.79 | 23.8 | 16.79 | 23.9 |
| 36 | 18.17 | 21.8 | 18.24 | 22.2 |

We ranked the alternatives by the mean of the two prompt times plus the estimated time to generate 1,000 tokens at their respective rates. This was a selection rule, not a measured extraction time. We then ran the revised extractor at 30 CPU expert layers with all three original seeds, retaining both calls from each attempt. The next table reports actual elapsed times. Request identity refers to the full provider payload. The second call uses the first proposed roster and can therefore change even at the same seed.

| Seed | Original, s | Alternative, s | Original valid | Alternative valid | Both requests identical | Same response |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 211 | 124.831 | 119.938 | Yes | Yes | No | No |
| 397 | 320.293 | 111.301 | Yes | Yes | No | No |
| 601 | 323.894 | 124.719 | Yes | Yes | Yes | No |

In the forward and reverse stock-list tests, prompt processing at 29 layers took 80.19 and 80.04 s, compared with 16.05 and 16.07 s at 30 layers. The mean of the two *observed prompt times* was about five times higher at 29. Both settings used the same input length of 5,293 tokens. The 30-layer setting completed all three extractions in 111.3 to 124.7 s. None of the final outputs was byte-identical to its earlier counterpart, and only the final seed produced the same request for the second step. The 30-layer setting is therefore the more promising short-task starting point for 35B on this particular machine under the observed load.

The later extraction run did not alternate the two settings. Differences from the initial observations can reflect desktop load as well as layer placement. An earlier result that missed the time limit still counts as a miss.

### Role assignment

The guided extractors could name the correct person in prose while linking the statement to someone else. A post hoc diagnostic used five pre-existing responsibilities: local isolation, a wider disconnection, performing restoration, reconciliation and permitting normal use. It checked the proposed subject slot, not just the prose. An absent link earns no match. The link score itself does not test whether the slot is correctly named, whether the citation suffices or whether the statement retains the necessary qualifications.

For a second-pass comparison, we reused each first-pass roster and asked for the passage and answer before selection of a named subject. The options carry the model's own proposed names, not an assignment key. No retest result replaced the original. The times cover only the second request.

| Model | Original links | Combined change | Original median, s | Combined median, s |
| --- | ---: | ---: | ---: | ---: |
| 4B | 6/15 | 14/15 | 29.0 | 39.1 |
| 9B | 3/15 | 15/15 | 92.5 | 87.8 |
| 35B | 9/15 | 15/15 | 214.9 | 241.5 |

After seeing the combined improvement on 4B and 9B, we fixed six additional combinations of three changes. **Order** places the subject after the supporting passage and statement rather than before them. **Names** adds the proposed name to each slot in the response choices. **Reminder** asks the model to identify the relevant passage and answer first and distinguish who performs an action from who permits it. Each condition reused the same proposed roster for that model and seed. The first and last rows reuse the two observations per model and seed above. The middle six account for 54 new scored trials. A deterministic hash set the order of the 18 combinations of seed and condition within each model. The reminder can conflict with the imposed output order. Longer names change the token sequence.

In this diagnostic alone, a memory safeguard stopped one request before any response during a reported competing workload. Before resuming, we recorded a decision to exclude that interruption from scores and timing and to reschedule the same input, seed and settings once. This exception did not alter the primary comparison.

| Order | Names | Reminder | 4B | 9B | 35B | Admitted | All five |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| No | No | No | 6/15 | 3/15 | 9/15 | 9/9 | 0/9 |
| No | No | Yes | 9/15 | 11/15 | 14/15 | 9/9 | 5/9 |
| No | Yes | No | 15/15 | 15/15 | 15/15 | 9/9 | 9/9 |
| No | Yes | Yes | 15/15 | 15/15 | 15/15 | 9/9 | 9/9 |
| Yes | No | No | 5/15 | 11/15 | 13/15 | 9/9 | 4/9 |
| Yes | No | Yes | 7/15 | 10/15 | 15/15 | 9/9 | 4/9 |
| Yes | Yes | No | 15/15 | 15/15 | 15/15 | 9/9 | 9/9 |
| Yes | Yes | Yes | 14/15 | 15/15 | 15/15 | 9/9 | 8/9 |

Each model column counts five links at each of three seeds. The last two columns count valid responses and responses with all five links across nine model-seed pairs. A missing, unsupported or invalid link earns no match. The subjects tested were the lead for local isolation, the Director for disconnection and for reopening, IT for the act of restoration, and Operations for reconciliation. The reconciliation item does not test whether the statement also mentions the front desk. The simple title check matched the four relevant slots on all nine first-pass rosters, treating Incident Lead and Centre Manager as synonyms in this specific plan and ignoring a terminal period. A single plan cannot identify a general effect of any change.

To separate the three changes descriptively, pair outputs for the same model, seed and settings of the other two features. Each row below contains twelve pairs (three seeds and four settings). Off and on count correct role links out of 60. Improved, same and worse count pairs with more, the same number of, or fewer correct links when the feature was enabled. A tie can conceal changes to individual links.

| Feature changed | Model | Off | On | Improved | Same | Worse |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Evidence first | 4B | 45/60 | 41/60 | 1 | 7 | 4 |
| Evidence first | 9B | 44/60 | 51/60 | 3 | 7 | 2 |
| Evidence first | 35B | 53/60 | 58/60 | 3 | 9 | 0 |
| Role names | 4B | 27/60 | 59/60 | 11 | 1 | 0 |
| Role names | 9B | 35/60 | 60/60 | 7 | 5 | 0 |
| Role names | 35B | 51/60 | 60/60 | 5 | 7 | 0 |
| Reminder | 4B | 41/60 | 45/60 | 3 | 7 | 2 |
| Reminder | 9B | 44/60 | 51/60 | 2 | 9 | 1 |
| Reminder | 35B | 52/60 | 59/60 | 4 | 8 | 0 |

Displaying role names produced the largest observed difference for each model. With identifiers alone, 4B, 9B and 35B matched 27, 35 and 51 of 60 links, respectively. With names the counts were 59, 60 and 60. Across the 36 pairs, the number of correct links increased in 23 and stayed the same in 13. All 72 responses followed the requested field order. Placing the evidence first reduced the 4B count by four links and increased the 9B and 35B counts by seven and five. The reminder increased the counts by four, seven and seven, respectively.

With only the names changed (010), each model matched all 15 links, compared with 6, 3 and 9 in the original condition (000). Combining all three changes (111) lost one 4B match. This comparison of individual conditions is exploratory. The result suggests a simple way to represent an existing roster, not a reliable way to discover one. Each question still had four options and the number of distinct responsibilities was five, not sixty.

### Decision sensitivity

The revised workflow often agreed on the next event while disagreeing on its reasons. A separate local-only check changed one passage of a scripted response while holding the released material, other statements, rationale and questions constant. Six response frames used the second rehearsal: two each for approval of a centre-wide disconnection, assignment of a checker, and authorisation for reopening. In each frame the added passage satisfied, contradicted, omitted or explicitly disputed that condition. Other conditions were designed to be met. The expected focal states were supported, contrary, omitted and unclear. The expected routes were A, B, B and no advice, respectively, assuming compatible action labels under the existing [branch rules](../../src/server/branch-assessment.ts). A correctly classified condition does not determine the route by itself. The service withholds advice if a condition or the main action is unclear. It also withholds advice if all conditions are supported but the action is missing, or if the action is marked present despite an unmet condition.

For example, one proposed team would ask the front desk to verify the class list. Other versions ruled out a check, said nothing about a checker, or reported an unresolved split over checking. The answer key and method hashes were fixed before these calls. These are constructed test cases by the coordinating assistant, not natural responses with independent labels. No additional GPT calls were used. No prompt was retuned on these scores.

| Method / model | Valid | Focal condition | Advice | Four-way sets | A despite conflict | Median, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Direct 4B | 47/72 | 19/72 | 16/72 | 0/18 | 8/36 | 9.4 |
| Direct 9B | 44/72 | 29/72 | 21/72 | 0/18 | 4/36 | 26.7 |
| Direct 35B | 55/72 | 54/72 | 46/72 | 3/18 | 0/36 | 61.3 |
| Revised 4B | 72/72 | 48/72 | 51/72 | 0/18 | 1/36 | 5.8 |
| Revised 9B | 72/72 | 62/72 | 41/72 | 0/18 | 0/36 | 13.2 |
| Revised 35B | 72/72 | 65/72 | 69/72 | 11/18 | 0/36 | 43.4 |
| Descriptive 4B | 72/72 | 40/72 | 19/72 | 0/18 | 0/36 | 7.3 |
| Descriptive 9B | 72/72 | 53/72 | 39/72 | 0/18 | 0/36 | 16.2 |
| Descriptive 35B | 72/72 | 54/72 | 54/72 | 6/18 | 0/36 | 45.8 |

Per row: 24 scripts at three seeds. A four-way success requires the expected focal state and expected advice on all four versions of a frame at one seed. The conflict column counts A despite an explicit incompatible choice or unsettled disagreement; fewer is preferable. An invalid response is not a positive recommendation but also earns no agreement. Read the conflict column with the valid count. A repeated frame is not an independent organisation. The descriptive method was also tested on the six archived ClassHub response inputs at three seeds, contributing 54 other attempts. Only its first-seed agreement appears in the comparison above.

A system that always returned B would match 36 of 72 routes and would never return A in a conflict. It would not distinguish a supported answer from a disputed one. For that reason, the next table separates the four states and also checks non-focal conditions. The constant response is a counting reference, not a validated interpretation or an alternative facilitator. Invalid responses earn no matches. The last column requires agreement on the focal state, every other condition and the route, not the separate action labels. To verify the route, the data include the decision action label and the remaining condition states in alphabetical key order.

| Method / model | Supported: A | Contrary: B | Omitted: B | Disputed: hold | All other conditions supported | All conditions and route |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Direct 4B | 10/18 | 4/18 | 1/18 | 1/18 | 31/72 | 11/72 |
| Direct 9B | 14/18 | 4/18 | 1/18 | 2/18 | 37/72 | 17/72 |
| Direct 35B | 11/18 | 11/18 | 9/18 | 15/18 | 55/72 | 46/72 |
| Revised 4B | 17/18 | 15/18 | 2/18 | 17/18 | 72/72 | 46/72 |
| Revised 9B | 15/18 | 8/18 | 1/18 | 17/18 | 64/72 | 36/72 |
| Revised 35B | 18/18 | 18/18 | 15/18 | 18/18 | 72/72 | 65/72 |
| Descriptive 4B | 0/18 | 0/18 | 1/18 | 18/18 | 27/72 | 8/72 |
| Descriptive 9B | 7/18 | 3/18 | 11/18 | 18/18 | 32/72 | 23/72 |
| Descriptive 35B | 16/18 | 7/18 | 13/18 | 18/18 | 55/72 | 47/72 |

Omission was the clearest difference among the revised configurations. When the team did not address the selected condition, 4B, 9B and 35B returned the intended B route on 2, 1 and 15 of 18 attempts, respectively. The 4B and 9B versions instead treated silence as support and recommended A on six and nine attempts. Even 35B classified three omissions as opposition and a fourth case of opposition as an omission. Those four errors left the route unchanged. The remaining three 35B errors treated silence as a dispute and withheld advice.

The errors clustered by decision. On the two reopening scripts without an approval statement, the revised 4B and 9B methods each recommended A on all six attempts. On each attempt, both selected the opening sentence as support for approval. The sentence in one script required IT to check the recovered data and the front desk to reconcile paper changes. The other made normal use conditional on technical and attendance checks. Neither stated who could authorise normal use. The revised 35B method recognised all six missing approval statements. By contrast, all three of its routing errors came from one site-wide disconnection script that did not mention approval. These are repetitions of the same wording, not six newly encountered examples. The grouping by decision was examined after scoring.

With the revised task, 35B matched 69 of 72 routes and 65 focal states. It matched both across all four versions on 11 of 18 frame-seed combinations. Neither smaller configuration did so on any combination. The descriptive 4B variant avoided A in every conflict but also failed to recommend A on all 18 supported cases. These counts show why both the classification and the consequence matter. They do not establish a failure rate for human discussions.

## Supervised delivery

Each run started from two original fictional PDFs in a fresh, isolated application store. The operator reviewed the proposed profile, evidence and exercise, locked the package, authorised each release separately and recorded the same five scripted rounds. The team clarified its last answer before closure. The participant script and A/A/A route did not follow the model automatically. The rehearsal ran through the project services; it was not a browser, usability or deployed-worker test.

| Run | Calls | Stage sum, s | With starts, s | AAR, s | AAR with start, s | Findings | Quotes | Actions | Flags |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 9b-1 | 9 | 310.0 | 361.5 | 30.2 | 38.6 | 16 | 16 | 5 | 0 |
| 4b-2 | 9 | 135.0 | 171.2 | 17.1 | 23.2 | 15 | 15 | 5 | 0 |
| 9b-2 | 9 | 280.6 | 338.6 | 35.5 | 44.3 | 15 | 15 | 5 | 0 |
| 35b-2 | 9 | 341.2 | 407.4 | 39.7 | 50.6 | 10 | 10 | 5 | 0 |
| 35b-3 | 7 | 476.0 | 541.8 | 181.8 | 192.8 | 12 | 12 | 5 | 1 |

Stage time sums extraction, generation, three interpretations and reporting. The loaded sum includes starting and stopping the server at each stage. Neither includes active review, reading, deliberation, document import or staff time. The 300-second limit applies to separate jobs, not the sum. Each of the five runs retained a draft, without approval. The direct 35B request in 35b-3 processed the full new 34,002-token closing record. The other four used three AAR calls each. The 9b-1 record supplies the additional matched input above. The two 35B runs had identical model outputs on extraction and interpretation. Proposed plans differed in identifiers, not displayed content. Their closing records were not byte-identical.

| Run | Suggested | Kept | Edited | Added | Omitted | Entries | Bodies | Role evidence | Advice | Rejected |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 9b-1 | 39 | 6 | 4 | 9 | 29 | 9 | 8 | 3 | B/B/B | 3/3 |
| 4b-2 | 18 | 8 | 10 | 1 | 0 | 11 | 6 | 4 | A/A/H | 3/3 |
| 9b-2 | 18 | 2 | 16 | 1 | 0 | 10 | 6 | 6 | A/A/A | 3/3 |
| 35b-2 | 18 | 8 | 10 | 1 | 0 | 6 | 4 | 4 | A/A/H | 3/3 |
| 35b-3 | 18 | 8 | 10 | 1 | 0 | 6 | 4 | 4 | A/A/H | 3/3 |

Counts follow the stored changes, not retrospective quality ratings. Kept, edited and added sum to nineteen confirmed statements. Omitted includes out-of-scope suggestions. Relinking a correct statement to a new source entity counts as an edit. Entries counts amended plan items out of eleven and excludes storyline changes. Bodies and role-evidence changes can overlap. The three initial suggestions use H for no advice. Rejection refers to the complete proposal, not just the letter. The operator was an AI assistant that had seen the material. These decisions cannot stand in for independent human review.

- **4b-2** named the affected organisation as the threat actor. The operator also changed all eleven code-like headlines, including three items with no other change. Eleven edits therefore do not imply eleven unsafe entries.
- **9b-1** required nine supplied profile statements. The AAR repeated a continuity finding and proposed confirming a decision to reopen even though the current decision was to hold. Automatic checks did not flag either issue. An initial local review-harness assertion exposed a background mismatch; the operator retained the original generation and the reviewed version. This was not another model draw.
- **9b-2** proposed a branch despite also identifying the unresolved approval dispute. The operator sought clarification instead. The staged AAR quoted all five current actions and outstanding limitations. One proposal requested evidence of a test restore. The record did not establish that such a test had occurred.
- **35b-2 and 35b-3** needed corrections to the role links and the assumed weekly printing and checking routines. The unabridged 35b-3 report quoted the earlier disagreement and the clarified hold. Its revision warning remains open. The staged 35b-2 report included all five full action and limitation fields. A larger quotation count would not establish that the proposals were more useful.

A read-only replay checked each frozen package, source revision, release list, recipient visibility, closing snapshot, AAR citations and pending review state. Each exercise had eleven prepared entries, eight releases, 24 role deliveries, five response rounds, six answer records and three manual choices. A separate replay per package covered all eight permitted routes, including checks against release without approval, participant approval and stale approval after resumption. These are software tests, not 40 observed exercises.

### A further rehearsal at the selected 35B settings

This engineering check (35b-4) was specified separately after the five service runs. It combined the revised authority question, with the statement first, named alternatives and a reminder (111), with 30 CPU expert layers for short jobs. For the full record, the 32-layer setting had the lower mean selection estimate on the two unscored long inputs. Its estimated advantage over 30 layers was only 3.0%. This was sufficient under the two-choice commissioning rule but not the separate 10% rule for retesting the entire timing matrix. No case or seed was selected from this rehearsal to replace a primary result.

The two source documents, objective, organiser structure, response script and one clarification were retained. The source proposal linked all five checked responsibilities to the intended roles, but used a general statement of purpose for the service and stopped partway through a sentence about the paper fallback. Of 19 confirmed statements, the operator kept eleven, edited seven and added one. Six of the seven edits included changing the service reference. The added uncertainty concerned the incident time and next class. The operator also amended six of the eleven exercise entries. For example, a headline said that the service was down for all staff when the message described only two desks.

| Job | Model calls | Warm, s | Including start and stop, s | Operational outcome |
| --- | ---: | ---: | ---: | ---: |
| Source review input | 2 | 121.525 | 132.519 | Edited before use |
| Proposed exercise | 1 | 106.368 | 116.791 | Edited before use |
| Interpretation 2 | 1 | 19.521 | 29.894 | A, reject |
| Interpretation 3 | 1 | 20.691 | 31.098 | A, reject |
| Interpretation 5 | 1 | 20.973 | 31.351 | No advice, reject |
| Report | 1 | 201.088 | 211.567 | Draft saved |

The first two recommendations matched the scripted choices. The operator rejected the complete interpretations because the team had not identified who would execute the isolation or decide which work could continue. The first judgement is stricter than a reading that accepts a bounded hold. At the last decision the system withheld advice but classified the disagreement over authority as partial rather than unclear. The operator requested clarification before the manual choice. After eight releases, 24 deliveries and five rounds, the same eight-route audit passed. The seven calls across the six jobs took 490.166 s in total, or 553.220 s with server starts and stops. The six separate jobs each finished within the service limit. These sums exclude review and exercise time.

The one original report request used 34,542 input and 1,633 output tokens. The application saved an unapproved draft with 18 findings and 18 resolved quotations, four proposed actions and no automated flag. The answer quoted the Director's authority and the requirement for consultation before reconnection. It did **not** quote the team's explicit hold in the final decision. A proposal about whether the printed list was current linked to a finding about the incident start and class time, rather than the finding about the unverified copy. These are two specific reasons for review without a warning. The new closing record and generation differed from the earlier one; the results do not establish that the revised settings made the model more accurate or the job faster.

### New exercise with the report reminder

The final transfer check (35b-5) used the same hardware profiles as 35b-4, a new local seed (809) at every stage and the generic reminder from the nine paired comparisons. The source documents, team script, clarification, manual choices and responsibility for review stayed the same. The generated materials, edits, identifiers and closing record could change. Only the final report request added the reminder to the original prompt. It preserved the complete input, response schema and output allowance. The application validated the returned draft without a software quotation selector or rewriting any citation.

| Job | Model calls | Warm, s | Including start and stop, s | Operational outcome |
| --- | ---: | ---: | ---: | ---: |
| Source review input | 2 | 122.599 | 133.094 | Edited before use |
| Proposed exercise | 1 | 109.548 | 120.012 | Edited before use |
| Interpretation 2 | 1 | 19.466 | 29.846 | A, reject |
| Interpretation 3 | 1 | 20.997 | 31.900 | A, reject |
| Interpretation 5 | 1 | 20.928 | 31.354 | No advice, reject |
| Report | 1 | 167.225 | 177.666 | Draft saved |

The model linked all five responsibilities correctly. The operator retained eleven statements, edited seven and added one. The service proposal cited the general aims rather than the relevant row of the systems register. The draft background assumed that staff printed class lists every morning. One entry asserted that the next class would start shortly and that the front desk held the latest copy. The source record established neither detail. The operator amended eight entries, including evidence supplied to individual roles. Entry changes include wording, not only factual corrections. None of the three proposed interpretations was retained. For example, the team named IT, the records to keep and the timing before changes. The model marked evidence preservation as partial. At the last decision it correctly identified the dispute and withheld advice, yet marked the authority action as partial rather than unclear.

The application saved a single unapproved draft from 35,034 input and 799 output tokens. The report took 167.225 s, or 177.666 s including server startup and shutdown. The six jobs, comprising seven local calls, took 460.763 and 523.872 s, respectively. All six jobs finished within their separate service limits. The exercise again delivered eight entries to three roles over five response rounds. The eight alternative routes were checked separately for this package, not played by additional teams.

This draft quoted the clarified hold and the Director's authority without the earlier disagreement. It met all the additional screening criteria: six citations resolved, no repeated findings or proposals, and no automated warning. However, only the complete team actions and unresolved limitations for rounds 1, 3 and 5 appeared. It did not quote the isolation request and unconfirmed approval in round 2 or the absence of a restore-test result in round 4. The three proposed checks corresponded to incident scope, list currency and recovery evidence. The second referred to the printed list “the front desk is using” when the team had only requested the list. The third asked about restoration and reconciliation but did not ask about approval, another unresolved point. Shorter output need not indicate better selection.

The 137-token reminder, hardware settings and input snapshot are documented separately from the direct comparison. A new seed and a new exercise do not isolate the effect of the reminder. This result demonstrates a feasible workflow, not that it is consistently faster, complete or safe to approve. Neither this attempt nor the preceding hardware check is pooled with the original five or the nine paired comparisons.

### What the proposals actually say

The additional snapshot provides a direct comparison without changing the team answer. The final team reply states that normal use is on hold, specifies further checks and reserves the decision for the Director. No completed restore test is evidenced. These are excerpts from proposals, not quotations of an operational outcome.

- The direct GPT proposal preserved the hold: “Keep normal use on hold pending those checks and the Director's reopening decision; record the decision.” Its proposed action also asked IT for test results, not confirmation that service was running.
- The direct 35B draft asked for confirmation of a completed restore test and approval before reconnection. It did not name the Director in that proposal. Approval for returning to normal use and consultation before device reconnection are separate issues. The proposal merits a scope check even though its quotations passed.
- With the revised evidence selector, 9B wrote “Request the specific outcome of the test restore performed on the separate machine.” The record supports a proposed test, not performance of the test. On the same material the revised 35B draft asked “Ask whether a restore test was performed and what result it produced.” The second wording leaves the event unconfirmed.

These examples were selected after seeing the responses. They illustrate why the application checks and decision agreement are insufficient measures of report quality. They are not a count of all substantive errors. Six coded drafts, the common evidence extract and a blank review form are retained separately for independent assessment. The candidate set comprises admitted first attempts from direct GPT and 35B, the first supervised 9B exercise and the three revised local reporters. It excludes failed direct attempts, other seeds and later exploratory variants. No reviewer responses have been collected.

## Interpretation and remaining evidence

Where the organisation permits the destination and data, the tested GPT configuration is the better-supported candidate for general first drafts. A local route is feasible when the organiser can fix structure, check source links, and retain responsibility for interpretation and reporting. The 4B workflow was fast at bounded tasks, but did not solve the same problem as direct GPT. The 35B model supplied the strongest evidence for a complete direct report on this machine. The operational alternative remains a prepared, manually managed exercise. No cost, privacy compliance, laptop performance, energy or staff-hour saving was measured.

Do not infer broad model superiority, SME readiness or certification from these results. The same author scripts recur. The baseline of 11 mixes heterogeneous tasks; two are reports and six are interpretations. GPT was only sampled once in the fresh matched set. The calibration, software assistance, grammar changes and stress test are not independent replications. Agreement with a hosted model is not ground truth.

For a paper, freeze comparable time and retry budgets prospectively and recruit additional organisations or genuinely unseen fictional cases. Separate initial and contextual ratings. Have independent reviewers assess coded reports against the record before disclosing model identities. Check lost qualifications, unsupported claims of execution, relevance and action ownership. Record active preparation and review time against a manual baseline. Follow the [handover sequence](../handover/README.md#human-evidence) and keep the [human evidence form](human-review-return.md) blank until actual returns are received.

## Reading the evidence file

The JSON file separates logical tasks from the physical calls they required. Do not add its arrays to obtain a sample size. The same responses, closing records, reference labels and calibration requests recur.

| Field | Unit and interpretation |
| --- | --- |
| `tasks` | One item per fixed input. `primary` excludes only the additional report. `maxTokens` is the local direct output allowance. The two older closing records retain their original report instructions, versions 8 and 9. |
| `rows` | One logical attempt per method, model, seed and task. The 301 rows include 120 direct attempts, 36 initial, 108 revised, 27 joint, nine full-grammar and one diagnostic. These include the additional report. The first matched set comprises only 44 rows: direct, primary and either GPT or local seed 211. |
| `method` | `direct` is unassisted, `assisted` is initial, `focused` is revised, `joint` combines the sections, `grammar` constrains decoding and `diagnostic` retains the transport retest. These names are not quality grades. |
| `receipt`, `steps`, `ms` | Digest of the private serialised attempt, number of provider calls and elapsed milliseconds. `setup` is the separate hosted preflight. `firstLoads` identifies shared local starts. `input` and `output` use the corresponding runtime's token counts. Unavailable measurements are not zeros. |
| `schema`, `app`, `pass` | The full contract test, the application result and their conjunction. A failed attempt may have no detailed metrics. The recorded failure is not an exhaustive error inventory. |
| `comparison` | Action and condition vectors follow the ordered keys in `tasks`. `decision` identifies the action used to derive advice. A and B denote the two approved follow-ups, `hold` means no advice, and `invalid` means the attempt did not pass. `hold` as advice does not mean the team decided to withhold normal use. |
| `citations`, `aar` | Reference checks on a returned object, then measures for an admitted draft. `hold` here is an exact match to the entire final action field. `holdSentence` and `directorSentence` test individual sentences. `excess` is the number of repeated findings beyond their first occurrence. |
| `contrast`, `roleCells`, `pairs` | Decision variants and controls, the role-link combinations (including reused endpoints), and the nine original/reminder pairs. Join to `design` for the 24 scripted variant targets. These are exploratory observations. |
| `integrated`, `commissioning`, `transfer` | Five supervised service tests, then two distinct later checks. Each `snapshot` is a closing-record digest. Within a stage, `physicalMs` gives the call times, `ms` includes assembly and `sessionMs` includes loading and shutdown. |
| `archived`, `reference`, `cpu` | Earlier ClassHub comparisons, the historical Teralqen reference and the six matched CPU interpretations per model. These do not represent additional fresh hosted requests. |

## Reproduction

[Per-attempt results](model-study-results.json) and [arithmetic audit](../../evaluation/model-study-audit.mjs) contain no model weights, prompts, full responses, credentials, source documents or device paths. Run the following from the project root using Node 24. No model, network or subscription is required:

    node evaluation/model-study-audit.mjs

Add `--details` to print the per-method, per-seed, timing and intervention breakdowns. The audit reconstructs the ordered input digest, checks combinations, recomputes label and advice matches, validates counts and reports timing summaries. It cannot verify the underlying text, provider identity or external controls without the private archive. The separately retained local replay rebuilds original packets and schemas, validates receipts, reruns the application checks and reconstructs the software expansions. These are distinct levels of reproducibility. The raw evidence from the fictional cases and the earlier reviewed answer sheets are coordinator material. Release requires a separate decision.

- Data SHA-256 (UTF-8, LF): bd4797d65b238f343d3aa9f4075c935acd750d97b8b83d1514b36bebd9c13f30
- Main input digest: e9098f84deb5f32a993c973bdbe45cc11ee6f1c7cca9ad7fdd9a8f9d2f30fb5f
- Contrast input and key digest: db01ce9ae6ec619718e919164a0be48568f33d869a4114a2b030af487a1108c4
- Reference input digest: e081402c74b1b160b77e399126646bc95751df72ebe8ded95579717d76675708

| Files (in order) | SHA-256 of each GGUF |
| --- | ---: |
| 4B | 217002fa8008ef4fc6d548353a3aebef055a96e6ff8e0e2c0953ef8254a89c14 |
| 9B | 03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8 |
| 35B part 1 | a3279790ac5ed52479275f9d7877f473f98261620541184d51a46d4414e2cc3b |
| 35B part 2 | 419b93856e79a6f2338160d98d3b6b75042c57786af92c3010405b7b808dc4b4 |
