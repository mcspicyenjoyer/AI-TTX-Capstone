# Operator handover

**Scope:** one laptop, fictional material, local browser sessions. Use the [demonstration](./demonstration.md) for the presentation and the [user guide](../user-guide.md) for facilitation. This check needs no AI, plan, diagram or previous database.

The historical demonstration used an earlier baseline. For the [29 December Docker check](../evaluation/validation-report.md#fresh-docker-deployment), use the revision containing this guide and the offline Merlion example, not `ae8f900` or `165154a`. Use a clean copy of the repository, including the lockfile, tests and tracked fictional test data. Record the exact revision (`git rev-parse HEAD`) and check results for the copy you hand over. Do not include local databases, access files, AI helper folders, login state, traces, private review returns or unscreened exports.

**Choose one start method.** Use PowerShell from the repository root, an unused port on this computer (3048 below) and a browser with separate profiles. The initial install or image build requires downloads. Stop at the first failed check.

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

## Try the offline ClassHub example

With no package target configured, sign in as `facilitator` and review **Merlion Education Tampines**. Confirm only after checking the source passages and uncertainties. Choose **Prepare the ClassHub example** then **Open ClassHub example**. Verify the draft shows **0/11** reviewed on first opening. There are no pre-existing replies or approvals. Reopening resumes your work. A configured package profile takes precedence. A source upload does not replace that selection.

For ClassHub, get the facilitator code from `demo-access.json` and use the three package accounts in `package-player-access.json`: `player-business` (leadership), `player-engineering` (service operations in this example) and `player-it` (internal IT). Keep codes private and use separate browser profiles. Participants use the exercise after the facilitator reviews and freezes the draft. The rehearsal below uses different accounts.

## Check delivery

Open [the local app](http://127.0.0.1:3048) with separate browser profiles, not extra tabs. Health confirms the server configuration, not that updates can be delivered or the AI helper is ready.

1. As **facilitator**, select **Example SME 01** in **Organisation profile** for the one-update engineering check, review that profile, acknowledge the uncertainties and choose **Confirm profile**. In **Exercises**, open **Technical delivery check**. Read the briefing. As **participant**, verify the inbox is empty.
2. Brief the team, acknowledge it and choose **Confirm briefing and start**. Check the exact revision and IT coordinator recipient. **Approve update** must not send anything. Only then choose **Send to selected inboxes**.
3. The participant should see **File access report** once, with no private notes. The **observer** should see no update. It is a team member and can see and revise the shared response. Keep the separate **operational** development sample out of the demonstration.
4. As participant, submit an agreed action and reason. As facilitator, record the decision and what remains unresolved. Choose **Use latest version**, then **Save facilitator review**. Give reasons for **Close update** and **Complete exercise**. Note the revision, date, result and any deviation, not codes or participant-private material.

This is **one engineering update**, not the ClassHub exercise. A new installation cannot reproduce a historical model answer or restore a reviewed run. Present the [iteration 7 record](../evaluation/validation-report.md#iteration-7-integrated-rehearsal) and [draft AAR](../evaluation/classhub-aar-7.md) separately. The service rehearsal archive is not an app seed. Neither this sample nor the scripted rehearsal establishes independent evaluation, compliance or SME readiness.

## Stop, recover and diagnose

- Save work. Stop Node with **Ctrl+C**, or run `docker compose -p ttx-handover-01 stop`. Keep the whole stopped data directory or volume together and protect a backup before any upgrade. Never prune the volume or replace missing access files to reset a demonstration. Start a new folder/project for a fresh run.
- To resume, repeat the chosen start block with the original folder/project and port. Sign in again. Interrupted active runs recover paused; check saved state and recipients before resuming and reapproving. If a send result is uncertain, use **Retry the last action**, not another release.
- Wrong accounts, unexpected records or AI enabled? Stop and verify the folder/project and port before entering data. If the port is busy, change it in the start block and URLs, not the binding address. If the UI is missing, check that the build completed. For Docker failures inspect `docker compose -p ttx-handover-01 logs --tail=30 app` privately. Do not expose this prototype over a LAN or treat demo codes as production authentication.

## Select a custom profile

1. Ask the facilitator for **Organisation sources > Review > Export operator file** on the intended confirmed draft. Use that file only with the installation that produced it. **Export confirmed profile** is a different download with source excerpts. Neither file moves an exercise to a new database.
2. Check the intended organisation and version together. Stop the app and helpers, protect the complete data folder or volume and retain any previous selection. Install the approved file as `package-target.json` beside `ttx.sqlite` in the same data directory (`/data` in Docker). Do not edit values to force a match.
3. Restart with AI off. In **Prepare the exercise > Profile version and verification details**, compare the profile ID, saved version ID, content fingerprint, source review revision and source review fingerprint with the file. The source review is the input to confirmation, not the later confirmation entry. Stop on a mismatch. A file from a different database cannot supply the missing profile.

With no operator file, Merlion remains the offline example. Changing the organisation being viewed or downloading the file does not select it, approve a package or authorise AI.

## Optional AI

Leave AI off for handover. [17 guiding questions](../user-guide.md#optional-interview) and the shorter guided answers work without uploads. Saved interview notes remain in local draft history. [Requesting AI suggestions](../architecture.md#subscription-extraction) can still send all shared source text to ChatGPT. Use fictional answers only. Check the destination and exact request with the facilitator before sending.

New AI-generated packages require separate authorisation and an [operator-selected profile](#select-a-custom-profile) that fits the scenario. Selecting a profile is not permission to send it.

For a separately authorised trial, follow the [host setup](../../README.md#chatgpt-subscription-extraction) on Windows with Docker Desktop, Node, Codex and the operator's own managed sign-in.

1. Agree the fictional inputs, destination, stages and request limit first. Exclude real documents, extracts and answers even after redaction. Check the isolated container and queues. Enable `TTX_AI_ENABLED=codex-subscription` only on that copy.
2. Start only authorised AI helpers, each with its own folder outside the project: `extraction`, `packages`, `interpretations` or `aars`. Verify each connection after any restart. The `once` option waits for one job; it is not a dry run. Images need separate permission. No paid fallback, copied credentials or automatic retries.
3. Stop the AI helpers after use and recreate the same app with `TTX_AI_ENABLED=false`, retaining its volume. Manual facilitation of an approved package remains available without AI.
