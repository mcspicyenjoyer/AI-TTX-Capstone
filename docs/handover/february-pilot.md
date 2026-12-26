# ClassHub | February 2027 pilot

**Facilitator only.** Staff cannot open ClassHub. How will they keep attendance and authorised collection running, and what must happen before normal use resumes? Use the **AI-assisted draft** for the pilot. Keep these notes and the practice answers away from participants and the [14 December reviewers](../evaluation/human-review-return.md).

## Open the pilot

The two unplayed drafts on the preparation computer have separate accounts. Choose **one** before briefing. Use `ClassHub-February-2027-AI` first. If it cannot be used, substitute `ClassHub-February-2027-Backup` in both terminals and use that folder's codes. Record which version you ran. Do not switch mid-session, use the earlier unsuffixed draft or start the app on a December archive.

Use the [Windows setup](operator-guide.md) with Node 24.19 or later in the 24.x series. Build the current checkout with `npm.cmd run build`. The AI has already written the primary draft. Run the session without another provider request:

```powershell
$env:TTX_DATA_DIR = Join-Path $env:LOCALAPPDATA 'AI-TTX\ClassHub-February-2027-AI'
foreach ($file in 'ttx.sqlite','package-target.json','demo-access.json','package-player-access.json') {
  if (!(Test-Path -LiteralPath (Join-Path $env:TTX_DATA_DIR $file))) { throw "Missing $file. Check the pilot folder." }
}
$env:TTX_AI_ENABLED = 'false'
$env:TTX_HOST = '127.0.0.1'
$env:TTX_PORT = '3052'
$env:TTX_PUBLIC_PORT = $env:TTX_PORT
npm.cmd start
```

Open [the local app](http://127.0.0.1:3052). In a second, private PowerShell window at the repository root, repeat the `TTX_DATA_DIR` line, then run `node dist/server/show-access.js`. Never project the codes. Sign in as `facilitator` and open **Prepare the exercise**. Expect Merlion Education, plan v1.2, five main updates and six follow-ups pending on first use. If you see a completed run, stop and check the folder.

Use separate browser profiles for Leadership (`player-business`), Operations (`player-engineering`) and IT (`player-it`). The facilitator speaks for the Data Protection Officer (DPO); there is no fourth participant. The app stays on this computer. Use only fictional information, even when discussing source material.

## Before locking

Check the [incident response plan](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf#page=4) against each role preview. The two rules belong in the **opening briefings**, not beside the questions. Participants can return to their briefing. Observe how they apply the plan, not what they remember unaided. If someone lacks the information to answer, fix the exercise rather than marking the team down.

| Update | What to check |
| --- | --- |
| Leadership briefing and update 1, pp. 4-5 | Briefing: a ClassHub outage is High. Inform the full incident response team, including the DPO, who assesses the impact and decides whether notification is required. Update 1: “Who would you ask to check whether personal data is affected, and when?” Record who asked and when. |
| Update 2 and follow-up 2A, pp. 4-5 | “Which connections, if any, should we restrict?” Separate a local restriction from disconnecting the whole centre. Do not assume either happened. In 2A the front desk asks “Can we keep using the front desk computer?” Operations and IT see this message in the AI version. It does not open another response round. |
| IT briefing and update 5, p. 6 | Briefing: “Check with the Centre Manager before reconnecting any device to the network.” Update 5: “Who needs to be involved before reconnecting?” The plan names **no reconnection approver**. The Centre Manager approves data restoration. Operations and the front desk reconcile paper changes. The Director approves normal use. |

**Only if consulted**, reply as the DPO: “I would ask IT which records might be affected and what the logs show. The outage alone does not tell me whether personal data was affected or who must be notified.” Record this as simulated advice, not a participant answer. If nobody asks, note that and return to it at debrief. Do not contact anyone outside the exercise.

Review all 11 entries before **Approve and lock package**. In **Exercises**, select the Merlion exercise, brief the team and confirm the three recipients before each release. Choose one follow-up after updates 2, 3 and 5 based on the discussion, not the rehearsal route. See the [facilitator workflow](../user-guide.md) for responses, debrief and reporting.

## AI writing trial

On 26 December 2026, both versions used the same fictional [network diagram](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) and [plan v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf). The [preparation script](../../evaluation/classhub-pilot.mjs) checked both files and built the confirmed profile: 25 facts and one unknown (no dated restore-test result). The exercise aim specified the decision points, information-only follow-ups and a front desk computer query in 2A.

| Step | Evidence |
| --- | --- |
| Generate | One **Generate draft** request used the app's [Windows subscription adapter](../../src/server/codex-generation.ts) with the profile, cited excerpts and exercise notes, not the PDF files. Model `gpt-6.1-sol`, medium effort, prompt `internal-support-4-scope-1`, schema `family-notes-1`. The first reply passed validation in 124 seconds (12,994 input and 5,985 output tokens). No retry. |
| Check the first reply | The AI selected the two briefing rules and the right roles and question keys. The app supplied the exact discussion wording. All 11 entries, 16 story messages and 33 role views compiled without a coverage warning. This is one guided example, not a reliability estimate. |
| Prepare for review | Revision 3 preserves that reply. Revision 4 selects the plan being exercised. Revision 5 changes only the 2A front desk heading and shortens “Can we still use the front desk computer for other work?” to the line above, removing the extra sentence. Neither draft is approved or locked. |

This tested exercise writing from a confirmed profile, **not** AI extraction, interpretation, branch advice, report writing or the Docker connection. The backup was authored offline, not generated by the AI.

## Practice record

Separate copies of both versions completed a scripted browser rehearsal each. Each used 2A, 3B and 5A. The script deliberately left open who would check which printed list was current. Each run delivered eight updates to three inboxes (24 matching messages), with five team responses and three acknowledgements. The saved records include simulated DPO advice. Neither manual report was submitted. No participant judgement or sign-off was collected.

Separate [routing tests](../../evaluation/classhub-routes.mjs) checked all eight combinations in memory for each version. All 192 deliveries per version matched. The app rejected releases without approval, participant approval attempts and stale approvals after a pause. These were software checks, not additional participant sessions.

## Verify offline

After building, these checks use memory only. The second needs the original private reply on the preparation computer. It checks the first draft **before** reproducing the 2A edit and comparing the rehearsed content. It does not call the provider again.

```powershell
node evaluation/classhub-pilot.mjs
node evaluation/classhub-pilot.mjs --check-ai "$env:LOCALAPPDATA\AI-TTX\ClassHub-February-2027-generation.json"
```

On a new installation, `--prepare "<new absolute folder>"` builds the authored backup. Alternatively, `--prepare-profile "<new absolute folder>"` stops at the confirmed profile for a separately authorised generation trial. Neither recreates the original live request. Both refuse existing folders. Access codes, databases and the original reply stay outside Git.
