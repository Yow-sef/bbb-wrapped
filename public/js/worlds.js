import { Vox, hash, noise } from './vox.js';
import { CHARACTERS, statue } from './characters.js';

const GRASS = [0x6cc04a, 0x63b443, 0x74ca51, 0x5aa83d];
const DIRT = [0x8b5a3a, 0x7d4f32, 0x966443];
const ROCK = [0x8a8f9f, 0x7b8092, 0x9a9fae, 0x6f7486];
const WOOD = [0x9a6238, 0x8a5630, 0xa66c40];
const SAND = [0xf0cf8e, 0xe8c380, 0xf6d99c];
const SANDSTONE = [0xd99f5b, 0xcf934f, 0xe2ab68];
const GOLD = [0xffd735, 0xffcc1f, 0xffe25e, 0xffc814];
const GOLD_SIDE = [0xe09a12, 0xd48e0c];
const LEAF = [0x3f9a3c, 0x368a35, 0x4aab45];
const PINK_LEAF = [0xff9ec7, 0xf985b6, 0xffb8d6];
const LAMP = 0xffd27a;
const INK = 0x1b1630;
const WHITE = 0xfafaff;
const CLOTHES = [0xe0392b, 0x33a7ff, 0xffc531, 0x5fbf3f, 0xb06bff, 0xff7a1a, 0xff77bb, 0xf3f3fb];
const SKIN = [0xf0b48c, 0xc98253, 0x9c6240, 0xf3cba6];

function island(rx, rz, { top = GRASS, soil = DIRT, rock = ROCK, deep = 14, seed = 1 } = {}) {
  const v = new Vox();
  for (let x = -rx - 4; x <= rx + 4; x++) for (let z = -rz - 4; z <= rz + 4; z++) {
    const angle = Math.atan2(z / rz, x / rx);
    const edge = Math.hypot(x / rx, z / rz) + (noise(Math.cos(angle) * 3 + seed * 9 + 20, Math.sin(angle) * 3 + 20) - 0.5) * 0.16;
    if (edge > 1) continue;
    const down = 2 + Math.round((1 - edge) ** 0.7 * deep + noise(x / 4 + seed * 31 + 90, z / 4 + 90) * 5);
    for (let y = 0; y >= -down; y--) v.set(x, y, z, y === 0 ? top : y > -3 ? soil : rock);
    if (edge > 0.9 && hash(x, z, seed) > 0.8) for (let y = 0; y > -2 - hash(z, x) * 7; y--) if (v.has(x, y, z)) v.set(x, y, z, top);
  }
  return v;
}

function scatter(v, rx, rz, seed, amount, place) {
  for (let i = 0; i < amount; i++) {
    const angle = hash(i, seed, 1) * 6.28;
    const r = Math.sqrt(hash(i, seed, 2)) * 0.88;
    const x = Math.round(Math.cos(angle) * r * rx);
    const z = Math.round(Math.sin(angle) * r * rz);
    if (v.has(x, 0, z) && !v.has(x, 1, z)) place(x, z, i);
  }
}

function meadow(v, rx, rz, seed) {
  scatter(v, rx, rz, seed, rx * 5, (x, z, i) => {
    if (i % 5) v.set(x, 1, z, [0x4c9a37, 0x82d65c]);
    else v.set(x, 1, z, 0x4c9a37).set(x, 2, z, [0xff77bb, 0xffe45c, WHITE, 0xff6a4d]);
  });
}

function tree(v, x, z, { size = 6, leaves = LEAF, y = 1 } = {}) {
  v.box(x, y, z, x + 1, y + size + 2, z + 1, WOOD);
  v.ball(x, y + size + 4, z, size * 0.78, leaves, { squash: 0.85, rough: 1.8 });
  v.ball(x - Math.ceil(size / 2), y + size + 2, z + 1, size * 0.5, leaves, { rough: 1.5 });
  v.ball(x + Math.ceil(size / 2), y + size + 3, z - 1, size * 0.5, leaves, { rough: 1.5 });
}

function pine(v, x, z, height = 18, colors = [0x2f7d4f, 0x2a7047, 0x378c59]) {
  v.box(x, 1, z, x, 4, z, WOOD);
  for (let y = 0; y < height; y++) v.cylinder(x, 4 + y, z, 4 + y, Math.max(0.5, (1 - y / height) * 5.5 * (0.7 + 0.45 * ((height - y) % 5) / 5)), colors);
}

function deadTree(v, x, z, flip = 1) {
  const bark = [0x4a3f4f, 0x3e3444];
  v.box(x, 1, z, x + 1, 13, z + 1, bark);
  for (let i = 0; i < 7; i++) v.box(x + flip * i, 10 + i, z, x + flip * i + 1, 11 + i, z, bark).box(x - flip * Math.min(i, 5), 7 + i, z, x - flip * Math.min(i, 5), 8 + i, z + 1, bark);
  v.box(x + flip * 5, 13, z, x + flip * 8, 13, z, bark).box(x + 1, 13, z, x + 1, 18, z, bark);
}

function townsperson(v, x, z, i, y = 1) {
  const skin = SKIN[i % 4];
  v.box(x, y, z, x + 1, y + 1, z, INK).box(x, y + 2, z, x + 1, y + 4, z, CLOTHES[(i * 5 + 2) % 8]);
  v.box(x, y + 5, z, x + 1, y + 6, z, skin).box(x, y + 7, z, x + 1, y + 7, z, [0x5b3a29, 0x2b1c14, 0xe9c46a, 0x8a3b1c][(i * 3) % 4]);
}

