/** The drawn newsstands (furniture.json) are manned by day and shut at night: the seller inside and facing out, customers at the counter, nobody in the road.  npx tsx tools/sim/newsstands.ts --seed 7 */
import fs from 'node:fs';
import path from 'node:path';
import { Simulation } from '../../src/sim/index';

const ROOT = path.resolve(import.meta.dirname, '../..'), DT = 1 / 30;
const bytes = (p: string) => { const b = fs.readFileSync(path.join(ROOT, 'public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
export async function runNewsstandsTest(seed = 1974): Promise<{ fail: string[]; report: Record<string, unknown> }> {
  const fail: string[] = [], dir = path.join(ROOT, 'content/npc_archetypes'), rows: unknown[] = [];
  const archetypes = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const stands = (JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/furniture.json'), 'utf8')).items as [string, number, number, number][]).filter((f) => f[0] === 'newsstand');
  const near = (x: number, z: number) => stands.slice().sort((a, b) => Math.hypot(a[1] - x, a[2] - z) - Math.hypot(b[1] - x, b[2] - z))[0];
  let sold = 0, ducked = 0;
  for (const [x0, z0, hour] of [[-233, -646, 17.3], [-8, -17, 12.5], [-600, -1540, 21], [-233, -646, 3]]) {
    const q = near(x0, z0), f = { x: q[1] + 9 * Math.sin(q[3]), z: q[2] + 9 * Math.cos(q[3]) }, s = new Simulation({ archetypes, simHz: 30, seed, maxVehicles: 40, maxPeds: 240, fetchBinary: async (p: string) => bytes(p) } as never); await s.load(); s.setClock(hour * 60);
    const C = (s as any).core; let off = 0, road = 0, maxQ = 0, man: any = null, sales = 0; s.on('vendorServed' as never, ((e: any) => { if (e.kind === 'newsstand' && String(e.id).length > 12) sales++; }) as never);
    s.setObstacles([-0.55, 0.55].map((d) => ({ x: q[1] + Math.cos(q[3]) * d, z: q[2] - Math.sin(q[3]) * d, r: 1 })));
    for (let k = 0; k < 150 / DT; k++) {
      s.setView(f.x, f.z, -Math.sin(q[3]), -Math.cos(q[3])); s.update(DT, f); if (k < 60 || k % 10) continue;
      man = s.peds.find((p) => p.archetype === 'npc.news_vendor' && Math.hypot(p.x - q[1], p.z - q[2]) < 1); if (hour > 4 && !man) { off = 99; continue; } if (!man) continue;
      off = Math.max(off, Math.hypot(man.x - (q[1] + 0.05 * Math.cos(q[3]) + 0.26 * Math.sin(q[3])), man.z - (q[2] - 0.05 * Math.sin(q[3]) + 0.26 * Math.cos(q[3])))); if (-Math.sin(man.yaw) * Math.sin(q[3]) - Math.cos(man.yaw) * Math.cos(q[3]) < 0.95) off = Math.max(off, 9);
      const L = C.peds.filter((p: any) => p.state === 'queue' && Math.hypot(p.x - q[1], p.z - q[2]) < 3); maxQ = Math.max(maxQ, L.length); road += L.filter((p: any) => (s as any).park.inRoad(p.x, p.z)).length;
    }
    if (hour > 4) { const vs = s.vendorViews.filter((v) => v.kind === 'newsstand' && Math.hypot(v.cartX - q[1], v.cartZ - q[2]) < 1); if (vs.length !== 1) fail.push(`newsstands: ${vs.length} stalls at ${x0},${z0}`); s.emit({ type: 'gunfire', x: f.x, z: f.z, byPlayer: true }); for (let k = 0; k < 60; k++) s.update(DT, f); const v = s.vendorViews.find((w) => w.id === vs[0]?.id); if (v?.state === 'cower') ducked++; else fail.push(`newsstands: after a shot the seller at ${x0},${z0} is '${v?.state}'`); }
    sold += sales; rows.push({ at: [q[1], q[2]], hour, seller: !!man, variant: man?.variant, off: +off.toFixed(2), maxQ, sales });
    if (hour > 4 ? off > 0.1 : !!man) fail.push(`newsstands: ${JSON.stringify(rows.at(-1))}`); if (road) fail.push(`newsstands: customers in the road at ${x0},${z0}`);
  }
  if (!sold) fail.push('newsstands: nobody bought a paper anywhere');
  return { fail, report: { rows, sold, ducked } };
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const k = process.argv.indexOf('--seed'), r = await runNewsstandsTest(k > 0 ? +process.argv[k + 1] : 1974);
  console.log(JSON.stringify(r.report)); console.log(r.fail.length ? 'FAIL\n  ' + r.fail.join('\n  ') : 'PASS'); process.exit(r.fail.length ? 1 : 0);
}
