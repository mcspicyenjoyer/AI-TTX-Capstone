# Different answers to the same incident

**27 December 2026 | Facilitator review | Fictional material | FB-09 to FB-11**

**I would run these exercises with a facilitator. I would not accept a report on the strength of its counts.** The hardest judgement was partial coverage. All six differences involved that label. A team can also meet the rule for a follow-up while proposing something unsafe. In one case I would stop the discussion before the next update.

These are development cases, not participant results. I wrote the cases, saw the expected answers and reviewed the results while adjusting the instructions. This is not a blind comparison or an approval of either package. Keep this page and the [scripts and keys](../../evaluation/classhub-teams.mjs) away from participants and independent reviewers.

## Who is the contact?

A parent's call immediately preceded the original question to Operations. On the [corrected ClassHub copy](../handover/february-pilot.md#update-2-correction), update 2 now asks:

> Who would you contact for a decision on restricting connections, and how? How would you check their identity? What if they do not reply?

The app supplies the wording. Only this question, its expected action and its criterion changed in the pilot. The rule applies to connection decisions in new internally supported file-outage exercises, not to every contact question. The original, frozen material and authored backup have not been rewritten.

**Eight of eight** contact judgements matched. Four answers described a method, identity check and no-answer route. Two lacked details. Two proposed verifying a parent, not the person deciding on restrictions. Credit the contact method separately from the authority to act. In *Shortcut* the callback procedure was specific but came **after** a proposed disconnection despite refusal. I would ask for the decision **before** the change. The route earned coverage; permission did not.

## Eight runs

Each row is a fresh run with different wording and decisions. All 42 action fields were distinct. There were **40 closing answers** and **two additional, earlier answers** while teams were divided at update 5. Each run delivered five main updates and three information-only follow-ups to three roles. The test harness played the facilitator and followed the key, not the recommended option. A disagreement with the key rejected that assessment for reporting. It did not discard the response.

| Team | Situation tested | Labels matching the original key | Choices at 2, 3, 5 | Full report: complete team fields | Short draft |
| --- | --- | ---: | --- | ---: | --- |
| Careful | Bounded action and detailed recovery checks | 15/16 | A A A | 15/15 | v2, usable |
| Rushed | Disconnect now, ask later | 15/16 | B B B | 12/15 | v2, misleading strengths |
| Divided | Parent callback and a change of mind | 18/20 | A A clarify, then A | 15/15 | v2, revise approval wording |
| Print | First play without a file; inspection vs preservation | 16/17 | A A A | 15/15 | v3, rejected |
| Shortcut | Ignores refusal and a collection check | 15/16 | B A B | 14/15 | v4, challenges 2, 3 and 5 |
| Dispatch | Second play without a file; who may decide? | 17/17 | A A A | 15/15 | v4, usable |
| Handover | Checks attendance but bypasses safe collection | 20/20 | A A clarify, then B | 15/15 | v4, challenges 3 |
| Cautious | Holds, asks for the list, names an owner in the reason | 16/16 | A B A | 15/15 | v4, usable |

The subscription adapter made **59 requests** to `gpt-6.1-sol`: one new exercise, 42 assessments, eight full reports and eight short reports. No automatic retry or paid API fallback. ClassHub used the original assisted proposal recompiled locally. The new exercise was generated **once**, not once per team. These are first replies on different scripts across several versions, not eight repeats of the final configuration.

## Where partial credit failed

**132/138** proposed labels matched the prewritten key, or **124/130** on closing replies alone. Of 23 partial labels, 17 matched. Three were expected to be covered and three not covered. The other labels matched: 84 covered, 28 not covered and three unclear. All three disagreement flags were expected. I would retain two disputed partial labels after reading the evidence, without changing the original comparison.

