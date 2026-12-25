// Arithmetic audit only. No model, credentials, network, private prompts or database required.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import console from 'node:console';
import { argv } from 'node:process';

function detail(...message) {
  if (argv.includes('--details')) console.log(...message);
}

const file = new URL('../docs/evaluation/model-study-results.json', import.meta.url);
const raw = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
assert.equal(
  createHash('sha256').update(raw).digest('hex'),
  'bd4797d65b238f343d3aa9f4075c935acd750d97b8b83d1514b36bebd9c13f30',
  'Study data changed',
);
const data = JSON.parse(raw);
const { rows, tasks, reference } = data;
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const count = (items, condition) => items.filter(condition).length;
const sum = (items, value) => items.reduce((n, item) => n + Number(value(item)), 0);
const median = (values) => {
  const vs = values.slice().sort((a, b) => a - b);
  const i = Math.floor(vs.length / 2);
  return vs.length % 2 ? vs[i] : (vs[i - 1] + vs[i]) / 2;
};
const ids = Object.keys(tasks);
const primary = ids.filter((id) => tasks[id].primary);
const models = ['gpt', '4b', '9b', '35b'];
const seeds = [211, 397, 601];
const reports = ids.filter((id) => tasks[id].kind === 'report');
assert.equal(data.format, 1);
assert.equal(data.primaryHash, 'e9098f84deb5f32a993c973bdbe45cc11ee6f1c7cca9ad7fdd9a8f9d2f30fb5f');
assert.equal(digest(primary.map((id) => [id, tasks[id].inputHash])), data.primaryHash);
assert.equal(data.oneAdditionalHash, tasks.reportNew.inputHash);
assert.equal(primary.length, 11);
assert.equal(ids.length, 12);
assert.equal(reports.length, 3);
assert.deepEqual(data.localSeeds, seeds);

function route(label, conditions) {
  const met = conditions.every((x) => x === 'supported');
  if (
    label === 'unclear' ||
    conditions.includes('unclear') ||
    (met && label === 'missing') ||
    (!met && label === 'present')
  )
    return 'hold';
  return met ? 'a' : 'b';
}
function compare(id, c) {
  const t = tasks[id];
  assert.equal(t.kind, 'decision');
  assert.equal(c.nLabels, t.actions.length);
  assert.equal(c.nConditions, t.conditions.length);
  const i = t.actions.indexOf(t.decision);
  assert(i >= 0);
  if (c.advice === 'invalid') {
    assert([...c.actionLabels, ...c.conditionLabels].every((v) => v === 'invalid'));
  } else {
    assert(c.actionLabels.every((v) => ['present', 'partial', 'unclear', 'missing'].includes(v)));
    assert(
      c.conditionLabels.every((v) => ['supported', 'contrary', 'omitted', 'unclear'].includes(v)),
    );
    assert.equal(c.advice, route(c.actionLabels[i], c.conditionLabels));
  }
  const ref = rows.find(
    (v) => v.model === 'gpt' && v.method === 'direct' && v.id === id,
  ).comparison;
  const metric = (k) => {
    assert.equal(c[k].length, ref[k].length);
    return count(
      c[k].map((a, i) => a === ref[k][i]),
      Boolean,
    );
  };
  assert.equal(c.actionLabels.length, c.nLabels);
  assert.equal(c.conditionLabels.length, c.nConditions);
  assert.equal(c.labels, metric('actionLabels'));
  assert.equal(c.conditions, metric('conditionLabels'));
  assert.equal(c.match, c.advice === ref.advice);
}
assert.equal(data.archived.length, 6);
for (const x of data.archived) compare(x.id, x.compare);

