# Cyber Trust Mark: from CSA clauses to exercise evidence

**The goal is to help SMEs work towards Promoter.** B.21.4 asks whether the right people have practised making decisions under their plan. Being able to reach them (B.21.3) is a separate check. The Form B after-action review can also inform improvement work (B.21.5) without making Performer a prerequisite.

Advocate is out of scope. The full workbook index below is for traceability, not a list of features. Senior management is an audience for plain-language exercise decisions, not a separate reporting workstream.

[Form B](form-b-alignment.md) defines what the capstone must deliver. Cyber Trust defines the organisational practices the exercise helps rehearse. The SME's confirmed plan determines who may act. The workbook tells the SME where it can consider the evidence. None of these replaces another.

## Authority and scope

Checked 12 December 2026. Start with the clause, read the applicable pillar, then locate the workbook row. Do not infer the requirement from the short focus label.

| Reference | Use in this project |
| --- | --- |
| [CSA certification page][csa] and [Cyber Trust 2025, second edition][ct] | Public April 2025 document corresponding to SS 712:2025. Sections 4.2-4.5: boundary and preparation; 4.6-4.7 and Table 1: risks; 4.8-4.9: assessment; Annex B: organisational measures. Not the retired 2022 framework. |
| [Cyber Essentials 2025, A.9.4][ce] | The requirements and recommendations incorporated by B.21.1 and B.21.2. See also [A.8.4][backup] for backups. |
| [CSA blank Excel template, v20260929][xlsx] | Row and formula reference, not an SME submission. SHA-256 `bb7271b52b2d0dd93e75ceaa8f54fe1cda0a64a5f8d0e2b85c9628c6f479ae94`. Keep the original blank. Recheck sheet names, clause IDs, risk references, validation and formulas before adopting another version. |

The public workbook is newer than the v202504 copy used by CTM-TTX-Explorer. The incident-response row numbers agree, but the newer workbook **derives** two answers from Cyber Essentials. Do not copy the older manual-entry procedure or Explorer's product scope.

**Scope here:** classical cybersecurity, technical discussion exercise. For the [ClassHub demonstration](evaluation/classhub-rehearsal-2026-12-09.md), the source pack remains the network PDF and current incident response plan (IRP). Neither the CSA workbook nor Merlion's preparation spreadsheet is a third input. The capstone reads neither workbook as a questionnaire. The ordinary app contracts require synthetic inputs; never reclassify a real SME submission to fit them.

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
| B.21.6 | Performer | 226 | Ask who would preserve which records, what would establish cause and what is still uncertain. | Investigation procedures and evidence handling. A cited discussion record is not incident evidence or a root-cause analysis. |
| B.21.7 | Advocate | 227 | Outside project scope. | No exercise objective. |
| B.21.8 | Advocate | 228 | Outside project scope. | No exercise objective. |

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
| B.22.8 | Performer | 237 | Ask for the testing process and dated test results at least annually. Record what the exercise actually tested, not a technical restore it never performed. |
| B.22.9 | Advocate | 238 | Outside project scope. |
| B.22.10 | Advocate | 239 | Outside project scope. |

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

All 22 domains were screened. P has 214 clause rows: 25 explicitly outside assessment at their stated tier, 16 derived from the 75 CE rows and 173 other assessable rows. The 189 assessable rows comprise 13, 25, 37, 56 and 58 respectively by tier, not cumulative totals. The table gives the complete P row ranges **excluding headers**. A project exclusion is not a recommendation that the SME answer Not applicable.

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
| B.19 Physical security | 196-207 | Outside: safe service fallback is not a premises control assessment. |
| B.20 Networks | 209-219 | Context: B.20.6 (214), check the boundary before discussing isolation. A drawing is not a segmentation test. |
| B.21 Incident response | 221-228 | Primary: stakeholder practice and review. Rows 227-228 are outside scope. |
| B.22 Continuity | 230-239 | Supporting: minimum service, recovery priorities and evidence. Rows 238-239 are outside scope. |

**AI use is the SME's self-assessment.** If relevant, the SME can consult P F24 (oversight), F93:F95 (permitted data, flows and handling) and F178 (supplier commitments). It decides what to share and what needs checking under its own policies and applicable requirements. Explain the actual data flow at the relevant choice. These rows are not participant questions, an exercise score, a mandatory checklist or a reason to interrupt every update. Facilitator approval of releases remains a separate exercise control.

## ClassHub walkthrough

