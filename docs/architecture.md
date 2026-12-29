# TTX Platform architecture

**What keeps the facilitator in control?** The server owns the exercise state. A model can propose material, but it cannot approve a package, select a follow-up, send an update or accept a report. The facilitator can run a prepared exercise and review its record without a model. Creating a new AI-generated package is a separate operation.

[Offline architecture figure](../AI_TTX_Architecture.html) · [Figure 3 in Figma](https://www.figma.com/design/4oCPzxBPHnEpsp4qRz2YV3?node-id=24-632) · [Web app storyboard](diagrams/current-storyboard.md) · [Operator guide](handover/operator-guide.md) · [Form B evidence](form-b-alignment.md)

## System architecture

Figure 3 shows the technical exercise workflow. Solid lines connect the browsers, local server and database. The dashed path carries a requested task to ChatGPT through an AI helper on the Windows computer and returns a proposal for review. Open the HTML file locally to export an SVG or PNG. The storyboard illustrates the interface, not the results of a trial.

**Data handling.** Use fictional material only. Do not submit real plans, diagrams or excerpts, even after redaction. Removing names may leave the system dependencies and recovery procedures intact. The source files are parsed locally, but a hosted request can send extracted passages, profile details, replies or report evidence off the computer. The operator and facilitator must check the material before requesting AI; the app cannot determine whether a passage is safe to disclose.

This project rule addresses [external disclosure risk](cyber-trust.md#risk-and-scenario-selection). For example, [CSA Cyber Trust, Table 1, AI risk 8](https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=19) describes disclosure to an unapproved external AI service. For an exercise based on a private plan, [use fictional inputs and compare the discussion with the plan inside the SME](user-guide.md#before-you-begin).

| Part | Responsibility | Implementation |
| --- | --- | --- |
| Separate browser sessions | The facilitator prepares, sends and reviews. Participants read their role's messages and contribute to a shared team decision. React renders the server's permitted view. | [Workspace](../src/ui/main.tsx), [facilitator](../src/ui/facilitator-exercise.tsx), [participant](../src/ui/participant-exercise.tsx) |
| Local application | A single Node.js process serves the built UI and Fastify API. It authenticates requests, validates commands and delegates decisions to application services. | [Entry point](../src/server/main.ts), [app](../src/server/app.ts), [access](../src/server/access.ts), [contracts](../src/contracts/) |
| SQLite | Stores source passages, profile and package revisions, exercise history, AI attempts, evidence and reviews. The browser and model do not address the database. | [Storage and migrations](../src/server/storage.ts), [exercise store](../src/server/exercise-store.ts), [record store](../src/server/record-report-store.ts) |
| Optional subscription path | The **AI helper** (`subscription-worker.ts`) runs on the Windows computer and exchanges one task at a time with a bridge in the app container. It uses the operator's ChatGPT subscription. This path sends task data off the computer. | [AI helper](../src/server/subscription-worker.ts), [example bridge](../src/server/generation-bridge.ts), [CLI checks](../src/server/codex-isolation.ts) |

### Runtime and persistence

[Docker Compose](../compose.yaml) publishes the app on host loopback, uses a read-only container filesystem and keeps state in a named volume at `/data`. The [runtime image](../Dockerfile) contains the compiled app and production dependencies, not an AI login, model weights or the operator's database. Native Node uses a private external data directory. One app owns the directory. Do not point the native app at a Docker volume or run two apps against the same database.

SQLite uses foreign keys, write-ahead logging and immediate write transactions. The current schema is **v13** (follow-up selections). Earlier upgrades added report captures, AAR reviews, debriefs and images. The retired v3 contact check is skipped on new databases; old rows are not read or rewritten. Back up before upgrading. Code checkout and [data transfer](../README.md#moving-laptops) are separate operations.

Sessions are local to the app process. A restart ends them, pauses active runs and recovers interrupted jobs. It does not replay participant submissions, send pending releases or replace earlier evidence. Demo codes are for isolated sessions on one computer. LAN access, shared hosting and production identity management are outside this prototype.

## Preparing an exercise

### Bounded source intake

Start with the decision to practise. A diagram and plan are optional per exercise. The [assessed ClassHub case](handover/README.md#example-inputs) uses the network PDF and incident response plan v1.2. With no plan, the exercise practises decisions; it cannot establish whether an unseen plan works.

The aim selector writes one of seven planning goals, or the facilitator's text for **Other**, to the same aim field. Import does not start an interview. The next step follows the draft: fill gaps with questions or continue reviewing evidence. The source reader groups paragraphs for reading and exposes the exact extracted text. Evidence keeps the source, locator and original excerpt. A search later in a page must not attach the beginning of that page instead.

The [intake service](../src/server/intake-service.ts) restricts each draft to its facilitator. The [parser](../src/server/intake-parsers.ts) treats files as data. It keeps cited passages, locations, source identity and the input hash, not the original uploaded files. It does not run document instructions. Review a diagram against the original before treating a relationship as established.

| Input | Extraction and limits |
| --- | --- |
| Network PDF and current IRP (default pair) | Import separately as `network` and `irp`. Both use the bounded PDF text reader. A labelled drawing yields page/segment evidence, not nodes or edges inferred from text order. Review any relationship against the original drawing or an explicit IRP passage. The IRP can be selected as the plan being exercised. |
| Editable draw.io XML | Up to 10 uncompressed pages, directly or in editable SVG; labels/tooltips and explicit endpoints. Reject compressed pages, ordinary SVG, custom DTD/entities. Strip the fixed SVG declaration without resolving it; never render scripts or follow links. |
| DOCX | Main-body paragraphs/table rows, including those inside content controls (w:sdt) and custom XML. Other body content that contains text fails explicitly. ZIP max 500 entries / 32 MiB declared total; main XML max 4 MiB actual bytes. Reject encryption, macros and unresolved tracked/alternative content. No header/footer/comment/image/linked-resource interpretation. Tables require visual human review. |
| Text-based PDF | Page/segment-linked selectable text, max 30 pages. No image-only OCR, visual table reconstruction, actions, attachments or annotations. Missing text fails explicitly. |
| UTF-8 text / Markdown | Original byte hash and nonblank line locators; no Markdown rendering, link following or instruction execution. Same file/unit/text bounds; reject invalid UTF-8 and binary control characters. |
| Guided evidence | Attributed written account (20,000 characters), up to five guided fields for internally supported shared files, or an optional [organiser interview](../src/contracts/interview.ts) with the same profile fields. Neither form requires documents. |
| Organiser interview | A tier choice plus Q1-10, or Q1-16 for Performer. Per question: a 1,200-character private note and, where permitted, a separately entered summary up to 900 characters. Each profile field is at most 160 characters. |

Files: 4 MiB each. Parsed sources: 400 passages, 150,000 text characters, 4,000 per passage. Drafts: 10 sources, 150 entities, 300 claims, 200 saved revisions, 1.5 million serialized characters; 20 drafts per reviewer. One parser/provider operation at a time per application. Parser threads have a ten-second deadline, 128 MiB V8 old-generation and 4 MiB stack bounds. These are resource bounds, **not an OS sandbox or total-memory guarantee**; workers share the container identity. Harden isolation before accepting arbitrary real documents or connecting agent tools.

The [typed profile](../src/contracts/profile.ts) distinguishes claims, evidence, assumptions and unknowns. The facilitator can compare edited and omitted suggestions with their source, restore a suggestion or explain an exclusion. Confirmation checks the saved revision, accepted dependencies and conflicting values. It publishes an immutable version; it does not certify that a target was met or a backup was tested.

- New UI drafts begin with an exercise aim. This optional field preserves readability of older revisions. It is untrusted planning context, not a fact or a replacement for the three decision objectives. The shared-files guide builds a preview from outstanding answers. The server recomputes the accepted lines against the bound revision. Each becomes cited setup evidence, never IRP evidence. This does not confirm the profile. Preparation without an IRP, BCP or DRP records a null plan reference for response practice; selecting a non-plan source instead is invalid.
- At confirmation, [aimQuestions](../src/contracts/intake-guidance.ts) applies bounded English cues to the saved aim after source review. The browser and server use the same topics; the server checks the exact set on the bound revision. Optional `exerciseNotes` are part of the confirmed profile hash, never environment claims, permissions or eligibility evidence. Only a reported note permits detail. The generation prompt with notes has a separate `-scope-1` version suffix. Older profiles without notes keep their original packet.

### Confirmed-profile package generation

1. **Bind a version.** The [operator's target file](../src/server/generation-setup.ts) pins the confirmed profile ID, revision and hash plus its intake review revision and hash. The intake owner can download exactly those five fields at `GET /api/intakes/:id/package-target` after confirmation. The export uses the saved review immediately before confirmation. For an intake-backed profile the server checks the pair against that review or, for existing installations, the confirmation revision itself. Earlier drafts or mixed revision/hash pairs cannot be used. Viewing, confirming or exporting a profile does not change the operator's target.
2. **Check the scenario.** The [threat library](../src/server/threat-library.ts) checks whether the confirmed service, system, support and timing evidence fit the selected family. A missing prerequisite can rule out that scenario without showing that the organisation's plan is deficient.
3. **Review the draft.** The [generator](../src/server/generation-content.ts) combines confirmed evidence with a proposed scenario, role messages, objectives, expected actions and assessment criteria. Keep fictional events and entry hypotheses separate from confirmed organisation facts. The facilitator checks questions against the actions and criteria on each update.
4. **Lock the package.** The [generation service](../src/server/generation-service.ts) checks the expected revision, hash, preparation, coverage and required acceptances. Locking freezes the version and creates a run. It neither starts play nor releases messages. Changes to locked material require a new reviewed version.

The ransomware generator accepts either the existing two-supplier pathway with a confirmed calendar reference, or an undisputed service-to-system dependency with a confirmed `system supported-by role` fact for that exact system. On the internal route, the IT seat represents and cites that role, supplier casting is empty and the operations seat represents service operations. A null calendar reference uses relative minutes in delivery and reporting; never substitute upload, approval or host time. Payment and supplier-access gates are unchanged. No organisation name, sector or tier selects the route.

### Offline example

Without an operator-selected package target the default review is [Merlion Education Tampines](../src/server/merlion-profile.ts). The synthetic IRP and network diagram support the organisation statements. A separate exercise assumption supplies the clock. This is not an auto-confirmed intake or permission to run a model.

A facilitator confirms the profile before opening the [ClassHub draft](../src/server/merlion-sample.ts) through `POST /api/packages/example`. The server binds the profile revision and content hash to the stored confirmation (its digest is `reviewHash`), checks access and freshness and reuses the existing draft for that binding. No generation job is queued. Five main updates and six possible follow-ups start pending. Review, freeze, briefing, approval and delivery still apply. Configuring another package target disables this entry point. The one-update engineering check and operational sample remain separate.

### Reviewed story images

The [image service](../src/server/artefact-image-service.ts) can queue a PNG of a saved story message, not a new source of facts. The request is tied to the draft revision, message, recipients and clock. The `images` AI helper is separate from text tasks. One image job runs at a time, with up to ten requests per package including failures. Manual review and text-only delivery remain possible.

- Schema 12 adds `artefact_images` and append-only `artefact_image_history`. Strict schema/identity/hash reads, final-result immutability and existing transactions protect the request and attachment history. PNG validation checks signature, dimensions (maximum 4096 per axis and 8,388,608 pixels), CRC and decoded pixels; input/output are capped at 8 MiB. Re-encoding discards ancillary metadata, while malformed/appended content is rejected. Reads verify the stored bytes against their SHA-256 and length.
- A ready proposal appears in the existing story-message editor. `POST .../images/attach` is an explicit revision-bound human review decision, not a provider callback. Attach/remove increments the draft revision and resets that position's acceptance. Text, kind, sender, headline, recipient or clock edits detach a mismatched image; preparation changes clear all attachments and acceptances. Images can be reviewed and attached with AI disabled. Frozen packages cannot regenerate or replace their images.
- Freeze verifies exact ready image references and bytes. The immutable package and release content hashes include image identity, SHA-256 and recipient roles. Release snapshots project only eligible image references/titles into each selected recipient's delivery, never job prompts or facilitator fields. Authenticated `GET /api/artefact-images/:id` permits the owning facilitator or an assigned participant with that exact released image in their inbox. It is not a public/static URL, uses `no-store`, and unreleased, future and other-role images remain unavailable.

The released text remains the evidence for interpretation and reporting. A console transcript is inert story content, not a command or evidence of execution.

## Running the exercise

### Starting arrangements and briefing

The package binds profile revision/hash, briefing revision, common references, role briefings and gap dispositions. An assigned participant can read the common briefing, the shared references and their own role briefing from the draft state onwards. Other roles' briefings, facilitator notes, gap dispositions and unreleased injects are never projected. Start requires the exact confirmed profile, the facilitator's briefing/gap/simulation acknowledgement, no package hold and a participant assigned to every package role. It stores one preparation record bound to the package hash, assignment hash and briefing revision. Approval, release, follow-up choice and resume check that binding again; a changed package or assignment needs a reviewed new revision and run, not in-place repair. The operational skeleton stays unplayable through its `development-skeleton` kind and explicit hold.

The [Cyber Trust map](cyber-trust.md#incident-response) helps the SME practise towards Promoter. The SME owns its self-assessment, including AI risk. A role assignment is not proof that the appropriate people attended or that a contact route works.

### Approval and release

| Decision | Server check | Effect |
| --- | --- | --- |
| Approve | Active run, current next update, exact version, content, assignments and recipients. | Saves a specific approval, not a delivery. |
| Release | Rechecks the authority, preparation, state, revision, approved package and update hashes, assignments, recipients and eligibility **inside the write transaction**. | Writes the release, recipient messages, assessment exclusions, activity and command receipt together. |
| Pause or resume | Facilitator authority and current run revision. | Blocks new outcome writes during pause. A prior unused approval is no longer current. Review and approve again. |
| Retry an uncertain command | Same actor, membership, operation, key and payload. | Returns the recorded result of a committed command rather than delivering it twice. After reload, check authoritative state before acting. |

[ExerciseService](../src/server/exercise-service.ts) determines the next eligible update. [ExerciseStore](../src/server/exercise-store.ts) restricts inbox reads to recipients. A participant receives no future or other-role update, facilitator note, assessment mapping or approval record. A release proves that content was made available, not that it was read.

The [browser workspace](../src/ui/use-exercise-workspace.ts) refreshes visible exercise reads every five seconds and on focus. It does not rely on a push stream. An uncertain command retains its payload for explicit retry. Access loss clears private views. Navigation guards protect unsaved input, but browser drafts are not durable records.

### Reading an exercise update

For the current branching implementation, see [ADR-056](DECISIONS.md#adr-056---evidence-based-branches-and-stakeholder-coverage) and the [CSA role map](research/cyber-trust-exercise-roles.md). The stored package determines the triggers shown to its facilitator and the exact text shown to each recipient. The four typical stakeholder functions guide briefing review; the existing three player identities and their separate evidence projections remain unchanged.

The app keeps its structured records and writes separate sentences for the people reading them. New drafts record their wording version. Older drafts still compile with their original wording so a wording change cannot invalidate an approval or change a release.

For an older generated update, the participant inbox can also return a reading copy. The server checks the saved package, profile version, recipient and delivered text. It replaces only the known section written by the app for that role. It does not parse a person's email to decide what is a fact. If the records do not match, the inbox returns the original without a reading copy. Reports and quotations still use the saved record. See the [writing guide](writing-for-exercise-teams.md) for examples.

### One-position outcome foundations

The same [outcome rules](../src/server/outcome-service.ts) serve the one-update example and the generated technical exercise. One run is one responding team. An assigned team member can revise the agreed response even when their own inbox differs. This shares the submitted decision, not another role's message. Participants should not copy restricted material into the shared reply.

| Record | Minimum boundary to preserve |
| --- | --- |
| Agreed response revision | Immutable identity, released evidence, responding unit and membership binding, authenticated submitter, server time, agreed actions/rationale and optional information requests. Keep proposed actions distinct from observed exercise events. Corrections append; an incomplete response is still evidence. |
| Facilitator disposition | Exact response revision or explicit no-response finding, actor/time, attributed observations and unresolved-gap text. `reviewed`, `clarification-required` or `hold` is a facilitator disposition, not a grade or recovery verdict. |
| Position closure | Exact current disposition/response references, facilitator rationale and carried gaps. An older assessment cannot close a newer answer. An unanswered position needs an explicit finding, not a fabricated answer or automatic success. |
| Run completion | Explicit facilitator event referencing the required closures. Last release is not completion; completion does not establish successful incident recovery. |

Each [response and review field](../src/ui/response-form.tsx) allows 3,000 characters. The final 100 count down. An over-limit paste leaves the existing draft intact. If nobody answers, record that explicitly rather than inventing a response. A facilitator's [clarification](../src/server/clarification-service.ts) records a question and sourced answer or unknown while the update is open; it does not send the clarification to participants.

### Follow-up selection

The current package has five main updates, with two reviewed alternatives at each of decisions 2, 3 and 5. **Eleven prepared** entries yield **eight deliveries** when the facilitator sends one alternative per decision. In ClassHub the three follow-ups are information only: the facilitator acknowledges them, leaving five team response rounds. A follow-up that requests a new action instead requires a response and closure.

The facilitator closes the parent, [chooses one follow-up and records why](../src/ui/follow-up-choice.tsx), then approves and releases it. Changing the selection before delivery invalidates the prior approval. The unused alternative never enters a participant inbox. After the selected follow-up closes, play returns to the next main update or an explicit completion.

[Recipient coverage](../src/server/exercise-service.ts) comes from the frozen plan's action and question keys for this exact main update or follow-up. The facilitator sees a preview, not a client override. Release rechecks approval and records exclusions from the selected roles. The shared [interpretation source](../src/server/interpretation-service.ts) verifies delivered text, limits actions and criteria by key and supplies follow-up triggers only if the decision was asked. A response with no assessable actions can still be closed manually. The participant inbox never contains the assessment mapping or exclusion list.

### Evidence for follow-up advice

The [source check](../src/server/interpretation-source.ts) binds the response, released questions, eligible criteria, package and assignments. No delivered decision question means no advice. At selection, the latest facilitator review for the release must still match that source. An unreviewed attempt is not a review. A later rejection or stale review leaves the facilitator free to choose without reviving an older recommendation. Past choices retain their original review references.

For jobs matching the current containment, minimum-service or restoration trigger pair, the [interpretation recipe](../src/server/interpretation-content.ts) asks for [condition evidence](../src/server/branch-assessment.ts), not a follow-up ID. Version 5 introduced this check. Version 6 distinguishes responsibility and review timing from approval. Version 7 keeps that distinction and separates team agreement from external claims for the same applicable review criterion. The server resolves the exact approved trigger texts to their IDs, independent of order or letter. A proposal may meet the narrower trigger even when broader action coverage is partial. The provider's original checks are preserved on the interpretation record, separate from the editable assessment, review and actual selection. They are not participant statements or automatic AAR findings.

Version 8 asks for specific evidence of a proposed step where the current review-plan or restored-work action and criterion are delivered. Version 9 applies when the current restored-work and service-safety checks are both asked. It distinguishes those checks from one another and from permission for normal use. Selection depends on the actual action and criterion, not the participant's words or position number. It changes instructions, not returned labels.

Internal file-outage drafts use `decision-evidence-5` with a plan and `decision-evidence-6` for practice without one. Both specify the decision maker for restricting connections at `scope-request`. In the no-plan wording a contact route does not establish permission or a reply. Existing drafts keep their wording. Interpretation version 10 distinguishes this contact from another caller, diagnosis from preservation, and checking recovered records from checking a backup. Version 11 distinguishes minimum-service conditions from a separate safety check. A new assessment that explicitly contradicts isolation authority yet gives credit for that authority is rejected, not silently relabelled. When all branch conditions are supported but another action is missing or unclear, the facilitator sees the open check alongside the unchanged suggestion.

The [AI helper](../src/server/subscription-worker.ts) and completion service use the stored job version. Earlier jobs and unmatched criteria retain their recipes. Update the AI helper and app together after pending work finishes. There is no additional call, paid fallback, automatic review, selection or release.

## Recording and reviewing decisions

### Interpretation and AAR boundary

The [record service](../src/server/record-report-service.ts) captures a completed generated run without AI. The report ID and hash identify a fixed set of records. Saving another copy after a [debrief](../src/server/debrief-service.ts) or a reviewed interpretation does not alter an earlier copy. The after-action report (AAR) is a separate draft against a selected copy.

| Operation | Input boundary | Persisted proposal/review boundary |
| --- | --- | --- |
| Interpret one response | Released questions, eligible criteria, response fields and applicable follow-up conditions. | Source-bound quotations and proposed assessment. The facilitator may accept, edit, reject or proceed manually. |
| Capture exercise record | Releases, selections, responses, closures, activity, clarifications, debrief and eligible reviewed analysis. | Immutable timeline and objective views. Exercise time comes from release text; recorded time is the app timestamp. |
| Draft AAR | Selected immutable report ID/hash. The model sees either the objectives, five final responses and matching reviews, or the full report including reviewed interpretations. Neither input includes private trial transcripts, unreviewed output or the full profile. | Three objective sections with source-attributed findings and resolvable record/field quotations; proposed improvements with blank owners; snapshot identity, attempt usage/limits and facilitator review |
| Review the report | Accept or edit a proposal; use a manual override only when there is none. Rejection needs a reason but no accepted output. | Non-rejected output requires a cited finding. A response ID or timestamp is not team testimony. Unreviewed or rejected analysis cannot support a finding. Assignment is not proof of completion. |
| Download a [private worksheet](../src/server/aar-worksheet.ts) | Facilitator only. `POST .../aars/worksheet` takes the saved record ID/hash and optional report ID/hash. Verify the locked package, role messages and approved criteria on the played route. | Plain text, no database write, AI call or review change. Only saved evidence and the selected report version; no findings from a rejected report. Distinguish an unasked question, no answer and no reviewed judgement. |

The [interpretation service](../src/server/interpretation-service.ts) excludes stale advice after a response revision. A facilitator review cannot rewrite a closure. Reviewed analysis is labelled separately from exercise events. The app does not import private rehearsal transcripts. A valid quotation establishes what was said, not that the claimed action occurred.

### Full-record AAR

[Version 10](../src/server/aar-content.ts) indexes closing team replies in release order. It asks for each complete action and any material supporting fields. The service validates the original proposal and [checks the closure chain](../src/contracts/aar-responses.ts). For any missing or incomplete team-decision action it attaches only the closing response ID in `decisionContext`. The provider schema excludes this field. The displayed text comes from that snapshot, never from a model-generated summary. An edited review can retain an ordered subset of these references only. No context is backfilled into older jobs.

The [coverage calculation](../src/contracts/aar-review-checks.ts) counts distinct final team replies cited in findings. A complete action and a short excerpt from a team field each count once; a context reference alone does not count. The brief uses the latest closing action cited or kept as context. The [private worksheet](../src/server/aar-worksheet.ts) includes every closing reply independently of that selection.

Version 11 retains the index and challenges explicit bypasses. A new record from a package marked as response practice includes `practiceLimit`. No written plan was supplied for review: the report must not assume one exists, is absent or was followed. This boundary travels with the saved record, worksheet and printed review. It is not added to historical records.

Version 12 requests all three original team fields per closing reply and separates the earlier position, later decision and missing result. The model still selects evidence. No missing reason or request is filled in as if the model had cited it. Saved versions keep their original instructions.

Version 13 (`record-only-aar-13`) identifies each dated closing point explicitly. The review workspace checks for a citation of the whole point connected to a nonblank proposal. A missing link prompts a check, not an automatic finding. The facilitator can add or complete an action without another generation request. A citation is evidence of coverage, not proof of resolution.

### Final-response AAR

[ADR-060](DECISIONS.md#adr-060---attach-final-responses-before-reviewing-the-draft) adds a scope, not a second report store. [Selection](../src/contracts/aar-responses.ts) follows each closure to its reviewed disposition and final team response within the same release. Information-only acknowledgements are not decisions. Ineligible records (including unanswered releases) never silently fall back to sending a wider scope. The [draft adapter](../src/server/aar-responses.ts) checks the snapshot hash, sends the objectives and five sets of original fields without record identifiers, and resolves the per-round decisions and questions against that same source. Nonempty team fields are cited in full. A substantive open point and its observation are quoted together; a review without an open point remains available as context. Blank or standalone no-issue placeholders do not prompt a question. No model-generated record IDs, ownership, quoted evidence or approval are accepted. The ordinary report and review checks run after expansion.

The AI helper accepts both **Final responses** and **Full exercise record**. These are choices about the evidence sent, not a choice of provider. The app checks the destination at request, claim and completion. The review endpoint alone accepts up to 512,000 bytes for edits containing the 25 original fields and up to five repeated team fields in multibyte text. Individual limits and source checks are unchanged.

Hosted version 2 distinguished what was undecided then from what still needs checking after a later decision. Version 3 added `challenge` for an explicit bypass or an unsupported promise. The app puts these replies under improvements, linking the follow-up question to both the reply and its open point when there is one. Hosted `final-responses-aar-4` jobs also constrain each non-empty check to one short question. A truncated question is rejected, not repaired. Earlier jobs and the local recipe keep their original instructions. Compare the [matched trial](evaluation/classhub-repeat.md#report-drafts) with the [varied-team results](evaluation/varied-teams.md).

For hosted `final-responses-aar-5` an additional selector can link a closing note to one whole team field under the same objective. The provider sees the same evidence as version 4. The schema lists permitted references; the server derives and checks those references again. Blank points and exercise gaps allow only `none`. The chosen field gives a dated note context, not another assessment. The worksheet, editor and print view derive the relative update labels from the citations, including after an edit. The facilitator can inspect requests and open points across objectives in the workspace without adding them to the printout. See the [paired comparison](evaluation/irp-aar-pairs.md).

Hosted `final-responses-aar-6` also permits one related team field from a different objective on a proposal tied to a closing point. The server checks the reference and exact evidence against the saved record. The editor can remove it. Worksheet and print include linked context, not an extra finding or grade. Local checks flag some unsupported claims about elapsed reviews, tests or IT changes; the reviewer must still decide whether two passages concern the same decision. See the [three-way review](evaluation/irp-aar-three-way.md).

### Report review

Before accepting, compare each claim with its linked source and closing note. The [review checks](../src/contracts/aar-review-checks.ts) flag specific risks, including a dropped condition, superseded evidence or an unsupported claim of approval. An absence of alerts is not an independent assessment. The facilitator can [edit the draft](../src/ui/aar-workspace.tsx), move a decision while retaining evidence, write a report manually and [print a reviewed copy](../src/ui/aar-print.tsx). None of these operations reopens the exercise.

## AI jobs and failure handling

The [Docker setup](../compose.yaml) defaults to AI off (`false`). For an authorised trial with fictional data, `codex-subscription` enables the hosted tasks. A prepared package needs no AI helper for delivery. Failure does not switch destination, retry the request or broaden the data sent.

### Review before sending

The source workspace opens on the optional IRP. Importing one opens the organiser interview for a draft with an aim unless the interview has already been applied. Only accepted facts citing that IRP appear in the interview reference list. Other documents remain separate, and the briefing still needs an explicit plan selection when plans exist.

Saving an interview does not import the conversation. The [intake service](../src/server/intake-service.ts) stores notes in the facilitator's versioned draft. On explicit review it reconstructs a setup source from the required shared-files fields not already covered and the selected summaries (Q1-3 and Q8-16 only). In written-account mode it omits the profile fields, even if filled earlier, and accepts no entities or claims from the summaries. It rejects duplicate questions, out-of-tier entries and ineligible summaries. The tier, note fields and past revisions are not copied into the profile, source passages or exercise. Retyping those details into shared fields will disclose them. Local draft history still needs protection.

For extraction, generation, image requests, interpretation and both report scopes the facilitator browser first posts the same command to its `/preview` endpoint. The [review dialog](../src/ui/ai-review.tsx) receives the destination, model, task instruction, data in the prompt, complete application prompt and reply schema where applicable. The preview makes no provider call. [The server](../src/server/ai-review.ts) binds the response to the actor, command and displayed request. Sending supplies that hash in `x-ttx-ai-review`. The service rechecks it in the queue transaction; a changed request needs a new preview. Idempotent retries return the existing job. A preview does not authorise a release or prove that someone read it. This is an application gate, not network inspection. Separate operator scripts and the worker remain trusted.

The exercise request's `family-actions-3` schema limits questions, expected actions and criteria on main and alternative entries to the chosen scenario and reviewed wording. It retains role, service and system ID restrictions. The preview, queued draft and worker use the same version. Older queued jobs without this field use `profile-entities-2`; earlier `family-notes-1` evidence remains readable. The server still checks the returned plan against the profile and scenario, even if the provider ignores the schema.

New internally supported and supplier-led drafts, with or without a plan, distinguish a contact route from approval or a reply. The [generation recipe](../src/server/generation-content.ts) records `decision-evidence-6` for internal support and `supplier-practice-1` for all supplier-led scenarios, including payments. The payment question asks whom to contact to verify the request; the internal restriction question asks whom to contact for a decision. The separate preparation step determines whether the briefing names a plan. Earlier packages retain their own wording. Where the delivered criteria ask about service safeguards, [interpretation version 12](../src/server/interpretation-content.ts) considers the actual transaction check separately from backup testing. These distinctions were exercised with [four interview cases](evaluation/interview-app.md).

For the payment notification pair, [interpretation version 13](../src/server/branch-assessment.ts) checks the audience, who owns the update and who handles the bank contact separately. It applies only when both exact criteria were delivered. The coordinator need not be the eventual external spokesperson. Earlier requests retain their original schema and evidence.

For the internal [backup and timing criteria](../src/server/exercise-wording.ts), [version 14](../src/server/interpretation-content.ts) matches the exact delivered action and criterion, not the update number, team wording or presence of a restart decision. The same instructions distinguish checking a source copy's protection from testing elsewhere, and a service commitment from an IT estimate. A transaction hold is assessed separately from the system state. The existing evidence, follow-up, approval and manual review contracts are unchanged. These are instructions for proposed labels, not automatic verification of meaning. Earlier receipts still replay with their stored instructions. See the [grading review](evaluation/grading-review.md).

For the current minimum-service question with the exact working-set follow-ups, version 15 distinguished a checker who has yet to be assigned from a decision to skip verification. Version 16 also rejects a proposed grade that awards that action credit while reporting an explicit refusal to verify the records. The service displays a fixed explanation for this conflict or the existing isolation-authority conflict. It does not relay provider errors or rewrite proposals. A failure preserves the response and leaves the facilitator able to assess it manually.

[Version 17](../src/server/interpretation-content.ts) applies only to the matching normal-use criterion and restart follow-ups. The interpreter sees the released messages for this update, not earlier briefings or the private IRP. It distinguishes a proposed approval step from proof that the named person has authority. A test restore or reconnection decision alone neither grants nor rules out that authority. If the proposal awards restart credit while also reporting an explicit bypass of checks or approval, the service rejects the proposal for manual review. It does not change the recorded reply or select a follow-up.

### Subscription extraction

With the subscription enabled, **Suggest items with AI** previews text from [all sources in the draft](../src/server/extraction-jobs.ts), including [reviewed guided answers](../src/server/intake-service.ts). **Send to ChatGPT** queues the request. Skipping file upload does not prevent that disclosure. The [extraction packet](../src/server/extraction-prompt.ts) uses version `sme-extraction-6` and a 160,000-byte limit. Schema checks, passage references, exact quotations and the original revision must match before the server saves pending candidates. Human review is still required. Manual reconciliation remains available after failure.

The [AI helper](../src/server/subscription-worker.ts) uses `docker exec -i` with a task-specific bridge, not an open API. Its modes are `extraction`, `packages`, `images`, `interpretations` and `aars`. The operator's sign-in stays on the host. The helper checks the Codex program at startup and before each job against an offline mock; text jobs do not expose tools to the model. The helper itself has Docker access and is trusted. This check is not an operating-system sandbox.

The [text adapter](../src/server/codex-extraction.ts) normally allows 180 seconds, 240 for generation. The database counts started attempts, including failures: 30 interpretations and three AI report drafts. Unknown usage stays unknown. The [extraction trial script](../scripts/test-subscription-intake.ts) writes its preview beside the private manifest and requires interactive confirmation before queueing. See [subscription setup](../README.md#chatgpt-subscription-extraction).

### Separate evaluation

The [Orchid test](evaluation/orchid-app.md) is not part of Figure 3 or the handover setup. A [native test worker](../src/server/local-aar.ts) used Qwen only to draft a report from five final responses and reviews. Its [configuration](../src/server/config.ts) is disabled by default and excluded from Docker. A separate test harness handled document intake, exercise writing and response interpretation. See the [test conditions and limits](local-aar.md).

## Integration and ownership

### Browser API contract

[TypeBox contracts](../src/contracts/) describe inputs and projections. Fastify validates requests; services check the session-derived actor, track, membership, ownership, current state and relevant revision. The app checks the host and the origin of writes. Error responses use `{ error: { code, message } }`, not raw diagnostics.

| Scope | Route families | Purpose |
| --- | --- | --- |
| [Identity and profile](../src/server/app.ts) | `/api/session`, `/api/me`, `/api/profiles`, `/api/profile-confirmations` | Session, visible revisions, activity and confirmation. |
| [Intakes](../src/server/intake-routes.ts) | `/api/intakes/:id` with sources, answers, interview, review, extract and confirm | Private, revision-bound source review. |
| [Packages](../src/server/generation-routes.ts) | `/api/packages/:id` with preparation, review, follow-ups, images and freeze | Private draft through package lock. [Image reads](../src/server/artefact-image-routes.ts) check delivery or ownership. |
| [Run](../src/server/exercise-routes.ts) | `/api/tracks/:track/runs/:runId` with review, briefing, inbox, activity, start, pause, resume, follow-ups, approvals and releases | Track and assignment checks on both reads and commands. |
| [Technical outcomes](../src/server/outcome-routes.ts) | Run suffixes `team-responses`, `outcomes`, `dispositions`, `closures`, `acknowledgements`, `complete` | Shared response history, review, closure and completion with separate permissions. |
| Technical evidence | `/api/tracks/technical/runs/:runId` with [interpretations](../src/server/interpretation-routes.ts), [clarifications](../src/server/clarification-service.ts), [debriefs](../src/server/debrief-service.ts), [record-reports](../src/server/record-report-routes.ts) and [aars](../src/server/aar-routes.ts) | Facilitator records, saved copies and report review. |

### Exercise-based implementation ownership

The technical owner maintains the UI, application services, contracts and integration checks. The operational owner works on the separate exercise. Agree shared contracts together. Do not copy technical rules into operational play or rely on hiding a control in React to enforce access.

### Operational development skeleton

The [operational fixture](../src/server/operational-fixture.ts) is a server-backed development example with an explicit hold. It does not enable operational play or grant technical permissions. See the [handoff](operational-handoff.md) and [verified scope](WORK.md#task-005---operational-development-skeleton).

### Next package contract boundary

Use the existing track, package, membership, recipient and command contracts where they fit. A future operational package still needs its own content, response rules, acceptance checks and owner review. Neither the five-position technical structure nor its approval is inherited automatically.

## Historical design references

The [decision register](DECISIONS.md) records earlier proposals. Use [PROJECT](PROJECT.md) for scope, [WORK](WORK.md) for dated evidence and the [quality plan](QUALITY.md) for verification. For the earlier design in full, use `git show c1889d7:docs/architecture.md`.

### Proposed reviewed follow-ups

The [October proposal](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/architecture.md#proposed-reviewed-follow-ups) is preserved for the earlier trial reports. The [implemented selection](#follow-up-selection) uses separately approved releases and a recorded facilitator choice, not generated responses during play.

### Bounded adaptation design - 24 September 2026

The [early coaching design](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/architecture.md#bounded-adaptation-design---24-september-2026) is not the current runtime. The [original diagram sources](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/tree/c1889d758d354ebf72064e44d20e25753c268861/docs/diagrams) and [earlier HTML figure](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/AI_TTX_Architecture.html) remain in Git history. See [figure maintenance](diagrams/current-storyboard.md#maintaining-the-figures) for the editable copies and their archives.
