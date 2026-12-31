import { COLORS as C } from './colors.js';
import * as scenes from './scenes.js';
import { seeded } from './random.js';
import { MONTHS, SHORT_MONTHS, clip, day, hourName, money, plural, whole } from './format.js';

export const PERSONALITIES = {
  owl: {
    name: 'The 3 AM Merchant', bg: C.lilac,
    line: s => `${whole(s.nightPct)}% of your sales landed between midnight and 5 am.`,
    punch: 'Sleep is a feature request you closed as "won\'t fix".',
  },
  tag: {
    name: 'The Discount Demon', bg: C.gold,
    line: s => `${whole(s.discountPct)}% of your sales were on sale.`,
    punch: 'Your full price is a rumor. Nobody has ever seen it.',
  },
  trophy: {
    name: 'The One-Hit Wonder', bg: C.sky,
    line: s => `${whole(s.topShare)}% of your sales came from ${clip(s.top[0].title, 40)}.`,
    punch: 'Every concert, they only want to hear that one song.',
  },
  goblin: {
    name: 'The Hotfix Goblin', bg: C.sand,
    line: s => `${plural(s.updates.fixes, 'update')} out of ${whole(s.updates.count)} fixed something.`,
    punch: 'You don\'t have customers. You have unpaid testers who paid.',
  },
  cult: {
    name: 'The Cult Leader', bg: C.pink,
    line: s => `${whole(s.repeatPct)}% of your buyers came back for more.`,
    punch: 'They\'d buy an empty zip file if you posted a trailer for it.',
  },
  landlord: {
    name: 'The Landlord', bg: C.sky,
    line: s => `${plural(s.count, 'sale')}. Zero updates.`,
    punch: 'You collect the rent. The leaking pipe is "on the roadmap".',
  },
  vending: {
    name: 'The Vending Machine', bg: C.sky,
    line: s => `You made a sale on ${plural(s.activeDays, 'different day')} this year.`,
    punch: 'No personality. No small talk. Just money going in.',
  },
  weekend: {
    name: 'The Weekend Warrior', bg: C.sky,
    line: s => `${whole(s.weekendPct)}% of your sales happened on a Saturday or Sunday.`,
    punch: 'From Monday to Friday you are legally just a person with a folder.',
  },
  firework: {
    name: 'The Firework', bg: C.lapis,
    line: s => `${plural(s.bestDay.count, 'sale')} on ${day(s.bestDay.t)}, out of ${whole(s.count)} all year.`,
    punch: 'One huge bang, then everyone went home.',
  },
  gem: {
    name: 'The Hidden Gem', bg: C.pink,
    line: s => s.count ? `${plural(s.count, 'sale')} all year. Exclusive.` : 'No sales yet. Very exclusive.',
    punch: 'Emphasis on hidden.',
  },
  builder: {
    name: 'The Honest Builder', bg: C.gold,
    line: () => 'No strange patterns. No 3 am spikes. No crimes.',
    punch: 'We looked really hard for something to roast. This is worse, somehow.',
  },
};

