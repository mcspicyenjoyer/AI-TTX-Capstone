// Offline audit of the redacted application rerun. These hashes cannot replace
// opening the private snapshot, resolving every quotation and testing the UI.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { argv } from 'node:process';
import { URL } from 'node:url';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r', '');
const load = (name) => JSON.parse(read('../docs/evaluation/' + name + '-results.json'));
const hash = (text) => createHash('sha256').update(text).digest('hex');
const digest = (value) => assert.match(value, /^[0-9a-f]{64}$/);
const sum = (rows, key) => rows.reduce((total, r) => total + r[key], 0);
const different = (rows, key) => assert.equal(new Set(rows.map((r) => r[key])).size, rows.length);
const changed = (x, y) => [...x].filter((v, i) => v !== y[i]).length;
const data = load('orchid-app'),
  baseline = load('orchid-end-to-end');
const { inputs, runs, calls, comparisons, additional, development, browser, sensitivity } = data;
assert.equal(data.prior, hash(JSON.stringify(baseline)));
assert.equal(data.prototype, baseline.ledgerCode);
assert.equal(data.plan, baseline.planSha256);
assert.equal(data.questions, baseline.questions);
assert.equal(data.model, baseline.model);
assert.deepEqual(data.shards, baseline.shards);
assert.equal(data.server, baseline.server);
for (const group of [data.source, data.initial]) Object.values(group).forEach(digest);
if (argv.includes('--source')) {
  assert.equal(hash(read('orchid-report.mjs')), data.prototype);
  for (const [file, pin] of Object.entries(data.source)) {
    assert.match(file, /^(contracts|server|ui)\/[a-z-]+\.tsx?$/);
    assert.equal(
      hash(read('../src/' + file)),
      pin,
      file + ' differs from the measured implementation',
    );
  }
}
for (const key of ['protocol', 'first', 'final', 'comparison', 'sensitivityPlan'])
  digest(data[key]);
