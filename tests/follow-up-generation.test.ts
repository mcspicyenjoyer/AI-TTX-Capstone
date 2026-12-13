import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/server/app.js';
import { Store } from '../src/server/storage.js';
import { GenerationService } from '../src/server/generation-service.js';
import { contentHash } from '../src/server/integrity.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import {
  compileGeneratedPackage,
  followUpText,
  noResponseLine,
  validateGeneratedPlan,
} from '../src/server/generation-content.js';
import { validateAar } from '../src/server/aar-content.js';
import { readPackage } from '../src/server/exercise-validation.js';
import { followUpTriggers, type PackageDraftView } from '../src/contracts/generation.js';
import {
  generationPlan,
  generationProfile,
  generationTarget,
  historicalQuestionPlan,
  secondPlan,
  secondProfile,
  secondTarget,
  withFollowUps,
} from './generation-fixture.js';
import { prepareInterpretationRun } from './interpretation-fixture.js';
import { fakeAar } from './aar-fixture.js';

// ADR-055: generated packages carry an approved a and b follow-up at each decision.
let directory: string, app: FastifyInstance, store: Store, service: GenerationService;
const actor = () => store.loginIdentity('facilitator')!.actor;
beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'ttx-follow-up-generation-'));
  app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    packageTarget: generationTarget,
  });
  store = new Store(join(directory, 'ttx.sqlite'));
  store.transaction(() => store.publishIntakeProfile(structuredClone(generationProfile), actor()));
  service = new GenerationService(store, generationTarget, true);
});
afterEach(async () => {
  store.close();
  await app.close();
  assert(resolve(directory).startsWith(join(resolve(tmpdir()), 'ttx-follow-up-generation-')));
  rmSync(directory, { recursive: true, force: true });
});
function command(view: PackageDraftView) {
  return {
    commandId: randomUUID(),
    expectedRevision: view.draft.revision,
    expectedHash: view.hash,
  };
}
function proposed(output: unknown): PackageDraftView {
  const queued = service.generate(actor(), {
    profileId: generationTarget.profileId,
    profileRevisionId: generationTarget.profileRevisionId,
    profileHash: generationTarget.profileHash,
    commandId: randomUUID(),
  });
  service.claim();
  service.complete({ id: queued.draft.id, failed: false, output, inputTokens: 1, outputTokens: 1 });
  return service.get(actor(), queued.draft.id);
}
const valid = (plan: unknown) => validateGeneratedPlan(plan, generationProfile, generationTarget);

