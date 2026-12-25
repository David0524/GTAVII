import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { groundMesh } from '../src/world/meshBuilder';
import { SINK, outsideSinks, sinkPanels, sinkQuads } from '../src/world/groundSink';
import { setOpeningsIndex, unitFloorsIn } from '../src/world/openings';
import { decodeIndex } from '../src/interiors/indexFormat';
import { WALL_T } from '../src/interiors/layout';
import { setTerrainData, heightAt } from '../src/shared/terrain';

// Oversight 23 Dec: pavement must never show through a shop floor, checked for every enterable unit in the city.
setTerrainData(new Uint8Array(fs.readFileSync("public/data/terrain.bin")).buffer as ArrayBuffer);
const S = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')).chunkSize as number;
const index = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined);
setOpeningsIndex(index.buildings);

const area = (p: number[]) => { let a = 0; for (let k = 0; k < p.length; k += 2) { const j = (k + 2) % p.length; a += p[k] * p[j + 1] - p[j] * p[k + 1]; } return Math.abs(a / 2); };

test('ground is cut along a unit and replaced by two flat panels; an overlapping lower unit wins', () => {
  const u = { ox: 2, oz: 2, ux: 1, uz: 0, nx: 0, nz: 1, w: 3, d: 2, y: 5 }, q = sinkQuads([u], 0, 0);
  const sum = (ps: number[][]) => ps.reduce((s, p) => s + area(p), 0), at = (ps: { poly: number[]; top: number }[], top: number) => sum(ps.filter((p) => p.top === top).map((p) => p.poly));
  assert.ok(Math.abs(sum(outsideSinks([0, 0, 0, 10, 10, 0], q)) - 44) < 1e-6);
  assert.deepEqual(outsideSinks([20, 20, 21, 20, 20, 21], q), [[20, 20, 21, 20, 20, 21]]);
  const p = sinkPanels(q);
  assert.ok(Math.abs(at(p, 5) - 3 * WALL_T) < 1e-6, 'front strip level with the floor');
  assert.ok(Math.abs(at(p, 5 - SINK) - 3 * (2 - WALL_T)) < 1e-6, 'the room itself below it');
  const two = sinkPanels(sinkQuads([u, { ...u, ox: 4, y: 3 }], 0, 0));
  assert.ok(Math.abs(at(two, 5) - 2 * WALL_T) < 1e-6 && Math.abs(at(two, 3) - 3 * WALL_T) < 1e-6);
});

