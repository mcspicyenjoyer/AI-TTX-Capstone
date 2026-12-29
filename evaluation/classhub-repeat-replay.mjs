// Offline only. Check the 27 December observations, then replay the two corrections
// together on fresh copies. Never transfer a full-record reply to a different snapshot.
import assert from 'node:assert/strict';
import console from 'node:console';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { finalResponses } from '../dist/contracts/aar-responses.js';
import { aarReviewChecks, replyCoverage } from '../dist/contracts/aar-review-checks.js';
import { aarPrompt, fullRecordDraft, validateAar } from '../dist/server/aar-content.js';
import { expandResponseDraft, responseDraftTask } from '../dist/server/aar-responses.js';
import { contentHash } from '../dist/server/integrity.js';
import {
  interpretProviderOutput,
  interpretationPrompt,
  interpretationPromptVersionFor,
  interpretationProviderSchema,
} from '../dist/server/interpretation-content.js';

// Compare the two exercises on the historical recipe AND the current one.
// No recorded response is submitted to a different version for grading.
export function auditRecoveryRecipes(input) {
  const current = interpretationPromptVersionFor(input);
  assert.equal(current, 'response-interpretation-17');
  for (const [version, expected] of [
    [
      'response-interpretation-9',
      'ce88f17c74be1a06b8cd8fad71754f96d5ae346f65f2d4fc449eb51cc4f47e76',
    ],
    [
      'response-interpretation-12',
      'bb4dd49baceda86e05fe92aaaa99000aa3bf7430f2915d7aaafb54782a7236aa',
    ],
    [current, 'a2c2f0e8305a20884e5a72dc37a8fc322c93e8aef1135c80a3fae23ac74e1c07'],
  ]) {
    const rules = interpretationPrompt(input, version).split(
      '\nUNTRUSTED_POSITION_AND_RESPONSE_JSON:\n',
    )[0];
    const schema = interpretationProviderSchema(input, version);
    const digest = contentHash(JSON.stringify({ rules, schema }));
    assert.equal(digest, expected);
    console.log(version, 'recovery instructions and schema:', digest);
  }
}

