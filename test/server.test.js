import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createServer } from '../lib/server.js';

async function withServer(collect, run) {
  const server = createServer({ collect });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  try { await run(server.address().port); } finally { server.closeAllConnections(); server.close(); }
}

const request = (port, { path = '/', method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = http.request({ host: '127.0.0.1', port, path, method, headers }, res => {
    let text = '';
    res.on('data', d => { text += d; }).on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
  });
  req.on('error', reject);
  req.end(body);
});

const post = (port, headers = {}, body = '{"key":"abc","year":2026}') =>
  request(port, { path: '/api/wrapped', method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body });

test('streams progress then data', async () => {
  const collect = async ({ key, year, onProgress }) => { onProgress({ step: 'sales', done: 1, total: 2 }); return { key: key.length, year }; };
  await withServer(collect, async port => {
    const lines = (await post(port)).text.trim().split('\n').map(l => JSON.parse(l));
    assert.deepEqual(lines, [{ type: 'progress', step: 'sales', done: 1, total: 2 }, { type: 'done', data: { key: 3, year: 2026 } }]);
  });
});

test('errors reach the page without internals', async () => {
  await withServer(async () => { throw new Error('ENOENT /home/me/secret'); }, async port => {
    const { text } = await post(port);
    assert.ok(!text.includes('secret'));
    assert.equal(JSON.parse(text).type, 'error');
  });
});

test('refuses other hosts, other origins and form posts', async () => {
  await withServer(async () => ({}), async port => {
    assert.equal((await request(port, { headers: { host: 'evil.test' } })).status, 403);
    assert.equal((await post(port, { origin: 'https://evil.test' })).status, 403);
    assert.equal((await post(port, { 'content-type': 'text/plain' })).status, 415);
    assert.equal((await post(port, {}, 'not json')).status, 400);
    assert.equal((await post(port, {}, '{"key":"abc","year":"x"}')).status, 400);
    assert.equal((await post(port, {}, 'null')).status, 400);
  });
});

test('serves only the public folder, with a strict policy', async () => {
  await withServer(async () => ({}), async port => {
    const home = await request(port);
    assert.equal(home.status, 200);
    assert.match(home.headers['content-security-policy'], /default-src 'self'/);
    for (const path of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '/%', '/nope']) {
      assert.ok([400, 404].includes((await request(port, { path })).status), path);
    }
  });
});
