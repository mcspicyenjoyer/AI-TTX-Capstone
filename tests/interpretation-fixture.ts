import { randomUUID } from 'node:crypto';
import type { Store } from '../src/server/storage.js';
import { GenerationService, packagePlayers } from '../src/server/generation-service.js';
import { ExerciseService } from '../src/server/exercise-service.js';
import { OutcomeService } from '../src/server/outcome-service.js';
import {
  generationPlan,
  generationProfile,
  generationTarget,
  saveStoredProposal,
} from './generation-fixture.js';
import type {
  InterpretationInput,
  InterpretationOutput,
  ResponseFit,
} from '../src/contracts/interpretation.js';

export function startInterpretationRun(
  store: Store,
  plan = generationPlan(),
  profile = generationProfile,
  target = generationTarget,
  // Runs after the package is frozen and before the run starts against its hash.
  afterFreeze?: (runId: string) => void,
) {
  const actor = store.loginIdentity('facilitator')!.actor;
  if (!store.profile(profile.profileId, profile.revisionId))
    store.transaction(() => store.publishIntakeProfile(structuredClone(profile), actor));
  const generator = new GenerationService(store, target, true);
  let draft = generator.generate(actor, { ...target, commandId: randomUUID() });
  generator.claim();
  // Unreviewed families (ADR-054) cannot be requested yet, so their proposals are stored directly.
  if (plan.followUps && plan.scenario.family === 'suspected-ransomware-file-unavailability')
    generator.complete({
      id: draft.draft.id,
      failed: false,
      output: plan,
      inputTokens: 1,
      outputTokens: 1,
    });
  else saveStoredProposal(store, draft.draft.id, plan);
  draft = generator.get(actor, draft.draft.id);
  const revision = () => ({
    commandId: randomUUID(),
    expectedRevision: draft.draft.revision,
    expectedHash: draft.hash,
  });
  for (const position of draft.draft.plan!.positions)
    draft = generator.review(actor, draft.draft.id, {
      ...revision(),
      position,
      decision: 'accepted',
    });
  for (const followUp of draft.draft.plan!.followUps ?? [])
    draft = generator.reviewFollowUp(actor, draft.draft.id, {
      ...revision(),
      followUp,
      decision: 'accepted',
    });
  draft = generator.freeze(actor, draft.draft.id, revision());
  const runId = draft.draft.runId!;
  afterFreeze?.(runId);
  const exercises = new ExerciseService(store),
    outcomes = new OutcomeService(store, exercises);
  const state = () => ({
    expectedRunRevision: store.exercises.run(runId)!.revision,
    idempotencyKey: randomUUID(),
  });
  const initial = exercises.review(actor, 'technical', runId);
  exercises.start(actor, 'technical', runId, {
    ...state(),
    packageHash: initial.packageHash,
    assignmentHash: initial.assignmentHash,
    acknowledgeBriefing: true,
    acknowledgeGaps: true,
    acknowledgeSimulation: true,
  });
  return { actor, runId, state, exercises, outcomes, generator, draftId: draft.draft.id };
}

