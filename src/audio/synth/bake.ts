/**
 * Baked one-shots: pure functions (no Web Audio, no DOM) that synthesise a mono sound into a
 * Float32Array. They run at load time in the browser (lazily, per family, counted against the
 * memory budget) and in Node for the offline asset build (tools/audio/bake.ts), which encodes
 * the long ones (thunder) to Opus and AAC to prove the streaming path.
 *
 * Every family is original synthesis: modal resonators for metal and glass, filtered noise for
 * air and friction, FM for birds, simple physical intuition for timing. No samples.
 */
import { Rng, Pink, Brown, OnePole, Biquad, Mode, TAU, clamp } from '../worklets/dsp';

export type Baker = (seed: number, sr: number) => Float32Array;

const len = (s: number, sr: number) => new Float32Array(Math.max(1, Math.round(s * sr)));
const env = (t: number, a: number, d: number) => (t < a ? t / a : Math.exp(-(t - a) / d));
function normalize(x: Float32Array, peak = 0.9) { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0) { const k = peak / m; for (let i = 0; i < x.length; i++) x[i] *= k; } return x; }
function fadeOut(x: Float32Array, sr: number, s = 0.01) { const n = Math.min(x.length, Math.round(s * sr)); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; }

function breath(s: number, sr: number, out: boolean) {
  const r = new Rng(s), d = out ? r.range(0.38, 0.48) : r.range(0.26, 0.34), o = new Float32Array(Math.round((out ? 0.55 : 0.4) * sr)), k = r.range(0.92, 1.08);
  const a = new Biquad().set('bp', (out ? 620 : 1050) * k, 1.6, sr), b = new Biquad().set('bp', (out ? 1500 : 2300) * k, 2, sr), hp = new OnePole(250, sr);
  for (let i = 0; i < d * sr; i++) { const u = i / (d * sr), e = out ? Math.min(1, u * 9) * (1 - u) ** 1.3 : Math.sin(Math.PI * Math.pow(u, 0.75)) ** 1.2, n = r.bi(); o[i] = hp.hp(a.run(n) + b.run(n) * 0.6 + n * 0.05) * e; }
  return fadeOut(normalize(o, 0.6), sr);
}
/** A startled breath in, sharp, stopped short. */
function gasp(s: number, sr: number, k: number) {
  const r = new Rng(s), o = len(0.45, sr), d = r.range(0.2, 0.3), a = new Biquad().set('bp', 900 * k, 2, sr), b = new Biquad().set('bp', 1900 * k, 2.5, sr), c = new Biquad().set('bp', 3300 * k, 2, sr), f = 330 * k * r.range(0.9, 1.1); let ph = 0;
  for (let i = 0; i < d * sr; i++) { const u = i / (d * sr), e = Math.min(1, u * 5) * Math.min(1, (1 - u) * 14), n = r.bi(); ph += f * (1 + 0.5 * u) / sr; o[i] = e * (a.run(n) + 0.8 * b.run(n) + 0.4 * c.run(n) + 0.1 * Math.sin(TAU * ph) * (1 - u)); }
  return fadeOut(normalize(o, 0.6), sr);
}
/**
 * A scream: harmonics of a voice that jumps up, holds and breaks, through an open mouth's resonances. What makes the ear take it for one is roughness: the
 * loudness flutters 40 to 90 times a second (Arnal et al. 2015, human screams), and the pitch is never steady.
 */
function scream(s: number, sr: number, f0: number, F: number[]) {
  const r = new Rng(s), dur = r.range(0.75, 1.05), o = len(1.3, sr), peak = f0 * r.range(0.9, 1.15), rough = r.range(45, 85), brk = r.range(0.62, 0.8), N = Math.floor(7500 / (peak * 1.1)), k = r.range(0.95, 1.06);
  const h = (f: number) => { let g = 0; for (let j = 0; j < F.length; j++) { const b = 0.16 * F[j] * k, x = (f - F[j] * k) / b; g += [1, 0.8, 0.5, 0.3][j] / (1 + x * x); } return g; };
  const lp = new OnePole(18, sr), am = new OnePole(rough, sr), bp = new Biquad().set('bp', F[1] * k * 1.4, 0.9, sr); let ph = 0, amps: number[] = [], f = 0;
  for (let i = 0; i < dur * sr; i++) {
    const t = i / sr, u = t / dur, up = 1 - Math.exp(-t / 0.05), fall = u > brk ? 1 - 0.45 * ((u - brk) / (1 - brk)) ** 1.5 : 1, j = lp.lp(r.bi()) * 1.6;
    f = peak * (0.62 + 0.38 * up) * fall * (1 + 0.05 * Math.sin(TAU * 5.3 * t) * u + j * 0.12); ph += f / sr; if (i % 64 === 0) amps = Array.from({ length: N }, (_, n) => h(f * (n + 1)) / Math.pow(n + 1, 0.35));
    let v = 0; for (let n = 0; n < N; n++) if (f * (n + 1) < sr * 0.45) v += amps[n] * Math.sin(TAU * ph * (n + 1) + n * n * 0.7);
    if (u > brk) v += 0.5 * amps[0] * Math.sin(Math.PI * ph) * (u - brk) * 3; // the voice breaks: half the pitch comes through
    const m = 1 - 0.45 * (0.5 + 0.5 * Math.sin(TAU * rough * t + 3 * am.lp(r.bi()))); o[i] = (v * m + bp.run(r.bi()) * 0.35) * Math.min(1, t / 0.03) * Math.min(1, (1 - u) * 7) * (0.85 + 0.15 * up);
  }
  return fadeOut(normalize(o, 0.8), sr);
}
/** The first touch of two small things: a breath of noise round `f`, `d` seconds long. */
function touch(o: Float32Array, sr: number, r: Rng, at: number, a: number, f: number, d: number) {
  const b = new Biquad().set('bp', f, 0.8, sr), i0 = Math.round(at * sr), n = Math.min(o.length - i0, Math.round(d * 7 * sr)); for (let i = 0; i < n; i++) { const t = i / sr; o[i0 + i] += b.run(r.bi()) * a * Math.min(1, t / 0.0004) * Math.exp(-t / d); }
}
function lowpass(o: Float32Array, sr: number, f: number) { const a = new OnePole(f, sr), b = new OnePole(f, sr); for (let i = 0; i < o.length; i++) o[i] = b.lp(a.lp(o[i])); return o; }
/** A radio's push button and the needle it drags: contact, a short soft run, the stop. In: up to F. Out: down to B flat. */
function slide(s: number, sr: number, dur: number, into: boolean) {
  const r = new Rng(s), o = len(dur, sr), run = into ? r.range(0.085, 0.1) : r.range(0.055, 0.065), bp = new Biquad(), n = Math.round(run * sr); touch(o, sr, r, 0, 0.3, 1500, 0.003); modal(o, sr, r, 0, [[into ? 233.1 : 349.2, 0.018, 0.4], [1250, 0.006, 0.15]], 0.001);
  for (let i = 0; i < n; i++) { const u = i / n; if (i % 32 === 0) bp.set('bp', into ? 500 + 700 * u : 1000 - 550 * u, 1.4, sr); o[Math.round(0.008 * sr) + i] += bp.run(r.bi()) * 0.16 * Math.sin(Math.PI * u) ** 0.7; }
  const e = run + 0.008; touch(o, sr, r, e, 0.4, into ? 1100 : 700, 0.004); modal(o, sr, r, e, into ? [[174.6, 0.045, 0.7], [349.2, 0.045, 0.7], [698.5, 0.02, 0.2], [116.5, 0.04, 0.5]] : [[116.5, 0.045, 0.9], [233.1, 0.035, 0.55], [466.2, 0.014, 0.15]], 0.0015);
  return fadeOut(into ? normalize(o, 0.8) : lowpass(normalize(o, 0.8), sr, 2200), sr, 0.04);
}
/** Sum of decaying modes excited by a short noise/impulse burst. */
function modal(out: Float32Array, sr: number, r: Rng, at: number, modes: [number, number, number][], strike = 0.002) {
  const ms = modes.map(([f, dec, a]) => { const m = new Mode(); m.start(f * (1 + r.bi() * 0.01), dec, a, sr); return m; });
  const lp = new OnePole(6000, sr); const sN = Math.round(strike * sr);
  const i0 = Math.round(at * sr);
  for (let i = i0; i < out.length; i++) {
    let v = 0; for (const m of ms) v += m.run();
    if (i - i0 < sN) v += lp.lp(r.bi()) * (1 - (i - i0) / sN) * 0.6;
    out[i] += v;
  }
}

