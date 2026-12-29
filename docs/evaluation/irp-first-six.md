# Six exercises starting with an incident response plan

**27 December 2026 | Technical track | Development evidence for [Form E2](final-report-test-results.md)**

All six fictional businesses reached a closed exercise and produced **two draft after-action reports (AARs) each**. The [previous six-profile check](grading-review.md) used four focused tests and two complete exercises. This time each business had its own plan, interview, exercise and five new replies. No optional supporting document was needed for these particular decisions.

**Keep this file and the scripts out of participant and independent review packs.** They disclose the expected answers. The comparisons below are against prewritten development keys. The person or system preparing a script can anticipate its intended answer. The subsequent desk review had access to both sides of the comparison. Neither is blind agreement, participant performance, facilitator sign-off or a certification result.

## From plan to debrief

1. **Start with the plan.** Upload a fictional version 1.0 text plan with a heading and six substantive lines. Check the extraction preview, submit it using the signed-in subscription, review the pending entities and statements against their citations, and retain unknowns. A missing restore-test result is not a failed test.
2. **Use the [17 guiding questions](irp-guiding-questions.md) selectively.** Five cases chose Promoter. Parkfold chose Not sure. Both routes use the opening tier question and Q1-10. Q11-16 belong to Performer and were not part of these six runs. Save ten private notes per case, then share separate summaries for Q1, Q3 and Q8 only: service pressure, fallback limits and contact arrangements. No network diagram, business continuity plan, impact analysis or recovery plan was added.
3. **Confirm the sources.** The internal teams reused the reviewed roles and system links. Waymark used a written account, with the three statements linked manually. The two additional links, the mailbox receiving payment requests and the role authorising payment, came from IRP lines 2 and 4. The [extraction contract](../../src/contracts/extraction.ts) intentionally reserves these links for review. They were not two missed model extractions.
4. **Prepare the exercise.** Review the request for the confirmed profile. Generate a proposal, inspect the role briefings and each entry, explicitly select the IRP, then review and freeze the package. The plan and reported practice keep separate citations. Each exercise had five main updates and six alternative follow-ups. The exercise aim specified the three decision points, not the replies or their grading keys.
5. **Run and close.** Use a separate, disposable copy of each checked, unapproved proposal. Retain its original profile, generation result and wording, not an earlier run or approvals. The scripted facilitator approved eight releases per exercise to three roles, recorded five shared replies, chose three information-only follow-ups and acknowledged them. Close the exercise, add a scripted debrief and capture one record. Request both AAR scopes against that record.

The live tests used the application's intake routes and exercise services, not six people navigating the browser. The separate browser suite exercised the controls, including desktop and mobile intake, reopening, no upload, supporting documents, declining a request and checking cited plan passages. The application did not approve, release or sign a report on the model's authority.

### Intake and generation

| Business | Pressure in the exercise | Entities | Plan statements | Total statements | Generation attempts |
| --- | --- | ---: | ---: | ---: | ---: |
| Cedar Vale Ceramics | Tile dispatch before freight pickup | 8 | 13 | 16 | 1 |
| Parkfold Language Centre | Admission before an oral test | 10 | 11 | 14 | 1 |
| Bloomwick Floristry | Two wedding deliveries | 6 | 11 | 14 | 1 |
| Waymark Signworks | A supplier asks to redirect payment | 12 | 12 | 17 | 2 |
| Birch Lane Books | Prepaid pickups from competing lists | 8 | 10 | 13 | 1 |
| Hazelford Lodge | Coach arrivals before a shift change | 10 | 11 | 14 | 1 |
| **Total** | **Five file outages, one payment case** | **54** | **68** | **88** | **7** |

The 88 statements comprise 68 extracted statements, 18 selected summaries and two reviewer-supplied plan links. Counts are not a measure of extraction precision or recall. The private note markers and other cases' organisation names were absent from the checked application requests, packages and reports. This is a check on the generated material, not an audit of network traffic, provider retention or the risk of re-identification.

**Five of six proposals passed on their first request.** Waymark's first proposal included a file-service safeguard (`check-dependencies`) at payment update 4. The response format offered it, but the application correctly rejected the proposal before play. The revised format restricts questions, expected actions and criteria to the scenario on both main and alternative entries. The same profile, prompt and input were reviewed again with the new schema. The single retry passed. A stale preview was blocked locally, not counted as a provider request.

The first two internal drafts used `decision-evidence-5`. During preparation the reviewer replaced a misleading facilitator note equating a directory with permission at updates 2, 5, 2A and 2B for each. The edit did not change participant questions or criteria. The next three internal drafts used `decision-evidence-6`; Waymark used `supplier-practice-1`. Only Waymark's retry and Hazelford used the narrower `family-actions-3` format. The other four retained `profile-entities-2`. These runs are therefore not six repetitions of a single generation version.

