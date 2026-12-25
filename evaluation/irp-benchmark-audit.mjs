// Offline evaluator check. No provider, raw plan, account or running application is needed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import console from 'node:console';
import { argv } from 'node:process';
import { assessFamily } from '../src/server/threat-library.ts';
import { validateEnvironment } from '../src/server/organisation-validation.ts';

const file = new URL('../docs/evaluation/irp-benchmark-results.json', import.meta.url);
const data = JSON.parse(readFileSync(file, 'utf8'));
const transfer = JSON.parse(readFileSync(new URL('irp-instruction-check.json', file), 'utf8'));
const { sensitivity, edited, ...initial } = data;
const { fields, reader, questions, caseProfiles, sessions, probes, writing, guides } = initial;
const sum = (values) => values.reduce((a, b) => a + b, 0);
const medianMs = (batch) => {
  const ms = batch.map((r) => r.ms).sort((a, b) => a - b);
  return (ms[Math.floor((ms.length - 1) / 2)] + ms[Math.floor(ms.length / 2)]) / 2;
};
const positive = (n) => Number.isSafeInteger(n) && n > 0;
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const digest = (value) => assert.match(value, /^[0-9a-f]{64}$/);
const sameSet = (a, b) => assert.deepEqual([...a].sort(), [...b].sort());

// Pin the redacted snapshot, independently of pretty-printing and platform newlines.
assert.equal(hash(data), '88bf96d2e8f51ee0f9051b83f92cf47d6d3ece0dcb0306933690af4ac37c00fb');
assert.equal(hash(initial), 'b5d63db935b939da672b65ff9206be9df2511e49846859b3ee91e070cd87a298');
assert.equal(hash(questions), data.bankDigest);
assert.equal(new Set(questions).size, 17);
assert.equal(fields.length, 16);
assert.equal(fields.flat().length, 39);
assert.equal(new Set(fields.flat()).size, 39);
assert.equal(fields.slice(0, 10).flat().length, 21);
assert.deepEqual(fields.slice(5, 7), [[], []]);
sameSet(Object.keys(reader), ['merlion', 'orchid']);
const route = (choice, answers = {}) => {
  assert(['Promoter', 'Performer', 'undecided'].includes(choice));
  const limit = choice === 'Performer' ? 16 : 10;
  const open = fields
    .slice(0, limit)
    .flatMap((keys, i) => (!keys.length || keys.some((k) => !answers[k]?.length) ? [i + 1] : []));
  return { choice, first: questions[0], open };
};
assert.equal(route('Promoter').open.length, 10);
assert.equal(route('Performer').open.length, 16);
assert.equal(route('undecided').choice, 'undecided');
assert.deepEqual(route('undecided').open, route('Promoter').open);
assert.throws(() => route('infer'));
assert.equal(
  route('Promoter').first,
  'Which Cyber Trust mark tier are you preparing for, Promoter or Performer?',
);