/** `variants`: cap on baked variants (memory) for sounds where repetition is natural or rate jitter covers it. */
/** `sr`: bake at this rate instead of the bank's (content far below its Nyquist, e.g. a train kilometres off). */
export const BAKERS: Record<string, { bake: Baker; dur: number; gain?: number; variants?: number; sr?: number }> = {
  /** Car door: heavy panel thump, latch clack, a little window-glass rattle. */
  'door.slam': { dur: 0.6, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.6, sr), lp = new OnePole(260, sr), b = new Brown(r);
    for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = lp.lp(b.next()) * env(t, 0.002, 0.06) * 2.4; }
    modal(o, sr, r, 0.004, [[r.range(95, 130), 0.09, 0.7], [r.range(210, 260), 0.06, 0.4], [r.range(1800, 2400), 0.02, 0.15]]);
    modal(o, sr, r, 0.012, [[r.range(2500, 3400), 0.015, 0.25], [r.range(4100, 5200), 0.01, 0.15]], 0.0008); // latch
    return fadeOut(normalize(o, 0.85), sr);
  } },
  /** City bus door: pneumatic exhaust hiss, then the fold-door clunk. */
  'bus.door': { dur: 1.6, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.6, sr), hp = new OnePole(1800, sr), bp = new Biquad().set('bp', 3200, 1.2, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = bp.run(hp.hp(r.bi())) * (t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) / 0.35)) * 0.9; }
    modal(o, sr, r, 0.45, [[r.range(140, 180), 0.08, 0.8], [r.range(620, 720), 0.05, 0.3], [r.range(1500, 1900), 0.03, 0.2]], 0.004);
    return fadeOut(normalize(o, 0.8), sr);
  } },
  /** Light car-to-car impact: crumple noise, panel modes, bumper chrome ring. */
  /** Fender-bender: a 1970s chrome bumper tapping another (clank and ring), a short sheet-metal crumple, a few bits falling. */
  'impact.fender': { variants: 3, dur: 1.2, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.2, sr);
    modal(o, sr, r, 0, [[r.range(160, 220), 0.12, 0.9], [r.range(430, 520), 0.09, 0.6], [r.range(1150, 1400), 0.06, 0.35], [r.range(2600, 3100), 0.03, 0.2]], 0.004);
    const bp = new Biquad().set('bp', 1600, 0.8, sr); for (let i = Math.round(0.01 * sr); i < 0.16 * sr; i++) { const t = i / sr; o[i] += bp.run(r.bi()) * 0.35 * Math.exp(-(t - 0.01) / 0.05) * (r.next() < 0.3 ? 1.6 : 1); }
    for (let k = 0; k < 4; k++) modal(o, sr, r, r.range(0.25, 0.9), [[r.range(1800, 4000), 0.02, r.range(0.04, 0.12)]], 0.0005);
    return fadeOut(normalize(o, 0.8), sr);
  } },
  // Fights (world/fights.ts). A punch is a dull thing: weight and cloth, with a little skin on top.
  /** To the body: ribs and a jacket. */
  'fight.body': { variants: 6, dur: 0.32, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.32, sr), lp = new OnePole(r.range(480, 700), sr), bp = new Biquad().set('bp', r.range(900, 1300), 0.8, sr); for (let i = 0; i < o.length; i++) { const t = i / sr, n = r.bi(); o[i] = lp.lp(n) * Math.min(1, t / 0.002) * Math.exp(-t / 0.022) * 2.6 + bp.run(n) * Math.exp(-t / 0.009) * 0.5; }
    modal(o, sr, r, 0, [[r.range(72, 100), 0.05, 0.9], [r.range(150, 200), 0.03, 0.5]], 0.004); cloth(r, o, sr, 0.01, 0.16, 0.35); return fadeOut(normalize(o, 0.85), sr);
  } },
  /** To the head: harder, shorter, knuckles on bone. */
  'fight.head': { variants: 6, dur: 0.24, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.24, sr), bp = new Biquad().set('bp', r.range(1500, 2100), 0.9, sr), lp = new OnePole(800, sr); for (let i = 0; i < o.length; i++) { const t = i / sr, n = r.bi(); o[i] = bp.run(n) * Math.exp(-t / 0.007) * 1.5 + lp.lp(n) * Math.min(1, t / 0.001) * Math.exp(-t / 0.014) * 1.9; }
    modal(o, sr, r, 0, [[r.range(110, 150), 0.03, 0.7], [r.range(420, 560), 0.014, 0.6], [r.range(950, 1200), 0.008, 0.35]], 0.0015); return fadeOut(normalize(o, 0.85), sr);
  } },
  /** Caught on the forearms: a slap of sleeve, no weight behind it. */
  'fight.block': { variants: 4, dur: 0.26, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.26, sr); hit(o, sr, r, 0, 0.8, 1300); modal(o, sr, r, 0, [[r.range(180, 240), 0.02, 0.5]], 0.002); cloth(r, o, sr, 0, 0.2, 1.1); return fadeOut(normalize(o, 0.7), sr);
  } },
  /** An arm through the air: soft, more felt than heard. */
  'fight.swing': { variants: 5, dur: 0.24, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.24, sr), bp = new Biquad(), pk = r.range(0.09, 0.12); for (let i = 0; i < o.length; i++) { const t = i / sr, e = Math.exp(-(((t - pk) / 0.035) ** 2)); if (i % 32 === 0) bp.set('bp', 320 + 620 * e, 1.1, sr); o[i] = bp.run(r.bi()) * e; } return fadeOut(normalize(o, 0.5), sr);
  } },
  /** Two fists in a coat: the seams take it. */
  'fight.grab': { variants: 4, dur: 0.55, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.55, sr); hit(o, sr, r, 0, 0.45, 1000); hit(o, sr, r, r.range(0.05, 0.09), 0.35, 1100); cloth(r, o, sr, 0, 0.24, 1.5); cloth(r, o, sr, 0.2, 0.32, 1.1); return fadeOut(normalize(o, 0.65), sr);
  } },
  // Crashes, in layers mixed by how hard (vehicles/carEvents.ts): the shells meeting, the sheet metal folding, what comes loose.
  /** Two car bodies (or one and a wall) meeting: a deep, short thud with the panels' boom behind it. */
  'crash.thud': { variants: 4, dur: 0.9, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.9, sr), lp = new OnePole(260, sr), b = new Brown(r); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = lp.lp(b.next()) * Math.min(1, t / 0.002) * Math.exp(-t / 0.07) * 4; }
    modal(o, sr, r, 0, [[r.range(48, 66), 0.13, 1], [r.range(92, 130), 0.1, 0.8], [r.range(210, 290), 0.07, 0.4], [r.range(480, 640), 0.04, 0.2]], 0.004); return fadeOut(normalize(o, 0.9), sr);
  } },
  /** Sheet metal folding: a dense run of buckles, each a small bent-panel ring, thinning out as the energy goes. */
  'crash.crumple': { variants: 4, dur: 1.1, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.1, sr), bp = new Biquad().set('bp', 1500, 0.6, sr); let t = 0.003;
    while (t < 0.75) { const a = Math.exp(-t / 0.22) * r.range(0.3, 1), f = r.range(260, 900); modal(o, sr, r, t, [[f, 0.03, a * 0.5], [f * r.range(2.1, 2.9), 0.022, a * 0.4], [f * r.range(4.2, 6), 0.012, a * 0.3]], 0.0012); t += r.exp(85 * Math.exp(-t / 0.3) + 8); }
    for (let i = 0; i < 0.6 * sr; i++) { const q = i / sr; o[i] += bp.run(r.bi()) * Math.min(1, q / 0.005) * Math.exp(-q / 0.12) * 0.5; } return fadeOut(normalize(o, 0.85), sr);
  } },
  /** What comes loose and lands: trim, clips and lens bits skipping on the road, a hubcap circling down. */
  'crash.debris': { variants: 4, dur: 2.4, bake: (s, sr) => {
    const r = new Rng(s), o = len(2.4, sr); for (let k = 0; k < 14; k++) { let t = r.range(0.15, 0.7), gap = r.range(0.09, 0.2), a = r.range(0.08, 0.3); const f = r.range(1700, 5200); for (let j = 0; j < 5 && t < 2.2; j++) { modal(o, sr, r, t, [[f * r.range(0.97, 1.03), 0.025, a], [f * 1.7, 0.012, a * 0.5]], 0.0004); t += gap; gap *= 0.68; a *= 0.6; } }
    if (r.next() < 0.6) { let t = r.range(0.5, 0.8), gap = 0.16; const f = r.range(620, 900); while (t < 2.25 && gap > 0.018) { modal(o, sr, r, t, [[f, 0.09, 0.22], [f * 2.32, 0.06, 0.15], [f * 4.1, 0.03, 0.08]], 0.001); t += gap; gap *= 0.9; } }
    return fadeOut(normalize(o, 0.6), sr, 0.05);
  } },
  /** Bodywork dragged along something: stick-slip metal, never a clean tone. */
  'crash.scrape': { variants: 4, dur: 0.9, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.9, sr), b1 = new Biquad(), b2 = new Biquad(); let g = 0, f = r.range(1500, 2300);
    for (let i = 0; i < o.length; i++) { const t = i / sr; if (i % 64 === 0) { f = Math.max(900, Math.min(3200, f + r.bi() * 130)); b1.set('bp', f, 5, sr); b2.set('bp', f * 2.3, 6, sr); } if (r.next() < 0.004) g = r.range(0.4, 1); g *= 0.9992; const n = r.bi(); o[i] = (b1.run(n) + b2.run(n) * 0.6) * (0.3 + g) * Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 0.5; }
    return fadeOut(normalize(o, 0.6), sr);
  } },
  /** A headlamp or tail lens: a small pop and a few bits. */
  'crash.lamp': { variants: 3, dur: 0.6, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.6, sr); modal(o, sr, r, 0, [[r.range(1300, 1800), 0.012, 0.5], [r.range(3800, 5200), 0.02, 0.5]], 0.0004); for (let k = 0; k < 11; k++) modal(o, sr, r, r.range(0.005, 0.4) ** 1.2, [[r.range(3500, 9500), r.range(0.01, 0.05), r.range(0.08, 0.3)]], 0.0002); return fadeOut(normalize(o, 0.6), sr);
  } },
  /** Laminated glass cracking without falling out: a split and the crack running. */
  'crash.crack': { variants: 3, dur: 0.35, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.35, sr); for (let k = 0, t = 0; k < 9 && t < 0.25; k++) { modal(o, sr, r, t, [[r.range(2600, 6400), 0.008, r.range(0.4, 1) * Math.exp(-t / 0.1)], [r.range(900, 1400), 0.01, 0.35 * Math.exp(-t / 0.05)]], 0.0002); t += r.range(0.004, 0.04); } return fadeOut(normalize(o, 0.7), sr);
  } },
  /** A tyre letting go: the crack, then the air. */
  'tyre.burst': { variants: 3, dur: 1.0, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.0, sr), lp = new OnePole(900, sr), hp = new OnePole(1800, sr); for (let i = 0; i < o.length; i++) { const t = i / sr, n = r.bi(); o[i] = lp.lp(n) * Math.exp(-t / 0.018) * 2.4 + hp.hp(r.bi()) * Math.min(1, t / 0.01) * Math.exp(-t / 0.2) * 0.35; }
    modal(o, sr, r, 0, [[r.range(80, 110), 0.05, 0.8]], 0.002); return fadeOut(normalize(o, 0.95), sr);
  } },
  /** One slap of a flat tyre's casing on the road. */
  'tyre.flap': { variants: 4, dur: 0.16, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.16, sr), bp = new Biquad().set('bp', r.range(320, 460), 0.9, sr); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = bp.run(r.bi()) * Math.min(1, t / 0.003) * Math.exp(-t / 0.028); } modal(o, sr, r, 0, [[r.range(90, 120), 0.03, 0.4]], 0.003); return fadeOut(normalize(o, 0.7), sr);
  } },
  /** The starter: a whining motor dragged down by each compression, about five to the second. */
  'engine.crank': { variants: 3, dur: 1.4, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.4, sr), bp = new Biquad().set('bp', 1900, 1.2, sr), lp = new OnePole(420, sr), rate = r.range(4.6, 5.6); let ph = 0, q = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, c = 0.5 + 0.5 * Math.cos(TAU * rate * t), f = 245 * (1 - 0.17 * c) * Math.min(1, 0.4 + t / 0.12); ph += f / sr; q += f * 7.02 / sr; const saw = (ph % 1) * 2 - 1, e = Math.min(1, t / 0.03) * Math.min(1, (1.4 - t) / 0.05); o[i] = (lp.lp(saw) * 0.8 + Math.sin(TAU * q) * 0.12 + bp.run(r.bi()) * (0.12 + 0.2 * c ** 3)) * (0.7 + 0.3 * c) * e; }
    for (let k = 0; k < 1.4 * rate; k++) modal(o, sr, r, k / rate, [[r.range(75, 95), 0.05, 0.5]], 0.006); modal(o, sr, r, 0, [[r.range(1700, 2300), 0.01, 0.4]], 0.0005); return fadeOut(normalize(o, 0.7), sr);
  } },
  /** The engine dying: a few uneven last beats and the whole car rocking on its mounts. */
  'engine.stall': { variants: 3, dur: 1.0, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.0, sr); let t = 0.01, gap = 0.07; for (let k = 0; k < 6 && t < 0.8; k++) { modal(o, sr, r, t, [[r.range(52, 70), 0.05, 0.9 * 0.8 ** k], [r.range(130, 170), 0.04, 0.5 * 0.8 ** k]], 0.006); t += gap; gap *= r.range(1.2, 1.5); } modal(o, sr, r, t, [[r.range(300, 420), 0.03, 0.25], [r.range(900, 1200), 0.015, 0.12]], 0.002); return fadeOut(normalize(o, 0.75), sr);
  } },
  'impact.light': { dur: 1.0, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.0, sr), p = new Pink(r), lp = new OnePole(2200, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = lp.lp(p.next()) * env(t, 0.001, 0.05) * (1 + 0.6 * Math.sin(t * 90)) * 1.6; }
    modal(o, sr, r, 0, [[r.range(70, 110), 0.12, 0.9], [r.range(180, 260), 0.09, 0.5], [r.range(900, 1400), 0.12, 0.25], [r.range(2300, 3100), 0.25, 0.12]]);
    return fadeOut(normalize(o, 0.9), sr);
  } },
  /** Heavy impact: sustained crunch with stochastic metal tearing and a low body thud. */
  'impact.heavy': { dur: 1.8, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.8, sr), b = new Brown(r), bp = new Biquad().set('bp', 1300, 0.7, sr), lp = new OnePole(180, sr);
    let crack = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / sr; if (r.next() < 0.004 * Math.exp(-t / 0.3)) crack = r.range(0.4, 1);
      crack *= 0.997;
      o[i] = lp.lp(b.next()) * env(t, 0.001, 0.15) * 3 + bp.run(r.bi()) * (env(t, 0.002, 0.25) * 0.8 + crack);
    }
    modal(o, sr, r, 0, [[r.range(55, 80), 0.2, 1], [r.range(140, 190), 0.15, 0.6], [r.range(600, 900), 0.2, 0.3], [r.range(1700, 2600), 0.35, 0.15], [r.range(3500, 4800), 0.3, 0.08]]);
    return fadeOut(normalize(o, 0.95), sr);
  } },
  /** Glass shatter: dense cloud of high modes with falling shards afterwards. */
  'glass': { dur: 1.6, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.6, sr);
    for (let k = 0; k < 60; k++) { const at = k < 20 ? r.range(0, 0.04) : r.range(0.08, 1.2) ** 1.3; modal(o, sr, r, at, [[r.range(2500, 9000), r.range(0.02, 0.12), r.range(0.05, 0.3) * (k < 20 ? 1 : 0.5)], [r.range(4000, 11000), 0.04, 0.1]], 0.0005); }
    const hp = new OnePole(3000, sr); for (let i = 0; i < Math.min(o.length, sr * 0.08); i++) o[i] += hp.hp(r.bi()) * (1 - i / (sr * 0.08)) * 0.8;
    return fadeOut(normalize(o, 0.8), sr);
  } },
  /** Brake squeal at walking pace: a slowly wavering high whistle. */
  'brake.squeal': { dur: 1.4, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.4, sr); const f = r.range(2600, 4200); let ph = 0; const bp = new Biquad().set('bp', f, 20, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; ph += (f * (1 + 0.012 * Math.sin(TAU * 5.5 * t) + 0.004 * r.bi())) / sr; const e = Math.sin(Math.PI * clamp(t / 1.3, 0, 1)) ** 0.6; o[i] = (Math.sin(TAU * ph) * 0.7 + bp.run(r.bi()) * 2) * e; }
    return fadeOut(normalize(o, 0.6), sr);
  } },
  /** Signal-controller relay click (electromechanical cabinets of the era). */
  'signal.click': { dur: 0.15, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.15, sr);
    modal(o, sr, r, 0, [[r.range(1800, 2300), 0.012, 0.6], [r.range(3500, 4200), 0.008, 0.4], [r.range(420, 520), 0.02, 0.3]], 0.0006);
    modal(o, sr, r, r.range(0.035, 0.05), [[r.range(1600, 2100), 0.01, 0.3], [r.range(3800, 4500), 0.006, 0.2]], 0.0005);
    return fadeOut(normalize(o, 0.7), sr);
  } },
  /** Loose manhole cover rocked by a wheel: the double clank every New Yorker knows. */
  'manhole.clank': { dur: 0.9, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.9, sr);
    const modes = (): [number, number, number][] => [[r.range(180, 230), 0.25, 0.9], [r.range(410, 470), 0.18, 0.5], [r.range(960, 1100), 0.12, 0.3], [r.range(2100, 2500), 0.06, 0.15]];
    modal(o, sr, r, 0, modes(), 0.002); modal(o, sr, r, r.range(0.09, 0.16), modes().map(([f, d, a]) => [f * 1.01, d, a * 0.7] as [number, number, number]), 0.002);
    return fadeOut(normalize(o, 0.9), sr);
  } },
  /** Garment-district handcart over pavement joints: a burst of wheel rattles. */
  'cart.rattle': { dur: 2.2, bake: (s, sr) => {
    const r = new Rng(s), o = len(2.2, sr); let t = 0.02;
    while (t < 2.0) { modal(o, sr, r, t, [[r.range(300, 600), 0.03, 0.4], [r.range(1200, 2400), 0.02, 0.2]], 0.002); t += r.range(0.04, 0.12) + (r.next() < 0.1 ? 0.25 : 0); }
    const lp = new OnePole(900, sr), b = new Brown(r); for (let i = 0; i < o.length; i++) o[i] += lp.lp(b.next()) * 0.25 * Math.sin(Math.PI * i / o.length);
    return fadeOut(normalize(o, 0.7), sr);
  } },
  /** A stoneware plate set on formica, or on the pile. */
  'food.plate': { variants: 5, dur: 0.5, bake: (s, sr) => { const r = new Rng(s), o = len(0.5, sr), f = r.range(1500, 2100), n = r.next() < 0.4 ? 2 : 1; for (let k = 0; k < n; k++) modal(o, sr, r, k * r.range(0.05, 0.1), [[f, 0.035, 0.6], [f * 1.72, 0.028, 0.4], [f * 2.6, 0.018, 0.25], [r.range(180, 260), 0.02, 0.4]], 0.0008); return fadeOut(normalize(o, 0.55), sr); } },
  /** Eggs on a griddle: two cracks, then the fat takes them. */
  'food.egg': { variants: 3, dur: 5, bake: (s, sr) => { const r = new Rng(s), o = len(5, sr), hp = new Biquad().set('bp', 5200, 0.5, sr); for (const t of [0.05, 0.75]) modal(o, sr, r, t, [[r.range(1900, 2500), 0.006, 0.5], [r.range(700, 950), 0.01, 0.35]], 0.003); let pop = 0; for (let i = Math.round(0.95 * sr); i < o.length; i++) { const t = i / sr - 0.95, k = Math.min(1, t / 0.08) * (0.3 + 0.7 * Math.exp(-t / 1.1)); if (r.next() < 26 / sr) pop = r.range(0.5, 1.6); pop *= 0.9975; o[i] += hp.run(r.bi()) * k * (0.32 + pop); } return fadeOut(normalize(o, 0.45), sr, 1.2); } },
  /** A steel spatula scraped along the griddle, tapped off at the edge. */
  'food.scrape': { variants: 4, dur: 0.9, bake: (s, sr) => { const r = new Rng(s), o = len(0.9, sr), bp = new Biquad(), d = r.range(0.25, 0.45); for (let i = 0; i < d * sr; i++) { const u = i / (d * sr); if (i % 32 === 0) bp.set('bp', 2300 + 1500 * u, 2.2, sr); o[i] = bp.run(r.bi()) * Math.sin(Math.PI * Math.min(1, u * 1.2)) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 58 * i / sr)); } for (const t of [d + 0.06, d + 0.17]) modal(o, sr, r, t, [[r.range(2600, 3100), 0.03, 0.6], [r.range(4300, 5200), 0.02, 0.3], [430, 0.02, 0.3]], 0.0006); return fadeOut(normalize(o, 0.5), sr); } },
  /** The desk bell at the pass: an order is up. */
  'food.passbell': { variants: 2, dur: 1.6, bake: (s, sr) => { const r = new Rng(s), o = len(1.6, sr), f = 2350; for (const t of r.next() < 0.5 ? [0] : [0, 0.19]) modal(o, sr, r, t, [[f, 0.5, 0.6], [f * 2.32, 0.22, 0.25], [f * 0.5, 0.05, 0.2]], 0.0005); return fadeOut(normalize(o, 0.5), sr, 0.3); } },
  /** A spoon round a thick cup, then twice on the rim. */
  'food.spoon': { variants: 4, dur: 1.5, bake: (s, sr) => { const r = new Rng(s), o = len(1.5, sr), n = r.range(4, 7) | 0; for (let k = 0; k < n; k++) modal(o, sr, r, 0.03 + k * r.range(0.13, 0.16), [[r.range(2700, 3300), 0.012, 0.22], [r.range(1100, 1400), 0.014, 0.15]], 0.0005); for (const t of [1.05, 1.17]) modal(o, sr, r, t, [[2950, 0.06, 0.45], [5100, 0.03, 0.2]], 0.0004); return fadeOut(normalize(o, 0.45), sr); } },
  /** Coffee from a glass pot: the cup's note rises as it fills. */
  'food.pour': { variants: 3, dur: 2.2, bake: (s, sr) => { const r = new Rng(s), o = len(2.2, sr); let t = 0.05; while (t < 1.8) { modal(o, sr, r, t, [[(700 + 900 * (t / 1.8) ** 1.5) * r.range(0.85, 1.18), 0.01, r.range(0.08, 0.3)]], 0.0004); t += r.range(0.004, 0.018); } modal(o, sr, r, 1.95, [[1700, 0.03, 0.35], [2900, 0.02, 0.2]], 0.0008); return fadeOut(normalize(o, 0.4), sr); } },
  /** A tower bell: hum, prime, minor tierce, quint and nominal, the clapper's knock, seven seconds dying away. `rate` sets its size. */
  'wonder.bell': { variants: 1, dur: 7, bake: (s, sr) => { const r = new Rng(s), o = len(7, sr), f = 392; modal(o, sr, r, 0, [[f * 0.5, 3.2, 0.5], [f, 1.9, 0.55], [f * 1.003, 1.8, 0.25], [f * 1.19, 1.6, 0.5], [f * 1.5, 0.9, 0.22], [f * 2, 1.2, 0.5], [f * 2.52, 0.6, 0.18], [f * 3.01, 0.5, 0.2], [f * 4.1, 0.3, 0.12], [f * 5.4, 0.16, 0.08]], 0.002); return fadeOut(normalize(o, 0.7), sr, 0.8); } },
  /** A knife grinder's brass hand bell, one swing. */
  'wonder.handbell': { variants: 2, dur: 1.6, bake: (s, sr) => { const r = new Rng(s), o = len(1.6, sr), f = 1240; for (const [t, a] of [[0, 1], [0.13, 0.55]]) modal(o, sr, r, t, [[f, 0.45, 0.6 * a], [f * 2.41, 0.25, 0.4 * a], [f * 3.93, 0.14, 0.25 * a], [f * 5.6, 0.07, 0.12 * a]], 0.0008); return fadeOut(normalize(o, 0.6), sr, 0.3); } },
  /** Two or three hundred buttons poured from a drawer into a tin scale pan: a long bright rattle, the last few one by one. */
  'wonder.buttons': { variants: 2, dur: 3.2, bake: (s, sr) => { const r = new Rng(s), o = len(3.2, sr); for (let k = 0; k < 260; k++) { const u = r.next(), t = k > 250 ? 1.9 + (k - 250) * 0.11 + r.range(0, 0.05) : 0.05 + 1.9 * (1 - Math.pow(1 - u, 1.6)), a = r.range(0.08, 0.35); modal(o, sr, r, t, [[r.range(2600, 6200), 0.006, a], [r.range(820, 1150), 0.03, a * 0.5 * (t < 0.6 ? 1 : 0.4)]], 0.0003); } return fadeOut(normalize(o, 0.6), sr, 0.2); } },
  /** A cellar of sewing machines through a grate: each runs a seam, stops, turns the cloth, runs again. The band under the street keeps the low part. */
  'wonder.sewing': { variants: 1, dur: 8, bake: (s, sr) => { const r = new Rng(s), o = len(8, sr), lp = new OnePole(1500, sr); for (let m = 0; m < 9; m++) { let t = r.range(-1, 0.5); const f = r.range(150, 260), rate = r.range(24, 38), a = r.range(0.3, 1); while (t < 7.9) { const run = r.range(0.5, 2.6); for (let u = 0; u < run; u += 1 / (rate * Math.min(1, 0.4 + u * 4))) if (t + u > 0 && t + u < 7.97) modalShort(o, sr, r, t + u, f, a); t += run + r.range(0.3, 1.4); } } for (let i = 0; i < o.length; i++) o[i] = lp.lp(o[i]); return normalize(o, 0.5); } },
  /** A shop fan whose current is gone: the blades' note and the motor's hum sink together, a tick from the cage at the end. */
  'wonder.fan': { variants: 3, dur: 6, bake: (s, sr) => { const r = new Rng(s), o = len(6, sr), bp = new Biquad(), f0 = r.range(84, 98); let ph = 0, turn = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, k = Math.exp(-t / 1.9), f = f0 * k; ph += f / sr; turn += f / 4 / sr; if (i % 64 === 0) bp.set('bp', 300 + 1500 * k, 0.8, sr); const blade = Math.sin(2 * Math.PI * ph) + 0.45 * Math.sin(4 * Math.PI * ph) + 0.2 * Math.sin(6 * Math.PI * ph); o[i] = blade * 0.35 * k + bp.run(r.bi()) * k * k * (0.5 + 0.5 * Math.sin(2 * Math.PI * ph)) * 0.9 + (Math.floor(turn) !== Math.floor(turn - f / 4 / sr) && k < 0.35 ? 0.5 * k : 0); } return fadeOut(normalize(o, 0.55), sr, 1); } },
  'wonder.sax.wrong': { variants: 1, dur: 27, bake: (s, sr) => saxBars(s, sr, false) },
  'wonder.sax.right': { variants: 1, dur: 27, bake: (s, sr) => saxBars(s, sr, true) },
  /** Small casters on a sidewalk: grit under hard rubber, the frame humming, one wheel that flutters. */
  'trade.roll': { dur: 4, bake: (s, sr) => {
    const r = new Rng(s), o = len(4, sr), b = new Brown(r), bp = new Biquad().set('bp', 420, 0.7, sr), hi = new Biquad().set('bp', 2100, 0.8, sr); let g = 0, tick = 0;
    for (let i = 0; i < o.length; i++) { if (--tick <= 0) { tick = Math.round(sr * r.range(0.004, 0.03)); g = r.range(0.3, 1); } g *= 0.9994; const n = r.bi(); o[i] = bp.run(b.next() * 2 + n * 0.25) * 1.6 + hi.run(n * g) * 0.35 * (1 + 0.6 * Math.sin(2 * Math.PI * 7.3 * i / sr)); }
    return normalize(o, 0.6); } },
  'voice.scream.woman': { variants: 3, dur: 1.3, bake: (s, sr) => scream(s, sr, 1050, [950, 1550, 2900, 4100]) },
  'voice.scream.man': { variants: 3, dur: 1.1, bake: (s, sr) => scream(s, sr, 480, [780, 1300, 2600, 3500]) },
  'voice.gasp.woman': { variants: 3, dur: 0.45, bake: (s, sr) => gasp(s, sr, 1.15) },
  'voice.gasp.man': { variants: 3, dur: 0.45, bake: (s, sr) => gasp(s, sr, 0.95) },
  /** One pair of hands: two palms and the air between them. */
  'clap.hands': { variants: 4, dur: 0.16, bake: (s, sr) => { const r = new Rng(s), o = len(0.16, sr), a = new Biquad().set('bp', r.range(900, 1500), 1.4, sr), b = new Biquad().set('bp', r.range(2200, 3400), 1.1, sr); for (let i = 0; i < o.length; i++) { const t = i / sr, n = r.bi(); o[i] = (a.run(n) + 0.6 * b.run(n)) * Math.min(1, t / 0.0008) * (Math.exp(-t / 0.011) + 0.12 * Math.exp(-t / 0.045)); } return fadeOut(normalize(o, 0.7), sr); } },
  /** A clothes rack over a joint: a caster's knock, the pipe frame, wire hangers shivering along the rail. */
  'trade.rack': { gain: 1.5, variants: 5, dur: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.6, sr); modal(o, sr, r, 0, [[r.range(240, 340), 0.03, 0.6], [r.range(900, 1300), 0.02, 0.35]], 0.002); for (let k = 0, t = 0.015; k < 9; k++) { t += r.range(0.008, 0.045); modal(o, sr, r, t, [[r.range(2600, 4200), 0.03, 0.09 * (1 - k / 11)], [r.range(5200, 7400), 0.02, 0.05 * (1 - k / 11)]], 0.0004); } return fadeOut(normalize(o, 0.6), sr); } },
  /** A hand truck over a joint: the wheel drops, the steel plate and the load answer. */
  'trade.truck': { variants: 5, dur: 0.45, bake: (s, sr) => { const r = new Rng(s), o = len(0.45, sr); modal(o, sr, r, 0, [[r.range(95, 130), 0.06, 0.9], [r.range(320, 430), 0.035, 0.5], [r.range(1500, 1900), 0.02, 0.15]], 0.003); modal(o, sr, r, r.range(0.03, 0.06), [[r.range(500, 700), 0.03, 0.25], [r.range(2100, 2700), 0.015, 0.1]], 0.001); return fadeOut(normalize(o, 0.65), sr); } },
  /** Under a lit marquee: transformers at twice the mains, and the flasher drum whose contacts make the bulbs chase, about five steps a second. */
  'trade.marquee': { dur: 5, bake: (s, sr) => marqueeHum(s, sr, true) },
  'trade.neon': { dur: 5, bake: (s, sr) => marqueeHum(s, sr, false) },
  /** A galvanized pail set down on concrete, half full: the bail drops after it. */
  'trade.pail': { gain: 2, variants: 4, dur: 0.8, bake: (s, sr) => { const r = new Rng(s), o = len(0.8, sr), f = r.range(380, 520); modal(o, sr, r, 0, [[f, 0.09, 0.7], [f * 2.3, 0.06, 0.4], [f * 3.9, 0.04, 0.2]], 0.002); const t = r.range(0.1, 0.25); modal(o, sr, r, t, [[r.range(1700, 2300), 0.05, 0.25], [r.range(3300, 4100), 0.03, 0.12]], 0.0006); modal(o, sr, r, t + 0.07, [[r.range(1700, 2300), 0.04, 0.12]], 0.0005); return fadeOut(normalize(o, 0.6), sr); } },
  /** Water tipped from one pail into another: bubbles, falling in pitch as it fills. */
  'trade.pour': { gain: 2.5, variants: 3, dur: 1.8, bake: (s, sr) => { const r = new Rng(s), o = len(1.8, sr), bp = new Biquad().set('bp', 1800, 0.7, sr); for (let i = 0; i < o.length; i++) { const t = i / sr / 1.8; o[i] = bp.run(r.bi()) * 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.1)); } let t = 0.05; while (t < 1.5) { modal(o, sr, r, t, [[r.range(500, 900) * (1 + 0.7 * t), 0.012, r.range(0.1, 0.4)]], 0.0004); t += r.range(0.006, 0.03); } return fadeOut(normalize(o, 0.5), sr); } },
  /** Shears through a bunch of stems. */
  'trade.snip': { gain: 2, variants: 4, dur: 0.3, bake: (s, sr) => { const r = new Rng(s), o = len(0.3, sr), hp = new Biquad().set('bp', 3400, 1, sr); for (let i = 0; i < 0.06 * sr; i++) o[i] = hp.run(r.bi()) * (r.next() < 0.08 ? 1 : 0.25) * (i / (0.06 * sr)); modal(o, sr, r, 0.06, [[r.range(3000, 3800), 0.02, 0.5], [r.range(5400, 6600), 0.015, 0.3]], 0.0005); return fadeOut(normalize(o, 0.5), sr); } },
  /** Loading dock: steel dock plate or roll-up door slammed down. */
  'dock.bang': { dur: 2.0, bake: (s, sr) => {
    const r = new Rng(s), o = len(2.0, sr);
    modal(o, sr, r, 0, [[r.range(70, 95), 0.5, 1], [r.range(160, 210), 0.4, 0.6], [r.range(350, 450), 0.35, 0.4], [r.range(820, 1000), 0.25, 0.2], [r.range(1900, 2300), 0.15, 0.1]], 0.004);
    return fadeOut(normalize(o, 0.9), sr);
  } },
  /** Condensate drip from a window AC unit onto the sidewalk (or a puddle): a tick and a small bubble. */
  'drip': { dur: 0.18, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.18, sr), hp = new OnePole(2500, sr);
    for (let i = 0; i < sr * 0.002; i++) o[i] += hp.hp(r.bi()) * (1 - i / (sr * 0.002)) * 0.5;
    const f = r.range(900, 2200); const m = new Mode(); m.start(f, r.range(0.02, 0.05), r.next() < 0.6 ? 0.6 : 0.15, sr, 3);
    for (let i = 0; i < o.length; i++) o[i] += m.run();
    return fadeOut(normalize(o, 0.6), sr);
  } },
  /** Two-finger cab-hailing whistle. */
  'whistle.hail': { dur: 0.9, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.9, sr); let ph = 0; const f0 = r.range(2300, 2900), hp = new OnePole(2000, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; const f = t < 0.12 ? f0 * (0.8 + 0.2 * t / 0.12) : f0 * (1 + 0.04 * Math.sin(TAU * 3 * t)) * (t > 0.6 ? 1 - (t - 0.6) * 0.5 : 1); ph += f / sr; const e = clamp(t / 0.04, 0, 1) * (t > 0.75 ? Math.max(0, 1 - (t - 0.75) / 0.12) : 1); o[i] = (Math.sin(TAU * ph) + hp.hp(r.bi()) * 0.12) * e; }
    return fadeOut(normalize(o, 0.7), sr);
  } },
  /** Footsteps by surface: heel strike then toe roll; surface sets the spectrum and grit. */
  'step.concrete': { dur: 0.22, bake: (s, sr) => stepLevel(step(s, sr, 1400, 0.012, 0.3, 0), sr, -22) },
  'step.asphalt': { dur: 0.22, bake: (s, sr) => stepLevel(step(s, sr, 900, 0.016, 0.45, 0), sr, -23) },
  'step.grating': { dur: 0.35, bake: (s, sr) => stepLevel(step(s, sr, 1200, 0.012, 0.25, 1), sr, -23) },
  'step.park': { dur: 0.25, bake: (s, sr) => step(s, sr, 2600, 0.02, 0.8, 2) },
  'step.wood': { dur: 0.25, bake: (s, sr) => step(s, sr, 700, 0.02, 0.2, 3) },
  /** Worn carpet over a hard floor: the heel's weight and almost no click. */
  'step.carpet': { variants: 5, dur: 0.26, bake: (s, sr) => { const r = new Rng(s), o = len(0.26, sr), lp = new OnePole(r.range(240, 340), sr), hp = new OnePole(2600, sr); for (let i = 0; i < o.length; i++) { const t = i / sr, u = Math.max(0, t - 0.05); o[i] = lp.lp(r.bi()) * Math.min(1, t / 0.004) * Math.exp(-t / 0.03) * 2.6 + hp.hp(r.bi()) * (Math.exp(-t / 0.02) * 0.05 + (u > 0 ? Math.min(1, u / 0.02) * Math.exp(-u / 0.035) * 0.045 : 0)); } modal(o, sr, r, 0, [[r.range(70, 95), 0.035, 0.35]], 0.005); return stepLevel(fadeOut(o, sr), sr, -23); } },
  /** Linoleum: a flat rubbery tap, now and then a squeak. */
  'step.lino': { variants: 6, dur: 0.24, bake: (s, sr) => { const o = step(s, sr, 1150, 0.01, 0.14, 0), r = new Rng(s + 9), lp = new OnePole(3200, sr); for (let i = 0; i < o.length; i++) o[i] = lp.lp(o[i]); if (r.next() < 0.18) { const f = r.range(1500, 2300), a = Math.round(0.03 * sr), n = Math.round(0.05 * sr); let ph = 0; for (let i = 0; i < n; i++) { ph += f * (1 + 0.12 * i / n) / sr; o[a + i] += Math.sin(TAU * ph) * Math.sin(Math.PI * i / n) * 0.05; } } return stepLevel(fadeOut(o, sr), sr, -20); } },
  // Doors (index.ts door()): the hand on the latch, the leaf on its hinges, the way it shuts.
  /** A knob turned and the latch drawn. */
  'door.latch': { variants: 4, dur: 0.3, bake: (s, sr) => { const r = new Rng(s), o = len(0.3, sr); modal(o, sr, r, 0, [[r.range(1500, 2000), 0.01, 0.3], [r.range(3200, 4200), 0.006, 0.2]], 0.0006); const t = r.range(0.07, 0.12); modal(o, sr, r, t, [[r.range(700, 1000), 0.014, 0.7], [r.range(2100, 2900), 0.01, 0.5], [r.range(4500, 6000), 0.005, 0.25]], 0.0005); return fadeOut(normalize(o, 0.6), sr); } },
  /** Old hinges: a short dry groan, never the film cliche. */
  'door.creak': { variants: 5, dur: 0.75, bake: (s, sr) => { const r = new Rng(s), o = len(0.75, sr), b1 = new Biquad(), b2 = new Biquad(); let f = r.range(330, 520), ph = 0; const up = r.range(0.75, 1.35); for (let i = 0; i < o.length; i++) { const t = i / sr / 0.75; if (i % 64 === 0) { b1.set('bp', f * 2.1, 6, sr); b2.set('bp', f * 5.3, 7, sr); } const fr = f * (1 + (up - 1) * t) * 0.12; ph += fr / sr; let x = 0; if (ph >= 1) { ph -= 1 + r.bi() * 0.25; x = r.range(0.5, 1); } o[i] = (b1.run(x) + b2.run(x) * 0.5) * Math.sin(Math.PI * t) ** 0.7; if (i % 4096 === 0) f *= r.range(0.96, 1.05); } return fadeOut(normalize(o, 0.4), sr); } },
  /** A wooden door pushed to: the leaf meets the stop, the latch springs over. */
  'door.shut': { variants: 4, dur: 0.45, bake: (s, sr) => { const r = new Rng(s), o = len(0.45, sr), lp = new OnePole(380, sr); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = lp.lp(r.bi()) * Math.min(1, t / 0.003) * Math.exp(-t / 0.035) * 1.8; } modal(o, sr, r, 0, [[r.range(110, 150), 0.06, 0.7], [r.range(260, 340), 0.04, 0.45]], 0.004); modal(o, sr, r, 0.014, [[r.range(1400, 1900), 0.01, 0.4], [r.range(3000, 4000), 0.007, 0.3]], 0.0005); return fadeOut(normalize(o, 0.75), sr); } },
  /** A plate-glass and metal shop door: the closer's sigh, the frame, a shiver in the glass. */
  'door.glass': { variants: 3, dur: 0.9, bake: (s, sr) => { const r = new Rng(s), o = len(0.9, sr), bp = new Biquad().set('bp', 2400, 0.8, sr); for (let i = 0; i < 0.35 * sr; i++) { const t = i / sr / 0.35; o[i] = bp.run(r.bi()) * Math.sin(Math.PI * t) * 0.1; } modal(o, sr, r, 0.34, [[r.range(150, 190), 0.05, 0.7], [r.range(520, 680), 0.06, 0.4], [r.range(1500, 2100), 0.05, 0.25], [r.range(2900, 3700), 0.09, 0.12]], 0.003); return fadeOut(normalize(o, 0.7), sr); } },
  /** A steel door: the boom of the sheet and a hard latch. */
  'door.metal': { variants: 3, dur: 1.0, bake: (s, sr) => { const r = new Rng(s), o = len(1.0, sr); modal(o, sr, r, 0, [[r.range(78, 98), 0.16, 0.9], [r.range(170, 215), 0.14, 0.6], [r.range(390, 470), 0.12, 0.4], [r.range(820, 990), 0.08, 0.25]], 0.004); modal(o, sr, r, 0.018, [[r.range(1700, 2300), 0.02, 0.6], [r.range(3600, 4700), 0.012, 0.35]], 0.0005); return fadeOut(normalize(o, 0.85), sr); } },
  /** Locked: the knob gives a quarter turn and the leaf knocks in its frame. */
  'door.locked': { variants: 3, dur: 0.5, bake: (s, sr) => { const r = new Rng(s), o = len(0.5, sr); let t = 0; for (let k = 0; k < 3; k++) { modal(o, sr, r, t, [[r.range(1300, 1800), 0.01, 0.5], [r.range(2700, 3500), 0.007, 0.3], [r.range(170, 230), 0.03, 0.55]], 0.001); t += r.range(0.09, 0.14); } return fadeOut(normalize(o, 0.6), sr); } },
  'step.tile': { dur: 0.2, gain: 2.6, bake: (s, sr) => step(s, sr, 2000, 0.008, 0.2, 4) },
  // ---------------------------------------------------------------- combat (gunfire by invented period model/tier)
  // Near-field (~1-2 m) dry shots; distance, air absorption, canyon echoes and the long tail are added live
  // (world/gunfire.ts). Tiers: a cheap .22/.25 pocket pistol is thin and snappy; a .38 service revolver is the
  // reference; a .357/.44 magnum has more body and sub; a 12-gauge pump has the longest, widest blast.
  'gun.cheap': { variants: 4, dur: 0.5, gain: 0.7, bake: (s, sr) => shot(s, sr, { boom: 230, boomDec: 0.035, noise: 0.008, crack: 0.8, mech: 1.2, tail: 0.04, dur: 0.5 }) },
  'gun.service': { variants: 4, dur: 0.7, gain: 0.9, bake: (s, sr) => shot(s, sr, { boom: 140, boomDec: 0.06, noise: 0.016, crack: 1, mech: 0.8, tail: 0.07, dur: 0.7 }) },
  'gun.magnum': { variants: 4, dur: 0.9, gain: 1, bake: (s, sr) => shot(s, sr, { boom: 95, boomDec: 0.09, noise: 0.026, crack: 1, mech: 0.6, tail: 0.1, dur: 0.9 }) },
  'gun.shotgun': { variants: 4, dur: 1.0, gain: 1, bake: (s, sr) => shot(s, sr, { boom: 72, boomDec: 0.12, noise: 0.04, crack: 0.7, mech: 0.4, tail: 0.14, dur: 1.0 }) },
  /** Test only (tools/audio/gun-check.ts): a 0.3 ms click, so every scheduled arrival is a sharp, separable peak. */
  'test.click': { variants: 1, dur: 0.02, bake: (_s, sr) => { const o = len(0.02, sr); const n = Math.max(2, Math.round(sr * 0.0003)); for (let i = 0; i < n; i++) o[i] = Math.sin(Math.PI * i / n); return o; } },
  // Per-weapon reports (gameplay's weapons, defaults.ts): barrel length and calibre set the character.
  /** .38 snub (2" barrel): more unburnt blast and a harder crack than the service revolver. */
  'gun.snub': { variants: 4, dur: 0.6, gain: 1, bake: (s, sr) => { const o = shot(s, sr, { boom: 190, boomDec: 0.04, noise: 0.024, crack: 1.2, mech: 0.7, tail: 0.06, dur: 0.6 }); const r = new Rng(s + 7), bp = new Biquad().set('bp', 1600, 0.7, sr); for (let i = 0; i < 0.06 * sr; i++) o[i] += bp.run(r.bi()) * 0.7 * Math.exp(-i / sr / 0.016); return normalize(o, 0.95); } }, // 2" barrel: a sharper, louder snap of gas
  /** 9 mm semi-auto: tighter, snappier report with the slide's clack. */
  'gun.pistol': { variants: 4, dur: 0.6, gain: 0.85, bake: (s, sr) => { const o = shot(s, sr, { boom: 250, boomDec: 0.03, noise: 0.009, crack: 1.3, mech: 2.2, tail: 0.04, dur: 0.6 }); const r = new Rng(s + 9); modal(o, sr, r, 0.03, [[r.range(2200, 2600), 0.015, 0.35], [r.range(4800, 5600), 0.008, 0.25], [r.range(7500, 8500), 0.004, 0.15]], 0.0004); return normalize(o, 0.95); } },
  /** Sawn-off 12-gauge: the loudest, widest blast (short barrels burn powder in the air). */
  'gun.sawnoff': { variants: 4, dur: 1.1, gain: 1, bake: (s, sr) => { const o = shot(s, sr, { boom: 95, boomDec: 0.07, noise: 0.07, crack: 1.2, mech: 0.3, tail: 0.2, dur: 1.1 }); const r = new Rng(s + 5), bp = new Biquad().set('bp', 2600, 0.6, sr); for (let i = 0; i < 0.12 * sr; i++) o[i] += bp.run(r.bi()) * 1.3 * Math.exp(-i / sr / 0.03); return normalize(o, 0.95); } }, // short barrel: a harsh, wide flash-bang of unburnt powder
  /** .30 hunting rifle: a hard supersonic crack on top of a big, long boom. */
  'gun.rifle': { variants: 4, dur: 1.2, gain: 1, bake: (s, sr) => shot(s, sr, { boom: 85, boomDec: 0.11, noise: 0.03, crack: 1.4, mech: 0.4, tail: 0.15, dur: 1.2 }) },
  /** .45 SMG round: a fat, subsonic thump, short (it repeats at 11 rounds/s). */
  'gun.smg': { variants: 4, dur: 0.45, gain: 0.85, bake: (s, sr) => { const o = shot(s, sr, { boom: 92, boomDec: 0.05, noise: 0.012, crack: 0.7, mech: 1.8, tail: 0.04, dur: 0.45 }); const r = new Rng(s + 11); modal(o, sr, r, 0.04, [[r.range(1300, 1600), 0.02, 0.3], [r.range(3300, 3900), 0.01, 0.15]], 0.0008); return normalize(o, 0.95); } }, // the open bolt slamming home
  /** Far layers: what's left of a shot past ~100 m: a low pop and the street rolling it around. */
  'gun.far.handgun': { variants: 3, dur: 1.4, bake: (s, sr) => farShot(s, sr, 220, 0.03, 0.5, 1.4) },
  'gun.far.shotgun': { variants: 3, dur: 1.8, bake: (s, sr) => farShot(s, sr, 120, 0.05, 0.7, 1.8) },
  'gun.far.rifle': { variants: 3, dur: 2.4, bake: (s, sr) => farShot(s, sr, 160, 0.04, 1.0, 2.4) },
  /** The canyon's long tail after a shot: diffuse, darkening, rolling (rate scales it to the street's RT60). */
  'gun.tail': { variants: 2, dur: 3, bake: (s, sr) => { const r = new Rng(s), o = len(3, sr), lp = new OnePole(1800, sr); for (let i = 0; i < o.length; i++) { const t = i / sr; if ((i & 63) === 0) lp.set(1800 * Math.exp(-t / 1.2) + 150, sr); o[i] = lp.lp(r.bi()) * Math.exp(-t / 0.55) * Math.min(1, t / 0.03) * (1 + 0.35 * Math.sin(2 * Math.PI * (3 + t) * t)); } return fadeOut(normalize(o, 0.7), sr, 0.2); } },
  /** Supersonic bullet passing: the N-wave crack (a sharp double snap), heard before the report. */
  'bullet.crack': { variants: 3, dur: 0.12, bake: (s, sr) => { const r = new Rng(s), o = len(0.12, sr), w = Math.max(6, Math.round(sr * r.range(0.0006, 0.0009))); for (let i = 0; i < w; i++) o[i] = 1 - 2 * i / w; const hp = new OnePole(800, sr); for (let i = w; i < o.length; i++) o[i] = hp.hp(r.bi()) * 0.15 * Math.exp(-(i - w) / sr / 0.01); return fadeOut(normalize(o, 0.9), sr); } },
  /** Bullet into a body or cloth: a dull, wet thwack (no gore detail). */
  'impact.flesh': { variants: 3, dur: 0.25, bake: (s, sr) => { const r = new Rng(s), o = len(0.25, sr); body(o, sr, r, 0, 0.9); const lp = new OnePole(900, sr); for (let i = 0; i < sr * 0.05; i++) o[i] += lp.lp(r.bi()) * 0.4 * (1 - i / (sr * 0.05)); return fadeOut(normalize(o, 0.6), sr); } },
  /** Bullet into water (a hydrant pool, the river): a plunk and spray. */
  'impact.water': { variants: 2, dur: 0.5, bake: (s, sr) => { const r = new Rng(s), o = len(0.5, sr); const m = new Mode(); m.start(r.range(500, 800), 0.03, 0.8, sr, 6); for (let i = 0; i < o.length && m.alive; i++) o[i] += m.run(); const bp = new Biquad().set('bp', 3500, 0.7, sr); for (let i = 0; i < 0.3 * sr; i++) o[i] += bp.run(r.bi()) * 0.4 * Math.exp(-i / sr / 0.08); return fadeOut(normalize(o, 0.6), sr); } },
  /** A spent brass casing hitting the sidewalk: a few bright, bouncing tinks, then it rolls. */
  'shell.brass': { variants: 4, dur: 0.9, bake: (s, sr) => { const r = new Rng(s), o = len(0.9, sr); let t = 0, a = 0.8; for (let k = 0; k < 4; k++) { modal(o, sr, r, t, [[r.range(4800, 5600), 0.03, a], [r.range(8200, 9800), 0.015, a * 0.5], [r.range(12500, 14000), 0.008, a * 0.25]], 0.0002); t += r.range(0.05, 0.12) * (1 - k * 0.2); a *= 0.55; } for (let tt = t; tt < 0.8; tt += r.range(0.015, 0.03)) modal(o, sr, r, tt, [[r.range(5000, 6000), 0.004, 0.04]], 0.0002); return fadeOut(normalize(o, 0.6), sr); } },
  /** A shotgun hull (paper/plastic, brass head) bouncing: hollow tok-tok. */
  'shell.hull': { variants: 3, dur: 0.7, bake: (s, sr) => { const r = new Rng(s), o = len(0.7, sr); let t = 0, a = 0.8; for (let k = 0; k < 3; k++) { modal(o, sr, r, t, [[r.range(900, 1200), 0.02, a], [r.range(2600, 3200), 0.01, a * 0.4]], 0.0005); t += r.range(0.08, 0.16); a *= 0.5; } return fadeOut(normalize(o, 0.6), sr); } },
  /** Pump-action cycle: fore-end back (slide + clack), forward (clack). */
  'gun.pump': { variants: 2, dur: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.6, sr); const bp = new Biquad().set('bp', 2400, 1.2, sr); for (let i = Math.round(0.02 * sr); i < 0.14 * sr; i++) o[i] += bp.run(r.bi()) * 0.12; modal(o, sr, r, 0.14, [[1900, 0.03, 0.6], [4300, 0.015, 0.35], [7100, 0.008, 0.2]], 0.001); modal(o, sr, r, 0.38, [[2100, 0.03, 0.7], [4600, 0.015, 0.35]], 0.001); return fadeOut(normalize(o, 0.6), sr); } },
  /** Dry fire / jam: hammer falls on nothing. */
  'gun.dry': { variants: 2, dur: 0.15, bake: (s, sr) => { const r = new Rng(s), o = len(0.15, sr); modal(o, sr, r, 0.005, [[3200, 0.012, 0.8], [5800, 0.006, 0.4], [9100, 0.003, 0.2]], 0.0005); return fadeOut(normalize(o, 0.55), sr); } },
  /** Revolver cylinder: swing out, shells out, click shut (reload). */
  'gun.reload': { variants: 2, dur: 1.4, bake: (s, sr) => { const r = new Rng(s), o = len(1.4, sr); modal(o, sr, r, 0.02, [[2600, 0.02, 0.5], [5200, 0.01, 0.2]], 0.001); for (let k = 0; k < 5; k++) modal(o, sr, r, 0.25 + k * r.range(0.03, 0.06), [[r.range(5200, 6800), 0.05, 0.25], [r.range(9000, 11000), 0.03, 0.1]], 0.0004); for (let k = 0; k < 6; k++) modal(o, sr, r, 0.6 + k * 0.08, [[r.range(3000, 3600), 0.01, 0.2]], 0.0004); modal(o, sr, r, 1.2, [[2300, 0.025, 0.7], [4900, 0.012, 0.3]], 0.001); return fadeOut(normalize(o, 0.55), sr); } },
  /** A round passing close: subsonic hiss with a Doppler sweep (a .38 is subsonic, so no sonic crack). */
  'bullet.whiz': { variants: 3, dur: 0.25, bake: (s, sr) => { const r = new Rng(s), o = len(0.25, sr), bp = new Biquad(); for (let i = 0; i < o.length; i++) { const t = i / sr; if (i % 32 === 0) bp.set('bp', 5200 - 3000 * (t / 0.25), 2, sr); o[i] = bp.run(r.bi()) * Math.exp(-Math.pow((t - 0.06) / 0.035, 2)); } return fadeOut(normalize(o, 0.6), sr); } },
  /** Ricochet: impact tick then the falling whine of a tumbling fragment. */
  'bullet.ricochet': { variants: 3, dur: 0.7, bake: (s, sr) => { const r = new Rng(s), o = len(0.7, sr); modal(o, sr, r, 0, [[r.range(2500, 3500), 0.01, 0.5]], 0.0006); let ph = 0; const f0 = r.range(2600, 3400); for (let i = 0; i < o.length; i++) { const t = i / sr; const f = f0 * (1 - 0.45 * t / 0.7); ph += TAU * f / sr; o[i] += Math.sin(ph) * 0.35 * Math.exp(-t / 0.22) * Math.min(1, t / 0.01) * (1 + 0.3 * Math.sin(TAU * 38 * t)); } return fadeOut(normalize(o, 0.6), sr); } },
  /** Bullet hits by material. */
  'impact.brick': { variants: 3, dur: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.6, sr); body(o, sr, r, 0, 0.8); const lp = new OnePole(3500, sr); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] += lp.lp(r.bi()) * 0.35 * Math.exp(-t / 0.05); } for (let k = 0; k < 18; k++) modal(o, sr, r, r.range(0.03, 0.5), [[r.range(1800, 5000), 0.004, r.range(0.02, 0.08)]], 0.0003); return fadeOut(normalize(o, 0.7), sr); } },
  'impact.metal': { variants: 3, dur: 0.8, bake: (s, sr) => { const r = new Rng(s), o = len(0.8, sr); const f = r.range(380, 700); modal(o, sr, r, 0, [[f, 0.3, 0.6], [f * 2.76, 0.18, 0.4], [f * 5.4, 0.08, 0.25], [r.range(3500, 4500), 0.03, 0.3]], 0.0008); return fadeOut(normalize(o, 0.7), sr); } },
  /** One knuckle on a mahogany bar: a short dull knock, no ring. */
  'knuckle.wood': { variants: 3, dur: 0.18, bake: (s, sr) => { const r = new Rng(s), o = len(0.18, sr), f = r.range(210, 250); modal(o, sr, r, 0, [[f, 0.022, 0.9], [f * 2.3, 0.012, 0.45], [f * 4.9, 0.005, 0.2]], 0.0012); return fadeOut(normalize(o, 0.6), sr); } },
  'impact.wood': { variants: 3, dur: 0.4, bake: (s, sr) => { const r = new Rng(s), o = len(0.4, sr); modal(o, sr, r, 0, [[r.range(180, 260), 0.04, 0.8], [r.range(600, 800), 0.025, 0.5], [r.range(1500, 2000), 0.012, 0.3]], 0.0015); for (let k = 0; k < 6; k++) modal(o, sr, r, r.range(0.01, 0.2), [[r.range(2000, 4000), 0.004, 0.05]], 0.0003); return fadeOut(normalize(o, 0.7), sr); } },
  'impact.dirt': { variants: 2, dur: 0.35, bake: (s, sr) => { const r = new Rng(s), o = len(0.35, sr); body(o, sr, r, 0, 0.6); const lp = new OnePole(1800, sr); for (let i = 0; i < o.length; i++) o[i] += lp.lp(r.bi()) * 0.3 * Math.exp(-i / sr / 0.08); return fadeOut(normalize(o, 0.6), sr); } },
  // ---------------------------------------------------------------- vehicles+
  /** Exhaust pop on overrun: unburnt fuel lighting in the pipe: a low bang with a crackle tail. */
  'exhaust.pop': { variants: 4, dur: 0.35, bake: (s, sr) => { const r = new Rng(s), o = len(0.35, sr), lp = new OnePole(r.range(900, 1600), sr); let ph = 0; const f = r.range(70, 110); for (let i = 0; i < o.length; i++) { const t = i / sr; ph += 2 * Math.PI * f / sr; o[i] = Math.sin(ph) * Math.exp(-t / 0.025) * 0.9 + lp.lp(r.bi()) * Math.exp(-t / 0.012) * 1.2 + (r.next() < 0.01 * Math.exp(-t / 0.08) ? r.bi() * 0.5 : 0); } return fadeOut(normalize(o, 0.9), sr); } },
  /** Gear change on a manual box (trucks, buses, some cars): the lever, the gears meshing, a driveline clunk. */
  'gear.clunk': { variants: 3, dur: 0.4, bake: (s, sr) => { const r = new Rng(s), o = len(0.4, sr); modal(o, sr, r, 0, [[r.range(900, 1300), 0.02, 0.3]], 0.0006); modal(o, sr, r, r.range(0.08, 0.14), [[r.range(140, 200), 0.06, 0.8], [r.range(520, 700), 0.03, 0.4]], 0.003); return fadeOut(normalize(o, 0.6), sr); } },
  /** Air shift / brake on a bus or truck: the pneumatic hiss. */
  'air.hiss': { variants: 2, dur: 0.7, bake: (s, sr) => { const r = new Rng(s), o = len(0.7, sr), hp = new OnePole(2500, sr); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = hp.hp(r.bi()) * Math.min(1, t / 0.01) * Math.exp(-t / 0.18); } return fadeOut(normalize(o, 0.6), sr); } },
  /** Thermal turn-signal flasher (bimetal can under the dash): a bright snap as the strip closes ("tick")... */
  'flasher.on': { variants: 3, dur: 0.12, bake: (s, sr) => { const r = new Rng(s), o = len(0.12, sr); modal(o, sr, r, 0, [[r.range(2100, 2400), 0.012, 0.8], [r.range(3600, 4000), 0.008, 0.5], [r.range(5600, 6400), 0.004, 0.3], [r.range(560, 680), 0.02, 0.35]], 0.0004); return fadeOut(normalize(o, 0.8), sr); } },
  /** ...and a duller, lower knock as it cools and springs open ("tock"). */
  'flasher.off': { variants: 3, dur: 0.12, bake: (s, sr) => { const r = new Rng(s), o = len(0.12, sr); modal(o, sr, r, 0, [[r.range(1250, 1450), 0.01, 0.7], [r.range(420, 520), 0.025, 0.6], [r.range(2600, 2900), 0.005, 0.2]], 0.0012); return fadeOut(normalize(o, 0.55), sr); } },
  /** Dash clock: the balance escapement's tiny tick (heard only at idle, in a quiet street). */
  'dash.tick': { variants: 2, dur: 0.05, bake: (s, sr) => { const r = new Rng(s), o = len(0.05, sr); modal(o, sr, r, 0, [[r.range(4200, 4800), 0.004, 0.6], [r.range(7000, 7800), 0.002, 0.4]], 0.0002); return fadeOut(normalize(o, 0.5), sr); } },
  /** Cabin trim rattle on a bump: dash plastic, a door panel, the glovebox, a loose window: a few quick bounces. */
  'cabin.rattle': { variants: 6, dur: 0.3, bake: (s, sr) => { const r = new Rng(s), o = len(0.3, sr); const kind = s % 3; const modes: [number, number, number][] = kind === 0 ? [[r.range(700, 950), 0.012, 0.7], [r.range(1500, 1900), 0.008, 0.4]] : kind === 1 ? [[r.range(1100, 1400), 0.01, 0.6], [r.range(2300, 2700), 0.006, 0.4]] : [[r.range(2600, 3400), 0.015, 0.5], [r.range(4300, 5000), 0.01, 0.3]]; let t = 0, a = 1; const n = 2 + (r.next() * 5 | 0); for (let k = 0; k < n; k++) { modal(o, sr, r, t, modes.map(([f, d, g]) => [f, d, g * a] as [number, number, number]), 0.0006); t += r.range(0.012, 0.035); a *= r.range(0.5, 0.85); } return fadeOut(normalize(o, 0.6), sr); } },
  /** A foot coming down in a puddle: the slap, a spray of droplets, and a few Minnaert bubbles (f ~ 3.26 kHz / radius mm). */
  'splash.foot': { variants: 5, dur: 0.4, bake: (s, sr) => { const r = new Rng(s), o = len(0.4, sr), lp = new OnePole(r.range(500, 900), sr), hp = new OnePole(2500, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = lp.lp(r.bi()) * Math.exp(-t / 0.008) * 1.4 + hp.hp(r.bi()) * Math.min(1, t / 0.004) * Math.exp(-t / 0.07) * 0.5; }
    const nb = 2 + (r.next() * 4 | 0); for (let k = 0; k < nb; k++) { const rad = r.range(0.8, 3), f = 3260 / rad, t0 = r.range(0.01, 0.12); modal(o, sr, r, t0, [[f, 0.012 + rad * 0.004, 0.25]], 0.0002); }
    return fadeOut(normalize(o, 0.7), sr); } },
  /** A sole on a wet sidewalk: the film squeezed out (a short bright slap) and let go again (a softer peel). */
  'step.wet': { variants: 5, dur: 0.22, bake: (s, sr) => { const r = new Rng(s), o = len(0.22, sr), bp = new Biquad().set('bp', r.range(2600, 3600), 0.8, sr), hp = new OnePole(3500, sr), t1 = r.range(0.07, 0.11);
    for (let i = 0; i < o.length; i++) { const t = i / sr, a = Math.min(1, t / 0.002) * Math.exp(-t / 0.016), u = (t - t1) / 0.03, b = u > 0 ? u * Math.exp(1 - u) : 0; o[i] = bp.run(r.bi()) * a * 1.4 + hp.hp(r.bi()) * b * 0.16; }
    return fadeOut(normalize(o, 0.6), sr); } },
  /** A storm drain swallowing the last of the water: air coming back up in fat bubbles, slowing and dropping in pitch. */
  'drain.gurgle': { variants: 4, dur: 1.5, bake: (s, sr) => { const r = new Rng(s), o = len(1.5, sr); let t = 0.02, gap = r.range(0.05, 0.08); const f0 = r.range(230, 340);
    while (t < 1.3) { const f = f0 * (1.15 - 0.45 * t) * r.range(0.8, 1.25), m = new Mode(); m.start(f, r.range(0.03, 0.06), r.range(0.4, 1) * (1 - 0.5 * t), sr, r.range(3, 7)); const a = Math.round(t * sr); for (let i = a; i < Math.min(o.length, a + 0.2 * sr); i++) o[i] += m.run(); t += gap * r.range(0.6, 1.5); gap *= 1.09; }
    const res = new Biquad().set('peak', 160, 2, sr, 6); for (let i = 0; i < o.length; i++) o[i] = res.run(o[i]); return fadeOut(normalize(o, 0.6), sr, 0.05); } },
  /** An umbrella: the runner up the shaft, the ribs snapping out, the cloth going taut; and shut again. */
  'foley.umbrella.open': { variants: 3, dur: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.6, sr), bp = new Biquad().set('bp', 2400, 1.2, sr); for (let i = 0; i < 0.16 * sr; i++) o[i] += bp.run(r.bi()) * 0.18 * (i / (0.16 * sr));
    modal(o, sr, r, 0.16, [[r.range(1700, 2200), 0.008, 0.45], [r.range(4200, 5200), 0.004, 0.3]], 0.0005); const lp = new OnePole(420, sr), mid = new Biquad().set('bp', 900, 0.7, sr);
    for (let i = Math.round(0.15 * sr); i < 0.45 * sr; i++) { const t = i / sr - 0.15, n = r.bi(); o[i] += (lp.lp(n) * 1.6 + mid.run(n) * 0.5) * Math.min(1, t / 0.008) * Math.exp(-t / 0.045); }
    for (let k = 0; k < 4; k++) modal(o, sr, r, 0.17 + r.range(0, 0.04), [[r.range(2600, 4000), 0.005, 0.12]], 0.0004); return fadeOut(normalize(o, 0.65), sr); } },
  'foley.umbrella.close': { variants: 2, dur: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.6, sr); modal(o, sr, r, 0, [[r.range(1500, 1900), 0.007, 0.4]], 0.0005); cloth(r, o, sr, 0.03, 0.35, 0.8); modal(o, sr, r, 0.42, [[r.range(1200, 1600), 0.009, 0.45], [r.range(3200, 4000), 0.004, 0.25]], 0.0006); return fadeOut(normalize(o, 0.5), sr); } },
  /** A tyre through standing water: the bow wave's swish rising and falling as the wheel crosses, under a low slosh. */
  'splash.tyre': { variants: 4, dur: 1.1, bake: (s, sr) => { const r = new Rng(s), o = len(1.1, sr), lp = new OnePole(300, sr), bp = new Biquad(); const pk = r.range(0.3, 0.45);
    for (let i = 0; i < o.length; i++) { const t = i / sr, e = Math.exp(-Math.pow((t - pk) / 0.16, 2)); if (i % 64 === 0) bp.set('bp', 1500 + 2500 * e, 0.7, sr);
      o[i] = bp.run(r.bi()) * e * 1.2 + lp.lp(r.bi()) * Math.exp(-Math.pow((t - pk - 0.08) / 0.2, 2)) * 0.6; }
    return fadeOut(normalize(o, 0.7), sr); } },
  // ---------------------------------------------------------------- interior signatures (room tones)
  /** Split-flap departures/race board: a burst of flaps settling (dozens of clacks, decelerating). */
  'flap.clack': { variants: 2, dur: 1.4, bake: (s, sr) => { const r = new Rng(s), o = len(1.4, sr); let t = 0, gap = 0.012; while (t < 1.2) { modal(o, sr, r, t, [[r.range(2600, 3600), 0.006, r.range(0.2, 0.4)], [r.range(5500, 7000), 0.003, 0.15]], 0.0003); t += gap * r.range(0.8, 1.3); gap *= 1.04; } return fadeOut(normalize(o, 0.6), sr); } },
  /** Public-address chime: two soft tones, a falling minor sixth (generic; not any railroad's or network's chime). */
  'pa.chime': { variants: 1, dur: 2.4, bake: (s, sr) => { const r = new Rng(s), o = len(2.4, sr); modal(o, sr, r, 0, [[880, 1.0, 0.6], [1760, 0.4, 0.15]], 0.003); modal(o, sr, r, 0.55, [[554.4, 1.2, 0.6], [1108.7, 0.45, 0.15]], 0.003); return fadeOut(normalize(o, 0.5), sr); } },
  /** Billiards: cue tip, ball-on-ball click, a cushion thud and the roll. */
  'billiard.click': { variants: 3, dur: 1.2, bake: (s, sr) => { const r = new Rng(s), o = len(1.2, sr); modal(o, sr, r, 0, [[r.range(1600, 2000), 0.01, 0.3]], 0.0005); const t1 = r.range(0.15, 0.4); modal(o, sr, r, t1, [[r.range(3800, 4400), 0.012, 0.9], [r.range(7500, 8500), 0.006, 0.4]], 0.0002); const lp = new OnePole(300, sr); for (let i = Math.round((t1 + 0.02) * sr); i < o.length; i++) o[i] += lp.lp(r.bi()) * 0.12 * Math.exp(-(i / sr - t1) / 0.4); body(o, sr, r, t1 + r.range(0.3, 0.6), 0.25); return fadeOut(normalize(o, 0.6), sr); } },
  /** Mechanical cash register: keys, the drawer bell, the drawer. */
  'register.ring': { variants: 2, dur: 1.2, bake: (s, sr) => { const r = new Rng(s), o = len(1.2, sr); for (let k = 0; k < 3; k++) modal(o, sr, r, k * 0.09, [[r.range(1800, 2400), 0.015, 0.3]], 0.0005); modal(o, sr, r, 0.32, [[2637, 0.6, 0.6], [5274, 0.25, 0.2], [7100, 0.1, 0.1]], 0.0005); modal(o, sr, r, 0.36, [[r.range(180, 240), 0.06, 0.6], [r.range(900, 1100), 0.03, 0.3]], 0.003); return fadeOut(normalize(o, 0.6), sr); } },
  /** Teleprinter / teletype: a burst of rapid type-bar strikes and the carriage. */
  'teleprinter': { variants: 2, dur: 2.5, bake: (s, sr) => { const r = new Rng(s), o = len(2.5, sr); for (let t = 0; t < 2.2; t += r.range(0.09, 0.11)) modal(o, sr, r, t, [[r.range(1300, 1700), 0.008, 0.4], [r.range(3200, 4200), 0.004, 0.2]], 0.0004); const lp = new OnePole(400, sr); for (let i = 0; i < 2.3 * sr; i++) o[i] += lp.lp(r.bi()) * 0.08 * (1 + Math.sin(2 * Math.PI * 10 * i / sr)); return fadeOut(normalize(o, 0.55), sr); } },
  /** Garage air ratchet / impact wrench burst. */
  'air.ratchet': { variants: 2, dur: 1.2, bake: (s, sr) => { const r = new Rng(s), o = len(1.2, sr), bp = new Biquad().set('bp', 1800, 1.5, sr); const n = r.range(0.6, 1.0); for (let i = 0; i < n * sr; i++) { const t = i / sr; o[i] = bp.run(r.bi()) * 0.5 * (0.6 + 0.4 * Math.sign(Math.sin(2 * Math.PI * 28 * t))) * Math.min(1, t / 0.02); } return fadeOut(normalize(o, 0.6), sr); } },
  /** Barber's electric clippers: a buzzing pass. */
  'clipper.buzz': { variants: 2, dur: 1.5, bake: (s, sr) => { const r = new Rng(s), o = len(1.5, sr); let ph = 0; for (let i = 0; i < 1.3 * sr; i++) { const t = i / sr; ph += 2 * Math.PI * 120 / sr; o[i] = (Math.sign(Math.sin(ph)) * 0.3 + r.bi() * 0.1) * Math.min(1, t / 0.05, (1.3 - t) / 0.05) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 3 * t)); } const bp = new Biquad().set('bp', 1600, 0.8, sr); for (let i = 0; i < o.length; i++) o[i] = bp.run(o[i]); return fadeOut(normalize(o, 0.5), sr); } },
  /** Key-cutting machine: a whine and the grind. */
  /** A 1970s patient monitor: a short sine beep (~1 kHz) with a soft attack, one per heartbeat. */
  'monitor.beep': { variants: 1, dur: 0.2, bake: (_s, sr) => { const o = len(0.2, sr), f = 1040; for (let i = 0; i < 0.12 * sr; i++) { const t = i / sr, e = Math.min(1, t / 0.004) * Math.min(1, (0.12 - t) / 0.01); o[i] = 0.5 * e * (Math.sin(2 * Math.PI * f * t) + 0.08 * Math.sin(2 * Math.PI * 3 * f * t)); } return o; } },
  /** Steam radiator knock (water hammer in a cast-iron riser): a dull thud plus the pipe's ring, several in a burst. */
  'radiator.knock': { variants: 3, dur: 1.6, bake: (s, sr) => { const r = new Rng(s), o = len(1.6, sr); const f = r.range(240, 420); for (let k = 0, t = 0; k < 1 + Math.floor(r.range(0, 3)); k++, t += r.range(0.18, 0.4)) modal(o, sr, r, t, [[f * 0.25, 0.08, 1.0], [f, 0.35, 0.5], [f * 2.71, 0.2, 0.25], [f * 4.9, 0.08, 0.12]], 0.003); return fadeOut(normalize(o, 0.6), sr); } },
  'keycut': { variants: 1, dur: 2, bake: (s, sr) => { const r = new Rng(s), o = len(2, sr), bp = new Biquad().set('bp', 3200, 3, sr); let ph = 0; for (let i = 0; i < 1.8 * sr; i++) { const t = i / sr; ph += 2 * Math.PI * 180 / sr; o[i] = Math.sin(ph) * 0.15 + bp.run(r.bi()) * 0.5 * (t > 0.3 && t < 1.6 ? 1 : 0.1) * Math.min(1, t / 0.1); } return fadeOut(normalize(o, 0.5), sr); } },
  /** Garment District at dawn: a delivery truck's diesel idling at the dock. Loopable. */
  'bed.idle': { variants: 1, dur: 4, bake: (s, sr) => { const r = new Rng(s), o = len(4, sr), lp = new OnePole(900, sr); const f = 13.5; for (let i = 0; i < o.length; i++) { const t = i / sr, ph = (t * f) % 1; const fire = Math.exp(-ph / 0.08); o[i] = lp.lp(r.bi() * fire * 0.9 + Math.sin(2 * Math.PI * f * 2 * t) * 0.15) + Math.sin(2 * Math.PI * f * t) * 0.25 * fire + (Math.sin(2 * Math.PI * f * 4 * t) * 0.35 + Math.sin(2 * Math.PI * f * 6 * t + 1) * 0.2) * (0.6 + 0.4 * fire); } /* the six-cylinder firing rumble, 54-81 Hz */ return loopify(normalize(o, 0.6), sr); } },
  /** The Deuce at night: an arcade door: pinball bells and relays, electromechanical chimes. Loopable. */
  'bed.arcade': { variants: 1, dur: 6, bake: (s, sr) => { const r = new Rng(s), o = len(6, sr); for (let t = 0.05; t < 5.8; t += r.range(0.04, 0.25)) { const k = r.next(); if (k < 0.25) modal(o, sr, r, t, [[r.range(1500, 1800), 0.25, 0.35], [r.range(3600, 4100), 0.1, 0.12]], 0.0006); else if (k < 0.7) modal(o, sr, r, t, [[r.range(900, 1400), 0.008, 0.25]], 0.0005); else modal(o, sr, r, t, [[r.range(500, 700), 0.15, 0.2], [r.range(1000, 1400), 0.1, 0.12]], 0.001); } return loopify(normalize(o, 0.5), sr); } },
  /** Leaves in the plane trees at the park edge. Loopable. */
  'bed.leaves': { variants: 1, dur: 5, bake: (s, sr) => { const r = new Rng(s), o = len(5, sr), bp = new Biquad().set('bp', 4200, 0.6, sr); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = bp.run(r.bi()) * (0.35 + 0.3 * Math.sin(2 * Math.PI * 0.21 * t) + 0.2 * Math.sin(2 * Math.PI * 0.53 * t + 1)) * (r.next() < 0.02 ? 2.5 : 1); } return loopify(normalize(o, 0.5), sr); } },
  // ---------------------------------------------------------------- elevators (lead homes, engine Elevators.ts)
  /** Call button: a bakelite click, then the controller relay thunk in the machine room / shaft. */
  'elevator.call': { variants: 2, dur: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.6, sr); modal(o, sr, r, 0.005, [[r.range(2800, 3400), 0.008, 0.5], [r.range(5500, 6500), 0.004, 0.2]], 0.0005); modal(o, sr, r, r.range(0.12, 0.2), [[r.range(110, 140), 0.05, 0.6], [r.range(380, 450), 0.03, 0.35], [r.range(1500, 1900), 0.01, 0.15]], 0.002); return fadeOut(normalize(o, 0.6), sr); } },
  /** Sliding car and landing doors closing: rollers on the track, a rubber-edged bump, the latch. */
  // Timed to the engine's elevator (Elevators.ts T.doors = 0.9 s): the doors meet at 0.8 s, before the fade.
  'elevator.doors': { variants: 2, dur: 1.4, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.4, sr), lp = new OnePole(700, sr), bp = new Biquad().set('bp', 260, 1.5, sr);
    for (let i = 0; i < 0.78 * sr; i++) { const t = i / sr, e = Math.sin(Math.PI * Math.min(1, t / 0.78)) ** 0.6; o[i] = (lp.lp(r.bi()) * 0.5 + bp.run(r.bi()) * 0.35) * e * (1 + 0.25 * Math.sin(2 * Math.PI * 17 * t)); }
    body(o, sr, r, 0.78, 0.5); modal(o, sr, r, 0.82, [[r.range(900, 1200), 0.02, 0.4], [r.range(2400, 2800), 0.01, 0.2]], 0.001);
    return fadeOut(normalize(o, 0.6), sr);
  } },
  /** The Corwin's brass scissor gate drawn shut: the lattice rattling across, then the latch. */
  'elevator.gate': { variants: 2, dur: 1.4, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.4, sr);
    for (let t = 0.02; t < 0.75; t += r.range(0.012, 0.03)) modal(o, sr, r, t, [[r.range(1600, 3200), 0.03, r.range(0.08, 0.2) * Math.sin(Math.PI * Math.min(1, t / 0.75)) ** 0.5], [r.range(4500, 6500), 0.015, 0.05]], 0.0005);
    modal(o, sr, r, 0.8, [[r.range(700, 900), 0.08, 0.7], [r.range(1900, 2300), 0.05, 0.4], [r.range(4200, 4800), 0.02, 0.2]], 0.001);
    return fadeOut(normalize(o, 0.65), sr);
  } },
  /** Arrival bell: one stroke of a small gong (generic bell modes, inharmonic partials). */
  'elevator.ding': { variants: 1, dur: 2.0, bake: (s, sr) => { const r = new Rng(s), o = len(2.0, sr), f = 988; modal(o, sr, r, 0, [[f, 1.2, 0.8], [f * 2.02, 0.6, 0.25], [f * 2.76, 0.35, 0.18], [f * 5.4, 0.12, 0.08]], 0.0008); return fadeOut(normalize(o, 0.55), sr); } },
  /** Ride: the hoist motor-generator hum, cables and guide shoes in the shaft. Loopable. */
  'elevator.ride': { variants: 1, dur: 3, bake: (s, sr) => {
    const r = new Rng(s), o = len(3, sr), lp = new OnePole(300, sr), bp = new Biquad().set('bp', 900, 2, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = Math.sin(2 * Math.PI * 120 * t) * 0.12 + Math.sin(2 * Math.PI * 240 * t) * 0.05 + lp.lp(r.bi()) * 0.5 + bp.run(r.bi()) * 0.06 * (1 + 0.5 * Math.sin(2 * Math.PI * 0.7 * t)); }
    for (let k = 0; k < 5; k++) modal(o, sr, r, r.range(0.1, 2.7), [[r.range(500, 900), 0.03, 0.06]], 0.002); // the shoes ticking past rail joints
    return loopify(normalize(o, 0.5), sr);
  } },
  // ---------------------------------------------------------------- street vendors (docs/briefs/STREET_VENDORS.md)
  /** Hot-dog cart: pot of franks at a simmer (bubbles) and steam hiss. Loopable. */
  'vendor.steam': { variants: 1, dur: 3, bake: (s, sr) => {
    const r = new Rng(s), o = len(3, sr), hp = new OnePole(1500, sr), lp = new OnePole(6000, sr);
    for (let i = 0; i < o.length; i++) o[i] = lp.lp(hp.hp(r.bi())) * (0.12 + 0.05 * Math.sin(i / sr * 1.7));
    for (let k = 0; k < 55; k++) { const f = r.range(250, 700); const m = new Mode(); m.start(f, r.range(0.02, 0.06), r.range(0.1, 0.35), sr, 4); const i0 = Math.floor(r.next() * (o.length - sr * 0.1)); for (let i = i0; i < o.length && m.alive; i++) o[i] += m.run(); }
    return loopify(normalize(o, 0.6), sr);
  } },
  /** Onions on the griddle: dense fat crackle over a sizzle bed. Loopable. */
  'vendor.sizzle': { variants: 1, dur: 3, bake: (s, sr) => {
    const r = new Rng(s), o = len(3, sr), bp = new Biquad().set('bp', 5500, 0.7, sr);
    for (let i = 0; i < o.length; i++) o[i] = bp.run(r.bi()) * 0.18 * (0.8 + 0.2 * r.next());
    for (let k = 0; k < 600; k++) modal(o, sr, r, r.next() * 2.95, [[r.range(2500, 9000), r.range(0.0008, 0.003), r.range(0.05, 0.4)]], 0.0002);
    return loopify(normalize(o, 0.6), sr);
  } },
  /** Nut roaster: tumbling drum and the charcoal tray. Loopable. */
  'vendor.roaster': { variants: 1, dur: 3, bake: (s, sr) => {
    const r = new Rng(s), o = len(3, sr); for (let t = 0; t < 2.9; t += r.range(0.02, 0.07)) modal(o, sr, r, t, [[r.range(1800, 4200), 0.006, r.range(0.05, 0.25)]], 0.0004);
    const lp = new OnePole(900, sr); for (let i = 0; i < o.length; i++) o[i] += lp.lp(r.bi()) * 0.08 * (1 + Math.sin(2 * Math.PI * 1.2 * i / sr) * 0.3);
    return loopify(normalize(o, 0.55), sr);
  } },
  /** Italian-ice / ice-cream hand bell: three shakes of a brass bell (generic bell modes). */
  'vendor.bell': { variants: 2, dur: 1.6, bake: (s, sr) => { const r = new Rng(s), o = len(1.6, sr); const f = r.range(1150, 1400); for (let k = 0; k < 6; k++) modal(o, sr, r, k * r.range(0.09, 0.12), [[f, 0.5, 0.5], [f * 2.32, 0.25, 0.25], [f * 4.1, 0.1, 0.12]], 0.0006); return fadeOut(normalize(o, 0.7), sr); } },
  /**
   * Ice-cream truck chime: an ORIGINAL four-note motif on music-box tines (no existing jingle; the
   * famous truck tunes are protected and recognisable). Intervals chosen here: 5-3-8-6 of a major scale.
   */
  'vendor.chime': { variants: 1, dur: 2.6, bake: (s, sr) => { const r = new Rng(s), o = len(2.6, sr); const root = 1046.5; const deg = [7, 4, 12, 9]; deg.forEach((d, k) => { const f = root * Math.pow(2, d / 12); modal(o, sr, r, k * 0.42, [[f, 0.9, 0.5], [f * 3.0, 0.3, 0.12], [f * 5.4, 0.1, 0.05]], 0.0005); }); return fadeOut(normalize(o, 0.65), sr); } },
  /** Making change: coins onto a tin counter, a bill, the cash-box lid. */
  'vendor.change': { variants: 3, dur: 0.9, bake: (s, sr) => { const r = new Rng(s), o = len(0.9, sr); for (let k = 0; k < 4; k++) modal(o, sr, r, 0.05 + k * r.range(0.05, 0.1), [[r.range(3800, 5200), 0.1, 0.35], [r.range(7000, 9000), 0.05, 0.15]], 0.0004); const hp = new OnePole(2500, sr); for (let i = Math.round(sr * 0.45); i < sr * 0.6; i++) o[i] += hp.hp(r.bi()) * 0.15; modal(o, sr, r, 0.72, [[r.range(600, 800), 0.05, 0.4], [r.range(1500, 1900), 0.03, 0.2]], 0.002); return fadeOut(normalize(o, 0.7), sr); } },
  /** Cart knocked over: tray and lid clang, cans and bottles rolling, produce thudding. */
  'vendor.spill': { variants: 3, dur: 2.4, bake: (s, sr) => {
    const r = new Rng(s), o = len(2.4, sr);
    modal(o, sr, r, 0, [[r.range(180, 240), 0.35, 1], [r.range(520, 640), 0.25, 0.6], [r.range(1300, 1600), 0.15, 0.35], [r.range(2900, 3400), 0.08, 0.2]], 0.003);
    for (let k = 0; k < 14; k++) { const t0 = r.range(0.05, 1.8); if (r.next() < 0.5) modal(o, sr, r, t0, [[r.range(900, 2600), 0.08, r.range(0.1, 0.3)]], 0.0008); else body(o, sr, r, t0, r.range(0.1, 0.3)); }
    for (let t = 0.3; t < 2.2; t += r.range(0.03, 0.08)) modal(o, sr, r, t, [[r.range(2200, 3200), 0.01, 0.06 * (1 - t / 2.4)]], 0.0004); // a can rolling away
    return fadeOut(normalize(o, 0.85), sr);
  } },
  /** Paper: a wrapper crumpled and dropped, or newsprint handled (dense crinkle clicks, 2-7 kHz). */
  'paper.crumple': { dur: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.6, sr), bp = new Biquad().set('bp', 4200, 0.8, sr); const env = (t: number) => Math.exp(-Math.pow((t - 0.2) / 0.16, 2)); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = bp.run(r.bi()) * 0.08 * env(t) + (r.next() < 0.004 * env(t) ? r.bi() * 0.9 : 0); } const hp = new OnePole(1800, sr); for (let i = 0; i < o.length; i++) o[i] = hp.hp(o[i]); return fadeOut(normalize(o, 0.55), sr); } },
  /** Shoeshine rag snap. */
  'vendor.rag': { variants: 3, dur: 0.25, bake: (s, sr) => { const r = new Rng(s), o = len(0.25, sr), bp = new Biquad().set('bp', 2600, 0.9, sr); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = bp.run(r.bi()) * Math.exp(-Math.abs(t - 0.04) / 0.012); } return fadeOut(normalize(o, 0.6), sr); } },
  // ---------------------------------------------------------------- movement set (docs/briefs/MOVEMENT.md)
  /** Granite kerb: hard, bright heel click with a short stone ring. */
  // Horse hooves (vehicles' HorseFootfallEvent, one per touchdown), by ground. A shod hoof on a hard street is the
  // hoof wall's hollow knock (~350-550 Hz, ~15 ms), a ground thud and the steel shoe's click; cobbles add a brighter
  // ring and sometimes a slip; dirt and grass keep only a dull thud and some grit; boards resonate; a plate clangs.
  // Gains (hoof-check D): a hoof on asphalt ~8 dB over a person's step at the same distance; softer ground quieter.
  'hoof.hard': { gain: 3.16, variants: 4, dur: 0.3, bake: (s, sr) => hoof(s, sr, { knock: 1, thud: 0.6, click: 0.45, ring: 0.15, grit: 0.08, scrape: 0 }) },
  'hoof.cobble': { gain: 1.95, variants: 4, dur: 0.35, bake: (s, sr) => hoof(s, sr, { knock: 0.9, thud: 0.45, click: 0.7, ring: 0.45, grit: 0.15, scrape: 0.35 }) },
  'hoof.soft': { gain: 1.45, variants: 4, dur: 0.3, bake: (s, sr) => hoof(s, sr, { knock: 0.25, thud: 1, click: 0, ring: 0, grit: 0.25, scrape: 0 }) },
  'hoof.wood': { gain: 1.0, variants: 3, dur: 0.4, bake: (s, sr) => hoof(s, sr, { knock: 0.8, thud: 0.5, click: 0.2, ring: 0, grit: 0.05, scrape: 0, boards: 1 }) },
  'hoof.metal': { gain: 0.63, variants: 3, dur: 0.6, bake: (s, sr) => hoof(s, sr, { knock: 0.6, thud: 0.3, click: 0.5, ring: 0, grit: 0.03, scrape: 0, plate: 1 }) },
  'step.granite': { dur: 0.2, bake: (s, sr) => { const o = step(s, sr, 1300, 0.011, 0.12, 0); const r = new Rng(s + 1); modal(o, sr, r, 0.001, [[r.range(620, 740), 0.03, 0.7], [r.range(1500, 1750), 0.02, 0.6], [r.range(3000, 3400), 0.012, 0.45]], 0.0006); const lp = new OnePole(6000, sr); for (let i = 0; i < o.length; i++) o[i] = lp.lp(o[i]); /* a hard, broadband stone click (no single ring, unlike a rung) */ return stepLevel(fadeOut(o, sr), sr, -19); } },
  /** Glazed subway tile over concrete: click plus the tiled room's flutter does the rest. */
  'step.subwaytile': { dur: 0.25, bake: (s, sr) => {
    const o = step(s, sr, 4200, 0.009, 0.05, 4); const r = new Rng(s + 2); modal(o, sr, r, 0.001, [[r.range(5200, 6200), 0.04, 0.6], [r.range(8000, 9500), 0.025, 0.35]], 0.0003);
    { const hp = new OnePole(900, sr); for (let i = 0; i < o.length; i++) o[i] = hp.hp(o[i]); } // glazed tile: the heel thump stays in the shoe
    const d = Math.round(r.range(0.018, 0.026) * sr), hp = new OnePole(1500, sr); for (let i = o.length - 1; i >= d; i--) o[i] += hp.hp(o[i - d]) * 0.35; // tiled stairwell slap
    return stepLevel(fadeOut(o, sr), sr, -17);
  } },
  /** Brownstone/wood stoop step: hollow riser boom under the tread. */
  'step.stoop': { dur: 0.3, bake: (s, sr) => { const o = step(s, sr, 1000, 0.014, 0.25, 3); const r = new Rng(s + 3); modal(o, sr, r, 0.002, [[r.range(150, 190), 0.05, 0.35], [r.range(330, 400), 0.035, 0.3], [r.range(900, 1100), 0.015, 0.2]], 0.002); return stepLevel(fadeOut(o, sr), sr, -24); } },
  /** Fire-escape iron: grated tread clank, rattle of the loose landing, long ringing modes. */
  'step.iron': { dur: 0.6, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.6, sr);
    modal(o, sr, r, 0, [[r.range(360, 440), 0.14, 0.4], [r.range(820, 960), 0.12, 0.55], [r.range(1500, 1800), 0.09, 0.4], [r.range(2900, 3400), 0.05, 0.2]], 0.0012);
    for (let k = 0; k < 4; k++) modal(o, sr, r, 0.02 + k * r.range(0.025, 0.05), [[r.range(700, 1500), 0.02, 0.18 / (k + 1)]], 0.0008); // loose bolts
    const lp = new OnePole(200, sr); for (let i = 0; i < sr * 0.03; i++) o[i] += lp.lp(r.bi()) * (1 - i / (sr * 0.03)) * 0.4; // the heel
    return stepLevel(fadeOut(o, sr), sr, -21);
  } },
  /** Ladder rung (fire-escape drop ladder, sidewalk scaffold): sharp tube ping. */
  'step.rung': { dur: 0.35, bake: (s, sr) => { const r = new Rng(s), o = len(0.35, sr); modal(o, sr, r, 0, [[r.range(780, 900), 0.12, 0.6], [r.range(2150, 2450), 0.07, 0.35], [r.range(4200, 4700), 0.03, 0.15]], 0.0008); return stepLevel(fadeOut(o, sr), sr, -19); } },
  /** Gravel over roof tar: granular crunch (many tiny stones) on a soft, damped base. */
  'step.gravel': { dur: 0.3, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.3, sr), lp = new OnePole(260, sr);
    for (let k = 0; k < 70; k++) { const t0 = Math.pow(r.next(), 1.8) * 0.18; modal(o, sr, r, t0, [[r.range(1200, 3800), r.range(0.002, 0.006), r.range(0.05, 0.25)]], 0.0003); } // pea gravel: a mid-band crunch
    for (let i = 0; i < sr * 0.06; i++) o[i] += lp.lp(r.bi()) * (1 - i / (sr * 0.06)) * 0.9; // tar thud
    return stepLevel(fadeOut(o, sr), sr, -21);
  } },
  /** Chain-link fence: wire mesh rattle from a hand/foot hold (also the drop over the top). */
  'fence.rattle': { dur: 1.1, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.1, sr);
    for (let k = 0; k < 90; k++) { const t0 = Math.pow(r.next(), 1.5) * 0.9; modal(o, sr, r, t0, [[r.range(1800, 5200), r.range(0.01, 0.04), r.range(0.04, 0.2) * Math.exp(-t0 * 2)]], 0.0004); }
    modal(o, sr, r, 0, [[r.range(60, 90), 0.25, 0.5], [r.range(140, 180), 0.15, 0.3]], 0.004); // post and panel flex
    return fadeOut(normalize(o, 0.7), sr);
  } },
  /** Cloth rustle (jacket/trousers), used under every traversal move. */
  'foley.cloth': { dur: 0.45, bake: (s, sr) => fadeOut(normalize(cloth(new Rng(s), len(0.45, sr), sr, 0, 0.45, 1), 0.5), sr) },
  /** Vault: two hand slaps on the obstacle, body swish, light land. */
  'foley.vault': { dur: 0.9, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.9, sr);
    hit(o, sr, r, 0, 0.6, 1800); hit(o, sr, r, r.range(0.03, 0.06), 0.5, 1700);
    cloth(r, o, sr, 0.05, 0.5, 0.8); body(o, sr, r, r.range(0.5, 0.6), 0.7);
    return fadeOut(normalize(o, 0.8), sr);
  } },
  /** Climb: hand plant, shoe scrape up the wall, pull-up cloth. */
  'foley.climb': { dur: 1.4, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.4, sr); hit(o, sr, r, 0, 0.7, 1500); hit(o, sr, r, r.range(0.12, 0.2), 0.5, 1500);
    const bp = new Biquad().set('bp', 2200, 1.2, sr); for (let i = Math.round(sr * 0.25); i < sr * 0.75; i++) { const t = i / sr - 0.25; o[i] += bp.run(r.bi()) * Math.sin(Math.PI * t / 0.5) * 0.25; } // shoe scrape
    cloth(r, o, sr, 0.3, 0.9, 1); return fadeOut(normalize(o, 0.75), sr);
  } },
  /** Landing from a drop: heavy body thump, both feet, knees, cloth. */
  'foley.land': { dur: 0.7, bake: (s, sr) => { const r = new Rng(s), o = len(0.7, sr); body(o, sr, r, 0, 1); hit(o, sr, r, 0.008, 0.5, 900); cloth(r, o, sr, 0.02, 0.4, 0.7); return fadeOut(normalize(o, 0.85), sr); } },
  /** Landing roll: shoulder, back and hip contacts in sequence with grit scrape and cloth. */
  'foley.roll': { dur: 1.3, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.3, sr); for (const [t, a] of [[0, 0.8], [0.22, 0.6], [0.45, 0.5], [0.7, 0.7]] as [number, number][]) body(o, sr, r, t + r.range(-0.02, 0.02), a);
    const hp = new OnePole(1800, sr); for (let i = 0; i < sr * 0.9; i++) o[i] += hp.hp(r.bi()) * 0.12 * Math.sin(Math.PI * i / (sr * 0.9));
    cloth(r, o, sr, 0, 1.1, 1.2); return fadeOut(normalize(o, 0.8), sr);
  } },
  /** Foot-chase tackle: the shoulder going in (cloth and a dull chest thump), then two bodies on the pavement with a
   *  scrape of shoes and coats. No voices: gameplay's grunts and barks are theirs. */
  'foley.tackle': { variants: 4, dur: 1.5, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.5, sr); body(o, sr, r, 0, 0.8); cloth(r, o, sr, 0, 0.3, 1.3);
    const t1 = r.range(0.24, 0.34); body(o, sr, r, t1, 1.25); hit(o, sr, r, t1 + 0.012, 0.35, 1100); body(o, sr, r, t1 + r.range(0.1, 0.17), 0.8); hit(o, sr, r, t1 + r.range(0.2, 0.28), 0.4, 1500);
    const bp = new Biquad().set('bp', 1500, 0.8, sr), lp = new OnePole(3500, sr); for (let i = Math.round((t1 + 0.05) * sr); i < Math.round((t1 + 0.75) * sr) && i < o.length; i++) { const u = (i / sr - t1 - 0.05) / 0.7; o[i] += lp.lp(bp.run(r.bi())) * 0.3 * (1 - u) ** 1.6 * (0.7 + 0.3 * Math.sin(u * 40)); }
    cloth(r, o, sr, t1, 0.8, 1); return fadeOut(normalize(o, 0.88), sr);
  } },
  /** A tackle that misses: hands and knees down, shoes skidding. */
  'foley.sprawl': { variants: 3, dur: 1.0, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.0, sr); cloth(r, o, sr, 0, 0.4, 0.9); hit(o, sr, r, 0.1, 0.6, 1700); hit(o, sr, r, r.range(0.13, 0.17), 0.55, 1600); body(o, sr, r, 0.2, 0.75);
    const bp = new Biquad().set('bp', 2100, 0.9, sr); for (let i = Math.round(0.18 * sr); i < Math.round(0.75 * sr); i++) { const u = (i / sr - 0.18) / 0.57; o[i] += bp.run(r.bi()) * 0.3 * (1 - u) ** 1.4; }
    return fadeOut(normalize(o, 0.75), sr);
  } },
  /** Hard breath while sprinting: in (short, bright) and out (longer, darker). Noise through mouth-and-throat bands, no voicing. */
  'foley.breath.in': { variants: 4, dur: 0.4, bake: (s, sr) => breath(s, sr, false) },
  'foley.breath.out': { variants: 4, dur: 0.55, bake: (s, sr) => breath(s, sr, true) },
  /** A 1970s 35 mm SLR: the mirror slaps up, the focal-plane curtains run, the mirror drops back. */
  'camera.shutter': { variants: 4, dur: 0.3, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.3, sr); const slap = (t: number, a: number) => modal(o, sr, r, t, [[r.range(420, 560), 0.018, 0.7 * a], [r.range(1500, 1900), 0.01, 0.6 * a], [r.range(3300, 4200), 0.006, 0.5 * a], [r.range(6200, 7600), 0.003, 0.3 * a]], 0.0008);
    slap(0, 0.8); const t1 = r.range(0.034, 0.042); modal(o, sr, r, t1, [[r.range(4800, 6200), 0.004, 0.45], [r.range(2400, 3000), 0.006, 0.4]], 0.0004); modal(o, sr, r, t1 + 0.016, [[r.range(4200, 5600), 0.004, 0.4]], 0.0004); slap(t1 + r.range(0.03, 0.04), 1);
    return fadeOut(normalize(o, 0.75), sr);
  } },
  /** Thumbing the film on: the lever's ratchet, the sprockets, the lever springing home. */
  'camera.wind': { variants: 3, dur: 0.75, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.75, sr); const n = 13; for (let k = 0; k < n; k++) { const u = k / n, t = 0.03 + 0.34 * Math.pow(u, 0.85) + r.range(0, 0.004); modal(o, sr, r, t, [[r.range(2300, 2900), 0.004, 0.35], [r.range(5200, 6400), 0.002, 0.22], [r.range(700, 900), 0.006, 0.2]], 0.0004); }
    const bp = new Biquad().set('bp', 1800, 1, sr); for (let i = Math.round(0.03 * sr); i < 0.38 * sr; i++) o[i] += bp.run(r.bi()) * 0.05;
    modal(o, sr, r, r.range(0.5, 0.56), [[r.range(1100, 1400), 0.012, 0.6], [r.range(3000, 3600), 0.005, 0.4]], 0.0008); return fadeOut(normalize(o, 0.5), sr);
  } },
  /** An instant camera: a flat click, then the little motor pushing the print out through the rollers. */
  'camera.instant': { variants: 2, dur: 1.9, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.9, sr); modal(o, sr, r, 0, [[r.range(900, 1200), 0.008, 0.7], [r.range(2800, 3400), 0.005, 0.5]], 0.0006); modal(o, sr, r, 0.09, [[r.range(700, 900), 0.01, 0.5]], 0.0006);
    const bp = new Biquad().set('bp', 1300, 1.4, sr), f0 = r.range(148, 162); let ph = 0; for (let i = Math.round(0.16 * sr); i < 1.6 * sr; i++) { const u = (i / sr - 0.16) / 1.44, e = Math.min(1, u * 14, (1 - u) * 18), f = f0 * (0.8 + 0.2 * Math.min(1, u * 10) - (u > 0.35 && u < 0.8 ? 0.07 : 0)); ph += f / sr; const saw = 2 * (ph % 1) - 1; o[i] += (Math.tanh(saw * 2) * 0.16 + Math.sin(TAU * ph * 9.3) * 0.05 + bp.run(r.bi()) * 0.28 * (0.7 + 0.3 * Math.sin(TAU * ph / 4))) * e; }
    modal(o, sr, r, 1.61, [[r.range(1100, 1500), 0.008, 0.45]], 0.0006); return fadeOut(normalize(o, 0.6), sr);
  } },
  /** Ragdoll body impact (hit by a car, fall): dull, heavy, no bones-snap gore. */
  'foley.ragdoll': { dur: 0.8, bake: (s, sr) => { const r = new Rng(s), o = len(0.8, sr); body(o, sr, r, 0, 1.2); body(o, sr, r, r.range(0.12, 0.25), 0.6); cloth(r, o, sr, 0, 0.6, 0.9); return fadeOut(normalize(o, 0.85), sr); } },
  /** Birds: house-sparrow chirps, starling whistles, pigeon coos (FM and AM synthesis). */
  'bird.sparrow': { dur: 0.5, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.5, sr); let t0 = 0;
    for (let n = 0; n < r.range(2, 5); n++) { const d = r.range(0.04, 0.08), f = r.range(3200, 4800); let ph = 0; for (let i = 0; i < d * sr; i++) { const t = i / sr; const ff = f * (1 + 0.25 * Math.sin(Math.PI * t / d)) ; ph += ff / sr; const k = Math.round((t0 + t) * sr); if (k < o.length) o[k] += Math.sin(TAU * ph) * Math.sin(Math.PI * t / d); } t0 += d + r.range(0.03, 0.07); }
    return fadeOut(normalize(o, 0.6), sr);
  } },
  'bird.starling': { dur: 0.9, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.9, sr); let ph = 0, mph = 0; const f0 = r.range(2200, 3600), fm = r.range(40, 120), dev = r.range(300, 900);
    for (let i = 0; i < o.length; i++) { const t = i / sr; mph += fm / sr; ph += (f0 + dev * Math.sin(TAU * mph) + 900 * Math.sin(Math.PI * t / 0.9)) / sr; o[i] = Math.sin(TAU * ph) * Math.sin(Math.PI * t / 0.9) ** 2; }
    return fadeOut(normalize(o, 0.5), sr);
  } },
  /** Dawn chorus, a robin-type carol: phrases of 3-6 clear whistled notes (2-3.2 kHz) slurring up or down, short gaps. */
  'bird.robin': { variants: 4, dur: 2.6, bake: (s, sr) => {
    const r = new Rng(s), o = len(2.6, sr); let t = 0.05; const n = 3 + (r.next() * 4 | 0);
    for (let k = 0; k < n && t < 2.3; k++) { const d = r.range(0.14, 0.3), f0 = r.range(2000, 2900), f1 = f0 * r.range(0.8, 1.25), a = r.range(0.6, 1); let ph = 0;
      for (let i = Math.round(t * sr); i < Math.round((t + d) * sr); i++) { const u = (i / sr - t) / d, f = f0 + (f1 - f0) * u + 60 * Math.sin(2 * Math.PI * 28 * u * d); ph += 2 * Math.PI * f / sr; o[i] += a * Math.max(0, Math.sin(Math.PI * u)) ** 1.5 * (Math.sin(ph) + 0.15 * Math.sin(2 * ph)); } // max(0): a note's first sample can fall a hair before u = 0, and a negative ** 1.5 is NaN
      t += d + r.range(0.05, 0.14); }
    return fadeOut(normalize(o, 0.7), sr); } },
  /** A mourning-dove-type coo: a soft low "coo-OO-oo, oo, oo" (~450-620 Hz), breathy. */
  'bird.dove': { variants: 3, dur: 3.2, bake: (s, sr) => {
    const r = new Rng(s), o = len(3.2, sr), lp = new OnePole(900, sr); const notes: [number, number, number, number][] = [[0.05, 0.35, 470, 560], [0.42, 0.45, 600, 520], [1.2, 0.5, 500, 470], [1.95, 0.5, 490, 460], [2.65, 0.45, 480, 455]]; let ph = 0;
    for (const [t0, d, fa, fb] of notes) { const f0 = r.range(0.95, 1.05); for (let i = Math.round(t0 * sr); i < Math.min(o.length, Math.round((t0 + d) * sr)); i++) { const u = (i / sr - t0) / d, f = (fa + (fb - fa) * u) * f0; ph += 2 * Math.PI * f / sr; o[i] += Math.max(0, Math.sin(Math.PI * u)) ** 0.8 * (Math.sin(ph) * 0.8 + lp.lp(r.bi()) * 0.25); } }
    return fadeOut(normalize(o, 0.55), sr); } },
  /** A freight on the West Side line, heard from kilometres off at night: rumble, the wheel-truck clacks (pairs every
   *  ~1.4 s), and two long blasts of a generic three-note diesel horn chord (no railroad's horn is copied). */
  'train.distant': { variants: 2, dur: 16, sr: 16000, bake: (s, sr) => {
    const r = new Rng(s), o = len(16, sr), lp = new OnePole(140, sr), lp2 = new OnePole(120, sr), hlp = new OnePole(700, sr); const ph = [0, 0, 0]; const chord = [277, 349, 415].map((f) => f * r.range(0.97, 1.03));
    for (let i = 0; i < o.length; i++) { const t = i / sr, e = Math.min(1, t / 3, (16 - t) / 3); o[i] = lp2.lp(lp.lp(r.bi())) * 6 * e; }
    for (let t = 0.6; t < 15.4; t += r.range(1.25, 1.55)) for (const dt of [0, 0.11]) modal(o, sr, r, t + dt, [[r.range(180, 260), 0.03, 0.08 * Math.min(1, t / 3, (16 - t) / 3)]], 0.002);
    for (const [a, b] of [[4.2, 6.4], [7.0, 9.8]]) for (let i = Math.round(a * sr); i < Math.round(b * sr); i++) { const u = (i / sr - a) / (b - a), env = Math.min(1, u * 12, (1 - u) * 10); let x = 0; for (let k = 0; k < 3; k++) { ph[k] += 2 * Math.PI * chord[k] / sr; x += Math.sign(Math.sin(ph[k])) * 0.33; } o[i] += hlp.lp(x) * 0.5 * env; }
    return fadeOut(normalize(o, 0.6), sr); } },
  /** Park chess tables: a weighted wooden piece set down on the board, or (every other take) a mechanical clock's button punched. */
  'chess.clack': { variants: 6, dur: 0.25, bake: (s, sr) => { const r = new Rng(s), o = len(0.25, sr);
    if (s % 2 === 0) { modal(o, sr, r, 0, [[r.range(900, 1500), 0.012, 0.8], [r.range(2300, 3200), 0.006, 0.4], [r.range(180, 260), 0.02, 0.5]], 0.0012); }
    else { modal(o, sr, r, 0, [[r.range(2600, 3400), 0.004, 0.6], [r.range(5200, 6400), 0.003, 0.3]], 0.0003); modal(o, sr, r, r.range(0.018, 0.03), [[r.range(1800, 2400), 0.008, 0.5], [r.range(400, 600), 0.015, 0.3]], 0.0006); }
    return fadeOut(normalize(o, 0.6), sr); } },
  /** Pigeons breaking into flight: a burst of wing claps slowing as they climb away. */
  'pigeon.flutter': { variants: 4, dur: 1.4, bake: (s, sr) => { const r = new Rng(s), o = len(1.4, sr), bp = new Biquad(); let t = 0.02, rate = r.range(10, 13), a = 1;
    while (t < 1.25) { const n0 = Math.round(t * sr), n1 = Math.min(o.length, n0 + Math.round(0.03 * sr)); bp.set('bp', r.range(900, 2400), 1.2, sr); for (let i = n0; i < n1; i++) { const u = (i - n0) / (n1 - n0); o[i] += bp.run(r.bi()) * a * Math.sin(Math.PI * u) ** 2; } t += 1 / rate; rate *= 0.94; a *= 0.93; }
    return fadeOut(normalize(o, 0.6), sr); } },
  /** A wind-up tin bird: the spring's gear ratchet ticking, then a tiny bellows whistle chirping two or three notes. */
  'tin.bird': { variants: 4, dur: 0.9, bake: (s, sr) => { const r = new Rng(s), o = len(0.9, sr); let t = 0.01;
    for (let k = 0; k < 5 + (r.next() * 4 | 0); k++) { modal(o, sr, r, t, [[r.range(3800, 4600), 0.002, 0.25], [r.range(7000, 8200), 0.0015, 0.12]], 0.0002); t += r.range(0.022, 0.032); }
    const lp = new OnePole(5000, sr); let ph = 0; const n = 2 + (r.next() * 2 | 0); t += 0.04;
    for (let k = 0; k < n; k++) { const d = r.range(0.07, 0.12), f0 = r.range(2600, 3400), f1 = f0 * r.range(1.05, 1.25); for (let i = Math.round(t * sr); i < Math.min(o.length, Math.round((t + d) * sr)); i++) { const u = Math.max(0, (i / sr - t) / d), f = f0 + (f1 - f0) * u; ph += 2 * Math.PI * f / sr; o[i] += Math.max(0, Math.sin(Math.PI * u)) * (Math.sin(ph) * 0.6 + lp.lp(r.bi()) * 0.25); } t += d + r.range(0.02, 0.05); }
    return fadeOut(normalize(o, 0.6), sr); } },
  'bird.pigeon': { dur: 1.3, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.3, sr); let ph = 0; const f0 = r.range(330, 420); const lp = new OnePole(900, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; const seg = t < 0.35 ? Math.sin(Math.PI * t / 0.35) : t > 0.45 ? Math.sin(Math.PI * clamp((t - 0.45) / 0.8, 0, 1)) : 0; ph += f0 * (t < 0.35 ? 1 + 0.2 * t : 1.08 - 0.1 * (t - 0.45)) / sr; o[i] = lp.lp(Math.sin(TAU * ph) + 0.4 * Math.sin(2 * TAU * ph) + r.bi() * 0.25) * seg * (1 + 0.5 * Math.sin(TAU * 28 * t)); }
    return fadeOut(normalize(o, 0.55), sr);
  } },
  /** Thunder: near crack plus long rumbling roll. Long: these are the ones we stream encoded. */
  'thunder.near': { dur: 9, bake: (s, sr) => thunder(s, sr, 9, true) },
  'thunder.far': { dur: 11, bake: (s, sr) => thunder(s, sr, 11, false) },
  /** Brownout: a transformer clunk and the hum winding down. */
  'power.down': { dur: 3.5, bake: (s, sr) => {
    const r = new Rng(s), o = len(3.5, sr); let ph = 0; const lp = new OnePole(700, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; const f = 120 * Math.max(0.15, 1 - t / 2.6); ph += f / sr; o[i] = lp.lp(Math.sign(Math.sin(TAU * ph)) * 0.35 + Math.sin(TAU * ph * 0.5)) * Math.max(0, 1 - t / 3) * 0.5; }
    modal(o, sr, r, 0, [[r.range(60, 80), 0.4, 1], [r.range(150, 190), 0.3, 0.5], [r.range(900, 1100), 0.1, 0.2]], 0.006);
    return fadeOut(normalize(o, 0.8), sr);
  } },
  'power.up': { dur: 2.2, bake: (s, sr) => {
    const r = new Rng(s), o = len(2.2, sr); let ph = 0; const lp = new OnePole(800, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; const f = 120 * Math.min(1, 0.2 + t / 1.4); ph += f / sr; o[i] = lp.lp(Math.sign(Math.sin(TAU * ph)) * 0.3) * Math.min(1, t * 2) * Math.max(0, 1 - (t - 1.4) / 0.8) * 0.5; }
    modal(o, sr, r, 0, [[r.range(70, 90), 0.2, 0.7], [r.range(1200, 1500), 0.05, 0.2]], 0.003);
    return fadeOut(normalize(o, 0.6), sr);
  } },
  /** Garbage-truck compactor cycle: hydraulic whine rising under load, crunching, the blade knock. */
  'truck.compactor': { dur: 7, bake: (s, sr) => {
    const r = new Rng(s), o = len(7, sr); let ph = 0; const bp = new Biquad().set('bp', 900, 1.2, sr), b = new Brown(r); let crunch = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / sr; const press = t < 1 ? t : t < 5 ? 1 + 0.25 * (t - 1) / 4 : Math.max(0, 2 - (t - 5) * 0.6);
      ph += (260 + 140 * press) / sr;
      const whine = (Math.sin(TAU * ph) + 0.35 * Math.sin(2 * TAU * ph) + 0.15 * Math.sin(3 * TAU * ph)) * 0.25 * clamp(t * 3, 0, 1) * clamp((7 - t) * 2, 0, 1);
      if (t > 1.5 && t < 5 && r.next() < 0.0012) crunch = r.range(0.5, 1.2); crunch *= 0.9993;
      o[i] = whine + bp.run(b.next()) * crunch * 1.5;
    }
    modal(o, sr, r, 5.2, [[r.range(80, 110), 0.3, 1.5], [r.range(260, 320), 0.2, 0.7], [r.range(900, 1100), 0.1, 0.3]], 0.004);
    return fadeOut(normalize(o, 0.85), sr);
  } },
  /** Distant jackhammer: a burst of ~22 Hz blows. */
  'jackhammer': { dur: 3.2, bake: (s, sr) => {
    const r = new Rng(s), o = len(3.2, sr); const n = Math.round(r.range(2, 3) * 22);
    for (let k = 0; k < n; k++) modal(o, sr, r, 0.05 + k / 22 + r.bi() * 0.002, [[r.range(140, 170), 0.02, 0.8], [r.range(700, 900), 0.012, 0.4], [r.range(2000, 2600), 0.006, 0.25]], 0.003);
    return fadeOut(normalize(o, 0.8), sr);
  } },
  /** Ship's horn from the Hudson piers at night (heard ~1.5 km away; the reverb does the rest). */
  'ship.horn': { dur: 4.5, bake: (s, sr) => {
    const r = new Rng(s), o = len(4.5, sr); let a = 0, b2 = 0; const f = r.range(95, 125), lp = new OnePole(700, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; a += f / sr; b2 += f * 1.26 / sr; const e = clamp(t / 0.4, 0, 1) * clamp((3.6 - t) / 0.5, 0, 1); o[i] = lp.lp(Math.tanh((Math.sin(TAU * a) + 0.7 * Math.sin(TAU * b2)) * 2.5)) * e; }
    return fadeOut(normalize(o, 0.8), sr);
  } },
  /** Church bell (generic bronze bell modes: hum, prime, tierce, quint, nominal). */
  'bell': { dur: 5, bake: (s, sr) => {
    const r = new Rng(s), o = len(5, sr); const f = r.range(300, 420);
    modal(o, sr, r, 0, [[f * 0.5, 3.5, 0.6], [f, 2.6, 0.8], [f * 1.19, 2.0, 0.5], [f * 1.5, 1.6, 0.35], [f * 2, 1.3, 0.5], [f * 2.52, 0.9, 0.25], [f * 3.01, 0.7, 0.15]], 0.003);
    return fadeOut(normalize(o, 0.8), sr);
  } },
  /** A string of ladyfingers in a side street: 8 to 20 thin cracks, uneven, dying out; no body to any of them. */
  'firecracker': { variants: 4, dur: 2.2, bake: (s, sr) => {
    const r = new Rng(s), o = len(2.2, sr), n = 8 + (r.next() * 13 | 0); let t = 0.02;
    for (let k = 0; k < n && t < 1.7; k++) { const a = r.range(0.35, 1) * (1 - 0.4 * k / n), i0 = Math.round(t * sr), hp = new OnePole(r.range(700, 1300), sr), top = new OnePole(r.range(2600, 4200), sr), top2 = new OnePole(5000, sr); for (let i = 0; i < 0.03 * sr && i0 + i < o.length; i++) { const v = r.bi() * Math.exp(-i / sr / r.range(0.0025, 0.004)); o[i0 + i] += top2.lp(top.lp(v - hp.lp(v))) * a; } t += r.next() < 0.15 ? r.range(0.18, 0.4) : r.range(0.03, 0.11); }
    return fadeOut(normalize(o, 0.8), sr);
  } },
  /** Fireworks 4 km off: only the low end arrives, soft at the front, and rolls back off the fronts for seconds. */
  'firework.far': { variants: 4, dur: 4.5, bake: (s, sr) => {
    const r = new Rng(s), o = len(4.5, sr), a = new OnePole(300, sr), c = new OnePole(420, sr), rumble = new OnePole(75, sr), pk = new Pink(r), hits: [number, number, number][] = [[0.02, 1, 0.16]]; for (let k = 0; k < 6; k++) hits.push([r.range(0.25, 2.4), r.range(0.12, 0.4), r.range(0.3, 0.7)]);
    for (let i = 0; i < o.length; i++) { const t = i / sr; let e = 0; for (const [t0, g, d] of hits) if (t > t0) e += g * Math.min(1, (t - t0) / 0.018) * Math.exp(-(t - t0) / d); const v = a.lp(c.lp(pk.next() * e)); o[i] = (v - 0.85 * rumble.lp(v)) * 4; } // (a small speaker has nothing under 80 Hz)
    return fadeOut(normalize(o, 0.8), sr);
  } },
  // ------------------------------------------------------------------ UI
  /** Menu move: a soft typewriter-key tick. */
  'ui.move': { dur: 0.08, gain: 0.5, bake: (s, sr) => { const r = new Rng(s), o = len(0.08, sr); modal(o, sr, r, 0, [[r.range(2200, 2500), 0.01, 0.5], [r.range(5200, 5600), 0.006, 0.3], [700, 0.012, 0.2]], 0.0005); return fadeOut(normalize(o, 0.6), sr); } },
  /** Menu select: a heavier carriage-return style clack and a bell ping. */
  'ui.select': { dur: 0.6, gain: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.6, sr); modal(o, sr, r, 0, [[r.range(900, 1100), 0.02, 0.6], [r.range(3000, 3400), 0.01, 0.3]], 0.001); modal(o, sr, r, 0.04, [[2093, 0.5, 0.25], [2093 * 2.76, 0.2, 0.08]], 0.0005); return fadeOut(normalize(o, 0.6), sr); } },
  'ui.back': { dur: 0.12, gain: 0.5, bake: (s, sr) => { const r = new Rng(s), o = len(0.12, sr); modal(o, sr, r, 0, [[r.range(600, 700), 0.02, 0.6], [r.range(1500, 1700), 0.01, 0.3]], 0.001); return fadeOut(normalize(o, 0.6), sr); } },
  /** Map: paper street map unfolding (crinkle bursts). */
  'ui.map': { dur: 0.7, gain: 0.5, bake: (s, sr) => { const r = new Rng(s), o = len(0.7, sr), hp = new OnePole(1500, sr); let e = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; if (r.next() < 0.004) e = r.range(0.2, 1); e *= 0.996; o[i] = hp.hp(r.bi()) * (e + 0.05) * Math.sin(Math.PI * t / 0.7); } return fadeOut(normalize(o, 0.5), sr); } },
  /**
   * Character switch = film reel-change: projector sprocket rattle slowing, the changeover
   * shutter clack, then the new reel spinning up (matches the engine's film-burn transition).
   */
  'ui.switch': { dur: 1.8, gain: 0.7, bake: (s, sr) => {
    const r = new Rng(s), o = len(1.8, sr); let t = 0;
    while (t < 0.7) { const rate = 24 * (1 - t / 0.9); modal(o, sr, r, t, [[r.range(1500, 1900), 0.008, 0.25], [r.range(400, 500), 0.01, 0.2]], 0.0006); t += 1 / Math.max(rate, 6); }
    modal(o, sr, r, 0.78, [[r.range(250, 320), 0.06, 1], [r.range(1200, 1500), 0.03, 0.6], [r.range(3200, 3800), 0.015, 0.3]], 0.002);
    t = 0.9; while (t < 1.75) { const k = (t - 0.9) / 0.85; modal(o, sr, r, t, [[r.range(1500, 1900), 0.008, 0.25 * k], [r.range(400, 500), 0.01, 0.2 * k]], 0.0006); t += 1 / (6 + 18 * k); }
    const lp = new OnePole(3000, sr); for (let i = 0; i < o.length; i++) { const tt = i / sr; o[i] += lp.lp(r.bi()) * 0.06 * Math.exp(-Math.abs(tt - 0.8) / 0.25); }
    return fadeOut(normalize(o, 0.7), sr);
  } },
  'ui.pickup': { dur: 0.5, gain: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.5, sr); modal(o, sr, r, 0, [[1320, 0.15, 0.5], [1320 * 2.4, 0.08, 0.2]], 0.0005); modal(o, sr, r, 0.07, [[1760, 0.2, 0.5], [1760 * 2.4, 0.1, 0.2]], 0.0005); return fadeOut(normalize(o, 0.6), sr); } },
  /** Money: a few coins and a bill. */
  'ui.coins': { dur: 0.8, gain: 0.6, bake: (s, sr) => { const r = new Rng(s), o = len(0.8, sr); for (let k = 0; k < 4; k++) modal(o, sr, r, k * r.range(0.05, 0.11), [[r.range(3800, 5200), 0.12, 0.4], [r.range(7000, 9000), 0.06, 0.2], [r.range(2100, 2600), 0.08, 0.2]], 0.0004); return fadeOut(normalize(o, 0.6), sr); } },
  // The menus (ui/menu.ts): one family, small things of 1974 under the fingers, dry and close. Their bodies are tuned to B flat minor, the key of the
  // saxophone (TUNE), so they agree with it: B flat 116.5/233.1/466.2, F 174.6/349.2/698.5. Struck, not chimed: nothing rings longer than a quarter second.
  /** Menu, move: the pawl of a subway turnstile passing one tooth, felt more than heard. */
  'ui.menu.move': { variants: 4, dur: 0.05, gain: 0.16, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.05, sr), k = r.range(0.94, 1.06); touch(o, sr, r, 0, 0.5, 2100 * k, 0.0022); modal(o, sr, r, 0.0008, [[698.5, 0.007, 0.5], [1480 * k, 0.005, 0.35], [349.2, 0.009, 0.4]], 0.0004); return fadeOut(normalize(o, 0.8), sr);
  } },
  /** Menu, choose: a token goes down the slot and the turnstile gives: a brass touch, then wood and iron with weight. */
  'ui.menu.choose': { variants: 3, dur: 0.34, gain: 0.62, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.34, sr), g = r.range(0.026, 0.032); touch(o, sr, r, 0, 0.35, 2600, 0.002); modal(o, sr, r, 0, [[1864.7, 0.02, 0.16], [3140, 0.009, 0.08]], 0.0004);
    touch(o, sr, r, g, 0.5, 900, 0.006); modal(o, sr, r, g, [[116.5, 0.055, 0.85], [233.1, 0.06, 0.8], [349.2, 0.035, 0.35], [466.2, 0.03, 0.2], [1120, 0.008, 0.18]], 0.0015); return fadeOut(normalize(o, 0.8), sr, 0.04);
  } },
  /** Menu, back: a wall switch pushed down: one dull knock, lower than choosing. */
  'ui.menu.back': { variants: 3, dur: 0.2, gain: 0.42, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.2, sr); touch(o, sr, r, 0, 0.45, 620, 0.005); modal(o, sr, r, 0, [[174.6, 0.03, 0.9], [116.5, 0.035, 0.5], [415.3, 0.012, 0.25]], 0.002); return fadeOut(lowpass(normalize(o, 0.8), sr, 1500), sr, 0.03);
  } },
  /** Menu, refuse: the turnstile's arm without a token: it gives a finger's width, stops dead, falls back. No buzzer. */
  'ui.menu.refuse': { variants: 3, dur: 0.26, gain: 0.5, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.26, sr), g = r.range(0.078, 0.09); for (const [at, a] of [[0, 1], [g, 0.6]]) { touch(o, sr, r, at, 0.55 * a, 1000, 0.004); modal(o, sr, r, at, [[123.5, 0.02, 0.9 * a], [261.6, 0.016, 0.6 * a], [740, 0.007, 0.3 * a]], 0.0015); }
    return fadeOut(lowpass(normalize(o, 0.8), sr, 2400), sr, 0.03);
  } },
  /** Menu, open: a car radio's button pushed in: the needle runs a hand's breadth along the dial and stops. */
  'ui.menu.open': { variants: 3, dur: 0.36, gain: 0.55, bake: (s, sr) => slide(s, sr, 0.36, true) },
  /** Menu, close: the button comes out again: the same way back, shorter and lower. */
  'ui.menu.close': { variants: 3, dur: 0.28, gain: 0.46, bake: (s, sr) => slide(s, sr, 0.28, false) },
  /** Menu, the stop settles on the line: a token laid flat on painted wood, once, small. */
  'ui.menu.settle': { variants: 4, dur: 0.16, gain: 0.13, bake: (s, sr) => {
    const r = new Rng(s), o = len(0.16, sr); touch(o, sr, r, 0, 0.3, 1300, 0.003); modal(o, sr, r, 0, [[349.2, 0.03, 0.8], [698.5, 0.022, 0.35], [233.1, 0.03, 0.4], [1397, 0.008, 0.1]], 0.001); return fadeOut(normalize(o, 0.8), sr, 0.03);
  } },
  /** Bell telephone ringer: hammer between two gongs at ~20 Hz for 2 s. */
  /** The receiver lifted off or dropped on its hook. */
  'phone.hook': { variants: 2, dur: 0.3, bake: (s, sr) => { const r = new Rng(s), o = len(0.3, sr); modal(o, sr, r, 0, [[r.range(500, 620), 0.02, 0.6], [r.range(1700, 2100), 0.012, 0.4]], 0.001); modal(o, sr, r, r.range(0.05, 0.09), [[r.range(900, 1100), 0.015, 0.5], [2700, 0.01, 0.2]], 0.0008); return fadeOut(normalize(o, 0.5), sr); } },
  'phone.ring': { dur: 2.2, bake: (s, sr) => { const r = new Rng(s), o = len(2.2, sr); for (let k = 0; k < 40; k++) modal(o, sr, r, k / 20, [[k % 2 ? 1180 : 1050, 0.35, 0.3], [(k % 2 ? 1180 : 1050) * 2.7, 0.12, 0.1]], 0.0005); return fadeOut(normalize(o, 0.8), sr); } },
};

