import { createHash } from 'node:crypto';

const BASE = 'https://api.builtbybit.com';
const PER_PAGE = 100;
const PAGES_AT_ONCE = 3;
const REQUESTS_AT_ONCE = 5;
const TIMEOUT = 90_000;
const DAY = 864e5;

export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export function cleanKey(raw) {
  const key = String(raw ?? '').trim().replace(/^(private|token|bearer)\s+/i, '');
  if (!key) throw new ApiError('bad_key', 'Paste your API key first.');
  if (!/^[\x21-\x7e]+$/.test(key)) throw new ApiError('bad_key', "That doesn't look like an API key. Copy it again, without spaces or line breaks.");
  return key;
}

// BuiltByBit's own wrapper treats Retry-After as milliseconds, the HTTP spec says seconds.
export function retryDelay(header, attempt) {
  const value = Number(header);
  if (header && value > 0) return Math.min(value >= 500 ? value : value * 1000, 120_000);
  return Math.min(1500 * 2 ** attempt, 30_000);
}

const wait = (ms, signal) => new Promise((resolve, reject) => {
  const stop = () => { clearTimeout(timer); reject(signal.reason); };
  const timer = setTimeout(() => { signal?.removeEventListener('abort', stop); resolve(); }, ms);
  signal?.addEventListener('abort', stop, { once: true });
});

function refusal(status, code = '') {
  if (status === 401 || /^Header|Token|Auth/i.test(code)) {
    return new ApiError('bad_key', "BuiltByBit didn't accept that key. Copy it again from your API settings, and check that your Ultimate subscription is active.");
  }
  if (status === 403) {
    return new ApiError('forbidden', "Your key isn't allowed to read this. Check that Ultimate is active and that the key can access your resources.");
  }
  return new ApiError('refused', `BuiltByBit refused the request (${status}${code ? `, ${code}` : ''}).`);
}

