import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  familyContent,
  GeneratedPlanOutputSchema,
  generationProviderSchema,
  generationSchemaVersion,
  noteKinds,
} from '../src/contracts/generation.js';
import { codexOutputSchema } from '../src/server/codex-extraction.js';
import { validateGeneratedPlan } from '../src/server/generation-content.js';
import { readStored } from '../src/server/validation.js';
import {
  dataTheftPlan,
  familiesProfile,
  familiesTarget,
  generationProfile,
  generationTarget,
  paymentPlan,
  withFollowUps,
} from './generation-fixture.js';

test('the provider offers only the requested family notes on main and alternative entries', () => {
  for (const plan of [withFollowUps(), paymentPlan(), dataTheftPlan()]) {
    const family = plan.scenario.family;
    const allowed = new Set<string>(familyContent[family].notes);
    const schema = codexOutputSchema(generationProviderSchema(family));
    readStored(schema, plan);
    for (const entry of [plan.positions[1]!, plan.followUps![0]!]) {
      const original = entry.facilitatorNotes;
      for (const note of noteKinds) {
        entry.facilitatorNotes = [note];
        if (allowed.has(note)) readStored(schema, plan);
        else assert.throws(() => readStored(schema, plan), /Invalid stored exercise schema/);
      }
      entry.facilitatorNotes = original;
    }
  }
});

test('payment questions, actions and criteria exclude unrelated recovery checks before submission', () => {
  const plan = paymentPlan();
  const family = plan.scenario.family;
  const current = codexOutputSchema(generationProviderSchema(family, familiesProfile));
  const queuedBefore = codexOutputSchema(
    generationProviderSchema(family, familiesProfile, {
      branchWordingVersion: 'supplier-practice-1',
    }),
  );
  readStored(current, plan);
  for (const entry of [plan.positions[3]!, plan.followUps![0]!]) {
    for (const keys of [
      entry.messages[0]!.questions,
      entry.expectedActions,
      entry.evaluationCriteria,
    ]) {
      const original = keys.splice(0, keys.length, 'check-dependencies');
      assert.throws(() => readStored(current, plan), /Invalid stored exercise schema/);
      readStored(queuedBefore, plan);
      assert.throws(
        () => validateGeneratedPlan(plan, familiesProfile, familiesTarget, true),
        /family's questions/,
      );
      keys.splice(0, keys.length, ...original);
    }
  }
  readStored(current, plan);
});

test('a personal data question stays available to the internal review, not a supplier outage', () => {
  const plan = withFollowUps();
  plan.positions[0]!.messages[0]!.questions = ['check-personal-data'];
  const forVersion = (branchWordingVersion: 'decision-evidence-6' | 'decision-evidence-2') =>
    codexOutputSchema(
      generationProviderSchema(plan.scenario.family, generationProfile, {
        branchWordingVersion,
        schemaVersion: generationSchemaVersion,
      }),
    );
  readStored(forVersion('decision-evidence-6'), plan);
  assert.throws(
    () => readStored(forVersion('decision-evidence-2'), plan),
    /Invalid stored exercise schema/,
  );
});

test('a supplier note on a ransomware update is still refused if the provider ignores its schema', () => {
  const plan = withFollowUps();
  plan.positions[1]!.facilitatorNotes.push('attacker-claims-unverified');
  assert.throws(() => readStored(codexOutputSchema(generationProviderSchema()), plan));
  readStored(GeneratedPlanOutputSchema, plan);
  assert.throws(
    () => validateGeneratedPlan(plan, generationProfile, generationTarget, true),
    /only the selected family's facilitator notes/,
  );
});

test('the reviewed provider format limits assignments to real profile role, system and service IDs', () => {
  const plan = withFollowUps();
  const schema = codexOutputSchema(
    generationProviderSchema(plan.scenario.family, generationProfile),
  );
  readStored(schema, plan);
  const person = plan.roles[0]!.personIds[0]!;
  for (const id of ['invented-role', plan.scenario.systemId, plan.scenario.serviceId]) {
    plan.roles[0]!.personIds[0] = id;
    assert.throws(() => readStored(schema, plan));
    assert.throws(
      () => validateGeneratedPlan(plan, generationProfile, generationTarget),
      /organisation reference/,
    );
  }
  // A schema made for one organisation must not modify the stored contract or another request.
  readStored(GeneratedPlanOutputSchema, plan);
  readStored(codexOutputSchema(generationProviderSchema()), plan);
  plan.roles[0]!.personIds[0] = person;
  [plan.scenario.systemId, plan.scenario.serviceId] = [
    plan.scenario.serviceId,
    plan.scenario.systemId,
  ];
  assert.throws(() => readStored(schema, plan));
});
