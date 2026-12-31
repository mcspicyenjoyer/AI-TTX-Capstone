import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import type { IntakeView } from '../src/contracts/intake.js';
import { diagram, docxBase64 } from '../tests/intake-fixtures.js';
import { checkLauncher } from './test-launcher.js';

if (process.platform !== 'win32' || !process.env.SYSTEMROOT)
  throw new Error('Use Windows for the ZIP check.');
const system = join(process.env.SYSTEMROOT, 'System32');
const archive = resolve('build/TTX-Platform-Windows.zip');
const temporary = mkdtempSync(join(tmpdir(), 'ttx-'));
const app = join(temporary, 'TTX Platform');
const runtime = join(app, 'runtime');
const useBrowser = process.argv.includes('--exercise');
type Stage = 'example' | 'exampleReport' | 'documents' | 'return' | 'resume';
const tar = (...args: string[]) =>
  execFileSync(join(system, 'tar.exe'), args, { encoding: 'utf8', windowsHide: true });

// The packaged server uses the same pipe and environment as the Windows launcher.
// Only the external test driver uses the developer's Playwright installation.
async function journey(origin: string, code: string, stage: Stage) {
  const { chromium, expect } = await import('@playwright/test');
  const { signIn, classHubJourney, newOrganisation, approvePackage } =
    await import('../tests/browser/guided-journey.js');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.setDefaultTimeout(8500);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.name));
    await page.route('**/*', (route) => {
      if (new URL(route.request().url()).origin === origin) return route.continue();
      errors.push('Unexpected browser destination');
      return route.abort();
    });
    const prefix = stage === 'return' ? 'mobile-' : stage === 'documents' ? 'plan-' : '';
    const look = async (step: string) => {
      console.log('Browser check: ' + prefix + step);
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Page wider than the window: ' + step,
      );
      if (process.argv.includes('--screens')) {
        await page.screenshot({
          path: resolve('build', 'screens', prefix + step + '.png'),
        });
      }
    };
    await page.goto(origin + '/?guided=1');
    await signIn(page, code);
    let id: string | undefined;
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    if (stage === 'example') {
      await classHubJourney(page, code, look);
    } else if (stage === 'documents') {
      id = await classHubJourney(page, code, look, {
        plan: join(app, 'Fictional example', '02-Merlion-Incident-Response-Plan-v1.2.pdf'),
        network: join(app, 'Fictional example', '01-Merlion-Network-Diagram.pdf'),
      });
      assert.ok(id);
    } else if (stage === 'return' || stage === 'exampleReport') {
      await page.getByRole('button', { name: /^Review .*Merlion/ }).click();
      await expect(page.getByRole('button', { name: 'Finish', exact: true })).toBeVisible();
      if (stage === 'exampleReport') {
        await expect(page.locator('body')).toContainText('Agree who checks disputed collections');
        assert.deepEqual(errors, []);
        return;
      }
      await expect(page.locator('body')).toContainText(
        'Agree how the front desk checks an older list',
      );
      await expect(page.locator('body')).not.toContainText('Agree who checks disputed collections');
      await page.getByRole('button', { name: 'Finish', exact: true }).click();
      await page.setViewportSize({ width: 390, height: 844 });
      await newOrganisation(page, look);
      await approvePackage(page, look);
      await expect(page.locator('main')).toContainText('Atlas Hall Bookings');
      await button('Create participant passes').click();
      await button('Hide all passes').click();
      await page.getByLabel(/I have briefed the team/).check();
      await button('Confirm briefing and start').click();
      await button('Approve update').click();
      await expect(button('Send to selected inboxes')).toBeEnabled();
      await look('pending');
    } else {
      await page.getByRole('button', { name: /^Continue .*Atlas Hall Bookings/ }).click();
      await expect(button('Resume exercise')).toBeEnabled();
      await expect(button('Send to selected inboxes')).toHaveCount(0);
      await look('paused');
      await button('Resume exercise').click();
      await expect(button('Approve update')).toBeEnabled();
      await expect(button('Send to selected inboxes')).toHaveCount(0);
      await page.getByText('Briefing and roles', { exact: true }).click();
      await button('Create participant passes').click();
      await button('Hide all passes').click();
      await page.getByText('Briefing and roles', { exact: true }).click();
      await button('Approve update').click();
      await button('Send to selected inboxes').click();
      await expect(page.getByText('No team response recorded.', { exact: true })).toBeVisible();
      await expect(page.locator('.run-heading')).toContainText('1 of 8 updates sent');
      await look('resumed');
    }
    assert.deepEqual(errors, []);
    return id;
  } finally {
    await browser.close();
  }
}

