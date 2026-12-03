/**
 * Hybrid engine sources: CC0 recordings (docs/licenses/ASSETS.md) cut into an rpm-tagged grain map for the
 * granular layer of the player-car engine (worklet 't74-grains').
 *   npx tsx tools/audio/engine-grains.ts --build <dir with the downloaded previews>
 *   npx tsx tools/audio/engine-grains.ts --inspect <file> <cylinders> <strokes> [rpmLo rpmHi]
 * Sources (all CC0 1.0, licence read on each sound's Freesound page; the HQ previews, 128 kbit/s MP3, are used
 * because full-quality originals need a Freesound login):
 * Firing frequency is tracked by normalised autocorrelation of the 30-600 Hz band over 120 ms windows every 20 ms,
 * constrained to the class's plausible rpm range; rpm = f x 60 x strokes / (2 x cylinders).
 */
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeWavFloat } from './wav';
import { Biquad } from '../../src/audio/worklets/dsp';

export const SR = 32000;
export function decode(file: string, sr = SR): Float32Array {
  const r = spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-i', file, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(String(r.stderr)); const b = r.stdout as Buffer; return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
}
/** Firing-frequency track: { t, f, conf, db } every `hop` s. */
export function track(x: Float32Array, sr: number, fLo: number, fHi: number, hop = 0.02, win = 0.12) {
  const hp = new Biquad().set('hp', 30, 0.7, sr), lp = new Biquad().set('lp', 600, 0.7, sr), lp2 = new Biquad().set('lp', 600, 0.7, sr);
  const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = lp2.run(lp.run(hp.run(x[i])));
  const W = Math.round(win * sr), H = Math.round(hop * sr), out: { t: number; f: number; conf: number; db: number }[] = [];
  const lagLo = Math.floor(sr / fHi), lagHi = Math.ceil(sr / fLo);
  for (let s = 0; s + W + lagHi < y.length; s += H) {
    let e0 = 0; for (let i = 0; i < W; i++) e0 += y[s + i] * y[s + i];
    let raw = 0; for (let i = 0; i < W; i++) raw += x[s + i] * x[s + i];
    let best = 0, bl = lagLo; const ac: number[] = [];
    for (let L = lagLo; L <= lagHi; L++) { let c = 0, e1 = 0; for (let i = 0; i < W; i++) { c += y[s + i] * y[s + i + L]; e1 += y[s + i + L] * y[s + i + L]; } const v = c / Math.sqrt(e0 * e1 + 1e-12); ac.push(v); if (v > best) { best = v; bl = L; } }
    // Prefer the shortest lag whose peak is nearly as strong (avoids picking a multiple of the period).
    for (let L = lagLo + 1; L < bl; L++) { const v = ac[L - lagLo]; if (v > 0.9 * best && v >= ac[L - lagLo - 1] && v >= ac[L - lagLo + 1]) { bl = L; best = v; break; } }
    // Parabolic refinement.
    const k = bl - lagLo; let lag = bl; if (k > 0 && k < ac.length - 1) { const a = ac[k - 1], b = ac[k], c = ac[k + 1]; const d = a - 2 * b + c; if (d < 0) lag = bl + 0.5 * (a - c) / d; }
    out.push({ t: s / sr, f: sr / lag, conf: best, db: 10 * Math.log10(raw / W + 1e-14) });
  }
  return out;
}
/**
 * The firing frequency and rpm of each segment were read from a 16 s high-resolution spectrum (tools/audio note in
 * AUDIO_PROGRESS): the strongest low peak is the firing order and the half-orders around it fix the crank rate.
 */