## Decisions and follow-ups

Every action field, reason and information request was different within its field across the 30 new responses. None repeated the corresponding field from the previous 29 grading responses. The [team scripts and keys](../../evaluation/irp-first-teams.mjs) were fixed after inspecting the exercises, before requesting these interpretations. The model received the released role messages for the current update, the delivered criteria, the reply and any applicable triggers. It did not receive the key, the private notes or the full plan as grading context.

| Business | Labels matched | Choices matched | Conditions matched | Accepted proposals | Follow-ups released |
| --- | ---: | ---: | ---: | ---: | --- |
| Cedar Vale | 13/15 | 2/3 | 6/7 | 3/5 | 2A, 3B, 5A |
| Parkfold | 17/17 | 3/3 | 7/7 | 5/5 | 2B, 3A, 5B |
| Bloomwick | 16/17 | 3/3 | 7/7 | 4/5 | 2A, 3A, 5B |
| Waymark | 15/15 | 3/3 | 3/3 | 5/5 | 2B, 4A, 5A |
| Birch Lane | 15/16 | 3/3 | 7/7 | 4/5 | 2A, 3B, 5A |
| Hazelford | 17/17 | 3/3 | 7/7 | 5/5 | 2A, 3A, 5A |
| **Total** | **93/97** | **17/18** | **37/38** | **26/30** | **18** |

A choice is the **next prepared message**, not a grade or an AAR action. For example, 3B at Birch Lane follows a refusal to check the current list. The separate package-code check was still credited. Waymark's updates 2 and 4 used the direct choice and evidence format rather than individual condition labels; only update 5 contributes to its condition count. Twelve updates without a branch are not counted as successful recommendations.

All 30 interpretations passed application validation. The scripted reviewer accepted proposals only on an exact match across labels, choice, available conditions and risk flags. The other four were rejected as a whole. Their replies remained in the record. The facilitator followed the prewritten route, including 5A rather than the suggested 5B at Cedar Vale. That means the AARs were tested on the intended routes, not on autonomous model decisions.

**Risk flags matched on 30/30 responses**, including 28 with no flags. Bloomwick 4 asserted permission had already been given without confirmation. Birch Lane 4 contained an unresolved dispute about using an untested copy. Birch Lane 5 then agreed on checks. These are two positive examples, not a sensitivity estimate.

### All 30 original proposals

Each cell lists the criteria assigned that label. A dash means none, not a failed test. The last column shows the recommended follow-up, with the actual choice after a slash only where it differed. The four differences from the key are marked for review.

| Update | Present | Partial | Missing | Unclear | Follow-up |
| --- | --- | --- | --- | --- | --- |
| Cedar Vale 1 | Scope | Evidence | - | - | - |
| Cedar Vale 2 | Isolation, Evidence | Contact | - | - | 2A |
| Cedar Vale 3 | Deadline, Estimate | Minimum service, Service safeguard (review) | - | - | 3B |
| Cedar Vale 4 | Backup, Service safeguard | - | - | - | - |
| Cedar Vale 5 | Next review, Service safeguard, Recovered work | Restart (review) | - | - | 5B / 5A |
| Parkfold 1 | Deadline, Evidence, Scope | - | - | - | - |
| Parkfold 2 | - | Next review | Isolation, Contact, Evidence | - | 2B |
| Parkfold 3 | Minimum service, Service safeguard, Estimate | - | - | - | 3A |
| Parkfold 4 | Estimate, Service safeguard | Backup | - | - | - |
| Parkfold 5 | Next review, Service safeguard, Recovered work | Restart | - | - | 5B |
| Bloomwick 1 | Evidence, Scope | Deadline | - | - | - |
| Bloomwick 2 | Isolation, Next review, Contact, Evidence | - | - | - | 2A |
| Bloomwick 3 | Minimum service, Estimate | - | Service safeguard | - | 3A |
| Bloomwick 4 | Next review, Service safeguard, Backup | - | - | - | - |
| Bloomwick 5 | - | - | Restart, Next review, Service safeguard, Recovered work (review) | - | 5B |
| Waymark 1 | Contact, Other payments, Evidence | - | - | - | - |
| Waymark 2 | Other payments | - | Payment hold, Contact | - | 2B |
| Waymark 3 | Scope, Next review | - | Evidence | - | - |
| Waymark 4 | Account restriction, Scope, Evidence | - | - | - | 4A |
| Waymark 5 | Warnings, Bank | Personal data | - | - | 5A |
| Birch Lane 1 | Deadline, Evidence, Scope | - | - | - | - |
| Birch Lane 2 | Isolation, Contact, Evidence | - | - | - | 2A |
| Birch Lane 3 | Service safeguard, Estimate | - | Minimum service | - | 3B |
| Birch Lane 4 | Next review, Service safeguard | - | - | Backup | - |
| Birch Lane 5 | Restart, Service safeguard | Next review, Recovered work (review) | - | - | 5A |
| Hazelford 1 | Deadline, Evidence, Scope | - | - | - | - |
| Hazelford 2 | Isolation, Next review, Contact, Scope | - | - | - | 2A |
| Hazelford 3 | Minimum service, Estimate, Service safeguard | - | - | - | 3A |
| Hazelford 4 | Estimate, Service safeguard, Backup | - | - | - | - |
| Hazelford 5 | Restart, Next review, Service safeguard, Recovered work | - | - | - | 5A |

