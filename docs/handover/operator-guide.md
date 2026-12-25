# Operator handover

**Scope:** one laptop, synthetic material, local browser sessions. Use the [demonstration](./demonstration.md) for the presentation and the [user guide](../user-guide.md) for facilitation. This check needs no AI, plan, diagram or previous database.

The published application baseline is `ae8f900`. Use a clean copy of the repository, including the lockfile, tests and tracked synthetic fixtures. Record the exact revision and check results for the copy you hand over. Do not include local databases, access files, worker folders, login state, traces, private review returns or unscreened exports.

**Choose one start method.** Use PowerShell from the repository root, an unused loopback port (3048 below) and a browser with separate profiles. The initial install or image build requires downloads. Stop at the first failed check.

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

Use Docker Desktop's Linux engine with Compose supporting `--wait`; no host Node is needed. The handover revision narrows Docker's build context to the exact documents and evaluation fixtures required by the tests, including the [v1.2 plan](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) used by the [source test](../../tests/decision-passages.test.ts). Keep other local documents out of the build context. A successful host check is not a Docker build result.

Choose an unused project name so the named volume starts empty. Keep the same name for every command.

```powershell
$env:TTX_PORT = '3048'
$env:TTX_AI_ENABLED = 'false'
docker compose -p ttx-handover-01 up --build -d --wait
Invoke-RestMethod http://127.0.0.1:3048/healthz
```

Expect the same response as above. In private, use `docker compose -p ttx-handover-01 exec app node dist/server/show-access.js`. Access codes belong to this volume, not to the port.

## Check delivery

Open [the local app](http://127.0.0.1:3048) with separate browser profiles, not extra tabs. Health confirms the server configuration, not delivery or worker readiness.

1. As **facilitator**, review the synthetic profile, acknowledge the uncertainties and choose **Confirm profile**. In **Exercises**, open **Technical delivery check**. Read the briefing. As **participant**, verify the inbox is empty.
2. Brief the team, acknowledge it and choose **Confirm briefing and start**. Check the exact revision and IT coordinator recipient. **Approve update** must not send anything. Only then choose **Send to selected inboxes**.
3. The participant should see **File access report** once, with no private notes. The **observer** should see no update. It is a team member and can see and revise the shared response. Keep the separate **operational** development fixture out of the demonstration.
4. As participant, submit an agreed action and reason. As facilitator, record the decision and what remains unresolved. Choose **Use latest version**, then **Save facilitator review**. Give reasons for **Close update** and **Complete exercise**. Note the revision, date, result and any deviation, not codes or participant-private material.

This is **one engineering update**, not the ClassHub exercise. A new installation cannot reproduce a historical model answer or restore a reviewed run. Present the [iteration 7 record](../evaluation/validation-report.md#iteration-7-integrated-rehearsal) and [draft AAR](../evaluation/classhub-aar-7.md) separately. The service rehearsal archive is not an app seed. Neither the fixture nor the scripted rehearsal establishes independent evaluation, compliance or SME readiness.

## Stop, recover and diagnose

- Save work. Stop Node with **Ctrl+C**, or run `docker compose -p ttx-handover-01 stop`. Keep the whole stopped data directory or volume together and protect a backup before any upgrade. Never prune the volume or replace missing access files to reset a demonstration. Start a new folder/project for a fresh run.
- To resume, repeat the chosen start block with the original folder/project and port. Sign in again. Interrupted active runs recover paused; check saved state and recipients before resuming and reapproving. If a send result is uncertain, use **Retry the last action**, not another release.
- Wrong accounts, unexpected records or AI enabled? Stop and verify the folder/project and port before entering data. If the port is busy, change it in the start block and URLs, not the binding address. If the UI is missing, check that the build completed. For Docker failures inspect `docker compose -p ttx-handover-01 logs --tail=30 app` privately. Do not expose this prototype over a LAN or treat demo codes as production authentication.

## Optional local draft

Leave AI off for handover. For a separate synthetic trial, the [native local setup](../local-aar.md) can draft an after-action report from the five final responses and their reviews. It does not generate the exercise or use the Docker or subscription workers. Review the draft against the fixed record before deciding whether to accept it.

## Optional subscription work

Leave it off for handover. Guided intake can use fictional answers without uploads. New AI-generated packages require separate authorisation, an eligible confirmed profile and an operator-installed `/data/package-target.json` matching that database's profile ID, revision, hash, review revision and review hash. Restart and verify the binding; selecting a profile is not enough.

For a separately authorised trial, follow the [host setup](../../README.md#chatgpt-subscription-extraction) on Windows with Docker Desktop, Node, Codex and the operator's own managed sign-in.

1. Agree the synthetic inputs, destination, stages and request limit first. Check the isolated container and queues. Enable `TTX_AI_ENABLED=codex-subscription` only on that copy.
2. Start only authorised modes with separate external worker folders: `extraction`, `packages`, `interpretations` or `aars`. Verify each connection after any restart. The `once` option waits for one job; it is not a dry run. Images need separate permission. No paid fallback, copied credentials or automatic retries.
3. Stop workers after use and recreate the same app with `TTX_AI_ENABLED=false`, retaining its volume. Manual facilitation of an approved package remains available without workers.
