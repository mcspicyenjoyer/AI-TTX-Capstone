# Merlion: minimum inputs for a useful ClassHub exercise

**Historical baseline.** The PDF refusal and generation block described below were observed before ADR-057. The [subsequent two-PDF rehearsal](classhub-rehearsal-2026-12-09.md) exercised the corrected path. The original withheld-input results are preserved, not reclassified as output accuracy.

**Decision, 9 December 2026:** use Merlion Education's Tampines centre as the candidate assessment case. The sources support a technical tabletop on loss of ClassHub, keeping attendance and collection safe, and deciding when to reopen. They do **not** currently produce a runnable package in the capstone generator. These are different tests. Merlion is an authored company case; its operational documents are written in the company's voice. No reviewer, centre staff or live AI took part in this check.

## What is the minimum?

Define "useful" by the decision the output enables, not by how many forms the SME completed. For this case, a facilitator should be able to present a service interruption, ask someone with the right authority to make a consequential choice, and distinguish a justified decision from an unsafe assumption using material available to that role. The test below measures **whether the source evidence is there**. Whether users understand the output and find it useful is a separate, still-unmeasured question.

| Output wanted | Minimum information | If it is missing |
| --- | --- | --- |
| An organisation-specific incident prompt | One critical service, the system or record it depends on, and what business activity cannot safely proceed. Trace these to an identifiable source. | Ask what stops when the system is unavailable. Without an answer, produce questions or a generic prompt, not a company-specific pathway. |
| A decision the room can rehearse | A decision owner with a defined limit, another affected function, a real consequence or deadline, and an acceptable fallback or explicit stop condition. For Form B, the complete package still needs 3-4 functions, three decisions and a reviewed editable diagram. | Ask who can decide; if authority is absent or disputed, practise escalation or hold that decision. Don't grade a person for not exercising undelegated authority. |
| A recovery decision | Records needed for minimum service, what would count as a usable copy, who checks it and who approves live use. A recovery objective is needed to **score a time or data-loss target**, not to ask about recovery. | Allow "continue on paper", "request evidence" or "defer reopening". A backup schedule, an estimate or a target is not a restore result. Don't score an unknown target as missed. |
| A defensible AAR | Actual release/response records, what the facilitator decided, and evidence of any observation. Identify attendees separately from represented roles. | A blank AAR or labelled desk example is possible; findings about participants, branch agreement or recovery are not. |

Example of a useful prompt with incomplete records: *"The front desk has the attendance list but cannot verify who may collect one student. What can continue, who makes the decision, and when would you reconsider?"* A participant can make a plan-grounded decision without an ISP model, a backup test result, or knowledge of how the disruption started.

## Input comparison

Six combinations were compared against seven fixed questions. A mark means the specified answer has a verified excerpt in a source available under that condition. It is not an AI score. Only the two completed worksheet answers were supplied as guided text; not the prompts with examples, the answer key, the BCP or the earlier facilitated exercise. The BCP was parsed separately as a derivative, not counted as independent corroboration.

| Inputs available | Source-backed answers | What a facilitator can use |
| --- | --- | --- |
| Editable diagram only | 1/7: Q1 | Identify the local dependency and ask who is affected. Cannot determine who may isolate or reopen. |
| IRP v1.2 only | 5/7: Q1-Q5 | Discuss isolation, safe collection and return to use. Useful for an IRP walkthrough; insufficient for Form B's diagram-ingestion demonstration. |
| Editable diagram + IRP | 5/7: Q1-Q5 | Same five answers plus the network view. This is the smallest **tested** set for the core tabletop decisions **and** the assessed diagram input. |
| Diagram + IRP + class deadline only | 6/7: adds Q6 | Anchor the operational pressure to the next class. Restore history remains unknown from this set. |
| Diagram + IRP + restore history only | 6/7: adds Q7 | Distinguish an annual testing instruction from actual practice. Do not invent a first-class time. |
| Diagram + IRP + both answers | 7/7 | Both qualifications are available without a standalone BCP, a full workbook upload or a new inventory. This is coverage of these seven questions in one case, not a universal minimum. |

**27 December follow-up, separate from the six original comparisons.** Withholding the drawing but retaining the IRP and the two guided answers also gave **7/7** in the [offline source check](../../evaluation/merlion-inputs.mjs). The answers supplied the class time and restore-test history, not a model inference from the IRP. The seven case questions below are not the [17 interview prompts](irp-guiding-questions.md).

The diagram still contributes other evidence. Its `lan-intro` cell explicitly places staff, classroom and guest devices on the same network. The IRP and those two answers do not include that statement. This separate check is outside the seven questions. It supports asking for the diagram or a verified description when deciding how far a restriction might reach. It does not verify the network or establish that two generated exercises would be equivalent.

| ID | Question and reference answer | Primary evidence |
| --- | --- | --- |
| Q1 | What supports attendance and collection? ClassHub on the Tampines office server. | Drawing cell `core`; IRP p. 3, section 1.3. |
| Q2 | Who can isolate equipment vs disconnect the whole centre? Centre Manager vs Director. | IRP p. 5, section 5.3(b-c). |
| Q3 | Can a student leave because their name is on the paper attendance list? No. Keep the student supervised and verify authority with a trusted contact on record. | IRP p. 6, section 6.1(a-b); preparation sheet B20. |
| Q4 | Who can authorise restoration and who can return the service to normal use? Centre Manager approves the IT restore; Director approves live use after checks. | IRP p. 6, section 5.5(b-d); preparation sheet B34 distinguishes the isolated test. |
| Q5 | What must ClassHub aim for? Four hours to recover; no more than one day of data loss. Neither is a measured result. | IRP p. 6, section 5.5; preparation sheet F12:G12. |
| Q6 | When does the weekday class constraint bite? 15:00. Opening the centre at 14:00 is not the same event. | Preparation sheet B21 (also E12); compare IRP p. 3. |
| Q7 | Has restoration been tested? The completed sheet says never. The annual testing instruction is not evidence of a test. | Preparation sheet A27:B27; compare IRP p. 8, section 10. |

