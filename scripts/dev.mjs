import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const serverProc = spawn('node', ['--watch', 'server/index.mjs'], {
  cwd: rootDir,
  stdio: 'inherit',
});

const clientProc = spawn(npmCmd, ['run', 'dev:client'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: isWindows,
});

function shutdown(code = 0) {
  serverProc.kill();
  clientProc.kill();
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

serverProc.on('exit', (code) => {
  if (code && code !== 0) shutdown(code);
});

clientProc.on('exit', (code) => {
  if (code && code !== 0) shutdown(code);
});
