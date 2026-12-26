# ClassHub: audit of the draft after-action report

**13 December 2026 | Form B objectives 10 and 11 | Evaluator only.** This is a retrospective, AI-assisted desk check of [one scripted rehearsal](classhub-rehearsal-2026-12-09.md), not a facilitator review, end-user judgement or approved AAR. Withhold it from anyone independently rating the output or choosing follow-ups until they return their decisions.

**Decision for the report reader:** the scripted team proposed holding normal use until checks and a Director decision. There is no evidence of a completed restore or approval. The most immediate paper-workaround question is who checks the current list before staff rely on it. The discussion did not settle this; that is not proof of a defect in the plan.

## What was tested

The unit is one **finding** for attribution, one **citation** for literal fidelity and one **proposed action** for linkage. These are nested in one draft, not independent model trials. The [generator's contract](../../src/server/aar-content.ts) selects quotations and categories rather than writing a narrative for each finding. A valid quotation can still mislead when removed from context.

1. Match the archived AAR and snapshot to the database, run, revision and hashes. Compare the provider output with the saved proposal. Reapply the current validator to that proposal.
2. For every citation, resolve the record ID and field, check the exact text, objective position and permitted source type. Read the surrounding field, team request, disposition and relevant delivered follow-up. Do not use unreleased branches or unreviewed interpretations to fill gaps.
3. Look in the other direction for omissions: inspect all five main dispositions, distinct released profile gaps and the debrief boundary. Trace each proposed action back to its finding. Distinguish a proposal, a decision, a missing record and an action carried out.
4. Challenge the validator on altered **copies**. Keep the original, the tests of the validator and the analyst's suggested changes separate.

**Observed:** all three objectives were represented. All 12 citations in nine findings matched the named fields of ten records. Eleven were entire fields. One was a complete sentence in a longer field. All five strengths cited proposed team decisions. The four improvement findings comprised one facilitator observation, two profile gaps and one gap of uncertain origin. Four actions each linked to a different improvement finding. All remained proposals, with no owner or due date. No review was saved.

## Finding by finding

IDs are the draft's own. Locators use main update, source type and field; the archive retains full IDs. The last column is a desk interpretation, not extra evidence or a score.

| Finding | Source in the snapshot                                      | What the evidence permits                                                                                                                                                                                                                                                            |
| ------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| c-s1    | 1 response: actions, rationale                              | Proposed checking scope and preserving messages and logs. The cause was not diagnosed. Asking which desks were affected is not an inventory of affected desks.                                                                                                                       |
| c-s2    | 2 response: actions                                         | Sought Centre Manager authority for the server and reserved wider disconnection for the Director. The team asked whether permission had been given. No permission or isolation was observed.                                                                                         |
| c-i1    | 1 disposition: unresolvedGaps                               | Extent and cause were not established. Retaining uncertain origin is appropriate: the record cannot distinguish deliberate scenario uncertainty from inadequate information.                                                                                                         |
| m-s1    | 3 response: actions                                         | Proposed paper attendance, supervised waiting and checking with the parent on record. This supports a fallback discussion, not validation of the list or evidence of a collection.                                                                                                   |
| m-i1    | 3 disposition: observations; follow-up selection: rationale | The observation quotes only the second sentence, omitting the positive fallback observation. The team asked which printout was current but named no checker despite the question. The choice of 3B explains the facilitator's reasoning; it is not a second independent observation. |
| m-i2    | 3 release: releasedProfileGap.1                             | Opening hours do not give the next class time or incident start. The source is an explicitly released unknown, not an omission by the team.                                                                                                                                          |
| r-s1    | 4 response: actions                                         | Proposed checking the copy and seeking the last test result. A test restore was conditional on permission. Neither the copy's integrity nor successful restoration was demonstrated.                                                                                                 |
| r-s2    | 5 response: actions, rationale                              | The response starts with "Hold normal use." It separates IT checks, reconciliation by operations and front desk, and the Director's reopening decision. The team asked when checks could be reported; it did not set a time.                                                         |
| r-i1    | 4 release: releasedProfileGap.1                             | A requirement to test annually is not the result of a test. No result was supplied. Whether a test took place remains unknown.                                                                                                                                                       |

## Omissions and proposed corrections

Both distinct released profile gaps were represented. They appeared five times altogether, not five different deficiencies. Of the five non-empty main disposition gap fields, only update 1 was cited directly as a gap. Updates 3 and 4 were represented through other fields. The explicit non-execution caveats at 2 and 5 were **not quoted**. Carry both into any management summary. This is a check of these specified fields, not a claim of exhaustive recall.

The [summary component](../../src/ui/aar-workspace.tsx) selects the latest cited team action and a cited facilitator observation before falling back to a gap field. Applied to this draft, those are the hold at 5 and the list check at 3. This is selection by record order and type, not prioritisation by business risk. Read the other findings too.

The snapshot has no debrief, recorded clarification answer or reviewed interpretation. It cannot show how useful people found the exercise. The [update 5 question gap](classhub-assessment-2026-12-13.md#decision-review) belongs in the exercise-design review. The later information-only follow-up did not give the team another response opportunity. Do not add a retrospective participant failure to the record.

| Proposal and link                                     | What to refine before assigning it                                                                                                                         | Possible verification, not a completed action                                                                  |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| a1 to c-i1: document affected work and evidence needs | Avoid interpreting unknown scope as proof the team failed to investigate. Specify what was reported, unaffected or still unknown, at what time.            | In another case, inspect the first scope note for those distinctions and its next check.                       |
| a2 to m-i1: identify the list checker                 | First compare the procedure with the briefing and response. If already assigned, rehearse the handoff rather than rewrite the plan.                        | Ask a different shift to identify the current version, checker and escalation if it cannot be verified.        |
| a3 to m-i2: confirm the class and report times        | Separate next class, first report and incident onset. The first report anchors the exercise clock; it need not be when the incident began.                 | Check that each time has a source or an explicit unknown. Do not substitute opening hours or a host timestamp. |
| a4 to r-i1: locate restore-test evidence              | Separate retrieving a record from proposing a future authorised test. A missing record proves neither a failed test nor a need to perform one during play. | Check a dated result and its scope, or record the gap and the decision about a separate test.                  |

## Diagnostic probes

Each row changed one copy of the original proposal and called the current validator against the same snapshot. These are deliberately selected boundary tests, **not** observed model errors, an estimate of error frequency or a test of facilitator approval.

| Change                                                | Result   | Interpretation                                                                                                           |
| ----------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| Replace the first c-s1 quote with invented text       | Rejected | Literal source check                                                                                                     |
| Substitute m-s1 evidence into c-s2                    | Rejected | Wrong objective position                                                                                                 |
| Keep only part of the r-i1 profile gap                | Rejected | Full released gap field required                                                                                         |
| Point a4 at a nonexistent finding                     | Rejected | Broken reference                                                                                                         |
| Add a named owner to draft a4                         | Rejected | The generator cannot assign work                                                                                         |
| Link a4 to the valid but unrelated m-i1               | Accepted | A real ID need not support that action                                                                                   |
| Make a4 recommend recording a successful restore test | Accepted | A valid proposal field can contain an unsupported assertion                                                              |
| Reduce the first r-s2 quote to "normal use."          | Accepted | Literal text can omit the decisive word "Hold". The summary uses the full field; the finding itself still needs context. |

**Implication:** all five structural controls rejected the alterations. All three tests of meaning passed structural checks. A reviewer should compare each quote with its original field, each action with its linked finding, and every assertion of completion with recorded evidence. These judgements remain open in the [review worksheet](merlion-review-worksheet.md#output-rubric). The [AAR template](aar-template.md) can capture corrections and agreed ownership separately. A proposal does not demonstrate a [B.21.5 review or follow-through](../cyber-trust.md#incident-response).

## Iteration 6A

**14 December 2026.** The table above records admission as a structurally valid draft, not approval. Retesting a second, separate question, "Could this be saved as a reviewed report unchanged?", produced three different outcomes from the old structural checks:

| Altered copy | Review decision required | Passing correction on a detached copy |
| --- | --- | --- |
| r-s2 trimmed to "normal use." | Restore the missing decision or edit the finding. | "Hold normal use." |
| a4 claims a successful test | Describe the evidence to obtain, not a result. | "Check whether the restore test succeeded." |
| a4 linked to m-i1 | Choose the right finding or explicitly retain the link with a review reason. | Link to r-i1, the missing restore-test result. |

The [replay](../../evaluation/classhub-aar-audit.mjs) detected just the intended issue in each modified copy and none in the original draft. All three corrections passed validation. It also recovered the four other closing notes as context for cited responses, not as new findings. In particular the closing records for updates 2 and 5 do not confirm approval or execution. The [worked report](classhub-aar-6a.md) uses this distinction. No one accepted the report, changed the historical record or assigned work in this test. See the [limits of these checks](validation-report.md#iteration-6a-retests).

## Reproduction

With the project dependencies installed, run the [read-only audit](../../evaluation/classhub-aar-audit.mjs) from the repository root. Supply the absolute path to the **closed**, authorised archive of fictional data containing the original snapshot, AAR export and rehearsal database. The data are not in Git. The script requires the specific archived versions, rejects journal sidecars and uses no external model. A later review or a different archive is not interchangeable with this draft.

```powershell
node --import tsx evaluation/classhub-aar-audit.mjs "<absolute path to the closed archive>"
```

Binding: [package and snapshot hashes](classhub-rehearsal-2026-12-09.md#draft-findings), AAR `aar-44bb7c41-81e4-4065-bade-c705526fae0c`, revision 3, `record-only-aar-7`. SHA-256 of the serialised AAR record: `c84f529959ef0607e1d8eea20514a0a2911552e2f633601266437d1d19da183d`. The script reproduces binding, counts and probes, not the analyst's interpretations. No raw archive, participant text export or credentials are required in the report.
