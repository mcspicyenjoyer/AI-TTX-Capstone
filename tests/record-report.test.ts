import assert from 'node:assert/strict';
import { beforeEach, afterEach, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/server/app.js';
import { Store } from '../src/server/storage.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import { InterpretationService } from '../src/server/interpretation-service.js';
import { AarService } from '../src/server/aar-service.js';
import { contentHash } from '../src/server/integrity.js';
import { checkReportReferences, type RecordReportView } from '../src/contracts/record-report.js';
import type {
  InterpretationInput,
  InterpretationView,
  ReviewInterpretation,
} from '../src/contracts/interpretation.js';
import { decisions } from '../src/contracts/generation.js';
import { plainEvidenceText, objectiveActions } from '../src/server/generation-content.js';
import { plainObjectives as objectives } from '../src/server/exercise-wording.js';
import { validateAar } from '../src/server/aar-content.js';
import {
  generationPlan,
  generationProfile,
  generationTarget,
  roleQuestions,
} from './generation-fixture.js';
import {
  fakeHostedInterpretation,
  fakeInterpretation,
  prepareInterpretationRun,
} from './interpretation-fixture.js';
import { fakeAar } from './aar-fixture.js';

let directory: string, app: FastifyInstance, store: Store, service: RecordReportService;
let context: ReturnType<typeof prepareInterpretationRun>;
const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'ttx-record-report-'));
  app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    packageTarget: generationTarget,
  });
  store = new Store(join(directory, 'ttx.sqlite'));
  context = prepareInterpretationRun(store, true);
  service = new RecordReportService(store);
});
afterEach(async () => {
  store.close();
  await app.close();
  assert(resolve(directory).startsWith(join(resolve(tmpdir()), 'ttx-record-report-')));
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
          "SELECT name FROM sqlite_master WHERE type='table' AND name!='record_reports' ORDER BY name",
        )
        .all()
        .map((row) => [
          row.name,
          db.prepare('SELECT * FROM "' + row.name + '" ORDER BY rowid').all(),
        ]),
    ),
  );
}
function capture(commandId = randomUUID()) {
  return service.capture(context.actor, context.runId, commandId);
}
const privateQuestion = 'What would the team put on hold until the review?';
function incompleteReply(input: InterpretationInput) {
  const output = fakeHostedInterpretation(input);
  output.responseFit.kind = 'incomplete';
  output.responseFit.question = privateQuestion;
  return output;
}
function ready(index = 0, evaluation = false) {
  const interpreter = new InterpretationService(store, true);
  const release = store.exercises.releases(context.runId)[index]!;
  const response = store.outcomes.responses(release.id).at(-1)!;
  const view = interpreter.request(
    context.actor,
    context.runId,
    { commandId: randomUUID(), releaseId: release.id, responseId: response.id, mode: 'ai' },
    evaluation
      ? {
          purpose: 'development',
          caseId: 'test-case',
          response: {
            actions: 'Evaluation-only response',
            rationale: 'Evaluation rationale',
            informationRequests: '',
          },
        }
      : undefined,
  );
  const job = interpreter.claim()!;
  assert(job);
  assert(
    interpreter.complete({
      id: job.id,
      failed: false,
      output: evaluation ? fakeInterpretation(job.input) : incompleteReply(job.input),
      inputTokens: 10,
      outputTokens: 10,
    }).saved,
  );
  return interpreter.get(context.actor, context.runId, view.record.id);
}
function review(view: InterpretationView, decision: ReviewInterpretation['decision'] = 'accept') {
  const output = fakeInterpretation(view.record.input);
  output.actions[0]!.label = 'present';
  return new InterpretationService(store).review(context.actor, context.runId, view.record.id, {
    commandId: randomUUID(),
    expectedRevision: view.record.revision,
    expectedHash: view.hash,
    decision,
    notes: 'Reviewer <script>not executed</script> observation.',
    output: ['edit', 'override'].includes(decision) ? output : null,
  });
}