test('follow-up rules: one a and b per decision on its approved event, timed between main updates', () => {
  assert.doesNotThrow(() => valid(withFollowUps()));
  assert.doesNotThrow(() => valid(withFollowUps(generationPlan(), true)));
  const cases: [string, (plan: ReturnType<typeof withFollowUps>) => void, RegExp][] = [
    [
      'two a options',
      (plan) => (plan.followUps![1]!.option = 'a'),
      /exactly one follow-up a and one b/,
    ],
    [
      'event from another decision',
      (plan) => (plan.followUps![0]!.event = 'working-set-agreed'),
      /event approved for its decision and option/,
    ],
    [
      'a and b swapped',
      (plan) => {
        plan.followUps![0]!.event = 'containment-approval-missing';
        plan.followUps![1]!.event = 'containment-approval-sought';
      },
      /event approved for its decision and option/,
    ],
    [
      'parent is not a decision',
      (plan) => (plan.followUps![2]!.parent = 2),
      /must belong to a decision update/,
    ],
    [
      'before its parent',
      (plan) => (plan.followUps![2]!.elapsedMinutes = 60),
      /after its decision update and before the next main update/,
    ],
    [
      'after the next main update',
      (plan) => (plan.followUps![0]!.elapsedMinutes = 30),
      /after its decision update and before the next main update/,
    ],
    [
      'information-only with a question',
      (plan) => (plan.followUps![0]!.messages[0]!.questions = ['establish-scope']),
      /information-only follow-up asks no questions/,
    ],
    [
      'information-only with an action',
      (plan) => (plan.followUps![0]!.expectedActions = ['establish-scope']),
      /information-only follow-up asks no questions/,
    ],
    [
      'required without criteria',
      (plan) => {
        plan.followUps![0]!.response = 'required';
        plan.followUps![0]!.expectedActions = ['establish-scope'];
        plan.followUps![0]!.messages.forEach(
          (message) => (message.questions = ['establish-scope']),
        );
      },
      /needs a response requires questions, actions and criteria/,
    ],
    [
      'required with a criterion outside its actions',
      (plan) => {
        plan.followUps![0]!.response = 'required';
        plan.followUps![0]!.expectedActions = ['establish-scope'];
        plan.followUps![0]!.evaluationCriteria = ['preserve-evidence'];
        plan.followUps![0]!.messages.forEach(
          (message) => (message.questions = ['establish-scope']),
        );
      },
      /needs a response requires questions, actions and criteria/,
    ],
    [
      'a role without its message',
      (plan) => (plan.followUps![0]!.messages[2]!.roleId = 'business-leadership'),
      /one separate message per player role/,
    ],
    [
      'unknown evidence claim',
      (plan) =>
        (plan.followUps![0]!.messages[0]!.evidence = [
          { claimId: 'not-in-profile', status: 'fact' },
        ]),
      /claim/,
    ],
    [
      'promoted knowledge state',
      (plan) =>
        (plan.followUps![0]!.messages[0]!.evidence = [{ claimId: 'restore', status: 'fact' }]),
      /knowledge state/,
    ],
    [
      'contact details in a follow-up story message',
      (plan) => (plan.followUps![0]!.artefacts[0]!.body = 'Reply to help@example.com now.'),
      /web or email addresses/,
    ],
    [
      'real criminal group in a follow-up leak-site post',
      (plan) =>
        (plan.followUps![0]!.artefacts[0] = {
          ...plan.followUps![0]!.artefacts[0]!,
          kind: 'leak-site-post',
          sender: 'LockBit',
        }),
      /fictional threat group/,
    ],
  ];
  for (const [name, change, pattern] of cases) {
    const plan = withFollowUps();
    change(plan);
    assert.throws(() => valid(plan), pattern, name);
  }
  // Packages stored before ADR-055 have no follow-ups and stay valid.
  assert.doesNotThrow(() => valid(generationPlan()));
  // A follow-up cannot claim a missing alert for a target the profile shows as monitored.
  const monitored = withFollowUps(secondPlan());
  assert.doesNotThrow(() => validateGeneratedPlan(monitored, secondProfile, secondTarget));
  monitored.followUps![0]!.facilitatorNotes.push('no-agent-alert');
  assert.throws(
    () => validateGeneratedPlan(monitored, secondProfile, secondTarget),
    /no-agent-alert note requires/,
  );
});

test('a new provider job refuses a whole package that repeats the same main event', () => {
  const repeated = withFollowUps();
  for (const position of repeated.positions) position.event = 'scope-request';
  const view = proposed(repeated);
  assert.equal(view.draft.status, 'failed');
  assert.equal(view.preview, null);
});

test('a new proposal must carry its six follow-ups; a five-update proposal fails without retry', () => {
  const missing = proposed(generationPlan());
  assert.equal(missing.draft.status, 'failed');
  assert.equal(missing.draft.plan, null);
  const five = withFollowUps();
  five.followUps = five.followUps!.slice(0, 5);
  assert.equal(proposed(five).draft.status, 'failed');
  const view = proposed(withFollowUps());
  assert.equal(view.draft.status, 'review');
  assert.deepEqual(view.draft.followUpReviews, Array(6).fill('pending'));
});

