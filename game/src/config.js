// Stillwater Ledger — the lake's cast of fish, spots and tackle.
// Every name, colour and price here is original to this game.

export const BUILD = 1;
export const DAY_SECONDS = 240; // one full day on the water
export const DAY_START_HOUR = 6; // dawn
export const DAY_END_HOUR = 20; // dusk

// Fish species. weight: [minKg, maxKg]; pricePerKg in coins;
// fight: 0..1.2 strength; bands: cast-depth bands that can meet it
// ('near' short cast, 'mid', 'far' long cast); spots: spot keys;
// duskBoost multiplies its odds in the last stretch of the day.
export const SPECIES = [
  { key: 'minnow', name: 'Mud Minnow', weight: [0.05, 0.22], pricePerKg: 22, fight: 0.18,
    bands: ['near', 'mid'], spots: ['reeds', 'lilies'], duskBoost: 1, rarity: 30,
    body: '#b8a888', belly: '#e8dfc8', fin: '#8a7a5c', pattern: 'plain',
    note: 'Small, quick, and honest about it.' },
  { key: 'perch', name: 'Sun Perch', weight: [0.2, 0.95], pricePerKg: 15, fight: 0.36,
    bands: ['near', 'mid', 'far'], spots: ['reeds', 'lilies', 'deep'], duskBoost: 1, rarity: 26,
    body: '#f0a13c', belly: '#ffe9b8', fin: '#d97b2e', pattern: 'stripes',
    note: 'Striped like late light through the reeds.' },
  { key: 'carp', name: 'Glass Carp', weight: [0.5, 2.4], pricePerKg: 13, fight: 0.52,
    bands: ['mid', 'far'], spots: ['deep', 'lilies'], duskBoost: 1.1, rarity: 16,
    body: '#a8d8dc', belly: '#eafcff', fin: '#6fb3bd', pattern: 'scales',
    note: 'You can nearly read the lake through it.' },
  { key: 'pike', name: 'Reed Pike', weight: [0.8, 3.6], pricePerKg: 17, fight: 0.76,
    bands: ['mid', 'far'], spots: ['reeds'], duskBoost: 1.2, rarity: 12,
    body: '#5d8a4a', belly: '#d8e8b8', fin: '#3f6b30', pattern: 'long',
    note: 'All jaw and patience. Watch the darts.' },
  { key: 'bass', name: 'Dusk Bass', weight: [0.6, 2.9], pricePerKg: 23, fight: 0.86,
    bands: ['mid', 'far'], spots: ['deep', 'reeds'], duskBoost: 2.6, rarity: 9,
    body: '#4a6b8a', belly: '#cfdce8', fin: '#2e4a63', pattern: 'band',
    note: 'Wakes up hungry when the light goes amber.' },
  { key: 'koi', name: 'Lantern Koi', weight: [0.4, 1.6], pricePerKg: 62, fight: 0.6,
    bands: ['near', 'mid'], spots: ['lilies'], duskBoost: 1.6, rarity: 4,
    body: '#ff7a59', belly: '#ffe3d3', fin: '#ffb199', pattern: 'glow',
    note: 'Carries its own small evening with it.' },
  { key: 'mossback', name: 'Old Mossback', weight: [2.0, 7.2], pricePerKg: 19, fight: 1.12,
    bands: ['far'], spots: ['deep'], duskBoost: 1.3, rarity: 3,
    body: '#6b6250', belly: '#b8ad94', fin: '#4d4636', pattern: 'whiskers',
    note: 'A catfish old enough to have opinions.' },
  { key: 'trout', name: 'Starfall Trout', weight: [0.3, 1.1], pricePerKg: 145, fight: 1.0,
    bands: ['far'], spots: ['lilies', 'deep'], duskBoost: 5, rarity: 1.2,
    body: '#5a4a8a', belly: '#d8ccff', fin: '#8a76c9', pattern: 'stars',
    note: 'Falls out of the darkening sky, allegedly.' },
];

