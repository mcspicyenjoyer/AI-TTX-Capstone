import assert from 'node:assert/strict';
import fs, { mkdirSync, mkdtempDisposableSync, symlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Readable } from 'node:stream';
import { test } from 'node:test';
import { inspect } from 'node:util';
import { desktopAiChoice, desktopNetwork } from '../src/server/desktop.js';
import {
  managedNetwork,
  networkConfig,
  NetworkError,
  privateIPv4,
} from '../src/server/network-config.js';

const settings = {
  address: '192.168.5.21',
  name: 'host-marker.office.example',
  port: 8443,
  pfxPath: 'file-marker.pfx',
  passphrase: 'password-marker',
};
const http = { address: settings.address, port: 8080, transport: 'http' };

test('network startup keeps the same launcher pipe open for an immediate AI fallback or retry', async () => {
  const input = new PassThrough();
  try {
    const network = desktopNetwork(input);
    input.write(Buffer.from(JSON.stringify(http)).toString('base64') + '\n');
    assert.equal((await network).port, 8080);
    input.resume();
    for (const answer of ['retry', 'offline']) {
      const pending = desktopAiChoice(input, 'missing');
      setImmediate(() => input.write(answer + '\n'));
      const timeout = setTimeout(() => input.end(), 1500);
      try {
        assert.equal(await pending, answer);
      } finally {
        clearTimeout(timeout);
      }
    }
    assert.equal(input.listenerCount('data'), 0);
  } finally {
    input.destroy();
  }
});

test('the launcher accepts one split UTF-8 preamble before the private network settings', async () => {
  const frame = Buffer.from(JSON.stringify(http)).toString('base64') + '\n';
  const input = Readable.from([Buffer.from([0xef]), Buffer.from([0xbb, 0xbf]), Buffer.from(frame)]);
  assert.equal((await desktopNetwork(input)).origin, 'http://192.168.5.21:8080');
  for (const prefix of ['\ufeff\ufeff', '\ufeff ', '\ufffd'])
    await assert.rejects(
      desktopNetwork(Readable.from([Buffer.from(prefix + frame)])),
      NetworkError,
    );
});

test('a private address and port are enough when the launcher explicitly requests HTTP', async () => {
  const encoded = Buffer.from(JSON.stringify(http)).toString('base64');
  const result = await desktopNetwork(Readable.from([encoded + '\n']));
  assert.deepEqual(result, {
    host: settings.address,
    port: 8080,
    origin: 'http://192.168.5.21:8080',
    https: undefined,
  });
  assert.equal(networkConfig({ ...http, port: 4711 }).origin, 'http://192.168.5.21:4711');
  assert.equal(networkConfig(http, true).host, '0.0.0.0');
});

test('HTTP is not inferred from missing certificates and cannot carry HTTPS options', () => {
  for (const bad of [
    { address: http.address, port: http.port },
    { ...http, transport: 'auto' },
    { ...http, name: '' },
    { ...http, pfxPath: settings.pfxPath },
    { ...http, passphrase: settings.passphrase },
    { ...http, extra: true },
    { ...settings, transport: 'http' },
  ])
    rejects(() => networkConfig(bad), 'settings');
  rejects(() => networkConfig(http, false, 'ca.pem'), 'settings');
  for (const port of [null, 80, 1023, 65536, 8080.5, '8080'])
    rejects(() => networkConfig({ ...http, port }), 'settings');
});

test('managed HTTP requires a private address, not certificate files or a guessed protocol', () => {
  const env = { TTX_LAN_ADDRESS: http.address, TTX_LAN_TRANSPORT: 'http' };
  assert.deepEqual(managedNetwork(env), networkConfig(http));
  assert.deepEqual(managedNetwork({ ...env, TTX_CONTAINER: 'true' }), networkConfig(http, true));
  assert.equal(managedNetwork({ ...env, TTX_LAN_PORT: '9999' })?.port, 9999);
  for (const extra of [
    { TTX_LAN_NAME: 'office.example' },
    { TTX_LAN_PFX: settings.pfxPath },
    { TTX_LAN_PASSWORD_FILE: 'password-marker' },
    { TTX_LAN_CA_FILE: 'ca.pem' },
    { TTX_LAN_TRANSPORT: 'auto' },
    { TTX_LAN_TRANSPORT: 'https' },
    { TTX_LAN_ADDRESS: undefined },
    { TTX_LAN_ADDRESS: '0.0.0.0' },
    { TTX_LAN_PORT: '0' },
  ])
    rejects(() => managedNetwork({ ...env, ...extra }), 'settings');
});