test('follow-ups compile after the five main updates with application-owned triggers', () => {
  const view = proposed(withFollowUps(generationPlan(), true));
  const definition = readPackage(view.preview);
  assert.equal(definition.injects.length, 11);
  assert.deepEqual(
    definition.injects.slice(0, 5).map((inject) => inject.followUpOf),
    Array(5).fill(undefined),
  );
  const followUps = definition.injects.slice(5);
  assert.deepEqual(
    followUps.map((inject) => [inject.id, inject.position, inject.followUpOf!.option]),
    [
      ['position-1-a', 1, 'a'],
      ['position-1-b', 1, 'b'],
      ['position-3-a', 3, 'a'],
      ['position-3-b', 3, 'b'],
      ['position-5-a', 5, 'a'],
      ['position-5-b', 5, 'b'],
    ],
  );
  assert.equal(followUps[0]!.followUpOf!.trigger, followUpTriggers['containment-approval-sought']);
  assert.equal(followUps[0]!.followUpOf!.injectId, 'position-1');
  for (const inject of followUps.slice(0, 5)) {
    assert.equal(inject.followUpOf!.response, 'information-only');
    assert.equal(inject.expectedActions, undefined);
    assert.equal(inject.evaluationCriteria, undefined);
    for (const body of inject.roleBodies!) {
      assert.ok(body.body.endsWith('\n\n' + noResponseLine), body.body);
      assert.ok(!body.body.includes('Discussion:'));
    }
  }
  const required = followUps[5]!;
  assert.equal(required.followUpOf!.response, 'required');
  assert.equal(required.expectedActions!.length, 1);
  assert.ok(required.roleBodies!.every((body) => body.body.includes('\n\nDiscussion:\n')));
  // A follow-up's facilitator note says when to send it; participants never see notes.
  assert.match(followUps[0]!.facilitatorNotes, /^Follow-up A to update 1\. Send it only if/);
  assert.ok(followUps[0]!.roleBodies!.every((body) => body.body.includes('FOLLOW_UP_1A')));
});

test('new ransomware cards distinguish decisions from supplier requests, available files and verified recovery', () => {
  const view = proposed(withFollowUps());
  const cards = readPackage(view.preview).injects.slice(5);
  const bodies = cards.map((card) => card.roleBodies![0]!.body);
  assert.match(cards[0]!.followUpOf!.trigger, /documented authority/);
  assert.match(bodies[0]!, /shift lead asks which equipment/);
  assert.match(bodies[1]!, /asks who can confirm the scope/);
  assert.match(cards[2]!.followUpOf!.trigger, /Requesting those records qualifies/);
  assert.match(
    bodies[2]!,
    /which parts of the proposed working set.*have been located and checked/,
  );
  assert.match(bodies[3]!, /asks which should take priority/);
  assert.match(bodies[4]!, /no recovery results or restart approval/);
  assert.match(bodies[5]!, /asks for the status of the recovery checks and the restart decision/);
  assert.doesNotMatch(
    bodies.join('\n'),
    /supplier has the request|staff are starting work|staff are using their own copies|approval for TE-FS01 are still outstanding/i,
  );
});

test('already-reviewed drafts without the branch wording marker keep their old compiled cards and approvals', () => {
  const view = proposed(withFollowUps(historicalQuestionPlan()));
  const saved = structuredClone(view.draft);
  delete saved.branchWordingVersion;
  saved.revision += 1;
  saved.followUpReviews = Array(6).fill('accepted');
  store.transaction(() => store.generation.save(saved, 'follow-up-reviewed'));
  const reopened = service.get(actor(), saved.id);
  assert.deepEqual(reopened.draft.followUpReviews, saved.followUpReviews);
  // Hash from 275a824 compiled with the same fixture, revision and stable package id.
  const prior = compileGeneratedPackage(
    { ...saved, id: 'stable-card-regression', revision: 3 },
    generationProfile,
  );
  assert.equal(
    contentHash(JSON.stringify(prior)),
    '4a10587308c3a6e0e98def9a82f0fcafe1c8296688a1329ec252e9eeb769983d',
  );
  const old = readPackage(reopened.preview).injects[5]!;
  assert.equal(old.title, 'Disconnection request is with the supplier');
  assert.match(old.followUpOf!.trigger, /acts only within documented standing authority/);
  assert.match(old.roleBodies![0]!.body, /The supplier has the request to disconnect/);
});

