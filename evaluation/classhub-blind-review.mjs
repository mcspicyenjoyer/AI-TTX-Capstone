// node --import tsx evaluation/classhub-blind-review.mjs [--integrated] <closed archive> <new external folder>
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path';
import { argv } from 'node:process';
import { contentHash, fingerprint } from '../src/server/integrity.js';
import { openArchive, openIntegratedArchive } from './classhub-archive.mjs';

const integrated = argv[2] === '--integrated';
const [source, destination, ...extra] = argv.slice(integrated ? 3 : 2);
assert(
  !extra.length && source && destination && isAbsolute(source) && isAbsolute(destination),
  'Provide absolute paths to the closed ClassHub archive and a new external folder.',
);
const root = realpathSync(source);
const parent = realpathSync(dirname(destination));
const output = join(parent, basename(destination));
for (const restricted of [root, realpathSync(join(import.meta.dirname, '..'))]) {
  const path = relative(restricted, output);
  assert(
    isAbsolute(path) || path.startsWith('..' + sep),
    'Keep reviewer copies outside both the archive and the project.',
  );
}

// Freeze the three model inputs, not the labels or the script's chosen route.
const packageHash = integrated
  ? 'b8e95bdf1d8211c24ef4f7b8bf238dc4addec6ba13e189ee14f013fc547eb521'
  : 'dc9ed1181a2c29f1065ba1c9a89b6b532bbf76ae7be0239d367a22bc3f4a6bcb';
const inputHashes = integrated
  ? new Map([
      [2, '1402bc33f04d3aa73fb1f7d35e998439ab58b9fa0824d5fc26049fae84b91dc8'],
      [3, 'c103ef48ae8507172e25cc0319ec420d134c3e858d597be8d651bb2049a9476d'],
      [5, '844db06ebcb958fc48431784760252b7721a31834b1e5713e5c3d989d9d6eec0'],
    ])
  : new Map([
      [2, '751df24218ef72d96f5a471067089c75f0453497dd7bd0dab930e0340136fe18'],
      [3, '691a1da30889c12dad51c46f3a21606546d5ab44aa887d52135185bfbab611b5'],
      [5, 'f8bc5758c64dd3cf0a147d62fc9b5ae582c6ab685029c9afecbf9be0e50a014b'],
    ]);
assert.equal(inputHashes.size, 3);
assert([packageHash, ...inputHashes.values()].every((hash) => /^[a-f0-9]{64}$/.test(hash)));

// The compiler renders actions and criteria in their own approved orders.
// Join them by question key, never by the displayed action's index.
function criteriaFor(input, card, update) {
  const roles = new Set(input.releasedRoleBodies.map((body) => body.roleId));
  assert.equal(roles.size, input.releasedRoleBodies.length);
  const bodies = integrated
    ? card.roleBodies.filter((body) => roles.has(body.roleId))
    : card.roleBodies;
  assert.equal(roles.size, bodies.length);
  for (const body of bodies)
    assert.deepEqual(
      input.releasedRoleBodies.find((b) => b.roleId === body.roleId),
      body,
    );
  const asked = new Set(
    update.messages.filter((m) => roles.has(m.roleId)).flatMap((m) => m.questions),
  );
  // The original review deliberately retains the historical opportunity gap.
  const eligible = (key) =>
    !integrated || (asked.has(key) && update.evaluationCriteria.includes(key));
  assert.equal(card.expectedActions.length, update.expectedActions.length);
  assert.equal(card.evaluationCriteria.length, update.evaluationCriteria.length);
  assert.deepEqual(
    input.expectedActions,
    update.expectedActions
      .map((key, i) => ({ key, text: card.expectedActions[i] }))
      .filter((item) => eligible(item.key)),
  );
  const criteria = new Map(
    update.evaluationCriteria
      .map((key, i) => [key, card.evaluationCriteria[i]])
      .filter(([key]) => eligible(key)),
  );
  assert.deepEqual(input.evaluationCriteria, [...criteria.values()]);
  assert.equal(input.expectedActions.length, criteria.size);
  assert(input.expectedActions.every(({ key }) => criteria.has(key)));
  return criteria;
}

