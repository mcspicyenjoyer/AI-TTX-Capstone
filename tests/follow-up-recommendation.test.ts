import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/server/app.js';
import { Store } from '../src/server/storage.js';
import { InterpretationService } from '../src/server/interpretation-service.js';
import { readPackage } from '../src/server/exercise-validation.js';
import { contentHash, fingerprint } from '../src/server/integrity.js';
import { AppError } from '../src/server/errors.js';
import {
  followUpInstructions,
  followUpPromptVersion,
  interpretationInstructions,
  interpretationPrompt,
  interpretationPromptVersion,
  interpretationPromptVersionFor,
  validateInterpretation,
} from '../src/server/interpretation-content.js';
import {
  InterpretationPlainOutputSchema,
  type InterpretationInput,
  type InterpretationOutput,
} from '../src/contracts/interpretation.js';
import type { ExercisePackage } from '../src/contracts/exercise.js';
import { generationTarget } from './generation-fixture.js';
import {
  expectedResponseFit,
  fakeHostedInterpretation,
  fakeInterpretation,
  prepareInterpretationRun,
} from './interpretation-fixture.js';

let directory: string, app: FastifyInstance, store: Store, service: InterpretationService;
let context: ReturnType<typeof prepareInterpretationRun>;
let definition: ExercisePackage;
const sha = (value: string) => createHash('sha256').update(value).digest('hex');

// Adds two information-only follow-ups to every decision inject of the frozen generated
// package, before the run starts against the package hash. No generator writes these yet.
function addFollowUps(runId: string) {
  const run = store.exercises.run(runId)!;
  const frozen = store.exercises.package(run.packageId, run.packageRevisionId).definition;
  const injects = frozen.injects.flatMap((inject) => {
    if (!inject.decisionPoint) return [inject];
    return [
      inject,
      ...(['a', 'b'] as const).map((option) => {
        const item: ExercisePackage['injects'][number] = {
          ...inject,
          id: `${inject.id}-${option}`,
          title: `FOLLOW_${option.toUpperCase()}_TITLE`,
          decisionPoint: null,
          roleBodies: inject.roleBodies!.map((body) => ({
            ...body,
            body: `FOLLOW_${option.toUpperCase()}_BODY for ${body.roleId}.`,
          })),
          followUpOf: {
            injectId: inject.id,
            option,
            trigger:
              option === 'a'
                ? 'The team named an owner for follow-up.'
                : 'The team named no owner for follow-up.',
            response: 'information-only',
          },
        };
        delete item.expectedActions;
        delete item.evaluationCriteria;
        return item;
      }),
    ];
  });
  const payload = JSON.stringify(readPackage({ ...frozen, injects }));
  const db = new DatabaseSync(join(directory, 'ttx.sqlite'));
  try {
    db.prepare(
      'UPDATE exercise_packages SET payload = ?, content_hash = ? WHERE id = ? AND revision_id = ?',
    ).run(payload, contentHash(payload), frozen.id, frozen.revisionId);
  } finally {
    db.close();
  }
  const draft = store.generation.get(frozen.id)!.draft;
  store.generation.save(
    { ...draft, revision: draft.revision + 1, frozenPackageHash: contentHash(payload) },
    'test-follow-ups',
  );
}

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'ttx-recommendation-'));
  app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    subscriptionEnabled: true,
    packageTarget: generationTarget,
  });
  store = new Store(join(directory, 'ttx.sqlite'));
  context = prepareInterpretationRun(
    store,
    false,
    undefined,
    [],
    undefined,
    undefined,
    undefined,
    addFollowUps,
  );
  const run = store.exercises.run(context.runId)!;
  definition = store.exercises.package(run.packageId, run.packageRevisionId).definition;
  service = new InterpretationService(store, true);
});
afterEach(async () => {
  store.close();
  await app.close();
  assert(directory.startsWith(join(tmpdir(), 'ttx-recommendation-')));
  rmSync(directory, { recursive: true, force: true });
});

