// A separate replay of the inspected, unapproved plan drafts. No new generation,
// provider connection, archived approvals, prior responses or participant accounts.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Store } from '../dist/server/storage.js';
import { GenerationService } from '../dist/server/generation-service.js';
import { contentHash } from '../dist/server/integrity.js';
import { generationPrompt, generationPromptVersionFor } from '../dist/server/generation-content.js';
import {
  generationProviderSchema,
  previousGenerationSchemaVersion,
} from '../dist/contracts/generation.js';
import { codexOutputSchema } from '../dist/server/ai-settings.js';
import { plans, checkPlanPrivacy, irpText } from './irp-first-profiles.mjs';

const inspected = {
  lodge: {
    generation: 'df860cb2bdefbed57c5fde5984132d77f1140279f6ff932485e1d2085d6c4c53',
    draft: '9acd7b161523f0b4aaa6417d24daa223889f179446132bffe12557fd3c49d15b',
  },
  signs: {
    generation: 'd7c950fe52f1e25869efe613ae0cea86e99f63ba29fcffd3f63876b2ee36c314',
    draft: 'f17cd6df41695c2d721d1bcbb1da192ba42051cc2a512d2e73f84e8fda13e5ec',
  },
  books: {
    generation: '7f233116ae82eccfd17473a9915a09b78d66a19828dd1bd05c5917e51367ce21',
    draft: '7af5680b963317ed2803624066716a0f676fb0d5abb33ec2ab8cce2ef2156843',
  },
  flowers: {
    generation: '855e83b64a2363cd1220a5334943f8c1551fe9255314a17bffb6168bf1516474',
    draft: '86329059813c90618c4a9dc64b8d37456620095c38562f07009f0019357d30cb',
  },
  exams: {
    generation: '7cd8d7e7de423d8c344c8d1657002eba18e6c4bf12fa95a19f663607654a48be',
    draft: 'ce4cbce3c0ed102c4fac709da56bfce4c15dd40171b5d62e181a4a2e3dab0ce8',
  },
  kiln: {
    generation: 'ff3eb5a2c48aeffb3148df22648ebc462ed2a17dba19eabe12c870c31f4d4179',
    draft: 'b4380994b918c3db767395431b02127d56eabbca4c675c4d58be54903aeb33fb',
  },
};

export async function withPlanExercise(team, path, run) {
  const key = team.slice(4);
  assert(team.startsWith('irp-') && Object.hasOwn(inspected, key));
  const load = (file, digest) => {
    const raw = readFileSync(file, 'utf8');
    assert.equal(contentHash(raw), digest);
    const value = JSON.parse(raw);
    checkPlanPrivacy(key, value);
    return value;
  };
  const receipt = load(path, inspected[key].generation);
  const draft = load(join(dirname(path), 'draft.json'), inspected[key].draft);
  const { profile, target, branchWordingVersion, familyId, id } = receipt.job;
  assert(receipt.saved && receipt.key === team && profile.synthetic);
  assert.equal(profile.organisationName, plans[key].name);
  assert.deepEqual(
    profile.sources.map((s) => s.kind),
    ['irp', 'setup'],
  );
  assert.equal(profile.sources[0].contentHash, contentHash(irpText(key)));
  assert.equal(
    receipt.promptVersion,
    generationPromptVersionFor(profile, familyId, branchWordingVersion),
  );
  assert.equal(
    receipt.promptHash,
    contentHash(generationPrompt(profile, target, familyId, branchWordingVersion)),
  );
  assert.equal(receipt.schemaVersion, receipt.job.schemaVersion ?? previousGenerationSchemaVersion);
  assert.equal(
    receipt.schemaHash,
    contentHash(
      JSON.stringify(codexOutputSchema(generationProviderSchema(familyId, profile, receipt.job))),
    ),
  );
  assert.equal(draft.id, id);
  assert.deepEqual(draft.target, target);
  assert.equal(draft.branchWordingVersion, branchWordingVersion);
  assert.equal(draft.familyId, familyId);
  assert.equal(draft.status, 'review');
  assert.equal(draft.runId, null);
  assert.equal(draft.preparation, undefined);
  assert.deepEqual(draft.plan, receipt.output);
  assert.deepEqual([...draft.reviews, ...draft.followUpReviews], Array(11).fill('pending'));
  const actor = { id: 'demo-facilitator', role: 'facilitator', displayName: 'Demo facilitator' };
  const store = new Store(':memory:');
  try {
    store.addActor(actor, actor.id, 'not-a-login');
    store.transaction(() => {
      store.publishIntakeProfile(profile, actor);
      store.generation.save(draft, 'proposal-saved');
    });
    const service = new GenerationService(store, target, true);
    const original = service.get(actor, id);
    assert.deepEqual(
      original.preview,
      JSON.parse(readFileSync(join(dirname(path), 'preview.json'), 'utf8')),
    );
    const command = () => ({
      commandId: randomUUID(),
      expectedRevision: ready.draft.revision,
      expectedHash: ready.hash,
    });
    let ready = original;
    ready = service.reviewPreparation(actor, id, {
      ...command(),
      roles: draft.plan.roles,
      preparation: { sharedEvidence: [], exercisedPlanSourceId: profile.sources[0].id },
    });
    const prepared = ready.preview;
    // Two drafts preceded the wording change. Review the misleading directory note
    // through the normal editing controls. Do not change their questions or criteria.
    const amended = [];
    if (branchWordingVersion === 'decision-evidence-5') {
      for (const item of [...draft.plan.positions, ...draft.plan.followUps]) {
        if (!item.facilitatorNotes.includes('authority-not-availability')) continue;
        const facilitatorNotes = [
          ...new Set(
            item.facilitatorNotes.map((note) =>
              note === 'authority-not-availability' ? 'grounded-clarifications-only' : note,
            ),
          ),
        ];
        const edit = { ...item, facilitatorNotes };
        const update = { ...command(), decision: 'pending' };
        ready = item.position
          ? service.review(actor, id, { ...update, position: edit })
          : service.reviewFollowUp(actor, id, { ...update, followUp: edit });
        amended.push(item.position ?? item.parent + item.option);
      }
    }
    const pkg = ready.preview;
    assert.deepEqual(ready.coverage, []);
    assert.equal(ready.draft.preparation.exercisedPlanSourceId, profile.sources[0].id);
    assert(JSON.stringify(pkg.briefing).includes(profile.sources[0].title));
    assert.doesNotMatch(
      JSON.stringify(pkg),
      /No written plan was supplied|The contact list says who may approve/,
    );
    assert.deepEqual(
      pkg.injects.filter((i) => i.decisionPoint).map((i) => i.position),
      plans[key].payment ? [2, 4, 5] : [2, 3, 5],
    );
    assert.equal(
      pkg.injects.filter((i) => i.followUpOf?.response === 'information-only').length,
      6,
    );
    assert.deepEqual(
      pkg.injects.map((i) => i.roleBodies),
      prepared.injects.map((i) => i.roleBodies),
    );
    assert.deepEqual(
      pkg.injects.map((i) => i.evaluationCriteria),
      original.preview.injects.map((i) => i.evaluationCriteria),
    );
    checkPlanPrivacy(key, pkg);
    return await run({ store, actor, service, ready, amended });
  } finally {
    store.close();
  }
}
