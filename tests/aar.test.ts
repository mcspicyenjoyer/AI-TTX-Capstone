import assert from 'node:assert/strict';
import { beforeEach, afterEach, test } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/server/app.js';
import { Store } from '../src/server/storage.js';
import { AarService } from '../src/server/aar-service.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import { InterpretationService } from '../src/server/interpretation-service.js';
import {
  aarPrompt,
  aarPromptVersion,
  legacyAarPromptVersion,
  plainAarPromptVersion,
  validateAar,
  validateReviewedAar,
} from '../src/server/aar-content.js';
import { ClarificationService } from '../src/server/clarification-service.js';
import { prepareInterpretationRun, fakeInterpretation } from './interpretation-fixture.js';
import { generationTarget, generationProfile, withFollowUps } from './generation-fixture.js';
import { fakeAar, questionableAar, responseSuggestions } from './aar-fixture.js';
import {
  finalResponses,
  localResponsesVersion,
  responsesVersion,
  supportingNotes,
} from '../src/contracts/aar-responses.js';
import { expandResponseDraft, responseDraftTask } from '../src/server/aar-responses.js';
import { contentHash } from '../src/server/integrity.js';
import {
  aarReviewChecks,
  omittedContext,
  responseLimits,
  supersededEvidence,
} from '../src/contracts/aar-review-checks.js';
import { findingDefault } from '../src/ui/aar-draft.js';
import type { RecordReportView } from '../src/contracts/record-report.js';
import type { AarOutput, AarView } from '../src/contracts/aar.js';
import type { Clarification } from '../src/contracts/clarification.js';

let directory: string,
  app: FastifyInstance,
  store: Store,
  service: AarService,
  snapshot: RecordReportView;
let context: ReturnType<typeof prepareInterpretationRun>;
beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'ttx-aar-'));
  app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    packageTarget: generationTarget,
    subscriptionEnabled: true,
  });
  store = new Store(join(directory, 'ttx.sqlite'));
  context = prepareInterpretationRun(store, true);
  const interpreter = new InterpretationService(store);
  for (const release of store.exercises.releases(context.runId)) {
    const view = interpreter.request(context.actor, context.runId, {
      commandId: randomUUID(),
      releaseId: release.id,
      responseId: store.outcomes.responses(release.id)[0]!.id,
      mode: 'manual',
    });
    interpreter.review(context.actor, context.runId, view.record.id, {
      commandId: randomUUID(),
      expectedRevision: view.record.revision,
      expectedHash: view.hash,
      decision: 'override',
      notes: 'Synthetic approved review.',
      output: fakeInterpretation(view.record.input),
    });
  }
  snapshot = new RecordReportService(store).capture(context.actor, context.runId, randomUUID());
  service = new AarService(store, true);
});
afterEach(async () => {
  store.close();
  await app.close();
  assert(resolve(directory).startsWith(join(resolve(tmpdir()), 'ttx-aar-')));
  rmSync(directory, { recursive: true, force: true });
});
function database<T>(fn: (db: DatabaseSync) => T) {
  const db = new DatabaseSync(join(directory, 'ttx.sqlite'));
  try {
    return fn(db);
  } finally {
    db.close();
  }
}
function sourceRows() {
  return database((db) =>
    Object.fromEntries(
      db
        .prepare(
          "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT IN ('aar_revisions','run_commands') ORDER BY name",
        )
        .all()
        .map((row) => [
          row.name,
          db.prepare('SELECT * FROM "' + row.name + '" ORDER BY rowid').all(),
        ]),
    ),
  );
}
function request(
  mode: 'ai' | 'manual' | 'responses' | 'local-responses' = 'ai',
  commandId = randomUUID(),
) {
  return service.request(context.actor, context.runId, {
    commandId,
    snapshotId: snapshot.report.id,
    snapshotHash: snapshot.hash,
    mode,
  });
}

test('a final-response draft binds all five closing decisions, observations and open points without granting approval', () => {
  const { actor, player, runId } = context;
  const before = context.outcomes.review(actor, 'technical', runId);
  const id = randomUUID();
  const queued = request('responses', id);
  assert.equal(queued.record.promptVersion, responsesVersion);
  assert.deepEqual(request('responses', id), queued);
  assert.throws(() => request('ai', id), /different content/);
  const job = service.claim()!;
  const { prompt, schema } = responseDraftTask(job.snapshot);
  assert(!prompt.includes(snapshot.report.packageId));
  assert(!prompt.includes('Synthetic approved review.'));
  assert(!prompt.includes(snapshot.report.ownerId + '"'));
  const rows = finalResponses(snapshot)!;
  assert.equal(rows.length, 5);
  const packet = JSON.parse(prompt.split('\n').at(-1)!);
  assert.deepEqual(
    Object.values(packet.teamReplies),
    rows.map((r) => r.team),
  );
  assert.deepEqual(
    Object.values(packet.observations),
    rows.map((r) => r.facilitator.observations),
  );
  assert.deepEqual(
    Object.values(packet.openPoints),
    rows.map((r) => r.facilitator.unresolvedGaps),
  );
  assert.deepEqual(
    schema.properties.checks.properties.round5,
    schema.properties.checks.properties.round1,
  );
  assert.equal(schema.properties.checks.properties.round5.minLength, 4);
  assert(
    service.complete({
      id: job.id,
      output: responseSuggestions(),
      failed: false,
      inputTokens: 110,
      outputTokens: 20,
    }).saved,
  );
  const view = service.get(actor, runId, job.id);
  assert.equal(view.record.review, null);
  assert.equal(view.record.status, 'ready');
  assert.equal(view.record.snapshotHash, snapshot.hash);
  const output = view.record.proposal!;
  assert.equal(output.improvementActions.length, 5);
  for (const row of rows) {
    const { position: n, team, facilitator } = row;
    const objective =
      output.objectives[snapshot.report.objectives.findIndex((o) => o.positions.includes(n))]!;
    const item = (n === 2 ? objective.areasForImprovement : objective.strengths).find(
      (f) => f.id === 'team-' + n,
    )!;
    assert.deepEqual(
      item.evidence,
      Object.entries(team).map(([field, quote]) => ({ field, quote, recordId: row.responseId })),
    );
    const gap = objective.areasForImprovement.find((f) => f.id === 'open-' + n)!;
    assert.equal(gap.category, 'origin-not-established');
    assert.deepEqual(
      gap.evidence.map((e) => e.quote),
      [facilitator.unresolvedGaps, facilitator.observations],
    );
    assert(gap.evidence.every((e) => e.recordId === row.dispositionId));
    const check = output.improvementActions[n - 1]!;
    assert.deepEqual(check.findingIds, [gap.id]);
    assert(check.status === 'proposed' && check.owner === '');
  }
  assert.throws(() => service.get(player, runId, job.id));
  assert.deepEqual(before, context.outcomes.review(actor, 'technical', runId));
  assert.equal(service.list(actor, runId).remainingCalls, 2);
});

