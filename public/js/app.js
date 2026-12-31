import { computeStats } from './stats.js';
import { buildSlides } from './slides.js';
import { createStage } from './stage.js';
import { createSound } from './sound.js';
import { demoData } from './demo.js';
import { drawCard } from './card.js';
import { castle } from './worlds.js';
import { MOODS } from './moods.js';
import { whole } from './format.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = createSound();
const stage = createStage($('stage'), $('tags'), { calm });

const SPEAK_AFTER = 2100;
const READING_TIME = 2800;
const STEPS = { products: 'Products', sales: 'Sales', reviews: 'Reviews', updates: 'Updates', addons: 'Addons', bundles: 'Bundles' };
const JOKES = [
  'Their API is walking, not running. Stretch your legs.',
  'I am counting your sales by hand.',
  'You could have shipped an update by now.',
  'Somewhere a server just sighed.',
  'This is still faster than a support ticket.',
  'Good time to answer that one-star review.',
  'If you sold less, this would be quicker.',
  'Loading. Like your lobby, but on purpose.',
  'Still going. Blame your success.',
];

let screen = 'start';
let slides = [];
let stats = null;
let index = 0;
let spoken = true;
let speech = null;
let auto = false;
let timers = [];
let request = null;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function boxOf(id) {
  const { x, y, width: w, height: h } = $(id).getBoundingClientRect();
  return w ? { x, y, w, h } : null;
}

function fitStage() {
  stage?.resize(innerWidth, innerHeight, boxOf('frame') ?? { x: 0, y: 0, w: innerWidth, h: innerHeight }, boxOf('bit'));
}

function show(world, options) {
  document.body.style.background = `linear-gradient(${MOODS[world.mood].sky.join(', ')})`;
  stage?.show(world, options);
}

function open(name) {
  screen = name;
  document.body.dataset.screen = name;
  document.body.classList.remove('has-quotes', 'sharing');
  for (const id of ['start', 'loading', 'story']) $(id).hidden = id !== name;
  fitStage();
}

// Bit types his line out loud. The full text goes to screen readers in one piece.
function say(text, face = 'smug', whenDone = () => {}) {
  hush();
  stage?.face(face);
  const line = $('talk').firstElementChild;
  const shown = el('span');
  const rest = el('span', { className: 'rest', textContent: text });
  line.replaceChildren(shown, rest);
  $('talk').hidden = false;
  $('said').textContent = text;
  let at = 0;
  const finish = () => {
    clearTimeout(speech?.timer);
    speech = null;
    shown.textContent = text;
    rest.textContent = '';
    stage?.talk(false);
    whenDone();
  };
  const type = () => {
    at++;
    shown.textContent = text.slice(0, at);
    rest.textContent = text.slice(at);
    const letter = text[at - 1];
    const speaking = /[\p{L}\p{N}]/u.test(letter);
    if (at % 3 === 1 && speaking) sound.blip((letter.codePointAt(0) % 7) / 7);
    stage?.talk(speaking && at % 6 < 4);
    if (at >= text.length) return finish();
    speech.timer = setTimeout(type, /[.!?]/.test(letter) && text[at] === ' ' ? 320 : letter === ',' ? 160 : 30);
  };
  speech = { finish, timer: 0 };
  if (calm) finish(); else type();
}

function hush() {
  clearTimeout(speech?.timer);
  speech = null;
  stage?.talk(false);
  $('talk').hidden = true;
  $('said').textContent = '';
}

function showStart(problem = '') {
  clearTimers();
  open('start');
  $('problem').textContent = problem;
  show(castle());
  if (problem) say('Well, that went badly.', 'angry');
  else say('Hi, I\'m Bit. Give me the key and I\'ll judge your whole year.', 'happy');
}

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

