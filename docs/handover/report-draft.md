# AI-assisted technical tabletop exercises for SMEs

**Capstone working draft | 17 December 2026 | Evidence from fictional cases only.** This report covers the technical contribution. It is not an approved submission or an exercise after-action report. Share it only after independent reviewers have recorded both judgements.

## Abstract

Can a small organisation turn its own incident response plan into a discussion exercise without giving a model the authority to judge its readiness or deliver the next event? The prototype links source review, controlled scenario generation, role-specific delivery, response interpretation and an evidence-linked draft report. A scripted rehearsal for a fictional education centre completed eight releases from eleven prepared entries. The first live package failed validation. An operator corrected a copy offline and put it through the regular review path. Two initial decisions received recommendations; a disagreement on the third required clarification and a manual choice. The record preserved the revision and excluded the obsolete interpretation. The case demonstrates control of one assisted workflow, not first-pass reliability, independent agreement or reduced preparation effort.

## Problem and contribution

For an organiser who also covers IT and security, the work starts before the meeting. They must find the relevant plan passages, translate them into credible pressures for different functions, decide what would count as a good response and justify any conclusions afterwards. The design aims to reduce duplicate work without transferring unchecked assumptions to the exercise.

A generic pack provides prompts. A chat tool can draft alternatives, and a spreadsheet can record decisions. The contribution examined here is the connection between them: which source justified an exercise premise, which role actually received the question, who released a follow-up and which revision supports a finding. The prototype trades some convenience for inspectable decisions. It still requires an operator, preparation review and facilitator judgement. The comparison is a design rationale, not a measured advantage over those alternatives.

## Design and implementation

