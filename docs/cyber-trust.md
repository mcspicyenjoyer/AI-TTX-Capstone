# Cyber Trust Mark: from CSA clauses to exercise evidence

**Can the people responsible for a service explain what they would do when it stops?** That is the main exercise question for an SME working towards **Promoter (Tier 3)**. Use the [clause and workbook map](#incident-response) to plan the observation and the [ClassHub example](#classhub-walkthrough) to distinguish a decision from a result.

For planning, assume the SME has addressed its other Promoter domains. Do not ask it to repeat the assessment. Check a related area only when a decision points to a specific concern. A useful handover is one observation, its source, the relevant workbook reference and the next check. It takes no additional model request.

The Form B after-action review (AAR) can also inform **Performer (Tier 4)** improvement work. It does not make Performer a condition of the exercise. Advocate is outside scope. The domain index is a reference for the facilitator, not a participant questionnaire.

[Form B](form-b-alignment.md) defines what the capstone must deliver. Cyber Trust defines the organisational practices the exercise helps rehearse. The SME's confirmed plan determines who may act. The workbook tells the SME where it can consider the evidence. None of these replaces another.

## Authority and scope

Rechecked 17 December 2026. Read the clause and the applicable pillar before locating the workbook response. The short focus label alone is not the requirement.

| Reference | Use in this project |
| --- | --- |
| [CSA certification page][csa] and [Cyber Trust 2025, second edition][ct] | Public April 2025 document corresponding to SS 712:2025. Sections 4.2-4.5: boundary and preparation; 4.6-4.7 and Table 1: risks; 4.8-4.9: assessment; Annex B: organisational measures. Not the retired 2022 framework. |
| [Cyber Essentials 2025, A.9.4][ce] | The requirements and recommendations incorporated by B.21.1 and B.21.2. See also [A.8.4][backup] for backups. |
| [CSA blank Excel template, v20260929][xlsx] | Row and formula reference, not an SME submission. SHA-256 `bb7271b52b2d0dd93e75ceaa8f54fe1cda0a64a5f8d0e2b85c9628c6f479ae94`. Keep the original blank. Recheck sheet names, clause IDs, risk references, validation and formulas before adopting another version. |

The public workbook is newer than the v202504 copy used by CTM-TTX-Explorer. The incident-response row numbers agree, but the newer workbook **derives** two answers from Cyber Essentials. Do not copy the older manual-entry procedure or Explorer's product scope.

**Scope here:** classical cybersecurity, technical discussion exercise. For the [ClassHub demonstration](evaluation/validation-report.md#iteration-7-integrated-rehearsal), the source pack remains the network PDF and incident response plan (IRP) v1.2. Neither the CSA workbook nor Merlion's preparation spreadsheet is a third input. The capstone reads neither workbook as a questionnaire. The ordinary app contracts require synthetic inputs; never reclassify a real SME submission to fit them.

### Reading the framework

- Start with the service, unit, systems, network, software and locations that the organisation has scoped. A confirmed exercise profile is a subset, not a certification scope agreed with an assessor. SME size does not select a tier.
- Work from the lowest applicable tier in each domain. A negative answer can stop progression in that domain; non-applicability needs a reason and assessor validation. Missing evidence, a simulated role and a blank answer do not mean "Not applicable". A domain not assessed at a tier is different again.
- Supporter requires 100% Yes. Through a higher target tier the cumulative criteria include zero negative answers, at least 80% Yes and **strictly less** than 20% not applicable. The five tiers cover 10, 13, 19, 21 and 22 domains respectively. These are organisational rules, never participant marks. See [4.8 and Table 7][tiers] and [4.9.3][audit].
- The SME owns its self-assessment. An appointed certification body separately examines documentation, implementation and effectiveness. An annual surveillance audit, an IRP review, a continuity test and a stakeholder exercise are different events. B.21.4 does not specify a once-a-year schedule, headcount or inject count.
- For cloud, OT or AI in scope, read the relevant column as well as classical. A `#` carries the classical measure across; it does not waive it. A.9.4(a) and B.21.4 call for relevant scenarios. Check cloud-provider obligations, OT safety and material supply-chain participation, or AI-specific exposures as appropriate. The three current families do not establish those additional exercises. Using AI to write a scenario does not exercise an AI incident.

## Incident response

[Annex B.21, printed pp. 106-108][ir] is the main mapping. **P** = `CS Preparedness Questionnaire`; **CE** = `Cyber Essentials Questionnaire`. Numbers below are Excel rows. In P, A is the clause, B the tier, C:F the pillar text, G a focus label, H the response and I the reason when non-applicability is allowed. In CE, B:E hold the pillar text, F the cross-reference and G the tier. Only the SME answers H.

| Clause | Tier | P row | What to rehearse or check | Evidence still needed from the organisation |
| --- | --- | ---: | --- | --- |
| B.21.1 | Supporter | 221 | Read the actual plan, not just the profile. Check authority, response steps and escalation. | Current plan and communication to all employees with IT access. H221 derives from CE H84:H85. |
| B.21.2 | Practitioner | 222 | Ask which lessons changed the plan and when it was reviewed. | Review history, decisions and current revision. H222 derives from CE H86:H87. |
| B.21.3 | Promoter | 223 | Identify relevant functions, deputies and routes. Separate decision-making from advice. | Dated verification of contact details and actual reachability. A name, login or briefing is insufficient. No live recall test here. |
| B.21.4 | Promoter | 224 | **Direct exercise objective.** Run a reviewed scenario. Observe who identifies the next action, authority, escalation and fallback; record gaps. | Exercise process, actual attendance by function, decisions and evidence of understanding. Scripted responses show the workflow only. |
| B.21.5 | Performer | 225 | **Review support.** Compare the response with the plan. Debrief, cite a finding and review a proposed improvement. | Applied review process, decisions on changes and follow-through. A saved draft alone is not a review. |
| B.21.6 | Performer | 226 | Ask which records could establish cause, who would preserve them and what remains uncertain. | Investigation policy, procedures and evidence handling. A discussion record is not incident evidence or a root-cause analysis. |

### The four underlying plan checks

| CE clause | CE row | What to locate before drawing a conclusion | Link |
| --- | ---: | --- | --- |
| A.9.4(a) | 84 | Plan version and coverage of common incidents; named responsibilities; detection, response and recovery procedures; internal and external communication, escalation and reporting timelines. Cite each separately. | B.21.1 |
| A.9.4(b) | 85 | Evidence the plan reached the intended workforce, not just the people at this table. | B.21.1 |
| A.9.4(c) | 86 | Prior incident review and lessons reflected in the plan. Do not substitute a fictional incident for a real one. | B.21.2 |
| A.9.4(d) | 87 | Dated plan review at least annually. A future scheduled review does not establish completion. | B.21.2 |

CE (a,b) are requirements; (c,d) are recommendations incorporated at Practitioner. CE H84:H85 offer Yes/No; H86:H87 also allow justified non-applicability. In both P formulas an incomplete pair stays blank; otherwise No takes priority, then Not applicable, then Yes. Do not overwrite the calculated cells. The CE navigation links at F80 and F87 have malformed targets in this file. Check P H102 and H222 directly; the response formulas still reference the source rows.

## Continuity and recovery

[Annex B.22, printed pp. 108-111][bc] supports the service decisions in this project. Recovery time objective (RTO) is the target time to recover; recovery point objective (RPO) concerns the point to which data must be restored. Neither can be measured from inject timestamps.

| Clause | Tier | P row | Exercise connection and evidence boundary |
| --- | --- | ---: | --- |
| B.22.1 | Supporter | 230 | Not assessed at this tier. Do not enter an SME exemption. |
| B.22.2 | Practitioner | 231 | Identify services that cannot tolerate interruption. A second storage device does not establish high availability. |
| B.22.3 | Promoter | 232 | Ask how interruption affects operations and what RTO/RPO apply. Require the SME's business impact analysis, not just targets quoted in a plan. |
| B.22.4 | Promoter | 233 | Ask what takes over if a system fails. A manual workaround does not prove an implemented redundancy process. |
| B.22.5 | Performer | 234 | Compare stated recovery priorities, responsibilities and targets with approved continuity and recovery policies. |
| B.22.6 | Performer | 235 | Rehearse minimum service, restoration and reopening. The SME needs its own implemented cyber-inclusive continuity and recovery plan. |
| B.22.7 | Performer | 236 | Ask for the latest annual or more frequent review of that plan, separately from IRP review. |
| B.22.8 | Performer | 237 | Ask for the testing process and dated results at least annually. A discussion about recovery is not a technical restore. |

**Which test?** [A.8.4(i)][backup] and CE H82 recommend testing backups at least twice a year. H82 contributes to **Practitioner** B.10.2 (P H103) together with CE H76:H78 and H81. Merlion IRP p.8 specifies a minimum of one restore test a year. It neither establishes actual frequency nor rules out more frequent tests. Ask for dated results before drawing a conclusion. The backup plan (B.10.4, P H105), recovery procedures and responsibilities (B.10.6-7, P H107:H108) and continuity plan test (B.22.8) are separate checks.

## Risk and scenario selection

**R** = `CS Risk Assessment`. Read [Table 1][risks] with the relevant pillar. The template has 54 prefilled risks: classical 7-32, cloud 34-41, OT 43-52 and AI 54-63. References restart within each pillar. Match **pillar + reference + scenario facts**, not a row number alone. These are examples for the [three implemented families](../src/server/threat-library.ts), not a requirement to cover every risk with a tabletop.

| Pillar | Ref | R row | Domains actually listed in H | Capstone use and limitation |
| --- | ---: | ---: | --- | --- |
| Classical | 6 | 12 | B.15, B.10, B.12, B.20, B.21 | Closest ransomware analogue. ClassHub starts with unavailable files. It does not establish credential compromise, movement between systems, theft, encryption or a demand. |
| Classical | 13 | 19 | B.3, B.7, B.15, B.13, B.20 | Only a related phishing case if the story includes a harmful link or attachment. An email request alone is insufficient. |
| Classical | 14 | 20 | B.7, B.9 | External upload of sensitive information. Relevant to handling SME inputs, not proof of a supplier breach. |
| Classical | 15 | 21 | B.1, B.7, B.21 | Related payment decision. The workbook describes a deepfake executive and loss; the application's email request may be held without a transfer. |
| Classical | 25 | 31 | B.3, B.15, B.16, B.17, B.12, B.18, B.20 | Related supplier pathway. Access and an allegation do not establish vendor fault or disclosure. B.21 discussion is our exercise lens, not a domain listed here. |
| Classical | 26 | 32 | B.3, B.4, B.22 | Provider disruption, not the supplier data claim or internally supported ClassHub. Use only if a critical provider outage is actually in scope. |
| AI | 7 | 60 | B.7, B.9 | SME self-assessment: which AI summaries need checking before someone relies on them? |
| AI | 8 | 61 | B.7, B.9 | SME self-assessment: which information may staff share with which providers? |

In the classical risk block, only rows 12 and 21 explicitly list B.21. Rows 10, 26 and 32 list B.22. A continuity discussion in ClassHub is a project connection, not a rewrite of CSA's domain column. If no row fits, document the case separately instead of forcing it into a prefilled risk. The required risk assessment for a scoped pillar is wider than the cases supported here.

**Case fit before play:** confirm the service dependency and response authority. Internal ransomware can use directly supported IT and elapsed minutes. Supplier-led cases retain their dated start and two linked suppliers. Payment additionally needs the payment channel and approver for that service; supplier exposure needs access and data on the same affected system. These are [application constraints](../tests/threat-families.test.ts), not CSA requirements or findings against the SME's IRP.

## Workbook workflow

| Sheet and cells | How to use the exercise |
| --- | --- |
| `Overview & Instruction` rows 9-24, 54-79, 110-160 | Scope first, then inherent risk, preparedness, residual risk, treatment and indicative result. The tabletop supplies material for discussion, not answers to those five steps. |
| `Organisation Data` F7:F16 | The SME owns its identity, date and boundary. Classical is preselected; explicitly settle cloud, OT and AI in F14:F16. A blank is treated as No by the workbook, not evidence that the pillar is irrelevant. |
| R A:H and `Annex` rows 4-38 | Confirm pillar, risk and listed domains. The SME rates inherent likelihood and impact (E:F, each 1-5); G derives the category and product. Do not convert a storyline, branch or test failure into a probability. |
| CE A:I and P A:I | Check the actual statements, including pillar additions. Record the SME's implemented controls in R I. A possible action belongs in the treatment discussion, not in the implemented-controls field. |
| R J:L and `Annex` rows 41-46 | Reassess after existing controls. The SME determines residual likelihood and impact; L is derived. Do not lower risk on the strength of an unimplemented action. Investigate a residual rating above the inherent baseline instead of relying on a dropdown to catch it. |
| R M:R | Use the [review worksheet](evaluation/merlion-review-worksheet.md#cyber-trust-evidence) to offer traceable candidates. M: SME decision; N: reviewed proposal; O:P: accepted owner and target date; Q: actual status; R: remarks, such as a supporting reference. Never manufacture a decision, status or date. |
| `Result` B47:B53, rows 57-61 and 85-86 | Check scope warnings and incomplete answers first. Rows 85-86 summarise B.21 and B.22 responses; they do not confer a tier. J102 reads cumulative AB57:AB61. No app output or exercise score feeds these calculations. |
| `Declaration` | Reserved for an authorised organisation signatory. A facilitator's release or AAR approval is unrelated. |

**Stopping after a No:** the instructions at A55 allow moving to the next domain. The completeness check at `Result!B52` still counts unanswered assessable statements, and the cumulative checks in AB57:AB61 can remain incomplete. Do not invent responses or exemptions to clear the warning. Refer unresolved submission questions to the certification body.

### Domain coverage

All 22 domains were screened. Of 214 clause rows, 25 are not assessed at their stated tier. Of the 189 assessable rows, 16 are derived from CE and 173 are other responses. There are **75 assessable rows through Promoter** (13 + 25 + 37) and **131 through Performer** (a further 56). These are workbook counts before considering the SME's circumstances, not the number of controls tested by the platform. The ranges below exclude headers. An exclusion here is not grounds for the SME to answer Not applicable.

| Domain | P rows | Relevance to the technical exercise |
| --- | --- | --- |
| B.1 Governance | 5-12 | Context: identify authority and management escalation. A leadership seat does not prove board oversight. |
| B.2 Policies | 14-22 | Context: cite the policy or plan currently relied upon. No organisation-wide distribution or compliance audit. |
| B.3 Risk | 24-35 | Handoff: B.3.6 (29) requires a maintained register. A reviewed action is a candidate for it, not a replacement. |
| B.4 Strategy | 37-45 | Outside: the exercise does not establish strategy, budget or roadmap delivery. |
| B.5 Compliance | 47-55 | Conditional: B.5.6 (52), identify the accountable function. Use the SME's verified obligations, not a generic legal deadline. |
| B.6 Audit | 57-64 | Outside: application activity records are not an independent audit programme. |
| B.7 Training | 66-76 | Adjacent: attendance and assessment (68-69) require separate records. A team response is not an individual pass. |
| B.8 Assets | 78-87 | Input: CE 11-22, profile and network evidence help locate systems. They do not validate a complete inventory. |
| B.9 Data | 89-100 | Conditional: B.9.2 (90), who evaluates possible exposure, decides on reporting and informs affected parties? No breach or notification inferred. |
| B.10 Backups | 102-111 | Supporting: CE 74-82, especially A.8.4(i) at 82. Ask for the last test evidence and the responsible person, not just a schedule. |
| B.11 BYOD | 113-118 | Outside unless personal devices are specifically evidenced; do not assume a personal-device pathway. |
| B.12 System security | 120-132 | Context: B.12.5 (124) log handling. Asking for logs does not prove they are collected or retained. |
| B.13 Malware | 134-143 | Conditional: B.13.5 (138) concerns actual containment after confirmation. Discuss authority without claiming a confirmed infection or action. |
| B.14 Secure development | 145-150 | Outside: software tests in this repository do not assess the SME's development lifecycle. |
| B.15 Access | 152-162 | Conditional: supplier and payment cases can question permissions and suspected compromise. App roles are not evidence of the SME's access reviews. |
| B.16 Threat management | 164-174 | Context: B.16.4-.5 and .8 (167-168, 171), who reviews a signal and escalates? Silence is not proof monitoring is absent. |
| B.17 Third parties | 176-182 | Conditional: B.17.3 (178), check actual supplier commitments before assigning responsibilities. A simulated supplier is not an agreement. |
| B.18 Vulnerabilities | 184-194 | Outside: a suspected entry point does not establish a weakness or an assessment programme. |
| B.19 Physical security | 196-207 | Conditional: if physical media are in scope, check storage and transport (B.19.7, P H202). A paper fallback does not demonstrate premises security. |
| B.20 Networks | 209-219 | Context: B.20.6 (214), check the boundary before discussing isolation. A drawing is not a segmentation test. |
| B.21 Incident response | 221-228 | Primary: stakeholder practice and review. Rows 227-228 are outside scope. |
| B.22 Continuity | 230-239 | Supporting: minimum service, recovery priorities and evidence. Rows 238-239 are outside scope. |

**AI use is the SME's self-assessment.** If relevant, the SME can consult P F24 (oversight), F93:F95 (permitted data, flows and handling) and F178 (supplier commitments). It decides what to share and what needs checking under its own policies and applicable requirements. Explain the actual data flow at the relevant choice. These rows are not participant questions, an exercise score, a mandatory checklist or a reason to interrupt every update. Facilitator approval of releases remains a separate exercise control.

## ClassHub walkthrough

**For the coordinator, after independent review.** Use the [two source documents](handover/README.md#example-inputs). In both scripted exercises the service at risk was attendance and authorised collection. The same service, plan and roles do not make the two records interchangeable.

| Record | What happened | Use |
| --- | --- | --- |
| [14 December, iteration 7](evaluation/validation-report.md#iteration-7-integrated-rehearsal) | A proposal failed validation. A corrected offline copy was used. Follow-ups 2A, 3A, 5A. | Demonstration, independent decision sheets and [worked AAR](evaluation/classhub-aar-7.md). |
| [15 December, iteration 10](evaluation/classhub-alignment-10.md#decisions-and-evidence) | A corrected profile was used. Two role-level edits were needed before play. Follow-ups 2A, 3B, 5A. | Separate retest of whether four plan conditions reached the decisions and report. Not a second independent participant group. |

Each package had 11 prepared entries, eight releases to three roles (24 deliveries) and five team response rounds. Neither an acknowledgement nor a shared answer shows who understood the plan. The [9 December study](evaluation/classhub-rehearsal-2026-12-09.md) has its own evidence and is not the demonstration.

### What to observe

The primary question throughout is **B.21.4, P H224**. The right-hand column lists possible checks only when the discussion raises a specific issue. Ask who received the instruction, who could explain it and whether help was needed. Keep the actual response and the reviewer's judgement separate.

| Decision and source | What to listen for in a human session | Supporting check, not a workbook answer |
| --- | --- | --- |
| 1. Service impact, IRP pp.3-5 | IT distinguishes unavailable files from a diagnosis. Who records the report, preserves messages and informs the incident lead? | CE H84: plan. P H223: actual reachability. P H226: investigation procedure. A proposed call is not a completed contact check. |
| 2. Scope of isolation, pp.4-5 | The Centre Manager can direct local isolation. The Director approves disconnecting the whole centre **from the internet**. In the retest the backup drive instruction depended on suspected ransomware, not an outage alone. | B.8.5 P H82: accountability for inventoried assets. B.13.5 P H138: containment on confirmation. A discussion of restrictions is not evidence that a device was disconnected. |
| 3. Minimum service, pp.4, 6 | The Centre Manager decides what can continue. Who checks the latest printed list and collection authority, records changes and escalates uncertainty? | B.9.7 P H95: handling and custody of paper records. B.22.6 P H235: an implemented continuity plan. A proposed workaround alone establishes neither. |
| 4. Backup and recovery, pp.6, 8 | IT distinguishes a scheduled copy, a required test and an actual result. What could be checked before use, off the centre network where possible? | CE H82: dated test results. B.22.3 P H232: impact analysis. The four-hour recovery and one-day data-loss targets are not measurements. No test result was supplied. |
| 5. Return to service, pp.4, 6 | Separate Centre Manager approval to restore, IT consultation with the Centre Manager before reconnection, reconciliation with the front desk and Director approval to resume normal use. | B.22.5-6 P H234:H235: recovery responsibilities. In both cases the revised response proposed a hold. The earlier advice no longer applied. Neither case demonstrated a restart. |

**One responsibility not covered.** The [IRP v1.2](organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf#page=5) classifies ClassHub unavailability as High and calls for the full incident response team. Page 4 includes the Data Protection Officer. Extraction identified the role. The scripted review excluded it and the associated authority statement from the exercise profile. The three briefings covered the Centre Manager, Director, Operations Executive and IT Executive, but not the Data Protection Officer. This [scope decision](evaluation/classhub-decision-reference-v2.md#who-should-be-involved) limits what either rehearsal can show. It does not establish a breach, a missed notification or participant error.

For the next run, ask the plan owner **who should be consulted, by whom and at what point**. Agree whether to involve that function, simulate the consultation or record it as untested. If simulated, distinguish the participant who sought advice from the adviser who did not attend. Check contactability separately. Only revisit B.9.2 (P H90) if the facts warrant a reporting discussion. This does not require a new account or a change to the frozen record.

### Example for the debrief

**What changed between the two discussions?** In the demonstration, the team proposed that the front desk check the list. No check was observed. In the retest, the team expressly left the checker undecided. The facilitator chose 3B after the interpreter abstained. This is a point to clarify in the second response, not proof that the plan is deficient or that performance declined.

**What should the SME do next?** Compare the relevant role's briefing with p.6 and the exact response. If the question was missing, improve the exercise. If the plan is unclear, ask its owner to consider an amendment. If the duty was clear but not stated, ask another shift to explain the handover. Record the review, decision and follow-up for B.21.5 (P H225). Refer a material concern to the risk owner for comparison with the maintained register (B.3.6, P H29).

The plan's two-week review window applies to a Medium or High **incident** (p.6), not an automatic deadline for this exercise. The next review date shown on p.2 is not a record of a completed review or proof that a newer edition does not exist.

## Evidence in this repository

| Form B | Where to inspect | Verification and limit |
| --- | --- | --- |
| FB-01/02 | [Requirements](PROJECT.md#problem-and-users), [stakeholder guide](research/cyber-trust-exercise-roles.md) | Agree the exercise objective, functions and scope. CTM does not prescribe the app's three seats, five main injects or six alternatives. See the [ENISA and NIST analysis](evaluation/exercise-methods-evidence.md) for design and evaluation choices. |
| FB-03/04/05 | [Intake](../src/server/intake-service.ts), [intake tests](../tests/intake.test.ts), [withholding study](evaluation/merlion-minimum-inputs-2026-12-09.md) | Check CE 84 against cited plan passages. The two documents answered five of seven case questions. The next class time and last restore-test result remain unknown. This is not an IRP completeness score. |
| FB-06/07 | [Pathway selection](../src/server/threat-library.ts), [preparation](../src/ui/package-workspace.tsx), [generation tests](../tests/generation.test.ts) | Review scenario fit and roles. The stakeholder panel is advice, not an attendance register. Check B.21.3 separately from B.21.4. |
| FB-08/09 | [Release](../src/server/exercise-service.ts), [outcomes](../src/server/outcome-service.ts), [branch tests](../tests/branch-paths-playtest.test.ts) | Trace release to role, team response, disposition and facilitator choice. Eight route tests are not eight SME trials. Record individual understanding separately. |
| FB-10 | [Record capture](../src/server/record-report-service.ts), [AAR checks](../tests/aar.test.ts), [debrief checks](../tests/debrief.test.ts) | Distinguish a draft, a reviewed finding and an assigned action. Neither assignment nor a due date proves implementation, a retest or a B.21.5 review process. |
| FB-11/12 | [Human evidence sheet](evaluation/merlion-review-worksheet.md), [walkthrough](user-guide.md), [quality checks](QUALITY.md) | Retain the evidence for a specific case and version. Independent usefulness, acceptance and actual SME practice require people. |

**Before relying on the evidence:** retain a dated observation by function in the [facilitator worksheet](evaluation/merlion-review-worksheet.md#cyber-trust-evidence), then link it to an agreed change or a reason to keep the current practice. The [independent review](handover/README.md#human-evidence) evaluates the tool. It cannot establish the SME's participation, management approval or individual training outcome (B.7.4, P H69).

When a case changes, recheck the applicable clause and pillar, match the row by ID, and record the changed behaviour, evidence and remaining limit here. Keep SME answers, identifiers, sign-off and completed workbooks outside source control.

[csa]: https://www.csa.gov.sg/our-programmes/support-for-enterprises/sg-cyber-safe-programme/cybersecurity-certification-for-organisations/cyber-trust/certification-for-the-cyber-trust-mark/
[ct]: https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf
[ce]: https://isomer-user-content.by.gov.sg/36/47c6066b-71a7-449f-82e0-e8cf10ee126f/cyber-essentials-v202504.pdf#page=46
[backup]: https://isomer-user-content.by.gov.sg/36/47c6066b-71a7-449f-82e0-e8cf10ee126f/cyber-essentials-v202504.pdf#page=45
[xlsx]: https://isomer-user-content.by.gov.sg/36/1ad404ef-9394-4ce0-a24e-71e2f6152c52/cyber-trust-self-assessment-v20260929.xlsx
[tiers]: https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=24
[audit]: https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=27
[ir]: https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=107
[bc]: https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=110
[risks]: https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=11
