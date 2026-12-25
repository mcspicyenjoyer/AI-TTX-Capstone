# Gemma 4 on the ClassHub tabletop exercise

**23 December 2026, Singapore | Evaluator copy.** Fictional records. Keep this supplement away from independent reviewers until their initial and contextual reviews are in. It does not change the [original study](model-study.md) or the application.

**Recommendation:** Use Gemma to draft short messages and assemble a first report from selected evidence. Keep a facilitator in charge of the story, disputed decisions and final wording. On this case it was about as fast as the smallest Qwen in the guided workflow. The most important difference was what it did with a disagreement.

## Five checks

One attempt per row, one seed (211), three distinct inputs from the 15 December ClassHub rehearsal. Seconds exclude model loading and human review. Pass means the original schema and application checks admitted the result for review, not that it was correct. Qwen times and outcomes are the archived matching rows, not new calls.

| Task | Gemma 4 E4B | Qwen3.5 4B | Qwen3.5 9B | Qwen4 35B-A3B |
| --- | ---: | ---: | ---: | ---: |
| Direct plan | 130.2 fail | 126.7 fail | 288.2 fail | 231.0 fail |
| Direct reopening decision | 19.3 fail | 12.3 pass | 31.1 pass | 30.8 fail |
| Guided plan | 34.7 pass | 35.2 pass | 72.9 pass | 99.7 pass |
| Guided reopening decision | 7.0 pass | 7.0 pass | 14.1 pass | 16.1 pass |
| Guided after-action report | 15.9 pass | 16.7 pass | 33.2 pass | 36.7 pass |
| **Guided subtotal, 3 tasks** | **57.5** | **58.8** | **120.2** | **152.5** |

Subtotals use unrounded measurements. The 1.2-second gap from Qwen 4B is too small to establish a speed advantage. The direct tests used the full task prompts. Guided means the study's revised method: the organiser supplied the exercise structure, the model classified numbered statements, and software expanded the chosen evidence. The report used three calls on selected records. Each test started from archived material, not Gemma's previous output.

## Writing and judgement

**Could it design the exercise itself?** Not on this attempt. All five outputs met their schemas, but neither direct output passed the application checks. The direct plan assigned the IT Executive to two player functions. It also left all five main decision fields blank and attached the alternatives to rounds 1, 2 and 3 rather than 2, 3 and 5. The final message said "We have the checks and the evidence." That removes the very uncertainty the team needs to discuss. None of the three archived Qwen direct plans on this input passed either.

**Does this feel like a tabletop exercise?** In places. The guided plan compiled to five main updates and six alternatives with no automatic coverage issues. Its strongest message was a parent's question: "How will we know who can pick up the children if the system is down?" It is short, credible and puts a real decision in front of Operations without answering it.

Gemma's guided messages were easy to read but hard to distinguish. Across the eleven message bodies, the median was 10 words versus 19, 11 and 44 for Qwen 4B, 9B and 35B respectively (split at whitespace). Gemma and Qwen 4B each repeated a single headline; the other two used eleven distinct headlines. The longer Qwen 35B draft gave parents a more concrete reason for calling but repeated the collection problem across several updates.

"We need to start looking at recovery options now" added urgency but no new evidence or competing demand. "We've decided to isolate the office server" went further: it supplied a decision even though that branch also allows asking for approval or holding. The timing question did not link to the recovery target. These are gaps in exercise design, not grammar.

**A facilitator edit, not model output:** "The front desk still cannot check pick-up permissions. IT is waiting for direction. What, if anything, can go offline, and who can authorise that?" This would make the main containment update a choice rather than a status request.

**Disputed authority.** The direct response put "no supporting text" inside a quotation attributed to the team. The validator correctly rejected it. The guided response quoted "We have not agreed which to do" and flagged the disagreement, yet marked approval as supported by just one side. The application therefore suggested follow-up A, which requires agreement on both recovery checks and the authorised decision maker. All three guided Qwen runs withheld advice on this same reply. A facilitator should ask for clarification. No branch was released.

**After-action report.** The guided draft covered all three objectives, all five final team actions and all five unresolved gaps. Its 15 quotations resolved, including the clarified hold and the Director's authority. The software supplied the eligible text. There were five proposed checks and no automatic warning. The question "What is the result of the annual restore test for the ClassHub office server?" presupposes a test for which no result was recorded. The matching Qwen 35B proposal first asked whether a test took place. Prefer: "Was a restore test performed? If so, what result was recorded?"

## Evidence and limits

Windows 11, Ryzen 7 5700X, 32 GiB RAM, Radeon RX 6600 XT (8 GiB). [Google Gemma 4 E4B instruction model](https://gemma.ai/models/gemma-4/model-card/), [Unsloth Q4_K_M GGUF](https://huggingface.co/unsloth/gemma-4-E4B-it-GGUF/blob/bfc15c382204943c3a8fff0c750b94ae2364d7a3/gemma-4-E4B-it-Q4_K_M.gguf), 4,977,171,584 bytes, SHA-256 verified. Local llama.cpp b13589 Vulkan, one request at a time, eight threads, 24,576 context, Q8_0 cache, batch 1,024 / microbatch 512, temperature 0.2 and top-p 0.85 as in the comparison. No prompt reuse. An explicit zero reasoning budget prevented unwanted reasoning on calibration prompts. The shorter quick-test limits were 240 seconds per plan call and 180 seconds per other call.

The [redacted measurements](gemma-4-quick-results.json) cover seven model calls. I checked the request digests against all three archived Qwen runs using their respective model names, then replayed the Gemma responses through the original validators and checked the guided assembly. The original input set and study file hashes matched. No Qwen or hosted inference was run.

The server took 6.1 seconds to start and reported all 43 eligible layers offloaded, with some model buffers mapped on the CPU. During the measured session the lowest sampled available RAM was 13.4 GiB and the lowest Windows commit headroom was 6.5 GiB. A single mid-run system reading showed 5.31 GiB dedicated GPU memory in use, not a peak or a model-only measurement. The server shut down after the fifth task. Weights and full responses remain outside Git.

This is an AI-assisted editorial review with prior exposure, not independent scoring. No extraction, unabridged report, repeatability trial, complete exercise, participant test or report approval was attempted. The findings apply to these examples, not a general model ranking.
