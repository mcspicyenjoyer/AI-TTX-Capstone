// A closed, single-run research copy only. Use the read adapters, never Store startup/migrations.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { argv } from 'node:process';
import { openIntegratedArchive } from './classhub-archive.mjs';
import { aarReviewChecks } from '../src/contracts/aar-review-checks.js';
import { generationProviderSchema } from '../src/contracts/generation.js';
import { claimChecks } from '../src/contracts/reconciliation.js';
import { validateAar, validateReviewedAar } from '../src/server/aar-content.js';
import { codexOutputSchema } from '../src/server/codex-extraction.js';
import { readStored } from '../src/server/validation.js';
import { AarStore } from '../src/server/aar-store.js';
import { ExerciseService } from '../src/server/exercise-service.js';
import { ExerciseStore } from '../src/server/exercise-store.js';
import {
  compileGeneratedPackage,
  packageCoverageProblems,
  validateGeneratedPlan,
} from '../src/server/generation-content.js';
import { GenerationStore } from '../src/server/generation-store.js';
import { contentHash, fingerprint } from '../src/server/integrity.js';
import {
  interpretProviderOutput,
  validateInterpretation,
} from '../src/server/interpretation-content.js';
import { interpretationSource } from '../src/server/interpretation-source.js';
import { InterpretationStore } from '../src/server/interpretation-store.js';
import { OutcomeStore } from '../src/server/outcome-store.js';
import { RecordReportStore } from '../src/server/record-report-store.js';

const db = openIntegratedArchive(argv[2]);
function one(items) {
  assert(items.length === 1);
  return items[0];
}

function checkIntake() {
  const revisions = db
    .prepare('SELECT payload, content_hash FROM intake_revisions ORDER BY revision')
    .all()
    .map((row) => {
      assert.equal(contentHash(row.payload), row.content_hash);
      return JSON.parse(row.payload);
    });
  const proposed = revisions[3],
    confirmed = revisions.at(-1);
  assert(proposed.claims.every((c) => c.review === 'pending'));
  const accepted = confirmed.claims.filter((c) => c.review === 'accepted');
  let retained = 0,
    edited = 0,
    added = 0;
  for (const claim of accepted) {
    const candidate = proposed.claims.find((c) => c.id === claim.id);
    if (!candidate) added++;
    else if (fingerprint({ ...candidate, review: 'accepted' }) === fingerprint(claim)) retained++;
    else edited++;
  }
  assert.equal(claimChecks(confirmed).length, 0);
  return {
    candidates: proposed.claims.length,
    checks: claimChecks(proposed).length,
    retained,
    edited,
    added,
    excluded: confirmed.claims.length - accepted.length,
    unknown: accepted.filter((c) => c.status === 'unknown').length,
  };
}

function checkGeneration(drafts, draft, profile) {
  const failed = one(drafts.filter((d) => d.status === 'failed'));
  const raw = readFileSync(join(argv[2], 'generation-' + failed.id + '.json'), 'utf8');
  assert.equal(
    contentHash(raw),
    '24f452e152a9c7771b53758bcea7e31d65768ba4655de4fcaf674c26e759851b',
  );
  const { output, saved } = JSON.parse(raw);
  assert(!saved && !failed.plan);
  const schema = codexOutputSchema(generationProviderSchema(failed.familyId));
  assert.throws(() => readStored(schema, output));
  assert.throws(
    () => validateGeneratedPlan(output, profile, failed.target, true),
    /only the selected family's facilitator notes/,
  );
  const notes = output.positions[1].facilitatorNotes;
  output.positions[1].facilitatorNotes = notes.filter((n) => n !== 'attacker-claims-unverified');
  readStored(schema, output);
  validateGeneratedPlan(output, profile, failed.target, true);
  const proposal = db
    .prepare(
      "SELECT payload,content_hash FROM package_draft_history WHERE revision=3 AND json_extract(payload,'$.id')=?",
    )
    .get(draft.id);
  assert.equal(contentHash(proposal.payload), proposal.content_hash);
  assert(fingerprint(JSON.parse(proposal.payload).plan) === fingerprint(output));
  for (const position of output.positions.slice(0, 2))
    position.facilitatorNotes = position.facilitatorNotes.filter((n) => n !== 'no-agent-alert');
  assert(fingerprint(output) === fingerprint(draft.plan));
  assert.deepEqual(packageCoverageProblems(output), []);
  assert([...draft.reviews, ...draft.followUpReviews].every((r) => r === 'accepted'));
}