test('final-response input never crosses a release or silently omits an unanswered update', () => {
  const { actor, runId } = prepareInterpretationRun(store, true, undefined, [], withFollowUps());
  const copy = new RecordReportService(store).capture(actor, runId, randomUUID());
  const rows = finalResponses(copy)!;
  assert.equal(rows.length, 5);
  const { prompt } = responseDraftTask(copy);
  assert(!prompt.includes('Follow-up read and noted'));
  const closure = copy.report.records.find((r) => r.kind === 'closure' && r.position === 2)!;
  closure.fields.find((f) => f.label === 'dispositionId')!.value = rows[0]!.dispositionId;
  assert.throws(() => responseDraftTask(copy), /snapshot changed/);
  copy.hash = contentHash(JSON.stringify(copy.report));
  assert.equal(finalResponses(copy), null);
  assert.throws(() => expandResponseDraft(responseSuggestions(), copy));
  const missed = prepareInterpretationRun(store, true, undefined, [3]);
  const unanswered = new RecordReportService(store).capture(actor, missed.runId, randomUUID());
  assert.equal(finalResponses(unanswered), null);
  const cmd = {
    snapshotHash: unanswered.hash,
    snapshotId: unanswered.report.id,
    commandId: randomUUID(),
  };
  assert.throws(
    () => service.request(actor, missed.runId, { ...cmd, mode: 'responses' }),
    /grouped safely/,
  );
  assert.equal(
    service.request(actor, missed.runId, { ...cmd, mode: 'manual' }).record.status,
    'manual',
  );
  assert.equal(service.list(actor, missed.runId).remainingCalls, 3);
});

test('long and empty fields retain attribution without inventing an open issue or losing a restriction', () => {
  const copy = structuredClone(snapshot);
  const set = (kind: string, n: number, label: string, value: string) => {
    const record = copy.report.records.find((r) => r.kind === kind && r.position === n)!;
    record.fields.find((f) => f.label === label)!.value = value;
  };
  const long = 'a'.repeat(2971) + ' Only the Director may agree.';
  assert.equal(long.length, 3000);
  set('response', 1, 'actions', long);
  set('response', 1, 'informationRequests', '');
  set('disposition', 1, 'observations', long);
  set('disposition', 1, 'unresolvedGaps', '');
  set(
    'disposition',
    3,
    'unresolvedGaps',
    'EXERCISE-SURFACED: The test was not part of this scenario.',
  );
  copy.hash = contentHash(JSON.stringify(copy.report));
  const proposed = responseSuggestions();
  assert.throws(() => expandResponseDraft(proposed, copy), /No open point/);
  proposed.checks.round1 = '';
  const output = expandResponseDraft(proposed, copy);
  const team = output.objectives[0]!.strengths[0]!;
  assert.equal(team.evidence.length, 2);
  assert.equal(team.evidence[0]!.quote, long);
  assert.equal(
    supportingNotes(responsesVersion, copy, output).get(team.evidence[0]!.recordId)?.text,
    long,
  );
  assert.equal(output.improvementActions.length, 4);
  assert.equal(
    output.objectives.flatMap((o) => o.areasForImprovement).find((f) => f.id === 'open-3')!
      .category,
    'exercise-gap',
  );
  const task = responseDraftTask(copy);
  assert.equal(task.prompt.split(long).length, 3);
  assert.equal(task.schema.properties.checks.properties.round1.const, '');
  for (const value of ['None.', 'N/A', 'No open issues']) {
    set('disposition', 1, 'unresolvedGaps', value);
    copy.hash = contentHash(JSON.stringify(copy.report));
    assert.equal(expandResponseDraft(proposed, copy).improvementActions.length, 4);
    assert.equal(responseLimits(output, copy).size, 0);
  }
  set('disposition', 1, 'unresolvedGaps', 'None confirmed yet. Who can authorise access?');
  copy.hash = contentHash(JSON.stringify(copy.report));
  assert.equal(responseLimits(output, copy).size, 1);
  assert.throws(() => expandResponseDraft(proposed, copy), /Missing follow-up/);
  set('response', 1, 'actions', long + 'x');
  copy.hash = contentHash(JSON.stringify(copy.report));
  assert.equal(finalResponses(copy), null);
});

test('provider cannot select evidence, inject extra fields or omit a required check', () => {
  const valid = responseSuggestions();
  for (const output of [
    { ...valid, owner: 'admin' },
    { ...valid, checks: { ...valid.checks, round1: '' } },
    { ...valid, decisions: { ...valid.decisions, round2: 'accepted' } },
    fakeAar(snapshot),
    { ...valid, checks: { ...valid.checks, round3: 'The transfer succeeded.' } },
  ])
    assert.throws(() => expandResponseDraft(output, snapshot));
  request('responses');
  assert.equal(finish(fakeAar(snapshot)).saved, false);
  assert.equal(service.list(context.actor, context.runId).remainingCalls, 2);
  assert.equal(request('manual').record.status, 'manual');
});

