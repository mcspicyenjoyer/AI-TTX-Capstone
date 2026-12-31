# Writing for exercise teams

Use this guide for team updates, facilitator notes, screen labels, help text and after-action findings. Write for the person making the next decision. They may know their business well but have no IT training.

## Name the work before the technology

Start with what happened and who is affected. Add the system name only when it helps the reader locate the problem or make a choice. Keep one term for one meaning. On first use, spell out a term the reader will need again. If it appears only once, plain words usually suffice.

| Instead of                                 | Write                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------- |
| File service unavailability                | Staff cannot open the current drawings.                                           |
| Restoration validation remains outstanding | No one has confirmed that the backup can be restored.                             |
| RTO: 4h                                    | The plan aims to restore access within four hours.                                |
| Request a disposition                      | Ask the facilitator whether the team can continue or needs to clarify its answer. |

Use the same word for the same thing in documents, figures and screens:

| Use | Not |
| --- | --- |
| fictional | synthetic, except when quoting Form B or a data field name |
| a rehearsal with fictional data | a fictional rehearsal, because the test did take place |
| AI helper | worker, host worker |
| saved record | snapshot |
| sample or test data | fixture |
| update | inject or position, on screens and in guides |
| exercise | run, as a name for the exercise. "Run the exercise" is fine |
| participant | player |
| locked package | frozen package |

Form B and exercise standards say "inject". The project requirements and the capstone report may use it after defining it once as an exercise update.

Use real button names when giving instructions. Keep identifiers such as `TE-FS01` intact if the reader needs to match a device or record. Keep commands, source passages and quotations exact; explain unfamiliar terms beside them, not inside them. A wording pass must not rename saved fields or account names such as `player-it`, or rewrite AI prompts, saved exercises, Merlion or Teralqen source documents, or Form B quotations.

## Write for each role

- **Participant:** Start with a change the person would notice. Give the facts available to that role at that moment. Ask one main question. For example: "The booking system is down. Two customers are waiting at the desk. How will you check their appointments?" Do not supply the expected answer or a later finding.
- **Facilitator:** Put the decision, its owner and the evidence to listen for in the private notes. A request for a restore test is not a test result. Ask what the team meant if an answer is unclear.
- **Operator:** Name the action, the expected result and what to do if it fails. For example: "Check the organisation name before starting. If it is wrong, stop and select the reviewed version." Keep precise commands and security warnings where they are needed.
- **Report reader:** Say who reported, proposed, approved or checked each action. Quote the team's words when they matter. Cite the saved record. If nobody agreed to own a follow-up, leave the owner unassigned.

## Keep uncertainty visible

Use "The plan says..." for a written target, "For this exercise, assume..." for a scenario assumption, and "We do not know yet" for missing evidence. When sources disagree, give both accounts and say what remains unresolved. Do not turn "files will not open" into a confirmed ransomware incident, or a completed discussion into a successful recovery.

## Briefing senior management

Lead with the decision in business terms. State what people can and cannot do now, then the one uncertainty that affects the decision. Ask one question. Keep the source, exact original and technical detail available without making them the first thing everyone has to read.

**Example reading view for a ClassHub discussion, not a quotation or a new exercise record:**

> **Can we return to ClassHub?**
>
> Staff cannot open ClassHub. The team has proposed using paper records for attendance and collection. The plan aims to restore access within four hours, but we do not yet know whether the backup can be restored.
>
> What would you need to know before deciding whether to switch back?

Use this example only when those details have been released to that role. Do not turn a proposed workaround into one already in use, or add a countdown, approval or successful test without evidence.

| When the source says... | Put the distinction in the sentence |
| --- | --- |
| Fact about a target | "The plan aims to restore access within four hours." Not a promise. |
| Proposal | "The team suggested using paper records." Name the actual proposer. |
| Assumption | "For this exercise, assume the front desk is open." |
| Unknown | "We do not yet know whether the backup can be restored." Not "The backup failed." |
| Conflict | "The plan names the Director. The duty card names the Centre Manager. Who can clarify?" Only cite sources actually available to this role. |

Use a status once. A reviewer may need it as a filter; participants do not need a badge plus a prefix plus a sentence that all say the same thing. Keep uncertainty that changes the decision visible, even when the source details are collapsed. Do not relabel quoted messages or rewrite saved evidence.

In the after-action review, start with what the team decided and what remains open. For example, "The team proposed using the printed list but did not say who would check it was current." That is different from "The plan has no checker." Put proposed follow-up, agreed owner and date next. Keep record IDs and exact quotations in the supporting evidence.

## Check before release

Read the message as its intended recipient. Can they tell what changed, what they need to decide and what is still unknown? Preview the saved message for that role. Check that you did not change a quotation, move a private note into a shared message, or drop a qualification to make a sentence shorter.

Try it with a non-technical reader. Ask them to explain the business impact, the decision and the missing information in their own words. Record which terms required translation. A question about missing evidence is useful; a question about what a label means is a reason to rewrite it.

This guide draws on selected ideas from [ASD-STE100 Simplified Technical English, Issue 9](https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf): use consistent terms, short sentences and direct instructions. It is not a claim of compliance with the full standard or its controlled dictionary. Use staff feedback and task observation to check whether the wording works; a word count alone does not measure understanding.
