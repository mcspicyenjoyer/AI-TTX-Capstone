# TTX Platform capstone

## Scope
- Follow the user's latest explicit task, not the backlog. Form B governs assessment. Flag conflicts rather than silently changing requirements.
- Use `docs/cyber-trust.md` alongside Form B for exercises. Help SMEs work towards Promoter. Advocate is out of scope. The SME owns its self-assessment, including AI risk.
- Check Git status and the relevant code and tests. Read only the docs needed for the task: `docs/PROJECT.md` for scope, `docs/WORK.md` for progress, and architecture, decisions or quality notes as needed.
- Check `docs/form-b-alignment.md` before changing assessed scope. For inject counts, see ADR-048 in `docs/DECISIONS.md` (five main injects plus reviewed follow-ups).
- Keep branding neutral and tracks separate. Support the operational handoff without taking over that workstream or mixing exercises.

## Engineering
- Prefer the simplest usable solution for SMEs. Reuse existing contracts and keep application rules separate from UI, storage and provider code.
- For any text you write or change, including screens, messages, docs, figures and reports, follow `docs/writing-for-exercise-teams.md`. Use one word for each thing, from its word list. Lead with the business impact and decision, express uncertainty once and keep exact sources available.
- Make reversible local decisions without asking again. Explain significant trade-offs, especially for major dependencies or infrastructure.
- Preserve user work and Git history. Avoid unrelated changes.
- Get explicit authority before destructive migrations, weaker access or approval controls, publication, deployment or paid operations.

## Exercise integrity
- The facilitator controls release. Recheck the approved content revision, recipients and exercise state in the release transaction.
- Enforce access on the server. Participants see only material released to them, never facilitator notes.
- Validate application inputs at system boundaries. Never execute uploaded or generated exercise content.
- Preserve the activity record and manual continuation when AI is unavailable.
- Distinguish facts, assumptions and unknowns. Cite sources and separate proposed decisions from observed actions.
- For real SME information, including use with external AI, follow the SME's decision for the data and destination, subject to classification, governance, risk appetite, sector rules and applicable law. Never label real data as fictional.
- Keep credentials and sensitive records out of Git and logs.

## Checks and handover
- Match tests to the change and relevant failures. Keep ordinary tests independent of live AI. Consolidate duplication without weakening coverage.
- For user-facing changes, verify the affected workflow in the browser.
- Review the diff. Report checks, failures and limits honestly. A design is not proof of delivery.
- Update affected docs when behaviour or scope changes. Reserve WORK entries for meaningful milestones.
- When committing, stage only intended files and use a concise message. Push only when authorised and verify the remote.