test('the launcher reads one bounded private settings line and never echoes input in errors', async () => {
  const encoded = Buffer.from(JSON.stringify(settings)).toString('base64');
  for (const [chunks, reason] of [
    [[], 'settings'],
    [[encoded], 'settings'],
    [['password-marker!\n'], 'settings'],
    [['A'.repeat(48_001) + '\n'], 'settings'],
    [[encoded + '\n' + encoded + '\n'], 'settings'],
    [[Buffer.from('not JSON password-marker').toString('base64') + '\n'], 'settings'],
    [[encoded.slice(0, 8), encoded.slice(8) + '\r\n'], 'certificate'],
  ] as const) {
    await assert.rejects(desktopNetwork(Readable.from(chunks)), (error) => {
      assert(error instanceof NetworkError);
      assert.equal(error.reason, reason);
      assert(!inspect(error).includes(encoded));
      assert.doesNotMatch(inspect(error), /password-marker|host-marker|file-marker/);
      return true;
    });
  }
});

function rejects(start: () => unknown, reason: NetworkError['reason']) {
  assert.throws(start, (error: unknown) => {
    assert(error instanceof NetworkError);
    assert.equal(error.reason, reason);
    assert.equal(error.cause, undefined);
    assert.doesNotMatch(
      inspect(error),
      /192\.168\.5\.21|host-marker|file-marker|password-marker|content-marker/,
    );
    return true;
  });
}

test('the network address must be private IPv4, even in a container', () => {
  for (const address of ['10.0.0.1', '172.16.0.1', '172.31.255.254', '192.168.5.21']) {
    assert(privateIPv4(address));
    // Valid addresses reach the certificate check. The relative file is never opened.
    rejects(() => networkConfig({ ...settings, address, name: address }), 'certificate');
  }
  for (const address of [
    '',
    '0.0.0.0',
    '127.0.0.1',
    '169.254.1.2',
    '172.15.255.254',
    '172.32.0.1',
    '192.169.1.1',
    '192.168.5.256',
    '10.1',
    '10.0.01.1',
    '::1',
    '::ffff:10.0.0.1',
  ]) {
    assert(!privateIPv4(address));
    rejects(() => networkConfig({ ...http, address }, true), 'settings');
    rejects(() => networkConfig({ ...settings, address }, true), 'settings');
  }
});

test('certificate names cannot change the address, port or path', () => {
  for (const name of [
    'localhost',
    'ttx.LOCALHOST',
    'single',
    '192.168.5.22',
    '203.0.113.1',
    'a.1org',
    'https://host.example',
    'host.example:8443',
    'host.example/',
    'user@host.example',
    'a..example',
    'a-.example',
    'a.-example',
    '*.example',
    'a.example\n',
    'a'.repeat(64) + '.example',
  ]) {
    rejects(() => networkConfig({ ...settings, name }), 'settings');
  }
  const label = 'a'.repeat(63);
  const longest = [label, label, label, 'b'.repeat(61)].join('.');
  rejects(() => networkConfig({ ...settings, name: longest }), 'certificate');
  rejects(() => networkConfig({ ...settings, name: longest + 'b' }), 'settings');
});

