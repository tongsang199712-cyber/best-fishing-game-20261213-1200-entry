// Stillwater Ledger — the lake's fixed facts.
//
// Everything the simulation and the painter both need to agree on lives
// here: the three spots, the eight species, the tackle tiers and the
// timing windows that make a bite readable rather than a coin flip.

export const VIEW = { width: 880, height: 540, waterY: 196 };

export const BANDS = [
  { id: 'near', label: 'NEAR', x0: 300, x1: 470 },
  { id: 'mid', label: 'MID', x0: 470, x1: 650 },
  { id: 'far', label: 'FAR', x0: 650, x1: 850 },
];

export const SPOTS = [
  { id: 'reeds', name: 'Reeds', band: 0, blurb: 'Sheltered shallows. Small fish, quick bites.' },
  { id: 'lilies', name: 'Lily Pads', band: 1, blurb: 'Shade and cover. Patient, better fish.' },
  { id: 'channel', name: 'Deep Channel', band: 2, blurb: 'Cold deep water. The trophies live here.' },
];

export const SPECIES = [
  { id: 'minnow', name: 'Mud Minnow', stars: 1, size: 'Tiny', kg: [0.05, 0.14], coins: 5,
    body: '#9a8f7a', belly: '#d8cfb8', fin: '#7a6f58', pattern: 'plain', fight: 0.55,
    bands: [0], note: 'A thumb-sized minnow, all flicker and panic.' },
  { id: 'perch', name: 'Sun Perch', stars: 2, size: 'Common', kg: [0.2, 0.55], coins: 12,
    body: '#e8a33d', belly: '#f7e3b0', fin: '#c96a2e', pattern: 'stripes', fight: 0.8,
    bands: [0, 1], note: 'A bright little perch, still kicking.' },
  { id: 'chub', name: 'Reed Chub', stars: 2, size: 'Common', kg: [0.35, 0.9], coins: 16,
    body: '#7fae7a', belly: '#e6efc8', fin: '#557f52', pattern: 'scales', fight: 1.0,
    bands: [0, 1], note: 'It shouldered through the reeds like it owned them.' },
  { id: 'carp', name: 'Lily Carp', stars: 3, size: 'Fine', kg: [0.8, 2.1], coins: 28,
    body: '#c98f4e', belly: '#f0dcb4', fin: '#9c6527', pattern: 'scales', fight: 1.25,
    bands: [1], note: 'Heavy and calm, until the net came close.' },
  { id: 'darter', name: 'Silver Darter', stars: 3, size: 'Fine', kg: [0.3, 0.7], coins: 34,
    body: '#b9d4e2', belly: '#eef7fb', fin: '#6d9db8', pattern: 'stripe1', fight: 1.45,
    bands: [1, 2], note: 'It fought like a thrown knife — all direction changes.' },
  { id: 'bass', name: 'Dusk Bass', stars: 4, size: 'Prize', kg: [1.1, 2.8], coins: 48,
    body: '#4e7d5a', belly: '#d9e8c8', fin: '#33573e', pattern: 'stripe1', fight: 1.7,
    bands: [1, 2], note: 'It leapt twice and meant both of them.' },
  { id: 'koi', name: 'Lantern Koi', stars: 4, size: 'Prize', kg: [1.2, 2.4], coins: 92,
    body: '#f2f0e6', belly: '#ffffff', fin: '#e08a3c', pattern: 'patches', fight: 1.5,
    bands: [2], note: 'White and ember-orange, glowing in the deep shade.' },
  { id: 'mossback', name: 'Old Mossback', stars: 5, size: 'Trophy', kg: [3.2, 5.6], coins: 150,
    body: '#5d6b46', belly: '#cdd3a8', fin: '#3f4a2e', pattern: 'moss', fight: 2.1,
    bands: [2], note: 'The lake’s grandfather. The ledger bows to it.' },
];

export const GEAR = [
  { id: 'rod1', name: 'Bamboo Rod', price: 0, kind: 'rod', tier: 1,
    desc: 'Trusty starter rod. Reaches the mid water.' },
  { id: 'rod2', name: 'Fiberglass Rod', price: 60, kind: 'rod', tier: 2,
    desc: 'Longer casts: the far channel opens up.' },
  { id: 'rod3', name: 'Carbon Rod', price: 160, kind: 'rod', tier: 3,
    desc: 'Feather-light. Reels 25% faster, gentler tension.' },
  { id: 'line2', name: 'Braided Line', price: 45, kind: 'line', tier: 2,
    desc: 'Holds 20% more tension before it snaps.' },
  { id: 'lure2', name: 'Glow Lure', price: 80, kind: 'lure', tier: 2,
    desc: 'Bites come sooner; rare fish notice you first.' },
];

export const TIMING = {
  chargeSeconds: 1.1,
  castFlightSeconds: 0.75,
  biteWaitMin: 1.6,
  biteWaitMax: 4.6,
  hookWindowSeconds: 1.15,
  perfectWindowSeconds: 0.38,
  daySeconds: 420,
};

export const FIGHT = {
  reelRate: 16,
  slipRate: 4.5,
  tensionRise: 34,
  tensionFall: 30,
  dartSeconds: [0.9, 1.7],
  slackGraceSeconds: 2.2,
};
