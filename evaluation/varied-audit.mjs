// Offline only. Check the reserved December receipts against the scripted replies,
// not against the runner's reported score. Never apply output to a different snapshot.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { argv } from 'node:process';
import { finalResponses } from '../dist/contracts/aar-responses.js';
import { aarReviewChecks, replyCoverage } from '../dist/contracts/aar-review-checks.js';
import { aarPrompt, fullRecordDraft } from '../dist/server/aar-content.js';
import { expandResponseDraft, responseDraftTask } from '../dist/server/aar-responses.js';
import { contentHash } from '../dist/server/integrity.js';
import {
  interpretationPrompt,
  interpretProviderOutput,
} from '../dist/server/interpretation-content.js';
import { teams } from './classhub-teams.mjs';
import { withPrintExercise } from './print-exercise.mjs';
import { assertMinimised } from './print-interview.mjs';

const root = argv[2];
assert(argv.length === 3 && isAbsolute(root), 'Supply the private series directory.');
await withPrintExercise(join(root, 'print-generation', 'generation.json'), () => {});
const digests = [];
const unique = new Set();
const runs = new Set();
const labels = {};
const routes = new Set();
const finalSeries = { labels: 0, differences: 0, choices: 0, abstentions: 0 };
const field = (record, label) => record.fields.find((f) => f.label === label)?.value;
const counts = {
  requests: 0,
  answers: 0,
  labels: 0,
  differences: 0,
  closingLabels: 0,
  closingDifferences: 0,
  contactMatches: 0,
  choices: 0,
  abstentions: 0,
  conditions: 0,
  flags: 0,
  fields: 0,
  full: 0,
  short: 0,
};
const cases = [
  'careful',
  'rushed',
  'divided',
  'print',
  'shortcut',
  'dispatch',
  'handover',
  'cautious',
];
for (const name of cases) {
  const team = teams[name];
  const interview = name === 'print' || name === 'dispatch';
  const final = ['dispatch', 'handover', 'cautious'].includes(name);
  const read = (key) => {
    const raw = readFileSync(join(root, name, key + '.json'), 'utf8');
    digests.push([name, key, contentHash(raw)]);
    return JSON.parse(raw);
  };
  const verify = (receipt, prompt) => {
    assert.equal(receipt.failed, false);
    assert.equal(receipt.model, 'gpt-6.1-sol');
    assert.equal(receipt.promptHash, contentHash(prompt));
    assert.equal(receipt.job.promptVersion, receipt.promptVersion);
    if (interview) assertMinimised(prompt);
    counts.requests++;
  };
  assert.deepEqual(read('case'), { team: name, key: contentHash(JSON.stringify(team)) });
  const mismatches = [];
  const choices = [];
  let grades = 0;
  const versions = [];
  for (const [index, row] of team.entries()) {
    const main = 'position-' + (index + 1);
    for (const entry of row.initial ? [row.initial, row] : [row]) {
      const receipt = read(main + (entry === row ? '' : '-initial'));
      const {
        job: { input },
        promptVersion,
        output,
      } = receipt;
      verify(receipt, interpretationPrompt(input, promptVersion));
      assert(receipt.saved);
      versions.push(promptVersion.split('-').at(-1));
      const { actions, rationale, informationRequests, key } = entry;
      assert.deepEqual(input.response, { actions, rationale, informationRequests });
      assert(!unique.has(actions), 'A team action was repeated.');
      unique.add(actions);
      assert.equal(input.releasedRoleBodies.length, 3);
      if (index === 1) {
        assert.equal(
          input.releasedRoleBodies.filter(({ body }) =>
            body.includes(
              'Who would you contact for a decision on restricting connections, and how?',
            ),
          ).length,
          1,
        );
      }
      assert.deepEqual(
        input.expectedActions.map((a) => a.key),
        Object.keys(key),
      );
      const { proposal, branchChecks = [] } = interpretProviderOutput(output, input, promptVersion);
      // Negative control only. Do not replace the original label or count this as a new reply.
      if (name === 'rushed' && index === 1) {
        assert.equal(promptVersion, 'response-interpretation-5');
        assert.throws(
          () => interpretProviderOutput(output, input, 'response-interpretation-10'),
          /explicit authority bypass/,
        );
      }
      assert.deepEqual([...new Set(proposal.risks.map((r) => r.kind))].sort(), entry.risks ?? []);
      counts.flags += proposal.risks.length;
      assert.deepEqual(
        Object.fromEntries(branchChecks.map((b) => [b.key, b.status])),
        entry.conditions ?? {},
      );
      counts.conditions += branchChecks.length;
      const expected = entry.branch ? main + '-' + entry.branch : null;
      assert.equal(proposal.recommendedFollowUpId, expected);
      if (entry.conditions) {
        choices.push(expected ?? 'clarify');
        if (expected) counts.choices++;
        else counts.abstentions++;
      }
      for (const { actionKey, label } of proposal.actions) {
        const expectedLabel = key[actionKey];
        const comparison = (labels[label] ??= {});
        comparison[expectedLabel] = (comparison[expectedLabel] ?? 0) + 1;
        if (entry === row) {
          counts.closingLabels++;
          if (expectedLabel !== label) counts.closingDifferences++;
          if (index === 1 && actionKey === 'verify-contact-route' && expectedLabel === label)
            counts.contactMatches++;
        }
        if (expectedLabel !== label) mismatches.push([index + 1, actionKey, expectedLabel, label]);
        grades++;
      }
      counts.answers++;
    }
  }
  counts.labels += grades;
  counts.differences += mismatches.length;
  const selected = choices.filter((c) => c !== 'clarify');
  assert.equal(selected.length, 3);
  routes.add(selected.join(','));
  if (final) {
    finalSeries.labels += grades;
    finalSeries.differences += mismatches.length;
    finalSeries.choices += selected.length;
    finalSeries.abstentions += choices.length - selected.length;
  }
  const reports = {};
  let binding;
  for (const mode of ['ai', 'responses']) {
    const receipt = read(mode);
    const draft = read(mode + '-draft');
    const {
      job: { snapshot, id },
      output,
      promptVersion,
    } = receipt;
    const { report, hash } = snapshot;
    assert.equal(contentHash(JSON.stringify(report)), hash);
    binding ??= hash;
    assert.equal(hash, binding);
    assert.equal(draft.snapshotHash, hash);
    assert.equal(draft.snapshotId, report.id);
    assert.equal(draft.id, id);
    assert.equal(draft.review, null);
    const full = mode === 'ai';
    const prompt = full
      ? aarPrompt(snapshot, promptVersion)
      : responseDraftTask(snapshot, promptVersion).prompt;
    verify(receipt, prompt);
    const rows = finalResponses(snapshot);
    assert.equal(rows.length, 5);
    for (const [i, r] of rows.entries()) {
      const { actions, rationale, informationRequests, observations, unresolvedGaps } = team[i];
      assert.deepEqual(r.team, { actions, rationale, informationRequests });
      assert.deepEqual(r.facilitator, { observations, unresolvedGaps });
    }
    const releases = report.records.filter((r) => r.kind === 'release');
    assert.equal(releases.length, 8);
    assert.equal(new Set(releases.map((r) => field(r, 'approvalId')).filter(Boolean)).size, 8);
    assert.deepEqual(
      report.records
        .filter((r) => r.kind === 'follow-up-selection')
        .map((r) => field(r, 'chosenInjectId')),
      selected,
    );
    if (full) {
      assert(!runs.has(report.runId));
      runs.add(report.runId);
      if (name === 'dispatch')
        assert.match(
          field(
            report.records.find((r) => r.kind === 'boundary'),
            'practiceLimit',
          ),
          /No written plan was supplied/,
        );
    }
    if (!receipt.saved) {
      assert.equal(name, 'print');
      assert.equal(mode, 'responses');
      assert.equal(draft.status, 'failed');
      assert.throws(
        () => expandResponseDraft(output, snapshot, promptVersion),
        /Missing follow-up question/,
      );
      reports[mode] = { rejected: true };
      continue;
    }
    assert.equal(draft.status, 'ready');
    const checked = full
      ? fullRecordDraft(output, snapshot, promptVersion)
      : expandResponseDraft(output, snapshot, promptVersion);
    assert.deepEqual(draft.proposal, checked);
    const issues = aarReviewChecks(checked, snapshot);
    assert(issues.every((i) => i.kind === 'link'));
    const coverage = replyCoverage(snapshot, checked);
    assert.equal(coverage.total, 5);
    assert.equal(coverage.cited, 5);
    const evidence = checked.objectives
      .flatMap((o) => [...o.strengths, ...o.areasForImprovement])
      .filter((f) => f.category === 'team-decision')
      .flatMap((f) => f.evidence);
    const cited = rows.map((r) =>
      Object.entries(r.team).filter(([key, value]) =>
        evidence.some((e) => e.recordId === r.responseId && e.field === key && e.quote === value),
      ),
    );
    assert(cited.every((fields) => fields.some(([key]) => key === 'actions')));
    const fields = cited.flat().length;
    if (full) {
      if (final) assert.equal(fields, 15);
      counts.fields += fields;
      counts.full++;
    } else {
      assert.equal(fields, 15);
      counts.short++;
    }
    const worksheet = readFileSync(join(root, name, mode + '-worksheet.txt'), 'utf8');
    if (name === 'dispatch') assert.match(worksheet, /No written plan was supplied/);
    assert.match(worksheet, /Final replies cited in the selected report: 5 of 5/);
    assert.equal(
      worksheet.match(/^Criterion \//gm)?.length,
      team.flatMap((r) => Object.keys(r.key)).length,
    );
    reports[mode] = {
      promptVersion,
      fields,
      actions: checked.improvementActions.length,
      issues: issues.map((i) => [i.actionId, i.findingId, i.suggestedId, i.sharedWords]),
      ...(full ? {} : { decisions: Object.values(output.decisions) }),
    };
  }
  console.log(JSON.stringify({ name, versions, grades, mismatches, choices, reports }));
}
const digest = contentHash(JSON.stringify(digests));
assert.equal(digest, '3534312cc9fd2d3581ae2bbc64348aaaae0754410474e1eb8fe3e561b185c668');
console.log('Private series digest:', digest);
console.log('Proposed labels by original key:', labels);
console.log('Distinct played routes:', routes.size);
console.log('After the last change:', finalSeries);
console.log('Requests below exclude the one separate generation receipt.');
console.log(counts);
