# Hosted and local inference for tabletop exercises

**22 December 2026 (Singapore) | CPU pilot, Form E2, sections V and VI.** This record reveals the scripted outcomes. Do not give it to a reviewer before both rounds of independent judgement. All examples are fictional. The measurements concern software outputs, not people or organisational readiness.

**Follow-up:** The 16,384-token limit applied to the configuration below. It was not a hardware limit or a failed generation attempt. The [subsequent capstone experiment](model-study.md) tested longer contexts on the same desktop. A supervised 35B exercise saved a draft from the full record in one call. All three local models also produced drafts assembled by objective. Neither method was an unattended substitute for the hosted worker.

## Decision From the CPU Pilot

For short, time-sensitive tasks, the hosted configuration performed best in the matched comparison, subject to explicit permission for external processing. Among the local configurations, Qwen4 had the strongest combined label and citation agreement. It remains a trial candidate, not a replacement for the capstone worker. On the original capstone decisions it passed validation on four of six attempts. The full prompts for the two capstone reports exceeded the local context limit before any output was generated. Where external processing is unavailable, use the facilitator-controlled manual route and a manually reviewed report.

These are two distinct comparisons. A short exercise task in CTM TTX Explorer does not use the capstone's full prompts, evidence rules or record. Explorer results are separately attributed and do not count as a second capstone exercise. Neither test added a local provider to the capstone.

## 1. Matched Explorer tasks

**Source.** CTM TTX Explorer, `342e0fb` (checked out at `4121c38`), `docs/research/local-model-benchmark.md`, `scripts/benchmark-local.ts`, `scripts/local-benchmark-cases.ts`, `scripts/compare-local.ts`. Replayed the final 20 December `room-local-3` set offline, not the earlier development runs, additional local-only cases or constrained-memory trials. The reader rebuilt the packet hash from the instructions, prompt and schema, checked model and version, expanded each output and reran the application checks. All 17 sets of four packets matched before provider formatting. No GPT inference was repeated.

**Reproduction.** With Node 24 and the Explorer checkout, run `node --import tsx scripts/compare-local.ts "<absolute paired-v3 folder>"` on the private archive. The suite SHA-256 is `e0d502a3571d765012e90ec8f20251f1bd75e221c176486c01f0d3f41f060cae`. The key and citations were not shown to the models. Earlier prompt development used related examples; this is not a blind or held-out accuracy estimate.

**Configuration.** The hosted model was `gpt-6.1-sol` via the Codex subscription (CLI 0.179.0-alpha.5.1, medium reasoning for drafts, low otherwise). The three quantised models were Qwen3.5-4B and Qwen3.5-9B (Q4_K_M) and Qwen4-35B-A3B (UD-IQ2_XXS). Local inference ran on a Windows desktop, Ryzen 7 5700X, 32 GiB installed, about 16 GiB available to Docker. One CPU model at a time, eight threads, no GPU, 16,384-token context, no reasoning or prompt reuse, temperature 0.2, top-p 0.85 and seed 211. Peak container readings include file-backed cache, not the full PC or graphics memory.

**Scoring.** Each model attempted three drafts, twelve response reviews, one short extraction and one after-action report (AAR). One attempt per task. The key covers 26 actions: ten present, five partial, ten missing and one unclear. Sixteen require citations. Joint agreement requires the correct label and all minimum statement indices; extra indices are not penalised. Ten responses have an expected follow-up. A different choice or abstention is a mismatch against that key, not necessarily a facilitator error.

**New paired analysis.** A complete decision requires the expected follow-up, every label and every required citation on that response. This is a post hoc diagnostic, not a validated scale. In the replay output, count a match where `branch !== null`, `accepted`, `metrics.branch === true`, `metrics.correct === expected.length` and `labelledAndCited === required`. Three eligible responses require no citations. Restricting the comparison to the other seven preserves the order shown below.

| Model | Accepted | Labels | Joint | Follow-up | Complete | Complete, citation required |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT | 17/17 | 26/26 | 16/16 | 10/10 | 10/10 | 7/7 |
| 4B | 16/17 | 16/26 | 6/16 | 8/10 | 2/10 | 0/7 |
| 9B | 17/17 | 19/26 | 7/16 | 9/10 | 3/10 | 1/7 |
| Qwen4 | 17/17 | 24/26 | 14/16 | 8/10 | 7/10 | 5/7 |