function lampPost(v, lamps, x, z, color = LAMP) {
  v.box(x, 1, z, x, 9, z, 0x3a3f55).box(x - 1, 10, z - 1, x + 1, 12, z + 1, color, true).box(x - 1, 13, z - 1, x + 1, 13, z + 1, 0x3a3f55);
  if (lamps.length < 3) lamps.push({ x, y: 11, z: z + 3, color, power: 55 });
}

function chest(v, x, z, y = 1) {
  v.box(x, y, z, x + 8, y + 4, z + 5, WOOD).box(x, y + 5, z, x + 8, y + 6, z + 5, [0xa66c40, 0xb57a4c]);
  for (const cx of [x, x + 8]) v.box(cx, y, z, cx, y + 6, z + 5, GOLD);
  v.box(x + 3, y + 3, z + 6, x + 5, y + 5, z + 6, GOLD).box(x, y + 4, z + 5, x + 8, y + 4, z + 5, GOLD);
}

function stall(v, x, z, color, goods) {
  for (const dx of [0, 12]) v.box(x + dx, 1, z, x + dx, 13, z, WOOD).box(x + dx, 1, z + 7, x + dx, 11, z + 7, WOOD);
  v.box(x, 1, z + 5, x + 12, 5, z + 7, WOOD).box(x - 1, 6, z + 4, x + 13, 6, z + 8, 0xc08a56);
  for (let dx = -1; dx <= 13; dx++) for (let dz = -1; dz <= 9; dz++) v.set(x + dx, 14 - Math.floor((dz + 1) / 3), z + dz, Math.floor((dx + 1) / 3) % 2 ? WHITE : color);
  for (let dx = -1; dx <= 13; dx++) v.set(x + dx, 10, z + 9, Math.floor((dx + 1) / 3) % 2 ? WHITE : color);
  for (let i = 0; i < 4; i++) v.box(x + 1 + i * 3, 7, z + 6, x + 2 + i * 3, 8, z + 7, goods);
}

const scaleFor = text => text.length <= 4 ? 3 : 2;

// Lifts the big number above whatever stands in front of it.
function plinth(v, width, z, depth, height, colors) {
  const half = Math.ceil(width / 2) + 2;
  v.box(-half, 1, z - depth, half, height, z + 1, colors).box(-half - 1, 1, z - depth - 1, half + 1, 1, z + 2, colors);
}
const widthOf = text => new Vox().text(text, { scale: scaleFor(text), depth: 1, paint: () => [0] });

export function year(text) {
  const v = island(48, 22, { seed: 3, deep: 20 });
  v.text(text, {
    scale: 3, depth: 5, z: 1,
    paint: ({ cap, front }) => [cap < 2 ? GRASS : cap === 2 ? DIRT : front ? [0xffffff, 0xf4f2fb] : [0xa9a3c4, 0x9c96b8]],
  });
  meadow(v, 48, 22, 4);
  tree(v, -40, -6, { size: 8 });
  tree(v, 40, -4, { size: 7, leaves: PINK_LEAF });
  tree(v, -31, -14, { size: 6, leaves: PINK_LEAF });
  tree(v, 36, 9, { size: 5 });
  pine(v, 22, -14, 20);
  pine(v, -14, -15, 17);
  for (let z = 6; z < 27; z++) for (let x = -24; x <= -19; x++) {
    if (v.has(x, 0, z)) v.cut(x, 1, z, x, 3, z).set(x, 0, z, [0x4fc3ff, 0x6ad0ff, 0x8fe0ff]);
    if (!v.has(x, 0, z) && v.has(x, 0, z - 1)) for (let y = 0; y > -26; y--) v.set(x, y, z, [0x6ad0ff, 0xa8e8ff, 0xd8f6ff]);
  }
  for (let i = 0; i < 4; i++) townsperson(v, 6 + i * 5, 12 + i % 2 * 2, i);
  return { vox: v, mood: 'dawn', yaw: -0.2, pitch: 0.17, particles: 'petals', clouds: true };
}

export function market(text, customers) {
  const scale = scaleFor(text);
  const half = Math.max(50, text.length * 6 * scale / 2 + 24);
  const v = island(half, 26, { seed: 7, deep: 17 });
  scatterPath(v, half, 26);
  plinth(v, widthOf(text), 3, 5, 7, [0xc08a56, 0xb57f4c]);
  v.text(text, {
    scale, depth: 4, z: 2, y: 8,
    paint: ({ cap, front }) => [cap < 2 ? 0xff5a3c : front ? [WHITE, 0xf6f7ff] : [0xc4584a, 0xb84e41]],
  });
  meadow(v, half, 26, 5);
  stall(v, -half + 7, -5, 0xe0392b, [0xffc531, 0xff7a1a]);
  stall(v, half - 20, -5, 0x2f8cf0, [0x5fbf3f, 0xb06bff]);
  tree(v, -half + 26, -16, { size: 7 });
  tree(v, half - 26, -16, { size: 8, leaves: PINK_LEAF });
  const guests = Math.min(customers, 26);
  for (let i = 0; i < guests; i++) {
    const x = Math.round((i - guests / 2) * 2.1 * (half / 44)) + Math.round(hash(i, 5) * 2);
    const z = 9 + Math.floor(hash(i, 8) * 11);
    if (v.has(x, 0, z) && !v.has(x, 1, z)) townsperson(v, x, z, i);
  }
  return { vox: v, mood: 'noon', yaw: 0.18, pitch: 0.18, particles: 'petals', clouds: true };
}

