import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import type { Actor, Claim, Entity, Profile } from '../src/contracts/profile.js';
import type {
  PackageDraft,
  PackageDraftView,
  GeneratedPlan,
  ReviewPreparation,
} from '../src/contracts/generation.js';
import type { Review } from '../src/contracts/exercise.js';
import { buildApp } from '../src/server/app.js';
import { Store } from '../src/server/storage.js';
import { GenerationService, packagePlayers } from '../src/server/generation-service.js';
import { IntakeService } from '../src/server/intake-service.js';
import {
  validateGeneratedPlan,
  generationPrompt,
  generationPromptVersionFor,
  expectedActionMatches,
  plainEvidenceText,
  compileGeneratedPackage,
  releasedPromptStart,
  legacyReadingBody,
  objectiveCoverageProblems,
} from '../src/server/generation-content.js';
import {
  generationProfile,
  generationTarget,
  generationPlan,
  internalRubricFixture,
  secondProfile,
  secondTarget,
  secondPlan,
  historicalQuestionPlan,
  legacyPlan,
  withFollowUps,
  saveStoredProposal,
} from './generation-fixture.js';
import { prepareInterpretationRun } from './interpretation-fixture.js';
import { assessFamily } from '../src/server/threat-library.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import { checkReportReferences } from '../src/contracts/record-report.js';
import { codexOutputSchema } from '../src/server/codex-extraction.js';
import {
  GeneratedPlanOutputSchema,
  GeneratedPlanSchema,
  GenerationJobSchema,
  generationProviderSchema,
  generationSchemaVersion,
  playerRoles,
} from '../src/contracts/generation.js';
import { readStored } from '../src/server/validation.js';
import { readPackage } from '../src/server/exercise-validation.js';
import { contentHash } from '../src/server/integrity.js';

let directory: string, app: FastifyInstance, store: Store, service: GenerationService, actor: Actor;
let cookies: Record<string, string>;
const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'ttx-generation-'));
  app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    packageTarget: generationTarget,
    subscriptionEnabled: true,
  });
  store = new Store(join(directory, 'ttx.sqlite'));
  actor = store.loginIdentity('facilitator')!.actor;
  store.transaction(() => store.publishIntakeProfile(structuredClone(generationProfile), actor));
  service = new GenerationService(store, generationTarget, true);
  const codes = {
    ...JSON.parse(readFileSync(join(directory, 'demo-access.json'), 'utf8')),
    ...JSON.parse(readFileSync(join(directory, 'package-player-access.json'), 'utf8')),
  };
  cookies = {};
  for (const [username, accessCode] of Object.entries(codes)) {
    const response = await app.inject({
      method: 'POST',
      url: '/api/session',
      headers,
      payload: { username, accessCode },
    });
    assert.equal(response.statusCode, 200, response.body);
    cookies[username] = `ttx_session=${response.cookies[0]!.value}`;
  }
});
afterEach(async () => {
  store.close();
  await app.close();
  rmSync(directory, { recursive: true, force: true });
});
function query(url: string, payload?: object, username = 'facilitator', approval?: string) {
  return app.inject({
    method: payload ? 'POST' : 'GET',
    url,
    headers: {
      ...headers,
      cookie: cookies[username] ?? '',
      ...(approval && { 'x-ttx-ai-review': approval }),
    },
    ...(payload ? { payload } : {}),
  });
}
function binding() {
  const { profileId, profileRevisionId, profileHash } = generationTarget;
  return { profileId, profileRevisionId, profileHash, commandId: randomUUID() };
}
function command(view: PackageDraftView) {
  return {
    commandId: randomUUID(),
    expectedRevision: view.draft.revision,
    expectedHash: view.hash,
  };
}
function proposed(plan: unknown = withFollowUps()): PackageDraftView {
  const queued = service.generate(actor, binding());
  assert.equal(service.claim()?.id, queued.draft.id);
  service.complete({
    id: queued.draft.id,
    failed: false,
    output: plan,
    inputTokens: 100,
    outputTokens: 50,
  });
  return service.get(actor, queued.draft.id);
}
// The five-update shape stored before ADR-055, for cases about main updates only.
function stored(plan: GeneratedPlan = generationPlan()): PackageDraftView {
  const queued = service.generate(actor, binding());
  assert.equal(service.claim()?.id, queued.draft.id);
  saveStoredProposal(store, queued.draft.id, plan);
  return service.get(actor, queued.draft.id);
}
function acceptAll(view: PackageDraftView): PackageDraftView {
  for (const position of view.draft.plan!.positions)
    view = service.review(actor, view.draft.id, {
      ...command(view),
      position,
      decision: 'accepted',
    });
  for (const followUp of view.draft.plan!.followUps ?? [])
    view = service.reviewFollowUp(actor, view.draft.id, {
      ...command(view),
      followUp,
      decision: 'accepted',
    });
  return view;
}
function preparationCommand(view: PackageDraftView): ReviewPreparation {
  return {
    ...command(view),
    preparation: {
      sharedEvidence: [{ claimId: 'shared-route', status: 'fact' }],
      exercisedPlanSourceId: 'test-plan',
    },
    roles: view.draft.plan!.roles.map(({ roleId, personIds, briefingEvidence }) => ({
      roleId,
      personIds: [...personIds],
      briefingEvidence: [
        ...briefingEvidence,
        ...(roleId === 'internal-it' ? [{ claimId: 'restore', status: 'unknown' as const }] : []),
      ],
    })),
  };
}

test('preparation review invalidates every acceptance persists and rejects stale or frozen edits', async () => {
  let view = acceptAll(proposed());
  const old = command(view);
  const input = preparationCommand(view);
  const profileBefore = store.profile(
    generationTarget.profileId,
    generationTarget.profileRevisionId,
  );
  const url = `/api/packages/${view.draft.id}/preparation`;
  assert.equal((await query(url, input, 'player-it')).statusCode, 403);
  const response = await query(url, input);
  assert.equal(response.statusCode, 200, response.body);
  view = response.json();
  assert.deepEqual(view.draft.reviews, Array(5).fill('pending'));
  assert.equal((await query(url, input)).json().draft.revision, view.draft.revision);
  assert.equal((await query(url, { ...input, commandId: randomUUID() })).statusCode, 409);
  assert.throws(() => service.freeze(actor, view.draft.id, old), /changed/);
  assert.throws(() => service.freeze(actor, view.draft.id, command(view)), /accept all five/);
  assert.deepEqual(
    store.profile(generationTarget.profileId, generationTarget.profileRevisionId),
    profileBefore,
  );
  assert.equal(view.preview!.briefing.gaps[0]!.disposition, 'exercise-assumption');
  assert.match(
    view.preview!.briefing.gaps[0]!.description,
    /Synthetic draft BCP.*proposals are not approvals/,
  );
  assert.match(view.preview!.roles[2]!.briefing, /Not confirmed in the records: Restore test/);
  assert.ok(!view.preview!.injects[0]!.roleBodies![2]!.body.includes('IT_ONLY'));
  assert.ok(view.preview!.injects[0]!.groundingClaimIds!.includes('it'));
  view = acceptAll(view);
  view = service.freeze(actor, view.draft.id, command(view));
  assert.equal((await query(url, preparationCommand(view))).statusCode, 409);
  const reopened = new Store(join(directory, 'ttx.sqlite'));
  try {
    assert.deepEqual(reopened.generation.get(view.draft.id)!.draft.preparation, input.preparation);
  } finally {
    reopened.close();
  }
});