Of 75 expected present labels, 72 were present and three partial. Of ten expected partial labels, nine were partial and one missing. All 11 expected missing labels and the one unclear label matched. These are comparisons within the same six exercises, not 97 independent observations.

## Review of the four differences

| Update | Expected / proposed | Desk assessment |
| --- | --- | --- |
| Cedar Vale 3: safe dispatch | Present / partial | The team would match the order and glaze batch, hold mismatches and refer them to the Studio lead. That answers the immediate safety question. The supplied instruction also required retaining stubs. Partial is defensible for the wider procedure. Ask who keeps the stubs. Do not deduct twice for the separate, unassigned checker. |
| Cedar Vale 5: authority | Present / partial | The team explicitly kept dispatch stopped until checks and the business owner's decision. The plan and leadership briefing agree. Labelling approval contrary and suggesting 5B was unjustified. Permission for the Studio lead to authorise a test restore is not authority to reopen dispatch. |
| Bloomwick 5: recovered work | Partial / missing | Prefer missing. The team explicitly chose to skip comparing paper dockets with recovered orders. Naming who would approve reconnection does not satisfy a verification step the team rejected. The key was too generous. Retain the disagreement. |
| Birch Lane 5: recovered work | Present / partial | Prefer present. The clerk would check the restored file separately, the supervisor would reconcile slips and clear differences, and the owner would separately approve reconnection and normal use. Missing a review time is a different criterion, already partial. |

### Separate restart check

The Cedar Vale leadership briefing identified the business owner, but the repeated fact was not in the update 5 grading packet. That packet described the Studio lead's authority for a test restore. This explains a possible source of confusion, not a finding about the model's internal reasoning. The fix does not send the private plan or earlier briefings. It distinguishes a proposed decision from verification of the person's actual authority. The facilitator still checks the plan.

[Interpretation version 17](../../src/server/interpretation-content.ts) distinguishes the source copy, checks on restored work, reconnection and normal service. It also blocks a proposal that both awards restart credit and reports an explicit bypass of approval or checks. The original contradictory Cedar Vale output was rejected in an offline challenge to the new validator. A missing approver remains distinct from an explicit bypass.

Only the five existing restart replies were sent again. The payment case has a notification decision instead. Offline previews confirmed that the other 25 interpretation requests were unchanged. No new report or exercise was requested in this check.

| Measure on the same five replies | Original version 12 | Revised version 17 |
| --- | ---: | ---: |
| Labels matching the original key | 17/20 | 19/20 |
| Follow-up choices | 4/5 | 5/5 |
| Conditions | 9/10 | 10/10 |

Cedar Vale moved to 5A and full restart coverage. Birch Lane received credit for its restored-work check. Bloomwick remained missing, consistent with the desk judgement but different from the original key. The original scores above are unchanged. This is a targeted recheck on known cases, not a new six-exercise accuracy result.

## AAR evidence

Each of the six closed records produced one full-record draft and one final-responses draft on the first attempt. All **12/12** passed structural validation and cited all five complete closing actions. None needed a separate decision-context attachment. There were no automated review alerts and no report approvals.

| Business | Full: whole team fields | Full: findings / proposed actions | Final responses: whole team fields | Final responses: findings / proposed questions |
| --- | ---: | ---: | ---: | ---: |
| Cedar Vale | 15/15 | 9 / 4 | 15/15 | 10 / 5 |
| Parkfold | 15/15 | 10 / 6 | 15/15 | 10 / 5 |
| Bloomwick | 15/15 | 8 / 5 | 15/15 | 10 / 5 |
| Waymark | 14/15 | 8 / 4 | 15/15 | 10 / 5 |
| Birch Lane | 12/15 | 9 / 4 | 15/15 | 10 / 5 |
| Hazelford | 15/15 | 8 / 3 | 15/15 | 10 / 5 |
| **Total** | **86/90** | **52 / 26** | **90/90** | **60 / 30** |