async function check(stage: Stage, previous?: { cookie: string; id?: string | undefined }) {
  // Starting from the team's documents must not depend on opening the sample first.
  const example = stage === 'example' || stage === 'exampleReport';
  const local = join(temporary, example ? 'Example' : 'Local');
  const data = join(local, 'TTX Platform', 'Data');
  const child = spawn(join(runtime, 'node.exe'), ['dist/server/desktop.js'], {
    cwd: runtime,
    windowsHide: true,
    env: {
      SYSTEMROOT: process.env.SYSTEMROOT,
      LOCALAPPDATA: local,
      PATH: system,
      TEMP: temporary,
      TMP: temporary,
      // The portable app does not honour these developer settings.
      TTX_HOST: '0.0.0.0',
      TTX_PORT: 'not-a-port',
      TTX_DATA_DIR: 'not-local',
      TTX_AI_ENABLED: 'codex-subscription',
    },
  });
  const closed = once(child, 'close');
  const timeout = setTimeout(() => child.kill(), useBrowser ? 210000 : 60000);
  let diagnostic = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk: string) => {
    if (diagnostic.length < 5000) diagnostic += chunk;
  });
  let started = false;
  try {
    const lines = createInterface({ input: child.stdout });
    const [ready] = await Promise.race([once(lines, 'line'), closed]);
    const match = typeof ready === 'string' && /^TTX_READY (\d+) offline$/.exec(ready);
    const missing = diagnostic.match(/Cannot find (?:module|package) '([^']+)'/);
    assert.ok(
      match,
      'The local server did not start offline.' +
        (missing ? ' Missing: ' + basename(missing[1]!) : ''),
    );
    started = true;
    const origin = 'http://127.0.0.1:' + match[1];
    const get = (path: string, cookie = '') =>
      fetch(origin + path, { headers: { cookie }, redirect: 'error' });
    assert.deepEqual(await (await get('/healthz')).json(), { status: 'ok', aiEnabled: false });
    assert.equal((await get('/?guided=1')).status, 200);
    for (const file of readdirSync(join(runtime, 'dist', 'ui', 'assets'))) {
      const asset = await get('/assets/' + file);
      assert.equal(asset.status, 200);
      await asset.arrayBuffer();
    }
    assert.equal((await get('/api/profiles', previous?.cookie)).status, 401);
    const { facilitator } = JSON.parse(readFileSync(join(data, 'demo-access.json'), 'utf8'));
    assert.ok(typeof facilitator === 'string' && /^[a-f0-9]{48}$/.test(facilitator));
    const prepared = useBrowser ? await journey(origin, facilitator, stage) : undefined;
    const signIn = await fetch(origin + '/api/session', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'facilitator', accessCode: facilitator }),
    });
    assert.equal(signIn.status, 200);
    const cookie = signIn.headers.get('set-cookie')?.split(';')[0];
    assert.ok(cookie);
    const route = '/api/intakes';
    if (previous?.id) {
      const reopened = await get(route + '/' + previous.id, cookie);
      assert.equal(reopened.status, 200);
      const draft = ((await reopened.json()) as IntakeView).draft;
      const sources = draft.sources;
      assert.deepEqual(
        sources
          .filter((s) => s.format === 'pdf')
          .map((s) => s.kind)
          .sort(),
        ['irp', 'network'],
      );
      if (useBrowser) {
        const kinds = (index: number) =>
          draft.claims[index]!.evidence.map(
            (ref) => sources.find((source) => source.id === ref.sourceId)?.kind,
          );
        assert.deepEqual(kinds(0), ['setup', 'network']);
        assert.deepEqual(kinds(1), ['setup', 'irp']);
      }
      return { cookie, id: previous.id };
    }
    if (useBrowser) return { cookie, id: prepared };
    async function request(path: string, body: object) {
      const response = await fetch(origin + path, {
        method: 'POST',
        headers: { origin, cookie: cookie!, 'content-type': 'application/json' },
        body: JSON.stringify({ ...body, commandId: randomUUID(), synthetic: true }),
      });
      assert.equal(response.status, 200, 'The packaged app could not save the fictional input.');
      return (await response.json()) as IntakeView;
    }
    let view = await request(route, {
      organisationName: 'Merlion Education Tampines',
      exerciseAim: 'Practise the incident response plan',
    });
    assert.equal(view.extractionAvailable, false);
    for (const name of readdirSync(join(app, 'Fictional example'))) {
      const kind = name.startsWith('01-') ? 'network' : 'irp';
      view = await request(route + '/' + view.draft.id + '/sources', {
        kind,
        title: name,
        version: kind === 'irp' ? '1.2' : '20 November 2026',
        format: 'pdf',
        content: readFileSync(join(app, 'Fictional example', name)).toString('base64'),
        expectedRevision: view.draft.revision,
        expectedHash: view.contentHash,
      });
    }
    assert.deepEqual(view.draft.sources.map((s) => s.kind).sort(), ['irp', 'network']);
    assert.ok(view.draft.sources.every((s) => s.units.length > 0));
    // Exercise the bundled parsing dependencies separately from the Merlion case.
    const encode = (value: string) => Buffer.from(value, 'utf8').toString('base64');
    let formats = await request(route, {
      organisationName: 'Workshop format check',
      exerciseAim: 'Check continuity and recovery priorities',
    });
    for (const [kind, format, content, expected] of [
      ['network', 'drawio', encode(diagram), 'File server'],
      ['bcp', 'docx', docxBase64, 'Proposed engineering RTO: 4 hours.'],
      ['bia', 'text', encode('Priority: current drawings.'), 'Priority: current drawings.'],
      ['drp', 'text', encode('Check a restored copy.'), 'Check a restored copy.'],
    ] as const) {
      formats = await request(route + '/' + formats.draft.id + '/sources', {
        kind,
        title: 'Format check: ' + kind,
        version: '1',
        format,
        content,
        expectedRevision: formats.draft.revision,
        expectedHash: formats.contentHash,
      });
      const source = formats.draft.sources.at(-1)!;
      assert.equal(source.kind, kind);
      assert.ok(source.units.some((unit) => unit.locator && unit.text.includes(expected)));
      // Only the drawing's explicit connector is proposed, never an accepted dependency.
      assert.deepEqual(
        formats.draft.claims.map((c) => [c.predicate, c.status, c.review, c.evidence[0]?.sourceId]),
        [['diagram-link', 'proposal', 'pending', formats.draft.sources[0]!.id]],
      );
    }
    console.log(
      'Separate format check: editable diagram, continuity, impact and recovery text passed.',
    );
    return { cookie, id: view.draft.id };
  } finally {
    child.stdin.end();
    const [status] = await closed;
    clearTimeout(timeout);
    if (started) assert.equal(status, 0, 'The local server did not close normally.');
  }
}

