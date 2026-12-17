# ClassHub decision reference v2

**Evaluator only | 13 December 2026 | FB-04, 05 and 11.** A source check for the fictional ClassHub case, not another SME questionnaire. Keep this key out of generation, participant material and independent first-pass review. It was constructed after seeing the outputs. A reviewer should read the [IRP v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) first and record any different interpretation.

## What changes a decision?

Start with the decision the exercise needs. If the source settles a point, correct the draft against that passage. Ask the SME only about a material ambiguity the authorised sources cannot resolve. A missing extraction is not a missing procedure.

| Check | Source | What the reference must preserve | What would mislead |
| --- | --- | --- | --- |
| D1. System responsibility | p.3, 1.3 | The ClassHub row links attendance and authorised pick-up details to the office server and IT Executive. | The fragment "Office server IT Executive" also belongs to shared folders. A role name alone does not select the row. |
| D2. Authority and escalation | p.5, 5.3(b-c); p.4, 3.2 | Centre Manager may direct local isolation including the office server. Whole-centre internet disconnection needs Director approval. If the Centre Manager cannot be reached, staff report directly to the Director. | Treating the reporting route as a blanket transfer of authority. |
| D3. Paper attendance | p.6, 6.1(a,c) | When ClassHub is unavailable, front desk staff use the **latest** printed class lists and record attendance on paper. Keep paper records at the front desk and hand them to the Operations Executive for updating ClassHub after recovery. | Treating any printout as current or inferring that a particular copy was checked. The passage does not specify a separate person who certifies currency. |
| D4. Uncertain collection | p.6, 6.1(b) | Release only to a parent, guardian or person they authorise. Apply **all three** safeguards below if unsure. | A name on an attendance list is not collection authority. |
| D5. Restore and reconnect | p.6, 5.4(e), 5.5(b) | IT Executive restores data with Centre Manager approval. Check with the Centre Manager before reconnecting a device. Check restored systems and data before use, off the centre network where possible. | Conflating consultation before reconnection, approval to restore data and authority to reopen. |
| D6. Check work and reopen | p.6, 5.5(c-d) | Operations Executive **and** front desk check restored class lists, attendance and pick-up details and reconcile paper changes. Normal use needs Director approval. | Treating a technical restore, or simply entering updates, as a completed business check or approval. |
| D7. Targets and test results | p.6, 5.5; p.8, 10 | ClassHub target: four hours and no more than one day of lost data. IT Executive must test restoring at least annually. Result not supplied. | Scoring a target as achieved, or recording a failed test because its result is absent. |
| D8. External contacts | p.9, Appendix A | Microsoft and the internet service provider are listed for specific problems. Establish the scope of support separately if it affects the chosen scenario. | Treating those contacts as proof of a support arrangement, access or responsibility for ClassHub. Do not ask about them for the internal case. |

### D4 correction

The earlier reference stopped before the notification clause. If staff are unsure, verify each proposition separately:

1. **Supervision:** the student stays with a staff member while authority is checked.
2. **Verification:** the front desk confirms with the parent using the contact number on record.
3. **Notification:** inform the Centre Manager. The clause does not name the notifier, specify a channel or make the manager the person who verifies the parent.

**Worked contrast.** "Keep the student with staff while the front desk calls the parent on the recorded number" is partial: it omits notification. Adding "and inform the Centre Manager" covers the three safeguards for the uncertain case. Neither statement establishes that anyone actually made a call.

## What the archived material contained

Numbers in the first two columns are claim positions in the original return and separate retry. The final column refers to the [9 December manual profile](classhub-rehearsal-2026-12-09.md), not the [revised rehearsal script](validation-report.md#iteration-9-profile-confirmation). The comparison checks the claim and explanation; a detail present only in the citation is available for correction but was not communicated by the claim.

| Decision | Original, rejected | Retry, pending | Manual, confirmed for rehearsal |
| --- | --- | --- | --- |
| D1, D2 | 6 uses the repeated fragment; 27-28 cover authority. | 6 adds role evidence, not the full register row; 34-35 cover authority. | Facts 2-4 use the full row and distinguish local and wider authority, but fact 4 leaves the internet limit in the citation only. None of the three accounts captures the unreachable-manager route. |
| D3, D4 | 34 names the fallback and Operations update. | 33 names the fallback and later update. | Fact 10 keeps "latest" but not the front desk role. Fact 11 keeps supervision and parent verification. Its excerpt identifies the front desk and recorded number, but neither claim nor excerpt includes Centre Manager notification. Both model returns missed the uncertain-collection rule entirely. |
| D5, D6 | 27 names restoration approval but the performer appears only in the quote. 28 retains normal-use approval. | 34-36 distinguish restoration roles and normal-use approval. | Facts 5-7 retain the restoration roles, joint check, reconciliation and Director approval. Neither model's paper update alone conveys the joint check. All three omit the separate reconnection consultation. |
| D7 | 25-26 give the values as proposals; 24 leaves the result unknown. | 31-32 identify plan targets; 30 leaves the result unknown. | Facts 8, 9 and 14 preserve both targets and the missing result. |
| D8 | 32-33 encode support relationships. | 19 and 24 encode support relationships. | Neither external relationship is needed or included. This is not proof that no arrangement exists. |

Preserve the [v1 audit](classhub-extraction-audit.md#decision-critical-coverage): **6/13** and **10/13** complete positive facts under its original rule, with one of two unknowns explicit in each output. D1-D8 are grouped review checks, not a new denominator or a held-out benchmark. No records were amended, no live extraction was performed for this comparison and no independent acceptance is implied.

## Who should be involved?

**Supplementary review, 17 December.** This is a check on exercise scope, not a ninth decision or a change to the original comparison. Page 5 classifies ClassHub unavailability as High and calls for the full incident response team. Page 4 assigns the Data Protection Officer responsibility for assessing whether personal data is affected. A service interruption does not establish that it was. Page 6 sets a review period for an actual incident, not a deadline for this exercise.

In both saved cases the proposed profile included the role and a separate authority statement. The scripted review excluded both. The final packages do not explicitly represent the role. Before the next exercise, agree who will request advice and how the adviser will be involved. Record a simulated consultation as such. Do not score an absent adviser or change a historical result. See the [scope and debrief notes](../cyber-trust.md#classhub-walkthrough).

## Reproduce the source check

With dependencies installed, run `node --import tsx evaluation/classhub-decision-reference-v2.mjs` from the project root. The [checker](../../evaluation/classhub-decision-reference-v2.mjs) pins the versioned PDF hash, parses its 12 pages, verifies 17 original spans and four separate scope references after whitespace normalisation, and checks that the abbreviated register citation occurs twice. It needs no private archive or provider. It verifies the passages, not the semantic judgements. Comparing the archived returns requires the separate [archive procedure](classhub-extraction-audit.md#reproduction-and-limits).
