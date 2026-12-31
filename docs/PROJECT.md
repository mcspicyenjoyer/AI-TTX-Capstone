# Project baseline

**Form B governs assessment.** This page maps the twelve objectives to the technical workstream. The [alignment matrix](form-b-alignment.md) shows evidence and gaps, [QUALITY](QUALITY.md) defines checks, and [WORK](WORK.md) records results. A design, test or scripted rehearsal does not establish independent acceptance.

## Delivery authority and priority

Use the locally supplied `references/GPT_ICT4011_Form_B_AI_Assisted_TTX.docx` (ignored). Its SHA-256 matches the October reference: `df83c3f0d4f5daeca5b3eb72e778f75627a94aecbee839be92b1972416a462ea`. Meet Form B before adding optional features. Neither a timeline nor earlier design work changes assessed scope. Raise conflicts with the supervisor rather than silently narrowing an outcome.

| Decision | What it means now |
| --- | --- |
| [Entry count](DECISIONS.md#adr-048---five-main-injects-the-10-15-count-comes-from-approved-follow-ups) | **11 prepared, 8 delivered, 5 team responses by default.** The user reported supervisor acceptance on 30 November 2026. Count five main updates plus six reviewed alternatives against the 10-15 Master Scenario Events List (MSEL) entries. This supersedes expansion to ten main updates. It does not approve content or waive the three decisions, 3-4 functional roles, evaluation or handover. |
| [Response rounds](DECISIONS.md#adr-050---follow-ups-are-for-information-unless-they-bring-a-new-action) | A facilitator chooses one alternative at each decision. The three delivered follow-ups normally need acknowledgement, not a new team response. Only a new action to assess warrants another response. |
| [Threat families](DECISIONS.md#adr-054---threat-families-from-csas-singapore-cyber-landscape) | Ransomware, a fake payment request and suspected data exposure through supplier access are reviewed examples, not a frequency ranking. Check [scenario fit](research/threat-family-review.md) separately. A support contract alone does not establish supplier access or exposure. |
| [Starting arrangements](#starting-arrangements-and-briefing) | The separate contact-route gate belonged to another project. It was withdrawn on 17 November (ADR-053, REQ-020). Do not reinstate it. Keep the briefing and facilitator acknowledgement. |
| [Other work](#ownership-and-exercise-scope) | Support the separate operational test example. Do not mix tracks. A general readiness engine, two-attempt coaching and a tracker for closing improvement actions are outside the baseline. |

The prototype uses fictional material. Prior permission for a dated trial does not authorise another provider request, real data, deployment or paid fallback. The [decision register](DECISIONS.md) and [earlier scope record](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/PROJECT.md) retain those trial conditions.

### Form B traceability

FB IDs below map all twelve Project Objectives; numbered Project Scope items and named deliverables supply their detail. These are verified requirements, not claims of implementation. See the [delivery record](WORK.md) for implementation status.

| Baseline ID / source | Required outcome | Existing requirement mapping / delivery checkpoint |
| --- | --- | --- |
| FB-01 / Objective 1; Requirements, Scope, and Data-Handling Specification | Defined SME use case, roles, functional/non-functional requirements, constraints and acceptance criteria. | PROJECT, REQ-011/012; baseline specification and final acceptance. |
| FB-02 / Objective 2 | Review relevant Cyber Trust, ENISA and NIST guidance and translate it into system/exercise requirements, without certification claims. | REQ-009/010/012/016/017; [Cyber Trust clauses, Excel rows and evidence](cyber-trust.md). Verify applicable versions before dependent content. |
| FB-03 / Objective 3; Organisation Profile Schema and Source Model | Input specification and structured systems/connections/services/dependencies/roles/third-party/RTO/RPO/recovery-priority model, with provenance and uncertainty. | REQ-001/008/021; bounded typed intake/profile milestone. WORK records the implemented subset and remaining evaluation. |
| FB-04 / Objective 4; Scope 2-3; Input Ingestion and Extraction Module | Keep the diagram and incident response plan (IRP) demonstration and text-based BCP/BIA/DRP tests. New cases can use guided evidence without uploading either document. | REQ-008; assess source coverage and unsupported claims, not file count. No universal format support or OCR. |
| FB-05 / Objective 5; Reconciliation and User-Validation Workflow | Expose missing/conflicting information, sources and assumptions; let the reviewer confirm, correct, reject or add information before approving the profile for generation. | REQ-001/002/008/022; candidate reconciliation and exact profile confirmation, then downstream generation binding. |
| FB-06 / Objective 6; Scope 6; Threat Library and Pathway Mapping Module | Controlled threat selection and plausible pathways linking entry points/systems to business impact and recovery decisions. | REQ-019; controlled library and profile-grounded generation milestone. |
| FB-07 / Objective 7; Scope 7; TTX Package Generator; Role-Specific Inject and Artefact Set | Generate one reviewed scenario package with objectives, 10-15 MSEL entries, 3-4 roles, three key decision points, role-specific injects/artefacts, expected actions, approved branches and evaluation criteria. | REQ-002/003/009/019; eleven prepared, eight delivered, five response rounds by default (ADR-048/050). No coached-retry requirement. |
| FB-08 / Objective 8; Web-Based Exercise and Facilitator Interface | Web delivery of role-appropriate evidence, agreed actions/rationale/information requests, and facilitator approve/edit/reject/override/pause/manual continuation. | REQ-003-007; facilitator controls and participant isolation. |
| FB-09 / Objective 9; AI Response Interpretation and Branch Recommendation Module | Interpret the team's response, identify present/missing expected actions and recommend only an approved follow-up, subject to facilitator control. | REQ-007/018 baseline branch portion; integrated facilitated play and evaluation. |
| FB-10 / Objective 10; Exercise Record, AAR, and Improvement-Action Output | Persist timeline, responses, decisions, observations and branch changes; generate a draft summary/AAR/findings/improvement list for human review. | REQ-004/010; facilitated play and reporting milestone. No action-closure tracker required. |
| FB-11 / Objective 11; Validation and Testing Report | Controlled known-answer/human-reviewed evaluation of extraction, grounding, consistency, interpretation, branch choice, approval enforcement, manual fallback and usefulness. | REQ-012; QUALITY and evidence at each milestone, consolidated final report. |
| FB-12 / Objective 12; User Guide and Handover Package; Final Demonstration, Capstone Report, and Presentation | Working prototype, source, technical docs, configuration/schemas/prompt templates/sample data/test notes, operating guide, handover, school-safe demo, capstone report and presentation. | REQ-011/012; final baseline acceptance and handover. |

The fictional SME reference pack (named "Synthetic SME Reference Pack" in Form B) supports FB-03-07/11: a representative network diagram, optional continuity document, guided answers and expected facts. The authored company material is a starting point, not a completed reference pack. Keep the existing rule to use fictional data only; Form B's allowance for redacted material does not require widening it.

## Problem and users

An SME may know its business and have a response plan but lack time to turn it into a useful rehearsal. **TTX Platform** helps a reviewer check the sources, a facilitator prepare and control the discussion, participants make decisions, and a reviewer identify what still needs work. One person may perform several functions, but a participant session never inherits facilitator access.

Use [Merlion Education, Tampines](evaluation/merlion-minimum-inputs-2026-12-09.md) for the assessed example. The fictional starting point is Tier 2, practising stakeholder decisions towards **Promoter**. It is not a finding about the SME's current tier. The SME owns its self-assessment, including AI risk. Advocate is outside scope. See [ADR-058](DECISIONS.md#adr-058---practice-towards-promoter) and [choosing an exercise goal](research/cyber-trust-exercise-roles.md#choosing-an-exercise-goal-before-play).

### Starting arrangements and briefing

Use the [Cyber Trust map](cyber-trust.md) alongside Form B. Record the relevant decision, who took part, what they could explain and the evidence the SME retains. Distinguish B.21.3 contactability, B.21.4 practice and B.21.5 review. Use B.22 only for relevant continuity decisions. A directory does not establish contactability; a role assignment does not establish attendance.

- Agree roles using the [role guide](research/cyber-trust-exercise-roles.md) and confirmed plan. Assign each package role. Do not invent missing cover or confer business authority through an app account.
- Brief participants on their own role and shared information, not private criteria, future updates or specialist weaknesses. No real calls, filings, payments or system changes.
- Record gaps and their treatment. For an essential gap, review an assumption made for the exercise, narrow the exercise or hold. Preserve uncertainties and deliberately tested weaknesses. A hold blocks start.
- At start, check the exact confirmed profile and current package and assignments. The facilitator acknowledges the briefing, gap decisions and exercise boundary. This does not count as an inject or certify readiness.

## Ownership and exercise scope

The candidate owns the technical exercise across frontend, backend, integration and verification. The other contributor owns operational content, rules and evaluation. The [development handoff](operational-handoff.md) covers a runnable boundary, shared contracts, a fictional example and tests, not a playable operational scenario. Coordinate [shared changes](architecture.md#exercise-based-implementation-ownership) before extending either track.

## Target MVP and first slice

The target is an organisation-specific discussion exercise, from a confirmed profile through a reviewed package, facilitated play, a cited after-action report (AAR), evaluation and handover. The [February pilot preparation](handover/february-pilot.md#ai-writing-trial) tested AI writing from a confirmed profile (FB-07). Scripted play tested delivery, not AI interpretation, follow-up recommendations or participant judgement.

The one-update sample checks confirmation, approval, release, participant response and saved activity after restart. It is the [installation check](handover/operator-guide.md#check-delivery), not the target exercise.

### Technical response policy

One team records a shared response to each update that needs one. Any assigned participant may submit or revise it. Keep all revisions and the facilitator's separate review. The team sees its latest answer, not the facilitator's notes. Each role sees only updates released to it. The facilitator cannot submit for the team.

Pause stops releases and outcome writes. Saved material stays readable; unsent browser drafts are not durable. To close a response round, review the current reply or explicitly record that it went unanswered. A hold or request for clarification does not close the round. Close it before the next release. Complete the exercise explicitly after all required closures. Completion does not establish recovery.

### First exercise draft

The [early Teralqen draft](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/PROJECT.md#first-exercise-draft) used five fixed positions and facilitator-played suppliers. It is a comparison case, not the current count or permission to repeat its trial. The [two-attempt coaching proposal](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/PROJECT.md#deferred-coached-extension) remains deferred. Do not impose its retry limit on the team.

### Bounded adaptive injects

The package includes both reviewed alternatives at each of three decisions. A team decision can change later information, not the objectives or the approved scope. Each path must preserve a fair opportunity to respond and reach closure without inventing a successful outcome.

The app can present an evidence-based suggestion or abstain. The facilitator can clarify, pause or choose manually. Record the selected alternative, reason and relevant revisions. Choosing does not send it: approval binds the content and audience, and the server rechecks them on release. Keep the unused option private. See [follow-up selection](architecture.md#follow-up-selection).

### Exercise preparation and review flow

1. Agree the purpose, exercise track, audience and initial scope. Review the source material and identify what is unknown, absent, disputed or assumed.
2. Confirm a specific profile revision. The facilitator selects that version and its source review in the app. Viewing a different profile does not select it. A managed installation can still require a fixed version.
3. Choose an eligible threat and trace a plausible route through a system to a business service and recovery decision. Separate a possible route from observed activity.
4. Check each objective against the role briefing, questions, expected actions, criteria and alternatives. An optional image must agree with its saved text. Review and lock the package separately from starting play or sending a message.
5. Facilitate the discussion, review current answers and record what was decided and what remains open. Do not grade a team on information it did not have.
6. Record the debrief, save an exercise record and check the report against that copy. The SME decides whether to accept proposed changes, owners and dates. See [report review](architecture.md#report-review) and the [evaluation plan](QUALITY.md#interpretation-and-aar-evaluation-gate).

### Profile-first intake

Start with the exercise aim. For plan familiarisation, start the evidence review with the current IRP. Check the cited responsibilities and limits, then use the optional [organiser interview](user-guide.md#optional-interview) for what is missing, different in practice or still unknown. Neither the IRP nor a diagram is mandatory per case. Add other documents only where they inform a decision. Without a plan, use reviewed answers or a fictional account for response practice, not an assessment of an unseen plan. The aim does not override the three required decisions or confer authority.

Keep **two organisation documents** for the Form B demonstration: a network diagram distributed as a selectable-text PDF and the current IRP. SME02/ClassHub is the primary case. Do not quietly add a workbook, BCP, generated profile, answer key or invented interview answer. Keep SME01 and its editable diagram/optional continuity material as compatibility evidence, not the new intake checklist. BCP/BIA/DRP ingestion and guided clarification remain supported and testable for Form B.

Minimum information is specific to the decision: confirm the business service and affected system, who supports it, the participants' distinct functions, and the authority and fallback evidence needed by each objective. Distinguish a supported decision from an outstanding question. A diagram label does not prove a link; a recovery target does not prove a restore. Internal ransomware may use elapsed time without a calendar anchor. If a missing fact determines whether the exercise is applicable, narrow the scope or stop. If it determines the outcome of a check, keep it as an information request; do not penalise the team for a missing document. Confirmation does not grant release permission. See [ADR-057](DECISIONS.md#adr-057---two-document-baseline-and-internal-support).

See [bounded source intake](architecture.md#bounded-source-intake) for supported formats. A candidate extracted by software remains untrusted until reconciled. Text-based intake does not promise reliable OCR of scans or handwriting.

### Organisation foundation

[SME01 / Teralqen](organisation/example-sme-01/README.md) is the earlier engineering and supplier-led compatibility case. Use its master register for authoring and its separate brief and role cards for participants. Preserve the stale duty card, missing cover, concentrated duties and distinction between server backups and untested SaaS recovery. Do not disclose specialist weaknesses in common materials or turn a role card into an answer key.

Keep review notes, answer keys and fictional-data safeguards separate from company-facing documents. Source real institutions and duties in the author notes; a name search is not clearance. The pack does not itself confirm a profile or approve an exercise. See [the import record](WORK.md#task-006---document-intake-and-profile-reconciliation).

## Requirements

The IDs preserve the link between delivery decisions and [Form B](#form-b-traceability). The stages distinguish baseline, deferred and withdrawn work, not implementation status. Keep the approval, access, evidence and manual-continuation controls at every stage.

| ID | Outcome | Stage |
| --- | --- | --- |
| REQ-001 | Confirm a versioned organisation profile; preserve facts, assumptions, conflicts and unknowns distinctly. | Profile and extraction |
| REQ-002 | Bind content and run to confirmed profile and reviewed definition revisions. | Core exercise |
| REQ-003 | Require facilitator approval for exact content, recipients and current run preconditions; edits invalidate approval. | Core exercise |
| REQ-004 | Persist releases, append-only team responses, exact facilitator dispositions, explicit position closures/completion and ordered activity; apply the technical response policy above. | Core exercise |
| REQ-005 | Expose only authorised released content to participants; exclude rubrics, future branches and private role data. | Core exercise |
| REQ-006 | Reject new releases and outcome writes while paused/completed; keep reads/local drafts available, prevent retry duplicates and recover durably with explicit resume. | Core exercise |
| REQ-007 | AI proposes within approved scope, can abstain/fail and never bypasses human control; manual play remains possible. | AI integration |
| REQ-008 | Ingest the baseline network PDF and IRP with source locators. Retain editable diagram, text-based BCP/BIA/DRP and guided inputs as compatible capabilities. Preserve missing or disputed details at review. | Required Form B intake |
| REQ-009 | Validate package counts, roles, bounded decisions, artefact consistency and approved alternatives. | Package preparation |
| REQ-010 | Draft AAR/findings/improvement actions distinguish observation from interpretation, cite recorded evidence and receive human review. Coaching-specific outcome distinctions belong only to the deferred extension. | Baseline review output |
| REQ-011 | Use fictional exercise data throughout the prototype, server-held credentials and approved external processing. | All stages |
| REQ-012 | Evaluate extraction, grounding, consistency, interpretation, branch selection, controls, fallback and usefulness with known-answer/human-reviewed cases; report methods, errors and limitations. | All stages; Form B evaluation |
| REQ-013 | Confirm the SOC/MSSP operating model and bind RACI task responsibilities to responding users/teams before preparing role-specific injects. | Map required role assignments to Form B; defer extra setup |
| REQ-014 | Limit each inject to two answer submissions; provide one coached retry after an insufficient first answer, then record an unresolved finding if the second remains insufficient. | Deferred until after Form B |
| REQ-015 | Prepare five main injects and two approved follow-ups at each of three decision points. Release one alternative at each point. Preserve control, visibility, evidence and manual continuation for every path. | ADR-048 replaces the original five-then-ten staging. |
| REQ-016 | Establish purpose, track and initial scope before detailed exercise-specific intake; support source-linked documents, guided answers and reused profile revisions. | Map intake to Form B; defer additional routes |
| REQ-017 | Separate profile confirmation from objective-dependent context, package and run readiness; record the applicable revisions and human decisions. Detailed rules await the user's readiness specification. | Hold additional readiness engine; preserve approval controls |
| REQ-018 | Adapt later injects through approved response-dependent alternatives while preserving objective coverage, scope and scenario continuity. Validate eligibility, require facilitator control and retain branch evidence; ambiguity cannot trigger an automatic branch or successful outcome. | Baseline: three key decision points; five-position/coaching coupling deferred |
| REQ-019 | Use the validated profile and a controlled threat library to map plausible technical/business/recovery consequences and generate a facilitator-reviewed package with the FB-07 artefacts. Form B requires 10-15 MSEL entries, 3-4 roles and three key decision points. Use the eleven-entry interpretation in REQ-015. | Baseline threat mapping and package generation |
| REQ-020 | Withdrawn on 17 November 2026 (ADR-053). It required a recorded contact-route check and facilitator Ready decision before technical inject 1 (Step 0), which belonged to a separate project. The ID is retired, not reused. Role briefing and the start acknowledgement are covered by REQ-003/005 and the [starting arrangements](#starting-arrangements-and-briefing). | Withdrawn; do not implement |
| REQ-021 | Define the bounded input specification and typed source-linked profile for systems, zones/connections, services, dependencies, roles, third parties, RTO/RPO, recovery priorities and constraints. | Required assessed intake |
| REQ-022 | Implement reconciliation with confirm/correct/reject/add actions for candidate facts, missing fields, conflicts and assumptions before generation; revisions invalidate affected drafts. | Required assessed preparation |
| REQ-023 | Use a controlled threat library to map plausible entry points and affected systems to named business services, dependencies, impact and recovery decisions, with source support and labelled assumptions. | Required assessed design |
| REQ-024 | Generate the organisation-specific TTX package from the confirmed profile, reviewed threat pathway and exercise objectives. Keep provenance, constrain unsupported content, and require package approval before play. | Required assessed generation |
| REQ-025 | Deliver prototype/source, fictional input reference pack, specifications, technical documentation, user guide, test results, handover, school-safe demonstration, capstone report and presentation. | Required assessed handover |

REQ-021-025 retain the laptop's detailed intake/generation/handover requirements, previously numbered REQ-019-023 on main. REQ-019 remains their pathway/generation umbrella; REQ-020 is withdrawn (ADR-053). [ADR-024](DECISIONS.md#adr-024---review-corrections-and-main-reconciliation) records this identifier reconciliation.

## Exclusions

No cyber range, exploit/malware execution, production-system changes, autonomous delivery, certification/audit judgement or proof of real recovery against RTO/RPO. No production multi-tenancy, high availability, enterprise SSO, universal input support, unrestricted scenarios or reliable OCR in the MVP. Web entry captures agreed participant decisions; Slack/Discord and participant chatbots are deferred. Do not import CII-specific duties from the separate RACI spreadsheet into this SME product.

## Environment and open questions

Lead the [guided exercise](user-guide.md#five-steps-for-the-facilitator) from a trusted Windows computer. [Separate laptops](user-guide.md#separate-laptops) can join using the participant link. Direct HTTP is for fictional practice on a trusted private network. HTTPS is optional. This changes how people take part, not the assessed content, approval or evaluation. The [operator guide](handover/operator-guide.md) covers packaging and managed installations. Keep access codes, certificates, private records, backups, model files and school drafts outside Git. A checkout does not include a saved exercise. Production authentication, real data, deployment and publication require separate review and authority.

The [runtime](architecture.md#system-architecture) supports manual play of prepared content. Hosted tasks send fictional data off the computer. The [local model study](local-aar.md) is complete. Keep it separate from the Form B workflow and handover; it did not establish a replacement for hosted AI.

Outstanding work includes independent decisions, human review of findings and usefulness, and final handover and submission. See [next milestones](WORK.md#next-milestones) for the current evidence gaps.

## Terminology and source precedence

An **update** is a versioned exercise message for named recipients. Form B calls it an **inject**. **Package approval** locks content and alternatives. **Release approval** applies to the exact update and audience in the current run. **Release** means committed inbox availability, not viewing or action. **RTO** and **RPO** are recovery time and data-loss targets, not measured results.

Use the [exercise wording guide](writing-for-exercise-teams.md) for display text. Keep original titles, quotations, records and stored values intact. [Form B](form-b-alignment.md#source-and-authorised-interpretation) and explicit decisions take precedence over diagrams, earlier plans and illustrative text. Verify source versions before applying standards-derived rules; this baseline does not assert compliance.
