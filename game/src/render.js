// Canvas painting: a dawn-to-dusk lake, the dock and angler, fish
// shadows under the surface, and each species drawn to look like itself.

import { LAKE } from './world.js';
import { SPOTS } from './config.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return [Math.round(lerp(c1[0], c2[0], t)), Math.round(lerp(c1[1], c2[1], t)), Math.round(lerp(c1[2], c2[2], t))];
}
function rgb(c, a = 1) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

// Sky palettes at dawn / noon / dusk: [top, horizon, waterTop, waterDeep, hill]
const SKIES = [
  { at: 0.0, top: [255, 183, 140], horizon: [255, 224, 178], water: [96, 168, 186], deep: [38, 96, 118], hill: [88, 120, 92] },
  { at: 0.45, top: [110, 190, 235], horizon: [205, 238, 250], water: [74, 178, 205], deep: [26, 102, 138], hill: [70, 130, 84] },
  { at: 0.8, top: [150, 160, 220], horizon: [255, 205, 150], water: [70, 140, 175], deep: [24, 78, 108], hill: [60, 100, 80] },
  { at: 1.0, top: [74, 58, 120], horizon: [244, 140, 110], water: [52, 96, 140], deep: [16, 48, 80], hill: [36, 58, 60] },
];

function skyAt(dayT) {
  for (let i = 0; i < SKIES.length - 1; i++) {
    const a = SKIES[i], b = SKIES[i + 1];
    if (dayT <= b.at) {
      const t = (dayT - a.at) / (b.at - a.at);
      return {
        top: mix(a.top, b.top, t), horizon: mix(a.horizon, b.horizon, t),
        water: mix(a.water, b.water, t), deep: mix(a.deep, b.deep, t), hill: mix(a.hill, b.hill, t),
      };
    }
  }
  const last = SKIES[SKIES.length - 1];
  return { top: last.top, horizon: last.horizon, water: last.water, deep: last.deep, hill: last.hill };
}

