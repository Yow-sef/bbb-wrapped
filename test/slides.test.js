import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStats } from '../public/js/stats.js';
import { buildSlides, PERSONALITIES } from '../public/js/slides.js';
import { demoData } from '../public/js/demo.js';
import { SPRITES } from '../public/js/sprites.js';
import { MAX_BLOCKS } from '../public/js/scenes.js';

const NOW = new Date(2026, 11, 31, 20).getTime();
const empty = { year: 2026, member: { name: 'Barry' }, sales: [], products: [], reviews: [], updates: [], missing: [] };
const sale = extra => ({ t: new Date(2026, 4, 1, 12).getTime(), product: 'resource:1', title: 'Crates', list: 4, final: 4, fee: 0, currency: 'USD', buyer: 1, ...extra });
const words = slides => JSON.stringify(slides.map(({ scene, after, ...rest }) => rest));

const YEARS = {
  demo: demoData(2026),
  empty,
  'only free claims': { ...empty, sales: [sale({ final: 0, list: 0 })] },
  'one sale': { ...empty, sales: [sale()] },
  'odd currency': { ...empty, sales: [sale({ currency: 'INR', final: 123456 }), sale({ currency: 'nope' })] },
  'nothing optional loaded': { ...empty, sales: [sale()], missing: ['products', 'reviews', 'updates'] },
  'very long titles': { ...empty, sales: [sale({ title: 'A'.repeat(300) })] },
  'huge numbers': { ...empty, sales: Array.from({ length: 5000 }, (_, i) => sale({ final: 99999, buyer: i })) },
};

for (const [name, data] of Object.entries(YEARS)) {
  test(`slides read well for: ${name}`, () => {
    const slides = buildSlides(computeStats(data, NOW));
    assert.doesNotMatch(words(slides), /undefined|NaN|Infinity|null|\[object/);
    assert.equal(slides[0].id, 'intro');
    assert.equal(slides.at(-1).id, 'share');
    for (const { id, scene, after } of slides) {
      for (const s of [scene, after].filter(Boolean)) assert.ok(s.blocks.length && s.blocks.length <= MAX_BLOCKS, id);
    }
  });
}

test('the demo shows every slide', () => {
  const ids = buildSlides(computeStats(demoData(2026), NOW)).map(s => s.id);
  assert.deepEqual(ids, ['intro', 'sales', 'money', 'months', 'day', 'top', 'flop', 'fan', 'fees', 'clock', 'drought', 'reviews', 'updates', 'personality', 'share']);
});

test('every personality has a sprite', () => {
  for (const id of Object.keys(PERSONALITIES)) assert.ok(SPRITES[id], id);
});
