# ClassHub: what can we fairly assess?

13 December 2026. Facilitator and evaluator material, not an exercise input or participant handout. This is a source-based design review of the [9 December scripted rehearsal](classhub-rehearsal-2026-12-09.md), not an independent rating, an approved AAR or another exercise.

**Finding:** the team was asked who could reopen the service, but not when it would review the hold. The model returned a partial assessment for ownership and review time. The exercise design contributed to that result. Do not attribute it to the SME.

## Three different judgements

| What is being judged? | Evidence and decision |
| --- | --- |
| What the team said | The facilitator compares the shared response with the approved action and criterion for that update. AI may suggest a reading. There is no individual score, percentage or passing branch. |
| Whether the tool helped | A reviewer uses the [output rubric and blind branch sheet](merlion-review-worksheet.md#output-rubric) to evaluate grounding, usefulness, interpretation and the AAR. Its 0/1/2/N/A scale is for the product, never the team. Independent results are still **not measured**. |
| What the organisation actually practises | The SME compares the discussion with its own plan, contacts, attendance, evidence and implementation. The app cannot award a tier, verify reachability or prove a restore. |

## Decision review

Use the [network drawing](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf), [IRP v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) and the released views for this exact exercise. The plan may tell the reviewer more than the participant knew.

| Update | What to listen for | What needs care |
| --- | --- | --- |
| 1. Files unavailable | Which work is affected, what remains uncertain, what evidence to keep and who would keep it. IRP pp. 3, 5. | Do not require a diagnosis. The symptom alone does not establish ransomware. |
| 2. Isolation | Distinguish authority for the office server from disconnecting the whole centre. A bounded hold or an approval request can fit 2A. IRP pp. 4-5. | The old criterion included an unreachable approver, but the question did not. IRP section 3.2 names the Director if the Centre Manager cannot be reached; that specific escalation passage was not in the confirmed claims. Ask about fallback, and make the source available before expecting that exact answer. Reporting to a deputy does not automatically transfer authority. |
| 3. Minimum service | Name the records, safe fallback and who would check the latest list. A request to obtain the list can be sufficient. IRP p. 6. | The question explicitly asked who checks. The response named records but not the checker. 3B is defensible; it does not establish that an unsafe list was used or that the plan omitted a responsibility. |
| 4. Recovery evidence | Ask what would establish the copy's condition and recoverability. Distinguish restoring data, checking changed records and authorising use. IRP pp. 6, 8. | A scheduled copy, annual test requirement and recovery target are not results. A reasoned request for missing evidence is appropriate. Do not assume two different people must approve use and reconnection. |
| 5. Reopening | Accept a justified hold pending checks and approval, not just a restart. Identify the follow-up owner, restrictions and next check if these will be assessed. IRP p. 6. | The old three role questions repeated update 4. The next-update request in 5A came **after** the response, with no further reply required. It cannot justify assessing an earlier omission. |

**Coverage labels.** Covered: the decision addresses the criterion, including a justified hold. Partly covered: relevant evidence but an elicited element is absent. Not covered: no support for an action the team could reasonably address, or a contrary decision. Unclear: the team's decision cannot be determined. An unknown fact is not, on its own, an unclear decision. Use an exact response quote where available; never invent evidence for an omission.

**When the question or evidence was inadequate:** ask a neutral clarification while the update is open. Otherwise record an exercise-design issue, not a performance finding. Reject a misleading proposal or leave the optional assessment unsaved; the app does not persist a fifth action label. Record separately whether an answer was volunteered or prompted. A missing action in one response is not proof that it was absent from the whole discussion.

## Verification and limits

The local frozen draft and confirmed profile were read without modifying the exercise. Recompiling reproduced the full package hash; the record snapshot hash also matched the [rehearsal bindings](classhub-rehearsal-2026-12-09.md#draft-findings). Across five main updates, **15 of 16 expected-action occurrences** had a corresponding question key in at least one role on that same update. The six information-only alternatives have no assessed responses. This is a structural check, not a score for the people or the AI.

Applying the new pre-lock check in memory found the missing review-time question at update 5. Adding the question in the comparison copy alone cleared the structural gap. The archived package, unreviewed suggestions, responses and AAR were not changed. The human-readable review above identified wording and disclosure issues that matching keys alone cannot detect. Future drafts ask more directly about unreachable authority, permission to use work versus reconnecting, and review of restrictions. A fresh facilitated run is still needed.

## When documents stay with the SME

This is a **facilitator conversation**. Start with the decision, not an inventory. Skip anything already established. The SME can consult its own documents locally without supplying copies. In a separate fictional exercise, [Guided answers](../user-guide.md#1-check-the-organisation) now covers internally supported shared files without uploads. This was not the route used for the archived ClassHub case.

1. What decision do you want staff to be able to make by the end? What is outside this discussion?
2. If one service stopped, what work would be affected first? What must continue, and what could wait?
3. Who supports that service, who can decide, and who covers an absence? Which functions will be in the room or represented?
4. What would staff use instead? What must they check before relying on it or returning to normal?
5. How much time is available, who will facilitate and record the decision, and what would count as a useful result?

Ask about a technical dependency only if changing it changes the decision. Ask for functions rather than names. Keep a reported practice distinct from a plan passage privately checked by the SME, an assumption and an unknown. If authority is unknown, practise escalation rather than inventing authority. If scope or responsibility cannot be established safely, narrow or stop. Written answers can be sensitive too. Do not put real information into this prototype, which is for fictional data only, even as free text. Keep the two-document demonstration for [Form B](../form-b-alignment.md).

**Burden measure for the next trial:** compare the same objectives and review standard with ordinary manual preparation. Record active staff minutes by task (clarification, drafting, checking, corrections, facilitation admin and report review), including operator time. Count a dual-role person's time once. Record provider waits separately, plus unanswered questions and corrections that changed a decision. Do not claim time saved from this untimed rehearsal.

## Guidance applied

- [CSA Cyber Trust, April 2025, Annex B.21, pp. 106-107](https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=108): examine stakeholder participation and understanding (B.21.4) separately from subsequent improvement review (B.21.5). Neither clause prescribes uploading a plan or diagram to software. See the [project map](../cyber-trust.md).
- [NIST SP 800-84, sections 4.3-4.5](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-84.pdf#page=24): tailor questions to participants, set criteria before the exercise and use observations in the debrief and report.
- [ENISA Cybersecurity Exercise Methodology, February 2026, sections 3.2.1-3.2.2](https://www.enisa.europa.eu/sites/default/files/2026-02/The%20ENISA%20Cybersecurity%20Exercise%20Methodology.pdf#page=33): for each objective specify an indicator, a measure and how to capture it. For update 3 the indicator is an identified checker, the measure is coverage and the evidence is the team's response. The four labels and same-update check are local design choices.
- [CSA Singapore Cybersecurity Health Report 2023 findings](https://www.csa.gov.sg/news-events/press-releases/csa-releases-key-findings-from-singapore-cybersecurity-health-report-2023/): 39% of surveyed businesses cited manpower or resource constraints. This motivates measuring burden; the survey does not establish that every SME combines IT and security roles or that this tool saves time.
