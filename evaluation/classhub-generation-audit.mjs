// Compare the two closed cases without starting a worker or opening a writable store.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { argv } from 'node:process';
import { openGenerationRetest, openIntegratedArchive } from './classhub-archive.mjs';
import { generationProviderSchema } from '../src/contracts/generation.js';
import { codexOutputSchema } from '../src/server/codex-extraction.js';
import {
  compileGeneratedPackage,
  generationPromptVersionFor,
  packageCoverageProblems,
  validateGeneratedPlan,
} from '../src/server/generation-content.js';
import { GenerationStore } from '../src/server/generation-store.js';
import { contentHash, fingerprint } from '../src/server/integrity.js';
import { readStored } from '../src/server/validation.js';

const previous = openIntegratedArchive(argv[2]);
const db = openGenerationRetest(argv[3]);
try {
  const original = new GenerationStore(previous).list().find((d) => d.status === 'failed');
  const drafts = new GenerationStore(db).list();
  assert.equal(drafts.length, 1);
  const [draft] = drafts;
  assert.deepEqual(original.target, draft.target);
  assert.equal(original.familyId, draft.familyId);
  const { profileHash } = draft.target;
  const sql = 'SELECT payload FROM profile_revisions WHERE content_hash=?';
  const { payload } = db.prepare(sql).get(profileHash);
  assert.equal(contentHash(payload), profileHash);
  assert(payload === previous.prepare(sql).get(profileHash).payload);
  const profile = JSON.parse(payload);
  const receipt = readFileSync(join(argv[3], 'generation-' + draft.id + '.json'), 'utf8');
  assert.equal(
    contentHash(receipt),
    '5c241c4b75f4536cb8521cd2554f5b2314c4b26efc0c0e89b913ace3c715de60',
  );
  const { schemaVersion, saved, failed, output } = JSON.parse(receipt);
  assert(saved && !failed && schemaVersion === 'family-notes-1');
  readStored(codexOutputSchema(generationProviderSchema(draft.familyId)), output);
  validateGeneratedPlan(output, profile, draft.target, true);
  assert.equal(fingerprint(draft.plan), fingerprint(output));
  assert(draft.status === 'review' && !draft.runId && !draft.frozenPackageHash);
  const reviews = [...draft.reviews, ...draft.followUpReviews];
  assert(reviews.length === 11 && reviews.every((r) => r === 'pending'));
  const pkg = compileGeneratedPackage(draft, profile);
  assert(pkg.injects.length === 11 && pkg.injects.every((c) => c.roleBodies.length === 3));
  assert.deepEqual(packageCoverageProblems(output), []);
  const prompt = generationPromptVersionFor(profile, draft.familyId, draft.branchWordingVersion);
  assert.equal(prompt, 'internal-support-2-scope-1');
  log({
    profileHash,
    schemaVersion,
    prompt,
    status: draft.status,
    pending: reviews.length,
    views: pkg.injects.flatMap((c) => c.roleBodies).length,
    actions: output.positions.flatMap((p) => p.expectedActions).length,
    facilitatorNotes: output.positions.map((p) => p.facilitatorNotes),
  });
} finally {
  db.close();
  previous.close();
}
