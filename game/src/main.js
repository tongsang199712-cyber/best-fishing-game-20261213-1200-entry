// Stillwater Ledger — the glue.
//
// This module owns the page: it builds the lake, feeds it hands and
// time, paints every frame, and keeps the DOM honest — chips, meters,
// creel, species log, shop and the dusk settlement all read straight
// from the simulation, never from a second copy of the truth.

import { GEAR, SPECIES, SPOTS } from './config.js';
import { makeRng, seedFromLocation } from './random.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { render, fishSvg } from './render.js';
import { createAudio } from './audio.js';
import { applyShot, runAutotest } from './shots.js';

const canvas = document.getElementById('pond');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(makeRng(seedFromLocation()));

window.__stillwater = world;

const el = (id) => document.getElementById(id);
const els = {
  best: el('chip-best-value'),
  coins: el('chip-coins'),
  clock: el('chip-clock'),
  hint: el('hint'),
  power: el('meter-power'),
  hook: el('meter-hook'),
  tension: el('meter-tension'),
  progress: el('meter-progress'),
  hookBtn: el('btn-hook'),
  ledger: el('ledger-lines'),
  creelList: el('creel-list'),
  creelTotal: el('creel-total'),
  logList: el('log-list'),
  logCount: el('log-count'),
  soundBtn: el('btn-sound'),
  shopSellText: el('shop-sell-text'),
  shopItems: el('shop-items'),
  sellBtn: el('btn-sell'),
  duskLines: el('dusk-lines'),
  overlays: {
    title: el('overlay-title'),
    catch: el('overlay-catch'),
    shop: el('overlay-shop'),
    dusk: el('overlay-dusk'),
    pause: el('overlay-pause'),
  },
};

let panelSignature = '';
let catchShownFor = null;
let reelTickIn = 0;

