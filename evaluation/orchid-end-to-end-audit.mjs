// Redacted receipts only. To recheck actual quotations or permissions, use the private stores.
import assert from 'node:assert/strict';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { argv } from 'node:process';
import { URL } from 'node:url';
import { decisions } from '../src/contracts/generation.ts';
import { AnswerIntakeSchema, CreateIntakeSchema } from '../src/contracts/intake.ts';
import { DispositionRequestSchema, ResponseRequestSchema } from '../src/contracts/outcomes.ts';
import { ProfileSchema } from '../src/contracts/profile.ts';
import { parseSource } from '../src/server/intake-parsers.ts';
import { readStored } from '../src/server/validation.ts';
import { orchidReport } from './orchid-report.mjs';

const load = (name) =>
  JSON.parse(
    readFileSync(new URL('../docs/evaluation/' + name + '.json', import.meta.url), 'utf8'),
  );
const data = load('orchid-end-to-end-results');
const prior = load('irp-benchmark-results');
const hash = (item) => createHash('sha256').update(JSON.stringify(item)).digest('hex');
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const distinct = (values) => assert.equal(new Set(values).size, values.length);
const digest = (value) => assert.match(value, /^[0-9a-f]{64}$/);
const { inputs, runs, calls, interviews } = data;
const main = runs.filter((record) => record.arm === 'normal');
const paired = runs.filter((record) => record.arm === 'long');
const stress = runs.filter((record) => record.arm === 'ceiling');
const families = {
  points: 'suspected-ransomware-file-unavailability',
  invoice: 'payment-request-fraud',
  session: 'supplier-access-data-theft',
};
const codes = Object.keys(families);

// Pin the measured study independently of indentation, then recalculate its reported denominators.
assert.equal(hash(data), '938f972cabdfb26027fb23e73fc633e84fffc2d716304a1d993a43579aa35fcd');
assert.equal(data.questions, hash(prior.questions));
assert.equal(prior.questions.length, 17);
assert.equal(data.planSha256, prior.reader.orchid.hash);
assert.deepEqual(data.shards, prior.weights);
assert.equal(data.server, prior.server);
const ledger = readFileSync(new URL('./orchid-report.mjs', import.meta.url), 'utf8').replaceAll(
  '\r',
  '',
);
assert.equal(createHash('sha256').update(ledger).digest('hex'), data.ledgerCode);
assert(prior.capstone.startsWith(data.app) && prior.explorer.startsWith(data.explorer));
for (const list of [inputs, main, paired, stress])
  assert.deepEqual(list.map((r) => r.code).sort(), [...codes].sort());
