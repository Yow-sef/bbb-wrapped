import { Vox } from './vox.js';

const INK = 0x1b1630;
const WHITE = 0xfafaff;
const GOLD = [0xffd735, 0xffcc1f, 0xffe25e, 0xffc814];

function person({ skin, shirt, sleeves = shirt, pants, shoes = INK, hair, brows = hair ?? INK, right = 'forward', left = 'down', eyes = INK, face = true }) {
  const v = new Vox();
  for (const s of [-1, 1]) {
    const a = s < 0 ? -5 : 1;
    v.box(a, 0, -3, a + 4, 2, 4, shoes).box(a, 3, -3, a + 4, 9, 2, pants);
  }
  v.soft(-6, 9, -4, 6, 21, 3, shirt).box(-6, 9, -3, 6, 9, 2, pants);
  const arm = (side, pose) => {
    const [x0, x1] = side < 0 ? [-10, -7] : [7, 10];
    if (pose === 'down') v.box(x0, 11, -2, x1, 20, 1, sleeves).box(x0, 8, -2, x1, 10, 1, skin);
    if (pose === 'forward') v.box(x0, 16, -2, x1, 20, 1, sleeves).box(x0, 16, 2, x1, 19, 6, sleeves).box(x0, 16, 7, x1, 19, 9, skin);
    if (pose === 'up') v.box(x0, 17, -2, x1, 27, 1, sleeves).box(x0, 28, -2, x1, 30, 1, skin);
  };
  arm(-1, left);
  arm(1, right);
  v.soft(-8, 21, -7, 8, 36, 6, skin);
  if (hair) v.box(-8, 33, -7, 8, 36, 5, hair).box(-8, 26, -7, 8, 36, -4, hair).box(-8, 30, -7, -8, 33, 3, hair).box(8, 30, -7, 8, 33, 3, hair);
  if (face) {
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-6, -3] : [3, 6];
      v.box(a, 27, 6, b, 30, 6, WHITE).box(s < 0 ? -4 : 3, 27, 6, s < 0 ? -3 : 4, 29, 6, eyes).box(a, 32, 6, b, 32, 7, brows);
    }
    v.box(-2, 24, 6, 2, 24, 6, INK);
  }
  return v;
}

function shades(v) {
  v.box(-7, 28, 7, 7, 31, 7, INK).cut(0, 28, 7, 0, 29, 7).box(-9, 30, -3, -9, 31, 7, INK).box(9, 30, -3, 9, 31, 7, INK);
  return v.set(-5, 30, 7, 0x7d8cff).set(-4, 30, 7, 0x7d8cff).set(3, 30, 7, 0x7d8cff).set(4, 30, 7, 0x7d8cff);
}

function hardHat(v, color) {
  v.box(-9, 34, -8, 9, 35, 9, color).soft(-8, 36, -7, 8, 40, 7, color);
  return v.box(-1, 41, -7, 1, 41, 7, WHITE);
}

