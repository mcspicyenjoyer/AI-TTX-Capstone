// Read-only retrospective checks, then isolated routing tests with the existing package.
/* global structuredClone */
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { createHash } from 'node:crypto';
import { argv } from 'node:process';
import { checkReportReferences } from '../src/contracts/record-report.js';
import { ExerciseStore } from '../src/server/exercise-store.js';
import {
  compileGeneratedPackage,
  packageCoverageProblems,
  plainEvidenceText,
} from '../src/server/generation-content.js';
import { contentHash, fingerprint } from '../src/server/integrity.js';
import { validateInterpretation } from '../src/server/interpretation-content.js';
import { openArchive } from './classhub-archive.mjs';
import { checkBranchAdvice } from './classhub-branch-audit.mjs';
import { checkRoutes } from './classhub-routes.mjs';

const db = openArchive(argv[2]);
const query = (sql, ...args) => db.prepare(sql).all(...args);
const decode = ({ payload, content_hash }) => {
  if (content_hash) assert.equal(contentHash(payload), content_hash);
  return JSON.parse(payload);
};
const sorted = (items) => [...items].sort();
const seconds = (start, end) => (Date.parse(end) - Date.parse(start)) / 1000;
const single = (rows) => {
  assert.equal(rows.length, 1);
  return rows[0];
};

function checkPackage(draft, pkg, profile) {
  const { plan } = draft;
  assert.equal(draft.status, 'frozen');
  assert.equal(
    contentHash(JSON.stringify(compileGeneratedPackage(draft, profile))),
    draft.frozenPackageHash,
  );
  assert.equal(draft.target.profileHash, contentHash(JSON.stringify(profile)));
  assert.equal(
    single(query('SELECT content_hash FROM confirmations')).content_hash,
    draft.target.profileHash,
  );
  assert.equal(
    single(
      query(
        'SELECT content_hash FROM intake_revisions WHERE intake_id=? AND revision=?',
        profile.profileId,
        draft.target.reviewRevision,
      ),
    ).content_hash,
    draft.target.reviewHash,
  );
  const history = query(
    'SELECT payload, content_hash FROM package_draft_history ORDER BY revision',
  ).map(decode);
  assert.equal(fingerprint(history.at(-1)), fingerprint(draft));
  const original = structuredClone(history[2].plan);
  for (const p of original.positions.slice(0, 2)) {
    assert(p.facilitatorNotes.includes('no-agent-alert'));
    p.facilitatorNotes = p.facilitatorNotes.filter((n) => n !== 'no-agent-alert');
  }
  assert(
    fingerprint(original) === fingerprint(plan),
    'Unexpected change between proposal and frozen plan',
  );
  const claims = new Set(profile.environment.claims.map((c) => c.id));
  const links = pkg.injects.flatMap((i) => i.groundingClaimIds);
  assert(links.every((id) => claims.has(id)));
  const entries = [...plan.positions, ...plan.followUps];
  assert.equal(entries.length, 11);
  assert.equal(pkg.injects.length, 11);
  const evidence = { update: 0, briefingOnly: 0, briefingOnlyAtDecisions: 0 };
  let artefacts = 0,
    recipients = 0,
    asked = 0,
    criteria = 0,
    total = 0;
  for (const [index, p] of entries.entries()) {
    const card = pkg.injects[index];
    assert.equal(card.id, 'position-' + ('parent' in p ? p.parent + '-' + p.option : p.position));
    assert.deepEqual(
      sorted(card.roleBodies.map((m) => m.roleId)),
      sorted(pkg.roles.map((r) => r.id)),
    );
    // A repeated claim may have been intentionally left in the role briefing.
    // The archived interpreter did not receive this briefing.
    for (const message of p.messages) {
      const role = single(pkg.roles.filter((r) => r.id === message.roleId));
      const view = single(card.roleBodies.filter((r) => r.roleId === message.roleId));
      for (const ref of message.evidence) {
        const text = plainEvidenceText(ref, profile);
        if (view.body.includes(text)) evidence.update++;
        else {
          assert(role.briefing.includes(text), 'Selected evidence missing from both places');
          evidence.briefingOnly++;
          if (card.decisionPoint) evidence.briefingOnlyAtDecisions++;
        }
      }
    }
    for (const a of p.artefacts) {
      const actual = card.roleBodies.filter((r) => r.body.includes(a.body)).map((r) => r.roleId);
      assert.deepEqual(sorted(actual), sorted(a.recipientRoleIds));
      artefacts++;
      recipients += actual.length;
    }
    for (const key of p.expectedActions) {
      total++;
      if (p.messages.some((m) => m.questions.includes(key))) asked++;
      if (p.evaluationCriteria.includes(key)) criteria++;
    }
  }
  log('Frozen design:', {
    entries: entries.length,
    roles: pkg.roles.length,
    artefacts,
    recipients,
    groundingLinks: links.length,
    distinctClaims: new Set(links).size,
    evidence,
    total,
    asked,
    criteria,
    currentChecks: packageCoverageProblems(plan),
  });
  return seconds(history[0].createdAt, history[2].updatedAt);
}

