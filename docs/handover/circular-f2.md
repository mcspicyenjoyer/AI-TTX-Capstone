# ICT4011 assessment readiness

**27 December 2026 | Candidate and coordinator only.** This review discloses outcomes. Keep it away from participants and independent reviewers until both judgement passes are complete.

**Finding: the project supports an assessment, but the evidence does not yet establish all seven domains.** The strongest case is the engineering and problem analysis (D1 and D3). The largest gaps are evidence of the candidate's own learning and decisions, engagement with the examiners, actual presentation and assessed writing. More model runs would not fill those gaps.

Source: Singapore Institute of Technology, *ICT4011 Capstone Project: Capstone Project Assessment Overview for Students*, Circular F2, R2025-05, sections A-C, pp. 1-4. Local file `Circular F2.pdf`, SHA-256 `bc2677e6c4ead0d9678dffe609a7bc6a32e9c9a6bcad94543a1ca8b962dee697`. No school paperwork is included here.

The Academic Supervisor and Nominated Examiner assess the project. **Each domain must pass.** The 27 subdomains below are connected prompts for gathering evidence, not 27 separately scored tests. There is no percentage, weighting or predicted grade here. [Form B](../form-b-alignment.md) defines the 12 objectives and 14 outputs. Its D01-D14 are not F2's D1-D7. The exercise rubric evaluates discussion, not the candidate.

Scope: the technical repository, local Form B, the circular and the checks described below. Personal correspondence, school portals, module records and other students' contributions were not assessed. Missing from this review does not mean never done.

## What to finish first