for (const order of [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
]) {
  test(`report retains objective identities for frozen plan order ${order.join(',')}`, () => {
    const plan = generationPlan();
    plan.objectives = order.map((index) => decisions[index]!);
    context = prepareInterpretationRun(store, true, undefined, [], plan);
    const frozen = context.exercises.review(context.actor, 'technical', context.runId).package;
    assert.deepEqual(
      frozen.objectives,
      plan.objectives.map((key) => objectives[key]),
    );
    const before = sourceRows();
    const snapshot = capture();
    assert.deepEqual(sourceRows(), before);
    assert.deepEqual(
      snapshot.report.objectives.map(({ id, text }) => ({ id, text })),
      decisions.map((id) => ({ id, text: objectives[id] })),
    );
    const packageRecord = snapshot.report.records.find((r) => r.id === frozen.id)!;
    for (const objective of snapshot.report.objectives)
      assert.equal(
        packageRecord.fields.find((f) => f.label === 'objective.' + objective.id)!.value,
        objective.text,
      );
    checkReportReferences(snapshot.report);
    validateAar(fakeAar(snapshot), snapshot);
  });
}

for (const points of [
  [1, 2, 3],
  [1, 2, 4],
  [1, 2, 5],
  [1, 3, 4],
  [1, 3, 5],
  [1, 4, 5],
  [2, 3, 4],
  [2, 3, 5],
  [2, 4, 5],
  [3, 4, 5],
]) {
  test(`report covers all five positions with decisions at ${points.join(',')}`, () => {
    const plan = generationPlan();
    for (const position of plan.positions) {
      const decision = decisions[points.indexOf(position.position)] ?? null;
      position.decision = decision;
      position.expectedActions = decision
        ? [
            'record-owner-and-review-time',
            objectiveActions[decision].decision,
            ...objectiveActions[decision].supporting,
          ]
        : ['record-owner-and-review-time'];
      position.evaluationCriteria = [...position.expectedActions];
      position.messages.forEach((message, role) => {
        message.questions = roleQuestions(position.expectedActions, role);
      });
    }
    context = prepareInterpretationRun(store, true, undefined, [], plan);
    const before = sourceRows();
    const snapshot = capture();
    assert.deepEqual(sourceRows(), before);
    assert.deepEqual(
      snapshot.report.objectives.map((objective) => objective.positions),
      points.map((end, index) => {
        const start = points[index - 1] ?? 0;
        return Array.from({ length: (index === 2 ? 5 : end) - start }, (_, i) => start + i + 1);
      }),
    );
    checkReportReferences(snapshot.report);
    const output = fakeAar(snapshot);
    const lastResponse = snapshot.report.records.find(
      (r) => r.kind === 'response' && r.position === 5,
    )!;
    output.objectives[2]!.strengths[0]!.evidence = [
      {
        recordId: lastResponse.id,
        field: 'actions',
        quote: lastResponse.fields.find((f) => f.label === 'actions')!.value,
      },
    ];
    validateAar(output, snapshot);
  });
}

test('report preserves frozen objective wording when current generation templates change', () => {
  const frozenText = objectives.containment;
  const before = sourceRows();
  try {
    objectives.containment = 'A later template must not rewrite historical objectives.';
    const snapshot = capture();
    assert.equal(snapshot.report.objectives.find((o) => o.id === 'containment')!.text, frozenText);
    assert.deepEqual(sourceRows(), before);
  } finally {
    objectives.containment = frozenText;
  }
});

test('report refuses a missing frozen objective identity source without writing a snapshot', () => {
  const packageId = store.exercises.run(context.runId)!.packageId;
  const { draft } = store.generation.get(packageId)!;
  store.generation.save(
    { ...draft, revision: draft.revision + 1, plan: null },
    'test-missing-plan',
  );
  const before = sourceRows();
  assert.throws(() => capture(), /The objective mapping in the locked package is unavailable/);
  assert.deepEqual(sourceRows(), before);
  assert.equal(service.list(context.actor, context.runId).length, 0);
});

