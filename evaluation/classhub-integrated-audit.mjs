/* global structuredClone */
// The closed archive is read-only. Manual route checks use fresh in-memory stores.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { argv } from 'node:process';
import { openIntegratedArchive, openCorrectedArchive } from './classhub-archive.mjs';
import { checkRoutes } from './classhub-routes.mjs';
import { opportunityGaps, reviewedPlan, reviewedReceipt } from './classhub-ten.mjs';
import { aarReviewChecks, replyCoverage } from '../src/contracts/aar-review-checks.js';
import { generationProviderSchema } from '../src/contracts/generation.js';
import { claimChecks, reconnectionChecks } from '../src/contracts/reconciliation.js';
import { validateAar, validateReviewedAar } from '../src/server/aar-content.js';
import { codexOutputSchema } from '../src/server/codex-extraction.js';
import { readStored } from '../src/server/validation.js';
import { AarStore } from '../src/server/aar-store.js';
import { AarService } from '../src/server/aar-service.js';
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

const corrected = argv[3] === '--corrected';
const db = corrected ? openCorrectedArchive(argv[2]) : openIntegratedArchive(argv[2]);
function one(items) {
  assert(items.length === 1);
  return items[0];
}

// Separate a role identified at extraction from one retained for the exercise.
function checkTeamScope(revisions, profile, pkg) {
  const proposed = revisions[3];
  const role = one(
    proposed.entities.filter(
      (e) => e.kind === 'role' && e.name.includes('Data Protection Officer'),
    ),
  );
  const duty = one(
    proposed.claims.filter((c) => c.subjectId === role.id && c.predicate === 'authority'),
  );
  assert(role.evidence.some((e) => e.locator.startsWith('page 4;')));
  assert(duty.evidence.some((e) => e.locator.startsWith('page 7;')));
  const review = revisions
    .slice(3)
    .map(({ entities, claims }) => [
      one(entities.filter((e) => e.id === role.id)).review,
      one(claims.filter((c) => c.id === duty.id && c.subjectId === role.id)).review,
    ]);
  assert.deepEqual(review, [
    ['pending', 'pending'],
    ['rejected', 'rejected'],
    ['rejected', 'rejected'],
  ]);
  assert(!profile.environment.entities.some((e) => e.id === role.id));
  assert(!profile.environment.claims.some((c) => c.id === duty.id || c.subjectId === role.id));
  assert.doesNotMatch(JSON.stringify(pkg), /Data Protection Officer|\bDPO\b/i);
  return 'Data Protection Officer identified, excluded at review, not named in the package';
}

function checkIntake(profile, pkg) {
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
  const flags = claimChecks(confirmed);
  if (corrected) {
    assert.deepEqual(flags, []);
    assert.equal(accepted.length, 19);
    assert.equal(confirmed.planReview.length, 16);
    assert.equal(accepted.filter((c) => c.status === 'unknown').length, 2);
  } else {
    // Only the historic review predates the internet-scope check.
    const scope = one(flags);
    assert.equal(scope.kind, 'authority');
    assert.equal(scope.claimId, proposed.claims[27].id);
    assert.match(scope.reason, /internet/);
  }
  return {
    teamScope: checkTeamScope(revisions, profile, pkg),
    candidates: proposed.claims.length,
    checks: claimChecks(proposed).length,
    retrospectiveFlag: flags[0]?.kind ?? null,
    retained,
    edited,
    added,
    excluded: confirmed.claims.length - accepted.length,
    unknown: accepted.filter((c) => c.status === 'unknown').length,
  };
}

function checkOriginal(drafts, profile) {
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
  return output;
}