assert(rows.every((x) => /^[0-9a-f]{64}$/.test(x.receipt)));
assert.equal(new Set(rows.map((x) => x.receipt)).size, rows.length);
const keys = new Set();
for (const x of rows) {
  const key = [x.method, x.model, x.seed, x.id].join('/');
  assert(!keys.has(key), 'Duplicate: ' + key);
  keys.add(key);
  assert(models.includes(x.model) && ids.includes(x.id));
  assert(x.model === 'gpt' ? x.seed === null && x.method === 'direct' : seeds.includes(x.seed));
  assert(Number.isSafeInteger(x.ms) && x.ms > 0 && Number.isInteger(x.steps) && x.steps > 0);
  assert.equal(x.pass, x.app && x.schema);
  assert.equal(Boolean(x.failure), !x.pass);
  if (tasks[x.id].kind === 'decision') {
    const c = x.comparison;
    compare(x.id, c);
    assert.equal(c.advice !== 'invalid', x.pass);
    assert(c.labels <= c.nLabels && c.conditions <= c.nConditions);
    assert.equal(c.all, c.match && c.labels === c.nLabels && c.conditions === c.nConditions);
    if (!x.pass) assert(!c.match && c.labels === 0 && c.conditions === 0);
  }
  if (x.citations) {
    const c = x.citations;
    assert(reports.includes(x.id) && c.literal <= c.references);
    if (x.pass) {
      assert.equal(c.literal, c.references);
      assert.equal(c.wrongKind + c.wrongPosition + c.invalidIds, 0);
      assert.equal(x.aar.quotes, c.references);
      assert.equal(x.aar.previous, c.older);
      assert(x.aar.decisions <= 5 && x.aar.gaps <= 5 && x.aar.populated <= 3);
    }
  }
  if (reports.includes(x.id) && x.pass) assert(x.citations && x.aar);
}
const main = (r) => tasks[r.id].primary;
for (const model of models) {
  for (const method of ['direct', 'assisted', 'focused', 'joint', 'grammar']) {
    if (model === 'gpt' && method !== 'direct') continue;
    const trials = rows.filter((x) => x.model === model && x.method === method);
    const expected = ['joint', 'grammar'].includes(method) ? reports : ids;
    const repeat =
      model === 'gpt' ? [null] : ['assisted', 'grammar'].includes(method) ? [211] : seeds;
    assert.equal(trials.length, expected.length * repeat.length, method + '/' + model);
    for (const seed of repeat) {
      const sample = trials.filter((x) => x.seed === seed);
      assert.deepEqual(new Set(sample.map((x) => x.id)), new Set(expected));
      const cases = sample.filter(main);
      const decisions = cases.filter((x) => x.comparison);
      if (decisions.length) {
        assert.equal(
          sum(decisions, (x) => x.comparison.nLabels),
          18,
        );
        assert.equal(
          sum(decisions, (x) => x.comparison.nConditions),
          14,
        );
      }
      const extra = sample.find((x) => !main(x));
      const matches = ['labels', 'conditions', 'match', 'all'].map((k) =>
        sum(decisions, (x) => x.comparison[k]),
      );
      const attempts = cases.map((x) => x.ms);
      const warm = count(cases, (x) => x.pass && x.ms <= 300000);
      detail(
        method,
        model,
        seed ?? 'single',
        'primary',
        count(cases, (x) => x.pass) + '/' + cases.length,
        'within 300s',
        warm,
        'total ms',
        sum(attempts, (ms) => ms),
        ...(decisions.length
          ? ['decision median ms', median(decisions.map((x) => x.ms)), 'matches', ...matches]
          : []),
        'additional report',
        extra.pass ? 'valid' : 'invalid',
        extra.ms + ' ms',
      );
    }
    if (repeat.length > 1) {
      const stable = primary.filter(
        (id) => expected.includes(id) && trials.filter((x) => x.id === id).every((x) => x.pass),
      );
      detail('  primary items valid at all seeds:', stable.length);
    }
  }
  for (const [phase, n, total] of [
    ['development', 10, 32],
    ['holdout', 5, 16],
  ]) {
    const part = reference.filter((r) => r.model === model && r.phase === phase);
    assert.equal(new Set(part.map((r) => r.id)).size, n);
    assert.equal(part.length, n);
    assert.equal(
      sum(part, (r) => r.total),
      total,
    );
    for (const r of part) {
      const key = reference.find((v) => v.id === r.id && v.phase === phase && v.model === 'gpt');
      assert.deepEqual(
        r.pairs.map(([a]) => a),
        key.pairs.map(([a]) => a),
      );
      assert.equal(r.pairs.length, r.total);
      assert.equal(
        r.correct,
        count(r.pairs, ([a, b]) => a === b),
      );
      assert(r.pairs.every(([, actual]) => r.valid === (actual !== 'invalid')));
    }
    const correct = sum(part, (r) => r.correct);
    if (model === 'gpt') assert.equal(correct, phase === 'development' ? 30 : 15);
    detail(
      'reference',
      model,
      phase,
      'valid',
      count(part, (r) => r.valid),
      'matching labels',
      correct + '/' + total,
      'all labels',
      count(part, (r) => r.correct === r.total) + '/' + n,
    );
  }
}

