const DAY = 864e5;

const sum = (list, get) => list.reduce((total, item) => total + get(item), 0);
const percent = (part, whole) => whole ? 100 * part / whole : 0;
const indexOfMax = list => list.reduce((best, value, i) => value > list[best] ? i : best, 0);
const count = (list, test) => list.filter(test).length;

function groupBy(list, get) {
  const groups = new Map();
  for (const item of list) {
    const key = get(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

const biggest = groups => [...groups.values()].sort((a, b) => b.length - a.length)[0];

const dayNumber = t => {
  const d = new Date(t);
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / DAY);
};
const dayStart = (year, index) => new Date(year, 0, 1 + index).getTime();

export const isFix = title => /\b(hot-?|bug-?)?fix(es|ed|ing)?\b|\bpatch(es|ed)?\b/i.test(title);

export function cleanMessage(text) {
  return text
    .replace(/<[^>]*>/g, ' ')
    .replace(/\[\/?[a-z*]+(=[^\]]*)?\]/gi, ' ')
    .replace(/&(amp|lt|gt|quot|#0?39|nbsp);/g, (_, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' })[name] ?? "'")
    .replace(/@[\w-]+/g, '@someone')
    .replace(/\s+/g, ' ')
    .trim();
}

function wildness({ stars, message }) {
  const letters = message.replace(/[^a-z]/gi, '');
  const caps = letters.length > 8 ? message.replace(/[^A-Z]/g, '').length / letters.length : 0;
  const shouting = (message.match(/[!?]/g) ?? []).length;
  return caps * 5 + Math.min(shouting, 6) * 0.6 + (5 - stars) * 0.8 + (/(.)\1{3,}/.test(message) ? 1.5 : 0) + (/\p{Extended_Pictographic}/u.test(message) ? 0.7 : 0);
}

function summarizeReviews(reviews) {
  if (!reviews.length) return null;
  const readable = reviews
    .map(r => ({ ...r, message: cleanMessage(r.message) }))
    .filter(r => r.message.length >= 4 && r.message.length <= 260);
  const best = readable.filter(r => r.stars >= 5).sort((a, b) => b.message.length - a.message.length)[0] ?? null;
  const wild = readable.filter(r => r !== best && wildness(r) >= 1.6).sort((a, b) => wildness(b) - wildness(a))[0] ?? null;
  return {
    count: reviews.length,
    average: sum(reviews, r => r.stars) / reviews.length,
    ignored: count(reviews, r => !r.answered),
    best,
    wild,
  };
}

function longestDrought(days, elapsed) {
  const first = days.findIndex(Boolean);
  if (first < 0) return null;
  let best = { days: 0 };
  let start = first + 1;
  for (let i = first + 1; i <= elapsed; i++) {
    if (i < elapsed && !days[i]) continue;
    if (i - start > best.days) best = { days: i - start, from: start, to: i - 1 };
    start = i + 1;
  }
  return best.days ? best : null;
}

function choosePersonality(s) {
  if (s.count < 5) return 'gem';
  const candidates = [
    ['owl', s.nightPct / 25],
    ['tag', s.discountPct / 45],
    ['trophy', s.productsSold >= 3 ? s.topShare / 65 : 0],
    ['goblin', s.updates.count >= 12 ? s.updates.fixPct / 45 : 0],
    ['cult', s.count >= 15 ? s.repeatPct / 30 : 0],
    ['landlord', s.count >= 20 && s.updates.count === 0 && !s.missing.includes('updates') ? 1.4 : 0],
    ['vending', percent(s.activeDays, s.elapsedDays) / 65],
    ['weekend', s.count >= 15 ? s.weekendPct / 45 : 0],
    ['firework', s.count >= 15 ? percent(s.bestDay.count, s.count) / 18 : 0],
  ].sort((a, b) => b[1] - a[1]);
  return candidates[0][1] >= 1 ? candidates[0][0] : 'builder';
}

export function computeStats(data, now = Date.now()) {
  const { year } = data;
  const paid = data.sales.filter(s => s.final > 0).sort((a, b) => a.t - b.t);
  const totalDays = Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY);
  const thisYear = new Date(now).getFullYear();
  const elapsedDays = thisYear > year ? totalDays : thisYear < year ? 0 : dayNumber(now) + 1;

  const currency = biggest(groupBy(paid, s => s.currency))?.[0].currency ?? data.products[0]?.currency ?? 'USD';
  const money = list => list.filter(s => s.currency === currency);
  const net = list => sum(money(list), s => s.final - s.fee);

  const months = Array.from({ length: 12 }, () => []);
  const hours = Array(24).fill(0);
  const days = Array(totalDays).fill(0);
  let weekend = 0;
  for (const item of paid) {
    const date = new Date(item.t);
    months[date.getMonth()].push(item);
    hours[date.getHours()]++;
    days[dayNumber(item.t)]++;
    if (date.getDay() % 6 === 0) weekend++;
  }
  const monthTotals = months.map(list => ({ count: list.length, net: net(list) }));
  const lastMonth = elapsedDays ? new Date(dayStart(year, elapsedDays - 1)).getMonth() : 0;
  const reached = monthTotals.slice(0, lastMonth + 1);

  const bestDayIndex = indexOfMax(days);
  const bestDaySales = paid.filter(s => dayNumber(s.t) === bestDayIndex);

  const products = [...groupBy(paid, s => s.product).values()]
    .map(list => ({ title: list[0].title, count: list.length, net: net(list) }))
    .sort((a, b) => b.count - a.count || b.net - a.net);

  const soldIds = new Set(paid.map(s => s.product));
  const endOfYear = new Date(year + 1, 0, 1).getTime();
  const flops = data.products
    .filter(p => p.price > 0 && !soldIds.has(p.product) && p.published < endOfYear)
    .sort((a, b) => b.price - a.price);

  const byBuyer = groupBy(paid, s => s.buyer);
  const fan = biggest(byBuyer);
  const discounted = money(paid).filter(s => s.final < s.list - 0.005);
  const gross = sum(money(paid), s => s.final);
  const fees = sum(money(paid), s => s.fee);
  const drought = longestDrought(days, elapsedDays);
  const updated = biggest(groupBy(data.updates, u => u.title));
  const fixes = count(data.updates, u => isFix(u.name));

  const stats = {
    year,
    name: data.member.name,
    missing: data.missing,
    count: paid.length,
    freeCount: data.sales.length - paid.length,
    currency,
    otherCurrencies: [...new Set(paid.map(s => s.currency))].filter(c => c !== currency),
    gross,
    fees,
    feePct: percent(fees, gross),
    net: gross - fees,
    perDay: elapsedDays ? (gross - fees) / elapsedDays : 0,
    months: monthTotals,
    bestMonth: indexOfMax(monthTotals.map(m => m.count)),
    worstMonth: reached.reduce((worst, m, i) => m.count < reached[worst].count ? i : worst, 0),
    days,
    totalDays,
    elapsedDays,
    activeDays: count(days, Boolean),
    bestDay: paid.length ? { index: bestDayIndex, t: dayStart(year, bestDayIndex), count: bestDaySales.length, net: net(bestDaySales) } : null,
    hours,
    peakHour: indexOfMax(hours),
    nightPct: percent(sum(hours.slice(0, 5), n => n), paid.length),
    weekendPct: percent(weekend, paid.length),
    drought: drought && { days: drought.days, from: dayStart(year, drought.from), to: dayStart(year, drought.to) },
    top: products.slice(0, 5),
    productsSold: products.length,
    topShare: percent(products[0]?.count ?? 0, paid.length),
    flops,
    buyers: byBuyer.size,
    superfan: fan?.length > 1 ? { count: fan.length, net: net(fan), products: new Set(fan.map(s => s.product)).size } : null,
    repeatPct: percent(count([...byBuyer.values()], list => list.length > 1), byBuyer.size),
    discountPct: percent(discounted.length, money(paid).length),
    discountGiven: sum(discounted, s => s.list - s.final),
    reviews: summarizeReviews(data.reviews),
    updates: {
      count: data.updates.length,
      fixes,
      fixPct: percent(fixes, data.updates.length),
      top: updated ? { title: updated[0].title, count: updated.length } : null,
    },
  };
  return { ...stats, personality: choosePersonality(stats) };
}