export function prepareInterpretationRun(
  store: Store,
  complete: boolean | { unresolvedGaps: string } = false,
  onResponse?: (runId: string, releaseId: string) => void,
  unanswered: number[] = [],
  plan = generationPlan(),
  profile = generationProfile,
  target = generationTarget,
  afterFreeze?: (runId: string) => void,
  // Which follow-up to choose at each decision of a branching package (ADR-055).
  choose: 'a' | 'b' | readonly ('a' | 'b')[] = 'a',
) {
  const context = startInterpretationRun(store, plan, profile, target, afterFreeze);
  const { actor, runId, state, exercises, outcomes } = context;
  const player = store.actor('player-it')!;
  for (let i = 0; complete || i < 1; i++) {
    let current = exercises.review(actor, 'technical', runId);
    const choice = current.followUpChoice;
    if (choice && !choice.selectedInjectId) {
      const option =
        typeof choose === 'string' ? choose : choose[current.followUpSelections.length];
      exercises.selectFollowUp(actor, 'technical', runId, {
        ...state(),
        packageHash: current.packageHash,
        parentReleaseId: choice.parentReleaseId,
        injectId: choice.optionIds.find((id) => id.endsWith('-' + option))!,
        rationale: 'Test choice of an approved follow-up.',
      });
      current = exercises.review(actor, 'technical', runId);
    }
    if (!current.nextInject) break;
    const inject = current.package.injects.find((item) => item.id === current.nextInject!.id)!;
    const informationOnly = inject.followUpOf?.response === 'information-only';
    const approval = exercises.approve(actor, 'technical', runId, {
      ...state(),
      packageHash: current.packageHash,
      injectId: inject.id,
      injectRevisionId: inject.revisionId,
      contentHash: current.nextInject!.contentHash,
      recipientIds: packagePlayers.map((item) => item.actorId),
    });
    const release = exercises.release(actor, 'technical', runId, {
      ...state(),
      approvalId: approval.id,
    });
    const answer =
      unanswered.includes(i + 1) || informationOnly
        ? null
        : outcomes.respond(player, 'technical', runId, {
            ...state(),
            releaseId: release.id,
            previousResponseId: null,
            actions:
              'Ethan proposes a hold; Imran owns follow-up. No reconnection; review at 13:30.',
            rationale: 'Evidence is not ready.',
            informationRequests: 'What remains unknown?',
          });
    if (answer) onResponse?.(runId, release.id);
    if (complete && informationOnly) {
      outcomes.acknowledge(actor, 'technical', runId, {
        ...state(),
        releaseId: release.id,
        note: 'Follow-up read and noted by the team.',
      });
    } else if (complete) {
      const disposition = outcomes.disposition(actor, 'technical', runId, {
        ...state(),
        releaseId: release.id,
        // The team may have revised its answer during onResponse.
        responseId: store.outcomes.responses(release.id).at(-1)?.id ?? null,
        decision: 'reviewed',
        observations: 'Separate facilitator observation, never interpreter ground truth.',
        unresolvedGaps: !answer
          ? 'Unanswered; no team response is inferred.'
          : typeof complete === 'object'
            ? complete.unresolvedGaps
            : 'Test evidence absent.',
      });
      outcomes.close(actor, 'technical', runId, {
        ...state(),
        releaseId: release.id,
        dispositionId: disposition.id,
        rationale: 'Discussion closed, not an executed action.',
      });
    }
  }
  if (complete)
    outcomes.complete(actor, 'technical', runId, {
      ...state(),
      rationale: 'All test positions closed.',
    });
  const release = store.exercises.releases(runId)[0]!;
  const response = store.outcomes.responses(release.id).at(-1)!;
  return { ...context, player, release, response };
}

export function fakeInterpretation(input: InterpretationInput): InterpretationOutput {
  return {
    actions: input.expectedActions.map((action) => ({
      actionKey: action.key,
      label: 'partial',
      evidence: [{ field: 'actions', quote: input.response.actions }],
    })),
    summary: {
      decision: [{ field: 'actions', quote: input.response.actions.slice(0, 500) }],
      rationale: [{ field: 'rationale', quote: input.response.rationale.slice(0, 500) }],
    },
    risks: [],
    recommendedFollowUpId: null,
  };
}

// Only new AI requests include this check. A manual review or older reply keeps its own shape.
export function expectedResponseFit(input: InterpretationInput): ResponseFit {
  return {
    kind: 'expected',
    evidence: { field: 'actions', quote: input.response.actions.slice(0, 500) },
    question: null,
    context: null,
  };
}

export function fakeHostedInterpretation(input: InterpretationInput) {
  return { ...fakeInterpretation(input), responseFit: expectedResponseFit(input) };
}