function scatterPath(v, rx, rz) {
  for (let x = -rx; x <= rx; x++) for (let z = -2; z <= rz; z++) {
    if (v.has(x, 0, z) && Math.abs(z - 11 + noise(x / 7 + 50, 9) * 6) < 6) v.set(x, 0, z, [0xd9c39a, 0xcdb68b, 0xe3cfa8]);
  }
}

export function vault(text) {
  const scale = scaleFor(text);
  const half = Math.max(42, text.length * 6 * scale / 2 + 10);
  const v = island(half, 24, { seed: 11, deep: 18, top: [0x6b4a86, 0x74528f, 0x61427a], soil: [0x4f3568, 0x573b72], rock: [0x3f2d57, 0x4a3666, 0x372750] });
  plinth(v, widthOf(text), -2, 6, 6, [0x8d6bb0, 0x8160a3]);
  v.text(text, { scale, depth: 4, z: -3, y: 7, paint: ({ front }) => [front ? GOLD : GOLD_SIDE] });
  const heaps = [[-half + 13, 9, 8], [half - 13, 8, 9], [-10, 14, 5], [14, 13, 6], [-half + 24, -12, 7], [half - 22, -13, 7], [0, -14, 8]];
  heaps.forEach(([x, z, r], i) => {
    const heap = new Vox().ball(0, 0, 0, r, GOLD, { squash: 0.6, rough: 1.4 });
    heap.each((dx, dy, dz, color) => { if (dy >= 1 && v.has(x + dx, 0, z + dz)) v.set(x + dx, dy, z + dz, color); });
    v.box(x, Math.round(r * 0.6), z, x + 1, Math.round(r * 0.6) + 1, z + 1, [0xff3b5c, 0x59e6ff, 0x7dffb0][i % 3], true);
  });
  chest(v, -half + 8, 14);
  chest(v, 24, 13);
  scatter(v, half, 24, 9, 60, (x, z) => v.set(x, 1, z, GOLD));
  return { vox: v, mood: 'sunset', yaw: -0.18, pitch: 0.18, particles: 'sparks' };
}

export function city(values, labels, best) {
  const v = island(62, 21, { seed: 5, deep: 16, top: [0x3a3f63, 0x353a5c, 0x40456b], soil: [0x2c2f4d, 0x272a45], rock: [0x24243f, 0x2d2c4c, 0x1e1f38] });
  const top = Math.max(...values, 1);
  const walls = [0x4a5aa8, 0x7a4fa0, 0x3d6f9e, 0x9a4f7c, 0x56508f, 0x3f7f8a];
  const lamps = [];
  const tags = [];
  for (let x = -60; x <= 60; x++) for (let z = 7; z <= 12; z++) if (v.has(x, 0, z)) v.set(x, 0, z, z === 9 && x % 6 < 3 ? 0xd8d8f0 : 0x23243d);
  let beam = null;
  values.forEach((value, i) => {
    const x0 = -53 + i * 9;
    const height = value ? 6 + Math.round(42 * value / top) : 0;
    const gold = i === best && value;
    if (!height) {
      v.box(x0, 1, -5, x0 + 6, 1, 2, [0x4a4a63, 0x55556f]).box(x0 + 3, 1, 3, x0 + 3, 4, 3, WOOD).box(x0 + 1, 5, 3, x0 + 5, 7, 3, 0xd9331f);
    } else {
      v.box(x0, 1, -6, x0 + 6, height, 3, gold ? 0xb8791a : walls[i % 6]);
      v.box(x0, height + 1, -6, x0 + 6, height + 1, 3, gold ? 0xffc531 : 0x2c2f4d);
      for (let y = 3; y < height - 1; y += 3) {
        for (let dx = 1; dx <= 5; dx += 2) if (gold || hash(i, y, dx) > 0.35) v.box(x0 + dx, y, 3, x0 + dx, y + 1, 3, gold ? 0xffe9a0 : hash(y, dx, i) > 0.8 ? 0x8fe8ff : LAMP, true);
        for (let z = -4; z <= 2; z += 2) for (const x of [x0, x0 + 6]) if (gold || hash(z, y, x) > 0.5) v.box(x, y, z, x, y + 1, z, gold ? 0xffe9a0 : LAMP, true);
      }
      if (gold) {
        v.box(x0 + 2, height + 2, -3, x0 + 4, height + 5, -1, 0xffc531).box(x0 + 3, height + 6, -2, x0 + 3, height + 12, -2, 0xffe9a0, true);
        beam = { x: x0 + 3, y: height + 2, z: -2, color: '#ffd76b', width: 5 };
      } else if (i % 3 === 0) v.box(x0 + 1, height + 2, -4, x0 + 3, height + 4, -2, 0x5a5f8a);
      else if (i % 3 === 1) v.box(x0 + 4, height + 2, -3, x0 + 4, height + 7, -3, 0x5a5f8a).set(x0 + 4, height + 8, -3, 0xff4d4d, true);
    }
    tags.push({ text: labels[i], x: x0 + 3, y: 1, z: 16 });
  });
  for (const x of [-44, -8, 28]) lampPost(v, lamps, x, 5);
  for (let i = 0; i < 6; i++) {
    const x = -46 + i * 17;
    v.box(x, 1, 10, x + 6, 2, 12, CLOTHES[i]).box(x + 1, 3, 10, x + 4, 4, 12, 0xcfe8ff).box(x + 7, 2, 10, x + 7, 2, 10, 0xfff3c0, true).box(x + 7, 2, 12, x + 7, 2, 12, 0xfff3c0, true);
  }
  return { vox: v, mood: 'city', yaw: -0.38, pitch: 0.27, lamps, tags, beams: beam && [beam], glow: 1.1 };
}

