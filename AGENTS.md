# Repository instructions

This is the SME-focused AI-assisted TTX Platform capstone, a discussion exercise application with separate technical and operational tracks. Use track-neutral product branding; reserve "technical" for the user's exercise workstream, its content and responsibilities. The current implementation scope is recorded in PROJECT and WORK.

## Read before work
- Read `docs/PROJECT.md` and `docs/WORK.md` first.
- Treat the supplied Form B as assessment authority, with the user's explicit exceptions and ownership clarification recorded in PROJECT; consult `docs/form-b-alignment.md` before changing assessed scope.
- Consult `docs/architecture.md`, `docs/QUALITY.md` and relevant entries in `docs/DECISIONS.md`.
- Inspect implementation, tests and Git status. Preserve unrelated files and user changes.
- Requirements belong in PROJECT, design in architecture, choices in DECISIONS and execution status in WORK. Link rather than duplicate.
- Report material contradictions; prior chats and proposed designs do not silently become approved requirements.
- Form B is the authoritative delivery scope. Keep the user-authorised five main injects. Under ADR-048 Form B's 10-15 entries are met by adding reviewed branch follow-ups to the package, which the user reports their supervisor accepted on 30 November 2026; do not build ten main positions unless PROJECT records a reversal. Defer additional features until Form B is implemented and verified. PROJECT records the mapping and source limitations, not a replacement brief.
- Build the bounded operational development skeleton alongside the baseline so the other worker can develop independently. This explicit exception does not authorise a complete operational exercise or mixed-track runs; use WORK's scope and architecture's shared boundaries.

## Change discipline
- Complete the authorised task and its acceptance criteria, not the entire backlog.
- Prioritise the next usable Form B workflow in WORK. Do not expand intake formats, generic job/reliability frameworks or deployment tooling unless needed for that milestone or a demonstrated defect; preserve existing approval, access, provenance and manual-continuation rules.
- Reuse existing code and contracts. Keep application rules separate from UI, storage and provider-specific adapters.
- Create only modules needed now; no speculative microservices, custom skills or parallel frameworks.
- Keep the existing lowercase `docs/architecture.md`.
- Do not reset history, discard user work or include unrelated refactoring.
- Proceed with reversible work already authorised; do not request permission again for the same scope.
- Record purpose, alternatives and maintenance cost for dependencies within an approved scaffold.
- Resolve unapproved stack, hosting, provider and data-location decisions before dependent work. Tool availability is not organisation approval.
- Obtain explicit authority for destructive non-test migrations, weakening approval/access requirements, or publication, deployment and paid operations outside the authorised task.

## Application rules
- AI output is an untrusted proposal, not authoritative state or release permission.
- Validate boundary inputs using application-owned schemas; never execute supplied schemas, expressions or generated code.
- Approval identifies exact content revision, recipients and required run state; validate again in the release transaction.
- Participant projections must exclude facilitator-only data server-side.
- Keep confirmed facts, assumptions, unknowns and provenance distinct.
- Preserve durable activity and manual continuation when AI fails.
- Never invent a successful delivery or an observed action without evidence.

## Data, checks and handover
- Use synthetic organisational context and exercise content throughout this prototype, as scoped in PROJECT. Do not commit secrets, organisation uploads or sensitive runtime records.
- Store live data outside this synchronised repository. Do not log credentials or restricted content.
- Do not send data or messages externally without applicable authorisation.
- Run meaningful checks for changed behaviour and relevant failure paths; ordinary software tests must not depend on live AI.
- Do not weaken tests to make them pass or create placeholder success checks.
- Review the diff, update affected documents and WORK, and report checks run, failures and limitations.
- After each verified milestone, create a local checkpoint commit with a progress-report-style message covering purpose, implemented behaviour, checks, limitations and next steps. Stage an explicit allowlist, exclude private/runtime data and unrelated changes, and report the commit ID. Do not fabricate retrospective session commits. Push only within applicable user authorisation and verify remote equality when publishing.
- Design documentation is not evidence of implemented or tested runtime behaviour.

These instructions do not configure filesystem, network or hosting permissions.
