import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdtempDisposableSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { test, type TestContext } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { buildApp } from '../src/server/app.js';
import { desktopAiChoice, startDesktop } from '../src/server/desktop.js';
import { prepareDesktopAi, type DesktopAi } from '../src/server/desktop-ai.js';
import { readTextJob, runTextJob } from '../src/server/subscription-text.js';
import { extractionPacket } from '../src/server/extraction-prompt.js';
import { ExtractionJobs } from '../src/server/extraction-jobs.js';
import { GenerationService } from '../src/server/generation-service.js';
import { IntakeService } from '../src/server/intake-service.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import { Store } from '../src/server/storage.js';
import { fakeAar } from './aar-fixture.js';
import { generationProfile, generationTarget, withFollowUps } from './generation-fixture.js';
import { diagram } from './intake-fixtures.js';
import { fakeHostedInterpretation, prepareInterpretationRun } from './interpretation-fixture.js';

function directory() {
  const root = mkdtempDisposableSync(join(tmpdir(), 'ttx-desktop-ai-'));
  assert(resolve(root.path).startsWith(join(resolve(tmpdir()), 'ttx-desktop-ai-')));
  return root;
}

// Advance the helper without a real CLI, subscription, Docker or network.
async function desktop(t: TestContext, desktopAi: DesktopAi) {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  const tick = async (ms = 1500) => {
    t.mock.timers.tick(ms);
    await setImmediate();
  };
  const root = directory();
  const dataDirectory = root.path;
  const options = {
    dataDirectory,
    publicPort: 3000,
    desktop: true,
    packageTarget: generationTarget,
  };
  let app = await buildApp({ ...options, desktopAi });
  const store = new Store(join(dataDirectory, 'ttx.sqlite'));
  t.after(async () => {
    await app.close();
    store.close();
    root.remove();
  });
  const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
  const { facilitator } = JSON.parse(readFileSync(join(dataDirectory, 'demo-access.json'), 'utf8'));
  const session = await app.inject({
    method: 'POST',
    url: '/api/session',
    headers,
    payload: { username: 'facilitator', accessCode: facilitator },
  });
  assert.equal(session.statusCode, 200);
  const submit = (url: string, payload: object, approval?: string) =>
    app.inject({
      method: 'POST',
      url,
      headers: {
        ...headers,
        cookie: 'ttx_session=' + session.cookies[0]!.value,
        ...(approval && { 'x-ttx-ai-review': approval }),
      },
      payload,
    });
  async function approve(url: string, payload: object) {
    const preview = await submit(url + '/preview', payload);
    assert.equal(preview.statusCode, 200, preview.body);
    assert.equal(preview.json().destination, 'subscription');
    assert.equal((await submit(url, payload)).json().error.code, 'AI_REVIEW_REQUIRED');
    assert.equal(
      (await submit(url, { ...payload, commandId: randomUUID() }, preview.json().hash)).json().error
        .code,
      'AI_REVIEW_REQUIRED',
    );
    const sent = await submit(url, payload, preview.json().hash);
    assert.equal(sent.statusCode, 200, sent.body);
    const repeated = await submit(url, payload, preview.json().hash);
    assert.equal(repeated.statusCode, 200);
    return sent.json();
  }
  async function restart(ai?: DesktopAi) {
    await app.close();
    app = await buildApp({ ...options, desktopAi: ai });
    await tick();
  }
  return { store, tick, approve, restart };
}

