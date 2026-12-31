import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError, collect as collectFromApi } from './collect.js';

const PUBLIC = fileURLToPath(new URL('../public', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

const isLocal = host => /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host ?? '');

async function readBody(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 10_000) return null;
  }
  try {
    const body = JSON.parse(text);
    return body && Number.isInteger(body.year) && body.year >= 2010 && body.year <= 2100 ? body : null;
  } catch {
    return null;
  }
}

export function createServer({ collect = collectFromApi } = {}) {
  const cache = new Map();

  async function wrapped(req, res) {
    const { origin, host } = req.headers;
    if (origin && origin !== `http://${host}`) return void res.writeHead(403).end();
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return void res.writeHead(415).end();
    const body = await readBody(req);
    if (!body) return void res.writeHead(400).end();

    const gone = new AbortController();
    res.on('close', () => gone.abort());
    res.writeHead(200, { ...HEADERS, 'Content-Type': 'application/x-ndjson' });
    const send = message => { if (!res.writableEnded) res.write(`${JSON.stringify(message)}\n`); };
    try {
      const data = await collect({
        key: body.key,
        year: body.year,
        cache,
        signal: gone.signal,
        onProgress: progress => send({ type: 'progress', ...progress }),
      });
      send({ type: 'done', data });
    } catch (error) {
      const known = error instanceof ApiError;
      send({ type: 'error', code: known ? error.code : 'unexpected', message: known ? error.message : 'Something broke while reading your stats. Try again.' });
    }
    res.end();
  }

  async function asset(req, res) {
    let name;
    try {
      name = decodeURIComponent(req.url.split('?')[0]);
    } catch {
      return void res.writeHead(400, HEADERS).end();
    }
    const file = path.join(PUBLIC, name === '/' ? 'index.html' : name);
    if (!file.startsWith(PUBLIC + path.sep)) return void res.writeHead(404, HEADERS).end();
    try {
      const content = await readFile(file);
      res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(content);
    } catch {
      res.writeHead(404, HEADERS).end();
    }
  }

  return http.createServer((req, res) => {
    if (!isLocal(req.headers.host)) return void res.writeHead(403).end();
    if (req.url === '/api/wrapped' && req.method === 'POST') return void wrapped(req, res);
    if (req.url === '/api/ready') return void res.writeHead(200, { ...HEADERS, 'Content-Type': 'application/json' }).end('{"ready":true}');
    if (req.method !== 'GET') return void res.writeHead(405).end();
    void asset(req, res);
  });
}