| Order and owner | Work and completion evidence |
| --- | --- |
| 1. Candidate, before further disclosure | Arrange review with the relevant people. Use the [coordinator sequence](README.md#human-evidence) for iteration 7. Collect decisions 2, 3, 5 individually, then all three with earlier context, then reveal the advice. Retain role codes, dates, exposure and original reasons privately. Do not send this folder, the pilot, answer key or slides in either pass. |
| 2. Candidate and reviewers | Complete the [six review subjects and organiser walkthrough](../evaluation/human-review-return.md). Record what the organiser could do unaided, including manual play and report checking. Keep disagreements and abstentions. Record an AAR decision separately from each action decision. Log changes and retest the affected cases. Report unavailable evidence as such. |
| 3. Candidate, in parallel | Verify actual modules, personal decisions, help received, meeting records and planned versus actual dates. Use the [evidence prompts](#private-evidence-prompts) below. Confirm progress-report and final submission requirements with the school. |
| 4. Facilitator and candidate, before February play | In January, review the [separate pilot](february-pilot.md), including who represents the data protection function, the opening instructions and all 11 entries. Lock only after actual facilitator review. The authored backup and disposable tests are not approvals. |
| 5. Candidate and receiving operator | Observe a clean [handover](operator-guide.md), including a release, permission check and manual fallback. Record result, help, remaining defects and disposition in the [transfer record](README.md#transfer-record). Time a presentation and take questions; revise the report and slides using permitted results. Keep dated submission and presentation evidence. |

These are next steps, not school deadlines. No system access, reviewer appointment, sign-off or time saving is assumed.

## Domain review

### D1. Quantity and quality of technical work

**Substantial technical evidence, not external acceptance.** Circular F2, C.1, pp. 1-2.

| Subdomain | Evidence in hand | What to demonstrate or supply |
| --- | --- | --- |
| D1.1 Industry value | [SME problem](../PROJECT.md#problem-and-users) and [ClassHub](report-draft.md#problem-and-contribution) connect a service interruption to attendance and safe collection. | Show an organiser's actual difficulty, corrections and perceived usefulness. Compare like-for-like manual effort only if claiming savings. |
| D1.2 Technical output | [Release controls](../../src/server/exercise-service.ts), [recipient checks](../../tests/recipient-assessment.test.ts) and [AAR controls](../../tests/aar.test.ts). | Trace one decision end to end. Show a blocked stale action and how the facilitator continues without the model. |
| D1.3 Documentation and contribution | [Inventory](README.md#what-is-being-handed-over), [architecture](../architecture.md) and [decisions](../DECISIONS.md). | Identify personal design, implementation, testing and revisions. Separate shared foundations, operational work, supervisor input and AI assistance. A commit count cannot do this. |
| D1.4 Complexity | The same claim must survive confirmation, role selection, branch choice, response revision and reporting. | Explain why simpler tools were considered, which controls justified integration, and what was deliberately left manual. |
| D1.5 Evaluation and QA | [Quality plan](../QUALITY.md), [failed generation and correction](../evaluation/validation-report.md#iteration-7-integrated-rehearsal), [matched trials](../evaluation/classhub-repeat.md). | Distinguish tests, scripted play, provider behaviour and human judgement. Include contrary cases, limitations and retest evidence, not just success counts. |

### D2. Application of knowledge

**Partly evidenced.** C.2, p. 2. Techniques are visible; modules actually taken and the candidate's learning are not established by source code.

| Subdomain | Evidence in hand | What to demonstrate or supply |
| --- | --- | --- |
| D2.1 Classroom knowledge | Access control, transaction boundaries, software verification and evaluation design can all be traced below. | Match actual modules to specific concepts. Demonstrate both breadth and one technically deep example. Do not infer module codes from the topic. |
| D2.2 Appropriate use | [Local storage and optional AI](../architecture.md), [operator limits](operator-guide.md) and [manual continuation](../user-guide.md). | Explain the actual constraints, such as a small facilitator team, restricted plan sharing and interruptions. Separate fictional case constraints from workplace requirements. |
| D2.3 Justification | [Report rationale](report-draft.md#design-and-implementation) and dated trade-offs in [decisions](../DECISIONS.md). | Defend a rejected alternative, the extra work imposed by the selected control and the failure it prevents. |
| D2.4 Beyond the classroom | [Exercise-method synthesis](../evaluation/exercise-methods-evidence.md) translated into [criteria](../evaluation/tabletop-evaluation-guide.md) and a [report](../evaluation/aar-template.md). | Identify what was genuinely new to the candidate, the source used and the resulting design or test change. |

### D3. Analysis and solution formulation

**Substantial support, with limits on generalisation.** C.3, pp. 2-3.

| Subdomain | Evidence in hand | What to demonstrate or supply |
| --- | --- | --- |
| D3.1 Research depth and critique | [Method review](../evaluation/exercise-methods-evidence.md#from-guidance-to-a-test) distinguishes exercise guidance from evidence of AI quality. | Explain why national-scale staffing assumptions and execution-based ratings do not transfer directly to a small discussion exercise. |
| D3.2 Research scope | Literature, official methods, [threat-family review](../research/threat-family-review.md), the plan and actual application trials. | State search boundaries, editions and exclusions. Distinguish alternatives reasoned about from software actually compared. |
| D3.3 Problem and requirements | [Form B mapping](../form-b-alignment.md#objective-coverage), constraints and [scope checks](../form-b-alignment.md#scope-checks). | Explain two-document assessment versus optional intake, and ADR-048: 11 prepared, eight delivered, five formal team responses. Preserve the authority for changes. |
| D3.4 Solution rigour | [Retest](../evaluation/classhub-alignment-10.md) and [decision reference](../evaluation/classhub-decision-reference-v2.md) show a technically valid question may reach the wrong function or arrive late. | Walk through the failed assumption, corrective decision and remaining human check. Avoid extrapolating from repeated scripted inputs. |

### D4. Project management and individual initiative

**Partly evidenced.** C.4, p. 3.

| Subdomain | Evidence in hand | What to demonstrate or supply |
| --- | --- | --- |
| D4.1 Work planning | [Requirements](../PROJECT.md#requirements), [milestones](../WORK.md#next-milestones) and the ordered tasks above. | Reconcile the original plan with current dependencies, agreed scope, actual owners and school dates. This list is not a retrospective baseline. |
| D4.2 Records and outputs | [Dated work](../WORK.md), [November progress draft](../evaluation/progress-report-2026-11-10.md) and [deliverables](../form-b-alignment.md#deliverable-coverage). | Tie each material milestone to its version, outcome and acceptance or outstanding evidence. |
| D4.3 Time and resources | Recorded failures, offline corrections and [resource counts](../evaluation/classhub-repeat.md#trial-design). | Compare planned and actual dates and effort. Explain changes, constraints outside personal control, mitigation and residual impact. Token counts are not labour. |
| D4.4 Initiative | ADR-048, the [profile correction](../evaluation/validation-report.md#iteration-9-profile-confirmation) and the question-timing retest provide possible examples. | Explain which options the candidate originated, how feedback changed the decision and what they personally verified. Do not claim another person's or a tool's work. |

### D5. Professional and interpersonal conduct

**Not verifiable from this repository.** C.5, p. 3. This is an evidence gap, not an adverse conduct finding.

| Subdomain | Evidence in hand | What to demonstrate or supply |
| --- | --- | --- |
| D5.1 Engagement | The scope record mentions supervisor input. It does not prove frequency or initiative. | Retain actual invitations, attendance, actions and follow-ups with the Academic Supervisor and Nominated Examiner as relevant. Identify who initiated each. |
| D5.2 Interaction | [Review protocol](../evaluation/human-review-return.md) exists. A blank form or AI critique is not an examiner exchange. | Provide examples of questions, the candidate's response, a reasoned change or disagreement, and follow-through. |
| D5.3 Professional setting | [Data and role boundaries](../PROJECT.md) and reviewer separation describe expected practice. | Evidence actual conduct, timely communication, permission handling and respect for shared ownership. Keep correspondence and identities private. |

### D6. Presentation and showcase

**Materials available; delivery unobserved.** C.6, pp. 3-4. F2 makes a demonstration optional alongside the presentation. Form B D14 still includes the demonstration.

| Subdomain | Evidence in hand | What to demonstrate or supply |
| --- | --- | --- |
| D6.1 Technical content | [Offline deck](classhub.html), [speaker script](demonstration.md) and the actual failed and corrected case. | Explain one source-to-decision trace, why a model abstained, how access was enforced and what the results do not establish. |
| D6.2 Delivery and interaction | No presentation or Q&A was observed here. | Time a rehearsal to the assigned slot. Invite questions on alternatives, contribution and weaknesses. Record feedback and present to the assessors. |
| D6.3 Visual aids | All nine sections navigated locally at 1366 x 768 and 390 x 844. Three role views switched correctly. Desktop fit; mobile required vertical scrolling in places, not horizontal panning. | Check the actual projector, audience sight lines, offline fallback and final figure labels. Browser checks do not establish audience comprehension. |

### D7. Written communication and reports

**Drafts available, not a verified submission.** C.7, p. 4. F2 expects a progress report at the end of each intermediate trimester leading to the final project report. The exercise AAR is not that report.

| Subdomain | Evidence in hand | What to demonstrate or supply |
| --- | --- | --- |
| D7.1 Structure | [Working report](report-draft.md) covers the problem, design, evaluation, findings and limitations. | Reconcile actual trimester reports and final format. Retain the versions and submission records; a month-to-date draft does not prove submission. |
| D7.2 Technical content | The report traces a decision and distinguishes the demonstration from later retests. | Add the candidate's technical justification, individual contribution and permitted human results with denominators. Explain the hardest failure and remaining risk. |
| D7.3 Presentation | A comparison table and [architecture figure](../../AI_TTX_Architecture.html) are available. | Integrate numbered figures and tables with captions, cross-references and readable text. Proofread the final rendered document. |
| D7.4 References | [Methods appendix](../evaluation/exercise-methods-evidence.md) supplies locators; the working report includes source entries. | Verify originals and every in-text citation. Apply one established style consistently to all text, data and figures. Follow school attribution and assistance rules. |

## Private evidence prompts

Use existing records rather than creating duplicates. These are prompts for the candidate, not assertions about their education or contribution. Keep populated notes and personal evidence outside Git.

| Actual module and concept | Technical example to verify | Decision to defend |
| --- | --- | --- |
| Fill from own academic record | [Authorisation and concurrency](../../src/server/exercise-service.ts) | Why recheck revision, recipients and state at send time rather than trust a previous screen? |
| Fill from own academic record | [Evidence integrity](../../src/server/record-report-service.ts) | Why retain a superseded answer but exclude its obsolete assessment? What can an exact quotation still misrepresent? |
| Fill from own academic record | [Software testing](../../scripts/check-aar-mutations.ts) and [evaluation design](../evaluation/evaluation-methodology.md) | What does detecting a removed check establish that agreement with a scripted key does not? |

For a milestone, record **original target and source, actual outcome and date, variance and cause, resource decision, candidate contribution, assistance and retest**. For an interaction, record **date, role, initiator, question, response, agreed action and evidence of follow-through**. Mark unknowns rather than backdating a new record.