distinct(inputs.map((r) => r.approvedPackageHash));
distinct(inputs.map((r) => r.interviewHash));
distinct(runs.map((r) => r.snapshotHash));
distinct(calls.map((r) => r.key));
distinct(calls.map((r) => r.raw));
assert.equal(sum(data.sessions, 'calls'), calls.length);
assert(data.sessions.filter((s) => s.aborted).every((s) => s.calls === 0));
for (const row of calls) {
  digest(row.request);
  digest(row.raw);
  assert(row.prompt_n > 0 && row.predicted_n > 0 && row.predicted_n <= row.reserve);
  assert(row.prompt_n + row.reserve <= row.window);
  assert([24576, 49152].includes(row.window) && row.cache === 0 && row.finish === 'stop');
  assert(row.ms > 0 && row.prompt_ms > 0 && row.predicted_ms > 0);
}
const used = new Set();
function call(key, kind) {
  const row = calls.find((r) => r.key === key);
  assert.equal(row?.kind, kind, key);
  assert(!used.has(key));
  used.add(key);
  return row;
}
for (const r of inputs) {
  assert.equal(r.family, families[r.code]);
  assert.equal(r.questions, 17);
  assert.equal(r.tier, 'Performer');
  assert.equal(r.answerLengths.length, 17);
  assert(r.answerLengths.every((n) => n > 0));
  assert.equal(r.lines.length, 16);
  assert.equal(r.notes.length, 16);
  assert.deepEqual(r.lines.slice(5, 7), [0, 0]);
  assert(r.lines.every((n) => Number.isInteger(n) && n >= 0 && n <= prior.reader.orchid.passages));
  assert.equal(r.heading, r.lines.filter((n) => n === 1).length);
  assert.equal(
    Object.values(r.review).reduce((n, x) => n + x, 0),
    r.lines.filter(Boolean).length,
  );
  assert.equal(r.atLimit, r.notes.filter((n) => n === 210).length);
  assert(r.bodyEdited <= r.edited && r.edited <= r.entries);
  assert.equal(r.entries, 11);
  assert.equal(r.participants, 3);
  call('setup/' + r.code + '/intake', 'intake');
  call('setup/' + r.code + '/writing', 'writing');
  const pair = interviews.filter((i) => i.code === r.code);
  assert.deepEqual(pair.map((i) => i.size).sort(), ['extra', 'natural', 'normal']);
  for (const i of pair) {
    const extra = i.size === 'extra';
    assert.equal(i.chars, extra ? 20000 : r.chars + (i.size === 'natural' ? 767 : 0));
    assert.equal(i.q7 - r.answerLengths[7], i.chars - r.chars);
    assert.equal(i.units, Math.ceil(i.chars / 3500));
    const base = 'intake-probe/' + i.size + '/' + i.code;
    if (extra) call(base + '/compare', 'extended-intake');
    call(base + '/direct', 'intake-lookup');
    assert.equal(Object.keys(i.hits).length, 4);
  }
}
assert.equal(inputs.find((r) => r.code === 'invoice').heading, 14);
assert.equal(sum(inputs, 'edited'), 31);
assert.equal(sum(inputs, 'bodyEdited'), 28);
for (const r of runs) {
  const { code, arm, counts, path, fieldLengths, decisions } = r;
  const base = arm + '/' + code + '/';
  const p = inputs.find((row) => row.code === code);
  assert.equal(r.packageHash, p.approvedPackageHash);
  digest(r.snapshotHash);
  digest(r.ledgerHash);
  assert.deepEqual(
    [
      r.approvals,
      r.inboxes,
      counts.release,
      counts.response,
      counts.disposition,
      counts.closure,
      counts.completion,
      counts['follow-up-selection'],
    ],
    [8, 3, 8, 5, 8, 8, 1, 3],
  );
  assert.equal(fieldLengths.length, 5);
  assert(fieldLengths.every((row) => row.length === 5 && row.every((n) => n > 0 && n <= 3000)));
  const paths = {
    points: '1 2 2a 3 3b 4 5 5a',
    invoice: '1 2 2a 3 4 4b 5 5a',
    session: '1 2 2a 3 4 4a 5 5b',
  };
  assert.equal(path.join(' '), paths[code]);
  if (arm === 'ceiling') {
    assert.equal(decisions.length, 0);
    assert(fieldLengths.flat().every((n) => n === 3000));
    for (const b of Object.values(r.preflight))
      assert.equal(b.room, b.window - b.tokens - b.reserve);
    assert(r.preflight.aar.room < 0);
    assert(!calls.some((row) => row.key === base + 'aar'));
  } else {
    digest(r.scriptHash);
    const other = main.find((row) => row.code === code);
    if (arm === 'long') {
      const changed = other.fieldLengths.map((fields, i) =>
        fields.map((n, j) => (i === r.changedRound - 1 && [0, 3].includes(j) ? 3000 : n)),
      );
      assert.deepEqual(fieldLengths, changed);
      assert.notEqual(r.scriptHash, other.scriptHash);
    }
    assert.equal(decisions.length, 3);
    assert.equal(counts.interpretation, 3);
    assert.deepEqual(
      decisions.map((d) => d.position + d.script),
      path.filter((k) => k.length === 2),
    );
    for (const d of decisions) {
      assert(d.saved && !d.used);
      assert.equal(
        d.status,
        d.model === null ? 'abstain' : d.model === d.script ? 'same' : 'opposite',
      );
      call(base + 'decision' + d.position, 'interpretation');
    }
    for (const method of ['full', 'focused']) {
      call(base + 'direct-' + method, method + '-lookup');
      assert.equal(Object.keys(r.lookups[method]).length, 4);
    }
    assert.deepEqual(Object.keys(r.reports), ['aar', 'focused', 'ledger']);
  }
  for (const [method, report] of Object.entries(r.reports)) {
    const receipt = call(base + method, method);
    assert.equal(report.snapshotHash, r.snapshotHash);
    assert.equal(report.assigned, 0);
    assert.equal(report.reviewed, false);
    digest(report.draftHash);
    if (report.status === 'ready') {
      assert(report.valid && receipt.ms <= 300000);
      const s = report.content;
      for (const positions of [s.positions, s.fullActions, s.fullGaps]) {
        distinct(positions);
        assert(positions.every((n) => n >= 1 && n <= 5));
      }
      assert(s.fullActions.every((n) => s.positions.includes(n)));
      assert(s.strengths + s.improvements <= s.citations);
      if (method === 'ledger') {
        assert.equal(s.citations, 25);
        assert.equal(s.fullActions.length, 5);
        assert.equal(s.fullGaps.length, 5);
        assert(s.lastAction && s.lastNote);
        assert.equal(report.labels.length, 5);
        assert(report.labels.every((x) => ['strength', 'improvement'].includes(x)));
        assert.equal(report.labels.filter((x) => x === 'strength').length, s.strengths);
      }
    } else assert.equal(report.status, 'failed');
  }
}
for (const code of codes) {
  const singles = data.singleChanges.filter((s) => s.code === code);
  assert.deepEqual(singles.map((s) => s.field).sort(), ['actions', 'observation']);
  for (const s of singles) {
    call('isolate/' + code + '/' + s.field, 'one-field');
    assert.equal(Object.keys(s.hits).length, 4);
  }
}
assert.equal(used.size, calls.length);
const changed = paired.flatMap((p) => {
  const same = main.find((r) => p.code === r.code);
  return p.reports.ledger.labels.flatMap((v, i) =>
    v === same.reports.ledger.labels[i]
      ? []
      : [{ code: p.code, position: i + 1, edited: i + 1 === p.changedRound }],
  );
});
assert.equal(changed.length, 5);
assert.equal(changed.filter((r) => !r.edited).length, 4);

