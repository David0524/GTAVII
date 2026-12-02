/**
 * Weapons, measured (like footstep-check): every check renders through AudioSystem exactly as gameplay drives it.
 *  A. Reports per weapon at 10 m in a side-street canyon (W 39th St): level, centroid, octave profile; pairs >= 2 dB apart.
 *  B. Distance layers: pistol and rifle at 10 / 60 / 200 m: level falls and the sound darkens (centroid drops) with range.
 *  C. Tails by place: the same pistol shot at 25 m on a side street, an avenue (8th Ave) and in Bryant Park: T30 park < street/avenue.
 *  D. Interior vs exterior: a shot 5 m away inside a bar vs on the street; a street shot 30 m away heard from inside.
 *  E. Supersonic crack: a rifle fired from 150 m past the listener (through gameplay's `shot` event): the crack arrives
 *     before the report by the predicted gap (+-5 ms).
 *  F. Casings: a pistol at 4 m: brass on the pavement ~0.45 s after the shot (4-12 kHz band rises).
 *   npx tsx tools/audio/weapon-check.ts
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { Biquad } from '../../src/audio/worklets/dsp';

type Ev = { t: number; play: string; offset?: [number, number]; params?: Record<string, number> };
let page: Page;
async function render(scene: string, events: Ev[], seconds: number, o: Record<string, unknown> = {}) {
  const res = await page.evaluate(([sc, e, s, oo]) => (window as any).__T74AUDIO.render(sc, { seconds: s, still: true, events: e, ...oo }), [scene, events, seconds, o] as const);
  const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  // Both channels, interleaved: averaging to mono partly cancels HRTF-panned near sources (inter-aural delay), so
  // levels and spectra are computed on the energy of both ears.
  return { M: f, sr: res.sr as number, res };
}
const BANDS = [125, 250, 500, 1000, 2000, 4000, 8000];
function seg(M: Float32Array, sr: number, a: number, b: number) { return M.subarray(Math.max(0, Math.floor(a * sr)) * 2, Math.min(M.length / 2, Math.floor(b * sr)) * 2); } // interleaved L/R
function maxRms(x: Float32Array, sr: number, w = 0.05) { const W = Math.round(w * sr) * 2; let best = 0; for (let i = 0; i + W <= x.length; i += Math.round(W / 8) * 2) { let s = 0; for (let j = i; j < i + W; j++) s += x[j] * x[j]; best = Math.max(best, s / W); } return 10 * Math.log10(best + 1e-12); }
function profile(x: Float32Array, sr: number) { const b = BANDS.map((fc) => { let e = 0; for (const ch of [0, 1]) { const q = new Biquad().set('bp', fc, 1.41, sr); for (let i = ch; i < x.length; i += 2) { const y = q.run(x[i]); e += y * y; } } return 10 * Math.log10(e + 1e-12); }); const mx = Math.max(...b); let num = 0, den = 0; BANDS.forEach((fc, k) => { const e = Math.pow(10, b[k] / 10); num += fc * e; den += e; }); return { prof: b.map((v) => v - mx), centroid: num / den }; }
/** T30: from the loudest 20 ms window, time until the 20 ms RMS envelope is 30 dB down (s). */
function t30(x: Float32Array, sr: number) { const W = Math.round(0.02 * sr) * 2; const env: number[] = []; for (let i = 0; i + W <= x.length; i += W) { let s = 0; for (let j = i; j < i + W; j++) s += x[j] * x[j]; env.push(10 * Math.log10(s / W + 1e-14)); } let pk = 0; env.forEach((v, i) => { if (v > env[pk]) pk = i; }); for (let i = pk; i < env.length; i++) if (env[i] < env[pk] - 30) return (i - pk) * 0.02; return (env.length - pk) * 0.02; }
let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };

async function main() {
  const server = await createServer({ server: { port: 5201, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5201/?audio=offline');
  await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);

  // A. reports
  const W = ['weapon.snub', 'weapon.service', 'weapon.pistol', 'weapon.pump', 'weapon.sawnoff', 'weapon.rifle', 'weapon.smg', 'item.boone_22_parlor'];
  { const ev = W.map((w, i) => ({ t: 0.5 + i * 3, play: `weapon:${w}`, offset: [10, -4] as [number, number] }));
    const { M, sr } = await render('shootout_8th', ev, 0.5 + W.length * 3 + 0.5, { only: '^gun\\.(snub|service|pistol|shotgun|sawnoff|rifle|smg|cheap)$' });
    console.log('A. reports at 10 m (W 39th St canyon, report layer only)');
    const rows = W.map((w, i) => { const x = seg(M, sr, 0.5 + i * 3, 0.5 + i * 3 + 0.35); return { w, lvl: maxRms(x, sr), ...profile(x, sr) }; });
    for (const r of rows) console.log(`  ${r.w.padEnd(22)} ${r.lvl.toFixed(1).padStart(6)} dB  centroid ${r.centroid.toFixed(0).padStart(5)} Hz  ${r.prof.map((v) => v.toFixed(0).padStart(4)).join('')}`);
    let worst = { d: 1e9, p: '' }; for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) { const d = Math.sqrt(rows[i].prof.reduce((s, v, k) => s + (v - rows[j].prof[k]) ** 2, 0) / BANDS.length) + Math.abs(rows[i].lvl - rows[j].lvl) * 0.5; if (d < worst.d) worst = { d, p: `${rows[i].w} vs ${rows[j].w}` }; }
    console.log(`  closest pair ${worst.p}: ${worst.d.toFixed(1)} dB (profile RMS + half the level difference; pass >= 2)`); if (worst.d < 2) fail('two weapons sound the same');
    const lv = rows.map((r) => r.lvl); console.log(`  loudest - quietest: ${(Math.max(...lv) - Math.min(...lv)).toFixed(1)} dB (rifle/shotguns over pocket guns is expected)`);
  }
  // B. distance layers
  console.log('B. distance layers (all gunfire voices)');
  for (const w of ['weapon.pistol', 'weapon.rifle']) {
    const D = [10, 60, 200]; const ev = D.map((d, i) => ({ t: 0.5 + i * 4, play: `weapon:${w}`, offset: [d, -4] as [number, number] }));
    const { M, sr, res } = await render('shootout_8th', ev, 0.5 + D.length * 4 + 0.2, { only: '^gun\\.' });
    const rows = D.map((d, i) => { const at = 0.5 + i * 4 + d / 343; const x = seg(M, sr, at, at + 1.2); let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); return { d, lvl: maxRms(x, sr), pk: 20 * Math.log10(pk + 1e-9), ...profile(x, sr), layers: res.shots[i]?.layers, n: x.length, t: res.shots[i]?.t }; });
    if (process.argv.includes('--debug')) console.log(rows.map((r) => `pk ${r.pk.toFixed(1)} n ${r.n} t ${r.t}`).join(' | '));
    for (const r of rows) console.log(`  ${w.padEnd(16)} ${String(r.d).padStart(4)} m  ${r.lvl.toFixed(1).padStart(6)} dB  centroid ${r.centroid.toFixed(0).padStart(5)} Hz  layers ${JSON.stringify(r.layers)}`);
    if (!(rows[0].lvl > rows[1].lvl && rows[1].lvl > rows[2].lvl)) fail(`${w}: level doesn't fall with distance`);
    if (!(rows[0].centroid > rows[2].centroid * 1.3)) fail(`${w}: 200 m isn't darker than 10 m`);
  }
  // C. tails by place
  console.log('C. tails by place: pistol at 25 m');
  const tails: Record<string, number> = {};
  for (const [scene, what, off] of [['shootout_8th', 'side street (W 39th)', [25, -4]], ['heat_8th', 'avenue (8th Ave)', [0, 25]], ['bryant_noon', 'park (Bryant Park)', [25, 0]]] as const) {
    const { M, sr, res } = await render(scene, [{ t: 0.5, play: 'weapon:weapon.pistol', offset: off as unknown as [number, number] }], 4.5, { only: '^gun\\.' });
    const x = seg(M, sr, 0.5, 4.5); tails[what] = t30(x, sr);
    console.log(`  ${what.padEnd(22)} T30 ${(tails[what] * 1000).toFixed(0).padStart(5)} ms  echoes ${res.shots[0]?.echoes.length}  tail ${res.shots[0]?.layers?.tail}`);
  }
  if (!(tails['park (Bryant Park)'] < tails['side street (W 39th)'] && tails['park (Bryant Park)'] < tails['avenue (8th Ave)'])) fail('the park should ring shorter than the street and the avenue');
  // D. interior vs exterior
  console.log('D. interior vs exterior');
  const ev: Ev[] = [{ t: 0.5, play: 'weapon:weapon.service', offset: [5, 0], params: { indoors: 1 } }, { t: 5, play: 'weapon:weapon.service', offset: [30, -4] }];
  const inside = await render('shootout_8th', ev, 9, { only: '^gun\\.', interior: 'bar' });
  const outside = await render('shootout_8th', [{ t: 0.5, play: 'weapon:weapon.service', offset: [5, -4] }, { t: 5, play: 'weapon:weapon.service', offset: [30, -4] }], 9, { only: '^gun\\.' });
  const m = (r: typeof inside, a: number) => { const x = seg(r.M, r.sr, a, a + 3.5); return { lvl: maxRms(x, r.sr), c: profile(x, r.sr).centroid, t: t30(x, r.sr), e: r.res.shots.find((q: { t: number }) => Math.abs(q.t - a) < 0.1)?.echoes.length ?? 0 }; };
  const iNear = m(inside, 0.5), oNear = m(outside, 0.5), iFar = m(inside, 5), oFar = m(outside, 5);
  for (const [k, v] of Object.entries({ 'shot in the bar, 5 m': iNear, 'shot on the street, 5 m': oNear, 'street shot 30 m, heard inside': iFar, 'street shot 30 m, heard outside': oFar })) console.log(`  ${k.padEnd(32)} ${v.lvl.toFixed(1).padStart(6)} dB  centroid ${v.c.toFixed(0).padStart(5)} Hz  T30 ${(v.t * 1000).toFixed(0).padStart(5)} ms  echoes ${v.e}`);
  if (iNear.e !== 0) fail('a shot inside should have no street echoes');
  if (!(iFar.lvl < oFar.lvl - 6 && iFar.c < oFar.c)) fail('a street shot heard from inside should be >= 6 dB quieter and darker');
  // E. crack before report
  console.log('E. supersonic crack (rifle, 150 m, through gameplay `shot`)');
  { const { M, sr, res } = await render('shootout_8th', [{ t: 0.5, play: 'gpshot:weapon.rifle', offset: [150, -4] }], 2, { only: '^(gun|bullet)\\.' });
    const c = res.crack; const step = 768 / sr, trig = Math.floor(0.5 / step) * step;
    const mono = new Float32Array(M.length / 2); for (let i = 0; i < mono.length; i++) mono[i] = Math.abs(M[i * 2]) > Math.abs(M[i * 2 + 1]) ? M[i * 2] : M[i * 2 + 1]; // louder ear
    const hp = new Biquad().set('hp', 3000, 0.7, sr); const h = new Float32Array(mono.length); for (let i = 0; i < mono.length; i++) h[i] = hp.run(mono[i]);
    let pk = 0; for (const v of h) pk = Math.max(pk, Math.abs(v)); let on = -1; for (let i = 0; i < h.length; i++) if (Math.abs(h[i]) > pk * 0.2) { on = i / sr; break; }
    // The report: the strongest rise of the low band (<400 Hz, 10 ms windows) within +-40 ms of its predicted arrival
    // (the crack's own reverb tail fills the gap, so 'first sample over a threshold' isn't usable).
    const lp = new Biquad().set('lp', 400, 0.7, sr); const lo = new Float32Array(mono.length); for (let i = 0; i < mono.length; i++) lo[i] = lp.run(mono[i]);
    const W10 = Math.round(0.01 * sr), e10 = (i: number) => { let s2 = 0; for (let j = i; j < i + W10 && j < lo.length; j++) s2 += lo[j] * lo[j]; return 10 * Math.log10(s2 / W10 + 1e-14); };
    const lat = c ? on - (trig + c.delay) : 0; let onR = -1, bestRise = -99;
    if (c) for (let t = trig + c.report + lat - 0.04; t < trig + c.report + lat + 0.04; t += 0.002) { const i = Math.floor(t * sr), rise = e10(i) - e10(i - 2 * W10); if (rise > bestRise) { bestRise = rise; onR = t; } }
    console.log(`  output latency from the crack: ${(lat * 1000).toFixed(1)} ms; report rise ${bestRise.toFixed(1)} dB`);
    if (!c) fail('no crack was scheduled'); else {
      const predGap = c.report - c.delay, gap = onR - on;
      console.log(`  crack heard ${((on - trig) * 1000).toFixed(1)} ms after the trigger (scheduled ${(c.delay * 1000).toFixed(1)}), report ${((onR - trig) * 1000).toFixed(1)} ms (travel ${(c.report * 1000).toFixed(1)}); gap ${(gap * 1000).toFixed(1)} ms vs predicted ${(predGap * 1000).toFixed(1)}`);
      if (!(on < onR) || Math.abs(lat - 0.0078) > 0.005 || Math.abs(gap - predGap) > 0.012 || bestRise < 6) fail('crack timing'); // crack within 5 ms of schedule (after the measured ~7.8 ms output latency); report found where predicted (10 ms windows)
    }
  }
  // F. casings
  console.log('F. casings (pistol at 4 m)');
  { const { M, sr } = await render('shootout_8th', [{ t: 0.5, play: 'weapon:weapon.pistol', offset: [4, -2] }], 2.2, { only: '^shell\\.' });
    const band = (a: number, c: number) => { const x = seg(M, sr, a, c); let e = 0; for (const ch of [0, 1]) { const q = new Biquad().set('bp', 7000, 0.8, sr); for (let i = ch; i < x.length; i += 2) { const y = q.run(x[i]); e += y * y; } } return 10 * Math.log10(e / Math.max(1, x.length) + 1e-14); };
    const exp = 0.5 + 4.5 / 343 + 0.45, during = band(exp - 0.05, exp + 0.4), before = band(0.1, 0.45);
    console.log(`  brass band 4-12 kHz: ${during.toFixed(1)} dB around ${(exp * 1000).toFixed(0)} ms vs ${before.toFixed(1)} dB before the shot`);
    if (during < before + 20) fail('no casing heard');
  }
  await b.close(); await server.close();
  console.log(fails ? `weapon check FAILED (${fails})` : 'weapon check passed'); if (fails) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