function hoof(s: number, sr: number, o: { knock: number; thud: number; click: number; ring: number; grit: number; scrape: number; boards?: number; plate?: number }): Float32Array {
  const r = new Rng(s), out = len(o.plate ? 0.6 : o.boards ? 0.4 : 0.35, sr);
  // Hoof wall knock: two damped modes (the hollow "clop"), a few ms after the toe touches.
  const kf = r.range(330, 520); modal(out, sr, r, 0.002, [[kf, 0.016, o.knock], [kf * r.range(1.9, 2.3), 0.009, o.knock * 0.45]], 0.0015);
  // Ground thud: a low half-sine of the weight landing.
  const tf = r.range(85, 140), tn = Math.round(sr * 0.03); for (let i = 0; i < tn; i++) out[i] += o.thud * 0.9 * Math.sin(Math.PI * i / tn) * Math.sin(TAU * tf * i / sr);
  // Steel shoe: a click (short bright band) and, on stone, a ring.
  if (o.click > 0) modal(out, sr, r, 0.001, [[r.range(2600, 3600), 0.006, o.click], [r.range(4800, 5600), 0.004, o.click * 0.5]], 0.0004);
  if (o.ring > 0) modal(out, sr, r, 0.002, [[r.range(1800, 2300), 0.05, o.ring], [r.range(3900, 4400), 0.03, o.ring * 0.5]], 0.0005);
  // Grit under the hoof, and on cobbles sometimes a short slip of iron on stone.
  { const bp = new Biquad().set('bp', o.thud > 0.9 ? 900 : 2500, 0.8, sr), n = Math.round(sr * 0.05); for (let i = 0; i < n; i++) out[i] += o.grit * bp.run(r.bi()) * Math.exp(-i / (sr * 0.012)); }
  if (o.scrape > 0 && r.next() < 0.5) { const bp = new Biquad().set('bp', r.range(2500, 3500), 2, sr), a = Math.round(sr * r.range(0.02, 0.05)), n = Math.round(sr * r.range(0.05, 0.1)); for (let i = 0; i < n && a + i < out.length; i++) out[a + i] += o.scrape * 0.5 * bp.run(r.bi()) * Math.sin(Math.PI * i / n); }
  if (o.boards) modal(out, sr, r, 0.002, [[r.range(160, 220), 0.09, 0.6], [r.range(380, 460), 0.05, 0.35], [r.range(900, 1100), 0.02, 0.15]], 0.002);
  if (o.plate) modal(out, sr, r, 0.001, [[r.range(520, 640), 0.25, 0.4], [r.range(1250, 1450), 0.18, 0.3], [r.range(2300, 2700), 0.1, 0.2]], 0.0008);
  return fadeOut(normalize(out, 0.8), sr);
}

