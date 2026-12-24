/** The ground is open over every stair, ramp and sunken floor that interiors publishes, and shut round it: M23's station stairs lay under a sheet of pavement. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { groundMesh } from '../src/world/meshBuilder';
import { groundHolesIn, setGroundHoles, setOpeningsIndex, unitFloorsIn } from '../src/world/openings';
import { decodeIndex } from '../src/interiors/indexFormat';
import { setTerrainData, heightAt } from '../src/shared/terrain';
setTerrainData(new Uint8Array(fs.readFileSync('public/data/terrain.bin')).buffer as ArrayBuffer);
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), S = read('public/data/world.json').chunkSize as number;
setOpeningsIndex(decodeIndex(read('public/data/interiors/index.json'), () => undefined).buildings);
const below = read('public/data/interiors/below.json') as { cutouts: { interior: string; kind: string; poly: [number, number][] }[] }; setGroundHoles(below);
const file = fs.readdirSync('public/data/chunks'), meshes = new Map<string, { p: Float32Array; ix: Uint16Array | Uint32Array; ox: number; oz: number } | null>();
function chunk(x: number, z: number) {
  const i = Math.floor(x / S), j = Math.floor(z / S), k = `${i}_${j}`;
  if (!meshes.has(k)) { const f = file.find((n) => n.startsWith(`${k}.`) || n === k); if (!f) meshes.set(k, null); else { const ox = (i + 0.5) * S, oz = (j + 0.5) * S, h = S / 2, b = fs.readFileSync(`public/data/chunks/${f}`), g = groundMesh(readChunk(new Uint8Array(b).buffer as ArrayBuffer), S, (a, c) => heightAt(ox + a, oz + c), unitFloorsIn(ox - h, oz - h, ox + h, oz + h), ox, oz, groundHolesIn(ox - h, oz - h, ox + h, oz + h)); meshes.set(k, { p: g.position as Float32Array, ix: g.index as Uint32Array, ox, oz }); } }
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
import { cutSheet, indoorHoles } from '../src/world/groundSink';
test('the dark base under the city is open there too, whole elsewhere, and keeps its heights', () => {
  const H = (x: number, z: number) => 3 + x * 0.01 - z * 0.02, P: number[] = [], I: number[] = [], n = 40, x0 = -1000, z0 = -1700, st = 40; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(x0 + i * st, H(x0 + i * st, z0 + j * st), z0 + j * st);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const holes = indoorHoles(below as never), c = cutSheet(P, I, holes), ar = (p: ArrayLike<number>, ix: ArrayLike<number>) => { let s = 0; for (let t = 0; t < ix.length; t += 3) { const [a, b, d] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3]; const q = ((p[b] - p[a]) * (p[d + 2] - p[a + 2]) - (p[d] - p[a]) * (p[b + 2] - p[a + 2])) / 2; assert.ok(q < 1e-3, 'faces up as before'); s -= q; } return s; };
  const at = (x: number, z: number) => { let k = 0; for (let t = 0; t < c.index.length; t += 3) { const [a, b, d] = [c.index[t] * 3, c.index[t + 1] * 3, c.index[t + 2] * 3], p = c.position, s = (u: number, v: number) => (p[v] - p[u]) * (z - p[u + 2]) - (p[v + 2] - p[u + 2]) * (x - p[u]), q = [s(a, b), s(b, d), s(d, a)]; if (q.every((v) => v > 1e-3) || q.every((v) => v < -1e-3)) k++; } return k; };
  assert.equal(at(-291.5, -929), 0, 'open over the station stairs'); assert.equal(at(-291.5, -921), 1); assert.equal(at(-507, -1003), 1);
  const lost = ar(P, I) - ar(c.position, c.index); assert.ok(lost > 100 && lost < 12000, `${lost.toFixed(0)} m2 cut out`);
  for (let k = 0; k < c.position.length; k += 3) assert.ok(Math.abs(c.position[k + 1] - H(c.position[k], c.position[k + 2])) < 0.01);
});
