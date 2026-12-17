// node --import tsx evaluation/classhub-confirmation-audit.mjs "<closed iteration 7 directory>"
// Offline counterfactuals only. The archive is never opened with Store or passed to a worker.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { argv } from 'node:process';
import { URL } from 'node:url';
import { openIntegratedArchive } from './classhub-archive.mjs';
import { parseSource } from '../src/server/intake-parsers.js';
import { IntakeService } from '../src/server/intake-service.js';
import { IntakeStore } from '../src/server/intake-store.js';
import { contentHash, fingerprint } from '../src/server/integrity.js';
import { Store } from '../src/server/storage.js';

function archivedDrafts() {
  const db = openIntegratedArchive(argv[2]);
  try {
    const rows = db.prepare('SELECT id, current_revision FROM intakes').all();
    assert(rows.length === 1 && rows[0].current_revision === 6);
    const store = new IntakeStore(db);
    return Array.from({ length: 6 }, (_, i) => store.get(rows[0].id, i + 1).draft);
  } finally {
    db.close();
  }
}

const drafts = archivedDrafts();
const [, , imported, proposal, review, frozen] = drafts;
assert(proposal.claims.length === 38 && proposal.claims.every((c) => c.review === 'pending'));
assert(review.claims.filter((c) => c.review === 'accepted').length === 18);
assert(!review.confirmedProfile && frozen.confirmedProfile);
assert.equal(fingerprint(review.claims), fingerprint(frozen.claims));
assert.equal(fingerprint(review.entities), fingerprint(frozen.entities));

const folder = new URL('../docs/organisation/example-sme-02/', import.meta.url);
assert.equal(imported.sources.length, 2);
for (const [kind, file, pages] of [
  ['network', '01-Merlion-Network-Diagram.pdf', 1],
  ['irp', '02-Merlion-Incident-Response-Plan-v1.2.pdf', 12],
]) {
  const bytes = readFileSync(new URL(file, folder));
  const source = imported.sources.find((s) => s.kind === kind);
  assert(source?.format === 'pdf' && contentHash(bytes) === source.contentHash, file);
  const parsed = await parseSource({ format: 'pdf', content: bytes.toString('base64') });
  assert.equal(parsed.units.length, pages);
  assert.equal(fingerprint(parsed.units), fingerprint(source.units), file);
}
for (const draft of [proposal, review, frozen])
  assert.equal(fingerprint(draft.sources), fingerprint(imported.sources));

// One-based candidate positions are specific to this pinned proposal. Review reordered
// them, so follow their IDs. A surviving quotation is not text conveyed by the claim.
const original = (n) => proposal.claims[n - 1];
const claim = (draft, n) => draft.claims.find((c) => c.id === original(n).id);
const words = (c) => [c.value, c.explanation].join(' ');
const critical = [
  [18, 'NAS disconnection on suspicion', /suspected.*disconnect.*NAS.*network/i, 'omitted'],
  [
    25,
    'Pre-use checks off-network where possible',
    /before use.*network.*where possible/i,
    'shortened',
  ],
  [27, 'Who decides which work can continue', /decid\w* .{0,20}work .{0,20}continu/i, 'shortened'],
  [28, 'Internet boundary for centre-wide disconnection', /\binternet\b/i, 'shortened'],
  [23, 'Uncertain collection', /front desk.*on record.*inform.*Centre Manager/i, 'retained'],
];
const baseline = critical.map(([n, detail, cue, expected]) => {
  const before = original(n);
  const after = claim(review, n);
  assert(cue.test(words(before)), detail);
  const result =
    after.review === 'rejected'
      ? 'omitted'
      : fingerprint({ ...before, review: 'accepted' }) === fingerprint(after)
        ? 'retained'
        : 'shortened';
  assert.equal(result, expected, detail);
  assert.equal(
    review.claims.some((c) => c.review === 'accepted' && cue.test(words(c))),
    result === 'retained',
    detail,
  );
  return { candidate: n, detail, result };
});
assert(claim(review, 28).evidence.some((e) => /\binternet\b/i.test(e.excerpt)));
// A separate extraction limitation: the performer was only in the quote from the start.
assert(original(22).evidence.some((e) => /front desk staff/i.test(e.excerpt)));
assert(!/front desk/i.test(words(original(22))));
assert.equal(fingerprint({ ...original(22), review: 'accepted' }), fingerprint(claim(review, 22)));

// Explicit fixture decisions for this narrow comparison, not recommended exclusions
// for an exercise. A newly flagged statement must never inherit a default decision.
function dispositions(excludeNas) {
  const edited = [7, 25, 26, 27, 28, 29, 38];
  const excluded = [13, 16, 30, 33, 34, 35, 36, 37];
  if (excludeNas) excluded.push(18);
  return [
    ...edited.map((n) => ({ claimId: original(n).id, decision: 'corrected' })),
    ...excluded.map((n) => ({ claimId: original(n).id, decision: 'outside-scope' })),
  ];
}

