# TTX Platform | Form B handover

**14 December 2026 | Iteration 8 | Technical proof of concept.** This is the maintainer's pack, not the material to send to participants or blind reviewers. The case is fictional. The most recent integrated rehearsal needed an offline correction. Acceptance by people is still open.

| I need to... | Open |
| --- | --- |
| Present the case without accounts or network access | [ClassHub presentation](classhub.html) in a local browser and [speaker script](demonstration.md). The presentation is self-contained. |
| Run the prototype | [Operator guide](operator-guide.md) for a clean start and delivery check. Then [SME walkthrough](../user-guide.md) for the full workflow. |
| Assess the submission | [12 objectives, 14 outputs, scope and exclusions](../form-b-alignment.md), [report draft](report-draft.md), [validation report](../evaluation/validation-report.md#iteration-7-integrated-rehearsal). |
| Collect evidence from people | Follow [human evidence](#human-evidence) below, in order. Do not start by sending this folder. |

## What is being handed over

Application baseline [ae8f900](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/commit/ae8f90046086f4b3840c3648569945597a98a415) includes the post-rehearsal schema change. The integrated trial started on `6467cf1` with the [trial runner](../../evaluation/classhub-trial.mjs) adapted for the [script](../../evaluation/classhub-seven.mjs). Iteration 8 adds documentation, an offline review export and the Docker test-fixture inclusion. The [separate subscription retest](../evaluation/validation-report.md#iteration-8-generation-retest) used one request and stopped at an unapproved package. It did not replace the played case.

Use the source tree as one unit. Keep [package-lock.json](../../package-lock.json) with the code, [config example](../../.env.example), [Compose](../../compose.yaml), [Dockerfile](../../Dockerfile), tests, scripts, evaluation fixtures and versioned sample documents. The compiled app, dependency directory, signed school paperwork, machine accounts, operator archives, reviewer returns and external AI login are not part of the source distribution. The source includes answer keys and scripts capable of requesting AI; do not run a trial script as a setup step.

| Maintainer task | Start at | Rule to preserve |
| --- | --- | --- |
| Understand ownership and boundaries | [Requirements](../PROJECT.md#requirements), [architecture](../architecture.md), [decisions](../DECISIONS.md) | Technical play only. Operational development is separate. |
| Configure startup and storage | [Configuration](../../src/server/config.ts), [storage](../../src/server/storage.ts), [target selection](../../src/server/generation-setup.ts) | New unsynced local directory. Confirmed profile selection is not operator rebinding. |
| Change document extraction | [Source contract](../../src/contracts/intake.ts), [extraction](../../src/contracts/extraction.ts), [sme-extraction-6](../../src/server/extraction-prompt.ts), [profile](../../src/contracts/profile.ts) | Source locations, pending proposals and reviewer confirmation are distinct. |
| Change exercise content | [Threat library](../../src/server/threat-library.ts), [plan and provider schema](../../src/contracts/generation.ts), [generator instructions](../../src/server/generation-content.ts) | `generationPromptVersionFor` depends on support, family and notes. `family-notes-1` constrains provider output; server validation still applies. |
| Change facilitation or response review | [Exercise](../../src/contracts/exercise.ts), [release checks](../../src/server/exercise-service.ts), [interpretation schema](../../src/contracts/interpretation.ts), [response-interpretation-5](../../src/server/interpretation-content.ts) | Only approved options. No automatic send. A changed answer invalidates earlier advice. |
| Change records or report | [Snapshot](../../src/contracts/record-report.ts), [AAR schema](../../src/contracts/aar.ts), [record-only-aar-8](../../src/server/aar-content.ts), [review checks](../../src/contracts/aar-review-checks.ts) | Do not turn proposals into completed actions or replace the saved snapshot. |
| Verify a change | [Quality plan](../QUALITY.md), [tests](../../tests/), [browser checks](../../tests/browser/), [results](../evaluation/validation-report.md) | Check the affected workflow, including refusal and manual paths. Keep probes separate from independent observations. |

The linked TypeScript functions are the actual instruction templates. Do not maintain a second editable prompt copy in the handover. Optional image generation was not used in this case. App and [worker](../../src/server/subscription-worker.ts) must use compatible versions.

## Example inputs

**Assessed case.** Merlion Education, Tampines. Aim: test who can authorise ClassHub isolation, keep attendance and safe collection going, and decide when to reopen. Import only the [network PDF](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) and [IRP v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf). Match the [source editions](../evaluation/classhub-rehearsal-2026-12-09.md#source-boundary). The one continuity note was to include uncertain collection and paper changes. Do not add a next-class time or a successful test result.

**Separate comparisons, not additional inputs to that run:**

- For text continuity, use the [draft BCP](../organisation/example-sme-02/business-continuity-plan.md) in a new synthetic draft. Section 2 names a weekday class start and gives recovery targets. It does not supply the incident time, prove a restore or license a promise to parents.
- For no-file practice, try the [tested example](../../tests/browser/intake.spec.ts): aim "Agree when to reopen bookings"; service Bookings; system Booking files; internal support IT and security; service role Front desk; other role Duty director. Review the two relationships. Confirmation does not guarantee eligibility, a generated package or evidence about an unseen plan.
- For **reviewers after blind decisions only**, use the [source key](../evaluation/classhub-decision-reference-v2.md) and [case assessment](../evaluation/classhub-assessment-2026-12-13.md). Never feed keys, planning workbooks, facilitator materials or reports into extraction.

## Human evidence

**The candidate coordinates.** Keep first returns, reviewer identities, permissions and any follow-up files outside Git and out of the presentation. Use role codes and actual dates. Do not backdate retrospective reviews.

1. **Before any results are shown**, give an unexposed reviewer only the three isolated iteration 7 decision sheets (2, 3, 5). Retain their first choices, acceptable alternatives, clarification, abstention and reasons before discussion. An exposed reviewer may do a contextual review but not a blind one.
2. **After the first choices are locked**, use the separate coordinator copy, the two sources, [draft AAR](../evaluation/classhub-aar-7.md) and [return form](../evaluation/human-review-return.md). Ask the supervisor or subject-matter reviewer about the six stages in section 2. Start with the support link on p.3, the collection escalation on p.6, the opportunity to answer at update 3 and the revised hold at update 5. Review the full record when needed, not the database or test log. For the report, accept, edit, reject or defer each proposal. Agree ownership and dates only for real commitments.
3. **Observe an intended organiser** preparing a fictional exercise, making a manual selection and checking the report. Use a prepared, authorised reviewable case for tasks beyond the one-update fixture. If unavailable, mark those tasks not attempted. Record help, errors, rework and usefulness in section 3. Do not treat a presentation audience as users. Time a matched comparison only if claiming a workload improvement.
4. **Close the evidence loop.** Compare the first answers using the [method](../evaluation/evaluation-methodology.md#5-independent-comparison-of-advice). For each material issue record the example, disposition, affected revision and retest. Update the [validation report](../evaluation/validation-report.md) and [capstone draft](report-draft.md), retaining negatives and omissions. Confirm school format, sharing permission and final submission with the candidate.

**Coordinator only, optional offline reproduction.** Use the exact closed iteration 7 archive on the original machine after installing dependencies. This is not available from the source bundle. Supply absolute paths, a new folder for the sheets and a separate, new Markdown filename with an existing parent outside the project and archive. Keep the post-blind copy away from the sheet folder.

```powershell
node --import tsx evaluation/classhub-integrated-audit.mjs "<closed archive>"
node --import tsx evaluation/classhub-blind-review.mjs --integrated "<closed archive>" "<new blind folder>"
node --import tsx evaluation/classhub-review-copy.mjs "<closed archive>" --out "<new post-blind file.md>"
```

The last command uses a hash-pinned synthetic case, not an arbitrary database. It labels delivered and unused entries, substitutes staff aliases and includes the current and superseded answers. It is not a participant export. Never start the app or a live driver on the archive.

To verify the **separate** generation retest offline, follow the [two-archive comparison](../evaluation/validation-report.md#iteration-8-generation-retest). The trial driver's `retest-package-live` mode takes a new sibling directory and the closed iteration 7 archive, in that order. It makes a real subscription request and needs fresh authorisation. Do not run it to inspect an existing result.

## Transfer record

Record privately: source revision and archive checksum, recipient role, date, Node version, setup method, test and delivery result, deviations, open issues and agreed next owner. Before transfer, check the audience and inspect the archive contents. A Git push, successful build or prepared copy is not recipient acceptance. Use the standalone presentation alone for projection after blind review.