function step(s: number, sr: number, f: number, dec: number, grit: number, kind: number): Float32Array {
  const r = new Rng(s), o = len(kind === 1 ? 0.35 : 0.22, sr), bp = new Biquad().set('bp', f * r.range(0.85, 1.15), 1.1, sr), lp = new OnePole(f * 2, sr);
  const heel = 0, toe = r.range(0.045, 0.075);
  for (let i = 0; i < o.length; i++) {
    const t = i / sr; const e = Math.exp(-(t - heel) / dec) + (t > toe ? 0.5 * Math.exp(-(t - toe) / (dec * 1.3)) : 0);
    o[i] = (bp.run(r.bi()) * (1 - grit) + lp.lp(r.bi()) * grit * (r.next() < 0.3 ? 2 : 0.6)) * e;
  }
  if (kind === 1) modal(o, sr, r, 0.002, [[r.range(380, 460), 0.08, 0.5], [r.range(900, 1100), 0.06, 0.3], [r.range(2300, 2700), 0.04, 0.15]], 0.001); // steel grating ring
  if (kind === 3) modal(o, sr, r, 0.001, [[r.range(160, 220), 0.03, 0.5]], 0.002);
  if (kind === 4) modal(o, sr, r, 0.001, [[r.range(2800, 3400), 0.01, 0.3]], 0.0005);
  // low body thump of the heel
  const lp2 = new OnePole(180, sr); for (let i = 0; i < Math.min(o.length, sr * 0.04); i++) o[i] += lp2.lp(r.bi()) * (1 - i / (sr * 0.04)) * 0.8;
  return fadeOut(normalize(o, 0.7), sr);
}