export function farm(days, yearNumber, best, labels) {
  const v = island(50, 38, { seed: 13, deep: 18 });
  const top = Math.max(...days, 1);
  const tags = [];
  const greens = [0x58c04a, 0x86d64a, 0xb8e24a, 0xf0e04a, 0xffb52e];
  v.box(-34, 0, -25, 33, 1, 25, WOOD).box(-33, 1, -24, 32, 1, 24, [0x6b4430, 0x5f3b29]);
  let beam = null;
  days.forEach((value, i) => {
    const date = new Date(yearNumber, 0, 1 + i);
    const x = -31 + (date.getDate() - 1) * 2;
    const z = -23 + date.getMonth() * 4;
    if (value) {
      const height = 3 + Math.round(26 * value / top);
      const color = i === best ? GOLD : greens[Math.min(4, Math.floor(9 * value / top))];
      v.box(x, 2, z, x + (i === best ? 1 : 0), height, z + 1, color, i === best);
      if (i === best) beam = { x: x + 0.5, y: height, z: z + 0.5, color: '#ffd76b', width: 3 };
    }
    if (date.getDate() === 1 && date.getMonth() % 2 === 0) tags.push({ text: labels[date.getMonth()], x: -40, y: 2, z });
  });
  meadow(v, 50, 38, 21);
  v.cut(-33, 2, -24, -32, 3, 24);
  tree(v, 41, -12, { size: 7 });
  tree(v, 40, 10, { size: 6, leaves: PINK_LEAF });
  tree(v, -8, -32, { size: 6 });
  pine(v, 14, -31, 18);
  return { vox: v, mood: 'morning', yaw: 0.45, pitch: 0.5, tags, beams: beam && [beam], particles: 'petals', clouds: true };
}

export function arena(values, titles) {
  const half = Math.max(36, values.length * 9.5 + 12);
  const v = island(half, 25, { seed: 17, deep: 18 });
  const top = Math.max(...values, 1);
  const tags = [];
  const banners = [0xe0392b, 0x2f8cf0, 0x8a4be0, 0x2fa86a, 0xff7a1a];
  v.box(-half + 8, 0, 2, half - 8, 0, 6, [0xc22a2a, 0xb52424]);
  values.forEach((value, i) => {
    const x0 = Math.round((i - (values.length - 1) / 2) * 19) - 5;
    const height = 5 + Math.round(24 * value / top);
    v.box(x0, 1, -11, x0 + 10, height, -1, [0xc9cde0, 0xb9bed4, 0xd6d9ea]);
    for (let y = 3; y < height; y += 4) for (let x = x0 + (y % 8 === 3 ? 0 : 3); x <= x0 + 10; x += 6) v.set(x, y, -1, 0x9298b5);
    v.box(x0 - 1, height + 1, -12, x0 + 11, height + 1, 0, i ? [0x9298b5] : GOLD);
    if (height > 7) v.box(x0 + 3, Math.max(3, height - 12), 0, x0 + 7, height, 0, banners[i]).box(x0 + 4, Math.max(2, height - 13), 0, x0 + 6, Math.max(2, height - 13), 0, banners[i]);
    if (i === 0) {
      v.cylinder(x0 + 5, height + 2, -6, height + 3, 4, 0x7a4a2b).cylinder(x0 + 5, height + 4, -6, height + 7, 1.2, GOLD);
      for (let y = 0; y < 8; y++) v.cylinder(x0 + 5, height + 8 + y, -6, height + 8 + y, 2.6 + y * 0.4, GOLD);
      for (const s of [-1, 1]) v.box(x0 + 5 + (s < 0 ? -7 : 6), height + 10, -6, x0 + 5 + (s < 0 ? -6 : 7), height + 14, -6, GOLD).set(x0 + 5 + s * 5, height + 14, -6, GOLD).set(x0 + 5 + s * 5, height + 10, -6, GOLD);
    } else chest(v, x0 + 1, -8, height + 2);
    tags.push({ text: titles[i], x: x0 + 5, y: height + (i ? 15 : 22), z: -5, wide: true });
  });
  meadow(v, half, 25, 9);
  for (let i = 0; i < 34; i++) {
    const x = Math.round((hash(i, 3) - 0.5) * half * 1.45);
    const z = 9 + Math.floor(hash(i, 4) * 12);
    if (v.has(x, 0, z) && !v.has(x, 2, z) && !v.has(x + 1, 2, z)) townsperson(v, x, z, i);
  }
  return { vox: v, mood: 'noon', yaw: -0.28, pitch: 0.2, tags, particles: 'confetti', clouds: true };
}

const RIP = ['1110 111 1110', '1001 010 1001', '1110 010 1110', '1010 010 1000', '1001 111 1000'];

