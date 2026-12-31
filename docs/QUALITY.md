# Quality and verification

**Acceptance plan, not a results log.** Use [Form B](PROJECT.md#form-b-traceability) for requirements, [WORK](WORK.md) for dated checks and [the validation report](evaluation/validation-report.md) for trials and limits. Passing software tests cannot establish independent branch agreement, AAR acceptance or SME usefulness.

## Form B acceptance sequence

1. **Define the case.** State the purpose, organisation, roles, evidence and constraints. Check the applicable guidance version and [Cyber Trust mapping](cyber-trust.md). Keep the SME's self-assessment separate from review of the software.
2. **Check the product.** Run the [verification commands](../README.md#verification) in a clean checkout. Use fictional test data, temporary stores and simulated providers. Verify changes to the actual workflow in the browser. Show which tests passed and which were not run.
3. **Check the outputs.** Use the [methodology](evaluation/evaluation-methodology.md) for reference labels, denominators, controls and effort. Use the [output rubric](evaluation/merlion-review-worksheet.md#output-rubric) and [human return](evaluation/human-review-return.md) before disclosing prior results. Measure comparison with a manual exercise rather than inferring a saving.
4. **Check handover.** Reproduce the [Windows check](evaluation/guided-windows.md) from an extracted ZIP with no prior data. Check a managed installation with the separate [operator check](handover/operator-guide.md#check-delivery). Walk through the reviewed exercise, evidence, unresolved decisions and reporting limits. A clean installation is not a restored exercise. [Reproduction notes](evaluation/validation-report.md#10-reproduction) identify checks needing a private archive.

For the exercise itself, use the [facilitator guide](evaluation/tabletop-evaluation-guide.md) and [AAR template](evaluation/aar-template.md). The team is not being graded for the software's mistakes. Do not show participants or independent reviewers the answer key, branch outcomes or model recommendations before collecting their decisions.

## Form B workflow acceptance

| Area / requirements | Required evidence and failure cases |
| --- | --- |
| Input specification and schema / REQ-008/021 | One agreed diagram format and supported text-based continuity formats have explicit bounds. Typed systems, connections, services, dependencies, roles, third parties, RTO/RPO and priorities preserve source links and uncertainty. Reject unsupported/malformed inputs; never execute supplied content. |
| Extraction and provenance / REQ-008/012 | Known-answer fictional diagram and BCP/BIA/DRP cases measure entity/relationship accuracy and locator correctness. Test omissions, conflicting names/values, incomplete sources and instruction-like text. A pre-seeded profile is not extraction evidence. |
| Reconciliation and confirmation / REQ-001/002/022 | Reviewer can confirm, correct, reject and add information with provenance; conflicts and assumptions remain visible. No generation from an unconfirmed or stale revision. Changing inputs/profile invalidates affected drafts; missing upload is not confirmed absence of a capability. |
| Optional documents and guided completion / REQ-008/016/017 | Diagram-only, partial/conflicting-continuity and complete-input cases retain defined, attributed completion routes. A run may omit continuity uploads, but ingestion capability must be tested. Guided-only/manual routes do not satisfy diagram-ingestion acceptance. |
| Threat pathway / REQ-023 | A reviewed controlled pattern links plausible entry points and affected systems/dependencies to named services, impact and recovery choices. Distinguish connectivity from exploitable reachability; unsupported edges/claims require rejection or labelled, reviewed exercise assumptions. |
| Grounded package generation / REQ-002/009/024 | Generate from confirmed inputs, not a fixed public/hand-authored package. Verify system/service references, recovery targets/priorities, source support, artefact chronology and scenario coherence. Controlled changes to a relevant input must be reflected consistently in affected generated content; mere company-name substitution fails the tailoring review. |
| Package structure and branches / REQ-009/015/018 | Five main updates, two approved follow-ups at each of three decisions, 3-4 functional roles. Eleven prepared, eight delivered, normally five formal responses. Every allowed path preserves its objectives and the difference between a proposal and a completed action. |
| Human review and facilitator controls / REQ-003-007 | Package review precedes play. Exercise approve/edit/reject/override/pause/manual continuation; every release rechecks exact revision, recipients and run conditions. Edits invalidate approval. Direct API and participant projections cannot bypass authority or disclose hidden content. |
| Response interpretation and branch recommendation / REQ-007/012/018 | Compare against independent human labels for present/missing/unclear actions, rationale and acceptable alternatives. Test ambiguous/incomplete responses, invalid branch IDs, ineligible/stale choices, unsupported claims and abstention. A missing mention is not proof of a failed real action. |
| Core play without coaching / REQ-004/010/015/018 | The agreed decision can be interpreted, reviewed and used for approved progression without a coached retry or a forced pass. Preserve unresolved findings. Deferred coaching must not be required to complete this core route. |
| Durable record and AAR / REQ-004/006/010 | AAR findings cite the updates, decisions, observations, follow-up choices and debrief evidence in a fixed saved record. Test outage and restart, missing evidence and disputed interpretations. Do not invent delivery, execution, recovery or action closure. Human review assigns improvement ownership. |
| Usefulness and complete handover / REQ-012/025 | Record reviewer usefulness, preparation/review effort and correction burden against a documented manual baseline. Report errors and limitations. Supply all mapped technical outputs, test results, guide and school-safe input-to-review demonstration; no unmeasured saving or operational-workstream completion claim. |

The required fictional reference pack needs the agreed diagram, selected continuity input, guided answers and independently reviewed expected facts. The existing company register/cards provide authoring truth but are not parsed input evidence or a generated exercise. Use changed-input cases within the one representative SME/incident scope, not unbounded new scenarios. Keep human-reviewed quality evaluation distinct from deterministic schema/control tests; neither replaces the other.

### Organisation content review

Use the [ClassHub inputs](handover/README.md#example-inputs) for the assessment case. Check only the network PDF and IRP v1.2 against the [decision reference](evaluation/classhub-decision-reference-v2.md). Distinguish information in those documents from the reviewer's inferences and unsupplied facts. Keep the older [SME01 pack](organisation/example-sme-01/README.md) for compatibility. Check its stable references, headcount, common brief and role knowledge against the authoring register without giving every role the specialist notes.

For [stakeholder evidence](evaluation/merlion-review-worksheet.md#cyber-trust-evidence), verify the pillar, clause and workbook row. A login is not contactability, a simulated role is not attendance, a recovery target is not a result and a proposed action is not an improvement already made. On a workbook change, recheck Cyber Essentials H84:H87, Preparedness H221:H228 and H230:H239 and the risk references. Do not turn a missing checker in a scripted answer into a finding against the plan.

### Source intake and review

| Check | What to vary |
| --- | --- |
| [Ingestion](../tests/intake.test.ts) and [browser intake](../tests/browser/intake.spec.ts) | Two documents, IRP only, diagram only, written account and no-file guided answers. A supplied service should not be requested again. An aim is not a fact; an answer is not a quotation from a plan. Refuse missing, duplicate, stale and cross-owner submissions. |
| [Extraction](../tests/extraction.test.ts) and [reconciliation](../tests/reconciliation.test.ts) | Test the AI helper's output format separately from the app's source matching. Compare repeated and unique rows, contact names and duties, test schedules and actual results. Challenge malformed, oversized or unsupported files and instruction-like content. Verify the source passage and locator, not just plausible wording. |
| [Decision passages](../tests/decision-passages.test.ts) | Vary aim, instruction, status and citation. Remove or dispute direct support for the affected system. An unrelated support role or directory listing must not satisfy the decision. Check the underlying diagram before accepting a connection. |
| [Plan changes](../tests/browser/extraction.spec.ts) | Compare with the first suggestion after edits, reorder, re-extraction and a linked role rename. Require a reason, test restoring to pending and reopen the confirmed review. A stale or unmatched decision cannot support confirmation. The source must not change. |

The [two-PDF replay](evaluation/validation-report.md#iteration-9-profile-confirmation) used a closed archive. A fresh fictional case can exercise the same controls without claiming to reproduce that run. Verify the guided shared-files path separately from the assessed diagram demonstration.

### Five-position generation checkpoint

- **Fit before generation.** [Family checks](../tests/threat-families.test.ts) separate permission to offer a family from its suitability for a confirmed profile. Check scoped payment authority and a known channel, or undisputed supplier access and data on the affected system. An unsuitable case must not queue work. Test elapsed time for internal support and missing or impossible dates for routes that need a calendar.
- **Evidence and timing.** [Generation](../tests/generation.test.ts), [chronology](../tests/generation-chronology.test.ts) and [provider schema](../tests/generation-provider-schema.test.ts) cover version binding, references, roles, criteria, assumptions, clock and chronology. Vary the affected service, support model, authority and recovery detail. Challenge renamed entities, unrelated relationships and shortened qualifications. Keep the supplied context distinct from generated events.
- **Review before lock.** [Browser checks](../tests/browser/generation.spec.ts) exercise scenario fit, role briefing and editing. Recheck ownership, current revision, profile, preparation, action coverage and every reviewed alternative in the freeze transaction. A stale or incomplete package must not create a playable exercise. A valid draft still needs a content review.
- **Reconnection example.** Distinguish approval to restore, consultation before reconnecting and approval for normal use. Try an instruction supplied only on a possible branch, given too late or sent to the wrong function. Remove the question entirely, then move the rule to IT's opening briefing and ask IT at update 5. An advisory notice is not a score or an automatic correction. The [February checks](handover/february-pilot.md#verify-offline) cover the backup and, with the private reply, the first AI proposal and 2A edit.

### Reviewed story images

Test ADR-041's optional images separately from storyline generation. [Deterministic tests](../tests/artefact-images.test.ts) cover the revision, source and owner checks, disabling AI, request limits, lost replies, PNG decoding, checksums, dimensions and path isolation. Check that the text AI helper cannot use image tools. Images must not attach automatically. Attaching one clears acceptance. Test stale text, recipients, timing and preparation, locking, delivery to selected recipients only, unauthorised requests, corrupt files, restart, timeout, late results, rollback and manual continuation.

[Browser cases](../tests/browser/artefact-images.spec.ts) check review, attachment, freeze, delivery, failure and reload. Keep the saved text usable without an image. [Presentation checks](../tests/exercise-presentation.test.ts) require literal rendering of untrusted content and preserve the original wording. An illustration is not evidence that a command ran.

## Exercise delivery

### First-slice test cases

The one-update sample tests the core controls. Apply them to every main update and follow-up. A flat sequence of any length cannot establish branch quality.

| Case | Requirements | Evidence |
| --- | --- | --- |
| Confirm profile and bind definition | REQ-001/002 | Unknowns remain unknown; immutable revisions link profile, definition and run. |
| Reject unapproved/stale releases | REQ-003 | Missing approval, edited content, changed recipients and stale run state fail at the API/application boundary. |
| Enforce visibility/authority | REQ-005 | Participant cannot approve; direct API and event payloads exclude rubrics, future injects and other roles' private data. |
| Release consistently | REQ-003/004/006 | Retried key returns one release; changed-content key reuse and stale concurrent commands fail; inbox and audit commit consistently. |
| Capture agreed response | REQ-004/005 | Persist derived author/team, append-only revision and run-bound release reference. Any assigned participant may revise the shared response; inject bodies remain recipient-only. Reject forged, unreleased and cross-run references. |
| Close and complete | REQ-004/006 | Require exact current reviewed disposition or explicit unanswered gap; reject stale/Hold/Clarification closure and unfinished completion. Full revision evidence persists separately from the activity summary. |
| Pause/restart | REQ-006 | Paused/completed runs reject new releases and outcome writes; restart preserves evidence and requires facilitator resume. Local drafts are not automatically submitted or promised across reload. |
| Browser workflow | REQ-001–006 | Confirm → approve/release → participant views/responds → retrieve record; inspect loading, empty, validation and error states. |
| Data configuration | REQ-011 | Invalid data directory fails clearly; no secrets in browser/logs; fictional test data only. |

### Starting and recovering

Before play, check each participant can read shared references and only their own briefing. Test missing role assignments, changed package or assignment hashes, an unconfirmed profile, an unresolved hold and a missing briefing acknowledgement. Do not require the withdrawn contact check.

Use [profile](../tests/profile.test.ts), [exercise](../tests/exercise.test.ts), [outcome](../tests/outcomes.test.ts) and [transfer](../tests/data-transfer.test.ts) tests. In the browser, verify [recipient isolation](../tests/browser/exercise.spec.ts), [participant reading and editing](../tests/browser/participant.spec.ts), [shared outcomes](../tests/browser/outcomes.spec.ts) and [restart](../tests/browser/recovery.spec.ts). Use [disposable test data](../tests/browser/exercise-fixture.ts), not demonstration data.

An uncertain write must retry the same body and key. Test a lost response, conflicting reuse, concurrent changes, partial delivery rollback and a denied session. After a real server restart, retrieve records created during the test, sign in again, resume manually and require fresh approval. Check desktop and narrow layouts, stale drafts, overlong paste and error recovery. An excessive paste must leave the current text intact, including a final condition that changes the decision.

### Fair assessment of a shared response

For each main update and each response-required follow-up, [package review](../src/server/generation-content.ts) checks every expected action, not only the objective's decision. Each must have its own criterion and a question in at least one of that update's three role messages. Extra discussion prompts need not be assessed. The facilitator can repair a saved proposal. The server recomputes coverage from the current editable draft inside the freeze transaction, never from client assertions. Information-only messages carry no rubric. Existing frozen packages and records are not rewritten.

The [service regression](../tests/generation.test.ts) removes the last update's review-time question, tests a branch with the same missing question and then a missing criterion, and repairs them before freezing. The browser checks [editing and locking](../tests/browser/generation.spec.ts) and [facilitator assessment](../tests/browser/interpretation.spec.ts): no preset negative judgements on a manual or failed request, approved criteria visible to the facilitator, explicit coverage choices required for a manual assessment and rejection still available. See the [ClassHub assessment review](evaluation/classhub-assessment-2026-12-13.md) for the limits of key matching. An independent quality assessment remains separate.

Challenge all seven non-empty recipient selections, including a change after approval and a selection with no relevant actions. Compare [what was actually delivered](../tests/recipient-assessment.test.ts) with the preview, human and simulated assessments, branch choice and final record. A question received does not prove that the team understood it. Clarify or record a design issue when an instruction was missing.

### Bounded adaptation cases

| Check | Evidence and limits |
| --- | --- |
| [Package construction](../tests/follow-up-generation.test.ts) | Require two reviewed options at each of three decisions, correct parent, distinct conditions, valid role evidence and the correct response type. No action or rubric on an information-only follow-up. |
| [Selection and release](../tests/follow-ups.test.ts) | Close the current decision. Choose an eligible option with a reason. Choosing or changing it does not send it. Refuse stale approval, out-of-order, foreign or already superseded choices. Never disclose the unused option. |
| [End-to-end paths](../tests/branch-paths-playtest.test.ts) | Walk all eight combinations. Check continuity, restart, closure and activity. Acknowledge information-only messages with a note. A new assessed action requires a team response and review. Compare branch histories without treating an unresolved proposal as an action. |

### Follow-up recommendation checks

[Condition tests](../tests/branch-assessment.test.ts) vary triggers, option letters, absence, conflicting assessments and quotations. [Recommendation checks](../tests/follow-up-recommendation.test.ts) reject invented IDs, missing evidence, fabricated quotes and advice for a different response revision. Test explicit abstention, rejection, manual choice and an override. A recommendation does not change the exercise state.

Check the [facilitator view](../tests/browser/interpretation.spec.ts) against both the initial and revised reply. Distinguish an omission from a disagreement. The [offline replay](evaluation/validation-report.md#iteration-6b-retests) tests routing given evidence, not whether a provider can recognise it. The [earlier five-call trial](evaluation/follow-up-recommendation-trial-2026-11-14.md) used author-labelled examples, not blind ratings.

For [unexpected replies](evaluation/off-script-live.md), check the question and reason separately from the selected option. Include an unrelated answer, a change of mind, an alternative safeguard and an explicit refusal. Check that [earlier quotes](../tests/interpretation-history.test.ts) come only from eligible closing replies and cannot replace [current evidence](../tests/response-fit.test.ts). A clarification must stay private and leave the discussion open. Check the [participant view and competing facilitator reviews](../tests/browser/response-fit-interpretation.spec.ts). In [both hosted report scopes](../tests/browser/aar.spec.ts), try to cite a discarded reply and to carry permission for a test over to normal use. Do not count a correct option as evidence that all the reasons were right.

## Evaluation and reporting

### Interpretation and AAR evaluation gate

**Response labels.** Preserve the [corrected labels](evaluation/interpretation-label-review.md), [corpus fingerprints](../evaluation/interpretation-freeze.json) and [recipe freeze](../evaluation/interpretation-recipe-freeze.json). The historical protocol used 10 development cases (32 action labels), five held-out cases (16 labels) and five additional trial replies without reference labels. File membership determines the split. Do not tune on the holdout, use trial dispositions as answers or change labels to agree with a model.

Report per-action agreement and four-label confusion matrices separately for development and holdout. Report invalid outputs, abstentions, failures, exact-quote validity, unsupported claims, known or unknown use and facilitator corrections. There was only one unclear decision per split (P3-A and P2-H). Describe these cases; do not infer reliable class performance. Acknowledging an unknown fact is not the same as leaving a decision unclear.

[Corpus](../tests/interpretation-corpus.test.ts), [validation](../tests/interpretation-validation.test.ts) and [service](../tests/interpretation.test.ts) tests cover keys, supporting fields, quotes, revisions and authority. Check up to three exact quotations per action, or explicit absence of supporting text. Normalise only the allowed quote forms and whitespace. Test duplicate or missing actions, invented evidence, a disputed reply, absence of evidence, timeout and manual override. No recommendation or interpretation can close the update.

For the [grading retest](evaluation/grading-review.md), preserve the two original justified partial judgements and the separate checker discrepancy. Compare matching labels, suggested messages and the reasons behind those messages separately. Test an unassigned check, an explicit refusal, a delegated check and an independent transaction safeguard. The [targeted audit](../evaluation/grading-transfer.mjs) must reproduce the earlier mistake and reject its inconsistent proposal under the current rule. Do not count that offline rejection as a fresh model response.

**Exercise record.** Use [capture](../tests/record-report.test.ts), [clock](../tests/record-report-clock.test.ts), [debrief](../tests/debrief.test.ts) and [browser](../tests/browser/record-report.spec.ts) checks. Verify the full saved timeline beyond the latest 100 activity entries, objective order, selected alternatives, current reviewed evidence and unresolved points. Check date rollover, line endings, altered reference text and missing role clocks. Keep fictional time separate from app timestamps. Reject wrong-run clarification references and later backfill. Debrief entries require a completed exercise. A new copy includes later entries without altering earlier records.

**After-action report.** [Service checks](../tests/aar.test.ts), [prompt versions](../tests/aar-prompt.test.ts) and [browser review](../tests/browser/aar.spec.ts) cover fixed record ID/hash, original fields, sources, objective pairing and approval. Test changed order, shortened conditions, a superseded reply, a disputed link and unsupported completion or recovery. Keep the [original draft and diagnostic copies](evaluation/classhub-aar-audit.md#iteration-6a) separate.

**Repeatability.** [Check all eight routes in each family](../tests/aar.test.ts). Match the private worksheet to the frozen questions, recipients, criteria, final replies, reviewed flags and selected saved report. No participant access, extra model call or write. Exclude blank or metadata-only response citations, rejected advice and obsolete revisions from direct coverage. An approval needs a cited finding; rejection does not. Check the initial disagreement and later resolution separately, even with complete citations. Use the [matched series](evaluation/classhub-repeat.md) for offline receipt replay, not as a human rating.

For the [paired retest](evaluation/classhub-repeat.md#closing-replies-and-partial-credit), compare raw citations against identical saved records before attaching context. Omit each reply in turn. Verify the reference, original words, order and count, including a required follow-up with the same position as its parent. Do not accept context supplied by the provider. On the [grading contrasts](../evaluation/recovery-credit.mjs), distinguish a vague question from a concrete request and an agreed system hold from a safeguard for one transaction. Check the other labels, quoted support, flags and advice too.

For the [varied-team checks](evaluation/varied-teams.md), compare every answer against its own prewritten key. Count abstentions separately. Check contact with the right person, action-specific permission, evidence preservation, the difference between defining a service and operating it safely, and the scope of any written plan. A definite bypass is not a strength, even without a recorded open point. A clipped question is not a usable proposal. Verify the [receipt series](../evaluation/varied-audit.mjs) offline, preserving the failed draft and all initial disagreements.

- **Final responses:** bind all five closed replies and matching facilitator reviews. Preserve the complete original fields. Keep the debrief separate. Challenge excessive input, a missing response, altered final wording and an unsuitable record. A model question is not a finding.
- **Evaluation only:** [AI helper tests](../tests/local-aar.test.ts) cover the disabled-by-default [Orchid report experiment](local-aar.md). They check the destination and reject an incompatible server or overlong input without truncation, automatic retry or switching to the hosted model. They do not establish deployment readiness.
- **Full record:** the subscription path can include the debrief and choose excerpts. Verify every citation, attribution and gap origin. If the record cannot establish where a gap arose, keep its origin unknown.
- **Manual continuation:** a started AI attempt counts even on failure or timeout. After three per database, or with AI disabled, manual writing remains available. An unavailable model must not block a prepared exercise or its review.
- **Human decision:** [action checks](../tests/aar-action-checks.test.ts) must flag a direct claim that approval happened while permitting a question about whether it happened. Check the [original review and retests](evaluation/validation-report.md#delegated-review-and-retests). Keep acceptance blocked for unresolved checks; allow editing or rejection. AI must not assign owners. Only a reviewer can record a confirmed person and valid due date. Print the saved review, not unsaved edits. Passing a wording check is not human acceptance.

### Provider boundaries

Check the [job lifecycle](architecture.md#ai-jobs-and-failure-handling) with an unavailable, late, interrupted or invalid provider. Test stale sources and owners, a repeated request after a lost response, explicit rejection, restart and manual continuation. A queued job must keep its original recipe and destination. A valid response cannot approve, send or modify a previous record. Never execute input or generated content.

For the [interview and request review](evaluation/interview-app.md), compare all 17 prompts against the facilitator copy. Test a saved interview without any source, opt-in summaries, a written account without internal support, optional documents, and switching tiers. Check the confirmed profile, extraction and generation prompts, role deliveries and reports for private notes. Check the preview against the worker's instruction, prompt and reply format. Try a cancelled, changed, stale, unauthorised and repeated send. Neither viewing nor cancelling should create a job. Verify the [fictional receipts](../evaluation/interview-audit.mjs) offline.

For an authorised subscription trial, check the [host setup](../README.md#chatgpt-subscription-extraction) on the actual installation, not just a simulated AI helper. Verify no application storage or credentials in prompts, no raw diagnostics in participant responses and no unapproved external destination. CLI isolation checks do not establish an OS sandbox.

**Windows startup.** Check that the [launcher](../launcher/Check.cs) selects AI but waits for the hosting choice. Try missing Codex, a missing sign-in, cancellation, a second check and a failed helper check. Only an explicit choice should start sign-in or switch to manual work. Test the [network settings and AI reply together](../tests/network-config.test.ts). In the [browser](../tests/browser/guided-exercise.spec.ts), check the selected draft method and scenario, cancel the request and prepare a manual draft. Record local checks separately from a hosted model request or a real browser sign-in.

### AI-player rehearsal

Keep scripted, simulated and independent human exercises separate. In an authorised rehearsal, give each role only its permitted briefing and released material. The facilitator controls progression and can represent agreed external contacts. Record the agreed reply, not a fabricated transcript of individual contributions. A workflow rehearsal does not measure human usefulness, attendance or learning. Test access with direct API and browser cases rather than inferring it from role instructions.

**Separate laptops.** Verify the [network settings](../tests/network-config.test.ts), [participant routes](../tests/network-app.test.ts), [browser sessions](../tests/network-ui.test.ts) and [shared computer](../tests/room-access.test.ts) separately. On Windows, check first use, adapter detection, switching adapters and ports, the read-only preview and the copied link. Never put a pass in the link. In the [isolated browser test](../scripts/test-network.ts), complete the exercise over HTTP on a private IP, not localhost. Check all three roles can submit a reply, the facilitator can review the report and completion ends access. Then test HTTPS separately with an untrusted and a trusted certificate. Never disable certificate checks or open a public port. Try a used pass, another role's image, a stale tab, a replaced role and a changed assignment. Check sign-out, loss of connection, completion, restart and fresh approval. For each delivery, compare the approved role text with the actual inbox. Count restricted requests separately from messages. The [isolated rehearsal](evaluation/lan-rehearsal.md) cannot substitute for an approved test on the intended laptops and network.

**Discussion and reporting.** Include a case where a decision names the person responsible but asks if approval was given. Check that a question is not treated as refusal or proof. Compare the two report scopes on the same saved record, including a [planned review](evaluation/report-review-times.md) after the last update. Test both empty and populated open points. Count quotations separately from the relevance or accuracy of a proposal.

## Operational skeleton checks

Verify [the operational sample](operational-handoff.md) loads through the real API, including errors and refresh. Refuse cross-track requests, mismatched bindings and any start, release or technical outcome write from the operational identity. Show no playable controls. This verifies the boundary, not operational delivery.

## Evidence

Record the revision, environment, inputs, commands, data and model versions where applicable, results, disagreements and limits. Keep access material, private exercise archives and raw reviewer returns outside Git. Never treat a past trial as authority for another live request. Check the endpoint, data, account, request limit and operator permission separately.

For targeted regression work, the [generation](../scripts/check-generation-mutations.ts) and [report](../scripts/check-aar-mutations.ts) checks deliberately remove safeguards in isolated copies. Require a passing original and an assertion failure for the altered behaviour, not a compile failure. See the [detailed historical cases](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/QUALITY.md) for the original thresholds, experiments and deferred proposals. They are not additional baseline gates.