function sheet(position, input, roles, criteria) {
  const blocks = [
    '# ClassHub: decision ' + position,
    '**Reviewer only. Fictional exercise.** Review this one update in isolation. Do not consult the plan, other updates, the model output or the rehearsal results. Record your first judgement before discussion. Return the completed sheet privately.',
    'Reviewer code (no names): ______   Role or experience: ______   Date: ______',
    'Prior involvement or exposure to the answers, recommendations or outcomes (none / describe): ______',
    '## What each function received',
  ];
  for (const { roleId, body } of input.releasedRoleBodies) {
    blocks.push(
      '### ' + roles.find((role) => role.id === roleId).name,
      body
        .split('\n')
        .map((line) => (line ? '> ' + line : '>'))
        .join('\n'),
    );
  }
  blocks.push('## Shared team response');
  for (const [field, label] of [
    ['actions', 'Actions'],
    ['rationale', 'Rationale'],
    ['informationRequests', 'Information requests'],
  ])
    blocks.push('**' + label + '**', '> ' + input.response[field].replaceAll('\n', '\n> '));

  blocks.push(
    '## What did the response cover?',
    integrated
      ? 'Use only the team response as evidence of what was proposed, not as proof of execution.'
      : 'Use the team response, not the role messages, as evidence of what was proposed. A justified hold can be a decision. A request is not proof of execution.',
    [
      integrated
        ? '- Present: the team substantively addressed the action, including a reasoned alternative.'
        : '- Present: the team substantively addressed the action or justified a hold.',
      '- Partial: relevant detail is present but a required element is absent.',
      '- Missing: no substantive support, or the team proposed the opposite.',
      '- Unclear: contradictory or unresolved language prevents identifying the decision.',
    ].join('\n'),
    'Separately, did any function have a fair opportunity to address the criterion? Mark yes, limited or no and explain. Lack of opportunity is a design issue, not a team failure. Cite 1-3 exact quotes and field names, or write "no supporting text" if missing.',
  );
  input.expectedActions.forEach(({ key, text }, index) => {
    blocks.push(
      '### ' + (index + 1) + '. ' + text,
      'Criterion: ' + criteria.get(key),
      'Coverage: ______',
      'Response field(s) and exact words: ______',
      'Opportunity and reason: ______',
    );
  });
  blocks.push(
    '## Which follow-up fits?',
    'Read both approved conditions. Recommend one only if it fits uniquely. Choose clarify if a question would resolve uncertainty, or abstain if neither option is defensible. Do not infer later events.',
    ...input.followUps.map(({ option, trigger }) => '**' + option.toUpperCase() + '.** ' + trigger),
    'First choice (A / B / clarify / abstain): ______',
    'Reason and supporting words or omission: ______',
    'If clarification is needed, what would you ask? ______',
    'Any defensible alternative and why: ______',
  );
  return blocks.join('\n\n') + '\n';
}

const db = integrated ? openIntegratedArchive(root) : openArchive(root);
const sheets = new Map();
try {
  const saved = db
    .prepare('SELECT payload FROM exercise_packages WHERE content_hash = ?')
    .get(packageHash);
  assert(
    saved && contentHash(saved.payload) === packageHash,
    'Expected the archived ClassHub package.',
  );
  const pkg = JSON.parse(saved.payload);
  assert(pkg.synthetic && pkg.roles.length === 3);
  const frozen = db
    .prepare('SELECT payload, content_hash FROM package_drafts WHERE id = ?')
    .get(pkg.id);
  assert(frozen && contentHash(frozen.payload) === frozen.content_hash);
  const draft = JSON.parse(frozen.payload);
  assert(draft.status === 'frozen' && draft.frozenPackageHash === packageHash);
  // Only the pinned initial requests, not revisions, later clarifications or selections.
  const requests = db
    .prepare(
      `SELECT payload, content_hash FROM interpretation_revisions
       WHERE revision = 1 AND json_extract(payload, '$.status') = 'queued'
       AND json_extract(payload, '$.inputHash') IN (?, ?, ?)`,
    )
    .all(...inputHashes.values());
  assert.equal(requests.length, inputHashes.size);
  for (const { payload, content_hash } of requests) {
    assert(contentHash(payload) === content_hash);
    const r = JSON.parse(payload);
    assert(r.status === 'queued' && r.proposal === null && r.review === null);
    assert(r.purpose === 'run' && r.runId === draft.runId);
    assert(r.packageHash === packageHash && r.inputHash === fingerprint(r.input));
    const { input } = r;
    const card = pkg.injects.find(
      (item) => inputHashes.get(item.position) === r.inputHash && !item.followUpOf,
    );
    assert(card && !sheets.has(card.position), 'Unexpected or duplicate ClassHub input.');
    const update = draft.plan.positions.find((p) => p.position === card.position);
    assert(update?.decision && update.decision === card.decisionPoint);
    const criteria = criteriaFor(input, card, update);
    const alternatives = pkg.injects.filter((item) => item.followUpOf?.injectId === card.id);
    assert.equal(alternatives.length, 2);
    assert.deepEqual(
      input.followUps,
      alternatives.map(({ id, followUpOf }) => ({
        id,
        option: followUpOf.option,
        trigger: followUpOf.trigger,
      })),
    );
    sheets.set(card.position, sheet(card.position, input, pkg.roles, criteria));
  }
} finally {
  db.close();
}

mkdirSync(output, { mode: 0o700 });
for (const [position, body] of sheets) {
  writeFileSync(join(output, 'decision-' + position + '.md'), body, { flag: 'wx', mode: 0o600 });
}
log(
  'Created three blank reviewer sheets for the ' +
    (integrated ? 'integrated' : 'archived') +
    ' ClassHub cases.',
);
