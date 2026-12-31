# Form B alignment

**31 December 2026 | Technical proof of concept.** Use this map to check the assessed work against Form B. The [handover index](handover/README.md) identifies the files. [Circular F2](handover/circular-f2.md) assesses the candidate across seven domains, not just the software. Do not circulate this map or the presentation before independent reviewers have recorded both their first and contextual judgements.

**Can a facilitator start without an operator?** The [guided Windows check](evaluation/guided-windows.md) took two separate cases from empty data folders through the browser to reviewed reports. One used the offline ClassHub example. The other used the two supplied PDFs, five answers and manually checked passages. A third exercise checked recovery. The [later startup check](evaluation/guided-windows.md#ai-assisted-startup) covers the initial AI choice and manual fallback. These are software checks, not an observed SME trial. They do not replace the document-based demonstration, live AI evidence, independent evaluation or facilitator sign-off.

**Which result should I present?** Lead with the [AI-assisted ClassHub demonstration](handover/demonstration.md#main-demonstration). The [14 December evidence](evaluation/validation-report.md#iteration-7-integrated-rehearsal) required an offline correction. The [15 December retest](evaluation/classhub-alignment-10.md) used a revised profile. A new proposal passed structural checks, but the reviewer still had to give one role an instruction earlier and ask another role the relevant question. The retest retained four previously omitted or shortened plan conditions in the draft report. Both cases were scripted; keep their findings separate.

**What changed for assessment?** Windows and Docker are two ways to start the web application. Neither replaces the required AI integration. The [report rationale](handover/report-draft.md#form-b-demonstration-and-fallback) keeps the two-document assisted case, the browser controls and the manual fallback separate. Judge a manual choice against the same available evidence, but never count it as a model recommendation. A distribution method is part of handover, not an extra evaluation result.

**Can the three participants use their own laptops?** Yes. Use the [detected address](user-guide.md#separate-laptops) on a private network. Direct HTTP is unencrypted. Only HTTPS requires a trusted certificate. The [separate listener](architecture.md#optional-participant-network) changes access, not the objectives, authorised entry count or approval rules. The [30 December HTTPS rehearsal](evaluation/lan-rehearsal.md) links the two fictional PDFs to an approved package (FB-04 to FB-07), role delivery and a disputed assessment (FB-08/09), and both reports from one saved record (FB-10). The separate [direct HTTP check](evaluation/lan-rehearsal.md#direct-http) covers the same release, reply and report controls without AI. It adds software evidence for FB-08 and FB-11 and setup instructions for D13, not another AI evaluation. One computer hosted the isolated network. No independent ratings, physical Wi-Fi test or facilitator sign-off are claimed.

**What if the team goes off script?** In the [live browser exercises](evaluation/off-script-live.md), the AI helper could ask for clarification, recognise a different approach and refer to earlier closing replies. It could not invent or release another follow-up. The [discussion with three role agents](evaluation/off-script-live.md#d-a-discussion-without-a-prepared-answer) began with the two PDFs and ended with two edited draft reports. The software retained 11 prepared entries, three roles, three decisions, eight deliveries and five response rounds. These are additional cases, not changes to ADR-048 or replacements for the main demonstration.

**What has been reviewed?** The [delegated AI assessment](evaluation/classhub-review-2026-12-17.md) covers the six review subjects and gives a decision on each draft proposal. It supports a supervised demonstration, not reuse without revision. Independent human judgement, observed usefulness, facilitator acceptance and final submission remain open. See the [review record](#review-record), [requirements](PROJECT.md), [quality checks](QUALITY.md) and [validation results](evaluation/validation-report.md).

**Does it repeat?** In a [separate 27 December series](evaluation/classhub-repeat.md) for FB-09 to FB-11, three plays of one script matched the development key. False flags, selective citations and stale questions still required review. On the same three records the revised reports directly cited all five replies. A separate fictional case tested the evidence needed for partial coverage. The [facilitator worksheet](evaluation/aar-template.md) reconstructs the played route without relying on AI. These checks and the [desk assessment](evaluation/classhub-facilitator-review.md) are not independent ratings of the demonstration.

**Does it transfer?** [Eight different scripts](evaluation/varied-teams.md) exercised the revised contact question, including two plays of a single exercise built from an interview. The results show both corrections and disagreements. No-file practice is not a substitute for assessing document handling, checking an actual plan, independent ratings or the [SME's AI risk decision](evaluation/guided-ai-risk.md).

**Optional intake.** [Four further fictional organisations](evaluation/interview-app.md) used the in-app interview without uploads. A facilitator reviews each AI request before sending. These checks supplement, not replace, the two-document ClassHub evidence for FB-03 to FB-05. Reported practice is not an assessment of a written plan.

**IRP first, not IRP required.** The [six completed retests](evaluation/irp-first-six.md) started with a fictional incident response plan and added selected answers from the organiser interview. A diagram and continuity, impact or recovery documents remain available for decisions that depend on them. These runs exercise plan familiarisation without replacing the assessed ClassHub pair, the format checks or the SME's assessment.

## Source and authorised interpretation

- The [14 December ClassHub run](evaluation/validation-report.md#iteration-7-integrated-rehearsal) is the demonstration case. Use the [9 December study](evaluation/classhub-rehearsal-2026-12-09.md) only for comparison. Earlier iterations are in [WORK](WORK.md); do not pool different scripts, model versions or reference keys.

- 13 December 2026: the user made the network diagram and IRP optional **per exercise**. The Form B overview describes a diagram upload and Objective 4 requires ingestion and extraction. Keep the diagram demonstration and continuity-format checks. A guided-only run is an additional case, not a replacement for that evidence. Check with the supervisor before replacing the assessed example.

- 9 December 2026: the user's standard input pack is the network PDF and current IRP. Demonstrate Objective 4 with that pair; retain separate compatibility tests for the text-based BCP/BIA/DRP and missing-information capabilities. The user changed the demonstration pack, not Form B's assessment requirements. SME02 is the current technical case; SME01 is a regression case.

- Source: `references/GPT_ICT4011_Form_B_AI_Assisted_TTX.docx` in the primary checkout, supplied locally in the ignored references folder. Source title: *AI-Assisted Technical TTX-in-a-Box*. The neutral product name remains TTX Platform.
- SHA-256 of the reviewed source: `df83c3f0d4f5daeca5b3eb72e778f75627a94aecbee839be92b1972416a462ea`.
- Reviewed the complete ordered body/table text, including Project Overview, all twelve Project Objectives, Industry Relevancy, Project Scope, all deliverables and training/review expectations. No tracked changes were present. The source was not edited; personal/contact details and administrative comments are not reproduced here.
- ADR-048: the user reported supervisor acceptance on 30 November 2026 of five main entries plus two alternatives at each of three decisions. Count **11 prepared** against Form B's 10-15 MSEL entries. Selecting one at each decision produced **8 delivered**, of which **5** required a team response. This replaces the earlier ten-main-entry staging. It is not approval of the exercise content.
- Cross-check against the signed project brief: the twelve objectives and fourteen outputs agree. Its emphasis on validating plans in a fictitious SME and integrating AI within the web workflow matters: show the actual document-based case and distinguish browser tests from scripted service calls. The change form describes the transition away from a standalone report evaluator; it does not remove the evaluation or AAR outputs.
- The platform includes both technical and operational discussion exercises. The user owns the technical contribution; the other worker owns operational exercises. Form B's exclusion of operation-based testing does not exclude that operational workstream.
- The prototype continues to use fictional inputs. This is within Form B's allowance for "synthetic" (fictional) or redacted test data and does not authorise live organisation uploads or external processing.

## From Form B to the SME's evidence

Form B determines what SIT assesses. The [workbook map](cyber-trust.md#incident-response) identifies where an SME can consider relevant evidence. The plan determines what participants are authorised to do. The capstone does not calculate a certification result.

| Form B work | Evidence to trace in the demonstration | Where the SME could use it |
| --- | --- | --- |
| FB-01 to FB-05, D01-D05 | Confirm the service, impact, roles and escalation against the two source documents. Separate missing evidence from a missing control. | Cyber Essentials H84:H87 feed Preparedness H221:H222. Plan content does not prove distribution or review. |
| FB-06 and FB-07, D06-D08 | Show the question and instruction available to the relevant role by the decision, not merely somewhere in the package. | B.21.4, Promoter H224. Check the [untested incident-team function](cyber-trust.md#what-to-observe) before another session. A list of contacts does not establish B.21.3, H223. |
| FB-08 and FB-09, D09-D10 | Trace a role message to the team response, clarification and facilitator choice. Treat a hold as a possible decision, not a failed recovery. | For H224, collect participation and understanding by function in a real session. Accounts and scripted replies demonstrate delivery, not staff competence. |
| FB-10, D11 | Compare the current response with the plan and the cited finding. Distinguish a missing instruction, an unanswered question and a plan issue. | B.21.5, Performer H225. The SME records its review and follow-up. A draft report does not establish this process or an investigation under H226. |
| FB-11 and FB-12, D12-D14 | Retain independent judgements, user observations, limitations, handover results and the final presentation. | Academic and product evaluation only. Do not convert a software result into a workbook answer. |

The cell references above use [CSA v20260929](cyber-trust.md#authority-and-scope). For the two distinct records and a worked decision, see the [ClassHub comparison](cyber-trust.md#classhub-walkthrough).

## Objective coverage

Use the [requirements register](PROJECT.md#requirements) for the full wording. **Defined** means a specification exists; **tested** means limited checks, **rehearsed** means observed in a run with fictional data, and **open** means the stated evidence is not in hand. Neither passing tests nor simulated reviews count as human acceptance.

| Objective | Evidence and remaining boundary |
| --- | --- |
| FB-01 Use case and constraints | **Defined.** [Roles and requirements](PROJECT.md#problem-and-users), [acceptance](QUALITY.md#form-b-workflow-acceptance) and [operating boundaries](handover/operator-guide.md). Real-organisation operation is not established. |
| FB-02 Exercise guidance | **Defined.** [Cyber Trust](cyber-trust.md), [ENISA/NIST source analysis](evaluation/exercise-methods-evidence.md) and [exercise criteria](evaluation/tabletop-evaluation-guide.md). The SME owns its assessment. |
| FB-03 Profile and provenance | **Tested and rehearsed.** [Typed profile](../src/contracts/profile.ts), [source model](../src/contracts/intake.ts) and [intake checks](../tests/intake.test.ts) cover relationships, duties, proposed targets, uncertainty and conflicts. The case exercises only a subset. Review the model and decision-critical omissions. |
| FB-04 Input and extraction | **Tested and rehearsed.** [Format tests](../tests/intake.test.ts), [grounding](../tests/extraction.test.ts), [guided path](../tests/browser/intake.spec.ts) and [document study](evaluation/merlion-minimum-inputs-2026-12-09.md). Two PDFs in the integrated run; text continuity and file-free practice are separate checks. No claim about OCR or unseen plans. |
| FB-05 Reconciliation | **Rehearsed and retested offline.** The original proposal raised no alerts. The operator corrected support against the p.3 register but shortened or omitted four decision details in review. The [confirmation replay](evaluation/validation-report.md#iteration-9-profile-confirmation) recovered them on a copy. [Grouped source review](evaluation/guided-windows.md#grouped-source-review) keeps a decision per item and requires separate profile confirmation. Recheck against the [source key](evaluation/classhub-decision-reference-v2.md), not a count of alerts. |
| FB-06 Threat and impact | **Tested and rehearsed.** [Library](../src/server/threat-library.ts) and [eligibility tests](../tests/threat-families.test.ts). In-house support permits the ClassHub file-unavailability scenario. Loss of access threatens attendance and collection; the cause is a scenario premise, not an inferred compromise. Check the story with a reviewer. |
| FB-07 Reviewed package | **Rehearsed with intervention.** The 14 December proposal failed validation. A corrected offline copy passed simulated review: three functions, three decisions, 11 entries, 16 text artefacts and 33 role views. The [schema](../tests/generation-provider-schema.test.ts) passed a [generation-only retest](evaluation/validation-report.md#iteration-8-generation-retest). [Iteration 10](evaluation/classhub-alignment-10.md) tested the full sequence separately. The [February pilot draft](handover/february-pilot.md#ai-writing-trial) passed on the first live request; a copy was rehearsed after a 2A wording edit. Independent realism review remains open. |
| FB-08 Web and control | **Tested.** [Release and pause](../tests/browser/exercise.spec.ts), [branch selection](../tests/browser/branching.spec.ts), [recipient fairness](../tests/recipient-assessment.test.ts) and [manual choices](../evaluation/classhub-routes.mjs). The original demonstration used services. The [Windows exercise](evaluation/guided-windows.md#three-separate-cases) tested handover. The [live browser checks](evaluation/off-script-live.md#participant-privacy) tested four separate sessions on one computer, not a wireless deployment or unaided users. |
| FB-09 AI interpretation | **Rehearsed and reviewed.** [Condition checks](evaluation/validation-report.md#iteration-6b-retests) and [December decision comparison](evaluation/classhub-review-2026-12-17.md#decisions-before-disclosure): two suggestions, one abstention and a revised final answer. In two [February pilot rehearsals](handover/february-pilot.md#ai-response-review), two of 16 AI labels varied but the three recommendations matched across exercises. The [later checks](evaluation/off-script-live.md#what-happened) distinguish an unrelated answer, disagreement and an explicit bypass. Facilitators choose the follow-ups. Independent human agreement is unmeasured. |
| FB-10 Record and improvement | **Rehearsed and reviewed.** [Saved record audit](../evaluation/classhub-integrated-audit.mjs), [worked report](evaluation/classhub-aar-7.md) and [proposed edits](evaluation/classhub-review-2026-12-17.md#report-decisions). The [additional Orchid test](evaluation/orchid-app.md) exercised a narrower, source-bound draft in the app. The [later comparison](evaluation/off-script-live.md#results-by-version) separates discarded answers from the final decision. No assigned improvement, facilitator sign-off or demonstrated recovery. |
| FB-11 Controlled evaluation | **Partial.** [Methods](evaluation/evaluation-methodology.md), [results and errors](evaluation/validation-report.md) and [AI review](evaluation/classhub-review-2026-12-17.md#assessment-against-form-b). The [local preparation benchmark](evaluation/irp-benchmark.md) used two role-only plans. [Three Orchid exercises](evaluation/orchid-end-to-end.md) reached draft AARs. The [application rerun](evaluation/orchid-app.md) separates length, repeatability and sensitivity to changed decisions. Neither a local model nor this question set is required. No independent human ratings or observed organiser tasks. |
| FB-12 Handover and submission | **Prepared for review.** [Source inventory](handover/README.md), [operation](handover/operator-guide.md), [demonstration](handover/demonstration.md), [presentation](handover/classhub.html) and [report draft](handover/report-draft.md). Final evidence, institutional formatting, presentation and submission remain with the candidate. |

## Deliverable coverage

Numbers follow the output table, **not** the objective IDs. Each row names a file to open, not just a work item.

| Output | Inspect | Acceptance boundary |
| --- | --- | --- |
| D01 Requirements, scope, data handling | [Specification](PROJECT.md#requirements), [architecture](architecture.md), [operator](handover/operator-guide.md) | Local trial with fictional data; separate authority for any provider use. |
| D02 Fictional SME reference pack ("synthetic" in Form B) | [Inputs, guided example and reference answers](handover/README.md#example-inputs) | Keep the BCP comparison and answer key out of the two-PDF run. |
| D03 Profile schema and source model | [Profile](../src/contracts/profile.ts), [intake](../src/contracts/intake.ts) | Inspect accepted facts separately from assumptions, conflict and unknowns. |
| D04 Ingestion and extraction | [Parsers](../src/server/intake-parsers.ts), [accuracy audit](evaluation/classhub-extraction-audit.md) | Earlier audit is not a precision estimate for the new run. |
| D05 Reconciliation and confirmation | [Review service](../src/server/intake-service.ts), [tests](../tests/reconciliation.test.ts) | Check the supporting asset, not only the service label. |
| D06 Threat library and mapping | [Selection](../src/server/threat-library.ts), [design review](research/threat-family-review.md) | Eligibility and a plausible pathway are not incident evidence. |
| D07 TTX package generator | [Generator](../src/server/generation-content.ts), [failed and corrected cases](evaluation/validation-report.md#iteration-7-integrated-rehearsal) | Do not present the correction as a successful live retry. |
| D08 Role-specific injects and artefacts | [Post-blind inspection](handover/README.md#human-evidence), [delivery audit](../evaluation/classhub-integrated-audit.mjs) | Inspect 33 prepared views vs 24 delivered bodies. Verify realism and whether recipients could answer. |
| D09 Web and facilitator interface | [User guide](user-guide.md), [guided exercise](evaluation/guided-windows.md), [one-update check](handover/operator-guide.md#check-delivery) | Check recipient isolation and separate approval and send. |
| D10 Interpretation and branches | [Interpreter](../src/server/interpretation-content.ts), [response comparisons](evaluation/validation-report.md#iteration-6b-retests) | Compare to first human choices, including clarification and reasonable alternatives. |
| D11 Exercise record, AAR and actions | [Worked draft](evaluation/classhub-aar-7.md), [proposal review](evaluation/classhub-review-2026-12-17.md#report-decisions), [action record](evaluation/aar-template.md) | Review recommendations recorded. Adoption, ownership and dates are separate decisions for the organisation. |
| D12 Validation and testing report | [Review and retests](evaluation/validation-report.md#delegated-review-and-retests), [human return](evaluation/human-review-return.md) | The AI critique is distinct from supervisor feedback, user observation and independent agreement. |
| D13 Guide and handover | [Operator and maintainer pack](handover/README.md), [SME guide](user-guide.md) | Record recipient setup result and limitations. Do not transfer runtime data. |
| D14 Demonstration, report, presentation | [Script](handover/demonstration.md), [offline slides](handover/classhub.html), [draft](handover/report-draft.md) | Rehearsal with fictional data only. Complete and submit the assessed versions after review. |

## Scope checks

| Inclusion in Form B order | Where to check it |
| --- | --- |
| 01 One fictional SME and incident | D02, D07: Merlion, loss of ClassHub access. Other cases are regression fixtures. |
| 02 Validated diagram format | D04: [input limits](user-guide.md#operator-handoff-and-current-limits) and parser tests. Selectable PDF text is not topology. |
| 03 Optional continuity text and questions | D02, D04: text BCP and guided alternative. Not three separate live BCP/BIA/DRP trials. |
| 04 Structured business and technical profile | D03: assets, links, roles, services, dependencies, recovery and constraints. |
| 05 Extraction, conflicts, provenance, review | D04-D05: candidates do not confirm themselves. |
| 06 Controlled threat pathway | D06: check the service impact against confirmed relationships. |
| 07 Objectives, roles, MSEL, decisions, criteria | D07-D08: review main entries and both alternatives at each decision. |
| 08 Integrated web planning, delivery, logging | D09-D11: browser fixtures and service evidence have distinct boundaries. |
| 09 Bounded AI advice | D10: no new branch or automatic release. |
| 10 Summary, AAR and improvement | D11: trace to the current response and closing observations. |
| 11 Controlled tests and human review | D12: human part open. |
| 12 Documentation and handover | D01, D12-D14: drafts available, acceptance pending. |

**Exclusions, in source order.** These are limits to defend, not missing features.

| Excluded | How the handover respects it |
| --- | --- |
| 01 Cyber Trust assessment or certification | Map discussion evidence only; no grade or compliance decision. |
| 02 Universal formats, sectors or threats | Use the bounded input contract and one assessment case. |
| 03 Acceptance without review | Confirm facts, review options, lock the package and control release separately. |
| 04 Live attacks, system changes or range | Discuss fictional messages only. |
| 05 Proof of recovery targets | Record proposed checks; a scheduled test is not its result. |
| 06 Autonomous or unapproved delivery | Select an approved option; recheck revision, recipients and state before sending. |
| 07 Production deployment or enterprise support | Use a local isolated test, not a public service. |
| 08 Reliable OCR | Require supported structured or selectable text. |
| 09 Unapproved confidential processing | No real SME documents or private records in presentation materials. |
| 10 Replacement of human judgement | AI may critique the material. People retain the final decisions and provide any human evaluation evidence. |

## Review record

**17 December 2026, Codex, delegated AI reviewer.** The [assessment](evaluation/classhub-review-2026-12-17.md) addresses profile design, extraction, scenario and event list, adaptive branching, after-action reporting and final validation. It compares the three initial decisions with the saved advice and treats the retest separately. Prior exposure and the reviewer's role in the subsequent corrections preclude a claim of independence.

**Human evidence remains separate.** Form B calls for supervisor or relevant subject-matter feedback. These are six subjects, not six required meetings. The [coordinator sequence](handover/README.md#human-evidence) and [blank human return](evaluation/human-review-return.md) distinguish first judgements, contextual judgements, feedback after disclosure and the intended-user walkthrough. The AI review does not fill those fields.

The technical exercise is the candidate's contribution. The separate [operational handoff](operational-handoff.md) is not evidence for a second playable exercise or a mixed-track run.
