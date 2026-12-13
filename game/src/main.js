// Stillwater Ledger boot: wires the run, renderer, input and sound,
// keeps every HUD chip honest, and runs the frame loop.

import { Run, LAKE } from './world.js';
import { Renderer, fishSvg } from './render.js';
import { SoundBank } from './audio.js';
import { bindInput } from './input.js';
import { stageShot, runAutotest } from './shots.js';
import { SPECIES, SPOTS, SPOT_ORDER, SHOP, GEAR_NAMES, clockLabel, phaseName } from './config.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const run = new Run(seed);
const renderer = new Renderer(document.getElementById('lake'));
const sound = new SoundBank();
window.__stillwater = run;

const el = (id) => document.getElementById(id);
const ui = {
  clock: el('chip-clock'), sunfill: el('sunfill'), coins: el('chip-coins'),
  caught: el('chip-caught'), creel: el('chip-creel'), best: el('chip-best'),
  toast: el('toast'), status: el('status'),
  action: el('btn-action'), hint: el('hint'),
  meterWrap: el('meter-wrap'), meterLabel: el('meter-label'), meterFill: el('meter-fill'),
  meterZone: el('meter-zone'), meterNeedle: el('meter-needle'), meterSub: el('meter-sub'),
  progressWrap: el('progress-wrap'), progressFill: el('progress-fill'),
  spotTabs: el('spot-tabs'), spotDesc: el('spot-desc'),
  logRows: el('log-rows'), logCount: el('log-count'), logFoot: el('log-foot'),
  tackleRows: el('tackle-rows'),
  overlays: {
    title: el('overlay-title'), catch: el('overlay-catch'), shop: el('overlay-shop'),
    summary: el('overlay-summary'), help: el('overlay-help'), pause: el('overlay-pause'),
  },
};

let toastTimer = 0;
let lastLogHtml = '';
let lastShopHtml = '';
let lastTackleHtml = '';
let lastSummaryHtml = '';
let reelClickAt = 0;

function showToast(text, bad = false) {
  ui.toast.textContent = text;
  ui.toast.className = 'show' + (bad ? ' bad' : '');
  toastTimer = 3.4;
  ui.status.textContent = text;
}

function refreshSpots() {
  ui.spotTabs.innerHTML = SPOT_ORDER.map((key) =>
    `<button class="spot-tab${run.spot === key ? ' active' : ''}" data-spot="${key}">${SPOTS[key].key} · ${SPOTS[key].name}</button>`).join('');
  ui.spotDesc.textContent = SPOTS[run.spot].desc;
  for (const btn of ui.spotTabs.querySelectorAll('.spot-tab')) {
    btn.addEventListener('click', () => { sound.ensure(); run.setSpot(btn.dataset.spot); });
  }
}

function refreshLog() {
  const rows = SPECIES.map((s) => {
    const rec = run.log.get(s.key);
    if (!rec) return `<div class="log-row unseen"><span class="dot" style="background:${s.body}"></span><span class="lname">${s.name}</span><span class="lbest">not yet met</span></div>`;
    return `<div class="log-row"><span class="dot" style="background:${s.body}"></span><span class="lname">${s.name}</span><span class="lcount">×${rec.count}</span><span class="lbest">best ${rec.bestKg.toFixed(2)} kg</span></div>`;
  }).join('');
  if (rows !== lastLogHtml) { ui.logRows.innerHTML = rows; lastLogHtml = rows; }
  ui.logCount.textContent = `${run.log.size} of ${SPECIES.length} species`;
  const worth = run.totalEarned + run.creelValue;
  ui.logFoot.innerHTML = `Creel: <b>${run.creel.length} fish · ${run.creelValue}c</b><br>Day's worth so far: <b>${worth}c</b>${run.bestCatch ? `<br>Best: ${run.bestCatch.species.name} · ${run.bestCatch.value}c` : ''}`;
}

function refreshTackle() {
  const html = ['rod', 'bait', 'line', 'net'].map((kind) =>
    `<div class="tackle-row"><span>${kind.toUpperCase()}</span><b>${GEAR_NAMES[kind][run.gear[kind]]}</b></div>`).join('');
  if (html !== lastTackleHtml) { ui.tackleRows.innerHTML = html; lastTackleHtml = html; }
}