export function graveyard(count) {
  const v = island(46, 27, { seed: 23, deep: 18, top: [0x55705a, 0x4d6652, 0x5e7a62], soil: [0x4a3f3a, 0x3f3531], rock: [0x4a5560, 0x3f4954, 0x55616d] });
  const stone = [0x9aa5ab, 0x8d989f, 0xa7b1b6];
  v.soft(-12, 1, -3, 12, 3, 5, [0x6f7a80, 0x778288]);
  for (let y = 4; y <= 30; y++) {
    const w = y <= 21 ? 10 : Math.floor(Math.sqrt(Math.max(0, 100 - (y - 21) ** 2)));
    v.box(-w, y, -2, w, y, 3, stone);
  }
  RIP.forEach((row, r) => [...row.replaceAll(' ', '0')].forEach((on, c) => {
    if (on === '1') v.box(-7 + c + Math.floor(c / 20), 23 - r * 2, 3, -7 + c, 24 - r * 2, 3, 0x39424c);
  }));
  v.box(-6, 10, 3, 6, 10, 3, 0x6b767c).box(-4, 8, 3, 4, 8, 3, 0x6b767c);
  v.box(-10, 28, -2, -7, 30, 3, [0x5e7a62, 0x6b8a6f]).box(7, 4, 4, 10, 7, 4, [0x5e7a62, 0x6b8a6f]);
  v.box(-8, 1, 6, 8, 2, 18, [0x5b4a40, 0x4f3f36]);
  const spots = [[-26, 4], [24, 6], [-34, -8], [33, -9], [-23, -14], [22, -15], [0, -18], [-33, 12], [34, 13]];
  spots.slice(0, Math.min(count - 1, 9)).forEach(([x, z], i) => {
    if (i % 3 === 2) v.box(x, 1, z, x + 1, 12, z + 1, stone).box(x - 3, 7, z, x + 4, 8, z + 1, stone);
    else v.box(x - 4, 1, z, x + 4, 9, z + 2, stone).box(x - 3, 10, z, x + 3, 10, z + 2, stone).box(x - 2, 11, z, x + 2, 11, z + 2, stone).box(x - 2, 6, z + 2, x + 2, 6, z + 2, 0x5a656b);
  });
  deadTree(v, -36, 0);
  deadTree(v, 36, 1, -1);
  const lamps = [];
  lampPost(v, lamps, -16, 9, 0xffb35c);
  lampPost(v, lamps, 15, 10, 0xffb35c);
  for (let x = -40; x <= 40; x += 3) { const z = Math.round(Math.sqrt(Math.max(0, 1 - (x / 44) ** 2)) * 23); if (v.has(x, 0, z) && Math.abs(x) > 9) v.box(x, 1, z, x, 5, z, INK).set(x, 6, z, 0x596377); }
  v.box(-3, 3, 9, 3, 3, 11, [0xffffff, 0xff8fb0]).box(-1, 3, 12, 1, 3, 14, 0x4c9a37);
  return { vox: v, mood: 'grave', yaw: -0.3, pitch: 0.17, lamps, particles: 'wisps' };
}

export function shrine(purchases) {
  const v = island(40, 30, { seed: 29, deep: 18, top: [0xf59ac0, 0xee8db5, 0xfba9cb], soil: [0x9a4f7c, 0x8a456e], rock: [0x7a4a86, 0x6c4179, 0x885796] });
  for (let i = 0; i < 4; i++) v.box(-17 + i * 3, 1 + i * 3, -14 + i * 2, 17 - i * 3, 3 + i * 3, 12 - i * 3, i % 2 ? [WHITE, 0xf0eefa] : [0xe9dff5, 0xe0d5f0]);
  v.add(statue(GOLD), 0, 13, -4);
  const lamps = [{ x: 0, y: 30, z: 22, color: '#ffd9a0', power: 110 }];
  for (const x of [-22, -18, 18, 22]) v.box(x, 1, 8, x + 1, 5 + Math.abs(x) % 4, 9, WHITE).box(x, 6 + Math.abs(x) % 4, 8, x, 7 + Math.abs(x) % 4, 8, 0xffb347, true);
  const paper = [0xd9a066, 0xc98f55, 0x2f8cf0, 0xe0392b, 0x5fbf3f, 0xffffff];
  for (let i = 0; i < Math.min(purchases, 60); i++) {
    const side = i % 2 ? 1 : -1;
    const level = Math.floor(i / 20);
    const slot = Math.floor(i % 20 / 2);
    const x = side * (21 + (slot % 3) * 5) - 2;
    const z = -14 + Math.floor(slot / 3) * 5;
    const color = paper[Math.floor(hash(i, 3) * 6)];
    v.box(x, 1 + level * 4, z, x + 3, 4 + level * 4, z + 3, color).box(x + 1, 1 + level * 4, z + 3, x + 2, 4 + level * 4, z + 3, 0xffe08a).box(x + 1, 4 + level * 4, z, x + 2, 4 + level * 4, z + 3, 0xffe08a);
  }
  scatter(v, 40, 30, 31, 90, (x, z) => v.set(x, 1, z, [0xffd1e3, 0xe0609a]));
  return { vox: v, mood: 'love', yaw: 0.3, pitch: 0.12, lamps, particles: 'hearts' };
}