// Run current application limits, not just the numbers saved in the file.
const test = (schema, n, wrap) => {
  const value = 'a'.repeat(n);
  readStored(schema, wrap(value));
  assert.throws(() => readStored(schema, wrap(value + 'x')), /Invalid stored/);
};
for (const key of Object.keys(AnswerIntakeSchema.properties.answers.properties))
  test(AnswerIntakeSchema.properties.answers, 160, (v) => ({ [key]: v }));
test(CreateIntakeSchema, 300, (exerciseAim) => ({
  commandId: 'test',
  synthetic: true,
  organisationName: 'Practice',
  exerciseAim,
}));
test(ProfileSchema.properties.exerciseNotes, 240, (detail) => [
  { topic: 'priority', status: 'reported', detail },
]);
const request = { idempotencyKey: 'test', expectedRunRevision: 1, releaseId: 'test' };
for (const key of ['actions', 'rationale', 'informationRequests'])
  test(ResponseRequestSchema, 3000, (v) => ({
    ...request,
    previousResponseId: null,
    actions: 'a',
    rationale: 'r',
    informationRequests: 'i',
    [key]: v,
  }));
for (const key of ['observations', 'unresolvedGaps'])
  test(DispositionRequestSchema, 3000, (v) => ({
    ...request,
    responseId: 'test',
    observations: 'o',
    unresolvedGaps: 'g',
    decision: 'reviewed',
    [key]: v,
  }));