export function replaySeries(directory, script) {
  const files = [];
  function read(folder, name) {
    const data = JSON.parse(readFileSync(join(directory, folder, name + '.json'), 'utf8'));
    files.push(data);
    return data;
  }
  function call(folder, name) {
    const reply = read(folder, name);
    assert.equal(reply.name, name);
    assert(reply.saved && !reply.failed);
    assert.equal(reply.promptVersion, reply.job.promptVersion);
    return reply;
  }
  function interpretation(reply, row) {
    const {
      job: { input, promptVersion },
      output,
    } = reply;
    assert.equal(contentHash(interpretationPrompt(input, promptVersion)), reply.promptHash);
    const { proposal } = interpretProviderOutput(output, input, promptVersion);
    if (row) {
      for (const field of ['actions', 'rationale', 'informationRequests'])
        assert.equal(input.response[field], row[field]);
      assert.deepEqual(
        Object.fromEntries(proposal.actions.map((a) => [a.actionKey, a.label])),
        row.key,
      );
      assert.equal(
        proposal.recommendedFollowUpId,
        row.branch ? reply.name + '-' + row.branch : null,
      );
    }
    return proposal;
  }
  function draft(folder, name) {
    const reply = call(folder, name);
    const record = read(folder, name + '-draft');
    const {
      job: { snapshot, promptVersion, id },
      output,
    } = reply;
    assert.equal(record.id, id);
    assert.equal(record.review, null);
    assert.equal(record.snapshotHash, snapshot.hash);
    assert.equal(record.snapshotId, snapshot.report.id);
    assert.equal(contentHash(JSON.stringify(snapshot.report)), snapshot.hash);
    const full = name === 'ai';
    const prompt = full
      ? aarPrompt(snapshot, promptVersion)
      : responseDraftTask(snapshot, promptVersion).prompt;
    assert.equal(contentHash(prompt), reply.promptHash);
    const checked = full
      ? validateAar(output, snapshot)
      : expandResponseDraft(output, snapshot, promptVersion);
    assert.deepEqual(checked, record.proposal);
    assert.deepEqual(aarReviewChecks(checked, snapshot), []);
    const { total, uncited } = replyCoverage(snapshot, checked);
    assert.equal(total, 5);
    assert.deepEqual(
      [...uncited],
      full ? [[finalResponses(snapshot)[3].responseId, 'Update 4']] : [],
    );
    const findings = checked.objectives.flatMap((o) => [...o.strengths, ...o.areasForImprovement]);
    const citations = findings.flatMap((f) => f.evidence);
    assert(checked.improvementActions.every((a) => a.status === 'proposed' && !a.owner));
    if (!full) {
      assert.equal(new Set(citations.map((e) => e.recordId + '/' + e.field)).size, 25);
      assert.equal(output.decisions.round4, 'undecided');
      assert.equal(output.decisions.round5, 'proposal');
    }
    console.log(
      folder,
      name,
      'findings, citations, proposals:',
      findings.length,
      citations.length,
      checked.improvementActions.length,
    );
    return reply;
  }
  const series = [];
  for (let i = 1; i <= 3; i++) {
    const folder = 'trial-' + i;
    const inputs = new Map();
    for (const [index, row] of script.entries()) {
      const name = 'position-' + (index + 1);
      const reply = call(folder, name);
      const proposal = interpretation(reply, row);
      if (index === 4) assert.equal(proposal.risks.length, i === 1 ? 0 : 1);
      inputs.set(name, reply);
    }
    const full = draft(folder, 'ai');
    inputs.set('ai', full);
    const compact = draft(folder, 'responses');
    assert.equal(full.job.snapshot.hash, compact.job.snapshot.hash);
    assert.match(compact.output.checks.round4, /resolve/);
    const later = draft('chronology', 'checks-' + i);
    assert.doesNotMatch(later.output.checks.round4, /resolve/);
    assert.match(later.output.checks.round4, /reconcil.*hold.*Director/);
    const corrected = call('decision', 'risk-' + i);
    assert.deepEqual(corrected.job.input, inputs.get('position-5').job.input);
    const advice = interpretation(corrected);
    assert.deepEqual(advice.risks, []);
    assert.equal(advice.recommendedFollowUpId, 'position-5-a');
    assert.deepEqual(
      Object.fromEntries(advice.actions.map((a) => [a.actionKey, a.label])),
      script[4].key,
    );
    inputs.set('position-5', corrected);
    inputs.set('responses', later);
    series.push(inputs);
  }
  const claim = interpretation(call('decision', 'risk-4'));
  assert.equal(claim.risks[0].kind, 'unverified-team-claim');
  const divided = call('decision', 'risk-5');
  const dispute = interpretation(divided);
  assert.equal(dispute.risks[0].kind, 'unresolved-disagreement');
  assert.equal(dispute.recommendedFollowUpId, null);
  assert.deepEqual(Object.fromEntries(dispute.actions.map((a) => [a.actionKey, a.label])), {
    'obtain-restoration-authority': 'unclear',
    'record-owner-and-review-time': 'partial',
    'check-dependencies': 'unclear',
    'validate-engineering-integrity': 'partial',
  });
  // Ordered input: 29 original calls and the nine corresponding saved draft records.
  assert.equal(
    contentHash(JSON.stringify(files)),
    'bc7a19b9342f228815c59c1ec871834819d4a1885518d7a132b5cdecb5ccbdd3',
  );
  // Compare only the instructions and response schema with the separate
  // fictional case. No resubmission or replacement of the original output.
  auditRecoveryRecipes(divided.job.input);
  console.log('Original receipts verified offline.');
  return series;
}

