# ClassHub | February 2027 pilot

**Facilitator only.** Staff cannot open ClassHub. How will they keep attendance and authorised collection running, and what must happen before normal use resumes? Use the **AI-assisted draft** for the pilot. Keep these notes and the practice answers away from participants and the [14 December reviewers](../evaluation/human-review-return.md).

## Open the pilot

Use **`ClassHub-February-2027-Contact`**. This is the AI-assisted exercise with the corrected question for Operations at update 2. The original `ClassHub-February-2027-AI` retains the old question for comparison. If the corrected draft cannot be used, substitute `ClassHub-February-2027-Backup` in both terminals before briefing. Use the chosen folder's own codes. Record which version you ran. Do not switch mid-session, use the unsuffixed draft or start the app on a December archive.

Use the [Windows setup](operator-guide.md) with Node 24.19 or later in the 24.x series. Build the current checkout with `npm.cmd run build`. The AI has already written the primary draft. Run the session without another provider request:

```powershell
$env:TTX_DATA_DIR = Join-Path $env:LOCALAPPDATA 'AI-TTX\ClassHub-February-2027-Contact'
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

**Operations, update 2:** “Who would you contact for a decision on restricting connections, and how? How would you check their identity? What if they do not reply?”

Listen for a contact method, an identity check and a no-answer route for the decision maker. Calling a parent about collection addresses a different need. A planned call is not a reply and escalating is not permission. Assess the scope of the restriction and who carries it out separately. Do not mark a reasonable reading of the old wording as a failure. The [earlier walkthrough](../evaluation/classhub-facilitator-review.md#pilot-walkthrough) covers the remaining material. The authored backup has different criteria.

Review all 11 entries before **Approve and lock package**. In **Exercises**, select the Merlion exercise, brief the team and confirm the three recipients before each release. Choose one follow-up after updates 2, 3 and 5 based on the discussion, not the rehearsal route. See the [facilitator workflow](../user-guide.md) for responses, debrief and reporting.

## Update 2 correction

On 27 December the [preparation script](../../evaluation/classhub-pilot.mjs) rebuilt the original assisted proposal in a new workspace. Only the Operations question, expected action and matching criterion changed from the edited draft. This compiler change required no new generation request. The original workspace remains separate. All 11 entries still require review. The [varied-team rehearsal](../evaluation/varied-teams.md) includes a parent-only callback, complete contacts and incomplete answers.

## AI writing trial

On 26 December 2026, both versions used the same fictional [network diagram](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) and [plan v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf). The [preparation script](../../evaluation/classhub-pilot.mjs) checked both files and built the confirmed profile: 25 facts and one unknown (no dated restore-test result). The exercise aim specified the decision points, information-only follow-ups and a front desk computer query in 2A.

| Step | Evidence |
| --- | --- |
| Generate | One **Generate draft** request used the app's [Windows subscription adapter](../../src/server/codex-generation.ts) with the profile, cited excerpts and exercise notes, not the PDF files. Model `gpt-6.1-sol`, medium effort, prompt `internal-support-4-scope-1`, schema `family-notes-1`. The first reply passed validation in 124 seconds (12,994 input and 5,985 output tokens). No retry. |
| Check the first reply | The AI selected the two briefing rules and the right roles and question keys. The app supplied the exact discussion wording. All 11 entries, 16 story messages and 33 role views compiled without a coverage warning. This is one guided example, not a reliability estimate. |
| Prepare for review | Revision 3 preserves that reply. Revision 4 selects the plan being exercised. Revision 5 changes only the 2A front desk heading and shortens “Can we still use the front desk computer for other work?” to the line above, removing the extra sentence. Neither draft is approved or locked. |

This request tested exercise writing from a confirmed profile, not extraction or the Docker connection. The backup was authored offline. The [separate AI rehearsals](#ai-response-review) tested interpretation, follow-up advice and report drafting.

## Practice record

Separate copies of both versions completed a scripted browser rehearsal each. Each used 2A, 3B and 5A. The script deliberately left open who would check which printed list was current. Each run delivered eight updates to three inboxes (24 matching messages), with five team responses and three acknowledgements. The saved records include simulated DPO advice. Neither manual report was submitted. No participant judgement or sign-off was collected.

Separate [routing tests](../../evaluation/classhub-routes.mjs) checked all eight combinations in memory for each version. All 192 deliveries per version matched. The app rejected releases without approval, participant approval attempts and stale approvals after a pause. These were software checks, not additional participant sessions.

### AI response review

On 26 December 2026, two separate browser rehearsals used the same AI-generated exercise and five scripted replies. The app used the Windows ChatGPT subscription adapter (`gpt-6.1-sol`, low effort) for five interpretations and one full-record report per run. A simulated facilitator reviewed each suggestion before release. Neither run changed the February drafts.

| Check | First run (`2326d6c`) | Retest (`a992606`) |
| --- | --- | --- |
| Update 5: who reviews the hold and when? | Partly covered. The AI quoted the hold and the Centre Manager's 30-minute review. The facilitator changed the label to covered. | Covered on the first reply, without an edit. Normal use still needed checks and Director approval. |
| Update 3: target or estimate? | Covered. | Partly covered despite an unchanged prompt and answer. The facilitator changed it to covered: four hours was a target, not a promise. The evidence needed for an estimate remained open. |
| Follow-ups | 2A, 3B, 5A | Same three. The missing printed-list checker still led to 3B. |
| Draft after-action report | Eight findings, 14 quotations, three proposed actions. | Nine findings, 15 quotations from eight records, four proposed actions. The additional proposal concerned escalation if restored collection details differ from paper records. |

Only update 5 received different interpretation instructions. The action mentioned who approved the decision, but the question and criterion asked about the restriction, review owner and time. [Version 6](../../src/server/interpretation-content.ts) separates those checks from approval and considers all three response fields. It does not change a returned label. The mismatch could explain the first result, but the model did not give a reason.

Two of 16 AI labels changed before review. Both runs had one facilitator edit and the same final labels. These scripted results do not measure accuracy or independent agreement. Neither report was signed off and no actions were assigned.

**27 December, separate development cases.** The [matched trial](../evaluation/classhub-repeat.md) used a different script on disposable copies, including a disagreement followed by agreement. Before accepting a report, use the [private worksheet](../evaluation/tabletop-evaluation-guide.md#check-each-run) to check later decisions against earlier open questions. Do not show these examples to participants or treat them as approval of the pilot.

## Verify offline

After building, these checks use memory only. The last two need the original private generation reply on the preparation computer. They reproduce the original 2A edit with the old and corrected questions respectively, without another provider request.

```powershell
node evaluation/classhub-pilot.mjs
node evaluation/classhub-pilot.mjs --check-ai "$env:LOCALAPPDATA\AI-TTX\ClassHub-February-2027-generation.json"
node evaluation/classhub-pilot.mjs --contact "$env:LOCALAPPDATA\AI-TTX\ClassHub-February-2027-generation.json"
```

To stage another corrected copy, append a **new absolute folder** to the last command. Without the receipt, `--prepare "<new absolute folder>"` builds the authored backup. Alternatively, `--prepare-profile "<new absolute folder>"` stops at the confirmed profile for a separately authorised generation trial. None overwrites an existing folder. Access codes, databases and the original reply stay outside Git.