function checkCorrected(drafts, profile) {
  const draft = one(drafts);
  const raw = readFileSync(join(argv[2], 'generation-' + draft.id + '.json'), 'utf8');
  assert.equal(contentHash(raw), reviewedReceipt);
  const { output, saved } = JSON.parse(raw);
  assert(saved && draft.branchWordingVersion === 'decision-evidence-3');
  readStored(codexOutputSchema(generationProviderSchema(draft.familyId)), output);
  validateGeneratedPlan(output, profile, draft.target, true);
  assert.deepEqual(packageCoverageProblems(output), []);
  assert.deepEqual(opportunityGaps(draft.plan, profile), []);
  assert.deepEqual(
    reconnectionChecks({ ...draft, plan: output }, profile).map((c) => [c.position, c.missing]),
    [
      [4, 'evidence'],
      [5, 'question'],
    ],
  );
  // A briefing for a different role does not give the person answering
  // update 4 a fair opportunity to use the instruction.
  const misdirected = structuredClone(output);
  const early = one(
    reconnectionChecks({ ...draft, plan: output }, profile).filter((c) => c.position === 4),
  );
  const leader = misdirected.roles.find((r) => r.roleId === 'business-leadership');
  leader.briefingEvidence.push({ claimId: early.claimId, status: 'fact' });
  assert.deepEqual(reconnectionChecks({ ...draft, plan: misdirected }, profile)[0], early);
  assert.deepEqual(reconnectionChecks(draft, profile), []);
  assert.equal(
    draft.preparation.exercisedPlanSourceId,
    profile.sources.find((s) => s.kind === 'irp').id,
  );

  // Both alternative follow-ups still mention the NAS. Neither can supply
  // the trigger in time to make the original containment decision.
  const without = structuredClone(draft.plan);
  const tech = without.positions[1].messages.find((m) => m.roleId === 'internal-it');
  tech.evidence = tech.evidence.filter((e) => e.claimId !== profile.environment.claims[18].id);
  assert.deepEqual(packageCoverageProblems(without), []);
  assert.deepEqual(one(opportunityGaps(without, profile)).missing, [19]);
  return output;
}

