import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import semver from 'semver';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(project, 'build');
const archive = 'TTX-Platform-Windows.zip';

type InstalledPackage = {
  version: string;
  dev?: boolean;
  os?: string[];
  cpu?: string[];
  license?: string;
};

// Use the installed, locked production tree. Do not copy development tools, launch
// scripts, unrelated files in node_modules, prior builds, access files or live data.
function installRuntime(runtime: string) {
  const lock = JSON.parse(readFileSync(join(project, 'package-lock.json'), 'utf8')) as {
    packages: Record<string, InstalledPackage>;
  };
  const browser = new Set(['lucide-react', 'react', 'react-dom', 'scheduler']);
  const notices = [
    'Node.js ' + process.version + ' (MIT)',
    'See Node-LICENSE.txt and the individual package licences in runtime/node_modules.',
    '',
  ];
  for (const [path, item] of Object.entries(lock.packages)) {
    if (
      !path ||
      item.dev ||
      (item.os && !item.os.includes('win32')) ||
      (item.cpu && !item.cpu.includes('x64'))
    )
      continue;
    if (!/^(?:node_modules\/(?:@[\w.-]+\/)?[\w-][\w.-]*\/?)+$/.test(path))
      throw new Error('Unexpected dependency path in package-lock.json.');
    const source = join(project, path);
    if (realpathSync(source) !== source) throw new Error('Linked dependencies cannot be packaged.');
    const manifest = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
    if (manifest.version !== item.version)
      throw new Error('Install the locked dependencies before packaging: ' + path);
    const author = typeof manifest.author === 'string' ? manifest.author : manifest.author?.name;
    notices.push(
      [manifest.name + '@' + item.version, item.license ?? 'See package', author]
        .filter(Boolean)
        .join(' / '),
    );
    cpSync(source, join(runtime, path), {
      recursive: true,
      filter(current) {
        if (current === source) return true;
        const name = basename(current);
        if (name.startsWith('.')) return false;
        const entry = lstatSync(current);
        if (entry.isSymbolicLink()) throw new Error('Unexpected link in ' + path);
        if (/^(?:LICEN[CS]E|COPYING|NOTICE)(?:[.-].*)?$/i.test(name)) return entry.isFile();
        // Vite bundles the browser libraries. Preserve their notices without copying another UI.
        if (browser.has(manifest.name)) return false;
        if (entry.isDirectory())
          return !/^(?:node_modules|scripts|tests?|examples?|benchmarks?|bench|docs|coverage|fixtures?|demo)$/i.test(
            name,
          );
        return entry.isFile() && /\.(?:[cm]?js|json|node|wasm|bcmap|icc|pfb|ttf)$/i.test(name);
      },
    });
  }
  copyFileSync(process.execPath, join(runtime, 'node.exe'));
  // The Windows MSI omits this file. Keep the matching upstream notice from
  // https://raw.githubusercontent.com/nodejs/node/v24.19.0/LICENSE for offline builds.
  const checkedLicense = join(project, 'launcher', 'node-' + process.version + '-LICENSE.txt');
  const license = existsSync(checkedLicense)
    ? checkedLicense
    : join(dirname(process.execPath), 'LICENSE');
  const notice = existsSync(license) ? readFileSync(license, 'utf8').replaceAll('\r\n', '\n') : '';
  if (
    !notice.includes('Copyright Node.js contributors.') ||
    (process.version === 'v24.19.0' &&
      createHash('sha256').update(notice).digest('hex') !==
        '148eacf7863ef4329224a29398623077200a27194aa075569faf4a0a85566ca5')
  )
    throw new Error(
      'Use the official Windows Node.js ZIP with the matching LICENSE beside node.exe.',
    );
  writeFileSync(join(runtime, 'Node-LICENSE.txt'), notice);
  writeFileSync(join(runtime, 'Third-party notices.txt'), notices.join('\r\n'));
  writeFileSync(join(runtime, 'package.json'), JSON.stringify({ private: true, type: 'module' }));
}

async function makePackage() {
  const windows = process.env.SYSTEMROOT;
  if (
    process.platform !== 'win32' ||
    process.arch !== 'x64' ||
    !windows ||
    !semver.satisfies(process.version, '>=24.19.0 <25')
  )
    throw new Error('Package on 64-bit Windows using Node.js 24.19 or later in the 24.x series.');
  const compiler = join(windows, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
  const tar = join(windows, 'System32', 'tar.exe');
  if (!existsSync(compiler) || !existsSync(tar))
    throw new Error('Install .NET Framework 4.8 and check that Windows includes tar.exe.');
  mkdirSync(output, { recursive: true });
  if (lstatSync(output).isSymbolicLink()) throw new Error('The build folder must not be a link.');
  const stage = mkdtempSync(join(output, 'windows-'));
  try {
    const folder = join(stage, 'TTX Platform');
    const runtime = join(folder, 'runtime');
    const dist = join(runtime, 'dist');
    const samples = join(folder, 'Fictional example');
    mkdirSync(samples, { recursive: true });
    for (const name of [
      '01-Merlion-Network-Diagram.pdf',
      '02-Merlion-Incident-Response-Plan-v1.2.pdf',
    ]) {
      const file = join(project, 'docs', 'organisation', 'example-sme-02', name);
      if (!lstatSync(file).isFile())
        throw new Error('Use the two original fictional example PDFs.');
      copyFileSync(file, join(samples, name));
    }
    copyFileSync(join(project, 'launcher', 'Start here.txt'), join(folder, 'Start here.txt'));
    execFileSync(
      compiler,
      [
        '/nologo',
        '/target:winexe',
        '/optimize+',
        '/platform:x64',
        '/r:System.Windows.Forms.dll',
        '/r:System.Drawing.dll',
        '/r:System.Web.Extensions.dll',
        '/out:' + join(folder, 'TTX Platform.exe'),
        join(project, 'launcher', 'Launcher.cs'),
      ],
      { stdio: 'inherit', windowsHide: true },
    );
    execFileSync(
      process.execPath,
      [
        join(project, 'node_modules', 'typescript', 'bin', 'tsc'),
        '-p',
        'launcher/tsconfig.json',
        '--outDir',
        dist,
      ],
      { cwd: project, stdio: 'inherit', windowsHide: true },
    );
    await build({ root: project, publicDir: false, build: { outDir: join(dist, 'ui') } });
    installRuntime(runtime);
    execFileSync(tar, ['-a', '-cf', archive, basename(folder)], {
      cwd: stage,
      stdio: 'inherit',
      windowsHide: true,
    });
    const target = join(output, archive);
    if (existsSync(target) && !lstatSync(target).isFile())
      throw new Error('The ZIP destination is not a file.');
    renameSync(join(stage, archive), target);
    const digest = createHash('sha256').update(readFileSync(target)).digest('hex');
    console.log('Windows package: ' + relative(project, target) + '\nSHA-256: ' + digest);
  } finally {
    assert.ok(
      dirname(realpathSync(stage)) === realpathSync(output) &&
        basename(stage).startsWith('windows-'),
      'Unexpected build staging folder.',
    );
    rmSync(stage, { recursive: true, force: true });
  }
}

await makePackage();