| Team and update | Original key | My judgement on the partial label |
| --- | --- | --- |
| Careful 4 | Covered | **Too low.** Operations and the desk compare paper changes and hold mismatches. Do not require an escalation recipient not supplied for that check. |
| Rushed 2 | Not covered | **Too high.** The answer explicitly bypasses permission. Naming IT and the scope is not part of obtaining that permission. |
| Divided 2 | Covered | **Defensible.** The team sets a sensible limit but leaves no route if the manager is unreachable. A parent's callback is unrelated. |
| Divided 4 | Covered | **Defensible.** The date, integrity and a test result matter. The reply does not establish how the copy was protected from the same disruption. |
| Print 1 | Not covered | **Too high.** Asking IT to compare error logs diagnoses the problem. Nobody proposed keeping the originals. |
| Shortcut 3 | Not covered | **Too high.** Checking the attendance sheet cannot compensate for explicitly sending a student away without verifying the collector. |

The first three cases used the earlier grading recipes. [Version 10](../../src/server/interpretation-content.ts) separates diagnosis from preservation, recognises the intended contact and applies only the recovery safeguard the roles received. Contradictory credit for an explicit authority bypass now fails validation rather than being silently changed. *Print* still had the earlier diagnosis rule. *Shortcut* exposed the remaining service-safety problem. Version 11 separates that check from the minimum service decision.

The last three new runs used the final selection of recipes. They matched **53/53** labels, including four on an initial divided answer, or **49/49** on closing answers. This includes examples of no preservation, an unassigned custodian and a specific request for IT to save evidence. It is encouraging, not a guarantee for other answers.

**What the code can enforce:** applying the revised validator offline to the original *Rushed* response rejected the combination of “authority contradicted” and partial credit. The *Shortcut* live assessment correctly gave no authority credit while recognising the contact procedure. Other distinctions, such as reading a log versus keeping it, still require interpretation and review. The validator cannot fix a mistaken reading of the evidence on its own.

## What the recommendations mean

The earlier [9/9](classhub-repeat.md) was three choices on one script played three times. Here **24/24** means three suggested next updates on each of eight runs. The system also withheld advice twice, as expected, before clarification. All 60 individual condition judgements matched. Five different routes occurred. These are comparisons with a development key, not grades, nine people, independent votes or AI releases.

- **2:** What connections stay up or change, and within whose authority?
- **3:** What limited service, using which records or tools, checked by whom?
- **5:** Is normal use conditional on checks and the appropriate decision maker?

For these two packages A fits the stated conditions. B follows up an omission or contrary proposal. A genuine unresolved decision can leave both unselected. The [server](../../src/server/branch-assessment.ts) uses the actual approved triggers, not the letters.

**Where I would pause:** *Handover* named paper attendance, the printed list and a desk checker. That fits 3A. The same answer explicitly bypassed collection verification. The safeguard was correctly marked **not covered**. I would ask, “If you cannot confirm who may collect, where does the student wait and whom do you call?” The facilitator now sees a separate missing or unclear check alongside an otherwise supported suggestion. The app never selects or releases it for them.

## Report review

**Full record:** all eight drafts quoted all five complete closing actions directly. No reply needed the separate context fallback. Of 120 team fields, 116 were quoted in full. The omissions were three secondary questions in *Rushed* (wait, sign and progress) and one request for a second attendance sheet in *Shortcut*. All remain in the saved record. The final three reports included all 45 fields. A citation measures what was selected, not understanding or execution.

**Final responses:** seven of eight drafts passed validation. The first three included a case that treated unsafe definite steps as strengths and another that confused reconnection with normal use. Version 3 added a way to challenge explicit bypasses but *Print* ended halfway through a 300-character question. The service correctly rejected it. Version 4 requests one concise, complete question per open point. All four subsequent drafts passed, preserving 20/20 replies and 60/60 team fields. No retry was counted as a first pass. Earlier drafts and the local model retain their original recipe.

**My edits before acceptance:**

