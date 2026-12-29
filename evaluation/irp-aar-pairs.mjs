// Regenerate only the two AARs per pinned fictional exercise. Never reopen a run,
// submit to an archived job, or reuse the original model's output as evidence.
import assert from 'node:assert/strict';
import console from 'node:console';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import process from 'node:process';
import { checkPlanPrivacy } from './irp-first-profiles.mjs';
import { AarOutputSchema } from '../dist/contracts/aar.js';
import { finalResponses, responsesVersion } from '../dist/contracts/aar-responses.js';
import {
  aarReviewChecks,
  openPointLinks,
  replyCoverage,
} from '../dist/contracts/aar-review-checks.js';
import { aarPrompt, aarPromptVersion, fullRecordDraft } from '../dist/server/aar-content.js';
import {
  expandResponseDraft,
  responseDraftInstruction,
  responseDraftTask,
} from '../dist/server/aar-responses.js';
import { aiInstructions, codexOutputSchema } from '../dist/server/ai-settings.js';
import { prepareDataDirectory } from '../dist/server/config.js';
import { auditCodexBoundary } from '../dist/server/codex-isolation.js';
import {
  EXTRACTION_MODEL,
  prepareCodex,
  resolveCodexExecutable,
  runCodexStructured,
} from '../dist/server/codex-extraction.js';
import { contentHash } from '../dist/server/integrity.js';

const pins = {
  kiln: 'b6e950da05b011946f80c01afbe74cd87d187f350b1b8de66e8ac07cb3f7d41e',
  exams: '7af3c7247402d8bff89f00e10940790819c33c5b3c790a2b2bbf6afdb1ee8ea0',
  flowers: 'fae970770606d0bc4d11a421d839084d943ac29dc0cf2b7173316bfffabb7dc2',
  signs: '6471014e850814fb95dbf34ef18ad715f9259bb823e6d38d5fd533fc5da95497',
  books: '28d8d25328e39c144ea531574028649b7fd6d1b0bcd9d745b8aeeb966ae547a3',
  lodge: 'ed2328f620ca3aa3b87bb189869df4ffeaca627e038515e0241d408f9e1381a1',
};
const [mode, source, out, confirmation, ...extra] = process.argv.slice(2);
const live = mode === '--live';
assert(
  !extra.length &&
    source &&
    isAbsolute(source) &&
    ((mode === '--preview' && !out) ||
      (out &&
        isAbsolute(out) &&
        ((mode === '--audit' && !confirmation) || (live && confirmation)))),
  'Use --preview ARCHIVE, --live ARCHIVE NEW_DIRECTORY PREVIEW_HASH or --audit ARCHIVE DIRECTORY.',
);
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const digest = (value) => contentHash(JSON.stringify(value));
const manifest = mode === '--audit' ? read(join(out, 'requests.json')) : undefined;
const previousPair =
  manifest &&
  digest(manifest) === '09b814520698ef66dc26a491362866c8f5eb12cdf68a3f7f6207ac16fde66722';
const save = (name, receipt) =>
  writeFileSync(join(out, name + '.json'), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });

function taskFor(short, snapshot, version) {
  return short
    ? { ...responseDraftTask(snapshot, version), instruction: responseDraftInstruction }
    : {
        prompt: aarPrompt(snapshot, version),
        schema: AarOutputSchema,
        instruction: aiInstructions.report,
      };
}

function hashes(task) {
  return {
    promptHash: contentHash(task.prompt),
    instructionHash: contentHash(task.instruction),
    schemaHash: digest(codexOutputSchema(task.schema)),
  };
}

function expand(short, output, snapshot, version) {
  return short
    ? expandResponseDraft(output, snapshot, version)
    : fullRecordDraft(output, snapshot, version);
}

function pair(key) {
  const before = ['ai', 'responses'].map((name) => read(join(source, key, 'play', name + '.json')));
  assert.equal(digest(before), pins[key], 'Different original receipt pair: ' + key);
  const { snapshot } = before[0].job;
  assert.deepEqual(snapshot, before[1].job.snapshot);
  assert.equal(snapshot.hash, digest(snapshot.report));
  assert.equal(finalResponses(snapshot)?.length, 5);
  return before.map((original, index) => {
    const short = index === 1;
    assert.equal(original.saved, true);
    assert.equal(original.failed, false);
    assert.equal(original.model, EXTRACTION_MODEL);
    assert.equal(original.promptVersion, short ? 'final-responses-aar-4' : 'record-only-aar-11');
    const previous = taskFor(short, snapshot, original.promptVersion);
    for (const [field, value] of Object.entries(hashes(previous)))
      assert.equal(original[field], value);
    const saved = read(join(source, key, 'play', original.name + '-draft.json'));
    assert.equal(saved.snapshotHash, snapshot.hash);
    assert.deepEqual(
      expand(short, original.output, snapshot, original.promptVersion),
      saved.proposal,
    );
    // A future default must not silently turn an audit into a different comparison.
    const promptVersion = previousPair
      ? short
        ? 'final-responses-aar-5'
        : 'record-only-aar-12'
      : short
        ? 'final-responses-aar-6'
        : 'record-only-aar-13';
    if (mode !== '--audit')
      assert.equal(promptVersion, short ? responsesVersion : aarPromptVersion);
    const task = taskFor(short, snapshot, promptVersion);
    // No new sources or leaked review answers, including in the shorter request.
    assert.deepEqual(
      JSON.parse(task.prompt.split('\n').at(-1)),
      short ? previous.evidence : snapshot,
    );
    checkPlanPrivacy(key, [task.prompt, task.instruction, codexOutputSchema(task.schema)]);
    const request = {
      name: key + (short ? '-responses' : '-ai'),
      destination: 'subscription',
      model: EXTRACTION_MODEL,
      snapshotHash: snapshot.hash,
      promptVersion,
      ...hashes(task),
    };
    return { request, short, snapshot, task, original, before: saved.proposal };
  });
}

