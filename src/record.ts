import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Opens a real browser via Playwright's own `codegen` for the user to click
 * through a flow, and captures the test file it writes. This intentionally
 * does not reimplement browser remote-control — codegen already does that
 * reliably. Resolves once the user closes the recording browser window.
 */
export async function recordFlow(url: string, outFile: string): Promise<string> {
  const absOut = path.resolve(outFile);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });

  await new Promise<void>((resolve, reject) => {
    const proc = spawn('npx', ['playwright', 'codegen', url, '--target', 'playwright-test', '-o', absOut], {
      stdio: 'inherit',
      shell: true,
    });
    proc.on('close', (code) => {
      // codegen exits non-zero when the user just closes the window; that's
      // the normal end-of-recording path, not a failure, as long as it wrote a file.
      if (fs.existsSync(absOut)) resolve();
      else reject(new Error(`codegen exited with code ${code} and produced no output file`));
    });
    proc.on('error', reject);
  });

  return fs.readFileSync(absOut, 'utf-8');
}
