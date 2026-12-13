// Stillwater Ledger — staged scenes and the in-page self-test.
//
// The four screenshots are staged, not lucky: each shot name freezes
// the lake at the exact moment that sells the game. The autotest then
// plays the whole loop headlessly against the simulation — cast, bite,
// hook, land, sell, buy, escape both ways, and the dusk settlement —
// so a green title means the day really can be fished end to end.

import { TIMING } from './config.js';

export function applyShot(world, name) {
  if (name === 'bite') world.stageBite();
  else if (name === 'fight') world.stageFight();
  else if (name === 'catch') world.stageCatch();
  else if (name === 'shop') world.stageShop();
  else return false;
  return true;
}

const IDLE = { grip: false, lean: 0, gripFresh: false };

function steps(world, count, input = IDLE) {
  for (let i = 0; i < count; i++) world.update(1 / 30, input);
}

function castAndWait(world, power = 0.8) {
  world.beginCharge();
  world.power = power;
  world.releaseCast();
  steps(world, 40);
  return world.state;
}

function hookNow(world, perfect = true) {
  world.biteIn = 0.01;
  steps(world, 3);
  if (world.state !== 'bite') return false;
  if (!perfect) steps(world, 16);
  world.tryHook();
  return world.state === 'fight';
}

export function runAutotest(world) {
  const checks = [];
  const check = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail });

  world.startDay();
  check('start-aim', world.state === 'aim', world.state);

  const afterCast = castAndWait(world, 0.8);
  check('cast', afterCast === 'wait' || afterCast === 'bite', afterCast);

  world.biteIn = 0.01;
  steps(world, 3);
  check('bite', world.state === 'bite', world.state);

  world.tryHook();
  check('perfect-hook', world.state === 'fight' && world.fight.perfect === true, world.state);

  let guard = 0;
  while (world.state === 'fight' && guard < 900) {
    const f = world.fight;
    world.update(1 / 30, { grip: f.tension < 65, lean: -f.dart, gripFresh: false });
    guard += 1;
  }
  check('land', world.overlay === 'catch' && world.creel.length === 1, `overlay=${world.overlay} creel=${world.creel.length}`);
  check('log', world.logCount() === 1, `found=${world.logCount()}`);

  world.overlay = null;
  world.setAim();
  const coinsBefore = world.coins;
  const sold = world.sellCreel();
  check('sell', sold > 0 && world.coins === coinsBefore + sold && world.creel.length === 0, `sold=${sold}`);

  world.coins = 100;
  check('buy', world.buyGear('rod2') === true && world.coins === 40, `coins=${world.coins}`);

  world.chooseSpot(2);
  check('spots', world.spot === 2, `spot=${world.spot}`);

  castAndWait(world, 1);
  check('far-band', world.band === 2, `band=${world.band}`);

  world.reelIn();
  check('reel-in', world.state === 'aim', world.state);

  castAndWait(world, 0.7);
  check('slack-setup', hookNow(world, false), world.state);
  guard = 0;
  while (world.state === 'fight' && guard < 600) {
    world.update(1 / 30, IDLE);
    guard += 1;
  }
  check('slack-escape', world.state === 'aim' && world.escaped >= 1, `escaped=${world.escaped}`);

  castAndWait(world, 0.7);
  hookNow(world, true);
  guard = 0;
  while (world.state === 'fight' && guard < 600) {
    world.update(1 / 30, { grip: true, lean: 0, gripFresh: false });
    guard += 1;
  }
  check('red-snap', world.state === 'aim' && world.escaped >= 2, `escaped=${world.escaped}`);

  world.dayT = TIMING.daySeconds - 0.01;
  steps(world, 3);
  const ledger = world.ledger();
  check('dusk-summary', world.overlay === 'dusk' && typeof ledger.dayValue === 'number', `overlay=${world.overlay} value=${ledger.dayValue}`);

  const failed = checks.filter((c) => !c.ok);
  return { pass: failed.length === 0, checks, failed };
}