const request = (mode: 'ai' | 'manual' = 'ai') => ({
  commandId: randomUUID(),
  releaseId: context.release.id,
  responseId: context.response.id,
  mode,
});
const parent = () => definition.injects.find((inject) => inject.id === context.release.injectId)!;
const optionA = () => `${parent().id}-a`;
const optionB = () => `${parent().id}-b`;
// An update with follow-ups needs a choice even when the facilitator reviews it manually.
const reviewOutput = (input: InterpretationInput, extra: Partial<InterpretationOutput> = {}) => ({
  ...fakeInterpretation(input),
  followUpEvidence: 'no supporting text' as const,
  ...extra,
});
const output = (input: InterpretationInput, extra: Partial<InterpretationOutput> = {}) => ({
  ...reviewOutput(input, extra),
  responseFit: expectedResponseFit(input),
});
function attempt(change: (input: InterpretationInput) => unknown) {
  const pending = service.request(context.actor, context.runId, request());
  const job = service.claim()!;
  const saved = service.complete({
    id: job.id,
    failed: false,
    output: change(job.input),
    inputTokens: 10,
    outputTokens: 5,
  }).saved;
  return { saved, view: service.get(context.actor, context.runId, pending.record.id), job };
}
const review = (id: string, decision: 'accept' | 'edit' | 'reject', edited?: unknown) => {
  const current = service.get(context.actor, context.runId, id);
  return service.review(context.actor, context.runId, id, {
    commandId: randomUUID(),
    expectedRevision: current.record.revision,
    expectedHash: current.hash,
    decision,
    notes: 'Reviewed against the team response.',
    output: (edited ?? null) as InterpretationOutput | null,
  });
};
const exercise = () => context.exercises.review(context.actor, 'technical', context.runId);
function closeParent() {
  const disposition = context.outcomes.disposition(context.actor, 'technical', context.runId, {
    ...context.state(),
    releaseId: context.release.id,
    responseId: context.response.id,
    decision: 'reviewed',
    observations: 'Discussed, not performed.',
    unresolvedGaps: '',
  });
  context.outcomes.close(context.actor, 'technical', context.runId, {
    ...context.state(),
    releaseId: context.release.id,
    dispositionId: disposition.id,
    rationale: 'Decision discussed.',
  });
}
const choose = (injectId: string) =>
  context.exercises.selectFollowUp(context.actor, 'technical', context.runId, {
    ...context.state(),
    packageHash: exercise().packageHash,
    parentReleaseId: context.release.id,
    injectId,
    rationale: 'Chosen after reading the team response.',
  });

test('a queued plain assessment keeps its evaluated prompt and schema when new reviews include earlier decisions', () => {
  // Fingerprints taken from response-interpretation-1 before this change.
  assert.equal(
    sha(interpretationInstructions),
    '26068579a107674f872aa326389d9de34a1e765b8e13f8b348ba2746611ad7a1',
  );
  assert.equal(
    sha(JSON.stringify(InterpretationPlainOutputSchema)),
    '3760be4b8205c1bc030d4fecb6f41b03b4e5e75e9996d523a39d41a773ea2403',
  );
  const { job } = attempt((input) => output(input));
  const plain: InterpretationInput = { ...job.input };
  delete plain.followUps;
  delete plain.previousDecisions;
  assert.equal(interpretationPromptVersionFor(plain), 'response-interpretation-8');
  assert.equal(interpretationPromptVersion, 'response-interpretation-1');
  assert.equal(
    interpretationPrompt(plain, interpretationPromptVersion),
    interpretationInstructions +
      '\nUNTRUSTED_POSITION_AND_RESPONSE_JSON:\n' +
      JSON.stringify(plain),
  );
  assert.match(interpretationPrompt(plain), /recommendedFollowUpId must be null/);
  // Without follow-ups nothing may be recommended and no follow-up evidence is accepted.
  assert.throws(
    () =>
      validateInterpretation(
        { ...fakeInterpretation(plain), recommendedFollowUpId: optionA() },
        plain,
      ),
    /no approved follow-ups/,
  );
  assert.throws(() => validateInterpretation(reviewOutput(plain), plain), /no approved follow-ups/);
  assert.equal(
    validateInterpretation(fakeInterpretation(plain), plain).recommendedFollowUpId,
    null,
  );
});

