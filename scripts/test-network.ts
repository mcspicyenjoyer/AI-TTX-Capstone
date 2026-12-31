import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { networkInterfaces, tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { chromium, expect, type Browser, type Page } from '@playwright/test';
import type { Inbox, Review } from '../src/contracts/exercise.js';
import { privateIPv4 } from '../src/server/network-config.js';
import { approvePackage, classHubJourney, signIn } from '../tests/browser/guided-journey.js';

// Test image only, on an internal bridge with no published ports. Never
// install the temporary test authority into the host or the system store.
let stage = 'isolation check';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const passInput = (page: Page) => page.getByLabel('Participant pass', { exact: true });

function certificates(home: string, address: string) {
  const passphrase = randomBytes(24).toString('hex');
  function openssl(args: string[], input = '') {
    execFileSync('openssl', args, { cwd: home, input, stdio: ['pipe', 'ignore', 'ignore'] });
  }
  const key = ['req', '-new', '-newkey', 'rsa:2048', '-nodes'];
  openssl([
    ...key,
    '-x509',
    '-days',
    '1',
    '-subj',
    '/CN=TTX isolated test CA',
    '-addext',
    'basicConstraints=critical,CA:TRUE',
    '-addext',
    'keyUsage=critical,keyCertSign,cRLSign',
    '-keyout',
    'ca.key',
    '-out',
    'ca.crt',
  ]);
  openssl([
    ...key,
    '-subj',
    '/CN=' + address,
    '-addext',
    'subjectAltName=IP:' + address,
    '-addext',
    'basicConstraints=critical,CA:FALSE',
    '-addext',
    'extendedKeyUsage=serverAuth',
    '-keyout',
    'server.key',
    '-out',
    'server.csr',
  ]);
  openssl([
    'x509',
    '-req',
    '-in',
    'server.csr',
    '-days',
    '1',
    '-CA',
    'ca.crt',
    '-CAkey',
    'ca.key',
    '-CAcreateserial',
    '-copy_extensions',
    'copy',
    '-out',
    'server.crt',
  ]);
  openssl(
    [
      'pkcs12',
      '-export',
      '-in',
      'server.crt',
      '-inkey',
      'server.key',
      '-out',
      'server.pfx',
      '-passout',
      'stdin',
    ],
    passphrase + '\n',
  );
  return { address, name: '', port: 8443, pfxPath: join(home, 'server.pfx'), passphrase };
}

function trustInBrowser(home: string) {
  for (const path of ['.pki/nssdb', '.local/share/pki/nssdb']) {
    const db = join(home, path);
    mkdirSync(db, { recursive: true });
    const run = (...args: string[]) =>
      execFileSync('certutil', ['-d', 'sql:' + db, ...args], {
        cwd: home,
        stdio: 'ignore',
        env: { HOME: home, PATH: process.env.PATH },
      });
    run('-N', '--empty-password');
    run('-A', '-t', 'C,,', '-n', 'TTX isolated test CA', '-i', 'ca.crt');
  }
}

async function desktop(
  home: string,
  settings: ReturnType<typeof certificates> | { transport: 'http'; address: string; port: number },
  visit?: (origin: string) => Promise<void>,
) {
  const expectedExit = visit ? 0 : 1;
  // Match the launcher: send network settings first, then confirm the fallback
  // on the same pipe. The isolated Linux test has no Windows Codex installation.
  const args = ['dist/server/desktop.js', '--lan'];
  if (visit) args.push('--chatgpt', '--ask-ai');
  const child = spawn(process.execPath, args, {
    env: {
      LOCALAPPDATA: home,
      HOME: home,
      PATH: process.env.PATH,
      ...(visit && 'pfxPath' in settings ? { NODE_EXTRA_CA_CERTS: join(home, 'ca.crt') } : {}),
    },
    stdio: ['pipe', 'pipe', 'ignore'],
  });
  const closed = once(child, 'close');
  const stop = () => child.kill('SIGKILL');
  let timer = setTimeout(stop, 30_000);
  const lines = createInterface({ input: child.stdout });
  try {
    const first = Promise.race([once(lines, 'line'), closed]);
    child.stdin.write(Buffer.from(JSON.stringify(settings)).toString('base64') + '\n');
    const [message] = await first;
    if (!visit) {
      assert.equal(message, 'TTX_LAN_ERROR certificate');
      return;
    }
    assert.equal(message, 'TTX_AI_WAIT missing');
    const opening = Promise.race([once(lines, 'line'), closed]);
    child.stdin.write('offline\n');
    const [ready] = await opening;
    const match = typeof ready === 'string' && /^TTX_READY (\d+) offline (\S+)$/.exec(ready);
    assert(match);
    const scheme = 'pfxPath' in settings ? 'https://' : 'http://';
    assert.equal(match[2], scheme + settings.address + ':' + settings.port + '/');
    clearTimeout(timer);
    timer = setTimeout(stop, 240_000);
    await visit('http://127.0.0.1:' + match[1]);
  } finally {
    child.stdin.end();
    const [code] = await closed;
    clearTimeout(timer);
    assert.equal(code, expectedExit);
  }
}

async function screen(browser: Browser, url: string, width: number) {
  const context = await browser.newContext({ viewport: { width, height: 840 } });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  await context.route('**/*', (route) =>
    new URL(route.request().url()).origin === new URL(url).origin
      ? route.continue()
      : route.abort(),
  );
  const response = await page.goto(url);
  assert(response && response.ok());
  if (privateIPv4(new URL(url).hostname)) {
    assert.equal((await response.serverAddr())?.ipAddress, new URL(url).hostname);
    if (url.startsWith('https:'))
      assert.equal((await response.securityDetails())?.issuer, 'TTX isolated test CA');
    else {
      assert.equal(response.url(), url);
      assert.equal((await response.securityDetails())?.issuer, undefined);
      assert.equal(await page.evaluate(() => window.isSecureContext), false);
      await expect(page.getByText(/connection is not encrypted/)).toBeVisible();
    }
    await expect(passInput(page)).toBeVisible();
    await expect(page.getByText('Facilitator sign-in')).toHaveCount(0);
  }
  return page;
}

// Use the browser's real certificate checks, origin and cookies, including
// for requests the participant screen does not offer.
function status(page: Page, path: string, body?: object) {
  return page.evaluate(
    async ({ path, body }) =>
      (
        await fetch(
          path,
          body
            ? {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify(body),
              }
            : {},
        )
      ).status,
    { path, body },
  );
}
async function readPass(page: Page, index: number) {
  const row = page.locator('.network-seats li').nth(index);
  const reveal = row.getByRole('button', { name: /^Show pass for / });
  await reveal.click();
  const value = await row.locator('output').innerText();
  assert(/^\d{8}$/.test(value));
  const hide = row.getByRole('button', { name: /^Hide pass for / });
  const role = (await hide.getAttribute('aria-label'))!.slice('Hide pass for '.length);
  await hide.click();
  return { role, value };
}
async function joinRole(page: Page, pass: Awaited<ReturnType<typeof readPass>>) {
  await passInput(page).fill(pass.value);
  await button(page, 'Sign in').click();
  await expect(page.locator('.summary-role')).toHaveText(pass.role);
  const { protocol, port } = new URL(page.url());
  const secure = protocol === 'https:';
  const name = secure ? '__Host-ttx_participant' : 'ttx_lan_' + port;
  const cookie = (await page.context().cookies()).find((c) => c.name === name);
  assert(cookie && cookie.secure === secure && cookie.httpOnly && cookie.sameSite === 'Strict');
}

async function directExercise(home: string, address: string, browser: Browser) {
  const settings = { transport: 'http', address, port: 8080 } as const;
  const url = 'http://' + address + ':8080/';
  await desktop(home, settings, async (origin) => {
    const owner = await screen(browser, origin + '/?guided=1', 1366);
    const { facilitator } = JSON.parse(
      readFileSync(join(home, 'TTX Platform', 'Data', 'demo-access.json'), 'utf8'),
    );
    const people: { page: Page; actorId: string; revision: string; prefix: string }[] = [];
    let signIns = 0;
    function observe(page: Page) {
      page.on('response', (response) => {
        if (
          response.request().method() === 'POST' &&
          response.ok() &&
          ['/api/session', '/api/room/join'].includes(new URL(response.url()).pathname)
        )
          signIns++;
      });
    }
    observe(owner);
    await signIn(owner, facilitator);
    await classHubJourney(
      owner,
      facilitator,
      async (step) => {
        stage = 'direct exercise: ' + step;
        if (step === 'brief') {
          await expect(owner.getByLabel('Participant address', { exact: true })).toHaveValue(url);
          await expect(button(owner, 'Hand over')).toHaveCount(0);
          await expect(button(owner, 'Create participant passes')).toHaveCount(0);
        }
        if (step === 'inboxes') {
          // Check each participant's actual messages against the locked role text
          // while access is still active. An inbox count alone could miss a swap.
          assert.equal(new Set(people.map((person) => person.actorId)).size, 3);
          const res = await owner.request.get(origin + people[0]!.prefix + '/review');
          assert.equal(res.status(), 200);
          const review: Review = await res.json();
          assert.equal(review.releases.length, 8);
          for (const { page, actorId, revision, prefix } of people) {
            const role = review.members.find((m) => m.actorId === actorId)?.roleId;
            assert(role);
            const result = await page.request.get(new URL(prefix + '/inbox', url).href, {
              headers: { 'x-ttx-seat': revision },
            });
            assert.equal(result.status(), 200);
            const inbox: Inbox = await result.json();
            assert.equal(inbox.length, review.releases.length);
            for (const release of review.releases) {
              const update = review.package.injects.find((u) => u.id === release.injectId);
              const approved: string | undefined = update?.roleBodies?.find(
                (r) => r.roleId === role,
              )?.body;
              assert(approved && release.recipientIds.includes(actorId));
              assert.equal(inbox.find((item) => item.id === release.id)?.body, approved);
            }
          }
        }
      },
      undefined,
      async (seat, index) => {
        stage = 'direct participant page ' + (index + 1);
        const page = await screen(browser, url, [390, 768, 1280][index]!);
        observe(page);
        stage = 'direct participant sign-in ' + (index + 1);
        await joinRole(page, seat);
        stage = 'direct participant access ' + (index + 1);
        const response = await page.request.get(url + 'api/me');
        assert.equal(response.status(), 200);
        const { actor, revision } = await response.json();
        const list = await page.request.get(url + 'api/tracks/technical/runs', {
          headers: { 'x-ttx-seat': revision },
        });
        const exercises = await list.json();
        assert.equal(exercises.length, 1);
        const prefix = '/api/tracks/technical/runs/' + exercises[0].id;
        people.push({ page, actorId: actor.id, revision, prefix });
        for (const path of [
          '/api/profiles',
          '/api/intakes',
          '/api/packages',
          prefix + '/review',
          prefix + '/activity',
          prefix + '/interpretations',
          prefix + '/record-reports',
          prefix + '/aars',
        ])
          assert.equal(await status(page, path), 404);
        return page;
      },
    );
    stage = 'direct exercise: access after completion';
    assert.equal(signIns, 4);
    assert.equal(people.length, 3);
    for (const { page } of people) {
      assert.equal(await status(page, '/api/me'), 401);
      await expect(passInput(page)).toBeVisible({ timeout: 12000 });
      await expect(page.locator('.participant-shell')).toHaveCount(0);
    }
  });
}

async function exercise(browser: Browser, origin: string, url: string, code: string) {
  stage = 'offline example and package approval';
  const owner = await screen(browser, origin + '/?guided=1', 1366);
  await signIn(owner, code);
  const click = (name: string) => button(owner, name).click();
  await click('Try the ClassHub example');
  await owner.getByLabel(/I reviewed the organisation/).check();
  await click('Confirm and use this version');
  await approvePackage(owner, async () => {});
  stage = 'private network passes';
  await expect(owner.getByLabel('Participant address', { exact: true })).toHaveValue(url);
  const issued = owner.waitForResponse((r) => r.url().endsWith('/network/passes'));
  await click('Create network passes');
  const { runId } = (await issued).request().postDataJSON() as { runId: string };
  assert(runId);
  await expect(owner.locator('.network-seats li')).toHaveCount(3);
  const passes = [];
  for (let i = 0; i < 3; i++) passes.push(await readPass(owner, i));
  assert.equal(new Set(passes.map((p) => p.value)).size, 3);
  const people = await Promise.all([390, 768, 1280].map((width) => screen(browser, url, width)));
  const first = people[0]!,
    second = people[1]!;
  stage = 'participant-only sign-in and one-time use';
  assert.equal(
    await status(first, '/api/session', { username: 'facilitator', accessCode: 'not-a-code' }),
    404,
  );
  for (const [i, page] of people.entries()) {
    if (i === 1)
      assert.equal(await status(page, '/api/room/join', { pass: passes[0]!.value }), 401);
    await joinRole(page, passes[i]!);
    await expect(page.getByText('Exercise briefing', { exact: true }).first()).toBeVisible();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    for (const path of ['review', 'interpretations', 'aars', 'record-reports'])
      assert.equal(await status(page, '/api/tracks/technical/runs/' + runId + '/' + path), 404);
  }
  stage = 'replace one role only';
  owner.once('dialog', (d) => d.accept());
  await click('Replace pass for ' + passes[0]!.role);
  const replacement = await readPass(owner, 0);
  assert.notEqual(replacement.value, passes[0]!.value);
  assert.equal(await status(first, '/api/me'), 401);
  assert.equal(await status(second, '/api/me'), 200);
  await first.reload();
  await joinRole(first, replacement);
  stage = 'open a second tab on the same role';
  const sibling = await first.context().newPage();
  await sibling.goto(url);
  await expect(sibling.locator('.summary-role')).toHaveText(replacement.role);
  stage = 'sign out and lock both tabs';
  await button(first, 'Sign out').click();
  await expect(passInput(first)).toBeVisible();
  await expect(passInput(sibling)).toBeVisible({ timeout: 12000 });
  assert.equal(await status(first, '/api/me'), 401);
  await sibling.close();
  stage = 'show sign-out to the facilitator';
  await expect(owner.locator('.network-seats li').first()).toContainText('Ended', {
    timeout: 12000,
  });
  stage = 'join again after signing out';
  await click('Replace pass for ' + replacement.role);
  await joinRole(first, await readPass(owner, 0));
  stage = 'release and team reply';
  await owner.getByLabel(/I have briefed the team/).check();
  await click('Confirm briefing and start');
  await click('Approve update');
  await click('Send to selected inboxes');
  await expect(owner.getByText('No team response recorded.', { exact: true })).toBeVisible();
  // Stay signed in and wait for normal delivery. A reload could hide a
  // regression where the participant never receives new updates during play.
  for (const page of people) {
    await expect(button(page, 'Submit team response')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/The team sees the latest reply/)).toBeVisible();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  const answer = 'Operations will keep a paper attendance list while IT checks the reports.';
  const actions = first.getByLabel('What will the team do, and who will do it?', { exact: true });
  await actions.fill(answer);
  stage = 'hide a private draft during a connection failure and recover the same seat';
  await first.route('**/api/me', (route) => route.abort('connectionfailed'));
  await expect(first.getByText(/Cannot reach this exercise/)).toBeVisible({ timeout: 12000 });
  await expect(actions).toBeHidden();
  await first.unroute('**/api/me');
  await button(first, 'Try again').click();
  await expect(actions).toBeVisible();
  await expect(actions).toHaveValue(answer);
  stage = 'submit only the recovered reply';
  await first
    .getByLabel('Why did you choose this?', { exact: true })
    .fill('Access to the shared list is uncertain.');
  await button(first, 'Submit team response').click();
  await expect(owner.getByText(answer, { exact: true }).first()).toBeVisible({ timeout: 15000 });
  await owner
    .getByLabel('What did the team decide, and why can you move on?', { exact: true })
    .fill('The team proposed a temporary attendance list. No recovery was claimed.');
  await click('Record review and close');
  await expect(button(owner, 'Approve update')).toBeVisible();
  stage = 'close network access';
  await owner.getByText('Briefing and roles', { exact: true }).click();
  owner.once('dialog', (d) => d.accept());
  await click('End network access');
  await expect(button(owner, 'Create network passes')).toBeVisible();
  for (const page of people) {
    assert.equal(await status(page, '/api/me'), 401);
    await expect(passInput(page)).toBeVisible({ timeout: 12000 });
    await expect(page.locator('.participant-shell')).toHaveCount(0);
  }
  stage = 'new passes before restart';
  await click('Create network passes');
  const active = await readPass(owner, 0),
    unused = await readPass(owner, 1);
  await joinRole(first, active);
  await owner.close();
  return { first, unused };
}

async function run() {
  assert(process.platform === 'linux' && process.env.TTX_ISOLATED_TEST === 'yes');
  const address = Object.values(networkInterfaces())
    .flat()
    .find((n) => n && !n.internal && n.family === 'IPv4' && privateIPv4(n.address))?.address;
  assert(address);
  process.umask(0o077);
  const home = mkdtempSync(join(tmpdir(), 'ttx-network-'));
  try {
    const launch = (profile: string) =>
      chromium.launch({
        env: {
          HOME: profile,
          PATH: process.env.PATH,
          XDG_DATA_HOME: join(profile, '.local/share'),
        },
      });
    stage = 'direct HTTP before any certificates exist';
    const direct = mkdtempSync(join(home, 'direct-'));
    const client = await launch(direct);
    try {
      await directExercise(direct, address, client);
    } finally {
      await client.close();
    }
    console.log(
      'Direct HTTP passed: confirmed offline fallback, four sign-ins, 24 matching role messages, eight releases, five replies, reviewed report and sign-out.',
    );
    stage = 'temporary authority';
    const settings = certificates(home, address);
    const url = 'https://' + address + ':' + settings.port + '/';
    stage = 'reject untrusted server certificate';
    await desktop(home, settings);
    let browser: Browser | undefined;
    let saved: Awaited<ReturnType<typeof exercise>> | undefined;
    try {
      stage = 'trusted desktop startup';
      await desktop(home, settings, async (origin) => {
        stage = 'browser rejection before trust';
        const untrusted = await launch(mkdtempSync(join(home, 'untrusted-')));
        try {
          const page = await untrusted.newPage();
          await assert.rejects(page.goto(url), /ERR_CERT_AUTHORITY_INVALID/);
        } finally {
          await untrusted.close();
        }
        stage = 'temporary browser trust';
        trustInBrowser(home);
        browser = await launch(home);
        const { facilitator } = JSON.parse(
          readFileSync(join(home, 'TTX Platform', 'Data', 'demo-access.json'), 'utf8'),
        );
        saved = await exercise(browser, origin, url, facilitator);
      });
      stage = 'restart and session privacy';
      await desktop(home, settings, async () => {
        assert(saved);
        const { first, unused } = saved;
        await first.goto(url);
        await expect(passInput(first)).toBeVisible();
        assert.equal(await status(first, '/api/me'), 401);
        assert.equal(await status(first, '/api/room/join', { pass: unused.value }), 401);
        await expect(first.locator('.participant-shell')).toHaveCount(0);
      });
    } finally {
      await browser?.close();
    }
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
}

try {
  await run();
  console.log(
    'HTTPS passed: confirmed offline fallback, certificate trust, three roles, one-time passes, replacement, sign-out, reconnect, team reply, closure and restart.',
  );
} catch (error) {
  // Browser diagnostics can contain access codes, cookies or exercise text.
  const at =
    error instanceof Error
      ? error.stack?.match(/(?:test-network|guided-journey)\.ts:\d+:\d+/)?.[0]
      : undefined;
  console.error('Offline network check failed during ' + stage + (at ? ' at ' + at : '') + '.');
  process.exitCode = 1;
}