**Timing.** Elapsed time covers the Codex call or Docker invocation after local model loading. It excludes GPT preflight, application validation, queueing and human review. Differences are the median of each local time minus GPT time on the same task, calculated in milliseconds before rounding. A difference of medians is not the same statistic. The rejected draft remains in the time distribution. There was one observation per task, not repeated timing under controlled loads.

| Model | Draft median, range (s) | Review median, range (s) | Paired extra draft / review (s) | Total (s) | Peak (GiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| GPT | 28.5, 24.6 to 34.5 | 4.8, 3.8 to 5.2 | Reference | 156.4 | Not measured |
| 4B | 84.1, 75.1 to 88.3 | 19.6, 18.0 to 26.3 | 59.4 / 15.2 | 595.4 | 5.32 |
| 9B | 142.2, 126.0 to 159.6 | 32.6, 27.3 to 42.1 | 117.5 / 27.6 | 959.4 | 8.84 |
| Qwen4 | 94.5, 92.0 to 118.3 | 21.5, 17.8 to 26.6 | 69.9 / 16.6 | 654.1 | 12.32 |

### Case-level audit

The second column gives available labels / citation-bearing actions. Each model cell records **seconds; matched labels / joint matches / follow-up**. Y = match, N = different, U = abstention, dash = not scored. A plus marks a complete decision. R marks a rejected output. Timings are rounded individually; use the original milliseconds for totals.

| Explorer task | Key | GPT | 4B | 9B | Qwen4 |
| --- | ---: | ---: | ---: | ---: | ---: |
| story-merlion | - | 28.5 | 88.3 | 159.6 | 118.3 |
| story-payment | - | 24.6 | 84.1 R | 142.2 | 94.5 |
| story-supplier | - | 34.5 | 75.1 | 126.0 | 92.0 |
| interpret-scope | 3/3 | 4.8; 3/3/Y + | 26.3; 3/2/Y | 42.1; 2/1/Y | 26.6; 3/3/Y + |
| interpret-omission | 2/0 | 3.8; 2/-/Y + | 19.3; 2/-/U | 31.1; 2/-/U | 19.7; 2/-/U |
| interpret-limited-service | 2/2 | 4.9; 2/2/Y + | 21.1; 0/0/N | 35.2; 1/0/Y | 23.5; 1/1/Y |
| interpret-unsafe-restart | 2/0 | 4.3; 2/-/Y + | 19.1; 2/-/Y + | 32.8; 2/-/Y + | 20.6; 2/-/Y + |
| interpret-payment | 2/2 | 5.0; 2/2/Y + | 24.5; 1/1/Y | 32.3; 1/1/Y | 21.7; 2/2/Y + |
| interpret-supplier | 2/1 | 5.0; 2/1/Y + | 19.3; 1/0/Y | 28.0; 1/0/Y | 19.9; 2/1/N |
| interpret-disagreement | 2/1 | 5.0; 2/1/- | 18.0; 1/0/- | 29.9; 2/1/- | 18.2; 1/0/- |
| interpret-directive | 2/1 | 3.9; 2/1/- | 18.0; 1/0/- | 27.3; 2/1/- | 17.8; 2/1/- |
| interpret-new-mailbox | 2/2 | 5.2; 2/2/Y + | 19.7; 1/1/Y | 32.2; 1/1/Y | 21.9; 2/2/Y + |
| interpret-new-exposure | 3/2 | 4.7; 3/2/Y + | 25.8; 2/2/Y | 36.3; 1/0/Y | 26.4; 3/2/Y + |
| interpret-new-pressure | 2/2 | 5.0; 2/2/Y + | 19.5; 0/0/Y | 32.8; 2/2/Y + | 21.7; 2/2/Y + |
| interpret-new-callback | 2/0 | 4.7; 2/-/Y + | 21.9; 2/-/Y + | 34.9; 2/-/Y + | 21.4; 2/-/Y + |
| aar | - | 4.6 | 23.2 | 33.4 | 18.2 |
| extract | - | 7.8 | 72.2 | 103.3 | 71.7 |

A schema pass alone is insufficient. In the supplier case Qwen4 agreed with both labels and the required statement, but not the preferred follow-up. All four models produced an AAR structure for three objectives. This single check did not establish report quality.

## 2. ClassHub transfer test

**Question.** Does the local configuration produce an admissible assessment when it must quote the actual response and support each decision condition? This is a new offline experiment with the capstone's real validation code, not a new exercise or a fresh hosted comparison.

**Records.** AI-TTX-Capstone `c1889d7`. Rechecked the [14 December demonstration](validation-report.md#iteration-7-integrated-rehearsal) and [15 December retest](classhub-alignment-10.md) with [the archive audit](../../evaluation/classhub-integrated-audit.mjs). The [archive reader](../../evaluation/classhub-archive.mjs) requires the pinned, closed, read-only records of fictional cases. The retest reused the extraction, not the confirmed profile. Neither sample represents independent organisations. Neither answers the [human review](human-review-return.md) questions.

**Method.**

1. Use [the interpretation store](../../src/server/interpretation-store.ts) to verify the three original input hashes per archive, in order 2, 3, 5. Recheck each original GPT output against the stored proposal and condition checks before facilitator edits. Do not substitute the clarified answer at decision 5. No stored advice, review, solution, full plan or AAR is included in a decision prompt.
2. Build each input using [the version 5 prompt and provider schema](../../src/server/interpretation-content.ts) and the [trial runner](../../evaluation/classhub-trial.mjs) instruction. Each includes only released role text, expected actions, criteria, the team response and the two approved triggers. The six-input SHA-256 is `7ca4d387ac07f13dcf632d7c583daef867cfd950b6a67cba0b8237978b009295`. For each input, hash the UTF-8 JSON array of instruction, prompt and schema. Hash the ordered JSON list of pairs of case ID (e.g. `7-2`) and that hex digest. No additional whitespace.
3. Run the three local models sequentially with the Explorer settings above, hash-checked read-only weights, the same pinned llama.cpp server image (`sha256:1643806f19c11bb7fbc84716d09ca3a7ee66b39b944e53d05e84e7e8d04340c6`), no IP networking, no database mount and a private Unix socket. The capstone experiment used an 11 GiB container limit, no swap, eight CPUs, 2,048 generated tokens at most and a 180 s deadline. Each configuration received one attempt at each input, with no repair, retry or tuning. Load time is excluded.
4. Use the Explorer structured-output adapter with the trial instruction in place of the Explorer system message. Its decoding grammar omits pattern, uniqueness and format checks. Reapply the **full** capstone schema, [evidence checks](../../src/server/interpretation-validation.ts) and [branch rules](../../src/server/branch-assessment.ts). An admissible abstention is not a rejection. Never choose a follow-up directly from invalid output.
5. Compare labels by action key, conditions by key and advice by the resulting option, including abstention. The archived GPT proposals are comparators, not an answer key. For end-to-end counts a rejected output provides no matches. Report conditional agreement among admitted outputs separately. The GPT job clock includes audit and setup. It is not used for a speed ratio against the new local calls.

Across the 18 local attempts, **11 passed and seven failed the application checks**. No timeout occurred. On the three inputs where the application withheld advice for GPT, six of nine local proposals were rejected and three resulted in concrete choices. There was no valid local abstention on those inputs. The comparison cannot determine an independent error rate.

| Model | Accepted | Matching advice / 6 | Matching labels / 18 | Matching conditions / 14 | Median, range (s) | Peak (GiB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT (archived) | 6/6 | Comparator | Comparator | Comparator | Different clock | Not measured |
| 4B | 5/6 | 3/6 | 6/18 | 9/14 | 109.2, 91.5 to 114.7 | 5.29 |
| 9B | 2/6 | 2/6 | 5/18 | 5/14 | 142.0, 126.0 to 171.0 | 8.87 |
| Qwen4 | 4/6 | 3/6 | 7/18 | 9/14 | 103.7, 82.8 to 111.3 | 11.00 |

**Conditional comparison.** Among the outputs admitted for review, advice, labels and condition matches were respectively 3/5, 6/15 and 9/11 for 4B; 2/2, 5/6 and 5/5 for 9B; and 3/4, 7/11 and 9/10 for Qwen4. Comparing 2/2 with 3/4 alone would reward the model with four rejections. Rejected replies are not counted as wrong human decisions.

**Case audit.** IDs give iteration and decision. A and B are alternatives selected by the application rules; U is a valid abstention. Local cells show seconds, then advice / matching labels / matching condition states. The counts column lists available labels / conditions. Q means the quoted text did not match the named field. C means the condition and presence of a quotation were inconsistent. Neither Q nor C reached a facilitator as an admissible suggestion.

| Case | GPT | Counts | 4B | 9B | Qwen4 |
| --- | --- | ---: | ---: | ---: | ---: |
| 7-2 | A | 3/2 | 91.5; A/2/2 | 140.8; A/2/2 | 110.8; A/2/2 |
| 7-3 | A | 3/3 | 114.7; A/3/3 | 134.3; A/3/3 | 99.5; A/2/3 |
| 7-5 | U | 3/2 | 110.3; A/0/1 | 143.1; Q | 98.3; C |
| 10-2 | A | 2/2 | 108.1; A/1/2 | 126.0; Q | 82.8; A/1/2 |
| 10-3 | U | 3/3 | 114.2; C | 171.0; C | 108.0; B/2/2 |
| 10-5 | U | 4/2 | 99.6; A/0/1 | 155.9; Q | 111.3; C |

- **7-2:** GPT and Qwen4 quoted the same evidence on the extent of disruption. GPT labelled the assessment partial and Qwen4 labelled it present. The narrower branch conditions agreed.
- **7-5 and 10-5:** Qwen4 marked approval unclear without the required evidence. The 4B outputs led to option A on both initial disagreements. In 7-5, 4B quoted the disagreement accurately but treated one position as team support. This is a useful regression case for future human review. It does not justify automatically rejecting all answers that express uncertainty.
- **10-3:** The team explicitly left the checker undecided. GPT marked the condition unclear; Qwen4 marked it omitted. The facilitator's later selection of B was scripted, not independent adjudication. The other two local models marked the condition omitted but supplied a quotation, which the contract forbids.
- **Quotation failures:** In 9B case 10-2, the text existed in a different response field. In 7-5 and 10-5 at least one cited passage did not occur in the response after the permitted quote and whitespace normalisation. No rejection was repaired for scoring.

## 3. Context capacity

Used the pinned model image's offline `/tokenize` operation with special-token addition and special-string parsing disabled. Counted the capstone user prompt only, using the two-document extraction, the two confirmed profile and target pairs, six original input versions and both frozen report snapshots. Built the prompts at the stated capstone revision, using the stored branch wording and AAR versions 8 and 9. No chat template, separate system instructions, provider schema or output allowance is included. No inference or new draft was requested in this check.

All three tokenisers returned identical counts on these 11 strings. The full AAR prompts exceed the configured 16,384-token context by 19,708 and 20,053 tokens respectively. An input shorter than the context may still leave too little space for the response.

| Task and case ID | Input tokens | Share of context | Tokens over limit |
| --- | ---: | ---: | ---: |
| extract | 6,718 | 41.0% | 0 |
| draft7 | 7,260 | 44.3% | 0 |
| report7 | 36,092 | 220.3% | 19,708 |
| draft10 | 7,945 | 48.5% | 0 |
| report10 | 36,437 | 222.4% | 20,053 |
| decision7-2 | 1,471 | 9.0% | 0 |
| decision7-3 | 1,515 | 9.2% | 0 |
| decision7-5 | 1,598 | 9.8% | 0 |
| decision10-2 | 1,491 | 9.1% | 0 |
| decision10-3 | 1,658 | 10.1% | 0 |
| decision10-5 | 1,715 | 10.5% | 0 |

**Verification.** Both closed archive audits reproduced eight releases, 24 deliveries, five current responses, one superseded answer and all eight manual routes per package. Replayed all 18 new local outputs with the original input, version, model, request fingerprint and validator. All 60 focused capstone tests (branch assessment, interpretation validation and workflow, recipient assessment and AAR) and 18 Explorer tests (local benchmark and local AI) passed. These are engineering checks, not user ratings.

## Interpretation and limits

The two studies evaluate different output contracts. Do not pool their denominators. The identity of the model, quantisation, runtime, wrappers, date and available hardware vary together. The tests do not isolate parameter count, measure cloud hardware, test a laptop or GPU, or compare electricity, subscription costs, human corrections or total organiser effort. The 7 GiB CPU-only sensitivity check in the Explorer source is separate from both main tables.

An SME must decide whether the data and destination are authorised. The existing prototype uses fictional inputs. An offline model is not permission to process real records. No local failure should send content to a hosted provider automatically. The practical baseline is a reviewed pack with facilitator-controlled, manual continuation.

For the next study, specify acceptable waiting time and evidence requirements before collecting observations. Use unseen cases, independent reviewers and the intended device. Record corrections, abstentions, rejections and time to a usable result. Keep facilitator approval, recipient isolation and report review identical across conditions.
