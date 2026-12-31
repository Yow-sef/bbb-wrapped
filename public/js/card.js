import { PERSONALITIES } from './slides.js';
import { SPRITES } from './sprites.js';
import { sprite } from './scenes.js';
import { COLORS as C } from './colors.js';
import { MONTHS, hourName, money, whole } from './format.js';

const W = 1080;
const H = 1350;
const EDGE = 72;

function flatSprite(name, w, h) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const context = canvas.getContext('2d');
  const rows = SPRITES[name];
  const size = Math.floor(Math.min(w / rows[0].length, h / rows.length) * 0.9);
  rows.forEach((row, y) => row.forEach((color, x) => {
    if (!color) return;
    context.fillStyle = color;
    context.fillRect((w - row.length * size) / 2 + x * size, (h - rows.length * size) / 2 + y * size, size - 2, size - 2);
  }));
  return canvas;
}

export async function drawCard(canvas, stats, stage, { showMoney }) {
  await Promise.all([document.fonts.load('400 60px Dela'), document.fonts.load('700 34px Familjen')]);
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext('2d');
  const self = PERSONALITIES[stats.personality];
  const ink = self.bg === C.lapis ? C.snow : C.ink;

  const fit = (text, size, font, width, weight = 400) => {
    do { context.font = `${weight} ${size}px ${font}`; } while (context.measureText(text).width > width && --size > 14);
  };

  context.fillStyle = self.bg;
  context.fillRect(0, 0, W, H);
  context.fillStyle = ink;
  context.textBaseline = 'alphabetic';

  const heading = `${stats.name}'s ${stats.year}`;
  fit(heading, 54, 'Dela, "Arial Black", sans-serif', W - EDGE * 2);
  context.fillText(heading, EDGE, 120);

  const art = stage ? stage.snapshot(sprite(stats.personality, { depth: 3 }), 900, 600) : flatSprite(stats.personality, 900, 600);
  context.drawImage(art, (W - 900) / 2, 150);

  fit(self.name, 84, 'Dela, "Arial Black", sans-serif', W - EDGE * 2);
  context.fillText(self.name, EDGE, 850);

  const facts = [
    ['Sales', whole(stats.count)],
    showMoney && stats.count ? ['Kept', money(stats.net, stats.currency)] : stats.count ? ['Buyers', whole(stats.buyers)] : null,
    stats.count ? ['Best month', MONTHS[stats.bestMonth]] : null,
    stats.count ? ['Busiest hour', hourName(stats.peakHour)] : null,
    stats.top[0] ? ['Bestseller', stats.top[0].title] : null,
    stats.drought ? ['Longest dry spell', `${whole(stats.drought.days)} day${stats.drought.days === 1 ? '' : 's'}`] : null,
  ].filter(Boolean);
  facts.forEach(([label, value], i) => {
    const x = EDGE + (i % 2) * 480;
    const y = 935 + Math.floor(i / 2) * 118;
    context.font = '500 32px Familjen, sans-serif';
    context.fillText(label, x, y);
    fit(value, 46, 'Dela, "Arial Black", sans-serif', 440);
    context.fillText(value, x, y + 50);
  });

  context.font = '500 28px Familjen, sans-serif';
  context.fillText('BuiltByBit Wrapped, an unofficial fan project', EDGE, H - 52);
}