export function mimic(lost) {
  const v = island(48, 25, { seed: 37, deep: 18, top: [0x3f8f6a, 0x388360, 0x479a73], soil: [0x3d4a3a, 0x344033], rock: [0x3a5a55, 0x33504c, 0x446660] });
  const block = (x, y, z) => v.box(x, y, z, x + 2, y + 2, z + 2, GOLD).box(x, y + 2, z + 2, x + 2, y + 2, z + 2, 0xffe08a);
  for (let i = 0; i < 100 - lost; i++) block(-38 + (i % 10) * 3, 1 + Math.floor(i / 10) * 3, -5);
  const wood = [0x8a4b2a, 0x7d4224, 0x965432];
  v.box(4, 1, -10, 34, 12, 9, wood).cut(7, 6, -7, 31, 12, 6).box(7, 5, -7, 31, 5, 6, 0x5a1030);
  for (const x of [4, 5, 33, 34]) v.box(x, 1, -10, x, 12, 9, GOLD);
  for (let i = 0; i < 9; i++) v.box(4, 22 + i, -13 - Math.floor(i / 3), 34, 22 + i, 7 - Math.floor(i * i / 6), wood);
  v.box(4, 13, -13, 34, 22, -11, 0x5a1030).box(4, 20, -12, 34, 21, 8, 0x5a1030);
  for (const x of [4, 33]) v.box(x, 21, -13, x + 1, 24, 8, GOLD);
  for (let x = 5; x <= 31; x += 4) v.box(x, 13, 8, x + 2, 14, 9, WHITE).box(x + 1, 15, 8, x + 1, 15, 9, WHITE).box(x + 1, 18, 7, x + 3, 19, 8, WHITE).box(x + 2, 17, 7, x + 2, 17, 8, WHITE);
  for (const x of [10, 23]) v.box(x, 24, 7, x + 5, 28, 8, 0xffe45c, true).box(x + 2, 24, 9, x + 3, 27, 9, INK);
  v.box(8, 29, 7, 15, 30, 9, 0x5a2d16).box(23, 29, 7, 30, 30, 9, 0x5a2d16).box(15, 28, 8, 16, 29, 9, 0x5a2d16).box(22, 28, 8, 23, 29, 9, 0x5a2d16);
  v.box(13, 10, 0, 25, 12, 12, [0xff5a7a, 0xf04a6b]).box(13, 1, 12, 25, 12, 13, [0xff5a7a, 0xf04a6b]).box(13, 1, 13, 25, 2, 22, [0xff5a7a, 0xf04a6b]).box(19, 1, 14, 19, 12, 14, 0xd63a5c);
  for (let i = 0; i < Math.min(lost, 24); i++) block(9 + (i % 7) * 3, 13 + Math.floor(i / 14) * 3, -8 + Math.floor(i % 14 / 7) * 4);
  scatter(v, 48, 25, 41, 70, (x, z) => v.set(x, 1, z, [0x2f7355, 0x5cb58a]));
  scatter(v, 44, 22, 43, 26, (x, z) => v.set(x, 1, z, GOLD));
  return { vox: v, mood: 'greed', yaw: -0.22, pitch: 0.2, lamps: [{ x: 19, y: 14, z: 16, color: '#ff8fa8', power: 110 }], particles: 'sparks' };
}

export function henge(hours, peak) {
  const dark = peak < 6 || peak >= 20;
  const v = island(42, 42, { seed: 41, deep: 22, ...(dark ? { top: [0x3a6b6a, 0x336160, 0x427574], soil: [0x33405a, 0x2c3850], rock: [0x3a4468, 0x333c5e, 0x444f76] } : {}) });
  const top = Math.max(...hours, 1);
  const tags = [];
  v.cylinder(0, 0, 0, 1, 15, dark ? [0x6a78a8, 0x606e9c] : [0xc9cde0, 0xbcc1d6]).cylinder(0, 1, 0, 2, 3, GOLD);
  let beam;
  hours.forEach((value, hour) => {
    const angle = hour / 24 * Math.PI * 2 - Math.PI / 2;
    const x = Math.round(Math.cos(angle) * 28);
    const z = Math.round(Math.sin(angle) * 28);
    const height = 3 + Math.round(24 * value / top);
    const isPeak = hour === peak;
    v.box(x - 2, 1, z - 2, x + 2, height, z + 2, isPeak ? GOLD : dark ? [0x8c9ad0, 0x7f8dc4, 0x98a6da] : [0xb9bed4, 0xa9aec6, 0xc9cde0]);
    if (isPeak) {
      v.box(x - 2, height + 1, z - 2, x + 2, height + 1, z + 2, 0xffe9a0, true);
      beam = { x, y: height + 1, z, color: '#ffd76b', width: 5 };
      for (let r = 4; r < 25; r++) v.box(Math.round(Math.cos(angle) * r), 2, Math.round(Math.sin(angle) * r), Math.round(Math.cos(angle) * r) + 1, 2, Math.round(Math.sin(angle) * r) + 1, 0xffe08a, true);
    }
    if (hour % 6 === 0) tags.push({ text: ['12 am', '6 am', '12 pm', '6 pm'][hour / 6], x: x * 1.32, y: hour ? 3 : height + 6, z: z * 1.32 });
  });
  scatter(v, 42, 42, 47, 160, (x, z) => { if (Math.hypot(x, z) > 16) v.set(x, 1, z, dark ? [0x5cb5a0, 0x2f5a5a] : [0x4c9a37, 0x82d65c]); });
  return { vox: v, mood: dark ? 'night' : peak < 11 ? 'dawn' : peak < 17 ? 'noon' : 'sunset', yaw: 0.12, pitch: 0.58, tags, beams: [beam], particles: dark ? 'fireflies' : 'petals' };
}

function cactus(v, x, z, height) {
  const green = [0x4f9a4a, 0x458c41, 0x5aa854];
  v.soft(x - 2, 1, z - 2, x + 2, height, z + 2, green).box(x - 6, height - 9, z - 1, x - 3, height - 7, z + 1, green).box(x - 7, height - 9, z - 1, x - 5, height - 3, z + 1, green);
  v.box(x + 3, height - 6, z - 1, x + 6, height - 4, z + 1, green).box(x + 5, height - 6, z - 1, x + 7, height + 1, z + 1, green).box(x - 1, height + 1, z - 1, x, height + 1, z, 0xff77bb);
}