export function createClient({ key, fetch = globalThis.fetch, cache = new Map(), sleep = wait, signal, onWait = () => {} }) {
  const owner = createHash('sha256').update(key).digest('hex');
  const queue = [];
  let active = 0;
  let paused = Promise.resolve();

  const acquire = () => {
    if (active < REQUESTS_AT_ONCE) { active++; return undefined; }
    return new Promise(resolve => queue.push(resolve));
  };
  const release = () => {
    const next = queue.shift();
    if (next) next(); else active--;
  };

  async function request(url) {
    for (let attempt = 0, limited = 0; ;) {
      await paused;
      signal?.throwIfAborted();
      let response;
      let body;
      try {
        const timeout = AbortSignal.timeout(TIMEOUT);
        response = await fetch(url, {
          headers: { Authorization: `Private ${key}`, Accept: 'application/json' },
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
        body = await response.json().catch(() => null);
      } catch {
        signal?.throwIfAborted();
      }
      if (response?.ok && body?.data !== undefined) return body.data;

      if (response?.status === 429 && limited < 20) {
        const ms = retryDelay(response.headers.get('retry-after'), limited++);
        onWait(ms);
        paused = sleep(ms, signal);
        await paused;
        continue;
      }
      if (response && response.status >= 400 && response.status < 500 && response.status !== 429) {
        throw refusal(response.status, body?.error?.code);
      }
      if (++attempt > 4) {
        throw new ApiError('unreachable', 'BuiltByBit stopped answering. Try again: everything loaded so far is kept until you close the app.');
      }
      await sleep(retryDelay(null, attempt - 1), signal);
    }
  }

  return {
    async get(path, params = {}) {
      const url = new URL(path, BASE);
      for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
      const id = `${owner} ${url.pathname}${url.search}`;
      if (cache.has(id)) return cache.get(id);
      await acquire();
      try {
        const data = await request(url.href);
        cache.set(id, data);
        return data;
      } finally {
        release();
      }
    },
  };
}

export async function fetchAll(client, path, listKey, { id, since = 0, onProgress = () => {} }) {
  const seen = new Map();
  let last = Infinity;
  let newestFirst = true;

  const take = data => {
    for (const item of data[listKey] ?? []) {
      seen.set(item[id], item);
      const time = Number(item.created_at) * 1000;
      if (!(time <= last)) newestFirst = false;
      last = time;
    }
  };

  const first = await client.get(path, { page: 1, per_page: PER_PAGE });
  take(first);
  const pages = first.stats?.max_page ?? 1;
  const total = first.stats?.total ?? seen.size;
  onProgress(seen.size, total);

  for (let page = 2; page <= pages; page += PAGES_AT_ONCE) {
    if (newestFirst && last < since) break;
    const batch = Array.from({ length: Math.min(PAGES_AT_ONCE, pages - page + 1) }, (_, i) =>
      client.get(path, { page: page + i, per_page: PER_PAGE }));
    for (const data of await Promise.all(batch)) take(data);
    onProgress(seen.size, total);
  }
  return [...seen.values()];
}

const number = value => Number(value) || 0;
const amount = price => Math.abs(number(price?.value));

export async function collect({ key: rawKey, year, fetch, sleep, cache, signal, onProgress = () => {} }) {
  const key = cleanKey(rawKey);
  const failed = new AbortController();
  const client = createClient({
    key, fetch, sleep, cache,
    signal: signal ? AbortSignal.any([signal, failed.signal]) : failed.signal,
    onWait: ms => onProgress({ step: 'waiting', ms }),
  });
  const missing = [];
  const since = new Date(year, 0, 1).getTime() - DAY;
  const inYear = item => new Date(number(item.created_at) * 1000).getFullYear() === year;

  const list = (step, path, listKey, id, dated = true) =>
    fetchAll(client, `/v2/resources/creator/${path}`, listKey, {
      id,
      since: dated ? since : 0,
      onProgress: (done, total) => onProgress({ step, done, total }),
    }).then(items => { onProgress({ step, finished: true }); return items; });

  const optional = (step, ...args) => list(step, ...args).catch(error => {
    if (failed.signal.aborted || signal?.aborted) throw error;
    missing.push(step);
    onProgress({ step, finished: true, failed: true });
    return [];
  });

  try {
    const self = await client.get('/v2/members/self').then(data => data.self, error => {
      if (error.code === 'forbidden') return null;
      throw error;
    });
    onProgress({ step: 'hello', name: self?.username });

    const [resources, purchases, reviews, updates] = await Promise.all([
      optional('products', 'resources', 'resources', 'resource_id', false),
      list('sales', 'purchases', 'purchases', 'purchase_id'),
      optional('reviews', 'reviews', 'reviews', 'review_id'),
      optional('updates', 'updates', 'updates', 'update_id'),
    ]);

    const thisYear = purchases.filter(inYear);
    const extras = async (type, ...args) => thisYear.some(p => p.content_type === type) ? optional(...args) : [];
    const [addons, bundles] = await Promise.all([
      extras('addon', 'addons', 'addons', 'addons', 'addon_id', false),
      extras('bundle', 'bundles', 'bundles', 'bundles', 'bundle_id', false),
    ]);

    const titles = new Map([
      ...resources.map(r => [`resource:${r.resource_id}`, r.title]),
      ...addons.map(a => [`addon:${a.addon_id}`, a.title]),
      ...bundles.map(b => [`bundle:${b.bundle_id}`, b.title]),
    ]);
    const titleOf = (type, id) => titles.get(`${type}:${id}`) ?? 'A deleted product';

    const reportsValidation = thisYear.some(p => number(p.validated_at) > 0);
    const counted = thisYear.filter(p => !reportsValidation || number(p.validated_at) > 0 || amount(p.FinalPrice) === 0);

    const buyers = new Map();
    const anonymous = id => {
      if (!buyers.has(id)) buyers.set(id, buyers.size + 1);
      return buyers.get(id);
    };

    return {
      year,
      member: { name: self?.username ?? 'creator' },
      sales: counted.map(p => ({
        t: number(p.created_at) * 1000,
        product: `${p.content_type}:${p.content_id}`,
        title: titleOf(p.content_type, p.content_id),
        list: amount(p.ListPrice),
        final: amount(p.FinalPrice),
        fee: amount(p.PlatformFee) + amount(p.AdFeePayment),
        currency: p.FinalPrice?.currency ?? 'USD',
        buyer: anonymous(p.buyer_id),
      })),
      products: resources.map(r => ({
        product: `resource:${r.resource_id}`,
        title: r.title,
        price: amount(r.ListPrice),
        currency: r.ListPrice?.currency ?? 'USD',
        published: number(r.published_at) * 1000,
      })),
      reviews: reviews.filter(inYear).map(r => ({
        t: number(r.created_at) * 1000,
        stars: number(r.stars),
        message: String(r.message ?? ''),
        title: titleOf('resource', r.resource_id),
        answered: Boolean(r.response),
      })),
      updates: updates.filter(inYear).map(u => ({
        t: number(u.created_at) * 1000,
        name: String(u.title ?? ''),
        title: titleOf('resource', u.resource_id),
      })),
      missing,
    };
  } catch (error) {
    failed.abort();
    throw error;
  }
}