test('a queued AAR cannot be redirected between the subscription and local workers', () => {
  const local = new AarService(store, 'local');
  const req = {
    snapshotHash: snapshot.hash,
    snapshotId: snapshot.report.id,
    commandId: randomUUID(),
  };
  const { actor, runId } = context;
  assert.throws(() => local.request(actor, runId, { ...req, mode: 'ai' }), /destination/);
  assert.throws(() => local.request(actor, runId, { ...req, mode: 'responses' }), /destination/);
  assert.throws(() => request('local-responses'), /destination/);
  const job = local.request(actor, runId, { ...req, mode: 'local-responses' });
  assert.equal(job.record.promptVersion, localResponsesVersion);
  assert.equal(service.claim(), null);
  assert.equal(local.claim()?.id, job.record.id);
  const result = {
    id: job.record.id,
    failed: false,
    inputTokens: 20,
    outputTokens: 10,
    output: responseSuggestions(),
  };
  assert.equal(service.complete(result).saved, false);
  assert.equal(local.complete(result).saved, true);
  const full = request('ai');
  assert.equal(local.claim(), null);
  assert.equal(service.claim()?.id, full.record.id);
});
function finish(output: unknown = fakeAar(snapshot), failed = false) {
  const job = service.claim()!;
  assert(job);
  return service.complete({
    id: job.id,
    output,
    failed,
    inputTokens: failed ? -1 : 10,
    outputTokens: failed ? -1 : 20,
  });
}
function review(
  view: AarView,
  decision: 'accept' | 'edit' | 'reject' | 'override' = 'accept',
  output: unknown = null,
) {
  return service.review(context.actor, context.runId, view.record.id, {
    commandId: randomUUID(),
    expectedRevision: view.record.revision,
    expectedHash: view.hash,
    decision,
    notes: 'Independent synthetic review.',
    output: output as never,
  });
}

test('AAR holds misleading drafts for correction and verifies every review route against the snapshot', () => {
  const bad = questionableAar(snapshot);
  const ai = request();
  assert.equal(finish(bad).saved, true);
  const current = service.get(context.actor, context.runId, ai.record.id);
  const manual = request('manual');
  const checks = aarReviewChecks(bad, snapshot);
  assert.deepEqual(
    checks.map((c) => c.kind),
    ['context', 'link', 'outcome'],
  );
  assert.throws(() => review(current), /excerpt/);
  assert.throws(() => review(current, 'edit', bad), /excerpt/);
  assert.throws(() => review(manual, 'override', bad), /excerpt/);
  assert.deepEqual(service.get(context.actor, context.runId, ai.record.id), current);
  const change = structuredClone(bad);
  change.objectives[0]!.strengths[0]!.evidence[0]!.quote = 'No reconnection; review at 13:30.';
  change.improvementActions[0]!.findingIds = ['gap-1'];
  assert.throws(() => review(current, 'edit', change), /test or recovery/);
  change.improvementActions[1]!.proposal = 'The Director approved reopening.';
  assert.throws(() => review(current, 'edit', change), /completed action/);
  assert.throws(() => review(manual, 'override', change), /completed action/);
  assert.deepEqual(service.get(context.actor, context.runId, ai.record.id), current);
  change.improvementActions[1]!.proposal = 'Check whether the restore test succeeded.';
  assert.equal(review(current, 'edit', change).record.review?.decision, 'edit');
  assert.equal(review(manual, 'reject').record.review?.output, null);
});

test('AAR allows a disputed finding link only with the exact facilitator decision and preserves the review', () => {
  const draft = questionableAar(snapshot);
  draft.objectives[0]!.strengths = fakeAar(snapshot).objectives[0]!.strengths;
  draft.improvementActions.pop();
  const initial = request();
  assert(finish(draft).saved);
  const current = service.get(context.actor, context.runId, initial.record.id);
  assert.throws(() => review(current), /finding/);
  const confirmedLinks = [{ actionId: 'proposal-1', findingId: 'gap-0' }];
  const command = {
    commandId: randomUUID(),
    expectedHash: current.hash,
    expectedRevision: current.record.revision,
    decision: 'accept' as const,
    notes: 'The observation is a follow-up to this earlier uncertainty.',
    output: null,
    confirmedLinks,
  };
  const apply = (links: typeof confirmedLinks) =>
    service.review(context.actor, context.runId, current.record.id, {
      ...command,
      confirmedLinks: links,
    });
  assert.throws(() => apply([{ actionId: 'proposal-1', findingId: 'gap-1' }]), /finding/);
  assert.throws(() => apply([...confirmedLinks, ...confirmedLinks]), /links/);
  const saved = apply(confirmedLinks);
  assert.deepEqual(saved.record.review?.confirmedLinks, confirmedLinks);
  assert.deepEqual(saved.record.review?.output, draft);
  assert.deepEqual(apply(confirmedLinks), saved);
  assert.throws(() => apply([{ actionId: 'proposal-1', findingId: 'gap-2' }]), /different content/);
});

