// Procedural WebAudio sounds: plops, splashes, reel clicks and the
// little arpeggio a landed fish deserves. No audio files, no network.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.reelTimer = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.15, freq = 900, delay = 0) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  cast() { this.noise(0.18, 0.06, 2400); this.tone(500, 0.16, 'sine', 0.05, 900); }
  plop() { this.tone(300, 0.12, 'sine', 0.14, 90); this.noise(0.08, 0.05, 700); }
  nibble() { this.tone(660, 0.06, 'sine', 0.06); }
  bite() { this.noise(0.2, 0.2, 1100); this.tone(880, 0.14, 'triangle', 0.16, 660); }
  hook() { this.tone(520, 0.1, 'triangle', 0.14, 780); this.noise(0.1, 0.1, 1500); }
  splash() { this.noise(0.25, 0.16, 900); }
  reelTick() { this.tone(1400, 0.03, 'square', 0.03); }
  snap() { this.tone(1200, 0.2, 'sawtooth', 0.12, 120); this.noise(0.15, 0.1, 2000); }
  escape() { this.tone(400, 0.3, 'sine', 0.1, 180); }
  landed(rare) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
    notes.forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.12, null, i * 0.09));
    this.noise(0.3, 0.08, 800);
  }
  coin() { this.tone(988, 0.08, 'square', 0.07); this.tone(1319, 0.14, 'square', 0.07, null, 0.07); }
  buy() { this.tone(659, 0.1, 'triangle', 0.12); this.tone(880, 0.16, 'triangle', 0.12, null, 0.09); }
  denied() { this.tone(200, 0.16, 'square', 0.08, 160); }
  dusk() { this.tone(392, 0.4, 'sine', 0.08); this.tone(330, 0.5, 'sine', 0.08, null, 0.2); }
}