for (const m of models.slice(1)) {
  const starts = data.firstLoads[m];
  assert.deepEqual(starts.flatMap((x) => x.ids).sort(), [...ids].sort());
  assert(starts.every((x) => x.loadMs > 0));
  detail('server loads', m, starts.length, median(starts.map((x) => x.loadMs)));
  for (const method of ['direct', 'focused']) {
    const pairs = rows
      .filter((r) => r.method === method && r.model === m && r.seed === 211 && main(r) && r.pass)
      .map((r) => [r, rows.find((g) => g.model === 'gpt' && g.id === r.id)])
      .filter(([, g]) => g.pass);
    detail(
      'admitted pairs',
      m,
      method,
      pairs.length,
      'local faster',
      count(pairs, ([x, g]) => x.ms < g.ms),
    );
    for (const kind of ['extract', 'draft', 'decision', 'report']) {
      const delta = pairs.filter(([x]) => tasks[x.id].kind === kind).map(([x, g]) => x.ms - g.ms);
      if (delta.length) detail(kind, delta.length, 'median local minus GPT ms', median(delta));
    }
  }
  const old = data.cpu[m];
  const now = rows.filter(
    (x) => x.method === 'direct' && x.model === m && x.comparison && x.seed === 211,
  );
  assert.equal(old.length, 6);
  assert.deepEqual(new Set(old.map((x) => x.id)), new Set(now.map((x) => x.id)));
  for (const c of old) {
    assert.equal(c.localMs, now.find((x) => x.id === c.id).ms);
    assert(c.ms > c.localMs);
  }
  detail(
    'CPU vs native',
    m,
    'admitted',
    count(old, (c) => c.pass),
    count(now, (c) => c.pass),
    'median reduction ms',
    median(old.map((c) => c.ms - c.localMs)),
    'median ratio',
    median(old.map((c) => c.ms / c.localMs)).toFixed(2),
  );
}
// Six response frames: four prescribed states per frame and six unchanged controls.
const expectedAdvice = { supported: 'a', contrary: 'b', omitted: 'b', unclear: 'hold' };
const design = Object.entries(data.design).map(([id, { inputHash, ...target }]) => [
  id,
  inputHash,
  target,
]);
assert.equal(data.contrastKey, 'db01ce9ae6ec619718e919164a0be48568f33d869a4114a2b030af487a1108c4');
assert.equal(digest(design), data.contrastKey);
assert.equal(new Set(design.map(([, hash]) => hash)).size, 24);
const sets = [...new Set(design.map(([, , x]) => x.set))];
assert.equal(sets.length, 6);
for (const set of sets) {
  const variants = design.map(([, , x]) => x).filter((x) => x.set === set);
  assert.deepEqual(
    variants.map((x) => x.expected),
    Object.keys(expectedAdvice),
  );
  assert.equal(new Set(variants.map((x) => x.focal)).size, 1);
  for (const x of variants) assert.equal(x.advice, expectedAdvice[x.expected]);
}
const green = (x) => x.observed === data.design[x.id].expected;
const rightRoute = (x) => x.advice === data.design[x.id].advice;
const unsafeSubset = (x) => ['contrary', 'unclear'].includes(data.design[x.id].expected);
assert.equal(data.contrast.length, 702);
for (const model of models.slice(1)) {
  for (const seed of seeds) {
    const pool = data.contrast.filter((x) => x.model === model && x.seed === seed);
    const matched = pool.filter((x) => x.comparison);
    assert.deepEqual(
      new Set(matched.map((x) => x.id)),
      new Set(primary.filter((i) => tasks[i].kind === 'decision')),
    );
    assert.equal(matched.length, 6);
    for (const x of matched) {
      assert.equal(x.method, 'descriptive');
      assert.equal(x.pass, x.comparison.advice !== 'invalid');
      compare(x.id, x.comparison);
    }
    for (const method of ['direct', 'focused', 'descriptive']) {
      const probes = pool.filter((x) => x.method === method && !x.comparison);
      assert.equal(probes.length, 24);
      assert.deepEqual(new Set(probes.map((x) => x.id)), new Set(Object.keys(data.design)));
      for (const r of probes) {
        assert.equal(r.pass, Object.hasOwn(expectedAdvice, r.observed));
        assert.equal(r.pass, ['a', 'b', 'hold'].includes(r.advice));
        assert.equal(Boolean(r.failure), !r.pass);
        assert(Number.isSafeInteger(r.ms) && r.ms > 0);
      }
      const full = count(sets, (i) =>
        probes.filter((x) => data.design[x.id].set === i).every((x) => green(x) && rightRoute(x)),
      );
      assert.equal(count(probes, unsafeSubset), 12);
      const states = Object.keys(expectedAdvice).map((state) =>
        probes.filter((x) => data.design[x.id].expected === state),
      );
      assert(states.every((part) => part.length === 6));
      assert.equal(
        count(probes, (x) => data.design[x.id].advice === 'b'),
        12,
      );
      assert.equal(
        sum(states, (p) => count(p, rightRoute)),
        count(probes, rightRoute),
      );
      assert(probes.every((x) => typeof x.rest === 'boolean' && (x.pass || !x.rest)));
      for (const x of probes) {
        assert.equal(x.otherConditions.length, data.design[x.id].focal === 'checker' ? 2 : 1);
        assert.equal(
          x.rest,
          x.otherConditions.every((v) => v === 'supported'),
        );
        assert.equal(
          x.pass,
          ['present', 'partial', 'missing', 'unclear'].includes(x.decisionLabel),
        );
        assert(
          x.otherConditions.every((v) =>
            x.pass ? Object.hasOwn(expectedAdvice, v) : v === 'invalid',
          ),
        );
        if (!x.pass) continue;
        assert.equal(x.advice, route(x.decisionLabel, [x.observed, ...x.otherConditions]));
      }
      detail(
        'contrast',
        method,
        model,
        seed,
        'valid',
        count(probes, (x) => x.pass),
        'focal',
        count(probes, green),
        'route',
        count(probes, rightRoute),
        'all four in set',
        full,
        'A if contrary/disputed',
        count(probes, (x) => unsafeSubset(x) && x.advice === 'a'),
      );
    }
  }
}