test('AAR uses a unique source field and preserves decisions without nagging over unrelated sentences', () => {
  const example = structuredClone(snapshot);
  const output = fakeAar(example);
  const entry = output.objectives[0]!.strengths[0]!.evidence[0]!;
  const record = example.report.records.find((r) => r.id === entry.recordId)!;
  record.fields.push({ ...record.fields.find((f) => f.label === entry.field)! });
  assert.throws(() => validateAar(output, example), /citation/);
  assert.equal(
    omittedContext('Hold normal use. Next update at 9.', 'normal use.'),
    'Hold normal use.',
  );
  assert.equal(
    omittedContext('Resume only after approval.', 'Resume'),
    'Resume only after approval.',
  );
  assert.equal(
    omittedContext('No evidence yet. Staff agreed on a time.', 'Staff agreed on a time.'),
    undefined,
  );
  assert.equal(
    omittedContext('No evidence yet. Staff agreed on a time.', 'No evidence yet.'),
    undefined,
  );
  assert.equal(
    omittedContext('Team agreed to check the register.', 'check the register.'),
    undefined,
  );
  assert.equal(omittedContext('Hold normal use.', 'Hold normal use.'), undefined);
  assert.equal(
    omittedContext('The system is unavailable.', 'available.'),
    'The system is unavailable.',
  );
  assert.equal(
    omittedContext('Recovery was unsuccessful.', 'successful.'),
    'Recovery was unsuccessful.',
  );
  for (const [source, quote] of [
    ['Disconnect the NAS if ransomware is suspected.', 'Disconnect the NAS'],
    [
      'The Director approves disconnecting the centre from the internet.',
      'The Director approves disconnecting the centre',
    ],
    ['IT can restore the data with Centre Manager approval.', 'IT can restore the data'],
    [
      'Check restored records off the network where possible.',
      'Check restored records off the network',
    ],
    ['Consult the manager before reconnecting.', 'reconnecting.'],
  ] as const) {
    assert.equal(omittedContext(source, quote), source);
    assert.equal(omittedContext(source, source), undefined);
  }
});

test('an earlier decision can be compared to the final one, not cited in its place', () => {
  const run = prepareInterpretationRun(
    store,
    true,
    undefined,
    [],
    withFollowUps(undefined, true),
    undefined,
    undefined,
    undefined,
    'b',
  );
  const sample = new RecordReportService(store).capture(run.actor, run.runId, randomUUID());
  const draft = fakeAar(sample);
  const finding = draft.objectives.at(-1)!.strengths[0]!;
  const records = sample.report.records;
  const [current, other] = records.filter((r) => r.kind === 'response' && r.position === 5);
  assert(current && other);
  const final = {
    recordId: current.id,
    field: 'actions',
    quote: current.fields.find((f) => f.label === 'actions')!.value,
  };
  // The report preserves every revision; closure, not array or citation order, picks the final one.
  const prior = structuredClone(current);
  prior.id = 'earlier-answer';
  for (const field of prior.fields) field.citations = [prior.id];
  const quote = 'We disagree about reopening and have not agreed which to do.';
  prior.fields.find((f) => f.label === 'actions')!.value = quote;
  records.splice(records.indexOf(current), 0, prior);
  sample.report.timeline.splice(sample.report.timeline.indexOf(current.id), 0, prior.id);
  assert.equal(supersededEvidence(sample).get(prior.id), current);
  finding.evidence = [{ recordId: prior.id, field: 'actions', quote }];
  const approve = () => validateReviewedAar(draft, sample, new Set());
  assert.deepEqual(validateAar(draft, sample), draft);
  assert.throws(approve, /earlier version/);
  finding.evidence.push({
    recordId: current.id,
    field: 'rationale',
    quote: current.fields.find((f) => f.label === 'rationale')!.value,
  });
  assert.throws(approve, /earlier version/);
  finding.evidence[1] = final;
  assert.deepEqual(approve(), draft);
  // Adjacent follow-ups share an update number, not a closing decision.
  assert(!supersededEvidence(sample).has(other.id));
  finding.evidence[1] = { ...final, recordId: other.id };
  assert.throws(approve, /earlier version/);
});

test('AAR shows only the matching closure note as context, not an extra finding', () => {
  const draft = fakeAar(snapshot);
  assert.equal(responseLimits(draft, snapshot).size, 0);
  const first = draft.objectives[0]!;
  const response = first.strengths[0]!.evidence[0]!.recordId;
  const { recordId: id, quote: text } = first.areasForImprovement[0]!.evidence[0]!;
  first.areasForImprovement = [];
  const sample = structuredClone(snapshot);
  const disposition = sample.report.records.find((r) => r.id === id)!;
  sample.report.records.push({ ...disposition, id: 'not-closed' });
  assert.deepEqual([...responseLimits(draft, sample)], [[response, { id, text }]]);
  disposition.fields.find((f) => f.label === 'responseId')!.value = 'uncited-response';
  assert.equal(responseLimits(draft, sample).size, 0);
  assert.equal(first.areasForImprovement.length, 0);
});

