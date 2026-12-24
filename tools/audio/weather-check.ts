/**
 * Weather and time of day, measured (like the vehicle and footstep checks), through AudioSystem in headless Chromium:
 *  A. Rain by surface: puddles, pavement, fire-escape iron, awning canvas, park leaves, and a car roof from the cabin,
 *     each alone at the same intensity: every pair >= 2 dB apart (octave profile + level).
 *  B. Rain intensity: drizzle 0.2, steady 0.5, downpour 1.0: louder (>= 3 dB a step) and denser (more drops a second).
 *  C. Downspouts and storm drains: silent before the rain, filling over ~15 s, running on for a minute after it stops.
 *  D. Puddle splashes: footsteps on a wet street splash, a dry one never; tyres throw splashes only when wet.
 *  E. Thunder: lightning-to-thunder delay = distance / 343 m/s, canyon echoes after the crack, far thunder darker.
 *  F. Wind: gusts deeper between towers than in the open; the corner whistle only in strong gusts.
 *  G. Open hydrant: present on a summer afternoon, absent in winter and at night; level falls with distance.
 *  H. Dawn chorus in the park peaking 5-7 a.m.; trains and sirens carry at night (in their own bands); a whole day in 96 s:
 *     no bed switches (<= 1 dB per game minute).
 *  J. Steam vents (heard to about 8 m), wet footsteps, the hush of heavy rain, the drain's gurgle afterwards, umbrellas.
 *  I. The game's one weather state: street rain and car roof follow `rain`, tyres and drips follow `wet`, awning cover.
 *  K. The storm and the wind one sees: each drawn strike heard distance / 343 s later, from its side; a cloud flash
 *     without the crack; one crack per stroke; nothing made up besides; the wind bed moves with the gusts.
 *   npx tsx tools/audio/weather-check.ts            (PART=AB for some)
 * Writes shots/audio/weather.ogg to listen to.
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { Biquad } from '../../src/audio/worklets/dsp';
import { writeWav16 } from './wav';
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rmSync } from 'node:fs';

/** PART=AC runs only those parts. */
const want = (x: string) => !process.env.PART || process.env.PART.toUpperCase().includes(x);
/** Onset times (s): 5 ms RMS frames rising above `floor` dB and 12 dB over the previous 30 ms, at least `gap` s apart. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function onsets(M: Float32Array, sr: number, gap: number, floor = -60) {
  const w = Math.round(sr * 0.005), n = Math.floor(M.length / w), e: number[] = [];
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * w; j < (i + 1) * w; j++) s += M[j] * M[j]; e.push(10 * Math.log10(s / w + 1e-14)); }
  const out: number[] = []; for (let i = 6; i < n; i++) { const prev = Math.max(...e.slice(i - 6, i)); if (e[i] > floor && e[i] > prev + 12 && (!out.length || i * w / sr - out[out.length - 1] >= gap)) out.push(i * w / sr); }
  return out;
}
/** Drop transients: 1 ms frames standing >= 6 dB over the median of the surrounding 40 ms, at least 2 ms apart. */
function transients(x: Float32Array, sr: number) {
  const w = Math.round(sr * 0.001), n = Math.floor(x.length / w), e = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * w; j < (i + 1) * w; j++) s += x[j] * x[j]; e[i] = 10 * Math.log10(s / w + 1e-14); }
  let c = 0, last = -9; for (let i = 20; i < n - 20; i++) { if (e[i] < e[i - 1] || e[i] < e[i + 1] || i - last < 2) continue; const win = Array.from(e.subarray(i - 20, i + 20)).sort((a, b) => a - b); if (e[i] > win[20] + 6 && e[i] > -80) { c++; last = i; } }
  return c;
}
let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const clips: { L: Float32Array; R: Float32Array; sr: number }[] = [];
const keep = (f: Float32Array, sr: number) => { const n = f.length / 2, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; } clips.push({ L, R, sr }); };
async function render(o: Record<string, unknown>, seconds: number, only: string, events: unknown[] = [], listen = false) {
  const res = await page.evaluate(([oo, s, on, ev]) => (window as any).__T74AUDIO.render((oo as any).scene ?? 'side_3am', { seconds: s, still: true, only: on, events: ev, ...oo }), [o, seconds, only, events] as const);
  const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2, M = new Float32Array(n); for (let i = 0; i < n; i++) M[i] = (f[i * 2] + f[i * 2 + 1]) / 2;
  if (listen) keep(f, res.sr);
  return { M, sr: res.sr as number, res };
}
const seg = (M: Float32Array, sr: number, a: number, b: number) => M.subarray(Math.floor(a * sr), Math.min(M.length, Math.floor(b * sr)));
const rms = (x: Float32Array) => { let s = 0; for (const v of x) s += v * v; return 10 * Math.log10(s / x.length + 1e-14); };
const BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000];
/** In-place radix-2 FFT. */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), xr = re[i + k + len / 2] * c - im[i + k + len / 2] * s, xi = re[i + k + len / 2] * s + im[i + k + len / 2] * c; re[i + k + len / 2] = re[i + k] - xr; im[i + k + len / 2] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi; } }
}
/** Share of energy above `split` Hz (dB), from a Hann-windowed Welch power spectrum: no filter-skirt leakage from the strong firing harmonics. */
function welch(x: Float32Array, sr: number, lo: number, hi: number) {
  const N = 8192, w = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); let e = 0;
  for (let o = 0; o + N <= x.length; o += N / 2) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[o + i] * w[i]; fft(re, im); for (let k = 1; k < N / 2; k++) { const f = k * sr / N; if (f >= lo && f < hi) e += re[k] * re[k] + im[k] * im[k]; } }
  return 10 * Math.log10(e + 1e-20);
}
function prof(x: Float32Array, sr: number) { const b = BANDS.map((fc) => { const q = new Biquad().set('bp', fc, 1.41, sr); let e = 0; for (const v of x) { const y = q.run(v); e += y * y; } return 10 * Math.log10(e + 1e-14); }); const mx = Math.max(...b); let num = 0, den = 0; BANDS.forEach((fc, k) => { const e = Math.pow(10, b[k] / 10); num += fc * e; den += e; }); return { p: b.map((v) => v - mx), c: num / den }; }
function distinct(rows: { name: string; lvl: number; p: number[] }[], label: string) {
  const pairs: { d: number; s: string }[] = [];
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) pairs.push({ d: Math.sqrt(rows[i].p.reduce((s, v, k) => s + (v - rows[j].p[k]) ** 2, 0) / BANDS.length) + 0.5 * Math.abs(rows[i].lvl - rows[j].lvl), s: `${rows[i].name} vs ${rows[j].name}` });
  pairs.sort((a, b) => a.d - b.d); const worst = pairs[0];
  if (pairs.length > 6) console.log(`  next closest: ${pairs.slice(1, 5).map((p) => `${p.s} ${p.d.toFixed(1)}`).join(', ')}`);
  console.log(`  closest ${label}: ${worst.s}, ${worst.d.toFixed(1)} dB (pass >= 2)`); if (worst.d < 2) fail(`${label}: ${worst.s} too similar`);
}

