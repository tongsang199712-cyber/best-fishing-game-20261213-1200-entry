// Stillwater Ledger — the lake simulation.
//
// One state machine runs the whole day: aim, charge, cast, wait, bite,
// fight, landed. It knows nothing about pixels or speakers; it moves
// numbers, keeps the ledger, and queues sound cues for whoever listens.

import { BANDS, FIGHT, GEAR, SPECIES, SPOTS, TIMING } from './config.js';

export function createWorld(rng) {
  const world = {
    state: 'title',
    overlay: null,
    paused: false,
    stageHold: false,
    time: 0,
    dayT: 0,
    spot: 0,
    power: 0,
    castT: 0,
    castFrom: { x: 150, y: 150 },
    castTo: { x: 380, y: 196 },
    bobber: { x: 380, y: 196, plunge: 0 },
    band: 0,
    biteIn: 0,
    hookLeft: 0,
    hookTotal: TIMING.hookWindowSeconds,
    shadow: { x: 520, depth: 90, interest: 0, visible: false },
    fight: null,
    lastCatch: null,
    creel: [],
    coins: 0,
    log: {},
    best: null,
    gear: new Set(['rod1']),
    stats: { casts: 0, caught: 0, escaped: 0, missed: 0, earned: 0, sold: 0 },
    totalCaught: 0,
    escaped: 0,
    ripples: [],
    splashes: [],
    events: [],
    hint: 'Pick a spot, then hold Space to charge your cast.',
  };

  const emit = (name) => world.events.push(name);
  const speciesById = (id) => SPECIES.find((s) => s.id === id);

  function rodTier() {
    if (world.gear.has('rod3')) return 3;
    if (world.gear.has('rod2')) return 2;
    return 1;
  }

  function lineLimit() {
    return world.gear.has('line2') ? 120 : 100;
  }

  function phaseName() {
    const f = world.dayT / TIMING.daySeconds;
    if (f < 0.3) return 'Morning';
    if (f < 0.55) return 'Midday';
    if (f < 0.8) return 'Afternoon';
    return 'Dusk';
  }

  function creelValue() {
    return world.creel.reduce((sum, f) => sum + f.coins, 0);
  }

  function logCount() {
    return Object.keys(world.log).length;
  }

  function pickSpecies(band) {
    const dusk = phaseName() === 'Dusk';
    const entries = SPECIES
      .filter((s) => s.bands.includes(band))
      .map((s) => {
        let weight = 10 - s.stars * 1.4;
        if (dusk && (s.id === 'bass' || s.id === 'koi')) weight *= 1.8;
        if (world.gear.has('lure2') && s.stars >= 4) weight *= 1.6;
        return { value: s, weight: Math.max(0.6, weight) };
      });
    return rng.weighted(entries);
  }

  function rollCatch(species) {
    const kg = Math.round(rng.range(species.kg[0], species.kg[1]) * 100) / 100;
    const span = species.kg[1] - species.kg[0];
    const bulk = span > 0 ? (kg - species.kg[0]) / span : 0.5;
    const coins = Math.max(2, Math.round(species.coins * (0.65 + bulk * 0.8)));
    return { species: species.id, name: species.name, kg, coins, stars: species.stars, size: species.size };
  }

  function addRipple(x, y, strength = 1) {
    world.ripples.push({ x, y, r: 2, strength, age: 0 });
    if (world.ripples.length > 24) world.ripples.shift();
  }

  function addSplash(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      world.splashes.push({
        x, y,
        vx: rng.range(-46, 46),
        vy: rng.range(-120, -30),
        age: 0,
        life: rng.range(0.35, 0.7),
      });
    }
    if (world.splashes.length > 90) world.splashes.splice(0, world.splashes.length - 90);
  }

  function setAim(hint) {
    world.state = 'aim';
    world.power = 0;
    world.fight = null;
    world.bobber.plunge = 0;
    world.shadow.visible = false;
    world.shadow.interest = 0;
    if (hint) world.hint = hint;
  }

  function startDay() {
    world.overlay = null;
    world.paused = false;
    setAim('Hold Space to charge, release to cast into the reeds.');
    emit('start');
  }

  function newDay() {
    world.dayT = 0;
    world.creel = [];
    world.stats = { casts: 0, caught: 0, escaped: 0, missed: 0, earned: 0, sold: 0 };
    world.totalCaught = 0;
    world.escaped = 0;
    world.best = null;
    startDay();
  }

  function chooseSpot(index) {
    if (world.state !== 'aim' && world.state !== 'title') return;
    world.spot = index;
    world.hint = `${SPOTS[index].name}: ${SPOTS[index].blurb} Hold Space to cast.`;
    emit('spot');
  }

  function beginCharge() {
    if (world.state !== 'aim' || world.overlay || world.paused) return;
    world.state = 'charge';
    world.power = 0;
    world.hint = 'Release to throw — fuller power reaches farther water.';
  }

  function releaseCast() {
    if (world.state !== 'charge') return;
    const want = SPOTS[world.spot].band;
    const tier = rodTier();
    let band = want;
    if (want === 2 && tier < 2) {
      band = 1;
      world.hint = 'The bamboo rod falls short of the channel — a longer rod waits in the shop.';
    } else if (want === 2 && world.power < 0.55) {
      band = 1;
      world.hint = 'Too soft a throw for the channel — charge fuller next cast.';
    } else if (want === 1 && world.power < 0.2) {
      band = 0;
      world.hint = 'A gentle lob into the near water.';
    }
    const span = BANDS[band];
    const reach = band === want ? world.power : 0.85;
    world.castTo = { x: span.x0 + 26 + reach * (span.x1 - span.x0 - 52), y: 196 };
    world.castFrom = { x: 158, y: 128 };
    world.castT = 0;
    world.band = band;
    world.state = 'cast';
    world.stats.casts += 1;
    emit('cast');
  }

  function landCast() {
    world.bobber = { x: world.castTo.x, y: 196, plunge: 0 };
    const lure = world.gear.has('lure2') ? 0.7 : 1;
    world.biteIn = rng.range(TIMING.biteWaitMin, TIMING.biteWaitMax) * lure;
    world.shadow.visible = true;
    world.shadow.x = world.bobber.x + rng.range(90, 170);
    world.shadow.depth = rng.range(60, 120);
    world.state = 'wait';
    world.hint = 'Watch the bobber. A shadow is circling…';
    addRipple(world.bobber.x, 196, 1.4);
    addSplash(world.bobber.x, 196, 6);
    emit('plop');
  }

  function reelIn() {
    if (world.state !== 'wait' && world.state !== 'cast') return;
    setAim('Reeled in. Pick a spot and cast again.');
    emit('reel');
  }

  function startBite() {
    world.state = 'bite';
    world.hookLeft = TIMING.hookWindowSeconds;
    world.hookTotal = TIMING.hookWindowSeconds;
    world.bobber.plunge = 1;
    addSplash(world.bobber.x, 196, 16);
    addRipple(world.bobber.x, 196, 2.2);
    world.hint = 'It plunged! Hook it before the window drains!';
    emit('bite');
  }

  function missBite() {
    world.stats.missed += 1;
    setAim('Too slow — the fish spat the hook. Cast again.');
    emit('miss');
  }

  function tryHook() {
    if (world.state !== 'bite') return;
    const used = world.hookTotal - world.hookLeft;
    const perfect = used <= TIMING.perfectWindowSeconds;
    const species = pickSpecies(world.band);
    world.fight = {
      species: species.id,
      name: species.name,
      strength: species.fight,
      tension: perfect ? 8 : 22,
      progress: perfect ? 30 : 12,
      dart: 0,
      dartIn: rng.range(FIGHT.dartSeconds[0], FIGHT.dartSeconds[1]),
      fishX: world.bobber.x,
      fishDepth: 90,
      leap: 0,
      leapIn: rng.range(2.2, 4.2),
      slack: 0,
      perfect,
    };
    world.state = 'fight';
    world.hint = perfect
      ? 'Perfect hook! Hold to reel — lean against its darts.'
      : 'Hooked! Hold to reel, ease off when the line runs red.';
    addSplash(world.bobber.x, 196, 12);
    emit('hook');
  }

  function endFightEscaped(reason) {
    world.stats.escaped += 1;
    world.escaped += 1;
    const name = world.fight ? world.fight.name : 'The fish';
    setAim(reason === 'snap'
      ? `The line snapped — the ${name} is gone. Ease off in the red.`
      : `Slack line — the ${name} shook free. Keep some pressure on.`);
    emit(reason === 'snap' ? 'snap' : 'escape');
  }

  function landFish() {
    const species = speciesById(world.fight.species);
    const caught = rollCatch(species);
    world.creel.push(caught);
    world.lastCatch = caught;
    world.log[species.id] = (world.log[species.id] ?? 0) + 1;
    world.stats.caught += 1;
    world.totalCaught += 1;
    if (!world.best || caught.coins > world.best.coins) world.best = caught;
    world.state = 'landed';
    world.overlay = 'catch';
    world.hint = `${caught.name} in the creel — worth ${caught.coins}c.`;
    addSplash(190, 196, 14);
    emit('land');
  }

  function updateFight(dt, input) {
    const f = world.fight;
    f.dartIn -= dt;
    if (f.dartIn <= 0) {
      f.dart = rng.pick([-1, 0, 1, 1, -1]);
      f.dartIn = rng.range(FIGHT.dartSeconds[0], FIGHT.dartSeconds[1]);
      if (f.dart !== 0) emit('dart');
    }
    const countered = f.dart !== 0 && input.lean === -f.dart;
    const rodBoost = rodTier() === 3 ? 1.25 : 1;
    if (input.grip) {
      const reel = (FIGHT.reelRate * rodBoost) / (0.8 + f.strength * 0.22);
      f.progress += reel * (countered ? 1.2 : f.dart !== 0 ? 0.82 : 1) * dt;
      const rise = FIGHT.tensionRise * (0.72 + f.strength * 0.26) * (rodTier() === 3 ? 0.85 : 1);
      f.tension += rise * (countered ? 0.5 : f.dart !== 0 ? 1.3 : 1) * dt;
      f.slack = 0;
    } else {
      f.tension -= FIGHT.tensionFall * dt;
      f.progress -= FIGHT.slipRate * dt;
      if (f.progress <= 1) f.slack += dt;
      else f.slack = 0;
    }
    f.tension = Math.max(0, f.tension);
    f.fishX += f.dart * 62 * dt + (input.grip ? -26 * dt : 10 * dt);
    f.fishX = Math.max(215, Math.min(845, f.fishX));
    f.fishDepth = 78 + Math.sin(world.time * 1.7) * 22 + (100 - f.progress) * 0.25;
    f.leapIn -= dt;
    if (f.leapIn <= 0 && f.leap <= 0) {
      f.leap = 0.85;
      f.leapIn = rng.range(2.6, 5);
      addSplash(f.fishX, 196, 12);
      emit('leap');
    }
    if (f.leap > 0) f.leap -= dt;
    if (f.tension >= lineLimit()) { endFightEscaped('snap'); return; }
    if (f.progress >= 100) { landFish(); return; }
    if (f.progress <= 0 || f.slack >= FIGHT.slackGraceSeconds) { endFightEscaped('slack'); return; }
    if (f.tension > 82) world.hint = 'Red line! Release before it snaps!';
    else if (f.dart !== 0) world.hint = f.dart > 0 ? 'It darts right — lean LEFT (←) and reel!' : 'It darts left — lean RIGHT (→) and reel!';
    else world.hint = 'Hold to reel while the line is calm.';
  }

  function update(dt, input) {
    world.time += dt;
    for (const r of world.ripples) { r.age += dt; r.r += 26 * dt; }
    world.ripples = world.ripples.filter((r) => r.age < 1.6);
    for (const s of world.splashes) {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 320 * dt;
    }
    world.splashes = world.splashes.filter((s) => s.age < s.life);
    if (world.paused || world.overlay === 'catch' || world.overlay === 'shop' || world.overlay === 'dusk') return;
    if (world.state === 'title') return;
    if (world.stageHold) return;

    world.dayT += dt;
    if (world.dayT >= TIMING.daySeconds && world.state === 'aim') {
      world.overlay = 'dusk';
      world.hint = 'Dusk. The ledger settles the day.';
      emit('dusk');
      return;
    }

    if (world.state === 'charge') {
      world.power = Math.min(1, world.power + dt / TIMING.chargeSeconds);
    } else if (world.state === 'cast') {
      world.castT += dt / TIMING.castFlightSeconds;
      if (world.castT >= 1) landCast();
    } else if (world.state === 'wait') {
      world.biteIn -= dt;
      const approach = Math.max(0, Math.min(1, 1 - world.biteIn / 1.4));
      world.shadow.interest = approach;
      world.shadow.x += (world.bobber.x - world.shadow.x) * Math.min(1, dt * (0.4 + approach * 1.6));
      if (world.biteIn <= 0) startBite();
    } else if (world.state === 'bite') {
      world.hookLeft -= dt;
      if (world.hookLeft <= 0) missBite();
    } else if (world.state === 'fight') {
      updateFight(dt, input);
    }
  }

  function sellCreel() {
    if (world.creel.length === 0) return 0;
    const total = creelValue();
    world.coins += total;
    world.stats.earned += total;
    world.stats.sold += world.creel.length;
    world.creel = [];
    emit('coin');
    return total;
  }

  function gearState(item) {
    if (world.gear.has(item.id)) return 'owned';
    if (item.id === 'rod3' && !world.gear.has('rod2')) return 'locked';
    return world.coins >= item.price ? 'ready' : 'short';
  }

  function buyGear(id) {
    const item = GEAR.find((g) => g.id === id);
    if (!item || world.gear.has(id)) return false;
    if (item.id === 'rod3' && !world.gear.has('rod2')) return false;
    if (world.coins < item.price) return false;
    world.coins -= item.price;
    world.gear.add(id);
    emit('buy');
    return true;
  }

  function ledger() {
    return {
      casts: world.stats.casts,
      caught: world.stats.caught,
      escaped: world.stats.escaped,
      missed: world.stats.missed,
      creelCount: world.creel.length,
      creelValue: creelValue(),
      coins: world.coins,
      earned: world.stats.earned,
      best: world.best,
      speciesFound: logCount(),
      dayValue: world.coins + creelValue(),
    };
  }

  function seedCreel(list) {
    world.creel = list.map(([id, kg, coins]) => {
      const s = speciesById(id);
      return { species: id, name: s.name, kg, coins, stars: s.stars, size: s.size };
    });
    for (const f of world.creel) {
      world.log[f.species] = (world.log[f.species] ?? 0) + 1;
      if (!world.best || f.coins > world.best.coins) world.best = f;
    }
    world.totalCaught = world.creel.length;
    world.stats.caught = world.creel.length;
  }

  function stageBite() {
    world.stageHold = true;
    world.dayT = 40;
    world.spot = 0;
    world.band = 0;
    world.coins = 12;
    seedCreel([['perch', 0.42, 10], ['perch', 0.31, 8], ['minnow', 0.1, 6]]);
    world.stats.casts = 5;
    world.state = 'bite';
    world.bobber = { x: 392, y: 196, plunge: 1 };
    world.hookLeft = 0.62;
    world.hookTotal = TIMING.hookWindowSeconds;
    world.shadow.visible = true;
    world.shadow.x = 392;
    world.shadow.depth = 64;
    world.shadow.interest = 1;
    world.hint = 'It plunged! Hook it before the window drains!';
    addSplash(392, 196, 16);
    addRipple(392, 196, 2.2);
  }

  function stageFight() {
    world.stageHold = true;
    world.dayT = TIMING.daySeconds * 0.86;
    world.spot = 2;
    world.band = 2;
    world.gear.add('rod2');
    world.coins = 74;
    seedCreel([['perch', 0.42, 10], ['chub', 0.66, 16], ['carp', 1.4, 28], ['darter', 0.5, 34]]);
    world.stats.casts = 11;
    world.stats.escaped = 1;
    world.escaped = 1;
    world.state = 'fight';
    world.bobber = { x: 742, y: 196, plunge: 1 };
    world.fight = {
      species: 'bass', name: 'Dusk Bass', strength: 1.7,
      tension: 68, progress: 55, dart: 1, dartIn: 1.2,
      fishX: 612, fishDepth: 84, leap: 0.55, leapIn: 3,
      slack: 0, perfect: false,
    };
    world.hint = 'It darts right — lean LEFT (←) and reel!';
    addSplash(612, 196, 14);
    addRipple(612, 196, 2);
  }

  function stageCatch() {
    world.stageHold = true;
    world.dayT = TIMING.daySeconds * 0.45;
    world.spot = 1;
    world.band = 1;
    world.coins = 38;
    seedCreel([['perch', 0.42, 10], ['chub', 0.66, 16], ['carp', 1.4, 28]]);
    world.stats.casts = 8;
    const koi = { species: 'koi', name: 'Lantern Koi', kg: 1.48, coins: 92, stars: 4, size: 'Prize' };
    world.creel.push(koi);
    world.log.koi = 1;
    world.best = koi;
    world.totalCaught = 4;
    world.stats.caught = 4;
    world.lastCatch = koi;
    world.state = 'landed';
    world.overlay = 'catch';
    world.bobber = { x: 560, y: 196, plunge: 0 };
    world.hint = 'Lantern Koi in the creel — worth 92c.';
  }

  function stageShop() {
    world.stageHold = true;
    world.dayT = TIMING.daySeconds * 0.6;
    world.spot = 1;
    world.band = 1;
    world.coins = 30;
    seedCreel([['bass', 2.2, 52], ['darter', 0.55, 36], ['carp', 1.1, 24], ['perch', 0.3, 10], ['minnow', 0.12, 8]]);
    world.stats.casts = 9;
    world.state = 'aim';
    world.overlay = 'shop';
    world.bobber = { x: 560, y: 196, plunge: 0 };
    world.hint = 'Sell the creel, then stretch the rod budget.';
  }

  Object.assign(world, {
    update, startDay, newDay, chooseSpot, beginCharge, releaseCast,
    reelIn, tryHook, sellCreel, buyGear, gearState, ledger,
    phaseName, creelValue, logCount, speciesById,
    stageBite, stageFight, stageCatch, stageShop,
    forceBite: startBite,
    setAim,
  });
  return world;
}
