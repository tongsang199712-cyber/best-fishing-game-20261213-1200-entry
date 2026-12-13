// Stillwater Ledger — lake sounds, synthesized.
//
// No audio files ride along: a small WebAudio synth makes the plop, the
// bite ding, the reel's clicking and the coin's little arpeggio. The
// context wakes on the first user gesture, as browsers insist.

export function createAudio() {
  let ctx = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type = 'sine', gain = 0.5, slideTo = null, delay = 0) {
    if (!enabled || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain = 0.4, freq = 900, delay = 0) {
    if (!enabled || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  const cues = {
    start() { tone(392, 0.12, 'triangle', 0.4); tone(523, 0.16, 'triangle', 0.4, null, 0.09); },
    spot() { tone(660, 0.06, 'sine', 0.25); },
    cast() { noise(0.22, 0.3, 1400); tone(300, 0.2, 'sine', 0.15, 520); },
    plop() { tone(320, 0.14, 'sine', 0.5, 90); noise(0.1, 0.2, 700); },
    bite() { tone(880, 0.1, 'square', 0.22); tone(1175, 0.16, 'square', 0.22, null, 0.08); noise(0.16, 0.3, 1000); },
    hook() { tone(220, 0.1, 'triangle', 0.5, 440); noise(0.12, 0.25, 1200); },
    dart() { noise(0.1, 0.18, 1600); },
    leap() { noise(0.2, 0.3, 900); tone(500, 0.18, 'sine', 0.2, 760); },
    land() { tone(523, 0.12, 'triangle', 0.4); tone(659, 0.12, 'triangle', 0.4, null, 0.09); tone(784, 0.22, 'triangle', 0.45, null, 0.18); noise(0.18, 0.25, 800); },
    miss() { tone(300, 0.2, 'sine', 0.3, 180); },
    escape() { tone(420, 0.25, 'sine', 0.3, 160); noise(0.2, 0.2, 600); },
    snap() { noise(0.08, 0.5, 2400); tone(180, 0.3, 'sawtooth', 0.25, 70); },
    reel() { noise(0.08, 0.15, 2000); },
    coin() { tone(988, 0.08, 'square', 0.18); tone(1319, 0.18, 'square', 0.18, null, 0.07); },
    buy() { tone(659, 0.1, 'triangle', 0.4); tone(880, 0.16, 'triangle', 0.4, null, 0.08); },
    dusk() { tone(330, 0.3, 'triangle', 0.35); tone(262, 0.4, 'triangle', 0.35, null, 0.2); },
  };

  return {
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    play(name) {
      const cue = cues[name];
      if (cue) cue();
    },
    reelTick() {
      noise(0.03, 0.07, 2600);
    },
  };
}
