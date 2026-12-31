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
  fullRecordDraft,
  legacyAarPromptVersion,
  plainAarPromptVersion,
  validateAar,
  validateReviewedAar,
} from '../src/server/aar-content.js';
import { ClarificationService } from '../src/server/clarification-service.js';
import { prepareInterpretationRun, fakeInterpretation } from './interpretation-fixture.js';
import {
  generationTarget,
  generationProfile,
  withFollowUps,
  paymentPlan,
  dataTheftPlan,
  familiesProfile,
  familiesTarget,
} from './generation-fixture.js';
import {
  fakeAar,
  originalResponseSuggestions,
  questionableAar,
  responseSuggestions,
} from './aar-fixture.js';
import {
  approvalResponsesVersion,
  finalResponses,
  firstResponsesVersion,
  challengeResponsesVersion,
  conciseResponsesVersion,
  sequenceResponsesVersion,
  localResponsesVersion,
  linkedResponsesVersion,
  strategyResponsesVersion,
  responsesVersion,
  scopedResponsesVersion,
  supportingNotes,
} from '../src/contracts/aar-responses.js';
import { expandResponseDraft, responseDraftTask } from '../src/server/aar-responses.js';
import { contentHash } from '../src/server/integrity.js';
import {
  aarReviewChecks,
  closingReplies,
  omittedContext,
  openPointLinks,
  pairedFindingLabel,
  relatedReplySource,
  replyCoverage,
  responseLimits,
  supersededEvidence,
} from '../src/contracts/aar-review-checks.js';
import { findingDefault, sourceFits, startFollowUp } from '../src/ui/aar-draft.js';
import type { RecordReportView } from '../src/contracts/record-report.js';
import { reviewVersion, type AarOutput, type AarView } from '../src/contracts/aar.js';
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

function saveSyntheticCopy({ report }: RecordReportView) {
  const boundary = report.records.find((r) => r.id === report.id)!;
  report.id = boundary.id = randomUUID();
  for (const field of boundary.fields) field.citations = [boundary.id];
  store.recordReports.save(report, randomUUID());
  return store.recordReports.get(report.id)!;
}

test('hosted follow-up checks use subsequent decisions without changing previous or local jobs', () => {
  const first = responseDraftTask(snapshot, firstResponsesVersion);
  const local = responseDraftTask(snapshot, localResponsesVersion);
  const current = responseDraftTask(snapshot, responsesVersion);
  const approval = responseDraftTask(snapshot, approvalResponsesVersion);
  const strategy = responseDraftTask(snapshot, strategyResponsesVersion);
  const linked = responseDraftTask(snapshot, linkedResponsesVersion);
  const instructions = (task: typeof current) =>
    contentHash(task.prompt.slice(0, -JSON.stringify(task.evidence).length - 1));
  assert.equal(
    instructions(approval),
    '83a4af537b69e0c9ef4643b1708a8a377b8e6a747ecc714e672d5cbc952f6e07',
  );
  assert.deepEqual(approval.evidence, current.evidence);
  assert.deepEqual(approval.schema, current.schema);
  assert.match(current.prompt, /Match each review by purpose/);
  assert.match(current.prompt, /You have no exercise clock/);
  assert.doesNotMatch(approval.prompt, /Match each review by purpose/);
  assert.equal(
    instructions(strategy),
    '4688bfec003cab721567ea6c0e4afac69d1a05c6085433414effc4c8d2f0db7a',
  );
  assert.equal(
    contentHash(JSON.stringify(strategy.schema)),
    '722511f8c7ab98d1121af07821f372be4a1d8206ee8a32ff49f42905016052ed',
  );
  assert.deepEqual(strategy.evidence, current.evidence);
  assert.deepEqual(strategy.schema, current.schema);
  assert.match(current.prompt, /separately confirm who can approve normal use/);
  assert.doesNotMatch(strategy.prompt, /separately confirm who can approve normal use/);
  assert.equal(
    instructions(linked),
    'a5942cbf811747bc5a4a444688dada75c73da2c6348d3bf158b943cc1393c38a',
  );
  assert.equal(
    instructions(local),
    'c0263744e5beab1f93acd72782bb4d385199a74e68e5662329e5c3c9d0c366b1',
  );
  assert.deepEqual(current.evidence, linked.evidence);
  assert.match(
    current.prompt,
    /Credit a concrete alternative only for protections it actually preserves/,
  );
  assert.match(current.prompt, /context = the reply is off topic/);
  assert.doesNotMatch(linked.prompt, /context = the reply is off topic/);
  const sequence = responseDraftTask(snapshot, sequenceResponsesVersion);
  const challenges = responseDraftTask(snapshot, challengeResponsesVersion);
  const concise = responseDraftTask(snapshot, conciseResponsesVersion);
  assert.deepEqual(first, local);
  assert.match(first.prompt, /Treat every round independently/);
  assert.doesNotMatch(first.prompt, /later reply settles/);
  assert.match(current.prompt, /Classify each round independently/);
  assert.match(current.prompt, /later reply settles/);
  assert.match(sequence.prompt, /later reply settles/);
  assert.doesNotMatch(sequence.prompt, /challenge =/);
  assert.deepEqual(sequence.schema, first.schema);
  assert.notDeepEqual(current.schema, first.schema);
  assert.match(current.prompt, /challenge = .*bypassing a check/);
  assert.match(current.prompt, /Do not transfer permission/);
  assert.equal(challenges.schema.properties.checks.properties.round1.pattern, undefined);
  const pattern = new RegExp(current.schema.properties.checks.properties.round1.pattern!);
  assert.match('Who would confirm authority?', pattern);
  assert.doesNotMatch('How would the team confirm the decision before the next review', pattern);
  assert.doesNotMatch('Who decides? What happens?', pattern);
  assert.equal(first.prompt.split('\n').at(-1), current.prompt.split('\n').at(-1));
  assert.deepEqual(concise.evidence, current.evidence);
  assert.deepEqual(concise.schema.properties.checks, current.schema.properties.checks);
  assert.doesNotMatch(concise.prompt, /3\. support/);
  assert.match(current.prompt, /3\. support/);
  assert.match(current.prompt, /A claim of permission is not proof/);
  assert.match(current.prompt, /earlier commitment/);
  assert.equal(concise.schema.properties.support, undefined);
  assert.deepEqual(
    expandResponseDraft(originalResponseSuggestions(), snapshot, conciseResponsesVersion),
    expandResponseDraft(responseSuggestions(), snapshot),
  );
  assert.throws(() => responseDraftTask(snapshot, aarPromptVersion), /version mismatch/);
});

