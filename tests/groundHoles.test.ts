/** The ground is open over every stair, ramp and sunken floor that interiors publishes, and shut round it: M23's station stairs lay under a sheet of pavement. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { groundMesh } from '../src/world/meshBuilder';
import { groundOpeningsIn, setGroundOpenings, setOpeningsIndex, unitFloorsIn } from '../src/world/openings';
import { decodeIndex } from '../src/interiors/indexFormat';
import { setTerrainData, heightAt } from '../src/shared/terrain';
setTerrainData(new Uint8Array(fs.readFileSync('public/data/terrain.bin')).buffer as ArrayBuffer);
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), S = read('public/data/world.json').chunkSize as number;
setOpeningsIndex(decodeIndex(read('public/data/interiors/index.json'), () => undefined).buildings);
const below = read('public/data/interiors/below.json') as { cutouts: { interior: string; kind: string; poly: [number, number][] }[] }; setGroundOpenings(below);
const file = fs.readdirSync('public/data/chunks'), meshes = new Map<string, { p: Float32Array; ix: Uint16Array | Uint32Array; ox: number; oz: number } | null>();
function chunk(x: number, z: number) {
  const i = Math.floor(x / S), j = Math.floor(z / S), k = `${i}_${j}`;
  if (!meshes.has(k)) { const f = file.find((n) => n.startsWith(`${k}.`) || n === k); if (!f) meshes.set(k, null); else { const ox = (i + 0.5) * S, oz = (j + 0.5) * S, h = S / 2, b = fs.readFileSync(`public/data/chunks/${f}`), g = groundMesh(readChunk(new Uint8Array(b).buffer as ArrayBuffer), S, (a, c) => heightAt(ox + a, oz + c), unitFloorsIn(ox - h, oz - h, ox + h, oz + h), ox, oz, groundOpeningsIn(ox - h, oz - h, ox + h, oz + h)); meshes.set(k, { p: g.position as Float32Array, ix: g.index as Uint32Array, ox, oz }); } }
  return meshes.get(k)!;
}
/** pieces of ground over a point */
function over(x: number, z: number) {
  const m = chunk(x, z); if (!m) return null; const px = x - m.ox, pz = z - m.oz; let n = 0;
  for (let t = 0; t < m.ix.length; t += 3) { const [a, b, c] = [m.ix[t] * 3, m.ix[t + 1] * 3, m.ix[t + 2] * 3], s = (u: number, v: number) => (m.p[v] - m.p[u]) * (pz - m.p[u + 2]) - (m.p[v + 2] - m.p[u + 2]) * (px - m.p[u]), q = [s(a, b), s(b, c), s(c, a)]; if (q.every((v) => v > 1e-6) || q.every((v) => v < -1e-6)) n++; }
  return n;
}
test('nothing lies over any opening inside a building', () => {
  let n = 0;
  for (const c of below.cutouts) { if (c.kind !== 'interior') continue; const mx = c.poly.reduce((s, q) => s + q[0], 0) / 4, mz = c.poly.reduce((s, q) => s + q[1], 0) / 4;
    for (const [x, z] of [[mx, mz], ...c.poly.map(([x, z]) => [x + (mx - x) * 0.15, z + (mz - z) * 0.15])]) { const k = over(x, z); if (k === null) continue; n++; assert.equal(k, 0, `${c.interior} at ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
  assert.ok(n > 150, `${n} points looked at`);
});
test('the floor inside the station door, the pavement before it and the 7th Ave sidewalk stay', () => {
  assert.equal(over(-291.5, -924.9), 1); assert.ok(over(-291.5, -921.5)! >= 1); const s = below.cutouts.find((c) => c.kind === 'subway_stair')!; assert.ok(over(s.poly.reduce((a, q) => a + q[0], 0) / 4, s.poly.reduce((a, q) => a + q[1], 0) / 4)! >= 1);
});
