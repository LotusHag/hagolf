// Dale's Daily's sounds, made on the spot with Web Audio: no sound files to fetch or cache. Each sound is a few
// short-lived nodes (a burst of noise through a filter, a tone with a falling pitch) that stop by themselves and are
// collected; nothing keeps running between sounds. A browser only lets sound start from a tap, so the first swing
// opens the audio, and the phone's silent switch is left to do what it does. The player can turn it off: kept on
// this phone only.
const KEY = "dales-sound";
let ctx = null, master = null, noiseBuf = null;

export const soundOn = () => { try { return localStorage.getItem(KEY) !== "off"; } catch (e) { return true; } };
export function setSound(on) {
  try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off"); } catch (e) { /* private mode: this visit only */ }
  if (master) master.gain.value = on ? 0.9 : 0;
  if (on) unlock();
}

/** Call from a tap: makes the audio, or wakes it after rest(). */
export function unlock() {
  if (!soundOn()) return;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.9;
    // one compressor over everything, so a hard strike and a splash together never clip
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}
/** Let the phone's audio go while no hole is shown. */
export function rest() { if (ctx && ctx.state === "running") ctx.suspend().catch(() => {}); }

const live = () => !!(ctx && ctx.state === "running" && soundOn());
function env(t, dur, peak, attack = 0.002) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  return g;
}
function noise(t, dur, { type = "bandpass", f = 1000, f2 = f, q = 1, gain = 0.3, attack = 0.002 } = {}) {
  const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = env(t, dur, gain, attack);
  src.buffer = noiseBuf; flt.type = type; flt.Q.value = q;
  flt.frequency.setValueAtTime(f, t); if (f2 !== f) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
  src.connect(flt); flt.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.8); src.stop(t + dur + 0.05);
}
function tone(t, dur, { f = 440, f2 = f, type = "sine", gain = 0.3, attack = 0.002 } = {}) {
  const o = ctx.createOscillator(), g = env(t, dur, gain, attack);
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

/** The power is set: a small click, and on the mark a bright note after it. */
export function tick(onMark = false) {
  if (!live()) return;
  const t = ctx.currentTime;
  tone(t, 0.035, { f: 1800, f2: 1500, type: "triangle", gain: 0.12 });
  if (onMark) tone(t + 0.025, 0.14, { f: 2640, f2: 2600, gain: 0.07, attack: 0.004 });
}

/**
 * The club meets the ball. club 0 driver, 1 iron, 2 wedge, 3 putter; power 0..1; q how well it was struck, 1 pure
 * down to about 0.2 well outside the white: a pure one cracks bright and loud, a miss is duller and thuds.
 */
export function strike(club, power, q) {
  if (!live()) return;
  const t = ctx.currentTime, p = Math.max(0, Math.min(1, power));
  if (club === 3) {
    tone(t, 0.07, { f: 950, f2: 640, type: "triangle", gain: 0.12 + 0.22 * p });
    noise(t, 0.025, { f: 3200, q: 2, gain: 0.05 + 0.08 * p });
    return;
  }
  const loud = (0.35 + 0.65 * p) * (0.55 + 0.45 * q);
  noise(t, 0.05 + 0.02 * q, { type: "bandpass", f: 2600 + 1800 * q, q: 0.7 + 1.5 * q, gain: 0.5 * loud });
  tone(t, 0.09, { f: [520, 700, 820][club] * (0.9 + 0.2 * q), f2: [520, 700, 820][club] * 0.45, gain: 0.35 * loud });
  if (q < 0.5) noise(t, 0.09, { type: "lowpass", f: 600, gain: 0.25 * loud });
  if (club === 0) tone(t, 0.14, { f: 3300, f2: 3100, type: "triangle", gain: 0.05 * q * loud });
  // pure and hard: a deep thump under the crack
  if (q >= 1 && p > 0.5) tone(t, 0.22, { f: 110, f2: 42, gain: 0.32 * p, attack: 0.003 });
  // the ball leaving: a short rush of air that falls away
  noise(t + 0.03, 0.25 + 0.4 * p, { f: 1500, f2: 450, q: 0.9, gain: 0.05 + 0.08 * p, attack: 0.04 });
}

/** The ball comes down, or bounces (gain under 1). kind: grass, green, hard, sand, snow, reeds, leaves, water, sea. */
export function land(kind, gain = 1) {
  if (!live()) return;
  const t = ctx.currentTime, g = Math.max(0.05, Math.min(1, gain));
  if (kind === "water" || kind === "sea") {
    const big = kind === "sea" ? 1.6 : 1;
    noise(t, 0.45 * big, { type: "lowpass", f: 3200, f2: 380, q: 0.6, gain: 0.45 * g, attack: 0.01 });
    tone(t, 0.12 * big, { f: 160, f2: 60, gain: 0.25 * g * big });
    for (let k = 0; k < 4; k++) { const f = 500 + Math.random() * 600; tone(t + 0.06 + k * 0.07 * big, 0.05, { f, f2: f * 1.6, gain: 0.07 * g }); }
    return;
  }
  if (kind === "sand") {
    noise(t, 0.2, { f: 1900, f2: 800, q: 0.7, gain: 0.35 * g, attack: 0.008 });
    tone(t, 0.06, { f: 110, f2: 70, gain: 0.18 * g });
    return;
  }
  // snow: a soft crunch and no knock; reeds: a dull thud in wet ground; leaves: a rush of them as it goes into the jungle
  if (kind === "snow") {
    noise(t, 0.16, { type: "lowpass", f: 1400, f2: 500, q: 0.8, gain: 0.32 * g, attack: 0.006 });
    noise(t + 0.02, 0.08, { f: 3000, q: 2, gain: 0.08 * g });
    return;
  }
  if (kind === "reeds") {
    tone(t, 0.08, { f: 120, f2: 60, gain: 0.35 * g });
    noise(t, 0.25, { type: "lowpass", f: 2200, f2: 500, q: 0.6, gain: 0.2 * g, attack: 0.01 });
    return;
  }
  if (kind === "leaves") {
    noise(t, 0.35, { type: "highpass", f: 2800, gain: 0.16 * g, attack: 0.03 });
    noise(t, 0.08, { f: 900, q: 2, gain: 0.15 * g });
    return;
  }
  if (kind === "hard") {
    tone(t, 0.05, { f: 320, f2: 180, gain: 0.32 * g });
    noise(t, 0.03, { f: 2500, q: 1.5, gain: 0.25 * g });
    return;
  }
  const green = kind === "green";
  tone(t, green ? 0.07 : 0.1, { f: green ? 220 : 140, f2: green ? 120 : 70, gain: (green ? 0.38 : 0.5) * g });
  noise(t, 0.06, { type: "lowpass", f: green ? 1500 : 700, gain: (green ? 0.14 : 0.24) * g });
}

/** The ball meets a tree: a hollow wooden knock, and a rustle of leaves when it hits hard. */
export function knock(gain = 1) {
  if (!live()) return;
  const t = ctx.currentTime, g = Math.max(0.1, Math.min(1, gain));
  tone(t, 0.08, { f: 260, f2: 150, type: "triangle", gain: 0.4 * g });
  noise(t, 0.04, { f: 900, q: 3, gain: 0.3 * g });
  if (g > 0.4) noise(t + 0.02, 0.3, { type: "highpass", f: 3500, gain: 0.08 * g, attack: 0.03 });
}

/** The ball meets the cup's rim and stays out, or rattles off the back on its way in: a short hard clack. */
export function rim(gain = 1) {
  if (!live()) return;
  const t = ctx.currentTime, g = Math.max(0.2, Math.min(1, gain));
  tone(t, 0.045, { f: 1500, f2: 700, type: "triangle", gain: 0.32 * g });
  noise(t, 0.03, { f: 4200, q: 3, gain: 0.22 * g });
  tone(t + 0.004, 0.06, { f: 420, f2: 300, gain: 0.14 * g });
}

/** In the hole: it rattles round the cup and drops, in step with the ball's fall drawn in game.js. */
export function cup() {
  if (!live()) return;
  const t = ctx.currentTime;
  [[0, 0.22], [0.055, 0.16], [0.1, 0.11]].forEach(([d, g]) => noise(t + d, 0.018, { f: 3400, q: 4, gain: g }));
  tone(t + 0.23, 0.09, { f: 380, f2: 250, type: "triangle", gain: 0.3 });
  noise(t + 0.23, 0.05, { type: "lowpass", f: 900, gain: 0.15 });
}

// a bell: the note and a quieter one an octave up, ringing out
function bell(t, f, gain) { tone(t, 0.8, { f, gain, attack: 0.004 }); tone(t, 0.35, { f: f * 2.01, gain: gain * 0.3, attack: 0.004 }); }
const CHEER = [[], [1568], [1319, 1976], [1047, 1319, 1568, 2093]];
/** After the drop: par one bell, a birdie two rising, an eagle or an ace four; level 0 (bogey and worse) none. */
export function cheer(level) {
  if (!live() || !level) return;
  const t = ctx.currentTime + 0.32;
  CHEER[Math.min(3, level)].forEach((f, k) => bell(t + k * 0.09, f, level === 1 ? 0.06 : 0.09));
}

/** A slide is fully charged: two quick bright notes. */
export function charged() {
  if (!live()) return;
  const t = ctx.currentTime;
  tone(t, 0.07, { f: 1320, type: "triangle", gain: 0.1 });
  tone(t + 0.06, 0.12, { f: 1980, type: "triangle", gain: 0.12 });
}

/** The slide's charge let go: a thump under a rush of air and a rising rasp, bigger the more there was (0..1). */
export function kick(power = 1) {
  if (!live()) return;
  const t = ctx.currentTime, p = Math.max(0.3, Math.min(1, power));
  tone(t, 0.16, { f: 120, f2: 55, gain: 0.4 * p });
  tone(t, 0.3 + 0.2 * p, { f: 150, f2: 150 + 260 * p, type: "sawtooth", gain: 0.09 * p, attack: 0.02 });
  noise(t, 0.35 + 0.3 * p, { f: 500, f2: 2600, q: 0.8, gain: 0.26 * p, attack: 0.03 });
}

// Cart Racer's motor and tyres run for a whole hole, unlike every sound above; null until sound is open.
export function motor() {
  if (!live()) return null;
  const t = ctx.currentTime, hum = ctx.createOscillator(), humLow = ctx.createBiquadFilter(), humGain = ctx.createGain();
  const tyres = ctx.createBufferSource(), band = ctx.createBiquadFilter(), tyreGain = ctx.createGain();
  const whine = ctx.createOscillator(), whineGain = ctx.createGain(), low = ctx.createBiquadFilter(), rumble = ctx.createGain();
  hum.type = "sawtooth"; humLow.type = "lowpass"; humLow.frequency.value = 500; humGain.gain.value = 0;
  hum.connect(humLow); humLow.connect(humGain); humGain.connect(master);
  tyres.buffer = noiseBuf; tyres.loop = true; band.type = "bandpass"; band.frequency.value = 1700; band.Q.value = 2.5; tyreGain.gain.value = 0;
  tyres.connect(band); band.connect(tyreGain); tyreGain.connect(master);
  // the same noise, low, for rough ground under the wheels; a thin note that climbs as a slide charges
  low.type = "lowpass"; low.frequency.value = 160; rumble.gain.value = 0;
  tyres.connect(low); low.connect(rumble); rumble.connect(master);
  whine.type = "triangle"; whineGain.gain.value = 0;
  whine.connect(whineGain); whineGain.connect(master);
  hum.start(t); tyres.start(t); whine.start(t);
  return {
    // speed 0..1.8 of cruising, slide 0..1, slip in rad, charge 0..1, rough 0..1, load -1..1 (slowing .. pulling)
    set(speed, slide, slip = 0, charge = 0, rough = 0, load = 0) {
      const now = ctx.currentTime;
      hum.frequency.setTargetAtTime(70 + 190 * speed + 22 * load, now, 0.06);
      humLow.frequency.setTargetAtTime(500 + 260 * Math.max(0, load), now, 0.08);
      humGain.gain.setTargetAtTime(0.02 + 0.05 * speed + 0.02 * Math.max(0, load), now, 0.08);
      band.frequency.setTargetAtTime(1400 + 1100 * slip, now, 0.05);
      tyreGain.gain.setTargetAtTime((0.06 + 0.22 * slip) * slide * Math.min(1, speed * 2), now, 0.05);
      rumble.gain.setTargetAtTime(0.5 * rough * Math.min(1, speed * 2), now, 0.08);
      whine.frequency.setTargetAtTime(520 + 620 * charge, now, 0.05);
      whineGain.gain.setTargetAtTime(charge > 0.05 ? 0.012 + 0.022 * charge : 0, now, 0.06);
    },
    stop() { const now = ctx.currentTime; for (const g of [humGain, tyreGain, rumble, whineGain]) g.gain.setTargetAtTime(0, now, 0.05); hum.stop(now + 0.3); tyres.stop(now + 0.3); whine.stop(now + 0.3); },
  };
}