function refreshShop() {
  el('shop-coins').textContent = `${run.coins} coins`;
  const sellBtn = el('btn-sell');
  sellBtn.disabled = run.creel.length === 0;
  sellBtn.textContent = run.creel.length
    ? `Sell the creel — ${run.creel.length} fish for ${run.creelValue}c`
    : 'Creel is empty — catch something first';
  // the next tier up in each kind gets a NEXT tag, so the eye finds
  // the upgrade path without reading every row
  const nextIds = new Set();
  for (const kind of ['rod', 'bait', 'line', 'net']) {
    const next = SHOP.find((i) => Object.keys(i.tier)[0] === kind && run.gear[kind] < Object.values(i.tier)[0]);
    if (next) nextIds.add(next.id);
  }
  const html = SHOP.map((item) => {
    const [kind, tier] = Object.entries(item.tier)[0];
    const owned = run.gear[kind] >= tier;
    const afford = run.coins >= item.price;
    const buyCell = owned
      ? '<b class="yours">✓ Yours</b>'
      : `<span class="buy-cell"><button class="buy-btn" data-buy="${item.id}" ${afford ? '' : 'disabled'}>${item.price}c</button>${afford ? '' : `<small class="need">need ${item.price - run.coins}c more</small>`}</span>`;
    return `<div class="shop-row${owned ? ' owned' : ''}"><div class="grow"><span class="shop-kind">${item.kind}</span>${nextIds.has(item.id) ? ' <span class="next-tag">NEXT</span>' : ''}<br><b>${item.name}</b><small>${item.desc}</small></div>${buyCell}</div>`;
  }).join('');
  if (html !== lastShopHtml) {
    el('shop-items').innerHTML = html;
    lastShopHtml = html;
    for (const btn of el('shop-items').querySelectorAll('[data-buy]')) {
      btn.addEventListener('click', () => { run.buy(btn.dataset.buy); refreshShop(); });
    }
  }
}

