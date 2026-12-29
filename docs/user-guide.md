# TTX Platform: SME walkthrough

A tabletop exercise (TTX) is a discussion about an incident. The facilitator shares an update, the team decides what it would do and one person records why. A decision to wait for evidence can be as useful as a decision to act.

**Taking part?** Read [Participant instructions](#participant-instructions). **Running the discussion?** Start with the five steps below. **Setting up the app?** See the [operator guide](handover/operator-guide.md). **Presenting the fictional example?** The [ClassHub demonstration](handover/demonstration.md) reveals what happened. Keep it separate until reviewers have recorded both their first decisions and their judgements with context.

## Before you begin

**Use only fictional material.** Keep real network diagrams, incident plans, personal details and access codes out of the exercise. Even after redaction, a plan can reveal who can restore a service or which systems it depends on. The app reads files locally, but asking ChatGPT for suggestions can send text from every source in the draft, including written answers.

Choose one scenario per exercise: suspected ransomware, a fake payment request, or unusual supplier access and a claim about copied data. Each needs a suitable confirmed profile. There are five main updates and three participant roles. There is no industry picker or playable operational exercise.

Before choosing a scenario, ask **"What do you want the team to achieve in this exercise?"** Select a goal from the list. The starting choice is **Practise the incident response plan**. Choose **Other** only to write your own goal, for example, "Agree who can reopen bookings and what they need to check." This aim guides planning, not scoring. Ask about a Cyber Trust tier only if it matters to the SME. There is no requirement to declare one. See the [tier and evidence guide](research/cyber-trust-exercise-roles.md#choosing-an-exercise-goal-before-play).

For a Cyber Trust exercise, use the [clause and Excel map](cyber-trust.md#incident-response) to pick the decision to observe. Keep the [facilitator evidence sheet](evaluation/merlion-review-worksheet.md#cyber-trust-evidence) outside the app. Do not upload the assessment workbook or turn a team response into a Yes answer.

The **operator** starts the app, sets up the chosen organisation and supplies access codes. The **facilitator** checks the material, controls each release and reviews decisions. **Participants** represent their assigned functions: in ClassHub these are leadership, service operations and internal IT. The earlier SME01 example uses engineering operations instead of service operations. Nobody makes real calls or payments, sends notices, or changes a system during play.

**If the SME keeps its documents private:** neither a diagram nor a plan is required. The SME can use the [short facilitator conversation](evaluation/classhub-assessment-2026-12-13.md#when-documents-stay-with-the-sme) and compare the discussion with its plan privately. Demonstrate this in the app with fictional answers only. The app saves the answers. They are not anonymous or temporary. Do not paste real information into a fictional example.

### Optional interview

In **Organisation sources**, start with **Incident response plan** if available. After **Plan imported**, choose **Answer guiding questions** to fill gaps or follow the review button to check your sources first. You can open **17 guiding questions** without uploading anything. Neither is a prerequisite for the other. The [tier choice and 16 questions](evaluation/irp-guiding-questions.md) are a conversation guide, not a score. **Promoter** and **Not sure** show Q1-10. **Performer** adds Q11-16.

If you have a plan, check the relevant items and statements first. You can do this manually or review **Suggest items with AI**. A suggestion is not an accepted fact. Return to the questions and open **Reviewed IRP references**. Select a citation to check the exact passage. Ask what still applies or has changed. Keep differences between the plan and reported practice visible; do not rewrite a plan duty from a discussion alone.

1. Work through the relevant sections. **Save interview** keeps a partial conversation in the facilitator's local draft history. It does not add sources or contact AI. Earlier saved revisions remain on this installation.
2. Under **Source from this interview**, select **Shared files with in-house support** for that situation. Check the service, system and three role fields at Q1, Q2 and Q7. The app reuses reviewed information where possible. A discussion role is not an approver. For other situations, including outsourced support, choose **Written account (summaries only)**. This leaves the profile fields out.
3. Where useful, tick **Include a summary** and write a separate short statement. The box starts empty. Q4-7 notes stay private, including attendance and the decision to practise. Do not repeat private details in the aim, profile fields, summaries, accounts or other shared material.
4. Choose **Check profile statements** or **Check selected summaries**. Edit or untick unwanted summaries before adding the source. This is reported practice, not a verified plan. A written account supplies passages only: review and link the people, resources and statements before confirmation. You can also keep an interview as notes only and use other sources instead.

For example, an SME that relies on an email supplier need not invent an in-house support role. See the [four fictional interviews](evaluation/interview-app.md), including a payment exercise built from four selected summaries.

### Review AI requests

Opening **Review AI request** does not contact the model. Check the destination and model, read **Information** and inspect **Exact prompt** (application instruction and prompt). **Reply format** shows the requested structure when applicable. Check every request separately, including images, interpretations and reports. **Cancel** or press Escape to send nothing. Correct the source or choose a narrower scope where possible, then review again. Do not send material to an unsuitable destination. Only **Send to ChatGPT** or **Send to local Qwen** queues the reviewed request.

This is not automatic redaction. AI extraction includes **all source passages**, even behind rejected suggestions. Use manual review instead if any passage should stay local. Generating an exercise uses a different packet, including confirmed excerpts and planning notes. See [data flow and limits](evaluation/guided-ai-risk.md).

## 1. Check the organisation

**Try the example offline.** On a fresh setup with no other profile selected by the operator, review **Merlion Education Tampines**. The centre needs to manage student pick-up while ClassHub is unavailable. Check the plan, diagram and uncertainties before choosing **Confirm profile**, then **Prepare the ClassHub example** and **Open ClassHub example**. All five main updates and six possible follow-ups await review. This is a new draft, not a replay or a live AI request.

**Use a different organisation.** Choose **Start with your own sources**. This does not replace the example or send anything to a provider.

1. Sign in as the facilitator and open **Organisation sources**. Choose the aim and name the fictional organisation, or select an existing draft. A confirmed profile is read-only.
2. Choose the least information needed. **Incident response plan** takes the plan on its own. Under **Other documents**, add a network diagram for a dependency question, a business impact analysis for priorities, or a continuity or recovery plan for a specific fallback or restore decision. Skip irrelevant documents. Use the [optional interview](#optional-interview) to fill gaps after review. For a shorter route, **Guided answers** covers shared files supported by in-house IT. With no uploads, identify the service, system, support function and two other functions. Check the statements before **Accept answers**. **Written account** records other situations as reported, not as a plan.
3. Check **People and resources**. Set the type before accepting a named item: Centre Manager is a **Role**, ClassHub is a **System**. In **Source evidence**, search for a phrase, select the relevant paragraph in **Reading view**, then use **+** beside the item to link it. The quote count opens the attached words and page numbers. The same quote cannot be added twice. Use **Exact source text** to check the original extracted text. If **Source checks** appears, start there. Compare the suggested statement with the quoted words. For a repeated register entry, check the named system before using the longer row. A supplier contact alone does not establish a support duty. Reject a link you do not need, keep it as a proposal or cite a specific duty. Ask the SME only if the answer changes the exercise and the available sources cannot settle it.
4. **Optional plan details** do not hold up confirmation. To include one, choose the related person or resource and **Add for review**. This creates a pending proposal, not a fact. In **Statements**, check each decision alongside the statement. Open it to edit the quote or see more detail. Reject duplicates. A box on a diagram is not enough to establish access.
5. Keep source facts, proposed targets, exercise assumptions, unknowns and conflicting accounts distinct. For example, "The plan aims to restore the files in four hours" is a target. It does not prove that the backup has been tested or that recovery will take four hours. Accepting a proposed target does not turn it into a fact.
6. Save the review. In **Review**, check **Changes to plan statements** when shown. Compare **Suggested** and **Revised** with **Source passages**. Did a condition, decision maker or required check change? **Edit statement** corrects the wording. **Restore for review** returns the suggestion for a fresh decision. It does not undo a name change in **People and resources**. Renaming a role linked to a suggested plan duty requires a reason even if the wording is unchanged. Save corrections before selecting reasons. Confirmation records the reasons in the review, not in the source plan.
7. Read the remaining questions. Decide each outstanding item before confirming. If essential evidence is missing, narrow the exercise or keep it on hold rather than inventing an answer.

You can review without AI. For a written account, record who supplied it. The checks cover particular wording, not every omission or disagreement. Always compare the decisions that matter with the original plan when available.

**Exercise planning notes.** A general coordination exercise needs no recovery target. If the aim mentions recovery timing, priority or exclusions, check the relevant prompts in **Review**. A reviewed target for the service need not be entered again. Supply only the fictional detail needed for that decision, or choose **Unknown**, **Keep private** or **Detail omitted**. The last three choices save the selection without any typed answer for that question. Do not put withheld information in the aim, sources or other answers.

The facilitator sees the notes in **Prepare the exercise**. If using generation, the provider receives the aim and notes as planning context, not verified facts. Check the draft against the boundaries you agreed. The app recognises common English phrases, not every possible aim; review any missing or irrelevant questions before confirming. Choosing **Detail omitted** leaves the planning detail out, not the required exercise decision.

**To repeat ClassHub source intake yourself:** import the [network PDF](organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) under **Other documents > Network diagram** and [IRP v1.2](organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) as **Incident response plan**. Use only those two documents. PDF text must be selectable. Inspect the original drawing when reviewing a connection: text order does not identify endpoints.

<a id="step-3-ask-the-operator-to-select-the-confirmed-profile"></a>

**Operator handoff:** Confirming or viewing your organisation does not select it for an exercise. In **Organisation sources**, select the confirmed draft, then **Review > Export operator file**. Give the [operator](handover/operator-guide.md#select-a-custom-profile) the resulting `package-target.json` for this installation. It identifies the version without including the plan or answers. **Export confirmed profile** is different: it includes statements and source excerpts.

After the operator restarts the app, sign in and check **Prepare the exercise > Profile version and verification details**. The profile version, source review revision and confirmation entry can have different numbers. If you see Merlion instead of your organisation, or the references do not match, stop. Do not confirm the example to continue with your own sources.

## 2. Prepare the exercise

In **Briefing**, open **Who decides, who advises and who shares updates?** Compare the [CSA functions](research/cyber-trust-exercise-roles.md) with the responsibilities in the plan. A legal adviser need not be a fourth participant; a privacy lead is not automatically legal counsel. Distinguish requesting advice, approving a message and speaking for the company. For **B.21.3**, a name in a directory is not a successful contact check. For **B.21.4**, note separately who participated, what they could explain and where someone needed help. A role assignment is not attendance.

1. In **Prepare the exercise**, choose a scenario and check whether it fits this organisation. Scenarios marked "Wording not yet reviewed" cannot be used yet. Resolve missing information with the operator or leave it recorded as unknown. Do not change facts simply to pass a check.
2. Choose an existing editable draft, or use **Generate draft** to request a new one. Confirm that the organisation profile, source references and excerpts, aim and planning notes are suitable to send to ChatGPT. Generating a draft does not release it to participants. A locked package or completed exercise is not an editable draft.
3. Read **Scenario** and **Business impact**. In **Briefing**, choose **Plan being exercised** by title and version if a plan was provided. An IRP appears before continuity and recovery plans. Listing it first does not select or approve it. Otherwise this is response practice, not confirmation of what an unseen plan says. Check who represents each function. Put only common background in the shared briefing. Keep each specialist's information with that role. Save the briefing before reviewing the updates: changing it clears earlier acceptances and image attachments.
4. Read each of the five **Exercise updates** from the intended role's point of view. What changed? What decision is needed now? Check the message, sender, exercise time and recipients. Preview the saved role messages. Keep the expected answers and your evaluation notes private. Use [Writing for exercise teams](writing-for-exercise-teams.md) when a label needs a plain explanation.
5. An image is optional. Generate one only from a saved exercise message. Check its words, dates and intended recipients before attaching it. If it is wrong, use the text alone. Attaching an image makes that update due for review again.
6. Each of the three decision updates has two **follow-ups**. Read each condition alongside what the team would see. A and B are not scores: each message must remain true for the response that selects it. If a team's answer does not clearly fit, clarify it before closing the main update. You send only the chosen follow-up. In a new draft the five events have a fixed order, and a decision with attached follow-ups cannot be moved. You can review, correct or reject the proposed content; changing a decision update puts both follow-ups back to review. Make a follow-up require a response only if it asks for a genuinely new decision.
7. Save changes and accept each suitable update and follow-up. If it is wrong, reject or correct it and review it again. Once all five updates and six follow-ups are accepted and the required decisions are covered, select **Approve and lock package**. The approved briefings and updates become read-only. This creates a run but does not start play or send a message.

**Check the questions before locking.** For each action you intend to assess, select a matching question for at least one role and a matching criterion on that same update. The team answers together. A question on a later update or the other branch does not count. If the action is not needed, remove it and its criterion without dropping an exercise objective. The app checks the selections when you lock the package. Still read the actual wording: can the team answer from what it knows, or explain what it needs to find out?

In **Package approval**, a reconnection notice may flag a plan instruction given too late, given to a different role, or missing from the responsible person's discussion. Review that person's briefing and main updates up to and including the decision. A possible follow-up is not guaranteed. Share the relevant instruction or adjust the question. Consultation is not necessarily approval. The notice is advice, not a grade or an automatic edit.

## 3. Brief the team and send one update

1. Open **Exercises** and select the run created from the approved package. Check the assigned roles, assumptions and open questions. Give participants time to read their briefing in their own accounts. Use separate browser profiles or browsers on a shared laptop; extra tabs can share a login.
2. Explain the discussion-only boundary. Confirm everyone knows their role and that the briefing and open questions are understood. Select **Confirm briefing and start**. A missing role assignment or an unresolved decision to hold still blocks the start.
3. Check the recipients and preview their messages. Select **Approve update**, then **Send to selected inboxes**. These are separate actions. The next update is never sent just because time has passed.
4. If you pause play, participants can still read what was saved. Keep unsent drafts open; they can be lost on reload. When you resume, check and approve any unsent update again.
5. After you close a decision update, **Choose the follow-up** appears instead of the next update. Read when each option applies. If you reviewed the team's response with an interpretation, its recommendation is shown; you still decide. Write why you chose it, select **Choose follow-up**, then approve and send it like any update. You can change the choice until it is sent.

**Not assessed for these recipients** means an expected action lacks a question for this audience or a matching criterion. Change the audience only if the additional functions should see their messages, then approve again. Otherwise send to the intended people. The omitted actions stay out of the manual and AI assessment and appear separately in the record, not as missing answers. If nobody received the decision question, select the follow-up manually. If no actions can be assessed, record the discussion and continue without requesting an assessment.

## 4. Record the team's decision

Nominate one person to submit the team's shared response. Ask what the team would do next, why and what information it needs. In **Responses and outcomes**, the current update opens first with the response and review together. Expand a closed update to check an earlier decision.

Each response and facilitator review field holds up to 3,000 characters. The last 100 count down. If pasted text would exceed the limit, the app cancels the paste and leaves the existing draft alone. Keep the conditions, decision maker and unresolved issues when you shorten the note. Check the ending before saving.

Example: "Hold the customer review for now. We know the drawings will not open, but we do not know why. Ask IT to check who else is affected before we shut anything down." This records a proposed action, not a completed check.

- **Questions:** Answer during the discussion. To keep a question in the record, log the actual question and a source-supported answer before closing the update. If nobody knows, record that. A facilitator's private clarification does not send a message; tell the team the answer as well.
- **Optional AI review:** Check the AI helper's assessment against the latest reply, including the reason and questions. For a proposed hold, look for what stays restricted, who will review it and when. For example, “Keep dispatch paused. The shift lead will review at noon” covers that plan without authorising dispatch. A service target alone is not a review time. Accept, edit or reject the assessment, or record your own. The AI helper cannot close an update.
- **Recommended follow-up:** For current containment, minimum service and restart decisions, the short explanation identifies the relevant conditions. Expand it for the original quotes or open **When each follow-up applies** for both approved rules. A team can wait for approval, delegate a check or request a record it does not yet have. A missing checker can point to the other follow-up without implying that anyone used the wrong records. If the suggestion fits but another check is marked **Not covered** or **Unclear**, review that point separately. A suitable follow-up is not permission to act. **No recommendation** leaves the choice with you. Clarify only what would change the decision. Changing the option clears the previous supporting quotes; give your reason and cite the new evidence where available.
- **Restart decisions:** Check the named approver against the exercised plan and opening briefing. The AI sees only the current update and response, not the entire plan or earlier briefing. Permission for a test restore or reconnection is not permission to resume normal service. If the team and plan differ, clarify before deciding.
- **Manual assessment:** Select **Assess the response myself**. Each action starts at **Not yet assessed**, including when AI fails. Read the approved criteria, choose coverage for each action, cite the team's words and give your reason. A justified hold can be covered. If the team was never given a fair opportunity, clarify before closing or leave the assessment unsaved and record the design issue in the debrief. Do not mark silence as a failure of the SME. See the [worked examples](evaluation/classhub-assessment-2026-12-13.md#decision-review).
- **Facilitator review:** On an open decision update, expand **Follow-up conditions** and compare both options with the team's response. If both or neither fit, ask a neutral question about what the team decided and keep the update open. An interpretation that recommends neither is not an instruction to choose B. Record the decision, the reason and anything unresolved. If there was no response, say so; do not invent a reply. Save the review before closing the update.
- **Information-only follow-up:** The team reads it and does not answer. Note what the team said about it under **Acknowledge follow-up** and select **Acknowledge and close**. It is recorded as information delivered, not as an unanswered update.
- **Finish:** Repeat for all five updates and the three chosen follow-ups, then record why the discussion is complete. Completing a run does not mean the service was restored. A justified decision to keep it offline is a valid final outcome.

## 5. Debrief and review the report

Use the [tabletop evaluation guide](evaluation/tabletop-evaluation-guide.md) to agree criteria before play and gather feedback afterwards. Use the [AAR template](evaluation/aar-template.md) alongside the app draft to record the exercise limits, evidence, debrief, decisions and agreed follow-up. Neither is a score for the SME.

After completing the run, open **Exercise record**. Only the facilitator can access **Debrief**, **Records** and **After-action review**. Ask what helped the team decide and what was missing. In **Debrief**, record feedback separately from facilitator observations. Attribute feedback only to people who actually gave it.

Select **Save a copy of the exercise record**. Choose this fixed copy when preparing an after-action report (AAR). Later feedback or reviews do not change it. Select **Save a new copy** if those changes belong in the report.

In **After-action review**, select **Private worksheet** for the questions the team received, the criteria, final replies, saved judgements and the five parts of the report template. No AI or report draft is required. A selected report contributes its saved findings, not edits still on screen. A rejected report contributes the rejection, not its findings. Keep the text file with the facilitator and authorised reviewers, not in a shared participant folder.

In **After-action review**, open **New report draft**. **Write report yourself** always works without AI. For **Draft report with AI**, check the destination, permission and remaining attempts first.

- **Final responses** sends the objectives, five final team replies and the facilitator's closing review of each. The app keeps the original wording. New ChatGPT drafts distinguish a useful proposal from an unresolved choice or an explicit bypass. The latter two start under **Areas for improvement**. Older drafts and the local model do not make the bypass distinction. Check the whole answer before accepting a strength. In **Edit draft**, use the arrow beside a team decision to move it without retyping the evidence. Remove any action link to that decision before moving it to strengths.
- **Full exercise record** sends the wider record to ChatGPT, including any debrief and the reasons for choosing follow-ups. The model selects quotations, so check for missing conditions.

Use the full record or write the report yourself if a response is missing, a later update needed another answer, or the debrief changes the conclusion. A longer note can fit and still be misunderstood. Check the last sentence of the original, not just the suggested question.

Start with **What the team proposed** and **For follow-up**. **Final team replies cited** counts distinct closing replies quoted in findings, not earlier versions or acknowledgements. Select an update under **Not cited directly** to read the omitted reply.

Open **Team requests and open points by update**. A link shows where the draft addressed a recorded point, not that the team settled it. For a point without a link, check for an existing action before adding one. The checklist itself is not printed. A short draft can show another reply from the same objective beside a note. A new hosted draft can also cite one reply from a different objective beside a proposed follow-up. Check who asked for what, which decision it concerns and whether anyone answered. Use **Remove related reply** if the link is misleading; edit the proposal separately. This context does not change a score.

In a new full-record draft, expand **Decision context** for any closing statements not quoted in full as team decisions. These come from the saved record and are not ratings. Keeping them does not increase the direct citation count. In **Edit draft**, clear a **Keep** checkbox to leave that reply out of the context section, not the saved record. The brief can still show the latest retained action when it appears only as context. Check whether a later reply settled what was open at an earlier update. Expand **Supporting findings** for the exact words and source.

For a manual finding, choose its category, record and field. Select **Use full field** when available, or enter the exact words. At least one cited finding is needed to submit a review. If the team could not answer, a facilitator observation can explain why. A draft without enough evidence can still be rejected.

When the team changes its answer, **Use final wording** replaces an earlier excerpt with the final one. To show how the decision changed, cite the same field from both versions in that finding. Neither version proves that the team acted.

**Check before accepting** appears only for specific concerns. Compare the text with the original record. Restore a missing condition such as "Hold". A proposal should say "Check whether the Director approved reopening", not "The Director approved reopening". The check recognises some direct claims of action, approval or recovery, not every possible wording.

Choose the finding that supports the proposal. The app shows which words prompted a suggested link. Two unrelated findings can mention the same role. If the current link is right, select **Keep current link** and explain why in the review note. That selection does not approve the report. Leave the draft unreviewed or reject it if the evidence is insufficient.

Open **Does the response plan need to change?** to distinguish a problem in the plan from a missing exercise instruction. For **B.21.5**, keep the dated review, participants, decision and follow-up evidence with the organisation. A reasoned decision to retain the plan is possible. Neither a generated report nor accepting it completes the organisation's review process.

Agree improvement owners and due dates before assigning them. An assigned action is not a completed action. After saving the review, the facilitator can use **Print reviewed report** to print or save a PDF through the browser. This copy includes the review note, full cited fields and supporting record references. Keep it with authorised reviewers. Prepare a separate summary for wider circulation. There is no participant report download or completed-action tracker.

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
| The address will not open                  | Ask the operator for the correct instance. An address such as `127.0.0.1` works only on the computer running the app.                                                                                     |
| The wrong organisation or exercise appears | Stop. Check the instance, sign-in and selected version with the operator before making changes.                                                                                                                   |
| You cannot send or close an update         | Check the current approval, recipients, saved team response and facilitator review. Close the previous update before moving on.                                                                                   |
| Your change may not have been saved        | Use the offered retry for the same request. If you already reloaded, inspect the saved record before trying again. Do not submit a second answer or AI job just because the reply was lost.                       |
| An AI request fails or waits               | Tell the operator which task you requested. Do not queue duplicates. A failed package request does not give you a new exercise. You can still use an existing reviewed package and the available manual controls. |
| A colleague changed a shared answer        | Compare the latest saved version with your draft. Discuss the intended correction before saving.                                                                                                                  |

## Operator handoff and current limits

Check the address, chosen data, backup and access codes before inviting anyone. A fresh setup does not contain the saved demonstration. A restart ends sign-in sessions; interrupted active runs resume only after facilitator review. Do not share facilitator codes. Start only the AI helpers needed for authorised tasks and check for waiting requests. One connected helper does not show that the others are ready.

Use the technical reference for [setup](../README.md#setup), [confirmed profile selection](../README.md#create-an-exercise), [image generation](../README.md#story-image-generation) and [moving saved data](../README.md#moving-laptops). Main updates run in a fixed order; after each decision the facilitator chooses one of two reviewed follow-ups. A completed demonstration does not establish that an independent business can run it without help, meet a recovery target or qualify for certification.
