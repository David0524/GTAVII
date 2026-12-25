import test from 'node:test';
import assert from 'node:assert/strict';
import { Kit } from '../src/world/exteriors/kit';
import { bays, RAISED, PARAPET, SHEDS, shedPosts, sidewalkShed } from '../src/world/streets/sidewalkShed';
import { runs } from '../src/world/streets/siteFence';

for (const q of SHEDS) test(`${q.id}: a roof without gaps round the corners, room to walk under it, cheap from afar`, () => {
  const R = runs(q.line), B = bays(q); assert.equal(q.depth.length, R.length);
  R.forEach((r, i) => { const mine = B.filter((b) => b.run === i).sort((a, b) => a.s0 - b.s0); for (let k = 1; k < mine.length; k++) assert.ok(Math.abs(mine[k].s0 - mine[k - 1].s1) < 1e-6); assert.ok(mine[0].s0 <= 0 && mine[mine.length - 1].s1 >= r.len - 1e-6); });
  const P = shedPosts(q); for (let i = 0; i < P.length; i++) for (let k = 0; k < i; k++) assert.ok(Math.hypot(P[i].x - P[k].x, P[i].z - P[k].z) > 0.3);
  for (const p of P) { const d = Math.min(...R.map((r) => { const x = p.x - r.a[0], z = p.z - r.a[1], s = Math.min(r.len, Math.max(0, x * r.t[0] + z * r.t[1])); return Math.hypot(x - r.t[0] * s, z - r.t[1] * s); })); assert.ok(d > 1.7, `a post ${d.toFixed(2)} m from the wall`); }
  const tris = (near: boolean) => { const k = new Kit(); sidewalkShed(k, q, () => 0, near); let n = 0; for (const [key, a] of Object.entries(k.finish())) { n += a!.index.length / 3; for (let i = 1; i < a!.position.length; i += 3) assert.ok(Number.isFinite(a!.position[i]) && a!.position[i] > -0.02 && a!.position[i] < RAISED + PARAPET + 0.3, `${key} ${a!.position[i]}`); } return n; };
  const n = [tris(true), tris(false)]; console.log(`# ${q.id}: ${P.length} posts, ${n[0]} triangles near, ${n[1]} far`); assert.ok(n[0] < 24000 && n[1] < 8000);
});