for (const field of ['value', 'explanation'] as const) {
  for (const [label, ending] of [
    ['LF', '\n'],
    ['CRLF', '\r\n'],
  ] as const) {
    test(`report retains all twenty clocks with ${label} reference ${field} line endings`, () => {
      const profile = structuredClone(generationProfile);
      profile.profileId = `clock-${field}-${label.toLowerCase()}`;
      const claim = profile.environment!.claims.find((item) => item.id === 'reference')!;
      claim[field] = `${claim[field]}${ending}Synthetic continuation.`;
      const target = {
        ...generationTarget,
        profileId: profile.profileId,
        profileHash: contentHash(JSON.stringify(profile)),
      };
      const plan = generationPlan(target);
      plan.positions[0]!.messages[0]!.evidence.push({ claimId: 'reference', status: 'fact' });
      context = prepareInterpretationRun(store, true, undefined, [], plan, profile, target);
      const before = sourceRows();
      const snapshot = capture();
      assert.deepEqual(sourceRows(), before);
      const clocked = snapshot.report.records.filter((record) =>
        record.fields.some((field) => field.label === 'fictionalExerciseClock'),
      );
      assert.equal(clocked.length, 20);
      const releases = store.exercises.releases(context.runId);
      const times = ['09:00:00', '09:30:00', '10:00:00', '10:30:00', '11:00:00'];
      for (const record of clocked) {
        const position = record.position!;
        const clock = record.fields.find((field) => field.label === 'fictionalExerciseClock')!;
        assert.equal(
          clock.value,
          `+${(position - 1) * 30} elapsed minutes / 2026-09-28 ${times[position - 1]} (UTC+08:00)`,
        );
        assert.deepEqual(clock.citations, [
          ...new Set([record.id, releases[position - 1]!.id, releases[0]!.id]),
        ]);
      }
      checkReportReferences(snapshot.report);
    });
  }
}

test('plain releases distinguish selected organisation evidence from a matching sentence inside an email', () => {
  const plan = generationPlan();
  const position = plan.positions[0]!;
  const selected = { claimId: 'restore', status: 'unknown' as const };
  const other = { claimId: 'comparison', status: 'conflict' as const };
  position.messages[0]!.evidence.push(selected);
  position.artefacts![0]!.body += '\n' + plainEvidenceText(other, generationProfile);
  context = prepareInterpretationRun(store, true, undefined, [], plan);
  const release = capture().report.records.find((record) => record.kind === 'release')!;
  assert(
    release.fields.some(
      (field) =>
        field.label.startsWith('delivery.') &&
        field.value.includes(plainEvidenceText(other, generationProfile)),
    ),
  );
  assert.deepEqual(
    release.fields
      .filter((field) => field.label.startsWith('releasedProfileGap.'))
      .map((field) => field.value),
    [plainEvidenceText(selected, generationProfile)],
  );
});

test('all twenty exercise records inherit their release clock while facilitator reviews stay distinct', () => {
  // The miniature fixture does not release its reference claim. Before release evidence exists
  // no record has an exercise time; then release the plan's exact rendered reference line.
  const unreleased = capture()
    .report.records.flatMap((record) => record.fields)
    .filter((field) => field.label === 'fictionalExerciseClock');
  assert.equal(unreleased.length, 20);
  assert(unreleased.every((field) => field.value.endsWith(' / exercise time unavailable')));
  const modified = store.exercises.releases(context.runId)[0]!;
  modified.deliveries![0]!.body +=
    '\n' + plainEvidenceText({ claimId: 'reference' }, generationProfile);
  database((db) =>
    db
      .prepare('UPDATE inject_releases SET payload=? WHERE id=?')
      .run(JSON.stringify(modified), modified.id),
  );
  assert.throws(() => ready(), /delivered questions differ/);
  // A valid clock reference must be part of the approved role message before delivery.
  const plan = generationPlan();
  plan.positions[0]!.messages[0]!.evidence.push({ claimId: 'reference', status: 'fact' });
  context = prepareInterpretationRun(store, true, undefined, [], plan);
  const { release } = context;
  const reviewed = review(ready()),
    before = sourceRows();
  const view = capture();
  assert.deepEqual(sourceRows(), before);
  for (let position = 1; position <= 5; position++) {
    const records = view.report.records.filter(
      (record) => record.position === position && record.kind !== 'interpretation',
    );
    assert.equal(records.length, 4);
    const released = records.find((record) => record.kind === 'release')!;
    const expectedTime = ['09:00:00', '09:30:00', '10:00:00', '10:30:00', '11:00:00'][position - 1];
    for (const record of records) {
      const clock = record.fields.find((field) => field.label === 'fictionalExerciseClock')!;
      assert.equal(
        clock.value,
        `+${(position - 1) * 30} elapsed minutes / 2026-09-28 ${expectedTime} (UTC+08:00)`,
      );
      assert.deepEqual(clock.citations, [...new Set([record.id, released.id, release.id])]);
    }
  }
  const analysis = view.report.records.find((record) => record.id === reviewed.record.id)!;
  assert.equal(analysis.recordedAt, reviewed.record.review!.recordedAt);
  assert(
    analysis.fields.some(
      (field) =>
        field.label === 'analysisPhase' &&
        field.value === 'Facilitator-reviewed analysis; not a participant action.',
    ),
  );
  assert(!analysis.fields.some((field) => field.label === 'fictionalExerciseClock'));
  checkReportReferences(view.report);
});

