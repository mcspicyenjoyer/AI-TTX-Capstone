import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { buildApp } from '../src/server/app.js';
import { readConfig } from '../src/server/config.js';
import { AarService } from '../src/server/aar-service.js';
import { localAarModel, localAarOnce } from '../src/server/local-aar.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import { Store } from '../src/server/storage.js';
import { generationTarget } from './generation-fixture.js';
import { prepareInterpretationRun } from './interpretation-fixture.js';
import { originalResponseSuggestions } from './aar-fixture.js';

async function fixtureSetup(t: TestContext, active = false) {
  const directory = mkdtempSync(join(tmpdir(), 'ttx-local-draft-'));
  const key = randomBytes(32).toString('hex');
  const requests: string[] = [];
  const fixture = { mode: 'ok', prompt: '' };
  const server = createServer(async (req, res) => {
    const path = req.url!;
    requests.push(path);
    if (fixture.mode === 'redirect') {
      res.writeHead(307, { location: '/redirected' }).end();
      return;
    }
    if (req.headers.authorization !== 'Bearer ' + key) {
      res.writeHead(fixture.mode === 'unprotected' ? 200 : 401).end();
      return;
    }
    let raw = '';
    for await (const data of req) raw += data;
    const body = raw ? JSON.parse(raw) : {};
    const send = (value: unknown) => res.end(JSON.stringify(value));
    switch (path) {
      case '/v1/models':
        send({ data: [{ id: fixture.mode === 'wrong' ? 'other-model' : localAarModel }] });
        break;
      case '/props':
        send({
          default_generation_settings: { n_ctx: fixture.mode === 'oversize' ? 1601 : 24576 },
        });
        break;
      case '/apply-template': {
        fixture.prompt = body.messages[1].content;
        send({
          prompt:
            fixture.mode === 'drop'
              ? 'incomplete'
              : body.messages[0].content + '\n' + fixture.prompt,
        });
        break;
      }
      case '/tokenize':
        send({ tokens: [1, 2, 3] });
        break;
      case '/v1/chat/completions':
        assert.equal(body.messages[1].content, fixture.prompt);
        assert.equal(body.max_tokens, 1600);
        assert.equal(body.cache_prompt, false);
        assert.equal(body.temperature, 0);
        assert.equal(body.stream, false);
        assert.equal(body.tools, undefined);
        assert.deepEqual(body.response_format.json_schema.schema.required, ['decisions', 'checks']);
        send({
          model: localAarModel,
          choices: [
            {
              finish_reason: fixture.mode === 'limit' ? 'length' : 'stop',
              message: {
                role: 'assistant',
                content: JSON.stringify(originalResponseSuggestions()),
                ...(fixture.mode === 'tools' ? { tool_calls: [{}] } : {}),
              },
            },
          ],
          usage: { prompt_tokens: fixture.mode === 'shift' ? 2 : 3, completion_tokens: 80 },
          timings: { prompt_ms: 10, predicted_ms: 90 },
        });
        break;
      default:
        res.writeHead(400).end();
    }
  }).listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
  });
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address !== 'string');
  const local = { port: address.port, key };
  const app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    packageTarget: generationTarget,
    localAar: active ? local : undefined,
  });
  const store = new Store(join(directory, 'ttx.sqlite'));
  t.after(async () => {
    await app.close();
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const { actor, runId } = prepareInterpretationRun(store, true);
  const snapshot = new RecordReportService(store).capture(actor, runId, randomUUID());
  const service = new AarService(store, 'local');
  const request = {
    snapshotId: snapshot.report.id,
    snapshotHash: snapshot.hash,
    mode: 'local-responses' as const,
  };
  return { local, service, actor, runId, snapshot, request, app, directory, requests, fixture };
}

test('only an explicit native local AAR can use the configured model port', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ttx-local-config-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = {
    TTX_DATA_DIR: dir,
    TTX_AI_ENABLED: 'local-aar',
    TTX_LOCAL_AAR_PORT: '38214',
    TTX_LOCAL_AAR_KEY: randomBytes(32).toString('hex'),
  };
  const config = readConfig(env);
  assert(!config.subscriptionEnabled && config.localAar?.port === 38214);
  assert.equal(readConfig({ ...env, TTX_AI_ENABLED: 'false' }).localAar, undefined);
  for (const invalid of [
    { TTX_CONTAINER: 'true' },
    { TTX_LOCAL_AAR_PORT: '3000' },
    { TTX_LOCAL_AAR_PORT: '0' },
    { TTX_LOCAL_AAR_PORT: '8000/elsewhere' },
    { TTX_LOCAL_AAR_KEY: 'bad' },
    { TTX_LOCAL_AAR_KEY: '' },
  ])
    assert.throws(() => readConfig({ ...env, ...invalid }), /Local AAR/);
  await assert.rejects(buildApp({ ...config, subscriptionEnabled: true }), /only one/);
});

