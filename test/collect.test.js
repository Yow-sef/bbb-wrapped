import test from 'node:test';
import assert from 'node:assert/strict';
import { collect, createClient, fetchAll, retryDelay, cleanKey } from '../lib/collect.js';

const at = iso => Date.parse(iso) / 1000;
const price = (value, currency = 'USD') => ({ value, currency, formatted: `$${value}` });
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

function fakeApi(lists, { perPage = 2, before } = {}) {
  const calls = [];
  const fetch = async (url, options) => {
    const u = new URL(url);
    calls.push({ path: u.pathname, page: Number(u.searchParams.get('page')), with: u.searchParams.get('with'), auth: options.headers.Authorization });
    const early = before?.(u, calls);
    if (early) return early;
    if (u.pathname === '/v2/members/self') {
      return json({ result: 'success', data: { self: { user_id: '7', username: 'Barry', discord_id: '999' } } });
    }
    const key = u.pathname.split('/').pop();
    const all = lists[key] ?? [];
    const page = Number(u.searchParams.get('page'));
    return json({
      result: 'success',
      data: { [key]: all.slice((page - 1) * perPage, page * perPage), stats: { total: all.length, page, per_page: perPage, max_page: Math.ceil(all.length / perPage) } },
    });
  };
  return { fetch, calls };
}

const sale = (id, iso, extra = {}) => ({
  purchase_id: id, content_type: 'resource', content_id: 1, buyer_id: 98765000 + id, seller_id: 7,
  created_at: at(iso), validated_at: at(iso), ListPrice: price(10), FinalPrice: price(8), PlatformFee: price(1),
  AdFeePayment: price(0), gateway: 'stripe', external_tid: 'secret-tid', ...extra,
});

const noSleep = async () => {};

test('collect returns anonymous sales and never asks for buyer details', async () => {
  const api = fakeApi({
    resources: [{ resource_id: 1, title: 'Crates', ListPrice: price(10), published_at: at('2024-01-01') }],
    purchases: [sale(1, '2026-05-01', { Buyer: { username: 'RealName' } }), sale(2, '2026-04-01'), sale(3, '2026-03-01', { buyer_id: 98765001 })],
    reviews: [{ review_id: 1, resource_id: 1, reviewer_id: 98765001, stars: 5, message: 'nice', created_at: at('2026-05-02'), reviewer: { username: 'RealName' } }],
    updates: [{ update_id: 1, resource_id: 1, title: 'fix', created_at: at('2026-05-03') }],
  });
  const data = await collect({ key: 'k', year: 2026, fetch: api.fetch, sleep: noSleep });
  assert.equal(data.member.name, 'Barry');
  assert.deepEqual(data.sales.map(s => s.buyer), [1, 2, 1]);
  assert.equal(data.sales[0].title, 'Crates');
  const text = JSON.stringify(data);
  for (const leak of ['RealName', '98765001', 'secret-tid', '999']) assert.ok(!text.includes(leak), `leaked ${leak}`);
  assert.ok(api.calls.every(c => !/buyer|reviewer/i.test(c.with ?? '')));
  assert.ok(api.calls.every(c => c.auth === 'Private k'));
});

test('collect only keeps the requested year', async () => {
  const api = fakeApi({ purchases: [sale(1, '2027-06-01'), sale(2, '2026-06-01'), sale(3, '2025-06-01')] });
  const data = await collect({ key: 'k', year: 2026, fetch: api.fetch, sleep: noSleep });
  assert.equal(data.sales.length, 1);
});

test('fetchAll stops early when pages run newest first and pass the cutoff', async () => {
  const purchases = Array.from({ length: 40 }, (_, i) => sale(i, new Date(Date.UTC(2026, 11, 30) - i * 30 * 864e5).toISOString()));
  const api = fakeApi({ purchases });
  const client = createClient({ key: 'k', fetch: api.fetch, sleep: noSleep });
  const items = await fetchAll(client, '/v2/resources/creator/purchases', 'purchases', { id: 'purchase_id', since: Date.UTC(2026, 0, 1) });
  assert.ok(api.calls.length < 20, `made ${api.calls.length} calls`);
  assert.equal(items.filter(p => p.created_at * 1000 >= Date.UTC(2026, 0, 1)).length, 13);
});