try {
  const exercises = new ExerciseStore(db),
    outcomes = new OutcomeStore(db),
    generation = new GenerationStore(db);
  const store = { exercises, outcomes, generation };
  const service = new ExerciseService(store);
  const draft = one(generation.list().filter((d) => d.status === 'frozen'));
  const { ownerId, runId } = draft;
  const actor = { id: ownerId, role: 'facilitator' };
  const {
    run,
    hash,
    members,
    assignmentHash,
    definition: pkg,
  } = service.context(actor, 'technical', runId, true);
  assert(run.state === 'completed' && hash === draft.frozenPackageHash && pkg.synthetic);
  const row = db
    .prepare('SELECT payload FROM profile_revisions WHERE content_hash=?')
    .get(pkg.profileHash);
  assert(contentHash(row.payload) === draft.target.profileHash);
  const intake = checkIntake();
  checkGeneration(generation.list(), draft, JSON.parse(row.payload));
  assert(
    contentHash(JSON.stringify(compileGeneratedPackage(draft, JSON.parse(row.payload)))) === hash,
  );
  assert(
    pkg.injects.length === 11 &&
      pkg.injects.every((c) => c.roleBodies.length === 3 && !c.images?.length),
  );
  const players = members.filter((m) => m.kind === 'participant');
  const releases = exercises.releases(runId),
    choices = exercises.followUpSelections(runId);
  const complete = outcomes.completion(runId);
  const reports = new RecordReportStore(db);
  const snapshot = reports.get(one(reports.list(runId, ownerId)).id);
  const { records } = snapshot.report;
  const field = (id, key) =>
    one(one(records.filter((r) => r.id === id)).fields.filter((f) => f.label === key)).value;
  const count = (kind) => records.filter((r) => r.kind === kind).length;
  assert(
    snapshot.report.packageHash === hash &&
      field(complete.id, 'closureIds') === complete.closureIds.join(', '),
  );
  assert(
    count('completion') === 1 &&
      count('disposition') === releases.flatMap((r) => outcomes.dispositions(r.id)).length,
  );
  assert(
    players.length === 3 &&
      releases.length === 8 &&
      choices.length === 3 &&
      complete.closureIds.length === 8,
  );
  assert(count('release') === 8 && count('closure') === 8 && count('follow-up-selection') === 3);
  const jobs = new InterpretationStore(db).list(runId);
  const branches = [];
  const currentAnswers = new Set();
  let answers = 0,
    deliveries = 0;
  for (const [i, r] of releases.entries()) {
    const card = one(pkg.injects.filter((c) => c.id === r.injectId));
    assert(
      card.position === [1, 2, 2, 3, 3, 4, 5, 5][i] && !!card.followUpOf === [2, 4, 7].includes(i),
    );
    assert(field(r.id, 'injectId') === card.id && !r.unassessedActions?.length);
    const approval = exercises.approval(r.approvalId);
    assert(
      approval.actorId === ownerId && approval.runId === runId && approval.packageHash === hash,
    );
    assert(
      approval.assignmentHash === assignmentHash && approval.contentHash === fingerprint(card),
    );
    assert(approval.approvedAt <= r.releasedAt && field(r.id, 'approvalId') === approval.id);
    assert(
      approval.injectId === card.id &&
        approval.injectRevisionId === card.revisionId &&
        r.injectRevisionId === card.revisionId,
    );
    assert(
      r.deliveries.length === 3 &&
        approval.recipientIds.length === 3 &&
        r.recipientIds.length === 3,
    );
    for (const { actorId, roleId } of players) {
      const sent = one(r.deliveries.filter((d) => d.actorId === actorId));
      assert(
        approval.recipientIds.includes(actorId) &&
          r.recipientIds.includes(actorId) &&
          !sent.images?.length,
      );
      assert(sent.body === one(card.roleBodies.filter((b) => b.roleId === roleId)).body);
      assert(sent.body === field(r.id, 'delivery.' + actorId));
      deliveries++;
    }
    const close = outcomes.closure(r.id);
    const review = one(outcomes.dispositions(r.id).filter((d) => d.id === close.dispositionId));
    assert(r.releasedAt <= review.recordedAt && review.recordedAt <= close.recordedAt);
    assert(
      complete.closureIds.includes(close.id) && field(close.id, 'dispositionId') === review.id,
    );
    for (const k of ['observations', 'unresolvedGaps']) assert(field(review.id, k) === review[k]);
    const responses = outcomes.responses(r.id);
    if (!card.followUpOf) {
      assert(responses.length && review.responseId === responses.at(-1).id);
      currentAnswers.add(review.responseId);
      for (const response of responses) {
        for (const k of ['actions', 'rationale', 'informationRequests'])
          assert(field(response.id, k) === response[k]);
        answers++;
      }
      continue;
    }
    assert(
      !responses.length &&
        review.responseId === null &&
        card.followUpOf.response === 'information-only',
    );
    const parent = releases[i - 1];
    const choice = one(choices.filter((s) => s.parentReleaseId === parent.id));
    assert(
      choice.actorId === ownerId &&
        choice.parentInjectId === parent.injectId &&
        field(choice.id, 'rationale') === choice.rationale,
    );
    assert(
      choice.packageHash === hash &&
        choice.injectId === card.id &&
        choice.selectedAt <= approval.approvedAt,
    );
    assert(
      card.followUpOf.injectId === parent.injectId &&
        field(choice.id, 'chosenInjectId') === card.id,
    );
    const source = interpretationSource(store, service, actor, runId, parent.id);
    const option = (id) =>
      id ? one(source.input.followUps.filter((f) => f.id === id)).option : 'abstain';
    const latest = jobs
      .filter((j) => j.releaseId === parent.id && j.review?.recordedAt <= choice.selectedAt)
      .sort((a, b) => a.review.recordedAt.localeCompare(b.review.recordedAt))
      .at(-1);
    const assessments = jobs
      .filter((j) => j.releaseId === parent.id)
      .map((j) => {
        assert(
          j.ownerId === ownerId &&
            j.purpose === 'run' &&
            j.promptVersion === 'response-interpretation-5',
        );
        const answer = one(outcomes.responses(parent.id).filter((a) => a.id === j.responseId));
        const { actions, rationale, informationRequests } = answer;
        const input = { ...source.input, response: { actions, rationale, informationRequests } };
        assert(j.packageHash === hash && fingerprint(input) === j.inputHash);
        assert(
          j.sourceHash ===
            fingerprint({
              release: parent,
              response: answer,
              input,
              packageHash: hash,
              assignmentHash,
            }),
        );
        if (j.proposal) {
          const { actions, risks, summary } = j.proposal;
          const result = interpretProviderOutput(
            { actions, risks, summary, branchChecks: j.branchChecks },
            input,
            j.promptVersion,
          );
          assert(fingerprint(result.proposal) === fingerprint(j.proposal));
        }
        if (j.review?.output) validateInterpretation(j.review.output, input);
        const current = answer.id === source.response.id;
        assert(
          records.some((r) => r.id === j.id && r.kind === 'interpretation') ===
            (current && !!j.review),
        );
        return {
          current,
          advice: j.proposal ? option(j.proposal.recommendedFollowUpId) : j.status,
          review: j.review?.decision ?? 'unreviewed',
        };
      });
    const ref = choice.recommendation;
    assert(!!ref === (!!latest?.review.output && latest.sourceHash === source.sourceHash));
    if (ref) {
      const j = one(
        jobs.filter(
          (j) => j.id === ref.interpretationId && j.revision === ref.interpretationRevision,
        ),
      );
      assert(j === latest && j.review.output.recommendedFollowUpId === ref.recommendedInjectId);
    }
    branches.push({
      assessments,
      reviewed: ref ? option(ref.recommendedInjectId) : 'unaided',
      selected: option(choice.injectId),
    });
  }
  assert(
    count('response') === answers &&
      answers === 6 &&
      currentAnswers.size === 5 &&
      branches.length === 3,
  );
  assert(jobs.length === 3 && branches.flatMap((b) => b.assessments).length === jobs.length);
  assert.equal(count('interpretation'), 2);
  assert.equal(
    field(one(records.filter((r) => r.kind === 'boundary')).id, 'excludedStaleInterpretations'),
    '1',
  );
  const aar = new AarStore(db).list().map((r) => {
    assert(!r.review && r.snapshotHash === snapshot.hash && r.snapshotId === snapshot.report.id);
    assert(r.runId === runId && r.ownerId === ownerId && r.promptVersion === 'record-only-aar-8');
    if (r.status !== 'ready') return { status: r.status };
    const output = validateAar(r.proposal, snapshot);
    assert(output.improvementActions.every((a) => a.status === 'proposed' && !a.owner));
    const findings = output.objectives.flatMap((o) => [...o.strengths, ...o.areasForImprovement]);
    const citations = findings.flatMap((f) => f.evidence);
    for (const citation of citations) {
      const record = one(records.filter((rec) => rec.id === citation.recordId));
      if (record.kind === 'response') assert(currentAnswers.has(record.id));
    }
    const issues = aarReviewChecks(output, snapshot).map((i) => i.kind);
    validateReviewedAar(output, snapshot, new Set());
    return {
      status: r.status,
      findings: findings.length,
      citations: citations.length,
      actions: output.improvementActions.length,
      issues,
    };
  });
  assert.equal(one(aar).status, 'ready');
  log(
    JSON.stringify(
      {
        intake,
        packageHash: hash,
        snapshotHash: snapshot.hash,
        releases: releases.length,
        deliveries,
        current: currentAnswers.size,
        superseded: answers - currentAnswers.size,
        acknowledgements: branches.length,
        branches,
        aar,
      },
      null,
      2,
    ),
  );
} finally {
  db.close();
}
