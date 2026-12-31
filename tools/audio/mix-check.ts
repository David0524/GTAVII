/**
 * The street's mix at 23rd St and Fifth, one minute each at noon, rush hour, 9:50 p.m. in rain and 3 a.m. (home theatre
 * profile; the test city's stand-in traffic and walkers, not the game's sim):
 *  A. loudness: integrated (-23 LUFS is the session target; the quiet hours should sit lower), loudest 3 s, true peak;
 *  B. speech: three scene lines. Each octave band 250 Hz-4 kHz: speech over everything else while it speaks, weighted the
 *     way the Speech Intelligibility Index weights them. Pass: index >= 0.6 (0.45 is the usual line for fair conditions);
 *  C. loops: the mix against itself, 1-30 s later (waveform correlation, 200 Hz-4 kHz, 10 s windows), without the street's electrical hum
 *     (a steady 60 Hz tone always matches itself). Pass: <= 0.15;
 *  D. every sound that played, with how close and how loud, for the "nothing without a visible cause" review.
 *   npx tsx tools/audio/mix-check.ts            (PART=AB for some; SCENES=mix_noon,mix_rain)
 *   BEDS='^bed.roar$,^bed.wind$' SCENES=mix_3am ... : C for single sounds, to find what repeats
 * Writes shots/audio/mix_23rd.ogg (12 s of each).
 */
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { rmSync } from 'node:fs'; import ffmpegPath from 'ffmpeg-static';
import { measure, truePeak } from './loudness'; import { writeWavFloat } from './wav'; import { Biquad } from '../../src/audio/worklets/dsp';
let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); }, PORT = 5243, want = (x: string) => !process.env.PART || process.env.PART.includes(x);
const SCENES = (process.env.SCENES ?? 'mix_noon,mix_rush,mix_rain,mix_3am').split(',');
const LINES = [['char.carl_mayhew', 'Look at you. Same corner. You stood there so long the dogs knew you by name.', 'warm'], ['char.teddy_arce', "I kept quiet and lost a badge. You talked and kept yours. So. It's a job.", 'dry'], ['char.delphine_moore', "Rule one: I don't hold money I can't count. Rule two: I count everything.", 'brisk']];
const EV = LINES.map((l, i) => ({ t: 14 + i * 14, play: `line:${l.join('|')}` }));
const server = await createServer({ server: { port: PORT, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
const br = await chromium.launch(), page = await br.newPage(); await page.goto(`http://127.0.0.1:${PORT}/?audio=offline`); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
const render = async (id: string, only: string, seconds = 60) => {
  const r = await page.evaluate(([i, on, s, ev, wet]) => (window as any).__T74AUDIO.render(i, { seconds: s, still: true, profile: 'homeTheatre', quality: 'high', content: true, only: on, events: ev, audit: true, ...(wet ? { shared: [[0, 0.7, 1]] } : {}) }), [id, only, seconds, EV, id === 'mix_rain'] as const);
  const b = Buffer.from(r.pcm, 'base64'), f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4), n = f.length / 2, L = new Float32Array(n), R = new Float32Array(n), M = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[2 * i]; R[i] = f[2 * i + 1]; M[i] = (L[i] + R[i]) / 2; } return { L, R, M, sr: r.sr as number, r };
};
const cut = (x: Float32Array, sr: number, a: number, b: number) => x.slice(Math.round(a * sr), Math.round(b * sr)), db = (e: number) => 10 * Math.log10(e + 1e-14);
const band = (x: Float32Array, sr: number, fc: number) => { const q = new Biquad().set('bp', fc, 1.41, sr), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = q.run(x[i]); return y; };
/** Octave-band weights of the Speech Intelligibility Index (ANSI S3.5, octave procedure), 250 Hz-4 kHz, scaled to 1. */
const SII: [number, number][] = [[250, 0.0617], [500, 0.1671], [1000, 0.2373], [2000, 0.2648], [4000, 0.2142]];
function sii(sp: Float32Array, rest: Float32Array, sr: number) {
  const w = Math.round(0.05 * sr), e = (x: Float32Array, i: number) => { let s = 0; for (let k = i; k < i + w; k++) s += x[k] * x[k]; return s / w; };
  const fr: number[] = []; for (let i = 0; i + w <= sp.length; i += w) fr.push(db(e(sp, i))); const top = Math.max(...fr); let idx = 0, tot = 0; const per: number[] = [];
  for (const [fc, wt] of SII) { const a = band(sp, sr, fc), b = band(rest, sr, fc); let s = 0, n = 0, c = 0; fr.forEach((v, k) => { if (v < top - 25) return; s += e(a, k * w); n += e(b, k * w); c++; }); const snr = db(s / c) - db(n / c); per.push(snr); idx += wt * Math.max(0, Math.min(1, (snr + 15) / 30)); tot += wt; }
  return { idx: idx / tot, per };
}
/** The largest correlation of any 10 s window with the signal 1-30 s later (speech left out by the caller). */
function selfSimilar(M: Float32Array, sr: number) {
  const D = 6, s2 = sr / D, hp = new Biquad().set('hp', 200, 0.7, sr), lp = new Biquad().set('lp', 3000, 0.7, sr), x = new Float32Array(Math.floor(M.length / D)); for (let i = 0; i < M.length; i++) { const v = lp.run(hp.run(M[i])); if (i % D === 0 && i / D < x.length) x[i / D] = v; }
  const N = 1 << 19, W = Math.round(10 * s2); let best = 0, lag = 0;
  const fft = (re: Float64Array, im: Float64Array, inv: boolean) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let len = 2; len <= n; len <<= 1) { const a = (inv ? 2 : -2) * Math.PI / len, c0 = Math.cos(a), s0 = Math.sin(a); for (let i = 0; i < n; i += len) { let c = 1, s = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, r = re[q] * c - im[q] * s, m = re[q] * s + im[q] * c; re[q] = re[p] - r; im[q] = im[p] - m; re[p] += r; im[p] += m; const t = c * c0 - s * s0; s = c * s0 + s * c0; c = t; } } } };
  const re = new Float64Array(N), im = new Float64Array(N); re.set(x); fft(re, im, false); const cum = new Float64Array(x.length + 1); for (let i = 0; i < x.length; i++) cum[i + 1] = cum[i] + x[i] * x[i];
  for (let a = 0; a + W < x.length - s2; a += W / 2) { const r2 = new Float64Array(N), i2 = new Float64Array(N); r2.set(x.subarray(a, a + W)); fft(r2, i2, false); for (let k = 0; k < N; k++) { const p = re[k] * r2[k] + im[k] * i2[k], q = im[k] * r2[k] - re[k] * i2[k]; r2[k] = p; i2[k] = q; } fft(r2, i2, true);
    const e0 = Math.sqrt(cum[a + W] - cum[a]); for (let l = Math.round(s2); l < 30 * s2 && a + l + W < x.length; l++) { const c = Math.abs(r2[a + l]) / N / (e0 * Math.sqrt(cum[a + l + W] - cum[a + l]) + 1e-12); if (c > best && cum[a + l + W] - cum[a + l] > 1e-3 * (cum[a + W] - cum[a]) && e0 > 1e-4) { best = c; lag = l / s2; } } }
  return { best, lag };
}
if (process.env.BEDS) { for (const b of process.env.BEDS.split(',')) { const m = (await render(SCENES[0], b)).M, s = selfSimilar(m, 48000); console.log(`  ${b.padEnd(24)} ${s.best.toFixed(3)} at ${s.lag.toFixed(2)} s`); } process.exit(0); }
const clipL: number[] = [], clipR: number[] = []; let sr = 48000;
for (const id of SCENES) {
  const all = await render(id, '.*'); sr = all.sr; console.log(`${id}`);
  for (let i = Math.round(10 * sr); i < 22 * sr; i++) { const k = Math.min(1, (i - 10 * sr) / (0.3 * sr), (22 * sr - i) / (0.3 * sr)); clipL.push(all.L[i] * k); clipR.push(all.R[i] * k); }
  const bed = want('B') || want('C') || want('A') ? await render(id, '^(?!dlg\\.)') : all;
  if (want('A')) { const m = measure(all.L, all.R, sr), q = measure(bed.L, bed.R, sr), tp = 20 * Math.log10(Math.max(truePeak(all.L), truePeak(all.R))); let st = -99; for (let a = 0; a + 3 <= 60; a++) st = Math.max(st, measure(cut(all.L, sr, a, a + 3), cut(all.R, sr, a, a + 3), sr).integrated); console.log(`  A. ${m.integrated.toFixed(1)} LUFS with the lines, ${q.integrated.toFixed(1)} without; loudest 3 s ${st.toFixed(1)}; true peak ${tp.toFixed(1)} dBTP`); if (tp > -1) fail(`${id}: true peak`); if (m.integrated > -20) fail(`${id}: louder than -20 LUFS`); }
  if (want('B')) { const sp = await render(id, '^dlg\\.'); const o = LINES.map((_, i) => sii(cut(sp.M, sr, 14 + i * 14, 20 + i * 14), cut(bed.M, sr, 14 + i * 14, 20 + i * 14), sr)); console.log(`  B. speech index ${o.map((v) => v.idx.toFixed(2)).join(', ')}; speech over the street at 250, 500, 1k, 2k, 4k: ${SII.map((_, k) => (o.reduce((s, v) => s + v.per[k], 0) / 3).toFixed(0)).join(', ')} dB`); if (Math.min(...o.map((v) => v.idx)) < 0.6) fail(`${id}: speech index under 0.6`); }
  if (want('C')) { const s = selfSimilar((await render(id, '^(?!dlg\\.|bed\\.hum)')).M, sr); console.log(`  C. most the street repeats itself: ${s.best.toFixed(3)} at ${s.lag.toFixed(2)} s`); if (s.best > 0.15) fail(`${id}: something repeats every ${s.lag.toFixed(2)} s`); }
  if (want('D')) { const a = Object.entries(all.r.audit as Record<string, { gain: number; near: number; s: number; at: number[] | null }>).sort((p, q) => q[1].gain - p[1].gain); console.log(`  D. ${a.map(([n, v]) => `${n}${v.near < 1e8 ? ` ${v.near.toFixed(0)}m` : ''} ${(20 * Math.log10(v.gain)).toFixed(0)}dB x${all.r.plays[n] ?? 0} ${v.s.toFixed(0)}s`).join(' | ')}`); }
}
if (clipL.length && !process.env.PART) { const w = join(tmpdir(), 'mix.wav'); writeWavFloat(w, Float32Array.from(clipL), Float32Array.from(clipR), sr); spawnSync(ffmpegPath as unknown as string, ['-loglevel', 'error', '-y', '-i', w, '-c:a', 'libopus', '-b:a', '112k', 'shots/audio/mix_23rd.ogg']); rmSync(w); console.log('wrote shots/audio/mix_23rd.ogg'); }
await br.close(); await server.close(); console.log(fails ? `mix check FAILED (${fails})` : 'mix check passed'); process.exit(fails ? 1 : 0);
