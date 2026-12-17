# ClassHub: what did the extractor actually recover?

**13 December 2026 | FB-03, 04, 05 and 11 | Retrospective technical audit, not independent review.** Two archived model outputs used the same fictional [network PDF](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) and [IRP v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf). The [9 December rehearsal](classhub-rehearsal-2026-12-09.md) used **neither** model output as its confirmed profile. The original was rejected; the operator supplied a smaller, source-linked profile through manual review. A later extraction in a separate draft remained pending. This distinction matters: a successful exercise cannot establish that the extractor produced the exercise inputs.

## What the replay established

| Check                                                         | Original, before play     | Isolated retry, after correction |
| ------------------------------------------------------------- | ------------------------- | -------------------------------- |
| Provider returned structured material                         | 31 entities, 34 claims    | 31 entities, 39 claims           |
| Entity / claim quotations found in their cited units          | 31/31 and 40/40           | 31/31 and 46/46                  |
| Quotations occurring more than once **within** the cited unit | 2 entity, 1 claim         | 2 entity, 1 claim                |
| Intake transaction                                            | Failed, no proposal saved | Succeeded, all 70 items pending  |
| Used for generation                                           | No                        | No                               |

Count each evidence occurrence once, not each distinct phrase. Match the specified unit after collapsing whitespace. Matching confirms text exists, not that a claim follows from the text. The quote pairing the office server with the IT Executive occurs **twice** on IRP p.3: once for ClassHub and once for shared folders. The role citation on p.4 identifies the person but not the system. The full p.3 row supports the link. Retain the system name in the cited span or check the table before accepting. Do not infer connections from PDF text order.

**Failure isolation.** The raw output supplied a linked centre entity for the web server and NAS locations (claims c17, c22). The contract requires a text value. Replaying against the current [resolver](../../src/server/extraction-prompt.ts) rejected the original and each single-field repair. Converting both to text on a disposable in-memory copy passed. This identifies a sufficient structural correction for this payload, not a semantic endorsement. The later model response was a separate call, not this repaired copy. The general failure message alone would not establish the cause.

## Decision-critical coverage