/** A distant shot: a low, rounded pop (the crack is long gone), then the street rolling it for a second or two. */
function farShot(s: number, sr: number, f: number, popDec: number, roll: number, dur: number): Float32Array {
  const r = new Rng(s), o = len(dur, sr), lp = new OnePole(f * 3, sr), lp2 = new OnePole(500, sr); let ph = 0;
  for (let i = 0; i < o.length; i++) {
    const t = i / sr; ph += 2 * Math.PI * f * (1 + 0.4 * Math.exp(-t / 0.01)) / sr;
    o[i] = Math.sin(ph) * Math.exp(-t / popDec) * Math.min(1, t / 0.002) * 0.8 + lp.lp(r.bi()) * Math.exp(-t / (popDec * 0.6)) * 0.5
      + lp2.lp(r.bi()) * 0.25 * Math.exp(-t / (roll * 0.45)) * Math.min(1, t / 0.08) * (1 + 0.4 * Math.sin(2 * Math.PI * 2.3 * t));
  }
  return fadeOut(normalize(o, 0.8), sr, 0.15);
}

/**
 * A gunshot as heard at ~1-2 m: the muzzle blast's N-wave (sub-millisecond broadband crack), the propellant
 * gas burst (noise whose band falls from ~9 kHz to ~1.5 kHz in a few ms), the blast's low "boom" (a damped,
 * falling resonance), the action's metal click, and a short gas tail. Parameters set the tier's character.
 */