const tasks = Object.keys(pins).flatMap(pair);
const requests = tasks.map(({ request }) => request);
const batch = digest(requests);
console.log('12 paired requests, six original records, subscription only. Preview SHA-256:', batch);

function evaluate({ short, snapshot, request }, result) {
  const draft = expand(short, result.output, snapshot, request.promptVersion);
  const { cited, total } = replyCoverage(snapshot, draft);
  const checks = aarReviewChecks(draft, snapshot);
  console.log(
    request.name,
    result.elapsedMs,
    'ms, replies',
    cited,
    '/',
    total,
    'review flags',
    checks.length,
  );
  return { draft, checks };
}

// Count exact whole fields once, not every occurrence of a repeated quotation.
// Whether the placement and advice are justified remains a facilitator decision.
function tally(totals, snapshot, draft, receipt) {
  const row = (totals[receipt.promptVersion] ??= {
    drafts: 0,
    findings: 0,
    proposals: 0,
    quotes: 0,
    wholeTeamFields: 0,
    openNotes: 0,
    directNoteLinks: 0,
    relatedReplies: 0,
    inputTokens: 0,
    outputTokens: 0,
    elapsedMs: 0,
  });
  const findings = draft.objectives.flatMap((o) => [...o.strengths, ...o.areasForImprovement]);
  const team = findings.filter((f) => f.category === 'team-decision').flatMap((f) => f.evidence);
  for (const { responseId, team: fields } of finalResponses(snapshot)) {
    for (const [field, quote] of Object.entries(fields)) {
      if (team.some((e) => e.recordId === responseId && e.field === field && e.quote === quote))
        row.wholeTeamFields++;
    }
  }
  row.drafts++;
  row.findings += findings.length;
  row.proposals += draft.improvementActions.length;
  row.quotes += findings.flatMap((f) => f.evidence).length;
  const notes = openPointLinks(snapshot, draft);
  row.openNotes += notes.length;
  row.directNoteLinks += notes.filter((n) => n.linked).length;
  row.relatedReplies += draft.improvementActions.filter((a) => a.relatedReply).length;
  for (const key of ['inputTokens', 'outputTokens', 'elapsedMs']) row[key] += receipt[key];
}

if (live) {
  assert.equal(confirmation, batch, 'Review the new request set first.');
  assert(
    !existsSync(out) && relative(source, out).startsWith('..' + sep),
    'Use a fresh directory outside the archive.',
  );
  const directory = prepareDataDirectory(out, process.cwd());
  const exe = resolveCodexExecutable('auto');
  save('requests', requests);
  for (const item of tasks) {
    const { task, request } = item;
    const { codexVersion, codexSha256 } = await auditCodexBoundary(exe, directory);
    await prepareCodex(exe, directory, task.schema, task.instruction);
    const start = Date.now();
    const receipt = {
      ...request,
      codexVersion,
      codexSha256,
      startedAt: new Date(start).toISOString(),
    };
    let result;
    try {
      result = await runCodexStructured(exe, directory, task.prompt);
    } catch (error) {
      save(request.name, { ...receipt, elapsedMs: Date.now() - start, failed: true });
      throw error; // Never retry a subscription call automatically.
    }
    const completed = { ...receipt, ...result, elapsedMs: Date.now() - start, failed: false };
    save(request.name, completed);
    try {
      save(request.name + '-review', evaluate(item, completed));
    } catch (error) {
      console.log(request.name, 'not validated:', error.message);
    }
  }
} else if (mode === '--audit') {
  assert.deepEqual(manifest, requests);
  const results = [];
  const reviews = [];
  const currentChecks = [];
  const totals = {};
  for (const item of tasks) {
    const { name } = item.request;
    const result = read(join(out, name + '.json'));
    assert.equal(result.failed, false);
    for (const [field, value] of Object.entries(item.request)) assert.equal(result[field], value);
    const reviewed = evaluate(item, result);
    const saved = read(join(out, name + '-review.json'));
    // Reproduce every word of the draft. Local warnings can change after a trial.
    assert.deepEqual(saved.draft, reviewed.draft);
    reviews.push(saved);
    currentChecks.push(reviewed);
    console.log(name, 'original flags', saved.checks.length);
    tally(totals, item.snapshot, item.before, item.original);
    tally(totals, item.snapshot, reviewed.draft, result);
    results.push(result);
  }
  if (previousPair) {
    assert.equal(
      digest(reviews),
      '1eaf154a44e6f290a42b1d0fcb74848c846f4ae9c0ec14c4821f754f2302407b',
    );
    assert.equal(
      digest(results),
      '0fb8e4e4bbdfdf6d703988a92211c92ebf28cd177151caea45940f9cf6fadc94',
    );
  } else if (
    digest(results) === '763ed66168e0f67b6463cc16fcc5d7bf114daffe4ebd3b262ba342de6c81e692'
  ) {
    assert.equal(
      digest(reviews),
      '3dd9b16469ac895d942a7f0137e2b444877a1613da888fdbe61adadcfafb650a',
    );
  } else {
    assert.deepEqual(reviews, currentChecks);
  }
  console.log(JSON.stringify(totals));
  console.log('Receipts SHA-256:', digest(results));
} else {
  for (const { request, task } of tasks)
    console.log(
      request.name,
      request.promptVersion,
      request.model,
      task.prompt.length,
      request.snapshotHash.slice(0, 12),
    );
}