function checkRecord(draft, pkg, store, members, report) {
  checkReportReferences(report);
  const { runId, frozenPackageHash: hash } = draft;
  assert.equal(report.runId, runId);
  assert.equal(report.packageHash, hash);
  const releases = store.releases(runId);
  const selections = store.followUpSelections(runId);
  const participants = members.filter((m) => m.kind === 'participant');
  const expected = sorted(participants.map((m) => m.actorId));
  const field = (id, label) =>
    single(
      single(report.records.filter((r) => r.id === id)).fields.filter((f) => f.label === label),
    ).value;
  const compare = (table, kind) => {
    const data = query('SELECT payload FROM ' + table).map(decode);
    assert.deepEqual(
      sorted(data.map((d) => d.id)),
      sorted(report.records.filter((r) => r.kind === kind).map((r) => r.id)),
    );
    return data;
  };
  compare('inject_releases', 'release');
  compare('follow_up_selections', 'follow-up-selection');
  const answers = compare('team_responses', 'response');
  const reviews = compare('response_dispositions', 'disposition');
  const closures = compare('position_closures', 'closure');
  const image = single(pkg.injects.flatMap((i) => i.images ?? []));
  const bytes = single(query('SELECT png FROM artefact_images WHERE id=?', image.id)).png;
  assert.equal(createHash('sha256').update(bytes).digest('hex'), image.sha256);
  assert.equal(releases.length, 8);
  assert.equal(selections.length, 3);
  assert.equal(answers.length, 5);
  let deliveries = 0,
    imageCopies = 0;
  for (const r of releases) {
    const card = single(pkg.injects.filter((i) => i.id === r.injectId));
    const approval = store.approval(r.approvalId);
    assert.equal(approval.actorId, draft.ownerId);
    assert.equal(approval.runId, runId);
    assert.equal(approval.packageHash, hash);
    assert.equal(approval.assignmentHash, fingerprint(members));
    assert.equal(approval.contentHash, fingerprint(card));
    assert.equal(approval.injectId, r.injectId);
    assert.equal(approval.injectRevisionId, r.injectRevisionId);
    assert(approval.approvedAt <= r.releasedAt);
    assert.equal(field(r.id, 'approvalId'), r.approvalId);
    assert.deepEqual(sorted(approval.recipientIds), expected);
    assert.deepEqual(sorted(r.recipientIds), expected);
    assert.deepEqual(sorted(r.deliveries.map((d) => d.actorId)), expected);
    for (const { actorId, roleId } of participants) {
      const d = single(r.deliveries.filter((item) => item.actorId === actorId));
      assert(d.body === single(card.roleBodies.filter((b) => b.roleId === roleId)).body);
      assert(d.body === field(r.id, 'delivery.' + actorId));
      const allowed = (card.images ?? []).filter((i) => i.recipientRoleIds.includes(roleId));
      assert.deepEqual(
        (d.images ?? []).map((i) => i.sha256),
        allowed.map((i) => i.sha256),
      );
      deliveries++;
      imageCopies += allowed.length;
    }
    const review = single(reviews.filter((d) => d.releaseId === r.id));
    const close = single(closures.filter((c) => c.releaseId === r.id));
    assert.equal(close.dispositionId, review.id);
    assert(r.releasedAt <= review.recordedAt && review.recordedAt <= close.recordedAt);
    if (card.followUpOf) {
      assert.equal(review.responseId, null);
      const choice = single(selections.filter((s) => s.injectId === r.injectId));
      assert.equal(choice.parentInjectId, card.followUpOf.injectId);
      assert.equal(choice.packageHash, hash);
      assert.equal(choice.injectId, field(choice.id, 'chosenInjectId'));
      assert(choice.selectedAt <= approval.approvedAt);
    } else {
      const response = single(answers.filter((a) => a.releaseId === r.id));
      assert.equal(response.id, review.responseId);
      for (const k of ['actions', 'rationale', 'informationRequests'])
        assert(response[k] === field(response.id, k));
    }
  }
  log('Archived run:', {
    releases: releases.length,
    deliveries,
    imageCopies,
    answers: answers.length,
    closures: closures.length,
  });
  return { releases, selections, answers };
}

