const GLOW = 0x1000000;
const key = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);

const FONT = Object.fromEntries(Object.entries({
  0: '01110 10001 10001 10001 10001 10001 01110',
  1: '010 110 010 010 010 010 111',
  2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110',
  4: '00110 01010 10010 10010 11111 00010 00010',
  5: '11111 10000 11110 00001 00001 10001 01110',
  6: '01110 10000 10000 11110 10001 10001 01110',
  7: '11111 00001 00010 00010 00100 00100 00100',
  8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00001 01110',
  ',': '00 00 00 00 00 01 10',
  '.': '0 0 0 0 0 0 1',
  $: '00100 01111 10100 01110 00101 11110 00100',
  '€': '00111 01000 11110 01000 11110 01000 00111',
  '£': '00110 01001 01000 11110 01000 01000 11111',
  '%': '11001 11011 00010 00100 01000 11011 10011',
}).map(([char, rows]) => [char, rows.split(' ').map(row => [...row].map(Number))]));

export function hash(x, y, z = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function noise(x, y) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const smooth = t => t * t * (3 - 2 * t);
  const u = smooth(x - x0);
  const v = smooth(y - y0);
  const row = r => hash(x0, r) * (1 - u) + hash(x0 + 1, r) * u;
  return row(y0) * (1 - v) + row(y0 + 1) * v;
}

export class Vox {
  constructor() { this.cells = new Map(); }

  set(x, y, z, color, glow = false) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    const picked = Array.isArray(color) ? color[Math.floor(hash(x, y, z) * color.length)] : color;
    this.cells.set(key(x, y, z), picked + (glow ? GLOW : 0));
    return this;
  }

  has(x, y, z) { return this.cells.has(key(x, y, z)); }
  cut(x0, y0, z0, x1 = x0, y1 = y0, z1 = z0) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.cells.delete(key(x, y, z));
    return this;
  }

  box(x0, y0, z0, x1, y1, z1, color, glow) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, color, glow);
    return this;
  }

  // A box with its long edges shaved off.
  soft(x0, y0, z0, x1, y1, z1, color) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const edges = (x === x0 || x === x1) + (y === y0 || y === y1) + (z === z0 || z === z1);
      if (edges < 2) this.set(x, y, z, color);
    }
    return this;
  }

  ball(cx, cy, cz, r, color, { squash = 1, rough = 0, glow = false } = {}) {
    const n = Math.ceil(r);
    for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) {
      const d = Math.hypot(x, y / squash, z) + (hash(cx + x, cy + y, cz + z) - 0.5) * rough;
      if (d <= r) this.set(cx + x, cy + y, cz + z, color, glow);
    }
    return this;
  }

  cylinder(cx, y0, cz, y1, r, color, glow) {
    const n = Math.ceil(r);
    for (let x = -n; x <= n; x++) for (let z = -n; z <= n; z++) {
      if (Math.hypot(x, z) <= r) for (let y = y0; y <= y1; y++) this.set(cx + x, y, cz + z, color, glow);
    }
    return this;
  }

  add(other, dx = 0, dy = 0, dz = 0, turn = 0) {
    other.each((x, y, z, color, glow) => {
      const [rx, rz] = [[x, z], [z, -x], [-x, -z], [-z, x]][turn & 3];
      this.set(rx + dx, y + dy, rz + dz, color, glow);
    });
    return this;
  }

  each(visit) {
    for (const [k, value] of this.cells) {
      visit(Math.floor(k / 1048576) - 512, Math.floor(k / 1024) % 1024 - 512, k % 1024 - 512, value & 0xffffff, value >= GLOW);
    }
  }

  // Big standing letters, centred on x. `paint` gets the distance from the top (cap) and bottom (up).
  text(text, { y = 1, z = 0, scale = 2, depth = 3, paint }) {
    const glyphs = [...text].map(c => FONT[c]).filter(Boolean);
    const width = glyphs.reduce((sum, g) => sum + g[0].length + 1, -1) * scale;
    let left = -Math.floor(width / 2);
    for (const glyph of glyphs) {
      const height = glyph.length * scale;
      const on = (cx, up) => glyph[glyph.length - 1 - Math.floor(up / scale)]?.[Math.floor(cx / scale)];
      for (let cx = 0; cx < glyph[0].length * scale; cx++) {
        for (let up = 0; up < height; up++) {
          if (!on(cx, up)) continue;
          for (let d = 0; d < depth; d++) {
            const [color, glow] = paint({ cap: height - 1 - up, up, front: d === 0 });
            this.set(left + cx, y + up, z - d, color, glow);
          }
        }
      }
      left += (glyph[0].length + 1) * scale;
    }
    return width;
  }

  bounds(from = -Infinity) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    this.each((x, y, z) => {
      if (y < from) return;
      [x, y, z].forEach((v, i) => { min[i] = Math.min(min[i], v); max[i] = Math.max(max[i], v); });
    });
    return { min, max };
  }
}

const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const SHADE = [0.42, 0.62, 0.82, 1];
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => ((i / 255) <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));

// Visible faces only, with ambient occlusion baked into the vertex colors.
export function meshOf(vox) {
  const position = [];
  const normal = [];
  const color = [];
  const center = [];
  const extra = [];
  const index = [];
  const { min, max } = vox.bounds();
  const tall = max[1] - min[1] || 1;
  const wide = Math.max(max[0] - min[0], max[2] - min[2]) / 2 || 1;
  const mx = (min[0] + max[0]) / 2;
  const mz = (min[2] + max[2]) / 2;

  vox.each((x, y, z, rgb, glow) => {
    const tint = glow ? 1 : 0.93 + hash(x, y, z) * 0.14;
    const base = [LINEAR[rgb >> 16] * tint, LINEAR[(rgb >> 8) & 255] * tint, LINEAR[rgb & 255] * tint];
    const delay = 0.62 * (y - min[1]) / tall + 0.2 * Math.hypot(x - mx, z - mz) / wide + 0.16 * hash(z, x, y);
    for (const { n, u, v } of FACES) {
      if (vox.has(x + n[0], y + n[1], z + n[2])) continue;
      const start = position.length / 3;
      const light = [];
      for (const [a, b] of CORNERS) {
        const at = (i, j) => vox.has(x + n[0] + u[0] * i + v[0] * j, y + n[1] + u[1] * i + v[1] * j, z + n[2] + u[2] * i + v[2] * j);
        const s1 = at(a, 0);
        const s2 = at(0, b);
        const level = s1 && s2 ? 0 : 3 - s1 - s2 - at(a, b);
        light.push(level);
        const shade = glow ? 1 : SHADE[level];
        for (let i = 0; i < 3; i++) position.push([x, y, z][i] + (n[i] + u[i] * a + v[i] * b) / 2);
        normal.push(...n);
        color.push(base[0] * shade, base[1] * shade, base[2] * shade);
        center.push(x, y, z);
        extra.push(delay, glow ? 1 : 0);
      }
      if (light[0] + light[2] >= light[1] + light[3]) index.push(start, start + 1, start + 2, start, start + 2, start + 3);
      else index.push(start + 1, start + 2, start + 3, start + 1, start + 3, start);
    }
  });
  return {
    position: new Float32Array(position), normal: new Float32Array(normal), color: new Float32Array(color),
    center: new Float32Array(center), extra: new Float32Array(extra), index: new Uint32Array(index),
  };
}