test('record report captures all five positions under three objectives with resolvable line citations and no source writes', () => {
  for (let i = 0; i < 110; i++)
    store.exercises.event(store.exercises.run(context.runId)!, 'run-paused', context.actor.id);
  const before = sourceRows(),
    view = capture(),
    report = view.report;
  assert.deepEqual(sourceRows(), before);
  assert.equal(report.packageId, store.exercises.run(context.runId)!.packageId);
  assert.equal(
    report.packageHash,
    context.exercises.review(context.actor, 'technical', context.runId).packageHash,
  );
  assert.deepEqual(
    report.objectives.map((o) => o.positions),
    [[1], [2, 3], [4, 5]],
  );
  for (const kind of ['release', 'response', 'disposition', 'closure'])
    assert.equal(report.records.filter((r) => r.kind === kind).length, 5);
  assert.equal(report.records.filter((r) => r.kind === 'step0').length, 0);
  assert.equal(report.records.filter((r) => r.kind === 'completion').length, 1);
  assert(report.records.filter((r) => r.kind === 'activity').length > 100);
  assert.equal(
    report.records.filter((r) => r.kind === 'activity').length,
    store.exercises.activity(context.runId, true).length,
  );
  assert.equal(
    report.records
      .find((r) => r.id === context.response.id)!
      .fields.find((f) => f.label === 'actions')!.value,
    context.response.actions,
  );
  assert(
    report.records
      .find((r) => r.id === report.id)!
      .fields.some((f) => f.value.includes('No clarification answers were recorded')),
  );
  const dates = report.timeline.map((id) => report.records.find((r) => r.id === id)!.recordedAt!);
  assert.deepEqual(dates, [...dates].sort());
  checkReportReferences(report);
  assert.equal(contentHash(JSON.stringify(report)), view.hash);
});

test('report excludes all unreviewed output, stale assessments and evaluation cases; only accepted edited and overridden review output is included', () => {
  const pending = ready(0),
    accepted = review(ready(1)),
    edited = review(ready(2), 'edit');
  const rejected = review(ready(3), 'reject');
  const interpreter = new InterpretationService(store);
  const release = store.exercises.releases(context.runId)[4]!;
  const manual = interpreter.request(context.actor, context.runId, {
    commandId: randomUUID(),
    releaseId: release.id,
    responseId: store.outcomes.responses(release.id)[0]!.id,
    mode: 'manual',
  });
  const override = review(manual, 'override');
  const stale = review(ready(0));
  store.interpretations.save({
    ...stale.record,
    revision: stale.record.revision + 1,
    sourceHash: '0'.repeat(64),
  });
  const evaluation = review(ready(0, true));
  const before = sourceRows(),
    view = capture();
  assert.deepEqual(sourceRows(), before);
  const records = view.report.records.filter((r) => r.kind === 'interpretation');
  assert.deepEqual(
    records.map((r) => r.id).sort(),
    [accepted, edited, rejected, override].map((v) => v.record.id).sort(),
  );
  for (const r of records)
    assert(r.fields.some((f) => f.label === 'reviewed' && f.value === 'true'));
  for (const excluded of [pending, stale, evaluation])
    assert(!JSON.stringify(view).includes(excluded.record.id));
  assert(!JSON.stringify(view).includes('Evaluation-only response'));
  assert.equal(accepted.record.responseFit?.question, privateQuestion);
  assert(!JSON.stringify(view).includes(privateQuestion));
  const worksheet = new AarService(store).worksheet(context.actor, context.runId, {
    snapshotId: view.report.id,
    snapshotHash: view.hash,
  });
  assert(!worksheet.includes(privateQuestion));
  const editedRecord = records.find((r) => r.id === edited.record.id)!;
  assert.equal(
    editedRecord.fields.find((f) => f.label.startsWith('assessment.'))!.value,
    'present',
  );
  assert.equal(edited.record.proposal!.actions[0]!.label, 'partial');
  assert(
    !records
      .find((r) => r.id === rejected.record.id)!
      .fields.some((f) => /^(assessment\.|evidence\.|decisionSummary)/.test(f.label)),
  );
  for (const r of records)
    assert.equal(r.revision, store.interpretations.get(r.id)!.record.revision);
});

