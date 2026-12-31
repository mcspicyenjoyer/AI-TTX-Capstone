import { lstatSync, readFileSync } from 'node:fs';
import { isIPv4 } from 'node:net';
import { isAbsolute } from 'node:path';
import { checkServerIdentity, connect, createSecureContext, getCACertificates } from 'node:tls';
import { Type } from '@sinclair/typebox';
import { readStored } from './validation.js';

export class NetworkError extends Error {
  constructor(readonly reason: 'settings' | 'certificate' | 'port') {
    super(
      {
        settings: 'Check the private network address, name and port.',
        certificate: 'Check the certificate, password, address and trust on this computer.',
        port: 'Cannot open the selected network address and port. Check the connection or choose another port.',
      }[reason],
    );
  }
}

export function privateIPv4(ip: string) {
  if (!isIPv4(ip)) return false;
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || (a === 172 && b! >= 16 && b! <= 31) || (a === 192 && b === 168);
}

const endpoint = {
  address: Type.String({ maxLength: 15 }),
  port: Type.Integer({ minimum: 1024, maximum: 65535 }),
};
// Plain HTTP is a separate choice, never a fallback for missing or invalid TLS settings.
const settings = Type.Union([
  Type.Object({ ...endpoint, transport: Type.Literal('http') }, { additionalProperties: false }),
  Type.Object(
    {
      ...endpoint,
      name: Type.String({ maxLength: 253 }),
      pfxPath: Type.String({ minLength: 1, maxLength: 4096 }),
      passphrase: Type.String({ maxLength: 512, pattern: '^[^\\x00-\\x1f\\x7f-\\x9f]*$' }),
    },
    { additionalProperties: false },
  ),
]);

function readPrivateFile(path: string, limit: number) {
  if (!isAbsolute(path) || (process.platform === 'win32' && !/^[a-z]:[\\/]/i.test(path)))
    throw new NetworkError('certificate');
  const file = lstatSync(path);
  if (!file.isFile() || file.size > limit) throw new NetworkError('certificate');
  return readFileSync(path);
}

// A name may identify this private listener. It is never a destination for an
// outbound request. The TLS check connects only to our own bound interface.
export function networkConfig(value: unknown, container = false, authorityPath?: string) {
  let input;
  try {
    input = readStored(settings, value);
  } catch {
    throw new NetworkError('settings');
  }
  const { address, port } = input;
  if (!privateIPv4(address)) throw new NetworkError('settings');
  const host = container ? '0.0.0.0' : address;
  if ('transport' in input) {
    if (authorityPath !== undefined) throw new NetworkError('settings');
    return { host, port, origin: 'http://' + address + ':' + port, https: undefined };
  }
  const { passphrase, pfxPath } = input;
  const name = input.name.toLowerCase() || address;
  const dns = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  if (name !== address && (!dns.test(name) || name.endsWith('.localhost')))
    throw new NetworkError('settings');
  try {
    if (!/\.(?:pfx|p12)$/i.test(pfxPath)) throw new NetworkError('certificate');
    const pfx = readPrivateFile(pfxPath, 1024 * 1024);
    const authority = authorityPath ? readPrivateFile(authorityPath, 1024 * 1024) : undefined;
    const https = { pfx, passphrase, minVersion: 'TLSv1.2' as const, handshakeTimeout: 10_000 };
    createSecureContext(https);
    return {
      name,
      port,
      host,
      origin: 'https://' + name + ':' + port,
      https,
      authority,
    };
  } catch {
    throw new NetworkError('certificate');
  }
}
export type NetworkConfig = ReturnType<typeof networkConfig>;

export function managedNetwork(env: NodeJS.ProcessEnv) {
  const keys = Object.keys(env).filter((name) => name.startsWith('TTX_LAN_'));
  if (!keys.length) return;
  if (env.TTX_LAN_TRANSPORT === 'http') {
    if (keys.some((key) => !['TTX_LAN_ADDRESS', 'TTX_LAN_PORT', 'TTX_LAN_TRANSPORT'].includes(key)))
      throw new NetworkError('settings');
    return networkConfig(
      { transport: 'http', address: env.TTX_LAN_ADDRESS, port: Number(env.TTX_LAN_PORT ?? '8080') },
      env.TTX_CONTAINER === 'true',
    );
  }
  if (env.TTX_LAN_TRANSPORT !== undefined && env.TTX_LAN_TRANSPORT !== 'https')
    throw new NetworkError('settings');
  let passphrase = '';
  if (env.TTX_LAN_PASSWORD_FILE) {
    try {
      passphrase = readPrivateFile(env.TTX_LAN_PASSWORD_FILE, 2048)
        .toString('utf8')
        .replace(/\r?\n$/, '');
    } catch {
      throw new NetworkError('certificate');
    }
  }
  return networkConfig(
    {
      address: env.TTX_LAN_ADDRESS,
      name: env.TTX_LAN_NAME ?? '',
      port: Number(env.TTX_LAN_PORT ?? '8443'),
      pfxPath: env.TTX_LAN_PFX,
      passphrase,
    },
    env.TTX_CONTAINER === 'true',
    env.TTX_LAN_CA_FILE,
  );
}

export function verifyNetworkCertificate(config: Extract<NetworkConfig, { name: string }>) {
  return new Promise<void>((resolve, reject) => {
    const socket = connect({
      host: config.host === '0.0.0.0' ? '127.0.0.1' : config.host,
      port: config.port,
      servername: isIPv4(config.name) ? undefined : config.name,
      ca: config.authority ?? [...getCACertificates('default'), ...getCACertificates('system')],
      rejectUnauthorized: true,
      checkServerIdentity: (_, cert) => checkServerIdentity(config.name, cert),
    });
    const fail = () => {
      socket.destroy();
      reject(new NetworkError('certificate'));
    };
    socket.setTimeout(5_000, fail);
    socket.once('error', fail);
    socket.once('close', fail);
    socket.once('secureConnect', () => {
      const cert = socket.getPeerX509Certificate();
      if (!cert || cert.ca) return fail();
      // Do not accept a legacy Common Name instead of a subject alternative name.
      if (
        isIPv4(config.name)
          ? !cert.checkIP(config.name)
          : !cert.checkHost(config.name, { subject: 'never' })
      )
        return fail();
      socket.off('close', fail);
      socket.end();
      resolve();
    });
  });
}
