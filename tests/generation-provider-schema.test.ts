import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  familyContent,
  GeneratedPlanOutputSchema,
  generationProviderSchema,
  noteKinds,
} from '../src/contracts/generation.js';
import { codexOutputSchema } from '../src/server/codex-extraction.js';
import { validateGeneratedPlan } from '../src/server/generation-content.js';
import { readStored } from '../src/server/validation.js';
import {
  dataTheftPlan,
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
