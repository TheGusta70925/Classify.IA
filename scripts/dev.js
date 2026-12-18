import { spawn, spawnSync } from 'node:child_process';

const isWin = process.platform === 'win32';
const npmBin = isWin ? 'npm.cmd' : 'npm';

const COLORS = {
  api: '\x1b[36m',
  worker: '\x1b[33m',
  web: '\x1b[32m',
  reset: '\x1b[0m',
};

/**
 * Runs a startup preparation step synchronously and exits if it fails.
 *
 * @param {string} label
 * @param {string} command
 * @param {string[]} args
 */
function runStep(label, command, args) {
  console.log(`\n> ${label}...`);
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: isWin,
  });

  if (result.error) {
    console.error(`Falha ao executar "${label}":`, result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

/**
 * Pipes a child stream with a colored service prefix per line.
 *
 * @param {NodeJS.ReadableStream | null} stream
 * @param {string} prefix
 * @param {NodeJS.WriteStream} target
 */
function pipeWithPrefix(stream, prefix, target) {
  if (!stream) return;
  let buffer = '';

  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${prefix} ${buffer}\n`);
    }
  });
}

/**
 * Terminates a child process and its descendant tree.
 *
 * @param {import('node:child_process').ChildProcess} child
 */
function killTree(child) {
  if (!child.pid || child.killed) return;

  if (isWin) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
    });
    return;
  }

  child.kill('SIGTERM');
}

runStep('Subindo PostgreSQL e Langfuse no Docker', 'docker', [
  'compose',
  'up',
  '-d',
  '--wait',
  'postgres',
  'langfuse',
]);
runStep('Executando migrations', npmBin, ['run', 'migrate:latest']);
runStep('Executando seeds', npmBin, ['run', 'seed:run']);

const services = [
  { name: 'api', script: 'dev:api', color: COLORS.api },
  { name: 'worker', script: 'dev:worker', color: COLORS.worker },
  { name: 'web', script: 'dev:web', color: COLORS.web },
];

/** @type {import('node:child_process').ChildProcess[]} */
const children = [];
let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    killTree(child);
  }

  process.exit(exitCode);
}

process.once('SIGINT', () => shutdown(0));
process.once('SIGTERM', () => shutdown(0));

console.log('\n> Iniciando API, Worker e Frontend...\n');

for (const svc of services) {
  const prefix = `${svc.color}[${svc.name}]${COLORS.reset}`;
  const child = spawn(npmBin, ['run', svc.script], {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: isWin,
  });

  pipeWithPrefix(child.stdout, prefix, process.stdout);
  pipeWithPrefix(child.stderr, prefix, process.stderr);

  child.on('exit', (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(`${prefix} processo encerrado inesperadamente (código ${code ?? 1}).`);
      shutdown(code ?? 1);
    }
  });

  children.push(child);
}