test('AAR uses the exact fixed reviewed snapshot, excludes later reviews, and never changes exercise evidence', () => {
  const before = sourceRows(),
    initial = request(),
    job = service.claim()!;
  assert.deepEqual(job.snapshot, snapshot);
  assert.equal(job.snapshot.report.records.filter((r) => r.kind === 'interpretation').length, 5);
  assert.equal(service.claim(), null);
  assert(
    service.complete({
      id: job.id,
      output: fakeAar(snapshot),
      failed: false,
      inputTokens: 10,
      outputTokens: 20,
    }).saved,
  );
  let current = service.get(context.actor, context.runId, initial.record.id);
  assert.equal(current.record.review, null);
  current = review(current);
  assert.deepEqual(current.record.review!.output, fakeAar(snapshot));
  assert.deepEqual(sourceRows(), before);
  const old = store.interpretations.list(context.runId)[0]!;
  const interpreter = new InterpretationService(store),
    iv = interpreter.get(context.actor, context.runId, old.id);
  interpreter.review(context.actor, context.runId, old.id, {
    commandId: randomUUID(),
    expectedRevision: old.revision,
    expectedHash: iv.hash,
    decision: 'reject',
    notes: 'Later changed opinion must not replace captured evidence.',
    output: null,
  });
  const second = request(),
    next = service.claim()!;
  assert.equal(next.id, second.record.id);
  assert.deepEqual(next.snapshot, snapshot);
  assert(!aarPrompt(next.snapshot).includes('Later changed opinion'));
  assert(!aarPrompt(next.snapshot).includes('accessCode'));
  assert.deepEqual(service.get(context.actor, context.runId, initial.record.id), current);
});
test('AAR rejects another hash, unresolvable citations, invented quotes and another objective position', () => {
  assert.throws(
    () =>
      service.request(context.actor, context.runId, {
        commandId: randomUUID(),
        snapshotId: snapshot.report.id,
        snapshotHash: '0'.repeat(64),
        mode: 'ai',
      }),
    /hash/,
  );
  for (const change of [
    (o: ReturnType<typeof fakeAar>) => {
      o.objectives[0]!.strengths[0]!.evidence[0]!.recordId = 'private-transcript';
    },
    (o: ReturnType<typeof fakeAar>) => {
      o.objectives[0]!.strengths[0]!.evidence[0]!.quote = 'Backup restored fine; Ethan approved.';
    },
    (o: ReturnType<typeof fakeAar>) => {
      o.objectives[0]!.strengths[0]!.evidence[0]!.field = 'nonexistent';
    },
    (o: ReturnType<typeof fakeAar>) => {
      o.objectives[0]!.strengths[0]!.evidence = o.objectives[2]!.strengths[0]!.evidence;
    },
  ]) {
    const output = fakeAar(snapshot);
    change(output);
    assert.throws(() => validateAar(output, snapshot));
  }
});
test('AAR rejects false attribution, unsupported gap origins, execution fields and assigned owners', () => {
  for (const change of [
    (o: ReturnType<typeof fakeAar>) => {
      o.objectives[0]!.strengths[0]!.category = 'facilitator-observation';
    },
    (o: ReturnType<typeof fakeAar>) => {
      o.objectives[0]!.areasForImprovement[0]!.category = 'profile-gap';
    },
    (o: ReturnType<typeof fakeAar>) => {
      Object.assign(o.objectives[0]!.strengths[0]!, {
        summary: 'The backups were successfully restored.',
      });
    },
    (o: ReturnType<typeof fakeAar>) => {
      Object.assign(o.improvementActions[0]!, { owner: 'Imran' });
    },
    (o: ReturnType<typeof fakeAar>) => {
      Object.assign(o.improvementActions[0]!, { status: 'completed' });
    },
    (o: ReturnType<typeof fakeAar>) => {
      o.improvementActions[0]!.findingIds = ['imaginary-finding'];
    },
  ]) {
    const output = fakeAar(snapshot);
    change(output);
    assert.throws(() => validateAar(output, snapshot));
  }
  const output = fakeAar(snapshot);
  const finding = output.objectives[0]!.areasForImprovement[0]!;
  finding.category = 'exercise-gap';
  assert.throws(() => validateAar(output, snapshot), /origin/);
  finding.evidence = output.objectives[0]!.strengths[0]!.evidence;
  assert.throws(() => validateAar(output, snapshot), /attribution/);
  const closure = snapshot.report.records.find(
    (r) => r.kind === 'closure' && snapshot.report.objectives[0]!.positions.includes(r.position!),
  )!;
  const field = closure.fields.find((f) => f.label === 'rationale')!;
  finding.category = 'origin-not-established';
  finding.evidence = [{ recordId: closure.id, field: field.label, quote: field.value }];
  assert.throws(() => validateAar(output, snapshot), /attribution/);
  finding.category = 'facilitator-observation';
  assert.deepEqual(validateAar(output, snapshot), output);
});
test('only a facilitator review assigns owners: a confirmed person with a real due date', () => {
  const output = fakeAar(snapshot);
  const assigned = {
    ...output.improvementActions[0]!,
    status: 'assigned' as const,
    owner: 'imran',
    dueDate: '2026-11-30',
  };
  // An AI draft can never assign ownership, even to a confirmed person.
  assert.throws(() => validateAar({ ...output, improvementActions: [assigned] }, snapshot));
  request();
  finish();
  const list = service.list(context.actor, context.runId);
  assert.deepEqual(list.people.map((person) => person.id).sort(), ['ethan', 'imran', 'nadia']);
  const view = list.records.at(-1)!;
  for (const change of [
    { owner: 'invented-person' },
    { owner: 'msp' },
    { dueDate: '2026-02-30' },
    { dueDate: '' },
  ])
    assert.throws(
      () => review(view, 'edit', { ...output, improvementActions: [{ ...assigned, ...change }] }),
      /action ownership/,
    );
  const saved = review(view, 'edit', { ...output, improvementActions: [assigned] });
  assert.deepEqual(saved.record.review!.output!.improvementActions[0], assigned);
  assert.equal(saved.record.proposal!.improvementActions[0]!.owner, '');
});
test('AAR distinguishes supported profile gaps from missing provenance and keeps unknown origins explicit', () => {
  const sample = structuredClone(snapshot),
    output = fakeAar(sample);
  const release = sample.report.records.find((r) => r.kind === 'release')!;
  // This fixture models an older saved snapshot; it had no separate profile-source fields.
  release.fields = release.fields.filter((f) => !f.label.startsWith('releasedProfileGap'));
  const line =
    'CONFLICT / File service / recovery-target: Four and eight hours have different scopes.';
  release.fields.push({ label: 'delivery.test', value: line, citations: [release.id] });
  const finding = output.objectives[0]!.areasForImprovement[0]!;
  finding.category = 'profile-gap';
  finding.evidence = [{ recordId: release.id, field: 'delivery.test', quote: line }];
  assert.deepEqual(validateAar(output, sample), output);
  finding.evidence[0]!.quote = 'Four and eight hours have different scopes.';
  assert.throws(() => validateAar(output, sample), /origin/);
  finding.category = 'origin-not-established';
  assert.deepEqual(validateAar(output, sample), output);
  finding.category = 'exercise-gap';
  const boundary = sample.report.records.find((r) => r.kind === 'boundary')!;
  finding.evidence = [
    {
      recordId: boundary.id,
      field: 'clarificationLimit',
      quote: boundary.fields.find((f) => f.label === 'clarificationLimit')!.value,
    },
  ];
  assert.deepEqual(validateAar(output, sample), output);
});
test('plain release gaps require their exact captured profile field, not a quote from a story', () => {
  const sample = structuredClone(snapshot);
  const release = sample.report.records.find((r) => r.kind === 'release')!;
  assert(release.fields.some((field) => field.label === 'releasedProfileGaps'));
  const line = 'Not confirmed in the records: Drawings / Restore test: No test was provided.';
  release.fields.push({ label: 'releasedProfileGap.1', value: line, citations: [release.id] });
  release.fields.push({
    label: 'delivery.story',
    value: 'Email from a stranger:\n' + line,
    citations: [release.id],
  });
  const output = fakeAar(sample);
  const finding = output.objectives[0]!.areasForImprovement[0]!;
  finding.category = 'profile-gap';
  finding.evidence = [{ recordId: release.id, field: 'releasedProfileGap.1', quote: line }];
  assert.deepEqual(validateAar(output, sample), output);
  finding.evidence[0]!.quote = 'No test was provided.';
  assert.throws(() => validateAar(output, sample), /origin/);
  finding.evidence[0] = { recordId: release.id, field: 'delivery.story', quote: line };
  assert.throws(() => validateAar(output, sample), /origin/);
});

