import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { buildProps, propTris } from '../src/world/props';
import { addTank, placeTanks, ringDepth, type TankSink, type TankSpec } from '../src/world/streets/waterTank';
import { setTerrainData, heightAt } from '../src/shared/terrain';

// Roof water tanks: real sizes, whole on the roof, clear of the bulkhead, within the triangle budget, in every chunk.
setTerrainData(new Uint8Array(fs.readFileSync('public/data/terrain.bin')).buffer as ArrayBuffer);
const S = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')).chunkSize as number;
/** The old generator: one tank of 96 triangles on each of 1016 roofs, 4.4 to 6.6 m across. */
const OLD = { tanks: 1016, tris: 96 };
const sink = (): TankSink => ({ p: [], n: [], c: [], idx: [] });
const spec = (detail: 0 | 1 | 2): TankSpec => ({ x: 5, z: -3, r: 1.83, h: 3.6, leg: 3, ux: 0.8, uz: 0.6, seed: 77, detail });

test('triangles face the way their normals point, in every detail, within 300', () => {
  for (const detail of [0, 1, 2] as const) {
    const g = sink(); addTank(g, spec(detail), 20);
    assert.ok(g.idx.length / 3 <= 300, `detail ${detail}: ${g.idx.length / 3} triangles`);
    assert.ok(g.p.every(Number.isFinite) && g.n.length === g.p.length && g.c.length === g.p.length && Math.max(...g.idx) < g.p.length / 3);
    for (let t = 0; t < g.idx.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => g.p.slice(g.idx[t + k] * 3, g.idx[t + k] * 3 + 3)), m = [0, 1, 2].map((k) => g.n.slice(g.idx[t + k] * 3, g.idx[t + k] * 3 + 3));
      const e = b.map((v, k) => v - a[k]), f = c.map((v, k) => v - a[k]), N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...N);
      assert.ok(l > 1e-6, `detail ${detail}, triangle ${t / 3}: empty`);
      for (const n of m) { assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6); assert.ok((n[0] * N[0] + n[1] * N[1] + n[2] * N[2]) / l > 0.8, `detail ${detail}, triangle ${t / 3} faces away from its normal`); }
    }
  }
});

test('a tank moves off the bulkhead, and a roof without room gets none', () => {
  const site = { id: 5, floors: 6, height: 20, area: 200, x: 0, z: 0, bulkhead: { x: 0, z: 0, h: 1.6 }, taller: [] };
  assert.equal(placeTanks({ ...site, rings: [[-10, -5, 10, -5, 10, 5, -10, 5]] }).length, 1);
  assert.equal(placeTanks({ ...site, rings: [[-50, -1, 50, -1, 50, 1, -50, 1]] }).length, 0);
});

test('every tank in the city stands whole on its roof', () => {
  for (const k in propTris) delete propTris[k];
  const bad: string[] = [], size: Record<string, number> = {}, perRoof: Record<number, number> = {}; let tanks = 0, roofs = 0, sum = 0;
  for (const f of fs.readdirSync('public/data/chunks')) {
    const data = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${f}`)).buffer as ArrayBuffer), ox = (data.i + 0.5) * S, oz = (data.j + 0.5) * S;
    const hf = (x: number, z: number) => heightAt(ox + x, oz + z);
    const topOf = (o: (typeof data.buildings)[number]) => { const r = o.rings[0]; let s = 0; for (let k = 0; k < r.length; k += 2) s += hf(r[k], r[k + 1]); return s / (r.length / 2) + o.height; };
    let tops: number[] | null = null;
    buildProps(data, hf, false, undefined, (b, top, bulkhead, specs) => {
      if (!specs.length) return;
      tops ??= data.buildings.map(topOf); roofs++; tanks += specs.length; perRoof[specs.length] = (perRoof[specs.length] ?? 0) + 1;
      const taller = data.buildings.filter((o, k) => o !== b && tops![k] > top + 0.1);
      specs.forEach((t, k) => {
        const d = (2 * t.r).toFixed(2); size[d] = (size[d] ?? 0) + 1;
        const g = sink(); addTank(g, t, top); sum += g.idx.length / 3;
        if (g.idx.length / 3 > 300) bad.push(`${b.id}: ${g.idx.length / 3} triangles`);
        for (let v = 0; v < g.p.length; v += 3) { // the real corners, not the plan
          const x = g.p[v], y = g.p[v + 1], z = g.p[v + 2];
          if (y < top - 0.06) bad.push(`${b.id}: below the roof`);
          if (ringDepth(x, z, b.rings[0]) < 0.55) bad.push(`${b.id}: ${ringDepth(x, z, b.rings[0]).toFixed(2)} m from the edge`);
          if (b.rings.slice(1).some((r) => ringDepth(x, z, r) > -0.55)) bad.push(`${b.id}: at a courtyard`);
          if (taller.some((o) => ringDepth(x, z, o.rings[0]) > -0.5)) bad.push(`${b.id}: in a taller part`);
          if (bulkhead && Math.hypot(Math.max(0, Math.abs(x - bulkhead.x) - bulkhead.h), Math.max(0, Math.abs(z - bulkhead.z) - bulkhead.h)) < 0.65) bad.push(`${b.id}: at the bulkhead`);
          if (specs.some((o, j) => j !== k && Math.hypot(x - o.x, z - o.z) < o.r * 1.24)) bad.push(`${b.id}: tanks touch`);
        }
      });
    });
  }
  const total = propTris['water tower'];
  console.log(`# tanks ${OLD.tanks} -> ${tanks} on ${roofs} roofs (${JSON.stringify(perRoof)}); triangles ${OLD.tanks * OLD.tris} -> ${total}, ${OLD.tris} -> ${(total / tanks).toFixed(1)} each; diameters ${JSON.stringify(Object.fromEntries(Object.entries(size).sort()))}`);
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} bad tank corners`);
  assert.equal(sum, total);
  assert.ok(roofs > OLD.tanks * 0.9 && roofs <= OLD.tanks, `${roofs} roofs with tanks`);
  assert.ok(Object.keys(size).every((d) => +d >= 2.7 && +d <= 4.3), JSON.stringify(size));
  assert.ok(total / tanks <= 185, `${total / tanks} triangles a tank`);
});
