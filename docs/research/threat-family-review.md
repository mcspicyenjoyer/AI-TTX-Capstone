# Approved threat family wording

Status: **both revised wordings approved by the user on 1 December 2026**. Both can be requested for a confirmed profile that meets their individual requirements. Exercise the payment case first. These are representative scenarios, not an SME prevalence ranking. Wording approval does not review or release a generated card. Historical review revisions and frozen exercises retain the cards their facilitator saw. See [ADR-054](../DECISIONS.md#adr-054---threat-families-from-csas-singapore-cyber-landscape).

The tables below show the application's current fixed material; brackets stand for names from the confirmed profile. The AI proposes additional in-story messages, background and an attacker profile. Review these separately: an outside enquiry may introduce pressure, but must not claim that the team sent a request, that a change took effect or that a recovery check passed.

**Which should an SME exercise first?** Keep ransomware as the baseline. [CSA's 2025/2026 landscape report, p. 29](https://isomer-user-content.by.gov.sg/36/627d81a0-3e85-446c-bddb-587ba9df42f4/Singapore%20Cyber%20Landscape%202025_2026.pdf#page=16) records 165 ransomware cases reported to CSA in 2025 and identifies SMEs as the most affected group; 165 is not an SME-only count. Fake payment requests are the better-supported first expansion for a company that handles vendor payments. Use the supplier/data-claim case where the SME's confirmed supplier access and data exposure make it a useful decision to rehearse, not because it is demonstrably the third most common SME incident. The evidence for each expansion is set out below.

What to check:

- Does each update and follow-up read like something a small business would actually face, in plain English?
- Do the decisions and actions match what you want the team to practise?
- Is anything stated as fact that should stay unknown (a takeover, money lost, data taken, a legal duty)? The wording should leave those open.
- For each "chosen when" condition, is the message still true for a justified hold, an incomplete answer, or an action not yet confirmed? Clarify an ambiguous answer before closing the main response. The decision to send an alternative is the facilitator's, not the model's.

Whether Teralqen's confirmed profile meets each family's rules depends on its confirmed claims; the Prepare screen says which rules are missing. The authored register has material for both (the June supplier bank-change near miss and the callback rule; the MSP's password-only emergency VPN account and payroll data), but only confirmed profile claims count.

## Fake payment request

**What starts it.** A request to pay money or change a supplier's bank details arrives by email. It may be spoofed or come from a misused account. The team decides whether to hold the payment, whether an account needs action and who to tell.

**Why it is in the library (sources).**

- [CSA, Singapore Cyber Landscape 2025/2026, pp. 26-27](https://www.csa.gov.sg/resources/publications/singapore-cyber-landscape-2025-2026/): phishing is a social engineering route; reported attempts are not counts of SME payment fraud.
- [Singapore Police Force, Annual Scam and Cybercrime Brief 2025, p. 23](https://www.police.gov.sg/docs/spf/spf/media-room/statistics/annual-scams-and-cybercrime-brief-2025/annual-scam-and-cybercrime-brief-2025.pdf#page=23): 377 business email compromise cases across Singapore, not an SME-only count. The [20 May 2026 Police advisory](https://www.police.gov.sg/media-hub/news/2026/05/20260520_police_advisory_on_business_email_compromise_scams_involving_requests_to_update_vendors) describes fraudulent changes to vendor payment details.
- NIST CSF 2.0 Respond (RS.MA) and Recover (RC.RP) outcomes, adapted for discussion.

**When the app offers it.** The confirmed profile must meet all of these:

- The records must link the affected service to the system it relies on and through which it receives payment requests.
- The records must say whether sign-in checks (MFA) are used on that system, even if this is not known.
- The records must link the role authorised to approve payments to that same business service.
- The records must give a starting date and time, including the time zone.
- Two suppliers must be named in the records as supporting, monitoring or having access to the systems involved.
- Assign three different people to cover the three team roles.

During profile review, add **Receives payment requests through** from the service to its actual channel and **Can authorise payments for** from the authorised person or role to that service. Quote the relevant source evidence, preserve any authority limits in the explanation, and confirm the revised profile. These are explicit reviewer mappings: an account name, a sign-in setting, a server isolation mandate, or a generic finance job title is not payment authority. Do not add a mapping when the source is silent or contradictory; the family stays unavailable for that profile. These are exercise eligibility rules, not CTM-mandated job titles.

**Scenario shared with everyone.**

The business leadership briefing must include both confirmed links for this specific pathway before play. It names the scoped approver even if that person is not at the table; this does not grant the participant their authority or establish availability. A later inject or a facilitator-only note is not a substitute.

> A request to make a payment or change a supplier's bank details came through [affected system]. It affects [business service]. Nobody has confirmed whether the request is genuine, whether an account was misused, or whether any money has left. Count time from the first report: [start time]. Starting the response plan does not restart that clock.

**The five updates.** The AI chooses which update carries each decision, in this order, and writes the in-story messages; the app writes this text.

| Update                          | What the team is told                                                                                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. An urgent payment request    | A request to make an urgent payment or change a supplier's bank details has arrived for [business service]. It came through [affected system]. Nobody has checked it yet. |
| 2. Is the request genuine?      | Finance is ready to act on the request. The team needs to decide whether to pay, hold or check it first, and how.                                                         |
| 3. Something odd in the mailbox | Staff have noticed messages in [affected system] that they did not send or expect. Nobody has confirmed whether an account was taken over.                                |
| 4. Secure the account?          | The team needs to decide what to do about the account that may be misused, and who approves it. Some staff rely on it for [business service].                             |
| 5. Who needs to be told?        | Suppliers and customers may have received messages from the account. The team needs to decide who to tell and what to ask the bank.                                       |

**The three decisions.** Each decision update is checked for its decision action, and the updates leading up to it for one supporting action.

| Decision            | Objective                                                                                             | Decision action              | Supporting actions                         |
| ------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------ |
| payment-hold        | Check the request through a trusted route before any money moves, and agree who can stop a payment.   | hold-payment-until-verified  | verify-contact-route, check-other-payments |
| account-containment | Decide whether to change the account or wait for evidence, who can approve a change and what to keep. | secure-account-with-approval | establish-scope, preserve-evidence         |
| notify-and-recover  | Decide who needs an update, what should wait and when to contact the bank about a possible transfer.  | decide-who-to-tell           | contact-bank, check-personal-data          |

**Actions the team is asked about.** Shared actions are marked. These questions and criteria apply to new drafts.

| Action                                | Question to the team                                                                                     | What to look for                                                                                            | What counts                                                                                                                    |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| establish-scope (shared)              | What have we observed? What still works, and what would help us confirm the cause?                       | Separate what has been observed from possible causes and unknown effects.                                   | Names the evidence and what still needs checking; a service can still be working.                                              |
| preserve-evidence (shared)            | What should we keep before anyone makes changes, and who will keep it?                                   | Name the evidence to keep and who will keep it before changes are made.                                     | Identifies what to keep and who will do it; does not claim it was already collected.                                           |
| verify-contact-route (shared)         | Who will you contact, how will you check it is the right person, and what if they do not reply?          | Choose a contact method, an identity check and a backup contact method.                                     | Uses the contact plan without treating a planned call as a reply.                                                              |
| record-owner-and-review-time (shared) | What have we decided, who will follow up, and when will we check again?                                  | Record the decision, who approved it, the work owner, any limits and the next check.                        | Records an owner, remaining restrictions and a time to check again.                                                            |
| hold-payment-until-verified           | Should this payment go ahead, wait or be stopped? Who can decide?                                        | Hold the payment until the request is checked, and name who can stop or release it.                         | Holds or stops the payment until it is checked; does not treat the message itself as proof.                                    |
| check-other-payments                  | Have any other payments or bank-detail changes come from the same request or account?                    | Check recent payments and bank-detail changes linked to the same sender or account.                         | Asks for the check; does not assume other payments are safe or lost.                                                           |
| secure-account-with-approval          | What should happen to the account now, who decides, and what evidence would change that decision?        | Name the decision owner and either a specific account action or the evidence needed before changing it.     | Accepts a reasoned hold while checking for spoofing or account misuse. A requested change is not a completed change.           |
| contact-bank                          | What do we know about the payment, and when would someone need to contact the bank?                      | Identify who would use a trusted bank contact if a transfer may have occurred.                              | Names the owner and when contact is needed; no recall is assumed necessary for an unpaid request or guaranteed for a transfer. |
| decide-who-to-tell                    | Who needs an update now, who can speak for us, and what should wait?                                     | Identify the audience, who covers the communications team function, and who may speak for the organisation. | Names the responsible people or an unresolved approval; explains any decision to wait without claiming a notice was sent.      |
| check-personal-data                   | What personal data might be involved, who assesses reporting and who can provide legal advice if needed? | Identify the privacy decision owner and, where appropriate, a route to the legal team or external adviser.  | Distinguishes responsibility for assessment from legal advice. Unknown exposure is not proof that a notice is due.             |

**Facilitator notes it may use.**

- simulation-only: Discuss what you would do. Do not contact anyone outside the exercise or change a real system.
- suppliers-by-facilitator: The facilitator answers for the suppliers.
- authority-not-availability: The contact list says who may approve an action, not whether they have answered.
- no-observed-action: Keep proposed actions, approvals and completed work separate.
- grounded-clarifications-only: Answer from the reviewed material. If it does not say, record the question instead of inventing an answer.
- payment-outcome-unknown: Do not say whether money has left, arrived or been recovered. The bank's answer is not known.
- takeover-not-confirmed: Nobody has confirmed whether the account was taken over or the message was faked.

**Follow-ups.** After each decision update is closed, the facilitator sends A or B. Both are information-only unless a reviewer marks one as needing a response.

| After               | Follow-up                          | Chosen when                                                                                                                                                                     | What the team is told                                                                                                                |
| ------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| payment-hold        | A: Payment status check            | The team decides to hold the payment pending independent verification, even if the trusted contact is unavailable, or decides using information already independently verified. | The requester asks when to expect a payment update. Finance wants a status it can give without promising payment.                    |
| payment-hold        | B: Pressure over the payment       | The response leaves the payment decision unresolved or proposes proceeding without independent verification. Do not infer that a transfer took place.                           | The requester warns of a delivery delay. Finance asks whether there is a payment instruction and what independent check supports it. |
| account-containment | A: Mailbox arrangements            | The team names who decides and either specifies an account action or holds changes pending named evidence that the account is involved.                                         | Staff who use [affected system] for [business service] ask what they may use while the account decision is checked.                  |
| account-containment | B: Mailbox status check            | The response leaves the account decision or its authority unclear. An unverified change is not evidence that the account stayed open or was secured.                            | Staff ask who can confirm the current status of the account on [affected system] before they rely on its messages.                   |
| notify-and-recover  | A: Timing of the next update       | The team identifies whom to inform or deliberately not inform yet, who owns the update, and who handles the bank question if a transfer may have occurred.                      | A supplier asks when it can expect an update and who will provide it.                                                                |
| notify-and-recover  | B: A customer asks about a message | The response leaves the audience, update owner or handling of a possible transfer unresolved. Silence does not establish that no one was contacted.                             | A customer asks whether a message bearing the company name is genuine and where to get a reliable update.                            |

## Unusual supplier access and a claim about copied data

**What starts it.** Someone may have copied data through a supplier's remote access and threatens to publish it. Nothing is locked. The team decides how to limit the supplier's access, what data may be affected and who must be told.

**Why it is in the library (sources).**

- [CSA, Singapore Cyber Landscape 2025/2026, p. 100](https://www.csa.gov.sg/resources/publications/singapore-cyber-landscape-2025-2026/): a Microsoft Singapore contributor discusses data extortion and supplier access risk. This supports plausibility, not an SME incident frequency or ranking.
- NIST CSF 2.0 Respond (RS.MA) and Recover (RC.RP) outcomes, adapted for discussion.

**When the app offers it.** The confirmed profile must meet all of these:

- A supplier must have confirmed access to the affected system in the records.
- The records must say what data the affected system holds.
- The records must show which part of the business relies on that system.
- One of the two suppliers played by the facilitator must be the one with access.
- The records must give a starting date and time, including the time zone.
- Assign three different people to cover the three team roles.

A supplier contract, access to a different system or an explicitly disputed supplier/access, data or service-dependency relationship is insufficient. Even when the structural checks pass, the profile does not prove that the supplier could read a particular record, that it misused access, or that data was copied.

**Scenario shared with everyone.**

> Someone may have copied data from [affected system] using a supplier's remote access. [business service] still works and no files are locked. Nobody has confirmed what, if anything, was taken, or how the access was used. Count time from the first report: [start time]. Starting the response plan does not restart that clock.

**The five updates.** The AI chooses which update carries each decision, in this order, and writes the in-story messages; the app writes this text.

| Update                             | What the team is told                                                                                                                                                            |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. A supplier reports odd access   | A supplier says its remote access to [affected system] was used at an unusual time. It does not yet know by whom.                                                                |
| 2. Limit the supplier's access?    | The team needs to decide whether to suspend or limit the supplier's access to [affected system], and who approves it. Some work for [business service] depends on that supplier. |
| 3. Someone says they have our data | A message claims that data from [affected system] has been copied and will be published unless the company pays. Nothing has confirmed the claim.                                |
| 4. What data might be affected?    | The team needs to work out what data on [affected system] could be affected, and whether it includes personal data.                                                              |
| 5. Who needs to be told?           | The deadline in the message is getting closer. The team needs to decide who to tell, who decides on the demand and who checks whether this must be reported.                     |

**The three decisions.** Each decision update is checked for its decision action, and the updates leading up to it for one supporting action.

| Decision        | Objective                                                                                              | Decision action       | Supporting actions                                      |
| --------------- | ------------------------------------------------------------------------------------------------------ | --------------------- | ------------------------------------------------------- |
| supplier-access | Decide what supplier access to restrict or retain, who can approve it and what evidence to keep.       | limit-supplier-access | establish-scope, preserve-evidence                      |
| data-exposure   | Work out what data may be affected, keeping the attacker's claims separate from what the records show. | assess-affected-data  | separate-claims-from-evidence, check-personal-data      |
| disclosure      | Decide who checks whether this must be reported, who decides on the demand and who tells whom.         | decide-who-to-tell    | decide-response-to-demand, record-owner-and-review-time |

**Actions the team is asked about.** Shared actions are marked. These questions and criteria apply to new drafts.

| Action                                | Question to the team                                                                                     | What to look for                                                                                                   | What counts                                                                                                               |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| establish-scope (shared)              | What have we observed? What still works, and what would help us confirm the cause?                       | Separate what has been observed from possible causes and unknown effects.                                          | Names the evidence and what still needs checking; a service can still be working.                                         |
| preserve-evidence (shared)            | What should we keep before anyone makes changes, and who will keep it?                                   | Name the evidence to keep and who will keep it before changes are made.                                            | Identifies what to keep and who will do it; does not claim it was already collected.                                      |
| verify-contact-route (shared)         | Who will you contact, how will you check it is the right person, and what if they do not reply?          | Choose a contact method, an identity check and a backup contact method.                                            | Uses the contact plan without treating a planned call as a reply.                                                         |
| record-owner-and-review-time (shared) | What have we decided, who will follow up, and when will we check again?                                  | Record the decision, who approved it, the work owner, any limits and the next check.                               | Records an owner, remaining restrictions and a time to check again.                                                       |
| decide-who-to-tell                    | Who needs an update now, who can speak for us, and what should wait?                                     | Identify the audience, who covers the communications team function, and who may speak for the organisation.        | Names the responsible people or an unresolved approval; explains any decision to wait without claiming a notice was sent. |
| check-personal-data                   | What personal data might be involved, who assesses reporting and who can provide legal advice if needed? | Identify the privacy decision owner and, where appropriate, a route to the legal team or external adviser.         | Distinguishes responsibility for assessment from legal advice. Unknown exposure is not proof that a notice is due.        |
| limit-supplier-access                 | What supplier access should be changed, kept under limits or left pending a check? Who decides?          | State the scope, authorised decision owner and how essential support would continue.                               | Names a bounded change or justified hold and the check it depends on; does not assume permissions changed.                |
| assess-affected-data                  | What data could have been reached, and how sensitive is it?                                              | List the data that could have been reached through that access, and how sensitive it is.                           | Works from the company's own records; does not treat the attacker's list as proof.                                        |
| separate-claims-from-evidence         | What has the attacker claimed, and what do our own records show?                                         | Keep the attacker's claims separate from what the company can confirm.                                             | Neither accepts nor dismisses the claim without evidence.                                                                 |
| decide-response-to-demand             | Who can decide how to handle the demand, and whose advice would they seek?                               | Identify the decision maker and the relevant advice route in the plan, including the legal team where appropriate. | Separates advice from authority and states what is pending; does not assume a payment, disclosure or guaranteed outcome.  |

**Facilitator notes it may use.**

- simulation-only: Discuss what you would do. Do not contact anyone outside the exercise or change a real system.
- suppliers-by-facilitator: The facilitator answers for the suppliers.
- authority-not-availability: The contact list says who may approve an action, not whether they have answered.
- no-observed-action: Keep proposed actions, approvals and completed work separate.
- grounded-clarifications-only: Answer from the reviewed material. If it does not say, record the question instead of inventing an answer.
- attacker-claims-unverified: The attacker's claims about the data are not confirmed. Do not confirm or deny them for the team.
- supplier-fault-unknown: Nobody has established whether the supplier was at fault. Do not say the supplier was hacked or careless.

**Follow-ups.** After each decision update is closed, the facilitator sends A or B. Both are information-only unless a reviewer marks one as needing a response.

| After           | Follow-up                                  | Chosen when                                                                                                                                                                                       | What the team is told                                                                                                                         |
| --------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| supplier-access | A: Urgent supplier support                 | The team names who decides and what supplier access to restrict, allow under limits, or hold pending a specified check. Confirmation that a change took effect is not required.                   | The supplier asks what access is authorised for urgent support of [business service] while the team checks the position on [affected system]. |
| supplier-access | B: Supplier access check                   | The response leaves the access decision or its authority unresolved. A reported change without a named approver fits here; the actual permissions remain a separate question.                     | The supplier asks who can confirm its current permissions on [affected system] before its next support session.                               |
| data-exposure   | A: Checking the scope of possible exposure | The team identifies the relevant data or records to check, distinguishes possible exposure from proof of copying, and addresses whether personal data may be involved.                            | A customer asks if its details might be involved. It wants to know what the company can verify from [affected system].                        |
| data-exposure   | B: A request to check the claim            | The response relies on the claim alone, does not identify relevant data or records to check, or does not address whether personal data needs checking. Awaiting a named check is not an omission. | Staff ask what evidence from [affected system] can be compared with the claim about copied data.                                              |
| disclosure      | A: A customer asks for an update           | The team identifies who assesses reporting, who decides on the demand and who owns communications. A reasoned decision to wait for evidence qualifies.                                            | A customer asks who can give it a verified update about the data claim and when to expect one.                                                |
| disclosure      | B: A press enquiry                         | The response leaves responsibility for reporting, the demand or communications unresolved. Do not infer that a deadline or a legal obligation was missed.                                         | A journalist asks the company to comment on the data claim. The enquiry supplies no new evidence about the claim.                             |