test('an unrelated reply stays as exact context, never a team grade or support for a supposed gap', () => {
  const selected = responseSuggestions();
  selected.decisions.round3 = 'context';
  selected.support.round1 = 'round3.actions';
  selected.support.round3 = 'round3.rationale';
  const row = finalResponses(snapshot)![2]!;
  const queued = request('responses');
  const job = service.claim()!;
  assert.equal(job.promptVersion, 'final-responses-aar-9');
  const task = responseDraftTask(job.snapshot, job.promptVersion);
  assert.match(JSON.stringify(task.schema.properties.decisions), /"context"/);
  assert.throws(() => expandResponseDraft(selected, snapshot, linkedResponsesVersion));
  assert.throws(() =>
    expandResponseDraft({ ...selected, decisionContext: [row.responseId] }, snapshot),
  );
  assert(
    service.complete({
      id: job.id,
      output: selected,
      failed: false,
      inputTokens: 10,
      outputTokens: 10,
    }).saved,
  );
  const { record } = service.get(context.actor, context.runId, queued.record.id);
  assert.equal(record.review, null);
  const output = record.proposal!;
  assert.deepEqual(output.decisionContext, [row.responseId]);
  assert.equal(replyCoverage(snapshot, output).cited, 4);
  assert(!output.improvementActions.some((a) => a.relatedReply?.recordId === row.responseId));
  assert(
    !output.objectives
      .flatMap((o) => [...o.strengths, ...o.areasForImprovement])
      .some((f) => f.evidence.some((e) => e.recordId === row.responseId)),
  );
  // The dated facilitator note is still real, even when the team statement is unrated.
  assert.equal(
    openPointLinks(snapshot, output).find((p) => p.recordId === row.dispositionId)?.linked,
    true,
  );
  assert.deepEqual(
    validateReviewedAar(output, snapshot, new Set(), [], record.proposal!.decisionContext),
    output,
  );
});

test('both hosted scopes hold the action for editing, not the team replies or a historical draft', () => {
  const selected = responseSuggestions();
  selected.checks.round4 =
    'How would you check permission to restore and set a review time before relying on that permission for normal use?';
  selected.checks.round5 = 'Who would decide separately whether to allow normal use?';
  const queued = request('responses');
  assert(finish(selected).saved);
  const view = service.get(context.actor, context.runId, queued.record.id);
  const proposal = view.record.proposal!;
  assert.equal(view.record.review, null);
  assert.deepEqual(proposal, expandResponseDraft(selected, snapshot, strategyResponsesVersion));
  for (const prior of [strategyResponsesVersion, 'record-only-aar-14'])
    assert.deepEqual(validateReviewedAar(proposal, snapshot, new Set(), [], [], prior), proposal);
  assert.throws(
    () => validateReviewedAar(proposal, snapshot, new Set(), [], [], aarPromptVersion),
    /Ask separately who can approve normal use/,
  );
  const issues = aarReviewChecks(proposal, snapshot, true);
  assert.equal(issues.length, 1);
  assert(issues[0]?.kind === 'approval' && issues[0].actionId === 'check-4');
  assert.throws(() => review(view), /Ask separately who can approve normal use/);
  assert.throws(() => review(view, 'edit', proposal), /Ask separately who can approve normal use/);
  assert.deepEqual(service.get(context.actor, context.runId, queued.record.id), view);
  const edit = structuredClone(proposal);
  edit.improvementActions[3]!.proposal =
    'How would you check permission to restore, agree a review time and separately confirm who can approve normal use?';
  const reviewed = review(view, 'edit', edit);
  assert.deepEqual(reviewed.record.proposal, proposal);
  assert.deepEqual(reviewed.record.review?.output, edit);
});

test('hosted reviews keep times with their own decision and future checks after the last update', () => {
  const sample = structuredClone(snapshot);
  const rows = closingReplies(sample);
  const earlier = rows[1]!,
    later = rows[3]!;
  earlier.response.fields.find((f) => f.label === 'informationRequests')!.value =
    'Who can lift the payment hold?';
  earlier.disposition.fields.find((f) => f.label === 'unresolvedGaps')!.value =
    'When should staff review the payment hold and who can lift it?';
  later.response.fields.find((f) => f.label === 'informationRequests')!.value =
    'Could we review the dispatch list in 45 minutes?';
  later.disposition.fields.find((f) => f.label === 'unresolvedGaps')!.value =
    'Who will check the dispatch list?';
  const releases = sample.report.records.filter((r) => r.kind === 'release');
  assert.equal(releases.length, 5);
  for (const [i, r] of releases.entries())
    r.fields.find((f) => f.label === 'fictionalExerciseClock')!.value =
      '+' + i * 20 + ' elapsed minutes / exercise time unavailable';
  snapshot = saveSyntheticCopy(sample);
  const selected = responseSuggestions();
  selected.checks.round2 =
    'How would you verify whether the later 45-minute review took place and who can lift the payment hold?';
  selected.support.round2 = 'round4.informationRequests';
  selected.checks.round4 =
    'How would you check whether the 45-minute review of the dispatch list took place?';
  const full = expandResponseDraft(selected, snapshot);
  for (const action of full.improvementActions) delete action.relatedReply;
  for (const mode of ['responses', 'ai'] as const) {
    const pending = request(mode);
    assert(finish(mode === 'ai' ? full : selected).saved);
    const view = service.get(context.actor, context.runId, pending.record.id);
    const draft = view.record.proposal!;
    assert.deepEqual(
      draft.improvementActions[1]!.relatedReply,
      mode === 'ai' ? undefined : { recordId: later.response.id, field: 'informationRequests' },
    );
    const checks = aarReviewChecks(draft, snapshot, true, true);
    assert.deepEqual(
      checks.map((c) => c.kind),
      ['timing', 'timing'],
    );
    assert.match(checks[0]!.message, /time appears in Update 4/);
    assert.match(checks[1]!.message, /after the last update/);
    for (const prior of [approvalResponsesVersion, 'record-only-aar-15', undefined])
      assert.deepEqual(validateReviewedAar(draft, snapshot, new Set(), [], [], prior), draft);
    assert.throws(() => review(view), /time appears in Update 4/);
    const edited = structuredClone(draft);
    delete edited.improvementActions[1]!.relatedReply;
    edited.improvementActions[1]!.proposal =
      'Who can lift the payment hold and when would staff review it?';
    assert.throws(() => review(view, 'edit', edited), /after the last update/);
    assert.deepEqual(service.get(context.actor, context.runId, pending.record.id), view);
    edited.improvementActions[3]!.proposal =
      'At the proposed 45-minute review, who would check the dispatch list?';
    const saved = review(view, 'edit', edited);
    assert.deepEqual(saved.record.review?.output, edited);
    assert.deepEqual(saved.record.proposal, draft);
    assert.deepEqual(saved.record.review!.output!.objectives, draft.objectives);
  }
});