function shot(s: number, sr: number, o: { boom: number; boomDec: number; noise: number; crack: number; mech: number; tail: number; dur: number }): Float32Array {
  const r = new Rng(s), out = len(o.dur, sr), boom = o.boom * r.range(0.94, 1.06);
  const nw = Math.max(2, Math.round(sr * 0.0005 * r.range(0.8, 1.2)));
  for (let i = 0; i < nw; i++) out[i] += (1 - 2 * i / nw) * o.crack;
  const lp = new OnePole(9000, sr), lp2 = new OnePole(800, sr); let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    if ((i & 15) === 0) lp.set(2200 + 8000 * Math.exp(-t / 0.008), sr);
    const n = r.bi();
    out[i] += lp.lp(n) * Math.exp(-t / (o.noise * 1.3)) * 1.5;
    out[i] += lp2.lp(n) * Math.exp(-t / o.tail) * 0.25 * Math.min(1, t / 0.004);
    ph += TAU * boom * (1 + 0.7 * Math.exp(-t / 0.008)) / sr;
    out[i] += Math.sin(ph) * Math.exp(-t / o.boomDec) * Math.min(1, t / 0.0008) * 0.45;
  }
  const m: Float32Array = len(0.05, sr); modal(m, sr, r, 0, [[r.range(2600, 3200), 0.012, 0.6], [r.range(4800, 5600), 0.008, 0.35], [r.range(7600, 8800), 0.004, 0.2]], 0.0005);
  for (let i = 0; i < m.length; i++) out[i] += m[i] * 0.12 * o.mech;
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.4) / Math.tanh(1.4); // the blast saturates the near field
  return fadeOut(normalize(out, 0.95), sr, 0.05);
}