const content = 'a'.repeat(19997) + 'end';
const source = await parseSource({ format: 'guided', content });
assert.equal(source.units.map((u) => u.text).join(''), content);
await assert.rejects(() => parseSource({ format: 'guided', content: content + 'x' }), /20,000/);
assert.equal(Object.keys(data.browser.rejected).length, 12);
assert(Object.values(data.browser.rejected).every((code) => code === 400));
for (const [key, limit] of Object.entries({
  aim: 300,
  guidedService: 160,
  written: 20000,
  actions: 3000,
  observations: 3000,
  unresolved: 3000,
})) {
  const field = data.browser.result[key];
  assert.equal(field.len, limit);
  assert(field.last && !field.extraKeyAccepted && field.bulkAdded === 0);
  if (!['aim', 'guidedService'].includes(key)) assert.equal(field.saved, true);
}

// A separate, invented record exercises the actual adapter without disclosing the rehearsals.
function checkReportBinding() {
  const records = [];
  function add(id, kind, position = null, values = { note: 'Fixture only' }) {
    const fields = Object.entries(values).map(([label, value]) => ({
      label,
      value,
      citations: [id],
    }));
    records.push({ id, kind, position, fields, revision: null, actorId: null, recordedAt: null });
  }
  add('example', 'boundary');
  add('run', 'run');
  add('package', 'package');
  const action = 'a'.repeat(2995) + ' hold';
  const example = {};
  for (const n of [1, 2, 3, 4, 5]) {
    add('main-' + n, 'release', n, { note: 'Not a decision.' });
    if (n === 1) add('old', 'response', 1, { actions: 'Superseded version' });
    add('reply-' + n, 'response', n, {
      actions: action,
      rationale: 'Uncertain.',
      informationRequests: 'Who checks?',
    });
    add('d-' + n, 'disposition', n, {
      decision: 'reviewed',
      responseId: 'reply-' + n,
      observations: 'o'.repeat(2995) + ' wait',
      unresolvedGaps: 'Not confirmed.',
    });
    add('c-' + n, 'closure', n, { dispositionId: 'd-' + n });
    if ([2, 3, 5].includes(n)) {
      add('follow-' + n, 'release', n);
      add('note-' + n, 'disposition', n, {
        decision: 'reviewed',
        responseId: '[no response required]',
        observations: 'Read only.',
      });
      add('close-' + n, 'closure', n, { dispositionId: 'note-' + n });
    }
    example['round' + n] = { decision: 'improvement', nextCheck: 'What check would confirm this?' };
  }
  add('done', 'completion');
  const objectives = decisions.map((id, i) => ({
    id,
    text: 'Example',
    positions: [[1, 2], [3], [4, 5]][i],
  }));
  const report = {
    id: 'example',
    version: 'app-record-report-1',
    runId: 'run',
    ownerId: 'operator',
    createdAt: '2026-12-24T00:00:00Z',
    packageId: 'package',
    packageRevisionId: 'draft',
    packageHash: '1'.repeat(64),
    objectives,
    records,
    timeline: [],
  };
  const test = { report, hash: hash(report) };
  const { task, expand } = orchidReport(test);
  assert(!/Superseded version|Read only/.test(task.prompt));
  const saved = expand(example),
    citations = saved.objectives.flatMap((o) => o.areasForImprovement.flatMap((e) => e.evidence));
  assert.equal(citations.length, 25);
  assert.equal(citations.filter((e) => e.quote === action).length, 5);
  assert.equal(citations.filter((e) => e.quote.endsWith(' wait')).length, 5);
  assert(saved.improvementActions.every((a) => a.status === 'proposed' && a.owner === ''));
  assert.throws(() => expand({ ...example, round1: { ...example.round1, owner: 'operator' } }));
  assert.throws(() => expand({ ...example, round1: { ...example.round1, nextCheck: '' } }));
  records.find((r) => r.id === 'c-2').fields[0].value = 'd-1';
  assert.throws(() => orchidReport(test));
  test.hash = hash(report);
  assert.throws(() => orchidReport(test));
  assert.throws(() => expand(example));
}
checkReportBinding();

