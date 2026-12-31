# AI-assisted technical tabletop exercises for SMEs

**Capstone working draft | Updated 30 December 2026 | Evidence from fictional cases only.** This report covers the technical contribution. It is not an approved submission or an exercise after-action report. Share it only after independent reviewers have recorded both judgements.

**Contents:** [Problem](#problem-and-contribution) / [Design](#design-and-implementation) / [Other platforms](#other-tabletop-platforms) / [Form B](#form-b-demonstration-and-fallback) / [Evaluation](#evaluation-design) / [Findings](#findings) / [Handover](#project-status-and-handover) / [Limitations](#limitations-and-next-work) / [References](#references).

**Terms:** SME: small or medium-sized enterprise. TTX: tabletop exercise. IRP: incident response plan. MSEL: master scenario events list, including prepared alternatives. AAR: after-action report. An *inject* is an exercise update. A *closure* identifies which team reply and facilitator review ended that discussion round.

## Abstract

Can a small organisation turn its incident response plan into a discussion exercise without giving a model authority to judge readiness or send the next update? The main demonstration follows an AI-assisted rehearsal from a fictional education centre's network diagram and plan to a cited draft report. The first generated package failed validation. An operator corrected a copy offline and put it through the regular checks. The facilitator released eight of eleven prepared entries. Two decisions received recommendations. Disagreement on the third required clarification and a manual choice. The record preserved the revised answer and excluded the obsolete interpretation from the report.

The same web application supports a Windows package for facilitators and a Docker installation for managed use. In a separate live test, three simulated participants responded as the exercise unfolded. The AI helper asked what the team meant by a network pause before it suggested an approved follow-up. Both reports cited the five closing replies but still needed editing. Separate checks with AI off tested continuity. These results do not show that an SME completed the workflow unaided, that the suggestions were independently judged correct or that preparation took less time.

A further rehearsal tested participation over a private network. The simulated facilitator and three participant roles each signed in once. All 24 messages matched the approved wording for their recipients. The facilitator rejected a suggestion that mistook a question about backup isolation for a conflict over authority. The shorter report also showed why the facilitator needs to record outstanding checks separately from the team's decisions.

## Problem and contribution

For an organiser who also covers IT and security, the work starts before the meeting. They must find the relevant plan passages, translate them into credible pressures for different functions, decide what would count as a good response and justify any conclusions afterwards. The design aims to reduce duplicate work without transferring unchecked assumptions to the exercise.

A generic pack provides prompts. A chat tool can draft alternatives, and a spreadsheet can record decisions. The contribution examined here is the connection between them: which source justified an exercise premise, which role actually received the question, who released a follow-up and which revision supports a finding. A facilitator with the prepared Windows package can do this without a separate technical operator. Someone must still check the source, lead the discussion and judge the result.

### Scope and acceptance

The assessed case concerns one fictional education centre, one disruption to a service and three decisions: limiting disruption, maintaining a safe minimum service and authorising normal use. The [requirements register](../PROJECT.md#requirements) and [Form B crosswalk](../form-b-alignment.md#deliverable-coverage) define the baseline. The candidate's assigned scope is the technical exercise across the interface, server, integration and verification. The operational exercise is another contributor's work. A shared interface is not evidence of a second exercise.

**Table 1. Representative acceptance cases.** These are derived from the requirements, not quotations from SME interviews.

| User need | Requirement and acceptance check | Evidence and boundary |
| --- | --- | --- |
| The reviewer needs to challenge the suggested link between the service and its supporting server. | REQ-001/008/022: correct a sourced claim without losing its origin or treating unknowns as facts. | The [confirmation replay](../evaluation/validation-report.md#iteration-9-profile-confirmation) recovered omitted conditions on a copy. The sources still do not establish a successful restore. |
| The facilitator needs to pause without an earlier approval remaining usable. | REQ-003/006: attempt a send after pause and resume. Require fresh approval for the current content and recipients. | The [route audit](../../evaluation/classhub-integrated-audit.mjs) rejected the earlier approval on all eight tested paths for the demonstration package. |
| The participant needs only the information released to their function. | REQ-005: compare the intended and excluded inboxes. Request the private review and report directly as a participant. | [Inbox and access tests](../../tests/browser/exercise.spec.ts) and [report tests](../../tests/aar.test.ts) check delivery and refusal of access. They cannot prove comprehension. |
| The facilitator needs an auditable report even if the provider fails. | REQ-007/010: after a failed request, add a cited finding manually. Reject empty acceptance and preserve the original record. | [Browser checks](../../tests/browser/aar.spec.ts) exercise manual submission. An intended organiser has not yet been observed doing this unaided. |

## Design and implementation

The [Form B requirements](../form-b-alignment.md) bound the proof to one technical discussion. NIST SP 800-84 separates planning, facilitation and review [1]. ENISA connects objectives, events and indicators [2]. Neither method establishes that an AI interpretation is correct. A small organisation may also have one person facilitating and observing. The [adaptation](../evaluation/exercise-methods-evidence.md) keeps the advance criteria and evidence trail but records any help given rather than assuming independent observers. The resulting [observation guide](../evaluation/tabletop-evaluation-guide.md) and [report template](../evaluation/aar-template.md) distinguish practice, plan adequacy and implementation of an improvement. The [Cyber Trust mapping](../cyber-trust.md#incident-response) relates these distinctions to the organisation's assessment [3].

The distinction matters empirically. A review of 14 computing-education papers found only three that addressed participant assessment [4]. In a related platform study, 35 of 36 learners found the scenario realistic, yet some teams avoided exercise emails because they distrusted them [5]. A positive appraisal of the scenario can therefore coexist with a missed decision opportunity. The studies share authors and concern education, not a controlled SME comparison. They motivate collecting three different observations here: which message reached the role, what the team proposed and whether the organiser found the result useful.

### Other tabletop platforms

The comparison below uses project and supplier descriptions checked on 30 December 2026. It asks when an SME might prefer another tool. It is not a product trial, a feature audit or a comparison of cost, security or staff time.

- **NCSC Exercise in a Box [6].** A team wanting a first discussion can use free, prepared exercises and identify follow-up actions. Reviewing two documents and eleven entries here may be unnecessary for that purpose.
- **T3SF [7], [8].** A team with an existing MSEL can organise delivery across groups in Slack or Discord, inspect events and pause or resume the exercise. That is attractive for a distributed team already using those channels. The present case starts earlier, with a disputed fact in the plan, and ends by checking which answer supports a finding.
- **Action Stations [9].** The closest desktop comparison offers plan citations, conflict checks, local model options, rule-based branches and a draft AAR. Participants can join on their own phones. Separate devices are not a distinguishing claim here. A group requiring local scenario generation has good reason to consider that alternative.
- **ScenX [10].** The supplier describes plan-based scenarios, free-text replies, delivery on several channels and AI reports. Adaptive updates can be automatic or subject to approval. This prototype deliberately requires facilitator approval and a separate send for every update.

Local installation, AI drafting and branching are not claims of novelty. The narrower contribution is a testable account of a decision in an SME exercise. For example, could IT reasonably answer the question it received, did the team agree to restore normal use, and did the finding cite the clarification rather than the earlier disagreement? The case below exposes failures as well as successful checks. It does not establish that another platform could not do the same.

### One web application, two ways to start

The [Windows launcher](../../launcher/Launcher.cs) starts a [local service](../../src/server/desktop.ts). That service and the [managed server](../../src/server/main.ts) use the [same application](../../src/server/app.ts). The facilitator works in a browser. Each installation has its own local SQLite records, including selected source passages, not the original uploads. The two installations do not synchronise.

- **Windows:** the tested ZIP includes the application and its runtime. The launcher starts the local service. The facilitator selects the confirmed profile in the browser, creates private participant passes and leads the exercise. No terminal, Docker installation or exchange of profile files is required.
- **Docker:** a maintainer can build and check the application in a repeatable environment and retain its data in a separate volume. This preserves a managed handover and testing route without requiring each facilitator to maintain containers.

The [Windows launcher](../DECISIONS.md#adr-066---offer-ai-assistance-first-on-windows) selects AI assistance first. This matches the main demonstration and avoids restarting to enable AI after people join. The facilitator chooses where participants connect, signs in to Codex with an approved ChatGPT account if needed and reviews each request. Startup sends no exercise material. When a check fails, the facilitator can retry or choose to continue without AI. A managed Docker installation keeps AI off until its maintainer configures the approved helpers. Both use the same exercise, approval and reporting rules. A [separate local option](../local-aar.md) covers only drafting from five closing responses and reviews. It is not a replacement for the assisted workflow or an automatic fallback.

**Each participant uses their own laptop.** The [Windows launcher](../user-guide.md#separate-laptops) finds the host's active network adapters and fills in the participant address. The facilitator checks the connection, copies the link and gives each person their own one-time pass after locking the package. Direct HTTP avoids certificate setup but does not encrypt traffic. For HTTPS all laptops must trust the certificate. The facilitator's controls stay on the host in either case. Replacing a pass ends access for that role. Completion ends access for all three. The current team response and its author are shared. Earlier versions, the private interpretation and the report remain with the facilitator. The choice of connection does not change who approves a release or what evidence the AI receives.

The prototype uses fictional material only. Even a redacted diagram can show which services share a server. Guided answers avoid uploading a file, but the AI helper can still send their text when the facilitator asks for suggestions.

The facilitator states the aim, reviews cited suggestions and confirms a version. A diagram is useful for locating a system, but text order cannot establish connectivity or authority. The facilitator can instead give guided answers for a limited practice case. This cannot check a plan the SME has not shared. The [server checks the selected version](../../tests/package-selection.test.ts) before preparing a package. Moving that choice into the browser removes a file handover, not the check.

The threat library checks eligibility against the profile. For ClassHub, loss of access to a shared server puts attendance and collection decisions under pressure. The scenario does not establish how a real attacker entered. The generator proposes content within a reviewed family. The facilitator checks objectives, evidence, recipient messages, expected actions, criteria and options before locking. During play, selecting a branch is separate from approving a release and sending it to the correct recipients. The application maps interpretation evidence to reviewed conditions. It can withhold advice, and the facilitator can continue without it. A fixed record anchors the draft after-action report (AAR). See the [source and instruction inventory](README.md#what-is-being-handed-over).

**Where the exercise adapts.** The AI helper drafts background and role messages and selects from controlled events, questions and criteria. The application supplies the rules for the two alternatives at each decision. After locking, the helper interprets a free-text reply; it does not write a new event. An earlier closing reply can explain a reference to a paper list but cannot establish a current action or permission. The facilitator sees a private question when the team disagrees, the answer is unclear or unrelated, or neither alternative fits. A different method is judged by what it protects. If clarification cannot resolve the choice, pause rather than force the team down an unsuitable path. This preserves the approval boundary in Form B at the cost of less freedom to improvise.

**Table 2. Design choices under exercise constraints.** These are engineering trade-offs, not measured differences in staff time.

| Constraint | Simpler alternative and failure mode | Chosen control and cost |
| --- | --- | --- |
| The exercise may pause or the audience may change between approval and send. | Trust the facilitator's previous screen. It can refer to the wrong recipients or revision. | [Recheck approval during release](../../src/server/exercise-service.ts). Invalidated approvals require the facilitator to check again. |
| Different functions see different facts. | Judge every reply against the complete package. The team can appear to miss something it was never asked. | [Match criteria to recipients](../../tests/recipient-assessment.test.ts). This requires additional review of role messages and still cannot measure comprehension. |
| A reply may be revised or an open issue resolved later. | Keep only the last answer, or summarise the transcript without closure links. One loses the change; the other can revive an old decision. | [Retain revisions and follow the closing record](../../src/contracts/aar-review-checks.ts). The longer history needs filtering and human interpretation. |

For example, a citation can be exact yet point to a superseded response. Each update closes against one facilitator disposition, which identifies the response under review or records that none was received. A follow-up and its parent can share a position, so matching only by position is ambiguous. The reporting code resolves those links within the same release. That prevents a follow-up acknowledgement from becoming a sixth team decision. It cannot establish that the team carried out its proposal.

**Figure 1. Logical evidence relationships in the technical workflow.** The diagram shows what each record refers to, not network connectivity or a physical database schema. The [system diagram](../../AI_TTX_Architecture.html) separately shows local storage and the optional external boundary.

```mermaid
flowchart TD
    P[Confirmed profile revision] --> K[Locked package]
    K --> L[Approved release]
    L --> R[Team reply revisions]
    R -->|Current reply| D[Facilitator disposition]
    L -->|Explicitly unanswered| D
    L -->|Information only| A[Acknowledgement]
    A --> D
    D --> C[Closure]
    C -->|All required updates closed| X[Facilitator completes exercise]
    X --> S[Saved record]
    S --> F[Cited findings]
    F --> H[Facilitator report decision]
```

The saved record retains the history as well as the closing references. The [record service](../../src/server/record-report-service.ts) collects them only after completion. The [report service](../../src/server/aar-service.ts) checks the selected record and draft separately. An edited report cannot retrospectively turn a discussion into an action performed during play.

### Form B demonstration and fallback

Form B specifies an integrated web application with AI assistance, facilitator control and an exercise record. It does not prescribe Docker or a separate operator. The change concerns who starts the service and selects the reviewed profile. It does not remove an assessed task or transfer a facilitator decision to the model. The [objective and deliverable map](../form-b-alignment.md#objective-coverage) links the following checks to the evidence.

For the network option, evaluate the same three roles against the same approved messages, evidence, decision criteria and follow-up conditions. A sign-in or delivery is not a response round. A revised reply is not an extra decision. Report private access checks separately from AI agreement and usefulness. Keep the AI-assisted demonstration primary and use offline continuation to show what is still possible if the helper is unavailable.

1. **Define and check the case (FB-01 to FB-05, D01-D05).** Use the fictional ClassHub network diagram and current IRP. Show the exercise aim, AI extraction, the disputed support link, the source correction and the unknown restore result before confirmation. Test text from continuity, impact and recovery documents separately. Five guided answers cannot demonstrate document extraction.
2. **Prepare and review (FB-06 and FB-07, D06-D08).** Link the affected server to service disruption. Show the AI proposal, the rejected content and the human intervention. Check the objectives, role messages, evidence, criteria and alternatives before locking. The [agreed counting rule](../form-b-alignment.md#source-and-authorised-interpretation) gives **11 prepared** entries within the required 10-15: five main updates plus two alternatives at each of three decisions. One choice at each decision gives **eight deliveries and five response rounds**.
3. **Lead and interpret (FB-08 and FB-09, D09-D10).** Show what each participant received, the latest team answer and the AI interpretation. The application can suggest only a reviewed option or withhold advice. The facilitator can clarify, override or pause. Choosing a follow-up does not approve or send it. The server checks the revision, recipients and exercise state again on release.
4. **Review and improve (FB-10, D11).** Trace one finding in the AI draft to the timed record, the closing answer and the facilitator's reason. Distinguish a proposed check from an observed action. The SME decides whether to adopt an improvement.
5. **Evaluate and hand over (FB-11 and FB-12, D12-D14).** Preserve failed attempts and retests. Compare independent judgements and observe a new facilitator before claiming usefulness. The test record, two installation routes and presentation support handover; they do not complete the human evaluation or final submission.

**Offline fallback.** With a locked package, the facilitator can review answers, choose approved alternatives, complete the debrief and write cited findings manually. If preparation fails before a valid package exists, stop or start a separately identified offline example and review it first. Never send a rejected draft. Manual choices establish continuity, not AI performance. Presenting the [record of the assisted case](demonstration.md) without internet is different again: it explains earlier evidence, not a new exercise.

## Evaluation design

The [evaluation protocol](../evaluation/evaluation-methodology.md) separates product controls from team decisions. Keep the same criteria for source accuracy, opportunity to answer, release authority and evidence for findings, whoever prepares the exercise. Record the build, inputs, help received and method used at each stage. Count a model suggestion only where a request produced one. Report a refusal, a withheld recommendation, a revised reply and a manual choice separately. Do not pool browser checks, repeated scripts or offline replacements with live requests.

Use the same [four-part rubric](../evaluation/merlion-review-worksheet.md#output-rubric) for comparable outputs: source support, usefulness of the decision, fit of the interpretation and follow-up, and usefulness of the AAR. Rate each output **2** as written, **1** after a specified edit, **0** reject, or **N/A** when it cannot be judged. For example, a manual follow-up can be checked against the latest reply, but the quality of an absent AI recommendation is not measurable. A critical error blocks use even if the other ratings are high. These are not scores for staff or the SME.

1. **Software tests.** Parser limits, confirmation, content checks, recipient-specific assessment, release authority, manual continuation and record integrity. Browser tests use disposable data. They are not user observations.
2. **Controlled cases.** The 9 December case supplies historical defects and a separate check of all eight manual routes. The [14 December case](../evaluation/validation-report.md#iteration-7-integrated-rehearsal) used the same two PDFs, a new profile, contrasting scripted answers and simulated facilitator reviews. The [15 December retest](../evaluation/classhub-alignment-10.md) reused the extraction, not the original confirmed profile. These are related observations, not independent samples.
3. **Delegated AI review.** On 17 December, Codex [assessed six subjects](../evaluation/classhub-review-2026-12-17.md) and recorded three first decisions, followed by three judgements with earlier messages, before opening the coordinator comparison. Prior project context was known. The reviewer subsequently worked on the software corrections. This was not an independent human study.
4. **Unexpected replies.** The [30 December checks](../evaluation/off-script-live.md) separate two new scripts, a targeted retest and a discussion between three role agents without prepared replies. They used different versions during development. Record the recommendation, the reason and the facilitator decision separately. Do not count the role agents as human reviewers.
5. **Human evidence, pending.** The study still lacks supervisor or subject-matter feedback, an unexposed human comparison and observations of an intended organiser. The unit of comparison is a decision at a specified revision, not every quotation, role or model label.

The known-answer material itself required correction: for uncertain collection, informing the Centre Manager mattered as well as supervision and parent contact. The [revised source key](../evaluation/classhub-decision-reference-v2.md) still requires independent human checking.

## Findings

### Main demonstration: AI-assisted ClassHub

On 14 December the rehearsal made six live requests through the application services: one extraction, one package proposal, three initial response assessments and one draft AAR. No second assessment followed the clarification. This is the [main demonstration](demonstration.md), not a recording of a facilitator completing the later Windows interface. Separate browser checks below establish what was tested through that interface.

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

The [recorded retest usage](../evaluation/classhub-alignment-10.md#verification) was 52,740 input and 9,936 output tokens across five requests, excluding extraction. The report accounted for 32,216 input tokens. Reusing existing citations for the workbook discussion avoids requesting a second analysis. These counts describe one rehearsal, not a price, subscription allowance or estimate of effort saved.

### Repeatability on a separate script

On 27 December, three [matched rehearsals](../evaluation/classhub-repeat.md) used disposable copies of a different, pilot-stage ClassHub package. The same five answers intentionally included an unresolved disagreement followed by agreement to check first. Each rehearsal matched all 16 expected action labels and all three follow-up choices. Twice, however, the model treated agreement on the next step as an unverified claim about the outside world. Agreement and execution require different evidence.

The nine matches came from comparing suggestions at updates 2, 3 and 5 three times. The team limited the proposed restriction (2A), did not name a checker for the list (3B) and held normal use pending checks and approval (5A). The application applied the approved rules to the conditions the model identified. The facilitator still chose the route. These were three repeated cases, not nine independent decisions.

**Table 3. Direct citations and chronology in the pilot study.** Counts refer to the five closing team replies per rehearsal, not to independent participants.

| Draft and scope | Replies cited in each draft | What still required judgement |
| --- | --- | --- |
| Full record, three original drafts | 4/5, 4/5, 4/5 | Each cited the fifth decision but not the fourth team reply explaining the disagreement. |
| Revised full record, same three saved inputs | 5/5, 5/5, 5/5 | Each directly quoted all 15 team fields and traced the disagreement to its resolution. The [facilitator assessment](../evaluation/classhub-facilitator-review.md#revised-full-reports) identified wording changes in two drafts. |
| Final responses, three original drafts | 5/5, 5/5, 5/5 | All asked how to resolve a disagreement already settled at the next update. |
| Revised final-response questions, three targeted probes | 5/5, 5/5, 5/5 | All asked how to verify the agreed check while retaining the hold and approval condition. This was a retest of the known case. |

The facilitator can retrieve the questions, criteria and responses independently of the model's selection. A closing decision not quoted in full now appears separately as context. That does not inflate the direct citation count. None of the three revised full drafts needed this safeguard.

The revised interpretation instruction removed the false flag on three repeats while still flagging a claim of completed work and a separate genuine disagreement. The latter probe received partial credit for “When could IT check the result?” It specified neither a review commitment nor a check of recovered work. A [separate fictional depot test](../evaluation/classhub-repeat.md#closing-replies-and-partial-credit) reproduced the second error three times. After revision, the question received no credit on either criterion in three repeats. A concrete but incomplete request still merited partial coverage. All 13 final comparisons matched the development expectations, not an independent rating. The original ClassHub grading probe was not resubmitted.

### Different responses and no-file preparation

In [eight further scripted exercises](../evaluation/varied-teams.md), the contact question identified the person deciding on restrictions. A callback to a parent no longer addressed that criterion. The AI helper proposed 132 of 138 labels in line with the prewritten keys across revisions. Two of the six differences exposed weaknesses in the keys themselves. After the last adjustment all 53 comparisons in three new exercises matched. The examples informed development, so this is not an independent estimate of accuracy.

All 24 closing suggestions matched the intended route. The system also withheld advice twice until the script clarified the decision. One team named a paper register and checker while explicitly bypassing a collection check. The route fitted the limited-service decision but did not endorse that bypass. All eight full reports cited the five closing actions. One of eight shorter drafts failed validation. An earlier, valid short draft treated a definite but unsafe instruction as a strength.

One fictional dispatch organisation used the full facilitator interview instead of a plan or diagram. Two rehearsals tested reported practice, not adherence to a written procedure. [Selective disclosure](../evaluation/guided-ai-risk.md) reduced what left the computer but did not make the hosted tasks local or demonstrate regulatory compliance.

### Guided intake and grading

The facilitator can now check names and directly stated service dependencies in small groups. The system still records a decision for each item and requires separate confirmation of the profile. Permission, responsibilities, recovery conditions and uncertain statements stay separate. In [two browser checks with fixed suggestions](../evaluation/guided-windows.md#grouped-source-review), it took 12 decisions to keep or leave out 24 Merlion suggestions and 30 decisions for 63 print shop suggestions. These counts exclude reading, corrections, reasons and confirmation. They do not establish a time saving or show whether an SME would spot an incorrect suggestion.

In a separate Windows rehearsal, the facilitator made 51 decisions for 60 suggestions. A planning note lost its last words and the app could not explain a failed draft. The [revised workflow](../evaluation/guided-windows.md#from-source-checks-to-the-printed-report) keeps the whole note for correction and requires approval for another AI request. It shows the evidence before the assessment editor and uses the same finding numbers on screen and in print. The grading criteria did not change. The facilitator still decides what to send and when.

The [test supplement](../evaluation/final-report-test-results.md) separates complete plays from checks of individual replies. Four earlier interview exercises matched 59 of 63 coverage labels and 11 of 12 follow-up messages. On review, two disputed partial labels were justified. One answer received credit for a service deadline it did not identify; another lost credit despite assigning an internal warning. The original comparisons were retained.

The next six fictional contexts included two complete plays and four focused grading cases. Of 76 proposed labels, 75 matched, including all 42 checks of the disputed criteria. One team explicitly declined to verify its records but received partial credit. The revised validator rejects this contradiction without deleting the reply. The two complete plays produced four drafts, two scopes per record. Each cited all five closing replies and all 15 team fields. These figures measure evidence coverage, not report acceptance.

The [six subsequent exercises](../evaluation/irp-first-six.md) used a short fictional incident response plan and three selected organiser summaries per business, without a diagram or continuity document. All six reached debrief, one after a rejected generation and a reviewed retry. The 30 new replies matched 93 of 97 coverage labels and 17 of 18 follow-up choices. Rechecking only the five restart replies after clarifying the distinction between test restoration, reconnection and normal service gave 19 of 20 labels and all five choices. The original results were not replaced.

All twelve drafts cited the five closing actions for their exercise. The full-record findings omitted three information requests from a single case. The final-responses version attached all 90 team fields in software. This is evidence for the narrower report as a completeness check. It does not establish that the two scopes are equally useful or that diagrams would never affect a decision.

The [28 December review](../evaluation/irp-aar-three-way.md) examined two new drafts for each of those same six records. Both formats cited all five closing replies, yet the development reviewer proposed edits to nine of the twelve drafts. A complete set of references did not guarantee useful advice. These were not twelve more exercises or independent acceptance decisions.

### When participants go off script

The [four later exercises](../evaluation/off-script-live.md#results-by-version) used fictional material and 36 live requests, including 25 assessments and seven report drafts. Two started with the plan and network diagram. The other two used the prepared example, so they supply no further evidence of generation. A reply about lunch, a disputed instruction to close the centre and a proposal to retire ClassHub permanently each led to clarification rather than a forced choice. Recognition was imperfect: the helper initially treated lunch arrangements as an unverified incident claim.

One early full draft quoted two discarded replies under strengths. In another exercise the recommended follow-up fitted, but the helper credited permission to restore as permission to reopen. A short report question repeated that assumption. The facilitator rejected both the assessment and the short draft in that exercise. A separate retest distinguished waiting for an authorised decision from proceeding without one. The helper chose the same follow-up for the repeated reply but changed its judgement of permission. Comparing the letters alone would have missed the error.

In the [discussion without a prepared answer](../evaluation/off-script-live.md#d-a-discussion-without-a-prepared-answer), IT meant asking everyone to stop using a shared network, not disconnecting the centre. The facilitator put the private clarification question to the team. It agreed on the scope, but had not stated whose direction IT would wait for. The facilitator sent the option asking for confirmation. Both reports cited all 15 team fields. The shorter draft linked two different reviews, and both raised the timing of a review not yet due. The test facilitator edited the questions. Exact quotations did not settle their meaning.

Across those four exercises all 96 role messages matched the approved deliveries. All 192 direct requests by participants to four private resources were refused. Each exercise used four isolated browser sessions on one computer. This is not a test of separate laptops over Wi-Fi. The team reply is shared, not anonymous. Hosted assessment now includes eligible earlier replies in the preview. The wider report can include revisions, notes and the debrief.

After these exercises, [further checks](../evaluation/off-script-live.md#software-checks) covered two facilitator tabs and edits to both hosted reports. A later rejection removes the private suggestion after refresh. Both report editors now restrict team evidence to closing replies and check for wording that assumes one permission covers two decisions. Applying the wording check offline to the original proposals identified the question above. It did not detect confusion between the two review times. These checks do not count as further live trials.

### Separate participant devices

The [live AI rehearsal over HTTPS](../evaluation/lan-rehearsal.md) used the two fictional Merlion PDFs in a fresh installation. Three role agents received their own briefings and released messages. One physical computer hosted the isolated network, with three separate participant addresses and a local facilitator browser. Eleven reviewed entries yielded eight releases and 24 matching role deliveries. All 120 requests for facilitator-only or unrelated resources from signed-in participant browsers were refused. The four sign-ins covered one facilitator and three roles. This was not a field trial.

There were seven submissions for five decisions. The first written containment reply omitted who directed IT. The team clarified this, then asked whether backup isolation had been approved. The AI helper treated the question as a contradiction. The facilitator rejected the assessment and chose the follow-up manually. A revised instruction on a copy of the same input produced a different suggestion that distinguished authority from execution. An unrelated stationery request led to a clarification, not an automatic update.

Both reports cited all five final actions, reasons and requests without quoting a discarded answer. The full draft contained five proposed improvements. The shorter draft contained none because the facilitator recorded uncertainty in observations, not as open points. On a separate continuation with the same final replies, recording four open points led to four proposed questions. One asked what IT disconnected, even though disconnection was not established. Another asked what a request confirmed. This prompted a more precise check before acceptance. The application did not assign these actions to people or mark them complete. The versions, reviews and evidence limits are recorded in the rehearsal, not combined with the earlier four exercises.

A separate [direct HTTP exercise](../evaluation/lan-rehearsal.md#direct-http) tested the shorter setup without an AI account or certificate. The example used different text but the same structure: five main updates and six alternatives reviewed before play. Eight updates reached three role inboxes, with five team replies and a facilitator review of the report. This tests access and continuity, not the quality of the AI suggestions or how long an unaided team would take.

### Offline checks on the two installations

The [31 December startup check](../evaluation/guided-windows.md#ai-assisted-startup) concerns the Windows first screen, not model quality. A facilitator can select separate laptops without first opening and restarting a private session. An empty practice folder with a locally recognised Codex sign-in offered AI drafting first. Cancelling a request left manual preparation available. This check did not send an exercise to ChatGPT or replace the live demonstration.

The [29 December Docker check](../evaluation/validation-report.md#fresh-docker-deployment) used an earlier build. A fresh installation completed a single delivery check and a separate Merlion exercise. Replacing the container with the same image and volume retained prior messages but cancelled approval to send the next one. The manual draft remained unapproved. That build passed 423 automated tests and 63 browser tests.

The [30 December Windows check](../evaluation/guided-windows.md#three-separate-cases) started twice with empty data. One exercise used the prepared example. The other used the two PDFs, five answers and two manually checked source links. Each reached 24 role deliveries, five shared replies, three acknowledgements, a debrief and a manual report with five findings and one proposal. A script submitted the facilitator review and reopened the report. A third, file-free case tested restart and first delivery only.

**Which parts were the same?** The [30 December comparison](../evaluation/validation-report.md#windows-and-docker-comparison) found an exact match for all 101 compiled application files in the ZIP against Docker, including the browser interface and the server checks for profile selection, delivery and reporting. Docker included nine further files for the managed installation. A repeat of the document exercise against that runtime also reached the reviewed report. Its worksheet was unchanged after restart. This is evidence about the shared application, not equivalence of the launchers, AI connections or operating environments.

That 30 December comparison passed 444 automated tests and 74 browser tests on both Windows and Linux. The [next build](../evaluation/off-script-live.md#software-checks) passed 467 automated tests and 79 browser tests on both. All 103 compiled application files in that Windows ZIP matched Docker. The [safeguard checks](../evaluation/guided-windows.md#verification-record) detected all 86 selected removals in preparation and all 29 in reporting, including the previously missed profile and locked-package checks.

The [HTTPS build](../evaluation/lan-rehearsal.md#software-checks) passed 504 automated tests and 82 browser tests on both systems. All 108 compiled application files in the ZIP matched Docker. Tests detected all 86 selected preparation changes and all 32 reporting changes, including three new checks on review times and evidence requests. Count each suite once. These are targeted checks, not proof that the AI is accurate or that a particular network is secure.

The [31 December direct IP build](../evaluation/lan-rehearsal.md#direct-http) passed 508 automated tests and 82 browser tests on both systems. Its 108 compiled Windows application files matched the Linux build. The extra checks tested connection settings and participant access. These are not additional AI trials or independent participant ratings.

### Relevance to an SME

Form B requires an evaluated prototype. Cyber Trust asks a different question: did the organisation put its arrangements into practice? The [workbook cross-reference](../cyber-trust.md#classhub-walkthrough) places stakeholder practice at Promoter B.21.4 (H224) and the subsequent improvement review at Performer B.21.5 (H225) [3]. Exercising the three accounts does not verify contactability (H223). The SME retains its assessment and should revisit other domains only where a finding warrants it.

The case plan calls for the full incident response team when ClassHub is unavailable. Extraction identified the Data Protection Officer, but the scripted profile review excluded that role on 14 and 15 December. Neither package explicitly covered the consultation. The next facilitator should agree how to involve the adviser and observe who requests advice. This [limitation in exercise scope](../evaluation/classhub-decision-reference-v2.md#who-should-be-involved) is not evidence of a breach, an extraction error or a mistake by participants.

## Project status and handover

The technical workflow has been implemented and tested. The controlled demonstration required intervention. Independent validation and recipient acceptance remain open.

**Table 4. Selected milestones and follow-up.** These dates record observed results, not planned deadlines.

| Date in December 2026 | Evidence and response | What remained |
| --- | --- | --- |
| 14 | A live package failed structural validation. An operator preserved the failed case and corrected a copy offline. | Check a fresh generation separately rather than calling the intervention a first-pass success. |
| 15 | The revised profile retained four decision conditions. Two role or question edits were still needed. | Check what each role knows at the point of decision. |
| 17 | A delegated AI critique distinguished a reconnection instruction from a permission decision. | Collect independent first and contextual judgements before revealing outcomes. |
| 26-27 | The [pilot](february-pilot.md) and separate repeatability study tested briefing placement, response advice and the draft report. | Obtain facilitator review before locking the pilot. Keep the demonstration case unchanged. |
| 28 | Reviewing new drafts for the same six records found changes were still needed in nine of twelve. | Ask an independent reviewer whether the advice is useful. |
| 29-30 | Docker retained exercise history across container replacement. A script took two Windows exercises to reviewed reports without an operator file. Both installations completed the document case with AI off. A separate local network rehearsal reached both reports with live AI. | Test an approved release with a first-time organiser and four physical laptops on the intended network. |

The [operator procedure](operator-guide.md) and [transfer record](README.md#transfer-record) support a clean installation and an observed release without transferring private exercise data. A successful self-test is not a receiving operator's acceptance. The operational team receives [shared boundaries](../operational-handoff.md), not responsibility for the technical evidence. Coaching retries and an additional readiness engine were deferred, not counted as assessment deliverables. The former standalone contact check was withdrawn, not deferred.

**Maintenance.** New exercise inputs, facilitator decisions and edits to this report need no software release. The EXE starts the application; it does not contain the whole system. A change to the interface, server, runtime or bundled examples requires a [new tested ZIP](operator-guide.md#updating-an-installation), not a replacement EXE alone. A maintainer updates Docker separately. Neither route depends on the other. The [same-build replacement check](../evaluation/guided-windows.md#replacing-the-application-folder) preserved the worksheet and source links. A later development build reopened a [copy of the network exercise](../evaluation/lan-rehearsal.md#what-the-reports-missed) with both reviewed decisions and identical worksheets. This does not establish general compatibility across releases.

**Distribution.** The [Windows release workflow](release-draft.md) links the complete application and a checksum to the source revision. After the automated, browser and packaged application checks pass, a push to `main` produces a public preview. A maintainer identifies a version for handover by tagging a reviewed commit on `main`. GitHub also provides source archives [11]. They are not the Windows application. The workflow does not update an installation, test Docker or call live AI. The local checks did not publish a release or test a recipient download. This supports D13, not user acceptance or independent assessment.

## Limitations and next work

One fictional case cannot establish cross-sector transfer. The intervention, prior familiarity with the sources, scripted contrasts and lack of independent participants limit inference. A simulated acceptance is not a human rating. The two sources did not demonstrate restoration, and no-file intake was checked separately. The app requires setup and review effort; a reduction in total organiser time has not been measured.

### Why an SME might decline

- **Access and trust.** The unpublished Windows build is unsigned and requires a trusted 64-bit Windows computer. An SME may not permit the software or have anyone to approve releases, protect local backups and test an update. Docker moves those tasks to a maintainer.
- **Privacy and AI access.** The prototype is restricted to fictional inputs. Keeping the database local does not keep hosted requests on the device. A team may lack an approved account, connectivity or permission to send even selected passages. The SME retains its own AI risk decision.
- **Meeting effort.** The [one-computer test](../evaluation/guided-windows.md#three-separate-cases) visited every inbox. It involved 27 participant sign-ins and ten facilitator sign-ins for one exercise. Those 37 sign-ins were handovers, not a requirement of the exercise. Four separate sessions avoided them. Each laptop must be able to reach the selected address and port. A guest network may prevent this. Direct HTTP removes certificate setup but exposes traffic to anyone able to read it on that network. The facilitator still needs to check which person joined each role.
- **Fit and review effort.** The custom offline case assumes shared files, in-house IT and three roles. It cannot stand in for an outsourced service or every incident type. The facilitator must still check eleven entries, resolve unfair questions and review suggested actions. For a generic awareness session, a prepared public exercise may be enough.

### Next evaluation

The [remaining human evaluation](../evaluation/human-review-return.md) should start with an intended organiser receiving an approved distribution and first-use instructions, not a prepared account or answer key. Observe first launch, private handovers, recovery and the explanation of one proposed action. Record where help is needed. Compare with the organiser's usual method, such as an exercise pack and a spreadsheet, at the same output quality. Manual work inside the app is not that baseline. Record setup, active review, support, waiting and failed attempts separately. Count a task transferred from an operator to a facilitator once, not as time saved.

**Conclusion.** The prototype carried a source-specific discussion through controlled releases to a reviewable report after an intervention. Its strongest evidenced contribution is preserving what was proposed, who decided and what remained unknown. Whether that is useful enough to justify the work for an SME is still an empirical question.

## References

[1] T. Grance, T. Nolan, K. Burke, R. Dudley, G. White, and T. Good, *Guide to Test, Training, and Exercise Programs for IT Plans and Capabilities*, National Institute of Standards and Technology, SP 800-84, Sep. 2006, secs. 4.1-4.5 and app. A.3. [Online]. Available: [NIST publication](https://csrc.nist.gov/pubs/sp/800/84/final).

[2] European Union Agency for Cybersecurity, *The ENISA Cybersecurity Exercise Methodology*, version 1.0, Feb. 2026, secs. 3.1-3.2, 5.1-5.2 and 6.2. [Online]. Available: [ENISA publication](https://www.enisa.europa.eu/sites/default/files/2026-02/The%20ENISA%20Cybersecurity%20Exercise%20Methodology.pdf).

[3] Cyber Security Agency of Singapore, *CSA Cybersecurity Certification: Cyber Trust mark*, 2nd ed., Apr. 2025, annex B.21.3-B.21.5, pp. 106-107. [Online]. Available: [CSA publication](https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf).

[4] J. Vykopal, P. Čeleda, V. Švábenský, M. Hofbauer, and M. Horák, “Research and practice of delivering tabletop exercises,” in *Proc. ACM ITiCSE*, 2024, doi: [10.1145/3649217.3653642](https://doi.org/10.1145/3649217.3653642). [Author version, secs. 5-6](https://arxiv.org/pdf/2404.10206#page=4).

[5] V. Švábenský, J. Vykopal, M. Horák, M. Hofbauer, and P. Čeleda, “From paper to platform: Evolution of a novel learning environment for tabletop exercises,” in *Proc. ACM ITiCSE*, 2024, doi: [10.1145/3649217.3653639](https://doi.org/10.1145/3649217.3653639). [Author version, p. 6](https://is.muni.cz/publication/2390899/2024-ITiCSE-paper-platform-evolution-novel-learning-environment-tabletop-exercises-paper.pdf#page=6).

[6] UK National Cyber Security Centre, *Exercise in a Box*. [Overview](https://www.ncsc.gov.uk/section/exercise-in-a-box/overview) and [Getting started](https://www.ncsc.gov.uk/section/exercise-in-a-box/getting-started). Accessed 30 Dec. 2026.

[7] Base4 Security, *T3SF: Technical Tabletop Exercises Simulation Framework*. [Project description and installation](https://github.com/Base4Security/T3SF/blob/main/README.md). Accessed 30 Dec. 2026.

[8] T3SF, *Graphical user interface*, version 2.5 documentation. [Exercise controls and MSEL viewer](https://t3sf.readthedocs.io/en/latest/T3SF.Gui.html). Accessed 30 Dec. 2026.

[9] Action Stations, *Action Stations*. [Project description, live participation and report drafting](https://github.com/actionstations-ai/actionstations). Accessed 30 Dec. 2026.

[10] ScenX, *ScenX Platform*. [Scenario design, live exercise control and reporting](https://scenx.ai/platform). Accessed 30 Dec. 2026.

[11] GitHub, *About releases* and *Managing releases in a repository*. [Access and source archives](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) and [drafts, release assets and pre-releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository). Accessed 30 Dec. 2026.

## Before submission

**Change record for the candidate to confirm.** The assessment argument above retains the signed objectives and deliverables. It is not a ruling on Form B1. Confirm the change procedure and permitted demonstration environment with the supervisors. If they classify the packaging or workflow change as a project revision, follow the signed change process and supply the revised Form B. Do not treat this draft as approval.

**Assistance record for the candidate to verify.** Codex assisted with the 27 December rubric and report changes, the Windows workflow and its checks, the 30 December platform comparison, test scripts, interpretation of results, assessment mapping, technical analysis and wording in this draft. The signed-in model also produced the exercise interpretations and report proposals evaluated in the study. These are distinct uses. Add any other assistance, identify the sections retained and record what the candidate checked, changed and can defend. This note does not certify personal review or authorship.

Candidate: use the [F2 evidence review](circular-f2.md) to add personal contributions, relevant coursework, actual review dates, experience and independence of reviewers, first choices with denominators and disagreements, resulting changes and retests, observed usefulness and permissions. State limitations even when no return is available. Check all sources against the originals and apply the institution's required format, authorship and assistance disclosures, references and submission checks. Use the [source appendix](../evaluation/exercise-methods-evidence.md) for editions and page locators and the [validation report](../evaluation/validation-report.md) for results. Remove this editorial note only in the assessed copy.
