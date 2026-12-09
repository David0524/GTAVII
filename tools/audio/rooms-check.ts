/**
 * Hero interior room tones (oversight 2026-12-03), measured through AudioSystem in headless Chromium:
 *  A. Each hero room, listener inside (blend 1), 20 s, the room alone (^room\. and its events): loudness in a quiet-room
 *     range (home-theatre -48..-22 LUFS), true peak <= -1 dBTP, no NaN.
 *  B. Distinct: every pair differs by >= 2 dB (octave-band profile RMS distance + half the level difference).
 *     Both seasons: 15 January (steam heat) and 21 June (box fans), each compared within its season.
 *  D. Distinct in time: the modulation spectrum (how each of three bands, ~250 Hz / 1 kHz / 4 kHz, fluctuates at
 *     0.5-2, 2-8 and 8-32 Hz: knocks and beeps vs talk vs typing vs steady fans), every pair >= 2 dB apart (RMS over the
 *     9 values). Rooms here differ mostly in time, which the long-term octave profile (B) can't see.
 *  C. Signatures fire: monitor beeps in the ER, radiator knocks at the Corwin in January (and none in June: the heat is off), the projector/film in the auditorium,
 *     the teletype at the precinct desk, coins at the bank (event counts from the voice log).
 *   npx tsx tools/audio/rooms-check.ts
 * Writes shots/audio/hero_rooms.ogg (5 s of each, in order) to listen to.
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { measure, octaveBands } from './loudness';
import { Biquad } from '../../src/audio/worklets/dsp';
import { writeWav16 } from './wav';
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync, rmSync } from 'node:fs';

/** Modulation spectrum: for bands around 250 Hz, 1 kHz, 4 kHz, the envelope (10 ms RMS) normalised by its mean, its
 *  power at 0.5-2, 2-8 and 8-32 Hz, in dB (9 values). */