export const CHARACTERS = {
  owl() {
    const blue = 0x8fb8f5;
    const v = person({ skin: 0xf0b48c, shirt: blue, pants: blue, shoes: 0xffffff, hair: 0x5b3a29 });
    for (let x = -5; x <= 5; x += 3) for (let y = 10; y <= 20; y++) if (v.has(x, y, 3)) v.set(x, y, 3, WHITE);
    v.box(-6, 29, 6, -3, 30, 6, 0xd99a74).box(3, 29, 6, 6, 30, 6, 0xd99a74).box(-6, 26, 6, -3, 26, 6, 0x9a6fa8).box(3, 26, 6, 6, 26, 6, 0x9a6fa8);
    v.box(-2, 24, 6, 2, 24, 6, 0xd99a74).box(-1, 23, 6, 1, 24, 6, INK);
    v.box(-9, 34, -8, 9, 36, 7, WHITE);
    for (let i = 0; i < 12; i++) { const r = Math.max(1, 8 - i * 0.65); v.box(Math.round(-r + i * 0.5), 37 + Math.min(i, 8), Math.round(-r * 0.9), Math.round(r + i * 0.5), 37 + Math.min(i, 8), Math.round(r * 0.8), 0x3f6fd8); }
    v.box(9, 38, -1, 12, 44, 1, 0x3f6fd8).ball(12, 36, 0, 2.6, WHITE);
    v.box(6, 20, 6, 11, 26, 11, WHITE).box(7, 26, 7, 10, 26, 10, 0x5a321c).box(12, 21, 8, 13, 25, 9, WHITE).cut(12, 22, 8, 12, 24, 9);
    return v;
  },
  tag() {
    const red = 0xe0392b;
    const v = person({ skin: red, shirt: 0x2a2140, pants: 0x2a2140, brows: INK, right: 'up', eyes: 0xb01212 });
    for (const s of [-1, 1]) {
      v.box(s * 6 - 1, 36, -1, s * 6 + 1, 39, 1, 0xffe9b8).box(s * 7 - 1, 40, -1, s * 7 + 1, 42, 0, 0xffd27a).set(s * 7, 43, 0, 0xffd27a);
      v.set(s * 3, 31, 7, INK).set(s * 2, 31, 7, INK);
    }
    v.box(-4, 24, 6, 4, 25, 6, INK).box(-3, 25, 6, -3, 25, 6, WHITE).box(3, 25, 6, 3, 25, 6, WHITE).box(0, 25, 6, 0, 25, 6, WHITE);
    v.box(-8, 4, -6, 8, 20, -5, 0xa81322);
    for (let i = 0; i < 10; i++) v.box(-8 - i, 6 + Math.round(i * i / 9), -7, -7 - i, 7 + Math.round(i * i / 9), -6, red);
    v.box(8, 26, 2, 9, 40, 3, 0x8a5630).box(-1, 41, 2, 19, 57, 3, 0xffd21f).box(0, 42, 3, 18, 56, 4, 0xffd21f);
    const sign = new Vox();
    sign.text('%', { y: 0, z: 0, scale: 2, depth: 1, paint: () => [red] });
    return v.add(sign, 9, 42, 5);
  },
  trophy() {
    const v = shades(person({ skin: 0xe8a77c, shirt: INK, sleeves: GOLD, pants: 0x3a2c66, shoes: 0xd9331f }));
    v.box(-6, 9, -4, -3, 21, 4, GOLD).box(3, 9, -4, 6, 21, 4, GOLD);
    for (let z = -7; z <= 6; z++) v.box(-1, 36, z, 1, 41 + Math.round(3 * Math.sin((z + 7) / 4)), z, [0xff4fa3, 0xff77bb, 0xe8338c]);
    v.box(-3, 23, 6, 3, 25, 6, INK).box(-2, 25, 6, 2, 25, 6, WHITE);
    v.box(8, 18, 9, 9, 24, 10, 0x33333f).ball(8, 26, 9, 2.6, [0xb9bfd0, 0x8f97ad]);
    return v.box(-3, 19, 4, 3, 19, 4, GOLD).box(-1, 16, 4, 1, 18, 4, GOLD);
  },
  goblin() {
    const green = 0x5fbf3f;
    const v = person({ skin: green, shirt: 0x7a4a2b, sleeves: green, pants: 0x4b3a63, shoes: 0x4a2f1c, brows: 0x2c6b24, eyes: 0xb01212 });
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) v.box(Math.min(s * (9 + i), s * 9), 28 + Math.round(i * 0.8), -1, Math.max(s * (9 + i), s * 9), 32 + Math.round(i * 0.35), 0, i > 6 ? 0x4aa331 : green);
    v.box(-6, 27, 6, -3, 30, 6, 0xffe45c).box(3, 27, 6, 6, 30, 6, 0xffe45c).box(-4, 27, 6, -4, 29, 6, INK).box(4, 27, 6, 4, 29, 6, INK);
    v.box(-1, 25, 7, 1, 28, 9, 0x4aa331).box(-5, 23, 6, 5, 24, 6, INK).set(-4, 24, 7, WHITE).set(4, 24, 7, WHITE).set(-1, 23, 7, WHITE);
    v.box(-6, 10, 4, 6, 11, 4, 0xffc531).box(-6, 32, 7, -2, 32, 7, 0x2c6b24).set(-2, 31, 7, 0x2c6b24).set(2, 31, 7, 0x2c6b24);
    v.box(-4, 34, 6, 1, 35, 7, 0xf3e3c8).box(-2, 33, 7, -1, 36, 7, 0xf3e3c8);
    v.box(7, 14, 9, 10, 30, 11, 0xb9c1d4).box(5, 31, 9, 12, 34, 11, 0xb9c1d4).box(5, 35, 9, 7, 38, 11, 0xb9c1d4).box(10, 35, 9, 12, 38, 11, 0xb9c1d4);
    return v;
  },
  cult() {
    const purple = [0x6a35c9, 0x5f2db8, 0x7440d6];
    const v = new Vox();
    for (let y = 0; y <= 22; y++) v.cylinder(0, y, 0, y, 11 - y * 0.24, y < 2 ? 0xffc531 : purple);
    v.soft(-10, 21, -9, 10, 40, 7, purple).box(-6, 41, -7, 6, 43, 2, purple).box(-3, 44, -7, 3, 45, -3, purple);
    v.box(-7, 23, 7, 7, 36, 7, INK).cut(-7, 36, 7, -6, 36, 7).cut(6, 36, 7, 7, 36, 7);
    v.box(-5, 28, 8, -2, 30, 8, 0xffe45c, true).box(2, 28, 8, 5, 30, 8, 0xffe45c, true);
    v.box(-15, 14, -3, -9, 19, 3, purple).box(9, 14, 0, 14, 19, 8, purple).box(11, 15, 9, 13, 17, 10, 0xf0b48c);
    v.box(11, 1, 9, 12, 38, 10, 0x8a5630).ball(11, 42, 9, 4, 0x7df9ff, { glow: true }).box(8, 38, 8, 15, 38, 11, GOLD);
    for (let i = -4; i <= 4; i++) v.box(-4 + Math.abs(i), 12 + i, 8, 4 - Math.abs(i), 12 + i, 11, GOLD);
    return v.box(-1, 11, 12, 1, 13, 12, 0x59e6ff, true);
  },
  landlord() {
    const suit = 0x4b4578;
    const v = person({ skin: 0xf3bf97, shirt: suit, pants: 0x6a6496, hair: 0x8d8d99, brows: 0x8d8d99 });
    v.box(-2, 11, 4, 2, 20, 4, WHITE).box(-1, 11, 5, 1, 19, 5, 0xd9331f);
    v.box(-6, 24, 7, -1, 25, 7, 0x8d8d99).box(1, 24, 7, 6, 25, 7, 0x8d8d99).set(-7, 26, 7, 0x8d8d99).set(7, 26, 7, 0x8d8d99);
    v.box(2, 26, 7, 7, 31, 7, GOLD).cut(3, 27, 7, 6, 30, 7).box(7, 18, 7, 7, 26, 7, GOLD);
    v.cylinder(0, 36, 0, 37, 12, 0x5b5487).cylinder(0, 38, 0, 51, 8, 0x5b5487).cylinder(0, 38, 0, 41, 8.5, 0xd9331f);
    v.box(8, 14, 9, 9, 32, 10, GOLD).box(5, 33, 9, 12, 40, 10, GOLD).cut(7, 35, 9, 10, 38, 10).box(10, 14, 9, 13, 15, 10, GOLD).box(10, 18, 9, 12, 19, 10, GOLD);
    return v;
  },
  vending() {
    const red = 0xe0392b;
    const v = new Vox();
    v.box(-9, 0, -3, -5, 4, 3, INK).box(5, 0, -3, 9, 4, 3, INK).soft(-13, 5, -7, 13, 46, 7, red);
    v.box(-10, 16, 7, 5, 33, 7, 0xdff4ff, true);
    const cans = [0xffc531, 0x33a7ff, 0x5fbf3f, 0xff4fa3, 0xff7a1a];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) v.box(-9 + c * 4, 17 + r * 6, 8, -7 + c * 4, 20 + r * 6, 8, cans[(r * 2 + c) % 5]);
    for (let r = 0; r < 3; r++) v.box(-10, 16 + r * 6, 8, 5, 16 + r * 6, 8, 0x8d97ad);
    v.box(7, 26, 8, 11, 32, 8, INK).box(8, 29, 9, 10, 31, 9, 0x7dffb0, true).box(8, 22, 8, 10, 23, 8, GOLD).box(-9, 8, 7, 6, 13, 8, INK);
    for (const s of [-1, 1]) {
      const a = s < 0 ? -8 : 3;
      v.box(a, 37, 8, a + 5, 43, 8, WHITE).box(a + (s < 0 ? 3 : 1), 38, 9, a + (s < 0 ? 4 : 2), 41, 9, INK).box(a, 42, 9, a + 5, 43, 9, 0xa81322);
      v.box(s < 0 ? -17 : 14, 20, -2, s < 0 ? -14 : 17, s < 0 ? 30 : 38, 1, red).box(s < 0 ? -17 : 14, s < 0 ? 17 : 39, -2, s < 0 ? -14 : 17, s < 0 ? 19 : 42, 1, WHITE);
    }
    return v;
  },
  weekend() {
    const flowers = [0xff5a5f, 0xff5a5f, 0xff5a5f, 0xff5a5f, 0xffe45c, 0xffffff, 0x35c98f];
    const v = shades(person({ skin: 0xc98253, shirt: flowers, pants: 0x35a7d9, shoes: 0xc98253, hair: 0x2b1c14 }));
    v.box(-5, 0, -3, -1, 0, 4, 0xffe45c).box(1, 0, -3, 5, 0, 4, 0xffe45c).box(-3, 23, 6, 3, 23, 6, WHITE).set(-4, 24, 6, INK).set(4, 24, 6, INK);
    v.cylinder(0, 34, 0, 35, 15, [0xe9c46a, 0xdfb553]).cylinder(0, 36, 0, 41, 8, [0xe9c46a, 0xdfb553]).cylinder(0, 36, 0, 37, 8.6, 0xd9331f);
    v.ball(9, 23, 10, 4, 0x7a4a2b).cylinder(9, 24, 10, 26, 3, WHITE).box(10, 25, 10, 10, 33, 10, 0xff4fa3);
    return v.cylinder(6, 31, 10, 31, 3.4, [0xff7a1a, 0xffe45c]).box(6, 25, 10, 6, 30, 10, WHITE);
  },
  firework() {
    const v = person({ skin: 0xf0b48c, shirt: WHITE, pants: 0xe3e6f2, shoes: 0xd9331f, hair: 0xff7a1a, right: 'up' });
    for (let x = -8; x <= 8; x += 2) v.box(x, 36, -6 + Math.abs(x) % 4, x + 1, 39 + (x * x) % 5, 3, [0xff7a1a, 0xffa62b]);
    v.box(-7, 27, 7, 7, 32, 7, 0x35302f).box(-6, 28, 8, -2, 31, 8, 0x59d8ff, true).box(2, 28, 8, 6, 31, 8, 0x59d8ff, true);
    v.box(-4, 23, 6, 4, 25, 6, INK).box(-3, 25, 6, 3, 25, 6, WHITE).box(-7, 24, 6, -5, 25, 6, 0x6b5a55);
    v.cylinder(0, 8, -9, 34, 4, [0xd9331f, 0xe0392b]).box(-6, 20, -5, 6, 21, 4, 0x35302f);
    for (let i = 0; i < 6; i++) v.cylinder(0, 35 + i, -9, 35 + i, 4.5 - i * 0.8, 0xffc531);
    v.box(8, 30, -1, 9, 38, 0, 0x8d97ad).ball(8, 41, 0, 3.6, 0xfff2a8, { glow: true, rough: 2.6 });
    return v;
  },
  gem() {
    const v = person({ skin: 0xe8a77c, shirt: 0xd9a441, pants: 0x3f6fd8, hair: 0x5b3a29, shoes: 0x4a2f1c });
    v.box(-4, 9, 4, 4, 16, 4, 0x3f6fd8).box(-5, 16, 4, -4, 21, 4, 0x3f6fd8).box(4, 16, 4, 5, 21, 4, 0x3f6fd8);
    hardHat(v, 0xffc531).box(-2, 36, 8, 2, 39, 9, 0xfff6c9, true).box(3, 25, 6, 6, 25, 6, 0x8a5a3c).set(-6, 26, 6, 0x8a5a3c);
    for (let i = -5; i <= 4; i++) { const r = i > 2 ? 6 - i : 4 + i; v.box(8 - Math.max(r, 0), 27 + i, 9 - Math.min(Math.max(r, 0), 2), 8 + Math.max(r, 0), 27 + i, 9 + Math.min(Math.max(r, 0), 2), [0x59e6ff, 0x8ff2ff, 0x33c9f0], true); }
    return v;
  },
  builder() {
    const vest = 0xff7a1a;
    const v = person({ skin: 0x9c6240, shirt: 0x35507a, pants: 0x3a4a6b, shoes: 0xb8863b, hair: 0x2b1c14 });
    v.box(-6, 10, 4, -2, 20, 4, vest).box(2, 10, 4, 6, 20, 4, vest).box(-6, 14, 4, 6, 15, 4, 0xf1ff5c).box(-6, 10, -5, 6, 20, -5, vest).box(-6, 14, -5, 6, 15, -5, 0xf1ff5c);
    hardHat(v, 0xffc531).box(-3, 23, 6, 3, 24, 6, WHITE);
    return v.box(8, 12, 9, 9, 30, 10, 0x8a5630).box(4, 31, 8, 14, 35, 11, 0x8d97ad).box(13, 30, 7, 15, 36, 12, 0xb9c1d4);
  },
};

