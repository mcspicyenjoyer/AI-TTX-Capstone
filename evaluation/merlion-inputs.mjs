// Offline case check, after npm run build. The reference excerpts are not model inputs.
import assert from 'node:assert/strict';
import console from 'node:console';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { Value } from '@sinclair/typebox/value';
import { FileFormatSchema } from '../dist/contracts/intake.js';
import { GenerationService } from '../dist/server/generation-service.js';
import { IntakeService } from '../dist/server/intake-service.js';
import { Store } from '../dist/server/storage.js';

const folder = new URL('../docs/organisation/example-sme-02/', import.meta.url);
function read(name, hash) {
  const bytes = readFileSync(new URL(name, folder));
  if (hash) assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, name);
  return bytes.toString('base64');
}
const xml = read(
  'Merlion-Tampines.drawio',
  '4b13de608e8d35d72f360ba8f5abc99c2d24ae291f2f33f9c99dc8b2ae8eb4b2',
);
const diagramPdf = read(
  '01-Merlion-Network-Diagram.pdf',
  '962595a403125646e46c9092be0a35ebcc558c7ee92baf17038fc4ca62b1eb0f',
);
const irp = read(
  '02-Merlion-Incident-Response-Plan-v1.2.pdf',
  '18dabd86eb9eed05e6714eded2b71248f000eea71e2d83f9ad8d7669aa6aebff',
);
read(
  '03-Merlion-TTX-Preparation-Sheet.xlsx',
  '9ad223f657c6a194f9723e94700539ed3ba7d4c96ac9b9d0a80caf8e55981448',
);
assert.equal(Value.Check(FileFormatSchema, 'xlsx'), false);
const store = new Store(':memory:');
try {
  const actor = { id: 'case-operator', role: 'facilitator', displayName: 'Offline case operator' };
  store.addActor(actor, actor.id, 'not-a-login');
  const intake = new IntakeService(store);
  let view = intake.create(actor, {
    commandId: randomUUID(),
    organisationName: 'Merlion Education',
    synthetic: true,
  });
  const id = view.draft.id;
  const command = () => ({
    commandId: randomUUID(),
    expectedHash: view.contentHash,
    expectedRevision: view.draft.revision,
  });
  const upload = async (title, kind, format, content) => {
    view = await intake.upload(actor, id, {
      ...command(),
      synthetic: true,
      title,
      version: 'case-2026-12-09',
      kind,
      format,
      content,
    });
    return view.draft.sources.at(-1);
  };
  // Separate current-format acceptance check; the six historical comparisons below
  // retain their original input sets and deliberately omit the system support link.
  const pdfCase = intake.create(actor, {
    commandId: randomUUID(),
    organisationName: 'PDF intake comparison',
    synthetic: true,
  });
  const pdfView = await intake.upload(actor, pdfCase.draft.id, {
    commandId: randomUUID(),
    expectedHash: pdfCase.contentHash,
    expectedRevision: pdfCase.draft.revision,
    synthetic: true,
    title: 'Network PDF',
    version: '1',
    kind: 'network',
    format: 'pdf',
    content: diagramPdf,
  });
  assert.equal(pdfView.draft.sources[0].units[0].locator, 'page 1; text segment 1');
  assert.deepEqual(pdfView.draft.claims, []);
  const net = await upload('Tampines network', 'network', 'drawio', xml);
  assert.equal(net.units.filter((u) => u.kind === 'node').length, 24);
  assert.equal(net.units.filter((u) => u.kind === 'edge').length, 14);
  assert.throws(
    () => intake.confirm(actor, id, { ...command(), acknowledgeUncertainties: true }),
    /pending candidate/,
  );
  const plan = await upload('Cyber Incident Response Plan v1.2', 'setup', 'pdf', irp);
  assert.equal(new Set(plan.units.map((u) => u.locator.split(';')[0])).size, 12);
  // Only these two completed answers are transcribed; no example, scoring rubric or other worksheet.
  const deadline = await upload(
    'Preparation sheet B21',
    'setup',
    'guided',
    'Weekday classes start at 15:00. Monthly FeeLink invoices go out on the 1st at 10:00.',
  );
  const history = await upload(
    'Preparation sheet A27:B27',
    'setup',
    'guided',
    'When was a restore last tested? Never tested',
  );
  const bcp = await upload(
    'Tampines business continuity plan',
    'bcp',
    'text',
    read('business-continuity-plan.md'),
  );
  assert.ok(
    bcp.units.some((u) => u.text.includes('Only the Director may approve return to normal use')),
  );

  const evidence = (source, locator, excerpt) => {
    const unit = source.units.find((u) => u.locator === locator);
    assert.ok(unit?.text.replace(/\s+/g, ' ').includes(excerpt), locator + ': ' + excerpt);
    return { sourceId: source.id, locator, excerpt };
  };
  const page = (p, quote) => evidence(plan, 'page ' + p + '; text segment 1', quote);
  const cell = evidence(
    net,
    'page merlion-tampines; cell core',
    'Office server: ClassHub Class lists, attendance, pick-up details and shared files',
  );
  const service = page(
    3,
    'ClassHub Class lists, attendance, student records and authorised pick-up details Office server IT Executive',
  );
  const isolate = page(
    5,
    'The Centre Manager may direct that any affected device or system, including the office server, be disconnected from the network.',
  );
  const disconnect = page(
    5,
    "Disconnecting the whole centre from the internet requires the Director's approval.",
  );
  const paper = page(6, 'use the latest printed class lists and record attendance on paper');
  const hold = page(
    6,
    'the student is to remain with a staff member while the front desk confirms with the parent using the contact number on record',
  );
  const restore = page(
    6,
    "Data is restored by the IT Executive with the Centre Manager's approval.",
  );
  const reopen = page(
    6,
    "Systems may only be returned to normal use with the Director's approval.",
  );
  const target = page(
    6,
    'recovery target for ClassHub is 4 hours, with not more than 1 day of data loss',
  );
  const time = evidence(deadline, 'guided statement 1', 'Weekday classes start at 15:00.');
  const tested = evidence(
    history,
    'guided statement 1',
    'When was a restore last tested? Never tested',
  );

  // Each alternative must independently supply ALL evidence for that answer.
  const answers = [
    [[cell], [service]],
    [[isolate, disconnect]],
    [[paper, hold]],
    [[restore, reopen]],
    [[target]],
    [[time]],
    [[tested]],
  ];
  const observations = [
    ['Drawing only', [net], '1000000'],
    ['Plan only', [plan], '1111100'],
    ['Drawing and plan', [net, plan], '1111100'],
    ['Add deadline only', [net, plan, deadline], '1111110'],
    ['Add test history only', [net, plan, history], '1111101'],
    ['Drawing, plan and both answers', [net, plan, deadline, history], '1111111'],
    // 27 December: hold both clarifications fixed and withhold the diagram.
    ['Plan and both answers, no drawing', [plan, deadline, history], '1111111'],
  ];
  for (const [name, sources, expected] of observations) {
    const ids = new Set(sources.map((s) => s.id));
    const hits = answers
      .map((alts) => Number(alts.some((refs) => refs.every((r) => ids.has(r.sourceId)))))
      .join('');
    assert.equal(hits, expected, name);
    console.log(name + ': ' + hits);
  }

  // A topology question is outside the seven decision checks. Test the source, not the live network.
  const sharedNetwork = evidence(
    net,
    'page merlion-tampines; cell lan-intro',
    'Staff, classroom and guest devices share this network.',
  );
  for (const source of [plan, deadline, history])
    assert.ok(
      !source.units.some((unit) => unit.text.replace(/\s+/g, ' ').includes(sharedNetwork.excerpt)),
    );
  console.log('Separate check: the shared-network statement is on the diagram only.');

  // An evaluator-coded projection of the ClassHub decision only, not an accepted SME profile.
  const entities = [
    ['attendance', 'service', 'Attendance and authorised collection', service],
    ['classhub', 'system', 'Office server: ClassHub', cell],
    ['manager', 'role', 'Centre Manager', isolate],
    ['director', 'role', 'Director', disconnect],
    ['it', 'role', 'IT Executive', restore],
    [
      'operations',
      'role',
      'Operations Executive',
      page(6, 'The Operations Executive and front desk are to check restored class lists'),
    ],
  ].map(([id, kind, name, ref]) => ({ id, kind, name, evidence: [ref], review: 'accepted' }));
  const claims = [
    ['depends-on', 'attendance', 'classhub', null, service],
    ['authority', 'manager', null, 'May isolate an affected system', isolate],
    ['authority', 'director', null, 'Approves return to normal use', reopen],
    ['rto-hours', 'attendance', null, 4, target],
    ['rpo-hours', 'attendance', null, 24, target],
    ['restore-tested', 'classhub', null, false, tested],
  ].map(([predicate, subjectId, objectId, value, ref], i) => ({
    id: 'answer-' + i,
    subjectId,
    predicate,
    objectId,
    value,
    status: 'fact',
    explanation: 'Source-backed case reference; not an observed incident outcome.',
    evidence: [ref],
    review: 'accepted',
  }));
  const rejected = (items) => items.map((item) => ({ ...item, review: 'rejected' }));
  const review = {
    organisationName: view.draft.organisationName,
    entities: [...rejected(view.draft.entities), ...entities],
    claims: [...rejected(view.draft.claims), ...claims],
    rationale:
      'Disposable ClassHub-only projection. Source-located references replace unclassified drawing candidates; no independent human review.',
  };
  // Same sources and projection; withhold the reviewed RPO, not the original document.
  view = intake.review(actor, id, {
    ...command(),
    ...review,
    claims: review.claims.filter((claim) => claim.predicate !== 'rpo-hours'),
  });
  const asksForLossTarget = (question) =>
    question.startsWith('Attendance and authorised collection: How many hours of recent work');
  assert.ok(view.questions.some(asksForLossTarget));
  view = intake.review(actor, id, { ...command(), ...review });
  assert.ok(!view.questions.some(asksForLossTarget));
  console.log(
    'Guided review requested the missing service RPO; the question cleared after the cited 24-hour target was restored.',
  );
  const { profile } = intake.confirm(actor, id, { ...command(), acknowledgeUncertainties: true });
  const binding = {
    profileId: id,
    profileRevisionId: profile.profile.revisionId,
    profileHash: profile.contentHash,
    reviewRevision: view.draft.revision,
    reviewHash: view.contentHash,
  };
  const generator = new GenerationService(store, binding, true);
  const familyId = 'suspected-ransomware-file-unavailability';
  const family = generator.context(actor).families.find((f) => f.familyId === familyId);
  assert.equal(family.applicable, false);
  assert.ok(family.unmet.some((reason) => /two suppliers/i.test(reason)));
  assert.ok(family.unmet.some((reason) => /starting date and time/i.test(reason)));
  assert.throws(
    () => generator.generate(actor, { ...binding, familyId, commandId: randomUUID() }),
    (e) => e.status === 409 && e.code === 'PACKAGE_CONFLICT' && /two suppliers/i.test(e.message),
  );
  assert.equal(generator.context(actor).drafts.length, 0);
  console.log(
    '24 diagram nodes; 14 links; 12 IRP pages; ' +
      bcp.units.length +
      ' BCP text lines. Negative control: without the direct internal support fact, ClassHub is refused; no draft.',
  );
} finally {
  store.close();
}
