// Stillwater Ledger — the painter.
//
// Everything the judge sees is drawn here from the simulation's numbers:
// sky and water that carry the hour, a lakebed that fills the deep
// frame, a line that blushes amber then red under load, and fish drawn
// to look like their species both in the water and on the catch card.

import { BANDS, SPOTS, VIEW } from './config.js';

const WY = VIEW.waterY;

const SKIES = {
  Morning: { top: '#8fd0ee', mid: '#cdeef5', low: '#fdf3d0', sun: '#ffd76e', sunY: 78, hill: '#7fb08a', hill2: '#5d9370', waterTop: '#4fb3c9', waterDeep: '#16607e', sand: '#d9c48f' },
  Midday: { top: '#5db9ec', mid: '#a5ddf5', low: '#e8f8ff', sun: '#fff3a0', sunY: 52, hill: '#74a97e', hill2: '#4f8560', waterTop: '#38a8c8', waterDeep: '#0f5a7d', sand: '#dcc691' },
  Afternoon: { top: '#6fb6e6', mid: '#bfe6f2', low: '#fdeec4', sun: '#ffcf5e', sunY: 96, hill: '#7aa37c', hill2: '#57855f', waterTop: '#3da6bf', waterDeep: '#145a78', sand: '#d9c48f' },
  Dusk: { top: '#5a5fa8', mid: '#c97e7a', low: '#ffb877', sun: '#ff9a4d', sunY: 158, hill: '#4c6a63', hill2: '#37524c', waterTop: '#3d7f9e', waterDeep: '#123f5c', sand: '#b8a678' },
};