test('AAR workers use the queued prompt version and keep snapshot quotes unchanged', () => {
  const old = aarPrompt(snapshot, legacyAarPromptVersion);
  const current = aarPrompt(snapshot, aarPromptVersion);
  const instructionLength = old.length - JSON.stringify(snapshot).length - 1;
  // Locked to the original record-only-aar-4 instruction bytes (before the final newline).
  assert.equal(
    createHash('sha256').update(old.slice(0, instructionLength)).digest('hex'),
    '4e4f25a72e55ccbb88d7b4d03c4ec32e30406fe922bf737cda4a3a3e608ba6eb',
  );
  assert(!old.includes('Write each proposal in short everyday English'));
  assert(current.includes('Write each proposal in short everyday English'));
  assert(old.endsWith('\n' + JSON.stringify(snapshot)));
  assert(current.endsWith('\n' + JSON.stringify(snapshot)));
  assert.throws(() => aarPrompt(snapshot, 'unknown-version'), /version mismatch/);
  // ADR-055: the current version adds follow-up guidance; the 18 November one keeps its text.
  const plain = aarPrompt(snapshot, plainAarPromptVersion);
  assert(plain.includes('Write each proposal in short everyday English'));
  assert(!plain.includes('follow-up-selection'));
  assert(current.includes('debrief/follow-up-selection;'));
  assert(current.includes('Never describe it as unanswered'));
  const previous = aarPrompt(snapshot, 'record-only-aar-6');
  assert(previous.includes('the team read it and the facilitator acknowledged it'));
  assert(current.includes('this does not prove any participant read or acted on it'));
  assert(!current.includes('Reviewed interpretations are post-exercise'));
  assert.equal(
    previous
      .replace(/A follow-up-selection record[^\n]*\n/, '')
      .replace('/follow-up-selection;', ';'),
    plain,
  );
});

