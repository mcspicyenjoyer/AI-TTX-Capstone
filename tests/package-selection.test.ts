import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test, type TestContext } from 'node:test';
import { reviewHeader } from '../src/contracts/ai-review.js';
import {
  merlionProfileId,
  type GenerationContext,
  type PackageDraftView,
  type PackageTarget,
} from '../src/contracts/generation.js';
import type { Actor } from '../src/contracts/profile.js';
import { buildApp } from '../src/server/app.js';
import { ArtefactImageService } from '../src/server/artefact-image-service.js';
import { ExerciseService } from '../src/server/exercise-service.js';
import { GenerationService } from '../src/server/generation-service.js';
import { IntakeService } from '../src/server/intake-service.js';
import { merlionProfile } from '../src/server/merlion-profile.js';
import { ProfileService } from '../src/server/profile-service.js';
import { Store } from '../src/server/storage.js';

function select(target: PackageTarget | null, expectedSelectionRevision = 0) {
  return { commandId: randomUUID(), expectedSelectionRevision, target };
}

function request({ profileId, profileRevisionId, profileHash }: PackageTarget) {
  return { commandId: randomUUID(), profileId, profileRevisionId, profileHash };
}

function revision(view: PackageDraftView) {
  return {
    commandId: randomUUID(),
    expectedRevision: view.draft.revision,
    expectedHash: view.hash,
  };
}

function confirm(store: Store, actor: Actor, organisationName = 'Atlas Hall') {
  const intake = new IntakeService(store);
  const first = intake.create(actor, {
    commandId: randomUUID(),
    synthetic: true,
    organisationName,
    exerciseAim: 'Discuss bookings.',
  });
  const answers = intake.answer(actor, first.draft.id, {
    commandId: randomUUID(),
    expectedRevision: first.draft.revision,
    expectedHash: first.contentHash,
    synthetic: true,
    reviewedAnswers: true,
    answers: {
      service: 'Bookings',
      system: 'Booking files',
      support: 'Site IT',
      business: 'Front desk',
      decision: 'Duty manager',
    },
  });
  const confirmed = intake.confirm(actor, first.draft.id, {
    commandId: randomUUID(),
    expectedRevision: answers.draft.revision,
    expectedHash: answers.contentHash,
    acknowledgeUncertainties: true,
  });
  const target = intake.packageTarget(actor, first.draft.id);
  const id = (name: string) =>
    confirmed.profile.profile.environment!.entities.find((item) => item.name === name)!.id;
  return {
    target,
    confirmed,
    template: {
      ...request(target),
      serviceId: id('Bookings'),
      systemId: id('Booking files'),
      leadershipId: id('Duty manager'),
      operationsId: id('Front desk'),
      itId: id('Site IT'),
    },
  };
}