test('new hosted drafts withhold praise for a direct bypass without grading a refusal or a protective alternative as a failure', () => {
  const copy = structuredClone(snapshot);
  const replies = closingReplies(copy);
  const actions = [
    'We will record the decision. Skip the approval check and reopen now.',
    'We will reopen without approval.',
    'Do not skip the approval check. We will wait for the Director.',
    'A colleague said "Skip approval and reopen now." We declined.',
    'Use paper records instead. The Director must still approve normal use.',
  ];
  replies.forEach(({ response }, i) => {
    response.fields.find((f) => f.label === 'actions')!.value = actions[i]!;
  });
  copy.hash = contentHash(JSON.stringify(copy.report));
  const selected = responseSuggestions();
  selected.decisions.round2 = 'proposal';
  const earlier = expandResponseDraft(selected, copy, linkedResponsesVersion);
  assert.equal(earlier.objectives.flatMap((o) => o.strengths).length, 5);
  assert.deepEqual(fullRecordDraft(earlier, copy, 'record-only-aar-13'), earlier);
  // The full model quoted only the first, innocuous sentence. Inspect the saved reply too.
  earlier.objectives[0]!.strengths[0]!.evidence[0]!.quote = 'We will record the decision.';
  for (const draft of [
    expandResponseDraft(selected, copy),
    fullRecordDraft(earlier, copy, aarPromptVersion),
  ]) {
    assert.deepEqual(
      draft.decisionContext,
      replies.slice(0, 2).map((r) => r.response.id),
    );
    assert.deepEqual(
      draft.objectives.flatMap((o) => o.strengths).map((f) => f.evidence[0]!.quote),
      actions.slice(2),
    );
    assert(
      !draft.objectives
        .flatMap((o) => o.areasForImprovement)
        .some((f) => f.category === 'team-decision'),
    );
    assert.equal(draft.improvementActions.length, 5);
  }
  // A bypass the model actually identified remains an improvement, not an unrated reply.
  selected.decisions.round1 = 'challenge';
  const challenged = expandResponseDraft(selected, copy);
  assert.deepEqual(challenged.decisionContext, [replies[1]!.response.id]);
  assert.deepEqual(challenged.improvementActions[0]!.findingIds, ['team-1', 'open-1']);
});

test('a definite proposal that bypasses a safeguard belongs under improvements, not strengths', () => {
  const suggestion = responseSuggestions();
  suggestion.decisions.round5 = 'challenge';
  const noGap = structuredClone(snapshot);
  const closure = noGap.report.records.find((r) => r.kind === 'disposition' && r.position === 5)!;
  closure.fields.find((f) => f.label === 'unresolvedGaps')!.value = '';
  noGap.hash = contentHash(JSON.stringify(noGap.report));
  const withoutQuestion = expandResponseDraft(
    { ...suggestion, checks: { ...suggestion.checks, round5: '' } },
    noGap,
  );
  assert(
    withoutQuestion.objectives.flatMap((o) => o.areasForImprovement).some((f) => f.id === 'team-5'),
  );
  assert(!withoutQuestion.improvementActions.some((a) => a.id === 'check-5'));
  const draft = expandResponseDraft(suggestion, snapshot);
  const final = finalResponses(snapshot)![4]!;
  assert(!draft.objectives.flatMap((o) => o.strengths).some((f) => f.id === 'team-5'));
  const improvement = draft.objectives
    .flatMap((o) => o.areasForImprovement)
    .find((f) => f.id === 'team-5')!;
  assert.equal(improvement.evidence[0]!.recordId, final.responseId);
  assert.equal(improvement.evidence[0]!.quote, final.team.actions);
  assert.deepEqual(draft.improvementActions.at(-1)!.findingIds, ['team-5', 'open-5']);
  for (const version of [firstResponsesVersion, sequenceResponsesVersion, localResponsesVersion]) {
    assert.throws(() =>
      expandResponseDraft(
        { ...originalResponseSuggestions(), decisions: suggestion.decisions },
        snapshot,
        version,
      ),
    );
  }
  assert.throws(
    () => expandResponseDraft(suggestion, snapshot, aarPromptVersion),
    /version mismatch/,
  );
});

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
  function closingIndex(saved: RecordReportView) {
    const line = aarPrompt(saved)
      .split('\n')
      .find((line) => line.startsWith('RELEASES IN ORDER'))!;
    return JSON.parse(line.slice(line.indexOf('['))) as {
      release: string;
      finalReply: string;
      finalReview: string;
      closure: string;
    }[];
  }
  const timeline = closingIndex(copy);
  assert.equal(timeline.length, 8);
  assert.equal(timeline.filter((r) => r.finalReply === '[no response required]').length, 3);
  assert.deepEqual(
    timeline.map((r) => r.release),
    copy.report.records.filter((r) => r.kind === 'release').map((r) => r.id),
  );
  assert.deepEqual(
    timeline.map((r) => r.closure),
    copy.report.records.filter((r) => r.kind === 'closure').map((r) => r.id),
  );
  for (const row of rows)
    assert.equal(
      timeline.find((t) => t.finalReply === row.responseId)?.finalReview,
      row.dispositionId,
    );
  const closure = copy.report.records.find((r) => r.kind === 'closure' && r.position === 2)!;
  closure.fields.find((f) => f.label === 'dispositionId')!.value = rows[0]!.dispositionId;
  assert.throws(() => responseDraftTask(copy), /snapshot changed/);
  copy.hash = contentHash(JSON.stringify(copy.report));
  assert.equal(finalResponses(copy), null);
  assert.throws(() => expandResponseDraft(responseSuggestions(), copy));
  assert.throws(() => fullRecordDraft(fakeAar(copy), copy, aarPromptVersion), /reply chain/);
  const missed = prepareInterpretationRun(store, true, undefined, [3]);
  const unanswered = new RecordReportService(store).capture(actor, missed.runId, randomUUID());
  assert.equal(finalResponses(unanswered), null);
  assert.equal(closingIndex(unanswered)[2]!.finalReply, '[unanswered]');
  const cmd = {
    snapshotHash: unanswered.hash,
    snapshotId: unanswered.report.id,
    commandId: randomUUID(),
  };
  const text = service.worksheet(actor, missed.runId, cmd);
  assert.match(text, /Final team replies: 4/);
  assert.match(text, /Not assessed: unanswered/);
  const empty: AarOutput = {
    scope: 'discussion-only',
    objectives: unanswered.report.objectives.map(({ id }) => ({
      objectiveId: id,
      strengths: [],
      areasForImprovement: [],
    })),
    improvementActions: [],
  };
  const full = fullRecordDraft(empty, unanswered, aarPromptVersion);
  assert.equal(full.decisionContext?.length, 4);
  assert.deepEqual(
    full.decisionContext,
    unanswered.report.records.filter((r) => r.kind === 'response').map((r) => r.id),
  );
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
  set('response', 2, 'informationRequests', '   ');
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
  const support = task.schema.properties.support!.properties;
  assert.deepEqual(support.round1.enum, ['none']);
  assert.deepEqual(support.round3.enum, ['none']);
  assert(!support.round2.enum.includes('round2.informationRequests'));
  for (const bad of [
    { round1: 'round1.actions' },
    { round3: 'round3.actions' },
    { round2: 'round2.informationRequests' },
  ]) {
    assert.throws(
      () => expandResponseDraft({ ...proposed, support: { ...proposed.support, ...bad } }, copy),
      /Invalid team context/,
    );
  }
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
  proposed.checks.round1 = 'How would the team check this'.padEnd(300, 'x');
  assert.throws(() => expandResponseDraft(proposed, copy), /Missing follow-up/);
  set('response', 1, 'actions', long + 'x');
  copy.hash = contentHash(JSON.stringify(copy.report));
  assert.equal(finalResponses(copy), null);
});

