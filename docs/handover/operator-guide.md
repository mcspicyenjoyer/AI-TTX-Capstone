# Operator handover

**Scope:** start on the facilitator's laptop with fictional material. The initial check needs no AI, plan, diagram or previous database. [Separate laptops](../user-guide.md#separate-laptops) need a private network. Only HTTPS needs a trusted certificate. Use the [demonstration](./demonstration.md) for the presentation and the [user guide](../user-guide.md) for facilitation.

The historical demonstration used an earlier baseline. For the [29 December Docker check](../evaluation/validation-report.md#fresh-docker-deployment), use the revision containing this guide and the offline Merlion example, not `ae8f900` or `165154a`. Use a clean copy of the repository, including the lockfile, tests and tracked fictional test data. Record the exact revision (`git rev-parse HEAD`) and check results for the copy you hand over. Do not include local databases, access files, AI helper folders, login state, traces, private review returns or unscreened exports.

**Already have the Windows application?** Use [five steps for the facilitator](../user-guide.md#five-steps-for-the-facilitator). The facilitator can prepare, lead and review an exercise without an operator. The instructions below are for building a distribution or maintaining a separate installation.

## Build the Windows package

On 64-bit Windows use the pinned dependencies, Node.js 24.19.0 x64, .NET Framework 4.8 and Windows `tar.exe`. The repository contains the matching [Node notice](../../launcher/node-v24.19.0-LICENSE.txt). Other supported 24.x versions need the matching official licence next to `node.exe`. Start in a clean checkout with the reviewed sources, both fictional PDFs and the launcher files. Use PowerShell in the repository root.

```powershell
npm.cmd ci
npm.cmd run check
npx.cmd playwright install chromium
npm.cmd run test:browser
npm.cmd run package:windows
npm.cmd run test:windows
npm.cmd run test:windows -- --launcher --exercise
Get-FileHash .\build\TTX-Platform-Windows.zip -Algorithm SHA256
```

The packaging command uses the installed production dependencies and copies the Node executable. It does not copy a working database or issue access codes. The basic ZIP check verifies both PDFs and uses a separate draft for other document formats. The optional `--launcher` check needs permission to create a private desktop. It exercises the real launcher with a captured address instead of opening a visible browser. A test program in a temporary Windows profile simulates missing sign-in, successful sign-in and a failed AI check. It does not sign anyone in to ChatGPT. The `--exercise` check uses the guided workflow instead of the basic import checks. It opens Chromium against the extracted local service, not the development server. It uses scripted fictional inputs, never a live AI service. Keep test folders and optional `--screens` output private. Check the [verification record](../evaluation/guided-windows.md) for what this does not prove.

The local build produces **build/TTX-Platform-Windows.zip**, not a GitHub release. It is unsigned. Follow the recipient's software policy. Test extraction, policy acceptance and the default browser with the intended user before a handover. Do not bypass Windows warnings. Keep approval for any distribution separate.

[Automatic Windows releases](release-draft.md) use the same checks in a clean Windows checkout. GitHub builds from the pushed commit, not the ZIP on this computer. A successful push to `main` with passing checks produces a public preview. A numbered version needs its own tag. Do not push private pilot material.

Each Windows account uses `%LOCALAPPDATA%\TTX Platform\Data`. The launcher waits for a hosting choice, picks a local facilitator port and stops its own service when closed. AI is selected on each new launch. Clear it before starting an offline check. Do not move data into the extracted files or share this directory between processes. Close the application before a full backup or restore. A restart signs everyone out, ends passes and pauses an interrupted exercise. **Open exercise** opens the current facilitator address. It does not start or stop the participant service. [Start here](<../../launcher/Start here.txt>) covers first access and missing files. The limit is ten exercise drafts per facilitator, including locked packages. Do not delete database rows to reset a demonstration.

## Updating an installation

**Which changes need a release?** A new plan, exercise, reply, facilitator decision or report entered in the app does not change the program. Neither does an edit to a separate guide or the capstone report. The [packaging script](../../scripts/package-windows.ts) builds the launcher and includes a separate runtime, server, browser interface, first-use instructions and examples. A change to any of these shipped files needs a complete, tested ZIP. The launcher source only needs editing if its own behaviour changes. There is no automatic updater. Do not send the EXE on its own or mix files from different builds.

**Windows, before handing over an update:**

1. Record the approved source revision, ZIP hash, changes and any data conversion required. Check the distribution against a trusted release record. A matching hash identifies the file, not who published it. Stop if the organisation does not approve the package.
2. Finish or pause the exercise. Close the Windows application and old browser tabs. Keep the old application folder and a private backup of the **entire** stopped `%LOCALAPPDATA%\TTX Platform\Data` folder, including access files. The worksheet is not a backup. Do not put the backup in the ZIP or repository.
3. Prove the change first with fictional records on an isolated test account. Start with the earlier build, check a completed worksheet and an interrupted exercise, then test the new build and a restore of the earlier backup. Check permissions, sources, latest answers and reports. Do not assume a newer database will open in an older app.
4. Once approved, extract the whole new ZIP into a different folder. Use the original Windows account. Start only the new copy, sign in and verify a known record. Resume an interrupted exercise only after checking its state, issuing new passes and approving any unsent update again. Stop on missing data or unfamiliar accounts.
5. If the update fails, close the application, preserve the failed state privately and ask the maintainer to recover the matching earlier build and backup. Work after the backup will not be in it. Never point the old program at data changed by the new one.

The [replacement check](../evaluation/guided-windows.md#replacing-the-application-folder) used the **same build** twice. It is not a test of conversion between releases.

**Docker:** stop the service and helpers, protect a full backup of the stopped volume, and test the proposed release separately. For an approved update, rebuild and recreate the service with the existing Compose project name and data volume. Do not delete the volume or use the Windows data folder. Check health, sign-in, saved work and fresh approval before use. A new project name normally creates a different volume. The [December container check](../evaluation/validation-report.md#fresh-docker-deployment) replaced a container, not the software version.

## Fresh managed installation

**Source or Docker instead:** choose one method below. Use an unused port on this computer (3048 below) and separate browser profiles for named accounts. The initial installation or image build requires downloads. Stop at the first failed check.

## A. Local Node

Use Node.js 24.19.0 or later within 24.x, with npm and development dependencies. Run in a fresh checkout; `npm ci` replaces its dependency directory.

```powershell
node --version
npm.cmd ci
npm.cmd run check
```

The check covers formatting, lint, types, automated tests and the server/UI build. It does not run Playwright or call a live provider. For the separate browser suite, leave ports 3001-3003 free and `TTX_BROWSER_DATA_DIR` unset, install Chromium with `npx.cmd playwright install chromium`, then run `npm.cmd run test:browser`. Keep test traces private.

Choose a **new** folder outside the checkout and sync locations. If this name exists, change it in both terminals. Keep the first terminal running:

```powershell
$env:TTX_DATA_DIR = Join-Path $env:LOCALAPPDATA 'AI-TTX\handover-01'
$env:TTX_HOST = '127.0.0.1'
$env:TTX_PORT = '3048'
$env:TTX_PUBLIC_PORT = $env:TTX_PORT
$env:TTX_AI_ENABLED = 'false'
npm.cmd start
```

In a **second** terminal at the same repository root:

```powershell
$env:TTX_DATA_DIR = Join-Path $env:LOCALAPPDATA 'AI-TTX\handover-01'
Invoke-RestMethod http://127.0.0.1:3048/healthz
```

Expect `status: ok` and `aiEnabled: false`. Off screen, run `node dist/server/show-access.js` in that second terminal to read the local accounts. Never record, paste or project the codes.

## B. Docker alternative

Use Docker Desktop's Linux engine with Compose supporting `--wait`; no host Node is needed. The handover revision narrows Docker's build context to the exact documents and evaluation data required by the tests, including the [interview wording](../evaluation/irp-guiding-questions.md), the [Merlion diagram](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) and the [v1.2 plan](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) used by the [profile checks](../../tests/profile.test.ts). Keep other local documents out of the build context. A successful host check is not a Docker build result.

Choose an unused project name so the named volume starts empty. Keep the same name for every command.

```powershell
$env:TTX_PORT = '3048'
$env:TTX_AI_ENABLED = 'false'
docker compose -p ttx-handover-01 up --build -d --wait
Invoke-RestMethod http://127.0.0.1:3048/healthz
```

Expect the same response as above. In private, use `docker compose -p ttx-handover-01 exec app node dist/server/show-access.js`. Access codes belong to this volume, not to the port.

## Participant network

Use this only for an approved fictional exercise on a private network. For the [Windows application](../user-guide.md#separate-laptops), choose **Local network** in the launcher. The following is the managed alternative. It does not make the facilitator interface or AI helper a participant service.

**Direct HTTP with Docker:** use the facilitator's private IPv4 address instead of the example. Use just one network override. HTTP does not encrypt passes, sessions or exercise material. Use it only on a trusted private network with fictional information. Keep the existing project name to reopen a saved exercise. Use a fresh name for a test.

```powershell
$env:TTX_PORT = '3048'
$env:TTX_AI_ENABLED = 'false'
$env:TTX_LAN_ADDRESS = '192.168.1.20'
docker compose -p ttx-handover-01 -f compose.yaml -f compose.lan-http.yaml config --quiet
docker compose -p ttx-handover-01 -f compose.yaml -f compose.lan-http.yaml up --build -d --wait
```

Open `http://127.0.0.1:3048/?guided=1` on the host. Participants open `http://192.168.1.20:8080/` in this example. If a laptop cannot connect, check the chosen adapter, port and whether the Wi-Fi allows devices to reach each other. Do not forward a router port. Do not mix the Windows data folder with a Docker volume.

**Optional HTTPS with Docker:** use the following instead. If using a name, verify it resolves to the chosen address on each laptop. Use a TLS server certificate with the matching IP address or DNS name in its subject alternative names, including the intermediate chain. All devices must trust the issuer. Do not skip a certificate warning. Keep the server certificate, key and password file outside the project, shared folders and backups intended for reviewers.

The password file is a single UTF-8 line without a byte order mark (empty for a file without a password). The CA file contains the approved public issuer certificates in PEM format, no private keys. The three files must be readable inside the container by its unprivileged `node` account. Check permissions rather than running the app as root.

```powershell
$env:TTX_PORT = '3048'
$env:TTX_AI_ENABLED = 'false'
$env:TTX_LAN_ADDRESS = '192.168.1.20'
$env:TTX_LAN_NAME = 'exercise.office.example'
$env:TTX_LAN_PFX = 'C:\Private\exercise.pfx'
$env:TTX_LAN_PASSWORD_FILE = 'C:\Private\exercise-password.txt'
$env:TTX_LAN_CA_FILE = 'C:\Private\issuer.pem'
docker compose -p ttx-handover-01 -f compose.yaml -f compose.lan.yaml config --quiet
docker compose -p ttx-handover-01 -f compose.yaml -f compose.lan.yaml up --build -d --wait
```

Omit `TTX_LAN_NAME` for an IP certificate. Verify the host mappings: `127.0.0.1:3048` for the facilitator and the chosen private IP on `8443` for participants. Keep the container network dedicated to this service. Do not use host networking. Docker binds the participant service to the container's interfaces and publishes it at the selected host IP. The app cannot verify the host's Docker routing, DNS or firewall policy. Never publish port 3000 to the LAN.

**Native Node:** keep the facilitator on `127.0.0.1` with the original data directory and port settings. Do not set `TTX_CONTAINER`. For HTTP, set only `TTX_LAN_TRANSPORT=http` and `TTX_LAN_ADDRESS` among the network settings. For HTTPS, use the certificate settings above instead. You may use the system's trusted issuers instead of `TTX_LAN_CA_FILE` and omit the password file for an unprotected certificate. For either option, `TTX_LAN_PORT` can select a different unused port from 1024 to 65535. The Windows launcher asks for settings at each start.

**Before handing out passes:** check the address in the guided **Brief team** step on the host. Open it from each laptop and check that it offers participant sign-in only. The facilitator gives each role one pass privately. Someone else who obtains it first can use it. Confirm who has joined in the room. A participant needs neither a permanent access code nor a ChatGPT login. Access to the shared reply is deliberate. Do not enter private personal information in it.

**To stop:** end network access in the exercise first. Save work and stop the app with the same Compose files and project name. Start again with only `compose.yaml` to return to local access. For native Node, stop the service and remove the `TTX_LAN_*` settings before restarting. Keep the data volume. New documents and exercises do not require a software update.

**Software check without exposing the PC:** build the optional test target and use a new internal bridge with no published ports. The test first completes the offline exercise on a private HTTP address. It then checks HTTPS separately. This is a Linux container test of the desktop service, not a physical laptop test or a production certificate installation. Remove only the temporary network you created.

```powershell
docker build --target network-tests -t ttx-private-network-check .
docker network create --internal ttx-isolated-check
docker run --rm --init --shm-size=1g --network ttx-isolated-check -e TTX_ISOLATED_TEST=yes ttx-private-network-check
docker network rm ttx-isolated-check
```

## Try the offline ClassHub example

With no package target configured, sign in as `facilitator` and review **Merlion Education Tampines**. Confirm only after checking the source passages and uncertainties. Choose **Prepare the ClassHub example** then **Open ClassHub example**. Verify the draft shows **0/11** reviewed on first opening. There are no pre-existing replies or approvals. Reopening resumes your work. A configured package profile takes precedence. A source upload does not replace that selection.

For the [guided workspace](http://127.0.0.1:3048/?guided=1), the facilitator can issue private participant passes after locking the package. For named accounts instead, get the facilitator code from `demo-access.json` and use `package-player-access.json`: `player-business` (leadership), `player-engineering` (service operations in this example) and `player-it` (internal IT). Keep codes private and use separate browser profiles. The rehearsal below uses different accounts.

## Check delivery

Open [the local app](http://127.0.0.1:3048) with separate browser profiles, not extra tabs. Health confirms the server configuration, not that updates can be delivered or the AI helper is ready.

1. As **facilitator**, select **Example SME 01** in **Organisation profile** for the one-update engineering check, review that profile, acknowledge the uncertainties and choose **Confirm profile**. In **Exercises**, open **Technical delivery check**. Read the briefing. As **participant**, verify the inbox is empty.
2. Brief the team, acknowledge it and choose **Confirm briefing and start**. Check the exact revision and IT coordinator recipient. **Approve update** must not send anything. Only then choose **Send to selected inboxes**.
3. The participant should see **File access report** once, with no private notes. The **observer** should see no update. It is a team member and can see and revise the shared response. Keep the separate **operational** development sample out of the demonstration.
4. As participant, submit an agreed action and reason. As facilitator, record the decision and what remains unresolved. Choose **Use latest version**, then **Save facilitator review**. Give reasons for **Close update** and **Complete exercise**. Note the revision, date, result and any deviation, not codes or participant-private material.

This is **one engineering update**, not the ClassHub exercise. A new installation cannot reproduce a historical model answer or restore a reviewed exercise. Present the [iteration 7 record](../evaluation/validation-report.md#iteration-7-integrated-rehearsal) and [draft AAR](../evaluation/classhub-aar-7.md) separately. The service rehearsal archive is not an app seed. Neither this sample nor the scripted rehearsal establishes independent evaluation, compliance or SME readiness.

## Stop, recover and diagnose

- Save work. Stop Node with **Ctrl+C**, or run `docker compose -p ttx-handover-01 stop`. Keep the whole stopped data directory or volume together and protect a backup before any upgrade. Never prune the volume or replace missing access files to reset a demonstration. Start a new folder/project for a fresh run.
- To resume, repeat the chosen start block with the original folder/project and port. Sign in again. Interrupted active exercises recover paused; check saved state and recipients before resuming and reapproving. If a send result is uncertain, use **Retry the last action**, not another release.
- Wrong accounts, unexpected records or AI enabled? Stop and verify the folder/project and port before entering data. If the port is busy, change it in the start block and URLs, not the binding address. If the UI is missing, check that the build completed. For Docker failures inspect `docker compose -p ttx-handover-01 logs --tail=30 app` privately. Keep the facilitator local. Do not treat demo codes or passes as production authentication.

## Select a custom profile

**Normal setup:** choose **Prepare a new exercise** in the guided workspace, review the sources and select **Confirm and use this version**. For an existing confirmed profile use **Saved organisations** and **Use this version for the exercise**. The app checks the exact source review and profile version. Neither a restart nor a file is needed. An outstanding request may need to finish first.

**Fixed installation only:** an installed target file takes precedence. Do not install one for a self-service exercise.

1. Ask the facilitator for **Organisation sources > Review > Export operator file** on the intended confirmed draft. Use that file only with the installation that produced it. **Export confirmed profile** is a different download with source excerpts. Neither file moves an exercise to a new database.
2. Check the intended organisation and version together. Stop the app and helpers, protect the complete data folder or volume and retain any previous selection. Install the approved file as `package-target.json` beside `ttx.sqlite` in the same data directory (`/data` in Docker). Do not edit values to force a match.
3. Restart with AI off. In **Prepare the exercise > Profile version and verification details**, compare the profile ID, saved version ID, content fingerprint, source review revision and source review fingerprint with the file. The source review is the input to confirmation, not the later confirmation entry. Stop on a mismatch. A file from a different database cannot supply the missing profile.

Without a file, the facilitator's saved choice applies. Merlion is the initial example. **Try the ClassHub example** explicitly returns to it. After confirmation the app offers any unfinished drafts before creating another. Viewing a source or downloading a file does not select it, approve a package or authorise AI.

## Optional AI

Leave AI off for handover. [17 guiding questions](../user-guide.md#optional-interview) and the shorter guided answers work without uploads. Saved interview notes remain in local draft history. [Requesting AI suggestions](../architecture.md#subscription-extraction) can still send all shared source text to ChatGPT. Use fictional answers only. Check the destination and exact request with the facilitator before sending.

New AI-generated packages require separate authorisation and a [selected profile](#select-a-custom-profile) that fits the scenario. Selecting a profile is not permission to send it.

The Windows launcher preselects **AI assistance with ChatGPT**. It looks for Codex in `%LOCALAPPDATA%\OpenAI\Codex\bin` and its version folders, then checks the ChatGPT sign-in and local tool restrictions. Only **Sign in with ChatGPT** starts browser sign-in through Codex. Missing software, missing sign-in or a failed check offers **Continue without AI**. No account, model or API key comes with the ZIP. The desktop AI helper handles source suggestions, exercise drafting, interpretation and reporting in sequence. Review each request. No desktop image generation, automatic resubmission or provider change is available.

**Use ChatGPT** and **Turn off AI** change an active session by restarting the app. Save first. Close old tabs, sign in again and replace passes. Direct HTTP keeps its address. For HTTPS, select the network and certificate again before issuing passes.

For a separately authorised trial, follow the [host setup](../../README.md#chatgpt-subscription-extraction) on Windows with Docker Desktop, Node, Codex and the operator's own managed sign-in.

1. Agree the fictional inputs, destination, stages and request limit first. Exclude real documents, extracts and answers even after redaction. Check the isolated container and queues. Enable `TTX_AI_ENABLED=codex-subscription` only on that copy.
2. Start only authorised AI helpers, each with its own folder outside the project: `extraction`, `packages`, `interpretations` or `aars`. Verify each connection after any restart. The `once` option waits for one job; it is not a dry run. Images need separate permission. No paid fallback, copied credentials or automatic retries.
3. Stop the AI helpers after use and recreate the same app with `TTX_AI_ENABLED=false`, retaining its volume. Manual facilitation of an approved package remains available without AI.