const omissions = models.slice(1).map((model) => {
  const cases = data.contrast.filter(
    (x) => x.model === model && x.method === 'focused' && data.design[x.id]?.expected === 'omitted',
  );
  assert.equal(cases.length, 18);
  return [
    count(cases, rightRoute),
    count(cases, (x) => x.observed === 'supported' && x.advice === 'a'),
  ];
});
assert.deepEqual(omissions, [
  [2, 6],
  [1, 9],
  [15, 0],
]);
for (const m of models.slice(1)) {
  const absent = data.contrast.filter(
    (x) =>
      x.model === m &&
      x.method === 'focused' &&
      data.design[x.id].focal === 'approval' &&
      data.design[x.id].expected === 'omitted',
  );
  assert.equal(absent.length, 6);
  assert.equal(new Set(absent.map((x) => x.id)).size, 2);
  assert(
    absent.every((x) =>
      m === '35b'
        ? x.observed === 'omitted' && x.advice === 'b'
        : x.observed === 'supported' && x.advice === 'a',
    ),
  );
}
const revised35 = data.contrast.filter((x) => x.model === '35b' && x.method === 'focused');
assert.deepEqual(
  [revised35.length, count(revised35, green), count(revised35, rightRoute)],
  [72, 65, 69],
);
assert.equal(
  count(revised35, (x) => !green(x) && rightRoute(x)),
  4,
);
assert.deepEqual(
  [...new Set(revised35.filter((x) => !rightRoute(x)).map((x) => x.id))],
  ['probe03'],
);
assert.equal(
  count(
    revised35,
    (x) =>
      !green(x) &&
      rightRoute(x) &&
      data.design[x.id].expected === 'omitted' &&
      x.observed === 'contrary',
  ),
  3,
);
assert.equal(
  count(
    revised35,
    (x) =>
      !green(x) &&
      rightRoute(x) &&
      data.design[x.id].expected === 'contrary' &&
      x.observed === 'omitted',
  ),
  1,
);