function starsText(n) {
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function fillCatchCard() {
  const caught = world.lastCatch;
  if (!caught || catchShownFor === caught) return;
  catchShownFor = caught;
  const species = world.speciesById(caught.species);
  el('catch-fish').innerHTML = fishSvg(species);
  el('catch-name').textContent = caught.name;
  el('catch-stars').textContent = starsText(caught.stars);
  el('catch-facts').textContent = `${caught.kg.toFixed(2)} kg · ${caught.size} · worth ${caught.coins}c`;
  el('catch-note').textContent = species.note;
  el('catch-banner').textContent = world.fight && world.fight.perfect ? 'PERFECT HOOK — LANDED' : 'LANDED';
}

function shopItemRow(item) {
  const state = world.gearState(item);
  const row = document.createElement('div');
  row.className = 'shop-item';
  const left = document.createElement('div');
  const name = document.createElement('div');
  name.className = 'gear-name';
  name.textContent = item.name;
  const tag = document.createElement('span');
  tag.className = 'tag';
  if (state === 'owned') { tag.classList.add('owned'); tag.textContent = 'OWNED'; }
  else if (state === 'locked') { tag.classList.add('short'); tag.textContent = 'LOCKED'; }
  else { tag.classList.add('next'); tag.textContent = 'NEXT'; }
  name.appendChild(tag);
  const desc = document.createElement('div');
  desc.className = 'gear-desc';
  desc.textContent = item.desc;
  left.append(name, desc);
  const right = document.createElement('div');
  right.className = 'gear-state';
  if (state === 'owned') {
    right.textContent = 'In your kit';
  } else if (state === 'locked') {
    right.textContent = 'After Fiberglass Rod';
  } else {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = `Buy · ${item.price}c`;
    btn.disabled = state === 'short';
    btn.addEventListener('click', () => {
      if (world.buyGear(item.id)) renderShop();
    });
    right.appendChild(btn);
    if (state === 'short') {
      const need = document.createElement('div');
      need.textContent = `Need ${item.price - world.coins}c more`;
      right.appendChild(need);
    }
  }
  row.append(left, right);
  return row;
}

function renderShop() {
  const n = world.creel.length;
  const total = world.creelValue();
  els.shopSellText.textContent = n === 0
    ? 'Creel is empty — nothing to sell yet.'
    : `Sell ${n} fish for ${total}c`;
  els.sellBtn.disabled = n === 0;
  els.shopItems.replaceChildren(...GEAR.map(shopItemRow));
}

function fillDusk() {
  const l = world.ledger();
  const best = l.best ? `${l.best.name} (${l.best.kg.toFixed(2)} kg, ${l.best.coins}c)` : 'none — the lake kept its secrets';
  els.duskLines.innerHTML = [
    `Casts thrown: <b>${l.casts}</b>`,
    `Fish landed: <b>${l.caught}</b> · escaped: <b>${l.escaped}</b> · bites missed: <b>${l.missed}</b>`,
    `Species found: <b>${l.speciesFound} of 8</b>`,
    `Best fish: <b>${best}</b>`,
    `Coins banked: <b>${l.coins}c</b> · creel unsold: <b>${l.creelValue}c</b>`,
    `<span class="total">The day was worth ${l.dayValue}c</span>`,
  ].join('<br>');
}

function syncPanels() {
  const l = world.ledger();
  const signature = [l.casts, l.caught, l.escaped, l.missed, l.creelCount, l.creelValue, l.coins, l.speciesFound].join('|');
  if (signature === panelSignature) return;
  panelSignature = signature;
  els.ledger.innerHTML = [
    `Casts: <b>${l.casts}</b> · Landed: <b>${l.caught}</b>`,
    `Escaped: <b>${l.escaped}</b> · Missed bites: <b>${l.missed}</b>`,
    `Banked: <b>${l.coins}c</b> · Creel: <b>${l.creelValue}c</b>`,
    `<span class="total">Day value so far: ${l.dayValue}c</span>`,
  ].join('<br>');
  els.creelTotal.textContent = `${l.creelValue}c`;
  els.creelList.innerHTML = world.creel.length === 0
    ? '<li class="dim">Empty — the first cast is yours.</li>'
    : world.creel.map((f) => `<li><span>${f.name} · ${f.kg.toFixed(2)} kg</span><span>${f.coins}c</span></li>`).join('');
  els.logCount.textContent = `${l.speciesFound} of 8`;
  els.logList.innerHTML = SPECIES.map((s) => {
    const count = world.log[s.id] ?? 0;
    return count > 0
      ? `<li><span>${s.name} ${starsText(s.stars)}</span><span>×${count}</span></li>`
      : '<li class="unknown"><span>??? — not yet met</span><span>·</span></li>';
  }).join('');
}

function syncHud() {
  els.best.textContent = world.best ? `${world.best.name} · ${world.best.coins}c` : '—';
  els.coins.textContent = `${world.coins}c`;
  els.clock.textContent = world.phaseName();
  els.hint.textContent = world.hint;
  els.power.style.width = `${Math.round(world.power * 100)}%`;
  els.hook.style.width = world.state === 'bite' ? `${Math.max(0, Math.round((world.hookLeft / world.hookTotal) * 100))}%` : '0%';
  const tension = world.fight ? world.fight.tension : 0;
  els.tension.style.width = `${Math.min(100, Math.round(tension))}%`;
  els.tension.style.background = tension > 82 ? '#ff5347' : tension > 62 ? '#ffb03a' : '#7fd08a';
  els.progress.style.width = world.fight ? `${Math.round(world.fight.progress)}%` : '0%';
  els.hookBtn.classList.toggle('hidden', world.state !== 'bite');
  document.querySelectorAll('.spot-btn').forEach((btn, i) => {
    btn.classList.toggle('active', world.spot === i);
  });
  els.overlays.title.classList.toggle('hidden', world.state !== 'title');
  els.overlays.catch.classList.toggle('hidden', world.overlay !== 'catch');
  els.overlays.shop.classList.toggle('hidden', world.overlay !== 'shop');
  els.overlays.dusk.classList.toggle('hidden', world.overlay !== 'dusk');
  els.overlays.pause.classList.toggle('hidden', !world.paused);
  if (world.overlay === 'catch') fillCatchCard();
  if (world.overlay === 'dusk') fillDusk();
  syncPanels();
}

function openShop() {
  if (world.overlay === 'catch' || world.overlay === 'dusk' || world.state === 'title') return;
  world.overlay = 'shop';
  renderShop();
}

function closeShop() {
  if (world.overlay === 'shop') world.overlay = null;
}

function togglePause() {
  world.paused = !world.paused;
}

function handlePress(action) {
  audio.unlock();
  if (action === 'spot0') world.chooseSpot(0);
  else if (action === 'spot1') world.chooseSpot(1);
  else if (action === 'spot2') world.chooseSpot(2);
  else if (action === 'shop') { if (world.overlay === 'shop') closeShop(); else openShop(); }
  else if (action === 'close') closeShop();
  else if (action === 'pause') togglePause();
  else if (action === 'sound') els.soundBtn.textContent = `Sound: ${audio.toggle() ? 'on' : 'off'} (M)`;
  else if (action === 'confirm') {
    if (world.state === 'title') world.startDay();
    else if (world.overlay === 'catch') { world.overlay = null; world.setAim('Cast again — the lake is still generous.'); }
    else if (world.overlay === 'dusk') world.newDay();
  } else if (action === 'canvas-press') {
    const x = input.pointer.x;
    const spot = x < 470 ? 0 : x < 650 ? 1 : 2;
    if (world.state === 'aim' || world.state === 'charge') world.spot = spot;
  } else if (action === 'grip-press') {
    // Space is the one-button path through the whole day: it starts
    // the day, casts, hooks, reels — and clears the catch card and
    // the dusk settlement, so a keyboard-only player never reaches
    // for the mouse mid-rhythm.
    if (world.state === 'title') world.startDay();
    else if (world.overlay === 'catch') { world.overlay = null; world.setAim('Cast again — the lake is still generous.'); }
    else if (world.overlay === 'dusk') world.newDay();
    else if (world.state === 'aim') world.beginCharge();
    else if (world.state === 'bite') world.tryHook();
    else if (world.state === 'wait') world.reelIn();
  } else if (action === 'grip-release') {
    if (world.state === 'charge') world.releaseCast();
  }
}

el('btn-start').addEventListener('click', () => { audio.unlock(); world.startDay(); });
el('btn-catch-ok').addEventListener('click', () => { world.overlay = null; world.setAim('Cast again — the lake is still generous.'); });
el('btn-shop-open').addEventListener('click', openShop);
el('btn-shop-close').addEventListener('click', closeShop);
el('btn-sell').addEventListener('click', () => { world.sellCreel(); renderShop(); });
el('btn-pause').addEventListener('click', togglePause);
el('btn-sound').addEventListener('click', () => { els.soundBtn.textContent = `Sound: ${audio.toggle() ? 'on' : 'off'} (M)`; });
el('btn-hook').addEventListener('click', () => world.tryHook());
el('btn-new-day').addEventListener('click', () => world.newDay());
document.querySelectorAll('.spot-btn').forEach((btn) => {
  btn.addEventListener('click', () => world.chooseSpot(Number(btn.dataset.spot)));
});

const params = new URLSearchParams(window.location.search);
if (params.get('autotest') === '1') {
  const result = runAutotest(world);
  document.title = result.pass
    ? `AUTOTEST PASS (${result.checks.length} checks)`
    : `AUTOTEST FAIL: ${result.failed.map((f) => `${f.name} ${f.detail}`).join('; ')}`;
} else if (params.get('shot')) {
  applyShot(world, params.get('shot'));
  if (world.overlay === 'shop') renderShop();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.refresh();
  for (const action of input.drainPresses()) handlePress(action);
  world.update(dt, input);
  for (const name of world.events.splice(0)) audio.play(name);
  if (world.state === 'fight' && input.grip && !world.paused) {
    reelTickIn -= dt;
    if (reelTickIn <= 0) { audio.reelTick(); reelTickIn = 0.09; }
  }
  render(ctx, world);
  syncHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