test('an explicit local HTTP request drives the built-in worker once and returns an unapproved draft', async (t) => {
  const { app, runId, actor, local, service, snapshot, requests, directory, request, fixture } =
    await fixtureSetup(t, true);
  const headers = { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' };
  const code = JSON.parse(readFileSync(join(directory, 'demo-access.json'), 'utf8')).facilitator;
  const login = await app.inject({
    method: 'POST',
    url: '/api/session',
    headers,
    payload: { username: 'facilitator', accessCode: code },
  });
  const auth = { ...headers, cookie: login.cookies.map((c) => c.name + '=' + c.value).join('; ') };
  const url = '/api/tracks/technical/runs/' + runId + '/aars';
  const send = (mode: string) =>
    app.inject({
      method: 'POST',
      url,
      headers: auth,
      payload: { ...request, commandId: randomUUID(), mode },
    });
  assert.equal((await send('responses')).statusCode, 409);
  assert.deepEqual(requests, []);
  assert.equal((await send(request.mode)).statusCode, 409);
  const aiRequest = { ...request, commandId: randomUUID() };
  const preview = await app.inject({
    method: 'POST',
    url: url + '/preview',
    headers: auth,
    payload: aiRequest,
  });
  assert.equal(preview.statusCode, 200, preview.body);
  assert.equal(preview.json().destination, 'local');
  assert.equal(preview.json().operation, 'responses');
  assert(!preview.body.includes(local.key));
  assert.deepEqual(requests, []);
  const receipt = await app.inject({
    method: 'POST',
    url,
    headers: { ...auth, 'x-ttx-ai-review': preview.json().hash },
    payload: aiRequest,
  });
  assert.equal(receipt.statusCode, 200, receipt.body);
  const id = receipt.json().record.id;
  for (
    let n = 0;
    n < 100 && ['queued', 'running'].includes(service.get(actor, runId, id).record.status);
    n++
  )
    await delay(100);
  const response = await app.inject({ url, headers: auth });
  assert.equal(response.statusCode, 200);
  const body = response.json();
  assert(body.localOnly && body.enabled && body.remainingCalls === 2);
  assert(!response.body.includes(local.key));
  const record = body.records[0].record;
  assert.equal(record.status, 'ready');
  assert.equal(record.snapshotHash, snapshot.hash);
  assert.equal(record.review, null);
  assert.equal(record.proposal.improvementActions.length, 5);
  assert.equal(record.inputTokens, 3);
  assert.equal(record.outputTokens, 80);
  assert.equal(fixture.prompt, preview.json().prompt);
  assert(!fixture.prompt.includes(snapshot.report.packageId));
  assert.deepEqual(requests, [
    '/tokenize',
    '/v1/models',
    '/props',
    '/apply-template',
    '/tokenize',
    '/v1/chat/completions',
  ]);
  // A multi-byte edit must reach evidence validation, not fail the default
  // byte limit. Invented quotations must still be rejected.
  const output = service.get(actor, runId, id).record.proposal!;
  for (const objective of output.objectives)
    for (const finding of [...objective.strengths, ...objective.areasForImprovement])
      for (const field of finding.evidence) field.quote = '\u7532'.repeat(3000);
  const payload = {
    commandId: randomUUID(),
    expectedRevision: record.revision,
    expectedHash: body.records[0].hash,
    decision: 'edit',
    notes: 'Boundary test.',
    output,
  };
  assert(Buffer.byteLength(JSON.stringify(payload)) > 131_072);
  const invalid = await app.inject({
    method: 'POST',
    url: url + '/' + id + '/review',
    headers: auth,
    payload,
  });
  assert.equal(invalid.statusCode, 400);
  assert.equal(invalid.json().error.code, 'INVALID_AAR');
  assert.equal(service.get(actor, runId, id).record.review, null);
});

for (const failureModes of [
  ['unprotected', 'wrong', 'redirect'],
  ['drop', 'oversize', 'shift'],
  ['tools', 'limit'],
]) {
  test('local AAR fails without fallback: ' + failureModes.join(', '), async (t) => {
    const { local, service, actor, runId, request, requests, fixture } = await fixtureSetup(t);
    for (const mode of failureModes) {
      fixture.mode = mode;
      requests.length = 0;
      const cmd = { ...request, commandId: randomUUID() };
      const draft = service.request(actor, runId, cmd);
      const result = await localAarOnce(service, local, new AbortController().signal);
      assert.equal(result?.saved, false);
      const failed = service.get(actor, runId, draft.record.id);
      assert.equal(failed.record.status, 'failed');
      assert.equal(failed.record.proposal, null);
      assert.equal(failed.record.error?.includes('local model limit'), mode === 'oversize');
      assert(!JSON.stringify(failed).includes(local.key));
      assert.deepEqual(service.request(actor, runId, cmd), failed);
      assert.equal(service.claim(), null);
      assert.equal(requests.includes('/redirected'), false);
      assert.equal(
        requests.includes('/v1/chat/completions'),
        ['shift', 'limit', 'tools'].includes(mode),
      );
      if (['unprotected', 'wrong', 'redirect'].includes(mode))
        assert(!requests.includes('/apply-template'));
    }
    assert.equal(service.list(actor, runId).remainingCalls, 3 - failureModes.length);
    assert.equal(
      service.request(actor, runId, { ...request, mode: 'manual', commandId: randomUUID() }).record
        .status,
      'manual',
    );
  });
}
