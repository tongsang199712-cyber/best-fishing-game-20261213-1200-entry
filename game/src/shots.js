// Screenshot staging and the built-in self-test.
// ?shot=cover|fight|catch|shop walks the real rules forward — real
// casts, real bites, real fights — so every screenshot is an honest
// render of the game's own code mid-day.
// ?autotest=1 plays a full loop (cast, bite, hook, fight, land, sell,
// buy, dusk) with the same actions a player uses and reports the
// result in the page title for headless verification.

import { SPOTS, fishValue, speciesByKey } from './config.js';

function giveCreel(run, entries) {
  for (const [speciesKey, kg] of entries) {
    run.stageCatch(speciesKey);
    run.closeCatch();
    const last = run.creel[run.creel.length - 1];
    if (last && kg) {
      last.kg = kg;
      last.value = Math.max(1, Math.round(last.species.pricePerKg * kg));
      const rec = run.log.get(speciesKey);
      if (rec) { rec.bestKg = Math.max(rec.bestKg, kg); rec.bestValue = Math.max(rec.bestValue, last.value); }
    }
  }
}

export function stageShot(run, shot) {
  if (shot === 'cover') {
    // Mid-morning at the reeds, held on the plunge itself: bobber
    // vanished, splash flying, the fish on the line, hook window
    // closing — the whole game readable in one frame. Three fish
    // already in the log so the day reads as underway.
    run.startDay();
    run.dayT = 0.3;
    giveCreel(run, [['perch', 0.62], ['minnow', 0.14], ['perch', 0.83]]);
    run.setSpot('reeds');
    run.stageCast(64, 34);
    run.stageBite('perch');
    run.stageHold = true;
    run.biteTimer = 0.72;
    const second = run.shadows[1];
    if (second) { second.x = 545; second.y = 428; second.size = 46; second.vx = 10; }
    run.say('IT PLUNGES! Hook it — NOW!');
    return;
  }
  if (shot === 'fight') {
    // The deep channel at golden hour: a Dusk Bass mid-fight, line
    // singing in the green, dart arrows flying.
    run.startDay();
    run.dayT = 0.84;
    run.duskAnnounced = true;
    giveCreel(run, [['perch', 0.71], ['carp', 1.4]]);
    run.setSpot('deep');
    run.stageCast(88, 30);
    run.stageFight('bass', 0.55);
    run.say('Dusk Bass on! Hold the green — ride the dart ▶▶');
    return;
  }
  if (shot === 'catch') {
    // A Lantern Koi just landed at the lily pads: catch card up,
    // fish leaping by the bucket, log updated.
    run.startDay();
    run.dayT = 0.62;
    giveCreel(run, [['perch', 0.55], ['perch', 0.83], ['carp', 1.9]]);
    run.setSpot('lilies');
    run.stageCast(52, 30);
    run.stageCatch('koi');
    // a trophy-weight koi, so the catch card shows its badge at full shine
    const koi = speciesByKey('koi');
    const kg = 1.48;
    const value = fishValue(koi, kg);
    run.lastCatch.kg = kg;
    run.lastCatch.value = value;
    const landed = run.creel[run.creel.length - 1];
    if (landed) { landed.kg = kg; landed.value = value; }
    const rec = run.log.get('koi');
    if (rec) { rec.bestKg = kg; rec.bestValue = value; }
    run.bestCatch = run.lastCatch;
    run.say(`Landed a Lantern Koi — ${kg.toFixed(2)} kg, worth ${value}c!`);
    return;
  }
  if (shot === 'shop') {
    // Late afternoon: a full creel to sell and tackle worth buying.
    run.startDay();
    run.dayT = 0.7;
    giveCreel(run, [['pike', 2.6], ['carp', 2.1], ['bass', 1.7], ['perch', 0.9], ['perch', 0.4]]);
    run.coins = 68;
    // the bamboo rod is already bought, so the shop shows owned,
    // next-tier and short-of-coins states side by side
    run.owned.add('rod-bamboo');
    run.gear.rod = 1;
    run.setSpot('reeds');
    run.overlay = 'shop';
    run.say('The creel is heavy. Time to talk tackle.');
    return;
  }
  // default: title
  run.state = 'title';
}

export function runAutotest(run) {
  const results = [];
  const check = (name, ok) => results.push(`${name}:${ok ? 'ok' : 'FAIL'}`);
  const step = (n) => { for (let i = 0; i < n; i++) run.update(1 / 60); };

  run.startDay();
  check('day-starts', run.state === 'aim');
  run.stageCast(70, 32);
  check('cast-lands', run.state === 'wait' && run.bobber.inWater);
  run.waitTimer = 0.05;
  run.nibblesLeft = 0;
  step(10);
  check('bite-fires', run.state === 'bite');
  run.pressAction();
  check('hook-sets', run.state === 'fight' && !!run.fight);
  // fight autopilot: reel under 72 tension, steer with darts
  let guard = 0;
  while (run.state === 'fight' && guard < 60 * 40) {
    run.reelHeld = run.fight.tension < 72;
    run.steer = run.fight.dart;
    run.update(1 / 60);
    guard++;
  }
  check('fish-landed', run.state === 'landed' && run.totalCaught === 1);
  check('log-counted', run.log.size === 1 && run.creelValue > 0);
  run.closeCatch();
  const coinsBefore = run.coins;
  run.sellCreel();
  check('creel-sells', run.coins > coinsBefore && run.creel.length === 0);
  run.coins = 200;
  check('shop-buys', run.buy('rod-bamboo') && run.gear.rod === 1);
  run.setSpot('deep');
  check('spot-switches', run.spot === 'deep' && !!SPOTS[run.spot]);
  run.stageCast(95, 28);
  check('far-band', run.castBand === 'far');
  run.reelIn();
  check('reel-in', run.state === 'aim');
  // slack line shakes a fish free
  run.stageCast(60, 30);
  run.stageBite('perch');
  run.pressAction();
  run.reelHeld = false;
  step(60 * 4);
  check('slack-escapes', run.state === 'aim' && run.escaped >= 1);
  // red line snaps
  run.stageCast(60, 30);
  run.stageBite('pike');
  run.pressAction();
  run.reelHeld = true;
  run.steer = -run.fight.dart || 1;
  step(60 * 12);
  check('red-snaps-or-lands', run.state !== 'fight');
  // dusk ends the day with a summary
  run.dayT = 0.999;
  step(30);
  check('day-ends', run.dayOver && run.overlay === 'summary');
  const summary = run.daySummary();
  check('summary-worth', summary.worth > 0 && summary.caught >= 1);

  const text = results.join(' ');
  document.title = `AUTOTEST ${results.every((r) => r.endsWith(':ok')) ? 'PASS' : 'FAIL'} ${text}`;
  const el = document.getElementById('status');
  if (el) el.textContent = document.title;
  return text;
}