export function drawFish(ctx, species, x, y, len, flip = 1, t = 0, alpha = 1) {
  const h = len * (species.pattern === 'long' ? 0.24 : 0.38);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.globalAlpha = alpha;
  const wiggle = Math.sin(t * 6) * len * 0.03;
  if (species.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.62, -h * 0.62 + wiggle);
  ctx.lineTo(-len * 0.56, 0);
  ctx.lineTo(-len * 0.62, h * 0.62 + wiggle);
  ctx.closePath();
  ctx.fill();
  // body
  const bodyGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.55, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.bezierCurveTo(-len * 0.2, -h * 0.62, len * 0.22, -h * 0.58, len * 0.44, -h * 0.08);
  ctx.bezierCurveTo(len * 0.5, 0, len * 0.44, h * 0.1, len * 0.3, h * 0.3);
  ctx.bezierCurveTo(len * 0.05, h * 0.6, -len * 0.24, h * 0.55, -len * 0.46, 0);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(120,60,10,0.5)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.28 + i * len * 0.15, -h * 0.6, len * 0.06, h * 1.2);
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.4;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + c * len * 0.14 + (r % 2) * 4, -h * 0.25 + r * h * 0.25, len * 0.055, 0, Math.PI);
      ctx.stroke();
    }
  } else if (species.pattern === 'band') {
    ctx.fillStyle = 'rgba(20,40,60,0.55)';
    ctx.fillRect(-len * 0.44, -h * 0.1, len * 0.9, h * 0.22);
  } else if (species.pattern === 'stars') {
    ctx.fillStyle = 'rgba(255,240,180,0.95)';
    const pts = [[-0.25, -0.15], [-0.08, 0.12], [0.08, -0.2], [0.2, 0.05], [-0.15, 0.25], [0.28, -0.05]];
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px * len, py * h * 1.6, Math.max(1.4, len * 0.018), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-len * 0.1, -h * 0.15, len * 0.14, h * 0.22, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(len * 0.18, h * 0.1, len * 0.1, h * 0.16, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'long') {
    ctx.fillStyle = 'rgba(220,240,190,0.5)';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-len * 0.3 + i * len * 0.11, (i % 2 ? -1 : 1) * h * 0.14, len * 0.02, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.5);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.85, len * 0.18, -h * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.12, h * 0.18);
  ctx.quadraticCurveTo(len * 0.02, h * 0.5, -len * 0.06, h * 0.3);
  ctx.closePath(); ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(23,58,77,0.4)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.beginPath(); ctx.arc(len * 0.26, 0, h * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#173a4d';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.12, Math.max(1.6, len * 0.028), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.37, -h * 0.16, Math.max(0.8, len * 0.01), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(23,58,77,0.55)';
  ctx.beginPath(); ctx.moveTo(len * 0.47, h * 0.04); ctx.lineTo(len * 0.4, h * 0.1); ctx.stroke();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = 'rgba(23,58,77,0.6)';
    ctx.lineWidth = Math.max(1, len * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.44, h * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.58, h * 0.3 * s, len * 0.66, h * 0.5 * s);
      ctx.stroke();
    }
  }
  if (species.pattern === 'long') {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(len * (0.42 - i * 0.045), h * 0.1);
      ctx.lineTo(len * (0.445 - i * 0.045), h * 0.2);
      ctx.lineTo(len * (0.47 - i * 0.045), h * 0.1);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

// A small inline SVG portrait of the species for the catch card.
export function fishSvg(species) {
  const stripes = species.pattern === 'stripes'
    ? '<rect x="95" y="30" width="10" height="70" fill="rgba(120,60,10,.45)"/><rect x="125" y="30" width="10" height="70" fill="rgba(120,60,10,.45)"/><rect x="155" y="30" width="10" height="70" fill="rgba(120,60,10,.45)"/>'
    : species.pattern === 'band'
      ? '<rect x="45" y="58" width="215" height="14" fill="rgba(20,40,60,.5)"/>'
      : species.pattern === 'stars'
        ? '<circle cx="110" cy="55" r="3.5" fill="#fff0b4"/><circle cx="150" cy="72" r="3" fill="#fff0b4"/><circle cx="185" cy="50" r="3.5" fill="#fff0b4"/><circle cx="90" cy="75" r="2.6" fill="#fff0b4"/>'
        : species.pattern === 'glow'
          ? '<ellipse cx="120" cy="52" rx="26" ry="13" fill="rgba(255,255,255,.8)"/><ellipse cx="185" cy="76" rx="19" ry="10" fill="rgba(255,255,255,.8)"/><circle cx="150" cy="62" r="46" fill="rgba(255,190,90,.28)"/>'
          : species.pattern === 'scales'
            ? '<path d="M95 52a12 12 0 0 1 24 0M125 52a12 12 0 0 1 24 0M155 52a12 12 0 0 1 24 0M110 70a12 12 0 0 1 24 0M140 70a12 12 0 0 1 24 0" stroke="rgba(255,255,255,.6)" stroke-width="2.4" fill="none"/>'
            : species.pattern === 'long'
              ? '<circle cx="100" cy="56" r="3" fill="rgba(220,240,190,.6)"/><circle cx="135" cy="70" r="3" fill="rgba(220,240,190,.6)"/><circle cx="170" cy="54" r="3" fill="rgba(220,240,190,.6)"/><path d="M248 72l-5 7-4-7zM238 72l-5 7-4-7z" fill="#fff"/>'
              : '';
  const whiskers = species.pattern === 'whiskers'
    ? '<path d="M255 68 Q285 80 292 96" stroke="#4d4636" stroke-width="3" fill="none"/><path d="M255 60 Q285 48 292 34" stroke="#4d4636" stroke-width="3" fill="none"/>'
    : '';
  return `<svg viewBox="0 0 300 130" xmlns="http://www.w3.org/2000/svg">
    <path d="M55 65 L18 32 L30 65 L18 98 Z" fill="${species.fin}"/>
    <path d="M48 65 C85 28 180 24 232 48 C255 58 262 65 232 82 C180 106 85 102 48 65 Z" fill="${species.body}"/>
    <path d="M48 65 C90 88 175 90 232 82 C180 106 85 102 48 65 Z" fill="${species.belly}" opacity="0.85"/>
    ${stripes}
    <path d="M120 38 Q150 14 178 34 Q150 44 120 38Z" fill="${species.fin}"/>
    <circle cx="222" cy="58" r="6" fill="#173a4d"/><circle cx="224" cy="56" r="2" fill="#fff"/>
    <path d="M252 66 L240 72" stroke="#173a4d" stroke-width="2.5"/>
    ${whiskers}
  </svg>`;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.ripples = [];
  }

  burst(x, y, kind = 'splash') {
    if (kind === 'ripple') {
      this.ripples.push({ x, y: LAKE.waterY + 2, r: 4, life: 1 });
      return;
    }
    const n = kind === 'big' ? 26 : 14;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const sp = 60 + Math.random() * 150;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, decay: 1.4 + Math.random(), r: 1.6 + Math.random() * 2.6,
      });
    }
    this.ripples.push({ x, y: LAKE.waterY + 2, r: 5, life: 1 });
  }

  draw(run, now) {
    const ctx = this.ctx;
    const t = now / 1000;
    const sky = skyAt(run.dayT);
    const W = LAKE.width, H = LAKE.height, WY = LAKE.waterY;
    // sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, WY);
    skyGrad.addColorStop(0, rgb(sky.top));
    skyGrad.addColorStop(1, rgb(sky.horizon));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, WY);
    // stars at dusk
    if (run.dayT > 0.82) {
      ctx.fillStyle = `rgba(255,255,255,${(run.dayT - 0.82) * 3})`;
      const starPts = [[120, 40], [300, 70], [520, 30], [700, 60], [850, 35], [420, 90], [640, 100], [200, 110]];
      for (const [sx, sy] of starPts) { ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, Math.PI * 2); ctx.fill(); }
    }
    // sun arc
    const sunX = lerp(90, 880, run.dayT);
    const sunY = WY - 40 - Math.sin(run.dayT * Math.PI) * 190;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
    sunGlow.addColorStop(0, 'rgba(255,220,130,0.85)');
    sunGlow.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
    ctx.fillStyle = run.dayT > 0.85 ? '#ff9a66' : '#ffd76e';
    ctx.beginPath(); ctx.arc(sunX, sunY, 22, 0, Math.PI * 2); ctx.fill();
    // clouds
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [cx, cy, s] of [[220, 70, 1], [560, 48, 0.7], [800, 92, 1.15]]) {
      const drift = (t * 4 * s + cx) % (W + 160) - 80;
      ctx.beginPath();
      ctx.ellipse(drift, cy, 52 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(drift + 30 * s, cy + 5, 38 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // hills + treeline
    ctx.fillStyle = rgb(sky.hill);
    ctx.beginPath();
    ctx.moveTo(0, WY);
    ctx.bezierCurveTo(180, WY - 78, 330, WY - 30, 520, WY - 62);
    ctx.bezierCurveTo(700, WY - 92, 830, WY - 44, W, WY - 58);
    ctx.lineTo(W, WY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgb(mix(sky.hill, [20, 40, 30], 0.35));
    for (let x = 8; x < W; x += 26) {
      const th = 20 + ((x * 37) % 17);
      ctx.beginPath();
      ctx.moveTo(x, WY - 6);
      ctx.lineTo(x + 8, WY - 6 - th);
      ctx.lineTo(x + 16, WY - 6);
      ctx.closePath(); ctx.fill();
    }
    // water
    const waterGrad = ctx.createLinearGradient(0, WY, 0, H);
    waterGrad.addColorStop(0, rgb(sky.water));
    waterGrad.addColorStop(1, rgb(sky.deep));
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, WY, W, H - WY);
    // sun glitter path: short broken dashes, never a ladder
    ctx.fillStyle = 'rgba(255,230,160,0.16)';
    for (let i = 0; i < 34; i++) {
      const gy = WY + 7 + i * 8.2;
      const spread = 10 + i * 2.6;
      const hash = Math.sin(i * 127.1) * 43758.5;
      const frac = hash - Math.floor(hash);
      const gx = sunX + (frac - 0.5) * spread * 2 + Math.sin(t * 1.8 + i * 2.3) * 7;
      const gw = 7 + frac * 16;
      ctx.fillRect(gx - gw / 2, gy, gw, 2);
    }
    // depth band markers (faint buoys at band edges)
    ctx.font = '11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    for (const [bx, label] of [[412, 'NEAR'], [588, 'MID'], [800, 'FAR']]) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.ellipse(bx, WY + 3, 9, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillText(label, bx, WY + 20);
    }
    // waves
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 4; row++) {
      ctx.beginPath();
      const baseY = WY + 14 + row * 34;
      for (let x = 0; x <= W; x += 14) {
        const y = baseY + Math.sin(x * 0.03 + t * (1.4 + row * 0.3) + row * 2) * 2.6;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // spot props
    this.drawSpotProps(ctx, run, t);
    // fish shadows
    for (const s of run.shadows) {
      if (run.state === 'fight') continue;
      const flip = s.vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.globalAlpha = s.interested ? 0.5 : 0.3;
      ctx.fillStyle = '#0d2c3d';
      ctx.translate(s.x, s.y + Math.sin(s.phase) * 3);
      ctx.scale(flip, 1);
      ctx.beginPath();
      ctx.ellipse(0, 0, s.size / 2, s.size / 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s.size / 2, 0);
      ctx.lineTo(-s.size * 0.72, -s.size / 5 + Math.sin(s.phase * 2) * 3);
      ctx.lineTo(-s.size * 0.72, s.size / 5 + Math.sin(s.phase * 2) * 3);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // dock + angler + rod + line
    this.drawDock(ctx, run, t);
    // aim guide
    if (run.state === 'aim' && !run.overlay) this.drawAimGuide(ctx, run, t);
    // a waiting bobber rings the water now and then
    if (run.state === 'wait' && Math.random() < 0.012) this.burst(run.bobber.x, LAKE.waterY, 'ripple');
    // bobber + line end
    if (run.state === 'flight' || run.state === 'wait' || run.state === 'bite') {
      const b = run.bobber;
      this.drawLine(ctx, run, b.x, b.y + (b.inWater ? b.dip * 9 + Math.sin(t * 3) * 1.6 : 0));
      this.drawBobber(ctx, b.x, b.y + (b.inWater ? b.dip * 9 + Math.sin(t * 3) * 1.6 : 0), b.dip);
      if (run.state === 'bite') {
        ctx.fillStyle = '#d64541';
        ctx.font = 'bold 44px Georgia, serif';
        ctx.textAlign = 'center';
        const bob = Math.sin(t * 18) * 3;
        ctx.fillText('!', b.x, WY - 34 + bob);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 5;
        ctx.strokeText('!', b.x, WY - 34 + bob);
        ctx.fillText('!', b.x, WY - 34 + bob);
      }
    }
    // fight fish: big, half out of the water, thrashing where the line ends
    if (run.state === 'fight' && run.fight) {
      const f = run.fight;
      const fy = WY + 2 + Math.sin(f.thrash) * 8;
      this.drawLine(ctx, run, f.x, fy - 8);
      const len = Math.min(165, 95 + f.kg * 22);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(f.x, WY + 8, len * 0.62, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(f.x, WY + 10, len * 0.85, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(f.x, fy);
      ctx.rotate(Math.sin(f.thrash * 0.7) * 0.16);
      ctx.translate(-f.x, -fy);
      drawFish(ctx, f.species, f.x, fy, len, f.dart >= 0 ? 1 : -1, f.thrash);
      ctx.restore();
      if (Math.random() < 0.22) this.burst(f.x + (Math.random() - 0.5) * 60, WY + 4);
      if (f.dart !== 0) {
        ctx.font = 'bold 34px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(23,58,77,0.85)';
        ctx.lineWidth = 6;
        const label = f.dart < 0 ? '◀◀ DART' : 'DART ▶▶';
        ctx.strokeText(label, f.x, WY - 52);
        ctx.fillStyle = '#ffd76e';
        ctx.fillText(label, f.x, WY - 52);
      }
    }
    // landed fish leaping by the bucket
    if (run.state === 'landed' && run.lastCatch) {
      const leap = Math.abs(Math.sin(t * 3.2)) * 26;
      drawFish(ctx, run.lastCatch.species, LAKE.dockX + 52, WY - 66 - leap, 130, 1, t * 2);
    }
    // particles + ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.r += 42 * 0.016 * 2.2;
      r.life -= 0.016 * 1.1;
      if (r.life <= 0) { this.ripples.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(255,255,255,${r.life * 0.65})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += 480 * 0.016;
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      p.life -= 0.016 * p.decay;
      if (p.life <= 0 || p.y > WY + 26) { this.particles.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(235,250,255,${p.life})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawSpotProps(ctx, run, t) {
    const WY = LAKE.waterY;
    const props = SPOTS[run.spot].props;
    if (props === 'reeds') {
      ctx.strokeStyle = '#3f7a3a';
      ctx.lineWidth = 3.4;
      for (const rx of [330, 356, 610, 638, 880, 906]) {
        for (let i = 0; i < 4; i++) {
          const sway = Math.sin(t * 1.6 + rx + i) * 3;
          ctx.beginPath();
          ctx.moveTo(rx + i * 5, WY + 26);
          ctx.quadraticCurveTo(rx + i * 5 + sway, WY - 14, rx + i * 5 + sway * 1.6, WY - 34 - (i % 3) * 7);
          ctx.stroke();
        }
        ctx.fillStyle = '#7a5a2e';
        ctx.beginPath(); ctx.ellipse(rx + 8, WY - 30, 3.4, 9, 0.15, 0, Math.PI * 2); ctx.fill();
      }
    } else if (props === 'lilies') {
      for (const [lx, ly, s] of [[380, 70, 1], [520, 120, 0.8], [700, 64, 1.1], [820, 140, 0.9], [460, 180, 0.7], [640, 200, 0.75]]) {
        const bobY = WY + ly + Math.sin(t * 1.4 + lx) * 2;
        ctx.fillStyle = '#3f9e57';
        ctx.beginPath(); ctx.ellipse(lx, bobY, 30 * s, 10 * s, 0, 0.3, Math.PI * 2 - 0.3); ctx.fill();
        ctx.fillStyle = '#57b877';
        ctx.beginPath(); ctx.ellipse(lx - 4, bobY - 2, 20 * s, 6.4 * s, 0, 0.3, Math.PI * 2 - 0.3); ctx.fill();
      }
      // one lotus
      ctx.fillStyle = '#ffb7d5';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.ellipse(700 + i * 8, WY + 56, 6, 10, i * 0.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ffd76e';
      ctx.beginPath(); ctx.arc(700, WY + 58, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      // deep channel buoys
      for (const bx of [470, 720]) {
        const bobY = WY + 4 + Math.sin(t * 2 + bx) * 2;
        ctx.fillStyle = '#e07b39';
        ctx.beginPath(); ctx.arc(bx, bobY, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(bx - 9, bobY - 2.4, 18, 4.8);
      }
      ctx.fillStyle = 'rgba(10,40,60,0.35)';
      ctx.beginPath(); ctx.ellipse(600, WY + 210, 210, 42, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawDock(ctx, run, t) {
    const WY = LAKE.waterY;
    // posts + planks
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(30, WY + 6, 14, 90);
    ctx.fillRect(150, WY + 6, 14, 90);
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(8, LAKE.dockY, 190, 16);
    ctx.strokeStyle = 'rgba(60,38,16,0.55)';
    ctx.lineWidth = 1.6;
    for (let x = 34; x < 198; x += 26) { ctx.beginPath(); ctx.moveTo(x, LAKE.dockY); ctx.lineTo(x, LAKE.dockY + 16); ctx.stroke(); }
    // bucket (creel)
    ctx.fillStyle = '#b97a1e';
    ctx.beginPath();
    ctx.moveTo(158, LAKE.dockY - 24);
    ctx.lineTo(196, LAKE.dockY - 24);
    ctx.lineTo(190, LAKE.dockY);
    ctx.lineTo(164, LAKE.dockY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a14';
    ctx.beginPath(); ctx.arc(177, LAKE.dockY - 24, 19, Math.PI, 0); ctx.stroke();
    if (run.creel.length) {
      ctx.save();
      ctx.translate(177, LAKE.dockY - 24);
      ctx.rotate(-0.55 + Math.sin(t * 2.4) * 0.06);
      drawFish(ctx, run.creel[run.creel.length - 1].species, 6, -4, 54, 1, t);
      ctx.restore();
    }
    // angler
    const ax = 118, ay = LAKE.dockY;
    ctx.fillStyle = '#3d5a6b'; // legs
    ctx.fillRect(ax - 12, ay - 30, 10, 30);
    ctx.fillRect(ax + 3, ay - 30, 10, 30);
    ctx.fillStyle = '#e07b39'; // jacket
    ctx.beginPath();
    ctx.moveTo(ax - 15, ay - 28);
    ctx.quadraticCurveTo(ax - 17, ay - 62, ax, ay - 64);
    ctx.quadraticCurveTo(ax + 17, ay - 62, ax + 15, ay - 28);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c79b'; // head
    ctx.beginPath(); ctx.arc(ax, ay - 74, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4b942'; // hat
    ctx.beginPath(); ctx.ellipse(ax, ay - 80, 17, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ax, ay - 80, 9.5, Math.PI, 0); ctx.fill();
    // arm to rod grip
    const grip = { x: ax + 26, y: ay - 46 };
    ctx.strokeStyle = '#e07b39';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax + 10, ay - 52); ctx.lineTo(grip.x, grip.y); ctx.stroke();
    // rod with bend
    const bend = run.state === 'fight' && run.fight
      ? run.fight.tension / 100 * 26
      : run.charging ? run.power * 0.14 : 3;
    const tip = { x: LAKE.rodTip.x + bend * 0.4, y: LAKE.rodTip.y + bend };
    ctx.strokeStyle = '#5a3d1e';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(grip.x - 8, grip.y + 5);
    ctx.quadraticCurveTo((grip.x + tip.x) / 2 + bend * 0.5, (grip.y + tip.y) / 2, tip.x, tip.y);
    ctx.stroke();
    this.rodTipNow = tip;
  }

  drawLine(ctx, run, x, y) {
    const tip = this.rodTipNow || LAKE.rodTip;
    const tension = run.state === 'fight' && run.fight ? run.fight.tension : 30;
    const sag = Math.max(2, 26 - tension * 0.24);
    ctx.strokeStyle = tension > 82 ? 'rgba(214,69,65,0.95)' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = tension > 82 ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, (tip.y + y) / 2 + sag, x, y);
    ctx.stroke();
  }

  drawBobber(ctx, x, y, dip) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dip * 0.5);
    ctx.fillStyle = '#d64541';
    ctx.beginPath(); ctx.arc(0, 0, 9.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(23,58,77,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#173a4d';
    ctx.fillRect(-1.2, -16, 2.4, 8);
    ctx.restore();
  }

  drawAimGuide(ctx, run, t) {
    const tip = this.rodTipNow || LAKE.rodTip;
    const power = run.charging ? run.power : 55;
    const reach = [0.72, 0.86, 1.0, 1.12][run.gear.rod];
    const landX = LAKE.castMinX + (LAKE.castMaxX - LAKE.castMinX) * reach * Math.max(0.06, power / 100);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    const peakY = tip.y - 40 - run.aimAngle * 1.5;
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + landX) / 2, peakY, landX, LAKE.waterY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,215,110,0.95)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(landX, LAKE.waterY + 3, 16 + Math.sin(t * 5) * 2, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}
