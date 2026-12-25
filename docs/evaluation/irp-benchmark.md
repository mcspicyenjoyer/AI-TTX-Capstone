# What a local model can prepare from an incident plan

**24 December 2026, Singapore. Form E2 evaluator supplement.** Fictional cases. This note discloses expected decisions. Keep it and the results away from independent reviewers until both decision reviews have been returned.

**This first study stopped at preparation.** It tested documents, drafted messages and inspected possible paths. For the later runs from the 17 questions through actual service releases, scripted responses and draft reports, see [Orchid: three exercises, including long-answer tests](orchid-end-to-end.md). The two studies use different requests and timings.

**Use the plan to find evidence and the conversation to choose the dilemma.** Orchid supports all three scenarios with an organiser-supplied exercise clock. Merlion supports the ClassHub outage. The fastest reader found more relevant passages, but it also suggested answers for five details the plans did not establish. Do not let it decide whose approval is sufficient.

**Ask what makes the decision hard.** Across four cases and three seeds, 13 of 24 drafts with a concrete situation included both intended details, compared with none of 24 without one. Requiring the writer to put those details in the main messages improved one condition from 6/12 to 9/12. It still missed the Director's silence in every original Merlion attempt. These are repeated writing attempts, not independent exercises.

## What changed

This is a fresh Qwen4-35B-A3B benchmark, not a rerun of GPT, a laptop result or a new participant study. It uses the two role-only plans from CTM TTX Explorer `91279e3` and the capstone checks at `c1889d7`. Neither the older named Merlion plan nor the separate three-page copy went to the model. No change was made to either application, the historical ClassHub records or their approval status.

