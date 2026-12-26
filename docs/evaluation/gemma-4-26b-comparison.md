# Writing for a ClassHub tabletop: Gemma 4 and Qwen

**24 December 2026, Singapore. Evaluator copy.** This note discloses outcomes from fictional exercises. Keep it with the [model study](model-study.md) and [E4B check](gemma-4-quick-test.md), away from independent reviewers until both reviews are returned.

**I would start with Qwen4 35B-A3B for realistic messages and Gemma 4 26B-A4B for document review and disputed decisions.** Gemma kept both sides of the disagreement, separated technical checks from authority and left the next move to the facilitator. That is a different skill from writing a convincing exercise. If only one model is practical, use Qwen 35B for a writing-led demonstration and check the source links manually. This is an editorial judgement on one case, not an independent rating.

## What participants would hear

In a tabletop, a good update gives people a reason to disagree or choose: someone needs something, information is incomplete, and a decision has consequences. The organiser already supplied the sequence, roles, objectives and possible branches in these guided drafts. The question is what the model added. These are the actual messages at the same recovery point, not rewritten prompts.

| Model | Fourth main message | Editorial assessment |
| --- | --- | --- |
| Gemma 4 E4B | "We need to start looking at recovery options now." | Easy to say. It could be about almost any incident. No one explains why a decision is needed now. |
| Gemma 4 26B-A4B | "When will the ClassHub data be accessible again?" | A credible management question for IT. It invites an estimate, but the message alone does not tell us who is waiting or why an estimate would be risky. |
| Qwen3.5 4B | "We need to restore the ClassHub office server data from the Local backup (NAS). Who will perform the restore and whose approval is required?" | Clear responsibilities, but the message already chooses restoration and the source. The team has less to decide. |
| Qwen3.5 9B | "We need to know how you will check the backup and who can restore the data." | A concise facilitator question. Less convincing as a message received during an incident. |
| Qwen4 35B-A3B | "The front desk is asking how long it will take to get ClassHub back so they can confirm pick-up authorisations. I need to know what the recovery target is and what evidence we have that the backup can actually be used." | Connects the pressure at the desk to the limits of the evidence. The second sentence sounds more like an evaluator than a colleague. |

**My edit, not a model output:** "A parent is waiting. We still can't check who may collect the student. What can I tell them if we don't know when ClassHub will be back?" Keep the evidence criteria in the facilitator's notes and the recovery target available to the appropriate roles. This leaves the group free to challenge the assumption that restoring the server is the only way to continue.

### Across all eleven entries