/**
 * Footstep level by energy, not peak: RMS over the first 150 ms set to `db` dBFS (peak-normalising made clicky
 * surfaces 20+ dB quieter than ringing ones; tools/audio/footstep-check.ts measures the result), peak capped at 0.95.
 */
function stepLevel(x: Float32Array, sr: number, db: number): Float32Array {
  const n = Math.min(x.length, Math.round(0.15 * sr)); let ss = 0; for (let i = 0; i < n; i++) ss += x[i] * x[i];
  let k = Math.pow(10, db / 20) / Math.sqrt(ss / n + 1e-12); let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); if (pk * k > 0.95) k = 0.95 / pk;
  for (let i = 0; i < x.length; i++) x[i] *= k; return x;
}

/** Crossfade a sound's tail into its head so it loops seamlessly (length shrinks by `xf` seconds). */
function loopify(x: Float32Array, sr: number, xf = 0.25): Float32Array {
  const n = Math.round(xf * sr), m = x.length - n, y = x.slice(0, m);
  for (let i = 0; i < n; i++) { const a = i / n; y[i] = x[i] * a + x[m + i] * (1 - a); }
  return y;
}

/** Fabric rustle: bursts of band-passed noise with a slow swish envelope. */
function cloth(r: Rng, o: Float32Array, sr: number, at: number, dur: number, amp: number): Float32Array {
  const bp = new Biquad().set('bp', r.range(2500, 4500), 0.8, sr); const i0 = Math.round(at * sr), n = Math.round(dur * sr); let burst = 0;
  for (let i = 0; i < n && i0 + i < o.length; i++) { if (r.next() < 0.002) burst = r.range(0.3, 1); burst *= 0.9993; const env = Math.sin(Math.PI * i / n); o[i0 + i] += bp.run(r.bi()) * env * (0.25 + burst) * 0.35 * amp; }
  return o;
}
/** Palm/shoe contact: short slap with a skin-on-surface resonance. */
function hit(o: Float32Array, sr: number, r: Rng, at: number, amp: number, f: number) {
  const bp = new Biquad().set('bp', f * r.range(0.8, 1.2), 1, sr); const i0 = Math.round(at * sr), n = Math.round(0.03 * sr);
  for (let i = 0; i < n && i0 + i < o.length; i++) o[i0 + i] += bp.run(r.bi()) * Math.exp(-i / (0.006 * sr)) * amp * 1.5;
}
/** Body mass on the ground: low thud with a little chest resonance. */
function body(o: Float32Array, sr: number, r: Rng, at: number, amp: number) {
  const lp = new OnePole(220, sr), i0 = Math.round(at * sr), n = Math.round(0.15 * sr);
  for (let i = 0; i < n && i0 + i < o.length; i++) o[i0 + i] += lp.lp(r.bi()) * Math.exp(-i / (0.035 * sr)) * amp * 3;
  modal(o, sr, r, at, [[r.range(70, 110), 0.06, 0.5 * amp], [r.range(180, 240), 0.03, 0.25 * amp]], 0.004);
}