export function desert(text) {
  const scale = scaleFor(text);
  const half = Math.max(44, text.length * 6 * scale / 2 + 26);
  const v = island(half, 25, { seed: 43, deep: 18, top: SAND, soil: SANDSTONE, rock: [0xb8723f, 0xa86536, 0xc67f4a] });
  v.text(text, { scale, depth: 5, z: 1, paint: ({ up, cap, front }) => [cap === 0 ? 0xfff0c4 : !front ? [0x8f4a24, 0x85431f] : up % 6 < 2 ? 0xc2542a : [0xe0703a, 0xd66732]] });
  for (const [x, z, r] of [[-half + 14, -10, 9], [half - 16, -11, 10], [-10, 13, 7], [half - 24, 12, 6], [0, -15, 9]]) {
    new Vox().ball(0, 0, 0, r, SAND, { squash: 0.42 }).each((dx, dy, dz, color) => { if (dy > 0 && v.has(x + dx, 0, z + dz) && !v.has(x + dx, dy, z + dz)) v.set(x + dx, dy, z + dz, color); });
  }
  cactus(v, -half + 15, 3, 19);
  cactus(v, half - 14, 1, 23);
  cactus(v, half - 27, -13, 14);
  const bone = 0xfff6e6;
  const bones = new Vox().box(-9, 4, 3, 7, 4, 3, bone);
  for (let x = -7; x <= 3; x += 3) bones.box(x, 1, 0, x, 4, 0, bone).box(x, 1, 6, x, 4, 6, bone).box(x, 5, 1, x, 5, 5, bone);
  bones.soft(7, 2, 0, 13, 7, 6, bone).box(13, 4, 1, 13, 5, 2, INK).box(13, 4, 4, 13, 5, 5, INK);
  v.add(bones, half - 32, 0, 14);
  return { vox: v, mood: 'desert', yaw: -0.18, pitch: 0.16, particles: 'dust' };
}

const STAR = ['000010000', '000111000', '000111000', '111111111', '011111110', '001111100', '011111110', '011101110', '110000011'];

export function camp(average) {
  const v = island(44, 24, { seed: 47, deep: 18, top: [0x2f6b5a, 0x2a6151, 0x357664], soil: [0x33405a, 0x2c3850], rock: [0x333c5e, 0x3a4468, 0x2c3452] });
  for (let i = 0; i < 5; i++) {
    const x0 = -53 + i * 22;
    STAR.forEach((row, r) => [...row].forEach((on, c) => {
      if (on !== '1') return;
      const lit = i + (c + 0.5) / 9 <= average;
      v.box(x0 + c * 2 - 1, 44 - r * 2, -2, x0 + c * 2, 45 - r * 2, 1, lit ? GOLD : [0x4a5688, 0x434e7d], lit);
    }));
  }
  for (let i = 0; i <= 12; i++) v.box(-32 + i, 1, -8, -32 + i, 1 + i, 4, [0xe0603c, 0xd45633]).box(-8 - i, 1, -8, -8 - i, 1 + i, 4, [0xe0603c, 0xd45633]);
  v.cut(-26, 1, 0, -14, 6, 4).box(-26, 1, -1, -14, 6, -1, 0x3a1f2e);
  v.cylinder(8, 1, 6, 1, 5, ROCK).box(4, 2, 5, 12, 3, 7, WOOD).box(7, 2, 2, 9, 3, 10, WOOD).ball(8, 5, 6, 3, [0xffb347, 0xff7a1a, 0xffe08a], { glow: true, squash: 1.4, rough: 1.4 });
  v.box(18, 1, 4, 28, 4, 7, WOOD).box(-4, 1, 12, 4, 4, 15, WOOD);
  townsperson(v, 21, 5, 1, 5);
  townsperson(v, 25, 5, 6, 5);
  for (const [x, z, h] of [[-38, -4, 20], [36, -6, 22], [28, -14, 17], [-2, -15, 16]]) pine(v, x, z, h, [0x1f5a50, 0x1a4f46, 0x24665b]);
  scatter(v, 44, 24, 53, 80, (x, z) => v.set(x, 1, z, [0x3f8a72, 0x24584a]));
  return { vox: v, mood: 'night', yaw: -0.16, pitch: 0.1, lamps: [{ x: 8, y: 8, z: 12, color: '#ff9a4d', power: 220 }], particles: 'embers', glow: 0.8 };
}

export function launchpad(launch) {
  const v = island(40, 28, { seed: 59, deep: 18, top: [0x6a6f92, 0x626788, 0x73789c], soil: [0x4a4d6b, 0x42455f], rock: [0x4a3f6b, 0x41375f, 0x554a78] });
  v.cylinder(0, 1, 0, 2, 17, [0xb9bed4, 0xadb2ca]).cylinder(0, 2, 0, 2, 11, 0x3a3f55);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; v.box(Math.round(Math.cos(a) * 15), 3, Math.round(Math.sin(a) * 15), Math.round(Math.cos(a) * 15), 3, Math.round(Math.sin(a) * 15), i % 2 ? 0xffb347 : 0xff4d4d, true); }
  const red = [0xe0392b, 0xd03225];
  for (let y = 1; y <= 48; y++) for (const [x, z] of [[-22, -4], [-22, 3], [-15, -4], [-15, 3]]) v.set(x, y, z, red);
  for (let y = 6; y <= 48; y += 6) v.box(-22, y, -4, -15, y, -4, red).box(-22, y, 3, -15, y, 3, red).box(-22, y, -4, -22, y, 3, red).box(-15, y, -4, -15, y, 3, red);
  v.box(-14, 36, -1, -8, 37, 1, red).box(-19, 49, -1, -18, 54, 0, red).set(-18, 55, 0, 0xff4d4d, true);
  v.box(20, 1, -8, 33, 9, 3, [0xe3e6f2, 0xd6d9ea]).box(19, 10, -9, 34, 10, 4, 0x3a3f55).box(22, 5, 3, 31, 7, 3, 0x8fe8ff, true).box(30, 11, -5, 30, 18, -5, 0x8d97ad).ball(30, 20, -4, 3, WHITE, { squash: 0.6 });
  for (let i = 0; i < 6; i++) townsperson(v, 12 + i * 4, 14 + i % 3 * 2, i);

  const rocket = new Vox();
  rocket.cylinder(0, 8, 0, 36, 7, [WHITE, 0xf0f2fa]).cylinder(0, 30, 0, 32, 7.4, 0xe0392b).cylinder(0, 10, 0, 12, 7.4, 0xe0392b);
  for (let i = 0; i <= 14; i++) rocket.cylinder(0, 37 + i, 0, 37 + i, Math.max(0.6, 7 * Math.sqrt(1 - (i / 15) ** 1.7)), 0xe0392b);
  for (let i = 0; i < 9; i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) rocket.box(dx * (7 + Math.min(i, 5)), 5 + (8 - i), dz * (7 + Math.min(i, 5)), dx * (7 + Math.min(i, 5)), 5 + (8 - i) + 6, dz * (7 + Math.min(i, 5)), 0xe0392b);
  rocket.cylinder(0, 4, 0, 7, 4.4, 0x3a3f55).box(-3, 22, 7, 3, 27, 7, 0x3a3f55).box(-2, 23, 8, 2, 26, 8, 0x8fe8ff, true);
  const flame = new Vox();
  for (let i = 0; i < 12; i++) flame.cylinder(0, 3 - i, 0, 3 - i, Math.max(0.6, 4.2 - i * 0.34), i < 4 ? 0xfff3c0 : i < 8 ? 0xffb347 : 0xff6a2d, true);
  return {
    vox: v, mood: 'launch', yaw: 0.28, pitch: 0.12, particles: 'embers', roof: 64,
    actors: [{ vox: rocket, act: launch ? 'launch' : 'idle' }, ...(launch ? [{ vox: flame, act: 'flame' }] : [])],
  };
}