The [9 December review](classhub-rehearsal-2026-12-09.md) defines 13 positive facts and two explicit unknowns in the confirmed intake, before the [confirmation changes](validation-report.md#iteration-9-profile-confirmation). These are a **post hoc, purpose-selected reference**, not an exhaustive list of the source facts or a blinded gold standard. The first proposal already existed when the operator assembled the reference. The later call used the same PDFs. Do not treat these as independent trials or fit a success rate to two outputs.

**Coding rule.** One row per operator claim, counted once even if several output claims contribute. Compare the subject, relationship or action, object/value, role, required qualifiers and evidence status against the cited source in context. Accept equivalent wording, role titles, 1 day = 24 hours and the explicit ClassHub-to-office-server link in place of a merged label. Count a detail in the typed claim or explanation, not one present only in a quotation. **Complete** requires the material detail and status; **partial** lacks a necessary qualifier or role; **status** means correct value but wrong certainty; **absent** means the decision content was not extracted; **shape** means an invalid field representation. For the rejected payload only, diagnose each raw row as if inspected separately. None of its rows were usable automatically.

Claim numbers below are one-based positions in each archived output. Reference IDs correspond to `fact-1` through `fact-15`. Page numbers refer to the IRP unless marked D (diagram).

| ID  | Decision evidence and source                                                                     | Original                            | Retry                            |
| --- | ------------------------------------------------------------------------------------------------ | ----------------------------------- | -------------------------------- |
| 1   | Attendance and collection rely on ClassHub, p.3                                                  | Complete 3                          | Complete 3                       |
| 2   | IT Executive supports ClassHub, p.3, not just another system                                     | Complete 6, check row               | Complete 6, check row            |
| 3   | Centre Manager may isolate the office server, pp.4-5                                             | Complete 27                         | Complete 34                      |
| 4   | Whole-centre internet disconnection requires Director approval, pp.4-5                           | Complete 28                         | Complete 35                      |
| 5   | IT Executive restores with Centre Manager approval, pp.4, 6                                      | Partial 27: performer only in quote | Complete 34, 36                  |
| 6   | Operations and front desk check restored records and reconcile paper changes, p.6                | Partial 34: update only             | Partial 33: update only          |
| 7   | Director approves return to normal use, pp.4, 6                                                  | Complete 28                         | Complete 35                      |
| 8   | Four-hour documented recovery target, p.6                                                        | Status 25: proposal                 | Complete 31                      |
| 9   | One-day documented data-loss target, p.6                                                         | Status 26: proposal                 | Complete 32                      |
| 10  | Use the **latest** printed lists and paper attendance, p.6                                       | Partial 34: latest only in quote    | Partial 33: latest only in quote |
| 11  | If authority is uncertain, keep the student with staff and verify with the parent on record, p.6 | Absent                              | Absent                           |
| 12  | Office server including ClassHub backs up to the NAS, p.6                                        | Complete 4, 20                      | Complete 4, 25                   |
| 13  | NAS is at the same centre, D p.1                                                                 | Shape 22                            | Complete 27                      |
| 14  | A test is required; outcome unknown, p.8                                                         | Explicit unknown 24                 | Explicit unknown 30              |
| 15  | Opening hours do not establish the next class or incident start, p.3                             | Not recorded                        | Not recorded                     |

**Totals, desk-coded.** Original: 6 complete, 3 partial, 2 status mismatches, 1 absent, 1 shape failure out of 13. Retry: 10 complete, 2 partial and 1 absent out of 13. Each explicitly captured 1 of 2 reference unknowns. Neither supplied a fabricated class time. The two numerical targets are facts **about the plan**, not evidence of recovery. A value-only assessment would give the first output two additional matches while hiding the status difference. These are reference coverage counts, not precision, inferred capability or evidence of a prompt effect.

The [seven-question source comparison](merlion-minimum-inputs-2026-12-09.md#input-comparison) uses a different unit: what a reader could establish from the documents. The fifth, sixth and eleventh rows above illustrate why finding a relevant page, extracting a usable instruction and recovering a whole decision are different tasks.

## Unsupported-content screen

The denominator here is **all 39 proposed claims on the retry**, not just matches to the reference. Compare the payload against the whole cited page and its named entities. The rule tests whether what was asserted is supported, **not** whether that statement is sufficiently complete. A partial but true statement can pass this screen and fail decision coverage.

| Classification           | Retry claim numbers       | Evidence and limits                                                                                                                                                                                                                                       |
| ------------------------ | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supported in context, 34 | 1-18, 20-23, 25-27, 31-39 | Centre, systems and data: D p.1 and IRP pp.3-4. Roles, service and recovery: pp.4-6. Insurer: p.7. Read the full register rows and role entries, not isolated snippets.                                                                                   |
| Inference to confirm, 2  | 19, 24                    | The external contact table on p.9 says whom to contact for Microsoft 365 and internet problems. It does not define the scope of a support arrangement. Do not rely on these two `supported-by` edges to qualify a supplier pathway without clarification. |
| Explicitly unknown, 3    | 28-30                     | Isolation, retention and restore-test outcome. The disconnection instruction, backup schedule and annual testing duty on pp.5, 6 and 8 do not resolve them.                                                                                               |

The two inferred links are not proven fabrications. If the SME's definition of support includes a listed problem contact, the classification could change. Do not silently choose that definition to improve a score. Conversely, 34 supported claims do not prove completeness: none covers the uncertain pick-up rule. The operator's own row 11 captures the hold and parent verification but not the additional requirement to inform the Centre Manager (p.6). Even a perfect match to this reference would not prove full plan coverage.

**Implication for the next review:** verify the ClassHub row, both restoration roles, printout currency, uncertain collection and notification before relying on this scenario. Keep the original outputs unchanged. Have a reviewer define the required decisions and acceptance variants on a fresh case **before** seeing any proposal. Include both answerable and intentionally unavailable details. Separately report rejected jobs, accepted/proposed rows, unsupported or ambiguous claims, omissions and correction effort. There was no timer for this reconciliation, no test of a real SME and no independent adjudication.

## Reproduction and limits

**Iteration 5 supplement.** The [new retests](validation-report.md#iteration-5-retests) apply current constraints to the archived returns and simulate review on separate copies of the two draft revisions. The [v2 decision reference](classhub-decision-reference-v2.md) corrects the scope of the uncertain-collection decision. Neither changes the historical counts above.

After `npm run build`, run `node evaluation/classhub-extraction-audit.mjs "<absolute path to closed ClassHub archive>"` with the original private rehearsal folder and its `extractor-verification` subfolder. The [offline checker](../../evaluation/classhub-extraction-audit.mjs) pins both PDF and output hashes, reparses the PDF evidence, checks SQLite revision and job bindings read-only, counts evidence occurrences and runs the isolated repairs. It compares the replayed retry with the stored proposal after normalising generated ID prefixes. It checks the manual reference counts and preservation through confirmation. It does **not** make the semantic judgements in the tables. Those are AI-assisted desk coding for human challenge, not ratings from an SME.

The closed archive is intentionally absent from Git. Do not use a live database, share private worker directories or upload the answer key. With only the repository, `node evaluation/merlion-inputs.mjs` reproduces the source-withholding comparison, not the original model outputs.
