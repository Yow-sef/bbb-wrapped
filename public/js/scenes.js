import { COLORS as C } from './colors.js';
import { SPRITES, GLYPHS } from './sprites.js';

export const MAX_BLOCKS = 1500;

export function number(text, colors = [C.snow]) {
  const blocks = [];
  let x = 0;
  let digit = 0;
  for (const char of text) {
    const glyph = GLYPHS[char];
    if (!glyph) continue;
    const color = colors[digit++ % colors.length];
    glyph.forEach((row, r) => row.forEach((on, c) => {
      if (!on) return;
      for (let z = 0; z < 2; z++) blocks.push({ x: x + c, y: glyph.length - 1 - r, z, color });
    }));
    x += glyph[0].length + 1;
  }
  return { blocks: center(blocks), yaw: -0.3, pitch: 0.2 };
}

export function sprite(name, { depth = 2, float = false } = {}) {
  const rows = SPRITES[name];
  const blocks = [];
  rows.forEach((row, r) => row.forEach((color, c) => {
    if (!color) return;
    for (let z = 0; z < depth; z++) blocks.push({ x: c, y: rows.length - 1 - r + (float ? 1.5 : 0), z, color });
  }));
  return { blocks: center(blocks), yaw: -0.45, pitch: 0.16, float };
}

export function months(values, labels, highlight, colors) {
  const top = Math.max(...values, 1);
  const blocks = [];
  const tags = [];
  values.forEach((value, i) => {
    const height = value ? Math.max(1, Math.round(12 * value / top)) : 0;
    const x = i * 2.4;
    const color = i === highlight ? colors.highlight : colors.normal;
    blocks.push({ x, y: -0.42, z: 0, size: [2, 0.16, 2], color: colors.base });
    for (let y = 0; y < height; y++) {
      for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) blocks.push({ x: x + dx, y: y + 0.16, z: dz, color });
    }
    tags.push({ text: labels[i], x, y: -0.4, z: 1.9 });
  });
  return finish(blocks, tags, { yaw: -0.4, pitch: 0.34 });
}

export function skyline(days, year, highlight, colors, labels) {
  const top = Math.max(...days, 1);
  const blocks = [];
  const tags = [];
  days.forEach((value, i) => {
    const date = new Date(year, 0, 1 + i);
    const height = 0.3 + 16 * value / top;
    blocks.push({
      x: date.getDate() - 1, y: height / 2 - 0.5, z: date.getMonth() * 1.5,
      size: [0.92, height, 0.92],
      color: i === highlight ? colors.highlight : value ? colors.normal : colors.empty,
    });
    if (date.getDate() === 1 && date.getMonth() % 2 === 0) tags.push({ text: labels[date.getMonth()], x: -3.4, y: 0, z: date.getMonth() * 1.5 });
  });
  return finish(blocks, tags, { yaw: 0.6, pitch: 0.62 });
}

export function podium(values, colors) {
  const top = Math.max(...values, 1);
  const blocks = [];
  const tags = [];
  values.forEach((value, i) => {
    const height = Math.max(1, Math.round(10 * value / top));
    for (let y = 0; y < height; y++) {
      for (let a = 0; a < 9; a++) blocks.push({ x: i * 4 + a % 3, y, z: Math.floor(a / 3), color: colors[i % colors.length] });
    }
    tags.push({ text: String(i + 1), x: i * 4 + 1, y: height + 0.5, z: 1 });
  });
  return finish(blocks, tags, { yaw: -0.4, pitch: 0.3 });
}

export function wall(lost, { split = false, keep, take }) {
  const blocks = [];
  for (let i = 0; i < 100; i++) {
    const x = i % 10;
    const y = Math.floor(i / 10);
    const gone = i >= 100 - lost;
    if (split && gone) {
      const n = 99 - i;
      blocks.push({ x: 13 + n % 4, y: Math.floor(n / 16), z: Math.floor(n % 16 / 4) - 1.5, color: take });
    } else {
      blocks.push({ x, y, z: 0, color: split ? keep : gone ? take : keep });
    }
  }
  if (!split) blocks.push({ x: 16, y: -0.45, z: 1.5, size: [0.1, 0.1, 0.1], color: keep });
  return finish(blocks, [], { yaw: -0.35, pitch: 0.24 });
}

export function progress(done, colors) {
  const blocks = [];
  for (let i = 0; i < 100; i++) {
    const built = i < done;
    blocks.push({ x: i % 10, y: built ? Math.floor(i / 10) : -0.44, z: built ? 0 : 3 + Math.floor(i / 10) * 0.9, size: built ? undefined : [0.5, 0.12, 0.5], color: built ? colors[Math.floor(i / 10) % colors.length] : colors[0] });
  }
  return finish(blocks, [], { yaw: -0.5, pitch: 0.4 });
}

export function clock(hours, peak, colors) {
  const top = Math.max(...hours, 1);
  const blocks = [];
  const tags = [];
  hours.forEach((value, hour) => {
    const angle = hour / 24 * Math.PI * 2 - Math.PI / 2;
    const height = 0.4 + 8 * value / top;
    const at = radius => ({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius });
    blocks.push({ ...at(8), y: height / 2 - 0.5, size: [1.3, height, 1.3], turn: -angle, color: hour === peak ? colors.highlight : colors.normal });
    if (hour % 6 === 0) tags.push({ text: ['12 am', '6 am', '12 pm', '6 pm'][hour / 6], ...at(hour ? 11 : 8), y: hour ? 0 : 9.6 });
  });
  const angle = peak / 24 * Math.PI * 2 - Math.PI / 2;
  for (let i = 0; i < 6; i++) blocks.push({ x: Math.cos(angle) * i, y: -0.1, z: Math.sin(angle) * i, size: [0.8, 0.8, 0.8], turn: -angle, color: colors.highlight });
  return { blocks, tags, yaw: 0, pitch: 0.75 };
}

export function desert(days) {
  const digits = number(String(days), [C.redstone, C.orange]).blocks;
  const right = Math.max(...digits.map(b => b.x));
  const cactus = sprite('cactus').blocks.map(b => ({ ...b, x: b.x + right + 8 }));
  return { blocks: center([...digits, ...cactus]), yaw: -0.35, pitch: 0.2 };
}

function center(blocks, tags = []) {
  const middle = axis => {
    const values = blocks.map(b => b[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  const dx = middle('x');
  const dz = middle('z');
  for (const item of [...blocks, ...tags]) { item.x -= dx; item.z -= dz; }
  return blocks;
}

function finish(blocks, tags, view) {
  center(blocks, tags);
  return { blocks, tags, ...view };
}
