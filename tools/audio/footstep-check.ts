/**
 * Footsteps by surface (MOVEMENT.md traversal set): each surface's steps played through AudioSystem.footstep exactly as
 * the characters' events arrive (player, 1 m away, 2 steps/s), only footstep/foley voices audible, quiet street
 * (side_3am, listener still). Per surface: level, spectral centroid, decay (time to -20 dB), and the octave-band
 * profile; then every pair's profile distance, which must be >= 3 dB RMS so no two surfaces read the same.
 * Also the chain-link climb (fence rattle + climb foley). Writes shots/audio/footsteps_by_surface.ogg.
 *   npx tsx tools/audio/footstep-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { writeWav16 } from './wav';
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Biquad } from '../../src/audio/worklets/dsp';

const SURFACES: [string, string][] = [
  ['iron', 'fire-escape steel'], ['stoop', 'stoop stone (brownstone steps)'], ['subwaytile', 'subway stairs (tile)'], ['gravel', 'roof gravel / tar'],
  ['granite', 'granite kerb'], ['concrete', 'sidewalk concrete'], ['rung', 'ladder rung'], ['grating', 'subway grating'],
];
const STEPS = 6, SPACING = 0.5, SEG = STEPS * SPACING + 0.5;
async function main() {
  const server = await createServer({ server: { port: 5200, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); const p = await b.newPage(); await p.goto('http://127.0.0.1:5200/?audio=offline');
  await p.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  const events: { t: number; play: string; offset: [number, number]; params?: Record<string, number> }[] = [];
  SURFACES.forEach(([s], i) => { for (let k = 0; k < STEPS; k++) events.push({ t: 0.5 + i * SEG + k * SPACING, play: `step:${s}`, offset: [1, k % 2 ? 0.15 : -0.15] }); });
  const climbT = 0.5 + SURFACES.length * SEG;
  for (let k = 0; k < 4; k++) { events.push({ t: climbT + k * 0.6, play: 'foley:fence', offset: [0.6, 0] }); events.push({ t: climbT + 0.2 + k * 0.6, play: 'foley:climb', offset: [0.6, 0] }); }
  const seconds = climbT + 3.5;
  const res = await p.evaluate(([e, s]) => (window as any).__T74AUDIO.render('side_3am', { seconds: s, still: true, only: '^(step|fence|foley)\\.', events: e }), [events, seconds] as const);
  await b.close(); await server.close();
  const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  const sr = res.sr, n = f.length / 2, L = new Float32Array(n), R = new Float32Array(n), M = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; M[i] = (L[i] + R[i]) / 2; }
  const BANDS = [125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const analyse = (a: number, c: number) => {
    const i0 = Math.floor(a * sr), i1 = Math.min(n, Math.floor(c * sr)), x = M.subarray(i0, i1);
    // Level: the mean over steps of each step's loudest 50 ms (what you hear per footfall; a 3 s average favours ringing surfaces).
    const W50 = Math.round(0.05 * sr); const per: number[] = [];
    for (let k = 0; k < STEPS; k++) { const a0 = Math.floor((0.05 + k * SPACING) * sr); let best = 0; for (let i = a0; i + W50 < Math.min(x.length, a0 + SPACING * sr); i += Math.round(W50 / 4)) { let s2 = 0; for (let j = i; j < i + W50; j++) s2 += x[j] * x[j]; best = Math.max(best, s2 / W50); } per.push(10 * Math.log10(best + 1e-12)); }
    const level = per.reduce((p2, q) => p2 + q, 0) / per.length;
    const bands = BANDS.map((fc) => { const bq = new Biquad().set('bp', fc, 1.41, sr); let e = 0; for (const v of x) { const y = bq.run(v); e += y * y; } return 10 * Math.log10(e + 1e-12); });
    let num = 0, den = 0; BANDS.forEach((fc, k) => { const e = Math.pow(10, bands[k] / 10); num += fc * e; den += e; });
    // decay: from the first step's peak, the time until the 5 ms envelope falls 20 dB
    let pk = 0, at = 0; const s0 = Math.floor(0.0 * sr); for (let i = s0; i < Math.min(x.length, Math.floor(SPACING * sr)); i++) if (Math.abs(x[i]) > pk) { pk = Math.abs(x[i]); at = i; }
    const W = Math.round(0.005 * sr); let dec = 0; for (let i = at; i + W < Math.min(x.length, at + SPACING * sr); i += W) { let m = 0; for (let j = i; j < i + W; j++) m = Math.max(m, Math.abs(x[j])); if (m < pk * 0.1) { dec = (i - at) / sr; break; } }
    const mx = Math.max(...bands); return { level, centroid: num / den, decay: dec, profile: bands.map((v) => v - mx) };
  };
  const rows = SURFACES.map(([s, what], i) => ({ s, what, ...analyse(0.45 + i * SEG, 0.45 + i * SEG + STEPS * SPACING) }));
  const climb = analyse(climbT - 0.05, climbT + 2.6);
  console.log(`${'surface'.padEnd(12)} ${'what'.padEnd(32)} step dB centroid  decay   octave profile (125 Hz-16 kHz, dB re peak band)`);
  for (const r of [...rows, { s: 'climb', what: 'chain-link climb (fence + climb)', ...climb }]) console.log(`${r.s.padEnd(12)} ${r.what.padEnd(32)} ${r.level.toFixed(1).padStart(5)}  ${r.centroid.toFixed(0).padStart(6)} Hz  ${(r.decay * 1000).toFixed(0).padStart(4)} ms  ${r.profile.map((v) => v.toFixed(0).padStart(4)).join('')}`);
  let worst = { d: Infinity, a: '', b: '' }; let fails = 0;
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
    const d = Math.sqrt(rows[i].profile.reduce((s, v, k) => s + (v - rows[j].profile[k]) ** 2, 0) / BANDS.length);
    if (d < worst.d) worst = { d, a: rows[i].s, b: rows[j].s }; if (d < 3) { fails++; console.log(`  too similar: ${rows[i].s} vs ${rows[j].s} (${d.toFixed(1)} dB RMS)`); }
  }
  console.log(`closest pair: ${worst.a} vs ${worst.b}, ${worst.d.toFixed(1)} dB RMS octave-profile distance (pass >= 3)`);
  const silent = rows.filter((r) => r.level < -60).map((r) => r.s); if (silent.length) { fails++; console.log(`silent: ${silent.join(', ')}`); }
  // Level spread: per-footfall loudness within 10 dB across surfaces (metal may ring louder than stone, but not drown it).
  const lv = rows.map((r) => r.level), spread = Math.max(...lv) - Math.min(...lv);
  console.log(`per-footfall level spread ${spread.toFixed(1)} dB (pass <= 10)`); if (spread > 10) fails++;
  const over = climb.level - Math.max(...lv); console.log(`chain-link climb ${over.toFixed(1)} dB over the loudest surface (pass 3..10: a fence rattles louder than a step, not drowning it)`); if (over < 3 || over > 10) fails++;
  const tmp = join(tmpdir(), 't74-steps.wav'); writeWav16(tmp, L, R, sr);
  spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libopus', '-b:a', '96k', 'shots/audio/footsteps_by_surface.ogg']); rmSync(tmp);
  console.log(fails ? 'footstep check FAILED' : 'footstep check passed'); if (fails) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
