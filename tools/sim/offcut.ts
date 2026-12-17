// Proof for the Low tier's off-screen walker cut (SimOptions.offscreenCut, perf 15x lever c; oversight's conditions):
//  1. in-view density unchanged: people in the camera's frustum within 60 m, 5 frames 3 s apart (min / median / max),
//     rush hour and night, two camera spots, cut off vs on, same seed and rig;
//  2. no pop-in on turning: a 360-degree pan (60 and 180 deg/s); people who appear in the frustum within 50 m who
//     weren't in the sim the frame before (cut off vs on), and the frustum count through the pan;
//  3. what it saves: sim ms per frame on the slice walk (Low preset), cut off vs on.
// npx tsx tools/sim/offcut.ts [--cut 0.5] [--seed 1974]  ->  docs/perf/offcut_proof.json
import fs from 'node:fs';
import path from 'node:path';
import { Simulation } from '../../src/sim/index.ts';
import { setTerrainData } from '../../src/shared/terrain.ts';

const arg = (k: string, d: number) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
const CUT = arg('--cut', 0.5), SEED = arg('--seed', 1974);
const DATA = path.resolve('public/data');
{ const tb = fs.readFileSync(path.join(DATA, 'terrain.bin')); setTerrainData(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength)); }
const fetchBinary = async (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const LOW = { maxVehicles: 90, maxPeds: 240 };
const FOV = 75, FADE = 60, FR = 1 / 60;

async function make(cut: number, hour: number) {
  const sim = new Simulation({ seed: SEED, ...LOW, fetchBinary, offscreenCut: cut });
  await sim.load(); sim.setClock(hour * 60); return sim;
}
/** people in the frustum (horizontal fov) within r of the camera */
function inFrustum(sim: Simulation, x: number, z: number, dx: number, dz: number, r: number) {
  const cosHalf = Math.cos(FOV / 2 * Math.PI / 180), out: number[] = [];
  for (const p of sim.peds) { const ox = p.x - x, oz = p.z - z, d = Math.hypot(ox, oz); if (d > 0.5 && d <= r && (ox * dx + oz * dz) / d >= cosHalf) out.push(p.id); }
  return out;
}
const stat = (a: number[]) => { const s = [...a].sort((p, q) => p - q); return { min: s[0], median: s[s.length >> 1], max: s[s.length - 1] }; };

const SPOTS = [{ name: '23rd St looking east', x: 0, z: -40, dx: 1, dz: 0 }, { name: 'Madison Ave looking north', x: 50, z: -40, dx: 0, dz: 1 }];
const HOURS = [{ name: 'rush hour 17:30', h: 17.5 }, { name: 'night 23:00', h: 23 }];

const density: any[] = [];
for (const hr of HOURS) for (const sp of SPOTS) {
  const row: any = { hour: hr.name, spot: sp.name };
  for (const cut of [0, CUT]) {
    const sim = await make(cut, hr.h);
    for (let t = 0; t < 90; t += FR) { sim.setView(sp.x, sp.z, sp.dx, sp.dz, FOV, FADE); sim.update(FR, { x: sp.x, z: sp.z }); }
    const n: number[] = [], tot: number[] = [];
    for (let k = 0; k < 5; k++) {
      for (let t = 0; t < 3; t += FR) { sim.setView(sp.x, sp.z, sp.dx, sp.dz, FOV, FADE); sim.update(FR, { x: sp.x, z: sp.z }); }
      n.push(inFrustum(sim, sp.x, sp.z, sp.dx, sp.dz, 60).length); tot.push(sim.peds.length);
    }
    row[cut ? 'cutOn' : 'cutOff'] = { inView60: stat(n), samples: n, total: stat(tot) };
  }
  density.push(row);
}

const pans: any[] = [];
for (const rate of [60, 180]) for (const hr of HOURS) {
  const sp = SPOTS[0]; const row: any = { degPerSec: rate, hour: hr.name };
  for (const cut of [0, CUT]) {
    const sim = await make(cut, hr.h);
    for (let t = 0; t < 90; t += FR) { sim.setView(sp.x, sp.z, sp.dx, sp.dz, FOV, FADE); sim.update(FR, { x: sp.x, z: sp.z }); }
    let prev = new Set(sim.peds.map((p) => p.id)), popIn = 0; const counts: number[] = [];
    const T = 360 / rate;
    for (let t = 0; t < T * 2; t += FR) { // (two full turns)
      const a = Math.atan2(sp.dz, sp.dx) + (t / T) * 2 * Math.PI, dx = Math.cos(a), dz = Math.sin(a);
      sim.setView(sp.x, sp.z, dx, dz, FOV, FADE); sim.update(FR, { x: sp.x, z: sp.z });
      const seen = inFrustum(sim, sp.x, sp.z, dx, dz, 50);
      for (const id of seen) if (!prev.has(id)) popIn++;
      counts.push(seen.length);
      prev = new Set(sim.peds.map((p) => p.id));
    }
    row[cut ? 'cutOn' : 'cutOff'] = { newInView50: popIn, inView50: stat(counts) };
  }
  pans.push(row);
}

const cpu: any = {};
{
  const route = [[0, -40], [45, -40], [50, 0], [10, 10], [0, -40]];
  const at = (t: number) => { const L = route.length - 1, u = (t / 60) % L, i = Math.floor(u), f = u - i; const a = route[i], b = route[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0], b[1] - a[1]]; };
  for (const rep of [0, 1]) for (const cut of [0, CUT]) {
    const sim = await make(cut, 12.5); let ms = 0, n = 0, peds = 0;
    for (let t = 0; t < 140; t += FR) {
      const [x, z, dx, dz] = at(t); sim.setView(x, z, dx, dz, FOV, FADE);
      const a = performance.now(); sim.update(FR, { x, z }); if (t >= 20) { ms += performance.now() - a; n++; peds += sim.peds.length; }
    }
    const k = cut ? 'cutOn' : 'cutOff'; if (rep) cpu[k] = { msPerFrame: +(ms / n).toFixed(3), meanPeds: Math.round(peds / n) };
  }
}

const out = { seed: SEED, cut: CUT, preset: LOW, fovDeg: FOV, density, pans, cpu };
fs.mkdirSync('docs/perf', { recursive: true });
fs.writeFileSync('docs/perf/offcut_proof.json', JSON.stringify(out, null, 1));
for (const r of density) console.log(r.hour, '|', r.spot, '| in view <=60 m off', JSON.stringify(r.cutOff.inView60), 'on', JSON.stringify(r.cutOn.inView60), '| total off', r.cutOff.total.median, 'on', r.cutOn.total.median);
for (const r of pans) console.log('pan', r.degPerSec, 'deg/s', r.hour, '| new in view <=50 m off', r.cutOff.newInView50, 'on', r.cutOn.newInView50, '| in view off', JSON.stringify(r.cutOff.inView50), 'on', JSON.stringify(r.cutOn.inView50));
console.log('cpu', JSON.stringify(cpu));