export function statue(color) {
  const v = person({ skin: color, shirt: color, pants: color, shoes: color, right: 'up', left: 'up', face: false });
  for (const [x, y] of [[-3, 32], [-2, 33], [-1, 33], [0, 33], [1, 33], [2, 33], [3, 32], [3, 31], [3, 30], [2, 29], [1, 28], [0, 27], [0, 26], [0, 23]]) v.box(x, y, 6, x + 1, y, 7, INK);
  v.box(-8, 37, -7, 8, 38, 6, 0xffe08a);
  for (const x of [-8, -4, 0, 4, 8]) v.box(x - (x > 0 ? 1 : 0), 39, -7, x + (x < 1 ? 1 : 0), 41, 6, 0xffe08a).set(x, 41, 6, 0xff3b5c);
  return v;
}

// The host. Each part is its own mesh so the stage can move it.
export function bit() {
  const clay = [0xe07b59, 0xde7856, 0xe27e5c];
  const part = build => build(new Vox());
  return {
    body: part(v => v.box(-11, 0, -6, 11, 14, 6, clay)),
    eyes: part(v => v.box(-7, -2, 7, -6, 2, 7, INK).box(6, -2, 7, 7, 2, 7, INK)),
    browLeft: part(v => v.box(-2, 0, 0, 2, 0, 1, 0x5e2716)),
    browRight: part(v => v.box(-2, 0, 0, 2, 0, 1, 0x5e2716)),
    mouth: part(v => v.box(-2, 3, 7, 2, 5, 7, INK).box(-1, 3, 7, 1, 3, 7, 0xff8f8f)),
    armLeft: part(v => v.box(-4, -2, -2, 0, 2, 2, clay)),
    armRight: part(v => v.box(0, -2, -2, 4, 2, 2, clay)),
    legs: part(v => { for (const x of [-10, -6, 5, 9]) v.box(x, -5, -2, x + 1, -1, 2, clay); return v; }),
  };
}