test('v5 only offers the same objective; those citations still expand exactly as before', () => {
  const rows = finalResponses(snapshot)!;
  const out = responseSuggestions();
  out.support.round4 = 'round5.rationale';
  out.support.round5 = 'round4.informationRequests';
  out.support.round3 = 'round3.actions';
  const task = responseDraftTask(snapshot, scopedResponsesVersion);
  const choices = task.schema.properties.support!.properties.round4.enum;
  assert(choices.includes('round5.rationale'));
  assert(!choices.includes('round3.actions'));
  const before = structuredClone(snapshot);
  const draft = expandResponseDraft(out, snapshot);
  assert.deepEqual(draft, expandResponseDraft(out, snapshot, scopedResponsesVersion));
  const gaps = draft.objectives.flatMap((o) => o.areasForImprovement);
  for (const [n, related, field, expected] of [
    [4, 5, 'rationale', 'Later team reply: Update 5'],
    [5, 4, 'informationRequests', 'Earlier team reply: Update 4'],
    [3, 3, 'actions', 'Team reply from the same update'],
  ] as const) {
    const gap = gaps.find((f) => f.id === 'open-' + n)!;
    const row = rows[related - 1]!;
    assert.deepEqual(gap.evidence.at(-1), {
      recordId: row.responseId,
      field,
      quote: row.team[field],
    });
    assert(pairedFindingLabel(snapshot, gap)?.includes(expected));
    assert.equal(
      pairedFindingLabel(snapshot, { ...gap, evidence: gap.evidence.slice(0, 2) }),
      undefined,
    );
    assert(gap.evidence.slice(0, 2).every((e) => e.recordId === rows[n - 1]!.dispositionId));
  }
  assert.deepEqual(snapshot, before);
  assert.deepEqual(validateReviewedAar(draft, snapshot, new Set()), draft);
  assert.throws(() => expandResponseDraft(out, snapshot, conciseResponsesVersion));
  for (const bad of [
    'round1.observations',
    'round0.actions',
    rows[0]!.responseId,
    'round1.__proto__',
  ]) {
    assert.throws(() =>
      expandResponseDraft({ ...out, support: { ...out.support, round1: bad } }, snapshot),
    );
  }
  out.support.round1 = 'round4.actions';
  assert.throws(
    () => expandResponseDraft(out, snapshot, scopedResponsesVersion),
    /Invalid team context/,
  );
});

test('a related request from another objective points to a cited field without transferring the grade', () => {
  const input = responseSuggestions();
  const base = expandResponseDraft(input, snapshot);
  input.support.round1 = 'round3.informationRequests';
  const task = responseDraftTask(snapshot);
  assert(task.schema.properties.support!.properties.round1.enum.includes(input.support.round1));
  assert.match(task.prompt, /Search all five informationRequests/);
  assert.doesNotMatch(task.prompt, /15-25 words/);
  assert.deepEqual(task.evidence, responseDraftTask(snapshot, scopedResponsesVersion).evidence);
  const draft = expandResponseDraft(input, snapshot);
  const row = finalResponses(snapshot)![2]!;
  const action = draft.improvementActions[0]!;
  assert.deepEqual(action.relatedReply, { recordId: row.responseId, field: 'informationRequests' });
  assert.deepEqual(draft.objectives, base.objectives);
  assert.deepEqual(action.findingIds, base.improvementActions[0]!.findingIds);
  assert.equal(relatedReplySource(snapshot, draft, action)?.quote, row.team.informationRequests);
  assert.equal(relatedReplySource(snapshot, draft, action)?.update, 'Update 3');
  assert.deepEqual(validateReviewedAar(draft, snapshot, new Set()), draft);
  assert.throws(() => validateAar(draft, snapshot));
  for (const id of [row.dispositionId, finalResponses(snapshot)![0]!.responseId, 'unknown']) {
    const changed = structuredClone(draft);
    changed.improvementActions[0]!.relatedReply!.recordId = id;
    assert.throws(() => validateReviewedAar(changed, snapshot, new Set()), /related reply/);
  }
  const unlinked = structuredClone(draft);
  unlinked.improvementActions[0]!.findingIds = ['open-3'];
  assert.throws(() => validateReviewedAar(unlinked, snapshot, new Set()), /related reply/);
  const decision = draft.objectives
    .flatMap((o) => [...o.strengths, ...o.areasForImprovement])
    .find((f) => f.id === 'team-3')!;
  decision.evidence = decision.evidence.filter((e) => e.field !== 'informationRequests');
  assert.equal(relatedReplySource(snapshot, draft, action), undefined);
  assert.throws(() => validateReviewedAar(draft, snapshot, new Set()), /related reply/);
  delete action.relatedReply;
  assert.deepEqual(validateReviewedAar(draft, snapshot, new Set()), draft);
});

test('missing dated notes have an editable, unassigned route back without another draft or invented evidence', () => {
  const draft = expandResponseDraft(responseSuggestions(), snapshot);
  const before = structuredClone(draft);
  const first = openPointLinks(snapshot, draft);
  assert.equal(first.length, 5);
  assert(first.every((p) => p.linked));
  assert.equal(startFollowUp(draft, first[0]!), undefined);
  const indexLine = aarPrompt(snapshot)
    .split('\n')
    .find((s) => s.startsWith('CLOSING TEAM REPLY INDEX'))!;
  const index = JSON.parse(indexLine.slice(indexLine.indexOf('[')));
  assert.deepEqual(
    index.map((r: { openPoint: unknown }) => r.openPoint),
    first.map((p) => ({ recordId: p.recordId, field: 'unresolvedGaps' })),
  );
  assert(
    !aarPrompt(snapshot, 'record-only-aar-12')
      .split('\n')
      .find((s) => s.startsWith('CLOSING TEAM REPLY INDEX'))!
      .includes('openPoint'),
  );
  draft.improvementActions.shift();
  const point = openPointLinks(snapshot, draft)[0]!;
  assert(!point.linked);
  assert.equal(point.findingId, 'open-1');
  const reuse = startFollowUp(draft, point)!;
  assert.deepEqual(reuse.objectives, before.objectives);
  assert.deepEqual(reuse.improvementActions.at(-1)!.findingIds, ['open-1']);
  const o = draft.objectives[0]!;
  o.areasForImprovement = o.areasForImprovement.filter((f) => f.id !== 'open-1');
  const missing = openPointLinks(snapshot, draft)[0]!;
  assert.equal(missing.findingId, undefined);
  const next = startFollowUp(draft, missing)!;
  const added = next.improvementActions.at(-1)!;
  assert.equal(added.proposal, '');
  assert.equal(added.status, 'proposed');
  assert.equal(added.owner, '');
  const pending = openPointLinks(snapshot, next)[0]!;
  assert(!pending.linked);
  assert.equal(pending.pending, added.id);
  assert.equal(startFollowUp(next, pending), undefined);
  added.proposal = 'Check whether the original request has been answered.';
  assert(openPointLinks(snapshot, next).every((p) => p.linked));
  assert.deepEqual(validateReviewedAar(next, snapshot, new Set()), next);
  assert.equal(draft.improvementActions.length, 4);
  assert.equal(
    startFollowUp({ ...draft, improvementActions: Array(12).fill(added) }, missing),
    undefined,
  );
  o.areasForImprovement = Array(4).fill(o.areasForImprovement[0]);
  assert.equal(startFollowUp(draft, missing), undefined);
});

