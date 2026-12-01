import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PackageDraft } from '../src/contracts/generation.js';
import {
  compileGeneratedPackage,
  validateGeneratedPlan,
} from '../src/server/generation-content.js';
import {
  dataTheftPlan,
  familiesProfile,
  familiesTarget,
  generationPlan,
  generationProfile,
  generationTarget,
  paymentPlan,
  withFollowUps,
} from './generation-fixture.js';

test('current main story rejects repeated or out-of-order evidence before package review', () => {
  const plan = paymentPlan();
  assert.doesNotThrow(() => validateGeneratedPlan(plan, familiesProfile, familiesTarget));
  for (const position of plan.positions) position.event = 'notice-decision';
  assert.throws(
    () => validateGeneratedPlan(plan, familiesProfile, familiesTarget),
    /listed story order/,
  );

  const swapped = dataTheftPlan();
  [swapped.positions[0]!.event, swapped.positions[2]!.event] = [
    swapped.positions[2]!.event,
    swapped.positions[0]!.event,
  ];
  assert.throws(
    () => validateGeneratedPlan(swapped, familiesProfile, familiesTarget),
    /listed story order/,
  );
});

test('current decisions can move within their evidence window but not ahead of it', () => {
  const plan = generationPlan();
  assert.doesNotThrow(() =>
    validateGeneratedPlan(withFollowUps(plan), generationProfile, generationTarget),
  );
  plan.positions[0]!.decision = null;
  plan.positions[1]!.decision = 'containment';
  plan.positions[2]!.decision = null;
  plan.positions[3]!.decision = 'minimum-continuity';
  assert.doesNotThrow(() =>
    validateGeneratedPlan(withFollowUps(plan), generationProfile, generationTarget),
  );
  plan.positions[0]!.decision = 'containment';
  plan.positions[1]!.decision = 'minimum-continuity';
  plan.positions[3]!.decision = null;
  assert.throws(
    () => validateGeneratedPlan(withFollowUps(plan), generationProfile, generationTarget),
    /decision belongs with its evidence/,
  );
});

test('compilation keeps the old chronology rules only for an older stored draft', () => {
  const plan = withFollowUps();
  for (const position of plan.positions) position.event = 'scope-request';
  const draft: PackageDraft = {
    id: 'package-earlier-story',
    ownerId: 'facilitator',
    status: 'review',
    revision: 2,
    wordingVersion: 'plain-1',
    target: generationTarget,
    plan,
    reviews: Array(5).fill('accepted'),
    followUpReviews: Array(6).fill('accepted'),
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    runId: null,
    frozenPackageHash: null,
    error: null,
    inputTokens: null,
    outputTokens: null,
  };
  const oldTitles = compileGeneratedPackage(draft, generationProfile)
    .injects.slice(0, 5)
    .map((i) => i.title);
  assert.equal(new Set(oldTitles).size, 1);
  assert.throws(
    () =>
      compileGeneratedPackage(
        { ...draft, branchWordingVersion: 'decision-evidence-1' },
        generationProfile,
      ),
    /listed story order/,
  );
});