async function load(key, year) {
  open('loading');
  show(castle(), { manual: true });
  stage?.progress(0.08);
  const progress = {};
  let built = 0;
  let joke = Math.floor(Math.random() * JOKES.length);
  let calmUntil = 0;
  const startedAt = Date.now();
  $('steps').replaceChildren();
  $('loading-title').textContent = 'Asking BuiltByBit nicely';

  const joking = setInterval(() => {
    if (Date.now() > calmUntil) say(JOKES[joke++ % JOKES.length], ['smug', 'angry', 'sad'][joke % 3]);
  }, 6500);
  say(JOKES[joke++ % JOKES.length]);

  const update = message => {
    if (message.step === 'waiting') {
      if (message.ms < 1500) return;
      calmUntil = Date.now() + message.ms;
      say(`BuiltByBit told me to slow down. Back in ${Math.ceil(message.ms / 1000)} seconds.`, 'angry');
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
    if (share > built) { built = share; stage?.progress(Math.max(0.08, built / 100)); }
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
    clearInterval(joking);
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
  const copy = el('button', { type: 'button', className: 'secondary', textContent: 'Copy image' });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': image() })]);
      status.textContent = 'Image copied.';
    } catch {
      status.textContent = 'Your browser blocked copying. Use Download image.';
    }
  });
  const again = el('button', { type: 'button', className: 'link', textContent: 'Watch again' });
  again.addEventListener('click', () => go(0));

  const panel = el('div', { className: 'panel' }, el('label', {}, reveal, 'Show how much I made'), el('div', {}, download, copy, again), status);
  panel.addEventListener('click', event => event.stopPropagation());
  card.addEventListener('click', event => event.stopPropagation());
  return [panel, card];
}

function render(slide) {
  const box = $('slide');
  box.className = slide.share ? 'share' : '';
  document.body.classList.toggle('has-quotes', Boolean(slide.quotes?.length));
  document.body.classList.toggle('sharing', Boolean(slide.share));
  const heading = el('h2', { className: slide.huge ? 'huge' : slide.title.length > 34 ? 'long' : '' });
  heading.setAttribute('aria-label', slide.title);
  slide.title.split(' ').forEach((text, i) => {
    const word = el('span', { className: 'word', textContent: text });
    word.style.animationDelay = `${0.15 + i * 0.07}s`;
    heading.append(word, ' ');
  });
  const parts = [heading];
  if (slide.text) parts.push(el('p', { className: 'text', textContent: slide.text }));
  if (slide.list) parts.push(el('ol', { className: 'hidden' }, ...slide.list.map(line => el('li', { textContent: line }))));
  if (slide.quotes?.length) {
    parts.push(el('div', { className: 'quotes' }, ...slide.quotes.map(([label, review]) =>
      el('blockquote', {}, el('p', { textContent: `${label} (${whole(review.stars)}/5)` }), el('p', { textContent: `“${review.message}”` })))));
  }
  if (slide.share) parts.push(...sharePanel());
  box.replaceChildren(...parts);
}

function go(to) {
  clearTimers();
  hush();
  index = Math.max(0, Math.min(to, slides.length - 1));
  const slide = slides[index];
  render(slide);
  fitStage();
  show(slide.built ??= slide.world());
  sound.build();
  stage?.face('smug');
  [...$('bar').children].forEach((segment, i) => segment.classList.toggle('on', i <= index));
  $('back').disabled = index === 0;
  $('next').hidden = $('auto').hidden = index === slides.length - 1;
  spoken = false;
  timers.push(setTimeout(speak, calm ? 500 : SPEAK_AFTER));
  timers.push(setTimeout(() => {
    const next = slides[index + 1];
    if (next && stage) stage.prepare(next.built ??= next.world());
  }, 1900));
}

function speak() {
  if (spoken) return;
  spoken = true;
  const slide = slides[index];
  sound.punch();
  stage?.wave();
  if (slide.after) stage?.show(slide.after(), { still: true });
  say(slide.punch, slide.face, schedule);
}

function schedule() {
  if (auto && screen === 'story' && index < slides.length - 1) timers.push(setTimeout(() => go(index + 1), READING_TIME));
}

function forward() {
  sound.wake();
  if (!spoken) return speak();
  if (speech) return speech.finish();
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
  if (auto && spoken && !speech) go(index + 1);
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