function decorSeed(seed) {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

const decor = (() => {
  const r = decorSeed(987654);
  const stones = Array.from({ length: 16 }, () => ({ x: 210 + r() * 650, w: 14 + r() * 34, h: 7 + r() * 12, tone: r() }));
  const weeds = Array.from({ length: 22 }, () => ({ x: 215 + r() * 645, h: 34 + r() * 66, lean: r() * 6.28, blades: 2 + Math.floor(r() * 3) }));
  const bubbles = Array.from({ length: 26 }, () => ({ x: 220 + r() * 630, speed: 9 + r() * 17, r: 1.4 + r() * 2.6, off: r() * 300 }));
  const clouds = Array.from({ length: 5 }, (_, i) => ({ x: 90 + i * 170 + r() * 60, y: 26 + r() * 46, s: 0.8 + r() * 0.7 }));
  return { stones, weeds, bubbles, clouds };
})();

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, WY);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.62, pal.mid);
  g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, WY);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(748, pal.sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(748, pal.sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of decor.clouds) {
    const x = ((c.x + world.time * 3) % 980) - 50;
    ctx.beginPath();
    ctx.ellipse(x, c.y, 34 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 24 * c.s, c.y + 3, 24 * c.s, 9 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 24 * c.s, c.y + 4, 22 * c.s, 8 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,60,70,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const gx = 180 + i * 150 + Math.sin(world.time * 0.4 + i * 2) * 26;
    const gy = 58 + i * 14 + Math.sin(world.time * 1.3 + i) * 3;
    const flap = Math.sin(world.time * 6 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(gx - 9, gy + flap);
    ctx.quadraticCurveTo(gx - 3, gy - 3, gx, gy);
    ctx.quadraticCurveTo(gx + 3, gy - 3, gx + 9, gy + flap);
    ctx.stroke();
  }
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, WY);
  ctx.quadraticCurveTo(140, WY - 58, 330, WY - 30);
  ctx.quadraticCurveTo(520, WY - 66, 700, WY - 34);
  ctx.quadraticCurveTo(800, WY - 52, 880, WY - 26);
  ctx.lineTo(880, WY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.hill2;
  ctx.beginPath();
  ctx.moveTo(0, WY);
  ctx.quadraticCurveTo(220, WY - 30, 470, WY - 16);
  ctx.quadraticCurveTo(690, WY - 34, 880, WY - 12);
  ctx.lineTo(880, WY);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, world, pal) {
  const g = ctx.createLinearGradient(0, WY, 0, VIEW.height);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(0.45, pal.waterDeep);
  g.addColorStop(1, '#0a2f47');
  ctx.fillStyle = g;
  ctx.fillRect(0, WY, VIEW.width, VIEW.height - WY);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 4; i++) {
    const x = 300 + i * 150 + Math.sin(world.time * 0.3 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(x, WY);
    ctx.lineTo(x + 42, WY);
    ctx.lineTo(x + 96, VIEW.height);
    ctx.lineTo(x + 26, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 14) {
    const y = WY + Math.sin(x * 0.05 + world.time * 2.1) * 1.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawLakebed(ctx, world, pal) {
  const bedY = VIEW.height - 46;
  ctx.fillStyle = pal.sand;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, bedY + 14);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, bedY + Math.sin(x * 0.02) * 5);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  for (let i = 0; i < 7; i++) {
    const x = 240 + i * 96 + Math.sin(world.time * 0.9 + i * 1.3) * 10;
    ctx.beginPath();
    ctx.ellipse(x, bedY + 12 + (i % 3) * 6, 30, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of decor.stones) {
    ctx.fillStyle = s.tone > 0.5 ? '#8d9291' : '#767f7e';
    ctx.beginPath();
    ctx.ellipse(s.x, bedY + 16 - s.h * 0.3, s.w / 2, s.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(s.x - s.w * 0.14, bedY + 12 - s.h * 0.3, s.w * 0.22, s.h * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2f7d5c';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const w of decor.weeds) {
    for (let b = 0; b < w.blades; b++) {
      const sway = Math.sin(world.time * 1.2 + w.lean + b) * 5;
      ctx.beginPath();
      ctx.moveTo(w.x + b * 4 - 4, bedY + 18);
      ctx.quadraticCurveTo(w.x + b * 4 - 4 + sway * 0.4, bedY + 18 - w.h * 0.55, w.x + b * 4 - 4 + sway, bedY + 18 - w.h);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1;
  for (const b of decor.bubbles) {
    const rise = (world.time * b.speed + b.off) % 290;
    const y = VIEW.height - 40 - rise;
    if (y < WY + 8) continue;
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(world.time * 2 + b.off) * 3, y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(10,40,60,0.35)';
  for (let i = 0; i < 7; i++) {
    const x = 470 + i * 34 + Math.sin(world.time * 0.5 + i) * 16;
    const y = 408 + (i % 3) * 16 + Math.sin(world.time * 1.4 + i * 2) * 3;
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x - 17, y - 4);
    ctx.lineTo(x - 17, y + 4);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSpotProps(ctx, world) {
  ctx.strokeStyle = '#3f8a54';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 296 + i * 9;
    const h = 34 + (i % 4) * 9;
    const sway = Math.sin(world.time * 1.1 + i) * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, WY + 8);
    ctx.quadraticCurveTo(x + sway * 0.5, WY - h * 0.5, x + sway, WY - h);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6b3a';
  ctx.beginPath();
  ctx.ellipse(316, WY - 30, 3.4, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const x = 512 + i * 30 + (i % 2) * 8;
    const y = WY + 6 + (i % 3) * 5;
    ctx.fillStyle = i % 2 ? '#3f9e63' : '#359157';
    ctx.beginPath();
    ctx.ellipse(x, y, 15, 5.5, 0, 0.3, Math.PI * 1.85);
    ctx.fill();
  }
  ctx.fillStyle = '#f6b8d0';
  ctx.beginPath();
  ctx.arc(556, WY + 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(556, WY + 2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(8,38,58,0.28)';
  ctx.beginPath();
  ctx.ellipse(748, WY + 120, 96, 120, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath();
  ctx.arc(820, WY - 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7f3e4';
  ctx.fillRect(818, WY - 16, 4, 12);
}

function drawBandChips(ctx, world) {
  const centers = [352, 560, 748];
  ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  BANDS.forEach((band, i) => {
    const active = world.band === i && world.state !== 'title';
    const label = `${SPOTS[i].name} · ${band.label}`;
    const w = ctx.measureText(label).width + 22;
    const x = centers[i] - w / 2;
    const y = WY + 26;
    ctx.fillStyle = active ? 'rgba(46,125,91,0.92)' : 'rgba(9,34,48,0.78)';
    roundedRect(ctx, x, y, w, 22, 11);
    ctx.fill();
    ctx.strokeStyle = active ? '#9fe8c0' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, centers[i], y + 15);
  });
  ctx.textAlign = 'left';
}

export function drawFishShape(ctx, species, x, y, len, flip = 1, dark = false) {
  const h = len * 0.34;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.fillStyle = dark ? 'rgba(8,34,50,0.55)' : species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.62, -h * 0.55);
  ctx.lineTo(-len * 0.58, 0);
  ctx.lineTo(-len * 0.62, h * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len * 0.08, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.1, -h * 0.85, len * 0.26, -h * 0.4);
  ctx.closePath();
  ctx.fill();
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, dark ? 'rgba(8,34,50,0.6)' : species.body);
  body.addColorStop(1, dark ? 'rgba(8,34,50,0.45)' : species.belly);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!dark) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, len / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.clip();
    if (species.pattern === 'stripes') {
      ctx.fillStyle = 'rgba(90,50,20,0.4)';
      for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.17, -h / 2, len * 0.07, h);
    } else if (species.pattern === 'stripe1') {
      ctx.fillStyle = 'rgba(30,50,40,0.45)';
      ctx.fillRect(-len / 2, -h * 0.08, len, h * 0.16);
    } else if (species.pattern === 'scales') {
      ctx.strokeStyle = 'rgba(120,80,30,0.35)';
      ctx.lineWidth = 1.4;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 5; c++) {
          ctx.beginPath();
          ctx.arc(-len * 0.32 + c * len * 0.15, -h * 0.22 + r * h * 0.22, len * 0.07, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }
      }
    } else if (species.pattern === 'patches') {
      ctx.fillStyle = 'rgba(224,120,40,0.85)';
      ctx.beginPath(); ctx.ellipse(-len * 0.18, -h * 0.1, len * 0.14, h * 0.3, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(len * 0.16, h * 0.08, len * 0.11, h * 0.26, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(len * 0.34, -h * 0.14, len * 0.07, h * 0.2, 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (species.pattern === 'moss') {
      ctx.fillStyle = 'rgba(70,95,45,0.6)';
      ctx.beginPath(); ctx.ellipse(-len * 0.1, -h * 0.22, len * 0.2, h * 0.22, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(len * 0.22, -h * 0.18, len * 0.12, h * 0.18, -0.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(len * 0.05, -h * 0.26, len * 0.3, h * 0.13, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.ellipse(len * 0.18, h * 0.16, len * 0.09, h * 0.16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,40,0.4)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(len * 0.26, 0, h * 0.3, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#14242e';
    ctx.beginPath();
    ctx.arc(len * 0.36, -h * 0.08, Math.max(2, len * 0.028), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(len * 0.375, -h * 0.11, Math.max(0.8, len * 0.01), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function fishSvg(species) {
  const p = {
    stripes: '<rect x="118" y="18" width="14" height="94" fill="rgba(90,50,20,0.4)"/><rect x="152" y="18" width="14" height="94" fill="rgba(90,50,20,0.4)"/><rect x="186" y="18" width="14" height="94" fill="rgba(90,50,20,0.4)"/>',
    stripe1: '<rect x="40" y="58" width="220" height="14" fill="rgba(30,50,40,0.45)"/>',
    scales: '<g stroke="rgba(120,80,30,0.4)" fill="none" stroke-width="2"><path d="M90 45 q14 12 28 0"/><path d="M130 45 q14 12 28 0"/><path d="M170 45 q14 12 28 0"/><path d="M110 68 q14 12 28 0"/><path d="M150 68 q14 12 28 0"/></g>',
    patches: '<ellipse cx="115" cy="52" rx="30" ry="20" fill="rgba(224,120,40,0.9)"/><ellipse cx="185" cy="72" rx="24" ry="16" fill="rgba(224,120,40,0.9)"/><ellipse cx="228" cy="46" rx="14" ry="11" fill="rgba(224,120,40,0.9)"/>',
    moss: '<ellipse cx="120" cy="40" rx="42" ry="13" fill="rgba(70,95,45,0.65)"/><ellipse cx="196" cy="42" rx="24" ry="10" fill="rgba(70,95,45,0.65)"/>',
    plain: '',
  }[species.pattern] ?? '';
  return `<svg viewBox="0 0 300 130" width="300" height="130" role="img" aria-label="${species.name}">`
    + `<path d="M64 65 L18 30 L26 65 L18 100 Z" fill="${species.fin}"/>`
    + `<path d="M128 32 Q160 6 196 30 Z" fill="${species.fin}"/>`
    + `<ellipse cx="152" cy="65" rx="112" ry="40" fill="${species.body}"/>`
    + `<ellipse cx="152" cy="82" rx="100" ry="24" fill="${species.belly}" opacity="0.75"/>`
    + p
    + `<ellipse cx="196" cy="82" rx="18" ry="10" fill="${species.fin}" transform="rotate(24 196 82)"/>`
    + `<path d="M222 38 Q238 65 222 92" stroke="rgba(40,50,40,0.45)" stroke-width="3" fill="none"/>`
    + `<ellipse cx="160" cy="40" rx="66" ry="10" fill="rgba(255,255,255,0.25)"/>`
    + `<circle cx="240" cy="56" r="5" fill="#14242e"/><circle cx="242" cy="54" r="1.8" fill="#ffffff"/>`
    + `</svg>`;
}

function rodTip(world) {
  const bend = world.fight ? world.fight.tension / 100 : world.state === 'bite' ? 0.35 : 0.08;
  return { x: 196 - bend * 14, y: 118 + bend * 22 };
}

function lineColor(tension) {
  if (tension > 82) return '#ff5347';
  if (tension > 62) return '#ffb03a';
  return '#f4fbff';
}

function drawLine(ctx, world, target) {
  const tip = rodTip(world);
  const tension = world.fight ? world.fight.tension : world.state === 'bite' ? 55 : 12;
  const tremble = tension > 62 ? Math.sin(world.time * 46) * (tension - 62) * 0.045 : 0;
  const midX = (tip.x + target.x) / 2 + tremble;
  const midY = Math.max(tip.y, target.y) + 16 - tension * 0.12;
  ctx.strokeStyle = lineColor(tension);
  ctx.lineWidth = 1.4 + tension / 55;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
}

function drawAngler(ctx, world) {
  ctx.fillStyle = '#8a6b3a';
  ctx.fillRect(28, WY + 6, 150, 10);
  ctx.fillStyle = '#75582e';
  ctx.fillRect(44, WY + 16, 10, 42);
  ctx.fillRect(150, WY + 16, 10, 42);
  ctx.fillStyle = '#6b4f27';
  for (let i = 0; i < 5; i++) ctx.fillRect(32 + i * 30, WY + 6, 3, 10);
  const ax = 118;
  const ay = WY + 6;
  ctx.fillStyle = '#33566b';
  ctx.fillRect(ax - 7, ay - 34, 6, 34);
  ctx.fillRect(ax + 3, ay - 34, 6, 34);
  ctx.fillStyle = '#c65f3d';
  roundedRect(ctx, ax - 12, ay - 66, 26, 36, 7);
  ctx.fill();
  ctx.strokeStyle = '#c65f3d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 8, ay - 58);
  ctx.lineTo(ax + 30, ay - 46);
  ctx.stroke();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(ax + 1, ay - 76, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0a100';
  ctx.beginPath();
  ctx.ellipse(ax + 1, ay - 84, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(ax - 6, ay - 93, 14, 9);
  const tip = rodTip(world);
  ctx.strokeStyle = '#5d4020';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(ax + 28, ay - 48);
  ctx.quadraticCurveTo(168, 132, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#7a4f24';
  roundedRect(ctx, 52, WY - 12, 34, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#f7f3e4';
  ctx.font = '700 9px Arial, sans-serif';
  ctx.fillText('CREEL', 57, WY + 1);
}

function drawBobber(ctx, world) {
  const b = world.bobber;
  const bob = world.state === 'bite' ? 7 : Math.sin(world.time * 2.4) * 2;
  const y = b.y + bob * (world.state === 'bite' ? 1 : 0.5);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.2;
  const ringR = 9 + ((world.time * 12) % 12);
  ctx.beginPath();
  ctx.ellipse(b.x, WY + 3, ringR, ringR * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (world.state === 'bite') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + world.time * 2;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 13, WY - 1 + Math.sin(a) * 2.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,83,71,0.75)';
    ctx.lineWidth = 2;
    const shock = 16 + ((world.time * 34) % 22);
    ctx.beginPath();
    ctx.ellipse(b.x, WY + 3, shock, shock * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#f7f3e4';
  ctx.beginPath();
  ctx.arc(b.x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath();
  ctx.arc(b.x, y, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d4020';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(b.x, y - 7);
  ctx.lineTo(b.x, y - 13);
  ctx.stroke();
  if (world.state === 'bite') {
    ctx.fillStyle = '#d43d2a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.font = '800 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', b.x, WY - 26);
    ctx.fillText('!', b.x, WY - 26);
    ctx.textAlign = 'left';
  }
}

function drawAimMarker(ctx, world) {
  if (world.state !== 'aim' && world.state !== 'charge') return;
  const band = BANDS[SPOTS[world.spot].band];
  const x = (band.x0 + band.x1) / 2;
  const pulse = 12 + Math.sin(world.time * 3.4) * 3;
  ctx.strokeStyle = 'rgba(255,217,138,0.95)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(x, WY + 4, pulse, pulse * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.moveTo(x - 5, WY - 18);
  ctx.lineTo(x + 5, WY - 18);
  ctx.lineTo(x, WY - 9);
  ctx.closePath();
  ctx.fill();
}

function drawDartPill(ctx, world) {
  if (!world.fight || world.fight.dart === 0) return;
  const label = world.fight.dart > 0 ? 'DART >>  lean LEFT' : 'lean RIGHT  << DART';
  ctx.font = '800 14px "Segoe UI", Arial, sans-serif';
  const w = ctx.measureText(label).width + 28;
  const x = 880 - w - 16;
  ctx.fillStyle = 'rgba(212,61,42,0.92)';
  roundedRect(ctx, x, 14, w, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x + 14, 33);
}

export function render(ctx, world) {
  const pal = SKIES[world.phaseName()] ?? SKIES.Morning;
  drawSky(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawLakebed(ctx, world, pal);
  drawSpotProps(ctx, world);
  drawBandChips(ctx, world);
  drawAimMarker(ctx, world);

  if (world.shadow.visible && (world.state === 'wait' || world.state === 'bite')) {
    const sx = world.shadow.x;
    const sy = WY + world.shadow.depth;
    ctx.strokeStyle = `rgba(255,255,255,${0.25 + world.shadow.interest * 0.4})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(sx, WY + 4, 20 + world.shadow.interest * 10, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawFishShape(ctx, null, sx, sy, 74, sx > world.bobber.x ? -1 : 1, true);
  }

  if (world.state === 'cast') {
    const t = world.castT;
    const x = world.castFrom.x + (world.castTo.x - world.castFrom.x) * t;
    const y = world.castFrom.y + (world.castTo.y - world.castFrom.y) * t - Math.sin(t * Math.PI) * 86;
    drawLine(ctx, world, { x, y });
    ctx.fillStyle = '#d43d2a';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7f3e4';
    ctx.beginPath();
    ctx.arc(x, y + 2, 6, 0, Math.PI);
    ctx.fill();
  } else if (world.state === 'fight' && world.fight) {
    const f = world.fight;
    const species = world.speciesById(f.species);
    const len = Math.min(212, 96 + species.stars * 22 + f.progress * 0.3);
    let fy = WY + f.fishDepth;
    let flip = f.dart < 0 ? -1 : 1;
    let tilt = 0;
    if (f.leap > 0) {
      const lt = 1 - f.leap / 0.85;
      fy = WY - Math.sin(lt * Math.PI) * 64 + 6;
      flip = f.dart < 0 ? -1 : 1;
      // The fish rolls through its leap: nose up on the rise, nose
      // down on the fall, so the arc reads as weight, not a slide.
      tilt = (lt - 0.5) * 0.9 * flip;
    }
    drawLine(ctx, world, { x: f.fishX, y: fy });
    ctx.save();
    ctx.translate(f.fishX, fy);
    ctx.rotate(tilt);
    drawFishShape(ctx, species, 0, 0, len, flip, false);
    ctx.restore();
  } else if (world.state === 'wait' || world.state === 'bite' || world.state === 'landed') {
    drawLine(ctx, world, { x: world.bobber.x, y: world.bobber.y - 6 });
    drawBobber(ctx, world);
  }

  drawAngler(ctx, world);

  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.3;
  for (const r of world.ripples) {
    ctx.globalAlpha = Math.max(0, 1 - r.age / 1.6);
    ctx.beginPath();
    ctx.ellipse(r.x, r.y + 3, r.r * r.strength, r.r * r.strength * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const s of world.splashes) {
    ctx.globalAlpha = Math.max(0, 1 - s.age / s.life);
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawDartPill(ctx, world);
}
