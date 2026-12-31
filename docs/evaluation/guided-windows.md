# Guided Windows exercise: verification

**30 December 2026 | Technical prototype, fictional material.** This is an engineering check of a prepared application. It is not an independent SME trial, an approval of exercise content, a live AI comparison or a Cyber Trust assessment. The [earlier demonstration](validation-report.md#iteration-7-integrated-rehearsal) and [corrected pilot](../handover/february-pilot.md) are separate cases.

## What changed for the team

One person can start the application, confirm the organisation, select the reviewed version, prepare and lead the exercise, then check the report. The facilitator does not have to install Docker, open a terminal, transfer a profile file, load account files or start AI helpers. The Windows ZIP is a build output, **not** the source archive. The facilitator still makes the decisions that affect the team.

The offline choices are the prepared ClassHub case and a shared-files scenario for a confirmed service with direct internal IT support and three distinct roles. The second is not a general-purpose generator. The 30 December application started with AI off. The [later Windows check](#ai-assisted-startup) covers the new default. The Windows application does not generate images.

## Method

Use the [build and test instructions](../handover/operator-guide.md#build-the-windows-package) and the [team walkthrough](../user-guide.md#five-steps-for-the-facilitator). The [Windows check](../../scripts/test-windows.ts) extracts the distribution into a new temporary directory. It starts the document case and the prepared example in **separate empty data folders**. It checks the archive for unexpected files, the local service, packaged assets, sign-in and restart. The test driver is outside the distribution. There is no previously confirmed organisation, approved package or team reply in either starting folder.

The [launcher check](../../launcher/Check.cs) exercises the packaged Windows program on a private desktop. It inspects the first-use code controls, confirmation, local address, child service, sign-in, restart and refusal to replace a missing access file. It captures the browser address instead of starting the person's default browser. A separate headless Chromium session then drives the extracted service with its bundled Node executable. This does not test downloading over the Internet, Windows reputation checks, an actual default-browser handoff or a second physical computer. The package is unsigned.

The [browser exercise](../../tests/browser/guided-journey.ts) uses the app's controls, including sign-out between roles. The driver supplies a temporary facilitator code rather than asking someone to transcribe it. It reads each private pass only for sign-in. No reply, approval or release is inserted directly into the database. The driver checks successful requests, the selected inboxes, the downloaded worksheet and the print layout. Separate server checks verify access and persistence. No generated codes or raw exercise records are included here.

**Separate format check (FB-04).** The basic ZIP check used the packaged service, not the browser, for the two PDFs. In a different draft it imported an editable draw.io diagram, a business continuity plan in DOCX, a business impact analysis in text and a disaster recovery plan in text. It checked the expected words and their locations. The first test incorrectly expected the drawing to produce no statement. An explicit connector should produce a proposal. The corrected test checked that this was the only statement, still pending and linked to the drawing. No change to the import rules was needed. This checks file handling, not whether the documents are complete or the decisions appropriate.

## Three Separate Cases

| Case | What was checked | What it does not show |
| --- | --- | --- |
| **Prepared ClassHub example** | Confirmed the example, accepted all 11 entries individually, approved and locked the package, briefed three roles, approved and sent eight updates, opened each delivery as all three roles, recorded five shared replies and three information-only acknowledgements. Completed the discussion and debrief, saved a fixed record, classified five findings, proposed one improvement and submitted the scripted facilitator review. Checked the worksheet, print layout, PDF rendering and reopening the report after restart. | The example uses a prepared profile. No extraction or live AI was requested. The test chose the first alternative at all three decisions. It did not independently judge which choice was best. |
| **Plan first, plus a diagram and answers** | Started with the supplied Merlion incident response plan (IRP) v1.2 and 20 November network PDF. Verified separate sources, readable passages and no inferred claims from the uploads. Added five answers, linked the diagram to the service and IRP page 3 to IT support, checked both explanations and kept escalation unknown. Selected the plan by title and version. Confirmed this was the new shared-files exercise, not the prepared example. Reviewed 11 entries, chose 2B, 3B and 5B, checked all 24 deliveries and recorded five different replies. Reopened the report and checked both sets of source links after restart. | The driver selected the quotations and made the decisions. The app did not verify a plan automatically. Only the service and IT support links were checked here. The two documents alone did not produce a reviewed exercise. |
| **Atlas Hall Bookings, no files** | At a 390 by 844 browser size, confirmed reported practice, mapped three roles, prepared a different exercise, reviewed all 11 entries and reached the briefing. Started the discussion and approved the first update without sending it. After the second restart the facilitator had to resume and approve again before the first delivery. | This is response practice and a recovery check, not a written plan review or another completed report. |

Each completed case included a manual report with five findings and one proposed improvement. The worksheet contained the five replies and proposal. The print layout showed the proposal and produced a PDF. The driver did not use the system print dialog or send a print job.

The one-computer check deliberately visited every inbox. Each full exercise required three participant sign-ins for the briefing, then 24 for the eight deliveries. The facilitator signed in ten times including the initial sign-in. That cost is real: the full facilitator code still protects each return. The test driver fills codes automatically, so its duration is **not** a measure of human effort or time saved. The computer and Windows account must be trusted. Do not store codes in a shared password manager or leave earlier tabs open.

## Form B Cross-Check

The [source map](../form-b-alignment.md) identifies the reviewed Form B, its hash, 12 objectives and 14 outputs. In Form B, an *inject* is an exercise update. The agreed interpretation remains five main updates plus two alternatives at each of three decisions: **11 prepared, eight delivered and five response rounds**. The three unchosen alternatives are not delivered. No assessment requirement has been replaced by the quicker starting route.

| Objectives | Evidence retained or added | Still separate |
| --- | --- | --- |
| FB-01 and FB-02 | [Requirements](../PROJECT.md#form-b-traceability), [Cyber Trust map](../cyber-trust.md#incident-response), defined facilitator and participant responsibilities. | The SME owns its self-assessment and decision on AI risk. Account use is not participation or understanding under B.21.4. |
| FB-03 to FB-05 | [Input and source tests](../../tests/intake.test.ts), [reconciliation](../../tests/reconciliation.test.ts), [reviewed version selection](../../tests/package-selection.test.ts) and the mixed-input browser case above. Older or unrelated versions cannot silently replace the confirmed one. | Keep the [diagram and IRP demonstration](validation-report.md#iteration-7-integrated-rehearsal), extraction evaluation and separate text-based business continuity, impact and recovery format tests. Five answers are not substitutes for any of them. |
| FB-06 and FB-07 | Profile and pathway checks, matching support, distinct roles, [ClassHub role checks](../../tests/merlion-sample.test.ts), [guided review](../../tests/browser/guided-generation.spec.ts), individual acceptance, correction, rejection and locking. | A plausible scenario does not establish an incident. Review realism and what each role can actually answer. |
| FB-08 | [Guided journey, restart and handover](../../tests/browser/guided-exercise.spec.ts), [room access](../../tests/room-access.test.ts), [approval and recovery](../../tests/browser/recovery.spec.ts) and [combined review and closure](../../tests/guided-outcomes.test.ts). Approval and sending remain separate. | Browser isolation is not isolation from someone who controls the computer. |
| FB-09 | [Interpretation checks](../../tests/browser/interpretation.spec.ts), [desktop AI helper with simulated replies](../../tests/desktop-ai.test.ts), manual interpretation and a human-controlled choice between reviewed options. | The offline walkthrough did not validate live AI quality. Use the [earlier comparisons](../form-b-alignment.md#objective-coverage) for that question. Independent agreement remains open. |
| FB-10 | [Debrief and findings](../../tests/browser/guided-outcomes.spec.ts), cited responses, separate observations for missing replies, a saved record, printable review and proposed improvement. | A scripted click is not a facilitator's sign-off. No owner, deadline, implemented change or successful recovery was demonstrated. |
| FB-11 and FB-12 | Repeatable software checks, [team guide](../user-guide.md), [source and handover](../handover/README.md) and preparation for a user trial. | Collect independent judgements, intended-user observations and recipient setup results. Finish the candidate's report, presentation, delivery and submission. |

**Fairness limit.** New ClassHub drafts give Leadership the manager and Director limits, Operations the collection rule and IT the backup uncertainties. IT receives the reconnection question at update 5. The example is not a complete copy of the plan. In particular it does not include the exact consultation instruction before reconnection, every joint front desk check or a separate data protection duty. Check the original IRP before deciding what to assess. Do not mark a team down for a rule it was never given, or call an exercise omission a defect in its plan.

## Verification Record

This table identifies the **earlier offline build** of 30 December 2026. The [later checks with live AI](off-script-live.md#software-checks) identify the replacement Windows ZIP separately. Both came from local working copies with uncommitted changes. Neither unsigned archive was published. A hash identifies a particular build, not every rebuild from the same source.

| Item | Result |
| --- | --- |
| `build/TTX-Platform-Windows.zip` | 53,606,132 bytes. SHA-256: `ce45807040825bb5e2afc3aa40ff19cfaa810860364fc08f34bbb746dc9d9791` |
| `npm run check` | Formatting, lint, types, 444 tests and build passed. Vite reported a 674 kB JavaScript file above its 500 kB advisory threshold. |
| `npm run test:browser` | All 74 tests passed in Chromium on this build, including the original workspace, the guided exercise and recovery after a service restart. |
| `npm run test:windows` | Both PDFs, four additional format checks, local access, restart and saved sources passed. |
| `npm run test:windows -- --launcher --exercise` | The launcher, both reports, role handovers, saved evidence and the separate restart case passed. The additional `--screens` check covered 1366 by 768 and 390 by 844 browser sizes. |

The starting safeguard check stopped at an ambiguous match for the same message in two methods. A different refusal masked a missing profile check, and an altered locked package was being caught too late by a later check. The revised test locates the intended method, checks all targets before starting, and tests the original refusal directly. The [generation checks](../../scripts/check-generation-mutations.ts) detected **86 of 86** selected removals, including the original 74 and new checks for the selection and offline workflow. The [report checks](../../scripts/check-aar-mutations.ts) detected **29 of 29**. Each suite first passed on unchanged code. These counts do not imply every possible failure or control was tested.

The first complete browser pass exposed a return-to-profile regression after a service restart. Sign-in now returns to the exercise view without retaining its private data, approval or session. A separate check covers switching organisations with two unfinished drafts and returning to each without creating another.

Linking a plan passage to a reported answer does not change its earlier explanation. During the document check the earlier text still said no plan passage had been verified. Adding or removing a passage, editing a quote or changing the explanation now returns the statement to pending in the editor. When the sources include both a document and a reported answer, the reviewer sees a reminder to distinguish them. The test edits the explanation, accepts the statement and checks the updated wording in the participant view. This is a prompt for human review, not an automatic check of truth.

## Replacing the application folder

**30 December 2026 | Same ZIP, not a version upgrade.** A separate one-off check extracted the archive identified above into two different program folders. It used the packaged server and a temporary Windows data location, not the facilitator's own records. Headless Chromium repeated the [document exercise](../../tests/browser/guided-journey.ts) with AI off. This was a repeat of the scripted check, not another independent exercise.

1. From the first folder, complete the two-PDF case with the five additional answers. After the scripted review, download the private worksheet, check the proposed front desk action and both source links, then stop the service. Copy the whole stopped data folder to a private backup.
2. Start the second extraction against the original data location. Check that the old session cannot read the profiles. Sign in again, open the report and compare the worksheet and source links.
3. Stop the service. Restore the backup into a different empty data location. Start the first extraction against that copy and repeat the checks.

Both reopenings refused the original session, accepted a fresh sign-in, displayed the same proposal and returned a worksheet with the same SHA-256 digest as the first download. The service still linked to the diagram and the support statement to the IRP. The temporary files were removed. The check did not replace a running application, install a different version, convert a database or test Windows download policy. Repeat the [release checks](../handover/operator-guide.md#updating-an-installation) before relying on an upgrade.

## Distribution checks

The ZIP had 1,697 files and no duplicate names after ignoring letter case. Outside the runtime it contained the launcher, first-use text and two fictional PDFs. The guide and PDFs matched the local originals. An extra filename check initially flagged eight Markdown files. All eight were dependency licence notices. The revised check allowed only those notices in the dependency folder and found no other Markdown, source map, Word document or CSV file. This was a file inventory, not a review of the rights to distribute the material or proof that every file is safe.

The [Docker comparison](validation-report.md#windows-and-docker-comparison) checked all 101 compiled application files against the Linux image. Neither this comparison nor the local ZIP check involved publication or a GitHub download.

## AI-assisted startup

**31 December 2026 | [Windows build](../handover/release-draft.md), not a release.** The [new first screen](../DECISIONS.md#adr-066---offer-ai-assistance-first-on-windows) selects AI assistance. The facilitator chooses where to open the exercise before anyone signs in. This removes the restart previously needed to enable AI. The facilitator can still choose to work without it. The managed Docker configuration did not change.

| Check | Observation | Limit |
| --- | --- | --- |
| [Packaged launcher](../../launcher/Check.cs) on a private Windows desktop | AI was selected. Cancelling network selection or closing AI setup returned to the first screen before creating an account. The test checked missing software, rechecking sign-in, choosing browser sign-in, a failed helper check and **Continue without AI**. The private code appeared once. **Open exercise** reopened the facilitator address without restarting. | A temporary test program stood in for Codex during the sign-in steps. No real account was signed out or connected. The test captured the browser address and did not bind a Windows network port. |
| Existing sign-in on this computer | In a separate temporary folder, the extracted service recognised the installed Codex sign-in and passed the local tool check. Chromium opened **Prepare a new exercise** first. Both supplied PDFs were imported. The facilitator opened and cancelled the source and draft previews, then prepared a manual draft and saved the plan. No hosted task was submitted. | This tested a local sign-in check, not a fresh browser login, subscription limits or a live model response. |
| [Guided browser test](../../tests/browser/guided-exercise.spec.ts) | With AI enabled, the suitable scenario and **Draft with AI** were selected. After cancelling the preview, the facilitator could choose the offline draft. A hidden radio button had cleared the visible scenario selection. The corrected test checks the actual visible selection. | The test used a configured test service and fictional answers. |
| [Network startup](../../scripts/test-network.ts) | The launcher sends the network settings before the AI decision. The initial combined check stalled after **Continue without AI**. A [focused test](../../tests/network-config.test.ts) reproduced a lost reply. After the correction, both HTTP and HTTPS started on the same settings after an explicit decision to continue without AI. | An isolated Linux network on one computer, not four physical laptops. |

The direct HTTP case used four sign-ins. It checked all 24 role messages against the locked package, eight deliveries, five replies, the reviewed report and sign-out. The HTTPS case rejected an untrusted certificate on the host and in the browser, then checked a trusted connection, replacement of one pass, reconnection, a team reply, closure and restart. The test authority stayed inside the temporary container. HTTP does not encrypt the exercise.

A separate one-off check kept AI enabled with a test helper on the isolated network. The facilitator imported both PDFs, saw the AI choice selected, then chose the manual draft. Four browser sessions reached the reviewed report. All 24 role messages matched. Participants could not open the organisation, package, facilitator review or report. The helper received no tasks. This checked that choosing manual work does not require disconnecting AI or the team.

The two [Windows package checks](../handover/operator-guide.md#build-the-windows-package) passed, including the separate document formats, two complete manual reports and the restart case. All 108 compiled application files in the ZIP matched the corresponding files in the Linux test image. The image had nine additional files. This comparison does not include the Windows launcher or prove that a particular network will allow access.

**Repeat checks.** On both Windows and Linux, `npm run check` passed with 510 tests and `npm run test:browser` passed all 83 cases. The existing warning about the main JavaScript file size remains. In a separate Linux test copy, the tests detected all 86 selected changes to [preparation safeguards](../../scripts/check-generation-mutations.ts), including the selected profile and locked package checks. They also detected all 32 changes to [report safeguards](../../scripts/check-aar-mutations.ts). These counts describe the selected checks, not all possible failures.

Keep this separate from the [live AI exercise](lan-rehearsal.md). The startup change does not change the review decisions, evidence required for a finding or the need for independent judgement.

## Windows release checks

**31 December 2026.** The [first GitHub build](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/actions/runs/52903950138) stopped when two test servers took longer than five seconds to start. The [next build](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/actions/runs/52906037747) passed all 83 browser tests but stopped at the launcher. Neither published a ZIP.

With UTF-8 console input, Windows added three bytes before the first message from the launcher. The service rejected **Check again**. The [launcher check](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/actions/runs/52908407837) reached only two of five setup prompts. A local test reproduced this with code page 65001, but not 437. The service now recognises one leading UTF-8 marker without changing the permitted choices or network settings. Two new tests failed before the fix and passed after it. The corrected ZIP passed the local launcher checks under both encodings. These checks simulate sign-in and do not require an AI account.

## Grouped source review

**31 December 2026, local browser checks.** The facilitator can keep up to six displayed service, system or role names together. A separate group can cover explicit statements that a service relies on a system. Two labels next to each other on a diagram or in a table are not enough. Support, authority, recovery, assumptions and conflicting accounts still need separate decisions.

The [browser checks](../../tests/browser/grouped-intake.spec.ts) used fixed suggestions, not a live AI request or an installed release. The comparison counts one choice to keep or leave out each suggestion in the detailed view. A decision on one displayed group counts as one choice in the guided view. Both routes save a decision per item.

| Fictional case | Individual choices | Guided choices | What the check established |
| --- | ---: | ---: | --- |
| Merlion plan and diagram, 16 names and eight statements | 24 | 12 | Three groups, one excluded name and eight separate statements. The facilitator saved partway through, reopened the draft, corrected the Director's permission to cover internet disconnection only and supplied a missing support detail separately. The confirmed profile kept the original quote, assumption and unknown test result. |
| Print shop, 28 names and 35 statements | 63 | 30 | Five groups of names, two groups of direct dependencies and 23 separate decisions. The review showed conflicting four-hour and eight-hour targets before saving. The test left out the old target and checked every saved decision. It did not confirm the profile. |

In Merlion, **Draft with AI** was selected. The test then chose the offline fallback. None of the 11 entries was accepted in advance. The [scripted exercise](../../tests/browser/guided-journey.ts) checked all 11, delivered eight updates to three roles and recorded five team replies. It checked the reviewed report, its private worksheet, print layout and saved version. This was one browser with separate sign-ins, not a network trial.

The print shop matches the size of an earlier AI output, not its contents. These counts exclude reading, opening quotes, editing, testing undo, entering reasons, answering questions, saving and confirming. They are not total clicks, preparation time or an independent assessment of accuracy. The [grouping tests](../../tests/intake-review.test.ts) also check that removing a name cannot bring a different name into that group.

## From source checks to the printed report

**31 December 2026, local changes.** In the [Windows preview](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/releases/tag/preview-d2065378a432), a scripted Merlion exercise took 51 decisions for 60 suggestions. The app cut off a planning note, one draft failed without a clear reason, and that attempt appeared above the completed discussion. The old record cannot establish why the draft failed.

| Step | What the browser checks established |
| --- | --- |
| [Check the sources](../../tests/browser/grouped-intake.spec.ts) | The AI request lists the documents first. The facilitator can still inspect every passage before sending. Related facts share a heading, not a new approval. The two fixed examples above still took 12 and 30 decisions. They are not a retest of the 60 live suggestions. |
| [Confirm the profile](../../tests/browser/guided-exercise.spec.ts) | A question about internal support no longer starts with a supplier instruction. Pasting 254 characters into a planning note kept all the text. The app asked for 14 fewer characters and prevented confirmation until the facilitator shortened the note and checked it again. |
| [Recover or resume](../../tests/browser/guided-generation.spec.ts) | A failed draft offers another request for approval or an eligible offline alternative. Cancelling does not send a request. Completed discussions appear newest first, above earlier failed attempts. No link to a successful retry is assumed. |
| [Check an assessment](../../tests/browser/interpretation.spec.ts) | The facilitator sees the reply, coverage and supporting quotes before opening the editor. The screen warns that a proposal does not prove anyone acted. The [participant view](../../tests/browser/guided-journey.ts) says **Waiting for the facilitator** before the exercise starts. |
| [Review an action and print](../../tests/browser/aar.spec.ts) | The editor shows the linked findings first. The facilitator can change the evidence and check the same finding numbers in print. Short source references lead to full record IDs and saved versions in an appendix. The worksheet retains the assigned role and date where available. |

**Local verification.** The Windows build passed 523 automated tests and 88 browser tests. The tests detected all 86 selected changes to [exercise preparation](../../scripts/check-generation-mutations.ts) and all 32 to [report safeguards](../../scripts/check-aar-mutations.ts). The 108 application files in the ZIP matched the tested build. Two fresh offline exercises reached reviewed reports. The checks included both Merlion PDFs, restarting, resuming and obtaining fresh approval. A separate printed example had ten short references. All ten matched the appendix. The first two pages contained no full record IDs or digital fingerprints.

These checks used fictional records and controlled AI replies. They test what the software shows, saves and permits, not the quality of a new AI reply, the time an SME would take or independent acceptance of a report.

## Checks before confirmation

**31 December 2026, working copy, not the ZIP above.** The [source review checks](../../tests/browser/grouped-intake.spec.ts) kept two clear service dependencies together but left a question for a separate decision. In [both editors](../../tests/browser/intake.spec.ts), changing a system name reopened the name, the service dependency and the support statement.

The [workshop checks](../../tests/browser/scenario-intake.spec.ts) used fictional records. After a change left no suitable scenario, the facilitator could restore the original plan statement for a fresh decision. The app did not accept it automatically. A supplier exercise took a date, time and time zone without adding internal support. Its 240-character planning note reached the AI request preview. Nothing was sent.

The [size check](../../tests/intake.test.ts) included the planning notes and supporting quotes. The app could preview an AI request with 160,000 bytes of profile data. One extra byte stopped confirmation where AI was the only option. An eligible shared files exercise could still proceed without AI. Two entries for the same role, differing only in spacing and capital letters, could not fill two team roles.

**Local verification.** Eight new regression tests failed on the earlier working copy and passed after correction. A separate browser comparison reproduced the missing **Restore for review** button. On the revised source, `npm run check` passed with 531 tests and `npm run test:browser` passed all 95 cases. The tests detected all 86 selected changes to exercise preparation and all 32 to report safeguards. These checks did not assess a new AI response or replace an independent review.

## Next Human Check

Give the intended facilitator only the approved ZIP and its first-use guide. Do not provide the script or answer key. Observe whether they can sign in, brief three people, keep private information separate, make a reasoned choice, resume after interruption and explain a proposed action from its source. Note each request for help, failed handover, incorrect assumption and any reason to stop. Record elapsed preparation and facilitation time separately. Use the [human return](human-review-return.md) for actual observations and independent judgements, not the engineering results above.
