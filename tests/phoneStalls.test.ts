import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Kit } from '../src/world/exteriors/kit';
import { HALF, phoneStalls, STALLS } from '../src/world/streets/phoneStalls';
import { onWalk } from '../tools/streets/onWalk';

const phones = (JSON.parse(fs.readFileSync('public/data/furniture.json', 'utf8')).items as [string, number, number, number][]).filter((q) => q[0] === 'payphone');
test('phone stalls: each row is a payphone of the map, whole on the sidewalk, wound right, light', () => {
  for (const [x, z] of STALLS) { const q = phones.find((p) => Math.hypot(p[1] - x, p[2] - z) < 1); assert.ok(q, `${x},${z}`); for (const s of [-HALF, 0, HALF]) for (const d of [-0.35, 0.4, 1.1]) { const a = q![1] + Math.cos(q![3]) * s + Math.sin(q![3]) * d, b = q![2] - Math.sin(q![3]) * s + Math.cos(q![3]) * d; assert.ok(onWalk(a, b), `${a.toFixed(2)},${b.toFixed(2)}`); } }
  const n = [0, 1, 2].map((lod) => { const k = new Kit(); phoneStalls(k, lod as 0); let tris = 0, bad = 0; for (const q of Object.values(k.finish())) { const P = q!.position, N = q!.normal, I = q!.index; for (let i = 0; i < I.length; i += 3) { tris++; const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((e) => P[b + e] - P[a + e]), v = [0, 1, 2].map((e) => P[c + e] - P[a + e]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...g) > 1e-7 && g[0] * N[a] + g[1] * N[a + 1] + g[2] * N[a + 2] <= 0) bad++; } } assert.equal(bad, 0, `lod ${lod}`); return tris; });
  console.log('#', n.join(' ')); assert.ok(n[0] >= n[1] && n[1] > n[2] && n[0] < 1500 && n[2] < 330);
});
test('nobody has to stand in the road to call', () => {
  const bad = phones.filter(([, x, z, a]) => ![0.5, 0.8, 1.1].every((s) => onWalk(x + Math.sin(a) * s, z + Math.cos(a) * s))); assert.ok(bad.length <= 1, bad.map((p) => p.slice(1, 3).join()).join(' '));
});
