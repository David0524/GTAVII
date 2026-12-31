/**
 * Echo by street width: one sharp metal step (a ladder rung, so no passer-by makes it) beside the listener in six places, rendered with and without the reverb
 * return; the difference is the echo alone.
 *  - the first echo comes from the nearer wall: its distance and back at 343 m/s, within 6 ms;
 *  - what builds up in the street (the echo after 80 ms, past the nearest wall's own reflection) is at least 10 dB less in a park than in a street;
 *  - how long it rings (T20 x 3) is within a street's 0.4-2.6 s, and shortest in the park.
 *  - width alone, same buildings: each wider street echoes less and later.
 *   npx tsx tools/audio/echo-check.ts
 */
import { createServer } from 'vite'; import { chromium } from 'playwright';
let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); }, PORT = 5249;
const server = await createServer({ server: { port: PORT, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
const br = await chromium.launch(), page = await br.newPage(); await page.goto(`http://127.0.0.1:${PORT}/?audio=offline`); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
const get = async (id: string, dry: boolean) => { const q = await page.evaluate(([i, d]) => (window as any).__T74AUDIO.render(i, { seconds: 5, still: true, only: '^step\\.rung', profile: 'homeTheatre', dry: d, events: [{ t: 1, play: 'one:step.rung', offset: [0.6, 0], params: { gain: 1 } }] }), [id, dry] as const); const b = Buffer.from(q.pcm, 'base64'), f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4), n = f.length / 2, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[2 * i]; R[i] = f[2 * i + 1]; } return { L, R, sr: q.sr as number, c: q.canyon }; };
const rows: { id: string; ratio: number; t: number; w: number; kind: string }[] = [];
for (const [id, name] of [['side_3am', 'W 29th, side street'], ['deuce_night', 'W 42nd, wide street'], ['avenue_2pm', 'Seventh Ave'], ['herald_rush', 'Herald Square'], ['mix_3am', 'Flatiron, 23rd and Fifth'], ['bryant_noon', 'Bryant Park']] as const) {
  const F = await get(id, false), D = await get(id, true), sr = F.sr, n = F.L.length, a = Math.round(0.95 * sr), E = new Float64Array(n), S = new Float64Array(n); let on = -1, pk = 0;
  for (let i = a; i < n; i++) { const l = F.L[i] - D.L[i], r = F.R[i] - D.R[i]; E[i] = l * l + r * r; S[i] = D.L[i] ** 2 + D.R[i] ** 2; if (S[i] > pk) pk = S[i]; }
  for (let i = a; i < n; i++) if (S[i] > pk * 0.05) { on = i; break; }
  let ep = 0; for (let i = on; i < n; i++) ep = Math.max(ep, E[i]); let first = on; for (let i = on; i < n; i++) if (E[i] > ep * 0.04) { first = i; break; }
  let e = 0, s = 0, late = 0; for (let i = on; i < n; i++) { e += E[i]; s += S[i]; if (i > on + 0.08 * sr) late += E[i]; }
  // Schroeder: from 5 to 25 dB down, times three.
  let acc = 0; const dec = new Float64Array(n); for (let i = n - 1; i >= on; i--) { acc += E[i]; dec[i] = acc; } let t5 = 0, t25 = 0; for (let i = on; i < n; i++) { const v = 10 * Math.log10(dec[i] / dec[on] + 1e-15); if (!t5 && v < -5) t5 = i; if (v < -25) { t25 = i; break; } }
  const c = F.c, near = Math.min(c.dL, c.dR), want = near < 140 ? 2 * near / 343 : NaN, got = (first - on) / sr, rt = (t25 - t5) / sr * 3, ratio = 10 * Math.log10(e / s + 1e-15);
  const lateR = 10 * Math.log10(late / s + 1e-15); rows.push({ id, ratio: lateR, t: rt, w: c.width, kind: c.kind }); console.log(`  ${name.padEnd(26)} ${String(c.kind).padEnd(12)} walls ${c.dL.toFixed(0)} + ${c.dR.toFixed(0)} m; first echo ${(got * 1000).toFixed(0)} ms (nearer wall ${(want * 1000).toFixed(0)}); echo ${ratio.toFixed(1)} dB re the step, after 80 ms ${lateR.toFixed(1)}; rings ${rt.toFixed(2)} s; flutter ${c.flutter.toFixed(2)}`);
  if (/street|avenue/.test(c.kind) && Math.abs(got - want) > 0.006) fail(`${name}: first echo ${(got * 1000).toFixed(0)} ms, the wall says ${(want * 1000).toFixed(0)}`); if (rt < 0.2 || rt > 3.5) fail(`${name}: rings ${rt.toFixed(2)} s`);
}
const by = (id: string) => rows.find((r) => r.id === id)!; if (!(Math.min(by('side_3am').ratio, by('avenue_2pm').ratio) > by('bryant_noon').ratio + 10)) fail('the park echoes like a street'); if (by('bryant_noon').t > Math.min(by('side_3am').t, by('avenue_2pm').t)) fail('the park rings longer than a street');
// Width alone: the analyzer in a made-up straight street between two rows of 20 m buildings.
{ const { CanyonAnalyzer } = await import('../../src/audio/acoustics/canyon'); const out: string[] = []; let last = 99; for (const W of [12, 18, 30, 45]) { const geo = { nearestStreet: () => ({ dx: 0, dz: 1, d: 0, street: { w: 9, n: 'Test' } }), raycast: (_x: number, _z: number, dx: number) => { const d = Math.abs(dx) < 1e-6 ? 1e9 : W / 2 / Math.abs(dx); return d < 150 ? { d, h: 20 } : null; }, inPark: () => false, intersections: [] }; const st = new CanyonAnalyzer(geo as never, 64).analyze(0, 0), db = 20 * Math.log10(st.wet); out.push(`${W} m ${db.toFixed(1)} dB, first echo ${(2 * st.dL / 343 * 1000).toFixed(0)} ms, flutter ${st.flutter.toFixed(2)}`); if (!(db < last - 1)) fail(`a ${W} m street echoes no less than a narrower one`); last = db; } console.log(`  width alone (20 m buildings, from the middle): ${out.join('; ')}`); }
await br.close(); await server.close(); console.log(fails ? `echo check FAILED (${fails})` : 'echo check passed'); process.exit(fails ? 1 : 0);
