// LANTERNLINE — classes, terrain and the three finite maps of the Ember Pass.
export const COLS = 11, ROWS = 8;

export const TERRAIN = {
  '.': { name: 'Ashen Plain', cost: 1, def: 0, cover: 0, pass: true },
  'F': { name: 'Cinder Pines', cost: 2, def: 1, cover: 20, pass: true },
  'H': { name: 'High Terrace', cost: 2, def: 1, cover: 10, pass: true, high: true },
  'L': { name: 'Lantern Post', cost: 1, def: 2, cover: 10, pass: true, heal: 3 },
  'E': { name: 'Ember Vent', cost: 1, def: 0, cover: 0, pass: true, hazard: 3 },
  '~': { name: 'Blackwater', cost: 99, def: 0, cover: 0, pass: false },
  'R': { name: 'Basalt Rock', cost: 99, def: 0, cover: 0, pass: false, blocks: true },
};

export const CLASSES = {
  warden: { title: 'Warden', glyph: 'W', hp: 34, atk: 10, def: 4, move: 4, range: [1, 1], speed: 5,
    ability: 'Shieldwall', abilityText: 'Guard self + adjacent allies (−3 damage taken)', color: '#f2b04e' },
  archer: { title: 'Lantern Archer', glyph: 'A', hp: 22, atk: 9, def: 1, move: 5, range: [2, 3], speed: 8,
    ability: 'Piercing Volley', abilityText: 'Range 2–4, ignores cover, hits the foe behind too', color: '#7fd08c' },
  mage: { title: 'Embermage', glyph: 'M', hp: 20, atk: 11, def: 0, move: 4, range: [1, 2], speed: 6,
    ability: 'Ember Nova', abilityText: 'Blast a 3×3 area at range 3 and set foes burning', color: '#ff7a59' },
  mender: { title: 'Mender', glyph: '✚', hp: 24, atk: 7, def: 2, move: 5, range: [1, 2], speed: 7,
    ability: 'Mend', abilityText: 'Heal an ally 10 at range 3 and cleanse burning', color: '#8fd3e8' },
  raider: { title: 'Ash Raider', glyph: 'r', hp: 18, atk: 7, def: 1, move: 5, range: [1, 1], speed: 7,
    ability: 'Reckless Rush', abilityText: '+3 damage after moving 3+ tiles', color: '#c65b5b' },
  crossbow: { title: 'Ash Crossbow', glyph: 'x', hp: 15, atk: 7, def: 1, move: 4, range: [2, 3], speed: 6,
    ability: 'Cover Shot', abilityText: 'Ignores forest cover', color: '#b07cc6' },
  brute: { title: 'Cinder Brute', glyph: 'B', hp: 32, atk: 10, def: 3, move: 3, range: [1, 1], speed: 3,
    ability: 'Slam', abilityText: 'Heavy blow that knocks the target back', color: '#8a5a44' },
  hexer: { title: 'Ash Hexer', glyph: 'h', hp: 14, atk: 6, def: 0, move: 4, range: [1, 2], speed: 8,
    ability: 'Kindle', abilityText: 'Sets the target burning (3/turn)', color: '#e05a8a' },
  boss: { title: 'Vesskar, Ash Herald', glyph: 'V', hp: 44, atk: 11, def: 4, move: 4, range: [1, 2], speed: 6,
    ability: 'Herald of Cinders', abilityText: 'Burning strikes; nova when cornered', color: '#ff3b30' },
};

const P = (cls, name, x, y) => ({ side: 'player', cls, name, x, y });
const E = (cls, name, x, y) => ({ side: 'enemy', cls, name, x, y });

export const MAPS = [
  {
    name: 'Map 1 · The Broken Ford',
    objective: 'Defeat the 5 ash raiders holding the ford. Pines give cover; the lantern post heals.',
    rows: [
      '..F....F...',
      '.F..~~...F.',
      '....~~..H..',
      '.H..L...F..',
      '....~~.....',
      '.F..~~..R..',
      '....E...F..',
      '..F.....H..',
    ],
    units: [
      P('warden', 'Bram', 1, 3), P('archer', 'Sella', 0, 2), P('mage', 'Ivo', 0, 5), P('mender', 'Noor', 1, 4),
      E('raider', 'Raider', 8, 2), E('raider', 'Raider', 9, 5), E('crossbow', 'Crossbow', 10, 3),
      E('hexer', 'Hexer', 9, 1), E('brute', 'Brute', 8, 4),
    ],
  },
  {
    name: 'Map 2 · Terraces of Smoke',
    objective: 'Defeat 6 foes on the terraces. High ground extends archer & mage range by 1.',
    rows: [
      '.HH....FF..',
      '.H..RR...F.',
      '....R..HH..',
      '.F...L..H..',
      '...EE......',
      '.FF..R..F..',
      '....RR...H.',
      '..H....FF..',
    ],
    units: [
      P('warden', 'Bram', 1, 4), P('archer', 'Sella', 0, 3), P('mage', 'Ivo', 0, 5), P('mender', 'Noor', 1, 6),
      E('raider', 'Raider', 8, 3), E('raider', 'Raider', 9, 6), E('crossbow', 'Crossbow', 10, 1),
      E('crossbow', 'Crossbow', 9, 4), E('hexer', 'Hexer', 8, 1), E('brute', 'Brute', 7, 5),
    ],
  },
  {
    name: 'Map 3 · The Last Lantern',
    objective: 'Defeat Vesskar, Ash Herald, and his guard. The pass ends here — one way or the other.',
    rows: [
      '..F..R..F..',
      '.H...E...H.',
      '....F.F....',
      '.R...L...R.',
      '....E.E....',
      '.F...F...F.',
      '..H.....H..',
      '....R.R....',
    ],
    units: [
      P('warden', 'Bram', 1, 3), P('archer', 'Sella', 0, 2), P('mage', 'Ivo', 0, 5), P('mender', 'Noor', 1, 4),
      E('boss', 'Vesskar', 9, 3), E('brute', 'Brute', 8, 4), E('hexer', 'Hexer', 10, 1),
      E('crossbow', 'Crossbow', 10, 6), E('raider', 'Raider', 8, 2), E('raider', 'Raider', 8, 5),
    ],
  },
];