function checkRefs(refs, names, limit) {
  for (const [field, ns] of Object.entries(refs)) {
    assert(names.includes(field), field);
    assert(Array.isArray(ns) && ns.length > 0);
    assert.equal(ns.length, new Set(ns).size);
    assert(ns.every((n) => positive(n) && n <= limit));
  }
}
function measure(reference, found) {
  const matched = Object.keys(found).filter((k) => found[k].some((n) => reference[k]?.includes(n)));
  const strict = matched.filter((k) => found[k].every((n) => reference[k].includes(n))).length;
  const adjacent = Object.keys(found).filter((k) =>
    found[k].some((n) => reference[k]?.some((no) => Math.abs(no - n) <= 1)),
  ).length;
  const openFlags = Object.keys(found).filter((k) => !reference[k]);
  const weak = Object.keys(found).filter((k) => !matched.includes(k));
  return {
    hits: matched.length,
    offered: Object.keys(found).length,
    weak,
    openFlags,
    strict,
    adjacent,
  };
}
const rows = [];
const followUps = [];
const counters = Object.fromEntries(Object.keys(sessions).map((k) => [k, []]));
const guide = (stage, scenario) => guides.find((r) => r.stage === stage && r.scenario === scenario);
assert.equal(guides.length, 7);
for (const g of guides) {
  const { company, scenario, stage, found, calls, elapsedMs, ms, search, open } = g;
  const { reference, passages } = reader[company];
  const switchService = scenario === 'payment';
  assert.equal(company, switchService ? 'orchid' : scenario);
  assert.equal(g, guide(stage, scenario));
  assert.equal(ms.length, calls);
  assert(ms.every(positive) && positive(elapsedMs) && elapsedMs >= sum(ms));
  assert.equal(search, stage === 'tier' ? 10 : stage === 'review' ? 0 : switchService ? 2 : 5);
  digest(g.receipt);
  checkRefs(found, (switchService ? fields.slice(0, 5) : fields).flat(), passages);
  counters[stage].push(...ms);
  assert.deepEqual(
    open,
    route('Performer', found).open.filter((n) => !switchService || n <= 5),
  );
  if (switchService) {
    assert.equal(stage, 'whole');
    assert.deepEqual(found.target, [60]);
    assert(!found.fallback);
    continue;
  }
  if (stage === 'tier') {
    checkRefs(g.proposed, fields.flat(), passages);
    for (const [k, refs] of Object.entries(found)) assert.deepEqual(refs, g.proposed[k]);
  } else if (stage === 'review') {
    // One more local reading of the whole-plan candidates, not a fresh independent search.
    const first = guide('whole', company);
    for (const [k, refs] of Object.entries(found)) {
      assert.equal(refs.length, 1);
      assert(first.found[k]?.some((n) => Math.abs(n - refs[0]) <= 2));
    }
  }
  for (const [method, refs] of [...(g.proposed ? [['search', g.proposed]] : []), [stage, found]]) {
    const result = measure(reference, refs);
    const wall =
      method === 'search'
        ? sum(ms.slice(0, search))
        : elapsedMs + (stage === 'review' ? guide('whole', company).elapsedMs : 0);
    const summary = {
      company,
      method,
      ms: wall,
      hits: result.hits,
      offered: result.offered,
      strict: result.strict,
      adjacent: result.adjacent,
      openFlags: result.openFlags.length,
    };
    for (const choice of ['Promoter', 'Performer']) {
      const { open } = route(choice, refs);
      assert(open.includes(6) && open.includes(7));
      summary[choice] = open.length;
      if (method === 'search') continue;
      const expected = route(choice, reference).open;
      const missing = expected.filter((n) => !open.includes(n));
      const extra = open.filter((n) => !expected.includes(n));
      followUps.push({ company, method, choice, expected, open, missing, extra });
    }
    rows.push(summary);
    if (argv.includes('--details'))
      console.log(company, method, 'non-matches:', result.weak.join(', ') || 'none');
  }
}
for (const [id, r] of Object.entries(reader)) {
  digest(r.hash);
  digest(r.passageHash);
  checkRefs(r.reference, fields.flat(), r.passages);
  assert.deepEqual([r.units, r.passages], id === 'merlion' ? [12, 481] : [133, 195]);
  const expected =
    id === 'merlion'
      ? [1, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16]
      : [1, 4, 6, 7, 9, 10, 11, 13, 14, 15];
  assert.deepEqual(route('Performer', r.reference).open, expected);
  assert.deepEqual(
    route('Promoter', r.reference).open,
    expected.filter((n) => n <= 10),
  );
}
assert.equal(sum(Object.values(reader).map((x) => Object.keys(x.reference).length)), 45);
for (const [method, hits, offered, flags] of [
  ['search', 37, 47, 8],
  ['tier', 35, 39, 2],
  ['whole', 41, 48, 5],
  ['review', 37, 41, 2],
]) {
  const selected = rows.filter((r) => r.method === method);
  assert.equal(selected.length, 2);
  assert.deepEqual(
    ['hits', 'offered', 'openFlags'].map((k) => sum(selected.map((x) => x[k]))),
    [hits, offered, flags],
  );
}
console.table(rows);
// Post hoc rehearsal of a facilitator rule, not a change to the model or production routing.
const confirmAuthority = (choice, open) =>
  [...new Set(open.concat(choice === 'Performer' ? [4, 14] : [4]))].sort((a, b) => a - b);
