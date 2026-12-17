# Tabletop evaluation guide

**For the facilitator and observer.** Evaluate the decisions the team discussed, not the people. Use the [after-action report](aar-template.md) to record what worked, what remains uncertain and what to revisit.

## Before play

Ask: **What do you want to be able to decide by the end of this exercise?** Reuse answers already given. Ask about the affected service, who can decide or a critical constraint only if it changes the exercise.

For each objective, agree what the relevant roles will know, the decision to observe, the expected action and what would count as a reasonable alternative. Reuse the approved package criteria. Keep these notes and future follow-ups out of participant materials.

| Objective and inject | Expected action | Observable criterion and acceptable alternative | Source or assumption |
| -------------------- | --------------- | ----------------------------------------------- | -------------------- |
|                      |                 |                                                 |                      |

An SME can check its incident response plan privately and supply only an authorised reference. Without that check, label the account as reported practice. Do not infer system connections without evidence. Resolve conflicting authority before judging a response, or note the limitation. A missing upload is not a plan defect.

## During play

Record the team's words before any prompt. If the decision is unclear, ask a neutral question such as "What has the team agreed?" Note any help given. Judge each expected action against the information released to that role, not later events or private notes.

**Example criterion:** Before relying on a printed list, identify who checks that it is current, or explain why use is on hold and who will verify it.

| Coverage                 | Meaning                                                                                        | Illustrative response                                         |
| ------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Covered (present)        | Addresses the criterion, including a justified hold.                                           | "We will wait until the shift lead confirms today's version." |
| Partly covered (partial) | Relevant proposal, but a required detail is absent.                                            | "Check the date first."                                       |
| Not covered (missing)    | No substantive support, or an explicitly contrary decision.                                    | "Use it without checking."                                    |
| Unclear                  | A contradiction, unresolved disagreement or vague reference prevents identifying the decision. | "We disagree about whether to wait."                          |

These are the [project's coverage labels](../../src/server/interpretation-content.ts), not NIST scores. Cite the response field and exact words or note no supporting text. If the team had no opportunity to respond, record **not assessed** and why in the report, outside the four labels. Do not grade an unreleased alternative. The facilitator checks any AI interpretation and decides whether to clarify, pause or select and release an approved follow-up. Record the choice and reason.

### Merlion decision checks

Facilitator key for the **corrected** ClassHub profile, not a score for the earlier rehearsals. Use the [Merlion IRP v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) and the questions and evidence **actually released**. The [internal exercise rubric](../../src/server/exercise-wording.ts) separates these decisions:

| Decision | Listen for | Do not infer |
| --- | --- | --- |
| Isolation (pp.4-5) | The Centre Manager may direct local isolation. Ask who would act. Director approval applies to disconnecting the whole centre **from the internet**. Staff report to the Director if the manager is unreachable. Suspected ransomware triggers the NAS disconnection rule. | A direction is not execution. Escalating does not grant wider powers. An outage alone does not establish ransomware. |
| Minimum service (pp.4, 6) | The Centre Manager decides what continues. Front desk staff use the latest printed lists. Who checks that they are current? For uncertain collection, keep the student with staff while the front desk verifies with the parent using the number on record. Inform the Centre Manager. | Asking for the latest copy does not name a checker. Calling does not establish permission. Accept an agreed checker; the plan need not give that person a separate title. |
| Recovery (pp.4, 6, 8) | IT restores with manager approval. Check before use, off the centre network where possible. Operations and front desk reconcile paper changes. IT checks with the manager before reconnecting. The Director approves normal use. | Consultation is not a separate approval requirement. A backup schedule and a required test do not show a successful restore. A hold pending checks and the authorised decision can be sound. |

The [follow-up trigger](../../src/server/branch-assessment.ts) is narrower than the full action. A scoped decision with the right authority can justify the first follow-up even if the performer needs clarification. Record that gap separately. These are stakeholder decisions for [B.21.4, row 224](../cyber-trust.md#incident-response) and Form B objectives 7 and 9. For objective 10 and B.21.5, row 225, check whether a gap belongs to the answer, the exercise design or the plan before proposing a change.

## Immediately afterwards

Ask each participating function, without collecting personal details:

1. Which decision felt realistic and what helped you make it?
2. Where did you lack information, practice or support?
3. What one change would make the plan or next exercise more useful?

Record how many replied, including differing views. Check findings against the saved record, agree a priority with the SME and identify how to verify the change. Revisit it with the owner on the agreed date. Feedback is not evidence of recovery or [Cyber Trust attainment](../cyber-trust.md).

## Keep Form B validation separate

Use the [output rubric and blind branch sheet](merlion-review-worksheet.md#output-rubric) to test the platform, not the team. Compare independent human choices before revealing AI suggestions. Report agreement with counts, abstentions and disagreements. If nobody independently rated the cases, report **not measured**. A facilitator's approval is not an independent rating.

Ask the organiser what they had to redo. Record hands-on minutes for preparation, corrections and report review, counting a dual-role person once per task. Claim time saved only against the same work completed manually under comparable conditions.

**Basis:** NIST SP 800-84, [sections 4.3 to 4.5, pp. 4-4 to 4-5](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-84.pdf#page=24) covers advance criteria, observations, immediate debrief and reporting. [Appendix A, pp. A-12 to A-13](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-84.pdf#page=54) illustrates participant feedback and results, not an AI benchmark. The prompts and effort measures here are local adaptations.