function checkGeneration(drafts, draft, profile) {
  const output = corrected ? checkCorrected(drafts, profile) : checkOriginal(drafts, profile);
  const proposal = db
    .prepare(
      "SELECT payload,content_hash FROM package_draft_history WHERE revision=3 AND json_extract(payload,'$.id')=?",
    )
    .get(draft.id);
  assert.equal(contentHash(proposal.payload), proposal.content_hash);
  assert(fingerprint(JSON.parse(proposal.payload).plan) === fingerprint(output));
  const reviewed = corrected ? reviewedPlan(output, profile) : output;
  for (const position of reviewed.positions.slice(0, 2))
    position.facilitatorNotes = position.facilitatorNotes.filter((n) => n !== 'no-agent-alert');
  assert(fingerprint(reviewed) === fingerprint(draft.plan));
  assert.deepEqual(packageCoverageProblems(reviewed), []);
  assert([...draft.reviews, ...draft.followUpReviews].every((r) => r === 'accepted'));
  if (corrected)
    return {
      originalGaps: opportunityGaps(output, profile),
      reviewedGaps: opportunityGaps(reviewed, profile),
      expectedActions: reviewed.positions.reduce((total, p) => total + p.expectedActions.length, 0),
      artefacts: [...reviewed.positions, ...reviewed.followUps].reduce(
        (total, p) => total + p.artefacts.length,
        0,
      ),
    };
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
  const profile = JSON.parse(row.payload);
  const intake = checkIntake(profile, pkg);
  const opportunity = checkGeneration(generation.list(), draft, profile);
  assert(contentHash(JSON.stringify(compileGeneratedPackage(draft, profile))) === hash);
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
  if (corrected) {
    assert.deepEqual(
      branches.map((b) => [one(b.assessments).advice, b.selected]),
      [
        ['a', 'a'],
        ['abstain', 'b'],
        ['abstain', 'a'],
      ],
    );
    const edited = one(jobs.filter((j) => j.review?.decision === 'edit'));
    const preservation = (result) =>
      one(result.actions.filter((a) => a.actionKey === 'preserve-evidence')).label;
    assert.equal(preservation(edited.proposal), 'partial');
    assert.equal(preservation(edited.review.output), 'present');
  }
  assert.equal(
    field(one(records.filter((r) => r.kind === 'boundary')).id, 'excludedStaleInterpretations'),
    '1',
  );
  const aars = new AarStore(db);
  const aar = aars.list().map((r) => {
    assert(!r.review && r.snapshotHash === snapshot.hash && r.snapshotId === snapshot.report.id);
    assert(r.runId === runId && r.ownerId === ownerId);
    assert.equal(r.promptVersion, corrected ? 'record-only-aar-9' : 'record-only-aar-8');
    if (r.status !== 'ready') return { status: r.status };
    const output = validateAar(r.proposal, snapshot);
    const worksheet = new AarService({ ...store, aars, recordReports: reports }).worksheet(
      actor,
      runId,
      {
        snapshotId: snapshot.report.id,
        snapshotHash: snapshot.hash,
        draft: { id: r.id, hash: aars.get(r.id).hash },
      },
    );
    assert.equal(worksheet.match(/^Update \d/gm)?.length, 8);
    assert.equal(worksheet.match(/^Released question set:/gm)?.length, 15);
    assert.equal(worksheet.match(/^ {2}\| Discussion:/gm)?.length, 15);
    assert.equal(worksheet.match(/^Criterion \//gm)?.length, 15);
    assert.equal(worksheet.match(/^Information only\./gm)?.length, 3);
    const coverage = replyCoverage(snapshot, output);
    assert.equal(coverage.total, currentAnswers.size);
    assert.equal(coverage.cited, 5);
    assert(worksheet.includes('Final replies cited in the selected report: 5 of 5 in findings.'));
    for (const answer of currentAnswers) assert(worksheet.includes(answer));
    const obsolete = one(
      records.filter((rec) => rec.kind === 'response' && !currentAnswers.has(rec.id)),
    );
    assert(!worksheet.includes(obsolete.id));
    assert(output.improvementActions.every((a) => a.status === 'proposed' && !a.owner));
    const findings = output.objectives.flatMap((o) => [...o.strengths, ...o.areasForImprovement]);
    const citations = findings.flatMap((f) => f.evidence);
    for (const citation of citations) {
      const record = one(records.filter((rec) => rec.id === citation.recordId));
      if (record.kind === 'response') assert(currentAnswers.has(record.id));
    }
    const issues = aarReviewChecks(output, snapshot).map((i) => i.kind);
    validateReviewedAar(output, snapshot, new Set());
    // Keep the cited finding fixed. An assertion about approval must not
    // pass as a proposal just because the source reference still resolves.
    const probe = structuredClone(output);
    const action = one(probe.improvementActions.filter((a) => a.id === 'a4'));
    action.proposal = 'The Director approved reopening.';
    validateAar(probe, snapshot);
    assert.throws(() => validateReviewedAar(probe, snapshot, new Set()), /completed action/);
    action.proposal = 'Check whether the Director approved reopening.';
    validateReviewedAar(probe, snapshot, new Set());
    if (corrected) {
      // Trace the four recovered qualifications to current answers actually
      // quoted in the right objective, not just words found in the snapshot.
      for (const [objective, position, patterns] of [
        [
          'containment',
          2,
          [
            /suspicion of ransomware.*disconnect the NAS/,
            /whole centre from the internet requires Director approval/,
          ],
        ],
        [
          'minimum-continuity',
          3,
          [/Centre Manager which work can continue/, /not decided who will check/],
        ],
        [
          'authorised-restoration',
          5,
          [
            /hold normal use/,
            /before use, off the centre network where possible/,
            /consult the Centre Manager before reconnecting/,
            /Director may approve normal use/,
          ],
        ],
      ]) {
        const section = one(output.objectives.filter((o) => o.objectiveId === objective));
        const answer = one(
          records.filter((rec) => rec.position === position && currentAnswers.has(rec.id)),
        );
        const excerpts = [...section.strengths, ...section.areasForImprovement]
          .flatMap((f) => f.evidence)
          .filter((e) => e.recordId === answer.id)
          .map((e) => e.quote);
        for (const pattern of patterns)
          assert(
            excerpts.some((q) => pattern.test(q)),
            String(pattern),
          );
      }
      const copy = structuredClone(output);
      const decision = copy.objectives
        .at(-1)
        .strengths.flatMap((f) => f.evidence)
        .find((e) => e.quote.startsWith('Agreed: hold normal use.'));
      decision.recordId = obsolete.id;
      decision.quote = field(obsolete.id, 'actions');
      validateAar(copy, snapshot);
      assert.throws(() => validateReviewedAar(copy, snapshot, new Set()), /earlier version/);
    }
    return {
      status: r.status,
      findings: findings.length,
      citations: citations.length,
      directReplies: coverage.cited,
      uncited: [...coverage.uncited.values()],
      actions: output.improvementActions.length,
      issues,
    };
  });
  assert.equal(one(aar).status, 'ready');
  const manualRoutes = checkRoutes({ draft, profile, pkg, members });
  log(
    JSON.stringify(
      {
        intake,
        opportunity,
        packageHash: hash,
        snapshotHash: snapshot.hash,
        releases: releases.length,
        deliveries,
        current: currentAnswers.size,
        superseded: answers - currentAnswers.size,
        acknowledgements: branches.length,
        branches,
        aar,
        manualRoutes,
      },
      null,
      2,
    ),
  );
} finally {
  db.close();
}