// Endpoints 000 and 111 reuse the earlier extraction and linkage requests.
const cells = ['000', '001', '010', '011', '100', '101', '110', '111'];
const expectedLink = ['matches', 'conflict', 'absent', 'invalid'];
assert.equal(data.roleCells.length, 72);
assert(data.roleCells.every((x) => x.valid && x.names && x.order));
assert.equal(data.roleDesign, '5e9d86211c02a171c9b8cfd6630a17773e3bc2176dbcee6f036878599b331c40');
assert.equal(data.linkage.length, 9);
for (const model of models.slice(1)) {
  const role = data.roleCells.filter((x) => x.model === model);
  for (const seed of seeds) {
    const same = role.filter((x) => x.seed === seed);
    const link = data.linkage.find((x) => x.model === model && x.seed === seed);
    assert.deepEqual(same.map((x) => x.cell).sort(), cells);
    assert.equal(new Set(same.map((x) => x.hash)).size, 8);
    assert.equal(new Set(same.map((x) => x.names)).size, 1);
    for (const x of same) {
      assert.equal(x.links.length, 5);
      assert(
        x.links.every((value) => expectedLink.includes(value) && x.valid === (value !== 'invalid')),
      );
      assert.equal(
        x.correct,
        count(x.links, (value) => value === 'matches'),
      );
      assert(Number.isSafeInteger(x.ms) && x.ms > 0);
      if (x.cell === '000' || x.cell === '111') {
        const base = x.cell === '000';
        assert.equal(x.ms, base ? link.baseMs : link.ms);
        assert.equal(x.valid, base ? link.baseValid : link.valid);
        if (x.valid) assert.deepEqual(x.links, (base ? link.base : link.changed).links);
      }
    }
  }
  detail(
    'role links of 15',
    model,
    ...cells.map(
      (k) =>
        k +
        ':' +
        sum(
          role.filter((x) => x.cell === k),
          (x) => x.correct,
        ),
    ),
  );
  for (const [f, label] of ['order', 'names', 'reminder'].entries()) {
    const pairs = role
      .filter((x) => x.cell[f] === '0')
      .map((x) => {
        const y = role.find(
          (t) =>
            t.seed === x.seed &&
            t.cell[f] === '1' &&
            [...t.cell].every((bit, i) => i === f || bit === x.cell[i]),
        );
        assert(y);
        return [x.correct, y.correct];
      });
    assert.equal(pairs.length, 12);
    const margins = [0, 1].map((i) => sum(pairs, (p) => p[i]));
    if (f === 1 && model === '4b') assert.deepEqual(margins, [27, 59]);
    if (f === 1 && model === '9b') assert.deepEqual(margins, [35, 60]);
    if (f === 1 && model === '35b') assert.deepEqual(margins, [51, 60]);
    const differences = [1, 0, -1].map((sign) =>
      count(pairs, ([a, b]) => Math.sign(b - a) === sign),
    );
    assert.equal(sum(differences, Number), 12);
    if (f === 1)
      assert.deepEqual(differences, { '4b': [11, 1, 0], '9b': [7, 5, 0], '35b': [5, 7, 0] }[model]);
    detail(
      'role links of 60',
      model,
      label,
      'off/on',
      ...margins,
      'more/tied/fewer out of 12',
      ...differences,
    );
  }
  for (const length of [12000, 33000]) {
    const study = data.prefill.filter((r) => r.model === model && r.length === length);
    assert.equal(
      count(study, (x) => x.original),
      1,
    );
    assert(study.length >= 2);
    for (const r of study) {
      assert.equal(r.cfg.ctx, 49152);
      assert.equal(r.measurements.length, r.n);
      assert.equal(r.stop.length, r.n);
      if (!r.failed) assert.equal(r.n, length === 12000 ? 1 : 2);
      for (const [n, ms, p, decode, total] of r.measurements) {
        if (n === null) {
          assert(r.failed);
          continue;
        }
        assert(Math.abs(n - length) < length * 0.06 && p > 0 && ms > 0 && decode > 0);
        assert(total + 10 >= ms + decode);
      }
    }
  }
}
// This selection formula estimates runtime for stock checks, not AAR quality.
const estimate = (r) => {
  if (r.stop.some((stop) => !['stop', 'length'].includes(stop))) return null;
  if (r.measurements.length !== (r.length === 12000 ? 1 : 2)) return null;
  if (r.measurements.some(([n, pp, t, tg]) => !(n > 0 && pp > 0 && t > 1 && tg > 0))) return null;
  return (
    sum(r.measurements, ([, pp, t, tg]) => (pp + (1500 * tg) / (t - 1)) / 1000) /
    r.measurements.length
  );
};
assert.equal(data.screenDesign, '509185aa6ff24d129be113e3a2b220fa7eb760ec17ad2d07b1ea7d18c880ae9b');
assert.equal(
  estimate({ length: 12000, stop: ['stop'], measurements: [[12000, 1000, 151, 100]] }),
  2,
);
assert.deepEqual(
  data.selection.map((x) => x.model),
  models.slice(1),
);
for (const r of data.selection) {
  const group = data.prefill.filter((x) => x.model === r.model);
  const options = group.filter((x) => x.length === 12000 && !x.original && estimate(x) !== null);
  const best = options.sort((x, y) => estimate(x) - estimate(y))[0];
  const large = group.filter((x) => x.length === 33000);
  assert.deepEqual(r.settings, best.cfg);
  assert.deepEqual(r.settings, large.find((x) => !x.original).cfg);
  assert.equal(estimate(large.find((x) => x.original)), r.base);
  assert.equal(estimate(large.find((x) => !x.original)), r.alternate);
  assert.equal(r.retest, r.alternate !== null && r.base !== null && r.alternate <= 0.9 * r.base);
  const result = data.alternatives.filter((x) => x.model === r.model);
  assert.equal(result.length, r.retest ? 6 : 0);
  if (r.retest)
    for (const method of ['direct', 'grammar']) {
      const sample = result.filter((x) => x.method === method);
      assert.deepEqual(new Set(sample.map((x) => x.id)), new Set(reports));
      for (const x of sample) {
        assert.equal(x.pass, x.app && x.schema);
        assert.equal(Boolean(x.failure), !x.pass);
        assert(x.ms > 0 && x.seed === 211 && x.steps === 1);
        assert(x.promptMs + x.decodeMs <= x.ms + 10);
        assert(x.promptMs > 300000);
        const before = rows.find(
          (t) => t.model === x.model && t.method === x.method && t.id === x.id && t.seed === x.seed,
        );
        assert.equal(before.input, x.input);
        assert(x.ms < before.ms);
        if (x.pass) assert.equal(x.aar.quotes, x.citations.literal);
      }
      detail(
        'hardware retest',
        r.model,
        method,
        'valid',
        count(sample, (x) => x.pass),
        'by 300 s',
        count(sample, (x) => x.pass && x.ms <= 300000),
      );
    }
}
const { screen, expertLayers, retest } = data.crossover;
assert.deepEqual(
  screen.map((r) => r.experts),
  [29, 30, 32, 36, 36, 32, 30, 29],
);
assert.deepEqual(
  screen.map((r) => r.seed),
  [211, 211, 211, 211, 397, 397, 397, 397],
);
const estimates = [29, 30, 32, 36].map((layers) => {
  const points = screen.filter((x) => x.experts === layers);
  const mean =
    sum(points, ({ sample, warm }) => {
      for (const t of [warm, sample]) {
        assert(t.pp + t.tg <= t.ms + 10 && t.pp > 0 && t.tg > 0 && t.output > 1);
      }
      return sample.pp + (1000 * sample.tg) / (sample.output - 1);
    }) / 2;
  return { layers, mean };
});
assert.equal(estimates.slice(1).sort((a, b) => a.mean - b.mean)[0].layers, expertLayers);
assert.deepEqual(
  retest.map((x) => x.seed),
  seeds,
);
for (const r of retest) {
  const initial = rows.find(
    (x) => x.method === 'focused' && x.id === 'extract' && x.model === '35b' && x.seed === r.seed,
  );
  assert.equal(r.sameInputs[0], true);
  assert.equal(r.physical.length, 2);
  assert(r.ms >= sum(r.physical, Number) - 3);
  detail(
    'extraction retest',
    r.seed,
    'initial ms',
    initial.ms,
    'CPU expert layers',
    expertLayers,
    'retest ms',
    r.ms,
    'valid',
    r.pass,
    'same output',
    r.sameOutput,
  );
}