export function buildSlides(s) {
  const random = seeded(`${s.name}${s.year}${s.count}`);
  const pick = lines => lines[Math.floor(random() * lines.length)];
  const cash = value => money(value, s.currency);
  const slides = [];
  const add = slide => slides.push(slide);
  const top = s.top[0];

  add({
    id: 'intro', bg: C.lapis, ink: C.snow, layout: 'over',
    scene: scenes.number(String(s.year), [C.gold, C.pink, C.snow, C.redstone]),
    title: `${s.name}, this was your year`,
    text: 'Everything you sold, shipped and got yelled at for on BuiltByBit.',
    punch: pick(['We read all of it. Sit down.', 'Some of it was even good.', 'You may want to close the door.']),
  });

  if (!s.count) {
    add({
      id: 'quiet', bg: C.sand, ink: C.ink, layout: 'side',
      scene: scenes.sprite('cactus', { depth: 3 }),
      title: 'You sold nothing',
      text: s.freeCount ? `But ${plural(s.freeCount, 'person', 'people')} took your free stuff, which is a lovely way to stay poor.` : 'Zero sales. Not a rounding error, we checked twice.',
      punch: 'Your servers are quiet, your inbox is clean and your taxes take four seconds.',
    });
  } else {
    add({
      id: 'sales', bg: C.gold, ink: C.ink, layout: 'over', spoken: whole(s.count),
      scene: scenes.number(whole(s.count), [C.lapis, C.redstone]),
      title: s.count === 1 ? 'sale, the whole year' : 'sales',
      text: s.buyers === 1 ? 'All from one person.' : `From ${whole(s.buyers)} different people, who all looked at your trailer and thought "yes".`,
      punch: s.count < 10 ? 'You could thank each of them by hand. You should.'
        : s.count < 100 ? pick(['That fills a school bus. A quiet one.', 'Too many to be your friends. Not enough to quit your job.'])
          : s.count < 1000 ? pick(['That\'s a lot of people who can now open a ticket.', 'Hundreds of strangers have your code. None of them read the docs.'])
            : pick(['Somewhere, a thousand config files are being edited wrong.', 'That\'s a small town. A small town that never reads the docs.']),
    });

    add({
      id: 'money', bg: C.grass, ink: C.ink, layout: 'over', spoken: cash(s.net),
      scene: scenes.number(cash(s.net), [C.snow]),
      title: 'is what you kept',
      text: `After BuiltByBit's cut. Payment fees, tax and energy drinks come out of this.${s.otherCurrencies.length ? ` Sales in ${s.otherCurrencies.join(', ')} aren't in this number.` : ''}`,
      punch: s.perDay < 1 ? `That's ${cash(s.perDay)} a day. Couch cushions pay better.`
        : s.perDay < 30 ? `That's ${cash(s.perDay)} a day. A lemonade stand has entered the chat.`
          : s.perDay < 150 ? `That's ${cash(s.perDay)} a day. You can stop calling it a hobby now.`
            : `That's ${cash(s.perDay)} a day. Your family still thinks you play games.`,
    });

    const best = s.months[s.bestMonth];
    const worst = s.months[s.worstMonth];
    add({
      id: 'months', bg: C.sky, ink: C.ink, layout: 'side',
      scene: scenes.months(s.months.map(m => m.count), SHORT_MONTHS, s.bestMonth, { highlight: C.redstone, normal: C.lapis, base: C.snow }),
      title: `${MONTHS[s.bestMonth]} carried you`,
      text: `${plural(best.count, 'sale')} and ${cash(best.net)} in one month.`,
      punch: s.worstMonth === s.bestMonth ? 'It was also your worst month. It was your only month.'
        : worst.count === 0 ? `${MONTHS[s.worstMonth]} sold nothing. We held a minute of silence.`
          : `You made ${cash(worst.net)} in ${MONTHS[s.worstMonth]}. ${pick(['Inspirational.', 'Frame it.', 'Don\'t spend it all at once.'])}`,
    });

    if (s.bestDay.count > 1) {
      const empty = s.elapsedDays - s.activeDays;
      add({
        id: 'day', bg: C.grape, ink: C.snow, layout: 'side',
        scene: scenes.skyline(s.days, s.year, s.bestDay.index, { highlight: C.gold, normal: C.pink, empty: '#6a45cc' }, SHORT_MONTHS),
        title: `${day(s.bestDay.t)} was your day`,
        text: `Every tower is a day. The gold one is ${plural(s.bestDay.count, 'sale')} and ${cash(s.bestDay.net)} in 24 hours.`,
        punch: empty > 200 ? `The other ${whole(empty)} days with no sales would like a word.`
          : `You refreshed the dashboard ${whole(s.bestDay.count * 7 + 3)} times. Don't lie.`,
      });
    }

    add({
      id: 'top', bg: C.pink, ink: C.ink, layout: 'side',
      scene: scenes.podium(s.top.map(p => p.count), [C.redstone, C.lapis, C.gold, C.grass, C.snow]),
      title: `${clip(top.title, 46)} pays the bills`,
      list: s.top.map(p => [clip(p.title, 34), whole(p.count)]),
      punch: s.productsSold === 1 ? 'It\'s your only product that sold. No pressure.'
        : s.topShare >= 50 ? `${whole(s.topShare)}% of all sales. The rest are emotional support products.`
          : 'Actually a healthy spread. Weird flex, but fine.',
    });

    if (s.flops.length) {
      const [flop, ...others] = s.flops;
      add({
        id: 'flop', bg: C.slate, ink: C.snow, layout: 'side',
        scene: scenes.sprite('tomb', { depth: 3 }),
        title: `Rest in peace, ${clip(flop.title, 40)}`,
        text: `Asking price: ${money(flop.price, flop.currency)}. Sales in ${s.year}: zero.`,
        punch: others.length ? `It is survived by ${plural(others.length, 'other product')} nobody bought.`
          : 'It leaves behind one trailer and eleven paragraphs of description.',
      });
    }

    if (s.superfan) {
      add({
        id: 'fan', bg: C.lilac, ink: C.ink, layout: 'side',
        scene: scenes.sprite('heart', { depth: 3, float: true }),
        title: `One person bought from you ${whole(s.superfan.count)} times`,
        text: `${cash(s.superfan.net)} from one wallet. No names here, but they know, and so does their bank.`,
        punch: s.superfan.count >= 6 ? 'That\'s not a customer. That\'s a hostage.'
          : pick(['Check on them. Gently.', 'Marry them or give them a coupon.']),
      });
    } else if (s.buyers >= 10) {
      add({
        id: 'fan', bg: C.lilac, ink: C.ink, layout: 'side',
        scene: scenes.sprite('heart', { depth: 3, float: true }),
        title: 'Nobody bought from you twice',
        text: `${whole(s.buyers)} buyers. ${whole(s.buyers)} first dates.`,
        punch: 'Zero second ones.',
      });
    }

    const lost = Math.min(100, Math.round(s.feePct));
    if (lost >= 1) {
      const coffees = Math.floor(s.fees / 5);
      add({
        id: 'fees', bg: C.snow, ink: C.ink, layout: 'side',
        scene: scenes.wall(lost, { keep: C.grass, take: C.redstone }),
        after: scenes.wall(lost, { split: true, keep: C.grass, take: C.redstone }),
        title: 'Say you earned 100 blocks',
        text: `BuiltByBit took ${whole(lost)} of them. In real money that's ${cash(s.fees)} in platform and ad fees.`,
        punch: coffees >= 2 ? `That's ${whole(coffees)} coffees at ${money(5, s.currency)} each. You weren't invited.` : 'Not even one coffee. They must be starving over there.',
      });
    }

    const h = s.peakHour;
    add({
      id: 'clock', bg: '#1f1457', ink: C.snow, layout: 'side',
      scene: scenes.clock(s.hours, h, { highlight: C.gold, normal: C.lilac }),
      title: `Your money wakes up at ${hourName(h)}`,
      text: `That's your busiest hour. ${whole(s.nightPct)}% of your sales came between midnight and 5 am.`,
      punch: h < 5 ? 'Your customers are not okay. Neither are you, you saw the notification.'
        : h < 9 ? 'Who buys plugins before breakfast? Your people, apparently.'
          : h < 16 ? 'Prime time for people who told their teacher it\'s "for a project".'
            : h < 21 ? 'Right after dinner, right before regret.'
              : 'Nothing good is bought after 9 pm. Thank you for your service.',
    });

    if (s.drought?.days >= 3) {
      const same = s.drought.days === s.elapsedDays;
      add({
        id: 'drought', bg: C.sand, ink: C.ink, layout: 'over', spoken: whole(s.drought.days),
        scene: scenes.desert(s.drought.days),
        title: 'days without a single sale',
        text: same ? 'So, all of them.' : `From ${day(s.drought.from)} to ${day(s.drought.to)}.`,
        punch: pick(['You blamed the algorithm. It was the thumbnail.', 'You checked if the site was down. It was not.', 'You bought your own product in your head at least twice.']),
      });
    }
  }

  if (s.reviews) {
    const { average, count, ignored, best: kind, wild } = s.reviews;
    add({
      id: 'reviews', bg: C.lapis, ink: C.snow, layout: 'side',
      scene: scenes.sprite('star', { depth: 3, float: true }),
      title: `${average.toFixed(1)} stars from ${plural(count, 'review')}`,
      quotes: [kind && ['The one you screenshotted', kind], wild && ['The one you still think about', wild]].filter(Boolean),
      punch: ignored > count / 2 ? `You left ${whole(ignored)} of them on read.`
        : average >= 4.8 ? 'Suspiciously good. How many cousins do you have?'
          : average >= 4 ? 'Good, not perfect. Like your code.' : 'The people have spoken. Loudly.',
    });
  } else if (s.count >= 20 && !s.missing.includes('reviews')) {
    add({
      id: 'reviews', bg: C.lapis, ink: C.snow, layout: 'side',
      scene: scenes.sprite('star', { depth: 3, float: true }),
      title: 'Zero reviews',
      text: `${plural(s.count, 'sale')} and nobody said a word.`,
      punch: 'Either it\'s perfect or nobody has managed to install it.',
    });
  }

  if (!s.missing.includes('updates')) {
    const { count, fixes, top: busiest } = s.updates;
    add({
      id: 'updates', bg: C.orange, ink: C.ink, layout: 'side',
      scene: scenes.sprite('rocket', { depth: 3, float: true }),
      title: count ? `You shipped ${plural(count, 'update')}` : 'You shipped nothing',
      text: count ? `${clip(busiest.title, 46)} got ${whole(busiest.count)} of them.` : 'Zero updates. The rocket is decorative.',
      punch: !count ? '"Works on my machine" is a business model now.'
        : fixes ? `${whole(fixes)} of them had a fix in the title. Who keeps breaking it?`
          : 'Not one mentions a fix. Either flawless or in denial.',
    });
  }

  const self = PERSONALITIES[s.personality];
  add({
    id: 'personality', bg: self.bg, ink: self.bg === C.lapis ? C.snow : C.ink, layout: 'side',
    scene: scenes.sprite(s.personality, { depth: 3 }),
    title: `You are ${self.name.replace('The', 'the')}`,
    text: self.line(s),
    punch: self.punch,
  });

  add({ id: 'share', bg: self.bg, ink: self.bg === C.lapis ? C.snow : C.ink, layout: 'side', scene: scenes.sprite(s.personality, { depth: 3 }), share: true, title: 'Show it to people who don\'t care' });
  return slides;
}