/** One stitch of a machine: the needle bar's knock. */
function modalShort(o: Float32Array, sr: number, r: Rng, at: number, f: number, a: number) { const i0 = Math.round(at * sr), n = Math.round(0.018 * sr); for (let i = 0; i < n && i0 + i < o.length; i++) { const t = i / sr; o[i0 + i] += a * Math.exp(-t / 0.004) * (Math.sin(2 * Math.PI * f * t) + 0.5 * r.bi()); } }
/**
 * Eight bars for a tenor saxophone, ours (B flat minor, 76 to the minute): beats and MIDI notes. In bar six he goes for the G and misses it, a cracked
 * half step up, every evening; the last evening it is there. Reed as a band-limited pulse whose brightness follows the breath, the horn's resonances after it.
 */
const TUNE: [number, number][] = [[0.5, 0], [0.5, 53], [1, 56], [1.5, 60], [0.5, 58], [2, 56], [1, 53], [1, 51], [0.5, 49], [0.5, 53], [0.5, 56], [0.5, 60], [1.5, 63], [0.5, 61], [3, 60], [1, 0], [0.5, 0], [0.5, 58], [1, 61], [1.5, 65], [0.5, 63], [1, 61], [1, 58], [1, 55], [1, 52], [1.5, 53], [0.5, 56], [1, 55], [1, 48], [3, 53], [1, 0]];
function saxBars(s: number, sr: number, right: boolean): Float32Array {
  const r = new Rng(s), o = len(27, sr), beat = 60 / 76, R = [new Biquad().set('bp', 520, 1.6, sr), new Biquad().set('bp', 1250, 2, sr), new Biquad().set('bp', 2700, 1.8, sr)], low = new OnePole(900, sr), air = new Biquad().set('bp', 2300, 0.6, sr); let t = 0.3, ph = 0, f = 175, amp = 0;
  TUNE.forEach(([b, midi], k) => {
    const wrong = !right && k === 23, dur = b * beat * (k % 5 === 2 ? 1.04 : 1), i0 = Math.round(t * sr), i1 = Math.min(o.length, Math.round((t + dur) * sr)), hold = wrong ? 0.45 : midi ? 1 : 0, note = 440 * 2 ** ((midi + (wrong ? 1 : 0) - 69) / 12), loud = r.range(0.72, 0.95) * (midi > 60 ? 1 : 0.88);
    for (let i = i0; i < i1; i++) {
      const u = (i - i0) / sr, x = (i - i0) / (i1 - i0), on = hold && x < Math.min(hold, 1 - 0.05 / dur), scoop = -0.45 * Math.exp(-u / 0.045), vib = u > 0.35 ? 0.16 * Math.min(1, (u - 0.35) / 0.5) * Math.sin(2 * Math.PI * 4.9 * u) : 0, crack = wrong && u > 0.16 ? (Math.sin(2 * Math.PI * 31 * u) > 0.2 ? 12 : 0) : 0;
      const target = note * 2 ** ((scoop + vib + crack) / 12); if (midi) f += (target - f) * 0.004; amp += ((on ? loud * (0.8 + 0.2 * Math.sin(Math.PI * x)) : 0) - amp) * (on ? 1 / (0.022 * sr) : 1 / (0.05 * sr)); ph += f / sr; ph -= Math.floor(ph);
      let v = 0; const N = Math.min(22, Math.floor(6500 / f)), roll = 1.55 - 0.65 * amp; for (let h = 1; h <= N; h++) v += Math.sin(2 * Math.PI * h * ph) / Math.pow(h, roll) * (h % 2 ? 1 : 0.82);
      const n = r.bi(), y = v * amp * amp * 0.5; o[i] = low.lp(y) * 0.55 + R[0].run(y) * 0.8 + R[1].run(y) * 0.75 + R[2].run(y) * 0.4 + air.run(n) * amp * (0.05 + 0.12 * Math.exp(-u / 0.05));
    }
    t += dur;
  });
  return fadeOut(normalize(o, 0.7), sr, 0.3);
}
function marqueeHum(s: number, sr: number, chase: boolean): Float32Array {
  const r = new Rng(s), o = len(5, sr), bp = new Biquad().set('bp', 3600, 0.8, sr), A = [1, 0.55, 0.42, 0.2, 0.16, 0.1, 0.07, 0.05], ph = A.map(() => r.next() * 6.283); // 120 Hz x 600 cycles: the loop closes
  for (let i = 0; i < o.length; i++) { const t = i / sr; let v = 0; for (let k = 0; k < A.length; k++) v += A[k] * Math.sin(2 * Math.PI * 120 * (k + 1) * t + ph[k]); const c = Math.sin(2 * Math.PI * 60 * t) ** 8; o[i] = v * 0.22 + bp.run(r.bi()) * c * 0.16; }
  if (chase) for (let k = 0; k < 25; k++) { const t = 0.02 + k * 0.196 + r.range(-0.004, 0.004), a = [0.5, 0.36, 0.42, 0.3][k % 4]; modal(o, sr, r, t, [[1500 + 160 * (k % 4), 0.007, a], [3900, 0.004, a * 0.6], [310, 0.012, a * 0.5]], 0.0005); }
  return normalize(o, 0.5);
}
function thunder(s: number, sr: number, dur: number, near: boolean): Float32Array {
  const r = new Rng(s), o = len(dur, sr), b = new Brown(r), p = new Pink(r);
  const lp = new OnePole(near ? 900 : 300, sr), lp2 = new OnePole(near ? 2500 : 600, sr), hp = new OnePole(25, sr);
  // Sum of many delayed "strokes" from points along the lightning channel at different distances.
  const strokes: { t: number; a: number; d: number }[] = [];
  const n = near ? 40 : 25;
  for (let k = 0; k < n; k++) strokes.push({ t: (near ? 0.02 : 0.3) + Math.pow(r.next(), 1.6) * dur * 0.55, a: r.range(0.2, 1) * (k === 0 && near ? 3 : 1), d: r.range(0.3, 1.2) });
  for (let i = 0; i < o.length; i++) {
    const t = i / sr; let e = 0;
    for (const st of strokes) if (t >= st.t) e += st.a * Math.exp(-(t - st.t) / st.d) * Math.min(1, (t - st.t) / 0.02);
    const tail = Math.min(1, t / 0.3) * Math.exp(-t / (dur * 0.35));
    o[i] = hp.hp(lp.lp(b.next()) * 2 * (e * 0.5 + tail) + (near ? lp2.lp(p.next()) * e * 0.4 : 0));
  }
  return fadeOut(normalize(o, 0.9), sr, 0.5);
}