function checkAdvice(pkg, { releases, selections, answers }) {
  const jobs = query(
    'SELECT payload, content_hash FROM interpretation_revisions WHERE revision=3 ORDER BY rowid',
  ).map(decode);
  assert.equal(jobs.length, 3);
  const labels = {},
    waits = [],
    matches = [];
  let quotes = 0;
  for (const job of jobs) {
    const { input, proposal } = job;
    const release = single(releases.filter((r) => r.id === job.releaseId));
    const card = single(pkg.injects.filter((i) => i.id === release.injectId));
    const response = single(
      answers.filter((a) => a.id === job.responseId && a.releaseId === release.id),
    );
    const choice = single(selections.filter((s) => s.parentReleaseId === release.id));
    assert.equal(job.review, null);
    assert.equal(job.inputHash, fingerprint(input));
    assert(fingerprint(input.releasedRoleBodies) === fingerprint(card.roleBodies));
    assert.deepEqual(
      input.expectedActions.map((a) => a.text),
      card.expectedActions,
    );
    assert.deepEqual(input.evaluationCriteria, card.evaluationCriteria);
    assert.deepEqual(
      input.followUps,
      pkg.injects
        .filter((i) => i.followUpOf?.injectId === card.id)
        .map(({ id, followUpOf: { option, trigger } }) => ({ id, option, trigger })),
    );
    for (const [k, v] of Object.entries(input.response)) assert(v === response[k]);
    validateInterpretation(proposal, input);
    for (const a of proposal.actions) labels[a.label] = (labels[a.label] ?? 0) + 1;
    const evidence = [
      ...proposal.actions.map((a) => a.evidence),
      proposal.summary.decision,
      proposal.summary.rationale,
      proposal.followUpEvidence,
      ...proposal.risks.map((r) => r.evidence),
    ];
    for (const { field, quote } of evidence.filter(Array.isArray).flat()) {
      assert(response[field].includes(quote));
      quotes++;
    }
    matches.push(choice.injectId === proposal.recommendedFollowUpId);
    waits.push(seconds(job.createdAt, job.finishedAt));
  }
  // Hold all response text constant. Distinguish integrity checks from meaning.
  const { input, proposal } = jobs[0];
  const bad = structuredClone(proposal);
  bad.recommendedFollowUpId = 'position-3-a';
  assert.throws(() => validateInterpretation(bad, input), /not approved/);
  const invented = structuredClone(proposal);
  invented.summary.decision[0].quote = 'The office server was disconnected.';
  assert.throws(() => validateInterpretation(invented, input), /quote/i);
  const opposite = structuredClone(proposal);
  opposite.recommendedFollowUpId = 'position-2-b';
  assert.notEqual(opposite.recommendedFollowUpId, proposal.recommendedFollowUpId);
  validateInterpretation(opposite, input);
  log('Unreviewed advice:', {
    labels,
    quotes,
    scriptMatches: matches,
    waits,
    probes: 'wrong parent and fabricated quote rejected; opposite in-pair option accepted',
  });
  checkBranchAdvice(jobs);
}

function audit() {
  const store = new ExerciseStore(db);
  const draft = decode(single(query('SELECT payload, content_hash FROM package_drafts')));
  const profile = decode(single(query('SELECT payload, content_hash FROM profile_revisions')));
  const run = store.run(draft.runId);
  assert.equal(run.state, 'completed');
  const { definition: pkg, hash } = store.package(run.packageId, run.packageRevisionId);
  assert.equal(hash, 'dc9ed1181a2c29f1065ba1c9a89b6b532bbf76ae7be0239d367a22bc3f4a6bcb');
  assert.equal(hash, draft.frozenPackageHash);
  const snapshot = single(query('SELECT payload, content_hash FROM record_reports'));
  assert.equal(
    snapshot.content_hash,
    'f57dcb3736ee30606bc18592a57fb56269520c102a3b767e7c559814d3786d41',
  );
  const members = store.members(run.id);
  const generation = checkPackage(draft, pkg, profile);
  checkAdvice(pkg, checkRecord(draft, pkg, store, members, decode(snapshot)));
  const extraction = single(query('SELECT created_at, updated_at FROM extraction_jobs'));
  const image = decode(single(query('SELECT payload,content_hash FROM artefact_images')));
  const aar = decode(
    single(query('SELECT payload,content_hash FROM aar_revisions WHERE revision=3')),
  );
  log('Job intervals in seconds, not staff time:', {
    extraction: seconds(extraction.created_at, extraction.updated_at),
    generation,
    image: seconds(image.createdAt, image.updatedAt),
    aar: seconds(aar.createdAt, aar.finishedAt),
  });
  return { draft, profile, pkg, members };
}
let verified;
try {
  verified = audit();
} finally {
  db.close();
}
log('Separate in-memory tests:', checkRoutes(verified));