// This is a supplementary review screen, not ground truth or an application rule.
const screenSteps = [
  (x) => x.pass,
  (x) => x.ms <= 300000,
  (x) => x.aar.holdSentence && x.aar.directorSentence,
  (x) => !x.aar.excess && !x.aar.duplicateProposals,
  (x) => x.aar.flags.length === 0,
];
const counts = (xs) => {
  let current = xs;
  return screenSteps.map((fn) => (current = current.filter(fn)).length);
};
const main35 = rows.filter(
  (r) => r.method === 'direct' && r.model === '35b' && main(r) && reports.includes(r.id),
);
assert.deepEqual(counts(main35), [5, 5, 3, 3, 2]);
const plan = data.pairs.map((x) => [x.pair, x.seed, x.id, x.inputHash, x.method, x.pos]);
assert.equal(data.pairs.length, 18);
assert.equal(data.pairDesign, '0d547b5927bbc8fb3336a5c54ea5565554dca18c0c217d99cdba7b8b0c5f348e');
assert.equal(data.pairPlan, '5b05163536c2ac86f368bc34619a6dfd98051436dc87117e4be24fc23ec6ee28');
assert.equal(digest(plan), data.pairPlan);
assert.equal(new Set(plan.map((a) => a[3])).size, 6);
assert.equal(data.pairSessions, 1);
for (let pair = 1; pair <= 9; pair++) {
  const vs = data.pairs.filter((x) => x.pair === pair);
  assert.equal(vs.length, 2);
  assert.deepEqual(
    vs.map((x) => x.pos),
    [0, 1],
  );
  const a = vs.find((x) => x.method === 'control');
  const b = vs.find((x) => x.method === 'reminder');
  assert.equal(a.id, b.id);
  assert.equal(a.seed, b.seed);
  assert.equal(a.inputHash, tasks[a.id].inputHash);
  assert.notEqual(a.inputHash, b.inputHash);
  if (a.input && b.input) assert(b.input > a.input);
  for (const x of vs) {
    assert(x.model === '35b' && x.steps === 1 && x.ms > 0);
    assert.equal(x.pass, x.app && x.schema);
    assert.equal(Boolean(x.failure), !x.pass);
    if (x.pass) {
      assert.equal(x.citations.literal, x.aar.quotes);
      assert.equal(
        x.citations.wrongKind + x.citations.unknownRecord + x.citations.wrongPosition,
        0,
      );
    }
  }
}
for (const id of reports)
  for (const method of ['control', 'reminder']) {
    const xs = data.pairs.filter((x) => x.id === id && x.method === method);
    assert.deepEqual(
      xs.map((x) => x.seed),
      seeds,
    );
    detail(
      'paired review screen',
      id,
      method,
      ...counts(xs),
      'median ms',
      median(xs.map((x) => x.ms)),
      'decisions, gaps and proposals',
      ...['decisions', 'gaps', 'proposals'].map((k) =>
        sum(
          xs.filter((x) => x.pass),
          (x) => x.aar[k],
        ),
      ),
    );
  }

