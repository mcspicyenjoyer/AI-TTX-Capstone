# AI-assisted technical tabletop exercises for SMEs

**Capstone working draft | Updated 27 December 2026 | Evidence from fictional cases only.** This report covers the technical contribution. It is not an approved submission or an exercise after-action report. Share it only after independent reviewers have recorded both judgements.

**Contents:** [Problem](#problem-and-contribution) / [Design](#design-and-implementation) / [Evaluation](#evaluation-design) / [Findings](#findings) / [Handover](#project-status-and-handover) / [Limitations](#limitations-and-next-work) / [References](#references).

**Terms:** SME: small or medium-sized enterprise. TTX: tabletop exercise. IRP: incident response plan. MSEL: master scenario events list, including prepared alternatives. AAR: after-action report. An *inject* is an exercise update. A *closure* identifies which team reply and facilitator review ended that discussion round.

## Abstract

Can a small organisation turn its own incident response plan into a discussion exercise without giving a model the authority to judge its readiness or deliver the next event? The prototype links source review, controlled scenario generation, role-specific delivery, response interpretation and an evidence-linked draft report. A scripted rehearsal for a fictional education centre completed eight releases from eleven prepared entries. The first live package failed validation. An operator corrected a copy offline and put it through the regular review path. Two initial decisions received recommendations; a disagreement on the third required clarification and a manual choice. The record preserved the revision and excluded the obsolete interpretation. The case demonstrates control of one assisted workflow, not first-pass reliability, independent agreement or reduced preparation effort.

## Problem and contribution

For an organiser who also covers IT and security, the work starts before the meeting. They must find the relevant plan passages, translate them into credible pressures for different functions, decide what would count as a good response and justify any conclusions afterwards. The design aims to reduce duplicate work without transferring unchecked assumptions to the exercise.

A generic pack provides prompts. A chat tool can draft alternatives, and a spreadsheet can record decisions. The contribution examined here is the connection between them: which source justified an exercise premise, which role actually received the question, who released a follow-up and which revision supports a finding. The prototype trades some convenience for inspectable decisions. It still requires an operator, preparation review and facilitator judgement. The comparison is a design rationale, not a measured advantage over those alternatives.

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

The [application server and SQLite database](../architecture.md#system-architecture) run locally. The application keeps source passages, not the uploaded files. AI is off by default. For the hosted option, a separate helper on the Windows computer sends the requested task to ChatGPT. A [separate local option](../local-aar.md) supports only drafting the report from five closing responses and their reviews. It is not an automatic fallback. The model can propose content, but only the facilitator can release it.

The prototype uses fictional material only. Even a redacted diagram can show which services share a server. Guided answers avoid uploading a file, but the AI helper can still send their text when the facilitator asks for suggestions.

The facilitator states the aim, reviews cited suggestions and confirms a version. A diagram is useful for locating a system, but text order cannot establish connectivity or authority. The facilitator can instead give guided answers for a limited practice case. This cannot check a plan the SME has not shared. The operator must bind generation to the correct confirmed revision.

The threat library checks eligibility against the profile. For ClassHub, loss of access to a shared server puts attendance and collection decisions under pressure. The scenario does not establish how a real attacker entered. The generator proposes content within a reviewed family. The facilitator checks objectives, evidence, recipient messages, expected actions, criteria and options before locking. During play, selecting a branch is separate from approving a release and sending it to the correct recipients. The application maps interpretation evidence to reviewed conditions. It can withhold advice, and the facilitator can continue without it. A fixed record anchors the draft after-action report (AAR). See the [source and instruction inventory](README.md#what-is-being-handed-over).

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

### Repeatability on a separate script

On 27 December, three [matched rehearsals](../evaluation/classhub-repeat.md) used disposable copies of a different, pilot-stage ClassHub package. The same five answers intentionally included an unresolved disagreement followed by agreement to check first. Each run matched all 16 expected action labels and all three follow-up choices. In two runs, however, the model treated agreement on the next step as an unverified claim about the outside world. Agreement and execution require different evidence.

The nine matches came from comparing suggestions at updates 2, 3 and 5 three times. The team limited the proposed restriction (2A), did not name a checker for the list (3B) and held normal use pending checks and approval (5A). The application applied the approved rules to the conditions the model identified. The facilitator still chose the route. These were three repeated cases, not nine independent decisions.

**Table 3. Direct citations and chronology in the pilot study.** Counts refer to the five closing team replies per run, not to independent participants.

| Draft and scope | Replies cited in each draft | What still required judgement |
| --- | --- | --- |
| Full record, three original drafts | 4/5, 4/5, 4/5 | Each cited the fifth decision but not the fourth team reply explaining the disagreement. |
| Revised full record, same three saved inputs | 5/5, 5/5, 5/5 | Each directly quoted all 15 team fields and traced the disagreement to its resolution. The [facilitator assessment](../evaluation/classhub-facilitator-review.md#revised-full-reports) identified wording changes in two drafts. |
| Final responses, three original drafts | 5/5, 5/5, 5/5 | All asked how to resolve a disagreement already settled at the next update. |
| Revised final-response questions, three targeted probes | 5/5, 5/5, 5/5 | All asked how to verify the agreed check while retaining the hold and approval condition. This was a retest of the known case. |

The facilitator can retrieve the questions, criteria and responses independently of the model's selection. A closing decision not quoted in full now appears separately as context. That does not inflate the direct citation count. None of the three revised full drafts needed this safeguard.

The revised interpretation instruction removed the false flag on three repeats while still flagging a claim of completed work and a separate genuine disagreement. The latter probe received partial credit for “When could IT check the result?” It specified neither a review commitment nor a check of recovered work. A [separate fictional depot test](../evaluation/classhub-repeat.md#closing-replies-and-partial-credit) reproduced the second error three times. After revision, the question received no credit on either criterion in three repeats. A concrete but incomplete request still merited partial coverage. All 13 final comparisons matched the development expectations, not an independent rating. The original ClassHub grading probe was not resubmitted.

### Different responses and no-file preparation

In [eight further scripted runs](../evaluation/varied-teams.md), the contact question identified the person deciding on restrictions. A callback to a parent no longer addressed that criterion. The assistant proposed 132 of 138 labels in line with the prewritten keys across revisions. Two of the six differences exposed weaknesses in the keys themselves. After the last adjustment all 53 comparisons in three new runs matched. The examples informed development, so this is not an independent estimate of accuracy.

All 24 closing suggestions matched the intended route. The system also withheld advice twice until the script clarified the decision. One team named a paper register and checker while explicitly bypassing a collection check. The route fitted the limited-service decision but did not endorse that bypass. All eight full reports cited the five closing actions. One of eight shorter drafts failed validation. An earlier, valid short draft treated a definite but unsafe instruction as a strength.

One fictional dispatch organisation used the full facilitator interview instead of a plan or diagram. Two runs of the resulting exercise tested reported practice, not adherence to a written procedure. [Selective disclosure](../evaluation/guided-ai-risk.md) reduced what left the computer but did not make the hosted tasks local or demonstrate regulatory compliance.

### Guided intake and grading

The [test supplement](../evaluation/final-report-test-results.md) separates complete plays from checks of individual replies. Four earlier interview exercises matched 59 of 63 coverage labels and 11 of 12 follow-up messages. On review, two disputed partial labels were justified. One answer received credit for a service deadline it did not identify; another lost credit despite assigning an internal warning. The original comparisons were retained.

The next six fictional contexts included two complete plays and four focused grading cases. Of 76 proposed labels, 75 matched, including all 42 checks of the disputed criteria. One team explicitly declined to verify its records but received partial credit. The revised validator rejects this contradiction without deleting the reply. The two complete plays produced four drafts, two scopes per record. Each cited all five closing replies and all 15 team fields. These figures measure evidence coverage, not report acceptance.

The [six subsequent exercises](../evaluation/irp-first-six.md) used a short fictional incident response plan and three selected organiser summaries per business, without a diagram or continuity document. All six reached debrief, one after a rejected generation and a reviewed retry. The 30 new replies matched 93 of 97 coverage labels and 17 of 18 follow-up choices. Rechecking only the five restart replies after clarifying the distinction between test restoration, reconnection and normal service gave 19 of 20 labels and all five choices. The original results were not replaced.

All twelve drafts cited the five closing actions for their exercise. The full-record findings omitted three information requests from a single case. The final-responses version attached all 90 team fields in software. This is evidence for the narrower report as a completeness check. It does not establish that the two scopes are equally useful or that diagrams would never affect a decision.

### Relevance to an SME

Form B requires an evaluated prototype. Cyber Trust asks a different question: did the organisation put its arrangements into practice? The [workbook cross-reference](../cyber-trust.md#classhub-walkthrough) places stakeholder practice at Promoter B.21.4 (H224) and the subsequent improvement review at Performer B.21.5 (H225) [3]. Exercising the three accounts does not verify contactability (H223). The SME retains its assessment and should revisit other domains only where a finding warrants it.

The case plan calls for the full incident response team when ClassHub is unavailable. Extraction identified the Data Protection Officer, but the scripted profile review excluded that role in both runs. Neither package explicitly covered the consultation. The next facilitator should agree how to involve the adviser and observe who requests advice. This [limitation in exercise scope](../evaluation/classhub-decision-reference-v2.md#who-should-be-involved) is not evidence of a breach, an extraction error or a mistake by participants.

## Project status and handover

The technical workflow has been implemented and tested. The controlled demonstration required intervention. Independent validation and recipient acceptance remain open.

**Table 4. Selected milestones and follow-up.** These dates record observed results, not planned deadlines.

| Date in December 2026 | Evidence and response | What remained |
| --- | --- | --- |
| 14 | A live package failed structural validation. An operator preserved the failed case and corrected a copy offline. | Check a fresh generation separately rather than calling the intervention a first-pass success. |
| 15 | The revised profile retained four decision conditions. Two role or question edits were still needed. | Check what each role knows at the point of decision. |
| 17 | A delegated AI critique distinguished a reconnection instruction from a permission decision. | Collect independent first and contextual judgements before revealing outcomes. |
| 26-27 | The [pilot](february-pilot.md) and separate repeatability study tested briefing placement, response advice and the draft report. | Obtain facilitator review before locking the pilot. Keep the demonstration case unchanged. |

The [operator procedure](operator-guide.md) and [transfer record](README.md#transfer-record) support a clean installation and an observed release without transferring private exercise data. A successful self-test is not a receiving operator's acceptance. The operational team receives [shared boundaries](../operational-handoff.md), not responsibility for the technical evidence. Coaching retries and an additional readiness engine were deferred, not counted as assessment deliverables. The former standalone contact check was withdrawn, not deferred.

## Limitations and next work

One fictional case cannot establish cross-sector transfer. The intervention, prior familiarity with the sources, scripted contrasts and lack of independent participants limit inference. A simulated acceptance is not a human rating. The two sources did not demonstrate restoration, and no-file intake was checked separately. The app requires setup and review effort; a reduction in total organiser time has not been measured.

The [remaining human evaluation](../evaluation/human-review-return.md) concerns how an organiser handles the material, where help is needed and whether the proposed improvements are useful. A comparison with the organiser's normal method would need equivalent outputs and separate records of setup, active review, operator effort, waiting and failed attempts. Testing the same controls on unfamiliar inputs would address transfer beyond this case.

**Conclusion.** The prototype carried a source-specific discussion through controlled releases to a reviewable report after an intervention. Its strongest evidenced contribution is preserving what was proposed, who decided and what remained unknown. Whether that is useful enough to justify the work for an SME is still an empirical question.

## References

[1] T. Grance, T. Nolan, K. Burke, R. Dudley, G. White, and T. Good, *Guide to Test, Training, and Exercise Programs for IT Plans and Capabilities*, National Institute of Standards and Technology, SP 800-84, Sep. 2006, secs. 4.1-4.5 and app. A.3. [Online]. Available: [NIST publication](https://csrc.nist.gov/pubs/sp/800/84/final).

[2] European Union Agency for Cybersecurity, *The ENISA Cybersecurity Exercise Methodology*, version 1.0, Feb. 2026, secs. 3.1-3.2, 5.1-5.2 and 6.2. [Online]. Available: [ENISA publication](https://www.enisa.europa.eu/sites/default/files/2026-02/The%20ENISA%20Cybersecurity%20Exercise%20Methodology.pdf).

[3] Cyber Security Agency of Singapore, *CSA Cybersecurity Certification: Cyber Trust mark*, 2nd ed., Apr. 2025, annex B.21.3-B.21.5, pp. 106-107. [Online]. Available: [CSA publication](https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf).

[4] J. Vykopal, P. Čeleda, V. Švábenský, M. Hofbauer, and M. Horák, “Research and practice of delivering tabletop exercises,” in *Proc. ACM ITiCSE*, 2024, doi: [10.1145/3649217.3653642](https://doi.org/10.1145/3649217.3653642). [Author version, secs. 5-6](https://arxiv.org/pdf/2404.10206#page=4).

[5] V. Švábenský, J. Vykopal, M. Horák, M. Hofbauer, and P. Čeleda, “From paper to platform: Evolution of a novel learning environment for tabletop exercises,” in *Proc. ACM ITiCSE*, 2024, doi: [10.1145/3649217.3653639](https://doi.org/10.1145/3649217.3653639). [Author version, p. 6](https://is.muni.cz/publication/2390899/2024-ITiCSE-paper-platform-evolution-novel-learning-environment-tabletop-exercises-paper.pdf#page=6).

## Before submission

**Assistance record for the candidate to verify.** Codex assisted with the 27 December rubric and report changes, test scripts, interpretation of results, assessment mapping, technical analysis and wording in this draft. The signed-in model also produced the exercise interpretations and report proposals evaluated in the study. These are distinct uses. Add any other assistance, identify the sections retained and record what the candidate checked, changed and can defend. This note does not certify personal review or authorship.

Candidate: use the [F2 evidence review](circular-f2.md) to add personal contributions, relevant coursework, actual review dates, experience and independence of reviewers, first choices with denominators and disagreements, resulting changes and retests, observed usefulness and permissions. State limitations even when no return is available. Check all sources against the originals and apply the institution's required format, authorship and assistance disclosures, references and submission checks. Use the [source appendix](../evaluation/exercise-methods-evidence.md) for editions and page locators and the [validation report](../evaluation/validation-report.md) for results. Remove this editorial note only in the assessed copy.
