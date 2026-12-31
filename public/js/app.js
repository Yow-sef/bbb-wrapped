import { COLORS as C } from './colors.js';
import { computeStats } from './stats.js';
import { buildSlides } from './slides.js';
import { createStage } from './stage.js';
import { createSound } from './sound.js';
import { demoData } from './demo.js';
import { drawCard } from './card.js';
import * as scenes from './scenes.js';
import { whole } from './format.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = createSound();
const stage = createStage($('stage'), $('tags'), { calm, onLand: progress => sound.land(progress) });

const PUNCH_AFTER = 2300;
const AUTO_AFTER = 5200;
const STEPS = { products: 'Products', sales: 'Sales', reviews: 'Reviews', updates: 'Updates', addons: 'Addons', bundles: 'Bundles' };
const JOKES = [
  'Their API is walking, not running. Stretch your legs.',
  'Counting your sales by hand, apparently.',
  'You could have shipped an update by now.',
  'Somewhere a server just sighed.',
  'This is still faster than a support ticket.',
  'Good time to answer that one-star review.',
  'If you sold less, this would be quicker.',
  'Loading. Like your lobby, but on purpose.',
  'Still going. Blame your success.',
];

let screen = 'start';
let layout = 'side';
let slides = [];
let stats = null;
let index = 0;
let punched = true;
let auto = false;
let timers = [];
let request = null;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function paint(bg, ink) {
  document.documentElement.style.setProperty('--bg', bg);
  document.documentElement.style.setProperty('--ink', ink);
}

function fitStage() {
  const w = innerWidth;
  const h = innerHeight;
  const tall = h >= w;
  const region = tall
    ? { x: w * 0.08, y: 50, w: w * 0.84, h: h * (screen === 'story' ? 0.4 : 0.25) }
    : screen !== 'story' ? { x: Math.max(w * 0.5, 620), y: h * 0.16, w: Math.min(w * 0.44, w - 660), h: h * 0.68 }
      : layout === 'over' ? { x: w * 0.08, y: h * 0.09, w: w * 0.84, h: h * 0.43 }
        : { x: w * 0.5, y: h * 0.12, w: w * 0.44, h: h * 0.72 };
  region.w = Math.max(region.w, 80);
  stage?.resize(w, h, region);
}

function open(name) {
  screen = name;
  for (const id of ['start', 'loading', 'story']) $(id).hidden = id !== name;
  fitStage();
}

function showStart(problem = '') {
  clearTimers();
  paint(C.lapis, C.snow);
  open('start');
  $('problem').textContent = problem;
  stage?.show(scenes.sprite(problem ? 'tomb' : 'goblin', { depth: 3 }));
}

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