export const SPOTS = {
  reeds: {
    name: 'The Reeds', key: '1',
    desc: 'Shallow and busy: minnows, perch, and pike lying in wait.',
    props: 'reeds',
  },
  deep: {
    name: 'Deep Channel', key: '2',
    desc: 'Cold dark water: glass carp, dusk bass, and Old Mossback below.',
    props: 'buoys',
  },
  lilies: {
    name: 'Lily Pads', key: '3',
    desc: 'Quiet pads and slow shadows: lantern koi, and at dusk, stars.',
    props: 'lilies',
  },
};
export const SPOT_ORDER = ['reeds', 'deep', 'lilies'];

// Tackle. Rods lengthen the cast and widen the hook window; line
// softens tension; bait tilts the odds toward rare fish; the net
// lands a tired fish faster.
export const SHOP = [
  { id: 'rod-bamboo', kind: 'ROD', name: 'Bamboo Rod', price: 40, tier: { rod: 1 },
    desc: 'Longer cast, a kinder hook window.' },
  { id: 'rod-carbon', kind: 'ROD', name: 'Carbon Rod', price: 120, tier: { rod: 2 },
    desc: 'Reaches the far band with ease; hook window wider still.' },
  { id: 'rod-moonwood', kind: 'ROD', name: 'Moonwood Rod', price: 300, tier: { rod: 3 },
    desc: 'Feather-light, far-reaching, forgiving. The dusk rod.' },
  { id: 'bait-grubs', kind: 'BAIT', name: 'Glow Grubs', price: 35, tier: { bait: 1 },
    desc: 'Rare fish notice the glow. Bites come a little sooner.' },
  { id: 'bait-motes', kind: 'BAIT', name: 'Star Motes', price: 150, tier: { bait: 2 },
    desc: 'Bait that glitters like fallen starlight. The rare ones circle.' },
  { id: 'line-braided', kind: 'LINE', name: 'Braided Line', price: 60, tier: { line: 1 },
    desc: 'Tension climbs slower while you reel.' },
  { id: 'line-silk', kind: 'LINE', name: 'Silksteel Line', price: 180, tier: { line: 2 },
    desc: 'Tension climbs much slower. Red is rarer.' },
  { id: 'net', kind: 'NET', name: 'Landing Net', price: 90, tier: { net: 1 },
    desc: 'A tired fish comes home faster.' },
];

export const GEAR_NAMES = {
  rod: ['Willow Rod', 'Bamboo Rod', 'Carbon Rod', 'Moonwood Rod'],
  bait: ['Garden Worms', 'Glow Grubs', 'Star Motes'],
  line: ['Twine Line', 'Braided Line', 'Silksteel Line'],
  net: ['Bare Hands', 'Landing Net'],
};

// Gear effects by tier.
export const ROD_CAST = [0.72, 0.86, 1.0, 1.12]; // fraction of lake width at full power
export const ROD_HOOK_WINDOW = [0.85, 1.0, 1.15, 1.3]; // seconds to set the hook
export const LINE_TENSION = [1.0, 0.82, 0.66]; // tension gain multiplier
export const BAIT_RARE = [1.0, 1.7, 2.6]; // rare-species odds multiplier
export const BAIT_SPEED = [1.0, 0.85, 0.72]; // wait-time multiplier
export const NET_RATE = [1.0, 1.3]; // tiredness gain multiplier

export function speciesByKey(key) {
  return SPECIES.find((s) => s.key === key);
}

export function fishValue(species, kg) {
  return Math.max(1, Math.round(species.pricePerKg * kg));
}

export function clockLabel(dayT) {
  const hours = DAY_START_HOUR + (DAY_END_HOUR - DAY_START_HOUR) * dayT;
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function phaseName(dayT) {
  if (dayT < 0.22) return 'Dawn';
  if (dayT < 0.55) return 'Morning';
  if (dayT < 0.8) return 'Afternoon';
  return 'Dusk';
}