test('later facilitator review needs a new snapshot; retries and reopening preserve the earlier bytes', () => {
  const pending = ready(),
    key = randomUUID(),
    first = capture(key);
  assert.equal(first.report.records.filter((r) => r.kind === 'interpretation').length, 0);
  review(pending);
  assert.deepEqual(capture(key), first);
  const second = capture();
  assert.equal(second.report.records.filter((r) => r.kind === 'interpretation').length, 1);
  assert.notEqual(second.hash, first.hash);
  store.close();
  store = new Store(join(directory, 'ttx.sqlite'));
  service = new RecordReportService(store);
  assert.deepEqual(service.get(context.actor, context.runId, first.report.id), first);
  assert.equal(service.list(context.actor, context.runId).length, 2);
});

test('report rejects unresolved citations, incomplete inventories, identity and byte corruption', () => {
  const original = capture();
  const bad = structuredClone(original.report);
  bad.records[0]!.fields[0]!.citations.push('nonexistent-record');
  assert.throws(() => store.recordReports.save(bad, randomUUID()), /citation/);
  bad.records[0]!.fields[0]!.citations = [bad.records[0]!.id];
  bad.timeline.pop();
  assert.throws(() => store.recordReports.save(bad, randomUUID()), /timeline/);
  const change = (view: RecordReportView, recompute = true) =>
    database((db) => {
      const payload = JSON.stringify(view.report);
      db.prepare('UPDATE record_reports SET payload=?, content_hash=? WHERE id=?').run(
        payload,
        recompute ? contentHash(payload) : original.hash,
        original.report.id,
      );
    });
  const broken = structuredClone(original);
  broken.report.records[0]!.fields[0]!.citations.push('unresolvable');
  change(broken);
  assert.throws(() => service.get(context.actor, context.runId, original.report.id), /citation/);
  change(broken, false);
  assert.throws(() => service.get(context.actor, context.runId, original.report.id), /integrity/);
  const identity = structuredClone(original);
  identity.report.ownerId = 'other-owner';
  change(identity);
  assert.throws(() => service.get(context.actor, context.runId, original.report.id), /identity/);
});

test('report requires a complete frozen run and does not silently publish partial source records', () => {
  const active = prepareInterpretationRun(store);
  assert.throws(() => service.capture(active.actor, active.runId, randomUUID()), /completed/);
  database((db) =>
    db.prepare('DELETE FROM position_closures WHERE release_id=?').run(context.release.id),
  );
  assert.throws(() => capture(), /closure/);
  assert.equal(service.list(context.actor, context.runId).length, 0);
});

