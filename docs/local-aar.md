# Local after-action draft: evaluation only

**This test is complete.** In the Orchid trials, the web app used Qwen for one task: drafting an after-action report (AAR) from five final responses and their reviews. A separate test harness handled intake, exercise writing and response interpretation. The native worker remains off by default. It is not a replacement for ChatGPT, a fallback for the Docker app or part of the SME handover.

## What the trials established

- **Direct comparison.** On [11 matched ClassHub tasks](evaluation/model-study.md#matched-results), GPT produced 11 first drafts eligible for review. The 4B, 9B and 35B models produced five, four and five. No local model passed the extraction or exercise planning checks unaided. All three passed all 11 with a [different method](evaluation/model-study.md#what-changed-in-the-local-workflow) that gave the software and organiser more of the work. Passing these checks does not establish accuracy.
- **Editing.** In the [scripted Orchid exercises](evaluation/orchid-app.md#exercise-design), the simulated organiser revised 31 of 33 entries, including changes to speakers and audiences. This is not a count of factual errors.
- **Judgement.** With longer facilitator notes, [none of 15 labels changed](evaluation/orchid-app.md#consistency), but nine questions changed wording. When a team action changed instead, only 10 of 15 tests changed the intended label and no other. Repeatability is not evidence of sound judgement.
- **Setup.** The test used a separate llama.cpp process on a Windows desktop with 32 GiB RAM and a Radeon RX 6600 XT. It did not establish performance on an SME laptop. The commands below record the test conditions, not installation requirements for the platform.

## Before starting

- Use a private, backed-up **native** TTX data directory with a completed, frozen five-position exercise. The starter example with one update is not eligible. A fresh directory will not contain the Orchid exercises. Do not point a running second app at the same database. Do not use a Docker volume directly.
- Use the project's [Node version](../package.json) and installed dependencies. Run `npm run build` from the repository root. The normal Docker setup remains unchanged. Do not set `local-aar` on the container.
- Use trusted, locally installed **llama.cpp** and model files. No API account or download is needed at runtime. The [measured configuration](evaluation/orchid-app.md) used Windows, llama.cpp b13589 Vulkan and both Qwen4-35B-A3B UD-IQ2_XXS shards. The app checks the alias and endpoint behaviour, not the files or where a third-party server might send data. Verify the installation and files independently. Do not use a relay, a public bind or a shared server.
- Pick unused, different ports on the same machine. No subscription worker is needed. Starting a draft uses one of the database's three started attempts, even if preflight or generation fails. Resolve any pending work before changing modes.

## Windows example

In a fresh PowerShell session set the following paths for your computer. The server and the app must use the same temporary secret. This example generates it in memory, not on the command line. Leave logs, model files, codes and the database outside the repository and synced folders. Verify the chosen executable and both model shards first.

```powershell
$server = 'C:\approved\llama.cpp\llama-server.exe'
$shard = 'C:\approved\models\Qwen4-35B-A3B-UD-IQ2_XXS-00001-of-00002.gguf'
$env:TTX_DATA_DIR = 'C:\approved\private-ttx-copy'
$env:TTX_PORT = '3041'
$env:TTX_AI_ENABLED = 'local-aar'
$env:TTX_LOCAL_AAR_PORT = '19429'
$env:TTX_LOCAL_AAR_KEY = node -p "require('node:crypto').randomBytes(32).toString('hex')"
if ($env:TTX_LOCAL_AAR_KEY -notmatch '^[0-9a-f]{64}$') { throw 'Key generation failed' }
$env:LLAMA_API_KEY = $env:TTX_LOCAL_AAR_KEY
$modelArgs = @(
  '--offline', '-m', ('"' + $shard + '"'), '--alias', 'ttx-qwen4-35b-a3b-iq2xxs',
  '--host', '127.0.0.1', '--port', $env:TTX_LOCAL_AAR_PORT,
  '--no-webui', '--no-slots', '--no-mmproj', '--no-chat-input-special',
  '--reasoning', 'off', '--no-context-shift', '-c', '24576', '-np', '1',
  '-t', '8', '-tb', '8', '-ngl', '99', '-dev', 'Vulkan0', '-fa', 'on',
  '-ctk', 'q8_0', '-ctv', 'q8_0', '-b', '1024', '-ub', '1024',
  '--cache-ram', '0', '--ctx-checkpoints', '0', '--fit', 'off',
  '--threads-http', '3', '--no-cache-prompt', '--load-mode', 'mmap',
  '--lazy-mode', 'on', '--no-repack', '-ncmoe', '34', '--prio', '-1'
)
try {
  $model = Start-Process -FilePath $server -ArgumentList $modelArgs -WindowStyle Hidden -PassThru -ErrorAction Stop
} finally {
  $env:LLAMA_API_KEY = $null
}
```

These memory settings describe the test desktop, not a portable minimum. Check that the process is still running and that the model has finished loading. Do not request a report while it is starting. With the example ports:

```powershell
if ($model.HasExited) { throw 'Model process stopped' }
$health = Invoke-RestMethod "http://127.0.0.1:$env:TTX_LOCAL_AAR_PORT/health" -Headers @{ Authorization = "Bearer $env:TTX_LOCAL_AAR_KEY" } -MaximumRedirection 0 -TimeoutSec 5 -ErrorAction Stop
if ($health.status -ne 'ok') { throw 'Model not ready' }
node dist/server/main.js
```

Open [the native app](http://127.0.0.1:3041) and sign in as the owning facilitator. When done, stop the app with Ctrl+C. Stop only the model process you launched in this session and clear the temporary key:

```powershell
if (!$model.HasExited) { $model | Stop-Process }
$env:TTX_LOCAL_AAR_KEY = $null
$env:TTX_AI_ENABLED = 'false'
```

## What leaves the app

1. In **Exercises > Exercise record**, save or select the fixed copy. Under **After-action review > New report draft**, verify **Local Qwen** and **Final responses**. Nothing is sent merely by viewing the report.
2. **Draft report with AI** sends the objectives, five team responses (actions, reasons and information requests) and their five closing reviews (observations and open points) to the configured loopback server. These are free-text fields. They are not anonymised by this feature. The wider debrief, source plan, release history and earlier revisions are not sent. The app checks the actual local template and token count before generation. It reserves 1,600 tokens for the answer. It will not silently trim the text, change provider or retry.
3. Check each suggestion against **Supporting findings**. A conditional hold is a proposed step, not proof that it was authorised or carried out. The question remains unassigned. Compare missing context with the saved record and debrief before making a review decision. [Review and edit](user-guide.md#5-debrief-and-review-the-report).
4. If input is too long, a draft is unavailable, or no AI attempts remain, use **Write report yourself**. Do not shorten the original to get past the model limit. For a local request the server must reject an unauthenticated tokenisation probe and support `/v1/models`, `/props`, `/apply-template`, `/tokenize` and `/v1/chat/completions` with a structured response, token counts and timings. The worker stops waiting after 280 seconds within the existing five-minute attempt limit. A closed connection does not prove that the model immediately stopped processing.
