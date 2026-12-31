# AI-assisted TTX Platform

A facilitator runs a technical tabletop exercise (TTX) with a small or medium-sized business. The team discusses what it would do during a cyber incident. The platform records the decisions, not changes to live systems.

## First Exercise on Windows

On the facilitator's 64-bit Windows computer, open [GitHub Releases](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/releases). Under **Assets**, choose **TTX-Platform-Windows.zip**, not **Source code**. Choose the version agreed for your session. **Pre-release** identifies a development preview rather than a numbered handover. For a private pilot, use the approved file sent to you.

1. Choose **Extract All**, then open **TTX Platform.exe**. Keep the extracted files together. **AI assistance with ChatGPT** is selected. No Docker, terminal or operator is needed.
2. For separate laptops, choose **Local network**. Check the detected Wi-Fi or wired connection and participant address, keep port **8080** and choose **Start on network**. For private practice, choose **This computer only** instead.
3. The app checks Codex on the facilitator's computer. If asked, choose **Sign in with ChatGPT** and use an approved account in your browser. If Codex is missing, follow **Windows setup guide**, then **Check again**. To work offline, choose **Continue without AI** or clear the AI option before starting.
4. On first use, save your facilitator code privately, tick the box and choose **Open exercise**. Sign in with that code in your browser. Keep the TTX Platform window open. Choose **Prepare a new exercise** for AI assistance or **Try the ClassHub example** to practise without AI.
5. Follow the [five steps](docs/user-guide.md#five-steps-for-the-facilitator). At **Brief the team**, choose **Create network passes**. Use **Copy address** in the TTX Platform window to share the link. Give each person just their own pass.

**Joining from your own laptop?** On the same private network, open the [participant address](docs/user-guide.md#separate-laptops) the facilitator shows, for example `http://192.168.1.20:8080/`. Enter your one-time pass. No installation, ChatGPT account, certificate or QR code is needed for this link. HTTP is not encrypted. Use fictional material only. **Use HTTPS** remains available for a team with a trusted certificate.

The app is unsigned. Follow your organisation's software policy. See [Start here](<launcher/Start here.txt>) for access, recovery and the ChatGPT checks. For an update, [protect the saved work first](docs/handover/operator-guide.md#updating-an-installation). For a source checkout, see [build the Windows package](docs/handover/operator-guide.md#build-the-windows-package) or [Docker setup](#setup).

| Your task | Start here |
| --- | --- |
| Take part | [Participant instructions](docs/user-guide.md#participant-instructions). Use the participant address and your own pass. |
| Lead the exercise | [Facilitator walkthrough](docs/user-guide.md), [evaluation guide](docs/evaluation/tabletop-evaluation-guide.md) and [after-action template](docs/evaluation/aar-template.md). |
| Set up one laptop | [First exercise](#first-exercise-on-windows) or the [operator guide](docs/handover/operator-guide.md) for a managed installation and delivery check. |
| Present or assess the project | [Form B evidence map](docs/form-b-alignment.md), [Circular F2 assessment review](docs/handover/circular-f2.md) and [handover pack](docs/handover/README.md), including an offline presentation. Keep outcomes away from reviewers until they return both judgements. |
| Understand the design | [Architecture](docs/architecture.md), [report figure](AI_TTX_Architecture.html) ([Figma](https://www.figma.com/design/4oCPzxBPHnEpsp4qRz2YV3?node-id=24-632)) and [ClassHub storyboard](https://www.figma.com/design/4oCPzxBPHnEpsp4qRz2YV3?node-id=13-3). Open the HTML locally for SVG and PNG export. |

## Current state

**AI-assisted exercise.** On Windows, the facilitator starts with AI selected, checks the sources and confirms the organisation profile. **Draft with AI** is selected when a scenario fits. The facilitator reviews each request before sending anything to ChatGPT and can continue manually. The [managed Docker setup](#setup) requires separate approval and helper setup.

**Without AI.** Use ClassHub or a service that depends on shared files with internal IT support. This is not a general scenario generator. Both routes require the facilitator to check the scenario, roles, questions and follow-ups before locking the package. Locking does not start the discussion. Approving an update does not send it.

The [ClassHub example](docs/handover/README.md#example-inputs) has **11 prepared entries, 8 deliveries and 5 team responses**. Five main updates include three decisions with two alternatives each. At each decision the facilitator selects one follow-up, then approves and releases it separately. The three follow-ups in this example are for information. AI cannot choose or send an update.

If a reply does not fit, keep the discussion open. The AI helper can suggest a private question and cite an earlier team decision. It cannot add a new update to the locked package. Review the earlier replies in the request before sending them, or continue manually. See the [live browser checks](docs/evaluation/off-script-live.md).

After play, the facilitator can [check the rubric and download a private worksheet](docs/evaluation/tabletop-evaluation-guide.md#check-each-run) from the saved record without AI. The [repeatability study](docs/evaluation/classhub-repeat.md) shows why correct labels and complete quotations still need human review.

The [four in-app interview examples](docs/evaluation/interview-app.md) and [earlier varied-team trial](docs/evaluation/varied-teams.md) include fictional exercises prepared without a plan or diagram. [What still leaves the computer](docs/evaluation/guided-ai-risk.md) depends on the task, not just whether a file was uploaded.

The [14 December demonstration](docs/evaluation/validation-report.md#iteration-7-integrated-rehearsal) used two PDFs, scripted responses and an offline correction after a rejected proposal. The [15 December retest](docs/evaluation/classhub-alignment-10.md) and [Orchid reporting tests](docs/evaluation/orchid-app.md) are separate evidence. The [17 December AI review](docs/evaluation/classhub-review-2026-12-17.md) supports supervised demonstration, not independent evaluation or report approval. See [current checks and remaining work](docs/WORK.md).

The [screen examples](docs/diagrams/current-storyboard.md) illustrate the workflow. They are not screenshots of the assessed run. Discussion can support practice towards [Cyber Trust Promoter](docs/cyber-trust.md). The SME owns its assessment, including AI risk.

## Setup

This section is for Docker installations. For the Windows application, use the [first exercise](#first-exercise-on-windows) instead.

Use a local machine with Git and Docker Desktop (Linux engine) or Docker Engine with Compose on Linux. Check that `TTX_AI_ENABLED` is unset or `false`. From the repository root, start the app with AI off. The first build downloads dependencies and runs the verification stage.

```sh
docker compose up --build -d --wait
docker compose exec app node dist/server/show-access.js
```

Open [localhost:3000](http://localhost:3000). Read access codes privately. If the port is busy set `TTX_PORT=3002` in an ignored `.env` and open [localhost:3002](http://localhost:3002) instead. Keep the facilitator port local. For a separate participant address, follow the [managed network setup](docs/handover/operator-guide.md#participant-network).

**Fresh installation:** choose [Open the guided exercise](http://localhost:3000/?guided=1) on the sign-in page to use the same five steps. In the original workspace, the default example is **Merlion Education Tampines**. The editable [ClassHub draft](docs/user-guide.md#1-check-the-organisation) has no team replies or prior approvals. It does not replay the historical demonstration. For the separate [one-update delivery check](docs/handover/operator-guide.md#check-delivery) use different browser profiles, not two tabs sharing a login.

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

**Windows application:** AI is selected at startup. The facilitator needs an approved Codex installation and ChatGPT sign-in for source suggestions, exercise drafts, interpretation and reports. Images are not available. Startup checks send no exercise material. Review the destination and information before each request. Changing the AI setting after startup restarts the app and ends sessions and passes.

**Managed installations:** the table and commands below apply to the separate service. The app never switches providers or sends a second AI request automatically.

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

1. **Check the situation:** confirm the service, dependent system, three roles and scenario prerequisites. For ClassHub, a confirmed internal role supports the system and elapsed minutes suffice. Supplier-led routes need two linked suppliers and a dated reference with a time zone.
2. **Choose the version:** in the guided exercise use **Confirm and use this version** or reopen a confirmed organisation and choose **Use this version for the exercise**. The [five fields](src/contracts/generation.ts) identify the exact profile and source review. No file transfer or restart is needed. Only installations that deliberately pin a version use the [operator file](docs/handover/operator-guide.md#select-a-custom-profile).
3. **Check access:** for [separate laptops](docs/handover/operator-guide.md#participant-network), use **Create network passes**. Use **Create participant passes** for practice on one computer. For separate named accounts use `show-access` in the verified container for `player-business`, `player-engineering` and `player-it`. Keep their codes private.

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

**For maintainers:** a push to `main` starts the [Windows release workflow](.github/workflows/windows-release.yml). After the checks pass, GitHub publishes a preview for the last commit in the push. Push a tag such as `v1.0.0` on a reviewed commit on `main` for a numbered release. Both include the complete ZIP and its SHA-256 checksum. See [release steps and troubleshooting](docs/handover/release-draft.md). Existing installations do not update themselves.

For Windows, [build the package](docs/handover/operator-guide.md#build-the-windows-package) and check the extracted application with `npm run test:windows -- --launcher --exercise`. The [guided exercise results](docs/evaluation/guided-windows.md) distinguish the two completed reports from the separate restart case and the remaining human checks.

For separate laptops, see the [HTTP and HTTPS checks](docs/handover/operator-guide.md#participant-network) and [live AI rehearsal over HTTPS](docs/evaluation/lan-rehearsal.md). The rehearsal used three browser clients on one computer. Check the intended laptops and private network before a meeting.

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
