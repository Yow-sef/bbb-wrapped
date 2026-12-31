import { seeded } from './random.js';

const PRODUCTS = [
  ['UltraCrates Reloaded', 14.99, 46], ['Medieval Lobby (4K x 4K)', 24.99, 19], ['AntiLag That Works', 9.99, 14],
  ['Fantasy Cow Pack', 7.5, 9], ['Tycoon Core v3', 29.99, 6], ['Discord Ticket Bot', 11.99, 4],
  ['Animated Hat Bundle', 12.0, 0], ['Realistic Plumbing', 34.99, 0], ['Another Skyblock Setup', 49.99, 0],
];

const REVIEWS = [
  [5, 'Clean config, great docs, and support answered at 4 in the morning. I am worried about them but the plugin is perfect.'],
  [5, 'Good'], [5, 'My players stopped complaining for almost a full day.'], [4, 'Works. The cow looks at me weird.'],
  [1, 'DOES NOT WORK!!! ok I forgot to put it in the plugins folder!!'], [5, 'Bought it twice by accident, still happy.'],
  [3, 'Lobby is so big I lost my little brother in it'], [5, 'Best crates on the site.'],
];

const UPDATES = [
  'Hotfix', 'Hotfix for the hotfix', 'Fixed crates giving infinite diamonds', '1.21 support', 'New animations', 'Bug fixes',
  'Fixed typo', 'Performance update', 'Fixed the performance update', 'Summer crates', 'Fix startup error', 'Config rewrite, sorry',
  'Patch 3', 'Fixed cows', 'Halloween keys', 'Fixes', 'Translations', 'Actually fixed cows',
];

export function demoData(year) {
  const random = seeded(`demo${year}`);
  const pick = list => list[Math.floor(random() * list.length)];
  const weights = PRODUCTS.flatMap(([, , weight], i) => Array(weight).fill(i));
  const monthWeights = [6, 5, 7, 6, 8, 13, 20, 15, 7, 9, 12, 16].flatMap((n, month) => Array(n).fill(month));
  const hourWeights = [9, 9, 8, 10, 5, 2, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 7, 7, 6, 6, 7, 7, 8, 9].flatMap((n, hour) => Array(n).fill(hour));

  const sale = (t, index, buyer) => {
    const [title, list] = PRODUCTS[index];
    const final = random() < 0.28 ? Math.round(list * 75) / 100 : list;
    return { t, product: `resource:${index}`, title, list, final, fee: Math.round(final * 6) / 100, currency: 'USD', buyer };
  };
  const moment = month => new Date(year, month, 1 + Math.floor(random() * 28), pick(hourWeights), Math.floor(random() * 60)).getTime();

  const sales = Array.from({ length: 1130 }, () => sale(moment(pick(monthWeights)), pick(weights), random() < 0.02 ? 'fan' : Math.floor(random() * 4200)));
  for (let i = 0; i < 41; i++) sales.push(sale(new Date(year, 6, 18, 9 + Math.floor(random() * 14), i).getTime(), 0, `rush${i}`));
  const quiet = [new Date(year, 1, 9).getTime(), new Date(year, 1, 21).getTime()];

  return {
    year,
    member: { name: 'BlockBarry' },
    sales: sales.filter(s => s.t < quiet[0] || s.t > quiet[1]),
    products: PRODUCTS.map(([title, price], i) => ({ product: `resource:${i}`, title, price, currency: 'USD', published: new Date(year - 1, i, 1).getTime() })),
    reviews: Array.from({ length: 64 }, (_, i) => {
      const [stars, message] = REVIEWS[i % REVIEWS.length];
      return { t: moment(i % 12), stars, message, title: PRODUCTS[i % 6][0], answered: i % 3 === 0 };
    }),
    updates: UPDATES.map((name, i) => ({ t: moment(i % 12), name, title: PRODUCTS[i % 5 === 4 ? 2 : 0][0] })),
    missing: [],
  };
}