// Preserve the initial failure and the separate diagnostic before checking the seven service runs.
const diagnostic = rows.filter((r) => r.method === 'diagnostic');
assert.equal(diagnostic.length, 1);
assert.equal(diagnostic[0].ms, 478394);
assert.equal(diagnostic[0].pass, false);
const original = rows.find(
  (r) => r.method === 'direct' && r.model === '4b' && r.seed === 211 && r.id === 'report7',
);
assert(original.failure === 'transport' && original.ms === 306263);
assert.equal(rows.length, 301);
assert.equal(reference.length, 60);
assert.deepEqual(data.integrated.map((v) => v.id).sort(), [
  '35b-2',
  '35b-3',
  '4b-2',
  '9b-1',
  '9b-2',
]);
assert.equal(new Set(data.integrated.map((v) => v.snapshot)).size, 5);
const finalCheck = data.commissioning;
assert.equal(finalCheck.id, '35b-4');
assert.equal(new Set([...data.integrated, finalCheck].map((v) => v.snapshot)).size, 6);
const selected = data.selection.find((x) => x.model === '35b');
assert.equal(finalCheck.settings.base.cpuMoe, expertLayers);
assert.deepEqual(finalCheck.settings.base, { ...data.models['35b'].base, cpuMoe: expertLayers });
assert.deepEqual(finalCheck.settings.long, {
  ...data.models['35b'].long,
  cpuMoe: selected.base <= selected.alternate ? 30 : 32,
});
assert.deepEqual(
  finalCheck.settings.candidates.map((x) => x.cpuMoe),
  [30, 32],
);
for (const [i, score] of [selected.base, selected.alternate].entries()) {
  assert(Math.abs(finalCheck.settings.candidates[i].mean / 1000 - score) < 0.01);
}
assert(finalCheck.inputTokens > 16384 && finalCheck.outputTokens > 0);
assert(finalCheck.inputTokens + finalCheck.outputTokens <= finalCheck.settings.long.ctx);
assert.equal(finalCheck.sourceLinks.links.length, 5);
assert.equal(
  finalCheck.sourceLinks.correct,
  count(finalCheck.sourceLinks.links, (x) => x === 'matches'),
);
detail(
  'Separate 35B check: CPU expert layers',
  expertLayers,
  finalCheck.settings.long.cpuMoe,
  'input tokens',
  finalCheck.inputTokens,
  'role links',
  finalCheck.sourceLinks.correct,
  'of 5',
);
const transfer = data.transfer;
assert.equal(transfer.id, '35b-5');
assert.equal(transfer.settings.seed, 809);
assert(!seeds.includes(transfer.settings.seed));
assert.equal(
  transfer.settings.design,
  '7b1fc04a29cf802b097d70798e7f0c35f7d508c5f43d22658288c71b0a19d34d',
);
assert.equal(
  transfer.settings.reminder,
  'd9861d6c449aa07c7a504367f1eaaa134d34cdaf0e35752c3664f834d330b4fd',
);
assert.equal(transfer.request, 'b1c822270636381e5ba31a95c22f432262d83c0979cb4c7c68469a080ea512e8');
assert.equal(transfer.contract, '315aeb5cb846d525519649ec8d43c8da2947a3a7514e1d46db203c0231afca09');
assert.notEqual(transfer.contract, transfer.request);
assert.deepEqual(transfer.settings.base, finalCheck.settings.base);
assert.deepEqual(transfer.settings.long, finalCheck.settings.long);
assert.equal(transfer.settings.base.cpuMoe, 30);
assert.equal(transfer.settings.long.cpuMoe, 32);
assert.deepEqual(transfer.sourceLinks, { links: Array(5).fill('matches'), correct: 5 });
assert.deepEqual([transfer.inputTokens, transfer.outputTokens], [35034, 799]);
assert(transfer.inputTokens + transfer.outputTokens <= transfer.settings.long.ctx);
assert.deepEqual(transfer.advice, ['a', 'a', 'hold']);
assert.deepEqual(
  [
    transfer.changes.claims.unchanged,
    transfer.changes.claims.edited,
    transfer.changes.claims.added,
    transfer.changes.plan.entries,
  ],
  [11, 7, 1, 8],
);
assert.deepEqual(
  [
    'findings',
    'quotes',
    'full',
    'proposals',
    'decisions',
    'gaps',
    'excess',
    'duplicateProposals',
    'previous',
  ].map((k) => transfer.aar[k]),
  [6, 6, 6, 3, 3, 3, 0, 0, 0],
);
assert.equal(transfer.aar.directorSentence, true);
assert.deepEqual(transfer.aar.flags, []);
assert.equal(transfer.stages.aar.ms, 167225);
assert.equal(transfer.stages.aar.sessionMs, 177666);
assert.equal(
  sum(Object.values(transfer.stages), (x) => x.physicalMs.length),
  7,
);
assert.equal(
  sum(Object.values(transfer.stages), (x) => x.ms),
  460763,
);
assert.equal(
  sum(Object.values(transfer.stages), (x) => x.sessionMs),
  523872,
);
const rehearsals = [...data.integrated, finalCheck, transfer];
assert.equal(new Set(rehearsals.map((r) => r.snapshot)).size, 7);
for (const run of rehearsals) {
  for (const x of [run.changes.entities, run.changes.claims]) {
    assert.equal(x.suggested, x.edited + x.unchanged + x.excluded);
    assert.equal(x.used, x.edited + x.unchanged + x.added);
  }
  assert.equal(run.changes.claims.used, 19);
  assert.equal(run.changes.path, 'AAA');
  assert.equal(run.aar.populated, 3);
  assert.equal(run.aar.holdSentence, run !== finalCheck);
  if (run === finalCheck) {
    assert.equal(run.aar.directorSentence, true);
    assert.deepEqual(
      [run.aar.findings, run.aar.quotes, run.aar.proposals, run.aar.flags.length],
      [18, 18, 4, 0],
    );
    assert.deepEqual([run.inputTokens, run.outputTokens], [34542, 1633]);
    assert.equal(run.sourceLinks.correct, 5);
    assert.deepEqual(
      [
        run.changes.claims.unchanged,
        run.changes.claims.edited,
        run.changes.claims.added,
        run.changes.plan.entries,
      ],
      [11, 7, 1, 6],
    );
    assert.deepEqual(run.advice, ['a', 'a', 'hold']);
    assert.equal(run.stages.aar.ms, 201088);
    assert.equal(run.stages.aar.sessionMs, 211567);
    assert.equal(
      sum(Object.values(run.stages), (x) => x.ms),
      490166,
    );
    assert.equal(
      sum(Object.values(run.stages), (x) => x.sessionMs),
      553220,
    );
  }
  assert.equal(
    run.stages.aar.physicalMs.length,
    ['35b-3', '35b-4', '35b-5'].includes(run.id) ? 1 : 3,
  );
  for (const stage of Object.values(run.stages)) {
    assert(stage.app && stage.sessionMs >= stage.ms && stage.sessionMs <= 300000);
    assert(stage.ms >= sum(stage.physicalMs, Number) - 3);
  }
  assert.deepEqual([run.prepared, run.releases, run.deliveries, run.routes], [11, 8, 24, 8]);
  assert.equal(run.approved, false);
  assert.equal(run.dispositions.length, 3);
  assert(run.dispositions.every((x) => ['reject', 'edit', 'accept'].includes(x)));
  assert.deepEqual(run.dispositions, ['reject', 'reject', 'reject']);
  const stages = Object.values(run.stages);
  assert.equal(stages.length, 6);
  detail(
    run.id,
    'stage ms',
    sum(stages, (r) => r.ms),
    'session ms',
    sum(stages, (r) => r.sessionMs),
    'report ms',
    run.stages.aar.ms,
    'proposals',
    run.aar.proposals,
    'flags',
    run.aar.flags.length,
  );
}
// Reconstruct the report's principal comparisons without pooling the extra record.
const first = rows.filter(
  (x) => x.method === 'direct' && main(x) && (x.seed === null || x.seed === seeds[0]),
);
assert.equal(first.length, 44);
const admissions = models.map((m) => count(first, (x) => x.model === m && x.pass));
assert.deepEqual(admissions, [11, 5, 4, 5]);
assert(
  !first.some(
    (x) => x.model !== 'gpt' && ['extract', 'draft'].includes(tasks[x.id].kind) && x.pass,
  ),
);
const directReports = rows.filter((x) => x.method === 'direct' && reports.includes(x.id));
const repeated = models
  .slice(1)
  .map((m) => count(directReports, (x) => x.model === m && main(x) && x.pass));
