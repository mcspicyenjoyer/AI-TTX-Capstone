# TTX Platform: SME walkthrough

A tabletop exercise (TTX) is a discussion about an incident. The facilitator shares an update, the team decides what it would do and one person records why. A decision to wait for evidence can be as useful as a decision to act.

**Taking part?** Read [Participant instructions](#participant-instructions). **Leading the discussion?** Start below. For a managed installation see the [operator guide](handover/operator-guide.md). The [earlier demonstration](handover/demonstration.md) reveals what happened. Keep it separate until reviewers have recorded both their first decisions and their judgements with context.

## Five steps for the facilitator

Choose one person to lead the discussion. Only the facilitator installs the app. The three participants use their own browsers on the same private network. You do not need an operator. Use **fictional material only**. Nobody makes real calls, sends notices or changes a system.

On the facilitator's Windows computer, choose **Extract All** on `TTX-Platform-Windows.zip` and open **TTX Platform.exe**. **AI assistance with ChatGPT** is selected. Choose [**Local network**](#separate-laptops) for a meeting, check the detected connection and choose **Start on network**. Choose **This computer only** instead for private practice. Neither choice starts the discussion.

**Connect ChatGPT.** The app checks the facilitator's Codex installation and sign-in. If asked, choose **Sign in with ChatGPT**. Finish in your browser with an approved account. An open ChatGPT tab alone is not enough. If the browser does not open, sign in through Codex and choose **Check again**. If Codex is missing, follow **Windows setup guide** and choose **Check again**. The check sends no exercise material. Participants need neither Codex nor a ChatGPT account.

**Without AI.** Choose **Continue without AI** if a check fails, or clear **AI assistance with ChatGPT** before starting. Try the ClassHub example or prepare a suitable shared-files exercise. If you already have a locked package, you can lead the discussion and write the report yourself.

**Open the facilitator page.** On first use, choose **Show code** in private, save the code, tick **I have saved my code privately** and choose **Open exercise**. Enter that code under **Facilitator sign-in** in your browser. Keep the TTX Platform window open. **Open exercise** reopens your page without changing the participant address, restarting the app or sharing your code.

1. **Set up.** For an AI draft, start with [your own fictional exercise](#your-own-exercise). For an offline example choose **Try the ClassHub example**. Staff cannot open the student pick-up list. Check the organisation, the original sources and the unknowns. Choose **Confirm and use this version**.
2. **Review.** Check the objectives, role briefings and assumptions. Choose **Review updates**. Read each message as its intended recipient. Correct or reject anything unsuitable. Choose **Accept and next** for each suitable entry. There are five main updates and two possible follow-ups at each of three decisions. **Approve and lock package** fixes all 11 entries. Nothing has been sent.
3. **Brief team.** Choose **Brief the team** and **Create network passes**. Share the link from **Copy address** in the TTX Platform window. Give each participant only their pass. Check each role shows **Joined** and the team understands the briefing and unresolved points. Choose **Confirm briefing and start**.
4. **Discuss.** Check the messages and recipients. Select **Approve update**, then **Send to selected inboxes**. Everyone reads their own screen. One person records the team's agreed answer and reason. As facilitator, check the latest answer, resolve questions and explain the decision before choosing **Record review and close**. For a decision, compare both follow-ups, record your reason and choose one. Approve and send it separately. If it asks for a reply, review that answer too. For an information-only follow-up, record what the team noted and choose **Acknowledge and close**. After all eight deliveries, give the reason to finish and choose **Complete exercise**.
5. **Report.** Record feedback, your own observations and what the discussion could not test. Choose **Record debrief**, then **Save record and open report**. [Review an AI draft](#ai-assisted-preparation) or select **Write report yourself**. Check the evidence for each finding, record proposed improvements and give a reason for your decision. Choose **Submit facilitator review** only when satisfied. Use **Print reviewed report** for the reviewed version or **Private worksheet** for the supporting record. Choose **Finish**. Reopen the report under **Debriefs and reports**.

If the team did not answer, use the separate review and closure controls. Record what you observed, not a reply on the team's behalf. A proposed action remains a proposal until the organisation agrees to it.

**Returning later:** save before closing. Reopen under the same Windows account. AI is selected again. Choose where to open the exercise and sign in with your saved code. **Continue an exercise** reopens saved work, **Saved organisations** reopens source reviews, and **Debriefs and reports** shows completed discussions. A restart ends access and pauses an active exercise. Share the current participant address for separate laptops. Create new passes, recheck recipients and approve unsent updates again.

**Changing AI while the app is open:** save first. **Use ChatGPT** and **Turn off AI** restart the app and sign everyone out. A direct HTTP address stays the same. To reconnect over HTTPS, choose **Local network** and select the certificate again. Close old tabs and issue fresh passes.

**Updating the app:** new exercises do not need new software. For an approved update, close the app and protect a full backup before opening the new version. Use the whole ZIP in a new folder, not just the EXE. See [updating an installation](handover/operator-guide.md#updating-an-installation).

**Practice on one computer:** with networking off, use **Create participant passes** instead in step 3. Keep each pass private. Use **Hand over** to sign out between roles, then **Facilitator sign-in** to return. Decline password saving and autofill. These passes work only in the browser that created them. They end after eight hours, on replacement, when you end access, when the exercise ends or when the app stops. **Replace participant passes** replaces the whole set. Anyone with access to the Windows account or its files could read the local records and codes.

### Separate laptops

The facilitator and the three participants can each sign in once. Only the facilitator needs TTX Platform. Use the same private network and a separate browser on each laptop. Ordinary tabs share a sign-in. Do not project the facilitator's screen or leave a laptop unlocked.

**No certificate needed:** use the address shown on the facilitator's computer. This direct connection uses HTTP. It does not encrypt passes, messages or replies. Use fictional material on a trusted private network only. Some guest networks keep devices apart. The app does not change network rules or install certificates.

1. Choose **Local network** on first use or in the TTX Platform window. Save any work first. Changing the network or AI setting restarts the app and signs everyone out.
2. The app finds active network adapters and fills in **Participant address**. Check **Network adapter** shows the Wi-Fi or wired connection everyone is using. Pick it from the list if needed. Leave **Use HTTPS** off and keep port **8080** unless it is already in use. Choose **Start on network**, or **Restart on network** if the app is already serving an exercise.
3. Sign in as facilitator in the latest tab. Prepare and lock the package, choose **Brief the team**, then **Create network passes**. Choose **Copy address** in the TTX Platform window. Share that link, for example `http://192.168.1.20:8080/`. Participants open it in their browsers. Do not share your facilitator address or code.
4. Show each participant only their own eight-digit pass. They enter it on their laptop within 15 minutes. Check **Joined** beside each role with the person present. If someone else has used a pass, replace it immediately and check what was visible before continuing. **Hide all passes** hides the codes, not access. **Replace pass** ends access for that role only. Unsaved work can be lost.
5. Check everyone understands their role, then choose **Confirm briefing and start**. Everyone stays signed in. One person records each agreed reply. The team sees the reply and the author's role. Their own messages stay separate. Explain what you intend to share with the AI helper before requesting an assessment.
6. Completing the exercise, restarting or reaching eight hours ends access. To end it earlier, open **Briefing and roles** and choose **End network access**. To stop the network service, save first, then choose **This computer only** in the launcher or close it. **This computer only** does not turn off ChatGPT.

**Optional encrypted connection:** tick **Use HTTPS** in step 2. The suggested port changes to **8443**. Choose a file containing the server certificate and its private key (`.pfx` or `.p12`, up to 1 MB) on the host's internal drive. Leave **Name on certificate** blank if it covers the selected IP address. Otherwise enter its full network name, which must point to that address. Enter the password if needed. Keep the file and password private. All laptops must trust the certificate. The app checks it on the host only. A failed check stops setup rather than switching to HTTP. Do not skip a certificate warning.

**Lost the connection?** Keep the original tab open and choose **Try again** after reconnecting. Check the last submitted reply before retyping anything. After a restart the facilitator must check the exercise and issue fresh passes. A participant who signs out needs a replacement pass. A pass is not proof of someone's identity.

### Your own exercise

Choose **Prepare a new exercise**. Name the fictional organisation and choose the decision to practise.

- **Without a file:** choose **Five questions about shared files**. Name the service, the shared file system, the in-house IT role and two other roles. Check the statements before choosing **Accept answers**. This is reported practice, not a review of a written plan.
- **With a plan:** import a fictional incident response plan. Add a diagram or another relevant document under **Other documents**. Check the passages against the originals. Review people, resources and statements, or use the shared-files questions to add a separate account of practice. Importing text does not establish that a plan gives someone authority.

**Check suggestions in Review.** After **Suggest items with AI**, the guided exercise opens **Review** when the suggestions arrive. Nothing is kept automatically.

1. Check the names. Choose a link such as **Response plan, page 4** to see the highlighted wording. **Close source** takes you back to the same item. Use the pencil to correct an item or **Leave out** to remove it from consideration. **Keep these 6 services**, for example, keeps only those six names. It says nothing about who supports them.
2. Check the statements. A group of service dependencies shows the exact words linking each service to its system. Check responsibilities, permission, recovery targets, uncertain statements and conflicting accounts separately. If two targets disagree, compare the passages. Correct or leave out a wrong entry, or record the conflict in **Statements**. Do not guess.
3. To pause, choose **Save progress**, give a reason and choose **Save review**. Open the draft under **Saved organisations** to continue. **Undo last decision** reverses the last choice before saving. To revisit an earlier choice, open its section and choose **Review again**. A change to a kept name also reopens its linked statements.
4. Check the **Organisation summary**, especially **Assumptions and open questions** and anything **Left out**. Give a reason and choose **Save review**. Saving does not confirm the profile.

**Checking an answer against a document:** before confirmation, open **Statements** and select the statement. In **Source evidence**, choose the document and search for the relevant words. Use **Add selected evidence** and check the quote. Adding or removing a quote does not rewrite the explanation. Participants may see the explanation in a briefing or update. Leave private notes out. Say what the team reported and what the document actually supports. Moving between a proposal, a fact and an assumption keeps the value or link but asks for a new decision. **Unknown** and **Conflict** clear the unsupported value. Check the decision, give your reason, choose **Save review** and return to **Review**.

**Complete the exercise details.** Once you have checked all the suggestions, **Save review** opens **Review**. If no scenario fits yet, the app asks for missing details before you confirm. For example, a plan might name the IT team without saying who supports the office server. If your team supports it, select or enter the role, check the statement and choose **Accept answers**. This records what you reported separately from the plan.

If the question does not fit, open **What is missing for each scenario?** and choose **Review statements** to check the evidence. Do not invent a role or a supplier. You can reopen the draft from **Saved organisations**. If a suitable scenario needs AI, reopen the draft with AI on. Check any changes to the plan statements and the planning notes. Use **Unknown** rather than guessing.

- **With AI:** follow [AI-assisted preparation](#ai-assisted-preparation) before confirming the version.
- **Without AI:** choose **Confirm and use this version** and select **Shared files unavailable, without AI** if offered. Match the service and three different roles, then **Prepare offline draft**. If shared files and internal support do not fit, do not invent them. Use the example or check whether another scenario fits with an approved AI helper.

**For either draft:** if **Choose a plan** appears, select it, verify the title and version and choose **Save briefing**. Check which instructions each role will receive. Continue from step 2, **Review**.

For a confirmed organisation, **Use this version for the exercise** selects the reviewed version. If you have unfinished drafts for that version, choose one by date and review progress or choose **Start another draft**. To return to an unfinished example after changing organisations, choose **Try the ClassHub example** and check the profile again. Changing the selection does not change earlier locked packages or reports. If the version has changed, go back to the start and check it again.

### AI-assisted preparation

Check the destination and contents of [each request](#review-ai-requests) before choosing **Send to ChatGPT**. Tell participants what you intend to share.

1. **Sources.** After importing fictional documents, choose **Suggest items with AI** before confirming a version. This can send text from all sources. [Review the names and statements](#your-own-exercise) against the originals. Correct the link, leave the point unknown or leave it out if unsupported.
2. **Draft.** Choose **Confirm and use this version**. **Draft with AI** is selected when both methods are available. Select a suitable scenario and choose **Review AI request**. Once the draft is ready, check the plan and briefing as above. Continue from step 2, **Review**. A suggestion does not approve a message.
3. **Discussion.** **Ask AI to assess the response** can include earlier replies as well as the current one. Check what the team agreed before choosing a follow-up.
4. **Report.** After saving the record, check the scope of **Draft report with AI**. **Final responses** includes the five final replies and facilitator reviews. **Full exercise record** also includes earlier replies and any debrief. Check the findings against the record before submitting your review.

If AI is unavailable after locking, continue with the same exercise, record your own reasons and write the findings yourself. If no suitable package is ready, stop or start a separate offline example. Do not present the example as an assessment of your plan.

The rest of this guide covers the review decisions in more detail and the original workspace. Its separate account, file and AI setup instructions apply to managed installations, not the Windows example.

## Before you begin

**Use only fictional material.** Keep real network diagrams, incident plans, personal details and access codes out of the exercise. Even after redaction, a plan can reveal who can restore a service or which systems it depends on. The app reads files locally, but asking ChatGPT for suggestions can send text from every source in the draft, including written answers.

Choose one scenario per exercise: suspected ransomware, a fake payment request, or unusual supplier access and a claim about copied data. Each needs a suitable confirmed profile. There are five main updates and three participant roles. There is no industry picker or playable operational exercise.

Before choosing a scenario, ask **"What do you want the team to achieve in this exercise?"** Select a goal from the list. The starting choice is **Practise the incident response plan**. Choose **Other** only to write your own goal, for example, "Agree who can reopen bookings and what they need to check." This aim guides planning, not scoring. Ask about a Cyber Trust tier only if it matters to the SME. There is no requirement to declare one. See the [tier and evidence guide](research/cyber-trust-exercise-roles.md#choosing-an-exercise-goal-before-play).

For a Cyber Trust exercise, use the [clause and Excel map](cyber-trust.md#incident-response) to pick the decision to observe. Keep the [facilitator evidence sheet](evaluation/merlion-review-worksheet.md#cyber-trust-evidence) outside the app. Do not upload the assessment workbook or turn a team response into a Yes answer.

The **facilitator** checks the material, controls each release and reviews decisions. **Participants** represent their assigned functions: in ClassHub these are leadership, service operations and internal IT. The earlier SME01 example uses engineering operations instead of service operations. An operator is optional for a managed installation.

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
6. Save the review. In **Review**, check **Changes to plan statements** when shown. Compare **Suggested** and **Revised** with **Source quotes**. Did a condition, decision maker or required check change? **Edit statement** corrects the wording. **Restore for review** returns the suggestion for a fresh decision. It does not undo a name change in **People and resources**. Renaming a role linked to a suggested plan duty requires a reason even if the wording is unchanged. Save corrections before selecting reasons. Confirmation records the reasons in the review, not in the source plan.
7. Read the remaining questions. Decide each outstanding item before confirming. If essential evidence is missing, narrow the exercise or keep it on hold rather than inventing an answer.

You can review without AI. For a written account, record who supplied it. The checks cover particular wording, not every omission or disagreement. Always compare the decisions that matter with the original plan when available.

**Exercise planning notes.** A general coordination exercise needs no recovery target. If the aim mentions recovery timing, priority or exclusions, check the relevant prompts in **Review**. A reviewed target for the service need not be entered again. Supply only the fictional detail needed for that decision, or choose **Unknown**, **Keep private** or **Detail omitted**. The last three choices save the selection without any typed answer for that question. Do not put withheld information in the aim, sources or other answers.

The facilitator sees the notes in **Prepare the exercise**. If using generation, the provider receives the aim and notes as planning context, not verified facts. Check the draft against the boundaries you agreed. The app recognises common English phrases, not every possible aim; review any missing or irrelevant questions before confirming. Choosing **Detail omitted** leaves the planning detail out, not the required exercise decision.

**To repeat ClassHub source intake yourself:** import the [network PDF](organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) under **Other documents > Network diagram** and [IRP v1.2](organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf) as **Incident response plan**. Use only those two documents. PDF text must be selectable. Inspect the original drawing when reviewing a connection: text order does not identify endpoints.

<a id="step-3-ask-the-operator-to-select-the-confirmed-profile"></a>

**Select the reviewed version:** in **Organisation sources**, select the confirmed draft and choose **Review > Open in the guided exercise**. Check the version and choose **Use this version for the exercise**. Viewing or downloading a profile alone does not select it. If you see a different organisation, stop and check the saved review.

Only an installation with a [fixed profile](handover/operator-guide.md#select-a-custom-profile) needs **Export operator file**. It identifies the version without including the plan or answers. **Export confirmed profile** includes statements and source excerpts. Keep both files private.

## 2. Prepare the exercise

In **Briefing**, open **Who decides, who advises and who shares updates?** Compare the [CSA functions](research/cyber-trust-exercise-roles.md) with the responsibilities in the plan. A legal adviser need not be a fourth participant; a privacy lead is not automatically legal counsel. Distinguish requesting advice, approving a message and speaking for the company. For **B.21.3**, a name in a directory is not a successful contact check. For **B.21.4**, note separately who participated, what they could explain and where someone needed help. A role assignment is not attendance.

1. In **Prepare the exercise**, choose a scenario and check whether it fits this organisation. Scenarios marked "Wording not yet reviewed" cannot be used yet. Resolve missing information with the plan owner or leave it recorded as unknown. Do not change facts simply to pass a check.
2. Choose an existing editable draft, or use **Generate draft** to request a new one. Confirm that the organisation profile, source references and excerpts, aim and planning notes are suitable to send to ChatGPT. Generating a draft does not release it to participants. A locked package or completed exercise is not an editable draft.
3. Read **Scenario** and **Business impact**. In **Briefing**, choose **Plan being exercised** by title and version if a plan was provided. An IRP appears before continuity and recovery plans. Listing it first does not select or approve it. Otherwise this is response practice, not confirmation of what an unseen plan says. Check who represents each function. Put only common background in the shared briefing. Keep each specialist's information with that role. Save the briefing before reviewing the updates: changing it clears earlier acceptances and image attachments.
4. Read each of the five **Exercise updates** from the intended role's point of view. What changed? What decision is needed now? Check the message, sender, exercise time and recipients. Preview the saved role messages. Keep the expected answers and your evaluation notes private. Use [Writing for exercise teams](writing-for-exercise-teams.md) when a label needs a plain explanation.
5. An image is optional. Generate one only from a saved exercise message. Check its words, dates and intended recipients before attaching it. If it is wrong, use the text alone. Attaching an image makes that update due for review again.
6. Each of the three decision updates has two **follow-ups**. Read each condition alongside what the team would see. A and B are not scores: each message must remain true for the response that selects it. If a team's answer does not clearly fit, clarify it before closing the main update. You send only the chosen follow-up. In a new draft the five events have a fixed order, and a decision with attached follow-ups cannot be moved. You can review, correct or reject the proposed content; changing a decision update puts both follow-ups back to review. Make a follow-up require a response only if it asks for a genuinely new decision.
7. Save changes and accept each suitable update and follow-up. If it is wrong, reject or correct it and review it again. Once all five updates and six follow-ups are accepted and the required decisions are covered, select **Approve and lock package**. The approved briefings and updates become read-only. This creates an exercise but does not start play or send a message.

**Check the questions before locking.** For each action you intend to assess, select a matching question for at least one role and a matching criterion on that same update. The team answers together. A question on a later update or the other branch does not count. If the action is not needed, remove it and its criterion without dropping an exercise objective. The app checks the selections when you lock the package. Still read the actual wording: can the team answer from what it knows, or explain what it needs to find out?

In **Package approval**, a reconnection notice may flag a plan instruction given too late, given to a different role, or missing from the responsible person's discussion. Review that person's briefing and main updates up to and including the decision. A possible follow-up is not guaranteed. Share the relevant instruction or adjust the question. Consultation is not necessarily approval. The notice is advice, not a grade or an automatic edit.

## 3. Brief the team and send one update

1. Open **Exercises** and select the exercise created from the approved package. Check the assigned roles, assumptions and open questions. Give participants time to read their briefing in their own accounts. Use separate browser profiles or browsers on a shared laptop; extra tabs can share a login.
2. Explain the discussion-only boundary. Confirm everyone knows their role and that the briefing and open questions are understood. Select **Confirm briefing and start**. A missing role assignment or an unresolved decision to hold still blocks the start.
3. Check the recipients and preview their messages. Select **Approve update**, then **Send to selected inboxes**. These are separate actions. The next update is never sent just because time has passed.
4. If you pause play, participants can still read what was saved. Keep unsent drafts open; they can be lost on reload. When you resume, check and approve any unsent update again.
5. After you close a decision update, **Choose the follow-up** appears instead of the next update. Read when each option applies. If you reviewed the team's response with an interpretation, its recommendation is shown; you still decide. Write why you chose it, select **Choose follow-up**, then approve and send it like any update. You can change the choice until it is sent.

**Not assessed for these recipients** means an expected action lacks a question for this audience or a matching criterion. Change the audience only if the additional functions should see their messages, then approve again. Otherwise send to the intended people. The omitted actions stay out of the manual and AI assessment and appear separately in the record, not as missing answers. If nobody received the decision question, select the follow-up manually. If no actions can be assessed, record the discussion and continue without requesting an assessment.

## 4. Record the team's decision

Nominate one person to submit the team's shared response. Ask what the team would do next, why and what information it needs. In **Responses and outcomes**, the current update opens first with the response and review together. Expand a closed update to check an earlier decision.

Before closing the update, separate what the team proposed from what it still needs to check. For example, record **"IT proposed an isolated restore test"** as the decision and **"We do not yet know how long the test would take"** under **What is still unresolved?** Leave the second field blank if nothing is open and the team has replied. A question from the team is not automatically a weakness.

Each response and facilitator review field holds up to 3,000 characters. The last 100 count down. If pasted text would exceed the limit, the app cancels the paste and leaves the existing draft alone. Keep the conditions, decision maker and unresolved issues when you shorten the note. Check the ending before saving.

Example: "Hold the customer review for now. We know the drawings will not open, but we do not know why. Ask IT to check who else is affected before we shut anything down." This records a proposed action, not a completed check.

- **Questions:** Answer during the discussion. To keep a question in the record, log the actual question and a source-supported answer before closing the update. If nobody knows, record that. A facilitator's private clarification does not send a message; tell the team the answer as well.
- **Optional AI review:** Check the AI helper's assessment against the latest reply, including the reason and questions. For a proposed hold, look for what stays restricted, who will review it and when. For example, “Keep dispatch paused. The shift lead will review at noon” covers that plan without authorising dispatch. A service target alone is not a review time. Accept, edit or reject the assessment, or record your own. The AI helper cannot close an update.
- **Recommended follow-up:** For current containment, minimum service and restart decisions, the short explanation identifies the relevant conditions. Expand it for the original quotes or open **When each follow-up applies** for both approved rules. A team can wait for approval, delegate a check or request a record it does not yet have. A missing checker can point to the other follow-up without implying that anyone used the wrong records. If the suggestion fits but another check is marked **Not covered** or **Unclear**, review that point separately. A suitable follow-up is not permission to act. **No recommendation** leaves the choice with you. Clarify only what would change the decision. Changing the option clears the previous supporting quotes; give your reason and cite the new evidence where available.
- **An unexpected reply:** choose **Ask AI to assess the response** and check the preview. It includes the earlier replies that closed relevant discussions for this team, not just the latest answer. Cancel and use the manual assessment if you should not share them. An earlier quote can explain "the same register" but cannot prove a check took place.
- **Clarifying a decision:** read the private suggestion before asking anything aloud. A different method can achieve the same aim. If the team disagrees, gives an unrelated answer or makes a choice outside both follow-ups, leave the update open. **Record a clarification** selects **Ask for more information**. It does not send the question, save a decision or change the package. Record what you asked and have the team revise its reply. Check the new answer before closing.
- **Restart decisions:** Check the named approver against the exercised plan and opening briefing. The AI helper does not see the entire plan or earlier briefing when assessing a response. Permission for a test restore or reconnection is not permission to resume normal service. If the team and plan differ, clarify before deciding.
- **Manual assessment:** Select **Assess the response myself**. Each action starts at **Not yet assessed**, including when AI fails. Read the approved criteria, choose coverage for each action, cite the team's words and give your reason. A justified hold can be covered. If the team was never given a fair opportunity, clarify before closing or leave the assessment unsaved and record the design issue in the debrief. Do not mark silence as a failure of the SME. See the [worked examples](evaluation/classhub-assessment-2026-12-13.md#decision-review).
- **Facilitator review:** On an open decision update, expand **Follow-up conditions** and compare both options with the team's response. If both or neither fit, ask a neutral question about what the team decided and keep the update open. An interpretation that recommends neither is not an instruction to choose B. Record the decision, the reason and anything unresolved. If there was no response, say so; do not invent a reply. Save the review before closing the update.
- **Information-only follow-up:** The team reads it and does not answer. Note what the team said about it under **Acknowledge follow-up** and select **Acknowledge and close**. It is recorded as information delivered, not as an unanswered update.
- **Finish:** Repeat for all five updates and the three chosen follow-ups, then record why the discussion is complete. Completing an exercise does not mean the service was restored. A justified decision to keep it offline is a valid final outcome.

## 5. Debrief and review the report

Use the [tabletop evaluation guide](evaluation/tabletop-evaluation-guide.md) to agree criteria before play and gather feedback afterwards. Use the [AAR template](evaluation/aar-template.md) alongside the app draft to record the exercise limits, evidence, debrief, decisions and agreed follow-up. Neither is a score for the SME.

Check that the report describes the team's final decision, not a suggestion it rejected. A paper process that preserves the required checks is not a weakness just because it is different. Skipping a required check is a separate concern. A reply may be kept for context without a rating. Check any proposed improvements against the actual words and the plan before you accept them.

After completing the exercise, open **Exercise record**. Only the facilitator can access **Debrief**, **Records** and **After-action review**. Ask what helped the team decide and what was missing. In **Debrief**, record feedback separately from facilitator observations. Attribute feedback only to people who actually gave it.

Select **Save a copy of the exercise record**. Choose this fixed copy when preparing an after-action report (AAR). Later feedback or reviews do not change it. Select **Save a new copy** if those changes belong in the report.

In **After-action review**, select **Private worksheet** for the questions the team received, the criteria, final replies, saved judgements and the five parts of the report template. No AI or report draft is required. A selected report contributes its saved findings, not edits still on screen. A rejected report contributes the rejection, not its findings. Keep the text file with the facilitator and authorised reviewers, not in a shared participant folder.

In **After-action review**, open **New report draft**. **Write report yourself** always works without AI. For **Draft report with AI**, check the destination, permission and remaining attempts first. If there is more than one draft, **Report draft** shows which evidence each used and whether you reviewed it.

- **Final responses** sends the objectives, five final team replies and the facilitator's closing review of each. The app keeps the original wording. A different method can be a strength. In a new ChatGPT draft, an explicit decision to skip a safeguard can be an area for improvement. A reply that does not answer the question can stay separate without a rating. Older drafts and the local model use different checks. Read the whole answer. In **Edit draft**, use the arrow beside a team decision to move it without retyping the evidence. Remove any action link to that decision before moving it to strengths.
- **Full exercise record** sends the wider record to ChatGPT, including earlier replies, any debrief and the reasons for choosing follow-ups. New drafts use only the closing version of each team reply in findings. Check for missing conditions.

**No follow-up questions in the shorter draft?** It uses only the points recorded under **What is still unresolved?** to suggest questions. Check the team's requests and your notes even if all five replies appear under strengths. Edit the draft or write the report yourself. Do not send more information to get a longer list of actions.

Use the full record or write the report yourself if a response is missing, a later update needed another answer, or the debrief changes the conclusion. A longer note can fit and still be misunderstood. Check the last sentence of the original, not just the suggested question.

Start with **What the team proposed** and **For follow-up**. **Final team replies cited** counts distinct closing replies quoted in findings, not earlier versions or acknowledgements. Select an update under **Not cited directly** to read the omitted reply.

Open **Team requests and open points by update**. A link shows where the draft addressed a recorded point, not that the team settled it. For a point without a link, check for an existing action before adding one. The checklist itself is not printed. A short draft can show another reply from the same objective beside a note. A new hosted draft can also cite one reply from a different objective beside a proposed follow-up. Check who asked for what, which decision it concerns and whether anyone answered. Use **Remove related reply** if the link is misleading; edit the proposal separately. This context does not change a score.

In a new full-record draft, expand **Decision context** for any closing statements not quoted in full as team decisions. These come from the saved record and are not ratings. Keeping them does not increase the direct citation count. In **Edit draft**, clear a **Keep** checkbox to leave that reply out of the context section, not the saved record. The brief can still show the latest retained action when it appears only as context. Check whether a later reply settled what was open at an earlier update. Expand **Supporting findings** for the exact words and source.

For a manual finding, choose its category, record and field. Select **Use full field** when available, or enter the exact words. At least one cited finding is needed to submit a review. If the team could not answer, a facilitator observation can explain why. A draft without enough evidence can still be rejected.

If the team changed course between updates, compare the closing replies for those two updates. In both new ChatGPT drafts, you can cite only the closing version of each team reply. Earlier versions stay in the exercise record. If an older draft cites a discarded answer to the same update, **Use final wording** replaces it with the closing answer. Neither version proves that the team acted.

**Check before accepting** appears only for specific concerns. Compare the text with the original record. Restore a missing condition such as "Hold". A proposal should say "Check whether the Director approved reopening", not "The Director approved reopening". If a question assumes that permission to restore also covers reopening, edit it to ask who decides each step. The checks can miss a mistake or flag a genuine question.

Keep each proposed review time with the decision it belongs to. For instance, a team may plan to reconsider normal use in 30 minutes without setting a time to lift a network restriction. Check the two decisions separately. Do not say that a planned review took place unless there is evidence. Correct the question or its evidence link, or reject the draft.

Choose the finding that supports the proposal. The app shows which words prompted a suggested link. Two unrelated findings can mention the same role. If the current link is right, select **Keep current link** and explain why in the review note. That selection does not approve the report. Leave the draft unreviewed or reject it if the evidence is insufficient.

Open **Does the response plan need to change?** to distinguish a problem in the plan from a missing exercise instruction. For **B.21.5**, keep the dated review, participants, decision and follow-up evidence with the organisation. A reasoned decision to retain the plan is possible. Neither a generated report nor accepting it completes the organisation's review process.

Agree improvement owners and due dates before assigning them. An assigned action is not a completed action. After saving the review, the facilitator can use **Print reviewed report** to print or save a PDF through the browser. This copy includes the review note, full cited fields and supporting record references. Keep it with authorised reviewers. Prepare a separate summary for wider circulation. There is no participant report download or completed-action tracker.

## Participant instructions

1. On your laptop, open the **Participant address** exactly as shown, including `http://` or `https://` and the port. HTTP is not encrypted. Only use fictional material. Stop on a certificate warning. Enter your own eight-digit pass, choose **Sign in** and check the role. Read your role briefing. On a managed installation with named accounts, use your own access code and the exercise named by the facilitator.
2. Open the numbered update when the facilitator sends it. Other roles may receive different messages. Do not run a command or contact a real supplier. For an information-only follow-up, read and discuss the message; there is nothing to submit.
3. Look for **Discuss** and read the message before answering. What would we do now? Why? What do we still need to know? If you recommend waiting, say what evidence would change the decision.
4. Choose one person to record the agreed answer under **Team response**. The team sees the reply and the author's role. The facilitator may share current and earlier replies with ChatGPT for review. Keep real names and private details out. On a narrow screen, use **Jump to response**. Submit it and check the saved response. To change it, agree a correction and edit the existing response. If the exercise changed while you were typing and the update is still open, compare your draft with the latest reply. **Use latest version** keeps your draft. Check it, then submit again. It is not sent automatically.
5. Ask the facilitator about missing information. The form does not contact anyone. If play pauses, do not reload a page that holds unsaved work. On the shared computer, save any agreed response and choose **Hand over** before the next person signs in.
6. After the last update, say which decision was hardest and what would have helped. Ask the facilitator for the reviewed findings. Private notes and the report are not participant screens.

Open **Original update** to check the exact message your role received and when it was sent. The time beside the update title is part of the scenario, measured from the first report. It is not the time spent discussing the exercise.

## When something does not work

| What you see                               | What to do                                                                                                                                                                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The address will not open                  | On the host choose **Open exercise**. On a participant laptop check the full **Participant address**, not `127.0.0.1`. Check both laptops are on the same private network and can reach each other on that port. |
| The wrong organisation or exercise appears | Stop. Check the sign-in, organisation and selected version. Return to **Saved organisations** if you need a different version. |
| You cannot send or close an update         | Check the current approval, recipients, saved team response and facilitator review. Close the previous update before moving on.                                                                                   |
| Your change may not have been saved        | Use the offered retry for the same request. If you already reloaded, inspect the saved record before trying again. Do not submit a second answer or AI job just because the reply was lost.                       |
| An AI request fails or waits               | Check the request status. Do not queue duplicates. A failed request does not give you a new exercise. Use a reviewed package, the offline draft or the manual controls. |
| A colleague changed a shared answer        | Compare the latest saved version with your draft. Discuss the intended correction before saving.                                                                                                                  |

## Operator handoff and current limits

Check the address, chosen data, backup and access codes before inviting anyone. A fresh setup does not contain the saved demonstration. A restart ends sign-in sessions; interrupted active exercises resume only after facilitator review. Do not share facilitator codes. Start only the AI helpers needed for authorised tasks and check for waiting requests. One connected helper does not show that the others are ready.

Use the technical reference for [setup](../README.md#setup), [confirmed profile selection](../README.md#create-an-exercise), [image generation](../README.md#story-image-generation) and [moving saved data](../README.md#moving-laptops). Main updates run in a fixed order; after each decision the facilitator chooses one of two reviewed follow-ups. A completed demonstration does not establish that an independent business can run it without help, meet a recovery target or qualify for certification.