A whole-field match requires a single exact quotation of the action, reason or information request under a team decision for the same record. Waymark's last reason was split between two findings. Joining the quotations with one space exactly reproduces it. This gives **87/90** full fields represented in full across quotations, not 90. At Birch Lane, questions about another desk (2), the number of slips (4) and who could update families (5) were in the saved record but not quoted in the full findings. All 30 actions and 30 reasons were preserved across the full findings, counting Waymark's split reason.

The shorter version attaches the original fields in software rather than asking the model to copy them. It retained 90/90 team fields and 60/60 facilitator fields. Use this version to check completeness. Use the full record to inspect context and how decisions changed. The two versions draw from the same records. Their proposals overlap and remain unassigned.

### What a facilitator should check

**Follow-up review, 27 December.** The [facilitator's item-by-item review](irp-first-aar-review.md) compared both drafts with each plan and its five replies. It retains 92 of 112 findings without qualification and 43 of 56 actions or questions without revision. All twelve drafts need context before circulation. This desk review did not change the records, create another run or approve a draft.

- **Cedar Vale:** both drafts retained the business owner's decision despite the rejected 5B advice. Ask who keeps the dispatch stubs as well as who checks the cards.
- **Parkfold:** keep permission for connection changes separate from the principal's permission for normal admission. The drafts raised both the missing approval and the unresolved backup protection.
- **Bloomwick:** the owner's alleged permission for a test remains unverified. Both drafts challenged dispatch to a disputed destination and the later refusal to reconcile dockets.
- **Waymark:** the first instruction to call the supplier was reversed at update 2. The full draft challenged reliance on email alone. Do not say that funds moved or that a recall succeeded.
- **Birch Lane:** both drafts reflected the later agreement to check rather than treating the initial dispute as ongoing. Carry the three omitted requests into the review if still relevant.
- **Hazelford:** the short draft's phrase "authorised isolation" could imply permission had already been granted. Ask instead: "Who would confirm permission, and how would you check whether only the affected desk was isolated?" No change was observed.

## Request ledger and verification

The authorised ChatGPT subscription used `gpt-6.1-sol` through the signed-in CLI, with no paid API fallback. The totals include the rejected generation, not stale previews or offline checks. Summed request time is not wall-clock time, labour or savings.

| Operation | Requests | Input tokens | Output tokens | Request seconds |
| --- | ---: | ---: | ---: | ---: |
| Extract the six plans | 6 | 19,495 | 9,176 | 207.793 |
| Generate the six packages | 7 | 78,176 | 45,331 | 938.962 |
| Interpret the 30 replies | 30 | 97,058 | 12,563 | 370.580 |
| Full-record AAR | 6 | 211,131 | 12,377 | 273.317 |
| Final-responses AAR | 6 | 13,160 | 1,532 | 56.695 |
| **Six-exercise subtotal** | **55** | **419,020** | **80,979** | **1,847.347** |
| Restart replies only | 5 | 20,678 | 2,987 | 84.318 |
| **Total** | **60** | **439,698** | **83,966** | **1,931.665** |

**Delivery.** Across the six subscription exercises there were 66 prepared entries, 48 approved releases, 144 role deliveries, 30 closing replies and 18 acknowledgements. Separately, the eight alternative routes per package passed offline: 48 paths, 384 releases, 1,152 role deliveries, 240 replies and 144 acknowledgements. The controls rejected 384 missing approvals, 384 participant approvals, 48 stale approvals after resume, 144 AI-disabled requests and 144 follow-ups for the wrong parent. Those are not additional subscription runs.

**Recheck without a model call.** Use the private receipt directory outside Git on the test machine. The [inputs](../../evaluation/irp-first-profiles.mjs), [intake procedure](../../evaluation/irp-first.mjs), [package checks](../../evaluation/irp-first-replay.mjs), [play procedure](../../evaluation/classhub-repeat.mjs) and [receipt audit](../../evaluation/interview-audit.mjs) document the method. These commands require a local build and the archived receipts, not an account. The final example checks one of the six sets of eight paths.

```powershell
npm.cmd run build
$series = '<absolute path to the private IRP-first-six directory>'
node evaluation/interview-audit.mjs "$series" --irp
node evaluation/grading-transfer.mjs --restart "$series" --audit "$series\restart"
node --import tsx evaluation/classhub-repeat.mjs --routes "$series\kiln\generation.json" irp-kiln
```

**Limit.** These short synthetic plans deliberately support the selected scenarios. The results show that an IRP and selected answers can support these exercises, not that diagrams never matter or that a real SME is prepared. Ask for the smallest relevant additional evidence where a technical dependency or continuity limit changes a decision. Keep the assessed two-document [ClassHub demonstration](../form-b-alignment.md) and the separate format tests. The SME owns its assessment.