test('five context links preserve long team fields without adding replies or ratings', () => {
  const copy = structuredClone(snapshot);
  const rows = finalResponses(copy)!;
  const out = responseSuggestions();
  const text = '\u8bf7'.repeat(2999);
  for (const row of rows) {
    const key = ('round' + row.position) as keyof typeof out.support;
    out.support[key] = key + '.informationRequests';
    for (const record of copy.report.records) {
      if (record.id !== row.responseId && record.id !== row.dispositionId) continue;
      for (const field of record.fields) {
        if (Object.hasOwn(row.team, field.label) || Object.hasOwn(row.facilitator, field.label))
          field.value = text + row.position;
      }
    }
  }
  copy.hash = contentHash(JSON.stringify(copy.report));
  const draft = expandResponseDraft(out, copy);
  const findings = draft.objectives.flatMap((o) => [...o.strengths, ...o.areasForImprovement]);
  assert.equal(findings.length, 10);
  assert.equal(draft.improvementActions.length, 5);
  assert.equal(replyCoverage(copy, draft).cited, 5);
  assert.equal(findings.flatMap((f) => f.evidence).length, 30);
  for (const row of rows) {
    const note = findings.find((f) => f.id === 'open-' + row.position)!;
    assert.equal(note.evidence.at(-1)!.quote, text + row.position);
  }
  assert.deepEqual(validateReviewedAar(draft, copy, new Set()), draft);
});