// For each reply, keep it intact, omit its action only, or omit all its
// fields. A reason is a direct citation, but cannot replace the decision.
function auditSelections(raw, snapshot, replies, version) {
  const ids = replies.map((r) => r.responseId);
  assert.equal(ids.length, 5);
  const variations = 3 ** ids.length;
  for (let i = 0; i < variations; i++) {
    const state = new Map(ids.map((id, index) => [id, Math.floor(i / 3 ** index) % 3]));
    const selected = globalThis.structuredClone(raw);
    for (const objective of selected.objectives) {
      for (const section of ['strengths', 'areasForImprovement']) {
        for (const finding of objective[section]) {
          finding.evidence = finding.evidence.filter(({ recordId, field }) =>
            state.get(recordId) === 1 ? field !== 'actions' : state.get(recordId) !== 2,
          );
        }
        objective[section] = objective[section].filter((f) => f.evidence.length);
      }
    }
    const draft = fullRecordDraft(selected, snapshot, version);
    assert.deepEqual(
      draft.decisionContext ?? [],
      ids.filter((id) => state.get(id) !== 0),
    );
    assert.deepEqual(draft.objectives, selected.objectives);
    const coverage = replyCoverage(snapshot, draft);
    assert.deepEqual(
      [...coverage.uncited.keys()],
      ids.filter((id) => state.get(id) === 2),
    );
    assert.equal(coverage.latest.response.id, ids.at(-1));
  }
  return variations;
}

// These pairs differ only in the instructions, not the snapshot. Compare
// direct model evidence before any application-provided context.
export function auditPairs(originals, folder) {
  const receipts = [];
  for (const [i, recorded] of originals.entries()) {
    const original = recorded.get('ai');
    const name = 'pair-' + (i + 1);
    const next = JSON.parse(readFileSync(join(folder, name + '.json'), 'utf8'));
    receipts.push(next);
    assert.equal(next.name, name);
    assert(next.saved && !next.failed);
    assert.equal(next.promptVersion, 'record-only-aar-10');
    assert.equal(next.job.promptVersion, next.promptVersion);
    assert.equal(next.model, original.model);
    assert.equal(next.codexSha256, original.codexSha256);
    const { snapshot } = original.job;
    assert.equal(JSON.stringify(next.job.snapshot), JSON.stringify(snapshot));
    assert.equal(contentHash(aarPrompt(snapshot, next.promptVersion)), next.promptHash);
    const replies = finalResponses(snapshot);
    const old = fullRecordDraft(original.output, snapshot, next.promptVersion);
    assert.deepEqual(old.decisionContext, [replies[3].responseId]);
    assert.equal(replyCoverage(snapshot, old).cited, 4);
    const raw = validateAar(next.output, snapshot);
    assert.equal(replyCoverage(snapshot, raw).cited, 5);
    assert.deepEqual(fullRecordDraft(next.output, snapshot, next.promptVersion), raw);
    assert.deepEqual(aarReviewChecks(raw, snapshot), []);
    const findings = raw.objectives.flatMap((o) => [...o.strengths, ...o.areasForImprovement]);
    assert.equal(findings.length, 10);
    assert.equal(findings.flatMap((f) => f.evidence).length, 20);
    assert.equal(raw.improvementActions.length, 5);
    const team = findings.filter((f) => f.category === 'team-decision');
    for (const { responseId, team: fields } of replies) {
      for (const [label, value] of Object.entries(fields))
        assert(
          team.some((f) =>
            f.evidence.some(
              (e) => e.recordId === responseId && e.field === label && e.quote === value,
            ),
          ),
        );
    }
    assert(
      team.some((f) => {
        const ids = f.evidence.filter((e) => e.field === 'actions').map((e) => e.recordId);
        const fourth = ids.indexOf(replies[3].responseId);
        return fourth !== -1 && ids.indexOf(replies[4].responseId) > fourth;
      }),
    );
    assert(raw.improvementActions.every((a) => a.status === 'proposed' && !a.owner));
    const variations = auditSelections(raw, snapshot, replies, next.promptVersion);
    console.log(
      name,
      '4 -> 5 direct replies; all 15 team fields; earlier disagreement before resolution; no extra context.',
      variations,
      'offline selection variants checked.',
    );
  }
  assert.equal(
    contentHash(JSON.stringify(receipts)),
    '5acdd7447c95249454b46f8f256fb9351a62a1c9d15b0b5527745759e5b6f146',
  );
}