test('the provider is given the two approved follow-ups by id and trigger, never their content', () => {
  const { job, saved } = attempt((input) => output(input));
  assert.equal(saved, true);
  assert.equal(job.promptVersion, 'response-interpretation-20');
  assert.deepEqual(job.input.previousDecisions, []);
  const earlierInput = { ...job.input };
  delete earlierInput.previousDecisions;
  assert.equal(interpretationPromptVersionFor(earlierInput), 'response-interpretation-8');
  assert.equal(
    interpretationPrompt(earlierInput, followUpPromptVersion),
    followUpInstructions +
      '\nUNTRUSTED_POSITION_AND_RESPONSE_JSON:\n' +
      JSON.stringify(earlierInput),
  );
  assert.deepEqual(job.input.followUps, [
    { id: optionA(), option: 'a', trigger: 'The team named an owner for follow-up.' },
    { id: optionB(), option: 'b', trigger: 'The team named no owner for follow-up.' },
  ]);
  const prompt = interpretationPrompt(job.input);
  assert.match(prompt, /exactly two approved follow-ups/);
  assert.doesNotMatch(prompt, /recommendedFollowUpId must be null/);
  assert.doesNotMatch(prompt, /FOLLOW_A_BODY|FOLLOW_B_BODY|FOLLOW_A_TITLE|FOLLOW_B_TITLE/);
  assert(prompt.includes(optionA()) && prompt.includes(optionB()));
});

test("only one of this inject's approved follow-ups, with valid evidence, is accepted", () => {
  const before = {
    outcomes: context.outcomes.review(context.actor, 'technical', context.runId),
    exercise: exercise(),
  };
  const otherDecision = definition.injects.find(
    (inject) => inject.followUpOf && inject.followUpOf.injectId !== parent().id,
  )!;
  const quote = [{ field: 'actions' as const, quote: 'Imran owns follow-up.' }];
  const invalid: [string, (input: InterpretationInput) => unknown][] = [
    ['missing assessment of whether the response fits', (input) => reviewOutput(input)],
    ['an invented id', (input) => output(input, { recommendedFollowUpId: 'unapproved-branch' })],
    [
      'a follow-up of another inject',
      (input) => output(input, { recommendedFollowUpId: otherDecision.id }),
    ],
    ['a main inject', (input) => output(input, { recommendedFollowUpId: parent().id })],
    [
      'a recommendation without stated evidence',
      (input) => ({ ...fakeHostedInterpretation(input), recommendedFollowUpId: optionA() }),
    ],
    ['an abstention without stated evidence', (input) => fakeHostedInterpretation(input)],
    [
      'an invented quote',
      (input) =>
        output(input, {
          recommendedFollowUpId: optionA(),
          followUpEvidence: [{ field: 'actions', quote: 'The supplier confirmed the restore.' }],
        }),
    ],
    ['an abstention that quotes', (input) => output(input, { followUpEvidence: quote })],
    [
      'a follow-up text instead of an id',
      (input) => ({ ...output(input), recommendedFollowUpText: 'Release something new.' }),
    ],
  ];
  for (const [name, change] of invalid) {
    const { saved, view } = attempt(change);
    assert.equal(saved, false, name);
    assert.equal(view.record.status, 'failed', name);
    assert.equal(view.record.proposal, null, name);
  }
  for (const valid of [
    { recommendedFollowUpId: optionA(), followUpEvidence: quote },
    { recommendedFollowUpId: optionB(), followUpEvidence: 'no supporting text' as const },
    { recommendedFollowUpId: null, followUpEvidence: 'no supporting text' as const },
  ]) {
    const { saved, view } = attempt((input) => output(input, valid));
    assert.equal(saved, true);
    assert.equal(view.record.status, 'ready');
    assert.equal(view.record.proposal!.recommendedFollowUpId, valid.recommendedFollowUpId);
    assert.deepEqual(view.record.proposal!.followUpEvidence, valid.followUpEvidence);
  }
  // A recommendation changes nothing in the exercise: no release, choice, closure or revision.
  assert.deepEqual(
    context.outcomes.review(context.actor, 'technical', context.runId),
    before.outcomes,
  );
  assert.deepEqual(exercise(), before.exercise);
});

