process.env.TZ = 'UTC';
import test from 'node:test';
import assert from 'node:assert/strict';
const { computeStats, isFix, cleanMessage } = await import('../public/js/stats.js');

const at = iso => Date.parse(iso);
const NOW = at('2026-12-31T12:00:00Z');
let next = 0;
const sale = (iso, extra = {}) => ({ t: at(iso), product: 'resource:1', title: 'Crates', list: 10, final: 10, fee: 1, currency: 'USD', buyer: ++next, ...extra });
const base = (extra = {}) => ({ year: 2026, member: { name: 'Barry' }, sales: [], products: [], reviews: [], updates: [], missing: [], ...extra });
const stats = (extra, now = NOW) => computeStats(base(extra), now);

test('money adds up and stays in the main currency', () => {
  const s = stats({ sales: [sale('2026-01-05T10:00:00Z'), sale('2026-01-06T10:00:00Z', { final: 20, fee: 2 }), sale('2026-01-07T10:00:00Z', { currency: 'EUR', final: 500 })] });
  assert.equal(s.count, 3);
  assert.equal(s.currency, 'USD');
  assert.deepEqual([s.gross, s.fees, s.net, s.feePct], [30, 3, 27, 10]);
  assert.deepEqual(s.otherCurrencies, ['EUR']);
});

test('free claims are not sales', () => {
  const s = stats({ sales: [sale('2026-01-05'), sale('2026-01-06', { final: 0, list: 0 })] });
  assert.equal(s.count, 1);
  assert.equal(s.freeCount, 1);
});

test('months, best day and hours use local dates', () => {
  const s = stats({ sales: [sale('2026-03-05T03:10:00Z'), sale('2026-03-05T03:50:00Z'), sale('2026-07-01T15:00:00Z')] });
  assert.equal(s.months[2].count, 2);
  assert.equal(s.bestMonth, 2);
  assert.equal(s.bestDay.count, 2);
  assert.equal(new Date(s.bestDay.t).getDate(), 5);
  assert.equal(s.peakHour, 3);
  assert.equal(Math.round(s.nightPct), 67);
  assert.equal(s.days.length, 365);
});

test('drought counts empty days between sales and up to today', () => {
  const s = stats({ sales: [sale('2026-01-01T12:00:00Z'), sale('2026-01-11T12:00:00Z')] }, at('2026-01-15T12:00:00Z'));
  assert.equal(s.drought.days, 9);
  assert.equal(stats({ sales: [sale('2026-12-01T12:00:00Z')] }).drought.days, 30);
});

test('the worst month ignores months that have not happened', () => {
  const s = stats({ sales: [sale('2026-01-05'), sale('2026-01-06'), sale('2026-02-05')] }, at('2026-02-20'));
  assert.equal(s.worstMonth, 1);
  assert.equal(s.elapsedDays, 51);
});

test('flops are paid products with no sales that existed this year', () => {
  const product = (n, extra) => ({ product: `resource:${n}`, title: `P${n}`, price: 5, currency: 'USD', published: at('2025-01-01'), ...extra });
  const s = stats({ sales: [sale('2026-01-05')], products: [product(1), product(2), product(3, { price: 0 }), product(4, { published: at('2027-01-01') })] });
  assert.deepEqual(s.flops.map(f => f.title), ['P2']);
});

test('superfan needs at least two purchases', () => {
  assert.equal(stats({ sales: [sale('2026-01-05')] }).superfan, null);
  const s = stats({ sales: [sale('2026-01-05', { buyer: 'a' }), sale('2026-01-06', { buyer: 'a' }), sale('2026-01-06', { buyer: 'b' })] });
  assert.equal(s.superfan.count, 2);
  assert.equal(s.buyers, 2);
  assert.equal(s.repeatPct, 50);
});

test('reviews pick a kind one and a wild one, never the same', () => {
  const review = (stars, message) => ({ t: NOW, stars, message, title: 'Crates', answered: false });
  const s = stats({ reviews: [review(5, 'Really clean code, support answered in minutes.'), review(1, 'WHY DOES IT DELETE MY SERVER???'), review(4, 'ok')] });
  assert.equal(s.reviews.best.stars, 5);
  assert.match(s.reviews.wild.message, /DELETE/);
  assert.equal(stats({ reviews: [review(5, 'good')] }).reviews.wild, null);
  assert.equal(stats({}).reviews, null);
});

test('review text is stripped of markup and mentions', () => {
  assert.equal(cleanMessage('[b]Thanks[/b] <br/> @SomeBuyer &amp; co\n\nnice'), 'Thanks @someone & co nice');
});

test('fix spotting', () => {
  assert.ok(['Hotfix 2', 'fixed crash', 'Bug fixes', 'v1.2 (patch)'].every(isFix));
  assert.ok(['Prefix support', 'New maps', 'Dispatcher'].every(t => !isFix(t)));
});

test('an empty year does not crash', () => {
  const s = stats({});
  assert.deepEqual([s.count, s.net, s.feePct, s.bestDay, s.drought, s.top.length], [0, 0, 0, null, null, 0]);
  assert.equal(s.personality, 'gem');
});

test('personalities follow the data', () => {
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const day = i => `2026-${String(1 + i % 12).padStart(2, '0')}-${String(1 + (i * 5) % 28).padStart(2, '0')}`;
  assert.equal(stats({ sales: many(40, i => sale(`${day(i)}T03:00:00Z`)) }).personality, 'owl');
  assert.equal(stats({ sales: many(40, i => sale(`${day(i)}T14:00:00Z`, { final: 5 })) }).personality, 'tag');
});