test('no ground above the floor of any enterable unit', () => {
  const bad: string[] = []; let units = 0, points = 0, plainTris = 0, cutTris = 0, plainV = 0, cutV = 0;
  for (const f of fs.readdirSync('public/data/chunks')) {
    const data = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${f}`)).buffer as ArrayBuffer), ox = (data.i + 0.5) * S, oz = (data.j + 0.5) * S;
    const floors = unitFloorsIn(ox - S / 2, oz - S / 2, ox + S / 2, oz + S / 2); if (!floors.length) continue;
    const hf = (x: number, z: number) => heightAt(ox + x, oz + z), m = groundMesh(data, S, hf, floors, ox, oz), P = m.position, I = m.index;
    const plain = groundMesh(data, S, hf, [], ox, oz); plainTris += plain.index.length / 3; cutTris += I.length / 3; plainV += plain.position.length / 3; cutV += P.length / 3;
    for (const u of floors) {
      const cx = u.ox + (u.ux * u.w + u.nx * u.d) / 2 - ox, cz = u.oz + (u.uz * u.w + u.nz * u.d) / 2 - oz, R = Math.hypot(u.w, u.d) / 2;
      const near: number[] = [];
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
        if (Math.min(P[a], P[b], P[c]) < cx + R && Math.max(P[a], P[b], P[c]) > cx - R && Math.min(P[a + 2], P[b + 2], P[c + 2]) < cz + R && Math.max(P[a + 2], P[b + 2], P[c + 2]) > cz - R) near.push(a, b, c);
      }
      units++; let worst = -Infinity, floorless = 0;
      for (const s of [0.013, 0.17, 0.37, 0.63, 0.83, 0.987]) for (const n of [0.02 / u.d, (WALL_T + 0.02) / u.d, 0.2, 0.4, 0.6, 0.8, 0.99]) {
        if (n > 1) continue;
        const x = u.ox + u.ux * u.w * s + u.nx * u.d * n - ox, z = u.oz + u.uz * u.w * s + u.nz * u.d * n - oz;
        const limit = u.y - (n * u.d > WALL_T ? SINK : 0); points++; let hit = false;
        for (let k = 0; k < near.length; k += 3) {
          const [a, b, c] = [near[k], near[k + 1], near[k + 2]], ax = P[a], az = P[a + 2], bx = P[b] - ax, bz = P[b + 2] - az, dx = P[c] - ax, dz = P[c + 2] - az, D = bx * dz - bz * dx;
          if (Math.abs(D) < 1e-9 || Math.abs(m.normal[a + 1]) < 0.5) continue;   // slivers, kerb faces
          const w1 = ((x - ax) * dz - (z - az) * dx) / D, w2 = (bx * (z - az) - bz * (x - ax)) / D;
          if (w1 > -1e-3 && w2 > -1e-3 && w1 + w2 < 1.001) hit = true;
          if (w1 < 1e-4 || w2 < 1e-4 || w1 + w2 > 1 - 1e-4) continue; if (m.normal[a + 1] < 0 || D > 0) { bad.push('faces down'); continue; }
          worst = Math.max(worst, P[a + 1] + (P[b + 1] - P[a + 1]) * w1 + (P[c + 1] - P[a + 1]) * w2 - limit);
        }
        if (!hit) floorless++;
      }
      if (floorless) bad.push(`${(u as { id?: string }).id}: no ground at ${floorless} points`);
      if (worst > 0.002) bad.push(`${(u as { id?: string }).id}: ${(worst * 100).toFixed(1)} cm`);
    }
  }
  console.log(`# ground under floors: ${units} unit-chunks, ${points} points; ground triangles ${plainTris} -> ${cutTris}, vertices ${plainV} -> ${cutV}`);
  assert.ok(units >= 9000, `units checked: ${units}`);
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} units with ground above the floor`);
});

test("a published stair opens the ground: nothing left inside it, not even a shop's panel, and nothing lost outside", () => {
  const file = JSON.parse(fs.readFileSync('public/data/interiors/below.json', 'utf8')) as { cutouts: { poly: [number, number][] }[] }, o = file.cutouts[0];
  const cx = o.poly.reduce((a, p) => a + p[0], 0) / o.poly.length, cz = o.poly.reduce((a, p) => a + p[1], 0) / o.poly.length;
  const data = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${Math.floor(cx / S)}_${Math.floor(cz / S)}.bin`)).buffer as ArrayBuffer), ox = (data.i + 0.5) * S, oz = (data.j + 0.5) * S, hf = (x: number, z: number) => heightAt(ox + x, oz + z);
  const covered = (m: { position: ArrayLike<number>; index: ArrayLike<number> }, x: number, z: number) => { const P = m.position, I = m.index; for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], s = (u: number, v: number) => (P[v] - P[u]) * (z - P[u + 2]) - (P[v + 2] - P[u + 2]) * (x - P[u]); const d = [s(a, b), s(b, c), s(c, a)]; if (d.every((q) => q >= 0) || d.every((q) => q <= 0)) { if (Math.abs((P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c] - P[a])) > 1e-6) return true; } } return false; };
  const shop = { ox: cx - 1, oz: cz - 1, ux: 1, uz: 0, nx: 0, nz: 1, w: 2, d: 2, y: 0 };
  const plain = groundMesh(data, S, hf, [shop], ox, oz), cut = groundMesh(data, S, hf, [shop], ox, oz, file.cutouts);
  assert.ok(covered(plain, cx - ox, cz - oz)); assert.ok(!covered(cut, cx - ox, cz - oz));
  // a lobby's stair can be several holes side by side: a point just outside this one may lie in the next
  const inside = (q: [number, number][], x: number, z: number) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > z !== q[j][1] > z && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  let outside = 0;
  for (const [px, pz] of o.poly) for (const k of [0.95, 1.12]) { const x = cx + (px - cx) * k, z = cz + (pz - cz) * k, open = file.cutouts.some((c) => inside(c.poly, x, z)); if (!open) outside++; assert.equal(covered(cut, x - ox, z - oz), !open, `${k}`); }
  assert.ok(outside >= 2, 'some points are outside every hole');
});