async function main() {
  const server = await createServer({ server: { port: +(process.env.PORT ?? 5209), host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5209}/?audio=offline`);
  await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  if (want('A')) {
    console.log('A. rain by surface, each alone at intensity 0.7');
    const rows: { name: string; lvl: number; p: number[]; c: number }[] = [];
    for (const s of ['puddle', 'pavement', 'metal', 'canvas', 'leaves']) { const r = await render({ rain: [[0, 0.7]], rainSolo: s }, 6, '^bed\\.rain$', [], true); const x = seg(r.M, r.sr, 2, 5.8); const q = prof(x, r.sr); rows.push({ name: s, lvl: rms(x), p: q.p, c: q.c }); }
    { const r = await render({ rain: [[0, 0.7]], drive: { profile: 'v8_small', cabin: true, keys: [[0, 700, 0.15, 0], [9, 700, 0.15, 0]] } }, 6, '^cabin\\.rain$', [], true); const x = seg(r.M, r.sr, 2, 5.8); const q = prof(x, r.sr); rows.push({ name: 'car roof', lvl: rms(x), p: q.p, c: q.c }); }
    for (const r of rows) console.log(`  ${r.name.padEnd(9)} ${r.lvl.toFixed(1).padStart(6)} dB  centroid ${r.c.toFixed(0).padStart(5)} Hz  ${r.p.map((v) => v.toFixed(0).padStart(4)).join('')}`);
    distinct(rows, 'rain surfaces');
  }
  if (want('B')) {
    console.log('B. rain intensity (the street mix of surfaces, rain bed alone)');
    let prev: { l: number; n: number } | null = null; const tr: number[] = [];
    for (const k of [0.2, 0.5, 1]) { // uncompressed mix below: mobile's 2:1 bus compressor would squeeze the steps
      const r = await render({ rain: [[0, k]], profile: 'homeTheatre' }, 6, '^bed\\.rain$'); const x = seg(r.M, r.sr, 2, 5.8); const l = rms(x), n = transients(x, r.sr) / 3.8;
      console.log(`  rain ${k}: ${l.toFixed(1)} dB, ${n.toFixed(0)} separately audible drops a second`);
      if (prev && l < prev.l + 3) fail(`rain ${k}: not >= 3 dB louder than the lighter rain`); prev = { l, n }; tr.push(n);
    }
    // Heavier rain: the drops merge into a roar, so fewer stand out on their own (drizzle patters, a downpour hisses).
    if (!(tr[0] > tr[2])) fail('drizzle should have more separately audible drops than a downpour');
  }
  if (want('C')) {
    console.log('C. downspouts and storm drains: rain from 5 s to 45 s, then dry (one walk-up block, W 29th St)');
    const r = await render({ rain: [[0, 0], [5, 0], [5.5, 0.8], [45, 0.8], [45.5, 0]] }, 120, '^em\\.(downspout|drain)$', [], true);
    const at = (t: number) => rms(seg(r.M, r.sr, t - 1, t + 1));
    const pts = [3, 10, 25, 44, 60, 90, 118].map((t) => [t, at(t)] as const);
    console.log(`  level over time: ${pts.map(([t, l]) => `${t} s ${l.toFixed(1)}`).join(', ')} dB; downspout/drain voices ${JSON.stringify(r.res.stats.ambience.events?.downspout ?? '')}`);
    const [b0, f10, f25, f44, a60, , a118] = pts.map((p) => p[1]);
    if (b0 > -90) fail('water running before the rain'); if (!(f25 > f10 && f44 >= f25 - 1)) fail('flow should build over the first ~20 s');
    if (a60 < f44 - 10 || a60 < -70) fail('downspouts should still run 15 s after the rain'); if (!(a118 < a60)) fail('flow should fall away after the rain');
  }
  if (want('D')) {
    console.log('D. puddle splashes');
    const steps = Array.from({ length: 16 }, (_, i) => ({ t: 1 + i * 0.5, play: 'step:concrete', offset: [1, 0], params: { intensity: 0.8 } }));
    const wet = await render({ rain: [[0, 0.8]] }, 9.5, '^(step|splash)\\.', steps, true), dry = await render({ rain: [[0, 0]] }, 9.5, '^(step|splash)\\.', steps);
    const sw = wet.res.stats.footsteps.splashes, sd = dry.res.stats.footsteps.splashes;
    const hi = (r: { M: Float32Array; sr: number }) => welch(seg(r.M, r.sr, 1, 9), r.sr, 2000, 8000);
    console.log(`  16 steps: wet street ${sw} splashes, dry ${sd}; energy 2-8 kHz wet vs dry ${(hi(wet) - hi(dry)).toFixed(1)} dB`);
    if (sw < 3 || sd > 0) fail('splashes: some on a wet street, none on a dry one');
    const tw = await render({ rain: [[0, 0.8]], drive: { profile: 'v8_small', keys: [[0, 1500, 0.4, 12], [20, 1500, 0.4, 12]] } }, 20, '^splash\\.tyre$', [], true), td = await render({ rain: [[0, 0]], drive: { profile: 'v8_small', keys: [[0, 1500, 0.4, 12], [20, 1500, 0.4, 12]] } }, 20, '^splash\\.tyre$');
    console.log(`  a car at 12 m/s for 20 s: ${tw.res.stats.vehicles.tyreSplashes} tyre splashes wet, ${td.res.stats.vehicles.tyreSplashes} dry`);
    if (tw.res.stats.vehicles.tyreSplashes < 1 || td.res.stats.vehicles.tyreSplashes > 0) fail('tyre splashes: wet only');
  }
  if (want('E')) {
    console.log('E. thunder: a strike 1,029 m away at 1 s (3.0 s to the thunder), on W 29th St and in Bryant Park');
    const strike = (scene: string, d: number) => render({ scene, rain: [[0, 0.3]], profile: 'homeTheatre' }, d > 2000 ? 20 : 9, '^thunder\\.', [{ t: 1, play: 'thunder', params: { distance: d } }], scene === 'side_3am' && d < 1500);
    const env = (M: Float32Array, sr: number) => { const w = Math.round(sr * 0.005), n = Math.floor(M.length / w), e: number[] = []; for (let i = 0; i < n; i++) { let s = 0; for (let j = i * w; j < (i + 1) * w; j++) s += M[j] * M[j]; e.push(10 * Math.log10(s / w + 1e-14)); } return e; };
    const onset = (M: Float32Array, sr: number) => { const e = env(M, sr); const i = e.findIndex((v) => v > -90); return i * 0.005; }; // arrival: the first sound out of silence (everything else is muted)
    const ac = (M: Float32Array, sr: number, t0: number, lag: number) => { const a = Math.round(t0 * sr), L = Math.round(lag * sr), n = Math.round(1.2 * sr); let xy = 0, xx = 0, yy = 0; for (let i = a; i < a + n; i++) { const x = M[i], y = M[i + L]; xy += x * y; xx += x * x; yy += y * y; } return xy / Math.sqrt(xx * yy + 1e-20); };
    const c = await strike('side_3am', 1029), o = await strike('bryant_noon', 1029), far = await strike('side_3am', 4500);
    const th = c.res.thunder, t0 = th.at, got = onset(c.M, c.sr) - t0;
    console.log(`  lightning at ${t0.toFixed(3)} s; thunder onset after ${got.toFixed(3)} s (expected ${th.delay.toFixed(3)} s = 1,029 m / 343 m/s); canyon echo delays ${th.echoes.map((x: number) => (x * 1000).toFixed(0) + ' ms').join(', ')}`);
    if (Math.abs(got - th.delay) > 0.03) fail('thunder delay off distance / 343 by more than 30 ms');
    if (th.echoes.length) { const lag = th.echoes[0], on = t0 + th.delay; const kc = ac(c.M, c.sr, on, lag), ko = ac(o.M, o.sr, onset(o.M, o.sr), lag);
      console.log(`  self-similarity at the facade lag (${(lag * 1000).toFixed(0)} ms) over the first 1.2 s: canyon ${kc.toFixed(2)}, open park ${ko.toFixed(2)}; park echoes ${o.res.thunder.echoes.length}`);
      if (!(kc > ko + 0.05) || o.res.thunder.echoes.length) fail('the canyon should add facade echoes (and the park none)'); }
    else fail('no canyon echoes on W 29th St');
    // Loudest 0.4 s (the crack or the peak of the roll) and the share of energy above 1 kHz (the roll itself sits under 200 Hz).
    const peak4 = (M: Float32Array, sr: number, a: number, b: number) => { let m = -200; for (let t = a; t + 0.4 <= b; t += 0.1) m = Math.max(m, rms(seg(M, sr, t, t + 0.4))); return m; };
    const hi1k = (x: Float32Array, sr: number) => welch(x, sr, 1000, sr / 2) - welch(x, sr, 20, sr / 2);
    const nA = t0 + th.delay, fA = far.res.thunder.at + far.res.thunder.delay, fE = far.M.length / far.sr;
    const ln = peak4(c.M, c.sr, nA, nA + 5), lf = peak4(far.M, far.sr, fA, fE), cn = hi1k(seg(c.M, c.sr, nA, nA + 5), c.sr), cf = hi1k(seg(far.M, far.sr, fA, fE), far.sr);
    console.log(`  strikes in the renders: near ${c.res.stats.ambience.events.thunder}, far ${far.res.stats.ambience.events.thunder}`);
    console.log(`  near (1 km): loudest 0.4 s ${ln.toFixed(1)} dB, energy above 1 kHz ${cn.toFixed(1)} dB of the total; far (4.5 km): ${lf.toFixed(1)} dB, ${cf.toFixed(1)} dB`);
    if (!(cf < cn && lf < ln)) fail('far thunder should be darker and quieter');
  }
  if (want('F')) {
    console.log('F. wind gusts: Garment District canyon (h/w 3.3) vs Bryant Park (0.25), wind bed alone, 40 s');
    const gust = async (scene: string) => { const r = await render({ scene }, 40, '^bed\\.wind$', [], scene === 'garment_10am'); const v: number[] = []; for (let t = 2; t + 0.25 <= 40; t += 0.25) v.push(rms(seg(r.M, r.sr, t, t + 0.25))); const m = v.reduce((a, b) => a + b, 0) / v.length; return { sd: Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length), range: Math.max(...v) - Math.min(...v), whistles: r.res.stats.ambience.events.whistle ?? 0, hw: r.res.canyon.height / r.res.canyon.width }; };
    const a = await gust('garment_10am'), p = await gust('bryant_noon');
    console.log(`  gust depth (std dev of 0.25 s level): canyon ${a.sd.toFixed(1)} dB (range ${a.range.toFixed(0)}), park ${p.sd.toFixed(1)} dB (range ${p.range.toFixed(0)}); corner whistles: canyon ${a.whistles}, park ${p.whistles}`);
    if (!(a.sd > p.sd + 1)) fail('gusts should be deeper between towers'); if (p.whistles > 0) fail('no corner whistle in the open park');
  }
  if (want('G')) {
    console.log('G. open fire hydrant');
    const lv: number[] = [];
    for (const d of [10, 40]) { const r = await render({ scene: 'side_2pm' }, 6, '^em\\.hydrant$', [{ t: 0.5, play: 'hydrant:on', offset: [d, 0] }], d === 10); lv.push(rms(seg(r.M, r.sr, 2, 5.8))); }
    const shut = await render({ scene: 'side_2pm' }, 8, '^em\\.hydrant$', [{ t: 0.5, play: 'hydrant:on', offset: [10, 0] }, { t: 3, play: 'hydrant:off', offset: [10, 0] }]);
    const after = rms(seg(shut.M, shut.sr, 5.5, 7.8));
    console.log(`  opened by the game: ${lv[0].toFixed(1)} dB at 10 m, ${lv[1].toFixed(1)} dB at 40 m; shut at 3 s: ${after.toFixed(1)} dB after`);
    if (lv[0] - lv[1] < 6) fail('hydrant should fall >= 6 dB from 10 to 40 m'); if (after > -90) fail('a shut hydrant keeps running');
    const n = async (scene: string, minutes?: number, date?: string) => (await render({ scene, ...(minutes !== undefined ? { clockAt: minutes } : {}), ...(date ? { date } : {}) }, 0.6, '^$')).res.hydrantsOpen as number;
    const summer = await n('side_2pm'), night = await n('side_3am'), winter = await n('side_2pm', undefined, '1974-12-10'), rain = (await render({ scene: 'side_2pm', rain: [[0, 0.5]] }, 0.6, '^$')).res.hydrantsOpen;
    console.log(`  hydrants the summer schedule opens across the map: a June afternoon ${summer}, 3 a.m. ${night}, a December afternoon ${winter}, a rainy June afternoon ${rain}`);
    if (!(summer > 0 && night === 0 && winter === 0 && rain === 0)) fail('hydrant schedule');
  }
  if (want('I')) {
    console.log("I. the game's one weather state (followWeather), home theatre profile, each sound alone");
    const HT = { profile: 'homeTheatre' }, RAINS = '^(bed\\.(rain|rrain\\.|cloth))', S = (r: { M: Float32Array; sr: number }, a: number, b: number) => rms(seg(r.M, r.sr, a, b));
    // I1 rain on the street against `rain` at a fixed wet: louder with it, silent at 0 on a drying street (wet below the drips), nothing left after it stops.
    const lv: number[] = []; for (const q of [0, 0.2, 0.7, 1]) lv.push(S(await render({ ...HT, shared: [[0, q, 0.5]] }, 8, RAINS), 3, 7.8));
    console.log(`  street rain: 0 ${lv[0].toFixed(1)}, 0.2 ${lv[1].toFixed(1)}, 0.7 ${lv[2].toFixed(1)}, 1 ${lv[3].toFixed(1)} dB`);
    if (lv[0] > -90) fail('rain heard at rain 0'); if (!(lv[2] > lv[1] + 3 && lv[3] > lv[2] + 1)) fail('street rain does not grow with rain');
    const st = await render({ ...HT, shared: [[0, 0.7, 0.5], [6, 0.7, 0.5], [6.5, 0, 0.5], [99, 0, 0.5]] }, 40, RAINS); const after = [8, 10, 15, 30, 38].map((t) => S(st, t, t + 1.5));
    console.log(`  rain stops at 6.5 s: before ${S(st, 3, 6).toFixed(1)}; then at 8, 10, 15, 30, 38 s ${after.map((v) => v.toFixed(1)).join(', ')} dB`);
    if (after[4] > -90) fail('rain still sounding 30 s after it stopped on a street too dry to drip');
    // I2 under an awning: the canvas over the head, the open street a little lower; solid cover only lower.
    const c = await render({ ...HT, shared: [[0, 0.7, 1]], cover: [[0, 0], [6, 1], [13, 0]] }, 20, '^bed\\.awning$'), o = await render({ ...HT, shared: [[0, 0.7, 1]], cover: [[0, 0], [6, 1], [13, 0]] }, 20, RAINS), all = await render({ ...HT, shared: [[0, 0.7, 1]], cover: [[0, 0], [6, 1], [13, 0]] }, 20, '^bed\\.(rain|rrain\\.|cloth|awning)', [], true);
    const A = [S(c, 3, 5.8), S(c, 8, 12.8), S(c, 16, 19.8)], O = [S(o, 3, 5.8), S(o, 8, 12.8), S(o, 16, 19.8)], T = [S(all, 3, 5.8), S(all, 8, 12.8)];
    console.log(`  awning overhead: out ${A[0].toFixed(1)}, under ${A[1].toFixed(1)}, out again ${A[2].toFixed(1)} dB; open-street rain ${O.map((v) => v.toFixed(1)).join(', ')} dB; both together ${T.map((v) => v.toFixed(1)).join(' -> ')} dB`);
    if (A[0] > -90 || A[2] > -90) fail('awning heard from the open'); if (!(A[1] - O[1] >= -8 && A[1] - O[1] <= 2)) fail(`awning ${(A[1] - O[1]).toFixed(1)} dB re the street rain (want -8..+2)`);
    if (!(O[0] - O[1] >= 1.5 && O[0] - O[1] <= 6)) fail('open-street rain should drop a little (1.5-6 dB) under cover');
    const sy = await render({ ...HT, recordings: false, shared: [[0, 0.7, 1]], cover: [[0, 0], [8, 1]] }, 16, '^bed\\.rain$'); const pa = prof(seg(sy.M, sy.sr, 4, 7.8), sy.sr), pb = prof(seg(sy.M, sy.sr, 10, 15.8), sy.sr);
    console.log(`  synthesis only: centroid ${pa.c.toFixed(0)} -> ${pb.c.toFixed(0)} Hz under the canvas`); if (pb.c > pa.c * 0.9) fail('without recordings the awning is not heard');
    const dry = await render({ ...HT, shared: [[0, 0, 1]], cover: [[0, 1]] }, 6, '^bed\\.awning$'); if (S(dry, 2, 5.8) > -90) fail('awning drums with no rain');
    // I3 car roof, from the driver's seat.
    const drive = (sp: number) => ({ profile: 'v8_small', cabin: true, keys: [[0, 700, 0.15, sp], [60, 700, 0.15, sp]] }), roof: number[] = [];
    for (const q of [0, 0.2, 0.7]) roof.push(S(await render({ ...HT, shared: [[0, q, 1]], drive: drive(0) }, 8, '^cabin\\.r*rain$'), 3, 7.8));
    console.log(`  car roof: 0 ${roof[0].toFixed(1)}, 0.2 ${roof[1].toFixed(1)}, 0.7 ${roof[2].toFixed(1)} dB`); if (roof[0] > -90 || !(roof[2] > roof[1] + 3)) fail('car roof does not follow rain');
    // I4 tyres follow wet, not rain: the player's car at 12 m/s, energy at 3-6 kHz.
    const tyre: Record<string, number> = {}; for (const [n, q, w] of [['dry', 0, 0], ['rain over, wet 0.9', 0, 0.9], ['raining, wet 0.9', 0.7, 0.9], ['drying, wet 0.4', 0, 0.4]] as const) { const r = await render({ ...HT, shared: [[0, q, w]], drive: { ...drive(12), cabin: false, keys: [[0, 1800, 0.3, 12], [60, 1800, 0.3, 12]] } }, 7, '^(veh\\.|vehicle|engine|attached|test\\.car)'); tyre[n] = welch(seg(r.M, r.sr, 3, 6.8), r.sr, 3000, 6000); }
    console.log(`  tyres, 3-6 kHz: ${Object.entries(tyre).map(([n, v]) => `${n} ${v.toFixed(1)}`).join('; ')} dB`);
    const [d0, w9, r9, w4] = Object.values(tyre); if (!(w9 > d0 + 3)) fail('no wet hiss after the rain'); if (Math.abs(w9 - r9) > 1) fail('tyre hiss changes with rain at the same wet'); if (!(w4 < w9 - 1 && w4 > d0)) fail('hiss does not fade as the street dries');
    // I5 drips with wet after the rain.
    const dr: number[] = []; for (const w of [1, 0.85, 0.7]) dr.push(S(await render({ ...HT, shared: [[0, 0, w]] }, 14, '^bed\\.rain$'), 7, 13.8)); console.log(`  drips after the rain: wet 1 ${dr[0].toFixed(1)}, 0.85 ${dr[1].toFixed(1)}, 0.7 ${dr[2].toFixed(1)} dB`);
    if (!(dr[0] > dr[1] && dr[1] > -90 && dr[2] < -90)) fail('drips do not follow wet');
  }
  if (want('J')) {
    console.log('J. steam vents; people and streets in the wet (home theatre profile)');
    const HT = { profile: 'homeTheatre' }, L = (r: { M: Float32Array; sr: number }, a: number, b: number) => rms(seg(r.M, r.sr, a, b)), W = (w: number, q = 0) => ({ shared: [[0, q, w]] });
    // J1 a vent at 2..18 m against the whole street without it, in the hiss's own band (2-5 kHz) and the rumble's (60-200 Hz).
    const at = async (o: Record<string, unknown>, only: string) => { const r = await render({ ...HT, ...o }, 9, only); const x = seg(r.M, r.sr, 3, 8.8); return [rms(x), welch(x, r.sr, 2000, 5000), welch(x, r.sr, 60, 200)]; };
    const street = await at({ ...W(0.2), steam: [] }, '.*'), ST = '^em\\.steam$';
    const lev: Record<string, number[][]> = {}; for (const kind of ['manhole', 'stack']) { lev[kind] = []; for (const d of [2, 4, 8, 12, 18]) lev[kind].push(await at({ ...W(0.2), steam: [{ kind, along: d, strength: kind === 'stack' ? 1 : 0.75 }] }, ST)); 
      console.log(`  ${kind.padEnd(7)} at 2, 4, 8, 12, 18 m: ${lev[kind].map((v) => v[0].toFixed(1)).join(', ')} dB; over the 3 a.m. street in the hiss band ${lev[kind].map((v) => (v[1] - street[1]).toFixed(1)).join(', ')}, in the rumble band ${lev[kind].map((v) => (v[2] - street[2]).toFixed(1)).join(', ')} dB`); }
    for (const kind of ['manhole', 'stack']) { const s0 = lev[kind].map((v) => Math.max(v[1] - street[1], v[2] - street[2])); if (!(s0[0] > 3)) fail(`${kind} not heard at 2 m`); if (!(s0[2] > -6)) fail(`${kind} lost before 8 m`); if (lev[kind][4][0] > -90) fail(`${kind} still playing at 18 m`); if (!(s0[3] < s0[1] - 6)) fail(`${kind} does not fall away past 8 m`); }
    if (!(lev.stack[1][0] > lev.manhole[1][0] + 3)) fail('a stack should be louder than a manhole');
    const wet = await at({ ...W(1, 0.7), steam: [{ kind: 'manhole', along: 4, strength: 0.75 }] }, ST); console.log(`  manhole at 4 m in the rain: ${(wet[0] - lev.manhole[1][0]).toFixed(1)} dB stronger`); if (!(wet[0] > lev.manhole[1][0] + 1.5)) fail('steam not stronger in the wet');
    // J2 steps: dry, wet; same steps.
    const steps = Array.from({ length: 12 }, (_, i) => ({ t: 1 + i * 0.5, play: 'step:concrete', offset: [1, 0], params: { intensity: 0.8 } })), st2: number[] = [], hi: number[] = [];
    for (const w of [0, 0.5, 1]) { const r = await render({ ...HT, ...W(w) }, 8, '^step\\.', steps, w === 1); const x = seg(r.M, r.sr, 0.9, 7); st2.push(rms(x)); hi.push(welch(x, r.sr, 2000, 6000)); }
    console.log(`  footsteps dry, wet 0.5, wet 1: ${st2.map((v) => v.toFixed(1)).join(', ')} dB; 2-6 kHz ${hi.map((v) => (v - hi[0]).toFixed(1)).join(', ')} dB re dry`); if (!(hi[1] > hi[0] + 1.5 && hi[2] > hi[1] + 1 && st2[2] < st2[0] + 4)) fail('wet footsteps');
    // J3 the hush: traffic beds, dry against a downpour.
    const tr: number[] = []; for (const q of [0, 0.4, 1]) tr.push((await at({ scene: 'herald_rush', ...W(1, q) }, '^(bed\\.(roar|wash)|traffic\\.sector)'))[0]); console.log(`  traffic beds, rain 0, 0.4, 1 (street equally wet): ${tr.map((v) => v.toFixed(1)).join(', ')} dB`); if (!(tr[0] - tr[2] > 2 && tr[0] - tr[2] < 5 && Math.abs(tr[0] - tr[1]) < 0.7)) fail('heavy-rain hush');
    // J4 the drain gurgles after the rain, not in it.
    const gu = await render({ scene: 'eighth_rain', ...HT, shared: [[0, 0.8, 1], [20, 0.8, 1], [20.5, 0, 1], [999, 0, 1]] }, 70, '^drain\\.gurgle$', [], true); const g0 = L(gu, 5, 20), g1 = L(gu, 25, 68); console.log(`  drain gurgle: in the rain ${g0.toFixed(1)}, after it ${g1.toFixed(1)} dB; ${gu.res.stats.ambience.events?.gurgle ?? 0} in 50 s`); if (g0 > -90 || g1 < -75) fail('drain gurgle');
    // J5 umbrellas.
    const um = await render({ ...HT, ...W(1, 0.7) }, 5, '^foley\\.umbrella', [{ t: 0.5, play: 'umbrella:open', offset: [2, 0] } /* loads it: offline time outruns the load */, { t: 2, play: 'umbrella:open', offset: [2, 0] }, { t: 3, play: 'umbrella:close', offset: [2, 0] }], true); console.log(`  umbrella 2 m off: open ${L(um, 2, 2.5).toFixed(1)}, shut ${L(um, 3, 3.6).toFixed(1)} dB`); if (L(um, 2, 2.5) < -60 || L(um, 3, 3.6) < -65) fail('umbrella not heard');
  }
  if (want('K')) {
    console.log('K. the strikes and gusts the game draws (followStorm, followWind)');
    const hit = (distance: number, bearing: number, ground = true, strokes: [number, number][] = [[0, 1]]) => ({ t: 1, play: `strike:${JSON.stringify({ distance, bearing, ground, strokes: strokes.map(([t, k]) => ({ t, k })) })}` });
    const sky = (ev: unknown[], sec = 9, listen = false) => render({ scene: 'bryant_noon', shared: [[0, 0.6, 0.6]], profile: 'homeTheatre' }, sec, '^thunder\\.', ev, listen);
    const lr = (r: { res: any; sr: number }, a: number, b: number) => { const buf = Buffer.from(r.res.pcm, 'base64'), f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4), i0 = Math.floor(a * r.sr), i1 = Math.floor(b * r.sr); let l = 0, q = 0; for (let i = i0; i < i1; i++) { l += f[2 * i] ** 2; q += f[2 * i + 1] ** 2; } return 10 * Math.log10((l + 1e-14) / (q + 1e-14)); };
    // K1 side: four bearings a quarter turn apart; opposite ones must land on opposite sides.
    const side: number[] = []; let first = -1; for (let i = 0; i < 4; i++) { const r = await sky([hit(800, i * Math.PI / 2)]); const d = r.res.thunder.at + 800 / 343; if (i === 0) { const w = Math.round(r.sr * 0.005); let k = 0; while (k < r.M.length / w - 1 && rms(r.M.subarray(k * w, k * w + w)) < -90) k++; first = k * 0.005 - r.res.thunder.at; } side.push(lr(r, d, d + 3)); }
    const axis = Math.abs(side[0]) > Math.abs(side[1]) ? 0 : 1;
    console.log(`  a strike 800 m off: heard ${first.toFixed(3)} s after the flash (${(800 / 343).toFixed(3)}); left minus right at four bearings ${side.map((v) => v.toFixed(1)).join(', ')} dB`);
    if (Math.abs(first - 800 / 343) > 0.03) fail('thunder not on time'); if (!(side[axis] * side[axis + 2] < 0 && Math.abs(side[axis] - side[axis + 2]) > 3)) fail('thunder has no direction'); if (Math.max(...side.map(Math.abs)) > 12) fail('thunder in one ear only');
    // K2 a bolt cracks, a flash in the cloud rolls; three strokes crack three times.
    const D = 1 + 800 / 343, bolt = await sky([hit(800, 0)]), cloud = await sky([hit(800, 0, false)]), three = await sky([hit(800, 0, true, [[0, 1], [0.42, 0.9], [0.85, 0.8]])], 9, true);
    const hi = (r: { M: Float32Array; sr: number }, a: number, b: number) => welch(seg(r.M, r.sr, a, b), r.sr, 1500, 8000);
    const crack = hi(bolt, D, D + 2) - hi(cloud, D, D + 2), again = [0.42, 0.85].map((t) => hi(three, D + t, D + t + 0.3) - hi(bolt, D + t, D + t + 0.3));
    console.log(`  above 1.5 kHz: a bolt ${crack.toFixed(1)} dB over a flash in the cloud; later strokes add ${again.map((v) => v.toFixed(1)).join(' and ')} dB as they land`);
    if (crack < 6) fail('a cloud flash should roll without the crack'); if (Math.min(...again) < 1.5) fail('later strokes not heard');
    // K3 two drawn strikes in 90 s of rain: exactly two thunders.
    const two = await sky([hit(2500, 1), { ...hit(6000, 4), t: 30 }], 90, true); console.log(`  90 s of rain with two strikes drawn: ${two.res.stats.ambience.events.thunder} heard`); if (two.res.stats.ambience.events.thunder !== 2) fail('audio still makes up its own thunder');
    // K4 the wind bed follows the gust one sees.
    const keys: [number, number][] = [[0, 0.2], [6, 0.2], [8, 1.3], [12, 1.3], [15, 0.2], [22, 0.2], [24, 0.9], [28, 0.9], [31, 0.1], [40, 0.1]], g = (t: number) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [a, b] = [keys[i], keys[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); };
    const corr = async (scene: string) => { const r = await render({ scene, wind: keys }, 40, '^bed\\.wind$', [], scene === 'garment_10am'), x: number[] = [], y: number[] = []; for (let t = 3; t < 39; t += 0.5) { x.push(g(t - 0.4)); y.push(rms(seg(r.M, r.sr, t, t + 0.5))); } const m = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length, mx = m(x), my = m(y); let xy = 0, xx = 0, yy = 0; x.forEach((v, i) => { xy += (v - mx) * (y[i] - my); xx += (v - mx) ** 2; yy += (y[i] - my) ** 2; }); return [xy / Math.sqrt(xx * yy), rms(seg(r.M, r.sr, 9, 12)) - rms(seg(r.M, r.sr, 3, 6))]; };
    const cg = await corr('garment_10am'), cb = await corr('bryant_noon'); console.log(`  wind against the gust seen: correlation ${cg[0].toFixed(2)} between towers, ${cb[0].toFixed(2)} in the park; a strong gust is ${cg[1].toFixed(1)} / ${cb[1].toFixed(1)} dB over the lull`);
    if (Math.min(cg[0], cb[0]) < 0.8 || Math.min(cg[1], cb[1]) < 5) fail('the wind does not follow the gusts one sees');
  }
  if (want('H')) {
    console.log('H. time of day');
    // H1: birds in Bryant Park through the morning (60 s each, birds alone).
    const birds: [string, number][] = [];
    for (const [lab, min] of [['4:00', 240], ['5:30', 330], ['6:30', 390], ['9:00', 540], ['14:00', 840]] as const) { const r = await render({ scene: 'bryant_noon', clockAt: min }, 60, '^(rec\\.)?bird\\.', [], lab === '5:30'); birds.push([lab, rms(seg(r.M, r.sr, 1, 59.5))]); if (r.res.checks.nan) fail(`${lab}: ${r.res.checks.nan} NaN samples`); if (process.env.DBG) console.log(lab, Array.from({ length: 12 }, (_, i) => rms(seg(r.M, r.sr, i * 5, i * 5 + 5)).toFixed(0)).join(' '), JSON.stringify(r.res.stats.ambience.events)); }
    console.log(`  park birds: ${birds.map(([l, v]) => `${l} ${v.toFixed(1)}`).join(', ')} dB`);
    const peak = Math.max(birds[1][1], birds[2][1]); if (!(peak > birds[0][1] + 6 && peak > birds[3][1] + 3 && peak > birds[4][1] + 3)) fail('the dawn chorus should peak 5-7 a.m. (>= 6 dB over 4 a.m., >= 3 dB over mid-morning and afternoon)');
    // H2: the same distant train and siren over everything else on W 29th St, at 3 a.m. and at 2 p.m. (each scene has its
    // own hour's traffic and crowd; the mock sim's density comes from the scene, so the clock alone wouldn't change it).
    // Audibility is decided in the source's own band (masking): the siren's 0.5-1.8 kHz, the train's 60-600 Hz.
    for (const [what, re, lo, hi] of [['train', '^train\\.', 60, 600], ['siren', '^siren$', 500, 1800]] as const) {
      const snr: number[] = [];
      for (const scene of ['side_3am', 'side_2pm']) {
        const ev = [{ t: 2, play: what }]; const src = await render({ scene, profile: 'homeTheatre' }, 16, re, ev), all = await render({ scene, profile: 'homeTheatre' }, 16, '^(?!' + re.slice(1) + ')', ev);
        snr.push(welch(seg(src.M, src.sr, 3, 15), src.sr, lo, hi) - welch(seg(all.M, all.sr, 3, 15), all.sr, lo, hi));
      }
      console.log(`  a distant ${what} over everything else on W 29th St, in its band (${lo}-${hi} Hz): 3 a.m. ${snr[0].toFixed(1)} dB, 2 p.m. ${snr[1].toFixed(1)} dB`);
      if (!(snr[0] > snr[1] + 6)) fail(`the ${what} should carry at night (>= 6 dB more over the bed than by day)`);
    }
    // H3: a whole day in 96 s at the park edge: beds alone, level every 0.25 s.
    const day = await render({ scene: 'bryant_edge', clockAt: 0, clockRate: 15, mixLog: true }, 96, '^bed\\.(?!wind)', [], true); // wind gusts are fast by nature (part F)
    const lv: number[] = []; for (let t = 0.5; t + 0.25 <= 96; t += 0.25) lv.push(rms(seg(day.M, day.sr, t, t + 0.25)));
    // Transitions are the beds' gains (the audio itself fluctuates: babble, gusts, kids): the largest step of any bed's
    // gain between log entries (~0.26 s, ~4 game minutes), while each bed is within 20 dB of its daily peak.
    let jump = 0, at = 0, who = ''; const log = day.res.mixLog as { beds: Record<string, number>; hour: number }[];
    // Only while the bed is within 20 dB of its own peak that day: a fade's last steps toward silence are huge in dB
    // but sit under everything else.
    const peakOf: Record<string, number> = {}; for (const e of log) for (const [k, g] of Object.entries(e.beds)) peakOf[k] = Math.max(peakOf[k] ?? 0, g);
    for (let i = 1; i < log.length; i++) for (const [k, g] of Object.entries(log[i].beds)) { const p = log[i - 1].beds[k] ?? 0, fl = 0.1 * (peakOf[k] ?? 0); if (g < fl || p < fl || fl <= 0) continue; const d = Math.abs(20 * Math.log10(g / p)); if (d > jump) { jump = d; at = log[i].hour; who = k; } }
    const hourly = Array.from({ length: 24 }, (_, hh) => { const a = lv.slice(hh * 16, hh * 16 + 16); return a.length ? 10 * Math.log10(a.reduce((s, v) => s + 10 ** (v / 10), 0) / a.length) : NaN; });
    console.log(`  beds across the day (dB by hour): ${hourly.map((v, i) => `${i}h ${v.toFixed(0)}`).join(' ')}`);
    const perMin = jump / (0.256 * 15); console.log(`  steepest change in any bed's gain: ${jump.toFixed(1)} dB in one ~4-game-minute step = ${perMin.toFixed(2)} dB per game minute (${who}, ~${at.toFixed(1)} h; pass <= 1: a fade, not a switch)`);
    if (jump / (0.256 * 15) > 1) fail('a bed switches (> 1 dB per game minute)');
  }

  await b.close(); await server.close();
  if (clips.length && !process.env.PART) {
    const sr = clips[0].sr, gap = Math.round(0.8 * sr), n = clips.reduce((a, c) => a + c.L.length + gap, 0), L = new Float32Array(n), R = new Float32Array(n); let o = 0;
    for (const c of clips) { L.set(c.L, o); R.set(c.R, o); o += c.L.length + gap; }
    const tmp = join(tmpdir(), 't74-weather.wav'); writeWav16(tmp, L, R, sr);
    spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libopus', '-b:a', '96k', 'shots/audio/weather.ogg']); rmSync(tmp);
    console.log(`wrote shots/audio/weather.ogg (${(n / sr).toFixed(0)} s)`);
  }
  console.log(fails ? `weather check FAILED (${fails})` : 'weather check passed'); if (fails) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
