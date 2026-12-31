import { COLORS as C } from './colors.js';

const PALETTE = {
  W: C.snow, K: C.ink, Y: C.gold, O: C.orange, R: C.redstone, G: C.grass, M: C.moss, P: C.grape,
  L: C.lilac, B: C.lapis, C: C.sky, I: C.pink, S: C.stone, D: C.slate, N: C.wood, T: C.sand,
};

const ART = {
  owl: `
N.......N
NN.....NN
NNNNNNNNN
WWWNNNWWW
WKWNNNWKW
WWWNYNWWW
NNNNYNNNN
DNTTTTTND
DDTTTTTDD
DDTTTTTDD
.NNTTTNN.
..Y...Y..`,
  tag: `
....RRR....
...RRWRR...
..RRRRRRR..
.RRRRRRRRR.
RRRRRRRRRRR
RWWRRRRWWRR
RWWRRRWWRRR
RRRRRWWRRRR
RRRRWWRRRRR
RRRWWRRWWRR
RRWWRRRWWRR
RRRRRRRRRRR`,
  trophy: `
.YYYYYYYYY.
YYYYYWYYYYY
Y.YYWWYYY.Y
Y.YYYWYYY.Y
YYYYYWYYYYY
.YYYWWWYYY.
..YYYYYYY..
....YYY....
.....Y.....
.....Y.....
...NNNNN...
...NNNNN...`,
  goblin: `
....GGGGG....
...GGGGGGG...
G..GGGGGGG..G
GGGKKGGGKKGGG
.GGGWKGKWGGG.
..GGWWGWWGG..
...GGGMGGG...
...GMMMMMG...
...GKWKWKG...
...GKKKKKG...
....GGGGG....`,
  cult: `
.....P.....
....PPP....
...PPPPP...
..PPKKKPP..
..PKKKKKP..
..PKYKYKP..
..PKKKKKP..
..PPKKKPP..
.PPPPPPPPP.
PPPPPYPPPPP
PPPPYYYPPPP
PPPPPYPPPPP
PPPPPPPPPPP`,
  landlord: `
...KKKKK...
...KKKKK...
...RRRRR...
.KKKKKKKKK.
..TTTTTTT..
..TTTTYYY..
..TKTTYKY..
..TTTTYYY..
..NNTTTNN..
..NNNNNNN..
...TKKKT...
...TTTTT...`,
  vending: `
RRRRRRRRRRR
RWWWWWWWRRR
RWBWYWGWRYR
RWWWWWWWRRR
RWGWBWYWRKR
RWWWWWWWRKR
RWYWGWBWRRR
RWWWWWWWRWR
RRRRRRRRRRR
RRKKKKKRRRR
RRKKKKKRRRR
RRRRRRRRRRR
.K.......K.`,
  weekend: `
......Y......
..Y.......Y..
....YYYYY....
...YYYYYYY...
..KKKKKKKKK..
Y.YKWKYKWKY.Y
..YKKKYKKKY..
..YYYYYYYYY..
...YKYYYKY...
....YKKKY....
..Y.......Y..
......Y......`,
  firework: `
R.....Y.....R
.R....Y....R.
..R...Y...R..
...I..O..I...
....I.O.I....
.....WWW.....
YYYOOWWWOOYYY
.....WWW.....
....I.O.I....
...I..O..I...
..R...Y...R..
.R....Y....R.
R.....Y.....R`,
  gem: `
..CCCCCCC..
.CWWCCCCCB.
CWWCCCCCCBB
CCCCCCCCCBB
.CCCCCCCBB.
..CCCCCBB..
...CCCBB...
....CBB....
.....B.....`,
  builder: `
...CCCCCC...
..CCCCCCCNN.
.CC.....NNN.
.......NNCC.
......NN.CCC
.....NN...CC
....NN....CC
...NN.....CC
..NN......C.
.NN.........
NN..........`,
  heart: `
...Y.Y.Y...
...YYYYY...
.RRR...RRR.
RWWRR.RRRRR
RWRRRRRRRRR
RRRRRRRRRRR
RRRRRRRRRRR
.RRRRRRRRR.
..RRRRRRR..
...RRRRR...
....RRR....
.....R.....`,
  star: `
......Y......
......Y......
.....YYY.....
.....YYY.....
YYYYYYYYYYYYY
.YYYYYYYYYYY.
..YYYYYYYYY..
...YYYYYYY...
...YYYYYYY...
..YYYYYYYYY..
..YYYY.YYYY..
.YYY.....YYY.
.Y.........Y.`,
  rocket: `
.....R.....
....RRR....
....WWW....
...WWWWW...
...WCCCW...
...WCCCW...
...WWWWW...
...WWWWW...
..RWWWWWR..
.RRWWWWWRR.
.RR.WWW.RR.
....OYO....
.....Y.....`,
  cactus: `
....GGG....
....GGG....
.GG.GMG....
.GG.GGG.GG.
.GG.GMG.GG.
.GGGGGG.GG.
..GGGMG.GG.
....GGGGGG.
....GMGGG..
....GGG....
....GMG....`,
  tomb: `
...SSSSSSS...
..SSSSSSSSS..
.SSSSSSSSSSS.
.SKKSSKSKKSS.
.SKSKSKSKSKS.
.SKKSSKSKKSS.
.SKSKSKSKSSS.
.SKSKSKSKSSS.
.SSSSSSSSSSS.
.SSSSSSSSSSS.
GSSGSSSSSGSSG
GGGGGGGGGGGGG`,
};

export const SPRITES = Object.fromEntries(Object.entries(ART).map(([name, art]) =>
  [name, art.trim().split('\n').map(row => [...row].map(c => PALETTE[c] ?? null))]));

export const GLYPHS = Object.fromEntries(Object.entries({
  0: '01110 10001 10001 10001 10001 10001 01110',
  1: '010 110 010 010 010 010 111',
  2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110',
  4: '10010 10010 10010 11111 00010 00010 00010',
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
}).map(([char, rows]) => [char, rows.split(' ').map(row => [...row].map(Number))]));