Use this as a facilitator key, not as a prompt or participant handout. The [9 December author record](evaluation/classhub-rehearsal-2026-12-09.md#entry-matrix) is the source for the route below. Five main entries plus six alternatives were prepared. Three alternatives were released as information, making eight releases and five response rounds. The other alternatives are not evidence of what the team saw.

| Main entry and follow-up delivered | Decision to observe in a future human session | CSA reference and Excel row | What the scripted run actually supports |
| --- | --- | --- | --- |
| 1. Initial report | Can IT explain what is known, what to preserve and whom to involve before assigning a cause? | A.9.4(a) CE 84; B.21.4 P 224; B.21.6 P 226 | Keeping messages and logs was proposed. No cause established. |
| 2, then 2A. Isolation | Can management distinguish authority over the office server from authority over the whole centre? | B.21.4 P 224; B.13.5 P 138 is contextual | The team sought the Centre Manager's decision for the office server. No isolation observed. |
| 3, then 3B. Minimum service | Can operations identify the minimum records, who checks their currency and how uncertain collections are escalated? | B.21.4 P 224; B.22.3 P 232; B.22.6 P 235 | Paper working was proposed; the checker was missing from the response. |
| 4. Backup evidence | Can IT distinguish a scheduled copy from the last demonstrated successful restore? | A.8.4(i) CE 82; B.10.2 P 103; B.22.8 P 237 | The team asked for checks. The source did not establish the last test result. Do not deduct marks for refusing to assume success. |
| 5, then 5A. Reopening | Can IT, service operations and leadership distinguish technical restoration, reconciliation and authority to return to normal? | B.21.4 P 224; B.22.5-.6 P 234-235 | Normal use was held for the Director. No actual recovery time, data loss or director participation measured. |

For a real exercise, capture what each person could explain and any help they needed. Do not reconstruct individual contributions from the recorder's answer. Compare with the plan before attributing a gap. Handle contact checks (P 223) outside play and the human improvement review (P 225) after play.

## Evidence in this repository

| Form B | Where to inspect | Verification and limit |
| --- | --- | --- |
| FB-01/02 | [Requirements](PROJECT.md#problem-and-users), [stakeholder guide](research/cyber-trust-exercise-roles.md) | Agree the exercise objective, functions and scope. CTM does not prescribe the app's three seats, five main injects or six alternatives. ENISA and NIST remain separate FB-02 work. |
| FB-03/04/05 | [Intake](../src/server/intake-service.ts), [intake tests](../tests/intake.test.ts), [withholding study](evaluation/merlion-minimum-inputs-2026-12-09.md) | Check CE 84 against cited plan passages. The two documents answered five of seven case questions. The next class time and last restore-test result remain unknown. This is not an IRP completeness score. |
| FB-06/07 | [Pathway selection](../src/server/threat-library.ts), [preparation](../src/ui/package-workspace.tsx), [generation tests](../tests/generation.test.ts) | Review scenario fit and roles. The stakeholder panel is advice, not an attendance register. Check B.21.3 separately from B.21.4. |
| FB-08/09 | [Release](../src/server/exercise-service.ts), [outcomes](../src/server/outcome-service.ts), [branch tests](../tests/branch-paths-playtest.test.ts) | Trace release to role, team response, disposition and facilitator choice. Eight route tests are not eight SME trials. Record individual understanding separately. |
| FB-10 | [Record capture](../src/server/record-report-service.ts), [AAR checks](../tests/aar.test.ts), [debrief checks](../tests/debrief.test.ts) | Distinguish a draft, a reviewed finding and an assigned action. Neither assignment nor a due date proves implementation, a retest or a B.21.5 review process. |
| FB-11/12 | [Human evidence sheet](evaluation/merlion-review-worksheet.md), [walkthrough](user-guide.md), [quality checks](QUALITY.md) | Retain the evidence for a specific case and version. Independent usefulness, acceptance and actual SME practice require people. |

**Worked example, not a workbook answer.** In the [9 December ClassHub run](evaluation/classhub-rehearsal-2026-12-09.md#entry-matrix), the scripted team named the paper records at update 3 but not who would check them. Follow-up 3B tested the consequence. That supports a B.21.4 discussion about responsibility and a B.22.6 continuity question. For B.21.5, compare the response with IRP p.6: did the plan omit the checker, did the briefing miss it, or did the response leave it unstated? Until reviewed, record the omission in the answer only. A possible retest asks a different shift to name the checker and escalation route. Do not mark the IRP deficient, the change complete, or a CSA risk treated from this transcript.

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