function replay(excludeNas) {
  const store = new Store(':memory:');
  try {
    const actor = { id: 'audit', displayName: 'Synthetic offline replay', role: 'facilitator' };
    store.addActor(actor, actor.id, 'not-a-login');
    // Preserve the source IDs and page references on the verified pre-extraction inputs.
    for (const draft of drafts.slice(0, 3))
      store.intakes.save(
        draft,
        actor,
        draft.revision === 1 ? 'created' : 'source-imported',
        'Offline replay.',
      );
    const service = new IntakeService(store);
    const { id } = imported;
    let view = service.get(actor, id);
    const command = () => ({
      commandId: randomUUID(),
      expectedRevision: view.draft.revision,
      expectedHash: view.contentHash,
    });
    view = service.addProposal(actor, id, command(), {
      entities: proposal.entities,
      claims: proposal.claims,
    });
    const save = ({ organisationName, entities, claims }) => {
      view = service.review(actor, id, {
        ...command(),
        organisationName,
        entities,
        claims,
        rationale: 'Synthetic offline comparison against the same source passages.',
      });
    };
    const confirm = (planReview) =>
      service.confirm(actor, id, {
        ...command(),
        acknowledgeUncertainties: true,
        exerciseNotes: frozen.exerciseNotes,
        ...(planReview ? { planReview } : {}),
      });
    save(review);
    const initial = dispositions(true);
    assert.equal(view.planChanges?.length, initial.length);
    const name = (entityId) => proposal.entities.find((e) => e.id === entityId)?.name ?? null;
    for (const { claimId } of initial) {
      const change = view.planChanges.find(({ original }) => original.id === claimId);
      const candidate = proposal.claims.find((c) => c.id === claimId);
      assert(change && fingerprint(change.original) === fingerprint(candidate));
      assert(change.subjectName === name(candidate.subjectId));
      assert(change.objectName === name(candidate.objectId));
    }
    // Even complete dispositions cannot waive a source-backed authority restriction.
    assert.throws(
      () => confirm(initial),
      (e) => e.code === 'INVALID_REVIEW' && /internet/i.test(e.message),
    );

    const corrected = { ...review, claims: review.claims.map((c) => ({ ...c })) };
    function revise(n, value) {
      const item = claim(corrected, n);
      item.value = value;
      item.explanation = value;
      // The longer restore passage subsumes the shortened citation. For the two
      // roles, keep both the review's isolation clause and the original role table.
      item.evidence = n === 25 ? original(n).evidence : [...item.evidence, ...original(n).evidence];
    }
    revise(28, 'Approves disconnecting the whole centre from the internet.');
    save(corrected);
    const needsReview = (e) => e.code === 'INVALID_REVIEW' && /plan statement/i.test(e.message);
    assert.throws(() => confirm(), needsReview);
    assert.throws(() => confirm(initial.filter((d) => d.claimId !== original(18).id)), needsReview);
    assert.throws(
      () =>
        confirm(
          initial.map((d) => (d.claimId === original(18).id ? { ...d, decision: 'corrected' } : d)),
        ),
      needsReview,
    );
    assert.equal(store.activity(id).length, 0);

    if (!excludeNas) claim(corrected, 18).review = 'accepted';
    revise(25, original(25).evidence[0].excerpt.replace(/\s+/g, ' '));
    revise(
      27,
      'May direct local isolation, including the office server. Decides which work can continue during the incident.',
    );
    save(corrected);
    const planReview = dispositions(excludeNas);
    const { intake, profile } = confirm(planReview);
    assert.equal(fingerprint(intake.draft.planReview), fingerprint(planReview));
    assert(!('planReview' in profile.profile));
    assert.equal(store.activity(id).length, 1);
    const included = profile.profile.environment;
    assert.equal(included.claims.length, excludeNas ? 18 : 19);
    for (const [n, detail, cue] of critical) {
      const fact = claim(included, n);
      if (n === 18 && excludeNas) {
        assert(
          !fact &&
            planReview.some((r) => r.claimId === original(n).id && r.decision === 'outside-scope'),
        );
      } else {
        assert(fact?.status === 'fact' && cue.test(words(fact)), detail);
        assert.equal(fact.subjectId, claim(review, n).subjectId);
        assert(
          original(n).evidence.every((e) =>
            fact.evidence.some((ref) => fingerprint(e) === fingerprint(ref)),
          ),
        );
      }
    }
    assert.equal(included.claims.filter((c) => c.status === 'unknown').length, 2);
    return { changesReviewed: planReview.length, confirmedStatements: included.claims.length };
  } finally {
    store.close();
  }
}

log(
  JSON.stringify(
    {
      mode: 'Offline replay: two verified PDFs and the pinned iteration 7 review. Selected checks, not an extraction score.',
      baselinePlanChanges: dispositions(true).length,
      baseline,
      unchangedLimitation: 'Candidate 22: the front desk performer remains in the quotation only.',
      blocked: [
        'Lost internet boundary',
        'No plan review',
        'Skipped NAS decision',
        'Rejected NAS labelled corrected',
      ],
      corrected: replay(false),
      nasOutsideScope: replay(true),
    },
    null,
    2,
  ),
);
