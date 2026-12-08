const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const mode = process.argv[2] === 'start' ? 'start' : 'dev';
const rootDir = path.resolve(__dirname, '..');
const backendDir = path.join(rootDir, 'backend');
const frontendDir = path.join(rootDir, 'frontend');

const missingDeps = [];
if (!fs.existsSync(path.join(backendDir, 'node_modules'))) missingDeps.push('backend');
if (!fs.existsSync(path.join(frontendDir, 'node_modules'))) missingDeps.push('frontend');

if (missingDeps.length > 0) {
  console.error(
    `[EduMentor] Missing node_modules in: ${missingDeps.join(', ')}.\n` +
      'Run "npm run install:all" first, then re-run "npm run dev".'
  );
  process.exit(1);
}

function launchService(name, cwd) {
  const child = spawn('npm', ['run', mode], {
    cwd,
    shell: true,
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  const prefixStream = (stream, target) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        target.write(`[${name}] ${line}\n`);
      }
    });
    stream.on('end', () => {
      if (buffer) target.write(`[${name}] ${buffer}\n`);
    });
  };

  prefixStream(child.stdout, process.stdout);
  prefixStream(child.stderr, process.stderr);

  child.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return child;
}

console.log(`[EduMentor] Starting backend and frontend in "${mode}" mode...`);
const backendProc = launchService('backend', backendDir);
const frontendProc = launchService('frontend', frontendDir);

function shutdown() {
  backendProc.kill();
  frontendProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);