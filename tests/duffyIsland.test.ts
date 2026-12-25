import test from 'node:test';
import assert from 'node:assert/strict';
import { Kit } from '../src/world/exteriors/kit';
import { duffyIsland, ISLAND, PLANTERS, STANDS } from '../src/world/streets/duffyIsland';

const inside = (x: number, z: number) => { let s = false; for (let i = 0, j = ISLAND.length - 1; i < ISLAND.length; j = i++) { const [ax, az] = ISLAND[i], [bx, bz] = ISLAND[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) s = !s; } return s; };
const edge = (x: number, z: number) => Math.min(...ISLAND.map(([ax, az], i) => { const [bx, bz] = ISLAND[(i + 1) % ISLAND.length], t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); }));
test('Duffy Square: statues and booth 1.5 m or more from the curb, planters on the island and clear of them, faces wound as their normals say, cheap', () => {
  for (const [x0, x1, z0, z1] of STANDS) for (const x of [x0, x1]) for (const z of [z0, z1]) assert.ok(inside(x, z) && edge(x, z) >= 1.5, `${x},${z}: ${edge(x, z).toFixed(2)}`);
  for (const p of PLANTERS) { for (const x of [-1, 1]) for (const z of [-1, 1]) assert.ok(inside(p.x + x * (p.w + 0.2), p.z + z * (p.l + 0.2)), `planter ${p.x},${p.z}`);
    for (const [x0, x1, z0, z1] of STANDS) assert.ok(p.x + p.w + 0.2 < x0 - 1 || p.x - p.w - 0.2 > x1 + 1 || p.z + p.l + 0.2 < z0 - 1 || p.z - p.l - 0.2 > z1 + 1, `planter ${p.x},${p.z} by ${x0},${z0}`); }
  const k = new Kit(); duffyIsland(k, () => 0); let tris = 0, bad = 0;
  for (const q of Object.values(k.finish())) { const P = q!.position, N = q!.normal, I = q!.index; for (let i = 0; i < I.length; i += 3) { tris++; const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((e) => P[b + e] - P[a + e]), v = [0, 1, 2].map((e) => P[c + e] - P[a + e]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...g) > 1e-7 && g[0] * N[a] + g[1] * N[a + 1] + g[2] * N[a + 2] <= 0) bad++; } }
  console.log(`# ${tris} triangles`); assert.equal(bad, 0); assert.ok(tris < 3000);
});