async function load(key, year) {
  paint(C.grape, C.snow);
  open('loading');
  const wall = done => stage?.show(scenes.progress(done, [C.pink, C.gold, C.lilac]), { quick: true });
  const progress = {};
  let built = 0;
  let joke = Math.floor(Math.random() * JOKES.length);
  let calmUntil = 0;
  const startedAt = Date.now();
  $('steps').replaceChildren();
  $('loading-title').textContent = 'Asking BuiltByBit nicely';
  wall(0);

  const talk = setInterval(() => {
    if (Date.now() > calmUntil) $('loading-joke').textContent = JOKES[joke++ % JOKES.length];
  }, 5000);
  $('loading-joke').textContent = JOKES[joke++ % JOKES.length];

  const update = message => {
    if (message.step === 'waiting') {
      if (message.ms < 1500) return;
      calmUntil = Date.now() + message.ms;
      $('loading-joke').textContent = `BuiltByBit asked us to slow down. Back in ${Math.ceil(message.ms / 1000)} seconds.`;
      return;
    }
    if (message.step === 'hello') {
      if (message.name) $('loading-title').textContent = `Found you, ${message.name}`;
      return;
    }
    const step = progress[message.step] ??= { row: $('steps').appendChild(el('li', {}, el('span', { textContent: STEPS[message.step] }), el('span'))) };
    Object.assign(step, message);
    step.row.classList.toggle('done', Boolean(step.finished));
    step.row.lastChild.textContent = step.failed ? 'skipped'
      : step.finished ? whole(step.done ?? 0)
        : `${whole(step.done)} of ${whole(step.total)}`;

    const all = Object.values(progress);
    const total = all.reduce((sum, s) => sum + Math.max(s.total ?? 0, 50), 0);
    const done = all.reduce((sum, s) => sum + (s.finished ? Math.max(s.total ?? 0, 50) : s.done ?? 0), 0);
    const share = Math.max(built, Math.min(96, Math.floor(100 * done / total * Math.min(1, all.length / 4))));
    if (share >= built + 4) { built = share; wall(built); }
    const seconds = (Date.now() - startedAt) / 1000;
    if (seconds > 8 && share > 15 && share < 90) document.title = `${share}% roasted`;
  };

  request = new AbortController();
  try {
    const response = await fetch('api/wrapped', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, year }),
      signal: request.signal,
    });
    if (!response.ok) throw new Error();
    let buffer = '';
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        const message = JSON.parse(line);
        if (message.type === 'progress') update(message);
        if (message.type === 'error') return showStart(message.message);
        if (message.type === 'done') {
          $('key').value = '';
          return play(message.data);
        }
      }
    }
    throw new Error();
  } catch {
    showStart(request.signal.aborted ? '' : 'The app stopped answering. Check that it is still running in your terminal.');
  } finally {
    clearInterval(talk);
    document.title = 'BuiltByBit Wrapped';
  }
}

function play(data) {
  const endOfYear = new Date(data.year, 11, 31, 23, 59).getTime();
  stats = computeStats(data, data.demo ? endOfYear : Date.now());
  slides = buildSlides(stats);
  $('bar').replaceChildren(...slides.map(() => el('i')));
  open('story');
  go(0);
}

function sharePanel() {
  const card = el('canvas', { id: 'card' });
  card.setAttribute('role', 'img');
  card.setAttribute('aria-label', 'Your share card');
  const reveal = el('input', { type: 'checkbox' });
  const status = el('p');
  status.setAttribute('role', 'status');
  const draw = () => drawCard(card, stats, stage, { showMoney: reveal.checked });
  const image = () => new Promise(resolve => card.toBlob(resolve, 'image/png'));
  reveal.addEventListener('change', draw);
  draw();

  const download = el('button', { className: 'primary', type: 'button', textContent: 'Download image' });
  download.addEventListener('click', async () => {
    const url = URL.createObjectURL(await image());
    el('a', { href: url, download: `builtbybit-wrapped-${stats.year}.png` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'Image downloaded.';
  });
  const copy = el('button', { type: 'button', textContent: 'Copy image' });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': image() })]);
      status.textContent = 'Image copied.';
    } catch {
      status.textContent = 'Your browser blocked copying. Use Download image.';
    }
  });
  const again = el('button', { type: 'button', textContent: 'Watch again' });
  again.addEventListener('click', () => go(0));

  const panel = el('div', { className: 'share' }, el('label', {}, reveal, 'Show how much I made'), el('div', {}, download, copy, again), status);
  panel.addEventListener('click', event => event.stopPropagation());
  card.addEventListener('click', event => event.stopPropagation());
  return [panel, card];
}