export const SOURCES = [
  { cls: 'v8_big', id: 873856, file: '873856_16094772-hq.mp3', user: 'inspire153', title: '1978 Cadillac Eldorado Biarritz - Engine Start, Exhaust Idle, Revving and Shutdown', from: 17, to: 33, f0: 91.7, rpm: 1376, cyl: 8, strokes: 4, note: 'cold-start fast idle; big-block V8' },
  { cls: 'v8_small', id: 391671, file: '391671_6983302-hq.mp3', user: 'romanholtwick', title: 'Chevrolet Caprice (motor at different speeds & driving away)', from: 29, to: 41, f0: 49.9, rpm: 748, cyl: 8, strokes: 4, note: 'warm idle; small-block V8' },
  { cls: 'i6_worn', id: 466715, file: '466715_9835095-hq.mp3', user: 'dudebrobrodude', title: 'Inline Six.wav', from: 0.5, to: 2.7, f0: 71.2, rpm: 1423, cyl: 6, strokes: 4, note: 'straight-piped inline six just after start-up (the hybrid adds a muffler)' },
] as const;

const MAIN = /engine-grains\.ts$/.test(process.argv[1] ?? '');

export const rpmOf = (f: number, cyl: number, strokes: number) => f * 60 * strokes / (2 * cyl);