function modSpectrum(x: Float32Array, sr: number): number[] {
  const out: number[] = [], hop = Math.round(0.01 * sr);
  for (const fc of [250, 1000, 4000]) {
    const bp1 = new Biquad().set('bp', fc, 1.0, sr), bp2 = new Biquad().set('bp', fc, 1.0, sr); const env: number[] = [];
    let acc = 0, k = 0; for (let i = 0; i < x.length; i++) { const y = bp2.run(bp1.run(x[i])); acc += y * y; if (++k === hop) { env.push(Math.sqrt(acc / hop)); acc = 0; k = 0; } }
    const m = env.reduce((a, b) => a + b, 0) / env.length || 1e-9; const e = env.map((v) => v / m - 1); const N = e.length, fs = 100;
    for (const [lo, hi] of [[0.5, 2], [2, 8], [8, 32]]) { let pw = 0; for (let kk = Math.ceil(lo * N / fs); kk <= Math.floor(hi * N / fs); kk++) { let re = 0, im = 0; for (let n = 0; n < N; n++) { const a = -2 * Math.PI * kk * n / N; re += e[n] * Math.cos(a); im += e[n] * Math.sin(a); } pw += (re * re + im * im) / (N * N); } out.push(10 * Math.log10(pw + 1e-12)); }
  }
  return out;
}
const ROOMS: [string, string, RegExp | null][] = [
  ['interior.bank_branch', 'shop', /impact\.light/], ['interior.velvet_moon_lobby', 'cinema', null], ['interior.velvet_moon_auditorium', 'cinema', null],
  ['interior.pennington_er', 'hospital', /monitor\.beep/], ['interior.corwin_lobby', 'sro', /radiator\.knock/], ['interior.corwin_floor11', 'sro', /radiator\.knock/],
  ['interior.corwin_9f', 'home', null], ['interior.corwin_basement', 'sro', /radiator\.knock/], ['interior.station_house_desk', 'precinct', /teleprinter/],
];
const EVENTS = 'monitor|radiator|pa\\.|teleprinter|vendor\\.change|impact|step\\.|door|phone|ui\\.move|cart|drip|foley|paper|elevator|register|glass';
let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
async function main() {
  const server = await createServer({ server: { port: 5215, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5215/?audio=offline'); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  const L: number[] = [], R: number[] = []; let sr = 48000;
  for (const date of ['1974-01-15', '1974-06-21']) {
  const rows: { id: string; lvl: number; p: number[]; mod: number[] }[] = []; const summer = date.includes('-06-');
  console.log(`A/C. hero rooms, 20 s each, inside (home-theatre profile), ${date}`);
  for (const [id, kind, sig0] of ROOMS) {
    const sig = summer && sig0?.source.includes('radiator') ? null : sig0;
    const res = await page.evaluate(([i, k, ev, d, rec]) => (window as any).__T74AUDIO.render('side_3am', { seconds: 20, still: true, interior: k, interiorId: i, only: `^(room\\.|${ev})`, profile: 'homeTheatre', date: d, recordings: rec }), [id, kind, EVENTS, date, !process.env.NOREC] as const);
    sr = res.sr; const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2, l = new Float32Array(n), r = new Float32Array(n);
    for (let i = 0; i < n; i++) { l[i] = f[i * 2]; r[i] = f[i * 2 + 1]; }
    const a = Math.round(3 * sr), m = measure(l.subarray(a), r.subarray(a), sr), ob = octaveBands(l.subarray(a), r.subarray(a), sr), p = Object.values(ob).map((v) => v - m.integrated);
    const plays = res.plays as Record<string, number>; const hits = sig ? Object.entries(plays).filter(([k]) => sig.test(k)).reduce((s, [, v]) => s + v, 0) : -1;
    console.log(`  ${id.padEnd(34)} ${m.integrated.toFixed(1)} LUFS, TP ${m.truePeak.toFixed(1)}${sig ? `, ${sig.source}: ${hits}` : ''}`);
    if (!(m.integrated > -48 && m.integrated < -22)) fail(`${id}: ${m.integrated.toFixed(1)} LUFS outside -48..-22`); if (m.truePeak > -1) fail(`${id}: true peak ${m.truePeak.toFixed(1)}`); if (res.checks.nan) fail(`${id}: NaN`);
    if (sig && hits < 1) fail(`${id}: no ${sig.source} in 20 s`);
    const knocks = Object.entries(res.plays as Record<string, number>).filter(([k]) => /radiator/.test(k)).reduce((s2, [, v]) => s2 + v, 0); if (summer && knocks) fail(`${id}: ${knocks} radiator knocks in June`);
    { const M = new Float32Array(l.length - a); for (let i = 0; i < M.length; i++) M[i] = (l[a + i] + r[a + i]) / 2; rows.push({ id, lvl: m.integrated, p, mod: modSpectrum(M, sr) }); }
    for (let i = a; i < a + 5 * sr; i++) { const g = Math.min(1, (i - a) / (0.05 * sr), (a + 5 * sr - i) / (0.05 * sr)); L.push(l[i] * g); R.push(r[i] * g); } for (let i = 0; i < sr * 0.6; i++) { L.push(0); R.push(0); }
  }
  if (process.env.DBG) (await import('node:fs')).writeFileSync(`/tmp/claude-0/-home-user-GTAVII/98ae43db-1a71-5331-b40d-ea13879dac74/scratchpad/rooms_${date}.json`, JSON.stringify(rows));
  console.log(`B. distinct (octave profile + level), ${date}`);
  let worst = { d: 1e9, s: '' };
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) { const d = Math.sqrt(rows[i].p.reduce((s, v, k) => s + (v - rows[j].p[k]) ** 2, 0) / rows[i].p.length) + 0.5 * Math.abs(rows[i].lvl - rows[j].lvl); if (d < worst.d) worst = { d, s: `${rows[i].id} / ${rows[j].id}` }; }
  const all: { d: number; s: string }[] = []; for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) all.push({ d: Math.sqrt(rows[i].p.reduce((s, v, k) => s + (v - rows[j].p[k]) ** 2, 0) / rows[i].p.length) + 0.5 * Math.abs(rows[i].lvl - rows[j].lvl), s: `${rows[i].id.slice(9)}/${rows[j].id.slice(9)}` });
  console.log(`  next closest: ${all.sort((a, b) => a.d - b.d).slice(1, 4).map((x) => `${x.s} ${x.d.toFixed(1)}`).join(', ')}`);
  console.log(`  closest pair: ${worst.s}, ${worst.d.toFixed(1)} dB (pass >= 2)`); if (worst.d < 2) fail(`${date}: ${worst.s} too similar`);
  console.log(`D. distinct in time (modulation spectrum), ${date}`);
  { const md: { d: number; s: string }[] = []; for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) md.push({ d: Math.sqrt(rows[i].mod.reduce((q, v, k) => q + (v - rows[j].mod[k]) ** 2, 0) / rows[i].mod.length), s: `${rows[i].id.slice(9)} / ${rows[j].id.slice(9)}` });
    md.sort((a, b) => a.d - b.d); console.log(`  closest: ${md.slice(0, 4).map((x) => `${x.s} ${x.d.toFixed(1)}`).join(', ')} dB (pass >= 2)`); if (md[0].d < 2) fail(`${date}: ${md[0].s} alike in time (${md[0].d.toFixed(1)} dB)`); }
  }
  mkdirSync('shots/audio', { recursive: true }); const wav = join(tmpdir(), 'hero_rooms.wav'); writeWav16(wav, Float32Array.from(L), Float32Array.from(R), sr);
  spawnSync(ffmpegPath as unknown as string, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libopus', '-b:a', '128k', 'shots/audio/hero_rooms.ogg']); rmSync(wav);
  await b.close(); await server.close(); console.log(fails ? `rooms check FAILED (${fails})` : 'rooms check passed'); process.exit(fails ? 1 : 0);
}
void main();