async function queueTextRequests({ store, approve }: Awaited<ReturnType<typeof desktop>>) {
  const { actor, runId, release, response } = prepareInterpretationRun(store, true);
  const saved = new RecordReportService(store).capture(actor, runId, randomUUID());
  const intake = new IntakeService(store, undefined, 5000, true);
  const draft = intake.create(actor, {
    commandId: randomUUID(),
    organisationName: 'Fictional training centre',
    synthetic: true,
  });
  const source = await intake.upload(actor, draft.draft.id, {
    commandId: randomUUID(),
    expectedRevision: draft.draft.revision,
    expectedHash: draft.contentHash,
    title: 'Fictional network',
    version: '1',
    kind: 'network',
    format: 'drawio',
    synthetic: true,
    content: Buffer.from(diagram).toString('base64'),
  });
  const extraction = await approve('/api/intakes/' + draft.draft.id + '/extract', {
    commandId: randomUUID(),
    expectedRevision: source.draft.revision,
    expectedHash: source.contentHash,
  });
  assert.equal(extraction.extractionJob.message, 'Waiting for the AI helper.');
  const { profileId, profileRevisionId, profileHash } = generationTarget;
  const generation = await approve('/api/packages', {
    commandId: randomUUID(),
    profileId,
    profileRevisionId,
    profileHash,
  });
  const base = '/api/tracks/technical/runs/' + runId;
  const interpretation = await approve(base + '/interpretations', {
    commandId: randomUUID(),
    mode: 'ai',
    releaseId: release.id,
    responseId: response.id,
  });
  const report = await approve(base + '/aars', {
    commandId: randomUUID(),
    mode: 'ai',
    snapshotId: saved.report.id,
    snapshotHash: saved.hash,
  });
  return () => ({
    extraction: store.extractions.get(extraction.extractionJob.id)!.job,
    generation: store.generation.get(generation.draft.id)!.draft,
    interpretation: store.interpretations.get(interpretation.record.id)!.record,
    report: store.aars.get(report.record.id)!.record,
  });
}

test('the desktop AI helper only processes reviewed text requests and leaves each result for a person', async (t) => {
  const calls: string[] = [];
  const app = await desktop(t, async (job) => {
    calls.push(job.id);
    const usage = { failed: false, inputTokens: 100, outputTokens: 20 };
    if ('profile' in job) return { ...usage, output: withFollowUps() };
    if ('input' in job) return { ...usage, output: fakeHostedInterpretation(job.input) };
    if ('snapshot' in job) return { ...usage, output: fakeAar(job.snapshot) };
    const unit = extractionPacket(job.sources).units[0]!;
    const evidence = [{ ref: unit.ref, quote: unit.text.slice(0, 500) }];
    return {
      ...usage,
      output: {
        entities: [{ key: 'file-server', name: 'File server', kind: 'system', evidence }],
        claims: [
          {
            key: 'access',
            subject: 'file-server',
            predicate: 'mfa',
            value: null,
            object: null,
            status: 'unknown',
            explanation:
              'The diagram does not confirm whether the server requires a second factor.',
            evidence,
          },
        ],
      },
    };
  });
  const read = await queueTextRequests(app);
  const jobs = Object.values(read());
  assert(jobs.every((j) => j.status === 'queued'));
  assert.deepEqual(calls, []);
  for (let i = 0; i < 5; i++) await app.tick();
  assert.deepEqual(
    calls,
    jobs.map((j) => j.id),
  );
  const { extraction, generation, interpretation, report } = read();
  assert.equal(extraction.status, 'succeeded', extraction.message);
  assert.equal(generation.status, 'review');
  assert(generation.reviews.every((v) => v === 'pending'));
  assert.equal(interpretation.status, 'ready');
  assert.equal(interpretation.promptVersion, 'response-interpretation-20');
  assert.equal(interpretation.responseFit?.kind, 'expected');
  assert.equal(interpretation.review, null);
  assert.equal(report.status, 'ready');
  assert.equal(report.review, null);
});

test('desktop shutdown cancels the active request and restarts never send previously queued requests', async (t) => {
  const calls: string[] = [];
  const adapter: DesktopAi = async (job, signal) => {
    calls.push(job.id);
    return new Promise((_, reject) =>
      signal.addEventListener('abort', () => reject(new Error('Stopped')), { once: true }),
    );
  };
  const app = await desktop(t, adapter);
  const read = await queueTextRequests(app);
  await app.tick();
  await app.tick();
  assert.deepEqual(calls, [read().extraction.id]);
  await app.restart();
  const { extraction, generation, interpretation, report } = read();
  assert.equal(extraction.status, 'failed');
  assert.equal(generation.status, 'failed');
  assert.equal(interpretation.status, 'failed');
  assert.equal(interpretation.startedAt, null);
  assert.equal(report.status, 'failed');
  assert.equal(report.startedAt, null);
  await app.restart(adapter);
  assert.deepEqual(calls, [extraction.id]);
});

