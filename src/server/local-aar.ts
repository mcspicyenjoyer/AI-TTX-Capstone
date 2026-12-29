import { request } from 'node:http';
import { Type } from '@sinclair/typebox';
import { localResponsesVersion } from '../contracts/aar-responses.js';
import { responseDraftInstruction, responseDraftTask } from './aar-responses.js';
import type { AarService } from './aar-service.js';
import { readStored } from './validation.js';

export type LocalAar = { port: number; key: string };
import { localAarModel } from './ai-settings.js';
export { localAarModel };
const reserve = 1600;
const positive = Type.Integer({ minimum: 1 });
const models = Type.Object({
  data: Type.Array(Type.Object({ id: Type.Literal(localAarModel) }), { minItems: 1, maxItems: 1 }),
});
const props = Type.Object({ default_generation_settings: Type.Object({ n_ctx: positive }) });
const template = Type.Object({ prompt: Type.String() });
const tokenized = Type.Object({ tokens: Type.Array(Type.Integer(), { minItems: 1 }) });
const completion = Type.Object({
  model: Type.Literal(localAarModel),
  choices: Type.Array(
    Type.Object({
      finish_reason: Type.Literal('stop'),
      message: Type.Object({
        role: Type.Literal('assistant'),
        content: Type.String(),
        reasoning_content: Type.Optional(Type.Literal('')),
        tool_calls: Type.Optional(Type.Never()),
        function_call: Type.Optional(Type.Never()),
      }),
    }),
    { minItems: 1, maxItems: 1 },
  ),
  usage: Type.Object({ prompt_tokens: positive, completion_tokens: positive }),
  timings: Type.Object({
    prompt_ms: Type.Number({ exclusiveMinimum: 0 }),
    predicted_ms: Type.Number({ exclusiveMinimum: 0 }),
  }),
});

// Fixed address and paths. No redirects, environment proxy, API URL from the
// browser, tool calls, fallback provider or re-dispatch on an ambiguous reply.
function exchange(
  config: LocalAar,
  signal: AbortSignal,
  path: string,
  body?: unknown,
  probe = false,
) {
  return new Promise<unknown>((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port: config.port,
        path,
        signal,
        agent: false,
        method: body ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(probe ? {} : { Authorization: 'Bearer ' + config.key }),
        },
      },
      (res) => {
        const fail = () => reject(new Error('Local AAR reply unavailable.'));
        res.on('error', fail);
        if (res.statusCode !== (probe ? 401 : 200)) {
          res.destroy();
          fail();
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > 1_048_576) {
            res.destroy();
            fail();
          } else chunks.push(chunk);
        });
        res.on('end', () => {
          try {
            if (!res.complete) return fail();
            resolve(probe ? null : JSON.parse(Buffer.concat(chunks).toString('utf8')));
          } catch {
            fail();
          }
        });
      },
    );
    req.on('error', reject);
    req.end(body ? JSON.stringify(body) : undefined);
  });
}

export async function localAarOnce(service: AarService, config: LocalAar, stop: AbortSignal) {
  const job = service.claim();
  if (!job) return null;
  const started = performance.now();
  const signal = AbortSignal.any([stop, AbortSignal.timeout(280_000)]);
  let inputTokens = -1,
    outputTokens = -1;
  let output: unknown;
  let contextLimit = false;
  let timing: { prompt_ms: number; predicted_ms: number } | undefined;
  try {
    if (job.promptVersion !== localResponsesVersion) throw new Error('Wrong local AAR job.');
    const task = responseDraftTask(job.snapshot, job.promptVersion);
    const messages = [
      { role: 'system', content: responseDraftInstruction },
      { role: 'user', content: task.prompt },
    ];
    const call = (path: string, body?: unknown) => exchange(config, signal, path, body);
    await exchange(config, signal, '/tokenize', { content: 'test' }, true);
    readStored(models, await call('/v1/models'));
    const settings = readStored(props, await call('/props')).default_generation_settings;
    const { prompt } = readStored(
      template,
      await call('/apply-template', {
        messages,
        add_generation_prompt: true,
      }),
    );
    if (!messages.every((m) => prompt.includes(m.content))) throw new Error('Incomplete template.');
    const { tokens } = readStored(
      tokenized,
      await call('/tokenize', {
        content: prompt,
        add_special: true,
        parse_special: true,
      }),
    );
    if (tokens.length + reserve > Math.min(settings.n_ctx, 49_152)) {
      contextLimit = true;
      throw new Error('Insufficient context for a complete reply.');
    }
    const reply = readStored(
      completion,
      await call('/v1/chat/completions', {
        model: localAarModel,
        messages,
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'ttx', strict: true, schema: task.schema },
        },
        temperature: 0,
        top_p: 1,
        seed: 809,
        max_tokens: reserve,
        cache_prompt: false,
        stream: false,
      }),
    );
    if (reply.usage.prompt_tokens !== tokens.length || reply.usage.completion_tokens > reserve)
      throw new Error('Unexpected token count.');
    inputTokens = reply.usage.prompt_tokens;
    outputTokens = reply.usage.completion_tokens;
    timing = { prompt_ms: reply.timings.prompt_ms, predicted_ms: reply.timings.predicted_ms };
    output = JSON.parse(reply.choices[0]!.message.content);
  } catch {
    // Do not return server messages, credentials or exercise content on failure.
    output = null;
  }
  const { saved } = service.complete(
    {
      id: job.id,
      inputTokens,
      outputTokens,
      failed: output === null || stop.aborted,
      output,
    },
    contextLimit,
  );
  return {
    id: job.id,
    saved,
    inputTokens,
    outputTokens,
    timing,
    elapsedMs: Math.round(performance.now() - started),
  };
}

export function startLocalAar(service: AarService, config: LocalAar) {
  const controller = new AbortController();
  let pending: Promise<void> | undefined;
  const timer = setInterval(() => {
    if (pending) return;
    pending = localAarOnce(service, config, controller.signal)
      .then(() => undefined)
      .catch(() => {
        clearInterval(timer);
      })
      .finally(() => {
        pending = undefined;
      });
  }, 1500);
  timer.unref();
  return async () => {
    clearInterval(timer);
    controller.abort();
    await pending;
  };
}