function rates(list) {
  const seconds = sum(list, 'ms') / 1000,
    out = sum(list, 'predicted_n');
  const rate = (n, t) => ((1000 * n) / sum(list, t)).toFixed(2);
  return {
    calls: list.length,
    input: sum(list, 'prompt_n'),
    output: out,
    seconds: seconds.toFixed(3),
    read: rate(sum(list, 'prompt_n'), 'prompt_ms'),
    generate: rate(out, 'predicted_ms'),
    delivered: rate(out, 'ms'),
    peak: Math.max(...list.map((r) => r.prompt_n + r.predicted_n)),
  };
}
const standard = calls.filter(
  (r) =>
    r.key.startsWith('setup/') ||
    (r.key.startsWith('normal/') && ['interpretation', 'aar'].includes(r.kind)),
);
const extra = calls.filter(
  (r) => r.key.startsWith('long/') && ['interpretation', 'aar'].includes(r.kind),
);
assert.equal(standard.length, 18);
assert.equal(extra.length, 12);
const headlines = {};
for (const [arm, list] of Object.entries({ normal: main, long: paired })) {
  const choices = list.flatMap((r) => r.decisions);
  const row = {
    same: choices.filter((d) => d.status === 'same').length,
    opposite: choices.filter((d) => d.status === 'opposite').length,
    abstain: choices.filter((d) => d.status === 'abstain').length,
  };
  for (const method of ['aar', 'focused', 'ledger']) {
    const saved = list.map((r) => r.reports[method]).filter((r) => r.status === 'ready');
    row[method] = {
      saved: saved.length,
      rounds: saved.reduce((n, r) => n + r.content.positions.length, 0),
      fullActions: saved.reduce((n, r) => n + r.content.fullActions.length, 0),
      fullGaps: saved.reduce((n, r) => n + r.content.fullGaps.length, 0),
      finalActionSentence: saved.filter((r) => r.content.lastAction).length,
      finalObservationSentence: saved.filter((r) => r.content.lastNote).length,
      checks: saved.reduce((n, r) => n + r.content.actions, 0),
    };
  }
  headlines[arm] = row;
}
console.log(
  'Orchid: three scripted exercises and three length variants. Redacted consistency and field checks passed.',
);
console.log(JSON.stringify(headlines));
if (argv.includes('--details')) {
  const focus = calls.filter((r) => r.kind === 'focused' && !r.key.startsWith('ceiling/'));
  const groups = {
    standard,
    extra,
    combined: [...standard, ...extra],
    fullReports: calls.filter((r) => r.kind === 'aar'),
    focused: focus,
    ledger: calls.filter((r) => r.kind === 'ledger' && !r.key.startsWith('ceiling/')),
    all: calls,
  };
  for (const code of codes) groups[code] = standard.filter((r) => r.key.includes('/' + code + '/'));
  for (const stage of ['intake', 'writing', 'interpretation', 'aar'])
    groups[stage] = standard.filter((r) => r.kind === stage);
  console.table(
    Object.fromEntries(Object.entries(groups).map(([name, rows]) => [name, rates(rows)])),
  );
  console.log('Label changes', changed);
  for (const size of ['normal', 'natural', 'extra']) {
    const group = interviews.filter((r) => r.size === size);
    const lengths = group.map((r) => r.q7);
    const found = group.filter((r) => r.hits.q7End).length;
    console.log(
      'Q7',
      size,
      Math.min(...lengths),
      'to',
      Math.max(...lengths),
      'characters; exact endings',
      found,
      '/',
      group.length,
    );
  }
  console.table(
    Object.fromEntries(
      stress.map((r) => [
        r.code,
        {
          input: r.preflight.aar.tokens,
          reserve: r.preflight.aar.reserve,
          window: r.preflight.aar.window,
          shortfall: -r.preflight.aar.room,
        },
      ]),
    ),
  );
  for (const [kind, tests] of Object.entries({
    interviews: interviews.map((r) => r.hits),
    single: data.singleChanges.map((r) => r.hits),
    full: [...main, ...paired].map((r) => r.lookups.full),
    focused: [...main, ...paired].map((r) => r.lookups.focused),
  })) {
    const hits = tests.flatMap((o) => Object.values(o));
    console.log(kind, 'literal lookups', hits.filter(Boolean).length, '/', hits.length);
  }
}
