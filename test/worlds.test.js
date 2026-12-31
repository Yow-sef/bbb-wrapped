import test from 'node:test';
import assert from 'node:assert/strict';
import * as worlds from '../public/js/worlds.js';
import { Vox, meshOf } from '../public/js/vox.js';
import { MOODS } from '../public/js/moods.js';
import { CHARACTERS } from '../public/js/characters.js';
import { PERSONALITIES } from '../public/js/slides.js';

test('voxels keep their place, color and glow', () => {
  const v = new Vox().set(-5, 3, 7, 0x123456).set(2, -9, 0, 0xffffff, true);
  const found = [];
  v.each((...cell) => found.push(cell));
  assert.deepEqual(found, [[-5, 3, 7, 0x123456, false], [2, -9, 0, 0xffffff, true]]);
});

test('meshing hides faces between neighbors', () => {
  assert.equal(meshOf(new Vox().set(0, 0, 0, 1)).index.length, 6 * 6);
  assert.equal(meshOf(new Vox().box(0, 0, 0, 1, 0, 0, 1)).index.length, 10 * 6);
});

test('every world builds, even with extreme numbers', () => {
  const names = Array(12).fill('Jan');
  const built = [
    worlds.year('2026'), worlds.market('1', 1), worlds.market('88,888,888', 9e6), worlds.vault('$0.50'), worlds.vault('₹88,888,888'),
    worlds.city(Array(12).fill(0), names, 0), worlds.farm(Array(366).fill(1), 2028, 3, names), worlds.arena([1], ['x']), worlds.arena([5, 4, 3, 2, 1], names),
    worlds.graveyard(1), worlds.graveyard(400), worlds.shrine(0), worlds.shrine(9999), worlds.mimic(1), worlds.mimic(100),
    ...Array.from({ length: 24 }, (_, hour) => worlds.henge(Array(24).fill(0), hour)),
    worlds.desert('365'), worlds.camp(0), worlds.camp(5), worlds.launchpad(true), worlds.castle(), ...Object.keys(CHARACTERS).map(id => worlds.showcase(id)),
  ];
  for (const { vox, mood } of built) {
    assert.ok(vox.cells.size > 1000 && vox.cells.size < 400_000, `${vox.cells.size} blocks`);
    assert.ok(MOODS[mood], mood);
    const { min, max } = vox.bounds();
    assert.ok(Math.min(...min) > -500 && Math.max(...max) < 500, 'fits the grid');
  }
});

test('every personality has a character and a mood', () => {
  assert.deepEqual(Object.keys(PERSONALITIES).sort(), Object.keys(CHARACTERS).sort());
  for (const { mood } of Object.values(PERSONALITIES)) assert.ok(MOODS[mood]);
});