**What the app actually did with a missing field:** with the documents unchanged, we withheld the reviewed ClassHub service RPO. Intake asked how many hours of work the service could afford to lose. Accepting the cited 24-hour target cleared that question. Seeing the PDF was not the same as having a reviewed target. This checks a guided question, not the quality of an AI-generated package.

**How to reproduce:** run `npm run build`, then `node evaluation/merlion-inputs.mjs`. The [case check](../../evaluation/merlion-inputs.mjs) pins the original file hashes, imports through the application in memory, verifies source locations, withholds sources in the comparison, and tries an ordinary ransomware package request. The two workbook answers were checked against their cells and transcribed, not extracted by a new XLSX parser. Only source coverage is counted; the software was not asked to independently infer the seven reference answers. For the later usefulness test, keep the conditions separate, hide the reference answers and have someone operate on the outputs without coaching.

## Source editions and fit

| File in [SME02](../organisation/example-sme-02) | Use |
| --- | --- |
| `Merlion-Tampines.drawio` and `01-Merlion-Network-Diagram.pdf` | Native intake and viewing copy respectively. The candidate folder supplied the PDF; the native drawing was retrieved from the original Tampines editable pack and matched the 1 December registered SHA-256. Native parse: 24 labelled shapes, including titles and legend, and 14 connectors, **not** 24 verified assets. The PDF was refused as a network upload. |
| `02-Merlion-Incident-Response-Plan-v1.2.pdf` | The requested source edition: 12 pages, all 12 yielded text. Use this for the present case. Its document control schedules review in August 2026; later reapproval was not supplied. It is suitable source evidence, not a current compliance opinion. |
| `02-Merlion-Incident-Response-Plan.pdf` (previous local copy) | Different three-page staff procedure, preserved, **not** an additional source for this test. It was used in the [1 December trial](merlion-profile-comparison-2026-12-01.md). Its SHA-256 starts `b455b1c0`; v1.2 starts `18dabd86`. Don't enter both as independent corroboration. |
| `03-Merlion-TTX-Preparation-Sheet.xlsx` | Unchanged, identical in both folders. Use completed values as planner evidence. The example column and instructions tab are not evidence or participant material. XLSX is not a capstone upload format. |
| [Business continuity plan](../organisation/example-sme-02/business-continuity-plan.md) | Working company document for the service priorities, paper arrangements and return to service, derived from the above sources. Text ingestion passed (32 nonblank lines). It adds no signed approval, new supplier, tested recovery or independent source of truth. Useful for handover; not required to make Q1-Q7 answerable. |

The diagram is a **logical network and service-flow drawing**, not a rack or cable schedule. It shows the Internet handoff to the centre firewall, the office switch, access point, front desk, ClassHub and NAS. A separate ISP router is not documented. Neither are an inbound remote-support route, cameras or card terminals. Do not add them to "complete" the map. Where a decision depends on one, ask who owns it and whether it actually connects to the affected service. A useful drawing improvement would be to distinguish the WAN handoff and local device links from application requests; it doesn't require adding an asset.

Keep the public web zone for **this** edition. IRP p. 3 places the website on a centre web server; preparation sheet C17 explicitly locates it in a DMZ. BookSlot and FeeLink are hosted separately. The drawing also states that guests and staff share the internal network. Segregating a public server and not segregating guests are compatible facts. An externally hosted site is a reasonable *alternative design*, not an evidence-based correction. Change the diagram, IRP and sheet together only if the company design changes.

**Generator result:** in a disposable intake, the evaluator selected six source-backed entities and six claims for the ClassHub path, with four role functions. This is deliberately not a full company profile or human sign-off. With generation enabled and no worker attached, the normal ransomware request returned `409 PACKAGE_CONFLICT`, before any job was queued. Family assessment identified two missing prerequisites: two relevant external suppliers and a dated exercise reference with a time zone. The source names an ISP for the internet link, not two suppliers supporting the local ClassHub service. It also gives an invoice schedule and a diagram date, neither of which is an exercise start. No injected events, responses, AAR or live provider results were produced.

**Next engineering task:** let the ransomware case represent a locally supported service. The two suppliers are required in both [eligibility](../../src/server/threat-library.ts) and the [package schema](../../src/contracts/generation.ts); [generation and briefings](../../src/server/generation-content.ts) also assume engineering drawings and supplier-played roles. Changing only the first refusal will not produce a usable case. Test a centre-operations role and local IT recovery evidence, agree a separate exercise clock in preparation, keep all release controls, and preserve valid older packages. The payment and supplier-access families must still require evidence of their own channels, authority or access. The intended outcome is a reviewed Merlion package, not a universal relaxation.

## Tier and assessment boundary

Use Tier 2 Practitioner as the case's starting premise and Tier 3 Promoter as its practice goal. For B.21.4, the question is whether the relevant stakeholders take part and know what to do. Record who actually took part, who was represented and who was unavailable. A contact list does not prove contactability. B.21.5's applied improvement-review process is at Tier 4; the **capstone** still needs a draft AAR and improvement actions even when the **exercise** targets Tier 3. Neither Merlion nor Teralqen has an assessed tier here. See [CSA, Cyber Trust Mark, Annex B.21, pp. 106-107](https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=107).

For author verification now and independent review later, use the [review and AAR worksheet](merlion-review-worksheet.md). Keep this answer key away from participants, blind raters and the generator.