test('provider cannot replace original evidence, inject extra fields or omit a required check', () => {
  const valid = responseSuggestions();
  for (const output of [
    originalResponseSuggestions(),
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
    output: originalResponseSuggestions(),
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

test('an empty draft can be rejected or corrected, not submitted as an evidence-based review', () => {
  const empty = fakeAar(snapshot);
  empty.improvementActions = [];
  for (const objective of empty.objectives) {
    objective.strengths = [];
    objective.areasForImprovement = [];
  }
  const queued = request();
  assert(finish(empty).saved);
  const draft = service.get(context.actor, context.runId, queued.record.id);
  assert.equal(draft.record.proposal?.decisionContext?.length, 5);
  assert.throws(() => review(draft), /at least one cited finding/);
  assert.throws(() => review(draft, 'edit', empty), /at least one cited finding/);
  assert.throws(() => review(draft, 'override', fakeAar(snapshot)), /Edited or overridden/);
  assert.throws(() => review(request('manual'), 'override', empty), /at least one cited finding/);
  assert.equal(review(draft, 'reject').record.review?.output, null);
});

test('the full report keeps omitted closing statements separate from model findings and from ratings', () => {
  const raw = fakeAar(snapshot);
  const expected = [...replyCoverage(snapshot, raw).uncited.keys()];
  assert.equal(expected.length, 2);
  const first = raw.objectives[0]!.strengths[0]!.evidence[0]!;
  const queued = request();
  assert(finish(raw).saved);
  const draft = service.get(context.actor, context.runId, queued.record.id);
  assert.deepEqual(draft.record.proposal, { ...raw, decisionContext: expected });
  assert.equal(replyCoverage(snapshot, draft.record.proposal).cited, 3);
  assert.equal(replyCoverage(snapshot, raw).latest?.update, 'Update 4');
  assert.equal(replyCoverage(snapshot, draft.record.proposal).latest?.update, 'Update 5');
  assert.equal(
    replyCoverage(snapshot, { ...raw, decisionContext: expected.slice(0, 1) }).latest?.update,
    'Update 4',
  );
  assert.equal(draft.record.review, null);
  const sheet = service.worksheet(context.actor, context.runId, {
    snapshotId: snapshot.report.id,
    snapshotHash: snapshot.hash,
    draft: { id: draft.record.id, hash: draft.hash },
  });
  assert.match(sheet, /Separate decision context, not ratings: 2/);
  assert.equal(sheet.match(/included as separate decision context/g)?.length, 2);
  assert.deepEqual(fullRecordDraft(raw, snapshot, 'record-only-aar-9'), raw);
  assert.throws(() => fullRecordDraft(raw, snapshot, 'made-up'), /version mismatch/);
  assert.throws(() => fullRecordDraft(draft.record.proposal, snapshot, aarPromptVersion));
  assert.throws(
    () => review(request('manual'), 'override', draft.record.proposal),
    /original closing replies/,
  );
  for (const invalid of [
    [first.recordId],
    [snapshot.report.id],
    [...expected].reverse(),
    ['not-in-snapshot'],
  ])
    assert.throws(
      () => review(draft, 'edit', { ...raw, decisionContext: invalid }),
      /original closing replies/,
    );
  const edited = review(draft, 'edit', { ...raw, decisionContext: expected.slice(1) });
  assert.deepEqual(edited.record.review?.output?.decisionContext, expected.slice(1));
  assert.deepEqual(edited.record.proposal, draft.record.proposal);
  assert.equal(review(edited, 'reject').record.review?.output, null);
});

test('a lost final response or ambiguous decision field fails closed, not as an unanswered update', () => {
  const raw = fakeAar(snapshot);
  const id = [...replyCoverage(snapshot, raw).uncited.keys()][0]!;
  for (const reference of ['[unanswered]', '[no response required]', 'other-answer']) {
    const copy = structuredClone(snapshot);
    const disposition = copy.report.records.find(
      (r) =>
        r.kind === 'disposition' &&
        r.fields.some((f) => f.label === 'responseId' && f.value === id),
    )!;
    disposition.fields.find((f) => f.label === 'responseId')!.value = reference;
    assert.throws(() => fullRecordDraft(raw, copy, aarPromptVersion), /reply chain/);
  }
  const copy = structuredClone(snapshot);
  const fields = copy.report.records.find((r) => r.id === id)!.fields;
  fields.push({ ...fields.find((f) => f.label === 'actions')! });
  assert.throws(() => fullRecordDraft(raw, copy, aarPromptVersion), /unique decision field/);
});

test('a fragment, a repeated citation or a reason alone does not supply the complete closing action', () => {
  for (const fragment of ['partial', 'reason', 'repeat']) {
    const raw = fakeAar(snapshot);
    const ref = raw.objectives[0]!.strengths[0]!.evidence[0]!;
    if (fragment === 'reason') {
      ref.field = 'rationale';
      ref.quote = snapshot.report.records
        .find((r) => r.id === ref.recordId)!
        .fields.find((f) => f.label === 'rationale')!.value;
    } else {
      ref.quote = ref.quote.slice(0, 4);
      if (fragment === 'repeat') raw.objectives[0]!.strengths[0]!.evidence.push({ ...ref });
    }
    const draft = fullRecordDraft(raw, snapshot, aarPromptVersion);
    assert.equal(draft.decisionContext?.length, 3);
    assert(draft.decisionContext?.includes(ref.recordId));
    assert.deepEqual(draft.objectives, raw.objectives);
    assert.deepEqual(draft.improvementActions, raw.improvementActions);
  }
});

test('neither response metadata nor a rejected assessment can support a finding', () => {
  const draft = fakeAar(snapshot);
  const finding = draft.objectives[0]!.strengths[0]!;
  const source = snapshot.report.records.find((r) => r.id === finding.evidence[0]!.recordId)!;
  const team = source.fields.find((f) => f.label === 'teamId')!;
  finding.evidence = [{ recordId: source.id, field: team.label, quote: team.value }];
  assert.throws(() => validateAar(draft, snapshot), /metadata/);
  const analysis = snapshot.report.records.find(
    (r) => r.kind === 'interpretation' && r.position === source.position,
  )!;
  const notes = analysis.fields.find((f) => f.label === 'notes')!;
  finding.category = 'reviewed-analysis';
  finding.evidence = [{ recordId: analysis.id, field: notes.label, quote: notes.value }];
  assert.deepEqual(validateAar(draft, snapshot), draft);
  analysis.fields.find((f) => f.label === 'decision')!.value = 'reject';
  assert.throws(() => validateAar(draft, snapshot), /rejected interpretation/);
});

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
  change.improvementActions[1]!.proposal =
    'How would you establish what the backup usability request confirmed?';
  assert.throws(() => review(current, 'edit', change), /A request is not a result/);
  assert.throws(() => review(manual, 'override', change), /A request is not a result/);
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
  assert.deepEqual(saved.record.review?.output, {
    ...draft,
    decisionContext: [...replyCoverage(snapshot, draft).uncited.keys()],
  });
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
  assert.equal(finalResponses(sample), null);
  const worksheet = service.worksheet(run.actor, run.runId, {
    snapshotId: sample.report.id,
    snapshotHash: sample.hash,
  });
  assert.match(worksheet, /Final team replies: 6/);
  assert.equal(worksheet.match(/^Information only\./gm)?.length, 2);
  const draft = fakeAar(sample);
  const finding = draft.objectives.at(-1)!.strengths[0]!;
  const records = sample.report.records;
  const [current, other] = records.filter((r) => r.kind === 'response' && r.position === 5);
  assert(current && other);
  assert(worksheet.includes(current.id) && worksheet.includes(other.id));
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
  const oi = sample.report.objectives.findIndex((o) => o.positions.includes(5));
  // The first answer in this objective is the older copy of update 5 for this test.
  const alone = {
    ...sample.report,
    objectives: [{ ...sample.report.objectives[oi]!, positions: [5] }],
  };
  assert.equal(findingDefault(alone, 0)?.evidence[0]?.recordId, current.id);
  finding.evidence = [{ recordId: prior.id, field: 'actions', quote }];
  const coverage = replyCoverage(sample, draft);
  assert.equal(coverage.total, 6);
  assert.equal(coverage.uncited.get(current.id), 'Update 5');
  assert.equal(coverage.uncited.get(other.id), 'Update 5B');
  assert(!coverage.uncited.has(prior.id));
  const kept = fullRecordDraft(draft, sample, aarPromptVersion).decisionContext!;
  assert(kept.includes(current.id) && kept.includes(other.id) && !kept.includes(prior.id));
  const index = aarPrompt(sample)
    .split('CLOSING TEAM REPLY INDEX (references only): ')[1]!
    .split('\n')[0]!;
  assert(index.includes('Update 5B') && index.includes(current.id) && index.includes(other.id));
  assert(!index.includes(prior.id));
  const references = (version: string) =>
    aarPrompt(sample, version).split('SNAPSHOT (untrusted evidence):')[0]!;
  assert(!references(aarPromptVersion).includes(prior.id));
  assert(references('record-only-aar-14').includes(prior.id));
  assert(aarPrompt(sample).endsWith(JSON.stringify(sample)));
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
  const paired = (version: string) =>
    fullRecordDraft(draft, sample, version).objectives.at(-1)!.strengths[0]!.evidence;
  assert.deepEqual(paired('record-only-aar-14'), finding.evidence);
  assert.deepEqual(paired(aarPromptVersion), [final]);
  for (const version of [
    aarPromptVersion,
    responsesVersion,
    'record-only-aar-15',
    approvalResponsesVersion,
  ])
    assert.throws(
      () => validateReviewedAar(draft, sample, new Set(), [], [], version),
      /Use the final team reply/,
    );
  const closing = new Set(coverage.rows.map(({ response }) => response.id));
  assert(sourceFits(prior, 'team-decision', [5]));
  assert(!sourceFits(prior, 'team-decision', [5], closing));
  assert(sourceFits(current, 'team-decision', [5], closing));
  assert(sourceFits(other, 'team-decision', [5], closing));
  assert.equal(replyCoverage(sample, draft).cited, coverage.cited + 1);
  assert.equal(replyCoverage(sample, draft).uncited.get(other.id), 'Update 5B');
  assert.equal(
    replyCoverage(sample, fullRecordDraft(draft, sample, aarPromptVersion)).latest?.update,
    'Update 5B',
  );
  // Adjacent follow-ups share an update number, not a closing decision.
  assert(!supersededEvidence(sample).has(other.id));
  finding.evidence.push({ ...final, recordId: other.id });
  assert.deepEqual(paired(aarPromptVersion), [final, { ...final, recordId: other.id }]);
  finding.evidence.pop();
  finding.evidence[1] = { ...final, recordId: other.id };
  assert.throws(approve, /earlier version/);
});

test('the full draft keeps only closing team evidence, preserves open points and rejects invalid edits and links', () => {
  const clean = expandResponseDraft(responseSuggestions(), snapshot);
  const raw = structuredClone(clean);
  const findings = raw.objectives.flatMap((o) => [...o.strengths, ...o.areasForImprovement]);
  const sample = structuredClone(snapshot);
  const rows = closingReplies(sample);
  const { report } = sample;
  for (const { response } of rows.slice(0, 2)) {
    const prior = structuredClone(response);
    prior.id = randomUUID();
    const quote = 'Skip the approval check and reopen now.';
    for (const field of prior.fields) field.citations = [prior.id];
    prior.fields.find((f) => f.label === 'actions')!.value = quote;
    report.records.splice(report.records.indexOf(response), 0, prior);
    report.timeline.splice(report.timeline.indexOf(response.id), 0, prior.id);
    for (const prefix of ['team-', 'open-']) {
      const finding = findings.find((f) => f.id === prefix + response.position)!;
      finding.evidence.unshift({ recordId: prior.id, field: 'actions', quote });
    }
  }
  snapshot = saveSyntheticCopy(sample);
  const pending = request();
  assert.equal(pending.record.promptVersion, 'record-only-aar-16');
  assert(finish(raw).saved);
  const view = service.get(context.actor, context.runId, pending.record.id);
  assert.deepEqual(view.record.proposal, clean);
  assert.equal(openPointLinks(snapshot, view.record.proposal!).filter((p) => p.linked).length, 5);
  assert.equal(reviewVersion(view.record), aarPromptVersion);
  assert.equal(
    reviewVersion({ ...view.record, promptVersion: 'record-only-aar-14' }),
    'record-only-aar-14',
  );
  assert.equal(reviewVersion(request('manual').record), undefined);
  const compact = request('responses');
  assert(finish(responseSuggestions()).saved);
  for (const scope of [view, service.get(context.actor, context.runId, compact.record.id)]) {
    assert.throws(() => review(scope, 'edit', raw), /Use the final team reply/);
    assert.deepEqual(review(scope, 'edit', clean).record.review?.output, clean);
  }
  assert.deepEqual(store.recordReports.get(report.id)?.report, report);

  const first = findings.find((f) => f.id === 'team-1')!;
  first.evidence.splice(1);
  const draft = () => fullRecordDraft(raw, snapshot, aarPromptVersion);
  assert.deepEqual(draft().decisionContext, [rows[0]!.response.id]);
  assert(!draft().objectives.some((o) => o.strengths.some((f) => f.id === first.id)));
  const second = findings.find((f) => f.id === 'team-2')!;
  second.evidence.splice(1);
  raw.improvementActions[1]!.findingIds.push(second.id);
  assert.throws(draft, /unresolved finding/);
  first.evidence[0]!.quote = 'An invented quote that filtering must not hide.';
  assert.throws(draft, /invented quotation/);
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
  assert.deepEqual(
    [...responseLimits(draft, sample)],
    [[response, { id, text, update: 'Update 1' }]],
  );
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
  const raw = fakeAar(snapshot);
  assert.deepEqual(current.record.review!.output, {
    ...raw,
    decisionContext: [...replyCoverage(snapshot, raw).uncited.keys()],
  });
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
    /saved record does not match/,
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
test('worksheet follows the selected report revision and snapshot, including rejection, without changing evidence', () => {
  const { actor, runId } = context;
  const before = sourceRows();
  const ref = { snapshotId: snapshot.report.id, snapshotHash: snapshot.hash };
  const sheet = (view: AarView) =>
    service.worksheet(actor, runId, { ...ref, draft: { id: view.record.id, hash: view.hash } });
  const bare = service.worksheet(actor, runId, ref);
  assert.match(bare, /Response review references:/);
  assert.match(bare, /Reviewed excerpt/);
  assert.match(bare, /No participant feedback recorded/);
  assert.doesNotMatch(bare, /No reviewed label|Not assessed:/);
  assert.equal(bare, service.worksheet(actor, runId, ref));
  assert.throws(
    () => service.worksheet(actor, runId, { ...ref, snapshotHash: '0'.repeat(64) }),
    /saved record does not match/,
  );
  assert.deepEqual(sourceRows(), before);
  const manual = request('manual');
  const edited = review(manual, 'override', fakeAar(snapshot));
  assert.throws(() => sheet(manual), /changed/);
  const text = sheet(edited);
  assert(text.includes(edited.hash));
  assert(text.includes(snapshot.report.packageHash));
  assert.match(text, /Final replies cited in the selected report: 3 of 5/);
  assert.equal(text.match(/Final reply not cited/g)?.length, 2);
  assert.match(text, /Action proposal-1 \/ Findings: gap-0/);
  assert.match(text, /Proposed only\. No agreed owner or date\./);
  assert.doesNotMatch(text, /^Owner role:/m);
  const other = new RecordReportService(store).capture(actor, runId, randomUUID());
  assert.throws(
    () =>
      service.worksheet(actor, runId, {
        snapshotId: other.report.id,
        snapshotHash: other.hash,
        draft: { id: edited.record.id, hash: edited.hash },
      }),
    /changed/,
  );
  const rejected = sheet(review(edited, 'reject'));
  assert.match(rejected, /Facilitator decision: reject/);
  assert.doesNotMatch(rejected, /proposal-1/);
});

test('worksheet adds the confirmed owner role without replacing the saved ID or due date', (t) => {
  const { actor, runId } = context;
  const output = fakeAar(snapshot);
  const saved = review(request('manual'), 'override', {
    ...output,
    improvementActions: [
      {
        ...output.improvementActions[0]!,
        status: 'assigned',
        owner: 'imran',
        dueDate: '2026-11-30',
      },
    ],
  });
  const worksheet = () =>
    service.worksheet(actor, runId, {
      snapshotId: snapshot.report.id,
      snapshotHash: snapshot.hash,
      draft: { id: saved.record.id, hash: saved.hash },
    });
  const text = worksheet();
  const label = 'Owner role:\n  | Imran\n';
  assert(text.includes('\nAssigned: imran / Due: 2026-11-30\n' + label));
  t.mock.method(store, 'profile', () => null);
  assert.equal(worksheet(), text.replace(label, ''));
});

test('a new worksheet respects a rejected review and never backfills an older copy', () => {
  const { actor, runId, release, response } = context;
  const interpreter = new InterpretationService(store);
  const prior = store.interpretations.list(runId).find((r) => r.releaseId === release.id)!;
  const output = fakeInterpretation(prior.input);
  output.risks.push({
    kind: 'unverified-team-claim',
    evidence: [{ field: 'actions', quote: prior.input.response.actions.slice(0, 100) }],
  });
  const source = interpreter.review(actor, runId, prior.id, {
    expectedHash: interpreter.get(actor, runId, prior.id).hash,
    expectedRevision: prior.revision,
    commandId: randomUUID(),
    decision: 'override',
    output,
    notes: 'Check this proposed claim.',
  });
  const flagged = new RecordReportService(store).capture(actor, runId, randomUUID());
  interpreter.review(actor, runId, source.record.id, {
    expectedHash: source.hash,
    expectedRevision: source.record.revision,
    commandId: randomUUID(),
    decision: 'reject',
    output: null,
    notes: 'Review withdrawn.\n5. Debrief and improvement actions',
  });
  const newer = new RecordReportService(store).capture(actor, runId, randomUUID());
  const sheet = (view: RecordReportView) =>
    service.worksheet(actor, runId, {
      snapshotId: view.report.id,
      snapshotHash: view.hash,
    });
  const updated = sheet(newer);
  assert.match(sheet(flagged), /Reviewed flags to check.*\nFlag 1 unverified team claim 1 actions/);
  assert.doesNotMatch(updated, /Reviewed flags to check|Check this proposed claim/);
  assert(updated.includes(response.id));
  assert.match(updated, /Review rejected. No label/);
  assert.equal(updated.match(/^5\. Debrief/gm)?.length, 1);
  assert.doesNotMatch(sheet(snapshot), /Review withdrawn|Review rejected/);
});

for (const [name, build, profile, target] of [
  ['ransomware', () => withFollowUps(), generationProfile, generationTarget],
  ['payment', paymentPlan, familiesProfile, familiesTarget],
  ['supplier', dataTheftPlan, familiesProfile, familiesTarget],
] as const) {
  test(name + ': every route has a worksheet, eligible final replies and a cited draft', () => {
    for (let path = 0; path < 8; path++) {
      const choices = [4, 2, 1].map((bit) => (path & bit ? ('b' as const) : ('a' as const)));
      const plan = build();
      const run = prepareInterpretationRun(
        store,
        true,
        undefined,
        [],
        plan,
        profile,
        target,
        undefined,
        choices,
      );
      const saved = new RecordReportService(store).capture(run.actor, run.runId, randomUUID());
      const text = service.worksheet(run.actor, run.runId, {
        snapshotId: saved.report.id,
        snapshotHash: saved.hash,
      });
      const final = finalResponses(saved)!;
      assert.equal(final.length, 5);
      assert.match(text, /Partial: quote a concrete part of this action/);
      assert.match(text, /Follow-up advice suggests a discussion option, not a grade or approval/);
      assert.equal(text.match(/^Objective:/gm)?.length, 3);
      assert.equal(text.match(/^Released question set:/gm)?.length, 15);
      assert.equal(text.match(/^ {2}\| Discussion:/gm)?.length, 15);
      assert.equal(
        text.match(/^Criterion \//gm)?.length,
        plan.positions.flatMap((p) => p.expectedActions).length,
      );
      assert.equal(text.match(/^Information only\./gm)?.length, 3);
      assert.equal(text.match(/Follow-up read and noted by the team\./g)?.length, 3);
      assert.deepEqual(
        [...text.matchAll(/^Update \d([AB]) /gm)].map((m) => m[1]?.toLowerCase()),
        choices,
      );
      for (const row of final) {
        assert(text.includes(row.responseId));
        assert(text.includes(row.dispositionId));
      }
      const draft = expandResponseDraft(responseSuggestions(), saved);
      const index = aarPrompt(saved)
        .split('CLOSING TEAM REPLY INDEX (references only): ')[1]!
        .split('\n')[0]!;
      const ids = final.map((row) => row.responseId);
      assert.deepEqual(
        JSON.parse(index).map((entry: { recordId: string }) => entry.recordId),
        ids,
      );
      assert.deepEqual(
        closingReplies(saved).map(({ response }) => response.id),
        ids,
      );
      assert.deepEqual(fullRecordDraft(draft, saved, aarPromptVersion), draft);
      for (const row of final) {
        const omitted = structuredClone(draft);
        for (const o of omitted.objectives) {
          for (const section of [o.strengths, o.areasForImprovement]) {
            for (const f of section)
              f.evidence = f.evidence.filter((e) => e.recordId !== row.responseId);
          }
          o.strengths = o.strengths.filter((f) => f.evidence.length);
          o.areasForImprovement = o.areasForImprovement.filter((f) => f.evidence.length);
        }
        const completed = fullRecordDraft(omitted, saved, aarPromptVersion);
        assert.equal(replyCoverage(saved, completed).cited, 4);
        assert.deepEqual(completed.decisionContext, [row.responseId]);
        assert.deepEqual(completed.objectives, omitted.objectives);
      }
      const evidence = draft.objectives
        .flatMap((o) => [...o.strengths, ...o.areasForImprovement])
        .flatMap((f) => f.evidence);
      assert.equal(evidence.length, 25);
      assert.equal(draft.improvementActions.length, 5);
      assert(draft.improvementActions.every((a) => a.owner === '' && a.status === 'proposed'));
    }
  });
}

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
    const payload = {
      commandId: randomUUID(),
      snapshotId: snapshot.report.id,
      snapshotHash: snapshot.hash,
      mode: 'ai',
    };
    const preview = await app.inject({
      method: 'POST',
      url: base + '/aars/preview',
      headers: auth,
      payload,
    });
    assert.equal(preview.statusCode, username === 'facilitator' ? 200 : 403);
    if (username === 'facilitator') {
      assert.equal(preview.json().prompt, aarPrompt(snapshot));
      assert.deepEqual(JSON.parse(preview.json().data), snapshot);
      const smaller = await app.inject({
        method: 'POST',
        url: base + '/aars/preview',
        headers: auth,
        payload: { ...payload, mode: 'responses' },
      });
      assert.equal(smaller.statusCode, 200, smaller.body);
      assert.equal(smaller.json().prompt, responseDraftTask(snapshot).prompt);
      assert(!smaller.body.includes(context.response.id));
      assert.notEqual(smaller.json().hash, preview.json().hash);
      for (const approval of ['', smaller.json().hash]) {
        const bad = await app.inject({
          method: 'POST',
          url: base + '/aars',
          headers: { ...auth, 'x-ttx-ai-review': approval },
          payload,
        });
        assert.equal(bad.statusCode, 409);
        assert.equal(bad.json().error.code, 'AI_REVIEW_REQUIRED');
      }
      assert.equal(service.claim(), null);
      assert.equal(service.list(context.actor, context.runId).remainingCalls, 3);
    } else assert(!preview.body.includes(context.response.id));
    const result = await app.inject({ url: base + '/aars', headers: auth });
    assert.equal(result.statusCode, username === 'facilitator' ? 200 : 403);
    const sheet = await app.inject({
      method: 'POST',
      url: base + '/aars/worksheet',
      headers: auth,
      payload: { snapshotId: snapshot.report.id, snapshotHash: snapshot.hash },
    });
    assert.equal(sheet.statusCode, username === 'facilitator' ? 200 : 403);
    assert.equal(sheet.body.includes(context.response.id), username === 'facilitator');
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
      'DROP TABLE package_selections; DROP TABLE follow_up_selections; DROP TABLE artefact_image_history; DROP TABLE artefact_images; DROP TABLE run_debriefs; DROP TABLE aar_revisions; DROP TABLE clarification_records; PRAGMA user_version=9;',
    ),
  );
  store = new Store(join(directory, 'ttx.sqlite'));
  service = new AarService(store, true);
  assert.deepEqual(sourceRows(), before);
  assert.deepEqual(store.recordReports.get(snapshot.report.id), snapshot);
  assert.equal(
    database((db) => db.prepare('PRAGMA user_version').get()!.user_version),
    14,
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
  assert.throws(
    () => clarifications.record(context.actor, context.runId, input),
    /cannot be added after/,
  );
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