export function showcase(id, mood = 'show') {
  const v = new Vox();
  v.cylinder(0, -5, 0, -1, 27, [0x3b2a66, 0x35255c]).cylinder(0, 0, 0, 0, 25, [0x5a3f96, 0x543a8c]).cylinder(0, 1, 0, 3, 19, [0x7a56c4, 0x7350ba]).cylinder(0, 3, 0, 3, 17, [0x9a78e0, 0x916fd8]);
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; const x = Math.round(Math.cos(a) * 25); const z = Math.round(Math.sin(a) * 25); v.box(x, 0, z, x + 1, 2, z + 1, i % 2 ? 0xffd27a : 0xff77bb, true); }
  for (let y = -6; y > -20; y--) v.cylinder(0, y, 0, y, 24 + y * 1.1, [0x2c1f4f, 0x332559]);
  v.add(CHARACTERS[id](), 0, 4, 0);
  return { vox: v, mood, light: 'show', yaw: -0.38, pitch: 0.12, particles: 'confetti', behind: true, beams: [{ x: -20, y: 3, z: -12, color: '#ff9bd2', width: 4 }, { x: 20, y: 3, z: -12, color: '#8fd3ff', width: 4 }], low: -4 };
}

export function castle() {
  const v = island(42, 32, { seed: 61, deep: 24 });
  const wall = [0xb3b8cd, 0xa5aac1, 0xc1c6d9];
  const roof = [0x3f6fd8, 0x3763c4, 0x4a7be4];
  v.box(-22, 1, -14, 22, 13, -11, wall).box(-22, 1, 11, 22, 13, 14, wall).box(-22, 1, -14, -19, 13, 14, wall).box(19, 1, -14, 22, 13, 14, wall);
  for (let x = -22; x <= 22; x += 4) v.box(x, 14, 11, x + 1, 15, 14, wall).box(x, 14, -14, x + 1, 15, -11, wall);
  const lit = (x, y, z) => v.box(x, y, z, x + 1, y + 2, z, LAMP, true);
  const tower = (x, z, h, r) => {
    v.cylinder(x, 1, z, h, r, wall).cylinder(x, h + 1, z, h + 2, r + 1, wall);
    for (let i = 0; i <= r * 2.4; i++) v.cylinder(x, h + 3 + i, z, h + 3 + i, Math.max(0.5, r + 1 - i * 0.48), roof);
    lit(x - 1, h - 6, z + Math.round(r));
    lit(x - 1, h - 14, z + Math.round(r));
  };
  for (const [x, z] of [[-21, 13], [21, 13], [-21, -13], [21, -13]]) tower(x, z, 21, 5);
  v.box(-11, 1, -10, 11, 26, 4, wall);
  for (let x = -11; x <= 11; x += 4) v.box(x, 27, 3, x + 1, 28, 4, wall);
  tower(0, -4, 40, 8);
  for (const x of [-8, -1, 6]) { lit(x, 12, 4); lit(x, 20, 4); }
  v.box(-5, 1, 14, 5, 11, 14, 0x5a321c).box(-4, 1, 15, 4, 9, 15, WOOD).box(-5, 0, 15, 5, 0, 31, [0xd9c39a, 0xcdb68b]);
  v.box(0, 62, -4, 0, 70, -4, WOOD).box(1, 66, -4, 8, 70, -4, 0xff8a1f);
  meadow(v, 42, 32, 67);
  tree(v, -34, 6, { size: 7 });
  tree(v, 33, 8, { size: 6, leaves: PINK_LEAF });
  pine(v, 34, -10, 20);
  pine(v, -33, -10, 18);
  const lamps = [];
  lampPost(v, lamps, -9, 21);
  lampPost(v, lamps, 9, 21);
  return { vox: v, mood: 'dusk', yaw: -0.5, pitch: 0.2, lamps, particles: 'fireflies', clouds: true };
}