const fullyCited = Object.fromEntries(fields.flat().map((key) => [key, [1]]));
for (const choice of ['Promoter', 'Performer']) {
  const { open } = route(choice, fullyCited);
  assert.deepEqual(open, [6, 7]);
  assert.deepEqual(
    confirmAuthority(choice, open),
    choice === 'Promoter' ? [4, 6, 7] : [4, 6, 7, 14],
  );
}
// A bad suggestion about one field does not necessarily suppress the entire question.
for (const [method, promoterMisses, performerMisses, promoterExtra, performerExtra] of [
  ['tier', ['orchid:4'], ['orchid:4', 'orchid:14'], 3, 3],
  ['whole', [], ['merlion:14'], 0, 1],
  ['review', [], ['merlion:14'], 2, 3],
]) {
  for (const choice of ['Promoter', 'Performer']) {
    const isBase = choice === 'Promoter';
    const pair = followUps.filter((r) => r.method === method && r.choice === choice);
    const count = (key) => sum(pair.map((r) => r[key].length));
    assert.equal(pair.length, 2);
    assert.equal(count('expected'), isBase ? 13 : 23);
    assert.equal(count('extra'), isBase ? promoterExtra : performerExtra);
    for (const { expected, open, extra } of pair) {
      const checked = confirmAuthority(choice, open);
      sameSet(checked, [...expected, ...extra]);
    }
    sameSet(
      pair.flatMap((r) => r.missing.map((n) => r.company + ':' + n)),
      isBase ? promoterMisses : performerMisses,
    );
    if (argv.includes('--details'))
      console.log(
        method,
        choice,
        'proposed:',
        count('open'),
        'missed:',
        count('missing'),
        'extra:',
        count('extra'),
        'with explicit authority checks:',
        sum(pair.map((r) => confirmAuthority(choice, r.open).length)),
      );
  }
}
for (const [method, strict, adjacent] of [
  ['tier', 16, 35],
  ['whole', 36, 43],
  ['review', 37, 38],
]) {
  const pair = rows.filter((r) => r.method === method);
  assert.deepEqual(
    [sum(pair.map((r) => r.strict)), sum(pair.map((r) => r.adjacent))],
    [strict, adjacent],
  );
}

// Reduced evidence graph: passage numbers identify the original test annotations, not quotations.
const families = [
  'suspected-ransomware-file-unavailability',
  'payment-request-fraud',
  'supplier-access-data-theft',
];
function graph(company, clock) {
  const src = caseProfiles[company];
  const entities = src.entities.map(([id, kind]) => ({ id, name: id, kind }));
  const claims = src.links.map(([id, subjectId, predicate, target, refs]) => {
    assert(refs.length && refs.every((n) => positive(n) && n <= reader[company].passages));
    const scalar = predicate === 'mfa';
    return {
      id,
      subjectId,
      predicate,
      status: 'fact',
      objectId: scalar ? null : target,
      value: scalar ? target : null,
      evidence: refs.map((n) => ({
        sourceId: company,
        locator: String(n),
        excerpt: 'Reference only',
      })),
    };
  });
  if (clock)
    claims.push({
      id: 'start',
      subjectId: 'lead',
      predicate: 'description',
      status: 'fact',
      objectId: null,
      value: 'Scripted start 2026-12-24T14:30:00+08:00',
      evidence: [{ sourceId: 'setup', locator: 'clock', excerpt: '2026-12-24T14:30:00+08:00' }],
    });
  validateEnvironment(entities, claims);
  return { environment: { entities, claims } };
}
for (const company of ['merlion', 'orchid'])
  for (const clock of [false, true]) {
    const p = graph(company, clock),
      eligible = company === 'orchid' && clock;
    const results = families.map((f) => assessFamily(p, f));
    assert.deepEqual(
      results.map((r) => r.applicable),
      [true, eligible, eligible],
    );
    const paths = (i) => results[i].targets.map((t) => t.serviceId + ':' + t.systemId);
    sameSet(
      paths(0),
      company === 'merlion' ? ['attendance:classhub'] : ['loyalty:memberdesk', 'payments:mail'],
    );
    sameSet(paths(1), eligible ? ['payments:mail'] : []);
    sameSet(paths(2), eligible ? ['loyalty:memberdesk'] : []);
  }
for (const [index, id] of [
  [1, 'authority'],
  [1, 'channel'],
  [1, 'mail-support'],
  [1, 'mfa'],
  [2, 'supplier-access'],
  [2, 'member-data'],
  [2, 'memberdesk-monitor'],
  [2, 'wrong-system'],
]) {
  const p = graph('orchid', true);
  if (id === 'wrong-system')
    p.environment.claims.find((c) => c.id === 'supplier-access').objectId = 'mail';
  else p.environment.claims = p.environment.claims.filter((c) => c.id !== id);
  assert(!assessFamily(p, families[index]).applicable, id);
}

