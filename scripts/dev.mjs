import { spawn } from 'node:child_process';

const server = spawn(process.execPath, ['server/index.js'], {
  stdio: 'inherit',
  env: { ...process.env, PORT: process.env.PORT || '4000' },
});

const client = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite'],
  {
    stdio: 'inherit',
    env: process.env,
  }
);

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (!server.killed) server.kill(signal);
  if (!client.killed) client.kill(signal);
  setTimeout(() => process.exit(0), 250);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
server.on('exit', (code) => {
  if (!shuttingDown && code && code !== 0) {
    console.error(`[server] exited with code ${code}`);
    shutdown('SIGTERM');
  }
});
client.on('exit', (code) => {
  if (!shuttingDown && code !== null) {
    shutdown('SIGTERM');
  }
});