function render(slide) {
  const box = $('slide');
  box.className = slide.layout;
  const heading = el('h2', { textContent: slide.title });
  if (slide.spoken) heading.setAttribute('aria-label', `${slide.spoken} ${slide.title}`);
  const parts = [heading];
  if (slide.text) parts.push(el('p', { className: 'text', textContent: slide.text }));
  if (slide.list) parts.push(el('ol', {}, ...slide.list.map(([name, value], i) => el('li', {}, el('b', { textContent: i + 1 }), el('span', { textContent: name }), el('span', { textContent: value })))));
  for (const [label, review] of slide.quotes ?? []) {
    parts.push(el('blockquote', {}, el('p', { textContent: `${label} (${whole(review.stars)}/5)` }), el('p', { textContent: `“${review.message}”` })));
  }
  if (slide.punch) parts.push(el('p', { className: 'punch wait', textContent: slide.punch }));
  if (slide.share) parts.push(...sharePanel());
  box.replaceChildren(...parts);
}

function go(to) {
  clearTimers();
  index = Math.max(0, Math.min(to, slides.length - 1));
  const slide = slides[index];
  layout = slide.layout;
  paint(slide.bg, slide.ink);
  fitStage();
  render(slide);
  if (!slide.share || !stage) stage?.show(slide.scene);
  $('stage').style.visibility = slide.share ? 'hidden' : '';
  $('tags').hidden = Boolean(slide.share);
  [...$('bar').children].forEach((segment, i) => segment.classList.toggle('on', i <= index));
  $('back').disabled = index === 0;
  $('next').hidden = $('auto').hidden = index === slides.length - 1;
  punched = !slide.punch;
  if (!punched) timers.push(setTimeout(punch, calm ? 600 : PUNCH_AFTER));
  schedule();
}

function punch() {
  if (punched) return;
  punched = true;
  const line = $('slide').querySelector('.punch');
  line.classList.remove('wait');
  line.classList.add('hit');
  sound.punch();
  const { after } = slides[index];
  if (after) stage?.show(after); else stage?.hop();
}

function schedule() {
  if (auto && index < slides.length - 1) timers.push(setTimeout(() => go(index + 1), PUNCH_AFTER + AUTO_AFTER));
}

function forward() {
  sound.wake();
  if (!punched) return punch();
  if (index < slides.length - 1) go(index + 1);
}

function back() {
  if (index > 0) go(index - 1);
}

function startDemo() {
  sound.wake();
  play({ ...demoData(Number($('year').value)), demo: true });
}

const now = new Date();
const latest = now.getMonth() < 6 ? now.getFullYear() - 1 : now.getFullYear();
for (let year = now.getFullYear(); year >= now.getFullYear() - 5; year--) {
  $('year').append(el('option', { value: year, textContent: year, selected: year === latest }));
}

$('form').addEventListener('submit', event => {
  event.preventDefault();
  sound.wake();
  load($('key').value, Number($('year').value));
});
$('cancel').addEventListener('click', () => request?.abort());
$('demo').addEventListener('click', startDemo);
$('story').addEventListener('click', event => {
  if (event.target.closest('button, a, input, label') || getSelection().toString()) return;
  if (event.clientX < innerWidth * 0.2) back(); else forward();
});
$('next').addEventListener('click', forward);
$('back').addEventListener('click', back);
$('sound').addEventListener('click', () => $('sound').setAttribute('aria-pressed', sound.toggle()));
$('auto').addEventListener('click', () => {
  auto = !auto;
  $('auto').setAttribute('aria-pressed', auto);
  if (auto && punched) return go(index + 1);
  clearTimers();
  if (!punched) timers.push(setTimeout(punch, PUNCH_AFTER));
  schedule();
});
addEventListener('keydown', event => {
  if (screen !== 'story' || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'ArrowRight') forward();
  else if (event.key === 'ArrowLeft') back();
  else if (event.key === ' ' && !event.target.closest('button, input')) { event.preventDefault(); forward(); }
  else if (event.key.toLowerCase() === 'm') $('sound').click();
});
addEventListener('resize', fitStage);

fetch('api/ready').then(response => { if (!response.ok) throw new Error(); }).catch(() => {
  $('form').hidden = true;
  $('hosted').hidden = false;
});

showStart();
if (new URLSearchParams(location.search).has('demo')) startDemo();