assert.equal(probes.length, 20);
assert.equal(new Set(probes.map((p) => p.key)).size, 10);
for (const key of new Set(probes.map((p) => p.key))) {
  assert(fields.flat().includes(key));
  sameSet(
    probes.filter((p) => p.key === key).map((p) => p.positive),
    [true, false],
  );
}
for (const p of probes) {
  assert(Number.isInteger(p.returned) && p.returned >= 0 && p.returned <= 5);
  counters.review.push(p.ms);
}
assert.deepEqual(
  probes.filter((p) => p.returned !== (p.positive ? 3 : 0)).map((p) => [p.key, p.positive]),
  [['reopenCover', false]],
);
assert.equal(writing.length, 12);
assert.equal(new Set(writing.map((x) => x.request)).size, 12);
for (const r of writing) {
  for (const h of [r.request, r.output, r.compiled]) digest(h);
  assert.deepEqual([r.valid, r.roles, r.entries], [true, 3, 11]);
  assert(positive(r.outputTokens));
  assert.equal(r.signals.length, 2);
  assert(r.signals.every((n) => n === null || (positive(n) && n <= 5)));
  counters[r.arm === 'bounded' ? 'bounded' : 'stories'].push(r.ms);
}
for (const [arm, score] of [
  ['plan', 0],
  ['interview', 3],
  ['bounded', 4],
]) {
  const cases = writing.filter((r) => r.arm === arm);
  sameSet(
    cases.map((r) => r.case),
    ['collection', 'points', 'invoice', 'session'],
  );
  assert.equal(cases.filter((r) => r.signals.every(Boolean)).length, score);
  console.log(arm, score + '/4 editorial matches; median ms:', medianMs(cases));
}
assert.equal(sum(writing.map((r) => r.verbatim?.length ?? 0)), 10);
for (const [k, ms] of Object.entries(counters)) {
  const s = sessions[k];
  digest(s.receipt);
  assert(ms.every(positive));
  assert.equal(ms.length, s.count);
  assert.equal(sum(ms), s.elapsedMs);
  assert.equal(s.cached, 0);
}
const times = Object.values(counters).flat();
assert.equal(times.length, 103);
assert.equal(sum(times), 1104151);
assert.equal(hash(edited), '009312d074ba121a06f654ac1f65d41b6f2dc9d68f14d922163373fdc60221eb');
const rewrites = writing.filter((r) => r.arm === 'bounded');
sameSet(
  edited.map((r) => r.case),
  rewrites.map((r) => r.case),
);
for (const e of edited) {
  digest(e.edited);
  assert.equal(e.original, rewrites.find((r) => r.case === e.case).compiled);
  assert.notEqual(e.edited, e.original);
  assert.equal(e.offTable, { collection: 'director', invoice: 'lead' }[e.case] ?? null);
  assert.deepEqual([e.paths, e.views, e.negativeControls], [8, 33, 3]);
}

// Original eight first attempts plus forty additional combinations. Never count a first attempt twice.
const { extra } = sensitivity;
const hit = (r) => r.valid && r.signals.every(Boolean);
function checkBatch(batch, records, label) {
  digest(batch.receipt);
  assert.equal(batch.cached, 0);
  assert.equal(sum(records.map((r) => r.ms)), batch.elapsedMs);
  assert.equal(hash(records.map((r) => [label(r), r.request])), batch.checklist);
  // The request digest, not the eventual score, determined presentation order.
  const key = (r) => hash([batch.protocol, r.request]);
  const shuffled = [...records].sort((a, b) => key(a).localeCompare(key(b)));
  for (const [i, r] of shuffled.entries()) {
    assert.equal(r.code, i + 1);
    digest(r.request);
    digest(r.output);
    assert(positive(r.ms) && positive(r.outputTokens));
    assert.equal(typeof r.valid, 'boolean');
    if (r.valid) digest(r.compiled);
    else assert.deepEqual(r.signals, [null, null]);
    assert.equal(r.signals.length, 2);
    assert(r.signals.every((n) => n === null || (positive(n) && n <= 5)));
  }
}
assert.equal(
  sensitivity.protocol,
  'a32c791cb9edaf6bc11496479cbc0771320a9e23be6573d8f9c825a7b704fb03',
);
assert.equal(
  sensitivity.checklist,
  'b64eb0a3135739acda8d648dd514e59fd1e2f0f10f7158fa6fc2b559d39a3130',
);
assert.equal(extra.length, 40);
checkBatch(sensitivity, extra, (r) => [r.case, r.arm, r.seed].join('-'));
const attempts = [
  ...writing.filter((r) => r.arm !== 'bounded').map((r) => ({ ...r, seed: 211 })),
  ...extra,
];
assert.equal(new Set(attempts.map((r) => r.request)).size, 48);
const seeds = [211, 397, 601];
const factors = ['plan', 'objective', 'situation', 'interview'].map((arm) => {
  const batch = attempts.filter((r) => r.arm === arm);
  const results = rewrites.map(({ case: name }) => {
    const selected = batch.filter((r) => r.case === name);
    sameSet(
      selected.map((r) => r.seed),
      seeds,
    );
    return selected.filter(hit).length;
  });
  return {
    arm,
    valid: batch.filter((r) => r.valid).length,
    hits: sum(results),
    bySeed: seeds.map((seed) => batch.filter((r) => r.seed === seed && hit(r)).length).join('/'),
    byCase: results.join('/'),
    allThree: results.filter((n) => n === 3).length,
    medianMs: medianMs(batch),
  };
});
console.table(factors);
assert.deepEqual(
  factors.map((r) => [r.valid, r.hits, r.allThree]),
  [
    [12, 0, 0],
    [12, 0, 0],
    [12, 7, 2],
    [12, 6, 1],
  ],
);
times.push(...extra.map((r) => r.ms));
assert.equal(times.length, 143);
assert.equal(sum(times), 2844537);