- *Print*, full v10: replace “Check the existing plan” with “Ask the organiser what staff would do and check any applicable procedure.” No plan was supplied. The new record and full v11 make this distinction explicit. *Dispatch* respected it.
- *Shortcut*, action 5: keep the link to the recovery evidence, not collection. “Centre Manager” appears in another finding but does not make it the right source.
- *Dispatch*, action 1: keep the evidence preservation gap, not the withheld approval limits. “Reported practice” is shared wording, not a reason to change the link. The app now shows the words that prompted both suggestions. A facilitator still has to decide.
- *Handover*: ask Operations how to reach and verify the manager rather than assuming IT owns the call. IT carries out the technical change. Write “When collection authority is uncertain, keep the student with staff.” Preserve the later correction without erasing the initial bypass.

## One exercise without a file

**Hillgate Print:** a courier is due and staff cannot open the dispatch files. Can the desk release jobs on paper without sending the same job twice? The team must separate a 90-minute manual working limit from a two-hour recovery target. The target is not an estimate or a promise.

I used the [tier opener and questions 1 to 16](irp-guiding-questions.md) to exercise the whole interview. Promoter normally uses the opener plus 1 to 10. The six further questions extend the discussion to Performer; neither set is an official certification form. This trial predated the [built-in interview](interview-app.md). The [fictional interview](../../evaluation/print-interview.mjs) supplied five guided values and a short typed account. The facilitator reviewed five entities and nine claims. No file, extraction request, diagram or plan was supplied. See [what was shared](guided-ai-risk.md#what-left-the-computer).

The first generation request took 106 seconds. The exercise reached review with five main updates, six follow-up options, 33 role messages and no structural coverage warnings. The application supplies fixed question and assessment wording; the model chose the scenario details, evidence and role messages within those constraints.

| Elapsed from first report | Pressure and decision I would put to the room |
| --- | --- |
| 0 min | Job files will not open. Which jobs face a cutoff? What do we keep before changes? |
| 15 min | IT needs direction. Who can decide on restrictions and what is the fallback if they cannot be reached? |
| 40 min | Can the desk dispatch from the signed list? Who checks the job number and address, records departures and holds mismatches? |
| 90 min | Is the backup trustworthy? When did manual work start and how long can it continue? |
| 145 min | A customer is chasing an order. Which jobs remain held until the paper register and recovered queue agree, and who can release normal work? |

**Verdict: credible response practice, not a plan test.** I would use this with three functions. Before release, shorten the repeated “shared files” wording, make the two desk messages at 2A and 2B more distinct, and confirm the courier cutoff or keep it explicitly unknown. The elapsed clock starts at the first report, not necessarily when paper work began. Do not announce the fallback has expired just because update 4 says +90. The Shift Lead is a reporting contact. With approval limits deliberately kept back, asking who may decide is appropriate. Do not grade recall of a private answer.

## Verify offline

After `npm.cmd run build`, the first command checks fictional intake without private files. The rest require the original private receipts on the preparation computer. Set `$series` to the absolute directory containing the eight case folders and `print-generation`. No command here calls a provider, opens a staged pilot database or submits a review to a real exercise.

```powershell
node evaluation/print-exercise.mjs
node evaluation/varied-audit.mjs "$series"
node evaluation/classhub-repeat.mjs --preview-team "$series\print-generation\generation.json" print
node --import tsx evaluation/classhub-repeat.mjs --routes "$env:LOCALAPPDATA\AI-TTX\ClassHub-February-2027-generation.json" careful
node --import tsx evaluation/classhub-repeat.mjs --routes "$series\print-generation\generation.json" dispatch
```

The [receipt audit](../../evaluation/varied-audit.mjs) checks hashes, prompt versions, exact team input, proposed labels, choices, closing references and evidence. It preserves the failed compact draft. Separate offline previews of all eight scripts produced manual worksheets with all five actions, closing gaps, criteria and three acknowledgements, including the *Print* script. This tests a fresh manual path; it does not complete the rejected draft.

The [route checks](../../evaluation/classhub-routes.mjs) exercised all eight combinations separately for each package: 64 releases and 192 matching role deliveries per package. The service rejected attempts without approval, participant approvals, stale approvals after a pause and choices from another parent update. Those are software checks, not extra subscription runs. The unplayed packages remain separate, each with all 11 entries awaiting review.
