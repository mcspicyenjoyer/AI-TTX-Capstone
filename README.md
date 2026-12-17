# AI-assisted TTX Platform

This platform helps a small or medium-sized business practise decisions about a cyber incident. In this tabletop exercise (TTX), a facilitator gives the team an incident update, such as a report that staff cannot open their working files. The team discusses what to do and why. No one takes a live system offline.

| Your role | Start here |
| --- | --- |
| Taking part | Read the [participant instructions](docs/user-guide.md#participant-instructions). You need your own access code, not Docker or an AI account. |
| Running the discussion | Follow the [facilitator walkthrough](docs/user-guide.md) using the SME02 network PDF and IRP. The [SME01 example](docs/organisation/example-sme-01/README.md) is retained for compatibility. |
| Setting up the system | Follow [Setup](#setup). Confirm which exercise and data your group should use before handing out access codes. |
| Demonstrating or handing over Form B | Open the [handover index](docs/handover/README.md) for the offline walkthrough, source inventory, operator check and evidence map. Do not give this repository to a blind reviewer. |
| Writing or reviewing material | Use [Writing for exercise teams](docs/writing-for-exercise-teams.md) for interface text, scenarios, reports and instructions. |

## Current state
**Form B:** the [17 December AI review](docs/evaluation/classhub-review-2026-12-17.md) supports a supervised demonstration and recommends changes before reuse. It is not an independent human evaluation. The [method](docs/evaluation/evaluation-methodology.md) and [validation report](docs/evaluation/validation-report.md) explain what was tested. Keep all results out of the [first and contextual judgements](docs/handover/README.md#human-evidence).

The [14 December ClassHub demonstration](docs/evaluation/validation-report.md#iteration-7-integrated-rehearsal) used two PDFs and scripted responses. A rejected live proposal required a separate offline correction. A [generation-only retest](docs/evaluation/validation-report.md#iteration-8-generation-retest) reached review without correction but was not played. The [15 December exercise](docs/evaluation/classhub-alignment-10.md) used a revised profile and two facilitator edits. The [9 December case](docs/evaluation/classhub-rehearsal-2026-12-09.md) and [November progress report](docs/evaluation/progress-report-2026-11-10.md) are earlier evidence.

The playable technical exercise has five main updates in a fixed order and three participant roles. After each of the three decisions, the facilitator chooses one of two reviewed follow-ups to send next, so one exercise delivers eight updates from a package of eleven. The facilitator checks the source documents, approves the exercise and decides when each update reaches each role. AI can suggest material, help review an answer and recommend a follow-up; it cannot choose or send the next update. After play, the facilitator can save a fixed copy of the discussion and check a draft after-action report (AAR) against it. The original one-update example is also available. See [verification and limits](docs/WORK.md#current-verification).

The user owns both frontend and backend for the technical exercise; the other worker owns the operational exercise. TTX Platform remains the shared, track-neutral product name. A separate operational account now opens a server-backed development fixture through the same track-aware application. It has no technical-review access and no playable operational scenario. Use the [operational handoff](docs/operational-handoff.md) to develop independently without duplicating the engine.

Optional subscription-generated PNGs for saved story messages are included in `main` following the image-branch merge. Explicit image attachment, inject acceptance, package freeze and recipient-specific release remain separate steps. Images do not replace the text or implement new technical evidence, branching or image interpretation. See [image setup](#story-image-generation) and [WORK](docs/WORK.md) for the separate demo instance and verification.

The project brief (Form B) sets the delivery requirements. The exercise keeps five main updates and adds two reviewed follow-ups at each decision, eleven entries in the package; the user reports that their supervisor accepted this reading on 30 November 2026. A rehearsal is not final acceptance. See the [source mapping](docs/PROJECT.md#form-b-traceability) and [next milestones](docs/WORK.md#next-milestones).

**Recorded demo state, 10 November:** [WORK](docs/WORK.md) records removal of the 3031, 3020 and 3030 demo containers, networks and application images, with their data volumes and private archives retained. These ports are not ready-to-use demonstration links. An operator must deliberately recreate the intended copy from its matching retained volume or archive, verify its profile binding and restart any required workers. The default fresh setup does not restore the saved rehearsal. This is the recorded removal state, not a fresh container-health check.

The historical 3031 dataset contains a completed five-position reference run, a reviewed AAR and a separate unfrozen draft for preparation/image demonstrations; after operator restoration and verification, use its [recorded demo route](docs/evaluation/full-demo-rehearsal-2026-11-05.md#suggested-demo-route). Earlier trial, not the 3031 dataset: Teralqen `package-15` is frozen and its three-agent trial is complete. The five user-approved interpretation reviews and fixed report are captured. After an authorised CLI re-audit/pin update, one valid AAR draft was saved for human review (2/3 calls used); its improvements remained proposals with owners blank. [AAR results](docs/evaluation/aar-results.md) record that trial's rejected first output, usage and limitations. Interpretation and AAR under [ADR-034](docs/DECISIONS.md#adr-034---bounded-interpretation-and-record-only-aar-at-five) do not change exercise outcomes. The follow-up engine is built and tested without AI ([ADR-049](docs/DECISIONS.md#adr-049---follow-ups-are-injects-the-facilitators-choice-is-its-own-record)); so are the information-only rule ([ADR-050](docs/DECISIONS.md#adr-050---follow-ups-are-for-information-unless-they-bring-a-new-action)) and the AI recommendation of an approved follow-up with a fake provider ([ADR-051](docs/DECISIONS.md#adr-051---the-interpretation-may-recommend-one-approved-follow-up-or-abstain)). Since [ADR-055](docs/DECISIONS.md#adr-055---generated-follow-ups-the-choice-screen-and-branching-records), generation writes the six follow-ups, the facilitator reviews them before locking, chooses one after each decision and acknowledges information-only ones, and the exercise record and AAR include them. The later [ClassHub rehearsal](docs/evaluation/classhub-rehearsal-2026-12-09.md) used subscription-generated follow-ups and a facilitator-reviewed package. Its draft AAR has not been approved. The exercise stays at five main injects under ADR-048. Extra intake and infrastructure expansion wait. See [delivery discipline](docs/WORK.md#delivery-discipline-after-the-26-october-review).

Use SME02's [network PDF and incident response plan](docs/user-guide.md#1-check-the-organisation) for the demonstration. Keep [SME01](docs/organisation/example-sme-01/README.md) for supplier-led compatibility checks. Selected sources have been used in the [five-position rehearsal](docs/evaluation/full-demo-rehearsal-2026-11-05.md); the folder itself is not an approved exercise, live profile export or independently validated reference pack. Its [research note](docs/research/technical-ttx-inputs-and-synthetic-pack.md) is advisory. Further company-detail expansion is deferred unless needed for Form B.

Historical design references: the [five-inject workflow](docs/diagrams/ttx-five-inject-workflow.svg), [editable scene](docs/diagrams/ttx-five-inject-workflow.excalidraw) and [PNG](docs/diagrams/ttx-five-inject-workflow.png) include deferred coaching/readiness features. The [nine-screen storyboard](docs/diagrams/ttx-screen-concepts.svg), [editable scene](docs/diagrams/ttx-screen-concepts.excalidraw) and [PNG](docs/diagrams/ttx-screen-concepts.png) also predate current scope. They are layout/design references, not baseline acceptance or implemented behaviour; use PROJECT and WORK for current direction.

The [editable ClassHub storyboard](https://www.figma.com/design/4oCPzxBPHnEpsp4qRz2YV3?node-id=13-3) shows the current nine screens, from the two source documents to the facilitator's after-action review. Panel 06 shows the leadership decision and shared response side by side. These are editable examples, not screenshots or an interactive prototype. See [figure notes and archives](docs/diagrams/current-storyboard.md).

The September and November designs are archived. The older local exports and HTML illustration do not synchronise with Figma. Use PROJECT for current scope.

## Start here
| Document | Authoritative purpose |
| --- | --- |
| [SME walkthrough](docs/user-guide.md) | Step-by-step use of the current prototype, with separate facilitator, participant and operator responsibilities |
| [Project](docs/PROJECT.md) | Form B scope mapping, authorised staging, terminology and constraints |
| [Architecture](docs/architecture.md) | Component responsibilities, data flow and planned runtime rules |
| [Decisions](docs/DECISIONS.md) | Accepted directions and unresolved choices |
| [Work](docs/WORK.md) | Current state, verification evidence and next bounded task |
| [Quality](docs/QUALITY.md) | Acceptance cases, software tests and AI evaluation |
| [Form B matrix](docs/form-b-alignment.md) | All twelve objectives and fourteen deliverables, linked to requirements and current gaps |
| [Cyber Trust map](docs/cyber-trust.md) | CSA clauses, self-assessment rows, exercise evidence and what the SME must verify |
| [Threat-pathway template](THREAT_PATHWAY_TEMPLATE.md) | Authoring aid for grounded scenario preparation, not an approved scenario or generator |
| [Operational handoff](docs/operational-handoff.md) | Runnable entry, shared API, contribution boundaries and local workflow |
| [Agent instructions](AGENTS.md) | Repository working rules |

Keep the existing lowercase `docs/architecture.md`; do not create a competing case-only filename.

## Setup
This is currently a local facilitator-operated prototype, not a self-service installation for SME participants. The operator manages the environment below; participants use separate browser sessions. The optional subscription path adds host-side requirements. Hosted/MSSP deployment and multi-device LAN access are not established by this setup.

Install Git and Docker Desktop with its Linux engine on each laptop (Docker Engine plus Compose on Linux). Clone this repository and run from its root:

```sh
docker compose up --build -d --wait
```

Open [the local application](http://localhost:3000). No host Node/npm install is required. The first build downloads the base image and locked npm packages; subsequent builds reuse Docker's cache. Ordinary builds run formatting, lint, type, deterministic test and build checks before creating the runtime image.

Retrieve the generated demo access codes locally, without putting them in Git or server logs:

```sh
docker compose exec app node dist/server/show-access.js
```

Sign in as `facilitator` to review the synthetic profile, expand its source evidence, acknowledge uncertainties and confirm the exact revision. Open **Exercises**, review the starting arrangements, tick the acknowledgement and select **Confirm briefing and start**, then approve the inject's exact revision/recipients, then release it. Approval and release are separate actions. Pause/resume invalidates an unused approval; review and approve again after resuming.

To prepare a new fictional example, open **Organisation sources** and state the decision to practise. Both the diagram and incident response plan are optional. **Guided answers** can establish an internally supported shared-files case without uploads or AI. Alternatively, review a plan alone, other supported documents or a written account. Keep any originals: the app stores cited passages, not the files. A reported practice does not verify an unseen plan. See the [walkthrough](docs/user-guide.md#1-check-the-organisation), [source limits](docs/architecture.md#bounded-source-intake), [evaluation guide](docs/evaluation/tabletop-evaluation-guide.md) and [AAR template](docs/evaluation/aar-template.md). AI is off by default.

Use `participant` in an isolated browser profile for briefing, inbox and the team response form. `observer` is also an assigned participant: it receives no inject body in this fixture but can see/revise the team's latest agreed response. This is shared team discussion, not permission to read another role's evidence. `operational` opens only the development workspace. None of those three accounts may review the technical profile or private facilitator evidence.

Submit agreed actions, rationale and optional information requests. The facilitator sees all revisions, records a disposition and explicitly closes the position before completing the run. A missing answer needs an explicit unanswered finding; closure and completion do not claim successful recovery. Pausing keeps unsent drafts in browser memory but freezes new outcome writes until resume. Use separate browser profiles for a one-laptop pilot; multiple tabs or incognito windows may share a login. The generated package supplies three local player accounts after target configuration. LAN/TLS access remains unimplemented and unapproved.

Codes are generated locally in `demo-access.json` and `demo-track-access.json` in the private data volume, not production authentication. Do not share facilitator codes with participants. Sessions end after eight hours or a server restart; saved evidence remains. Exercise-session expiry returns to sign-in; re-login does not retry commands. Visible exercise reads refresh every five seconds, respecting uncertain-command locks. Unsaved edits are not durable across reload/logout; saved intake revisions are. The app asks before a tab change, exercise switch or sign-out would discard unsaved input, and the browser warns before unload. Interrupted active runs recover paused and require explicit resume. Updating earlier databases adds schema v12 without replacing earlier records or codes. v10 adds AAR revisions and future clarification records alongside the immutable v9 report snapshots and v8 interpretations; v11 adds post-completion debrief entries; v12 adds image requests, history and PNG bytes. Back up the volume before upgrading a preview that holds real trial evidence. A database from an earlier build keeps its Step 0 table and records untouched; that withdrawn check is no longer read and no longer gates start or resume (ADR-053).

If port 3000 is occupied, set `TTX_PORT=3002` in an ignored `.env` using `.env.example` as the reference, then use localhost:3002. Host publication remains restricted to `127.0.0.1`.

```sh
docker compose stop
docker compose up -d --wait
docker compose logs --tail=30 app
```

`docker compose down` removes the container, not its named data volume. Do not use `docker compose down -v` or volume pruning unless intentionally deleting all saved exercise data and access codes.

### ChatGPT subscription extraction

Optional Windows-only local prototype. Requires Node 24.19, Docker Desktop, the Codex app and your own managed ChatGPT login. The Codex CLI may auto-update (ADR-039): `auto` selects the newest CLI the Codex app installed, and the worker re-runs the offline isolation audit on that exact binary at startup and before every job. A binary that fails the audit is never called; each worker report records the version and SHA-256 used. No credential file is copied or mounted into Docker, and no API key is used. Do not use this path for real organisational documents or a hosted multi-user service.

In PowerShell from the repository, with a free loopback port (the current preview uses 3011):

```powershell
npm ci
codex login status
$env:TTX_PORT = '3011'
$env:TTX_AI_ENABLED = 'codex-subscription'
docker compose -p ai-ttx-intake-preview up --build -d --wait
$codex = 'auto'  # or the full path to a codex.exe
$root = Join-Path $env:LOCALAPPDATA 'AI-TTX\subscription-worker'
node --import tsx scripts/check-codex-isolation.ts $codex "$root\audit"
node --import tsx src/server/subscription-worker.ts $codex "$root\runtime" ai-ttx-intake-preview-app-1
```

Leave the worker running. In **Organisation sources**, import only example material. **Suggest items with AI** sends all sources in the draft to the subscription provider after confirmation. Check the proposed items against their sources before accepting them. Look for duplicates, missing links and statements a source does not support. You can do the review without AI; changing a draft while a request is running makes the old result invalid.

Stop the worker with Ctrl+C. Restart it after recreating/restarting the app container. Unfinished jobs become interrupted, never automatically resubmitted; inspect the current draft before explicitly requesting another extraction. To disable, set `TTX_AI_ENABLED=false` and recreate the app without deleting its volume. See architecture for request/deadline/output limits. Worker attempt reports remain outside the repository in the runtime directory; do not publish account data or synthetic role-private evidence to participants.

### Five-inject generation

The historical demonstration used port 3031 and its own saved data. An operator must restore and check that copy before it is used. See the [operator handoff](docs/user-guide.md#step-3-ask-the-operator-to-select-the-confirmed-profile). As facilitator, open **Prepare the exercise** and check the organisation name. Use the version details to compare the profile ID, saved version ID and checksum with the selected profile. Do not rely on a name or revision number alone: an older copy on port 3011 also used Teralqen.

Before generating, the binding section shows whether the threat library's family applies to the confirmed profile, which service-to-system pathways are eligible, and the library's rules and references. After a proposal arrives, the review is split into Profile, Scenario, Pathway, Preparation and Injects steps (ADR-045). The **Pathway** step maps it for the facilitator only: entry-point hypotheses from confirmed access links, the target system, dependent services and their targets, recovery evidence, authority, supplier links and the non-fact gaps on the pathway, each with its claim ID and knowledge state. Hypotheses are planning aids; they are never written into the package or shown to players.

Organisation facts come from the confirmed profile. AI suggests an exercise story: private background for the facilitator, common background for the team and messages for each role. Review the **Briefing** and **Exercise updates**. Check who receives each message, when it arrives and what decision it asks for. Save changes and preview the role messages before accepting an update. Once all five are accepted, **Approve and lock package** creates the run. In **Exercises**, brief the team and approve each release separately. Neither AI review nor an after-action report advances play.

Run the existing worker in package mode with the same auto-selected or explicit CLI and ChatGPT login. This older-preview command names `ai-ttx-intake-preview-app-1`; substitute the operator-verified container name. A deliberately recreated `ttx-full-demo` copy uses `ttx-full-demo-app-1` and that mode's separate external worker directory as described under [story images](#story-image-generation). Do not start a worker against the removed container or an unintended dataset:

```powershell
$codex = 'auto'  # or the full path to a codex.exe
$root = Join-Path $env:LOCALAPPDATA 'AI-TTX\package-worker'
node --import tsx src/server/subscription-worker.ts $codex $root ai-ttx-intake-preview-app-1 packages
```

Append `once` to process one explicitly queued request and exit. Do not run extraction and package workers against the same worker directory. Generation is an explicit subscription-consuming action, not an ordinary test. A failed draft remains failed; another request is deliberate, not automatic. Raw source documents are not passed to this generator.

For a fresh local installation, place the operator-approved `package-target.json` in its external data directory before starting the app. Its app-owned contract is `PackageTargetSchema`: exact `profileId`, `profileRevisionId`, `profileHash`, the `reviewRevision` that produced the confirmed profile and its original `reviewHash`. Check the confirmed service-to-system dependency, three participants and the selected scenario's support requirements. In the ClassHub ransomware case, a confirmed internal role directly supports the system and time can be elapsed minutes. Supplier-led routes still need two linked suppliers and a dated reference with a time zone. Do not substitute the example fixture or copy a target without its matching confirmed database. The three generated-demo player usernames are `player-business`, `player-engineering`, `player-it`; the explicit `show-access` operator command reads their codes locally. Never paste codes into Git or shared reports.

**Why AppData?** The repository contains source, tests and progress documentation. The live database/access codes remain in the Docker named volume; host review reports, target metadata, model attempts and screenshots are under `%LOCALAPPDATA%\AI-TTX`. Keeping these outside the synchronised Git checkout prevents accidentally publishing uploads, private role evidence and credentials. AppData is a local runtime/evidence location, not a replacement for version-controlled project progress. Selected synthetic mini-fixtures and test summaries are committed.

### Story image generation

The historical full branch rehearsal used [port 3031](http://127.0.0.1:3031/), Compose project `ttx-full-demo`, with its own dataset and all five worker modes. WORK records removal of that runtime and the separate port-3030 storyline runtime on 10 November, while retaining their data. Recreate and verify the intended copy before using its local `show-access` command or starting workers; their access codes are not interchangeable. The earlier image-only project `ttx-images` was outside that removal and was previously recorded as stopped. Do not start both projects on port 3031. [WORK](docs/WORK.md) records dated checks and state, not an automatic readiness guarantee.

The image feature is now in `main`; merging source does not recreate a removed demo runtime. An operator must deliberately build/recreate the intended copy with its matching retained volume or restored archive. For an authorised image-enabled copy, use `TTX_AI_ENABLED=codex-subscription` and current `main`; preserve unrelated datasets rather than upgrading them merely to try images. Schema 12 requires a backup before upgrading an older database. PNGs travel with the private database archive, not Git. The four text-worker modes do not generate images; start a fifth, image-only worker against the verified copy, with its own directory:

```powershell
$root = Join-Path $env:LOCALAPPDATA 'AI-TTX\image-worker'
node --import tsx src/server/subscription-worker.ts auto $root YOUR_IMAGE_CONTAINER images
```

Replace `YOUR_IMAGE_CONTAINER` with the separate copy's container name. Append `once` to exit after one request. The worker runs its offline audit and managed ChatGPT login check before waiting. It must stay running for the UI request to complete; restart it after the app/Docker restarts. Only this mode enables native image generation, with no API key or paid fallback. Availability depends on the installed Codex CLI and subscription; failure leaves text-only preparation usable. The adapter currently expects the native PNG under the new thread's `%USERPROFILE%\.codex\generated_images` directory and fails closed if that contract changes.

In **Prepare the exercise**, choose an editable draft and an update with a saved message. Save the text before selecting **Generate image**, then confirm subscription use. Compare the image with the original message before selecting **Attach image**. Accept the update again before locking the package. **Remove image** keeps the text. If the message, recipients or exercise time change, the old image is detached. Changing the briefing clears all attachments.

One image request runs at a time, with ten requests per package including failures. There is no automatic retry or attachment. Images freeze with the package and are delivered only to their assigned roles when that inject is released. The text stays visible and remains the interpretation/report/AAR source; image fidelity is a human review, not an OCR guarantee. Ready images can still be reviewed/attached and exercises can run with AI disabled.

**PowerShell transcript** is also a story-message kind. Its image is an inert console screenshot of the saved text, not a script runner or evidence that commands ran. Review the wording and line breaks before generating, then compare the pixels with the saved transcript. No diagnostic finding, successful restore or real telemetry is inferred from the image.

After the operator recreates and verifies the complete branch demo, start each of `extraction`, `packages`, `interpretations`, `aars` and `images` against its confirmed container name (`ttx-full-demo-app-1` for the original Compose project), in separate external worker directories. Restart all five after restarting the app. Fresh intake confirmation does not automatically change the generation target: the operator must install the exact confirmed binding in `/data/package-target.json` and restart this copy before generating. Existing request caps still apply even when the subscription has capacity; preserve a private data export before preparing a new demo.

The [recorded rehearsal and demo route](docs/evaluation/full-demo-rehearsal-2026-11-05.md) identifies the completed reference run and a separate editable draft. Its second update contained a saved PowerShell message for image generation. If you restore this data in the current application, inspect the confirmed organisation in **Organisation sources** under **Review**. The **Organisation profile** page alone does not identify the profile chosen for a new exercise.

### Response interpretation

For a frozen generated package, open its run in **Exercises** as facilitator. Each position with a recorded response has an interpretation panel. Request AI interpretation or start a manual assessment. Compare action labels and quoted evidence, then explicitly accept, edit, reject or override with a reason. The saved AI proposal and review remain distinct. A changed response makes the old interpretation stale; review the new revision instead. Completed runs can be analysed without reopening or altering their recorded outcomes.

```powershell
$codex = 'auto'  # or the full path to a codex.exe
$root = Join-Path $env:LOCALAPPDATA 'AI-TTX\interpretation-worker'
node --import tsx src/server/subscription-worker.ts $codex $root ai-ttx-intake-preview-app-1 interpretations
```

Use a different worker directory from extraction/generation; run only the needed mode. Requests are explicit, not automatic. The milestone has a persistent thirty-started-attempt cap, including failures. Failure, timeout or unavailable usage is recorded; no paid fallback or automatic retry exists. Manual interpretation and the ordinary disposition/closure controls remain available with AI disabled or unavailable. A quote proves what the team wrote, not that approval, isolation or recovery occurred. Comparison normalises curly/straight quotes and whitespace only; original wording is retained. Participants cannot read the interpretation API or private review.

The bounded evaluation runner is `scripts/evaluate-interpretation.ts` (development, freeze, holdout, trial and report modes). It checks the unchanged corpus hashes, exact completed `package-15` binding and original run-record hash. Freeze the prompt/schema/validation recipe after development, before the single held-out pass. Do not rerun cases or change the labels to improve a score. Raw attempt evidence stays outside Git; the reviewed aggregate report belongs with project evaluation documentation. On this Codex installation, Windows redirects host evidence to the app cache; use WORK's verified on-disk path, and exclude all player `access.json` files and credential-bearing databases from report bundles.

### Exercise record (no AI)

Review the five trial interpretations in **Exercises > Exercise** first. Then open the completed exercise's **Exercise record** tab and choose **Save a copy of the exercise record**. The tab has **Debrief**, **Records** and **After-action review** sections. In **Records**, **By objective** and **Timeline** show the same immutable record; each record opens from a one-line summary, and every line keeps a clickable citation that carries the full record ID. Only current facilitator-reviewed interpretations are included and marked reviewed; rejected assessments are omitted but their review notes remain. Unreviewed and stale assessments are excluded. The report states that this trial's clarification answers are outside the app record; no private rehearsal files are imported.

After the run is completed, use **Debrief** at the top of the tab to record a summary of participant feedback (naming the participants), your observations and exercise-design limitations. Entries are append-only and appear only in snapshots captured afterwards. Capture again after further review or a debrief to create a new snapshot; select an earlier snapshot to inspect its unchanged content/hash. A network-uncertain capture exposes an explicit retry for that same snapshot, not a new AI request. The report is facilitator-only and does not reopen the completed run. It contains recorded text and attributed reviews, not AI-drafted strengths, areas for improvement or improvement actions. Those are drafted separately from the selected snapshot within the three-call limit below.

New captures show an **Exercise clock** next to each release, response, disposition and closure, with release citations. Related records use their release position's elapsed minutes/time, not an asserted time when an action happened. **Recorded** identifies the separate app timestamp. Reviewed interpretations appear as **Post-exercise analysis**, not exercise events. Missing or conflicting clock evidence stays unavailable; old snapshots are not rewritten.

### Snapshot-bound AAR

In **Exercises > Exercise record > After-action review**, select the verified snapshot, then choose **Draft report with AI**. The AI request is bound to that exact ID/hash; later interpretation reviews or captures cannot alter it. The same subscription worker supports an AAR-only mode:

```powershell
$codex = 'auto'  # or the full path to a codex.exe
$root = Join-Path $env:LOCALAPPDATA 'AI-TTX\aar-worker'
node --import tsx src/server/subscription-worker.ts $codex $root ai-ttx-intake-preview-app-1 aars once
```

Run only the needed worker mode, with its own external directory. `$codex = 'auto'` follows Codex updates; every job first passes the offline isolation audit on the binary it will call. The milestone cap is three started AAR attempts, including failures, invalid output and timeouts. Unknown usage is shown as unknown, not zero. No paid fallback or automatic retry. **Write report yourself** remains available without a provider. Every finding quotes a captured record field with clickable IDs; the application rejects unresolvable citations, invented excerpts, invalid attribution and unsupported gap origins. AI drafts leave improvement owners blank. When you edit the draft you may assign an owner from the run's confirmed people and set a due date; assignment is not completion. AAR text is escaped, not executed as HTML. Quote validity does not prove a correct interpretation or capability: inspect evidence and explicitly accept, edit, reject or save a manual override with a review rationale.

During a future active generated run, **Questions and answers** records the participant question and its answer against the current open release, with confirmed claim IDs. Unknown answers remain `not known at this time`. Logging does not send an answer to participants. Completed runs cannot be backfilled; this trial's private clarification answers remain outside its record and AAR evidence.

### Verification commands

```sh
docker build --target verify -t ai-ttx-verify:local .
docker build --target browser-tests -t ai-ttx-browser-tests:local .
docker run --rm --network none ai-ttx-browser-tests:local
```

The optional browser-test image downloads Chromium and OS dependencies. Profile, exercise and real-server-restart tests use separate temporary databases and loopback servers, not demonstration volumes. Tests require no live AI or external delivery. The runtime image contains neither those browsers nor the test suite. For source changes, rebuild with `docker compose up --build -d --wait`; no source mount or host credential directory is required.

### Moving laptops

Git carries the code: commit and push on one laptop, pull on the other, and run the same startup command. Saved progress (the database, its dated backups and the access codes) lives in the project's Docker volume and does **not** travel with Git. Keep it out of Git: it holds sign-in codes, Git cannot merge two copies of a database, and the repository rules keep runtime records out of version control. Size is not the obstacle; the preview volume compresses to about 3 MB.

Move it as one archive instead, outside the repository (USB drive or a private cloud folder). On the laptop you are leaving:

```powershell
docker compose -p ai-ttx-intake-preview stop
node --import tsx scripts/data-transfer.ts export ai-ttx-intake-preview "$env:LOCALAPPDATA\AI-TTX\transfers"
```

This writes `<project>-data-<time>.tgz` and a `.tgz.json` manifest with its SHA-256 and the exporting commit. Copy both files. On the other laptop, pull the same or a newer commit, start the project once so its image and volume exist, stop it, then import:

```powershell
$env:TTX_PORT = '3011'
docker compose -p ai-ttx-intake-preview up --build -d --wait
docker compose -p ai-ttx-intake-preview stop
node --import tsx scripts/data-transfer.ts import ai-ttx-intake-preview "<path>\ai-ttx-intake-preview-data-<time>.tgz" --replace
docker compose -p ai-ttx-intake-preview up -d --wait
```

Import checks the archive against its manifest, saves whatever the volume held before into a new archive next to it, restores the files and runs a database integrity check. It refuses to run while the app is using the volume, refuses an archive path inside the repository, and needs `--replace` to overwrite. Older code cannot open a database written by newer code, so keep both laptops on the same commit and move the data in one direction at a time. Live AI also needs the Codex app signed in on that laptop. Docker engine permissions and organisational approval still apply on the destination laptop.
### Live AI on the storyline demo

The historical storyline copy used Compose project `ttx-storyline` and port 3030; its runtime removal is recorded above. The following is an explicit recreation/setup procedure, not evidence that the copy is running. Preserve and use its matching retained volume, or import the intended archive first. A transferred archive restores saved progress, not the other laptop's Codex login, environment settings or worker processes. After verifying that data and the current code, enable requests on the authorised copy:

```powershell
$env:TTX_PORT = '3030'
$env:TTX_AI_ENABLED = 'codex-subscription'
docker compose -p ttx-storyline up --build -d --wait
```

Sign into Codex on that laptop. Start the following in four separate PowerShell terminals from the repository, using `extraction`, `packages`, `interpretations` and `aars` respectively for `$mode`. Leave each worker running. Each uses its own external directory, passes the offline audit and waits for an explicit UI request; do not start workers against queued jobs unless those calls are intended.

```powershell
$mode = 'packages'
$root = Join-Path $env:LOCALAPPDATA "AI-TTX\live-demo-workers\$mode"
node --import tsx src/server/subscription-worker.ts auto $root ttx-storyline-app-1 $mode
```

Open `http://127.0.0.1:3030/`. Restart the workers after the app/Docker restarts. Existing generation/interpretation/AAR caps remain unchanged; enabling AI does not grant unlimited requests or approve the draft. Setting `TTX_AI_ENABLED=false` and recreating the container blocks new AI requests while keeping saved records and manual play available. Do not enable this on the port-3011 fallback merely to run the storyline demo.

## Source material and data
The authoritative product brief is the local `references/GPT_ICT4011_Form_B_AI_Assisted_TTX.docx`, supplied in the primary checkout and reviewed on 4 October 2026. PROJECT records its source identity and requirement mapping. It remains ignored and is not copied into this worktree. Its presence, and that of other reference material, is not approval to redistribute, commit or transmit it to a provider.

The planning publication includes the architecture illustration and repository planning/configuration files. Original briefs, supervisor slides, PDFs and research/reference packs remain local; links to those materials require a local copy and will not resolve in a plans-only checkout. The user-supplied `references/` folder is ignored by Git and remains available for local review.

Use synthetic organisational context and exercise content throughout the prototype, including demonstrations and evaluations. Keep credentials, uploads, session databases and sensitive exports outside Git and synchronised source directories. Ignore rules are not access controls.

Public-hosting suitability needs the owner's school/hosting-organisation review. Git metadata, historical documentation and linked design services can identify contributors even when exercise fixtures are synthetic. This checkpoint does not assert a whole-history secrets audit, change repository visibility or rewrite identities/history.
