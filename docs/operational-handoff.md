# Operational development handoff

The operational workspace is a **read-only development example**, not an approved exercise. The operational owner defines its content and rules. See [ownership](PROJECT.md#ownership-and-exercise-scope), [architecture](architecture.md#operational-development-skeleton) and [verification](WORK.md#task-005---operational-development-skeleton).

## Start locally

Use your own checkout and branch from the agreed integration revision. Git carries source, not another laptop's access codes, database or Docker volume. No AI account is needed.

In PowerShell, from the repository root:

```powershell
$env:TTX_AI_ENABLED = 'false'
$env:TTX_PORT = '3011'
docker compose -p ai-ttx-operational-dev up --build -d --wait
docker compose -p ai-ttx-operational-dev exec app node dist/server/show-access.js
```

Open [the operational development application](http://localhost:3011) and sign in as `operational` with the locally generated code. The exercise selector opens **Operational development workspace**. Expect synthetic context, an explicit preparation hold, no recorded activity and **Development / Not playable**. Loading, read errors and refresh use the real API. There is no operational start/release action, response form, grading or report.

The project name gives this checkout a separate `ai-ttx-operational-dev_exercise-data` volume. Keep the same port environment when rebuilding or starting this project. Choose another unused port if needed. `docker compose -p ai-ttx-operational-dev stop` stops it without deleting progress. Never use volume deletion or mutate a shared demonstration database to refresh fixtures. Credentials belong to the local volume and must not enter Git, screenshots or messages.

## Contribution boundaries

| Area | Entry point and ownership |
| --- | --- |
| Operational context | [operational-fixture.ts](../src/server/operational-fixture.ts), owned by the operational worker. Develop original synthetic content here or a focused operational module when needed. |
| Technical delivery fixture | [technical-fixture.ts](../src/server/technical-fixture.ts), owned by the technical worker. Do not turn it into operational defaults. |
| Shared data contracts | [exercise.ts](../src/contracts/exercise.ts), coordinated with the technical/integration owner. Both API and UI use these schemas/types. [outcomes.ts](../src/contracts/outcomes.ts) currently implements technical team policy, not an agreed operational extension. |
| Rules and persistence | [exercise-service.ts](../src/server/exercise-service.ts), [exercise-store.ts](../src/server/exercise-store.ts), [exercise-validation.ts](../src/server/exercise-validation.ts). Extend shared rules once, not a parallel backend. Coordinate migrations before dependent work. |
| API and demo composition | [exercise-routes.ts](../src/server/exercise-routes.ts), [exercise-demo.ts](../src/server/exercise-demo.ts). Membership is explicit; a route label does not grant authority. |
| UI | [exercise-workspace.tsx](../src/ui/exercise-workspace.tsx) is the shell; [facilitator-exercise.tsx](../src/ui/facilitator-exercise.tsx), [participant-exercise.tsx](../src/ui/participant-exercise.tsx) and [use-exercise-workspace.ts](../src/ui/use-exercise-workspace.ts) hold focused views/state. Put genuinely different operational views in a focused module, not duplicate authentication/release controls. |
| Tests | [exercise.test.ts](../tests/exercise.test.ts), [exercise.spec.ts](../tests/browser/exercise.spec.ts). Add track-specific cases alongside shared regressions. |
| Root configuration | Package manifest/lockfile, Docker, global CSS and shared schemas/migrations are coordinated integration changes, not independent workstream choices. |

Current package: `operational-development`, revision `package-r1`, run `operational-dev-01`, track `operational`. The package points to the unchanged synthetic `example-sme-01/profile-r1` identity/hash but exposes no technical profile facts. The operational identity has no profile-review or technical-run membership. Neither role names nor company decision authority grant application permissions.

The [package contract](../src/contracts/exercise.ts) includes `development-skeleton`, `engineering-fixture` and `generated-five-inject`. Only the skeleton has no updates. A generated technical package is not a template for operational authority, scoring or participant assignment. Keep the hold until the operational owner has agreed the scenario and the shared contract supports it.

ADR-053 withdrew the separate contact check. Do not depend on the former fields or route. Operational preparation belongs to its owner; technical response, review and closure routes reject operational writes.

## API examples

All routes require the generated server session. POST requests also require the configured local Origin. Use the shared API client and schemas; do not supply an actor ID, role switch or arbitrary schema.

`GET /api/tracks/operational/runs`, as the operational account, returns this seeded list:

```json
[
  {
    "id": "operational-dev-01",
    "track": "operational",
    "title": "Operational development workspace",
    "state": "draft",
    "kind": "development-skeleton"
  }
]
```

`GET /api/tracks/operational/runs/operational-dev-01/review` validates against `ReviewSchema`: `run`, `package`, package/assignment hashes, `members`, `profileConfirmed`, `preparation`, `approval`, `nextInject` and `releases`, plus the follow-up fields in the contract. The fixture has null preparation/approval/next inject and an empty release list. The confirmation flag reflects the shared profile's actual state, not operational approval. Its activity route returns `[]` until an implemented event occurs. The same account's direct technical review request returns 403; its profile list is empty.

The [technical approval and release flow](architecture.md#approval-and-release) illustrates separate commands and revision checks. Neither command is permitted on this skeleton. Reuse the [API contract](architecture.md#browser-api-contract) and [facilitator implementation](../src/ui/facilitator-exercise.tsx) rather than copying a request with stale fields.

## Revision and test workflow

Stored package revisions and existing runs are not overwritten on startup. Changing the same seed ID/revision in source will not change an existing database and emits an identity-only warning. For development changes, introduce a new package revision and run identity with assigned members, or start a separately named disposable Compose project. Do not reset the original demonstration volume. Changed package/assignments invalidate preparation and pending approval; in-place repair and run administration are not exposed.

Before integration, use the [README verification commands](../README.md#verification). Add cases for new content references, invalid track/package bindings, direct unauthorised calls, role-private projections, exact approval, retries and rollback where the change affects execution. Keep technical profile and release regressions passing. Ordinary tests use temporary synthetic data, no live AI, and the browser projects use separate local servers/databases.

## Current limits

The operational account has no technical permissions or playable operational content. Technical package review, follow-up selection, source intake and reporting do not enable these features on the operational track. Agree the [next contract boundary](architecture.md#next-package-contract-boundary) before extending shared behaviour. The activity view returns at most 100 events, not a full audit export. Delivery to an inbox does not establish that a person read or acted on a message.