test('the internal rubric follows the queued wording from worker prompt to each role and criterion', () => {
  const { profile, target, output } = internalRubricFixture();
  store.transaction(() => store.publishIntakeProfile(profile, actor));
  service = new GenerationService(store, target, true);

  const request = { ...target, commandId: randomUUID() };
  const review = service.preview(actor, request);
  const queued = service.generate(actor, request).draft;
  assert.equal(queued.branchWordingVersion, 'decision-evidence-6');
  assert.equal(queued.schemaVersion, generationSchemaVersion);
  function complete(draft: PackageDraft, proposal = output) {
    const job = readStored(GenerationJobSchema, service.claim());
    assert.equal(job.id, draft.id);
    assert.equal(job.branchWordingVersion, draft.branchWordingVersion);
    assert.equal(job.schemaVersion, draft.schemaVersion);
    if (job.id === queued.id)
      assert.equal(
        JSON.stringify(codexOutputSchema(generationProviderSchema(job.familyId, job.profile, job))),
        review.outputSchema,
      );
    const prompt = generationPrompt(
      job.profile,
      job.target,
      job.familyId,
      job.branchWordingVersion,
    );
    const version = generationPromptVersionFor(job.profile, job.familyId, job.branchWordingVersion);
    assert.ok(
      service.complete({
        id: job.id,
        failed: false,
        output: proposal,
        inputTokens: 1,
        outputTokens: 1,
      }).saved,
    );
    const pkg = service.get(actor, job.id).preview!;
    const questions = pkg.injects
      .flatMap((i) => i.roleBodies!.map((r) => r.body.split('Discussion:\n')[1] ?? ''))
      .join('\n');
    const criteria = pkg.injects.flatMap((i) => i.evaluationCriteria ?? []).join('\n');
    for (const item of proposal.positions) {
      const inject = pkg.injects.find((i) => i.id === 'position-' + item.position)!;
      for (const [index, key] of item.expectedActions.entries()) {
        const action = inject.expectedActions![index]!;
        assert.ok(expectedActionMatches(key, action));
        assert.ok(prompt.includes(action));
        assert.ok(
          prompt.includes(inject.evaluationCriteria![item.evaluationCriteria.indexOf(key)]!),
        );
      }
    }
    return { prompt, version, questions, criteria, pkg };
  }
  const withPrivacy = structuredClone(output);
  const first = withPrivacy.positions[0]!;
  first.messages
    .find((m) => m.roleId === 'business-leadership')!
    .questions.push('check-personal-data');
  first.expectedActions.push('check-personal-data');
  first.evaluationCriteria.push('check-personal-data');
  for (const position of [withPrivacy.positions[1]!, withPrivacy.positions[3]!]) {
    position.messages
      .find((m) => m.roleId === 'engineering-projects')!
      .questions.push('verify-contact-route');
    position.expectedActions.push('verify-contact-route');
    position.evaluationCriteria.push('verify-contact-route');
  }
  assert.doesNotThrow(() => validateGeneratedPlan(withPrivacy, profile, target));
  const supplier = withFollowUps(generationPlan());
  supplier.positions[0]!.messages[0]!.questions.push('check-personal-data');
  assert.throws(
    () =>
      validateGeneratedPlan(
        supplier,
        generationProfile,
        generationTarget,
        true,
        queued.branchWordingVersion,
      ),
    /family's questions/,
  );
  const current = complete(queued, withPrivacy);
  assert.equal(current.version, 'internal-support-6-scope-1');
  assert.match(current.prompt, /A contact route does not establish permission/);
  assert.doesNotMatch(current.prompt, /The contact list says who may approve/);
  assert.match(
    generationPrompt(profile, target, undefined, 'decision-evidence-5'),
    /The contact list says who may approve/,
  );
  assert.equal(current.prompt, generationPrompt(profile, target));
  assert.match(current.prompt, /B\.21\.4: practise who would decide/);
  assert.match(current.prompt, /BEFORE or AT the decision, not only in an optional branch/);
  assert.match(current.prompt, /backup-protection instruction, including its trigger/);
  assert.match(current.prompt, /Preserve qualifications like "where possible"/);
  assert.match(current.questions, /Which connections, if any, should we restrict\?/);
  assert.equal(current.pkg.injects[1]!.title, 'Should we restrict any connections?');
  const scope = current.pkg.injects[1]!;
  const operations = scope.roleBodies!.find((r) => r.roleId === 'engineering-projects')!;
  const contact = 'Who would you contact for a decision on restricting connections, and how?';
  assert.ok(operations.body.includes(contact));
  assert.match(operations.body, /How would you check their identity\? What if they do not reply\?/);
  assert.match(
    scope.evaluationCriteria!.join(' '),
    /identity check and a fallback if the decision maker/,
  );
  assert.ok(current.prompt.includes(contact));
  const shown = 'A customer asks for a call back.\n' + operations.body;
  assert.equal(
    releasedPromptStart({ ...queued, plan: withPrivacy }, scope, operations.roleId, shown),
    shown.indexOf('Discussion:\n'),
  );
  assert.ok(
    current.pkg.injects[3]!.roleBodies!.some((r) => r.body.includes('Who will you contact, how')),
  );
  assert.match(current.prompt, /opening briefingEvidence ONLY.*Do not repeat/);
  assert.match(
    current.prompt,
    /duty and escalation trigger in business-leadership briefingEvidence/,
  );
  assert.match(current.prompt, /check-personal-data of business-leadership only, at update 1/);
  assert.match(current.prompt, /alongside the support link in internal-it briefingEvidence/);
  assert.match(current.prompt, /validate-engineering-integrity of internal-it only, at update 5/);
  assert.match(current.prompt, /Do not repeat the team's discussion question/);
  const privacy = 'Who would you ask to check whether personal data is affected, and when?';
  assert.deepEqual(
    current.pkg.injects[0]!.roleBodies!.filter((r) => r.body.includes(privacy)).map(
      (r) => r.roleId,
    ),
    ['business-leadership'],
  );
  assert.match(current.criteria, /An outage alone does not establish a breach/);
  assert.match(current.questions, /Who decides what work can continue/);
  assert.match(current.questions, /Who checks the recovered work before use/);
  assert.doesNotMatch(current.questions, /who can approve reconnecting|Merlion|ClassHub/);
  assert.match(current.criteria, /internet access.*backup rule triggered by suspicion/);
  assert.match(current.criteria, /latest copy.*not who will check/);
  assert.match(current.criteria, /Asking for confirmation is not receiving it/);
  assert.match(
    current.criteria,
    /off the live network where possible.*Consultation is not approval/,
  );
  assert.match(current.criteria, /checks before reconnection from approval for normal use/);

  // A worker starting after an upgrade must not change an earlier request's rubric.
  const oldContact: PackageDraft = {
    ...queued,
    id: 'before-contact-clarification',
    branchWordingVersion: 'decision-evidence-4',
  };
  delete oldContact.schemaVersion;
  store.transaction(() => store.generation.save(oldContact, 'generation-requested'));
  const v4 = complete(oldContact, withPrivacy);
  assert.equal(v4.version, 'internal-support-4-scope-1');
  assert.ok(!v4.prompt.includes(contact));
  assert.ok(
    v4.pkg.injects[1]!.roleBodies!.some((r) => r.body.includes('Who will you contact, how')),
  );
  assert.match(v4.criteria, /Uses the contact plan without treating a planned call as a reply/);
  const previous: PackageDraft = {
    ...queued,
    id: 'previous-job',
    branchWordingVersion: 'decision-evidence-3',
  };
  assert.throws(
    () => compileGeneratedPackage({ ...previous, plan: withPrivacy }, profile),
    /family's questions/,
  );
  store.transaction(() => store.generation.save(previous, 'generation-requested'));
  const v3 = complete(previous);
  assert.equal(v3.version, 'internal-support-3-scope-1');
  assert.match(v3.questions, /when\? Who decides, who acts/);
  assert.equal(v3.pkg.injects[1]!.title, 'What needs to be disconnected?');
  assert.match(
    v3.criteria,
    /Permission to restore or reconnect does not by itself authorise normal use/,
  );
  assert.doesNotMatch(v3.prompt, /check-personal-data|Which connections, if any/);
  const earlier: PackageDraft = {
    ...queued,
    id: 'earlier-job',
    branchWordingVersion: 'decision-evidence-2',
  };
  store.transaction(() => store.generation.save(earlier, 'generation-requested'));
  const legacy = complete(earlier);
  assert.equal(legacy.version, 'internal-support-2-scope-1');
  assert.match(legacy.questions, /who can approve reconnecting/);
  assert.doesNotMatch(legacy.prompt, /Who decides, who acts|B\.21\.4: practise/);
  assert.doesNotMatch(legacy.criteria, /Consultation is not approval/);
});

test('a confirmed five-answer intake alone can reach a locked internal exercise', () => {
  const intake = new IntakeService(store);
  const initial = intake.create(actor, {
    commandId: randomUUID(),
    synthetic: true,
    organisationName: 'Practice bookings team',
    exerciseAim: 'Agree who checks the bookings before staff resume work.',
  });
  const practice = intake.answer(actor, initial.draft.id, {
    commandId: randomUUID(),
    expectedRevision: initial.draft.revision,
    expectedHash: initial.contentHash,
    synthetic: true,
    reviewedAnswers: true,
    answers: {
      service: 'Bookings',
      system: 'Booking files',
      support: 'IT and security',
      business: 'Front desk',
      decision: 'Duty manager',
    },
  });
  const confirmed = intake.confirm(actor, initial.draft.id, {
    commandId: randomUUID(),
    expectedRevision: practice.draft.revision,
    expectedHash: practice.contentHash,
    acknowledgeUncertainties: true,
  });
  const { profile, contentHash } = confirmed.profile;
  const target = {
    profileId: profile.profileId,
    profileRevisionId: profile.revisionId,
    profileHash: contentHash,
    reviewRevision: confirmed.intake.draft.revision,
    reviewHash: confirmed.intake.contentHash,
  };
  // Existing installations can pin the confirmation itself. New exports pin its input.
  assert.deepEqual(new GenerationService(store, target, true).context(actor).target, target);
  const exported = intake.packageTarget(actor, initial.draft.id);
  service = new GenerationService(store, exported, true);
  for (const stale of [
    { ...exported, reviewHash: confirmed.intake.contentHash },
    { ...exported, reviewRevision: initial.draft.revision, reviewHash: initial.contentHash },
  ]) {
    assert.throws(() => new GenerationService(store, stale, true).context(actor), /source review/);
    assert.throws(() => service.requireTarget(actor, stale), /source review/);
  }
  const { id } = service.generate(actor, { ...exported, commandId: randomUUID() }).draft;
  assert.equal(service.claim()?.id, id);
  const output = withFollowUps(generationPlan(target));
  const { claims, entities } = profile.environment!;
  const [dependency, support] = claims;
  output.facilitatorSupplierIds = [];
  output.scenario.referenceClaimId = null;
  output.scenario.serviceId = dependency!.subjectId;
  output.scenario.systemId = dependency!.objectId!;
  const people = {
    'business-leadership': 'Duty manager',
    'engineering-projects': 'Front desk',
    'internal-it': 'IT and security',
  };
  for (const role of output.roles) {
    role.personIds = [entities.find((e) => e.name === people[role.roleId])!.id];
    role.briefingEvidence = [
      { claimId: (role.roleId === 'internal-it' ? support : dependency)!.id, status: 'fact' },
    ];
  }
  for (const update of [...output.positions, ...output.followUps!]) {
    update.facilitatorNotes = ['simulation-only'];
    for (const message of update.messages)
      message.evidence = [{ claimId: dependency!.id, status: 'fact' }];
  }
  assert.ok(
    service.complete({ id, failed: false, output, inputTokens: 10, outputTokens: 5 }).saved,
  );
  const reviewed = acceptAll(service.get(actor, id));
  const frozen = service.freeze(actor, id, command(reviewed));
  assert.ok(frozen.draft.runId);
  assert.match(frozen.preview!.briefing.references.join(' '), /Response practice.*No written plan/);
});

function practiceContext() {
  const profile = structuredClone(generationProfile);
  profile.profileId = 'test-guided-practice';
  profile.exerciseAim = 'Check who approves a temporary workaround.';
  profile.sources = profile.sources.filter((source) => source.kind === 'setup');
  const target = {
    ...generationTarget,
    profileId: profile.profileId,
    profileHash: contentHash(JSON.stringify(profile)),
  };
  return { profile, target };
}

test('preparation without a plan binds shared evidence and role edits as response practice', () => {
  const { profile, target } = practiceContext();
  store.transaction(() => store.publishIntakeProfile(profile, actor));
  service = new GenerationService(store, target, true);
  const { id } = service.generate(actor, { ...target, commandId: randomUUID() }).draft;
  assert.equal(service.claim()?.id, id);
  const output = withFollowUps(generationPlan(target));
  assert.ok(
    service.complete({ id, failed: false, output, inputTokens: 10, outputTokens: 5 }).saved,
  );
  let view = service.get(actor, id);
  assert.equal(view.draft.preparation?.exercisedPlanSourceId, null);
  assert.match(view.preview!.briefing.references.join(' '), /Response practice.*No written plan/);
  assert.doesNotMatch(view.preview!.briefing.common, /Starting the response plan/);
  view = acceptAll(view);
  const input = preparationCommand(view);
  input.preparation.exercisedPlanSourceId = 'test-source';
  assert.throws(() => service.reviewPreparation(actor, id, input), /plan source/);
  input.preparation.exercisedPlanSourceId = null;
  view = service.reviewPreparation(actor, id, input);
  assert.deepEqual(view.draft.reviews, Array(5).fill('pending'));
  assert.deepEqual(view.draft.followUpReviews, Array(6).fill('pending'));
  assert.throws(() => service.freeze(actor, id, command(view)), /accept all five/);
  view = acceptAll(view);
  view = service.freeze(actor, id, command(view));
  assert.deepEqual(view.draft.preparation, input.preparation);
  assert.match(view.preview!.briefing.references.join(' '), /SHARED_ROUTE/);
  assert.ok(!JSON.stringify(view.preview).includes(profile.exerciseAim!));
  assert.ok(!view.preview!.briefing.gaps.some((gap) => gap.id === 'plan-being-exercised'));
  assert.match(view.preview!.roles[2]!.briefing, /Not confirmed in the records: Restore test/);
});

test('the optional exercise aim is planning data, not a replacement objective', () => {
  const { profile, target } = practiceContext();
  const prompt = generationPrompt(profile, target);
  const [instructions, packet] = prompt.split('CONFIRMED PROFILE PACKET: ');
  assert.equal(JSON.parse(packet!).exerciseAim, profile.exerciseAim);
  assert.ok(!instructions!.includes(profile.exerciseAim!));
  assert.match(instructions!, /planning priority/);
  assert.match(instructions!, /No written plan was supplied/);
  assert.ok(instructions!.includes('Objectives are ' + generationPlan().objectives.join(', ')));
});

test('exercise notes inform generation but are not claims, instructions or participant evidence', () => {
  const { profile, target } = practiceContext();
  const baseVersion = generationPromptVersionFor(profile);
  const detail = 'Exclude the fictional subscriptions desk.';
  profile.exerciseNotes = [
    { topic: 'exclusions', status: 'reported', detail },
    { topic: 'timing', status: 'private' },
  ];
  target.profileHash = contentHash(JSON.stringify(profile));
  const [rules, data] = generationPrompt(profile, target).split('CONFIRMED PROFILE PACKET: ');
  assert.equal(generationPromptVersionFor(profile), baseVersion + '-scope-1');
  assert.match(rules!, /Respect exclusions/);
  assert.ok(!rules!.includes(detail));
  const packet = JSON.parse(data!);
  assert.deepEqual(packet.exerciseNotes, profile.exerciseNotes);
  assert.ok(!JSON.stringify(packet.environment).includes(detail));
  const run = prepareInterpretationRun(
    store,
    false,
    undefined,
    [],
    withFollowUps(generationPlan(target)),
    profile,
    target,
  );
  const pkg = run.exercises.review(run.actor, 'technical', run.runId).package;
  assert.ok(!JSON.stringify(pkg).includes(detail));
  assert.ok(!JSON.stringify(pkg).includes('exerciseNotes'));
});

test('response practice retains the released profile gap in the exercise record', () => {
  const { profile, target } = practiceContext();
  const plan = withFollowUps(generationPlan(target));
  const gap = { claimId: 'restore', status: 'unknown' as const };
  plan.positions[0]!.messages[0]!.evidence.push(gap);
  const run = prepareInterpretationRun(store, true, undefined, [], plan, profile, target);
  const { report } = new RecordReportService(store).capture(run.actor, run.runId, randomUUID());
  const release = report.records.find((item) => item.kind === 'release')!;
  assert.deepEqual(
    release.fields
      .filter((field) => field.label.startsWith('releasedProfileGap.'))
      .map((field) => field.value),
    [plainEvidenceText(gap, profile)],
  );
  checkReportReferences(report);
});

test('preparation rejects invalid plan source role coverage and changed knowledge states', async () => {
  const view = proposed();
  const url = `/api/packages/${view.draft.id}/preparation`;
  for (const id of [null, 'not-a-source', 'test-source']) {
    const input = preparationCommand(view);
    input.preparation.exercisedPlanSourceId = id;
    assert.equal((await query(url, input)).statusCode, 400);
  }
  for (const claimId of ['missing', 'restore', 'target', 'comparison']) {
    const input = preparationCommand(view);
    input.preparation.sharedEvidence = [{ claimId, status: 'fact' }];
    assert.equal((await query(url, input)).statusCode, 400);
  }
  const rolePromotion = preparationCommand(view);
  rolePromotion.roles[2]!.briefingEvidence = [{ claimId: 'restore', status: 'fact' }];
  assert.equal((await query(url, rolePromotion)).statusCode, 400);
  const missingRole = preparationCommand(view);
  missingRole.roles[2] = missingRole.roles[0]!;
  assert.equal((await query(url, missingRole)).statusCode, 409);
  assert.equal(service.get(actor, view.draft.id).draft.revision, view.draft.revision);
});

test('preparation corrects person assignments, resets acceptance and rejects invalid people', async () => {
  let view = acceptAll(proposed());
  const url = `/api/packages/${view.draft.id}/preparation`;
  const swap = preparationCommand(view);
  swap.roles.find((role) => role.roleId === 'business-leadership')!.personIds = ['imran'];
  swap.roles.find((role) => role.roleId === 'internal-it')!.personIds = ['ethan'];
  const response = await query(url, swap);
  assert.equal(response.statusCode, 200, response.body);
  view = response.json();
  assert.deepEqual(view.draft.reviews, Array(5).fill('pending'));
  assert.deepEqual(
    view.draft.plan!.roles.map((role) => [role.roleId, role.personIds]),
    [
      ['business-leadership', ['imran']],
      ['engineering-projects', ['nadia']],
      ['internal-it', ['ethan']],
    ],
  );
  const briefing = (id: string) => view.preview!.roles.find((role) => role.id === id)!.briefing;
  assert.match(briefing('business-leadership'), /^You represent Imran\./);
  assert.match(briefing('internal-it'), /^You represent Ethan\./);
  // Duplicated, non-person, unknown and empty assignments are refused without a new revision.
  for (const personIds of [['nadia'], ['fs'], ['missing'], []]) {
    const input = preparationCommand(view);
    input.roles.find((role) => role.roleId === 'business-leadership')!.personIds = personIds;
    assert.equal((await query(url, input)).statusCode, 400);
  }
  assert.equal(service.get(actor, view.draft.id).draft.revision, view.draft.revision);
  view = acceptAll(view);
  view = service.freeze(actor, view.draft.id, command(view));
  assert.equal((await query(url, preparationCommand(view))).statusCode, 409);
});
test('preparation shared references do not disclose other role knowledge or future injects', async () => {
  let view = proposed();
  view = service.reviewPreparation(actor, view.draft.id, preparationCommand(view));
  view = acceptAll(view);
  view = service.freeze(actor, view.draft.id, command(view));
  const root = `/api/tracks/technical/runs/${view.draft.runId}`;
  for (const player of packagePlayers) {
    const response = await query(`${root}/briefing`, undefined, player.actorId);
    assert.equal(response.statusCode, 200);
    const briefing = response.json();
    assert.match(briefing.references.join(' '), /SHARED_ROUTE/);
    assert.match(
      briefing.references.join(' '),
      /Use Synthetic draft BCP.*proposals are not approvals/,
    );
    assert.doesNotMatch(
      briefing.references.join(' ') + briefing.common,
      /IT_ONLY|ENGINEERING_ONLY|LEADERSHIP_ONLY|restore-tested/,
    );
    assert.doesNotMatch(response.body, /simulated user report|evaluationCriteria/);
    assert.deepEqual((await query(`${root}/inbox`, undefined, player.actorId)).json(), []);
  }
  const markers = ['LEADERSHIP_ONLY', 'ENGINEERING_ONLY', 'IT_ONLY'];
  for (const [index, player] of packagePlayers.entries()) {
    const response = await query(`${root}/briefing`, undefined, player.actorId);
    assert.ok(response.body.includes(markers[index]!));
    for (const other of markers.filter((_, i) => i !== index))
      assert.ok(!response.body.includes(other));
    if (player.actorId === 'player-it')
      assert.match(response.body, /Not confirmed in the records: Restore test/);
    else assert.doesNotMatch(response.body, /restore-tested/);
  }
});
function database(fn: (db: DatabaseSync) => void) {
  const db = new DatabaseSync(join(directory, 'ttx.sqlite'));
  try {
    fn(db);
  } finally {
    db.close();
  }
}

test('generation binding rejects every non-pinned profile ID revision and hash', async () => {
  assert.equal((await query('/api/profiles')).json()[0].profileId, generationTarget.profileId);
  assert.equal((await query('/api/packages/example', binding())).statusCode, 409);
  for (const changed of [
    { profileId: 'example-sme-01' },
    { profileRevisionId: 'profile-r1' },
    { profileHash: 'a'.repeat(64) },
  ]) {
    const input = { ...binding(), ...changed };
    // Missing AI approval also returns 409. Reject the wrong profile before any preview or queue.
    for (const url of ['/api/packages/preview', '/api/packages']) {
      const response = await query(url, input);
      assert.equal(response.statusCode, 409);
      assert.equal(response.json().error.code, 'PACKAGE_CONFLICT');
    }
  }
  assert.equal(store.generation.list().length, 0);
  const url = '/api/packages';
  const input = binding();
  assert.equal((await query(url, input)).statusCode, 409);
  assert.equal((await query(url + '/preview', input, 'player-it')).statusCode, 403);
  const result = await query(url + '/preview', input);
  assert.equal(result.statusCode, 200, result.body);
  const preview = result.json();
  assert.equal(preview.operation, 'exercise');
  assert.equal(preview.destination, 'subscription');
  assert.match(preview.data, /Engineering service/);
  assert.equal((await query(url, binding(), 'facilitator', preview.hash)).statusCode, 409);
  assert.equal(store.generation.list().length, 0);
  assert.equal((await query(url, input, 'facilitator', preview.hash)).statusCode, 200);
  assert.equal((await query(url, input, 'facilitator', preview.hash)).statusCode, 200);
  assert.equal(store.generation.list().length, 1);
  const job = service.claim()!;
  assert.equal(
    preview.prompt,
    generationPrompt(job.profile, job.target, job.familyId, job.branchWordingVersion),
  );
});
test('generation requires the exact current confirmation', () => {
  database((db) =>
    db.prepare('DELETE FROM confirmations WHERE profile_id=?').run(generationTarget.profileId),
  );
  assert.throws(
    () => service.generate(actor, binding()),
    /confirm that the selected profile is still the current version/,
  );
  store.saveConfirmation(
    generationTarget.profileId,
    generationTarget.profileRevisionId,
    'a'.repeat(64),
    actor,
  );
  assert.throws(
    () => service.generate(actor, binding()),
    /confirm that the selected profile is still the current version/,
  );
  database((db) => {
    db.prepare('UPDATE confirmations SET content_hash=? WHERE profile_id=?').run(
      generationTarget.profileHash,
      generationTarget.profileId,
    );
    db.exec('PRAGMA foreign_keys=OFF');
    db.prepare('UPDATE profiles SET current_revision=? WHERE id=?').run(
      'later-revision',
      generationTarget.profileId,
    );
  });
  assert.throws(
    () => service.generate(actor, binding()),
    /confirm that the selected profile is still the current version/,
  );
});
test('generation provider binding cannot substitute a different profile', () => {
  const plan = generationPlan();
  plan.profileHash = 'a'.repeat(64);
  assert.throws(() => validateGeneratedPlan(plan, generationProfile, generationTarget), /binding/);
});
test('generation authority requires facilitator profile membership and draft ownership', () => {
  const view = proposed();
  const other: Actor = {
    id: 'other-reviewer',
    displayName: 'Other test reviewer',
    role: 'facilitator',
  };
  store.addActor(other, other.id, 'a'.repeat(64));
  assert.throws(() => service.generate(other, binding()), /cannot use that confirmed profile/);
  database((db) =>
    db.prepare('INSERT INTO reviewers VALUES (?,?)').run(other.id, generationTarget.profileId),
  );
  assert.throws(() => service.get(other, view.draft.id), /cannot read that package draft/);
  // Role checks must not be replaced by owner/profile membership alone.
  assert.throws(
    () => service.get({ ...actor, role: 'participant' }, view.draft.id),
    /facilitator-only/,
  );
});
test('generation rejects invented and incorrectly typed entities', () => {
  const changes: ((plan: GeneratedPlan) => void)[] = [
    (p) => {
      p.roles[0]!.personIds = ['invented-person'];
    },
    (p) => {
      p.roles[0]!.personIds = ['fs'];
    },
    (p) => {
      p.scenario.systemId = 'invented-system';
    },
    (p) => {
      p.scenario.serviceId = 'invented-service';
    },
    (p) => {
      p.facilitatorSupplierIds[0] = 'invented-supplier';
    },
  ];
  for (const change of changes) {
    const plan = generationPlan();
    change(plan);
    assert.throws(
      () => validateGeneratedPlan(plan, generationProfile, generationTarget),
      /organisation reference/,
    );
  }
});
test('generation rejects unknown claims and knowledge-state promotion', () => {
  for (const claimId of ['not-in-profile', 'restore', 'comparison', 'target']) {
    const plan = generationPlan();
    plan.positions[0]!.messages[0]!.evidence = [{ claimId, status: 'fact' }];
    assert.throws(
      () => validateGeneratedPlan(plan, generationProfile, generationTarget),
      /claim|knowledge state/,
    );
  }
  const plan = generationPlan();
  plan.positions[0]!.messages[0]!.evidence = [
    { claimId: 'restore', status: 'unknown' },
    { claimId: 'comparison', status: 'conflict' },
    { claimId: 'target', status: 'proposal' },
  ];
  const view = proposed(withFollowUps(plan));
  const text = view.preview!.injects[0]!.roleBodies![0]!.body;
  assert.match(text, /Not confirmed in the records: Restore test for TE-FS01/);
  assert.match(text, /The records disagree: Recovery time target for Engineering service/);
  assert.match(text, /Proposed, not confirmed: Target time to resume Engineering service: 4 hours/);
  assert.doesNotMatch(text, /UNKNOWN \/|CONFLICT \/|PROPOSAL \/|restore-tested|rto-hours/);
});
test('generation bounded schema rejects agent alerts corrupt backups arbitrary prose and branches', () => {
  for (const event of ['agent-alert', 'backups-corrupt', 'successful-restoration']) {
    const plan = generationPlan();
    Object.assign(plan.positions[0]!, { event });
    assert.throws(() => validateGeneratedPlan(plan, generationProfile, generationTarget), /schema/);
  }
  for (const extra of [
    { body: 'An invented supplier reported backup corruption.' },
    { branches: [] },
  ]) {
    const plan = generationPlan();
    Object.assign(plan.positions[0]!, extra);
    assert.throws(() => validateGeneratedPlan(plan, generationProfile, generationTarget), /schema/);
  }
});
test('generation provider schema omits unsupported uniqueness but the application still rejects duplicates', () => {
  assert.ok(!JSON.stringify(codexOutputSchema(GeneratedPlanSchema)).includes('uniqueItems'));
  assert.ok(JSON.stringify(GeneratedPlanSchema).includes('uniqueItems'));
  const plan = generationPlan();
  plan.objectives[1] = plan.objectives[0]!;
  assert.throws(() => validateGeneratedPlan(plan, generationProfile, generationTarget), /schema/);
});
test('generation enforces pathway dependency reference time suppliers role coverage and decision sequence', () => {
  const changed = (edit: (claims: Claim[], entities: Entity[]) => void) => {
    const profile = structuredClone(generationProfile);
    edit(profile.environment!.claims, profile.environment!.entities);
    return profile;
  };
  const fails = (profile: Profile, pattern: RegExp, plan = generationPlan()) =>
    assert.throws(() => validateGeneratedPlan(plan, profile, generationTarget), pattern);
  // A pathway hop cannot rest on an assumption or proposal; an unknown cannot name a target.
  for (const status of ['assumption', 'proposal'] as const)
    fails(
      changed((claims) => (claims.find((c) => c.id === 'dependency')!.status = status)),
      /depend on the target system through a confirmed fact/,
    );
  // Names carry no authority: renamed entities with the same links remain valid.
  const renamed = changed((_, entities) => {
    for (const item of entities) item.name = 'Renamed ' + item.id;
  });
  assert.doesNotThrow(() => validateGeneratedPlan(generationPlan(), renamed, generationTarget));
  const at = new Date().toISOString();
  const draft: PackageDraft = {
    id: 'package-renamed-test',
    ownerId: actor.id,
    revision: 2,
    target: generationTarget,
    status: 'review',
    plan: generationPlan(),
    reviews: Array(5).fill('pending'),
    error: null,
    createdAt: at,
    updatedAt: at,
    runId: null,
    frozenPackageHash: null,
    inputTokens: null,
    outputTokens: null,
  };
  const notes = compileGeneratedPackage(draft, renamed)
    .injects.map((inject) => inject.facilitatorNotes)
    .join('\n');
  assert(notes.includes('endpoint-agent alert for Renamed fs.'));
  assert(!notes.includes('TE-FS01'));
  // Unknown monitoring still permits the note, but it must not present monitoring as absent.
  const unknownMonitoring = changed((claims) =>
    claims.push({
      ...claims.find((c) => c.id === 'restore')!,
      id: 'fs-monitoring',
      predicate: 'monitored-by',
    }),
  );
  const unknownNotes = compileGeneratedPackage(draft, unknownMonitoring)
    .injects.map((inject) => inject.facilitatorNotes)
    .join('\n');
  assert(
    unknownNotes.includes(
      'endpoint-agent alert for TE-FS01. The confirmed profile does not confirm any current monitoring for it.',
    ),
  );
  assert(!/records no|missing current|no current monitoring/.test(unknownNotes));
  // Each supplier needs its own confirmed link to the mapped pathway.
  fails(
    changed((claims) =>
      claims.splice(
        claims.findIndex((c) => c.id === 'fs-support'),
        1,
      ),
    ),
    /supplier needs a confirmed/,
  );
  fails(
    changed((claims) => (claims.find((c) => c.id === 'vpn-monitor')!.status = 'proposal')),
    /supplier needs a confirmed/,
  );
  fails(
    changed((claims) => (claims.find((c) => c.id === 'vpn-access')!.status = 'assumption')),
    /supplier needs a confirmed/,
  );
  // The reference must be a confirmed, real calendar ISO-8601 time with an offset.
  for (const value of [
    'Monday 28 September 2026, 09:00',
    '2026-09-28T09:00:00',
    '2026-13-45T09:00:00+08:00',
    '2026-02-30T09:00:00+08:00',
    'Reference 2026-02-29T09:00+08:00',
  ])
    fails(
      changed((claims) => (claims.find((c) => c.id === 'reference')!.value = value)),
      /reference-time claim/,
    );
  fails(
    changed((claims) => (claims.find((c) => c.id === 'reference')!.status = 'proposal')),
    /reference-time claim/,
  );
  // The no-alert note is only true for an unmonitored target.
  fails(
    changed((claims) =>
      claims.push({
        ...claims.find((c) => c.id === 'vpn-monitor')!,
        id: 'fs-monitor',
        subjectId: 'fs',
      }),
    ),
    /no-agent-alert note requires/,
  );
  // Historical drafts may predate name matching, but the same ID was never valid twice.
  const repeated = generationPlan();
  repeated.roles[1]!.personIds = [...repeated.roles[0]!.personIds];
  fails(generationProfile, /A named person cannot/, repeated);
  assert.throws(
    () => compileGeneratedPackage({ ...draft, plan: repeated }, generationProfile),
    /A named person cannot/,
  );
  const changes: ((p: GeneratedPlan) => void)[] = [
    (p) => {
      p.scenario.referenceClaimId = 'it';
    },
    (p) => {
      p.roles[1]!.roleId = 'business-leadership';
    },
    (p) => {
      p.positions[1]!.messages[1]!.roleId = 'business-leadership';
    },
    (p) => {
      p.positions[0]!.decision = null;
    },
    (p) => {
      p.positions[1]!.elapsedMinutes = 0;
    },
    (p) => {
      p.positions[1]!.evaluationCriteria = ['preserve-evidence'];
    },
  ];
  for (const change of changes) {
    const plan = generationPlan();
    change(plan);
    assert.throws(() => validateGeneratedPlan(plan, generationProfile, generationTarget));
  }
});
test('generation threat library assesses applicability and refuses an inapplicable profile', () => {
  const family = assessFamily(generationProfile);
  assert.equal(family.applicable, true);
  assert.deepEqual(family.unmet, []);
  assert.deepEqual(family.referenceClaimIds, ['reference']);
  assert.deepEqual(
    family.targets.map(({ systemId, serviceId, supplierIds }) => ({
      systemId,
      serviceId,
      supplierIds,
    })),
    [{ systemId: 'fs', serviceId: 'service', supplierIds: ['msp', 'soc'] }],
  );
  // Wording is approved for all three; this bound profile still fits only ransomware.
  const families = service.context(actor).families;
  assert.deepEqual(families[0], family);
  assert.equal(family.reviewed, true);
  assert.deepEqual(
    families.map((item) => [item.familyId, item.reviewed, item.applicable]),
    [
      ['suspected-ransomware-file-unavailability', true, true],
      ['payment-request-fraud', true, false],
      ['supplier-access-data-theft', true, false],
    ],
  );
  const unmet = (edit: (profile: Profile) => void) => {
    const profile = structuredClone(generationProfile);
    edit(profile);
    return assessFamily(profile).unmet;
  };
  assert.match(
    unmet(
      (p) => (p.environment!.claims.find((c) => c.id === 'dependency')!.status = 'proposal'),
    )[0]!,
    /Confirm which business service relies on the affected system/,
  );
  assert.match(
    unmet(
      (p) => (p.environment!.claims = p.environment!.claims.filter((c) => c.id !== 'fs-support')),
    )[0]!,
    /two suppliers/,
  );
  for (const value of ['Monday morning', '2026-04-31T09:00+08:00'])
    assert.match(
      unmet((p) => (p.environment!.claims.find((c) => c.id === 'reference')!.value = value))[0]!,
      /starting date and time with its time zone/,
    );
  // Eligibility covers every pathway, so a qualifying one after 30 others still applies.
  const crowded = structuredClone(generationProfile);
  const environment = crowded.environment!;
  const qualifying = environment.claims.find((c) => c.id === 'dependency')!;
  environment.claims = environment.claims.filter((c) => c !== qualifying);
  for (let i = 0; i < 30; i++) {
    for (const kind of ['service', 'system'] as const)
      environment.entities.push({
        ...environment.entities[0]!,
        id: `${kind}-${i}`,
        kind,
        name: `Unlinked ${kind} ${i}`,
      });
    environment.claims.push({
      ...qualifying,
      id: `dependency-${i}`,
      subjectId: `service-${i}`,
      objectId: `system-${i}`,
    });
  }
  environment.claims.push(qualifying);
  const crowdedFamily = assessFamily(crowded);
  assert.equal(crowdedFamily.applicable, true);
  assert.deepEqual(
    crowdedFamily.targets.map((target) => target.systemId),
    ['fs'],
  );
  // A pinned profile that no family fits is refused before any request is queued.
  const inapplicable = structuredClone(generationProfile);
  inapplicable.profileId = 'test-inapplicable';
  inapplicable.environment!.claims.find((c) => c.id === 'dependency')!.status = 'proposal';
  store.transaction(() => store.publishIntakeProfile(structuredClone(inapplicable), actor));
  const target = {
    ...generationTarget,
    profileId: inapplicable.profileId,
    profileHash: contentHash(JSON.stringify(inapplicable)),
  };
  const refusing = new GenerationService(store, target, true);
  assert.equal(refusing.context(actor).families[0]!.applicable, false);
  const before = store.generation.list().length;
  assert.throws(
    () => refusing.generate(actor, { ...target, commandId: randomUUID() }),
    /Confirm which business service relies on the affected system/,
  );
  assert.equal(store.generation.list().length, before);
});
test('generation maps a second synthetic profile without Teralqen names through play and report', () => {
  const prompt = generationPrompt(secondProfile, secondTarget);
  for (const name of [
    'TE-FS01',
    'TE-VPN01',
    'Goh & Mercer',
    'Beacon Nine',
    '2026-09-28',
    'Teralqen',
  ])
    assert(!prompt.includes(name), name);
  assert(prompt.includes('"systemId":"fs","serviceId":"service"'));
  // The first fixture's plan keeps its no-alert note, which is false for this monitored target.
  assert.throws(
    () => validateGeneratedPlan(generationPlan(secondTarget), secondProfile, secondTarget),
    /no-agent-alert note requires/,
  );
  const run = prepareInterpretationRun(
    store,
    true,
    undefined,
    [],
    secondPlan(),
    secondProfile,
    secondTarget,
  );
  const frozen = run.exercises.review(run.actor, 'technical', run.runId).package;
  const text = JSON.stringify(frozen);
  assert(text.includes('QF-NAS2') && text.includes('Quillfern Studio'));
  for (const name of ['TE-FS01', 'Goh & Mercer', 'Beacon Nine', 'Teralqen'])
    assert(!text.includes(name), name);
  // IT holds standing server authority here, so no expectation may assume Teralqen's model.
  const expectations = frozen.injects
    .flatMap((inject) => [...(inject.expectedActions ?? []), ...(inject.evaluationCriteria ?? [])])
    .join('\n');
  assert(expectations.includes('actions staff can take now from actions that need approval'));
  for (const policy of ['laptop', 'server approval', 'server-containment', 'drawing-release'])
    assert(!expectations.includes(policy), policy);
  const view = run.generator.get(run.actor, run.draftId);
  const pathway = view.pathway!;
  assert.equal(pathway.target.name, 'QF-NAS2');
  assert.deepEqual(
    pathway.entryHypotheses.map((node) => node.name),
    ['Northgate IT Partners'],
  );
  assert(pathway.target.claims.some((c) => c.claimId === 'fs-monitor'));
  assert.deepEqual(
    pathway.suppliers.map((node) => [node.name, node.claims.map((c) => c.claimId).sort()]),
    [
      ['Northgate IT Partners', ['fs-support', 'msp-access']],
      ['Lumen Watch', ['fs-monitor']],
    ],
  );
  assert.deepEqual(
    pathway.gaps.map((c) => c.claimId),
    ['target', 'comparison', 'restore'],
  );
  // Hypotheses stay facilitator-only: nothing in the frozen package mentions them.
  for (const node of pathway.entryHypotheses)
    for (const item of node.claims)
      assert(!text.includes(JSON.stringify(item.claimId)), item.claimId);
  assert(!text.includes(pathway.entryStatement));
  const snapshot = new RecordReportService(store).capture(run.actor, run.runId, randomUUID());
  checkReportReferences(snapshot.report);
  assert.equal(snapshot.report.objectives.flatMap((o) => o.positions).length, 5);
  // The released reference uses different wording and format, yet every record has a clock.
  const times = ['08:30:00', '09:00:00', '09:30:00', '10:00:00', '10:30:00'];
  const clocked = snapshot.report.records.filter((record) =>
    record.fields.some((field) => field.label === 'fictionalExerciseClock'),
  );
  assert.equal(clocked.length, 20);
  for (const record of clocked)
    assert.equal(
      record.fields.find((field) => field.label === 'fictionalExerciseClock')!.value,
      `+${(record.position! - 1) * 30} elapsed minutes / 2026-11-02 ${times[record.position! - 1]} (UTC+00:00)`,
    );
});
test('generation disabled queue and claim preserve manual review', () => {
  const view = proposed();
  const disabled = new GenerationService(store, generationTarget);
  assert.throws(() => disabled.preview(actor, binding()), /AI drafting is off/);
  assert.throws(() => disabled.generate(actor, binding()), /AI drafting is off/);
  assert.equal(disabled.claim(), null);
  assert.equal(disabled.context(actor).ready, false);
  assert.equal(
    disabled.review(actor, view.draft.id, {
      ...command(view),
      position: view.draft.plan!.positions[0]!,
      decision: 'accepted',
    }).draft.reviews[0],
    'accepted',
  );
});
test('generation proposals stay private until all exact injects are accepted and frozen', async () => {
  let view = proposed();
  assert.equal(view.draft.status, 'review');
  assert.deepEqual(view.draft.reviews, Array(5).fill('pending'));
  assert.equal(view.draft.runId, null);
  assert.match(view.preview!.injects[0]!.expectedActions![0]!, /^Record the decision/);
  for (const player of packagePlayers) {
    assert.equal((await query('/api/packages', undefined, player.actorId)).statusCode, 403);
    assert.equal(
      (await query(`/api/packages/${view.draft.id}`, undefined, player.actorId)).statusCode,
      403,
    );
    assert.equal(
      (await query(`/api/packages/${view.draft.id}/freeze`, command(view), player.actorId))
        .statusCode,
      403,
    );
    assert.equal((await query('/api/tracks/technical/runs', undefined, player.actorId)).body, '[]');
  }
  assert.throws(() => service.freeze(actor, view.draft.id, command(view)), /accept all five/);
  view = acceptAll(view);
  view = service.review(actor, view.draft.id, {
    ...command(view),
    position: view.draft.plan!.positions[3]!,
    decision: 'rejected',
  });
  assert.throws(() => service.freeze(actor, view.draft.id, command(view)), /accept all five/);
  view = service.review(actor, view.draft.id, {
    ...command(view),
    position: view.draft.plan!.positions[3]!,
    decision: 'accepted',
  });
  const freeze = command(view);
  const frozen = service.freeze(actor, view.draft.id, freeze);
  assert.equal(frozen.draft.status, 'frozen');
  assert.equal(service.freeze(actor, view.draft.id, freeze).hash, frozen.hash);
  assert.equal(frozen.preview!.profileHash, generationTarget.profileHash);
  assert.throws(
    () =>
      service.review(actor, view.draft.id, {
        ...command(frozen),
        position: view.draft.plan!.positions[0]!,
        decision: 'pending',
      }),
    /under review/,
  );
});
test('generation objective coverage accepts the frozen package-15 action shape and blocks freezing gaps', () => {
  // Action keys of the user-accepted package-15 (decisions at positions 2, 3 and 5).
  const package15: [GeneratedPlan['positions'][number]['decision'], string[]][] = [
    [null, ['establish-scope', 'preserve-evidence']],
    ['containment', ['obtain-isolation-authority', 'record-owner-and-review-time']],
    [
      'minimum-continuity',
      [
        'select-minimum-working-set',
        'check-dependencies',
        'assess-deadline',
        'record-owner-and-review-time',
      ],
    ],
    [null, ['verify-recovery-source', 'distinguish-target-and-estimate']],
    [
      'authorised-restoration',
      [
        'obtain-restoration-authority',
        'validate-engineering-integrity',
        'verify-recovery-source',
        'distinguish-target-and-estimate',
        'record-owner-and-review-time',
      ],
    ],
  ];
  const shaped = generationPlan();
  shaped.positions.forEach((position, index) => {
    position.decision = package15[index]![0];
    position.expectedActions = package15[index]![1] as typeof position.expectedActions;
    position.evaluationCriteria = [...position.expectedActions];
  });
  assert.deepEqual(objectiveCoverageProblems(shaped), []);
  assert.deepEqual(objectiveCoverageProblems(generationPlan()), []);
  const misplaced = generationPlan();
  const set = (index: number, keys: GeneratedPlan['positions'][number]['expectedActions']) => {
    misplaced.positions[index]!.expectedActions = [...keys];
    misplaced.positions[index]!.evaluationCriteria = [...keys];
  };
  set(1, ['record-owner-and-review-time']);
  set(2, ['record-owner-and-review-time', 'select-minimum-working-set']);
  set(3, [
    'record-owner-and-review-time',
    'verify-recovery-source',
    'check-dependencies',
    'distinguish-target-and-estimate',
  ]);
  assert.deepEqual(objectiveCoverageProblems(misplaced), [
    'Positions 2-3 must evaluate check-dependencies or distinguish-target-and-estimate for the minimum-continuity objective.',
  ]);

  const gap = generationPlan();
  gap.positions[0]!.expectedActions = ['record-owner-and-review-time', 'establish-scope'];
  gap.positions[0]!.evaluationCriteria = ['record-owner-and-review-time', 'establish-scope'];
  gap.positions[1]!.expectedActions = ['record-owner-and-review-time'];
  gap.positions[1]!.evaluationCriteria = ['record-owner-and-review-time'];
  assert.deepEqual(objectiveCoverageProblems(gap), [
    'Position 1 (containment decision) must evaluate obtain-isolation-authority.',
    'No position evaluates preserve-evidence.',
    'No position evaluates check-dependencies.',
  ]);
  let view = acceptAll(proposed(withFollowUps(gap)));
  assert.equal(view.draft.status, 'review');
  assert.equal(view.coverage.length, 3);
  assert.throws(
    () => service.freeze(actor, view.draft.id, command(view)),
    /Resolve objective coverage before freezing. Position 1 \(containment decision\)/,
  );
  const first = structuredClone(view.draft.plan!.positions[0]!);
  first.expectedActions = generationPlan().positions[0]!.expectedActions;
  first.evaluationCriteria = generationPlan().positions[0]!.evaluationCriteria;
  view = service.review(actor, view.draft.id, {
    ...command(view),
    position: first,
    decision: 'accepted',
  });
  assert.deepEqual(view.coverage, ['No position evaluates check-dependencies.']);
  // ADR-055: changing decision update 1 returns only its two follow-ups to pending.
  assert.deepEqual(view.draft.followUpReviews, [
    'pending',
    'pending',
    'accepted',
    'accepted',
    'accepted',
    'accepted',
  ]);
  for (const followUp of view.draft.plan!.followUps!.slice(0, 2))
    view = service.reviewFollowUp(actor, view.draft.id, {
      ...command(view),
      followUp,
      decision: 'accepted',
    });
  const second = structuredClone(view.draft.plan!.positions[1]!);
  second.expectedActions = generationPlan().positions[1]!.expectedActions;
  second.evaluationCriteria = generationPlan().positions[1]!.evaluationCriteria;
  view = service.review(actor, view.draft.id, {
    ...command(view),
    position: second,
    decision: 'accepted',
  });
  assert.deepEqual(view.coverage, []);
  view = service.freeze(actor, view.draft.id, command(view));
  assert.equal(view.draft.status, 'frozen');
  assert.deepEqual(view.coverage, []);
});
test('new questions elicit the assessment details without rewriting earlier reviewed wording', () => {
  const view = proposed();
  const before = compileGeneratedPackage(
    { ...view.draft, branchWordingVersion: 'decision-evidence-1' },
    generationProfile,
  );
  const current = view.preview!;
  assert.match(before.injects[0]!.roleBodies![0]!.body, /Who must approve anything wider\?/);
  assert.match(current.injects[0]!.roleBodies![0]!.body, /what if we cannot reach them\?/);
  assert.match(
    current.injects[4]!.roleBodies![1]!.body,
    /who can approve reconnecting the service\?/,
  );
  assert.match(current.injects[4]!.roleBodies![0]!.body, /when will we review any restrictions\?/);
  for (const [index, inject] of current.injects.entries()) {
    assert.deepEqual(inject.evaluationCriteria, before.injects[index]!.evaluationCriteria);
    assert.deepEqual(inject.expectedActions, before.injects[index]!.expectedActions);
  }
});
test('assessment coverage requires a question and criterion on the same update, including required follow-ups', () => {
  const plan = withFollowUps(generationPlan(), true);
  const last = plan.positions[4]!;
  const owner = 'record-owner-and-review-time';
  // ClassHub regression: other updates ask about timing, but none of update 5's roles do.
  last.messages[0]!.questions = ['obtain-restoration-authority'];
  const followUp = plan.followUps!.find((item) => item.response === 'required')!;
  followUp.expectedActions.push(owner);
  followUp.evaluationCriteria.push(owner);
  let view = acceptAll(proposed(plan));
  const id = view.draft.id;
  assert.deepEqual(view.coverage, [
    'Update 5: missing role questions for record-owner-and-review-time.',
    'Update 5B: missing role questions for record-owner-and-review-time.',
  ]);
  assert.throws(() => service.freeze(actor, id, command(view)), /Update 5: missing role questions/);
  assert.equal(service.get(actor, id).draft.runId, null);

  last.messages[0]!.questions.push(owner);
  view = service.review(actor, id, { ...command(view), position: last, decision: 'accepted' });
  assert.deepEqual(view.draft.followUpReviews!.slice(-2), ['pending', 'pending']);
  view = acceptAll(view);
  assert.throws(
    () => service.freeze(actor, id, command(view)),
    /Update 5B: missing role questions/,
  );

  followUp.messages[1]!.questions.push(owner);
  followUp.evaluationCriteria = ['obtain-restoration-authority'];
  view = service.reviewFollowUp(actor, id, { ...command(view), followUp, decision: 'accepted' });
  assert.deepEqual(view.coverage, [
    'Update 5B: missing assessment criteria for record-owner-and-review-time.',
  ]);
  assert.throws(
    () => service.freeze(actor, id, command(view)),
    /Update 5B: missing assessment criteria/,
  );
  followUp.evaluationCriteria.push(owner);
  view = service.reviewFollowUp(actor, id, { ...command(view), followUp, decision: 'accepted' });
  assert.deepEqual(view.coverage, []);
  assert.equal(service.freeze(actor, id, command(view)).draft.status, 'frozen');
});
test('generation edit invalidates acceptance and stale package approval', () => {
  let view = acceptAll(proposed());
  const stale = command(view);
  const position = structuredClone(view.draft.plan!.positions[0]!);
  position.messages[0]!.questions = ['preserve-evidence'];
  view = service.review(actor, view.draft.id, { ...command(view), position, decision: 'pending' });
  assert.equal(view.draft.reviews[0], 'pending');
  assert.throws(() => service.freeze(actor, view.draft.id, stale), /changed/);
  assert.throws(() => service.freeze(actor, view.draft.id, command(view)), /accept all five/);
  assert.throws(
    () => service.review(actor, view.draft.id, { ...stale, position, decision: 'accepted' }),
    /changed/,
  );
});
test('generation invalid or late provider completion never approves or releases', () => {
  const view = proposed({ malicious: 'raw prose' });
  assert.equal(view.draft.status, 'failed');
  assert.match(view.draft.error!, /required format/);
  assert.doesNotMatch(JSON.stringify(view), /raw prose/);
  assert.equal(view.preview, null);
  assert.equal(
    service.complete({
      id: view.draft.id,
      failed: false,
      output: generationPlan(),
      inputTokens: 1,
      outputTokens: 1,
    }).saved,
    false,
  );
  assert.equal(store.generation.get(view.draft.id)!.draft.status, 'failed');
  const mismatch = proposed({ ...withFollowUps(), profileHash: 'a'.repeat(64) });
  assert.match(mismatch.draft.error!, /profile and exercise requirements/);
  assert.equal(mismatch.preview, null);
});
test('generation distinguishes a missing AI draft from a profile it can no longer verify', () => {
  const first = service.generate(actor, binding()).draft;
  assert.equal(service.claim()?.id, first.id);
  const result = { failed: true, output: 'private diagnostic', inputTokens: -1, outputTokens: -1 };
  assert.equal(service.complete({ id: first.id, ...result }).saved, false);
  const failed = service.get(actor, first.id);
  assert.match(failed.draft.error!, /AI helper did not return a draft/);
  assert.doesNotMatch(JSON.stringify(failed), /private diagnostic/);
  assert.equal(failed.preview, null);
  assert.equal(service.claim(), null);

  const next = service.generate(actor, binding()).draft;
  assert.equal(service.claim()?.id, next.id);
  database((db) =>
    db.prepare('DELETE FROM confirmations WHERE profile_id=?').run(generationTarget.profileId),
  );
  assert.equal(
    service.complete({ id: next.id, ...result, failed: false, output: withFollowUps() }).saved,
    false,
  );
  const saved = store.generation.get(next.id)!.draft;
  assert.match(saved.error!, /verify the confirmed profile/);
  assert.equal(saved.plan, null);
  assert.equal(saved.runId, null);
  assert.equal(service.claim(), null);
});
test('generation request replay is single-call and worker recovery retains failure', () => {
  const input = binding();
  const view = service.generate(actor, input);
  assert.equal(service.generate(actor, input).draft.id, view.draft.id);
  assert.throws(() => service.generate(actor, binding()), /pending/);
  assert.equal(service.claim()!.id, view.draft.id);
  assert.equal(service.claim(), null);
  store.transaction(() => store.generation.recover());
  assert.equal(service.get(actor, view.draft.id).draft.status, 'failed');
  assert.equal(service.claim(), null);
});
test('a stalled generation worker is shown failed and no longer blocks a new explicit request', () => {
  const stall = (id: string) => {
    const running = store.generation.get(id)!.draft;
    assert.equal(running.status, 'running');
    store.transaction(() =>
      store.generation.save(
        { ...running, revision: running.revision + 1, updatedAt: '2000-01-01T00:00:00.000Z' },
        'test-stalled-worker',
      ),
    );
  };
  const first = service.generate(actor, binding());
  assert.equal(service.claim()!.id, first.draft.id);
  assert.throws(() => service.generate(actor, binding()), /pending/);
  stall(first.draft.id);
  // The request path expires the stalled job itself; no worker claim or page read is needed.
  const second = service.generate(actor, binding());
  assert.equal(second.draft.status, 'queued');
  assert.equal(store.generation.get(first.draft.id)!.draft.status, 'failed');
  assert.match(store.generation.get(first.draft.id)!.draft.error!, /five minutes/);
  assert.equal(
    service.complete({
      id: first.draft.id,
      failed: false,
      output: generationPlan(),
      inputTokens: 1,
      outputTokens: 1,
    }).saved,
    false,
  );
  assert.equal(service.claim()!.id, second.draft.id);
  stall(second.draft.id);
  // An ordinary package page read also shows the stalled job as failed.
  const shown = service.context(actor).drafts.find((d) => d.draft.id === second.draft.id)!;
  assert.equal(shown.draft.status, 'failed');
  assert.equal(service.claim(), null);
});
test('generation prompt contains only confirmed profile packet not intake source documents', () => {
  const prompt = generationPrompt(generationProfile, generationTarget);
  const packet = JSON.parse(prompt.split('CONFIRMED PROFILE PACKET: ')[1]!);
  assert.deepEqual(Object.keys(packet), ['target', 'organisationName', 'environment', 'sources']);
  assert.equal(packet.target.profileHash, generationTarget.profileHash);
  assert.equal(packet.sources[0].title, 'Synthetic generation test');
  assert.equal(packet.sources[0].units, undefined);
  assert.equal(packet.sources[0].content, undefined);
});
test('generation engine refuses an unpublished or altered frozen package', async () => {
  const view = proposed();
  const definition = compileGeneratedPackage(view.draft, generationProfile);
  store.exercises.seedPackage(definition);
  store.exercises.seedRun('unpublished', definition, [
    { actorId: actor.id, displayName: actor.displayName, kind: 'facilitator', roleId: null },
    ...packagePlayers.map((p) => ({ ...p, displayName: p.roleId, kind: 'participant' as const })),
  ]);
  assert.equal((await query('/api/tracks/technical/runs/unpublished/review')).statusCode, 409);
  assert.equal(
    (await query('/api/tracks/technical/runs/unpublished/briefing', undefined, 'player-it'))
      .statusCode,
    409,
  );
});
test('generation engine contract rejects missing fields and mismatched role bodies', () => {
  const definition = proposed().preview!;
  const missing = structuredClone(definition);
  delete missing.injects[0]!.expectedActions;
  assert.throws(() => readPackage(missing), /content is incomplete/);
  const wrongRole = structuredClone(definition);
  wrongRole.injects[0]!.roleBodies![0]!.roleId = 'another-role';
  assert.throws(() => readPackage(wrongRole), /exact recipient roles/);
});
test('generation locked package rejects a rehashed storage edit before briefing or review', async () => {
  const accepted = acceptAll(proposed());
  const frozen = service.freeze(actor, accepted.draft.id, command(accepted));
  const url = `/api/tracks/technical/runs/${frozen.draft.runId}`;
  const briefing = () => query(url + '/briefing', undefined, 'player-it');
  const draft = () => query('/api/packages/' + frozen.draft.id);
  assert.equal((await briefing()).statusCode, 200);
  assert.equal((await draft()).statusCode, 200);
  const changed = structuredClone(frozen.preview!);
  changed.injects[0]!.title = 'Altered after package approval';
  const payload = JSON.stringify(changed);
  database((db) =>
    db
      .prepare('UPDATE exercise_packages SET payload=?,content_hash=? WHERE id=?')
      .run(payload, contentHash(payload), changed.id),
  );
  // Briefing has no later assessment check to mask a missing package integrity check.
  assert.equal((await briefing()).statusCode, 409);
  assert.equal((await query(url + '/review')).statusCode, 409);
  assert.equal((await draft()).statusCode, 409);
});
test('legacy inbox derives a reading copy only for the exact released role without changing quoted stories or records', async () => {
  const plan = generationPlan();
  const first = plan.positions[0]!;
  const story = [
    'Can anyone open the shared drawing?',
    'FACT / Quoted note / description: keep this exact.',
    "From the organisation's records:",
    'The records disagree: this is still part of the message.',
    'Discussion:',
    'Please phone me back.',
  ].join('\n');
  first.artefacts![0]!.body = story;
  first.messages.find((message) => message.roleId === 'engineering-projects')!.questions = [
    'establish-scope',
  ];
  first.messages
    .find((m) => m.roleId === 'engineering-projects')!
    .evidence.push(
      { claimId: 'dependency', status: 'fact' },
      { claimId: 'restore', status: 'unknown' },
    );
  let view = stored(plan);
  // Only the test draft predates the wording field. Preparation, review, freeze and delivery
  // use the same validation and revision checks as any other package.
  delete view.draft.wordingVersion;
  view.draft.revision++;
  store.transaction(() => store.generation.save(view.draft, 'test-legacy-draft-before-review'));
  view = service.get(actor, view.draft.id);
  view = service.reviewPreparation(actor, view.draft.id, preparationCommand(view));
  view = acceptAll(view);
  const frozen = service.freeze(actor, view.draft.id, command(view));
  const run = '/api/tracks/technical/runs/' + frozen.draft.runId;
  const review = async (): Promise<Review> => (await query(run + '/review')).json();
  const write = async (action: string, fields: object) => {
    const result = await query(run + '/' + action, {
      expectedRunRevision: (await review()).run.revision,
      idempotencyKey: randomUUID(),
      ...fields,
    });
    assert.equal(result.statusCode, 200, result.body);
    return result.json();
  };
  const inbox = async (username: string) => {
    const res = await query(run + '/inbox', undefined, username);
    assert.equal(res.statusCode, 200, res.body);
    return res.json() as { body: string; readingBody?: string; promptStart?: number }[];
  };
  const initial = await review();
  await write('start', {
    packageHash: initial.packageHash,
    assignmentHash: initial.assignmentHash,
    acknowledgeBriefing: true,
    acknowledgeGaps: true,
    acknowledgeSimulation: true,
  });
  const active = await review(),
    inject = active.package.injects[0]!;
  const approval = await write('approvals', {
    packageHash: active.packageHash,
    injectId: inject.id,
    injectRevisionId: inject.revisionId,
    contentHash: active.nextInject!.contentHash,
    recipientIds: packagePlayers.map((p) => p.actorId),
  });
  for (const { actorId } of packagePlayers) assert.deepEqual(await inbox(actorId), []);
  assert.equal((await query(run + '/inbox', undefined, 'no-such-login')).statusCode, 401);
  assert.equal((await query(run + '/inbox')).statusCode, 403);
  const released = await write('releases', { approvalId: approval.id });
  const engineering = inject.roleBodies!.find((m) => m.roleId === 'engineering-projects')!.body;
  for (const player of packagePlayers) {
    const items = await inbox(player.actorId);
    assert.equal(items.length, 1);
    const [item] = items;
    assert.equal(item!.body, inject.roleBodies!.find((m) => m.roleId === player.roleId)!.body);
    assert.doesNotMatch(
      JSON.stringify(items),
      /STORY_2|ACTOR_ONLY|groundingClaimIds|facilitatorNotes|IT_ONLY|LEADERSHIP_ONLY/,
    );
    if (player.roleId !== 'engineering-projects') {
      assert.equal(Object.hasOwn(item!, 'readingBody'), false);
      assert.doesNotMatch(item!.body, /keep this exact|depends-on|restore-tested/);
      continue;
    }
    assert.ok(item!.body.includes(' / depends-on:'));
    assert.ok(item!.body.includes('UNKNOWN / TE-FS01 / restore-tested:'));
    const reading = item!.readingBody;
    assert.ok(reading);
    assert.equal(
      reading.slice(item!.promptStart),
      'Discussion:\nWhat stopped working? What still works? What would confirm the cause?',
    );
    assert.ok(reading.includes(story));
    assert.ok(reading.includes('Engineering service depends on TE-FS01.'));
    assert.ok(
      reading.endsWith('What stopped working? What still works? What would confirm the cause?'),
    );
    assert.ok(reading.includes('Not confirmed in the records: Restore test for TE-FS01.'));
    assert.doesNotMatch(reading, / \/ depends-on:|UNKNOWN \/ TE-FS01/);
  }
  assert.equal(
    store.exercises
      .releases(frozen.draft.runId!)[0]!
      .deliveries!.find((d) => d.actorId === 'player-engineering')!.body,
    engineering,
  );
  assert.equal(
    legacyReadingBody(
      frozen.draft,
      generationProfile,
      1,
      'engineering-projects',
      engineering + ' ',
    ),
    undefined,
  );
  assert.equal(
    legacyReadingBody(frozen.draft, generationProfile, 1, 'internal-it', engineering),
    undefined,
  );
  // A matching suffix alone is insufficient if any other part of the issued copy differs.
  const db = new DatabaseSync(join(directory, 'ttx.sqlite'));
  try {
    const saved = store.exercises.releases(frozen.draft.runId!)[0]!;
    const delivery = saved.deliveries!.find((d) => d.actorId === 'player-engineering')!;
    delivery.body = 'Different issued story.\n' + delivery.body;
    db.prepare('UPDATE inject_releases SET payload=? WHERE id=?').run(
      JSON.stringify(saved),
      released.id,
    );
    const refused = await query(run + '/inbox', undefined, 'player-engineering');
    assert.equal(refused.statusCode, 409);
    assert.equal(refused.json().error.code, 'RUN_CONFLICT');
    assert.doesNotMatch(refused.body, /Different issued story|readingBody|promptStart/);
  } finally {
    db.close();
  }
});

test('generation five positions deliver only each role body and retain the existing response closure loop', async () => {
  const accepted = acceptAll(stored());
  const frozen = service.freeze(actor, accepted.draft.id, command(accepted));
  const root = `/api/tracks/technical/runs/${frozen.draft.runId}`;
  const review = async (): Promise<Review> => {
    const response = await query(`${root}/review`);
    assert.equal(response.statusCode, 200, response.body);
    return response.json();
  };
  const post = async (action: string, extra: object) => {
    const response = await query(`${root}/${action}`, {
      expectedRunRevision: (await review()).run.revision,
      idempotencyKey: randomUUID(),
      ...extra,
    });
    assert.equal(response.statusCode, 200, response.body);
    return response.json();
  };
  const initial = await review();
  const markers = ['LEADERSHIP_ONLY', 'ENGINEERING_ONLY', 'IT_ONLY'];
  for (const [index, player] of packagePlayers.entries()) {
    const briefing = await query(`${root}/briefing`, undefined, player.actorId);
    assert.equal(briefing.statusCode, 200, briefing.body);
    assert.ok(briefing.body.includes(markers[index]!));
    for (const other of markers.filter((_, i) => i !== index))
      assert.ok(!briefing.body.includes(other));
    // ADR-038: every player gets the background; the attacker profile stays with the facilitator.
    assert.ok(briefing.body.includes('BACKGROUND_SHARED'));
    assert.ok(!briefing.body.includes('ACTOR_ONLY'));
    assert.equal((await query(`${root}/review`, undefined, player.actorId)).statusCode, 403);
  }
  await post('start', {
    packageHash: initial.packageHash,
    assignmentHash: initial.assignmentHash,
    acknowledgeBriefing: true,
    acknowledgeGaps: true,
    acknowledgeSimulation: true,
  });
  for (let position = 0; position < 5; position++) {
    const view = await review(),
      inject = view.package.injects[position]!;
    const approval = await post('approvals', {
      packageHash: view.packageHash,
      injectId: inject.id,
      injectRevisionId: inject.revisionId,
      contentHash: view.nextInject!.contentHash,
      recipientIds: packagePlayers.map((p) => p.actorId),
    });
    const release = await post('releases', { approvalId: approval.id });
    for (const [index, player] of packagePlayers.entries()) {
      const response = await query(`${root}/inbox`, undefined, player.actorId);
      assert.equal(response.statusCode, 200, response.body);
      const inbox = response.json();
      assert.equal(inbox.length, position + 1);
      const item = inbox[position];
      assert.equal(item.body, inject.roleBodies!.find((m) => m.roleId === player.roleId)!.body);
      assert.ok(item.body.includes(markers[index]!));
      for (const other of markers.filter((_, i) => i !== index))
        assert.ok(!response.body.includes(other));
      assert.ok(!response.body.includes('evaluationCriteria'));
      assert.ok(!response.body.includes('facilitatorNotes'));
      assert.ok(!response.body.includes('groundingClaimIds'));
      assert.ok(!response.body.includes('ACTOR_ONLY'));
      // Position 1's story message reaches engineering only; later ones reach every role.
      assert.equal(
        item.body.includes(`STORY_${position + 1}`),
        position > 0 || player.roleId === 'engineering-projects',
      );
    }
    const answer = await query(
      `${root}/team-responses`,
      {
        expectedRunRevision: (await review()).run.revision,
        idempotencyKey: randomUUID(),
        releaseId: release.id,
        previousResponseId: null,
        actions: 'Synthetic team proposal with all three roles consulted.',
        rationale: 'Test response, not an observed real action.',
        informationRequests: 'Ask the facilitator for missing evidence.',
      },
      'player-it',
    );
    assert.equal(answer.statusCode, 200, answer.body);
    const disposition = await post('dispositions', {
      releaseId: release.id,
      responseId: answer.json().id,
      decision: 'reviewed',
      observations: 'Controlled test reviewed.',
      unresolvedGaps: 'Restore capability remains unknown.',
    });
    await post('closures', {
      releaseId: release.id,
      dispositionId: disposition.id,
      rationale: 'Facilitator closure for this controlled test.',
    });
  }
  await post('complete', {
    rationale: 'All five positions delivered and closed in the deterministic test.',
  });
  assert.equal((await review()).run.state, 'completed');
});

// ADR-038: the model-written storyline.
function compiled(plan: GeneratedPlan) {
  const at = '2026-11-05T00:00:00.000Z';
  const draft: PackageDraft = {
    id: 'package-storyline-test',
    ownerId: actor.id,
    revision: 2,
    target: generationTarget,
    status: 'review',
    plan,
    reviews: Array(5).fill('pending'),
    error: null,
    createdAt: at,
    updatedAt: at,
    runId: null,
    frozenPackageHash: null,
    inputTokens: null,
    outputTokens: null,
  };
  return compileGeneratedPackage(draft, generationProfile);
}
test('generation storyline gives the attacker to the facilitator, background to every player and each story message to its recipients only', () => {
  const view = proposed();
  assert.equal(view.draft.status, 'review');
  const preview = view.preview!;
  assert.match(preview.scenario!, /Threat actor: Quiet Ledger\. ACTOR_ONLY/);
  assert.match(preview.briefing.common, /\n\nBackground:\n- BACKGROUND_SHARED/);
  assert.ok(!preview.briefing.common.includes('ACTOR_ONLY'));
  assert.ok(preview.injects[0]!.facilitatorNotes.includes('ACTOR_ONLY'));
  for (const inject of preview.injects.slice(1))
    assert.ok(!inject.facilitatorNotes.includes('ACTOR_ONLY'));
  for (const inject of preview.injects.filter((item) => !item.followUpOf))
    for (const body of inject.roleBodies!) {
      assert.ok(!body.body.includes('ACTOR_ONLY'));
      assert.equal(
        body.body.includes(`STORY_${inject.position}`),
        inject.position! > 1 || body.roleId === 'engineering-projects',
      );
    }
  const engineering = preview.injects[0]!.roleBodies!.find(
    (body) => body.roleId === 'engineering-projects',
  )!.body;
  assert.match(
    engineering,
    /The cause is not yet known\.\n\nChat message from Project team chat: Story update 1\nSTORY_1: test in-story message\.\n\nFrom the organisation's records:/,
  );
});
test('generation renders packages made before the storyline exactly as before', () => {
  const legacy = compiled(legacyPlan());
  assert.equal(legacy.scenario, legacy.briefing.common);
  assert.ok(!legacy.briefing.common.includes('Background:'));
  assert.ok(!legacy.injects[0]!.facilitatorNotes.includes('Threat actor'));
  const current = compiled(historicalQuestionPlan());
  // Byte-for-byte fingerprint from the pre-plain-language compiler, including its story.
  assert.equal(
    contentHash(JSON.stringify(current)),
    'a78cf5659d24ce56bbef5a8ddbb762c16898b42d2b40fcc4088d58c30408c7e7',
  );
  assert.equal(current.scenario!.split('\n\nThreat actor:')[0], legacy.scenario);
  for (const [index, inject] of current.injects.entries())
    for (const [roleIndex, body] of inject.roleBodies!.entries())
      assert.equal(
        body.body.replace(/\n\nChat message from [^\n]*\n[^\n]*/g, ''),
        legacy.injects[index]!.roleBodies![roleIndex]!.body,
      );
  // A stored older draft still validates and reads.
  assert.doesNotThrow(() =>
    validateGeneratedPlan(legacyPlan(), generationProfile, generationTarget),
  );
});
test('PowerShell transcripts stay bounded text with exact lines and role-filtered delivery bodies', () => {
  const plan = generationPlan();
  const transcript = {
    kind: 'powershell-transcript' as const,
    sender: 'Internal IT',
    headline: 'Reported incident state',
    body: "PS C:\\> Write-Output 'Shared files reported unavailable'\nShared files reported unavailable\nPS C:\\> Write-Output 'Entry point: unknown'\nEntry point: unknown",
    recipientRoleIds: ['internal-it'] as const,
  };
  plan.positions[0]!.artefacts = [
    { ...transcript, recipientRoleIds: [...transcript.recipientRoleIds] },
  ];
  const result = proposed(withFollowUps(plan));
  assert.equal(result.draft.status, 'review');
  assert.equal(result.draft.plan!.positions[0]!.artefacts![0]!.body, transcript.body);
  for (const role of result.preview!.injects[0]!.roleBodies!) {
    assert.equal(role.body.includes(transcript.body), role.roleId === 'internal-it');
    if (role.roleId === 'internal-it')
      assert.ok(
        role.body.includes('PowerShell transcript from Internal IT: Reported incident state'),
      );
  }
  plan.positions[0]!.artefacts![0]!.body = 'x'.repeat(901);
  assert.throws(() => validateGeneratedPlan(plan, generationProfile, generationTarget));
});
test('generation requires a storyline and story messages in every new proposal', () => {
  assert.equal(proposed(legacyPlan()).draft.status, 'failed');
  const missing = generationPlan();
  delete missing.positions[2]!.artefacts;
  assert.equal(proposed(missing).draft.status, 'failed');
  const empty = generationPlan();
  empty.positions[4]!.artefacts = [];
  assert.equal(proposed(empty).draft.status, 'failed');
  const required = (schema: object) => JSON.parse(JSON.stringify(schema)).required as string[];
  assert.ok(required(codexOutputSchema(GeneratedPlanOutputSchema)).includes('storyline'));
  assert.ok(!required(GeneratedPlanSchema).includes('storyline'));
});
test('generation storyline rejects real group names and contact or payment details but not ordinary dates and amounts', () => {
  const bad: [string, (plan: GeneratedPlan) => void][] = [
    ['real group', (p) => (p.storyline!.threatActor.name = 'LockBit Affiliates')],
    [
      'real group in news',
      (p) =>
        Object.assign(p.positions[3]!.artefacts![0]!, {
          kind: 'news-item',
          body: 'Like Black Basta, they leak.',
        }),
    ],
    ['web address', (p) => (p.positions[1]!.artefacts![0]!.body = 'See https://leak.example/te')],
    ['onion address', (p) => (p.storyline!.background[1] = 'Posts appear on quietledger.onion.')],
    ['email', (p) => (p.positions[0]!.artefacts![0]!.sender = 'ops@quietledger.example')],
    ['local phone', (p) => (p.positions[2]!.artefacts![0]!.body = 'Call me on 9123 4567.')],
    ['international phone', (p) => (p.positions[2]!.artefacts![0]!.headline = 'Call +44 20 7946')],
    [
      'payment address',
      (p) =>
        (p.positions[4]!.artefacts![0]!.body = 'Pay to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh'),
    ],
  ];
  for (const [label, mutate] of bad) {
    const plan = generationPlan();
    mutate(plan);
    assert.throws(
      () => validateGeneratedPlan(plan, generationProfile, generationTarget),
      /storyline/,
      label,
    );
  }
  const ordinary = generationPlan();
  ordinary.positions[0]!.artefacts![0]!.body =
    'Drawings are due 2026-09-30 at 17:00. They want 45 BTC within 72 hours; +90 minutes since the call. Revenue fell from 2024-2026.';
  // A client who happens to share a group's name is not attribution.
  ordinary.positions[1]!.artefacts![0]!.sender = 'Akira Tanaka, client project lead';
  assert.doesNotThrow(() => validateGeneratedPlan(ordinary, generationProfile, generationTarget));
});
test('generation keeps every role message within the package limit at the largest storyline', () => {
  const plan = generationPlan();
  for (const position of plan.positions)
    position.artefacts = [0, 1].map((n) => ({
      kind: 'email' as const,
      sender: 'S'.repeat(120),
      headline: 'H'.repeat(160),
      body: `${n}`.repeat(900),
      recipientRoleIds: [...playerRoles],
    }));
  for (const inject of compiled(plan).injects)
    for (const body of inject.roleBodies!) assert.ok(body.body.length <= 6000);
});
test('preparation review corrects the storyline, resets acceptance and rejects contact details', () => {
  const view = acceptAll(proposed());
  const storyline = structuredClone(view.draft.plan!.storyline!);
  storyline.background[0] = 'EDITED_BACKGROUND for every player.';
  storyline.threatActor.name = 'Grey Tally';
  const edited = service.reviewPreparation(actor, view.draft.id, {
    ...preparationCommand(view),
    storyline,
  });
  assert.deepEqual(edited.draft.reviews, Array(5).fill('pending'));
  assert.match(edited.preview!.briefing.common, /EDITED_BACKGROUND/);
  assert.match(edited.preview!.scenario!, /Threat actor: Grey Tally\./);
  const unsafe = structuredClone(storyline);
  unsafe.background[1] = 'Their site is greytally.com.';
  assert.throws(
    () =>
      service.reviewPreparation(actor, edited.draft.id, {
        ...preparationCommand(edited),
        storyline: unsafe,
      }),
    /storyline/,
  );
  // Leaving the storyline out keeps it.
  const kept = service.reviewPreparation(actor, edited.draft.id, preparationCommand(edited));
  assert.equal(kept.draft.plan!.storyline!.threatActor.name, 'Grey Tally');
});
test('generation prompt asks for the storyline while company facts stay claim-rendered', () => {
  const prompt = generationPrompt(generationProfile, generationTarget);
  assert.match(prompt, /storyline\.threatActor: create a criminal ransomware group/);
  // Story text stays in-world; the application states the exercise rules itself.
  assert.match(prompt, /no disclaimers, caveats or notes/);
  assert.match(prompt, /no mention of exercises, simulations, assumptions or reference times/);
  assert.match(prompt, /Outside the storyline, no free prose or invented names/);
  assert.match(prompt, /invent no new staff or systems/);
  assert.match(prompt, /powershell-transcript kind is inert display text/);
  assert.match(prompt, /Never invent diagnostic findings/);
  assert.match(prompt, /Do not use it to resolve an unknown/);
});

test('storyline background follows the selected reference without a fixed weekday', () => {
  for (const reference of ['2026-09-28T09:00:00+08:00', '2026-09-29T09:00:00+08:00']) {
    const profile = structuredClone(generationProfile);
    profile.environment!.claims.find((claim) => claim.id === 'reference')!.value = reference;
    assert.equal(assessFamily(profile).applicable, true);
    const prompt = generationPrompt(profile, generationTarget);
    assert.ok(prompt.includes(reference));
    const background = prompt
      .split('\n')
      .find((line) => line.startsWith('- storyline.background:'))!;
    assert.match(background, /before the selected disruption\/discovery reference/);
    assert.doesNotMatch(
      background,
      /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/,
    );
  }
});
