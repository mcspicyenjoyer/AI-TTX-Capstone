# AI-assisted TTX Platform

A facilitator runs a technical tabletop exercise (TTX) with a small or medium-sized business. The team discusses what it would do during a cyber incident. The platform records the decisions, not changes to live systems.

| Your task | Start here |
| --- | --- |
| Take part | [Participant instructions](docs/user-guide.md#participant-instructions). You need a separate browser session and your own access code. |
| Lead the exercise | [Facilitator walkthrough](docs/user-guide.md), [evaluation guide](docs/evaluation/tabletop-evaluation-guide.md) and [after-action template](docs/evaluation/aar-template.md). |
| Set up one laptop | [Quick start](#setup) or the [operator guide](docs/handover/operator-guide.md) for a separate installation and delivery check. |
| Present or assess the project | [Form B evidence map](docs/form-b-alignment.md), [Circular F2 assessment review](docs/handover/circular-f2.md) and [handover pack](docs/handover/README.md), including an offline presentation. Keep outcomes away from reviewers until they return both judgements. |
| Understand the design | [Architecture](docs/architecture.md), [report figure](AI_TTX_Architecture.html) ([Figma](https://www.figma.com/design/4oCPzxBPHnEpsp4qRz2YV3?node-id=24-632)) and [ClassHub storyboard](https://www.figma.com/design/4oCPzxBPHnEpsp4qRz2YV3?node-id=13-3). Open the HTML locally for SVG and PNG export. |

## Current state

**A prepared exercise can run without AI.** For a new generated package, the facilitator reviews the sources and the operator selects the confirmed profile version. The facilitator checks the scenario, roles, questions and follow-ups before locking the package. Locking does not start play. Approving an update does not send it.

The [ClassHub example](docs/handover/README.md#example-inputs) has **11 prepared entries, 8 deliveries and 5 team responses**. Five main updates include three decisions with two alternatives each. At each decision the facilitator selects one follow-up, then approves and releases it separately. The three follow-ups in this example are for information. AI cannot choose or send an update.

After play, the facilitator can [check the rubric and download a private worksheet](docs/evaluation/tabletop-evaluation-guide.md#check-each-run) from the saved record without AI. The [repeatability study](docs/evaluation/classhub-repeat.md) shows why correct labels and complete quotations still need human review.

The [four in-app interview examples](docs/evaluation/interview-app.md) and [earlier varied-team trial](docs/evaluation/varied-teams.md) include fictional exercises prepared without a plan or diagram. [What still leaves the computer](docs/evaluation/guided-ai-risk.md) depends on the task, not just whether a file was uploaded.

The [14 December demonstration](docs/evaluation/validation-report.md#iteration-7-integrated-rehearsal) used two PDFs, scripted responses and an offline correction after a rejected proposal. The [15 December retest](docs/evaluation/classhub-alignment-10.md) and [Orchid reporting tests](docs/evaluation/orchid-app.md) are separate evidence. The [17 December AI review](docs/evaluation/classhub-review-2026-12-17.md) supports supervised demonstration, not independent evaluation or report approval. See [current checks and remaining work](docs/WORK.md).

The [screen examples](docs/diagrams/current-storyboard.md) illustrate the workflow. They are not screenshots of the assessed run. Discussion can support practice towards [Cyber Trust Promoter](docs/cyber-trust.md). The SME owns its assessment, including AI risk.

## Setup

Use a local machine with Git and Docker Desktop (Linux engine) or Docker Engine with Compose on Linux. Check that `TTX_AI_ENABLED` is unset or `false`. From the repository root, start the app with AI off. The first build downloads dependencies and runs the verification stage.

```sh
docker compose up --build -d --wait
docker compose exec app node dist/server/show-access.js
```

Open [localhost:3000](http://localhost:3000). Read access codes privately. If the port is busy set `TTX_PORT=3002` in an ignored `.env` and open [localhost:3002](http://localhost:3002) instead. Do not expose the prototype on a LAN.

**Fresh installation:** unless the operator has selected a different package profile, the facilitator starts with **Merlion Education Tampines**. Review the sources, confirm the profile and open the [ClassHub example](docs/user-guide.md#1-check-the-organisation). This is an editable, offline draft with no team replies or prior approvals. It does not replay the historical demonstration. Use the separate [one-update delivery check](docs/handover/operator-guide.md#check-delivery) to test the inbox. Use separate browser profiles, not two tabs sharing a login.

| Account | Access |
| --- | --- |
| `facilitator` | Confirm the profile, check the briefing, start, approve exact recipients and send. Review, close and complete explicitly. |
| `participant` | One-update delivery check: view the briefing and releases for this role. Submit or revise the team's shared response. |
| `observer` | Team member in the one-update delivery check. Can revise the shared response but receives no update body. |
| `player-business`, `player-engineering`, `player-it` | For ClassHub, use the package accounts for leadership, service operations and IT respectively, not the delivery-check accounts. |
| `operational` | [Separate development sample](docs/operational-handoff.md). No technical exercise access or playable operational scenario. |

For a new organisation choose **Start with your own sources**. Name the fictional organisation and select a goal, or choose **Other** to write your own. **Incident response plan** opens first. Check the cited plan statements, then use the [17 guiding questions](docs/user-guide.md#optional-interview) to confirm gaps or changes. Both steps are optional. Put diagrams and continuity, impact or recovery documents in **Other documents** only when they matter. Without a plan, use the interview, **Guided answers** or **Written account** for response practice. The assessed ClassHub case still uses the [network PDF and IRP v1.2](docs/user-guide.md#1-check-the-organisation). Keep the originals: the app saves cited passages, not uploaded files. [SME01](docs/organisation/example-sme-01/README.md) is the separate supplier-led compatibility case.

### Stop and recover

```sh
docker compose stop
docker compose up -d --wait
docker compose logs --tail=30 app
```

One app owns its data directory. Back it up before upgrading. A restart ends sessions and pauses interrupted active runs. Sign in again, check the run and recipients, resume and approve again. Use **Retry the last action** for an uncertain result, not a fresh send. Unsaved browser drafts do not survive reload. Keep the named volume: `docker compose down -v` would delete its records and access codes.

## Optional AI

**Use fictional material only.** Do not upload real plans, diagrams or extracts, even after redaction. A diagram with the names removed can still reveal which services depend on the same system. For private plans, use a fictional case and [compare the discussion with the plan privately](docs/user-guide.md#before-you-begin).

The operator starts the exercise with AI off or configures the hosted service for an authorised trial. The facilitator requests each task. The app never switches to another AI service or retries by itself.

| `TTX_AI_ENABLED` | Where it runs | Available tasks |
| --- | --- | --- |
| `false` (default) | Docker or native Node | Manual source review, prepared exercise, decisions, records and manual reporting on eligible runs. |
| `codex-subscription` | Docker app and an **AI helper** on the Windows computer | Source suggestions, package generation, story images, interpretation and both report scopes. Task data leaves the computer. |

### ChatGPT subscription extraction

The **AI helper** is a separate program (`subscription-worker.ts`). It sends one task at a time to ChatGPT and returns the result to the app.

Use it only for a separately authorised trial. Use Node 24.19.x, Docker Desktop, the Codex app and your own managed sign-in. Check the project name, volume, free port and container before starting. The example below names a separate Compose project. A new project has **no** saved demonstration data.

```powershell
npm ci
codex login status
$env:TTX_PORT = '3011'
$env:TTX_AI_ENABLED = 'codex-subscription'
docker compose -p ttx-trial up --build -d --wait
docker compose -p ttx-trial ps
```

Start only the AI helper you need. In a PowerShell window from the repository, use the verified container name and a different external directory for each mode:

```powershell
$mode = 'extraction'
$root = Join-Path $env:LOCALAPPDATA "AI-TTX\ttx-trial\$mode"
node --import tsx scripts/check-codex-isolation.ts auto "$root\audit"
node --import tsx src/server/subscription-worker.ts auto "$root\runtime" ttx-trial-app-1 $mode
```

For another task, change `$mode` to `packages`, `images`, `interpretations` or `aars`. Append `once` after `$mode` for one request. The helper checks the Codex program at startup and before each job. Do not copy credentials into Docker. Stop the helper with Ctrl+C and restart it after an app restart. Check interrupted jobs before requesting another. To turn AI off, stop the helpers, set the mode to `false` and recreate the same app with its original volume.

**Review AI request** shows the destination, model, information and exact application prompt before sending. Cancel to withhold the request. **Suggest items with AI** includes text from **all** imported sources, even passages behind rejected suggestions. Private interview notes are not sources. Review suggestions against the originals before accepting them. See [source limits](docs/architecture.md#bounded-source-intake).

### Create an exercise

1. **Operator:** confirm the service, dependent system, three roles and scenario prerequisites. For ClassHub, a confirmed internal role supports the system and elapsed minutes suffice. Supplier-led routes need two linked suppliers and a dated reference with a time zone.
2. **Bind the version:** the facilitator chooses **Organisation sources > Review > Export operator file** for the confirmed organisation. This downloads `package-target.json`, not the full profile. The [five fields](src/contracts/generation.ts) identify the profile and the source review accepted at confirmation. The [operator](docs/handover/operator-guide.md#select-a-custom-profile) checks the intended version and installs the file in the same database's external data directory before restarting. Exporting a file does not switch exercises or enable AI.
3. **Check access:** use `show-access` in the verified container for `player-business`, `player-engineering` and `player-it`. Keep their codes private.

**Facilitator:** with the `packages` helper running, open **Prepare the exercise** and verify the selected version and scenario fit. Check the business impact, briefings and role messages. Ensure each assessed action has a question and a criterion on the same update. Review the five main updates and all six follow-up alternatives before **Approve and lock package**. See [package review](docs/user-guide.md#2-prepare-the-exercise).

### Story image generation

With the `images` helper, save the story message, request an image and compare it with the text before attaching it. An image is an optional illustration, not evidence that a command ran. Attachment, acceptance, package lock and recipient-specific release remain separate. The [image rules](docs/architecture.md#reviewed-story-images) cover limits and version checks.

### Response interpretation

Use `interpretations` or review manually. Check the team's wording against what the selected roles were actually asked. An edited response makes earlier advice stale. Close the update before choosing a follow-up. Suggestions and abstentions never advance play. See [team decisions](docs/user-guide.md#4-record-the-teams-decision).

### Exercise record (no AI)

On a completed generated exercise, record the debrief and **Save a copy of the exercise record**. Later notes require a new copy. **By objective** and **Timeline** show the same fixed record. The exercise clock is fictional; **Recorded** is the app timestamp.

### After-action report

In **Exercises > Exercise record > After-action review**, select the saved record and check the destination before choosing **Draft report with AI**. The report uses that exact saved copy. Later reviews or new copies cannot change it.

**Final responses** uses five closed team responses and their facilitator reviews. The app supplies the complete source fields; the model suggests which decisions remain open and a question for each recorded issue.

With the subscription enabled, the facilitator can instead select **Full exercise record** to include debriefs, released updates, decisions and other recorded context. The model then selects excerpts. To run the AI helper for reports only:

```powershell
$root = Join-Path $env:LOCALAPPDATA 'AI-TTX\ttx-trial\aars'
node --import tsx src/server/subscription-worker.ts auto "$root\runtime" ttx-trial-app-1 aars once
```

Each database allows three started AI attempts for reports, including failures and timeouts. **Write report yourself** does not need the AI helper. Check citations, qualifications, proposed actions and unassigned owners before making a review decision. Print the reviewed version, not a draft. [Report walkthrough](docs/user-guide.md#5-debrief-and-review-the-report).

## Verification

With the [project Node version](package.json), dependencies and Playwright Chromium installed, run `npm run check` then `npm run test:browser`. The tests use temporary fictional data, not live AI or saved exercises. Docker alternative:

```sh
docker build --target verify -t ai-ttx-verify:local .
docker build --target browser-tests -t ai-ttx-browser-tests:local .
docker run --rm --network none ai-ttx-browser-tests:local
```

The browser-test image downloads Chromium and OS dependencies at build time. The final app image contains only runtime dependencies, the compiled app and its package manifest.

### Moving laptops

Git carries code, not the exercise database or sign-in codes. Transfer those privately only with permission. Stop the AI helpers and confirm the source and destination projects. The example uses `ttx-trial`; substitute the correct project throughout.

On the source laptop, export to an approved private location outside the repository:

```powershell
docker compose -p ttx-trial stop
node --import tsx scripts/data-transfer.ts export ttx-trial "$env:LOCALAPPDATA\AI-TTX\transfers"
```

This writes `<project>-data-<time>.tgz` and a `.tgz.json` manifest with its SHA-256 and the exporting commit. Copy both files. On the destination, use the same or a newer commit. Start the project once to create the image and volume, stop it, then import. **`--replace` overwrites the destination volume.** Confirm the project and preserve a separate backup first:

```powershell
$env:TTX_PORT = '3011'
$env:TTX_AI_ENABLED = 'false'
docker compose -p ttx-trial up --build -d --wait
docker compose -p ttx-trial stop
node --import tsx scripts/data-transfer.ts import ttx-trial "<path>\ttx-trial-data-<time>.tgz" --replace
docker compose -p ttx-trial up -d --wait
```

Import checks the archive against its manifest, saves whatever the volume held before into a new archive next to it, restores the files and runs a database integrity check. It refuses to run while the app is using the volume, refuses an archive path inside the repository, and needs `--replace` to overwrite. Older code cannot open a database written by newer code, so keep both laptops on the same commit and move the data in one direction at a time. Subscription work also needs the operator signed in on that laptop. Docker engine permissions and organisational approval still apply on the destination laptop.

## Project references

- [Form B requirements](docs/PROJECT.md#form-b-traceability), [decisions](docs/DECISIONS.md), [quality checks](docs/QUALITY.md) and [validation results](docs/evaluation/validation-report.md).
- [Writing for exercise teams](docs/writing-for-exercise-teams.md), [threat pathway template](THREAT_PATHWAY_TEMPLATE.md) and [contribution rules](AGENTS.md).
- [History and earlier trials](docs/WORK.md#historical-records). Old demo ports are not running-service links. A source checkout cannot restore an exercise.

Keep private source libraries, school drafts, credentials, reviewer returns, databases and transfer archives outside Git. Do not assume that redaction alone permits uploading real material or that permission to share source code includes exercise records.