test('held payment and supplier cases can continue without inventing a transfer, announcement or access state', () => {
  assert.match(
    followUpTriggers['payment-held'],
    /hold the payment pending independent verification.*unavailable/,
  );
  assert.match(followUpTriggers['notices-prepared'], /deliberately not inform yet/);
  assert.match(followUpTriggers['access-left-open'], /reported change without a named approver/);
  const text = (event: Parameters<typeof followUpText>[0]) =>
    followUpText(event, 'test system', 'test service');
  assert.match(text('payment-held'), /asks when to expect a payment update/);
  assert.match(text('notices-prepared'), /supplier asks when it can expect an update/i);
  assert.doesNotMatch(text('notices-prepared'), /draft|bank has asked/i);
  assert.match(text('access-left-open'), /asks who can confirm its current permissions/);
  assert.doesNotMatch(text('access-left-open'), /unchanged|restricted|another sign-in/);
  assert.match(text('account-left-open'), /confirm the current status/);
});

test('freeze needs every follow-up accepted; follow-up identity cannot be edited and edits are validated', () => {
  let view = proposed(withFollowUps());
  for (const position of view.draft.plan!.positions)
    view = service.review(actor(), view.draft.id, {
      ...command(view),
      position,
      decision: 'accepted',
    });
  assert.throws(
    () => service.freeze(actor(), view.draft.id, command(view)),
    /accept all six follow-ups/,
  );
  const first = view.draft.plan!.followUps![0]!;
  assert.throws(
    () =>
      service.reviewFollowUp(actor(), view.draft.id, {
        ...command(view),
        followUp: { ...first, event: 'containment-approval-missing' },
        decision: 'accepted',
      }),
    /not part of the package under review/,
  );
  assert.throws(
    () =>
      service.reviewFollowUp(actor(), view.draft.id, {
        ...command(view),
        followUp: { ...first, elapsedMinutes: 0 },
        decision: 'accepted',
      }),
    /follow-up edit violates/,
  );
  // A reviewer may make a follow-up assessed, with its own questions, action and criterion.
  const edited = structuredClone(first);
  edited.response = 'required';
  edited.expectedActions = ['obtain-isolation-authority'];
  edited.evaluationCriteria = ['obtain-isolation-authority'];
  edited.messages.forEach((message) => (message.questions = ['obtain-isolation-authority']));
  view = service.reviewFollowUp(actor(), view.draft.id, {
    ...command(view),
    followUp: edited,
    decision: 'accepted',
  });
  assert.equal(view.preview!.injects[5]!.followUpOf!.response, 'required');
  for (const followUp of view.draft.plan!.followUps!.slice(1))
    view = service.reviewFollowUp(actor(), view.draft.id, {
      ...command(view),
      followUp,
      decision: 'accepted',
    });
  // A preparation review puts every follow-up back to pending, like the main updates.
  const prepared = service.reviewPreparation(actor(), view.draft.id, {
    ...command(view),
    preparation: { sharedEvidence: [], exercisedPlanSourceId: 'test-plan' },
    roles: view.draft.plan!.roles.map(({ roleId, personIds, briefingEvidence }) => ({
      roleId,
      personIds,
      briefingEvidence,
    })),
  });
  assert.deepEqual(prepared.draft.followUpReviews, Array(6).fill('pending'));
  assert.deepEqual(prepared.draft.reviews, Array(5).fill('pending'));
});

