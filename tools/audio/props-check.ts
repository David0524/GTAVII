/**
 * Small props, measured: narrative's wind-up tin bird in a shop window (the tin_birds stranger's tell).
 *  A. Chirps come every 3-6 s, irregularly (not a metronome).
 *  B. Quiet: clear at 2 m, still above the 3 a.m. street at 6 m, under it by 15 m (pass: 2 m > 6 m > 15 m, and the
 *     chirp-alone level at 15 m below the rest of the mix).
 *  C. Stops when the game says the window is empty.
 *   npx tsx tools/audio/props-check.ts
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { Biquad } from '../../src/audio/worklets/dsp';

let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
async function render(o: Record<string, unknown>, seconds: number, only: string, events: unknown[]) {
  const res = await page.evaluate(([oo, s, on, ev]) => (window as any).__T74AUDIO.render('side_3am', { seconds: s, still: true, only: on, events: ev, profile: 'homeTheatre', ...(oo as object) }), [o, seconds, only, events] as const);
  const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2, M = new Float32Array(n); for (let i = 0; i < n; i++) M[i] = (f[i * 2] + f[i * 2 + 1]) / 2;
  return { M, sr: res.sr as number, res };
}
const rms = (x: Float32Array) => { let s = 0; for (const v of x) s += v * v; return 10 * Math.log10(s / Math.max(1, x.length) + 1e-14); };
/** Level in the chirp's band (2-6 kHz): that's where it has to beat the street to be heard (masking). */
const band = (x: Float32Array, sr: number) => { const h = new Biquad().set('hp', 2000, 0.7, sr), h2 = new Biquad().set('hp', 2000, 0.7, sr), l = new Biquad().set('lp', 6000, 0.7, sr), l2 = new Biquad().set('lp', 6000, 0.7, sr); const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = l2.run(l.run(h2.run(h.run(x[i])))); return rms(y); };
const seg = (M: Float32Array, sr: number, a: number, b: number) => M.subarray(Math.floor(a * sr), Math.min(M.length, Math.floor(b * sr)));
function onsets(M: Float32Array, sr: number) { const w = Math.round(sr * 0.01), e: number[] = []; for (let i = 0; i + w <= M.length; i += w) e.push(rms(M.subarray(i, i + w))); const out: number[] = []; for (let i = 5; i < e.length; i++) if (e[i] > -90 && e[i] > Math.max(...e.slice(i - 5, i)) + 15 && (!out.length || i * 0.01 - out[out.length - 1] > 1)) out.push(i * 0.01); return out; }

async function main() {
  const server = await createServer({ server: { port: 5217, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5217/?audio=offline');
  await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  console.log('A. tin bird chirp intervals (2 m, 60 s)');
  const near = await render({}, 60, '^tin\\.', [{ t: 0.5, play: 'tinbird:on', offset: [2, 0] }]);
  const on = onsets(near.M, near.sr), gaps = on.slice(1).map((t, i) => t - on[i]);
  console.log(`  ${on.length} chirps; gaps ${Math.min(...gaps).toFixed(1)}-${Math.max(...gaps).toFixed(1)} s, mean ${(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1)} s`);
  if (!(Math.min(...gaps) >= 2.9 && Math.max(...gaps) <= 6.1)) fail('chirps should come every 3-6 s'); if (Math.max(...gaps) - Math.min(...gaps) < 1) fail('too regular');
  console.log('B. level by distance, in the chirp\'s band (2-6 kHz): chirps alone vs everything else at that spot');
  const lv: number[] = []; let bed = 0;
  for (const d of [2, 6, 15]) { const c = await render({}, 30, '^tin\\.', [{ t: 0.5, play: 'tinbird:on', offset: [d, 0] }]); const pk = onsets(c.M, c.sr).map((t) => band(seg(c.M, c.sr, t, t + 0.6), c.sr)); lv.push(pk.reduce((a, b) => a + b, 0) / Math.max(1, pk.length)); }
  { const r = await render({}, 30, '^(?!tin\\.)', []); bed = band(seg(r.M, r.sr, 2, 29), r.sr); }
  console.log(`  a chirp (0.6 s) at 2 m ${lv[0].toFixed(1)} dB, 6 m ${lv[1].toFixed(1)}, 15 m ${lv[2].toFixed(1)}; the 3 a.m. street ${bed.toFixed(1)} dB`);
  if (!(lv[0] > lv[1] && lv[1] > bed - 3 && lv[2] < bed)) fail('the chirp should be clear near, about at the street level by 6 m and under it at 15 m');
  console.log('C. the window emptied at 20 s');
  const st = await render({}, 35, '^tin\\.', [{ t: 0.5, play: 'tinbird:on', offset: [2, 0] }, { t: 20, play: 'tinbird:off', offset: [2, 0] }]);
  const after = rms(seg(st.M, st.sr, 21.5, 35)); console.log(`  after: ${after.toFixed(1)} dB`); if (after > -100) fail('still chirping');
  await b.close(); await server.close();
  console.log(fails ? `props check FAILED (${fails})` : 'props check passed'); if (fails) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