The [Form B requirements](../form-b-alignment.md) bound the proof to one technical discussion. In the project's [methodology synthesis](../evaluation/exercise-methods-evidence.md), NIST SP 800-84 informs planning, facilitation and review; ENISA's exercise methodology connects objectives, events and indicators. The project adapts these into an [observation guide](../evaluation/tabletop-evaluation-guide.md) and [report template](../evaluation/aar-template.md). The [Cyber Trust mapping](../cyber-trust.md#incident-response) focuses on practising responsibilities and reviewing improvements. Participation, plan adequacy and implementation of an improvement require different evidence. The SME retains its assessment.

The [application server and SQLite database](../architecture.md#system-architecture) run locally. The application keeps source passages, not the uploaded files. AI is off by default. When enabled, a separate AI helper on the Windows computer sends the requested task to ChatGPT. The model can propose an update, but only the facilitator can release it.

The prototype uses fictional material only. Even a redacted diagram can show which services share a server. Guided answers avoid uploading a file, but the AI helper can still send their text when the facilitator asks for suggestions.

The facilitator states the aim, reviews cited suggestions and confirms a version. A diagram is useful for locating a system, but text order cannot establish connectivity or authority. The facilitator can instead give guided answers for a limited practice case. This cannot check a plan the SME has not shared. The operator must bind generation to the correct confirmed revision.

The threat library checks eligibility against the profile. For ClassHub, loss of access to a shared server puts attendance and collection decisions under pressure. The scenario does not establish how a real attacker entered. The generator proposes content within a reviewed family. The facilitator checks objectives, evidence, recipient messages, expected actions, criteria and options before locking. During play, selecting a branch is separate from approving a release and sending it to the correct recipients. The application maps interpretation evidence to reviewed conditions. It can withhold advice, and the facilitator can continue without it. A fixed record anchors the draft after-action report (AAR). See the [source and instruction inventory](README.md#what-is-being-handed-over).

## Evaluation design

The [evaluation protocol](../evaluation/evaluation-methodology.md) separates product controls from team decisions. The first three sources below are available. Human observations remain outstanding.

1. **Software tests.** Parser limits, confirmation, content checks, recipient-specific assessment, release authority, manual continuation and record integrity. Browser tests use disposable data. They are not user observations.
2. **Controlled cases.** The 9 December case supplies historical defects and a separate exercise of all eight manual routes. The [14 December case](../evaluation/validation-report.md#iteration-7-integrated-rehearsal) uses the same two PDFs, a new profile, deliberately contrasting scripted answers, simulated facilitator reviews and six live requests. The [15 December retest](../evaluation/classhub-alignment-10.md) reused the extraction, not the original confirmed profile. The two scripted runs are related observations, not independent samples.
3. **Delegated AI review.** On 17 December, Codex [assessed six subjects](../evaluation/classhub-review-2026-12-17.md) and recorded three first decisions, followed by three judgements with earlier messages, before opening the coordinator comparison. Prior project context was known. The reviewer subsequently worked on the software corrections. This was not an independent human study.
4. **Human evidence, pending.** The study still lacks supervisor or subject-matter feedback, an unexposed human comparison and observations of an intended organiser. The unit of comparison is a decision at a specified revision, not every quotation, role or model label.

The known-answer material itself required correction: for uncertain collection, informing the Centre Manager mattered as well as supervision and parent contact. The [revised source key](../evaluation/classhub-decision-reference-v2.md) still requires independent human checking.

## Findings

**Traceability did not guarantee relevance.** The new extraction produced 38 pending statements. The targeted rules raised no issue, but internal support had been linked to the business service rather than the server instance required by the scenario. Reviewing the p.3 register corrected the scope without inferring responsibility for other equipment. The operator retained nine statements, edited seven and added two. Twenty-two others were outside the exercise, not necessarily erroneous. The confirmed set retained two unknowns: next class time and latest restore-test outcome. These review decisions cannot be converted into a precision score.

**A rejected draft was a useful failure.** A supplier-only note appeared in an internally supported case. The server refused the single live proposal. An operator removed the note on an offline copy and submitted it to normal validation. Two further notes were dropped during review. The tightened provider schema subsequently rejected the original and allowed the corrected copy offline. The product did not repair itself. In a [separate live retest](../evaluation/validation-report.md#iteration-8-generation-retest) with the same confirmed profile, one new proposal reached review at the first attempt. All eleven entries remain pending. This demonstrates a possible successful path, not a reliability estimate or proof of causation.

**Opportunity to answer mattered.** Five main updates and two alternatives at each of three decisions gave eleven prepared entries. The three functions had 33 prepared views and 24 delivered messages across eight releases. Five rounds produced six answer records because one changed. The three selected follow-ups were informational. All 15 intended action keys in this package matched a question and criterion. This is a structural check, not proof that each question was understandable. The historical package had a different set of 16 actions, one not asked. The fractions should not be treated as a matched improvement estimate.

**The useful distinction was between a proposed check and a completed check.** At update 2 a limited hold respected decision authority. At update 3 the team requested the latest list and delegated verification. That satisfied the decision condition without claiming the list was current. At update 5 the speakers disagreed about authority. No recommendation was offered. The team clarified it would hold normal use pending checks and a Director decision. The facilitator selected the follow-up manually. Neither the abstention nor that later choice is a third successful prediction.

**The record constrained reporting.** The [integrity check](../../evaluation/classhub-integrated-audit.mjs) compared approvals, assignments, delivered text, closures, current and superseded answers and report references. Both answer versions remained, but the earlier interpretation was excluded. The [unapproved report](../evaluation/classhub-aar-7.md) contains nine findings, eleven citations and four proposals. A practical candidate for review is a handover using changed collection permissions. In contrast, a missing scenario time may call for an exercise edit rather than a corrective action against the SME. None of the proposals is an assigned commitment.

### What the review found

The AI reviewer chose the same two concrete follow-ups as the service and sought clarification on the third. Earlier messages explained who could make the local decision and who could approve a restart. They did not justify asking Operations to name a reconnection approver. The plan requires IT to consult the Centre Manager. Treating that wording problem as a participant failure would misstate the evidence.

The [review of the four proposals](../evaluation/classhub-review-2026-12-17.md#report-decisions) retained the class-list check, recommended separate records of authority and recovery evidence, and moved the clock question to exercise design. On separate copies, the reviewer also reproduced and [retested two software defects](../evaluation/validation-report.md#delegated-review-and-retests): a changed role could escape review, and a claim of completed approval could pass as a proposal.

### What the retest changed

The [15 December retest](../evaluation/classhub-alignment-10.md#decisions-and-evidence) recovered four qualifications lost in earlier profile review. The generated questions met the structural rules, yet Operations lacked a consultation instruction at update 4. At update 5, IT had the instruction but was not asked the corresponding question. The facilitator corrected both before play. A question somewhere in a package is not necessarily a fair opportunity for the person expected to answer it.

The two responses about paper records illustrate why the report must identify its source. The demonstration team named a checker. The retest team did not. In the latter case the model withheld advice and the facilitator chose 3B. An omission in a scripted answer should prompt a question about responsibility, not a conclusion that the organisation lacks a procedure. The second draft had nine findings, thirteen citations and four proposals. It was not signed off.

The [recorded retest usage](../evaluation/classhub-alignment-10.md#verification) was 52,740 input and 9,936 output tokens across five requests, excluding extraction. The report accounted for 32,216 input tokens. Reusing existing citations for the workbook discussion avoids requesting a second analysis. These counts describe one run, not a price, subscription allowance or estimate of effort saved.

### Relevance to an SME

Form B requires an evaluated prototype. Cyber Trust asks a different question: did the organisation put its arrangements into practice? The [workbook cross-reference](../cyber-trust.md#classhub-walkthrough) places stakeholder practice at Promoter B.21.4 (H224) and the subsequent improvement review at Performer B.21.5 (H225). Exercising the three accounts does not verify contactability (H223). The SME retains its assessment and should revisit other domains only where a finding warrants it.

The case plan calls for the full incident response team when ClassHub is unavailable. Extraction identified the Data Protection Officer, but the scripted profile review excluded that role in both runs. Neither package explicitly covered the consultation. The next facilitator should agree how to involve the adviser and observe who requests advice. This [limitation in exercise scope](../evaluation/classhub-decision-reference-v2.md#who-should-be-involved) is not evidence of a breach, an extraction error or a mistake by participants.

## Limitations and next work

One fictional case cannot establish cross-sector transfer. The intervention, prior familiarity with the sources, scripted contrasts and lack of independent participants limit inference. A simulated acceptance is not a human rating. The two sources did not demonstrate restoration, and no-file intake was checked separately. The app requires setup and review effort; a reduction in total organiser time has not been measured.

The [remaining human evaluation](../evaluation/human-review-return.md) concerns how an organiser handles the material, where help is needed and whether the proposed improvements are useful. A comparison with the organiser's normal method would need equivalent outputs and separate records of setup, active review, operator effort, waiting and failed attempts. Testing the same controls on unfamiliar inputs would address transfer beyond this case.

**Conclusion.** The prototype carried a source-specific discussion through controlled releases to a reviewable report after an intervention. Its strongest evidenced contribution is preserving what was proposed, who decided and what remained unknown. Whether that is useful enough to justify the work for an SME is still an empirical question.

## Before submission

Candidate: add the actual review dates, experience and independence of reviewers, first choices with denominators and disagreements, resulting changes and retests, observed usefulness and permissions. Include limitations even when no return is available. Apply the institution's required format, authorship and assistance disclosures, references and submission checks. Use the [source appendix](../evaluation/exercise-methods-evidence.md) for editions and page locators and the [validation report](../evaluation/validation-report.md) for results. Remove this editorial note only in the assessed copy.