test('fetchAll reads every page when order is not newest first, without duplicates', async () => {
  const purchases = [1, 3, 2, 5, 4, 4].map(n => sale(n, `202${n}-01-01`));
  const api = fakeApi({ purchases });
  const client = createClient({ key: 'k', fetch: api.fetch, sleep: noSleep });
  const items = await fetchAll(client, '/v2/resources/creator/purchases', 'purchases', { id: 'purchase_id', since: Date.UTC(2026, 0, 1) });
  assert.deepEqual(items.map(p => p.purchase_id).sort(), [1, 2, 3, 4, 5]);
});

test('client waits out rate limits and server errors, then succeeds', async () => {
  const waits = [];
  const api = fakeApi({}, { before: (u, calls) => calls.length === 1 ? json({}, 429, { 'retry-after': '3' }) : calls.length === 2 ? new Response('<html>', { status: 502 }) : null });
  const client = createClient({ key: 'k', fetch: api.fetch, sleep: async ms => { waits.push(ms); } });
  const data = await client.get('/v2/members/self');
  assert.equal(data.self.username, 'Barry');
  assert.equal(waits[0], 3000);
  assert.equal(waits.length, 2);
});

test('a retry after a failure reuses pages that already arrived', async () => {
  const cache = new Map();
  let broken = true;
  const purchases = Array.from({ length: 8 }, (_, i) => sale(i, `2026-0${8 - i}-01`));
  const api = fakeApi({ purchases }, { before: u => broken && u.pathname.endsWith('purchases') && u.searchParams.get('page') === '4' ? json({}, 500) : null });
  await assert.rejects(collect({ key: 'k', year: 2026, fetch: api.fetch, sleep: noSleep, cache }));
  broken = false;
  const first = api.calls.length;
  const data = await collect({ key: 'k', year: 2026, fetch: api.fetch, sleep: noSleep, cache });
  assert.equal(data.sales.length, 8);
  assert.ok(!api.calls.slice(first).some(c => c.path.endsWith('purchases') && c.page === 1));
  assert.ok(![...cache.keys()].some(k => k.startsWith('k')), 'cache keys must not hold the raw key');
});

test('a rejected key gives a clear message and is not retried', async () => {
  const api = fakeApi({}, { before: () => json({ result: 'error', error: { code: 'HeaderMalformedError', message: 'x' } }, 400) });
  await assert.rejects(collect({ key: 'bad', year: 2026, fetch: api.fetch, sleep: noSleep }), err => err.code === 'bad_key' && !err.message.includes('bad'));
  assert.equal(api.calls.length, 1);
});

test('missing reviews become a warning instead of killing the year', async () => {
  const api = fakeApi({ purchases: [sale(1, '2026-05-01')] }, { before: u => u.pathname.endsWith('/reviews') ? json({ error: { code: 'Nope' } }, 404) : null });
  const data = await collect({ key: 'k', year: 2026, fetch: api.fetch, sleep: noSleep });
  assert.equal(data.sales.length, 1);
  assert.deepEqual(data.missing, ['reviews']);
});

test('addon sales pull in addon titles, deleted products get a placeholder', async () => {
  const api = fakeApi({
    purchases: [sale(1, '2026-05-01', { content_type: 'addon', content_id: 9 }), sale(2, '2026-04-01', { content_id: 404 })],
    addons: [{ addon_id: 9, title: 'Extra maps' }],
  });
  const data = await collect({ key: 'k', year: 2026, fetch: api.fetch, sleep: noSleep });
  assert.deepEqual(data.sales.map(s => s.title), ['Extra maps', 'A deleted product']);
});

test('retryDelay reads seconds, milliseconds and nonsense', () => {
  assert.equal(retryDelay('3', 0), 3000);
  assert.equal(retryDelay('5000', 0), 5000);
  assert.equal(retryDelay('999999', 0), 120000);
  assert.ok(retryDelay(null, 1) > 0);
});

test('cleanKey accepts keys pasted with their prefix', () => {
  assert.equal(cleanKey('  Private abc123 \n'), 'abc123');
  assert.throws(() => cleanKey('   '), /key/i);
  assert.throws(() => cleanKey('a\r\nX-Evil: 1'), /key/i);
});
