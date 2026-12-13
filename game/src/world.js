// The lake day: cast, wait, read the nibbles, set the hook, fight the
// fish home, log the catch, sell it, upgrade, and fish until dusk.

import {
  SPECIES, SPOTS, SHOP, DAY_SECONDS, ROD_CAST, ROD_HOOK_WINDOW,
  LINE_TENSION, BAIT_RARE, BAIT_SPEED, NET_RATE, fishValue, speciesByKey,
} from './config.js';
import { makeRng, range, pickWeighted } from './random.js';

export const LAKE = {
  width: 960, height: 600,
  waterY: 302,
  dockX: 150, dockY: 288,
  rodTip: { x: 214, y: 196 },
  castMinX: 270, castMaxX: 925,
};

export function bandOf(x) {
  const t = (x - LAKE.castMinX) / (LAKE.castMaxX - LAKE.castMinX);
  if (t < 0.34) return 'near';
  if (t < 0.68) return 'mid';
  return 'far';
}

export class Run {
  constructor(seed = 7) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rng = makeRng(this.seed);
    this.state = 'title'; // title | aim | flight | wait | bite | fight | landed
    this.overlay = null; // null | catch | shop | summary | help
    this.paused = false;
    this.time = 0;
    this.dayT = 0; // 0 dawn .. 1 dusk
    this.dayOver = false;
    this.duskAnnounced = false;
    this.spot = 'reeds';
    this.coins = 15;
    this.gear = { rod: 0, bait: 0, line: 0, net: 0 };
    this.owned = new Set();
    this.creel = []; // {species, kg, value}
    this.log = new Map(); // speciesKey -> {count, bestKg, bestValue}
    this.totalCaught = 0;
    this.totalEarned = 0;
    this.totalSold = 0;
    this.escaped = 0;
    this.bestCatch = null;
    this.events = [];
    // casting
    this.aimAngle = 28; // degrees above horizontal
    this.charging = false;
    this.power = 0;
    this.powerDir = 1;
    this.bobber = { x: LAKE.rodTip.x, y: LAKE.rodTip.y, vx: 0, vy: 0, inWater: false, dip: 0 };
    this.castBand = 'near';
    // waiting / bite
    this.waitTimer = 0;
    this.nibblesLeft = 0;
    this.nibbleTimer = 0;
    this.biteTimer = 0;
    this.bitingFish = null; // {species, kg, value, shadow}
    // fight
    this.fight = null;
    this.stageHold = false; // screenshot staging freeze (shots.js)
    this.reelHeld = false;
    this.steer = 0; // -1 left, 0 none, 1 right
    // ambient fish shadows
    this.shadows = [];
    for (let i = 0; i < 6; i++) this.shadows.push(this.makeShadow());
    this.lastCatch = null;
    this.toast = '';
  }

  makeShadow() {
    const species = SPECIES[Math.floor(this.rng() * 5)];
    return {
      x: range(this.rng, 300, 920),
      y: range(this.rng, LAKE.waterY + 40, LAKE.waterY + 190),
      vx: range(this.rng, -14, 14) || 8,
      species,
      size: range(this.rng, 26, 54),
      phase: range(this.rng, 0, Math.PI * 2),
      interested: false,
    };
  }

  emit(type, extra = {}) {
    this.events.push({ type, ...extra });
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  say(text, bad = false) {
    this.emit('toast', { text, bad });
  }

  // ---- day flow -------------------------------------------------------

  startDay() {
    const keepSeed = this.seed;
    this.reset();
    this.seed = keepSeed;
    this.rng = makeRng(this.seed + Math.floor(Math.random() * 0)); // same lake each restart
    this.state = 'aim';
    this.say('Dawn on Stillwater. Aim, hold to charge, release to cast.');
  }

  get creelValue() {
    return this.creel.reduce((sum, f) => sum + f.value, 0);
  }

  get isDusk() {
    return this.dayT >= 0.8;
  }

  setSpot(spot) {
    if (!SPOTS[spot] || this.state === 'title' || this.dayOver) return;
    if (this.state !== 'aim') {
      this.say('Reel in first — then we can move spots.', true);
      return;
    }
    this.spot = spot;
    this.shadows = [];
    for (let i = 0; i < 6; i++) this.shadows.push(this.makeShadow());
    this.say(`${SPOTS[spot].name}. ${SPOTS[spot].desc}`);
    this.emit('spot');
  }

  // ---- casting ---------------------------------------------------------

  beginCharge() {
    if (this.state !== 'aim' || this.overlay || this.paused || this.dayOver) return;
    this.charging = true;
    this.power = 0;
    this.powerDir = 1;
  }

  releaseCast() {
    if (!this.charging) return;
    this.charging = false;
    this.castWith(this.power, this.aimAngle);
  }

  castWith(power, angleDeg) {
    if (this.state !== 'aim') return;
    const reach = ROD_CAST[this.gear.rod];
    const t = Math.max(0.06, Math.min(1, power / 100));
    const landX = LAKE.castMinX + (LAKE.castMaxX - LAKE.castMinX) * reach * t;
    const angle = (angleDeg * Math.PI) / 180;
    const dx = landX - LAKE.rodTip.x;
    const dy = LAKE.waterY - LAKE.rodTip.y;
    const flightT = 0.55 + t * 0.5;
    this.bobber = {
      x: LAKE.rodTip.x, y: LAKE.rodTip.y,
      vx: dx / flightT,
      vy: (dy - 0.5 * 900 * flightT * flightT) / flightT - Math.tan(angle) * 40,
      inWater: false, dip: 0,
    };
    this.castBand = bandOf(landX);
    this.state = 'flight';
    this.emit('cast');
  }

  landBobber() {
    this.bobber.inWater = true;
    this.bobber.y = LAKE.waterY;
    this.state = 'wait';
    const speed = BAIT_SPEED[this.gear.bait];
    this.waitTimer = range(this.rng, 2.2, 5.2) * speed;
    this.nibblesLeft = Math.floor(range(this.rng, 0, 3.4));
    this.nibbleTimer = range(this.rng, 1.0, 2.2) * speed;
    this.emit('plop', { x: this.bobber.x });
    const bandName = { near: 'the shallows', mid: 'mid-water', far: 'the far band' }[this.castBand];
    this.say(`Cast into ${bandName}. Watch the bobber…`);
  }

  rollBitingFish() {
    const band = this.castBand;
    const candidates = SPECIES.filter((s) => s.spots.includes(this.spot) && s.bands.includes(band));
    const pool = candidates.length ? candidates : SPECIES.filter((s) => s.spots.includes(this.spot));
    const species = pickWeighted(this.rng, pool, (s) => {
      let w = s.rarity;
      if (s.rarity <= 5) w *= BAIT_RARE[this.gear.bait];
      if (this.isDusk) w *= s.duskBoost;
      return w;
    });
    const kg = Math.round(range(this.rng, species.weight[0], species.weight[1]) * 100) / 100;
    return { species, kg, value: fishValue(species, kg) };
  }

  startBite() {
    this.bitingFish = this.rollBitingFish();
    this.state = 'bite';
    this.biteTimer = ROD_HOOK_WINDOW[this.gear.rod];
    this.bobber.dip = 1;
    // the interested shadow lunges the last stretch to the bobber
    const near = [...this.shadows].sort((a, b) => Math.abs(a.x - this.bobber.x) - Math.abs(b.x - this.bobber.x))[0];
    if (near) { near.interested = true; near.x = this.bobber.x - 10; near.y = LAKE.waterY + 24; }
    this.emit('bite', { x: this.bobber.x });
    this.say('IT PLUNGES! Hook it — NOW!');
  }

  // The one action button / Space / click, meaning depends on state.
  pressAction() {
    if (this.paused || this.dayOver) return;
    if (this.overlay === 'catch') { this.closeCatch(); return; }
    if (this.overlay) return;
    if (this.state === 'title') { this.startDay(); return; }
    if (this.state === 'aim') { this.beginCharge(); return; }
    if (this.state === 'wait') {
      // Hooking on a nibble: mostly scares the fish.
      if (this.nibbleTimer < 0.35 && this.nibblesLeft >= 0) {
        this.emit('splash', { x: this.bobber.x });
        if (this.rng() < 0.18) {
          this.bitingFish = this.rollBitingFish();
          if (this.bitingFish.species.key !== 'minnow') {
            this.bitingFish = { species: speciesByKey('minnow'), kg: 0.12, value: 3 };
          }
          this.startFight(true);
          this.say('A lucky snatch — a minnow on the nibble!');
        } else {
          this.say('Too eager — that was only a nibble. The fish drifts off.', true);
          this.resetToAim();
        }
      } else {
        this.say('Not yet… wait for the plunge.', true);
      }
      return;
    }
    if (this.state === 'bite') {
      // Hooking in the first blink of the window is a perfect hook:
      // the fish starts the fight already a fifth of the way home.
      const window = ROD_HOOK_WINDOW[this.gear.rod];
      const perfect = this.biteTimer > window - 0.28;
      this.startFight(false, perfect);
      return;
    }
    if (this.state === 'fight') { this.reelHeld = true; return; }
  }

  releaseAction() {
    if (this.state === 'aim' && this.charging) { this.releaseCast(); return; }
    if (this.state === 'fight') this.reelHeld = false;
  }

  startFight(lucky, perfect = false) {
    const fish = this.bitingFish;
    this.state = 'fight';
    this.fight = {
      species: fish.species, kg: fish.kg, value: fish.value,
      progress: lucky ? 0.25 : perfect ? 0.2 : 0.06,
      tension: 42,
      perfect,
      dart: 0, dartTimer: range(this.rng, 1.2, 2.2), dartDur: 0,
      redTime: 0, slackTime: 0,
      x: this.bobber.x, thrash: 0,
      startX: this.bobber.x,
    };
    this.emit('hook', { x: this.bobber.x });
    this.say(perfect
      ? `PERFECT HOOK! Something ${fish.kg >= 2 ? 'heavy' : 'lively'} is already tiring — reel it home!`
      : `Hooked! Something ${fish.kg >= 2 ? 'heavy' : 'lively'} is on — hold to reel, ride the darts!`);
  }

  endFight(caught, reason) {
    const fight = this.fight;
    this.fight = null;
    this.reelHeld = false;
    if (!caught) {
      this.escaped++;
      this.emit(reason === 'snap' ? 'snap' : 'escape', { x: fight ? fight.x : this.bobber.x });
      this.say(reason === 'snap'
        ? 'SNAP! The line gave up before the fish did.'
        : 'It shook free in the slack. Keep some tension on.', true);
      this.resetToAim();
      return;
    }
    const entry = { species: fight.species, kg: fight.kg, value: fight.value };
    this.creel.push(entry);
    this.totalCaught++;
    const prev = this.log.get(fight.species.key);
    const isNew = !prev;
    const isRecord = prev ? fight.kg > prev.bestKg : false;
    this.log.set(fight.species.key, {
      count: (prev ? prev.count : 0) + 1,
      bestKg: Math.max(prev ? prev.bestKg : 0, fight.kg),
      bestValue: Math.max(prev ? prev.bestValue : 0, fight.value),
    });
    if (!this.bestCatch || fight.value > this.bestCatch.value) this.bestCatch = entry;
    this.lastCatch = { ...entry, isNew, isRecord };
    this.state = 'landed';
    this.overlay = 'catch';
    this.emit('landed', { x: LAKE.dockX + 60, rare: fight.species.rarity <= 5 });
    this.say(`Landed a ${fight.species.name} — ${fight.kg.toFixed(2)} kg, worth ${fight.value}c!`);
  }

  closeCatch() {
    this.overlay = null;
    this.resetToAim();
  }

  resetToAim() {
    this.state = 'aim';
    this.bitingFish = null;
    this.fight = null;
    this.stageHold = false;
    this.bobber = { x: LAKE.rodTip.x, y: LAKE.rodTip.y, vx: 0, vy: 0, inWater: false, dip: 0 };
    for (const s of this.shadows) s.interested = false;
  }

  reelIn() {
    if (this.state === 'wait' || this.state === 'bite') {
      this.say('Reeled in empty. Cast again when ready.');
      this.resetToAim();
    }
  }

  // ---- shop --------------------------------------------------------------

  sellCreel() {
    if (!this.creel.length) return 0;
    const total = this.creelValue;
    this.coins += total;
    this.totalEarned += total;
    this.totalSold += this.creel.length;
    this.creel = [];
    this.emit('coin');
    this.say(`Sold the creel for ${total}c. The ledger smiles.`);
    return total;
  }

  buy(itemId) {
    const item = SHOP.find((i) => i.id === itemId);
    if (!item || this.owned.has(itemId)) return false;
    const [kind, tier] = Object.entries(item.tier)[0];
    if (this.gear[kind] >= tier) return false;
    if (this.coins < item.price) {
      this.emit('denied');
      this.say(`Not enough coins for the ${item.name} — sell some fish first.`, true);
      return false;
    }
    this.coins -= item.price;
    this.owned.add(itemId);
    this.gear[kind] = tier;
    this.emit('buy');
    this.say(`${item.name} is yours. ${item.desc}`);
    return true;
  }

  openShop() {
    if (this.state === 'title' || this.dayOver) return;
    if (this.state === 'fight' || this.state === 'bite') {
      this.say('Not mid-fight! Land it first.', true);
      return;
    }
    this.overlay = this.overlay === 'shop' ? null : 'shop';
  }

  // ---- the day's worth -----------------------------------------------------

  daySummary() {
    const speciesSeen = this.log.size;
    const worth = this.totalEarned + this.creelValue;
    let grade = 'D';
    if (worth >= 320) grade = 'S';
    else if (worth >= 210) grade = 'A';
    else if (worth >= 130) grade = 'B';
    else if (worth >= 70) grade = 'C';
    const lines = [...this.log.entries()].map(([key, rec]) => {
      const s = speciesByKey(key);
      return { name: s.name, count: rec.count, bestKg: rec.bestKg };
    }).sort((a, b) => b.count - a.count);
    return {
      caught: this.totalCaught, escaped: this.escaped, speciesSeen,
      earned: this.totalEarned, creelValue: this.creelValue, worth,
      best: this.bestCatch, grade, lines,
    };
  }

  endDay() {
    this.dayOver = true;
    this.overlay = 'summary';
    this.state = 'aim';
    this.emit('dusk');
    this.say('Dusk settles. Time to read the ledger.');
  }

  // ---- simulation ------------------------------------------------------------

  update(dt) {
    this.time += dt;
    // ambient shadows always swim
    for (const s of this.shadows) {
      s.phase += dt * 2.2;
      if (s.interested && (this.state === 'wait' || this.state === 'bite')) {
        const dx = this.bobber.x - s.x;
        s.x += Math.sign(dx) * Math.min(Math.abs(dx), 55 * dt);
        s.y += ((LAKE.waterY + 26) - s.y) * Math.min(1, dt * 2);
      } else {
        s.x += s.vx * dt;
        s.y += Math.sin(s.phase) * 4 * dt;
        if (s.x < 280) { s.x = 280; s.vx = Math.abs(s.vx); }
        if (s.x > 930) { s.x = 930; s.vx = -Math.abs(s.vx); }
      }
    }
    if (this.state === 'title' || this.paused || this.dayOver) return;
    if (this.overlay === 'shop' || this.overlay === 'help') return; // clock holds in the shop

    this.dayT += dt / DAY_SECONDS;
    if (this.isDusk && !this.duskAnnounced) {
      this.duskAnnounced = true;
      this.emit('dusk');
      this.say('Dusk. The bass wake — and something silver falls with the light…');
    }
    if (this.dayT >= 1) { this.dayT = 1; this.endDay(); return; }

    if (this.charging) {
      this.power += this.powerDir * dt * 130;
      if (this.power >= 100) { this.power = 100; this.powerDir = -1; }
      if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
    }

    if (this.state === 'flight') {
      this.bobber.vy += 900 * dt;
      this.bobber.x += this.bobber.vx * dt;
      this.bobber.y += this.bobber.vy * dt;
      if (this.bobber.y >= LAKE.waterY && this.bobber.vy > 0) this.landBobber();
    } else if (this.state === 'wait') {
      this.bobber.dip = Math.max(0, this.bobber.dip - dt * 3);
      // a shadow takes an interest as the wait runs down
      if (this.waitTimer < 2.4 && !this.shadows.some((s) => s.interested)) {
        const near = [...this.shadows].sort((a, b) => Math.abs(a.x - this.bobber.x) - Math.abs(b.x - this.bobber.x))[0];
        if (near) near.interested = true;
      }
      if (this.nibblesLeft > 0) {
        this.nibbleTimer -= dt;
        if (this.nibbleTimer <= 0) {
          this.nibblesLeft--;
          this.bobber.dip = 0.45;
          this.emit('nibble', { x: this.bobber.x });
          this.nibbleTimer = range(this.rng, 0.9, 1.9);
        }
      }
      this.waitTimer -= dt;
      if (this.waitTimer <= 0) this.startBite();
    } else if (this.state === 'bite') {
      this.bobber.dip = 1;
      // staged screenshots hold the plunge mid-window so the frame
      // always shows the bite, the splash and the closing window
      if (!this.stageHold) this.biteTimer -= dt;
      if (this.biteTimer <= 0) {
        this.say('Gone. It spat the hook and took the bait with it.', true);
        this.emit('escape', { x: this.bobber.x });
        this.escaped++;
        this.resetToAim();
      }
    } else if (this.state === 'fight') {
      this.updateFight(dt);
    }
  }

  updateFight(dt) {
    const f = this.fight;
    if (this.stageHold) {
      // Screenshot staging holds the fight in its most readable frame:
      // tension breathing in the green, a dart running, fish thrashing.
      f.thrash += dt * 6;
      f.tension = 57 + Math.sin(this.time * 2.2) * 9;
      f.dart = 1;
      f.dartDur = 1;
      const homeX = LAKE.dockX + 96;
      f.x = f.startX + (homeX - f.startX) * f.progress + 18;
      return;
    }
    const strength = f.species.fight * (0.75 + Math.min(0.6, f.kg / 6));
    f.thrash += dt * (4 + strength * 4);
    // darts: the fish runs left or right; steer with it to ride the run
    f.dartTimer -= dt;
    if (f.dartTimer <= 0 && f.dartDur <= 0) {
      f.dart = this.rng() < 0.5 ? -1 : 1;
      f.dartDur = range(this.rng, 0.6, 1.1);
      this.emit('dart', { dir: f.dart });
    }
    let dartLoad = 0;
    if (f.dartDur > 0) {
      f.dartDur -= dt;
      const riding = this.steer === f.dart;
      dartLoad = riding ? 4 : 26 * strength;
      if (riding) f.progress += 0.02 * dt;
      if (f.dartDur <= 0) { f.dart = 0; f.dartTimer = range(this.rng, 1.1, 2.4) / (0.7 + strength * 0.5); }
    }
    const lineMult = LINE_TENSION[this.gear.line];
    if (this.reelHeld) {
      f.tension += (20 * strength + dartLoad) * lineMult * dt;
      const zone = f.tension < 30 ? 0.35 : f.tension <= 80 ? 1 : 0.55;
      f.progress += 0.085 * NET_RATE[this.gear.net] * zone * dt * (1.15 - strength * 0.35);
      this.emit('reel');
    } else {
      f.tension -= 26 * dt;
      f.progress -= 0.006 * strength * dt;
    }
    f.tension += dartLoad * 0.4 * dt * (this.reelHeld ? 0 : 1);
    f.tension = Math.max(0, Math.min(118, f.tension));
    f.progress = Math.max(0, Math.min(1, f.progress));
    // fish position: drawn toward the dock as it tires, offset by darts
    const homeX = LAKE.dockX + 96;
    f.x = f.startX + (homeX - f.startX) * f.progress + f.dart * 26 * Math.min(1, f.dartDur);
    if (f.tension > 100) {
      f.redTime += dt;
      if (f.redTime > 0.35) { this.endFight(false, 'snap'); return; }
    } else f.redTime = Math.max(0, f.redTime - dt * 2);
    if (f.tension < 6) {
      f.slackTime += dt;
      if (f.slackTime > 2.0) { this.endFight(false, 'slack'); return; }
    } else f.slackTime = 0;
    if (f.progress >= 1) this.endFight(true);
  }

  // ---- staging helpers (used by shots.js to reach honest mid-game frames) ----

  stageCast(power = 68, angle = 30) {
    if (this.state === 'title') this.startDay();
    this.aimAngle = angle;
    this.castWith(power, angle);
    for (let i = 0; i < 200 && this.state === 'flight'; i++) this.update(1 / 60);
  }

  stageBite(speciesKey) {
    if (this.state !== 'wait') this.stageCast();
    this.bitingFish = this.rollBitingFish();
    if (speciesKey) {
      const species = speciesByKey(speciesKey);
      const kg = Math.round(((species.weight[0] + species.weight[1]) / 2) * 100) / 100;
      this.bitingFish = { species, kg, value: fishValue(species, kg) };
    }
    this.state = 'bite';
    this.biteTimer = ROD_HOOK_WINDOW[this.gear.rod];
    this.bobber.dip = 1;
    const near = this.shadows[0];
    if (near) { near.interested = true; near.x = this.bobber.x - 16; near.y = LAKE.waterY + 24; near.size = 76; }
  }

  stageFight(speciesKey, progress = 0.45) {
    this.stageBite(speciesKey);
    this.startFight(false);
    this.stageHold = true;
    this.fight.progress = progress;
    this.fight.tension = 57;
    this.fight.dart = 1;
    this.fight.dartDur = 1;
    this.steer = 1;
    this.reelHeld = true;
    const homeX = LAKE.dockX + 96;
    this.fight.x = this.fight.startX + (homeX - this.fight.startX) * progress + 18;
  }

  stageCatch(speciesKey) {
    this.stageFight(speciesKey, 0.97);
    this.fight.progress = 1;
    this.endFight(true);
  }
}
