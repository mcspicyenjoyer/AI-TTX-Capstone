# Work and handover

**26 December 2026 | Technical prototype.** Use the [Form B map](form-b-alignment.md) for assessed scope and the [handover index](handover/README.md) for delivery. The [14 December ClassHub run](evaluation/validation-report.md#iteration-7-integrated-rehearsal) is the demonstration case. It is scripted, not a human trial. The [15 December retest](evaluation/classhub-alignment-10.md) and the later Orchid comparisons answer different questions.

## Next milestones

1. Candidate: collect the three isolated iteration 7 decisions first. Then coordinate the six review subjects and intended-user tasks in the [human return](evaluation/human-review-return.md). Keep private returns outside the repository.
2. Candidate, January 2027: review the [AI-assisted February pilot](handover/february-pilot.md) with the facilitator. Check the opening briefings and all 11 entries before locking. The facilitator speaks for the Data Protection Officer (DPO) only if consulted. Keep the authored backup separate and the 14 December exercise unchanged for reviewers.
3. With permission, analyse coded results and disagreements, revise affected outputs and retest. Review AAR proposals without assigning commitments for others. Do not infer labour savings.
4. Candidate: rehearse the [demonstration](handover/demonstration.md), confirm the recipient can use the [handover](handover/operator-guide.md), and finish the report and presentation in the school's required format. Record missing evidence honestly.

## Current verification

| Question | Evidence | Limit |
| --- | --- | --- |
| Can an operator demonstrate the system? | [Fresh installation checks](evaluation/validation-report.md#iteration-8-handover-checks), [operator procedure](handover/operator-guide.md) and [offline walkthrough](handover/classhub.html). | A fresh install starts with one sample update. Source code does not include the operator's closed exercise archive. |
| Did the ClassHub exercise run end to end? | Two PDFs, a confirmed profile, 11 reviewed entries, eight releases, five shared response rounds, three information-only follow-ups and a [draft report](evaluation/classhub-aar-7.md). | A rejected proposal required an offline correction. A [later generation-only request](evaluation/validation-report.md#iteration-8-generation-retest) reached review but was not played. |
| Do the recommendations follow the discussion? | [Interpretation and branch checks](evaluation/validation-report.md#iteration-6b-retests) and the [decision review](evaluation/classhub-review-2026-12-17.md#decisions-before-disclosure). | Scripted agreement is not a blind judgement. A facilitator must decide which approved follow-up to send. |
| What did the December review establish? | [17 December AI assessment](evaluation/classhub-review-2026-12-17.md) and [retests](evaluation/validation-report.md#delegated-review-and-retests). The reviewer had prior context and also implemented corrections. | Suitable for supervised demonstration. Revise before reuse. No independent comparison, facilitator sign-off, measured savings or certification result. |

The [validation report](evaluation/validation-report.md) describes each trial, failure, correction and retest. Results below belong to the dates shown. Use [verification commands](../README.md#verification) for a fresh software check.

## Latest milestones

**26 December 2026: February pilot.** One [live package request](handover/february-pilot.md#ai-writing-trial) using the two fictional Merlion sources and a confirmed profile passed validation on the first attempt. The AI placed the DPO duty in Leadership's opening briefing and the reconnection rule in IT's. Updates 1 and 5 ask the relevant roles without printing the answers. The earlier reconnection mismatch was a question design error, not a team failure.

Update 2 asks which connections, if any, to restrict. The only copy edit to the AI draft shortened the front desk message in 2A to “Can we keep using the front desk computer?” Separate browser rehearsals of this version and the authored backup each completed with five scripted responses, three acknowledgements and 24 matching deliveries. Both unplayed drafts await facilitator review. No independent participant evaluation.

**AI response review (FB-09/10).** In the [matched rehearsal](handover/february-pilot.md#ai-response-review), the AI recognised the review owner and time without treating a hold as restart approval. A different label varied on an unchanged reply. Both runs recommended the same follow-ups and produced unsigned report drafts.

**25–26 December 2026: Report and handover figures.** The [12-screen storyboard](diagrams/current-storyboard.md) shows the facilitator choosing the report evidence or writing manually. [Figure 3](../AI_TTX_Architecture.html) shows the local exercise and optional hosted processing of fictional material. The figures illustrate the workflow, not a live trial. The [earlier log](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/WORK.md) retains the detailed trials.

**24–25 December 2026: Final responses in the app (FB-10/11, ADR-060).** The [local Qwen test](local-aar.md) is complete. Only the report draft used the local model inside the app. The [Orchid rerun](evaluation/orchid-app.md) used all 17 questions, three fresh packages and four matched playthroughs of each. Intake, writing and interpretation used a separate test harness. In the browser, all 30 longer facilitator fields survived saving and all three local drafts matched the service runs.

The app attached 300 of 300 fields exactly. Longer facilitator notes changed none of 15 labels but changed nine questions. When one team action changed, 14 of 15 intended labels changed, but only 10 of 15 tests changed that label alone. [Check the receipts](../evaluation/orchid-app-audit.mjs). These scripted drafts remain unapproved, outside the independent review.

A [separate browser test](../tests/browser/outcomes.spec.ts) reproduced the loss of the final character when a paste exceeded 3,000. The form now warns the writer and cancels the paste without replacing the existing draft. All 380 automated tests and 53 browser cases passed. The tests detected all 17 deliberate changes to reporting and review safeguards.

**24 December 2026: Orchid through after-action reporting (Form E2 supplement).** Three fresh [scripted Orchid exercises](evaluation/orchid-end-to-end.md) used the role-only plan and all 17 questions. Each delivered eight of 11 reviewed entries to three roles, recorded five team responses and reached an unapproved local Qwen draft. The operator edited 31 of 33 entries. Six of nine follow-up suggestions matched the script; two differed and one abstained. The 18 ordinary requests averaged 21.82 generated tokens/s, 11.14 including prompt processing.

In three longer copies, each full report omitted the final decision condition despite receiving the complete field. The [evaluation-only alternative](../evaluation/orchid-report.mjs) binds findings to complete fields. It preserved the wording, but five of 15 classifications changed between copies. See the [offline audit](../evaluation/orchid-end-to-end-audit.mjs) before reuse. That study did not change the app or establish independent evaluation or facilitator sign-off.

**24 December 2026: role-only plans and guided preparation (Form E2 supplement).** The [local Qwen benchmark](evaluation/irp-benchmark.md) checked both updated plans against all three families. Merlion supported the ClassHub outage. Orchid supported all three once the organiser supplied a dated start with a time zone. The [facilitator questions](evaluation/irp-guiding-questions.md) keep the tier, objective and attendance with the organiser.

The full-text reader found 41 of 45 reference details and suggested answers on five of 33 open fields. Keep Q4 and, for Performer, Q14 for confirmation. Requiring the dilemma in main messages improved inclusion from 6/12 to 9/12 on repeated inputs and 2/4 to 4/4 on new situations. Four separate editorial copies passed 32 static path checks. The [offline audit](../evaluation/irp-benchmark-audit.mjs) checks the redacted results. No new provider, participant delivery, independent rating or report approval. Keep these examples separate from the December decision reviews.

**22–23 December 2026: local and hosted inference, Form E2.** The [capstone comparison](evaluation/model-study.md) separates eleven matched tasks from a twelfth report and from the [earlier CPU pilot](evaluation/model-benchmark.md). GPT passed all eleven first attempts. The 4B, 9B and 35B configurations passed five, four and five. No local configuration passed extraction or planning directly. Twelve subscription requests with fictional data, no paid API or fallback.

The [supervised trials](evaluation/model-study.md#supervised-delivery) used isolated stores, a scripted team and a simulated operator. Five exercises and two subsequent 35B checks each reached an unapproved draft. The last used one full-record request and cited three of the five rounds. No production provider was added. Keep these results out of both [independent decision reviews](handover/README.md#human-evidence). Human report assessment, sign-off and comparison with a manual exercise remain outstanding.

**17 December: ClassHub review.** The exercise asked Operations for an approval the plan does not name. The corrected checks distinguish changes to roles from changes to wording and flag unsupported approval claims in proposed actions. Both archived cases kept their original decisions and status. The [software checks](evaluation/validation-report.md#exercise-evidence-and-independent-review) and [workbook cross-reference](cyber-trust.md#classhub-walkthrough) do not establish attendance or assessment. Decide who will represent the Data Protection Officer before another run.

**13-15 December: source review to report.** The [profile comparison](evaluation/validation-report.md#iteration-9-profile-confirmation) recovered four missing conditions. The separate retest needed two facilitator edits before lock. Keep the first decision sheets apart from the contextual sheets and the coordinator's answer key. See the [review sequence](handover/README.md#human-evidence) and [evaluation method](evaluation/evaluation-methodology.md).

## Technical-exercise checkpoints

The [requirements](PROJECT.md#requirements), [decisions](DECISIONS.md) and [architecture](architecture.md) describe different things: the brief, the choices and the running implementation. The one-update engineering example tests the control loop. Earlier feasibility work does not substitute for the complete exercise.

### TASK-003 - Five-inject coached first draft

Re-scoped to five main updates with reviewed alternatives. Three decision points each offer two follow-ups. The user reported supervisor acceptance of this count on 30 November ([ADR-048](DECISIONS.md#adr-048---five-main-injects-the-10-15-count-comes-from-approved-follow-ups)). Ten main rounds, coaching retries and the withdrawn Step 0 are not current gates.

### TASK-004 - Fictional organisation foundation

[Merlion Education](evaluation/merlion-minimum-inputs-2026-12-09.md) is the assessed case. Import only its network PDF and incident response plan v1.2 for that demonstration. The [SME01 register and role cards](organisation/example-sme-01/README.md) remain a supplier-led compatibility case. Neither pack establishes organisational readiness.

### TASK-005 - Operational development skeleton

The separate operational login loads test data from the server. It has no technical review access or playable operational scenario. The [operational handoff](operational-handoff.md) identifies the owner and shared contract. See the [earlier verification record](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/WORK.md#task-005---operational-development-skeleton).

### TASK-006 - Document intake and profile reconciliation

The facilitator can start with the aim, review cited sources or guided answers, check edits and exclusions, then confirm a specific revision. An operator must bind that revision separately. See the [source audit](evaluation/classhub-extraction-audit.md), [decision reference](evaluation/classhub-decision-reference-v2.md) and [original SME01 import record](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/WORK.md#task-006---document-intake-and-profile-reconciliation). A source quotation alone does not verify the practice it describes.

### TASK-007 - Threat pathway and package generation

[Three families](research/threat-family-review.md) use different source requirements. The facilitator reviews the scenario, role messages, assessment coverage and alternatives before locking. The [ClassHub retest](evaluation/classhub-alignment-10.md) records which instructions and decisions still needed intervention.

### TASK-008 - Response interpretation and after-action review

The facilitator can review or decline advice, record a reason and choose a follow-up manually. The [saved exercise record](architecture.md#interpretation-and-aar-boundary) is separate from the draft report and its review. See [earlier interpretation evidence](evaluation/interpretation-results.md) and [report limitations](evaluation/aar-results.md). A proposed owner or deadline is not completed work.

### TASK-009 - Evaluation and handover

The [coordinator pack](handover/README.md) is prepared. Independent feedback, review of the draft and proposed actions, recipient acceptance and the final academic submission remain open.

## Historical records

These records explain earlier decisions. They are not instructions to restore or run an old demonstration.

- [9 December ClassHub study](evaluation/classhub-rehearsal-2026-12-09.md), [input comparison](evaluation/merlion-minimum-inputs-2026-12-09.md) and [assessment corrections](evaluation/classhub-assessment-2026-12-13.md).
- 1 December: [branch playtest](evaluation/branching-playtest-2026-12-01.md), [correction retest](evaluation/branch-fix-retest-2026-12-01.md), [payment trial](evaluation/teralqen-subscription-payment-2026-12-01.md) and [earlier Merlion plan](evaluation/merlion-profile-comparison-2026-12-01.md).
- November: [Form B checkpoint](evaluation/form-b-completion-audit-2026-11-02.md), [progress report](evaluation/progress-report-2026-11-10.md) and [recommendation trial](evaluation/follow-up-recommendation-trial-2026-11-14.md). The 15-16 November report [review](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/evaluation/progress-report-review-2026-11-15.md), [visual supplement](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/evaluation/progress-report-visuals-2026-11-16.md) and [comparison](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/evaluation/progress-report-comparison-2026-11-16.md) concerned external Word drafts. Later Docker captures did not extend the reporting period.
- The 10 November record describes removal of the 3031, 3020 and 3030 demo runtimes, not deletion of their retained data or a current health check. Check the exact volume or private archive, profile binding and AI helpers before using the [old rehearsal route](evaluation/full-demo-rehearsal-2026-11-05.md#suggested-demo-route).
- [Detailed dated log through 17 December](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/WORK.md) and [earliest planning log](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/blob/c1889d758d354ebf72064e44d20e25753c268861/docs/history/WORK-2026-10-05.md). With full Git history, use `git show c1889d7:docs/WORK.md` or `git show c1889d7:docs/history/WORK-2026-10-05.md`. No private exercise archive is in Git.