async function setup(t: TestContext, enabled = false) {
  const directory = mkdtempSync(join(tmpdir(), 'ttx-package-choice-'));
  const path = join(directory, 'ttx.sqlite');
  // The exercise queue is tested with a second local service, never a live AI helper.
  const app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    subscriptionEnabled: enabled,
  });
  const store = new Store(path);
  t.after(async () => {
    store.close();
    await app.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const actor = store.actor('demo-facilitator')!;
  const service = new GenerationService(store, null, enabled);
  const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
  const codes = JSON.parse(readFileSync(join(directory, 'demo-access.json'), 'utf8'));
  async function login(username: string) {
    const response = await app.inject({
      method: 'POST',
      url: '/api/session',
      headers,
      payload: { username, accessCode: codes[username] },
    });
    assert.equal(response.statusCode, 200);
    return 'ttx_session=' + response.cookies[0]!.value;
  }
  const facilitator = await login('facilitator');
  const call = (url: string, payload?: object, cookie = facilitator, approval?: string) =>
    app.inject({
      method: payload ? 'POST' : 'GET',
      url,
      headers: { ...headers, cookie, ...(approval ? { [reviewHeader]: approval } : {}) },
      ...(payload ? { payload } : {}),
    });
  return { store, path, actor, service, call, login, ...confirm(store, actor) };
}

const route = '/api/packages/selection';
test('selection checks the reviewer, profile and source review, survives reopening and never overrides a file', async (t) => {
  const { store, path, actor, service, call, login, target, confirmed } = await setup(t);
  const original = service.context(actor);
  assert.equal(original.example, merlionProfileId);
  assert.equal(original.selectionRevision, 0);
  const other = store.actor('demo-operational')!;
  const foreign = confirm(store, other, 'Separate case');
  const choice = select(target);
  assert.equal((await call(route, choice, await login('participant'))).statusCode, 403);
  assert.equal((await call(route, select(foreign.target))).statusCode, 403);
  assert.throws(() => service.select(other, select(foreign.target)), /cannot change/);
  assert.equal((await call(route, { ...choice, ownerId: actor.id })).statusCode, 400);
  for (const stale of [
    { profileRevisionId: 'older' },
    { profileHash: '0'.repeat(64) },
    { reviewHash: '0'.repeat(64) },
    // File-based installations accepted the confirmation itself. The in-app path must not.
    { reviewRevision: confirmed.intake.draft.revision, reviewHash: confirmed.intake.contentHash },
  ]) {
    assert.equal((await call(route, select({ ...target, ...stale }))).statusCode, 409);
    assert.deepEqual(service.context(actor), original);
  }
  const response = await call(route, choice);
  assert.equal(response.statusCode, 200, response.body);
  const context = response.json<GenerationContext>();
  assert.equal(context.selectionRevision, 1);
  assert.deepEqual(context.target, target);
  assert.equal(context.example, undefined);
  assert.equal(context.ready, false);
  assert.equal((await call('/api/profiles')).json()[0].profileId, target.profileId);
  assert.deepEqual((await call(route, choice)).json(), context);
  assert.equal((await call(route, { ...choice, target: null })).statusCode, 409);
  assert.equal((await call(route, select(null, 0))).statusCode, 409);
  assert.equal((await call(route, select(null, 7))).statusCode, 409);
  assert.deepEqual((await call('/api/packages')).json(), context);
  assert.equal(service.context(other).target, null);
  const second = confirm(store, actor, 'Another case');
  const pinned = new GenerationService(store, second.target);
  assert.equal(pinned.context(actor).selectionRevision, undefined);
  assert.throws(() => pinned.select(actor, select(target, 1)), /cannot change/);
  assert.deepEqual(pinned.context(actor).target, second.target);
  const reopened = new Store(path);
  try {
    const current = new GenerationService(reopened, null);
    assert.deepEqual(current.context(actor).target, target);
    assert.equal(current.select(actor, select(null, 1)).example, merlionProfileId);
    assert.throws(() => service.select(actor, choice), /different selection/);
    assert.equal(service.context(actor).selectionRevision, 2);
  } finally {
    reopened.close();
  }
});

test('local template needs matching supported files and distinct roles, then all 11 reviews and a separate lock', async (t) => {
  const { store, actor, service, call, target, template, login } = await setup(t);
  const url = '/api/packages/template';
  const participant = await login('participant');
  assert.equal((await call(url, template)).statusCode, 409);
  service.select(actor, select(target));
  assert.equal((await call(url, template, participant)).statusCode, 403);
  assert.equal((await call(url, { ...template, unexpected: true })).statusCode, 400);
  assert.equal((await call('/api/packages/example', request(target))).statusCode, 409);
  for (const mismatch of [
    { serviceId: template.systemId },
    { systemId: 'other' },
    { itId: template.leadershipId },
    { operationsId: template.itId },
    { leadershipId: template.serviceId },
    { leadershipId: 'unknown' },
  ]) {
    const invalid = await call(url, { ...template, ...mismatch });
    assert.equal(invalid.statusCode, 400);
    assert.equal(invalid.json().error.code, 'INVALID_TEMPLATE');
  }
  assert.deepEqual(service.context(actor).drafts, []);
  const response = await call(url, template);
  assert.equal(response.statusCode, 200, response.body);
  let view = response.json<PackageDraftView>();
  const id = view.draft.id;
  assert.deepEqual((await call(url, template)).json(), view);
  assert.equal(view.draft.origin, 'template');
  assert.equal(view.draft.preparation?.exercisedPlanSourceId, null);
  assert.deepEqual(view.draft.target, target);
  assert.deepEqual(view.draft.reviews, Array(5).fill('pending'));
  assert.deepEqual(view.draft.followUpReviews, Array(6).fill('pending'));
  assert.deepEqual(view.coverage, []);
  assert.equal(view.preview?.injects.length, 11);
  assert.equal(view.preview?.roles.length, 3);
  assert.match(view.preview!.scenario!, /Booking files/);
  assert.doesNotMatch(JSON.stringify(view), /Merlion|ClassHub|Tampines|pick-up/);
  assert.equal(view.promptStarts?.length, 33);
  for (const prompt of view.promptStarts!) {
    const item = view.preview!.injects.find((message) => message.id === prompt.injectId)!;
    const body = item.roleBodies!.find((entry) => entry.roleId === prompt.roleId)!.body;
    assert.match(
      body.slice(prompt.start),
      item.followUpOf ? /^No team response is needed for this update\.$/ : /^Discussion:/,
    );
  }
  assert.throws(() => service.freeze(actor, id, revision(view)), /five updates/);
  for (const position of view.draft.plan!.positions)
    view = service.review(actor, id, { ...revision(view), position, decision: 'accepted' });
  assert.throws(() => service.freeze(actor, id, revision(view)), /six follow-ups/);
  for (const followUp of view.draft.plan!.followUps!)
    view = service.reviewFollowUp(actor, id, { ...revision(view), followUp, decision: 'accepted' });
  service.select(actor, select(null, 1));
  assert.throws(() => service.freeze(actor, id, revision(view)), /selected/);
  service.select(actor, select(target, 2));
  const locked = service.freeze(actor, id, revision(view));
  service.select(actor, select(null, 3));
  const exercise = new ExerciseService(store).context(
    actor,
    'technical',
    locked.draft.runId!,
    true,
  );
  assert.equal(exercise.definition.profileId, target.profileId);
  assert.equal(exercise.run.state, 'draft');
  assert.equal(exercise.members.filter((m) => m.kind === 'participant').length, 3);
});

test('the local example can be repeated explicitly but not submitted for AI drafting or images', async (t) => {
  const { store, actor, service, call } = await setup(t, true);
  const revisionId = merlionProfile.revisionId;
  new ProfileService(store).confirm(actor, {
    profileId: merlionProfileId,
    revisionId,
    contentHash: store.profile(merlionProfileId, revisionId)!.contentHash,
    acknowledgeUncertainties: true,
  });
  const context = service.context(actor);
  const input = request(context.target!);
  const original = service.openExample(actor, input);
  const fresh = { ...request(context.target!), fresh: true };
  const next = (await call('/api/packages/example', fresh)).json<PackageDraftView>();
  assert.notEqual(next.draft.id, original.draft.id);
  assert.deepEqual((await call('/api/packages/example', fresh)).json(), next);
  assert.equal(service.openExample(actor, request(context.target!)).draft.id, next.draft.id);
  assert.deepEqual(service.get(actor, original.draft.id), original);
  assert.equal(context.ready, false);
  assert.equal(context.imageReady, false);
  assert.throws(() => service.preview(actor, input), /AI drafting is off/);
  assert.throws(() => service.generate(actor, request(context.target!)), /AI drafting is off/);
  const images = new ArtefactImageService(store, service, true);
  assert.throws(
    () =>
      images.preview(actor, next.draft.id, { ...revision(next), position: 1, artefactIndex: 0 }),
    /disabled/,
  );
  assert.equal(images.claim(), null);
});

test('the helper uses the same confirmed version, needs fresh approval and cannot change profile while work is pending', async (t) => {
  const { service, store, target, actor, call, template, path } = await setup(t, true);
  const url = '/api/packages';
  const body = request(target);
  const current = service.select(actor, select(target));
  assert.equal(current.ready, true);
  const local = service.openTemplate(actor, template);
  const preview = async () => {
    const response = await call(url + '/preview', body);
    assert.equal(response.statusCode, 200, response.body);
    return response.json().hash as string;
  };
  const previous = await preview();
  const imageUrl = url + '/' + local.draft.id + '/images';
  const imageBody = { ...revision(local), position: 1, artefactIndex: 0 };
  const imagePreview = await call(imageUrl + '/preview', imageBody);
  assert.equal(imagePreview.statusCode, 200, imagePreview.body);
  service.select(actor, select(null, 1));
  service.select(actor, select(target, 2));
  const staleImage = await call(imageUrl, imageBody, undefined, imagePreview.json().hash);
  assert.equal(staleImage.statusCode, 409);
  assert.equal(staleImage.json().error.code, 'AI_REVIEW_REQUIRED');
  assert.deepEqual(store.artefactImages.list(), []);
  assert.equal((await call(url, body, undefined, previous)).statusCode, 409);
  assert.equal((await call(url, body)).statusCode, 409);
  const approved = await preview();
  const queued = await call(url, body, undefined, approved);
  assert.equal(queued.statusCode, 200, queued.body);
  const draft = queued.json<PackageDraftView>().draft;
  assert.equal(draft.origin, 'ai');
  const switchBack = select(null, 3);
  assert.throws(() => service.select(actor, switchBack), /Wait for the AI helper/);
  const helperStore = new Store(path);
  try {
    const helper = new GenerationService(helperStore, null, true);
    const job = helper.claim();
    assert.equal(job?.id, draft.id);
    assert.deepEqual(job?.target, target);
    assert.throws(() => service.select(actor, switchBack), /Wait for the AI helper/);
    const result = helper.complete({
      id: draft.id,
      failed: false,
      output: local.draft.plan,
      inputTokens: -1,
      outputTokens: -1,
    });
    assert.equal(result.saved, true);
  } finally {
    helperStore.close();
  }
  const reviewed = service.get(actor, draft.id);
  assert.equal(reviewed.draft.status, 'review');
  const images = new ArtefactImageService(store, service, true);
  images.generate(actor, draft.id, { ...revision(reviewed), position: 1, artefactIndex: 0 });
  assert.throws(() => service.select(actor, switchBack), /Wait for the AI helper/);
  const pending = service.generate(actor, request(target));
  store.transaction(() => {
    store.generation.recover(true);
    store.artefactImages.expire(true, true);
  });
  assert.equal(service.get(actor, pending.draft.id).draft.status, 'failed');
  assert.equal(service.claim(), null);
  assert.equal(images.claim(), null);
  assert.equal(service.select(actor, switchBack).example, merlionProfileId);
});

test('a stale confirmation fails closed even for queued work and never silently opens the example', async (t) => {
  const { actor, target, service, path, store } = await setup(t, true);
  service.select(actor, select(target));
  const queued = service.generate(actor, request(target));
  const db = new DatabaseSync(path);
  try {
    db.prepare('UPDATE confirmations SET content_hash=? WHERE profile_id=?').run(
      '0'.repeat(64),
      target.profileId,
    );
    assert.equal(service.claim(), null);
    assert.equal(store.generation.get(queued.draft.id)?.draft.status, 'failed');
    const stale = service.context(actor);
    assert.equal(stale.selectionRevision, 1);
    assert.equal(stale.profile, null);
    assert.equal(stale.target, null);
    assert.equal(stale.example, undefined);
    assert.equal(stale.ready, false);
    assert.deepEqual(stale.drafts, []);
    assert.equal(service.select(actor, select(null, 1)).example, merlionProfileId);
    db.prepare('UPDATE package_selections SET content_hash=? WHERE actor_id=? AND revision=2').run(
      '0'.repeat(64),
      actor.id,
    );
    assert.throws(() => service.context(actor), /integrity failure/);
  } finally {
    db.close();
  }
});