if (MAIN && process.argv[2] === '--build') {
  const dir = process.argv[3], OUT = 'public/audio/engines', BUILD_SR = 48000; mkdirSync(OUT, { recursive: true });
  const index: Record<string, unknown> = {};
  for (const s of SOURCES) {
    const all = decode(join(dir, s.file), BUILD_SR); const x = all.slice(Math.round(s.from * BUILD_SR), Math.round(s.to * BUILD_SR));
    const hp = new Biquad().set('hp', 25, 0.7, BUILD_SR); let e = 0; for (let i = 0; i < x.length; i++) { x[i] = hp.run(x[i]); e += x[i] * x[i]; }
    // Flatten slow level drift (a start-up flare settling, the recordist moving): divide by a 0.25 s RMS envelope,
    // within +-12 dB, so looping doesn't pump; variation faster than that (cycle to cycle) is kept.
    { const H = Math.round(0.01 * BUILD_SR), W = Math.round(0.125 * BUILD_SR), env: number[] = [];
      for (let c = 0; c < x.length; c += H) { let a = 0, n = 0; for (let i = Math.max(0, c - W); i < Math.min(x.length, c + W); i++) { a += x[i] * x[i]; n++; } env.push(Math.sqrt(a / n)); }
      const ref = Math.sqrt(e / x.length);
      for (let i = 0; i < x.length; i++) { const u = i / H, j = Math.floor(u), fr = u - j, ev = env[Math.min(env.length - 1, j)] * (1 - fr) + env[Math.min(env.length - 1, j + 1)] * fr; x[i] *= Math.min(4, Math.max(0.25, ref / (ev + 1e-9))); }
      e = 0; for (const v of x) e += v * v; }
    const k = Math.pow(10, -20 / 20) / Math.sqrt(e / x.length); const f = Math.round(0.02 * BUILD_SR);
    for (let i = 0; i < x.length; i++) x[i] *= k * Math.min(1, i / f, (x.length - 1 - i) / f);
    let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); if (pk > 0.98) for (let i = 0; i < x.length; i++) x[i] *= 0.98 / pk;
    const tmp = join(tmpdir(), `t74-eng-${s.cls}.wav`); writeWavFloat(tmp, x, x, BUILD_SR);
    const ff = (a: string[]) => { const r = spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', ...a]); if (r.status) throw new Error(String(r.stderr)); };
    ff(['-i', tmp, '-ac', '1', '-c:a', 'libopus', '-b:a', '96k', '-application', 'audio', '-map_metadata', '-1', `${OUT}/${s.cls}.webm`]);
    ff(['-i', tmp, '-ac', '1', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-map_metadata', '-1', `${OUT}/${s.cls}.m4a`]); rmSync(tmp);
    index[s.cls] = { opus: `audio/engines/${s.cls}.webm`, aac: `audio/engines/${s.cls}.m4a`, f0: s.f0, rpm: s.rpm, cyl: s.cyl, strokes: s.strokes, seconds: +(x.length / BUILD_SR).toFixed(2),
      source: { freesound: s.id, url: `https://freesound.org/people/${s.user}/sounds/${s.id}/`, author: s.user, title: s.title, licence: 'CC0 1.0', excerpt: [s.from, s.to], note: s.note } };
    console.log(`${s.cls}: ${(x.length / BUILD_SR).toFixed(1)} s from #${s.id} -> opus ${statSync(`${OUT}/${s.cls}.webm`).size} B, aac ${statSync(`${OUT}/${s.cls}.m4a`).size} B`);
  }
  writeFileSync(`${OUT}/engines.json`, JSON.stringify(index, null, 2) + '\n');
}

if (MAIN && process.argv[2] === '--inspect') {
  const [file, cyl, strokes, lo, hi] = process.argv.slice(3); const C = +cyl, S = +strokes, rLo = +(lo ?? 500), rHi = +(hi ?? 5000);
  const x = decode(file); const fr = (r: number) => r / 60 * (S === 4 ? C / 2 : C);
  const tr = track(x, SR, fr(rLo), fr(rHi));
  console.log(`${file}: ${(x.length / SR).toFixed(1)} s`);
  for (let i = 0; i < tr.length; i += 12) { const p = tr[i]; console.log(`${p.t.toFixed(2).padStart(7)} s ${p.db.toFixed(1).padStart(6)} dB  f ${p.f.toFixed(1).padStart(6)} Hz  rpm ${rpmOf(p.f, C, S).toFixed(0).padStart(5)}  conf ${p.conf.toFixed(2)}`); }
}

/** --spectrum <file> <from s> <to s> [maxHz]: peaks of a high-resolution spectrum and the best crank rates by harmonic sum
 *  over half-orders (how each source's rpm in SOURCES was read: the firing order is the strongest low peak and the
 *  half-orders around it fix the crank rate). */
if (MAIN && process.argv[2] === '--spectrum') {
  const fft = (re: Float64Array, im: Float64Array) => {
    const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), xr = re[i + k + len / 2] * c - im[i + k + len / 2] * s, xi = re[i + k + len / 2] * s + im[i + k + len / 2] * c; re[i + k + len / 2] = re[i + k] - xr; im[i + k + len / 2] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi; } }
  };
  const [file, a, b, hi] = process.argv.slice(3); const x = decode(file).subarray(Math.round(+a * SR), Math.round(+b * SR));
  const N = 1 << 19, re = new Float64Array(N), im = new Float64Array(N), n = Math.min(N, x.length);
  for (let i = 0; i < n; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)); fft(re, im);
  const df = SR / N, pw = (k: number) => re[k] * re[k] + im[k] * im[k], P = (f: number) => { const k = Math.round(f / df); let m = 0; for (let j = k - 2; j <= k + 2; j++) m = Math.max(m, pw(j)); return m; };
  const lim = +(hi ?? 250); let mx = 0; for (let k = Math.round(3 / df); k < lim / df; k++) mx = Math.max(mx, pw(k));
  const pk: string[] = []; for (let k = Math.round(3 / df); k < lim / df; k++) { let top = true; for (let j = k - 6; j <= k + 6; j++) if (j !== k && pw(j) > pw(k)) top = false; if (top && pw(k) > mx * 10 ** -2.2) pk.push(`${(k * df).toFixed(2)}:${(10 * Math.log10(pw(k) / mx)).toFixed(0)}`); }
  console.log('peaks (Hz:dB):', pk.join('  '));
  const sc: [number, number][] = []; for (let r = 6; r <= 40; r += 0.02) { let s = 0, c = 0; for (let o = 0.5; o * r < lim; o += 0.5) { s += Math.sqrt(P(o * r)); c++; } sc.push([r, s / c]); }
  sc.sort((p, q) => q[1] - p[1]); console.log('best crank rates:', sc.slice(0, 6).map(([r]) => `${r.toFixed(2)} Hz = ${(r * 60).toFixed(0)} rpm`).join(', '));
}
