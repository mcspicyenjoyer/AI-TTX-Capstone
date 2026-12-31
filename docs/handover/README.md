# TTX Platform | Form B handover

**30 December 2026 | Technical proof of concept.** This pack is for the coordinator. It reveals the outcomes. The case is fictional. The [14 December demonstration](../evaluation/validation-report.md#iteration-7-integrated-rehearsal) needed an offline correction. The [15 December retest](../evaluation/classhub-alignment-10.md) used a revised profile and two facilitator edits. Neither was a participant study.

**Review decision:** Suitable for a supervised demonstration. Revise the exercise questions and draft report before reuse. The [delegated AI review](../evaluation/classhub-review-2026-12-17.md) gives the reasons, including which issues belong to the exercise rather than the organisation. It is separate from supervisor feedback and report approval.

| I need to... | Open |
| --- | --- |
| Demonstrate the AI-assisted exercise | [Main sequence and fallback](demonstration.md#main-demonstration). The [ClassHub presentation](classhub.html) explains the earlier assisted case without making new requests. Offline play is a separate check. |
| Lead an exercise from Windows | [First use](<../../launcher/Start here.txt>) and [five steps](../user-guide.md#five-steps-for-the-facilitator). For the coordinator: [prepare the ZIP](operator-guide.md#build-the-windows-package) and check the [verification record](../evaluation/guided-windows.md). Do not give reviewers the answer key. |
| Use separate laptops | [Meeting setup](../user-guide.md#separate-laptops) and [direct HTTP or optional HTTPS](operator-guide.md#participant-network). The [live rehearsal](../evaluation/lan-rehearsal.md) used separate browsers on an isolated network, not four physical computers. |
| Prepare an update or a handover | [Automatic Windows releases and local build records](release-draft.md) and [updating an installation](operator-guide.md#updating-an-installation). A public pre-release is not a private pilot. |
| Check the managed installation | [Operator guide](operator-guide.md) for a clean start and delivery check. See the [Windows and Docker comparison](../evaluation/validation-report.md#windows-and-docker-comparison), the earlier [fresh Docker results](../evaluation/validation-report.md#fresh-docker-deployment) and the [SME walkthrough](../user-guide.md). |
| Prepare the February ClassHub pilot | [Open the corrected AI-assisted draft or the offline backup](february-pilot.md). Neither replaces the 14 December case for independent review. |
| Check whether a document is needed | [Interview-only exercise and varied replies](../evaluation/varied-teams.md), [what left the computer and the Singapore risk assessment](../evaluation/guided-ai-risk.md). Fictional practice only. |
| Assess the submission | [12 objectives, 14 outputs, scope and exclusions](../form-b-alignment.md), [report draft](report-draft.md), [validation report](../evaluation/validation-report.md#iteration-7-integrated-rehearsal). |
| Check academic readiness | [Circular F2: seven domains, remaining evidence and priorities](circular-f2.md). Project outputs alone cannot demonstrate conduct, presentation or submission. |
| Check the rubric and AAR for each exercise | [Facilitator checklist](../evaluation/tabletop-evaluation-guide.md#check-each-run), [private worksheet and report template](../evaluation/aar-template.md), [repeatability study](../evaluation/classhub-repeat.md). The [facilitator assessment](../evaluation/classhub-facilitator-review.md) discloses outcomes. Keep it out of the blind review. |
| Prepare the final report figures | [Figure 3: system architecture](../../AI_TTX_Architecture.html) and [editable Figma views](../diagrams/current-storyboard.md). The dashed path shows when fictional task data leaves the computer. These illustrations are not a record of the 14 December demonstration. |
| Collect evidence from people | Follow [human evidence](#human-evidence) below, in order. Do not start by sending this folder. |

## What is being handed over

The demonstration baseline [ae8f900](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/commit/ae8f90046086f4b3840c3648569945597a98a415) includes the post-rehearsal schema change. The integrated trial started on `6467cf1` with the [trial runner](../../evaluation/classhub-trial.mjs) adapted for the [script](../../evaluation/classhub-seven.mjs). Iteration 8 adds documentation, an offline review export and the test data for the Docker checks. The [separate subscription retest](../evaluation/validation-report.md#iteration-8-generation-retest) used one request and stopped at an unapproved package. It did not replace the played case.

The [reviewed source revision](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/commit/8c6f77aa3d1180df2fa836edacd609fadef4f1a8) includes four files missing from the earlier baseline. They are project files, not additional software to install.

| File | Purpose |
| --- | --- |
| [Plan review screen](../../src/ui/plan-changes.tsx) | Required to build the application. Shows changed and excluded statements before confirmation. |
| [Corrected case](../../evaluation/classhub-ten.mjs) | Supplies the revised profile and scripted decisions for the retest. The trial runner and offline audit import it. |
| [Confirmation check](../../evaluation/classhub-confirmation-audit.mjs) | Replays profile review on a separate copy of the 14 December evidence. It does not contact the AI provider. |
| [Alignment record](../evaluation/classhub-alignment-10.md) | Explains the 15 December corrections, remaining limitations and evidence. It is not an application input. |

Use the source tree as one unit. Keep [package-lock.json](../../package-lock.json) with the code, [config example](../../.env.example), [Compose](../../compose.yaml), [Dockerfile](../../Dockerfile), tests, scripts, evaluation data and versioned sample documents. The compiled app, dependency directory, signed school paperwork, machine accounts, operator archives, reviewer returns and external AI login are not part of the source distribution. The source includes answer keys and scripts capable of requesting AI; do not run a trial script as a setup step.

| Maintainer task | Start at | Rule to preserve |
| --- | --- | --- |
| Understand ownership and boundaries | [Requirements](../PROJECT.md#requirements), [architecture](../architecture.md), [decisions](../DECISIONS.md) | Technical play only. Operational development is separate. |
| Configure startup and storage | [Configuration](../../src/server/config.ts), [storage](../../src/server/storage.ts), [target selection](../../src/server/generation-setup.ts) | New unsynced local directory. Confirmed profile selection is not operator rebinding. |
| Change document extraction | [Source contract](../../src/contracts/intake.ts), [extraction](../../src/contracts/extraction.ts), [sme-extraction-6](../../src/server/extraction-prompt.ts), [profile](../../src/contracts/profile.ts) | Source locations, pending proposals and reviewer confirmation are distinct. |
| Change exercise content | [Threat library](../../src/server/threat-library.ts), [plan and provider schema](../../src/contracts/generation.ts), [generator instructions](../../src/server/generation-content.ts) | `generationPromptVersionFor` depends on support, family and notes. `family-notes-1` constrains provider output; server validation still applies. |
| Change facilitation or response review | [Exercise](../../src/contracts/exercise.ts), [release checks](../../src/server/exercise-service.ts), [interpretation schema](../../src/contracts/interpretation.ts), [versioned instructions](../../src/server/interpretation-content.ts) | Only approved options. No automatic send. A changed answer invalidates earlier advice. Version 7 distinguishes agreement from a claim of execution for the applicable review criterion. |
| Change records or report | [Saved record](../../src/contracts/record-report.ts), [AAR schema](../../src/contracts/aar.ts), [full report](../../src/server/aar-content.ts), [final responses](../../src/server/aar-responses.ts), [private worksheet](../../src/server/aar-worksheet.ts), [review checks](../../src/contracts/aar-review-checks.ts) | The demonstration used `record-only-aar-8`; the retest used `record-only-aar-9`. Full version 11 retains version 10's decision context and distinguishes reported practice. Hosted final-response version 4 challenges bypasses and requests one concise question per open point. Keep each draft with its own saved record and separate proposed from completed actions. |
| Verify a change | [Quality plan](../QUALITY.md), [tests](../../tests/), [browser checks](../../tests/browser/), [results](../evaluation/validation-report.md) | Check the affected workflow, including refusal and manual paths. Keep probes separate from independent observations. |

The linked TypeScript functions are the actual instruction templates. Do not maintain a second editable prompt copy in the handover. Optional image generation was not used in this case. App and [AI helper](../../src/server/subscription-worker.ts) must use compatible versions.

## Example inputs

**Assessed case.** Merlion Education, Tampines. Aim: test who can authorise ClassHub isolation, keep attendance and safe collection going, and decide when to reopen. Import only the [network PDF](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) and [incident response plan v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf). The earlier three-page plan is not interchangeable with this edition. Match the [source editions](../evaluation/classhub-rehearsal-2026-12-09.md#source-boundary). The one continuity note was to include uncertain collection and paper changes. Do not add a next-class time or a successful test result.

**Separate comparisons, not additional inputs to that run:**

- For text continuity, use the [draft BCP](../organisation/example-sme-02/business-continuity-plan.md) in a new draft with fictional data. Section 2 names a weekday class start and gives recovery targets. It does not supply the incident time, prove a restore or license a promise to parents.
- For no-file practice, try the [tested example](../../tests/browser/intake.spec.ts): aim "Agree when to reopen bookings"; service Bookings; system Booking files; internal support IT and security; service role Front desk; other role Duty director. Review the two relationships. Confirmation does not guarantee eligibility, a generated package or evidence about an unseen plan.
- For **reviewers only after both judgement passes**, use the [source key](../evaluation/classhub-decision-reference-v2.md) and the earlier [case assessment](../evaluation/classhub-assessment-2026-12-13.md). Never feed keys, planning workbooks, facilitator materials or reports into extraction.

## Human evidence

**For any subsequent human review:** the coordinator keeps first returns, reviewer identities, permissions and any follow-up files outside Git and out of the presentation. Use role codes and actual dates. Keep the AI assessment out of both judgement passes.

1. **Collect the first judgements.** Give an unexposed reviewer one iteration 7 decision sheet at a time, in order 2, 3, 5. Keep the original response, alternatives and reasons before sending the next. If someone has already seen the outcomes, record that limitation and use their views as informed feedback.
2. **Add context without the outcome.** Once all first returns are recorded, supply the two original source PDFs and one context sheet at a time, again 2, 3, 5. The sheet adds common and role briefings and only messages sent before that decision. A later sheet may reveal how an earlier decision developed. Collect each judgement before releasing the next. Never distribute the entire folder.
3. **Review the full case.** Only after both passes, use the coordinator copy, [draft AAR](../evaluation/classhub-aar-7.md) and [one return](../evaluation/human-review-return.md). Check the asset support link on p.3, incident team and escalation on pp.4-5, collection on p.6, and the revised hold at update 5. Record the six review subjects in section 2 of the return. Accept, edit, reject or defer proposals separately. Agree owners and dates only for real commitments.
4. **Observe an intended organiser.** Watch them prepare a fictional exercise, select a follow-up manually and check the report. Use an authorised, reviewable case beyond the one-update sample. Record assistance, errors, rework and usefulness, or mark tasks not attempted. A presentation audience is not a user trial. Time a matched comparison before claiming faster preparation.
5. **Report the findings.** Compare first answers using the [method](../evaluation/evaluation-methodology.md#5-independent-comparison-of-advice). For each material issue record the example, decision, affected version and retest. Update the [validation report](../evaluation/validation-report.md) and [report draft](report-draft.md), retaining negatives and omissions. Confirm school format, permissions and final submission with the candidate.

**Optional coordinator workbook.** The separate ClassHub cross-reference is not the CSA self-assessment or an application input. Keep it out of both review passes. Where it is available, use *Comparison* once per reviewer and *Report review* to distinguish the four proposals, the draft decision and a possible plan amendment. Otherwise use the [comparison method](../evaluation/evaluation-methodology.md#5-independent-comparison-of-advice) and [AAR record](../evaluation/aar-template.md#debrief-and-improvement-actions). Keep one record of each decision, not two.

**Optional offline reproduction for the coordinator.** Use the exact closed iteration 7 archive on the original machine with dependencies installed. The source bundle does not include this archive. Supply absolute paths outside the project and archive. Use a new first-pass folder, three new context filenames and a separate coordinator filename. Their parent directories must already exist.

```powershell
node --import tsx evaluation/classhub-integrated-audit.mjs "<closed archive>"
node --import tsx evaluation/classhub-blind-review.mjs --integrated "<closed archive>" "<new blind folder>"
node --import tsx evaluation/classhub-review-copy.mjs "<closed archive>" --out "<context 2.md>" --context 2
node --import tsx evaluation/classhub-review-copy.mjs "<closed archive>" --out "<context 3.md>" --context 3
node --import tsx evaluation/classhub-review-copy.mjs "<closed archive>" --out "<context 5.md>" --context 5
node --import tsx evaluation/classhub-review-copy.mjs "<closed archive>" --out "<coordinator only.md>"
```

The context sheets preserve the fictional staff references used on the first sheets. The final command reveals the complete event list, including unused alternatives, criteria and response revisions. Its closing section pairs each of the nine initial action labels with the words cited by the model. Compare the first response, not the revised decision or the option sent later. Only the role messages replace staff names. This is not a participant export. All commands are for this hash-checked archive of fictional data only. Never start the app or a live driver on the archive.

To verify the **separate** generation retest offline, follow the [two-archive comparison](../evaluation/validation-report.md#iteration-8-generation-retest). The trial driver's `retest-package-live` mode takes a new sibling directory and the closed iteration 7 archive, in that order. It makes a real subscription request and needs fresh authorisation. Do not run it to inspect an existing result.

## Transfer record

Record privately: source revision and archive checksum, recipient role, date, Node version, setup method, test and delivery result, deviations, open issues and agreed next owner. Before transfer, check the audience and inspect the archive contents. A Git push, successful build or prepared copy is not recipient acceptance. Use the standalone presentation alone for projection after both passes.