test('a choice records the reviewed recommendation; an unreviewed proposal does not count', () => {
  const proposed = attempt((input) => output(input, { recommendedFollowUpId: optionA() }));
  assert.equal(proposed.saved, true);
  closeParent();
  // The AI proposal alone is not a recommendation the facilitator has stood behind.
  assert.equal(exercise().followUpChoice!.recommendation, null);
  const unaided = choose(optionA());
  assert.equal('recommendation' in unaided, false);

  const accepted = review(proposed.view.record.id, 'accept');
  const offered = exercise().followUpChoice!.recommendation;
  assert.deepEqual(offered, {
    interpretationId: accepted.record.id,
    interpretationRevision: accepted.record.revision,
    recommendedInjectId: optionA(),
  });
  // The facilitator may choose differently; the record keeps both facts.
  const overridden = choose(optionB());
  assert.equal(overridden.injectId, optionB());
  assert.deepEqual(overridden.recommendation, offered);

  // An edited review that abstains is recorded as an abstention, not as no recommendation.
  const abstained = review(proposed.view.record.id, 'edit', {
    ...accepted.record.review!.output!,
    recommendedFollowUpId: null,
    followUpEvidence: 'no supporting text',
  });
  const afterAbstention = choose(optionA());
  assert.deepEqual(afterAbstention.recommendation, {
    interpretationId: abstained.record.id,
    interpretationRevision: abstained.record.revision,
    recommendedInjectId: null,
  });

  // A rejected interpretation leaves no reviewed output, so the next choice is unaided again.
  review(proposed.view.record.id, 'reject');
  assert.equal(exercise().followUpChoice!.recommendation, null);
  assert.equal('recommendation' in choose(optionB()), false);
  assert.equal(exercise().followUpSelections.length, 4);
  assert.equal(exercise().nextInject!.id, optionB());
});

test('rejecting a new assessment does not reinstate older advice or change earlier choices', () => {
  const first = attempt((input) => output(input, { recommendedFollowUpId: optionA() }));
  review(first.job.id, 'accept');
  closeParent();
  const second = attempt((input) => output(input, { recommendedFollowUpId: optionB() }));
  const original = choose(optionA());
  assert.equal(original.recommendation?.interpretationId, first.job.id);
  review(second.job.id, 'reject');
  assert.equal(exercise().followUpChoice!.recommendation, null);
  assert.equal('recommendation' in choose(optionB()), false);
  assert.deepEqual(exercise().followUpSelections[0], original);
  assert.equal(exercise().nextInject!.id, optionB());
});

test('a matching response ID alone cannot revive a stale source or mismatched questions', () => {
  const first = attempt((input) => output(input, { recommendedFollowUpId: optionA() }));
  review(first.job.id, 'accept');
  const second = attempt((input) => output(input, { recommendedFollowUpId: optionB() }));
  const { record } = review(second.job.id, 'accept');
  closeParent();
  assert.equal(exercise().followUpChoice!.recommendation?.recommendedInjectId, optionB());

  // Simulate stored reviews from a different question set, preserving the run, package,
  // release and response identifiers. Both review surfaces must exclude the same advice.
  const input = { ...record.input, evaluationCriteria: ['An earlier assessment criterion.'] };
  const variants = [
    { sourceHash: fingerprint('earlier source') },
    { input, inputHash: fingerprint(input) },
  ];
  for (const [index, variant] of variants.entries()) {
    store.interpretations.save({ ...record, ...variant, revision: record.revision + index + 1 });
    assert.equal(service.get(context.actor, context.runId, record.id).stale, true);
    assert.equal(exercise().followUpChoice!.recommendation, null);
  }
  assert.equal('recommendation' in choose(optionB()), false);
});

test('a manual interpretation of an inject with follow-ups may recommend, and must state its choice', () => {
  const manual = service.request(context.actor, context.runId, request('manual'));
  const override = (edited: unknown) =>
    service.review(context.actor, context.runId, manual.record.id, {
      commandId: randomUUID(),
      expectedRevision: manual.record.revision,
      expectedHash: manual.hash,
      decision: 'override',
      notes: 'Manual assessment without AI.',
      output: edited as InterpretationOutput,
    });
  assert.throws(
    () => override(fakeInterpretation(manual.record.input)),
    (error: unknown) => error instanceof AppError && error.code === 'INVALID_INTERPRETATION',
  );
  assert.throws(
    () =>
      override(reviewOutput(manual.record.input, { recommendedFollowUpId: 'unapproved-branch' })),
    (error: unknown) => error instanceof AppError && error.code === 'INVALID_INTERPRETATION',
  );
  const saved = override(reviewOutput(manual.record.input, { recommendedFollowUpId: optionB() }));
  assert.equal(saved.record.review!.output!.recommendedFollowUpId, optionB());
  closeParent();
  assert.equal(exercise().followUpChoice!.recommendation!.recommendedInjectId, optionB());
});