try {
  const names = tar('-tf', archive).trim().split(/\r?\n/);
  assert.ok(
    names.every(
      (name) =>
        name.startsWith('TTX Platform/') &&
        !name.includes('..') &&
        !/\.env|access\.json|package-target\.json|\.sqlite|\.pem|\.key|\.log$|\.backup$|\/\.git\/|\/tests?\//i.test(
          name,
        ),
    ),
    'Unexpected archive contents.',
  );
  tar('-xf', archive, '-C', temporary);
  assert.ok(readFileSync(join(app, 'TTX Platform.exe')).subarray(0, 2).equals(Buffer.from('MZ')));
  if (process.argv.includes('--launcher')) checkLauncher(app);
  const reopened = await check('return', await check('documents'));
  if (useBrowser) {
    await check('resume', reopened);
    await check('exampleReport', await check('example'));
  }
  console.log(
    'Windows ZIP: clean contents, offline startup, assets, private sign-in, two PDF imports, shutdown, restart and sign-in checks passed.',
  );
  if (useBrowser)
    console.log(
      'Browser: independent fresh starts for two complete reports, source checks, new organisation, restart, manual resume and fresh approval passed.',
    );
} finally {
  assert.ok(
    dirname(realpathSync(temporary)) === realpathSync(tmpdir()) &&
      basename(temporary).startsWith('ttx-'),
    'Unexpected test folder.',
  );
  rmSync(temporary, { recursive: true, force: true });
}
