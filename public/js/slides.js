import { Vox } from './vox.js';
import * as worlds from './worlds.js';
import { seeded } from './random.js';
import { MONTHS, SHORT_MONTHS, clip, day, hourName, money, plural, whole } from './format.js';

export const PERSONALITIES = {
  owl: {
    name: 'The 3 AM Merchant', mood: 'night',
    line: s => `${whole(s.nightPct)}% of your sales landed between midnight and 5 am.`,
    punch: 'Sleep is a feature request you closed as "won\'t fix".',
  },
  tag: {
    name: 'The Discount Demon', mood: 'sunset',
    line: s => `${whole(s.discountPct)}% of your sales were on sale.`,
    punch: 'Your full price is a rumor. Nobody has ever seen it.',
  },
  trophy: {
    name: 'The One-Hit Wonder', mood: 'show',
    line: s => `${whole(s.topShare)}% of your sales came from ${clip(s.top[0].title, 40)}.`,
    punch: 'Every concert, they only want to hear that one song.',
  },
  goblin: {
    name: 'The Hotfix Goblin', mood: 'greed',
    line: s => `${plural(s.updates.fixes, 'update')} out of ${whole(s.updates.count)} fixed something.`,
    punch: 'You don\'t have customers. You have unpaid testers who paid.',
  },
  cult: {
    name: 'The Cult Leader', mood: 'dusk',
    line: s => `${whole(s.repeatPct)}% of your buyers came back for more.`,
    punch: 'They\'d buy an empty zip file if you posted a trailer for it.',
  },
  landlord: {
    name: 'The Landlord', mood: 'city',
    line: s => `${plural(s.count, 'sale')}. Zero updates.`,
    punch: 'You collect the rent. The leaking pipe is "on the roadmap".',
  },
  vending: {
    name: 'The Vending Machine', mood: 'launch',
    line: s => `You made a sale on ${plural(s.activeDays, 'different day')} this year.`,
    punch: 'No personality. No small talk. Just money going in.',
  },
  weekend: {
    name: 'The Weekend Warrior', mood: 'noon',
    line: s => `${whole(s.weekendPct)}% of your sales happened on a Saturday or Sunday.`,
    punch: 'From Monday to Friday you are legally just a person with a folder.',
  },
  firework: {
    name: 'The Firework', mood: 'night',
    line: s => `${plural(s.bestDay.count, 'sale')} on ${day(s.bestDay.t)}, out of ${whole(s.count)} all year.`,
    punch: 'One huge bang, then everyone went home.',
  },
  gem: {
    name: 'The Hidden Gem', mood: 'love',
    line: s => s.count ? `${plural(s.count, 'sale')} all year. Exclusive.` : 'No sales yet. Very exclusive.',
    punch: 'Emphasis on hidden.',
  },
  builder: {
    name: 'The Honest Builder', mood: 'dawn',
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
    id: 'intro', face: 'smug', world: () => worlds.year(String(s.year)),
    title: `${s.name}, this was your year`,
    text: 'Everything you sold, shipped and got yelled at for on BuiltByBit.',
    punch: pick(['I\'m Bit, your accountant. I read all of it. Sit down.', 'I\'m Bit, your accountant. Some of this was even good.', 'I\'m Bit, your accountant. You may want to close the door.']),
  });

  if (!s.count) {
    add({
      id: 'quiet', face: 'sad', world: () => worlds.desert('0'),
      title: 'You sold nothing',
      text: s.freeCount ? `But ${plural(s.freeCount, 'person', 'people')} took your free stuff.` : 'Zero sales. Not a rounding error, I checked twice.',
      punch: s.freeCount ? 'Giving it away is a lovely way to stay poor.' : 'On the bright side, your taxes take four seconds.',
    });
  } else {
    add({
      id: 'sales', face: 'shock', world: () => worlds.market(whole(s.count), s.buyers),
      title: 'People actually paid you',
      text: s.buyers === 1 ? `${plural(s.count, 'sale')}, all to one person.` : `${plural(s.count, 'sale')} to ${whole(s.buyers)} different people.`,
      punch: s.count < 10 ? 'You could thank each of them by hand. You should.'
        : s.count < 100 ? pick(['That fills a school bus. A quiet one.', 'Too many to be your friends. Not enough to quit your job.'])
          : s.count < 1000 ? pick(['That\'s a lot of people who can now open a ticket.', 'Hundreds of strangers have your code. None of them read the docs.'])
            : pick(['Somewhere, a thousand config files are being edited wrong.', 'That\'s a small town. A small town that never reads the docs.']),
    });

    add({
      id: 'money', face: 'happy', world: () => worlds.vault(cash(s.net)),
      title: 'You kept this much',
      text: `${cash(s.net)} after BuiltByBit's cut. Payment fees and tax still come out of it.${s.otherCurrencies.length ? ` Sales in ${s.otherCurrencies.join(', ')} aren't counted here.` : ''}`,
      punch: s.perDay < 1 ? `That's ${cash(s.perDay)} a day. Couch cushions pay better.`
        : s.perDay < 30 ? `That's ${cash(s.perDay)} a day. A lemonade stand has entered the chat.`
          : s.perDay < 150 ? `That's ${cash(s.perDay)} a day. You can stop calling it a hobby now.`
            : `That's ${cash(s.perDay)} a day. Your family still thinks you play games.`,
    });

    const best = s.months[s.bestMonth];
    const worst = s.months[s.worstMonth];
    add({
      id: 'months', face: 'smug', world: () => worlds.city(s.months.map(m => m.count), SHORT_MONTHS, s.bestMonth),
      title: `${MONTHS[s.bestMonth]} carried you`,
      text: `${plural(best.count, 'sale')} and ${cash(best.net)} in one month.`,
      punch: s.worstMonth === s.bestMonth ? 'It was also your worst month. It was your only month.'
        : worst.count === 0 ? `${MONTHS[s.worstMonth]} sold nothing. We held a minute of silence.`
          : `You made ${cash(worst.net)} in ${MONTHS[s.worstMonth]}. ${pick(['Inspirational.', 'Frame it.', 'Don\'t spend it all at once.'])}`,
    });

    if (s.bestDay.count > 1) {
      const empty = s.elapsedDays - s.activeDays;
      add({
        id: 'day', face: 'shock', world: () => worlds.farm(s.days, s.year, s.bestDay.index, SHORT_MONTHS),
        title: `Then came ${day(s.bestDay.t)}`,
        text: `One plant per day. The golden one is ${plural(s.bestDay.count, 'sale')} and ${cash(s.bestDay.net)} in 24 hours.`,
        punch: empty > 200 ? `The other ${whole(empty)} days with no sales would like a word.`
          : `You refreshed the dashboard ${whole(s.bestDay.count * 7 + 3)} times. Don't lie.`,
      });
    }

    add({
      id: 'top', face: 'smug', world: () => worlds.arena(s.top.map(p => p.count), s.top.map(p => `${clip(p.title, 26)}\n${whole(p.count)}`)),
      title: `${clip(top.title, 40)} pays the bills`,
      list: s.top.map(p => `${p.title}: ${plural(p.count, 'sale')}`),
      punch: s.productsSold === 1 ? 'It\'s your only product that sold. No pressure.'
        : s.topShare >= 50 ? `${whole(s.topShare)}% of all sales. The rest are emotional support products.`
          : 'Actually a healthy spread. Weird flex, but fine.',
    });

    if (s.flops.length) {
      const [flop, ...others] = s.flops;
      add({
        id: 'flop', face: 'sad', world: () => worlds.graveyard(s.flops.length),
        title: `Rest in peace, ${clip(flop.title, 34)}`,
        text: `Asking price: ${money(flop.price, flop.currency)}. Sales in ${s.year}: zero.`,
        punch: others.length ? `It is survived by ${plural(others.length, 'other product')} nobody bought.`
          : 'It leaves behind one trailer and eleven paragraphs of description.',
      });
    }

    if (s.superfan) {
      add({
        id: 'fan', face: 'shock', world: () => worlds.shrine(s.superfan.count),
        title: `Someone bought from you ${whole(s.superfan.count)} times`,
        text: `${cash(s.superfan.net)} from one wallet. No names, but they know, and so does their bank.`,
        punch: s.superfan.count >= 6 ? 'That\'s not a customer. That\'s a hostage.'
          : pick(['Check on them. Gently.', 'Marry them or give them a coupon.']),
      });
    } else if (s.buyers >= 10) {
      add({
        id: 'fan', face: 'sad', world: () => worlds.shrine(0),
        title: 'Nobody bought from you twice',
        text: `${whole(s.buyers)} buyers. ${whole(s.buyers)} first dates.`,
        punch: 'Zero second ones.',
      });
    }

    const lost = Math.min(100, Math.round(s.feePct));
    if (lost >= 1) {
      const coffees = Math.floor(s.fees / 5);
      add({
        id: 'fees', face: 'angry', world: () => worlds.mimic(lost),
        title: `BuiltByBit ate ${whole(lost)} of every 100 blocks`,
        text: `In real money that's ${cash(s.fees)} in platform and ad fees.`,
        punch: coffees >= 2 ? `That's ${whole(coffees)} coffees at ${money(5, s.currency)} each. You weren't invited.` : 'Not even one coffee. It must be starving in there.',
      });
    }

    const h = s.peakHour;
    add({
      id: 'clock', face: h < 6 ? 'shock' : 'smug', world: () => worlds.henge(s.hours, h),
      title: `Your money wakes up at ${hourName(h)}`,
      text: `That's your busiest hour. ${whole(s.nightPct)}% of your sales came between midnight and 5 am.`,
      punch: h < 5 ? 'Your customers are not okay. Neither are you, you saw the notification.'
        : h < 9 ? 'Who buys plugins before breakfast? Your people, apparently.'
          : h < 16 ? 'Prime time for people who told their teacher it\'s "for a project".'
            : h < 21 ? 'Right after dinner, right before regret.'
              : 'Nothing good is bought after 9 pm. Thank you for your service.',
    });

    if (s.drought?.days >= 3) {
      add({
        id: 'drought', face: 'sad', world: () => worlds.desert(whole(s.drought.days)),
        title: 'Days without a single sale',
        text: `${plural(s.drought.days, 'day')}, from ${day(s.drought.from)} to ${day(s.drought.to)}.`,
        punch: pick(['You blamed the algorithm. It was the thumbnail.', 'You checked if the site was down. It was not.', 'You bought your own product in your head at least twice.']),
      });
    }
  }

  if (s.reviews) {
    const { average, count, ignored, best: kind, wild } = s.reviews;
    add({
      id: 'reviews', face: average >= 4 ? 'happy' : 'angry', world: () => worlds.camp(average),
      title: `${average.toFixed(1)} stars from ${plural(count, 'review')}`,
      quotes: [kind && ['The one you screenshotted', kind], wild && ['The one you still think about', wild]].filter(Boolean),
      punch: ignored > count / 2 ? `You left ${whole(ignored)} of them on read.`
        : average >= 4.8 ? 'Suspiciously good. How many cousins do you have?'
          : average >= 4 ? 'Good, not perfect. Like your code.' : 'The people have spoken. Loudly.',
    });
  } else if (s.count >= 20 && !s.missing.includes('reviews')) {
    add({
      id: 'reviews', face: 'smug', world: () => worlds.camp(0),
      title: 'Zero reviews',
      text: `${plural(s.count, 'sale')} and nobody said a word.`,
      punch: 'Either it\'s perfect or nobody has managed to install it.',
    });
  }

  if (!s.missing.includes('updates')) {
    const { count, fixes, top: busiest } = s.updates;
    add({
      id: 'updates', face: fixes ? 'angry' : 'smug', world: () => worlds.launchpad(false), after: count ? () => worlds.launchpad(true) : null,
      title: count ? `You shipped ${plural(count, 'update')}` : 'You shipped nothing',
      text: count ? `${clip(busiest.title, 46)} got ${whole(busiest.count)} of them.` : 'Zero updates. The rocket is decorative.',
      punch: !count ? '"Works on my machine" is a business model now.'
        : fixes ? `${whole(fixes)} of them had a fix in the title. Who keeps breaking it?`
          : 'Not one mentions a fix. Either flawless or in denial.',
    });
  }

  const self = PERSONALITIES[s.personality];
  add({
    id: 'personality', face: 'happy', world: () => worlds.showcase(s.personality, self.mood), huge: true,
    title: self.name,
    text: self.line(s),
    punch: self.punch,
  });

  add({
    id: 'share', face: 'happy', share: true, world: () => ({ vox: new Vox(), mood: self.mood, yaw: 0, pitch: 0.1, particles: 'confetti' }),
    title: 'Now show people who don\'t care',
    punch: 'Post it. I accept payment in attention.',
  });
  return slides;
}