assert(data.sessions.every((s) => s.window === 24576 && s.experts === 34 && s.loadMs > 0));
const codes = ['points', 'invoice', 'session'];
const arms = ['normal', 'long', 'facilitator', 'stress'];
const run = (code, arm) => runs.find((r) => r.code === code && r.arm === arm);
const measurements = new Map(calls.map((c) => [c.key, c]));
assert.equal(calls.length, measurements.size);
const used = new Set();
function call(key) {
  const r = measurements.get(key);
  assert(r, key);
  used.add(key);
  return r;
}
for (const c of calls) {
  digest(c.request);
  digest(c.reply);
  for (const k of ['input', 'output', 'readMs', 'writeMs', 'reserve', 'ms']) assert(c[k] > 0);
  assert(c.input + c.reserve <= 24576 && c.output <= c.reserve);
  assert(c.ms + 2 >= c.readMs + c.writeMs, c.key);
}
function questions(row, n = 5) {
  assert.equal(row.text.length, n);
  row.text.forEach(digest);
  assert.match(row.labels, /^[PU]{5}$/);
}
assert.equal(inputs.length, 3);
assert.equal(runs.length, 12);
different(inputs, 'package');
different(runs, 'snapshot');
different(runs, 'delivery');
for (const code of codes) {
  const source = inputs.find((x) => x.code === code),
    old = baseline.inputs.find((x) => x.code === code);
  assert.equal(source.family, old.family);
  assert.equal(source.entries, 11);
  assert.equal(source.answers.length, 17);
  assert.equal(source.lines.length, 16);
  assert.equal(
    source.chars - old.chars,
    source.answers.reduce((s, a, i) => s + a - old.answerLengths[i], 0),
  );
  assert.deepEqual(source.extended, [4, 7, 9, 14, 15]);
  source.answers.forEach((length, i) =>
    source.extended.includes(i)
      ? assert(length > old.answerLengths[i])
      : assert.equal(length, old.answerLengths[i]),
  );
  for (const key of ['worksheet', 'profile', 'package']) digest(source[key]);
  for (const stage of ['intake', 'writing']) call('setup/' + code + '/' + stage);
  const normal = run(code, 'normal');
  for (const arm of arms) {
    const r = run(code, arm);
    const prior = baseline.runs.find(
      (v) => v.code === code && v.arm === (arm === 'long' ? 'long' : 'normal'),
    );
    for (const k of ['snapshot', 'delivery', 'script']) digest(r[k]);
    assert.equal(r.package, source.package);
    assert.equal(r.inboxes, 3);
    assert.equal(r.approvals, 8);
    assert.equal(r.limits, 25);
    assert.deepEqual(r.path, prior.path);
    assert.equal(r.choices.length, 3);
    for (const [position, expected, suggested] of r.choices) {
      assert(r.path.includes(position + expected));
      assert(['a', 'b', null].includes(suggested));
      call(arm + '/' + code + '/decision' + position);
    }
    for (const [key, n] of Object.entries({
      release: 8,
      response: 5,
      disposition: 8,
      closure: 8,
      'follow-up-selection': 3,
      interpretation: 3,
      completion: 1,
    }))
      assert.equal(r.counts[key], n);
    if (arm === 'normal' || arm === 'long') assert.deepEqual(r.lengths, prior.fieldLengths);
    assert.equal(r.lengths.length, 5);
    r.lengths.forEach((lengths, i) => {
      assert.equal(lengths.length, 5);
      assert(lengths.every((v) => v > 0 && v <= 3000));
      digest(r.team[i]);
      digest(r.record[i]);
      const paired = arm === 'long' && i + 1 === prior.changedRound;
      assert.equal(r.team[i] !== normal.team[i], paired);
      assert.equal(
        r.record[i] !== normal.record[i],
        paired || arm === 'facilitator' || arm === 'stress',
      );
      if (arm === 'facilitator' || arm === 'stress') {
        assert(lengths[3] > normal.lengths[i][3] && lengths[4] > normal.lengths[i][4]);
        if (arm === 'stress') assert.deepEqual(lengths.slice(3), [3000, 3000]);
      }
    });
    for (const variant of arm === 'stress' ? ['final'] : ['first', 'final']) {
      const a = r[variant];
      digest(a.hash);
      questions(a);
      assert(a.ready && !a.reviewed && a.assigned === 0);
      assert.equal(a.snapshot, r.snapshot);
      assert.equal(a.citations, 25);
      assert.deepEqual(a.checks, []);
      const c = call(arm + '/' + code + '/' + variant);
      assert.equal(c.reserve, 1600);
      assert(c.ms <= 300000);
      if (variant === 'final') assert.equal(a.future, 5);
    }
  }
}
assert.deepEqual([sum(inputs, 'edited'), sum(inputs, 'bodies')], [31, 28]);
const compare = (get, arm) => {
  let flips = 0,
    verbatim = 0;
  for (const code of codes) {
    const a = get(code, 'normal'),
      b = get(code, arm);
    flips += changed(a.labels, b.labels);
    verbatim += 5 - changed(a.text, b.text);
  }
  return [flips, verbatim];
};
const methods = {};
for (const kind of ['old', 'old-greedy', 'new-sampled']) {
  const at = (code, arm) =>
    comparisons.find((r) => r.kind === kind && r.code === code && r.arm === arm);
  methods[kind] = at;
  for (const code of codes)
    for (const arm of arms.slice(0, 3)) {
      const row = at(code, arm);
      questions(row);
      const c = call('compare/cross/' + kind + '/' + arm + '/' + code);
      if (kind === 'old' && arm !== 'facilitator') {
        const old = baseline.calls.find((q) => q.key === arm + '/' + code + '/ledger');
        assert.equal(c.request, old.request);
        const prior = baseline.runs.find((q) => q.arm === arm && q.code === code);
        assert.equal(
          row.labels,
          prior.reports.ledger.labels.map((v) => (v === 'strength' ? 'P' : 'U')).join(''),
        );
        assert(row.sameOldReply);
      }
    }
}
for (const row of comparisons.filter((r) => ['new-ceiling', 'blank'].includes(r.kind))) {
  questions(row, row.kind === 'blank' ? 2 : 5);
  call('compare/cross/' + row.kind + '/' + row.arm + '/' + row.code);
}
assert.equal(comparisons.length, 31);
assert.equal(additional.length, 12);
for (const a of additional) {
  assert(a.valid);
  questions(a);
  call('extra/' + a.arm + '/' + a.code);
}
methods.first = (code, arm) => run(code, arm).first;
methods.sampled = (code, arm) => additional.find((a) => a.code === code && a.arm === arm);
methods.final = (code, arm) => run(code, arm).final;
const matrix = Object.fromEntries(
  Object.entries(methods).map(([name, method]) => [
    name,
    [...compare(method, 'long'), ...compare(method, 'facilitator')],
  ]),
);
assert.deepEqual(matrix.old, [5, 0, 3, 0]);
assert.deepEqual(matrix['old-greedy'], [7, 1, 3, 0]);
assert.deepEqual(matrix['new-sampled'], [0, 9, 0, 3]);
assert.deepEqual(matrix.sampled, [0, 9, 0, 3]);
assert.deepEqual(matrix.first, [0, 7, 0, 4]);
assert.deepEqual(matrix.final, [0, 12, 0, 6]);
assert.deepEqual(compare(methods.final, 'stress'), [0, 4]);
assert.deepEqual(
  codes.map((code) => changed(run(code, 'normal').final.text, run(code, 'facilitator').final.text)),
  [1, 3, 5],
);
assert.equal(
  run('points', 'normal').final.text[2],
  hash('Who would check the conflicting receipts before crediting points?'),
);
assert.equal(
  run('points', 'stress').final.text[2],
  hash('Who would decide which of the two conflicting receipts should receive the points?'),
);
assert.equal(development.length, 4);
for (const { v, trials } of development) {
  assert.equal(trials.length, v === 'a4' ? 12 : 9);
  if (v !== 'a4') call('smoke/' + v);
  for (const t of trials) {
    const probe = call('diagnostics/' + v + '/' + t.arm + '/' + t.code);
    if (v === 'a4' && t.arm !== 'counterexample') {
      assert.equal(probe.request, call(t.arm + '/' + t.code + '/final').request);
      assert(t.savedLabelsMatch && t.matchedQuestions === 5);
    }
  }
}
assert.equal(browser.length, 3);
different(browser, 'code');
for (const b of browser) {
  const r = run(b.code, 'facilitator');
  const c = call('facilitator/' + b.code + '/final');
  assert(b.replayed === 5 && b.reloaded && b.visible === 'unapproved' && b.participant === 403);
  assert(b.quotes === 25 && b.fields === 25 && b.longest === 3000);
  assert.deepEqual(b.errors, []);
  assert.deepEqual(b.sizes, [1440, 390]);
  assert.equal(b.request, c.request);
  assert.equal(b.input, c.input);
  assert.equal(b.output, c.output);
  assert.equal(b.labels, r.final.labels);
  assert.deepEqual(b.text, r.final.text);
  assert.notEqual(b.snapshot, r.snapshot);
  assert.equal(b.entries.length, 10);
  b.entries.forEach((e, i) => {
    assert.equal(e.position, Math.floor(i / 2) + 1);
    assert.equal(e.key, i % 2 ? 'unresolvedGaps' : 'observations');
    assert.equal(e.n, r.lengths[e.position - 1][3 + (i % 2)]);
    assert.equal(e.atLimit, e.n === 3000);
  });
}
assert.equal(sensitivity.length, 15);
let targets = 0,
  other = 0,
  exact = 0;