test('network settings require the complete object and bounded fields without coercion', () => {
  for (const value of [null, [], {}, settings.address, { ...settings, extra: true }])
    rejects(() => networkConfig(value), 'settings');
  for (const port of [0, 1023, 65536, 8443.5, '8443', NaN])
    rejects(() => networkConfig({ ...settings, port }), 'settings');
  for (const passphrase of [undefined, 'a'.repeat(513), 'a\nb', 'a\0b', 'a\x7fb'])
    rejects(() => networkConfig({ ...settings, passphrase }), 'settings');
  for (const pfxPath of ['', 'p'.repeat(4097)])
    rejects(() => networkConfig({ ...settings, pfxPath }), 'settings');
  rejects(
    () => networkConfig({ ...settings, name: '', passphrase: '', port: 1024 }),
    'certificate',
  );
  rejects(
    () => networkConfig({ ...settings, passphrase: 'a'.repeat(512), port: 65535 }),
    'certificate',
  );
});

test('certificate checks reject unsafe paths before reading and keep file errors private', (t) => {
  const root = mkdtempDisposableSync(join(tmpdir(), 'ttx-file-marker-'));
  t.after(() => root.remove());
  const file = join(root.path, 'invalid.pfx');
  const empty = join(root.path, 'empty.p12');
  const other = join(root.path, 'invalid.pem');
  const large = join(root.path, 'large.p12');
  const folder = join(root.path, 'folder.pfx');
  const link = join(root.path, 'link.pfx');
  writeFileSync(file, 'content-marker');
  writeFileSync(empty, '');
  writeFileSync(other, 'content-marker');
  writeFileSync(large, Buffer.alloc(1024 * 1024 + 1));
  mkdirSync(folder);
  try {
    symlinkSync(file, link);
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'EPERM')) throw error;
    // Some Windows profiles cannot create links. Model a file link whose target is readable.
    writeFileSync(link, 'content-marker');
    const stat = fs.lstatSync;
    const linked = Object.assign(stat(link), { isFile: () => false, isSymbolicLink: () => true });
    t.mock.method(fs, 'lstatSync', (path: string) => (path === link ? linked : stat(path)));
  }

  // Invalid content and unsafe paths have the same public error. Check which files were read.
  const read = t.mock.method(fs, 'readFileSync');
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });
  const invalid = [settings.pfxPath, join(root.path, 'missing.pfx'), other, large, folder, link];
  for (const pfxPath of invalid)
    rejects(() => networkConfig({ ...settings, pfxPath }), 'certificate');
  rejects(() => networkConfig({ ...settings, pfxPath: empty }), 'certificate');
  rejects(() => networkConfig({ ...settings, pfxPath: file }), 'certificate');
  const reads = read.mock.calls.map((call) => String(call.arguments[0]));
  assert.deepEqual(
    reads.filter((path) => invalid.includes(path) || path === file),
    [file],
  );
});

test('managed startup stays local by default and rejects incomplete or invalid network settings', (t) => {
  assert.equal(managedNetwork({}), undefined);
  assert.equal(managedNetwork({ TTX_CONTAINER: 'true', TTX_PORT: '3000' }), undefined);
  for (const env of [
    { TTX_LAN_NAME: '' },
    { TTX_LAN_UNKNOWN: 'true' },
    { TTX_LAN_ADDRESS: settings.address },
  ])
    rejects(() => managedNetwork(env), 'settings');

  const root = mkdtempDisposableSync(join(tmpdir(), 'ttx-file-marker-'));
  t.after(() => root.remove());
  const env = { TTX_LAN_ADDRESS: settings.address, TTX_LAN_PFX: join(root.path, 'private.p12') };
  const passwordFile = join(root.path, 'password-marker');
  const withFile = { ...env, TTX_LAN_PASSWORD_FILE: passwordFile };
  rejects(() => managedNetwork({ ...env, TTX_LAN_PORT: 'wrong' }), 'settings');
  rejects(() => managedNetwork({ ...env, TTX_LAN_NAME: 'localhost' }), 'settings');
  rejects(() => managedNetwork(withFile), 'certificate');
  writeFileSync(passwordFile, 'x'.repeat(2049));
  rejects(() => managedNetwork(withFile), 'certificate');
  writeFileSync(passwordFile, 'password-marker\nsecond line');
  rejects(() => managedNetwork(withFile), 'settings');
  writeFileSync(passwordFile, 'password-marker\r\n');
  rejects(() => managedNetwork(withFile), 'certificate');
});