// Reuse the 12 saved baselines without counting them as new requests.
assert.equal(hash(transfer), 'bcf9bc7ba82f6abe4578aa940c5a41a8c7d05f123933b597d39f8e470b493ec3');
assert.equal(transfer.baseline, hash(data));
assert.equal(transfer.protocol, 'ffd2f549771e8c883e782ddae7fc7c6e23e9401fc405068907f511a542e653d5');
assert.equal(
  transfer.checklist,
  '982b46b4c7b21bac1f424affadb92b9fd2f09a41faf2ee3ac8befc9346b34eca',
);
const changes = transfer.attempts;
assert.equal(changes.length, 20);
assert(changes.every((r) => r.valid));
checkBatch(transfer, changes, (r) =>
  [r.case, r.variant, r.revised ? 'revised' : 'original', r.seed].join('-'),
);
const drafts = [...writing, ...extra, ...changes];
assert.equal(new Set(drafts.map((r) => r.request)).size, 72);
const comparison = ['existing', 'fresh'].map((variant) => {
  const previous =
    variant === 'existing'
      ? attempts.filter((r) => r.arm === 'interview')
      : changes.filter((r) => r.variant === 'fresh' && r.revised === false);
  const revised = changes.filter((r) => r.variant === variant && r.revised === true);
  const pairs = [];
  for (const { case: name } of rewrites) {
    for (const seed of variant === 'existing' ? seeds : [211]) {
      const match = (r) => r.case === name && r.seed === seed;
      const before = previous.filter(match),
        after = revised.filter(match);
      assert.equal(before.length, 1);
      assert.equal(after.length, 1);
      pairs.push([hit(before[0]), hit(after[0])]);
    }
  }
  assert.equal(previous.length, pairs.length);
  assert.equal(revised.length, pairs.length);
  return {
    variant,
    pairs: pairs.length,
    original: previous.filter(hit).length,
    revised: revised.filter(hit).length,
    gains: pairs.filter(([a, b]) => !a && b).length,
    losses: pairs.filter(([a, b]) => a && !b).length,
    originalMs: medianMs(previous),
    revisedMs: medianMs(revised),
  };
});
console.table(comparison);
assert.deepEqual(
  comparison.map((r) => [
    r.pairs,
    r.original,
    r.revised,
    r.gains,
    r.losses,
    r.originalMs,
    r.revisedMs,
  ]),
  [
    [12, 6, 9, 3, 0, 44724, 46799.5],
    [4, 2, 4, 2, 0, 41002, 49086],
  ],
);
const repeated = changes.filter((r) => r.variant === 'existing');
assert(repeated.filter((r) => r.case === 'collection').every((r) => r.signals[0] && !r.signals[1]));
assert(repeated.filter(hit).every((r) => r.signals.every((n) => n === 1)));
times.push(...changes.map((r) => r.ms));
assert.equal(times.length, 163);
assert.equal(sum(times), 3736338);
console.log(
  'Passed: tier routing, citation arithmetic, scenario checks, eight negative controls, probes and',
  times.length,
  'calls (' + sum(times) + ' ms).',
);
console.log(
  'Not a replay of private model replies or an independent assessment of the reference or editorial judgements.',
);