Form B Objective 4 requires guided collection of missing information. It does not specify this 17-prompt bank or local inference. The capstone still aims to help SMEs [work towards Promoter](../PROJECT.md#problem-and-users). Testing the longer Performer interview does not change that scope. The study supplements [FB-04 to FB-07 and FB-11](../form-b-alignment.md); the network-diagram demonstration, continuity-format tests, reviewed delivery, response interpretation and after-action report (AAR) remain separate evidence. The [previous comparative study](model-study.md) used different inputs and tasks. Do not pool its denominators with these.

## Scenario fit

I annotated the two plans separately and used the [capstone rules](../../src/server/threat-library.ts) to check both the plan facts and the same facts with a scripted start of 24 December 2026 at 14:30 (+08:00). These are source-linked engineering fixtures, not profiles inferred or confirmed by Qwen. Sample functions stand for distinct simulated participants, not verified attendance. The model never chose which cases were eligible.

| Company and focus | Plan facts alone | With exercise start | Source and reason |
| --- | --- | --- | --- |
| Merlion: files unavailable | Eligible | Eligible | ClassHub supports attendance and authorised collection. The IT Executive supports the office server (pp. 3-4). Internal support allows elapsed time. |
| Merlion: payment or supplier access | Neither | Neither | Fee collection is not outgoing supplier payment authority. The plan does not tie two providers or remote supplier access to ClassHub. Do not manufacture those links. |
| Orchid: files unavailable | Eligible | Eligible | The IT Coordinator manages both systems. Either dependency qualifies; the trial selected loyalty service on MemberDesk (sections 1.4-1.5). |
| Orchid: suspicious payment | Needs start | Eligible | Accounts Mail receives supplier requests. Operations may hold a payment; only the Managing Director approves it. MFA and two linked providers are recorded (1.2-1.4, 3.2). |
| Orchid: possible supplier exposure | Needs start | Eligible | Hibiscus can connect to MemberDesk, which holds members' details and points. Raintree monitors it but has no remote administrator access (1.2, 1.4, 3.3). Access is not proof of copying. |

The dated start is a software prerequisite for the selected external routes, **not** an incident date missing from an IRP. Opening hours and the 15:00 payment cut-off are not substitutes. None of the 17 prompts explicitly supplies an exercise date and zone. Record these separately. Removing a required link or MFA record, or moving access to the wrong system, blocked the targeted routes in eight controls. An MFA record may explicitly say unknown. The existing Explorer sample buttons and a confirmed capstone profile are not the same thing. This tabletop compatibility check is not an assessment of either company's controls.

## Reading the plans

**What “full document with verification” means.** For each of five groups of questions, Qwen received all the numbered text of one plan. It proposed passage numbers, not a validated answer. In a second step the **same model** saw the proposed passages with up to two neighbours on either side. It could keep one number for a detail or return zero. For example, “call the Director” does not necessarily answer “who can approve reopening?” Checking did not bring in an independent reviewer or any new source. “Full” refers to the plan text in each search, not memory of an exercise.

The [facilitator sheet](irp-guiding-questions.md) uses the supplied tier choice first. Promoter uses Q1-10; Performer adds Q11-16. If undecided, leave the choice open. Only a person can select a tier, a practice decision (Q6) or actual participants (Q7). These were never model predictions. A single scan covered the other 14 questions, split into 39 evidence fields (21 plus 18). The Promoter list is a projection, not a second timed run. No completed SME interviews are implied.

The [capstone parser](../../src/server/intake-parsers.ts) and the Explorer parser produced identical units on each same file: Merlion PDF v1.2, 12 pages and 481 numbered passages; Orchid DOCX v1.3, 133 units and 195 passages. The plan readers received numbered text, not any diagram, roster, answer key or past output. Q2-4 assumed attendance and pick-up or loyalty. Q1 remained open. Every search covered the complete plan. No OCR, visual table interpretation or hidden file contents were used.

**Reference.** Before inference I marked acceptable passage numbers against the question definitions, with access to the previous desk reading. Of 78 company-field pairs, 19 in Merlion and 26 in Orchid had at least one useful anchor. The other 33 were left open. An anchor can identify one supporting role or part of a split row; it is not a complete answer. This is an AI-assisted development key, not a blind expert judgement. A target is a pointer for Q3, not measured tolerance. A review of causes is not formal investigation sign-off.

| Method | Merlion: hits / offered, seconds | Orchid: hits / offered, seconds | Found / 45 | Offers on 33 open fields |
| --- | ---: | ---: | ---: | ---: |
| Explorer search before checking | 16/24, 145.9 | 21/23, 102.4 | 37 | 8 |
| Explorer after checking | 15/17, 179.7 | 20/22, 132.8 | 35 | 2 |
| Full text per group | 17/22, 132.7 | 24/26, 86.9 | 41 | 5 |
| Full text plus a local second reading | 16/20, 168.5 | 21/21, 125.6 | 37 | 2 |

A hit is a field with at least one returned number in its reference set. No credit for an empty field, and at most one hit per field. Offers include both weak references to answerable fields and suggestions where the reference has no answer. Search time sums model calls only; subsequent rows include orchestration. Row two includes row one. Row four reuses row three and adds separately measured checks. Do not add the rows together.

- **Existing proposal:** Explorer's `scripts/trial-plan-questions.ts`, not the production interview. Five question groups, ten overlapping window searches per plan, then one check per question with candidates. Only fields marked direct are retained. On Orchid, it missed all five system, support, hours, target and fallback fields under Q2-3. It also treated coordination during the Managing Director's absence as cover for the IT Coordinator and an initial assessment as an investigation decision. Both Q4 and Q14 disappeared from the proposed follow-ups.
- **Full-text variant:** five calls per plan with the same field definitions. Each group saw the entire numbered plan, a revised instruction and a limit of two lines per field. It recovered all five missed Orchid fields. It also cited Merlion's instruction to contact the Director as authority to isolate in the manager's absence. It used 219.6 s for both plans, against 312.5 s for the checked proposal. The difference is descriptive: prompt, segmentation, reference limit and verification all changed.
- **Second reading:** 20 extra calls across both plans. For each populated field, pick one anchor from the candidates and their two neighbouring lines on either side, or return zero. This removed the Orchid deputy error but not Merlion's. Ten separate positive/negative sentence pairs tested this step alone. All ten positives and nine negatives matched. The one false positive treated a supervisor who coordinates when the owner is away as a substitute reopening approver. This was a targeted challenge, not a second estimate of plan accuracy.

**Sensitivity.** Requiring *every* returned number for a field to be on the key reduced the three final results to 16/45, 36/45 and 37/45 respectively. This favours shorter lists. Allowing one adjacent passage for split text gave 35/45, 43/45 and 38/45. Neither convention establishes that a passage answers every part of a question. The important error survives both: whom to contact and who may decide are different facts.

**When the service changes.** Two additional full-text calls (33.0 s) changed only the Orchid focus in the first two groups to supplier payments. The model found the four-hour Accounts Mail target instead of the two-hour MemberDesk target, but no fallback. It cited the generic device/account rule (50), not the service isolation row (130). Do not carry a points workaround or a contact rule across services. These two calls are excluded from the table.

## Would the organiser still be asked?

Each question stays open if any part is missing. A wrong suggestion can hide one detail without removing the entire question. The reference calls for 13 follow-ups out of 20 possible across the two Promoter interviews, or 23 of 32 for Performer. Each number counts a question once per plan, not the number of missing details. The tier choice is separate.

| Reading method | Promoter: necessary follow-ups kept | Extra | Performer: necessary follow-ups kept | Extra |
| --- | ---: | ---: | ---: | ---: |
| Explorer after checking | 12/13 | 3 | 21/23 | 3 |
| Full text per group | 13/13 | 0 | 22/23 | 1 |
| Full text plus second reading | 13/13 | 2 | 22/23 | 3 |

The full-text list had the **right total but the wrong questions** for Performer. It omitted who decides to investigate at Merlion (Q14) and added a check on cause at Orchid (Q16). The second reading left the same omission. Under the existing proposal Orchid lost both Q4 and Q14.

**A facilitator check without another model call:** keep Q4 for confirmation and add Q14 for Performer, even if every part has a citation. I applied this rule to the saved lists after seeing the errors. For full text it left 13 Promoter questions across the two plans and raised the Performer count from 23 to 24. The latter kept all 23 needed questions plus the unnecessary Q16. It also restored the omissions in the other two methods. Both plans happen to need both checks. With a hypothetical citation for every field, it would add one confirmation for Promoter or two for Performer beyond Q6 and Q7. This is a desk check, not evidence of accuracy on new plans or time saved.

All five suggestions for unresolved details in the full-text run are traceable to the numbered extracts:

| Plan and question | Cited | What the passage supports | What to ask instead |
| --- | ---: | --- | --- |
| Merlion Q4 | 170 | Report to the Director if the Centre Manager cannot be reached. | Who may isolate ClassHub in that situation? |
| Merlion Q14 | 226-227 | Start of the list of steps for staff noticing warning signs. | Who can initiate an investigation, and when? |
| Merlion Q16 | 271 | Try to establish how the incident happened. | Which records would you compare to test a possible cause? |
| Orchid Q4 | 50 | IT may suspend an account or session. | If IT cannot be reached, who can isolate MemberDesk? |
| Orchid Q11 | 181 | The Managing Director leads incident reviews. | Do exercises also trigger a review? |

Two more Merlion offers missed the exact reference. Both pointed to the beginning of a wrapped line (299). The words assigning an owner and due date appear in 300. These are retrieval misses under the narrow rule, not evidence of two fabricated responsibilities.

## From questions to messages

The organiser fixed the plan facts, roles, service, family, clock convention, branch conditions, action criteria and evidence allocation in both arms. The comparison asks what two extra planning fields add: the Q6 objective and a fictional pressure drawn from Q1, Q5 and Q6. Q7 informed both casts. The other answers inform preparation or debrief, not participant hints. No unreviewed extraction was passed into writing.

One matched pair per case, alternating which request came first. Before writing, the primary check required **both** details below in the five main incoming messages, possibly in different updates. A briefing or alternative alone did not count. The assessment was editorial, by the same assistant that set up the cases. It measures inclusion, not whether the team would make the right decision.

| Case and two details | Fixed plan: match, s | Plus organiser: match, s | Later rewrite only: match, s |
| --- | ---: | ---: | ---: |
| Merlion: another collector and no reply from the Director | No, 53.4 | No, 36.1 | Yes, 24.0 |
| Orchid outage: duplicate receipts and a request to redeem now | No, 40.5 | Yes, 39.7 | Yes, 18.8 |
| Orchid payment: changed bank details and no answer on the known number | No, 47.7 | Yes, 35.7 | Yes, 12.8 |
| Orchid access: request to stay connected and expired ticket | No, 47.2 | Yes, 46.4 | Yes, 16.0 |
| **Cases meeting both; median seconds** | **0/4, 47.5** | **3/4, 37.9** | **4/4, 17.4** |

Each draft combined model prose with application structure. The eight paired drafts and four later rewrites passed the [family schema](../../src/contracts/generation.ts), [validation, question coverage and compilation](../../src/server/generation-content.ts) with three player functions, five main messages and six alternatives. Ransomware used decisions 2, 3 and 5; the other two families used 2, 4 and 5. Each draft remained pending. **No package from this comparison was frozen or delivered.** The ordinary eight-release, five-response pattern is not a count observed here.

**Why validation was not enough.** All eight paired drafts warranted editing. Examples from the incoming messages and shared background:

| Case | Fixed plan | With organiser answers |
| --- | --- | --- |
| Collection | 3B introduced unsupervised students without evidence. | 5A allowed either the Centre Manager or Director to approve bringing systems back. The manager approves restoring data; only the Director approves normal use (p. 6). |
| Points | The shared introduction disclosed instructions about the alternatives. | The introduction again disclosed the alternatives. 3A suggested looking up balances from a paper log of points due. |
| Payment | 2A stated that the payment had already been held. 3 invented a forwarding rule. | 3 added a sign-in location not established by the case. The shared background repeated a writing instruction. |
| Access | 1 attributed a pause in access to the monitoring provider. | 5A claimed a customer had already been told about the review. The exercise had not established any approved message. |

**Cheaper alternative.** After inspecting early failures I gave the model the speaker, recipient and exact situation for each of the 44 messages in a separate rewriting test. All four dilemmas survived, but they were already present in the organiser's inputs. Ten of eleven payment messages were returned verbatim. The supplied inputs also compiled without a local model. Use them directly when they are already clear. Even the Merlion input to update 4 implied a backup check was in progress. A safer question is: "The next class starts soon. How long should I plan to work without the list if we still have no test result?" This correction was not counted as model output.

## Which organiser input mattered?

The first comparison changed two things at once. After seeing those results, I fixed a second protocol and the 40 additional request digests before running them. I kept all eight first attempts at seed 211, added the objective-only and situation-only versions and ran all four combinations at seeds 397 and 601. After removing the two optional fields and resetting the seed, each request matched its original case. The four constrained rewrites above are **not** in this comparison.

| Input added to the fixed assignment | Both details / 12 | Collection / 3 | Points / 3 | Payment / 3 | Access / 3 | Median seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Neither | 0 | 0 | 0 | 0 | 0 | 45.2 |
| Objective only | 0 | 0 | 0 | 0 | 0 | 45.6 |
| Situation only | 7 | 0 | 1 | 3 | 3 | 43.5 |
| Objective and situation | 6 | 0 | 2 | 3 | 1 | 44.7 |

The new message sets were presented in shuffled order without seed or condition labels. The same assistant assigned the earliest main position for each detail. This was not independent or blind: the wording often suggested the condition. All 48 drafts passed structural checks, but the additional 40 received the two-detail check, not a complete editorial review. Two receipts without evidence that they conflicted did not count (set 18). An unmatched ticket did not establish that it had expired (set 14). Counting those as matches would move the last two rows to 8 and 7 respectively.

**Interpretation:** the concrete situation explicitly described both details. This tests whether the writer carried them into incoming messages, not whether it invented a realistic dilemma from a plan. The objective alone was insufficient. Adding it to the situation did not produce a consistent improvement. With both inputs the results went from 3/4 to 2/4 to 1/4 across seeds. No reason to prefer one seed, drop objectives, or infer a speed advantage from a few seconds. Order, sessions, output lengths and other desktop activity varied.

For payment, the model conveyed the changed bank details and an unanswered call on all six attempts supplied with that situation. At Merlion it never conveyed both the substitute collector and the Director's silence. If those facts matter to the decision, put them into specific messages and confirm who will receive them before play. Do not assume a well-written objective will reach the team.

## Would a clearer instruction help?

After those 48 drafts I added one instruction: include each concrete obstacle in the main incoming messages by the decision it affects, not just in the background or an alternative. I did not supply a finished message. The [instruction and results](irp-instruction-check.json) record this separate test. Its protocol and ordered request hashes were fixed before the 20 new calls. The original twelve objective-plus-situation requests were reconstructed and verified before changing the instruction. Their saved results are the comparison, not twelve more calls.

| Paired inputs | Original | Revised | Gained | Lost | Median seconds, original / revised |
| --- | ---: | ---: | ---: | ---: | ---: |
| Same four situations, three seeds each | 6/12 | 9/12 | 3 | 0 | 44.7 / 46.8 |
| Four new situations, seed 211 | 2/4 | 4/4 | 2 | 0 | 41.0 / 49.1 |

On the repeated cases, one points and two access drafts improved. All nine matches put both details in the first message. The three collection drafts mentioned a neighbour but not the Director's silence. This matters because the team could discuss the collection without ever facing the unavailable approver.

For the second row I changed only the fictional situation within each case and alternated which instruction came first. The new tests required conflicting collection lists and an unanswered parent number, a refund on a points purchase and an unreadable receipt, a threatened delivery delay and a disputed invoice amount, or an absent engineer and a substitute requesting the same ticket. The gains were payment and access. The original collection draft put a parent at the door while the number on record went unanswered. I counted both details in that context (set 4). Requiring the message to call it the parent's number explicitly would lower the original result to 1/4.

**What the score misses.** All 20 drafts compiled. I read their five main messages in shuffled order without condition or seed labels. As before, the score required both details anywhere in those five messages. It did not measure the quality of the build-up or whether the right role heard them in time. One revised points draft repeated the same receipt problem in all five messages (set 15). In a revised access draft the purported outsider told IT to preserve logs (set 8). These are reasons to edit, not examples to release. The same assistant designed and scored the situations. Four new situations on familiar plans are not independent validation.

## What I changed after review

**Q7 exposed a problem in the exercise setup, not the model or either plan.** In the original collection and payment cases the leadership seat included the very approver who was supposed to be unreachable. The simulation had not said how the player should handle this. In separate editorial copies the Centre Manager represents leadership at Merlion. For the disputed payment the Store Operations Manager coordinates and a simulated shop employee represents operations. Neither Director is played at the table in the case requiring their absence. The written approval rules stay in the role briefing. The facilitator still needs to agree how to simulate Merlion's Data Protection Officer.

I edited four sets of 11 phone calls outside the measured comparison and compiled them again. Each original rewrite and each edited copy had eight possible sequences: five main updates and one information-only alternative at each of three decisions. For the edited set this gave **32 static paths and 132 distinct role views** (four packages, eleven entries and three roles). A check compared each caller's text with its intended role view and looked for the exact private trigger and facilitator note in all three views. All four deliberately duplicated role assignments within an update, four missing alternatives and four deliberately exposed trigger strings were detected. The first two checks use the application package reader; the disclosure check is part of this offline experiment. They do not test every paraphrase, browser access or release transaction. These are pending examples, not four additional exercises.

## What stayed local

The benchmark sent numbered fictional passages or selected role-level facts to the desktop model. It did not transmit either plan to a hosted benchmark provider. An AI assistant coordinated the experiment and inspected the material. This was not an air-gapped research process. The private working files include model outputs and exercise drafts. The redacted results contain passage numbers, question text, measurements and reduced relationships, not plan excerpts, rosters or participant records.

For a separate local check, I compared the earlier Explorer files at `d8698ed` with the two pinned revisions. No removed English word of at least three letters from the corresponding file reappeared in the checked PDF metadata and annotation text or DOCX XML text and attribute values. The extracted documents had no email address or international-format Singapore phone number matching the simple screen. This does not test every identifier, image, role combination, previous copy or backup. It does not establish anonymity or measure the effect of removing names on model quality.

**Before real use:** agree who may see what, the purpose and destination, and what happens to prompts, outputs, logs, exports and backups. Use a fictional case or discuss the plan without uploading it where appropriate. A local model is not, by itself, a compliance decision. See the [PDPC deployer guidance, paragraphs 9.1-9.3](https://files.app.optical.gov.sg/pdpc/production/assets/143cb9d4-532e-4cca-9a77-bcc0415ca294.pdf#page=14) on in-house processing, purpose and safeguards. The SME retains its own assessment, including AI risk.

## Reproduction and limits

**Average speed for these 163 calls only.** The server read 237,379 input tokens in 859.154 s (276.29 tokens/s) and generated 71,829 output tokens in 2,875.645 s (**24.98 tokens/s**). Dividing those same output tokens by the full 3,736.338 s of request time gives **19.22 tokens/s** including prompt processing. These are ratios of totals, not an average of the 163 displayed rates. The largest prompt plus reply was 7,303 tokens. These calls cannot answer whether an entire exercise record fits. The [follow-up data](orchid-end-to-end-results.json) preserve these totals separately under `priorGuide`.

- **Hardware:** Windows desktop, Ryzen 7 5700X, 32 GiB RAM, Radeon RX 6600 XT, llama.cpp b13589 Vulkan. One authenticated loopback process at a time, offline mode, one slot, 8 threads, context 24,576, Q8_0 key/value cache, batch and microbatch 1,024, 30 CPU expert layers. The server rejected a request without its temporary credential. No automatic fallback. One Windows reading during rewriting attributed 4.98 GiB of dedicated GPU memory to the server; not a peak.
- **Inference:** Qwen4-35B-A3B UD-IQ2_XXS, two hash-checked shards. Plan work: temperature 0, top-p 1, seed 11. Writing: 0.2, 0.85, seed 211, with 397 and 601 in the extensions. No reported cached tokens. Timings exclude file parsing, model loading, human preparation and review. All **163 responses** replayed against their request digests and output checks. The first 103 calls (1,104.151 s) cover 39 Explorer calls, 10 full-text searches, two payment-focus calls, 20 additional checks, 20 probes, eight paired drafts and four rewrites. The 40 input comparisons took 1,740.386 s and the 20 instruction checks took 891.801 s. The sum of 3,736.338 s covers several experiments, not an exercise duration.
- **Audit:** With Node 24 and project dependencies, run `node --import tsx evaluation/irp-benchmark-audit.mjs --details`. The [offline audit](../../evaluation/irp-benchmark-audit.mjs) checks the [redacted measurements](irp-benchmark-results.json) and [instruction pairs](irp-instruction-check.json), recomputes passage agreement, exercises tier routing and reruns scenario checks on reduced fact graphs. It cannot establish semantic correctness or recreate model output. The two originals, full private receipts and independent review materials are not bundled. The raw replay requires authorised access to the separate Explorer checkout and coordinator archive.
- **Outstanding:** No new hosted comparison, human timings, observed participants, independent ratings, real approval, reviewed AAR or certification finding. The local harness is not a [capstone provider option](../../src/server/config.ts). Keep the 14 December assessed demonstration and its human review sequence separate. Before circulation, confirm permission for any material derived from the separate project.
