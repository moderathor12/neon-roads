import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const server = spawn('node', ['server/index.js'], {
  stdio: 'inherit',
  shell: false,
});

const client = spawn(npmCmd, ['run', 'dev:client'], {
  stdio: 'inherit',
  shell: isWin,
});

const shutdown = () => {
  server.kill('SIGTERM');
  client.kill('SIGTERM');
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.on('exit', (code) => {
  if (code !== null && code !== 0) {
    console.error(`[server] exited with code ${code}`);
    client.kill('SIGTERM');
    process.exit(code);
  }
});

client.on('exit', (code) => {
  if (code !== null && code !== 0) {
    console.error(`[client] exited with code ${code}`);
    server.kill('SIGTERM');
    process.exit(code);
  }
});
