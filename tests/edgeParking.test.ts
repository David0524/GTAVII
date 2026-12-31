/** Streets just beyond the traffic map have cars at their curbs: on the drawn road, by the curb, apart from each other and from the map's own. */
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import path from 'node:path';
import { Simulation } from '../src/sim/index.ts'; import { setTerrainData } from '../src/shared/terrain.ts'; import { readChunk, GroundKind } from '../src/shared/chunkFormat.ts'; import { CHUNK_SIZE } from '../src/shared/geo.ts'; import { pointInPolygon } from '../src/sim/geom.ts';
const DATA = path.resolve(import.meta.dirname, '../public/data'), bin = async (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
test('cars stand along the streets past the edge', async () => {
  setTerrainData(await bin('terrain.bin')); const sim = new Simulation({ seed: 7, maxVehicles: 10, maxPeds: 10, fetchBinary: bin } as any); await sim.load();
  const ground = new Map<string, any>(), road = async (x: number, z: number) => { const i = Math.floor(x / CHUNK_SIZE), j = Math.floor(z / CHUNK_SIZE), k = `chunks/${i}_${j}.bin`; if (!ground.has(k)) ground.set(k, fs.existsSync(path.join(DATA, k)) ? readChunk(await bin(k)).ground.filter((g) => g.kind === GroundKind.Road) : []); return ground.get(k).some((g: any) => pointInPolygon(g.rings, x - (i + 0.5) * CHUNK_SIZE, z - (j + 0.5) * CHUNK_SIZE)); };
  for (const [h, lo, hi] of [[14, 0.55, 0.85], [23, 0.55, 0.9]] as const) {
    sim.setClock(h * 60); sim.update(1 / 30, { x: -600, z: -700 }); const all = sim.parkedCars(-600, -700, 2600), edge = all.filter((c) => c.lane < 0); assert.ok(edge.length > 2500, `${edge.length} cars`);
    const w20 = edge.filter((c) => Math.abs(c.z - 207) < 7 && c.x > -590 && c.x < -40), share = w20.length / (2 * 530 / 6.3); console.log(h, 'edge', edge.length, 'W 20th', w20.length, share.toFixed(2)); assert.ok(share > lo - 0.15 && share < hi);
    let off = 0, close = 0; const cell = new Map<string, typeof all>(); for (const c of all) { const k = `${Math.floor(c.x / 12)},${Math.floor(c.z / 12)}`; (cell.get(k) ?? cell.set(k, []).get(k)!).push(c); }
    for (const c of all) { const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); if (c.lane < 0) for (const [a, b] of [[2.2, 0.8], [2.2, -0.8], [-2.2, 0.8], [-2.2, -0.8]]) if (!(await road(c.x + fx * a - fz * b, c.z + fz * a + fx * b))) { off++; break; }
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cell.get(`${Math.floor(c.x / 12) + i},${Math.floor(c.z / 12) + j}`) ?? []) if (q !== c) { const dx = q.x - c.x, dz = q.z - c.z; if (Math.abs(dx * fx + dz * fz) < (c.len + q.len) / 2 && Math.abs(dx * -fz + dz * fx) < (c.wid + q.wid) / 2) close++; } }
    assert.equal(off, 0, `${off} not on the road`); assert.equal(close, 0, `${close / 2} into each other`);
  }
  for (const [x, z] of [[-20, 60], [-320, 60], [-600, 60], [-300, -800]]) console.log('from', x, z, 'within 260 m:', sim.parkedCars(x, z, 260).filter((c) => c.lane < 0).length, 'of', sim.parkedCars(x, z, 260).length);
  const t = performance.now(); for (let k = 0; k < 100; k++) sim.parkedCars(-20, 60, 260); console.log('ms a call', ((performance.now() - t) / 100).toFixed(3));
});
