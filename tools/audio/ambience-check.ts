/**
 * Ambience by block and time, measured. Every bed is rendered through AudioSystem with only the ambience bus audible
 * (city bed, district beds, crowd, emitters, room tones and their one-shots: the ambience as a listener hears it).
 *  1. Distinct beds: Garment District at dawn, the Deuce at night, the Bryant Park edge, an avenue vs a side street at
 *     2 p.m., the Grand Central concourse, and interiors' kinds and heroes (Arden bar, Varelas vault, a diner, a precinct,
 *     a garage, a pool hall). Per bed: level, octave profile, fluctuation (std of 100 ms levels). Pairwise distance
 *     = profile RMS + half the level difference + half the fluctuation difference; every pair must be >= 2 dB.
 *  2. No stepping at block edges: walks across W 34th St into the Garment District at dawn and across W 42nd St into
 *     the Deuce at night. The district weights must change by <= 0.06 per 0.25 s (a crossfade of >= ~4 s), and the
 *     beds-only level (400 ms windows) must never jump more than 3 dB between neighbours beyond what it does standing still.
 *   npx tsx tools/audio/ambience-check.ts
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { Biquad } from '../../src/audio/worklets/dsp';

let page: Page;
const BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000];
async function render(scene: string, seconds: number, o: Record<string, unknown> = {}) {
  const res = await page.evaluate(([sc, s, oo]) => (window as any).__T74AUDIO.render(sc, { seconds: s, ...(oo.street ? { only: '^(bed|em|rec|room|traffic|veh|gc|bus)' } : { solo: 'ambience' }), ...oo }), [scene, seconds, o] as const);
  const buf = Buffer.from(res.pcm, 'base64'); return { f: new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4), sr: res.sr as number, res };
}
function analyse(f: Float32Array, sr: number, a: number) {
  const i0 = Math.floor(a * sr) * 2; const x = f.subarray(i0);
  let ss = 0; for (const v of x) ss += v * v; const level = 10 * Math.log10(ss / x.length + 1e-14);
  const b = BANDS.map((fc) => { let e = 0; for (const ch of [0, 1]) { const q = new Biquad().set('bp', fc, 1.41, sr); for (let i = ch; i < x.length; i += 2) { const y = q.run(x[i]); e += y * y; } } return 10 * Math.log10(e + 1e-14); });
  const mx = Math.max(...b); const W = Math.round(0.1 * sr) * 2; const lv: number[] = []; for (let i = 0; i + W <= x.length; i += W) { let s = 0; for (let j = i; j < i + W; j++) s += x[j] * x[j]; lv.push(10 * Math.log10(s / W + 1e-14)); }
  const mean = lv.reduce((p, q) => p + q, 0) / lv.length; const fluct = Math.sqrt(lv.reduce((p, q) => p + (q - mean) ** 2, 0) / lv.length);
  return { level, prof: b.map((v) => v - mx), fluct };
}
function steps(f: Float32Array, sr: number, a: number) { const W = Math.round(0.4 * sr) * 2, lv: number[] = []; for (let i = Math.floor(a * sr) * 2; i + W <= f.length; i += W) { let s = 0; for (let j = i; j < i + W; j++) s += f[j] * f[j]; lv.push(10 * Math.log10(s / W + 1e-14)); } let mx = 0; for (let i = 1; i < lv.length; i++) mx = Math.max(mx, Math.abs(lv[i] - lv[i - 1])); return { lv, mx }; }

async function main() {
  const server = await createServer({ server: { port: 5203, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5203/?audio=offline');
  await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
  const SEC = 24, SKIP = 4; // let beds and the smoothing settle
  const beds: [string, string, Record<string, unknown>][] = [
    ['Garment District, 6:40 a.m.', 'garment_dawn', { still: true }], ['the Deuce, 11:10 p.m.', 'deuce_night', { still: true }], ['Bryant Park edge, 1 p.m.', 'bryant_edge', { still: true }],
    ['7th Ave (avenue), 2 p.m.', 'avenue_2pm', { still: true, street: true }], ['W 30th St (side street), 2 p.m.', 'side_2pm', { still: true, street: true }] /* with the cars that have engines of their own: they are most of the difference */,
    ['Grand Central concourse', 'side_2pm', { still: true, interior: 'concourse', interiorId: 'interior.grand_central_concourse' }],
    ["Arden lobby bar (Rita's)", 'deuce_night', { still: true, interior: 'bar', interiorId: 'interior.arden_lobby' }],
    ['Varelas cold-storage vault', 'side_2pm', { still: true, interior: 'loft', interiorId: 'interior.varelas_vault' }],
    ['a diner (kind)', 'side_2pm', { still: true, interior: 'diner' }], ['a precinct (kind)', 'side_2pm', { still: true, interior: 'precinct' }],
    ['a garage (kind)', 'side_2pm', { still: true, interior: 'garage' }], ['a pool hall (kind)', 'deuce_night', { still: true, interior: 'pool_hall' }],
  ];
  console.log('1. beds (ambience bus only, 20 s each)');
  const rows: { name: string; level: number; prof: number[]; fluct: number; district?: unknown }[] = [];
  for (const [name, scene, o] of beds) { const { f, sr, res } = await render(scene, SEC, o); const a = analyse(f, sr, SKIP); rows.push({ name, ...a, district: res.stats.district }); console.log(`  ${name.padEnd(30)} ${a.level.toFixed(1).padStart(6)} dB  fluct ${a.fluct.toFixed(1).padStart(4)} dB  ${a.prof.map((v) => v.toFixed(0).padStart(4)).join('')}  ${JSON.stringify(res.stats.district)}`); }
  let worst = { d: 1e9, p: '' };
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
    const d = Math.sqrt(rows[i].prof.reduce((s, v, k) => s + (v - rows[j].prof[k]) ** 2, 0) / BANDS.length) + 0.5 * Math.abs(rows[i].level - rows[j].level) + 0.5 * Math.abs(rows[i].fluct - rows[j].fluct);
    if (d < worst.d) worst = { d, p: `${rows[i].name} vs ${rows[j].name}` }; if (d < 2) fail(`too similar: ${rows[i].name} vs ${rows[j].name} (${d.toFixed(1)} dB)`);
  }
  console.log(`  closest pair: ${worst.p}, ${worst.d.toFixed(1)} dB (pass >= 2)`);
  console.log('2. block edges (walking at 2 m/s)');
  for (const [scene, keys] of [['walk_into_garment', ['garment', 'idle']], ['walk_into_deuce', ['deuce', 'eighth', 'arcade']]] as const) {
    const { f, sr, res } = await render(scene, 40, { mixLog: true, only: '^(bed|room)\\.' });
    const log = res.mixLog as Record<string, number>[]; let maxD = 0, at = 0;
    // As a fraction of each weight's own range (bed weights carry level trims above 1).
    const span = (k: string) => Math.max(1, ...log.map((r) => r[k] ?? 0));
    for (let i = 1; i < log.length; i++) for (const k of keys) { const d = Math.abs((log[i][k] ?? 0) - (log[i - 1][k] ?? 0)) / span(k); if (d > maxD) { maxD = d; at = log[i].t; } }
    const first = log[2], last = log[log.length - 1];
    const s = steps(f, sr, SKIP);
    const still = await render(scene, 24, { still: true, only: '^(bed|room)\\.' }); const s0 = steps(still.f, still.sr, SKIP);
    console.log(`  ${scene}: ${keys.map((k) => `${k} ${(first[k] ?? 0).toFixed(2)} -> ${(last[k] ?? 0).toFixed(2)}`).join(', ')}; largest weight change ${(maxD * 100).toFixed(1)}% of its range per 0.25 s (at ${at} s); bed level max jump ${s.mx.toFixed(1)} dB walking vs ${s0.mx.toFixed(1)} dB standing`);
    if (maxD > 0.06) fail(`${scene}: a district weight steps (${maxD.toFixed(3)} per 0.25 s)`);
    if (s.mx > s0.mx + 3) fail(`${scene}: the bed level jumps crossing the edge`);
    if (keys.every((k) => Math.abs((last[k] ?? 0) - (first[k] ?? 0)) < 0.2)) fail(`${scene}: the walk didn't cross into the district`);
  }
  await b.close(); await server.close();
  console.log(fails ? `ambience check FAILED (${fails})` : 'ambience check passed'); if (fails) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
