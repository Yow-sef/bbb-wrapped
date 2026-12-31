#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { parseArgs } from 'node:util';
import { createServer } from '../lib/server.js';

const HELP = `
BuiltByBit Wrapped

  --demo        open with made-up data, no key needed
  --port <n>    use this port (default 4826)
  --no-open     don't open the browser
  --help        show this
`;

let options;
try {
  options = parseArgs({
    options: {
      demo: { type: 'boolean' },
      port: { type: 'string', default: '4826' },
      'no-open': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  }).values;
} catch (error) {
  console.error(error.message + HELP);
  process.exit(1);
}
if (options.help) {
  console.log(HELP);
  process.exit(0);
}

const wanted = Number(options.port);
if (!Number.isInteger(wanted) || wanted < 1 || wanted > 65535) {
  console.error('--port needs a number between 1 and 65535.');
  process.exit(1);
}

function openBrowser(url) {
  const [command, args] = {
    darwin: ['open', [url]],
    win32: ['cmd', ['/c', 'start', '', url]],
  }[process.platform] ?? ['xdg-open', [url]];
  spawn(command, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

const server = createServer();
let port = wanted;
server.on('error', error => {
  if (error.code === 'EADDRINUSE' && port < Math.min(wanted + 20, 65535)) return server.listen(++port, '127.0.0.1');
  console.error(error.code === 'EADDRINUSE' ? `Ports ${wanted} to ${port} are taken. Pick another with --port.` : error.message);
  process.exit(1);
});
server.on('listening', () => {
  const url = `http://localhost:${port}/${options.demo ? '?demo' : ''}`;
  console.log(`\n  Your Wrapped is ready: ${url}\n  Press Ctrl+C to stop.\n`);
  if (!options['no-open']) openBrowser(url);
});
server.listen(port, '127.0.0.1');
