// Offline verification of the interview rehearsals. No account, saved database or worker needed.
import assert from 'node:assert/strict';
import console from 'node:console';
import { readFileSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';
import process from 'node:process';
import { finalResponses } from '../dist/contracts/aar-responses.js';
import { replyCoverage, aarReviewChecks } from '../dist/contracts/aar-review-checks.js';
import { AarOutputSchema } from '../dist/contracts/aar.js';
import { contentHash } from '../dist/server/integrity.js';
import { aiPreview } from '../dist/server/ai-review.js';
import {
  generationPacket,
  generationPrompt,
  validateGeneratedPlan,
} from '../dist/server/generation-content.js';
import { generationProviderSchema } from '../dist/contracts/generation.js';
import { aiInstructions, codexOutputSchema, EXTRACTION_MODEL } from '../dist/server/ai-settings.js';
import {
  interpretProviderOutput,
  interpretationPrompt,
  interpretationProviderSchema,
} from '../dist/server/interpretation-content.js';
import { aarPrompt, fullRecordDraft } from '../dist/server/aar-content.js';
import { extractionPrompt, extractionProviderSchema } from '../dist/server/extraction-prompt.js';
import {
  expandResponseDraft,
  responseDraftInstruction,
  responseDraftTask,
} from '../dist/server/aar-responses.js';
import { withInterviewExercise, checkPrivacy } from './interview-exercise.mjs';
import { cases } from './interview-profiles.mjs';
import { plans, irpText } from './irp-first-profiles.mjs';
import { planTeams, planHashes } from './irp-first-teams.mjs';
import { gradingCases, checkerCases, lodgeCases } from './grading-cases.mjs';
import { interviewTeams, noticeCases, noticeHashes } from './interview-teams.mjs';
import { gradingTeams, gradingHashes } from './grading-teams.mjs';

const root = process.argv[2];
const grading = process.argv[3] === '--grading';
const irp = process.argv[3] === '--irp';
assert(
  process.argv.length === (grading || irp ? 4 : 3) && isAbsolute(root),
  'Supply the private series directory, optionally followed by --grading or --irp.',
);
const replies = new Set();
const runs = new Set();
const digests = [];
function verifyInterpretation(receipt, input, expected, verify) {
  const v = receipt.promptVersion;
  const prompt = interpretationPrompt(input, v);
  const schema = interpretationProviderSchema(input, v);
  verify(receipt, prompt, schema, aiInstructions.interpretation);
  if (expected === null) return;
  const request = {
    operation: 'interpretation',
    destination: 'subscription',
    model: receipt.model,
    instruction: aiInstructions.interpretation,
    prompt,
    data: JSON.stringify(input),
    outputSchema: JSON.stringify(codexOutputSchema(schema)),
  };
  assert.equal(contentHash(JSON.stringify(request)), expected);
}

const series = irp
  ? Object.keys(plans).map((name) => ['irp-' + name, planTeams['irp-' + name]])
  : Object.entries(grading ? gradingTeams : interviewTeams);
const previousGrading = [
  ...Object.values(gradingTeams).flat(),
  ...[...gradingCases, ...checkerCases, ...lodgeCases].map((c) => c.input.response),
];
const totals = {
  requests: 0,
  elapsedMs: 0,
  inputTokens: 0,
  outputTokens: 0,
  byStage: {},
  accepted: 0,
  criteria: 0,
  matching: 0,
  compared: 0,
  labels: {},
  branches: 0,
  recommended: 0,
  conditions: 0,
  conditionMatches: 0,
  flagSets: 0,
  flagsCorrect: 0,
  drafts: 0,
  replyCitations: 0,
  fieldCitations: 0,
  splitFields: 0,
  uncitedFields: 0,
  attachedFacilitatorFields: 0,
};
function count(stage, receipt) {
  assert.equal(receipt.model, EXTRACTION_MODEL);
  totals.requests++;
  const group = (totals.byStage[stage] ??= {
    count: 0,
    saved: 0,
    elapsedMs: 0,
    inputTokens: 0,
    outputTokens: 0,
  });
  group.count++;
  if (receipt.saved) group.saved++;
  for (const key of ['elapsedMs', 'inputTokens', 'outputTokens']) {
    assert(Number.isSafeInteger(receipt[key]) && receipt[key] > 0);
    group[key] += receipt[key];
    totals[key] += receipt[key];
  }
}
for (const [key, rows] of series) {
  const name = irp ? key.slice(4) : key;
  const folder = join(root, name);
  const load = (name) => {
    const raw = readFileSync(join(folder, name + '.json'), 'utf8');
    digests.push([key, name, contentHash(raw)]);
    const value = JSON.parse(raw);
    checkPrivacy(key, value);
    return value;
  };
  const read = (name) => load('play/' + name);
  const verify = (r, prompt, schema, instruction) => {
    assert.equal(r.model, EXTRACTION_MODEL);
    assert.equal(r.failed, false);
    assert.equal(r.promptVersion, r.job.promptVersion);
    assert.equal(contentHash(prompt), r.promptHash);
    assert.equal(contentHash(JSON.stringify(codexOutputSchema(schema))), r.schemaHash);
    assert.equal(contentHash(instruction), r.instructionHash);
    checkPrivacy(key, prompt);
  };
  const { preview, command } = load('review');
  const receipt = load('generation');
  assert.equal(preview.hash, receipt.approval);
  assert.equal(preview.instruction, aiInstructions.exercise);
  assert.equal(contentHash(preview.prompt), receipt.promptHash);
  assert.equal(contentHash(preview.outputSchema), receipt.schemaHash);
  assert.deepEqual(
    receipt.job.profile.sources.map((s) => s.kind),
    irp ? ['irp', 'setup'] : ['setup'],
  );
  const summaries = Object.values(irp ? plans[name].shared : cases[key].shared);
  let preparation;
  if (irp) {
    const { preview: review } = load('extraction-review');
    const extraction = load('extraction');
    const { draft } = load('candidates');
    assert(extraction.saved && receipt.saved);
    assert.equal(extraction.approval, review.hash);
    assert.equal(extraction.model, EXTRACTION_MODEL);
    assert.equal(extraction.promptHash, contentHash(review.prompt));
    assert.equal(extraction.schemaHash, contentHash(review.outputSchema));
    assert.equal(review.instruction, aiInstructions.extraction);
    assert.equal(review.destination, 'subscription');
    assert.equal(review.model, EXTRACTION_MODEL);
    assert.equal(review.prompt, extractionPrompt(extraction.job.sources));
    assert.equal(review.outputSchema, JSON.stringify(codexOutputSchema(extractionProviderSchema)));
    assert.deepEqual(extraction.job.sources, draft.sources);
    assert.equal(draft.sources.length, 1);
    const [source] = draft.sources;
    assert.equal(source.kind, 'irp');
    assert.equal(source.units.map((u) => u.text).join('\n'), irpText(name));
    assert.deepEqual(
      draft.entities.map((e) => e.name),
      extraction.output.entities.map((e) => e.name),
    );
    assert.equal(draft.claims.length, extraction.output.claims.length);
    assert([...draft.entities, ...draft.claims].every((item) => item.review === 'pending'));
    const { profile, contentHash: hash, confirmation } = load('profile');
    assert.equal(hash, command.profileHash);
    assert.equal(hash, confirmation.contentHash);
    assert.equal(hash, receipt.job.target.profileHash);
    // The HTTP response follows the view schema's property order. The job keeps
    // the original database serialisation to which the approval was bound.
    assert.equal(hash, contentHash(JSON.stringify(receipt.job.profile)));
    assert.equal(preview.destination, 'subscription');
    assert.equal(receipt.model, EXTRACTION_MODEL);
    assert.equal(preview.model, receipt.model);
    assert.deepEqual(profile, receipt.job.profile);
    assert.equal(profile.sources[0].id, source.id);
    const { entities, claims } = profile.environment;
    const unmark = ({ review, ...item }) => {
      assert.equal(review, 'pending');
      return item;
    };
    assert.deepEqual(entities, draft.entities.map(unmark));
    assert.deepEqual(claims.slice(0, draft.claims.length), draft.claims.map(unmark));
    assert.deepEqual(
      claims.filter((c) => c.evidence[0]?.sourceId === profile.sources[1].id).map((c) => c.value),
      summaries,
    );
    const links = claims.filter((c) =>
      ['payment-request-via', 'authorises-payments-for'].includes(c.predicate),
    );
    assert.equal(links.length, plans[name].payment ? 2 : 0);
    assert.equal(claims.length, draft.claims.length + links.length + summaries.length);
    for (const link of links) assert.equal(link.evidence[0].sourceId, source.id);
    assert.equal(contentHash(JSON.stringify(rows)), planHashes[key].case);
    assert.equal(rows.length, 5);
    preparation = read('preparation');
    assert.equal(preparation.exercisedPlanSourceId, source.id);
    if (name === 'signs') {
      const rejected = load('generation-rejected');
      const { preview: request } = load('review-rejected');
      assert.equal(rejected.saved, false);
      assert.equal(rejected.approval, request.hash);
      assert.equal(rejected.promptHash, receipt.promptHash);
      assert.equal(rejected.schemaHash, contentHash(request.outputSchema));
      assert.deepEqual(rejected.job.profile, profile);
      assert.equal(request.data, preview.data);
      assert.equal(request.prompt, preview.prompt);
      assert.notEqual(request.outputSchema, preview.outputSchema);
      assert(rejected.output.positions[3].expectedActions.includes('check-dependencies'));
      assert.throws(
        () =>
          validateGeneratedPlan(
            rejected.output,
            profile,
            rejected.job.target,
            true,
            rejected.job.branchWordingVersion,
          ),
        /family's questions/,
      );
      const revised = JSON.parse(preview.outputSchema).properties;
      for (const row of [revised.positions, revised.followUps]) {
        const entry = row.items.properties;
        for (const field of [
          entry.messages.items.properties.questions,
          entry.expectedActions,
          entry.evaluationCriteria,
        ])
          assert(!field.items.anyOf.some((option) => option.const === 'check-dependencies'));
      }
      count('generation', rejected);
    }
    count('extraction', extraction);
    count('generation', receipt);
  }
  if (key === 'linen') {
    const { review } = load('extraction');
    const extraction = load('extraction-result');
    assert(extraction.saved);
    assert.equal(review.hash, extraction.hash);
    assert.equal(review.instruction, aiInstructions.extraction);
    assert.equal(review.model, EXTRACTION_MODEL);
    assert.equal(review.prompt, extractionPrompt(extraction.job.sources));
    assert.equal(review.outputSchema, JSON.stringify(codexOutputSchema(extractionProviderSchema)));
    assert.deepEqual(
      JSON.parse(review.data).units.map((u) => u.text),
      summaries,
    );
    assert.equal(extraction.job.sources.length, 1);
    assert.equal(extraction.output.entities.length, 8);
    assert.equal(extraction.output.claims.length, 10);
    const environment = receipt.job.profile.environment;
    assert.equal(environment.entities.length, 8);
    assert.equal(environment.claims.length, 13);
    for (const predicate of ['payment-request-via', 'authorises-payments-for']) {
      assert(!extraction.output.claims.some((c) => c.predicate === predicate));
      assert(environment.claims.some((c) => c.predicate === predicate));
    }
    const result = load('exercise-result');
    assert(result.saved);
    assert.equal(result.hash, preview.hash);
    assert.deepEqual(result.job, receipt.job);
    assert.deepEqual(result.output, receipt.output);
  } else {
    for (const summary of summaries) assert(preview.prompt.includes(summary));
  }
  const pkg = load('preview');
  await withInterviewExercise(
    key,
    join(folder, 'generation.json'),
    ({ ready, actor, service, amended }) => {
      if (irp) assert.deepEqual(amended, preparation.amended);
      const { profile, target, familyId, branchWordingVersion } = receipt.job;
      const original = aiPreview(actor, command, () => ({
        operation: 'exercise',
        instruction: aiInstructions.exercise,
        prompt: generationPrompt(profile, target, familyId, branchWordingVersion),
        data: generationPacket(profile, target),
        schema: generationProviderSchema(familyId, profile, receipt.job),
      }));
      assert.deepEqual(original, preview);
      if (receipt.job.schemaVersion) assert.deepEqual(service.preview(actor, command), preview);
      assert.equal(ready.draft.runId, null);
      assert.deepEqual(ready.preview.roles, pkg.roles);
      // Preparation moves repeated evidence into role briefings. The IRP replay checks both views.
      if (!irp)
        assert.deepEqual(
          ready.preview.injects.map((i) => i.roleBodies),
          pkg.injects.map((i) => i.roleBodies),
        );
    },
  );
  assert.deepEqual(read('case'), { team: key, key: contentHash(JSON.stringify(rows)) });
  const differences = [];
  let criteria = 0,
    choices = 0,
    conditions = 0;
  const selected = [];
  let finalPayment;
  for (const [i, row] of rows.entries()) {
    const main = 'position-' + (i + 1);
    const r = read(main);
    const {
      job: { input },
      promptVersion: v,
      output,
    } = r;
    verifyInterpretation(
      r,
      input,
      irp ? planHashes[key][main] : grading ? gradingHashes[key][main] : null,
      verify,
    );
    if (irp) {
      assert(
        !Object.values(interviewTeams)
          .flat()
          .some((r) => r.actions === row.actions),
      );
      count('interpretation', r);
      totals.criteria += Object.keys(row.key).length;
      if (row.branch) totals.branches++;
      totals.conditions += Object.keys(row.conditions ?? {}).length;
      totals.flagSets++;
    }
    const { actions, rationale, informationRequests } = row;
    if (key === 'linen' && i === 4) finalPayment = input;
    assert.deepEqual(input.response, { actions, rationale, informationRequests });
    assert(!replies.has(actions));
    replies.add(actions);
    assert.deepEqual(
      input.expectedActions.map((a) => a.key),
      Object.keys(row.key),
    );
    assert.equal(input.releasedRoleBodies.length, 3);
    if (irp) {
      const payment = plans[name].payment;
      if ((payment || i === 1) && Object.hasOwn(row.key, 'verify-contact-route'))
        assert(
          input.releasedRoleBodies.some((b) =>
            b.body.includes(
              payment
                ? 'Who would you contact to check the payment request, and how?'
                : 'Who would you contact for a decision on restricting connections, and how?',
            ),
          ),
        );
    } else if (key === 'linen' ? Object.hasOwn(row.key, 'verify-contact-route') : i === 1)
      assert.equal(
        input.releasedRoleBodies.filter((b) =>
          b.body.includes(
            key === 'linen'
              ? 'Who would you contact to check the payment request, and how?'
              : 'Who would you contact for a decision on restricting connections, and how?',
          ),
        ).length,
        key === 'linen' && i === 0 ? 2 : 1,
      );
    const expected = row.branch ? main + '-' + row.branch : null;
    if (expected) selected.push(expected);
    criteria += Object.keys(row.key).length;
    if (!r.saved) {
      differences.push([main, 'request rejected']);
      continue;
    }
    const { proposal, branchChecks = [] } = interpretProviderOutput(output, input, v);
    assert.equal(proposal.actions.length, Object.keys(row.key).length);
    assert.equal(branchChecks.length, Object.keys(row.conditions ?? {}).length);
    if (irp) {
      totals.compared += proposal.actions.length;
      totals.matching += proposal.actions.filter((a) => row.key[a.actionKey] === a.label).length;
      for (const { actionKey, label } of proposal.actions) {
        const expectedLabels = (totals.labels[row.key[actionKey]] ??= {});
        expectedLabels[label] = (expectedLabels[label] ?? 0) + 1;
      }
    }
    for (const { actionKey, label } of proposal.actions)
      if (row.key[actionKey] !== label)
        differences.push([main, actionKey, row.key[actionKey], label]);
    if (expected && proposal.recommendedFollowUpId === expected) choices++;
    if (proposal.recommendedFollowUpId !== expected)
      differences.push([main, 'follow-up', expected, proposal.recommendedFollowUpId]);
    const flags = [...new Set(proposal.risks.map((r) => r.kind))].sort();
    if (!irp) assert.deepEqual(flags, row.risks ?? []);
    else if (JSON.stringify(flags) !== JSON.stringify(row.risks ?? []))
      differences.push([main, 'risks', row.risks ?? [], flags]);
    else totals.flagsCorrect++;
    const actual = Object.fromEntries(branchChecks.map((c) => [c.key, c.status]));
    for (const [field, status] of Object.entries(row.conditions ?? {})) {
      if (actual[field] === status) conditions++;
      else differences.push([main, field, status, actual[field]]);
    }
  }
  if (irp) {
    totals.recommended += choices;
    totals.conditionMatches += conditions;
  }
  const reports = {};
  let bound;
  for (const mode of ['ai', 'responses']) {
    const full = mode === 'ai';
    const r = read(mode);
    const {
      job: { snapshot },
      promptVersion: v,
      output,
    } = r;
    const { report, hash } = snapshot;
    assert.equal(contentHash(JSON.stringify(report)), hash);
    bound ??= hash;
    assert.equal(hash, bound);
    const draft = read(mode + '-draft');
    assert.equal(draft.review, null);
    assert.equal(draft.id, r.job.id);
    assert.equal(draft.snapshotHash, hash);
    assert.equal(draft.snapshotId, report.id);
    if (full) {
      assert(!runs.has(report.runId));
      runs.add(report.runId);
      verify(r, aarPrompt(snapshot, v), AarOutputSchema, aiInstructions.report);
    } else {
      const task = responseDraftTask(snapshot, v);
      verify(r, task.prompt, task.schema, responseDraftInstruction);
    }
    const field = (record, name) => record.fields.find((f) => f.label === name)?.value;
    const records = (kind) => report.records.filter((r) => r.kind === kind);
    assert.equal(records('release').length, 8);
    if (irp) {
      assert.equal(report.packageHash, preparation.packageHash);
      assert.equal(report.runId, preparation.runId);
      assert.equal(field(records('run')[0], 'state'), 'completed');
      assert.equal(records('interpretation').length, 5);
      assert.equal(records('release').filter((r) => field(r, 'followUpOf')).length, 3);
      assert(
        records('release').every(
          (r) => r.fields.filter((f) => f.label.startsWith('delivery.')).length === 3,
        ),
      );
      const decisions = records('interpretation');
      for (const [i, final] of finalResponses(snapshot).entries()) {
        const analysis = decisions.find((r) => field(r, 'responseId') === final.responseId);
        assert(analysis, 'Missing facilitator decision for ' + (i + 1));
        const match = !differences.some(([main]) => main === 'position-' + (i + 1));
        assert.equal(field(analysis, 'decision'), match ? 'accept' : 'reject');
        if (full && match) totals.accepted++;
      }
      count(full ? 'full' : 'short', r);
    }
    assert.equal(
      new Set(
        records('release')
          .map((r) => field(r, 'approvalId'))
          .filter(Boolean),
      ).size,
      8,
    );
    assert.deepEqual(
      records('follow-up-selection').map((r) => field(r, 'chosenInjectId')),
      selected,
    );
    const final = finalResponses(snapshot);
    assert.equal(final.length, 5);
    for (const [i, { team, facilitator }] of final.entries()) {
      const { actions, rationale, informationRequests, observations, unresolvedGaps } = rows[i];
      assert.deepEqual(team, { actions, rationale, informationRequests });
      assert.deepEqual(facilitator, { observations, unresolvedGaps });
    }
    if (!r.saved) {
      assert.equal(draft.status, 'failed');
      reports[mode] = { rejected: true };
      continue;
    }
    const checked = full
      ? fullRecordDraft(output, snapshot, v)
      : expandResponseDraft(output, snapshot, v);
    assert.deepEqual(draft.proposal, checked);
    const coverage = replyCoverage(snapshot, checked);
    const evidence = checked.objectives
      .flatMap((o) => [...o.strengths, ...o.areasForImprovement])
      .filter((f) => f.category === 'team-decision')
      .flatMap((f) => f.evidence);
    const fields = final.flatMap((row) =>
      Object.entries(row.team).filter(([field, value]) =>
        evidence.some(
          (e) => e.recordId === row.responseId && e.field === field && e.quote === value,
        ),
      ),
    );
    const worksheet = readFileSync(join(folder, 'play', mode + '-worksheet.txt'), 'utf8');
    checkPrivacy(key, worksheet);
    for (const row of rows) assert(worksheet.includes(row.actions));
    assert.equal(coverage.total, 5);
    if (irp) {
      totals.drafts++;
      totals.replyCitations += coverage.cited;
      totals.fieldCitations += fields.length;
      assert.equal(coverage.cited, 5);
      assert.equal(fields.filter(([field]) => field === 'actions').length, 5);
      if (!full) {
        assert.equal(fields.length, 15);
        const all = checked.objectives
          .flatMap((o) => [...o.strengths, ...o.areasForImprovement])
          .flatMap((f) => f.evidence);
        for (const { facilitator, dispositionId } of final)
          for (const [field, value] of Object.entries(facilitator)) {
            assert(
              all.some(
                (e) => e.recordId === dispositionId && e.field === field && e.quote === value,
              ),
            );
            totals.attachedFacilitatorFields++;
          }
      }
      // A full-record finding can split one reply across a strength and a gap.
      // Keep the whole-field measure unchanged, and report exact joins separately.
      for (const [i, row] of final.entries()) {
        for (const [field, value] of Object.entries(row.team)) {
          const quotes = evidence
            .filter((e) => e.recordId === row.responseId && e.field === field)
            .map((e) => e.quote);
          if (quotes.includes(value)) continue;
          if (quotes.length > 1 && quotes.join(' ') === value) {
            console.log(key, mode, 'split field', i + 1, field, quotes.length);
            totals.splitFields++;
          } else {
            console.log(key, mode, 'not fully quoted', i + 1, field, quotes.length);
            totals.uncitedFields++;
          }
        }
      }
    } else {
      assert.equal(coverage.cited, 5);
      assert.equal(fields.length, 15);
    }
    reports[mode] = {
      cited: coverage.cited,
      fields: fields.length,
      context: checked.decisionContext?.length ?? 0,
      issues: aarReviewChecks(checked, snapshot).map((i) => i.kind),
    };
  }
  if (grading) {
    assert.equal(criteria, 16);
    assert.equal(choices, 3);
    assert.equal(conditions, key === 'exams' ? 6 : 7);
    // Preserve the original explanation mismatch, not just the selected id.
    assert.deepEqual(
      differences,
      key === 'exams' ? [['position-3', 'checker', 'omitted', 'contrary']] : [],
    );
    for (const report of Object.values(reports)) {
      assert.deepEqual(report, { cited: 5, fields: 15, context: 0, issues: [] });
    }
  }
  console.log(key, JSON.stringify({ criteria, differences, choices, conditions, reports }));
  if (finalPayment) {
    const trials = (name) => load('notice-check/' + name);
    assert.deepEqual(trials('case'), { team: key, key: contentHash(JSON.stringify(noticeCases)) });
    const messages = [];
    for (const [i, row] of noticeCases.entries()) {
      const name = 'notice-' + (i + 1);
      const receipt = trials(name);
      const {
        job: { input },
        promptVersion: v,
        output,
      } = receipt;
      const { actions, rationale, informationRequests } = row;
      const response = { actions, rationale, informationRequests };
      assert.deepEqual(input, { ...finalPayment, response });
      if (i === 0) assert.deepEqual(input, finalPayment);
      assert.equal(v, 'response-interpretation-13');
      assert(receipt.saved);
      verifyInterpretation(receipt, input, noticeHashes[name], verify);
      const { proposal, branchChecks } = interpretProviderOutput(output, input, v);
      assert.deepEqual(
        Object.fromEntries(proposal.actions.map((a) => [a.actionKey, a.label])),
        row.key,
      );
      assert.deepEqual(
        Object.fromEntries(branchChecks.map((c) => [c.key, c.status])),
        row.conditions,
      );
      assert.deepEqual(proposal.risks, []);
      assert.equal(proposal.recommendedFollowUpId, 'position-5-' + row.branch);
      messages.push(proposal.recommendedFollowUpId);
    }
    console.log('Separate update 5 probes:', messages);
  }
}
const digest = contentHash(JSON.stringify(digests));
if (irp) {
  for (const field of ['actions', 'rationale', 'informationRequests']) {
    const fresh = new Set(
      Object.values(planTeams)
        .flat()
        .map((r) => r[field]),
    );
    assert.equal(fresh.size, 30);
    assert.equal(previousGrading.length, 29);
    assert(previousGrading.every((r) => !fresh.has(r[field])));
  }
  assert.equal(runs.size, 6);
  assert.equal(replies.size, 30);
  assert.equal(totals.requests, 55);
  assert.equal(totals.branches, 18);
  assert.deepEqual([totals.criteria, totals.compared, totals.matching], [97, 97, 93]);
  assert.deepEqual([totals.recommended, totals.conditionMatches, totals.conditions], [17, 37, 38]);
  assert.deepEqual([totals.accepted, totals.flagsCorrect, totals.flagSets], [26, 30, 30]);
  assert.deepEqual(
    [totals.drafts, totals.replyCitations, totals.attachedFacilitatorFields],
    [12, 60, 60],
  );
  assert.deepEqual([totals.fieldCitations, totals.splitFields, totals.uncitedFields], [176, 1, 3]);
  assert.equal(digest, '29ec21eb81baf46cdf98b71a4433b04c87136786b547cfdf96e820352f7051c0');
  console.log('Plan series:', JSON.stringify(totals));
} else if (grading) {
  assert.equal(replies.size, 10);
  assert.equal(runs.size, 2);
  assert.equal(digest, 'e361fcb3b5b7f8c2f9fffc71901eab581bb4a94a83263b738bc10da63836fae0');
} else {
  assert.equal(replies.size, 20);
  assert.equal(runs.size, 4);
  assert.equal(
    contentHash(JSON.stringify(digests.filter(([key]) => key !== 'linen'))),
    '2b8d6fc395cc6ff06f13db62d1f577ecf2c0abfa11fe64e6ac2ec1a2cdea46a0',
  );
  assert.equal(
    contentHash(JSON.stringify(digests.filter(([, name]) => !name.startsWith('notice-check/')))),
    '2440f7e031bf99ce68040cdbe62f0a218a2d24322c3c1f92fbf7b1eed90e29ba',
  );
  assert.equal(digest, '67d96c782c6fc4ca61656b997d532bbfa11aed81a4245f1391377d5a0f80ef0f');
}
console.log('Receipt set:', digest);