test('a snapshot captured by an earlier build still loads with its withdrawn preparation-check record', () => {
  const view = capture();
  // Reconstruct an earlier build's snapshot in this disposable database: same report plus
  // the record kind those builds wrote.
  const legacy = structuredClone(view.report);
  legacy.id = 'report-legacy';
  legacy.records.find((record) => record.kind === 'boundary')!.id = legacy.id;
  for (const record of legacy.records)
    for (const field of record.fields)
      field.citations = field.citations.map((id) => (id === view.report.id ? legacy.id : id));
  legacy.records.push({
    id: 'step0-legacy',
    kind: 'step0',
    revision: null,
    recordedAt: '2026-10-05T00:00:00.000Z',
    actorId: context.actor.id,
    position: null,
    fields: [{ label: 'decision', value: 'ready', citations: ['step0-legacy'] }],
  });
  legacy.timeline.unshift('step0-legacy');
  const payload = JSON.stringify(legacy);
  database((db) =>
    db
      .prepare('INSERT INTO record_reports VALUES (?,?,?,?,?,?,?)')
      .run(
        legacy.id,
        legacy.runId,
        legacy.ownerId,
        'legacy-command',
        legacy.createdAt,
        payload,
        contentHash(payload),
      ),
  );
  const stored = service.get(context.actor, context.runId, legacy.id);
  assert.equal(stored.report.records.filter((record) => record.kind === 'step0').length, 1);
  // The record stays readable, but no AAR finding category may cite it any more.
  const output = fakeAar(stored);
  const finding = output.objectives[0]!.areasForImprovement[0]!;
  for (const category of ['team-decision', 'facilitator-observation'] as const) {
    finding.category = category;
    finding.evidence = [{ recordId: 'step0-legacy', field: 'decision', quote: 'ready' }];
    assert.throws(() => validateAar(output, stored), /attribution/);
  }
});

test('report API is facilitator-only, owner/run-bound and rejects client-supplied report content', async () => {
  const view = capture(),
    base = '/api/tracks/technical/runs/' + context.runId + '/record-reports';
  const outsider = { id: 'other-facilitator', role: 'facilitator' as const, displayName: 'Other' };
  store.addActor(outsider, 'other-facilitator', 'test-only-not-a-credential');
  assert.throws(
    () => service.get(outsider, context.runId, view.report.id),
    /cannot|assigned|permission/i,
  );
  const other = prepareInterpretationRun(store, true);
  assert.throws(() => service.get(context.actor, other.runId, view.report.id), /cannot/);
  assert.equal((await app.inject({ method: 'GET', url: base, headers })).statusCode, 401);
  for (const username of ['player-it', 'facilitator']) {
    const file = username === 'facilitator' ? 'demo-access.json' : 'package-player-access.json';
    const code = JSON.parse(readFileSync(join(directory, file), 'utf8'))[username];
    const login = await app.inject({
      method: 'POST',
      url: '/api/session',
      headers,
      payload: { username, accessCode: code },
    });
    const auth = { ...headers, cookie: 'ttx_session=' + login.cookies[0]!.value };
    for (const url of [base, base + '/' + view.report.id])
      assert.equal(
        (await app.inject({ method: 'GET', url, headers: auth })).statusCode,
        username === 'facilitator' ? 200 : 403,
      );
    const result = await app.inject({
      method: 'POST',
      url: base,
      headers: auth,
      payload: { commandId: randomUUID() },
    });
    assert.equal(result.statusCode, username === 'facilitator' ? 200 : 403);
    if (username === 'facilitator')
      assert.equal(
        (
          await app.inject({
            method: 'POST',
            url: base,
            headers: auth,
            payload: { commandId: randomUUID(), report: view.report },
          })
        ).statusCode,
        400,
      );
  }
});

test('v8 to current adds snapshot storage without altering completed runs or pending interpretations', () => {
  ready();
  const before = sourceRows();
  store.close();
  database((db) =>
    db.exec(
      'DROP TABLE package_selections; DROP TABLE follow_up_selections; DROP TABLE artefact_image_history; DROP TABLE artefact_images; DROP TABLE run_debriefs; DROP TABLE aar_revisions; DROP TABLE clarification_records; DROP TABLE record_reports; PRAGMA user_version=8;',
    ),
  );
  store = new Store(join(directory, 'ttx.sqlite'));
  service = new RecordReportService(store);
  assert.equal(
    database((db) => db.prepare('PRAGMA user_version').get()!.user_version),
    14,
  );
  assert.deepEqual(sourceRows(), before);
  assert.equal(capture().report.records.filter((r) => r.kind === 'interpretation').length, 0);
});