function rarityStars(species) {
  const r = species.rarity;
  const n = r >= 20 ? 1 : r >= 12 ? 2 : r >= 8 ? 3 : r >= 3 ? 4 : 5;
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function sizeClass(c) {
  const [lo, hi] = c.species.weight;
  const frac = (c.kg - lo) / (hi - lo);
  return frac >= 0.9 ? 'Whopper class' : frac >= 0.66 ? 'Trophy class' : frac >= 0.33 ? 'Fair class' : 'Small class';
}

function refreshCatch() {
  const c = run.lastCatch;
  if (!c) return;
  el('catch-kicker').textContent = c.isNew ? 'NEW SPECIES FOR THE LEDGER!' : c.isRecord ? 'A NEW PERSONAL BEST!' : 'LANDED!';
  el('catch-fish').innerHTML = fishSvg(c.species);
  el('catch-name').textContent = c.species.name;
  el('catch-badge').textContent = `${rarityStars(c.species)} · ${sizeClass(c)}`;
  el('catch-stats').innerHTML =
    `<div class="stat-box"><b>${c.kg.toFixed(2)} kg</b><span>WEIGHT</span></div>` +
    `<div class="stat-box"><b>${c.value}c</b><span>VALUE</span></div>` +
    `<div class="stat-box"><b>×${run.log.get(c.species.key).count}</b><span>IN THE LOG</span></div>`;
  el('catch-note').textContent = c.species.note;
}

function refreshSummary() {
  const s = run.daySummary();
  const html =
    `<div class="summary-total"><span class="grade-badge">${s.grade}</span> Day's worth: ${s.worth}c</div>` +
    `<div class="summary-grid">` +
    `<div class="summary-line"><span>Fish landed</span><b>${s.caught}</b></div>` +
    `<div class="summary-line"><span>Fish lost</span><b>${s.escaped}</b></div>` +
    `<div class="summary-line"><span>Species met</span><b>${s.speciesSeen} / ${SPECIES.length}</b></div>` +
    `<div class="summary-line"><span>Sold for</span><b>${s.earned}c</b></div>` +
    `<div class="summary-line"><span>Still in creel</span><b>${s.creelValue}c</b></div>` +
    `<div class="summary-line"><span>Best fish</span><b>${s.best ? `${s.best.species.name} · ${s.best.value}c` : '—'}</b></div>` +
    `</div>` +
    s.lines.map((l) => `<div class="summary-line"><span>${l.name}</span><span>×${l.count} · best ${l.bestKg.toFixed(2)} kg</span></div>`).join('') +
    `<p class="fine">The ledger closes. Tomorrow the lake refills its secrets.</p>`;
  if (html !== lastSummaryHtml) { el('summary-body').innerHTML = html; lastSummaryHtml = html; }
}

function refreshOverlays() {
  ui.overlays.title.classList.toggle('hidden', run.state !== 'title');
  ui.overlays.catch.classList.toggle('hidden', run.overlay !== 'catch');
  ui.overlays.shop.classList.toggle('hidden', run.overlay !== 'shop');
  ui.overlays.summary.classList.toggle('hidden', run.overlay !== 'summary');
  ui.overlays.help.classList.toggle('hidden', run.overlay !== 'help');
  ui.overlays.pause.classList.toggle('hidden', !run.paused);
  if (run.overlay === 'catch') refreshCatch();
  if (run.overlay === 'shop') refreshShop();
  if (run.overlay === 'summary') refreshSummary();
}

function refreshActionBar() {
  const inFight = run.state === 'fight';
  ui.progressWrap.classList.toggle('hidden', !inFight);
  ui.meterWrap.classList.toggle('hidden', inFight && false);
  if (inFight && run.fight) {
    const f = run.fight;
    ui.action.textContent = run.reelHeld ? 'REELING…' : 'HOLD TO REEL';
    ui.action.className = 'action-btn reel';
    ui.action.disabled = false;
    ui.meterLabel.textContent = 'LINE TENSION';
    ui.meterFill.style.width = `${Math.min(100, f.tension)}%`;
    ui.meterFill.className = 'tension' + (f.tension > 82 ? ' danger' : f.tension > 65 ? ' warn' : '');
    ui.meterFill.id = 'meter-fill';
    ui.meterZone.style.display = 'block';
    ui.meterZone.style.left = '30%';
    ui.meterZone.style.width = '50%';
    ui.meterNeedle.style.display = 'none';
    ui.meterSub.textContent = f.tension > 82
      ? 'RED! Ease off or the line snaps!'
      : f.tension < 12 ? 'Too slack — it will shake free. Reel!'
      : f.dart !== 0 ? `It darts ${f.dart < 0 ? '◀ LEFT — hold ←' : 'RIGHT ▶ — hold →'}!`
      : f.perfect && f.progress < 0.35 ? 'Perfect hook! It starts tired — keep the green.'
      : 'Green reels fastest. Ease off before the red.';
    ui.progressFill.style.width = `${Math.round(f.progress * 100)}%`;
    ui.hint.textContent = 'Hold Space / mouse to reel · ← → ride the darts';
    return;
  }
  ui.meterZone.style.display = 'none';
  ui.meterFill.className = '';
  ui.meterFill.id = 'meter-fill';
  if (run.state === 'bite') {
    ui.action.textContent = 'HOOK IT!';
    ui.action.className = 'action-btn hook';
    ui.action.disabled = false;
    ui.meterLabel.textContent = 'HOOK WINDOW';
    ui.meterFill.style.width = `${Math.max(0, run.biteTimer / 1.3 * 100)}%`;
    ui.meterSub.textContent = 'The bobber plunged — set the hook before it spits!';
    ui.hint.textContent = 'Space / click — NOW';
  } else if (run.state === 'wait') {
    ui.action.textContent = 'WAITING…';
    ui.action.className = 'action-btn';
    ui.action.disabled = false;
    ui.meterLabel.textContent = 'THE BOBBER';
    ui.meterFill.style.width = `${Math.round(run.bobber.dip * 100)}%`;
    ui.meterSub.textContent = run.bobber.dip > 0.2 ? 'A nibble… a lie. Wait for the plunge.' : 'Still water. Watch for the shadow, then the plunge.';
    ui.hint.textContent = 'Hook only on the plunge · X reels in';
  } else if (run.state === 'flight') {
    ui.action.textContent = 'CASTING…';
    ui.action.className = 'action-btn';
    ui.action.disabled = true;
    ui.meterLabel.textContent = 'CAST POWER';
    ui.meterSub.textContent = 'Out it goes…';
    ui.hint.textContent = '';
  } else if (run.state === 'landed') {
    ui.action.textContent = 'LANDED!';
    ui.action.className = 'action-btn reel';
    ui.action.disabled = false;
    ui.meterLabel.textContent = 'THE CATCH';
    ui.meterFill.style.width = '100%';
    ui.meterSub.textContent = 'Into the creel it goes.';
    ui.hint.textContent = 'Space to keep fishing';
  } else {
    ui.action.textContent = run.charging ? 'RELEASE!' : 'CAST';
    ui.action.className = 'action-btn';
    ui.action.disabled = run.state === 'title';
    ui.meterLabel.textContent = 'CAST POWER';
    ui.meterFill.style.width = `${Math.round(run.power)}%`;
    ui.meterNeedle.style.display = run.charging ? 'block' : 'none';
    ui.meterNeedle.style.left = `${run.power}%`;
    ui.meterSub.textContent = run.charging
      ? `${Math.round(run.power)}% — ${run.power < 40 ? 'the shallows' : run.power < 75 ? 'mid-water' : 'the far band'}`
      : 'hold Space or mouse to charge — release to cast';
    ui.hint.textContent = `Aim ${Math.round(run.aimAngle)}° · ${SPOTS[run.spot].name} · ${phaseName(run.dayT)}`;
  }
}

function refreshHud() {
  ui.clock.textContent = clockLabel(run.dayT);
  ui.sunfill.style.width = `${Math.round(run.dayT * 100)}%`;
  ui.coins.textContent = String(run.coins);
  ui.caught.textContent = String(run.totalCaught);
  ui.creel.textContent = `${run.creelValue}c`;
  ui.best.textContent = run.bestCatch ? `${run.bestCatch.value}c` : '—';
  refreshLog();
  refreshTackle();
  refreshOverlays();
  refreshActionBar();
}

function handleEvents() {
  for (const ev of run.drainEvents()) {
    if (ev.type === 'toast') showToast(ev.text, ev.bad);
    else if (ev.type === 'cast') sound.cast();
    else if (ev.type === 'plop') { sound.plop(); renderer.burst(ev.x, LAKE.waterY); }
    else if (ev.type === 'nibble') { sound.nibble(); renderer.burst(ev.x, LAKE.waterY, 'ripple'); }
    else if (ev.type === 'bite') { sound.bite(); renderer.burst(ev.x, LAKE.waterY, 'big'); }
    else if (ev.type === 'hook') { sound.hook(); renderer.burst(ev.x, LAKE.waterY, 'big'); }
    else if (ev.type === 'splash') { sound.splash(); renderer.burst(ev.x, LAKE.waterY); }
    else if (ev.type === 'snap') { sound.snap(); renderer.burst(ev.x, LAKE.waterY); }
    else if (ev.type === 'escape') { sound.escape(); renderer.burst(ev.x, LAKE.waterY); }
    else if (ev.type === 'landed') { sound.landed(ev.rare); renderer.burst(ev.x, LAKE.waterY - 40, 'big'); }
    else if (ev.type === 'coin') sound.coin();
    else if (ev.type === 'buy') sound.buy();
    else if (ev.type === 'denied') sound.denied();
    else if (ev.type === 'dusk') sound.dusk();
    else if (ev.type === 'spot') { refreshSpots(); sound.plop(); }
    else if (ev.type === 'reel') {
      const now = performance.now();
      if (now - reelClickAt > 90) { reelClickAt = now; sound.reelTick(); }
    }
  }
}

const input = bindInput(run, document.getElementById('lake'), {
  actionDown: () => { sound.ensure(); run.pressAction(); },
  actionUp: () => run.releaseAction(),
  toggleShop: () => { sound.ensure(); run.openShop(); },
  toggleHelp: () => { run.overlay = run.overlay === 'help' ? null : 'help'; },
  togglePause: () => { if (run.state !== 'title') run.paused = !run.paused; },
  toggleSound: () => {
    sound.enabled = !sound.enabled;
    el('btn-sound').textContent = sound.enabled ? 'Sound: on' : 'Sound: off';
  },
  restart: () => { run.startDay(); refreshSpots(); },
});

ui.action.addEventListener('pointerdown', (e) => { e.preventDefault(); sound.ensure(); run.pressAction(); });
ui.action.addEventListener('pointerup', () => run.releaseAction());
el('btn-start').addEventListener('click', () => { sound.ensure(); run.startDay(); refreshSpots(); });
el('btn-catch-ok').addEventListener('click', () => run.closeCatch());
el('btn-shop').addEventListener('click', () => { sound.ensure(); run.openShop(); });
el('btn-shop-close').addEventListener('click', () => { run.overlay = null; });
el('btn-sell').addEventListener('click', () => { run.sellCreel(); refreshShop(); });
el('btn-next-day').addEventListener('click', () => { run.startDay(); refreshSpots(); });
el('btn-pause').addEventListener('click', () => { if (run.state !== 'title') run.paused = !run.paused; });
el('btn-help').addEventListener('click', () => { run.overlay = run.overlay === 'help' ? null : 'help'; });
el('btn-help-close').addEventListener('click', () => { run.overlay = null; });
el('btn-sound').addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  el('btn-sound').textContent = sound.enabled ? 'Sound: on' : 'Sound: off';
});
el('btn-restart').addEventListener('click', () => { run.startDay(); refreshSpots(); });

refreshSpots();

const shot = params.get('shot');
if (shot) stageShot(run, shot);
if (params.get('autotest')) runAutotest(run);
refreshSpots();
refreshHud();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.poll();
  run.update(dt);
  handleEvents();
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) ui.toast.className = '';
  }
  renderer.draw(run, now);
  refreshHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