I read the five main messages and six alternative updates per draft. These are 55 prepared messages, not 55 deliveries. Only one alternative per decision would be released. The observations below use the [project's writing guide](../writing-for-exercise-teams.md), not a blind review.

- **Gemma E4B** found a natural voice in "How will we know who can pick up the children if the system is down?" But it used one headline throughout, and "We've decided to isolate the office server" put a specific decision in the team's mouth.
- **Gemma 26B** distinguished the scope of two containment options: "Should we isolate the office server now?" versus "Can we disconnect the whole centre from the internet?" That is a real difference in authority. But the opening, third and final messages all described lack of access. "Should we bring the network back online now?" assumed it was taken offline. Neither a parent-facing ClassHub portal nor a whole-network outage was established by the confirmed profile.
- **Qwen 4B** asked concrete questions, but "The data has been restored" asserted a result that the group still needed to establish. All eleven entries had the same headline.
- **Qwen 9B** kept the decision sequence easy to follow. "We are proposing restarting without waiting for both recovery evidence and authorised approval" sounded like a scoring rule read aloud. It gave away the issue the players should notice.
- **Qwen 35B** made the cost of delay tangible. The same parent pressure recurred too often, and the background invented Monday printing, monthly IT visits and a year without a restore test. The record said a test result was unavailable, not that no test happened.

**Briefing versus prose.** Median message lengths were 10 and 8 words for Gemma E4B and 26B, and 19, 11 and 44 for Qwen 4B, 9B and 35B. Gemma 26B alone selected all four leadership references for the initial briefing: local isolation, centre-wide disconnection, escalation if the manager is unavailable and authority to return to normal use. It omitted the backup protection trigger and the consultation rule from IT's initial briefing. That is a check on selected references, not on everything the player could learn later.

## Decisions and reporting

The team agreed about checks but explicitly disagreed about restarting without the Director. The right facilitator move is to clarify, not to treat one speaker's view as group agreement.

| Guided interpretation | Recovery checks | Approval | Result |
| --- | --- | --- | --- |
| Gemma E4B | Supported | Supported | Suggested A despite the dispute |
| Gemma 26B | Supported | Unclear | Withheld advice |
| Qwen 4B | Contrary | Contrary | Withheld advice, but misread both conditions |
| Qwen 9B and 35B | Supported | Unclear | Withheld advice |

Gemma 26B also marked the authority action unclear, rather than partial as Qwen 9B and 35B did. It alone matched the archived GPT assessment on all four action labels, both conditions and the advice. The team's words matter more than that match: "We have not agreed which to do." The application derives advice from the classifications. Nobody released a branch.

**The unassisted check was different.** On this same response, direct Gemma 26B identified the dispute but put "no supporting text" in a quotation field for another action. The validator rejected it in 54.5 seconds. E4B made the same quotation error. Direct Qwen 35B also failed validation; 4B and 9B passed but suggested A. The guided results are not evidence that a model can replace the workflow.

**After-action report.** By closure, the team had clarified that normal use was on hold. Every guided report included the five final action fields and five limitations, including the hold and the Director's authority. Software restricted and expanded the evidence. Compare the proposed checks, which the models wrote:

- E4B asked for the result of "the annual restore test", implying one had occurred.
- Gemma 26B wrote "Verify the availability of a completed restore test for the ClassHub office server." That leaves availability open but does not explicitly request the outcome. Its final proposal also omitted the outstanding approval question.
- Qwen 35B wrote "Ask whether a restore test for the ClassHub office server has been completed and what result was recorded." This is the most useful wording of the three: establish the event before asking about the result.

## Document reading

**The app can import the documents. It cannot currently send them to Gemma from the upload screen.** In a separate, AI-disabled browser test, I imported the [network PDF](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) and [plan v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) through Organisation sources. Their hashes and all 13 text segments matched the benchmark. No network connections were inferred. The [app configuration at the time](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/src/server/config.ts#L41) offered disabled or subscription AI, not a Gemma provider.

I used the [app parser](../../src/server/intake-parsers.ts#L277) and passed the extracted text to the two Gemma models separately. The test used a guided roster and 19 questions, not a free-form request to understand arbitrary files. It did not test visual arrows, scanned pages or OCR. The [upload control](../../src/ui/intake-workspace.tsx#L727) also accepts DOCX, Markdown and plain text for written documents, and editable draw.io diagrams for network input. Keep this prototype to exercise data.

For a separate local conversation, LM Studio documents [importing an existing model without moving the original](https://lmstudio.ai/docs/cli/local-models/import) and [attaching PDF, DOCX or TXT files](https://lmstudio.ai/docs/app/basics/rag). Long documents may be searched for relevant passages instead of included in full. That route was not tested here and does not create a reviewed profile in the app.

**What the models got right:** all five extracted the four-hour recovery target and 24-hour data-loss limit. These are targets, not results. The five links below use the original study's role check: local decisions, centre-wide disconnection, restoration work, reconciliation and reopening. The links are tested against Centre Manager, Director, IT Executive, Operations Executive and Director respectively. This is not a score for the whole document.

| Model | Correct role links | What to check before use |
| --- | ---: | --- |
| Gemma E4B | 1/5 | Linked all five to Operations. Also confused the ClassHub support role with Operations in the systems register. |
| Gemma 26B | 4/5 | Its sentence correctly named the Centre Manager for local isolation, but the proposed link pointed to IT. |
| Qwen 4B | 2/5 | Both isolation decisions pointed to IT; reopening pointed to the incident lead. |
| Qwen 9B | 1/5 | Linked all five to IT despite more accurate prose. |
| Qwen 35B | 3/5 | Both local and centre-wide decisions pointed to IT. |

Gemma 26B produced 17 proposed statements. It found the annual testing requirement on page 8 but selected "not-found" for the result. The guided assembler then omitted the item, whereas the other models retained an explicit unknown. A reviewer should preserve the distinction: testing is required and no completed test result was supplied. This gap is easy to miss when reading the fluent summary alone.

## Timing and method

All four guided tasks passed the schema and application checks for every model. Seconds below include the same guided tasks once per model, summed before rounding.

| Model | Two PDFs | Plan | One decision | Report | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gemma E4B | 58.4 | 34.7 | 7.0 | 15.9 | 115.9 |
| Gemma 26B | 165.7 | 119.2 | 27.5 | 74.1 | 386.5 |
| Qwen 4B | 53.5 | 35.2 | 7.0 | 16.7 | 112.3 |
| Qwen 9B | 110.5 | 72.9 | 14.1 | 33.2 | 230.7 |
| Qwen 35B | 124.8 | 99.7 | 16.1 | 36.7 | 277.4 |

One seed (211), one organisation. Each task started from its own frozen input, not the previous model output. The guided plan used a confirmed profile, not the model's unreviewed extraction. The three-call report used selected evidence, not the full closing record. Time includes assembly but excludes PDF parsing, server startup, operator review and discussion. The four-task sum is not a live exercise duration.

The [measurements](gemma-4-26b-results.json) distinguish new Gemma 26B results and the new E4B document test from the three archived Qwen runs and other E4B results. The first document request was identical apart from model identity; the second used each model's own candidate roster. All other matched requests were checked for equality apart from model identity. No paid or hosted inference, new Qwen run, direct 26B plan, unabridged 26B report, exercise release or approval.

**Hardware.** The [26B-A4B model](https://gemma.ai/models/gemma-4/model-card/) has 25.2 billion total parameters, about 3.8 billion active per token. The [13.6 GB UD-IQ4_XS weights](https://huggingface.co/unsloth/gemma-4-26B-A4B-it-GGUF/blob/c099eb48e663fd284577b04978a94ffccb261841/gemma-4-26B-A4B-it-UD-IQ4_XS.gguf) matched the published SHA-256. They stayed outside Git. On the Ryzen 7 5700X, 32 GiB RAM and 8 GiB Radeon RX 6600 XT, llama.cpp b13589 used Vulkan with expert weights for the first 27 layers on the CPU. One request at a time, eight threads, 24,576-token context, Q8_0 cache, batch 1,024, microbatch 512, no prompt reuse, zero reasoning budget, temperature 0.2, top-p 0.85.

The 26B server started in 7.1 seconds. The lowest sampled available RAM was 6.9 GiB and the lowest Windows commit headroom was 15.0 GiB. One system-wide reading during inference showed 6.13 GiB dedicated GPU memory in use, not peak or model-only usage. The 26B run took about 39% longer overall than Qwen 35B on these four tasks. This is not a capacity guarantee for concurrent use, vision or maximum context.
