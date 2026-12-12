# TTX Platform: SME walkthrough

A tabletop exercise (TTX) is a discussion about an incident. The facilitator shares an update, the team decides what it would do and one person records why. A decision to wait for evidence can be as useful as a decision to act.

**Taking part?** Read [Participant instructions](#participant-instructions). **Running the discussion?** Start with the five steps below. **Setting up the app?** See the [operator handoff](#operator-handoff-and-current-limits). For a presentation of the earlier saved example, use its [demo route](evaluation/full-demo-rehearsal-2026-11-05.md#suggested-demo-route), not a new exercise.

## Before you begin

Use only the approved example documents, not company network diagrams, confidential plans, personal details or access codes. Choose one scenario per exercise: suspected ransomware, a fake payment request, or unusual supplier access and a claim about copied data. Each needs a suitable confirmed profile. There are five main updates and three participant roles. There is no industry picker or playable operational exercise.

Before choosing a scenario, ask **"What do you want to practise today?"** and, separately, **"Is there a Cyber Trust tier you are aiming for, or are you exploring?"** An SME can use the same incident to get familiar with its plan, practise stakeholder decisions, or review what to change and how it will check that change. These are facilitator questions, not app controls, a certification assessment or a requirement to declare the SME's current tier. See the [tier and evidence guide](research/cyber-trust-exercise-roles.md#choosing-an-exercise-goal-before-play).

For a Cyber Trust exercise, use the [clause and Excel map](cyber-trust.md#incident-response) to pick the decision to observe. Keep the [facilitator evidence sheet](evaluation/merlion-review-worksheet.md#cyber-trust-evidence) outside the app. Do not upload the assessment workbook or turn a team response into a Yes answer.

The **operator** starts the app, sets up the chosen organisation and supplies access codes. The **facilitator** checks the material, controls each release and reviews decisions. **Participants** represent their assigned functions: in ClassHub these are leadership, service operations and internal IT. The earlier SME01 example uses engineering operations instead of service operations. Nobody makes real calls or payments, sends notices, or changes a system during play.

## 1. Check the organisation

1. Sign in as the facilitator and open **Organisation sources**. Use the draft selector to find the right organisation, or create a new draft. An existing **Confirmed profile** is read-only.
2. Import the [network PDF](organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) as **Network diagram** and [IRP v1.2](organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) as **Incident response plan**. Set each title and version. These are the only two documents for the ClassHub exercise. PDF text must be selectable. Inspect the original drawing when reviewing a connection: text order does not identify endpoints. The older SME01 editable drawing and optional continuity formats still work; a workbook, BCP or written answer is not an input to this demonstration.
3. Check **People and resources**, then **Statements** against the source passages. A box on a diagram is not enough to establish access. Reject duplicates and decorative items. Add missing details only when a source supports them. For a written account, record who supplied it. Optional AI suggestions send **all** imported sources in the draft to the subscription provider; you can do this review without AI.
4. Keep source facts, proposed targets, exercise assumptions, unknowns and conflicting accounts distinct. For example, "The plan aims to restore the files in four hours" is a target. It does not prove that the backup has been tested or that recovery will take four hours. Accepting a proposed target does not turn it into a fact.
5. Save the review and the reason for your choices. In **Review**, read the remaining questions. Decide each outstanding item before confirming. If essential evidence is missing, narrow the exercise or keep it on hold rather than inventing an answer.

<a id="step-3-ask-the-operator-to-select-the-confirmed-profile"></a>

**Operator handoff:** If several profiles are available, use the organisation selector in **Organisation profile** to review one and its activity. Selecting or confirming a profile does not change which one the app uses to prepare exercises. Give the operator the exact confirmed version. Ask them to protect saved work, configure that version and restart the app and required workers. Sign in again and check the organisation and version under **Prepare the exercise**. If they do not match, stop.

## 2. Prepare the exercise

In **Briefing**, open **Who decides, who advises and who shares updates?** Compare the [CSA functions](research/cyber-trust-exercise-roles.md) with the responsibilities in the plan. A legal adviser need not be a fourth participant; a privacy lead is not automatically legal counsel. Distinguish requesting advice, approving a message and speaking for the company.

1. In **Prepare the exercise**, choose a scenario and check whether it fits this organisation. Scenarios marked "Wording not yet reviewed" cannot be used yet. Resolve missing information with the operator or leave it recorded as unknown. Do not change facts simply to pass a check.
2. Choose an existing editable draft, or use **Generate draft** to request a new one. A generated draft is a suggestion; it has not been sent to anyone. A locked package or completed exercise is not an editable draft.
3. Read **Scenario** and **Business impact**. In **Briefing**, choose the plan being exercised and assign a person to each role. Put only common background in the shared briefing. Keep each specialist's information with that role. Save the briefing before reviewing the updates: changing it clears earlier acceptances and image attachments.
4. Read each of the five **Exercise updates** from the intended role's point of view. What changed? What decision is needed now? Check the message, sender, exercise time and recipients. Preview the saved role messages. Keep the expected answers and your evaluation notes private. Use [Writing for exercise teams](writing-for-exercise-teams.md) when a label needs a plain explanation.
5. An image is optional. Generate one only from a saved exercise message. Check its words, dates and intended recipients before attaching it. If it is wrong, use the text alone. Attaching an image makes that update due for review again.
6. Each of the three decision updates has two **follow-ups**. Read each condition alongside what the team would see. A and B are not scores: each message must remain true for the response that selects it. If a team's answer does not clearly fit, clarify it before closing the main update. You send only the chosen follow-up. In a new draft the five events have a fixed order, and a decision with attached follow-ups cannot be moved. You can review, correct or reject the proposed content; changing a decision update puts both follow-ups back to review. Make a follow-up require a response only if it asks for a genuinely new decision.
7. Save changes and accept each suitable update and follow-up. If it is wrong, reject or correct it and review it again. Once all five updates and six follow-ups are accepted and the required decisions are covered, select **Approve and lock package**. The approved briefings and updates become read-only. This creates a run but does not start play or send a message.

## 3. Brief the team and send one update

1. Open **Exercises** and select the run created from the approved package. Check the assigned roles, assumptions and open questions. Give participants time to read their briefing in their own accounts. Use separate browser profiles or browsers on a shared laptop; extra tabs can share a login.
2. Explain the discussion-only boundary. Confirm everyone knows their role and that the briefing and open questions are understood. Select **Confirm briefing and start**. A missing role assignment or an unresolved decision to hold still blocks the start.
3. Check the recipients and preview their messages. Select **Approve update**, then **Send to selected inboxes**. These are separate actions. The next update is never sent just because time has passed.
4. If you pause play, participants can still read what was saved. Keep unsent drafts open; they can be lost on reload. When you resume, check and approve any unsent update again.
5. After you close a decision update, **Choose the follow-up** appears instead of the next update. Read when each option applies. If you reviewed the team's response with an interpretation, its recommendation is shown; you still decide. Write why you chose it, select **Choose follow-up**, then approve and send it like any update. You can change the choice until it is sent.

## 4. Record the team's decision

Nominate one person to submit the team's shared response. Ask what the team would do next, why and what information it needs. In **Responses and outcomes**, the current update opens first with the response and review together. Expand a closed update to check an earlier decision.

Example: "Hold the customer review for now. We know the drawings will not open, but we do not know why. Ask IT to check who else is affected before we shut anything down." This records a proposed action, not a completed check.

- **Questions:** Answer during the discussion. To keep a question in the record, log the actual question and a source-supported answer before closing the update. If nobody knows, record that. A facilitator's private clarification does not send a message; tell the team the answer as well.
- **Optional AI review:** Compare any proposed interpretation with the team's exact words. Accept, edit or reject it, or record your own assessment. An AI interpretation cannot close an update. Check the latest response version if the team edits its answer.
- **Facilitator review:** On an open decision update, expand **Follow-up conditions** and compare both options with the team's response. If both or neither fit, ask a neutral question about what the team decided and keep the update open. An interpretation that recommends neither is not an instruction to choose B. Record the decision, the reason and anything unresolved. If there was no response, say so; do not invent a reply. Save the review before closing the update.
- **Information-only follow-up:** The team reads it and does not answer. Note what the team said about it under **Acknowledge follow-up** and select **Acknowledge and close**. It is recorded as information delivered, not as an unanswered update.
- **Finish:** Repeat for all five updates and the three chosen follow-ups, then record why the discussion is complete. Completing a run does not mean the service was restored. A justified decision to keep it offline is a valid final outcome.

## 5. Debrief and review the report

After completing the run, open **Exercise record**. Only the facilitator can access **Debrief**, **Records** and **After-action review**. Ask what helped the team decide and what was missing. In **Debrief**, record feedback separately from facilitator observations. Attribute feedback only to people who actually gave it.

Select **Save a copy of the exercise record**. Choose this fixed copy when preparing an after-action report (AAR). Later feedback or reviews do not change it. Select **Save a new copy** if those changes belong in the report.

In **After-action review**, open **New report draft** and select **Write report yourself** to draft without AI. **Draft report with AI** sends the selected exercise record when you request it; check permission and the subscription allowance first.

Start with **What the team proposed** and **For follow-up**. These highlights do not cover every finding. Expand the supporting findings and evidence to check each citation, speaker and exact wording. Do not turn a suggestion into a completed action or an incomplete source document into a participant failure. If you are not ready to approve the report, leave the draft unreviewed.

Agree improvement owners and due dates outside the app before assigning them. An assigned action is not a completed action. There is no participant report download or completed-action tracker in this version. Share only reviewed findings with the team; a backup is not a report.

## Participant instructions

1. Sign in with your own access code. Choose the exercise named by the facilitator and read your role briefing.
2. Open the numbered update when the facilitator sends it. Other roles may receive different messages. Do not run a command or contact a real supplier. For an information-only follow-up, read and discuss the message; there is nothing to submit.
3. Look for **Discuss** and read the message before answering. What would we do now? Why? What do we still need to know? If you recommend waiting, say what evidence would change the decision.
4. Choose one person to record the agreed answer under **Team response**. On a narrow screen, use **Jump to response**. Submit it and check the saved response. To change it, agree a correction and edit the existing response.
5. Ask the facilitator about missing information. The form does not contact anyone. If play pauses, do not reload a page that holds unsaved work.
6. After the last update, say which decision was hardest and what would have helped. Ask the facilitator for the reviewed findings. Private notes and the report are not participant screens.

Open **Original update** to check the exact message your role received and when it was sent. The time beside the update title is part of the scenario, measured from the first report. It is not the time spent discussing the exercise.

## When something does not work

| What you see                               | What to do                                                                                                                                                                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The address will not open                  | Ask the operator for the correct instance. A loopback address such as `127.0.0.1` works only on the computer running the app.                                                                                     |
| The wrong organisation or exercise appears | Stop. Check the instance, sign-in and selected version with the operator before making changes.                                                                                                                   |
| You cannot send or close an update         | Check the current approval, recipients, saved team response and facilitator review. Close the previous update before moving on.                                                                                   |
| Your change may not have been saved        | Use the offered retry for the same request. If you already reloaded, inspect the saved record before trying again. Do not submit a second answer or AI job just because the reply was lost.                       |
| An AI request fails or waits               | Tell the operator which task you requested. Do not queue duplicates. A failed package request does not give you a new exercise. You can still use an existing reviewed package and the available manual controls. |
| A colleague changed a shared answer        | Compare the latest saved version with your draft. Discuss the intended correction before saving.                                                                                                                  |

## Operator handoff and current limits

Check the address, chosen data, backup and access codes before inviting anyone. A fresh setup does not contain the saved demonstration. A restart ends sign-in sessions; interrupted active runs resume only after facilitator review. Do not share facilitator codes. Start only the workers needed for authorised AI tasks and check for queued requests. One connected worker does not show that the others are ready.

Use the technical reference for [setup](../README.md#setup), [confirmed profile selection](../README.md#five-inject-generation), [image generation](../README.md#story-image-generation) and [moving saved data](../README.md#moving-laptops). Main updates run in a fixed order; after each decision the facilitator chooses one of two reviewed follow-ups. A completed demonstration does not establish that an independent business can run it without help, meet a recovery target or qualify for certification.