test('a branching exercise releases only chosen follow-ups and its record keeps them with their parent', () => {
  const context = prepareInterpretationRun(
    store,
    true,
    undefined,
    [],
    withFollowUps(),
    generationProfile,
    generationTarget,
    undefined,
    'b',
  );
  const releases = store.exercises.releases(context.runId);
  assert.deepEqual(
    releases.map((release) => release.injectId),
    [
      'position-1',
      'position-1-b',
      'position-2',
      'position-3',
      'position-3-b',
      'position-4',
      'position-5',
      'position-5-b',
    ],
  );
  // The options not chosen never reached any inbox.
  for (const player of ['player-business', 'player-engineering', 'player-it']) {
    const inbox = context.exercises.inbox(store.actor(player)!, 'technical', context.runId);
    assert.equal(inbox.length, 8);
    assert.ok(!JSON.stringify(inbox).includes('FOLLOW_UP_1A'));
    assert.ok(JSON.stringify(inbox).includes('FOLLOW_UP_1B'));
  }
  const view = context.outcomes.review(context.actor, 'technical', context.runId);
  assert.deepEqual(
    view.positions.map((item) => [item.injectPosition, item.followUp, item.responseExpected]),
    [
      [1, false, true],
      [1, true, false],
      [2, false, true],
      [3, false, true],
      [3, true, false],
      [4, false, true],
      [5, false, true],
      [5, true, false],
    ],
  );
  const reports = new RecordReportService(store);
  const snapshot = reports.capture(context.actor, context.runId, randomUUID());
  const report = snapshot.report;
  assert.deepEqual(
    report.objectives.map((objective) => objective.positions),
    [[1], [2, 3], [4, 5]],
  );
  const followUpReleases = report.records.filter(
    (record) => record.kind === 'release' && record.fields.some((f) => f.label === 'followUpOf'),
  );
  assert.deepEqual(
    followUpReleases.map((record) => record.position),
    [1, 3, 5],
  );
  const selections = report.records.filter((record) => record.kind === 'follow-up-selection');
  assert.equal(selections.length, 3);
  assert.deepEqual(
    selections.map((record) => record.fields.find((f) => f.label === 'chosenInjectId')!.value),
    ['position-1-b', 'position-3-b', 'position-5-b'],
  );
  assert.equal(
    selections[0]!.fields.find((f) => f.label === 'recommendation')!.value,
    'No reviewed interpretation; chosen by the facilitator alone.',
  );
  // An acknowledged information-only follow-up is information delivered, not unanswered.
  const acknowledged = report.records.filter(
    (record) =>
      record.kind === 'disposition' &&
      record.fields.find((f) => f.label === 'responseId')!.value === '[no response required]',
  );
  assert.equal(acknowledged.length, 3);
  assert.ok(
    !report.records.some(
      (record) =>
        record.kind === 'disposition' &&
        record.fields.find((f) => f.label === 'responseId')!.value === '[unanswered]',
    ),
  );
  // Each follow-up release has its own clock, once.
  for (const record of followUpReleases)
    assert.equal(record.fields.filter((f) => f.label === 'fictionalExerciseClock').length, 1);
  // The AAR may cite a follow-up choice as a facilitator observation under its own objective.
  const aar = fakeAar(snapshot);
  aar.objectives[0]!.strengths.push({
    id: 'choice-1',
    category: 'facilitator-observation',
    evidence: [
      {
        recordId: selections[0]!.id,
        field: 'rationale',
        quote: selections[0]!.fields.find((f) => f.label === 'rationale')!.value,
      },
    ],
  });
  assert.doesNotThrow(() => validateAar(aar, snapshot));
  aar.objectives[1]!.strengths.push({ ...aar.objectives[0]!.strengths.at(-1)!, id: 'choice-x' });
  assert.throws(() => validateAar(aar, snapshot), /another objective position/);
});

test('a required follow-up takes a team response and closes like a main update', () => {
  const context = prepareInterpretationRun(
    store,
    true,
    undefined,
    [],
    withFollowUps(generationPlan(), true),
    generationProfile,
    generationTarget,
    undefined,
    'b',
  );
  const last = store.exercises.releases(context.runId).at(-1)!;
  assert.equal(last.injectId, 'position-5-b');
  assert.equal(store.outcomes.responses(last.id).length, 1);
  const snapshot = new RecordReportService(store).capture(
    context.actor,
    context.runId,
    randomUUID(),
  );
  const release = snapshot.report.records.find((record) => record.id === last.id)!;
  assert.match(release.fields.find((f) => f.label === 'teamResponse')!.value, /^Required/);
});

test('compiling a package rejects follow-ups once they no longer match their parent decision', () => {
  const view = proposed(withFollowUps());
  const draft = structuredClone(view.draft);
  draft.plan!.positions[0]!.decision = null;
  draft.plan!.positions[1]!.decision = 'containment';
  assert.throws(() => compileGeneratedPackage(draft, generationProfile), /decision update/);
});
