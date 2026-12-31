import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

// Optional, non-interactive WinForms check. Work only under this test's extracted ZIP.
export function checkLauncher(folder: string): void {
  const windows = process.env.SYSTEMROOT;
  const app = realpathSync(folder);
  const temporary = dirname(app);
  if (
    !windows ||
    process.platform !== 'win32' ||
    dirname(temporary) !== realpathSync(tmpdir()) ||
    !basename(temporary).startsWith('ttx-') ||
    basename(app) !== 'TTX Platform'
  )
    throw new Error('Use a separate Windows ZIP test folder.');
  const checker = join(app, 'Check.exe');
  execFileSync(
    join(windows, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
    [
      '/nologo',
      '/target:exe',
      '/platform:x64',
      '/r:System.Windows.Forms.dll',
      '/r:System.Drawing.dll',
      '/r:System.Web.Extensions.dll',
      '/out:' + checker,
      resolve('launcher/Check.cs'),
    ],
    { windowsHide: true, stdio: 'inherit' },
  );
  execFileSync(checker, [], {
    cwd: app,
    windowsHide: true,
    stdio: 'inherit',
    timeout: 120_000,
    env: {
      SYSTEMROOT: windows,
      WINDIR: windows,
      PATH: join(windows, 'System32'),
      TEMP: temporary,
      TMP: temporary,
      LOCALAPPDATA: temporary,
      USERPROFILE: temporary,
      APPDATA: temporary,
    },
  });
}
