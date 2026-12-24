/**
 * A cab called by phone (src/sim/service.ts, callCab): at a curb the caller can walk to within two minutes in nine of ten calls, the
 * others told at once that none can come; it waits a minute and a half, goes, and another can be called. Ten places, three hours, the
 * caller looking up and down the street (no cab appears before their eyes). headless.ts runs one hour of it.
 * Alone: npx tsx tools/sim/cabs.ts [--seed N]
 */
import fs from 'node:fs';
import path from 'node:path';
import { Simulation } from '../../src/sim/index';

const ROOT = path.resolve(import.meta.dirname, '../..'), DT = 1 / 20;
const bytes = (p: string) => { const b = fs.readFileSync(path.join(ROOT, 'public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const PLACES: [string, number, number][] = [['the Corwin', -282, -690], ['7th Ave & W 37th', -775, -1144], ['Broadway & W 31st', -200, -600], ['Madison Square', -20, -30], ['8th Ave & W 42nd', -1090, -1330],
  ['Herald Square', -380, -915], ['Times Square', -605, -1548], ['W 23rd', -300, -20], ['5th Ave & 34th', 30, -900], ['8th Ave & W 28th', -900, -450]];

export async function runCabsTest(seed = 1974, hours = [17.5]): Promise<{ fail: string[]; report: Record<string, unknown> }> {
  const fail: string[] = [], late: string[] = []; let calls = 0, good = 0, none = 0, popped = 0; const times: number[] = [];
  for (const h of hours) for (const [name, x0, z0] of PLACES) {
    const s = new Simulation({ seed, maxVehicles: 160, maxPeds: 60, fetchBinary: async (p: string) => bytes(p) } as never); await s.load(); s.setClock(h * 60);
    const at = s.sidewalkSpot(x0, z0) ?? { x: x0, z: z0 }, C = (s as any).core, seen = new Map<number, [number, number]>(); let t = 0, ready: any = null, gave = -1, id = -1;
    const step = (secs: number, till: () => boolean) => { let u = 0; for (; u < secs && !till(); u += DT, t += DT) {
      const a = Math.sin(t / 9) * 3, dx = Math.sin(a), dz = -Math.cos(a); s.setView(at.x, at.z, dx, dz, 70); s.update(DT, { x: at.x, y: 0.15, z: at.z, vx: 0, vz: 0, onFoot: true } as never);
      const v = id >= 0 && C.vehicles.find((q: any) => q.id === id); if (!v) continue; const w = seen.get(id), d = Math.hypot(v.x - at.x, v.z - at.z);
      if ((!w || Math.hypot(v.x - w[0], v.z - w[1]) > 6) && t > 20.1 && d < 60 && ((v.x - at.x) * dx + (v.z - at.z) * dz) / d > 0.82) popped++; seen.set(id, [v.x, v.z]);
    } return u; };
    step(20, () => false); s.on('cabReady', (e: any) => { if (e.cabId === id) ready = e; }); s.on('cabGaveUp', (e: any) => { if (e.cabId === id) gave = t; });
    id = s.callCab(at.x, at.z); calls++; if (id < 0) { none++; late.push(`${h} ${name}: told no`); continue; }
    const took = step(240, () => !!ready), off = ready ? Math.hypot(ready.x - at.x, ready.z - at.z) : 0; if (ready) times.push(Math.round(took));
    if (ready && took <= 120 && off <= 45) good++; else late.push(`${h} ${name}: ${ready ? `${took.toFixed(0)} s, ${off.toFixed(0)} m off` : 'not there after 240 s'}`);
    if (!ready || name !== PLACES[0][0]) continue;
    const t0 = t; step(130, () => gave >= 0); if (gave < 0 || gave - t0 < 85 || gave - t0 > 100) fail.push(`called cab: waits ${gave < 0 ? 'for ever' : `${(gave - t0).toFixed(0)} s`} for a caller who doesn't come (90 s)`);
    if (s.callCab(at.x, at.z) < 0) fail.push('called cab: no second one after the first has gone');
  }
  times.sort((a, b) => a - b); const rate = good / calls;
  if (rate < (calls >= 30 ? 0.9 : 0.8)) fail.push(`called cabs: ${good} of ${calls} at the curb within two minutes (${late.join('; ')})`);
  if (popped) fail.push(`called cabs: ${popped} appeared or jumped before the caller's eyes`);
  return { fail, report: { calls, withinTwoMinutes: good, toldNo: none, medianSeconds: times[times.length >> 1], late } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const k = process.argv.indexOf('--seed'), r = await runCabsTest(k > 0 ? +process.argv[k + 1] : 1974, [8.5, 13, 17.5, 21.8, 1]);
  console.log(JSON.stringify(r.report, null, 1)); console.log(r.fail.length ? 'FAIL\n  ' + r.fail.join('\n  ') : 'PASS'); process.exit(r.fail.length ? 1 : 0);
}