test('AAR manual review validates citations and version, with accept edit reject override independent of outcomes', () => {
  const before = sourceRows(),
    manual = request('manual');
  assert.throws(() => review(manual, 'accept'), /Accept/);
  const invalid = fakeAar(snapshot);
  invalid.improvementActions[0]!.findingIds = ['unknown'];
  assert.throws(() => review(manual, 'override', invalid), /invalid/);
  let edited = review(manual, 'override', fakeAar(snapshot));
  assert.throws(() => review(manual, 'override', fakeAar(snapshot)), /changed/);
  edited = review(edited, 'reject');
  assert.equal(edited.record.review!.output, null);
  const ai = request();
  finish();
  let ready = service.get(context.actor, context.runId, ai.record.id);
  const output = fakeAar(snapshot);
  output.improvementActions[0]!.proposal = 'Review the evidence requirements in the draft plan.';
  ready = review(ready, 'edit', output);
  assert.deepEqual(ready.record.review!.output, output);
  assert.deepEqual(sourceRows(), before);
});
test('new AAR findings start from a facilitator record when an objective has no team response', () => {
  const partial = prepareInterpretationRun(store, true, undefined, [2, 3, 4, 5]);
  const view = new RecordReportService(store).capture(partial.actor, partial.runId, randomUUID());
  const records = view.report.records;
  assert.deepEqual(
    records.filter((r) => r.kind === 'response').map((r) => r.position),
    [1],
  );
  const defaults = view.report.objectives.map((_, i) => findingDefault(view.report, i)!);
  assert.deepEqual(
    defaults.map((d) => [d.category, records.find((r) => r.id === d.evidence[0]!.recordId)!.kind]),
    [
      ['team-decision', 'response'],
      ['facilitator-observation', 'disposition'],
      ['facilitator-observation', 'disposition'],
    ],
  );
  for (const [i, d] of defaults.entries()) {
    const record = records.find((r) => r.id === d.evidence[0]!.recordId)!;
    assert.ok(view.report.objectives[i]!.positions.includes(record.position!));
  }
  // Filling only the exact excerpt yields an AAR the server accepts, with no invented response.
  const output: AarOutput = {
    scope: 'discussion-only',
    objectives: view.report.objectives.map((objective, i) => {
      const evidence = defaults[i]!.evidence[0]!;
      const quote = records
        .find((r) => r.id === evidence.recordId)!
        .fields.find((f) => f.label === evidence.field)!.value;
      return {
        objectiveId: objective.id,
        strengths: [],
        areasForImprovement: [
          { id: 'finding-' + i, ...defaults[i]!, evidence: [{ ...evidence, quote }] },
        ],
      };
    }),
    improvementActions: [],
  };
  assert.deepEqual(validateAar(output, view), output);
  assert.equal(findingDefault({ ...view.report, records: [] }, 1), null);
});
test('AAR three-attempt budget counts failures invalid output and unknown usage; manual continuation stays available', () => {
  for (let i = 0; i < 3; i++) {
    const view = request();
    assert.throws(() => request(), /pending/);
    assert.equal(finish(i === 1 ? { bad: true } : null, i !== 1).saved, false);
    const failed = service.get(context.actor, context.runId, view.record.id).record;
    assert.equal(failed.status, 'failed');
    assert.equal(failed.inputTokens, i === 1 ? 10 : null);
    assert.equal(failed.outputTokens, i === 1 ? 20 : null);
  }
  assert.equal(service.list(context.actor, context.runId).remainingCalls, 0);
  assert.throws(() => request(), /budget/);
  assert.equal(service.claim(), null);
  assert.equal(
    review(request('manual'), 'override', fakeAar(snapshot)).record.review!.decision,
    'override',
  );
});
test('AAR timeout restart and late completion never retry automatically or reopen the run', () => {
  const before = context.outcomes.review(context.actor, 'technical', context.runId);
  const first = request();
  service.claim();
  const running = store.aars.get(first.record.id)!.record;
  store.aars.save({
    ...running,
    revision: running.revision + 1,
    updatedAt: '2000-01-01T00:00:00.000Z',
  });
  assert.equal(service.list(context.actor, context.runId).records[0]!.record.status, 'failed');
  assert.equal(
    service.complete({
      id: first.record.id,
      failed: false,
      output: fakeAar(snapshot),
      inputTokens: 12,
      outputTokens: 20,
    }).saved,
    false,
  );
  request();
  service.claim();
  store.transaction(() => store.aars.recover());
  assert.equal(service.list(context.actor, context.runId).remainingCalls, 1);
  assert.equal(service.claim(), null);
  assert.deepEqual(context.outcomes.review(context.actor, 'technical', context.runId), before);
});
test('AAR command receipts prevent duplicate calls and reject a reused request with another binding', () => {
  const key = randomUUID(),
    first = request('ai', key);
  assert.deepEqual(request('ai', key), first);
  const changed = new RecordReportService(store).capture(
    context.actor,
    context.runId,
    randomUUID(),
  );
  assert.throws(
    () =>
      service.request(context.actor, context.runId, {
        commandId: key,
        snapshotId: changed.report.id,
        snapshotHash: changed.hash,
        mode: 'ai',
      }),
    /different/,
  );
  finish();
  assert.equal(service.list(context.actor, context.runId).remainingCalls, 2);
  assert.equal(request('ai', key).record.id, first.record.id);
});
test('AAR API is owner-facilitator only with application-owned schemas and no participant disclosure', async () => {
  const initial = request('manual'),
    base = '/api/tracks/technical/runs/' + context.runId;
  const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
  for (const username of ['facilitator', 'participant', 'observer']) {
    const filename = username === 'observer' ? 'demo-track-access.json' : 'demo-access.json';
    const code = JSON.parse(readFileSync(join(directory, filename), 'utf8'))[username];
    const signed = await app.inject({
      method: 'POST',
      url: '/api/session',
      headers,
      payload: { username, accessCode: code },
    });
    const auth = {
      ...headers,
      cookie: signed.cookies.map((c) => c.name + '=' + c.value).join('; '),
    };
    const result = await app.inject({ url: base + '/aars', headers: auth });
    assert.equal(result.statusCode, username === 'facilitator' ? 200 : 403);
    const write = await app.inject({
      method: 'POST',
      url: base + '/aars/' + initial.record.id + '/review',
      headers: auth,
      payload: {
        commandId: randomUUID(),
        expectedRevision: initial.record.revision,
        expectedHash: initial.hash,
        decision: 'override',
        notes: 'API review.',
        output: fakeAar(snapshot),
      },
    });
    assert.equal(write.statusCode, username === 'facilitator' ? 200 : 403);
    if (username === 'facilitator')
      assert.equal(
        (
          await app.inject({
            method: 'POST',
            url: base + '/aars',
            headers: auth,
            payload: {
              commandId: randomUUID(),
              snapshotId: snapshot.report.id,
              snapshotHash: snapshot.hash,
              mode: 'ai',
              snapshot: snapshot.report,
            },
          })
        ).statusCode,
        400,
      );
    else assert(!result.body.includes('Synthetic approved review'));
  }
});
test('v9 migration preserves the exact captured bytes and completed evidence', () => {
  const before = sourceRows();
  store.close();
  database((db) =>
    db.exec(
      'DROP TABLE follow_up_selections; DROP TABLE artefact_image_history; DROP TABLE artefact_images; DROP TABLE run_debriefs; DROP TABLE aar_revisions; DROP TABLE clarification_records; PRAGMA user_version=9;',
    ),
  );
  store = new Store(join(directory, 'ttx.sqlite'));
  service = new AarService(store, true);
  assert.deepEqual(sourceRows(), before);
  assert.deepEqual(store.recordReports.get(snapshot.report.id), snapshot);
  assert.equal(
    database((db) => db.prepare('PRAGMA user_version').get()!.user_version),
    13,
  );
});
test('future clarification logging requires current open release and bound claims; no completed trial backfill or delivery', () => {
  const clarifications = new ClarificationService(store);
  const input = {
    commandId: randomUUID(),
    releaseId: context.release.id,
    question: 'Has the MSP confirmed a clean restore point?',
    text: 'not known at this time',
    claimIds: [],
    unknown: true,
  };
  assert.throws(() => clarifications.record(context.actor, context.runId, input), /backfill/);
  const future = prepareInterpretationRun(store),
    base = { ...input, commandId: randomUUID(), releaseId: future.release.id };
  const inbox = future.exercises.inbox(future.player, 'technical', future.runId),
    before = future.outcomes.review(future.actor, 'technical', future.runId);
  const unknown = clarifications.record(future.actor, future.runId, base);
  assert.equal(unknown.unknown, true);
  assert.equal(unknown.question, 'Has the MSP confirmed a clean restore point?');
  assert.deepEqual(clarifications.record(future.actor, future.runId, base), unknown);
  assert.throws(
    () => clarifications.record(future.player, future.runId, { ...base, commandId: randomUUID() }),
    /access/,
  );
  assert.throws(
    () =>
      clarifications.record(future.actor, future.runId, {
        ...base,
        commandId: randomUUID(),
        unknown: false,
        text: 'A purported answer.',
        claimIds: ['invented-claim'],
      }),
    /absent/,
  );
  assert.throws(
    () =>
      clarifications.record(future.actor, future.runId, {
        ...base,
        commandId: randomUUID(),
        text: 'Backup restored fine.',
      }),
    /unknown/,
  );
  const claim = generationProfile.environment!.claims[0]!;
  const answer = clarifications.record(future.actor, future.runId, {
    ...base,
    commandId: randomUUID(),
    unknown: false,
    text: 'See the cited confirmed-profile claim; no action execution is asserted.',
    claimIds: [claim.id],
  });
  assert.equal(answer.profileHash, generationTarget.profileHash);
  assert.deepEqual(future.exercises.inbox(future.player, 'technical', future.runId), inbox);
  assert.deepEqual(future.outcomes.review(future.actor, 'technical', future.runId), before);
  assert.deepEqual(store.recordReports.get(snapshot.report.id), snapshot);
  future.exercises.changeState(future.actor, 'technical', future.runId, future.state(), 'pause');
  assert.throws(
    () => clarifications.record(future.actor, future.runId, { ...base, commandId: randomUUID() }),
    /active/,
  );
});
test('clarification API requires the participant question; an older record without one stays readable', async () => {
  const future = prepareInterpretationRun(store);
  const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
  const code = JSON.parse(readFileSync(join(directory, 'demo-access.json'), 'utf8')).facilitator;
  const signed = await app.inject({
    method: 'POST',
    url: '/api/session',
    headers,
    payload: { username: 'facilitator', accessCode: code },
  });
  const auth = { ...headers, cookie: signed.cookies.map((c) => c.name + '=' + c.value).join('; ') };
  const url = '/api/tracks/technical/runs/' + future.runId + '/clarifications';
  const payload = {
    commandId: randomUUID(),
    releaseId: future.release.id,
    text: 'not known at this time',
    claimIds: [],
    unknown: true,
  };
  for (const body of [payload, { ...payload, question: '   ' }])
    assert.equal(
      (await app.inject({ method: 'POST', url, headers: auth, payload: body })).statusCode,
      400,
    );
  assert.equal(store.clarifications.list(future.runId).length, 0);
  const saved = await app.inject({
    method: 'POST',
    url,
    headers: auth,
    payload: { ...payload, question: 'Who approves server isolation?' },
  });
  assert.equal(saved.statusCode, 200, saved.body);
  // Simulate a record stored before questions were recorded.
  const legacy = JSON.parse(saved.body) as Clarification;
  delete legacy.question;
  store.clarifications.save({ ...legacy, id: 'clarification-legacy', commandId: randomUUID() });
  const listed = await app.inject({ url, headers: auth });
  assert.equal(listed.statusCode, 200, listed.body);
  const records = JSON.parse(listed.body) as Clarification[];
  assert.equal(records[0]!.question, 'Who approves server isolation?');
  assert.equal(records[1]!.id, 'clarification-legacy');
  assert.equal(records[1]!.question, undefined);
});
test('future clarification answers appear as cited timeline records in their completed snapshot only', () => {
  const service = new ClarificationService(store);
  const future = prepareInterpretationRun(store, true, (runId, releaseId) => {
    service.record(context.actor, runId, {
      commandId: randomUUID(),
      releaseId,
      question: 'What evidence shows the scope?',
      text: 'not known at this time',
      unknown: true,
      claimIds: [],
    });
  });
  const captured = new RecordReportService(store).capture(
    context.actor,
    future.runId,
    randomUUID(),
  );
  const answers = captured.report.records.filter((r) => r.kind === 'clarification');
  assert.equal(answers.length, 5);
  for (const answer of answers) {
    assert(captured.report.timeline.includes(answer.id));
    assert.equal(
      answer.fields.find((f) => f.label === 'question')!.value,
      'What evidence shows the scope?',
    );
    assert.equal(answer.fields.find((f) => f.label === 'text')!.value, 'not known at this time');
    assert(answer.fields.every((f) => f.citations.includes(answer.id)));
  }
  assert(
    captured.report.records
      .find((r) => r.kind === 'boundary')!
      .fields.find((f) => f.label === 'clarificationLimit')!
      .value.includes('Only answers the facilitator recorded here are included.'),
  );
  assert.deepEqual(store.recordReports.get(snapshot.report.id), snapshot);
  assert.equal(
    store.recordReports
      .get(snapshot.report.id)!
      .report.records.filter((r) => r.kind === 'clarification').length,
    0,
  );
});