test('the desktop helper recovers after storage errors and discards a late reply without sending twice', async (t) => {
  const calls: string[] = [];
  let finishLate!: () => void;
  let signal!: AbortSignal;
  const app = await desktop(t, async (job, stop) => {
    calls.push(job.id);
    const result = { output: withFollowUps(), failed: false, inputTokens: 1, outputTokens: 1 };
    if ('sources' in job) {
      signal = stop;
      return new Promise((resolve) => {
        finishLate = () => resolve(result);
      });
    }
    return result;
  });
  const read = await queueTextRequests(app);
  const unavailable = () => {
    throw new Error('Storage temporarily unavailable');
  };
  t.mock.method(ExtractionJobs.prototype, 'claim', unavailable, { times: 1 });
  t.mock.method(GenerationService.prototype, 'complete', unavailable, { times: 1 });
  await app.tick();
  await app.tick();
  assert.equal(read().extraction.status, 'queued');
  await app.tick();
  assert.equal(read().extraction.status, 'running');
  await app.tick(280_000);
  assert(signal.aborted);
  assert.equal(read().extraction.status, 'failed');
  finishLate();
  await app.tick();
  assert.equal(read().generation.status, 'running');
  await app.tick();
  await app.tick();
  assert.equal(read().generation.status, 'review');
  assert.equal(read().extraction.status, 'failed');
  assert.deepEqual(calls, [read().extraction.id, read().generation.id]);
});

test('the launcher only accepts a bounded reply to its current AI question', async () => {
  const input = (...lines: string[]) => Readable.from(lines.map((line) => Buffer.from(line)));
  assert.equal(await desktopAiChoice(input('sign', 'in\n'), 'signin'), 'signin');
  assert.equal(await desktopAiChoice(input('offline\r\n'), 'missing'), 'offline');
  assert.equal(await desktopAiChoice(input('retry\n'), 'check'), 'retry');
  for (const line of [
    'signin\n',
    'retry',
    'offline\n\n',
    'retry\nabc',
    'quit\n',
    'x'.repeat(10),
    '',
  ]) {
    await assert.rejects(desktopAiChoice(input(line), 'check'), /did not confirm/);
  }
  await assert.rejects(desktopAiChoice(input('signin\n'), 'missing'), /did not confirm/);
});

test('a Windows UTF-8 preamble does not change the available AI setup choices', async () => {
  const bom = Buffer.from([0xef, 0xbb, 0xbf]);
  const input = (text: string) => Readable.from([bom, Buffer.from(text)]);
  assert.equal(await desktopAiChoice(input('retry\n'), 'missing'), 'retry');
  assert.equal(await desktopAiChoice(input('offline\r\n'), 'check'), 'offline');
  assert.equal(await desktopAiChoice(input('signin\n'), 'signin'), 'signin');
  for (const line of ['signin\n', 'retry\nretry\n', '\ufeffretry\n', 're\ufefftry\n'])
    await assert.rejects(desktopAiChoice(input(line), 'check'), /did not confirm/);
});

test('desktop setup without the installed program remains offline and cannot run other tasks', async (t) => {
  const root = directory();
  const empty = root.path;
  t.after(() => root.remove());
  const original = process.env.LOCALAPPDATA;
  try {
    process.env.LOCALAPPDATA = empty;
    assert.equal(await prepareDesktopAi(empty), null);
    const issues: string[] = [];
    assert.equal(
      await prepareDesktopAi(empty, undefined, async (issue) => {
        issues.push(issue);
        return issues.length === 1 ? 'retry' : 'offline';
      }),
      null,
    );
    assert.deepEqual(issues, ['missing', 'missing']);
    await assert.rejects(
      startDesktop(empty, true, new AbortController().signal, undefined, (issue) =>
        desktopAiChoice(Readable.from([]), issue),
      ),
      /did not confirm/,
    );
    const closing = new AbortController();
    const pending = startDesktop(empty, true, closing.signal);
    closing.abort();
    await assert.rejects(pending, (error) => error === closing.signal.reason);
    assert.equal(existsSync(join(empty, 'TTX Platform', 'Data', 'ttx.sqlite')), false);
  } finally {
    if (original === undefined) delete process.env.LOCALAPPDATA;
    else process.env.LOCALAPPDATA = original;
  }
  assert.throws(() => readTextJob('images', {}), /Unknown AI helper task/);
  assert.throws(() => readTextJob('packages', { id: 'package-1' }), /Invalid stored/);
  const job = readTextJob('packages', {
    id: 'package-1',
    target: generationTarget,
    profile: generationProfile,
  });
  const resolveExecutable = t.mock.fn(() => {
    throw new Error('Unavailable');
  });
  const result = await runTextJob(resolveExecutable, empty, job, AbortSignal.abort());
  assert(result.result.failed);
  assert.equal(resolveExecutable.mock.callCount(), 0);
});