for (const code of codes)
  for (let n = 1; n <= 5; n++) {
    const r = sensitivity.find((q) => q.code === code && q.n === n);
    const base = run(code, 'facilitator');
    assert(r.valid && r.before === base.final.labels && r.beforeHash === base.snapshot);
    assert.equal(r.request, call('contrast/' + code + '/' + n).request);
    digest(r.edit);
    assert.match(r.labels, /^[PU]{5}$/);
    const want = [...r.before];
    want[n - 1] = want[n - 1] === 'P' ? 'U' : 'P';
    assert.equal(r.expected, want.join(''));
    const correct = r.labels[n - 1] === want[n - 1];
    if (!correct) assert(code === 'invoice' && n === 4);
    targets += Number(correct);
    exact += Number(r.labels === r.expected);
    other += changed(r.before, r.labels) - Number(correct);
    for (const [i, label] of [...r.labels].entries()) {
      if (i !== n - 1 && label !== r.before[i]) assert(code === 'session' && i === 4);
    }
  }
assert.deepEqual([targets, other, exact], [14, 4, 10]);
assert.equal(calls.length, 163);
assert.equal(used.size, calls.length);
function rates(rows) {
  const n = sum(rows, 'output'),
    ms = sum(rows, 'ms');
  return {
    calls: rows.length,
    input: sum(rows, 'input'),
    output: n,
    seconds: ms / 1000,
    generated: +((n * 1000) / sum(rows, 'writeMs')).toFixed(2),
    elapsed: +((n * 1000) / ms).toFixed(2),
  };
}
const selected = calls.filter(
  (c) => /^(setup|facilitator)\//.test(c.key) && !c.key.endsWith('/first'),
);
assert.deepEqual(rates(selected), {
  calls: 18,
  input: 36348,
  output: 9062,
  seconds: 547.823,
  generated: 22.04,
  elapsed: 16.54,
});
const initialAndRevised = calls.filter((c) => /^(setup|facilitator)\//.test(c.key));
const allExercises = calls.filter(
  (c) => /^(setup|normal|long|facilitator|stress)\//.test(c.key) && !c.key.endsWith('/first'),
);
assert.equal(rates(initialAndRevised).seconds, 591.743);
assert.equal(rates(allExercises).calls, 54);
assert.equal(rates(allExercises).seconds, 1118.165);
if (argv.includes('--details')) {
  console.log(
    'Label changes, identical questions (out of 15): paired, then facilitator only',
    matrix,
  );
  console.table(
    Object.fromEntries(arms.map((a) => [a, rates(codes.map((c) => call(a + '/' + c + '/final')))])),
  );
  console.log('Longer notes including preparation', rates(selected));
  console.log('Longer notes including both draft requests', rates(initialAndRevised));
  console.log(
    'All copies, shared preparation counted once, revised draft only',
    rates(allExercises),
  );
  console.log('All timed requests including diagnostics', rates(calls));
}
console.log(
  'Checked',
  runs.length,
  'scripted copies,',
  sum(
    runs.map((r) => r.final),
    'citations',
  ),
  'final fields,',
  browser.length,
  'browser receipts and',
  calls.length,
  'timed calls.',
);
console.log(
  'One changed action:',
  targets,
  'of 15 target labels changed;',
  other,
  'of 60 other labels changed.',
);
