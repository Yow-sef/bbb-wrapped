import test from 'node:test';
import assert from 'node:assert/strict';
import * as scenes from '../public/js/scenes.js';
import { SPRITES } from '../public/js/sprites.js';

const colors = { highlight: '#fff', normal: '#000', base: '#111', empty: '#222' };
const names = Array(12).fill('x');

test('sprites are rectangular', () => {
  for (const [name, rows] of Object.entries(SPRITES)) {
    assert.ok(rows.every(row => row.length === rows[0].length), name);
  }
});

test('every scene fits the block pool and has finite positions', () => {
  const all = [
    scenes.number('$88,888,888'), scenes.desert(365), scenes.months(Array(12).fill(9), names, 0, colors),
    scenes.months(Array(12).fill(0), names, 0, colors), scenes.skyline(Array(366).fill(1), 2028, 3, colors, names),
    scenes.podium([5, 5, 5, 5, 5], ['#fff']), scenes.podium([1], ['#fff']), scenes.clock(Array(24).fill(0), 0, colors),
    scenes.wall(12, { split: true }), scenes.wall(0, {}), scenes.progress(50, ['#fff']),
    ...Object.keys(SPRITES).map(name => scenes.sprite(name)),
  ];
  for (const { blocks } of all) {
    assert.ok(blocks.length > 0 && blocks.length <= scenes.MAX_BLOCKS, `${blocks.length} blocks`);
    assert.ok(blocks.every(b => [b.x, b.y, b.z].every(Number.isFinite)));
  }
});

test('the fee wall always has 100 blocks and moves the lost ones', () => {
  const { blocks } = scenes.wall(12, { split: true, keep: 'k', take: 't' });
  assert.equal(blocks.length, 100);
  assert.equal(blocks.filter(b => b.color === 't').length, 12);
});
