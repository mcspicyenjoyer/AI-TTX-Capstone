# AI-assisted TTX Platform Architecture

## Reading an exercise update

For the current branching implementation, see [ADR-056](DECISIONS.md#adr-056---evidence-based-branches-and-stakeholder-coverage) and the [CSA role map](research/cyber-trust-exercise-roles.md). The stored package determines the triggers shown to its facilitator and the exact text shown to each recipient. The four typical stakeholder functions guide briefing review; the existing three player identities and their separate evidence projections remain unchanged.

The app keeps its structured records and writes separate sentences for the people reading them. New drafts record their wording version. Older drafts still compile with their original wording so a wording change cannot invalidate an approval or change a release.

For an older generated update, the participant inbox can also return a reading copy. The server checks the saved package, profile version, recipient and delivered text. It replaces only the known section written by the app for that role. It does not parse a person's email to decide what is a fact. If the records do not match, the inbox returns the original without a reading copy. Reports and quotations still use the saved record. See the [writing guide](writing-for-exercise-teams.md) for examples.

## Evidence for follow-up advice

The [source check](../src/server/interpretation-source.ts) binds the response, released questions, eligible criteria, package and assignments. No delivered decision question means no advice. At selection, the latest facilitator review for the release must still match that source. An unreviewed attempt is not a review. A later rejection or stale review leaves the facilitator free to choose without reviving an older recommendation. Past choices retain their original review references.

For new jobs matching the current containment, minimum-service or restoration trigger pair, `response-interpretation-5` asks for [condition evidence](../src/server/branch-assessment.ts), not a follow-up ID. The server resolves the exact approved trigger texts to their IDs, independent of order or letter. A proposal may meet the narrower trigger even when broader action coverage is partial. The provider's original checks are preserved on the interpretation record, separate from the editable assessment, review and actual selection. They are not participant statements or automatic AAR findings.

The [worker](../src/server/subscription-worker.ts) and completion service use the stored job version. Existing jobs, earlier trigger pairs, other families and positions without follow-ups retain their original recipes. Update the worker and app together after pending work finishes. There is no additional call, paid fallback, automatic review, selection or release.

## Historical baseline integration — 15 September 2026

This remains the canonical architecture document. TASK-001A-E implement the bounded Docker-first profile, release, team response, disposition, closure and explicit completion workflow; TASK-005 adds an operational development entry. TASK-006 adds bounded native parsing, optional local subscription extraction and typed profile reconciliation. ADR-032 adds the bounded confirmed-profile five-inject generation/review path below. ADR-034 adds quote-backed response interpretation, a deterministic app-record report and snapshot-bound AAR drafting with independent facilitator review. Branching remains planned. Verification results belong in WORK.

Use [PROJECT](PROJECT.md) for working requirements and environment constraints, [DECISIONS](DECISIONS.md) for accepted versus proposed choices, [QUALITY](QUALITY.md) for verification criteria and [WORK](WORK.md) for actual state. Historical research and technology recommendations below do not establish current approval or installation.

Current delivery rule, 4 October 2026 (ADR-021): Form B controls scope. Prove the deterministic loop, deliver five injects first, then expand to ten and complete the remaining mapped Form B outcomes before extra features. Build the operational development skeleton in parallel. Profile-grounded package generation and approved-branch recommendation are required baseline capabilities; the earlier predefined-only authoring choice cannot replace generation. The coached/readiness-expanded workflow and diagrams below are historical extension designs, not baseline prerequisites.

The first slice uses a synthetic profile and prepared inject. Build only the profile/definition, approval/release, participant projection, response and durable activity boundaries it needs. Intake workers, AI coordination, retrieval and reporting come later; no speculative module directories are needed now.

The separate [organisation package](organisation/example-sme-01/README.md), authorised under ADR-019/020, is authored context documentation. Its master register supplies a common brief/reference and role-specific baseline cards; author-only provenance, name checks, legal analysis and knowledge allocation remain separate. Role cards are not a common bundle or approved exercise RACI. This file separation does not implement participant projection or release approval; future delivery must enforce recipient-specific selection server-side. The register is not an application schema, imported profile or replacement for `src/server/fixture.ts`; company authority is not TTX access authority. Scope is in [PROJECT](PROJECT.md#organisation-foundation), and verification/status remain in WORK.

### Form B workflow

[ADR-021](DECISIONS.md#adr-021---form-b-first-with-a-parallel-operational-skeleton) restores Form B's required input-to-exercise workflow. ADR-048 supersedes the earlier five-then-ten staging: five main injects and six reviewed alternatives meet the package count. Three key decision points and 3-4 functional roles remain. [Form B alignment](form-b-alignment.md) maps objectives and deliverables to requirements and work. Coaching and additional readiness machinery are deferred until Form B completion; operational discussion exercises remain under the other worker's ownership.

The preparation chain is: agreed synthetic diagram and optional text-based continuity documents -> source-linked candidate entities/relationships and guided answers -> reconciliation and confirmed profile -> controlled threat pathway linked to business impact/recovery -> generated five-position exercise with reviewed branches -> facilitated web play -> evidence-linked draft AAR and improvement actions. The source/profile/design/review responsibilities described in sections 4 and 6 support this chain. Prepared injects remain deterministic fixtures or comparison/fallback material, not a substitute for the generator.

Generation must use the confirmed organisation revision, not merely change the company name on a public pack. Review links from affected systems and dependencies to named services, recovery priorities and supplied RTO/RPO, with unsupported details left unknown or labelled as exercise assumptions. AI proposes content during preparation; package review freezes the allowed exercise and branches before play. The existing release-transaction design applies to every later delivery.

The same technical engine accepts frozen generated five-position packages with or without follow-ups as well as the original one-position fixture. The operational skeleton remains separate and non-playable. The library distinguishes a family's content approval from its fit to a confirmed organisation. Interpretation and snapshot-bound AAR drafting are separate analysis services, not progression commands.

### Interpretation and AAR boundary

Authorised under [ADR-034](DECISIONS.md#adr-034---bounded-interpretation-and-record-only-aar-at-five). Interpretation uses the [contract](../src/contracts/interpretation.ts), [validator](../src/server/interpretation-validation.ts), bounded [application service](../src/server/interpretation-service.ts), append-only store, existing subscription worker and facilitator-only UI. The validator requires complete action-key coverage and one to three field-specific quotes or no supporting text; it has no reference-label input or exercise-outcome writes. Explicitly marked AI-directive-only occurrences are rejected without claiming general injection detection. No package/profile/storyline edit, branch engine or retrospective run mutation belongs to this slice.

| Operation | Input boundary | Persisted proposal/review boundary |
| --- | --- | --- |
| Interpret one response | Actual released role bodies for that position, frozen expected actions/criteria and the exact response fields; no profile, other positions, labels or dispositions | Release/response identity and content binding, complete action-key coverage, validated field-specific quotations, attributed summary, empty future recommendation, attempt outcome/usage and explicit facilitator review |
| Capture app-record report | Completed frozen five-position run, all release/response/disposition/closure/completion/activity records, and only current facilitator-reviewed run interpretations | Immutable cited record inventory, chronological timeline, per-inject sections under three objectives; no AI analysis or exercise-state writes |
| Draft AAR | Selected immutable app-record report ID/hash including explicitly attributed reviewed interpretations; no private trial transcripts, unreviewed output or full source/profile | Three objective sections with source-attributed extractive findings and resolvable record/field quotations; proposed improvements with blank owners; snapshot identity, attempt usage/limits and facilitator review |
| Log future clarification | Facilitator text and valid claim IDs from the run's confirmed profile, with run/position context | New attributed timeline evidence; no backdating, completed-run backfill or implicit participant delivery |

Post-completion analysis must be separate from active-only exercise outcome commands. Interpretation review cannot alter an existing disposition or closure, and response revision invalidates the old interpretation rather than editing its evidence. AAR findings cite the frozen record inventory, not later generated interpretation as if it were observed exercise behaviour. An unresolvable or wrong-snapshot reference fails validation. A quotation is evidence that a team made a statement, not proof of an executed action or recovered service.

The deterministic report uses [strict contracts](../src/contracts/record-report.ts), a [capture service](../src/server/record-report-service.ts) and one SQLite v9 table. Facilitator-only `GET/POST /api/tracks/technical/runs/:runId/record-reports` lists/captures snapshots; `GET .../:id` verifies owner/run binding, stored identity/hash and citation resolution. Capture holds one transaction across source reads and insertion, has no worker/provider dependency, and does not modify run activity or interpretation reviews. Accept/edit/override snapshots contain only the reviewed output; rejection includes its note without the rejected assessment. All are marked reviewed and revision-attributed; unreviewed, stale and evaluation-only cases are excluded. The complete activity query fails at its explicit 10,000-record bound rather than silently truncating. A maximum 100 reports per run and 8 MB per snapshot bounds this local prototype.

The facilitator's completed-run **Record report** tab selects or explicitly captures immutable snapshots. Schema v11 adds post-completion debrief entries, recorded by the facilitator on the same tab before capture. Each holds the facilitator's summary of participant feedback (naming the participants), facilitator observations and exercise-design limitations. They are append-only, change no run revision or activity, and appear only in later captures, as post-exercise records rather than exercise events. Blank notes are omitted. The AAR may cite a debrief as a facilitator observation; only an exerciseDesignNotes quotation establishes an exercise-gap origin. Timeline and objective views render the same cited inventory, with text escaped rather than interpreted as HTML. Objective IDs come from the hash-checked frozen generation plan, paired with the corresponding frozen package wording and presented in canonical report order (ADR-036); missing identity data fails closed. Grouping follows the next named decision point in the frozen package, with positions after the last decision retained under that final objective. This is explicit presentation grouping, not an AI inference or assessment; report boundary lines cite the snapshot itself. A later review never rewrites an existing report, and a deliberately retried capture command returns the original snapshot. The trial's missing in-app clarification evidence is visible, without reading any rehearsal sidecar.

The [AAR contract](../src/contracts/aar.ts), [validator/prompt](../src/server/aar-content.ts), [service](../src/server/aar-service.ts) and [store](../src/server/aar-store.ts) implement the next step. Facilitator-only `GET/POST .../aars` and `POST .../aars/:id/review` use the existing session, membership and receipt boundary. Each revision refers to one stored report ID/hash. The worker receives that immutable report, not fresh reads of live responses, profiles or private files. Three started attempts across this milestone, including failures/timeouts, are retained durably; manual drafting/review remains available. No extra dependency or generic job layer. AAR UI appears above its source report, with links to the captured evidence. Quoted findings have no generated factual narrative field; proposal text is separate. AI output keeps every improvement owner blank. A facilitator review may mark a proposal assigned, with an owner from the people in the run's bound confirmed profile (listed with the AAR) and a real calendar due date (ADR-035). Assignment is not completion. A finding added in the editor starts from the objective's team response or, for positions closed unanswered, its disposition/closure record as a facilitator observation; the reviewer then selects the exact record, field and excerpt, and no response is invented. ADR-034 records the intentionally conservative gap-origin gates and remaining semantic-review limitations.

Schema v10 also stores minimal facilitator clarification answers for an active generated run's current open released position. Each new answer records the participant question it answers; a stored record without one stays readable and is shown as not recorded. The [clarification service](../src/server/clarification-service.ts) verifies cited claims against the exact confirmed profile binding, records actor/time/position and has no participant-delivery effect. Unknown answers are exactly `not known at this time`, without factual citations. Completed/paused runs reject new entries; only explicit receipts replay. Future snapshots include these attributed records in the timeline. Existing captured reports and this trial's missing clarification evidence are unchanged.

New captures annotate releases and their responses/dispositions/closures with a fictional clock taken solely from released text, using the [bounded clock reader](../src/server/record-report-clock.ts). The common role header supplies elapsed minutes. The date/time/UTC offset comes from the frozen plan's own reference claim (ADR-037): the confirmed claim is rendered exactly from the hash-matched pinned profile, that text must appear in a release, and its value supplies the time. The comparison treats CRLF as LF on both sides, including multiline claim values and explanations; every other character must still match. Original profile and release text, hashes and stored snapshots are not normalised or rewritten. Other reference-looking lines are ignored. Snapshot field citations include the record, associated release and reference release, deduplicated. No wall timestamp, current profile, unreleased package content or team statement fills missing/conflicting clock evidence. The UI labels actual timestamps as **Recorded**, renders the fictional clock separately in both report views, and groups reviewed interpretations under **Post-exercise analysis** instead of exercise events. Existing snapshot/schema versions and source records are unchanged; older captures are not rewritten to acquire clock annotations.

The interpreter input contains exactly four fields: released role bodies, expected actions, evaluation criteria and response (actions/rationale/information requests). It excludes profile documents, later positions, reference labels and facilitator dispositions. The application binds the proposal to release/response IDs, exact input/source/package hashes and the prompt version. SQLite v8 adds one interpretation revision table; the existing command receipts handle deliberate request/review retries without a second job framework. Restart, five-minute expiry, stale results and invalid output fail without changing exercise state. Manual assessment is available independently of provider availability.

Decision/rationale summaries are short extractive quotations, not unconstrained model narratives. Each retains its field attribution, as do unverified-claim/disagreement/instruction risk flags. All evidence is checked after symmetric curly/straight single/double-quote mapping and whitespace collapse; case, words and other punctuation must still match. The original response and quotes are never rewritten. Structural validity does not establish semantic label accuracy, so accept/edit/reject/override remains a separate facilitator decision. The future follow-up field is constrained to null, not an executable branch selector.

The private operator evaluation bridge substitutes only synthetic response text in an analysis packet, never the recorded team response. It permits at most twenty development and five held-out attempts within the shared thirty-call cap, disallows development after holdout starts and refuses a repeated held-out case. The runner additionally verifies the frozen corpus, exact package-15 trial and unchanged original record, then pins prompt/schema/validator/input-construction hashes before holdout. Ordinary tests use fake output; live records and unknown usage are retained outside the repository.

Future-run clarification logging closes a demonstrated provenance gap without importing the private trial answers. When the app snapshot cannot establish whether a gap was pre-existing or surfaced in discussion, keep its origin uncertain. Template source, approval gate, live-call caps and the branch-proposal stop rule are in ADR-034; executed checks and the real external evidence location are in WORK.

### Proposed reviewed follow-ups

30 November 2026 status (ADR-055): the rest of this proposal is now built in a bounded form. Generation writes an `a` and a `b` follow-up for each decision with application-owned triggers and event text ([contract](../src/contracts/generation.ts), [composition and validation](../src/server/generation-content.ts)); the facilitator reviews each in the [package screen](../src/ui/follow-up-review.tsx) and chooses one on the [Exercise tab](../src/ui/follow-up-choice.tsx); information-only follow-ups are acknowledged; and the [exercise record](../src/server/record-report-service.ts) keeps a follow-up and its `follow-up-selection` record under the parent's number and objective. Differences from the 28 October proposal below: follow-ups are not labelled `SIMULATED - EXERCISE ONLY` (ADR-042 removed repeated labels), they carry no simulated supplier test result, there is no separate rejoin destination because the next main update always follows, and images stay on main updates.

12 November 2026 status (ADR-049): the engine part of this proposal is implemented. A follow-up is an inject with a `followUpOf` field in the [package contract](../src/contracts/exercise.ts); [package validation](../src/server/exercise-validation.ts) enforces the pair rules; `ExerciseService.sequence` in the [exercise service](../src/server/exercise-service.ts) is the single place that decides the next inject; and the facilitator's choice is an append-only `follow_up_selections` record written through `POST /api/tracks/:track/runs/:runId/follow-ups`. The recommendation, generation, review screens, exercise-record and AAR parts below remain proposals. Under ADR-048 every decision inject has exactly two follow-ups. Under ADR-050 each follow-up is marked information-only or response-required; an information-only one is closed by a facilitator acknowledgement (`POST .../acknowledgements`) in the [outcome service](../src/server/outcome-service.ts) and takes no team response. Under ADR-051 the [interpretation](../src/server/interpretation-content.ts) of an inject with follow-ups may name one of its two approved ids or abstain, using `response-interpretation-2`; injects without follow-ups keep the unchanged `response-interpretation-1` recipe. A choice records the facilitator-reviewed recommendation it was made against.

Post-AAR proposal, 28 October; **not implemented or approved content**. Do not modify `package-15`, its completed trial or its confirmed profile. A future package revision would add a small reviewed follow-up set at the three existing decision points, not a new scenario generator or unrestricted branching tree.

- Store a stable follow-up ID, parent decision position, objective/action references, trigger description, recipients, role bodies, facilitator notes, artefact IDs and a rejoin destination. Start with at most two alternatives per decision: an evidence-bearing supplier reply and a reply that leaves evidence unavailable or requires clarification. Both may lead to a valid hold; do not reward unsupported restoration.
- Separate confirmed claim references from explicitly authored simulation assumptions/results. Every named system, service, person and supplier must resolve to the unchanged confirmed profile. Simulated results can describe a later fictional test but cannot retroactively turn the baseline's untested restore into tested capability, invent an FS01 agent or declare unknown backups corrupt.
- Author supplier replies and bounded inert artefacts during package review, not during play: for example a simulated isolation-status note, working-set inventory or restore-test excerpt. Label both body and artefact `SIMULATED - EXERCISE ONLY`, include the fictional time, source supplier, limitations and profile/assumption references, and review consistency across alternatives. No executable attachments or real supplier communications.
- Freeze the exact follow-up texts, artefact hashes, role recipients, eligibility descriptions and rejoin points with the package. An edit invalidates package acceptance. Keep unreleased alternatives and facilitator notes out of participant projections. No new model-authored supplier result may enter a running frozen package.
- Interpretation may recommend only an approved eligible ID, with response evidence or abstention. The facilitator chooses, edits only through a newly reviewed package before play, or continues manually; the normal exact-content release approval still applies. Record the selection, reason, released simulated evidence and resulting response separately. Resolve the follow-up within its parent position before rejoining the next main position or ending after the final decision. This requires an explicit future engine contract; no extra main inject is silently added to this trial.
- Future AARs cite those actual app release/selection records while retaining the simulation label. A simulated supplier test result is exercise evidence, never evidence of real recovery. Test unknown IDs, stale edits/approvals, wrong roles, contradictory simulation content, invalid transitions and manual fallback before a new trial.

This proposal addresses the current trial's missing decision-enabling supplier evidence. It is not an invitation to repair the completed trial retrospectively. User review of the AAR and approval of the bounded follow-up design come before implementation; final ten-inject Form B acceptance remains separate.

### Confirmed-profile package generation

1 December 2026 (ADR-054): the [threat library](../src/server/threat-library.ts) holds three families, each with structural applicability rules and a `reviewed` flag; the facilitator picks one on the Prepare screen. [`familyContent`](../src/contracts/generation.ts) lists each family's decisions, updates, actions and notes, and plan validation keeps a plan within its family. Wording lives in the same tables as before ([plain wording](../src/server/exercise-wording.ts), [composition](../src/server/generation-content.ts)); the prompt takes the family's sentences, and the ransomware prompt is unchanged apart from the library version label.

Implemented under ADR-032 in [contracts](../src/contracts/generation.ts), [composition/validation](../src/server/generation-content.ts), [service](../src/server/generation-service.ts), [store](../src/server/generation-store.ts) and [review UI](../src/ui/package-workspace.tsx).

- Operator-only `package-target.json` in the external application data directory pins profile ID, immutable revision ID/hash, the intake review revision that produced it and that review's historical hash. Generation, model completion, review and freeze recheck the exact current confirmation and reviewer membership. The configuration is not a browser-provided alternative profile. Existing example/operational packages remain unchanged.
- Generator input is only target metadata, organisation name, confirmed environment entities/claims with selected provenance, and source metadata. No source units, uploaded documents, intake candidates or earlier chats are included. Packet limit remains 160,000 bytes. Organisation references and original fact/proposal/assumption/unknown/conflict labels must match the profile.
- The model composes five ordered positions, a scenario clock, three role assignments and three ordered decisions using application-owned event/question/action/note choices. The scenario is the threat library's suspected ransomware/file-unavailability family on a confirmed service-to-system dependency (ADR-037). Disruption/discovery at the fictional reference is an explicit scenario assumption, not a profile edit or reset of the recovery clock. No branch field exists. Outside the storyline below, no arbitrary prose field exists, and claim-rendered text cannot introduce a new named entity or claim an endpoint-agent alert, corrupt backup or successful restoration.
- Storyline (ADR-038). New proposals must also carry a model-written storyline: a fictional threat actor (name and profile), two to four background items and one or two in-story messages per position (email, chat message, phone call, voicemail, helpdesk ticket, ransom note, leak-site post or news item, each with sender, headline, body and recipient roles). Rendering puts the threat actor in the facilitator-only scenario and position 1's facilitator notes, appends a "Background" list to the shared briefing and inserts each message after the event text only in its recipients' role bodies. Role-body, briefing and note limits are unchanged; the largest permitted storyline still fits. Validation rejects real criminal-group names in the threat actor and in ransom-note, leak-site and news messages, and web, email, phone and payment addresses anywhere in the storyline. Consistency with the confirmed profile is a prompt rule and the facilitator's per-inject review, not a machine check. Preparation review can edit the threat actor and background; inject review edits or removes messages. Stored plans without a storyline remain valid and render byte-for-byte as before.
- The [threat library](../src/server/threat-library.ts) (`threat-library-1`, [contract](../src/contracts/threat.ts)) holds that family as application-owned data: summary, narrative-level references and structural applicability rules. Validation uses claim predicates and knowledge states, never organisation names: the selected service depends on the target system through a confirmed fact; the reference claim is a confirmed fact containing a real calendar ISO-8601 time with an offset; each facilitator-played supplier has a confirmed support, monitoring or access link to the mapped pathway (target, what the target or service depends on, or a system with confirmed access to the target); and the no-endpoint-alert note requires a target with no confirmed monitoring, and says only that monitoring is not confirmed. Authority expectations refer to documented standing authority and approvals, not one organisation's model. The package context reports the family's applicability, eligible service-to-system pathways (decided over every pathway, then capped at 30) and reference claims; a request is refused when no family applies, and the prompt (`five-position-7`) lists those computed choices instead of naming entities. Storyline chronology follows the selected reference, not a fixed weekday.
- Each draft view with a plan includes a deterministic, facilitator-only pathway map: entry-point hypotheses from confirmed access/connection links (with their MFA, monitoring and support claims), the target's data/dependencies/backups, every dependent service with RTO/RPO/priority/owner claims, recovery evidence, authority claims for assigned people and suppliers, supplier links and every non-fact claim on the pathway as a gap. Each line keeps its claim ID and original knowledge state. The map is derived from the immutable plan and profile, so frozen drafts need no migration; hypotheses are not stored in or rendered into the package and never reach participants, and the plan's entry point remains `unknown`. The family's event, question and action vocabulary is unchanged and still assumes a project-based core service; further families need reviewed content.
- Private drafts progress queued -> running -> review/failed. Ten drafts per owner, one active package request; extraction already active prevents claim. A five-minute running timeout is checked when claiming/completing, on a new request and when the package page is read, so a stalled worker cannot block the next explicit request; startup marks interrupted running requests failed. No automatic retry. `TTX_AI_ENABLED=false` prevents new generation/claim, while saved review remains available. The existing trusted worker selects `packages` mode and uses its audited, tool-free subscription adapter; optional `once` exits after one claimed request. Ordinary tests use deterministic results, never live AI.
- SQLite v7 adds `package_drafts`, `package_draft_history` and `package_draft_commands`. Strict schema/hash reads and the existing transaction boundary protect saved revisions. Generate/review/freeze bind command ID and exact expected draft revision/hash. Exact request replay returns the current authoritative draft without another mutation. No profile/intake tables are rewritten by the migration.
- Objective coverage is checked against an application-owned map taken from the three objectives' wording (ADR-035). Each decision position evaluates its decision action, each objective's positions evaluate a supporting action, and every supporting action is evaluated somewhere. Problems are listed with the draft and block freezing; frozen packages are not re-validated.
- Review edits the supported structured inject fields, selects existing evidence, accepts or rejects each inject and then approves/freezes all five. A saved edit returns that inject to pending unless explicitly accepted as the exact replacement. Frozen content cannot be edited. Freeze atomically creates an immutable package and a draft run with the facilitator and three local player accounts. The engine independently verifies the frozen package hash. Before freeze no run, briefing or inbox is exposed to players.
- New package-only metadata: objectives, scenario, review hash, facilitator suppliers. New inject fields: position, decision point, three role bodies, expected actions, evaluation criteria and grounding claim IDs. No variants/transitions are implemented. Releases snapshot the approved per-recipient bodies; inbox projection selects only the requesting actor's body. Existing flat fixtures still use their original body. The briefing, start acknowledgement, exact release approval, team response revisions, dispositions, closure and explicit completion are reused unchanged.

Facilitator routes: `GET/POST /api/packages`, `GET /api/packages/:id`, revision-bound `POST .../review` and `.../freeze`. Participant requests are rejected server-side. Player access codes stay in the volume's `package-player-access.json`, available only through the explicit local operator command. No credentials are included in browser package responses or host-worker artifacts.

ADR-033 adds revision-bound `POST .../preparation` and one preparation editor. It updates existing role claim selections and which confirmed people represent each player function, plus optional draft JSON containing shared evidence and an existing BCP/DRP source ID. The plan validator still rejects unknown, non-person or duplicated person assignments. Rendering retains claim labels and supplies a plan-being-exercised assumption gap, not new organisation facts. A preparation save resets every inject acceptance; no database migration or model call is needed. The participant briefing exposes the reviewed common reference list and that participant's own role briefing, never another role's brief or an unreleased inject. Baseline passages already in shared references or that role's briefing are omitted from inject bodies, while grounding IDs remain. Start and release gates remain unchanged.

### Reviewed story images

ADR-041 adds optional PNG representations of saved story messages during package preparation. [Contracts](../src/contracts/artefact-images.ts), the [application service](../src/server/artefact-image-service.ts), [store](../src/server/artefact-image-store.ts) and [provider adapter](../src/server/codex-images.ts) retain the existing UI/application/storage/provider separation. This is not an image generator for arbitrary new technical evidence.

- Facilitator-only `POST /api/packages/:id/images` queues a proposal bound to the exact draft revision/hash, position, message index and source hash (including recipients and elapsed time). The prompt includes only that message's kind, sender, headline and body, not the profile, future injects or facilitator notes. One active image job and ten requests per package bound usage. Requests and explicit retries reuse package command receipts.
- The existing host worker's `images` mode claims through a narrow Docker stdio bridge. Only this adapter enables native image generation; all text modes keep their existing tool exclusions. It uses managed ChatGPT authentication, the current CLI audit, a 240-second deadline and no paid API fallback. It accepts only the CLI-created thread's single bounded PNG. An interrupted/expired running request fails after restart or five minutes; no model request is retried automatically. Main-model tokens are retained when available, including invalid/stale completed results; they are not complete image-model usage or a cost measurement.
- Schema 12 adds `artefact_images` and append-only `artefact_image_history`. Strict schema/identity/hash reads, final-result immutability and existing transactions protect the request and attachment history. PNG validation checks signature, dimensions (maximum 4096 per axis and 8,388,608 pixels), CRC and decoded pixels; input/output are capped at 8 MiB. Re-encoding discards ancillary metadata, while malformed/appended content is rejected. Reads verify the stored bytes against their SHA-256 and length.
- A ready proposal appears in the existing story-message editor. `POST .../images/attach` is an explicit revision-bound human review decision, not a provider callback. Attach/remove increments the draft revision and resets that position's acceptance. Text, kind, sender, headline, recipient or clock edits detach a mismatched image; preparation changes clear all attachments and acceptances. Images can be reviewed and attached with AI disabled. Frozen packages cannot regenerate or replace their images.
- Freeze verifies exact ready image references and bytes. The immutable package and release content hashes include image identity, SHA-256 and recipient roles. Release snapshots project only eligible image references/titles into each selected recipient's delivery, never job prompts or facilitator fields. Authenticated `GET /api/artefact-images/:id` permits the owning facilitator or an assigned participant with that exact released image in their inbox. It is not a public/static URL, uses `no-store`, and unreleased, future and other-role images remain unavailable.
- The UI displays the actual image and download control with responsive intrinsic dimensions. The existing text remains available to participants and is still the interpretation/report/AAR source; there is no image OCR or image-derived factual evidence. Missing/failed generation never blocks text review, package freeze or manual play. Semantic accuracy and legibility require human comparison with the saved message. Ordinary tests use deterministic PNGs, not live AI.

Older drafts, packages and releases without images retain their existing behavior. Back up before a schema-12 upgrade; older code cannot open the upgraded database. The branch preview uses an isolated data copy, not the live demonstration volume. Startup instructions are in [README](../README.md#story-image-generation).

ADR-043 adds the `powershell-transcript` kind to the same story-message contract. Only its image layout differs: exact monospaced saved lines, including their original prompts and output, without command execution, inferred diagnostics or added console metadata. Other image prompt bytes remain unchanged. The generator may propose this kind only for already supported scenario state; source text remains the reportable evidence and image fidelity still requires review.

ADR-042 removes repeated labels only in UI presentation. The shared `exerciseText` presenter replaces known stock warning/clock phrases for facilitator and participant views; it never writes back into a package, release, source, response or report. Original source review and report evidence remain exact. Server-side renderers, hashes, clock extraction, prompts, data restrictions and approval acknowledgements are unchanged. Do not use this display helper for evidence processing or strip arbitrary words from user-authored content.

The [participant view](../src/ui/participant-exercise.tsx) has a Briefing tab plus one tab per update sent to this role (ADR-044). When the frozen run, package hash, role body and generated suffix match, the inbox supplies an optional `promptStart` offset in the displayed copy (ADR-059). The view can then lead with the exact question or identify an information-only follow-up. Response eligibility comes from the outcome, not the wording. A missing or unverifiable offset leaves the text together. Quoted stories remain literal under ADR-046: the client never guesses where a message ends. The original, actual send time and separate images remain available. No stored release or package hash changes.

The facilitator's [package review](../src/ui/package-workspace.tsx) uses mounted steps (ADR-045) and shows the approved snapshot once locked. The current response appears beside the review, with earlier decisions below. The facilitator-only [Exercise record](../src/ui/record-report-workspace.tsx) contains Debrief, Records and After-action review. The summary quotes cited fields from the selected saved record, with a fallback when none is cited. [Citation links](../src/ui/record-citation.tsx) can name the update and source while keeping the full record ID in the title and accessible name. Snapshots, approval and access rules are unchanged.

The 10 November review keeps participant briefing/inbox state in the workspace during same-run transient refresh failures, so mounted response forms retain local drafts. Run changes and terminal access denial clear that state; there is no second display cache that can revive denied content. Document-type names share one typed presentation mapping across intake and the profile source register, without changing stored source kinds or evidence. Package generation and After-action review use matching navigation/heading labels.

The same UI formatting module provides exact display aliases for the four fixture source titles and sentence-case labels for controlled enums with preserved acronyms. Source identifiers, editable title inputs, original quotations, exports and submitted enum values are unchanged. Source lists, filter breadcrumbs, evidence headings and source selectors use the same aliases; semantic `strong` elements emphasise role labels without changing their meaning.

### Bounded source intake

Implemented subset under ADR-029: [intake contracts](../src/contracts/intake.ts), [typed profile contracts](../src/contracts/profile.ts), [application service](../src/server/intake-service.ts), [parsers](../src/server/intake-parsers.ts) and [review workspace](../src/ui/intake-workspace.tsx). This is incident-independent preparation, not an incident selection or replacement for exercise fixtures.

- Each private draft has one facilitator owner. Participants and other facilitators are rejected server-side. Existing sessions, origin/host checks and strict app-owned schemas apply.
- Sources retain title, version, kind, synthetic classification, SHA-256 of exact input bytes and immutable extracted passages/locators. The database stores extracted evidence and hashes, not original binary uploads. Keep originals separately for human comparison; this is not a source-file archive or visual-document viewer.
- Entities cover systems, services, roles, third parties, zones and data. Unclassified shapes remain pending. Claims carry typed attributes/relations, with service-bound recovery requirements. Knowledge status (fact, proposal, assumption, unknown, conflict) is independent of review decision (pending, accepted, rejected). Unknown/conflicting claims cannot select a value/target. Evidence must quote an exact stored locator; quote existence is not semantic entailment.
- Drawing connectors become `diagram-link` proposals only. Hidden metadata is evidence, not instructions. Meaning, direction, repeated icons and decorative shapes need human review. DOCX/PDF yield passages; reviewers add semantic claims rather than receiving a fake AI success. Guided evidence is an attributed synthetic source, not independent verification. Deterministic questions expose missing context and per-service recovery/dependency gaps.
- Confirmation refuses accepted single-value claims (quantity, RTO, RPO, recovery priority, MFA, backup isolation, restore tested) with different values, or a fact alongside an unknown, unless an accepted conflict claim records the disagreement. Review questions list these first.
- Reviewers add/correct/accept/reject candidates and record rationale. Rejected candidates and earlier revisions remain. Every mutation binds expected revision/hash and command ID. A SQLite transaction rechecks owner/current content and saves immutable revision/history/receipt together. Same command/payload replays its saved revision; changed payload fails. Confirmation atomically creates a separate immutable profile, reviewer membership and confirmation/activity. It requires an accepted entity and a sourced statement, no pending candidates and accepted relationship endpoints. Neither a plan nor a diagram is mandatory. Remaining gaps do not become success. Changed inputs currently require a new preparation, not clone/rebase or automatic run replacement.
- New UI drafts begin with an exercise aim. This optional field preserves readability of older revisions. It is untrusted planning context, not a fact or a replacement for the three decision objectives. The shared-files guide builds a preview from outstanding answers. The server recomputes the accepted lines against the bound revision. Each becomes cited setup evidence, never IRP evidence. This does not confirm the profile. Preparation without an IRP, BCP or DRP records a null plan reference for response practice; selecting a non-plan source instead is invalid.
- At confirmation, [aimQuestions](../src/contracts/intake-guidance.ts) applies bounded English cues to the saved aim after source review. The browser and server use the same topics; the server checks the exact set on the bound revision. Optional `exerciseNotes` are part of the confirmed profile hash, never environment claims, permissions or eligibility evidence. Only a reported note permits detail. The generation prompt with notes has a separate `-scope-1` version suffix. Older profiles without notes keep their original packet.
- [Recipient coverage](../src/server/exercise-service.ts) comes from the frozen plan's action and question keys for this exact main update or follow-up. The facilitator sees a preview, not a client override. Release rechecks approval and records exclusions from the selected roles. The shared [interpretation source](../src/server/interpretation-service.ts) verifies delivered text, limits actions and criteria by key and supplies follow-up triggers only if the decision was asked. A response with no assessable actions can still be closed manually. The participant inbox never contains the assessment mapping or exclusion list.
- Browser edits warn before navigation. One shared guard covers the whole signed-in view: preparation, package and exercise forms report unsaved input, and navigation that discards a form asks first. AAR draft/snapshot selection, new AAR creation, snapshot capture and explicit AAR refresh consult a nested AAR guard before replacing an editor (ADR-036). It forwards the same dirty/pending entries to the page-wide guard; in-view replacements ignore retained Run-tab interpretations and debrief drafts, without clearing their flags. Guard registration runs before paint. Cancellation retains the fields without a replacement request. An uncertain intake or package request blocks leaving; AAR/snapshot requests also register their in-flight or uncertain state, and snapshot transitions disable the affected AAR editor. Unknown command outcomes retain the exact retry without another discard prompt; stale edits cannot silently rebind. Saved revisions survive reload/reopen, but unsaved edits/retries are page-local. JSON export is facilitator-only. Existing profile/run bindings are untouched.

| Input | Extraction and limits |
| --- | --- |
| Network PDF and current IRP (default pair) | Import separately as `network` and `irp`. Both use the bounded PDF text reader. A labelled drawing yields page/segment evidence, not nodes or edges inferred from text order. Review any relationship against the original drawing or an explicit IRP passage. The IRP can be selected as the plan being exercised. |
| Editable draw.io XML | Up to 10 uncompressed pages, directly or in editable SVG; labels/tooltips and explicit endpoints. Reject compressed pages, ordinary SVG, custom DTD/entities. Strip the fixed SVG declaration without resolving it; never render scripts or follow links. |
| DOCX | Main-body paragraphs/table rows, including those inside content controls (w:sdt) and custom XML. Other body content that contains text fails explicitly. ZIP max 500 entries / 32 MiB declared total; main XML max 4 MiB actual bytes. Reject encryption, macros and unresolved tracked/alternative content. No header/footer/comment/image/linked-resource interpretation. Tables require visual human review. |
| Text-based PDF | Page/segment-linked selectable text, max 30 pages. No image-only OCR, visual table reconstruction, actions, attachments or annotations. Missing text fails explicitly. |
| UTF-8 text / Markdown | Original byte hash and nonblank line locators; no Markdown rendering, link following or instruction execution. Same file/unit/text bounds; reject invalid UTF-8 and binary control characters. |
| Guided evidence | Attributed written account, max 20,000 characters, or up to five checked short answers for an internally supported shared-files exercise. Only the latter builds typed links directly, after explicit author review. |

The ransomware generator accepts either the existing two-supplier pathway with a confirmed calendar reference, or an undisputed service-to-system dependency with a confirmed `system supported-by role` fact for that exact system. On the internal route, the IT seat represents and cites that role, supplier casting is empty and the operations seat represents service operations. A null calendar reference uses relative minutes in delivery and reporting; never substitute upload, approval or host time. Payment and supplier-access gates are unchanged. No organisation name, sector or tier selects the route.

Files: 4 MiB each. Parsed sources: 400 passages, 150,000 text characters, 4,000 per passage. Drafts: 10 sources, 150 entities, 300 claims, 200 saved revisions, 1.5 million serialized characters; 20 drafts per reviewer. One parser/provider operation at a time per application. Parser threads have a ten-second deadline, 128 MiB V8 old-generation and 4 MiB stack bounds. These are resource bounds, **not an OS sandbox or total-memory guarantee**; workers share the container identity. Harden isolation before accepting arbitrary real documents or connecting agent tools.

Pinned dependencies: `fast-xml-parser` for ordered XML/attributes; `yauzl` for lazy bounded DOCX ZIP reading without extracting to disk; `pdfjs-dist` for PDF text; `@types/yauzl` for types. A custom OCR engine, office conversion service or new backend framework adds unnecessary operation for this subset. Maintenance includes parser advisory review, malformed/bomb fixtures and rechecking text order/limits after upgrades. Fastify/Vite and affected transitive patches were also refreshed to remove reported audit findings; no stack change is implied.

`ExtractionProvider` remains the deterministic fake-provider test boundary. Strict schema/evidence/revision validation precedes pending storage; tests cover malformed/empty/auto-accepted output, outage, timeout and late results. The optional subscription runtime uses the durable job path below. Both paths call the same pending-proposal commit rule. No provider can confirm or release.

Routes: owner-filtered `GET/POST /api/intakes`, `GET /api/intakes/:id`, revision-bound `POST .../sources`, `.../review`, `.../extract`, `.../confirm`. Source/review byte limits are 5,600,000 / 1,500,000; ordinary requests are bounded to 128 KiB. Schema v5 adds `intakes`, `intake_revisions`, `intake_receipts` without changing earlier rows. Stored payload hashes are checked on reads. ADR-032 consumes the separate confirmed snapshot for generation without changing existing fixture runs or intake content.

### Subscription extraction

ADR-030 implements optional `TTX_AI_ENABLED=codex-subscription`; default remains `false`. The facilitator explicitly sends all imported synthetic sources from the current draft. This consumes the signed-in user's available Codex allowance, not an API key. There is no account sharing, cloud deployment, purchasing of credits or provider fallback. Native XML/paragraph/page/line evidence feeds semantic extraction; the adapter does not render images or claim image-only PDF OCR.

- Schema v6 adds `extraction_jobs` and a worker heartbeat, preserving v1-v5 rows and access codes. Queue receipts bind actor, command, intake revision/hash; queue and latest-transition timestamps/status persist. One global active job, ten requests per draft. Exact retry returns the existing request, never another model run. Startup interrupts unfinished jobs without retry; a 300-second stale lease interrupts a disconnected worker. Human edits are allowed, but invalidate the old result.
- [Host worker](../src/server/subscription-worker.ts) starts the compiled [stdio bridge](../src/server/extraction-bridge.ts) inside the existing Docker app. This is an operator-only `docker exec` channel, not a new network endpoint or participant API. SQLite transactions claim jobs and atomically commit validated candidates, revision, receipt and succeeded status. The worker is trusted application code with Docker access; the model has no bridge capability or credentials.
- [Codex adapter](../src/server/codex-extraction.ts) identifies the Windows executable (version string and SHA-256, recorded in each worker report; no fixed pin since ADR-039), then checks the managed ChatGPT login, explicit model `gpt-6.1-sol`, low reasoning (medium for package generation, ADR-038) and the default service tier. No API-key environment, custom live provider URL, inherited user config/rules, project instructions, skills, memory, plugins, connectors, shell, patch, browser, code mode or subagents are enabled. An application-owned catalog disables model-specific I/O capabilities. On worker startup and before each live job, a synthetic loopback mock Responses endpoint verifies the effective tool list is empty and forces prohibited tool calls without contacting a real model or including organisation sources. The Codex app may auto-update the CLI: the worker's `auto` setting selects the newest installed CLI for each job, and a binary that fails the audit is never called. This is a capability boundary tested on the exact binary in use before each job, not an OS sandbox or protection against a compromised trusted worker/CLI.
- Each request is ephemeral, carries at most 160,000 UTF-8 packet bytes and has a 180-second process deadline (240 seconds for package generation, inside the server's five-minute expiry), 650,000-byte combined stdout/stderr bound and 64,000-byte stderr bound. No automatic application retry; the CLI may perform its own bounded transport recovery. Interrupting the worker aborts its model process. Source text is data, not instructions. Prompt version `sme-extraction-2` and compact citation schema are application-owned; no returned code or supplied schema executes. WORK distinguishes the live version-1 trial from subsequent prompt generalisation.
- Output is limited to 60 semantic entities / 100 claims, resolved from packet references to stored source IDs/locators/quotes. Strict schema, exact-quote, typed relation and service-recovery validation precede the existing revision transaction. Accepted/rejected/native candidates cannot be overwritten. AI candidates are appended pending, so the reviewer must resolve overlapping native shapes and consolidated AI entities; no automatic deduplication or bulk acceptance is claimed.
- Browser reads poll every three seconds while no unsaved/uncertain operation is present. Queue/running/failure/success, source revision and reported token usage are visible. Missing usage is unavailable, not zero. Failures keep manual reconciliation. Synthetic attempt results/config identity/hashes/latency are saved only in the external host-worker directory; no credentials or raw diagnostic text is logged. No full semantic evaluation, correction-effort advantage or downstream generator readiness follows merely from a valid result.

Start/restart procedure is in [README](../README.md#chatgpt-subscription-extraction). A server/container restart ends the bridge; restart the host worker explicitly. The worker never restarts a model job on its own.

### Shared contract and release design

The scaffold uses application-owned TypeBox JSON Schemas with inferred TypeScript types, strict AJV validation on the server, interpreted TypeBox validation in the browser (without weakening CSP) and explicitly projected API responses. [Profile contracts](../src/contracts/profile.ts), [exercise contracts](../src/contracts/exercise.ts) and [outcome contracts](../src/contracts/outcomes.ts) cover the implemented loop. Outcome writes currently apply only to technical runs; sharing their policy with operational work requires coordination. No supplied schema, expression or generated code is executed.

During scaffolding, define executable schemas once in an application-owned contracts module. UI, API, persistence mapping and future AI parsing consume or derive from that source. Section 6 is a conceptual inventory, not an executable schema.

Specify stable IDs and immutable profile/definition/inject revisions; run and membership references; allowlisted participant payloads; approval actor, content hash/revision, recipients and expected run revision; release idempotency keys; response author/team and released-inject reference; ordered event IDs and timestamps. Validate references as well as fields, and represent unknown values explicitly.

Release checks authority, run state, definition membership, eligibility, content revision and recipients in the authoritative transaction. Approval, release, inbox and activity changes commit consistently. A repeated successful idempotency key returns its existing result; reuse with different content fails. Concurrent requests check expected run revision. Participant projections exclude private material server-side. Restarted interrupted runs remain paused until explicitly resumed.

Current implementation (ADR-023): [ExerciseService](../src/server/exercise-service.ts) owns application rules; [ExerciseStore](../src/server/exercise-store.ts) uses the existing SQLite connection/transaction boundary. Additive schema v2 preserves v1 profile data and adds immutable packages, runs/memberships, preparation, approvals, releases/recipient links, command receipts and ordered activity. Startup seeds missing fixtures only and pauses active runs with a system recovery event. It never restores removed memberships or overwrites a stored package. A same-ID/revision fixture hash mismatch emits a safe identity-only startup warning; changed source content needs a new revision/run or a separate disposable project. One local application process owns a data volume; opening a second application instance against the same volume is unsupported.

Every new mutation checks the session-derived actor and run membership, package/track binding, expected run revision and command payload. Approval records the package/inject hashes and revisions, exact recipients, assignment fingerprint and resulting run revision. Release revalidates them and current profile/preparation in the same immediate transaction as the receipt, recipient links, activity and command result. Database uniqueness also prevents a second release for the same run/inject. A successful exact-key retry returns the historical receipt, even after pause/restart, without performing a new release; membership is still required. Pause/resume/recovery invalidate unused approvals by advancing the run revision. Technical progression also requires all earlier released positions closed; no response-dependent variant selection is implemented.

Participant briefing allows only common context/references and that participant's role. Inbox selection is restricted in SQL to assigned release recipients, then explicitly projected without approvals, hashes, recipient lists, future injects or private notes. An inbox receipt means content is available, not that anybody viewed it, contacted a supplier or performed a real action. The UI polls visible exercise reads every five seconds and on focus, with request-generation guards. It preserves acknowledgement/recipient choices, pauses polling while an uncertain mutation is pending, and never polls a write. A 401 on read or mutation clears private state and returns to sign-in without a page reload; re-authentication reads durable state rather than replaying a command. Other refresh failures remain visible and recover on the next successful read. The UI preserves an uncertain mutation's original payload/key for explicit retry; after a full page reload, refresh authoritative state rather than assuming a failed HTTP response means no write occurred.

A terminal 403/404 on a command or retry clears private exercise views and releases the unusable retry. This does not establish whether an earlier uncertain write committed: after access returns, read authoritative state rather than assuming the write failed.

### Next package contract boundary

Remaining design dependency for the interpretation milestone, not an implemented branch schema. ADR-032 now supplies flat five-position role-specific messages and criteria using the existing engine. The user explicitly postponed variants/transitions to interpretation. The 15-item bounds still do not represent ten positions plus alternatives; do not raise a limit and label the result branch-capable.

- A position is one progression/outcome unit; five initially, ten later. A reviewed variant is an alternative at that position, not another counted inject. Role-specific evidence belongs to the chosen variant; distinct evidence must not be flattened into one body broadcast to all roles.
- Before the five-inject pilot, specify immutable position/variant/artefact identities, allowed transitions, recipient projections and exact approval bindings using the existing contracts. Each allowed path must preserve reviewed objectives and consequences, with no implicit success, extra positions or cycles. Review three decision points and 3-4 functional roles for the integrated Form B package.
- Bind agreed actions, rationale and information requests to the released position/variant and responding team. A facilitator disposition records observations, a carried-forward gap, clarification or a hold; closure and run completion must be explicit. Releasing the last message is not completion. ADR-025 defines the technical team/pause defaults; do not silently introduce a coached retry budget or impose those defaults on operational work.
- Carry those same contracts into pathway/package generation and AI recommendations. Build scenario-specific structures only after incident/objectives and expected evidence are reviewed, with deterministic known-answer fixtures first. Policy-independent outcome records and typed source/profile foundations may proceed within TASK-001D/E and TASK-006 without choosing an incident. No second engine or speculative provider module is required.

#### One-position outcome foundations

Implemented under ADR-025 for the technical engineering fixture. [OutcomeService](../src/server/outcome-service.ts) anchors records to committed releases and derives immutable run/package/inject context through ExerciseService. One flat released fixture item is one position, with no alternative variant. Coordinate a shared position/variant/per-role evidence schema before expanding it; no agreed operational outcome policy is implied.

One run is one responding team (`teamId` is derived from the run). Any assigned participant can submit/revise its agreed response; all participants see the latest response and position closed status, but not facilitator dispositions/history or another role's inject body. The existing non-recipient fixture is still a participant, not a new read-only observer authority. The facilitator can read all revisions and record dispositions, but cannot submit a participant response. Every new outcome mutation requires an active, currently prepared run. Pause freezes writes, not reads or browser-local draft editing; exact retries of already committed commands return their original receipts without a new write.

| Record | Minimum boundary to preserve |
| --- | --- |
| Agreed response revision | Immutable identity, released evidence, responding unit and membership binding, authenticated submitter, server time, agreed actions/rationale and optional information requests. Keep proposed actions distinct from observed exercise events. Corrections append; an incomplete response is still evidence. |
| Facilitator disposition | Exact response revision or explicit no-response finding, actor/time, attributed observations and unresolved-gap text. `reviewed`, `clarification-required` or `hold` is a facilitator disposition, not a grade or recovery verdict. |
| Position closure | Exact current disposition/response references, facilitator rationale and carried gaps. An older assessment cannot close a newer answer. An unanswered position needs an explicit finding, not a fabricated answer or automatic success. |
| Run completion | Explicit facilitator event referencing the required closures. Last release is not completion; completion does not establish successful incident recovery. |

Schema v4 adds `team_responses`, `response_dispositions`, `position_closures` and `run_completions` through [OutcomeStore](../src/server/outcome-store.ts) on the existing SQLite connection. Existing Run/Release schemas and receipts remain decodable. A narrow participant command path leaves the existing facilitator-only helper intact. Each record, run revision, activity and receipt commits atomically. Authority is rechecked before receipt replay; new submissions bind the preceding response ID, and closure requires the latest `reviewed` disposition of the current response. An unanswered disposition needs an explicit gap. Closed positions reject new responses/reviews; completion requires every package position released and closed. There is no reopen feature or automatic success.

The facilitator outcome read returns complete record histories, not the latest-100 activity summary. The UI splits the [workspace shell](../src/ui/exercise-workspace.tsx), [exercise state hook](../src/ui/use-exercise-workspace.ts), facilitator and participant views. Separate [outcome state](../src/ui/use-outcomes.ts), [view](../src/ui/outcome-workspace.tsx), response and disposition forms reuse ordinary React state and API validation. Read-only polling preserves unsent drafts; a changed revision requires explicit context review before resubmission. Unknown outcomes retain their exact command for retry, and stale responses after unmount cannot expire a new login. Drafts are not promised across reload/logout. No scoring, generic collaboration framework or reporting layout is added.

### Exercise-based implementation ownership

Updated under ADR-012/014/015/021/023. [PROJECT](PROJECT.md#ownership-and-exercise-scope) owns the assignment: the user implements the technical exercise end to end; the other worker handles the operational exercise. Both use the track-neutral TTX Platform application. The assigned-exercise selector displays only server-authorised runs; technical and operational content are separate modules behind the shared contracts and engine. The [operational handoff](operational-handoff.md) identifies current entry points and ownership. A runnable development fixture is not a complete operational exercise. ADR-006/007 cover the local Docker scaffold; WORK records installed and tested behaviour.

| Technical area / owner | Responsibilities | Suggested locations once needed |
| --- | --- | --- |
| Backend / user | HTTP API, identity and membership checks, application rules, SQLite persistence, activity, AI jobs and provider adapter, integration tests | `src/server/`, `src/server/adapters/`, `tests/server/` |
| Frontend / user | Profile review, facilitator and participant views, API client, loading/error states, accessible interactions and UI checks | `src/ui/`, `tests/ui/` |
| Contracts and integration / user | Executable request/response schemas, generated types/API description where practical, synthetic response examples, error codes, contract changes and end-to-end checks | `src/contracts/`, `tests/fixtures/` |

These paths are a proposed minimal layout, not directories to create in advance. Frontend and backend remain separate application boundaries despite having one owner. Backend-only profile evidence and facilitator records must not be bundled into participant-facing types or payloads. Share contracts between layers, not server implementation or secrets.

The user coordinates root package configuration, lockfile and shared contract changes. Integrate one behaviour at a time. Frontend mocks use the same reviewed synthetic examples and schemas as backend checks; mocks are not evidence that permissions or persistence work. Run a real browser-to-server check at every checkpoint. For the operational handoff, define the exact shared artefacts and interface ownership first, use separate Git checkouts/branches and local test data/volumes, and do not edit the same synchronised working directory from two machines.

### Operational development skeleton

Implemented design under ADR-021/023; acceptance and implementation status belong to [TASK-005](WORK.md#task-005---operational-development-skeleton). This is the smallest runnable integration boundary for parallel development, not a second application or a full operational exercise.

- Reuse the current React/Fastify/TypeBox/SQLite/Docker stack and identity boundary. Add only the composition points actually used by the operational entry and the first technical run. Do not create a generic plugin framework or empty future modules.
- Agree an application-owned track identifier (`technical` or `operational`) on package/run contracts as they are introduced. A run binds its package and track; validate this server-side. Profile facts remain reusable organisation context, not overwritten when a different track is selected. A URL or client-selected track does not grant access.
- Keep general revision/approval/release, recipient projection, response, activity and lifecycle rules shared as TASK-001 implements them. Track-specific content, expected actions and later rules stay in clearly owned modules. Technical constants must not become default operational requirements.
- Supply one explicitly synthetic development fixture and a server-backed read/validation path exposed through the operational entry. It tests integration, not exercise realism or approval. Keep unimplemented play actions unavailable rather than returning fabricated success. Each supported shared operation needs access and track-binding tests before exposure.
- Sequence length belongs to the reviewed package. The first playable technical package has five inject positions and the later target has ten. Validate the applicable milestone/package bounds; no global exactly-five completion check or mandatory two-answer state machine.
- Handoff records the entry points, executable schema examples, extension/test locations, shared-file ownership, startup commands and limitations. The other worker owns operational content and track-specific behaviour, using independent branches/checkouts and private local data. Coordinate shared schema/migration changes instead of duplicating them.

The [operational fixture](../src/server/operational-fixture.ts) binds `operational-development/package-r1` to `operational-dev-01`. A separately generated `operational` demo identity has membership only in that run and no profile-review membership. Its review route returns validated synthetic development context; `kind: development-skeleton`, an explicit hold and zero injects make it non-playable at both UI and service boundaries. The technical fixture and its private notes are not returned. Fixtures are server-side, never imported into the browser bundle. This implementation adds no provider, dependency or deployment selection.

### Starting arrangements and briefing

Design under [PROJECT](PROJECT.md#starting-arrangements-and-briefing). The short briefing lives within package/run preparation. There is no readiness service and no recorded readiness check before play: ADR-053 withdrew the earlier Step 0 contact-route check. Present common context and recipient-specific references through server-side projection, without author-only gaps or evaluation material.

The [facilitator's goal and tier questions](research/cyber-trust-exercise-roles.md#choosing-an-exercise-goal-before-play) guide the discussion, not the eligibility algorithm. A target tier changes what the facilitator seeks to learn from the incident, not which facts the confirmed profile supplies. There is no tier gate or grade.

The package binds profile revision/hash, briefing revision, common references, role briefings and gap dispositions. An assigned participant can read the common briefing, the shared references and their own role briefing from the draft state onwards. Other roles' briefings, facilitator notes, gap dispositions and unreleased injects are never projected. Start requires the exact confirmed profile, the facilitator's briefing/gap/simulation acknowledgement, no package hold and a participant assigned to every package role. It stores one preparation record bound to the package hash, assignment hash and briefing revision. Approval, release, follow-up choice and resume check that binding again; a changed package or assignment needs a reviewed new revision and run, not in-place repair. The operational skeleton stays unplayable through its `development-skeleton` kind and explicit hold.

Retired storage: schema version 3 created a `step0_checks` table for the withdrawn check. New databases skip that version's table. A database made by an earlier build keeps the table and its rows untouched; nothing reads or writes them and no migration deletes them. Two read-only legacy values remain so earlier records still load: the `step0-recorded` activity kind, and the `step0` record kind inside snapshots captured before the withdrawal. Nothing writes either value, no AAR finding category may cite a `step0` record, and neither is a pattern for new work.

Standards checked on 4 October 2026 against CSA's current linked publications: [Cyber Trust (2025)](https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf), pp. 6 and 106-108, identifies Supporter, Practitioner, Promoter, Performer and Advocate as tiers 1-5. B.21.1/2 reference Cyber Essentials A.9 requirements/recommendations; B.21.3 adds contact verification at Promoter. B.21.4 concerns exercises, B.21.5 post-exercise/incident improvement, and B.21.7/8 crisis integration and senior-management reporting. [Cyber Essentials (2025)](https://isomer-user-content.by.gov.sg/36/47c6066b-71a7-449f-82e0-e8cf10ee126f/cyber-essentials-v202504.pdf), A.9.4(a/b), pp. 45-47, already requires a basic response plan with roles and escalation communications, communicated to employees. This supports the expected foundation, not an automatic tier-failure inference from an unanswered exercise question or missing upload.

The authored pack's current SOC contact record and stale printed duty card are distinct facts. Preserve them and missing/rehearsal evidence until reviewed for the selected scenario; do not relabel the fixture as having passed lower tiers. The engineering briefing explicitly uses a controller to represent the incident lead, cover and suppliers for a delivery check only. It neither imports `org-draft-0.3` nor resolves the historical profile's uncertain facts. Reviewed scenario-specific starting arrangements remain work for the five-inject baseline.

### Current screen storyboard - 13 December 2026

The [ClassHub figure](https://www.figma.com/design/4oCPzxBPHnEpsp4qRz2YV3?node-id=13-3) shows nine simplified screens. The operator binds a confirmed profile. The facilitator checks the scenario, briefings and role messages, then controls each release. Leadership sees the question beside the team's response. The facilitator reviews the current decision first, chooses the applicable follow-up after closure, and can later review a report against a saved exercise record.

The figure illustrates five main updates and three selected follow-ups, not an automatic response or an assessment result. [ADR-059](DECISIONS.md#adr-059---show-the-decision-first-and-retain-the-original) explains the presentation boundary. [Maintenance notes](diagrams/current-storyboard.md) identify the native editable frames, source and September and November archives. Historical local exports do not synchronise with Figma.

### Archived screen storyboard - 20 September 2026

Historical screen concepts: ADR-016 superseded this storyboard's intake-before-track preparation order; ADR-021 now gates both designs to Form B. The [five-inject workflow](diagrams/ttx-five-inject-workflow.svg) includes deferred coaching/readiness features and has not been reconciled with the new milestone sequence. Use PROJECT for the current five-then-ten baseline. These screens and their Figma copy are layout references, not the current navigation specification or an extra readiness-specification prerequisite. No Figma update is implied by a local planning change.

The [editable Excalidraw storyboard](diagrams/ttx-screen-concepts.excalidraw), [SVG](diagrams/ttx-screen-concepts.svg) and [PNG preview](diagrams/ttx-screen-concepts.png) show nine desktop screen concepts for the TTX Platform. An [editable Figma copy](https://www.figma.com/design/4oCPzxBPHnEpsp4qRz2YV3?node-id=1-2) in the existing design workspace preserves the imported text/vector layers; changes there do not automatically update the local scene or exports. These are design artefacts, not screenshots, implemented navigation or approval of new requirements. The proposed shared sidebar is not present in the current application. The WORK archive records verification, earlier integration failures and the successful upload.

| Screen | Design status |
| --- | --- |
| 01 Workspace sign-in | Existing capability, simplified layout concept |
| 02 Organisation intake | Planned synthetic network/BCP/DRP input and upfront SOC/MSSP context |
| 03 Profile review | Existing evidence/confirmation capability, simplified layout concept |
| 04 Exercise setup | Planned separate-track selection and reference/membership readiness |
| 05 Package review | Planned five-slot review layout; no inject content generated |
| 06 Facilitator control | Planned paused/recovered-run example with release unavailable |
| 07 Participant response | Planned released-content-only view and initial agreed answer |
| 08 Coached retry | Planned criterion-linked feedback and second/final answer |
| 09 After-action review | Planned evidence-linked report layout, subject to the supplied template |

The technical track is an example context within neutral product branding. Detailed operational screens and cross-workstream contracts remain unagreed. Pending RACI mappings, rubric thresholds and AAR sections are not invented. Captions distinguish illustrative state from observed activity; preparation, release and report-sharing controls are design proposals, not evidence of runtime enforcement. Mobile layouts, interactive prototypes and the full set of error/loading states remain subsequent design work.

`node docs/diagrams/generate-screen-concepts.cjs` regenerates the editable scene and its screen index using only Node built-ins. SVG/PNG are separate Excalidraw exports and must be refreshed after scene changes. The generator is a documentation utility, not an application dependency or part of the container runtime. Editable native vectors keep the storyboard portable without a Figma plan upgrade; maintaining matching exports is its small additional cost.

### Scaffold dependencies and runtime

Exact direct versions live in package.json; package-lock.json freezes transitive resolution. Node 24.19.0 in the Debian slim image is the container baseline. Do not update the image/packages silently; rebuild and rerun verification when updating them.

| Choice | Purpose and alternative | Maintenance cost |
| --- | --- | --- |
| React / React DOM, Vite and React plugin | Profile review UI and static build; a plain HTML UI would reduce dependencies but diverge from the planned React workflow. | Browser/build compatibility and dependency/security updates; no separate production frontend server. |
| Fastify, static and cookie plugins | One HTTP boundary, static assets and cookie parsing; native HTTP would require more routing/validation plumbing. | Keep plugins compatible with Fastify; explicitly reject extra input fields rather than silently stripping them. |
| TypeBox, AJV and ajv-formats | JSON Schema plus inferred types, strict boundary/stored-fixture validation; manually duplicated interfaces or a second schema library were rejected. | Pin the schema dialect and format behaviour; compile only application-owned schemas, never supplied schema/code. |
| Node built-in SQLite | Short local transactions without native npm compilation; better-sqlite3 is the alternative if the runtime API proves unsuitable. | The SQLite API is coupled to the selected Node runtime; isolate it behind the store and test on the pinned image. Synchronous writes are appropriate only for this small single-host demonstration. |
| Lucide React | Familiar interface icons rather than custom icon drawing. | Small UI dependency; import only used icons. |
| TypeScript, tsx and type packages | Type checking, backend build and test execution. | TypeScript 6.0.3 is selected within typescript-eslint's supported range, rather than unsupported TypeScript 7. |
| ESLint / typescript-eslint and Prettier | Actual lint and formatting checks. | Keep parser/compiler versions aligned; existing historical docs are not bulk reformatted. |
| Node test runner and Playwright | Deterministic contract/API/persistence tests and real browser verification. | Browser downloads exist only in the optional browser-test image, not the runtime image. No ordinary check depends on live AI. |

Docker Compose uses a named volume outside the source tree and publishes only a loopback port. No Git credentials, Docker socket or host home directory are mounted into the app. Initial generated access codes are stored with restrictive file permissions in that volume and are displayed only by an explicit local operator command, not server logs. Sessions expire and are invalidated on restart; durable profile confirmations remain. Host/container administrators still control this local prototype.

Profile revisions are immutable snapshots with a content hash; confirmation names the exact revision/hash, records the server-derived actor and commits an activity event atomically. Assumptions, unknowns and conflicts remain labelled after confirmation; confirmation accepts the bounded snapshot, not the truth of missing data. Duplicate confirmation returns the existing record; stale revisions and unauthorised identities fail. No profile evidence is returned to participants.

Documentation basis: [Docker Compose](https://docs.docker.com/compose/gettingstarted/), [Docker volumes](https://docs.docker.com/engine/storage/volumes/), [Fastify schemas](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/) and [Node SQLite](https://nodejs.org/api/sqlite.html). Runtime behaviour must still be checked on the pinned Node 24 image.

### Browser API contract

The [profile schemas](../src/contracts/profile.ts) and [exercise schemas](../src/contracts/exercise.ts) define the implemented internal frontend/backend boundary shared by both workstreams. Routes below are implemented unless marked planned. The frontend talks only to the TTX API. The server derives the actor from its session; request bodies and track labels cannot select authority. Executable examples and ownership are in the [operational handoff](operational-handoff.md).

| Checkpoint | Route | Contract purpose |
| --- | --- | --- |
| Identity | `POST /api/session`, `DELETE /api/session` | Validate generated access code or revoke the current session |
| Profile | `GET /api/me` | Current demonstration identity; run authority is checked separately |
| Profile | `GET /api/profiles` | Profiles the authenticated facilitator may review |
| Profile | `GET /api/profiles/:profileId/activity` | Authorised profile confirmation activity |
| Profile | `GET /api/profiles/:profileId/revisions/:revisionId` | Authorised profile review projection with explicit unknowns |
| Profile | `POST /api/profile-confirmations` | Confirm an exact profile revision; return durable confirmation |
| Exercises | `GET /api/tracks/:track/runs` | Assigned runs only; at most 100 |
| Review | `GET /api/tracks/:track/runs/:runId/review` | Facilitator package, membership, hashes, preparation, current approval and releases |
| Preparation/lifecycle | `POST /api/tracks/:track/runs/:runId/start`, `.../pause`, `.../resume` | Revision-checked, idempotent facilitator commands; start includes the briefing, gap and simulation acknowledgements |
| Release | `POST /api/tracks/:track/runs/:runId/approvals` | Approve exact reviewed inject revision and recipients against expected run revision |
| Release | `POST /api/tracks/:track/runs/:runId/releases` | Release with approval reference, expected run revision and idempotency key |
| Participant | `GET /api/tracks/:track/runs/:runId/briefing`, `.../inbox` | Role-appropriate starting context and accessible released content only |
| Team / technical | `GET` / `POST /api/tracks/:track/runs/:runId/team-responses` | Assigned participants read the latest team response or append its revision; no inject/private-facilitator content returned |
| Review / technical | `GET /api/tracks/:track/runs/:runId/outcomes` | Facilitator-only full response/disposition histories, closures and completion |
| Outcomes / technical | `POST /api/tracks/:track/runs/:runId/dispositions`, `.../closures`, `.../complete` | Active-only, revision-bound facilitator records and explicit completion |
| Activity | `GET /api/tracks/:track/runs/:runId/activity` | Latest 100 facilitator-visible events in ascending sequence; full history remains in storage, pagination not implemented |
| Historical AI route sketch; generation required by ADR-021 | `POST /api/ai/inject-proposals` | Baseline needs package generation; exact job/input/output contracts remain to be specified |
| Proposed AI job interface | `GET /api/ai/jobs/:jobId` | Output contract awaits the reviewed baseline feasibility checkpoint |

Use the safe `{ error: { code, message } }` envelope. Unauthenticated requests return 401, forbidden membership/role 403, invalid inputs 400 and stale/bound-state conflicts 409; internal details are not exposed. Duplicate successful command retries return the original result; key reuse for different content is a conflict. Editing, multi-variant and AI contracts must be specified in their checkpoints before their screens depend on them. This is not the complete MVP API.

### Proposed Codex adapter experiment

Current distinction, 26 October 2026: ADR-030 implements source extraction through a pinned local `codex exec` worker, described in [the intake design](#subscription-extraction). The following historical app-server proposal concerns generation/interpretation, not the extraction implementation or authority to start those operations.

Scope correction, 4 October 2026 (ADR-021): Form B requires both profile-grounded package generation and response interpretation/approved-branch recommendation. TASK-002 first proves one bounded operation after the deterministic loop; success there does not complete both capabilities. The earlier API sketches and provider details below remain proposals requiring fresh verification before implementation. Coaching is not a baseline prerequisite, and no live provider is newly approved by this planning update.

Intended adapter boundary: facilitator UI -> TTX API -> bounded AI job -> backend adapter -> validated proposal -> facilitator review. The existing approval/release transaction remains the only path to participant inbox availability. A Codex tool approval is never a TTX release approval.

Official protocol basis, checked 15 September 2026: `codex app-server` supports stdio. Complete `initialize` / `initialized`, inspect `account/read`, and use managed `account/login/start` with `type: chatgpt` when needed. Start a thread and `turn/start` with an application-owned `outputSchema`. Collect final output and check the terminal `turn/completed` status; it can indicate failure or interruption. Pin the CLI and generate matching protocol types. The documentation labels app-server experimental and unsupported for production workloads. [Official app-server documentation](https://learn.chatgpt.com/docs/app-server)

Subscription sign-in and API-key billing are separate access modes; an unavailable subscription must not silently fall back to paid API usage. [Official authentication documentation](https://learn.chatgpt.com/docs/auth)

Application design to prove in the experiment:

- Backend supervises one local process through private pipes, with bounded message sizes, correlated request IDs, timeouts, cancellation and exit handling. Windows executable resolution and process cleanup require testing.
- Operator signs in locally through the managed flow. Keep credentials and provider history outside source control/OneDrive. Frontend development and ordinary tests use a fake adapter; this plan does not grant the operational worker access to the user's account. Do not copy account tokens or expose Codex's general protocol to the browser.
- Use an isolated runtime configuration and working directory, not the development repository or live database directory. Audit inherited instructions, plugins, hooks and MCP configuration. Enforce no model access to shell execution, application storage, credentials or delivery tools. A prompt saying "do not use tools", a read-only filesystem setting, or declining approval requests alone does not prove this boundary. Verify supported restrictions on the selected Windows build before connecting participant-supplied text; fail the experiment if the required isolation cannot be enforced.
- Supply only the selected synthetic profile snapshot, objective and allowed roles/assets. Start fresh context per independent generation job. Store request/profile/contract/prompt/model versions and the resulting draft provenance without logging secrets.
- Treat model output as untrusted data. Validate schema, references, bounds and profile revision; preserve unknowns; reject unsupported references. Human review still assesses plausibility and factual support.
- Persist an application job before requesting generation. Return `202` with a job ID; frontend polls initially. Proposed statuses: queued, running, succeeded, failed, cancelled. Success means a validated draft was stored, never approved or released. Show safe failure codes for rate limits, sign-in required, invalid output and provider unavailability.
- Bound concurrency to one generation for the initial experiment. Prevent accidental duplicate jobs, discard late results after cancellation and mark interrupted jobs explicitly on restart. Do not automatically replay uncertain provider requests. Manual play continues in every failure case.

### Five-inject coached workflow - 18 September 2026

Status: historical combined design under ADR-013/016/017, not implemented. ADR-021 retains five as the first playable count, followed by ten, but defers coaching and additional readiness machinery. [PROJECT](PROJECT.md#first-exercise-draft) owns the current intermediate scope. The detailed coached flow below is not a baseline prerequisite. TASK-001's deterministic first slice and exact-revision release approval remain intact.

[Editable Excalidraw diagram](diagrams/ttx-five-inject-workflow.excalidraw), [SVG](diagrams/ttx-five-inject-workflow.svg) and [PNG preview](diagrams/ttx-five-inject-workflow.png).

The diagram shows five injects in one track, not a mixed-track run. It has not been redrawn for ADR-021: its mandatory coaching and expanded readiness stages are deferred, while Form B's generation requirement is restored. Review baseline role assignments, expected actions/evaluation criteria and branch content before use, but do not make the additional coaching rubric or readiness engine a dependency. All organisation/exercise content remains synthetic. The operational skeleton is a separate parallel handoff, not implemented support inferred from the diagram.

Historical extended flow, subject to the scope gate above:
1. An authorised planner establishes purpose, one track, intended audience and initial scope. Both technical and operational product tracks remain discussion-based TTXs. Detailed operational requirements and integration still need agreement.
2. Ingest the agreed synthetic network-diagram format and supported text-based BCP/BIA/DRP when supplied. Preserve object/text locators and source revisions. Guided answers complete missing context; reviewed profiles may be reused. A guided-only/manual route does not replace the required ingestion demonstration. Participants need not have upload or profile-confirmation authority.
3. AI proposes source-linked information and targeted questions against the selected objectives. A human reviews facts, assumptions, conflicts and unknowns. Include relevant business services, assets/data, dependencies, impact and the SOC/MSSP operating model. Reuse shared facts; keep exercise assumptions separate. Asset criticality requires reviewer confirmation.
4. Refine objectives and scope from the available context. Confirm the exact profile revision and exercise plan separately, including role-to-user/team mapping, relevant references and evaluation approach. Context readiness is an application-owned check with recorded human decisions, not an inference from profile confirmation. Its detailed criteria and question/stopping rules await the user's specification. Unresolved essentials lead to more available evidence, revised scope, reviewed exercise assumptions/fictional context where appropriate, or a saved draft awaiting information.
5. Select a reviewed threat pattern and map its plausible entry/affected systems through confirmed dependencies to business impact and recovery decisions. Generate the five-position package from that profile/pathway with 3-4 functional roles, three key decision points, technical artefacts, expected actions and evaluation criteria. Review grounding and every permitted branch for objective coverage, eligibility and consistent consequences, then freeze the package. Each run presents one reviewed variant per position. Package readiness remains distinct from context readiness.
6. Brief participants with the approved context, roles and ground rules. Check run readiness, including assigned participants and the applicable package. A facilitator then approves each exact inject and its recipients. The application rechecks authority and run state at release, independently of AI assessment.
7. Route each task using the confirmed SOC/MSSP mapping and approved RACI. Bind responsible roles to actual responding users/teams; accountable/consulted/informed roles retain their distinct functions. RACI accountability does not automatically confer facilitator privileges. Capture the agreed response and distinguish information requests from assessed answer submissions according to the later reviewed interaction contract.
8. AI interprets the submitted decision/rationale, identifies present, missing or unclear expected actions and recommends an eligible reviewed follow-up with response evidence. The facilitator reviews the interpretation and branch selection; ambiguity cannot create an automatic pass or release. If supplementary coaching is selected, one insufficient initial answer may receive targeted guidance and one final answer; retain both attempts and unresolved findings. Select the next reviewed variant under the normal approval/release checks. A failed or unobserved action cannot silently become successful through progression.
9. Resolve all five slots, then gather attributed debrief feedback from participants and the facilitator. Draft the AAR from the activity/debrief record and approved template. A human verifies findings and improvement actions before sharing the appropriate participant report. Assign action owners and due dates; record later closure evidence rather than declaring proposed improvements complete. Early termination can yield a clearly labelled partial report; unresolved gaps must not be reported as passes.

Design boundaries: a risk matrix prioritises scenario risks; reviewed evaluation criteria support response interpretation. Neither is an executable user-supplied schema. Assess substantive decisions and justified alternatives, not answer length. Bounded scenario alternatives are required; adaptive coaching is supplementary. Freeze the criteria during a run and keep hidden criteria, future injects and facilitator evidence out of participant payloads.

For the supplementary coached mode, the backend counts accepted answer submissions, not HTTP retries or model calls. Persist the answer/attempt before evaluation; a provider failure leaves evaluation pending and does not consume another answer. Human review reassesses the same evidence without resetting the two-answer limit. Record sufficient initial/coached answers and unresolved findings separately; earlier coaching can influence later attempts. Core uncoached play records agreed decisions and reviewed outcomes without requiring a retry or forced pass. All five positions need recorded outcomes for normal completion; the AAR retains the actual evidence and training conditions.

For AI-assisted stages, treat subscription-backed Codex as an adapter feasibility path, not an unlimited or already-working runtime. Managed ChatGPT authentication is documented separately from API-key usage; limits and data-handling arrangements still apply. Local file access depends on the host's tools and permissions, and file parsing remains a separate capability to validate. See [authentication](https://learn.chatgpt.com/docs/auth), [usage limits](https://learn.chatgpt.com/docs/pricing) and [app-server](https://learn.chatgpt.com/docs/app-server).

Recommended continuity design: the backend owns versioned profiles/reference packs, run state, all attempts/hints, assessments and human decisions. Build a bounded context packet for every AI request from those records. An optional per-run `memory.md` is only a derived summary with record/version references, rebuilt or checked against authoritative data before use. Do not rely on an agent remembering to update it, global cross-chat memories or context compaction for transactional correctness. This creates no competing repository MEMORY document; live exercise data remains outside the synchronised source tree. Give the runtime selected read-only material, not unrestricted folder, credential or database access. [OpenAI's memory guidance](https://learn.chatgpt.com/docs/customization/memories) likewise distinguishes recall from required guidance.

Positioning: support exercise practice and review evidence relevant to Cyber Trust, not automatic certification or proof of real recovery. The [current CSA certification page](https://www.csa.gov.sg/our-programmes/support-for-enterprises/sg-cyber-safe-programme/cybersecurity-certification-for-organisations/cyber-trust/certification-for-the-cyber-trust-mark/) points to Cyber Trust (2025); the 2022 version ceased use in February 2026. Map the selected objectives to the [2025 clauses](https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf), and do not treat a five-inject result as Advocate-tier attainment.

---

### Bounded adaptation design - 24 September 2026

Planning under ADR-017/021 and [REQ-018](PROJECT.md#bounded-adaptive-injects); no branch engine or contracts are implemented. Approved-branch recommendation is Form B baseline scope, with three key decision points at final acceptance. Preserve the reviewed package's position count (initially five, later ten), learning objectives and consequences across permitted paths. Adapt later information, not objectives or assessment standards to make an answer pass. Coaching-specific progression remains deferred.

1. During preparation, review a small set of variants at selected inject positions. Each records its intended objective, eligible preceding state/response conditions, consequences and route to later positions. Validate that every permitted complete path reaches all required learning opportunities and closure within the reviewed package's count, without cycles or unrelated events. Exact branch locations, alternative limits and content remain pending package design.
2. Record the agreed response and facilitator progression decision before selecting the next variant. Build AI context from the immutable profile/package, released variants, recorded responses, interpretations and scenario consequences. The response informs progression; a grading label alone cannot establish an action. Distinguish tabletop decisions and simulated consequences from actions observed on real systems. Do not impose the deferred two-answer coaching rule.
3. The application determines eligible alternatives. AI recommends a candidate with response evidence and rationale, or abstains; the facilitator confirms the choice. Persist the selection, conditions/evidence used, human decision and revisions. Exact-content, recipient and run-state checks still apply at release. A retry or restart must not select or release a second variant for the same position.
4. Reconnect branches at common exercise stages using state-consistent variants. Retain impacts and unresolved issues in later injects and the AAR. If no reviewed variant fits an unexpected response, pause for review; do not invent a new live branch, force a correct answer or silently reset the incident. Material content/scope changes require revised package review and fresh release approval.
5. On AI failure or uncertainty, the facilitator can select an eligible reviewed alternative with a recorded reason, or pause. Evaluation uncertainty remains visible and does not become an automatic failure, recovery or progression. Participant views expose only released material, never the alternative graph or private grading evidence.

The AAR records the actual path, rationale, response evidence and unresolved findings. Compare evidence with the path's learning opportunities; different consequences do not justify unqualified aggregate comparisons. First-attempt/coached outcome accounting belongs only to the deferred extension. See [QUALITY](QUALITY.md#bounded-adaptation-cases) for planned checks.

### ENISA adaptation and implementation boundaries - 22 September 2026

Planning reference: ADR-016, gated by ADR-021 and [PROJECT](PROJECT.md#exercise-preparation-and-review-flow). Use the methodology to inform required baseline preparation/review. The separate detailed readiness engine is deferred and its specification is not a baseline prerequisite. This section preserves the expanded design, not additional mandatory acceptance criteria.

Reference: ENISA, *The ENISA Cybersecurity Exercise Methodology*, version 1.0, February 2026 ([official publication](https://www.enisa.europa.eu/publications/the-enisa-cybersecurity-exercise-methodology)). The supplied local copy is in the ignored references folder. Page numbers below are printed pages, one less than the PDF page index counted from one. This adaptation uses the lifecycle and objective/evidence relationships; it does not import EU duties, national-exercise staffing or planning-duration estimates as SME prerequisites.

| ENISA basis | Platform adaptation |
| --- | --- |
| Initiation, sections 1.1-1.5, pp. 9-18 | Purpose, exercise focus, context and feasibility before detailed preparation |
| Design, sections 2.1-2.3, pp. 20-23 | Objectives, scope, dependencies, audience and roles refined from available context |
| Preparation, sections 3.1-3.3, pp. 27-35; Figure 8, p. 31 | One scenario and ordered injects with recipients, expected decisions, evaluation criteria, evidence and a player briefing |
| Execution, sections 4.1-4.3, pp. 39-43 | Readiness checks, controlled release, recorded responses/interventions and debrief feedback |
| Evaluation, section 5.2, pp. 48-49 | Human-reviewed, evidence-linked AAR with limitations |
| Moving forward, section 6.2, pp. 53-55 | Prioritised actions with owners, due dates, status and later verification |

ENISA distinguishes discussion-based and operation-based formats (section 1.2). Our technical and operational tracks both use the discussion format. The supplementary two-attempt coaching model is a declared learning adaptation: keep initial and coached outcomes separate, account for prior hints, and do not equate discussion with executed actions. Core Form B assessment must also work without coaching; neutral observation is a reason to disclose training conditions.

Maintain three distinct kinds of records when their implementation is authorised:

- Organisation profile: versioned, reusable source-linked information, including uncertainty, selected services/assets, dependencies, ownership and impact. Sources are evidence, not executable instructions. Guided answers are attributed sources; absent files do not prove absent plans.
- Exercise plan: purpose, selected track, objectives, scope, participants/role mapping, reference versions, evaluation approach and exercise-only assumptions. Revising a plan does not overwrite the organisation profile.
- Readiness decisions: context, package and run decisions tied to their applicable profile/plan/package and checklist revisions, reasons, unresolved items and reviewer. Changing dependent revisions requires re-evaluation. Confirmation alone does not unlock drafting or play.

The backend owns authoritative state and application checks. AI proposes extracted information, targeted questions, drafts and evidence-linked assessments. It cannot invent missing facts, approve its own readiness result or change review rules. A persistent reviewed profile supplies task-specific AI context; conversational recall is not the authoritative organisation memory. An uncertainty may intentionally be exercised only when the approved objective and evaluation criteria support that choice.

Implementation map (all additions below remain planned):

| Existing area | Later change |
| --- | --- |
| `src/contracts/profile.ts` | Extend the statement scaffold with typed systems, zones/connections, services, dependencies, roles, third parties, RTO/RPO and recovery priorities. Specify diagram/BCP/BIA/DRP source contracts and candidate reconciliation; preserve provenance and synthetic-only constraints. `setup` supports attributed answers conceptually, not an implemented questionnaire. |
| `src/server/profile-service.ts` | Keep revision-specific confirmation. Add separate objective-dependent readiness operations only after reviewing the user's specification. |
| `src/server/storage.ts` | Persist exercise plans and readiness decisions as version-bound records; preserve confirmations and existing demonstration data through deliberate migrations. |
| `src/ui/main.tsx` | Add exercise intention ahead of detailed intake and separate confirmation/readiness displays in future checkpoints. Operational availability depends on agreed cross-workstream integration; do not add a working-looking unsupported route. |
| Planned pathway/package/run/review features | Bind confirmed profile/pathway, objectives, injects, criteria and evidence; preserve package and release approvals, debrief attribution and action ownership. Retain attempt/coaching history when that supplementary mode is used. |

At the time of this historical planning update, the next checkpoint was TASK-001C. Current implementation and next work are recorded in WORK. Full AI profiling and document ingestion remain dependent baseline work; the additional readiness engine is now deferred under ADR-021. This historical methodology section is not runtime evidence.

Diagram maintenance: `node docs/diagrams/generate-five-inject-workflow.cjs` regenerates the dated 24 September scene/SVG; its PNG is a rendered preview. It does not yet encode the complete ADR-021 reconciliation. Follow PROJECT and this document for current requirements and design. The [current screen storyboard](diagrams/current-storyboard.md) is maintained separately from those historical layouts.

---

Status: historical proposed design for review, 9 September 2026. At that date no platform implementation had started; current implementation status is recorded above and in WORK.

The historical sections below retain useful design detail for the Form B workflow restored by ADR-021. Their original 10-15 count is superseded for the first delivery by the user's five-inject exception; three key decision points remain required. Current PROJECT and the workflow above take precedence over older stack, hosting and sequencing recommendations.

Recommendation: a web-first, single-organisation prototype with a Node.js/TypeScript modular backend. AI assists preparation and interpretation. Application rules and recorded human approvals control what becomes an organisational fact, an exercise definition, a delivered inject, or a final finding.

## 1. Architecture diagram

```mermaid
flowchart TB
    UI["Web workspaces<br/>Planner / facilitator / participants"]

    subgraph APP["Approved application host - Node.js / TypeScript"]
        API["Authenticated API<br/>Exercise membership and role checks"]
        PREP["Preparation<br/>Safe intake, extraction and profile review"]
        DESIGN["Exercise design<br/>Threat and impact mapping, scenario and MSEL"]
        PACKAGE["Package approval<br/>Freeze reviewed content and branches"]
        RUN["Exercise engine<br/>State, branch eligibility and release approval"]
        REPORT["After-action review<br/>Observed evidence, findings and actions"]
        AI["AI coordinator<br/>Scoped context, structured output and validation"]
        STORE[("SQLite<br/>Versioned records, jobs, inboxes and audit events")]
        FILES["Protected file store<br/>Sources, synthetic artefacts and exports"]
        LIBRARY["Curated reference library<br/>Guidance, incident patterns and templates"]

        API --> PREP
        PREP -->|"User-approved profile"| DESIGN
        DESIGN --> PACKAGE
        PACKAGE -->|"Approved definition"| RUN
        RUN --> REPORT
        API <--> RUN
        API <--> REPORT
        API <--> STORE
        API <--> FILES
        LIBRARY --> DESIGN
        LIBRARY --> AI
        PREP -.-> AI
        DESIGN -.-> AI
        RUN -.-> AI
        REPORT -.-> AI
    end

    UI <-->|"REST commands and role-filtered event stream"| API
    AI <-->|"Permitted context only"| MODEL["Approved AI service<br/>Internal endpoint, or explicitly approved provider"]
```

The preparation chain shows the lifecycle. API-to-storage edges summarise persistence through the application modules, not browser access to the database. Dashed edges represent bounded AI calls and their validated results, not permission to advance an exercise. The browser receives only its authorised view of records.

The model has no delivery credentials, database access, shell, production-system connection or approval authority. AI unavailability must not prevent manual execution of an already approved package.

## 2. Requirements baseline

Form B is the authoritative delivery baseline under ADR-021, re-read from the user-supplied references folder on 4 October 2026. [PROJECT's source mapping](PROJECT.md#form-b-traceability) owns its requirements; the table below is an architectural summary. The user permits five initial injects before ten, not omission of generation, branching or other required outputs. Supporting slides/research do not override the brief or establish technology/deployment approval.

| Project requirement | Architectural response |
| --- | --- |
| One representative SME and one technical scenario | One organisation per deployment and one active run for the MVP |
| One agreed diagram format, optional text-based BCP/BIA/DRP and guided questions | Format-specific parsers feeding a common source and candidate-fact model |
| Assets, connections, services, roles, suppliers, RTO/RPO and exclusions | Versioned organisation profile with typed relationships and source references |
| Missing information, conflicts, assumptions and user confirmation | Reconciliation workspace and explicit profile approval |
| Controlled threat library, pathway mapping and draft package generation | Profile-grounded preparation separated from approved runtime content; no free-form live branches |
| 10-15 MSEL entries, 3-4 functional roles, three decision points | Bounded scenario definition with approved alternatives and a shared main storyline |
| Web delivery and agreed participant decisions | Role-specific inboxes plus actions, rationale and information-request submissions |
| Approve, edit, reject, override, pause and manual continuation | Server-enforced state transitions and approval records independent of the model |
| Draft AAR and improvement actions | Report generation from a fixed exercise-record snapshot with evidence references |
| Controlled evaluation and school-safe demonstration | Synthetic reference pack, independent human labels, control tests and sanitised exports |

Sources: local `references/GPT_ICT4011_Form_B_AI_Assisted_TTX.docx` (ignored and present in the primary checkout; identity recorded in PROJECT), [supervisor slides](../supervisor_AI%20TTX%20Idea.pptx), [research guide](../capstone_ttx_reference/AI_TTX_Research_Guide.md). The latter historical links may be unavailable in a source-only checkout.

Scope exclusions remain intact: no cyber range, exploit execution, malware deployment, production-system changes, autonomous attack activity, certification, proof of real recovery performance, production multi-tenancy, high availability or enterprise SSO. A scenario pathway is a reviewed hypothetical incident narrative, not a verified route into a real network.

### Source inconsistencies

- Some slide notes retain older CIIO/CCoP framing. Use the SME/Cyber Trust framing in Form B and the slide bodies. Do not import CII obligations or assume a Cyber Trust tier.
- Slide 6 mentions Slack discussion, while Form B and slide 7 specify a web interface. The MVP records agreed decisions in the web application. Slack/Discord integration and a participant chatbot are deferred.
- The research guide describes the local ENISA PDF as a 56-page extract. The actual file inspected has 72 PDF pages. Treat the guide's inventory as historical rather than authoritative file metadata.
- Existing AI assistance and adaptive delivery are prior art. The comparison below refines earlier platform claims without editing the supplied reference materials.

## 3. Comparison and reuse decision

T3SF was downloaded for read-only source inspection. The reviewed `main` snapshot is commit `182ddc9b7bf804e93bbfe9d3f2112d8c20f7fec6`, dated 30 October 2023. Inspection covered the README, changelog, core orchestration, GUI handlers and example MSEL. It was not installed or executed. INJECT was reviewed through official documentation on 9 September 2026, without deployment testing.

| Dimension | T3SF evidence | INJECT evidence | Capstone proposal |
| --- | --- | --- | --- |
| Delivery | JSON MSEL, timed orchestration, Slack/Discord adapters and polls | Web views and conditional milestone progression | Native web inboxes and one authoritative exercise state |
| Authoring | MSEL editing and example event/scenario content | Definitions with roles, objectives, inject alternatives and questionnaires | Draft an exercise from an approved SME profile, then review it |
| AI | Changelog documents a database of AI-generated events | Definitions describe email/free-form LLM assessment; the LLM page focuses on sandbox hints | Grounded drafting and interpretation with approved follow-ups |
| Control | Pause/resume/stop controls | Instructor interaction and conditional progression | Package approval plus separate approval for every release |
| Technology | Python orchestration and Flask GUI in inspected source | Go backend, React/TypeScript frontend, GraphQL and REST; Linux/Docker Compose installation | Node.js/TypeScript backend, React frontend and local persistence |
| Reuse | Repository identifies GPL-3.0 | Official license page identifies MIT | Review actual component and content licenses before copying |

Evidence: [T3SF README](https://github.com/Base4Security/T3SF/tree/182ddc9b7bf804e93bbfe9d3f2112d8c20f7fec6), [changelog](https://github.com/Base4Security/T3SF/blob/182ddc9b7bf804e93bbfe9d3f2112d8c20f7fec6/CHANGELOG.md), [INJECT architecture](https://docs.inject.muni.cz/tech/architecture/overview/), [installation](https://docs.inject.muni.cz/tech/installation/overview/), [definitions](https://docs.inject.muni.cz/tech/architecture/definitions/), [milestone logic](https://docs.inject.muni.cz/INJECT_process/specify/milestone_logic/), [LLM integration](https://docs.inject.muni.cz/tech/llm-integration/), [license](https://docs.inject.muni.cz/license/).

Do not describe T3SF as having no AI, or infer project-wide abandonment solely from the reviewed commit date. INJECT documents assessment-related definition fields and corresponding [evaluation log records](https://docs.inject.muni.cz/tech/log-format/), but their behaviour in a specific release was not verified. The hints page is not evidence that assessment is absent elsewhere.

### Recommended reuse boundary

A small independent core is a scope and environment recommendation, not a claim that rebuilding everything is better. Form B names Node.js and approved internal services. The MVP does not require a larger platform's sandbox, communications or multi-exercise feature set.

Adopt T3SF's separation between an exercise definition and its delivery channel. Adopt INJECT's separation between definitions and running exercises, explicit conditions, role-aware content and exercise records. Keep three bounded decision points that reconnect to a main storyline rather than multiplying complete scenarios. These are design inferences, not compatibility claims.

An INJECT extension remains a credible alternative if the organisation already supports its deployment. It would retain our profile preparation and evidence model, then require a versioned definition exporter and proof that its integration enforces the required release approvals. A T3SF adapter is more relevant if Slack/Discord becomes mandatory. Neither should become a second simultaneous implementation track.

The contribution to evaluate is the complete, traceable SME document-to-exercise-to-improvement workflow, including human approval enforcement and bounded interpretation. Do not claim to invent adaptive TTXs or AI assessment.

## 4. End-to-end workflow

### Prepare the organisation profile

The planner defines scope and uploads the agreed diagram format and any supported continuity documents. Intake checks type, size and structure before parsing. Original files remain versioned. Extracted passages and diagram objects retain page, paragraph or cell locators.

Parsers recover structure; AI may propose semantic interpretations. A diagram connection is not automatically a business dependency, a trust relationship or an exploitable path. Store those relationship types separately. Missing details remain unknown rather than being inferred as organisational facts.

The review workspace shows candidate facts beside evidence, missing fields, conflicts and explicit assumptions. Guided answers become new source records. User approval freezes a profile revision. Corrections create another revision and invalidate affected drafts rather than silently changing an approved exercise.

### Design and approve the exercise

The designer matches the approved environment to a small curated incident-pattern library. Patterns contain applicability conditions, required assumptions, plausible disruption, decision objectives and synthetic evidence templates. They contain no executable attacks or production integrations.

AI drafts the scenario, objectives, MSEL and expected-action explanations within that context. Application checks cover IDs, roles, asset references, source references, chronology, artefact consistency, branch reachability and scope limits. A valid citation ID does not prove that a passage supports a claim; semantic review remains necessary.

The facilitator reviews the package, rubric, reasonable alternatives and three decision points. Approval freezes the definition and records the reviewer. Each run permanently references that definition version.

Proposed counting convention: 10-15 MSEL timeline entries, with alternative payloads attached to existing decision-point entries instead of separate complete storylines. Confirm how alternatives count toward the assessed inject total before content freeze.

### Conduct the exercise

Participants see only released evidence for their assigned role or shared team channel. Their group submits agreed actions, rationale and information requests. A designated submitter can record the collective decision; informal discussion is not automatically treated as the team's final answer.

The engine determines eligible branches from the approved definition and current state. AI interprets the submitted response against the rubric and those candidates. It returns evidence-linked observations and a suggested branch, or abstains. An unmentioned action is not observed, not automatically incorrect.

The facilitator can accept, select another eligible approved branch, reject, request clarification, or continue manually. A timing trigger makes an inject ready for review; it does not release it. Manual override bypasses the AI recommendation, not authorisation, definition membership or state validation.

### Review and improve

The evaluator reviews observations and participant feedback. AAR generation uses a fixed snapshot of the recorded exercise, not an AI reconstruction. Findings link to objectives, actual responses/observations, injects and relevant plan sections where available.

The reviewer confirms or corrects the report and action list. Actions record an owner, target date, status and eventual closure evidence. Recommendations do not overwrite plans or mark remediation complete. Keep this an action register, not a separate project-management product.

The platform can support discussion of selected Cyber Trust B.21.4/B.21.5 requirements and relevant continuity context. It cannot certify the organisation, prove restoration within an RTO/RPO, or represent a simulated supplier as an actual participating third party. Define evaluation before play, consistent with the local ENISA methodology sections 3.2 and 5.2.

## 5. Runtime approval sequence

```mermaid
sequenceDiagram
    actor P as Participant team
    participant API as Application API
    participant E as Exercise engine
    participant AI as AI coordinator and approved model
    actor F as Facilitator
    participant DB as State and audit store

    P->>API: Submit agreed actions, rationale and requests
    API->>DB: Store authorised, versioned response
    API->>E: Interpret response for current run revision
    E->>AI: Approved rubric, response and eligible branches
    alt Valid suggestion
        AI-->>E: Structured interpretation and candidate branch
        E->>DB: Store suggestion, evidence and model metadata
        E-->>F: Present suggestion for human review
    else Unclear response or unavailable AI
        E-->>F: Present manual choices or clarification
    end
    F->>API: Approve exact content and recipients, or choose manually
    API->>E: Authenticated release command and expected revision
    E->>DB: Recheck running state, eligibility and approval; commit atomically
    DB-->>API: Stable release ID and committed inbox entries
    API-->>P: Publish role-filtered event notification
    P->>API: Fetch authorised inbox; optionally acknowledge viewing
```

The database commit is authoritative. Persist approval, exact payload revision, recipients, state change, release record and audit event in one transaction. The event stream notifies browsers about committed inbox data. Viewing an inject is a separate fact from the server releasing it.

Use a release idempotency key and expected run revision. Repeated clicks cannot create duplicate releases. Approval becomes stale when its content, recipients, triggering response or required state changes; recheck at commit, not just when the review screen opens.

Paused and completed runs reject releases. Restarted interrupted runs enter recovery-paused state until the facilitator resumes; overdue injects are not automatically sent. Keep UTC timestamps, elapsed exercise time and fictional scenario time separate.

Editing approved content creates a new reviewed revision. Structural changes to branches, prerequisites or objectives require a pause, validation and renewed package approval. Never silently rewrite already released content or historical records.

## 6. Data and evidence model

| Record | Essential content |
| --- | --- |
| SourceDocument / SourceSegment | Hash, revision, classification, parser version, extracted text and page/paragraph/diagram-cell locator |
| CandidateFact / ProfileVersion | Entities, typed relationships, values and units, evidence, conflicts, unknowns, assumptions and human confirmation |
| ReferenceItem / IncidentPattern | Publication/version/locator, permitted use, prerequisites, synthetic templates and reviewer |
| ExerciseDefinitionVersion | Profile version, scenario assumptions, objectives, roles, MSEL, artefacts, rubrics and branch graph |
| ExerciseRun / Membership | Definition version, role assignments, state revision, exercise clock and status |
| ParticipantResponse / Observation | Author/team, agreed response revision, released inject, rationale, requests and evaluator notes |
| AISuggestion / AIJob | Input versions, task/prompt/model version, retrieved source IDs, validated result, failures, latency and reviewer disposition |
| Approval / Release / AuditEvent | Actor, action, content hash, recipients, state preconditions, stable release ID and ordered event sequence |
| AARVersion / Finding / Action | Evidence snapshot, objective/response/source links, review, owner/date/status and closure evidence |

Separate published guidance, organisation-supplied facts and approved synthetic exercise content. Retrieval filters by collection, organisation, exercise, revision and access permissions. Publisher examples cannot become SME facts. Future injects and answer keys cannot enter participant-visible retrieval.

Start with source IDs, metadata filters and ordinary full-text search. Add embeddings only if held-out retrieval tests justify them. A separate vector or graph database is unnecessary for the initial scope; typed entities and edges can be stored relationally.

Preserve the research guide's distinct evidence dimensions: source availability, document support, exercise coverage, operational verification and human review. Do not collapse them into a compliance score.

## 7. Technology and deployment proposal

These are recommendations, not installed dependencies or final procurement decisions.

| Layer | Proposed choice | Reason and boundary |
| --- | --- | --- |
| Browser | React, TypeScript and Vite | Separate role-specific views within one application |
| API | Node.js, TypeScript and Fastify | Fits the documented environment; one modular backend, not microservices |
| Contracts | Application-owned JSON Schema and a proven validator | Validate requests, model results and exercise definitions; never compile uploaded schemas as code |
| Runtime logic | Explicit state machine and typed branch predicates | Deterministic transitions; no generated code or general-purpose expression evaluation |
| Persistence | SQLite, migrations and short transactions | One host and low write concurrency |
| Background work | One bounded worker with durable job records | Extraction/generation off interactive request paths; no Redis required initially |
| Parsing | Vetted format-specific parsers in a restricted process | Assigned files only, bounded resources, no macros or remote resource retrieval |
| AI | Adapter for the approved endpoint | Internal permissions determine data handling and model choice |
| Updates | Server-sent events, REST writes and polling fallback | Reconnectable notifications; database inboxes remain authoritative |
| Exports | Reviewed AAR, CSV/JSON records and printable package | Preserve evidence and manual exercise materials |

[Fastify documents schema-based validation](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/) and warns that schemas are trusted application code. [SQLite documents application-local deployment](https://www.sqlite.org/whentouse.html) and its single-writer trade-off. These support, rather than prove, the proposed choices.

The API owns authoritative writes. Workers receive bounded inputs and return draft results through an internal interface; they cannot release injects. Parser processes receive only assigned files, no model credentials, database access or network access. AI requests and parsing have separate privileges. Crash recovery reclaims abandoned jobs without repeating an authoritative state change.

```mermaid
flowchart LR
    B["Participant and facilitator browsers"]
    subgraph H["One approved laptop or internal host"]
        ENTRY["Application origin<br/>TLS for non-loopback access"]
        APP["Node.js application<br/>UI, API and event stream"]
        WORKER["Bounded background work<br/>Restricted parser subprocess"]
        DB[("SQLite on local disk")]
        FS["Protected local files"]
        ENTRY --> APP
        APP <--> WORKER
        APP <--> DB
        APP <--> FS
    end
    B <-->|"Approved network route"| ENTRY
    APP <-->|"Allowed AI requests only"| LLM["Approved model endpoint"]
```

A local-only demonstration can use loopback. Separate devices require an approved LAN/internal route, authentication and TLS. Docker is optional packaging, not an MVP prerequisite. Multi-host scale would require revisiting persistence and deployment.

The current source repository is in OneDrive. Keep live databases, uploads, credentials and exercise records in an approved non-synchronised data directory outside Git. Do not use the synced source tree as the runtime data store. Back up the database and corresponding versioned files consistently and test restoration; copying a live database file is not the backup strategy.

## 8. Security and failure controls

- Enforce authorisation on commands, source lookups, file downloads, reports and event subscriptions. Hidden panels are not access control. Client-selected role names cannot grant facilitator privileges.
- Treat files and participant text as untrusted. Use format allowlists, size/decompression limits, safe XML settings, resource limits and sanitised rendering. Do not follow uploaded links or execute content.
- Source passages provide evidence, not application instructions. Context separation and schema validation do not guarantee semantic correctness; human review remains necessary.
- Only the approved AI endpoint receives permitted, minimised context. Keep secrets on the server. Ordinary logs must not contain credentials or restricted content. Raw prompt/output retention requires a separate data-handling decision.
- Protect future injects, rubrics and sources server-side. Defer the participant chatbot rather than introducing another disclosure route into the MVP.
- AI timeout, malformed output, unsupported references or ambiguous interpretation leads to a visible failure/manual-review state. Bounded retries never silently choose a branch.
- Maintain an append-only audit trail through application operations, with corrections as new records. Do not claim it is tamper-proof against the host administrator.
- Use synthetic organisation/exercise inputs throughout development, demonstration and evaluation. Review school-safe exports separately, including their attachments and metadata.

## 9. Validation plan

Agree reference labels and acceptance thresholds before prompt tuning. Keep held-out examples separate from development data. Human reviewers identify acceptable alternatives and ambiguity; the evaluated model cannot be its own sole ground truth.

| Test area | Evidence required |
| --- | --- |
| Extraction | Field/relationship precision and recall, source-locator correctness, conflict handling and reviewer corrections |
| Grounding and scenario quality | Supported claims, valid profile references, plausible impacts, artefact consistency and reviewer usefulness ratings |
| Definition structure | Scope counts, roles, reachable branches, correct preconditions and bounded storyline complexity |
| Interpretation | Agreement with human labels, per-category errors, justified alternatives and appropriate abstention |
| Approval | Every release has a valid exact-revision approval; reject unauthorised, stale, duplicate, paused and completed-state commands |
| Information isolation | No unauthorised access to other roles' artefacts, future injects, rubrics, source documents or facilitator reports |
| Recovery | Manual play with AI offline, parser failure, recovery-paused restart, reconnect without duplicate release and backup restoration |
| AAR fidelity | Findings trace to actual evidence; no invented actions, measured-recovery claims or automatic remediation closure |
| Practical value | Preparation time, review effort, correction burden and feedback for the single SME scenario |

Deterministic controls are pass/fail requirements for the agreed test suite. AI-quality thresholds remain to be agreed with the reviewer. Report denominators, errors and limitations rather than a readiness percentage. One SME trial cannot establish population-wide effectiveness.

This supports Circular F2 D1.5, D3.1-D3.4 and D7.4 through evaluation, critique, justified decisions and traceable sources. No validation results are claimed at this stage.

## 10. Decisions before building

| Decision | Recommended starting point | What needs confirmation |
| --- | --- | --- |
| Diagram format | Uncompressed draw.io XML with stable page/cell IDs and a supported subset | Availability of representative diagrams and required visual semantics |
| Continuity formats | Text-bearing PDF and DOCX with manual completion | Parser/dependency approval and input size limits; OCR stays out of scope |
| AI service | Approved internal endpoint | Model/version, modalities, structured output, limits and data-handling permission |
| Hosting | One approved local/internal host | Local storage, allowed dependencies, TLS and participant network access |
| Scenario and rubric | Synthetic reference SME and one selected incident pattern | Reviewer approval of three decisions and acceptable alternatives |
| Inject counting | 10-15 timeline entries with bounded variants | Whether alternative payloads count separately for assessment |
| Reuse approach | Small independent core inspired by comparators | Revisit if supported INJECT deployment or mandatory Slack changes constraints |

draw.io documents an [uncompressed XML export option](https://www.drawio.com/docs/manual/export/export-to-xml/). This is a proposed input contract, not a claim that arbitrary diagrams contain reliable business semantics.

## 11. Order after design approval

1. Confirm input limits, data handling and acceptance criteria. Freeze a human-reviewed synthetic SME pack and small manually authored exercise baseline.
2. Build deterministic web play first: definitions, roles, inboxes, responses, approval transactions, pause/resume, audit and manual export. Complete a run without AI.
3. Add source ingestion, provenance, reconciliation and profile approval. Evaluate against known source facts before generation depends on it.
4. Add constrained package generation and facilitator review. Compare preparation effort and corrections against the manual baseline.
5. Add bounded response interpretation and branch suggestions. Demonstrate ambiguity, stale approval and AI outage without losing human control.
6. Add evidence-grounded AAR drafting, held-out evaluation, restore/export checks, documentation and handover.

This is a dependency order, not a replacement for the academic schedule. No implementation starts merely because this document exists.

## 12. Review record

| Material | Review and limits |
| --- | --- |
| Form B DOCX | Extracted requirements, scope, deliverables and environment constraints; no edits |
| Supervisor PPTX | Extracted all seven slide bodies and notes; not a visual-layout review |
| Research guide and bibliography | Reviewed workflow, evidence model, comparator references and unresolved internal approvals; not every listed source independently reviewed |
| Cyber Trust B.21/B.22 extract | Read all six PDF pages, printed pages 106-111; not a full scheme or certification review |
| ENISA methodology | Confirmed 72 PDF pages; read relevant preparation, MSEL, evaluation and reporting material including PDF pages 14, 28, 31, 32, 46 and 49 |
| Circular F2 | Read all four pages for evaluation, research, formulation and reporting requirements |
| T3SF | Downloaded and inspected pinned source; no execution or dependency installation |
| INJECT | Official documentation accessed 9 September 2026; no release source snapshot or runtime verification |

The exercise-pack ZIPs, reference spreadsheets and remaining PDFs were not exhaustively inspected. They are potential later content sources, not evidence for additional claims in this architecture.
