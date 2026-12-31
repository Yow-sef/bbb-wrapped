import { PERSONALITIES } from './slides.js';
import { showcase } from './worlds.js';
import { MOODS } from './moods.js';
import { MONTHS, hourName, money, whole } from './format.js';

const W = 1080;
const H = 1350;
const EDGE = 64;

export async function drawCard(canvas, stats, stage, { showMoney }) {
  await Promise.all([document.fonts.load('900 extra-condensed 60px Archivo'), document.fonts.load('600 30px Archivo')]);
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext('2d');
  const self = PERSONALITIES[stats.personality];
  const sky = MOODS[self.mood].sky;

  if (stage) {
    context.drawImage(stage.snapshot({ ...showcase(stats.personality, self.mood), beams: [] }, W, H, { x: 60, y: 150, w: 960, h: 760 }), 0, 0);
  } else {
    const gradient = context.createLinearGradient(0, 0, 0, H);
    sky.forEach((color, i) => gradient.addColorStop(i / 2, color));
    context.fillStyle = gradient;
    context.fillRect(0, 0, W, H);
  }
  const shade = context.createLinearGradient(0, 640, 0, H);
  shade.addColorStop(0, 'rgb(27 22 48 / 0)');
  shade.addColorStop(0.36, 'rgb(27 22 48 / .82)');
  shade.addColorStop(1, 'rgb(27 22 48 / .97)');
  context.fillStyle = shade;
  context.fillRect(0, 640, W, H - 640);

  const write = (text, x, y, size, width, { weight = 900, stretch = 'extra-condensed', color = '#fff' } = {}) => {
    do { context.font = `${weight} ${stretch} ${size}px Archivo, "Arial Narrow", sans-serif`; } while (context.measureText(text).width > width && --size > 14);
    context.fillStyle = color;
    context.fillText(text, x, y);
  };
  context.shadowColor = 'rgb(27 22 48 / .45)';
  context.shadowBlur = 24;
  write(`${stats.name}'s ${stats.year}`, EDGE, 116, 72, W - EDGE * 2);
  write(self.name, EDGE - 4, 950, 190, W - EDGE * 2);
  context.shadowBlur = 0;

  const facts = [
    ['Sales', whole(stats.count)],
    showMoney && stats.count ? ['Kept', money(stats.net, stats.currency)] : stats.count ? ['Buyers', whole(stats.buyers)] : null,
    stats.count ? ['Best month', MONTHS[stats.bestMonth]] : null,
    stats.count ? ['Busiest hour', hourName(stats.peakHour)] : null,
    stats.top[0] ? ['Bestseller', stats.top[0].title] : null,
    stats.drought ? ['Longest dry spell', `${whole(stats.drought.days)} day${stats.drought.days === 1 ? '' : 's'}`] : null,
  ].filter(Boolean);
  const columns = [[0, 270], [310, 330], [680, 272]];
  facts.forEach(([label, value], i) => {
    const [x, width] = columns[i % 3];
    const y = 1026 + Math.floor(i / 3) * 124;
    write(label, EDGE + x, y, 27, width, { weight: 600, stretch: 'normal', color: '#cfc8e6' });
    write(value, EDGE + x, y + 58, 60, width, { color: i ? '#fff' : '#ffc531' });
  });
  write('BuiltByBit Wrapped, an unofficial fan project', EDGE, H - 42, 24, W, { weight: 600, stretch: 'normal', color: '#a79fc4' });
}