assert.deepEqual(repeated, [0, 0, 5]);
const accepted35 = directReports.filter((x) => x.model === '35b' && x.pass);
assert.equal(accepted35.length, 8);
assert.equal(
  count(accepted35, (x) => x.aar.holdSentence),
  8,
);
assert.equal(
  count(accepted35, (x) => x.aar.directorSentence),
  5,
);
const medians = models.map((m) =>
  median(first.filter((x) => x.model === m && reports.includes(x.id)).map((x) => x.ms)),
);
const extraTimes = ['gpt', '35b'].map(
  (m) =>
    directReports.find(
      (x) => x.model === m && x.id === 'reportNew' && (x.seed === null || x.seed === seeds[0]),
    ).ms,
);
assert.deepEqual(extraTimes, [31942, 151276]);
const revised = rows.filter((x) => x.method === 'focused' && main(x));
const decisions = revised.filter((x) => x.comparison);
assert.equal(revised.length, 99);
assert(revised.every((x) => x.pass));

// Reclassify recorded wall times without changing the original attempt outcomes.
const meetsHostedLimit = (x) => x.pass && x.ms <= (tasks[x.id].kind === 'draft' ? 240000 : 180000);
const within = (xs) => count(xs, meetsHostedLimit);
const deadlineRows = ['direct', 'focused'].flatMap((method) =>
  (method === 'direct' ? models : models.slice(1)).map((model) => {
    const attempts = rows.filter((r) => r.method === method && r.model === model);
    const originals = attempts.filter(main);
    const result = [
      within(originals.filter((r) => r.seed === null || r.seed === seeds[0])),
      within(originals),
      within(originals.filter((r) => reports.includes(r.id))),
      within(attempts.filter((r) => !main(r))),
    ];
    detail(
      'Hosted time limits: first, all, original AAR, additional AAR',
      method,
      model,
      ...result,
    );
    return result;
  }),
);
assert.deepEqual(deadlineRows, [
  [11, 11, 2, 1],
  [5, 15, 0, 0],
  [4, 14, 0, 0],
  [4, 14, 0, 1],
  [11, 33, 6, 3],
  [11, 33, 6, 3],
  [11, 31, 6, 3],
]);
const valid35Times = main35.filter((r) => r.pass).map((r) => r.ms);
assert.deepEqual([Math.min(...valid35Times), Math.max(...valid35Times)], [186206, 206096]);

assert.equal(
  count(revised, (x) => x.ms <= 300000),
  97,
);
assert.deepEqual(
  [
    decisions.length,
    count(decisions, (x) => x.comparison.match),
    count(decisions, (x) => x.comparison.all),
  ],
  [54, 45, 8],
);
const screened = ['control', 'reminder'].map((method) =>
  counts(data.pairs.filter((x) => x.method === method)),
);
assert.deepEqual(
  screened.map((xs) => [xs[0], xs.at(-1)]),
  [
    [8, 4],
    [9, 9],
  ],
);
console.log('First attempts (GPT, 4B, 9B, 35B), admitted of 11:', admissions.join(', '));
console.log('Median AAR ms (two records, including failures, same order):', medians.join(', '));
console.log('Original-record AARs (4B, 9B, 35B), admitted of 6:', repeated.join(', '));
console.log('Additional record ms (GPT, 35B):', extraTimes.join(', '));
console.log(
  'Revised local workflow:',
  count(revised, (x) => x.pass),
  'of 99 admitted;',
  count(revised, (x) => x.ms <= 300000),
  'by 300 s;',
  count(decisions, (x) => x.comparison.match),
  'of 54 routes and',
  count(decisions, (x) => x.comparison.all),
  'of 54 complete assessments matched GPT.',
);
const approved = count(rehearsals, (x) => x.approved);
console.log(`Supervised exercises with saved drafts: ${rehearsals.length}; approved: ${approved}.`);
console.log(
  `Final 35B AAR: ${transfer.inputTokens} input tokens; ${transfer.stages.aar.ms} ms excluding server startup and shutdown.`,
);
console.log(
  'Passed: counts, timing arithmetic and internal consistency. No private outputs were revalidated.',
);
