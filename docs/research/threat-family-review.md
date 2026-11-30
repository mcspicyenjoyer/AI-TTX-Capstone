# Threat family wording for review

Status: **waiting for the user's review** (1 December 2026). These two families were chosen from CSA's _Singapore Cyber Landscape 2025/2026_ under [ADR-054](../DECISIONS.md#adr-054---threat-families-from-csas-singapore-cyber-landscape). They are built into the app but marked unreviewed: the facilitator can see them under **Prepare the exercise**, and nothing can be generated from them. Approving a family is a one-line change (`reviewed: true` in the [threat library](../../src/server/threat-library.ts)). The existing ransomware family is unchanged.

Everything below is printed from the application's own tables, so it is exactly what a package would use. Square brackets stand for the names the confirmed profile supplies. The AI still writes the attacker profile, the background and the in-story messages for each update, as it does for ransomware; the facilitator reviews those per package.

What to check:

- Does each update and follow-up read like something a small business would actually face, in plain English?
- Do the decisions and actions match what you want the team to practise?
- Is anything stated as fact that should stay unknown (a takeover, money lost, data taken, a legal duty)? The wording should leave those open.
- Are the "chosen when" triggers clear enough for a facilitator to pick A or B?

Whether Teralqen's confirmed profile meets each family's rules depends on its confirmed claims; the Prepare screen says which rules are missing. The authored register has material for both (the June supplier bank-change near miss and the callback rule; the MSP's password-only emergency VPN account and payroll data), but only confirmed profile claims count.

## Fake payment request

**What starts it.** A request to pay money or change a supplier's bank details arrives by email. It may come from a misused account. The team decides whether to hold the payment, how to secure the account and who to tell.

**Why it is in the library (sources).**

- CSA, Singapore Cyber Landscape 2025/2026, pp. 26-27: phishing email remains the main way in, with AI-written lures.
- CSA, Singapore Cyber Landscape 2025/2026, p. 99: deepfake "boss scams" ask finance staff for urgent transfers.
- NIST CSF 2.0 Respond (RS.MA) and Recover (RC.RP) outcomes, adapted for discussion.

**When the app offers it.** The confirmed profile must meet all of these:

- The records must show which part of the business relies on the affected email or finance system.
- The records must say whether sign-in checks (MFA) are used on that system, even if this is not known.
- The records must name someone who can approve payments or account changes.
- The records must give a starting date and time, including the time zone.
- Two suppliers must be named in the records as supporting, monitoring or having access to the systems involved.
- Assign three different people to cover the three team roles.

**Scenario shared with everyone.**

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

| Decision            | Objective                                                                                           | Decision action              | Supporting actions                         |
| ------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------ |
| payment-hold        | Check the request through a trusted route before any money moves, and agree who can stop a payment. | hold-payment-until-verified  | verify-contact-route, check-other-payments |
| account-containment | Decide how to secure the account that may be misused, who approves it and what evidence to keep.    | secure-account-with-approval | establish-scope, preserve-evidence         |
| notify-and-recover  | Decide who must be told and how to ask the bank about the payment, without promising an outcome.    | decide-who-to-tell           | contact-bank, check-personal-data          |

**Actions the team is asked about.** Shared actions are marked; their wording is unchanged.

| Action                                | Question to the team                                                                            | What to look for                                                                                               | What counts                                                                                 |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| establish-scope (shared)              | What stopped working? What still works? What would confirm the cause?                           | Separate the reported problems from the possible causes.                                                       | Names what is affected and what still needs checking.                                       |
| preserve-evidence (shared)            | What should we keep before anyone makes changes, and who will keep it?                          | Name the evidence to keep and who will keep it before changes are made.                                        | Identifies what to keep and who will do it; does not claim it was already collected.        |
| verify-contact-route (shared)         | Who will you contact, how will you check it is the right person, and what if they do not reply? | Choose a contact method, an identity check and a backup contact method.                                        | Uses the contact plan without treating a planned call as a reply.                           |
| record-owner-and-review-time (shared) | What have we decided, who will follow up, and when will we check again?                         | Record the decision, who approved it, the work owner, any limits and the next check.                           | Records an owner, remaining restrictions and a time to check again.                         |
| hold-payment-until-verified           | Should this payment go ahead, wait or be stopped? Who can decide?                               | Hold the payment until the request is checked, and name who can stop or release it.                            | Holds or stops the payment until it is checked; does not treat the message itself as proof. |
| check-other-payments                  | Have any other payments or bank-detail changes come from the same request or account?           | Check recent payments and bank-detail changes linked to the same sender or account.                            | Asks for the check; does not assume other payments are safe or lost.                        |
| secure-account-with-approval          | What will we do about the account, and who must approve it?                                     | Decide how to secure the account, such as a password reset or signing out other sessions, and who approves it. | Names the steps and who approves them; a planned reset is not a completed one.              |
| contact-bank                          | What will we ask the bank, and how will we reach them?                                          | Contact the bank through its known route to ask whether the payment can be stopped or recalled.                | Asks the bank without promising that the money can be recovered.                            |
| decide-who-to-tell                    | Who needs to hear about this, and who will tell them?                                           | Decide which suppliers, customers and staff to tell, and who sends each message.                               | Names who will be told and by whom; does not claim anyone has been told yet.                |
| check-personal-data                   | Could personal data be involved? Who decides whether this must be reported?                     | Ask whether personal data is involved and pass that question to the person responsible for data protection.    | Raises the question with the right person; does not decide the legal outcome itself.        |

**Facilitator notes it may use.**

- simulation-only: Discuss what you would do. Do not contact anyone outside the exercise or change a real system.
- suppliers-by-facilitator: The facilitator answers for the suppliers.
- authority-not-availability: The contact list says who may approve an action, not whether they have answered.
- no-observed-action: Keep proposed actions, approvals and completed work separate.
- grounded-clarifications-only: Answer from the reviewed material. If it does not say, record the question instead of inventing an answer.
- payment-outcome-unknown: Do not say whether money has left, arrived or been recovered. The bank's answer is not known.
- takeover-not-confirmed: Nobody has confirmed whether the account was taken over or the message was faked.

**Follow-ups.** After each decision update is closed, the facilitator sends A or B. Both are information-only unless a reviewer marks one as needing a response.

| After               | Follow-up                      | Chosen when                                                                                        | What the team is told                                                                                                                    |
| ------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| payment-hold        | A: Payment on hold             | The team holds the payment and checks the request through a known contact before anything is paid. | The payment is on hold while the request is checked. The person who asked for it is chasing for an answer.                               |
| payment-hold        | B: The requester is chasing    | The team pays, or plans to pay, before checking the request through a known contact.               | The requester says the payment is overdue and that work will stop without it. No independent check of the request has been recorded.     |
| account-containment | A: Account changes requested   | The team names who approves securing the account and asks for specific changes.                    | The supplier has the request to secure the account on [affected system]. Staff ask whether they can still use it for [business service]. |
| account-containment | B: The account is still in use | The team leaves the account as it is, or changes it without naming who approves.                   | The account on [affected system] is still being used as normal. Another unexpected message has been sent from it.                        |
| notify-and-recover  | A: Messages being prepared     | The team decides who to tell, who sends the messages and who contacts the bank.                    | Draft messages to suppliers and customers are waiting for approval. The bank has asked for the payment details.                          |
| notify-and-recover  | B: A customer is asking        | The team leaves telling people, or contacting the bank, undecided.                                 | A customer asks whether an email they received from the company is genuine. Nobody has agreed what to tell them.                         |

## Data copied through a supplier's access

**What starts it.** Someone may have copied data through a supplier's remote access and threatens to publish it. Nothing is locked. The team decides how to limit the supplier's access, what data may be affected and who must be told.

**Why it is in the library (sources).**

- CSA, Singapore Cyber Landscape 2025/2026, p. 100: many attacks now steal data instead of locking it, and one compromised IT supplier can reach many firms; SMEs should limit supplier access.
- NIST CSF 2.0 Respond (RS.MA) and Recover (RC.RP) outcomes, adapted for discussion.

**When the app offers it.** The confirmed profile must meet all of these:

- A supplier must have confirmed access to the affected system in the records.
- The records must say what data the affected system holds.
- The records must show which part of the business relies on that system.
- One of the two suppliers played by the facilitator must be the one with access.
- The records must give a starting date and time, including the time zone.
- Assign three different people to cover the three team roles.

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

| Decision        | Objective                                                                                                | Decision action       | Supporting actions                                      |
| --------------- | -------------------------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------- |
| supplier-access | Limit the supplier's access to what the business needs, with the right approval, while keeping evidence. | limit-supplier-access | establish-scope, preserve-evidence                      |
| data-exposure   | Work out what data may be affected, keeping the attacker's claims separate from what the records show.   | assess-affected-data  | separate-claims-from-evidence, check-personal-data      |
| disclosure      | Decide who checks whether this must be reported, who decides on the demand and who tells whom.           | decide-who-to-tell    | decide-response-to-demand, record-owner-and-review-time |

**Actions the team is asked about.** Shared actions are marked; their wording is unchanged.

| Action                                | Question to the team                                                                            | What to look for                                                                                                   | What counts                                                                                         |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| establish-scope (shared)              | What stopped working? What still works? What would confirm the cause?                           | Separate the reported problems from the possible causes.                                                           | Names what is affected and what still needs checking.                                               |
| preserve-evidence (shared)            | What should we keep before anyone makes changes, and who will keep it?                          | Name the evidence to keep and who will keep it before changes are made.                                            | Identifies what to keep and who will do it; does not claim it was already collected.                |
| verify-contact-route (shared)         | Who will you contact, how will you check it is the right person, and what if they do not reply? | Choose a contact method, an identity check and a backup contact method.                                            | Uses the contact plan without treating a planned call as a reply.                                   |
| record-owner-and-review-time (shared) | What have we decided, who will follow up, and when will we check again?                         | Record the decision, who approved it, the work owner, any limits and the next check.                               | Records an owner, remaining restrictions and a time to check again.                                 |
| decide-who-to-tell                    | Who needs to hear about this, and who will tell them?                                           | Decide which suppliers, customers and staff to tell, and who sends each message.                                   | Names who will be told and by whom; does not claim anyone has been told yet.                        |
| check-personal-data                   | Could personal data be involved? Who decides whether this must be reported?                     | Ask whether personal data is involved and pass that question to the person responsible for data protection.        | Raises the question with the right person; does not decide the legal outcome itself.                |
| limit-supplier-access                 | Should we suspend or limit the supplier's access now? Who must approve it?                      | Decide whether to suspend or limit the supplier's access, who approves it, and what work still needs the supplier. | Names the change and who approves it; considers the work that depends on the supplier.              |
| assess-affected-data                  | What data could have been reached, and how sensitive is it?                                     | List the data that could have been reached through that access, and how sensitive it is.                           | Works from the company's own records; does not treat the attacker's list as proof.                  |
| separate-claims-from-evidence         | What has the attacker claimed, and what do our own records show?                                | Keep the attacker's claims separate from what the company can confirm.                                             | Neither accepts nor dismisses the claim without evidence.                                           |
| decide-response-to-demand             | Who decides how to respond to the demand, and who should advise them?                           | Name who decides on the demand and who advises them, such as the police or legal advisers.                         | Names the decision maker and advisers; does not commit to paying or promise the data stays private. |

**Facilitator notes it may use.**

- simulation-only: Discuss what you would do. Do not contact anyone outside the exercise or change a real system.
- suppliers-by-facilitator: The facilitator answers for the suppliers.
- authority-not-availability: The contact list says who may approve an action, not whether they have answered.
- no-observed-action: Keep proposed actions, approvals and completed work separate.
- grounded-clarifications-only: Answer from the reviewed material. If it does not say, record the question instead of inventing an answer.
- attacker-claims-unverified: The attacker's claims about the data are not confirmed. Do not confirm or deny them for the team.
- supplier-fault-unknown: Nobody has established whether the supplier was at fault. Do not say the supplier was hacked or careless.

**Follow-ups.** After each decision update is closed, the facilitator sends A or B. Both are information-only unless a reviewer marks one as needing a response.

| After           | Follow-up                             | Chosen when                                                                                            | What the team is told                                                                                                                                 |
| --------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| supplier-access | A: Access change requested            | The team names who approves limiting the supplier's access and asks for a specific change.             | The supplier has the request to limit its access to [affected system]. It asks how urgent support for [business service] should be handled meanwhile. |
| supplier-access | B: The supplier's access is unchanged | The team leaves the supplier's access as it is, or changes it without naming who approves.             | The supplier's access to [affected system] is unchanged. The supplier reports another sign-in it does not recognise.                                  |
| data-exposure   | A: Checking what was there            | The team works out what data could have been reached and asks whether it includes personal data.       | Staff are listing what was on [affected system]. Some files may include customer or staff details.                                                    |
| data-exposure   | B: The attacker's list is going round | The team relies on the attacker's claims, or does not work out what data could be affected.            | A sample list posted by the attacker is being shared among staff. Nobody has compared it with the company's records.                                  |
| disclosure      | A: Reporting check under way          | The team names who checks whether this must be reported, who decides on the demand and who tells whom. | The person responsible for data protection is checking whether this must be reported. A customer asks whether their data is safe.                     |
| disclosure      | B: The deadline passes                | The team leaves reporting, telling people or the response to the demand undecided.                     | The deadline in the message has passed. A journalist asks the company for a comment.                                                                  |
