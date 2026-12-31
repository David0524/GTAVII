import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import RAPIER from '@dimforge/rapier3d-compat';
import { FORECOURT, raisedAt, FRONT_SOLIDS, frontBoxes, frontOpen, frontPosts, openShell, type Box } from '../src/world/frontSolids';
import { applyHeroCuts, type Rect } from '../src/world/heroCut';
import { buildChunk } from '../src/world/meshBuilder';
import { readChunk } from '../src/shared/chunkFormat';
import { heightAt, setTerrainData } from '../src/shared/terrain';

const buf = (p: string) => { const b = readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const put = (w: RAPIER.World, l: Box[]) => { for (const b of l) { const cy = Math.cos(b.yaw / 2), sy = Math.sin(b.yaw / 2), cp = Math.cos(b.pitch / 2), sp = Math.sin(b.pitch / 2); w.createCollider(RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x, b.y, b.z).setRotation({ w: cy * cp, x: cy * sp, y: sy * cp, z: -sy * sp })); } };
const down = (w: RAPIER.World, x: number, y: number, z: number) => { const h = w.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 60, true); return h ? y - h.timeOfImpact : null; };

test('a front that is not in the build leaves nothing in the street', () => {
  const live = FORECOURT.live; FORECOURT.live = false; // (the forecourt has its own switch, below)
  try { assert.equal(frontBoxes(() => false, () => 0).length + frontPosts(() => false, () => 0).length + frontOpen(() => false).length, 0); } finally { FORECOURT.live = live; }
});
test('the Post Office steps rise evenly from the sidewalk to the portico', async () => {
  await RAPIER.init(); const w = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); put(w, frontBoxes((id) => id === 'post_front', () => 0)); w.step();
  const at = (x: number) => down(w, x, 20, -740)!;
  assert.ok(Math.abs(at(-899.1) + 2.67) < 0.05); assert.ok(Math.abs(at(-903.7) - 0.095) < 0.05); assert.ok(Math.abs(at(-908.3) - 2.86) < 0.05); assert.ok(Math.abs(at(-911) - 2.89) < 0.01);
  assert.equal(down(w, -898, 20, -740), null); w.free();
});
test('1411 Broadway: one walks in under the house as far as the glass, between the columns, on firm ground', async () => {
  await RAPIER.init(); setTerrainData(buf('public/data/terrain.bin')); const w = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), has = (id: string) => id === 'bw1411_plaza', open = frontOpen(has);
  for (const [i, j] of [[-3, -7], [-3, -8], [-4, -7]]) {
    const ox = (i + 0.5) * 200, oz = (j + 0.5) * 200, m = buildChunk(readChunk(buf(`public/data/chunks/${i}_${j}.bin`)), 200, (x, z) => heightAt(ox + x, oz + z), ox, { oz }), P = (x: Float32Array) => x.map((v, k) => (k % 3 === 0 ? v + ox : k % 3 === 2 ? v + oz : v));
    const street: Rect = [-525.5, -524.8, -1362.72, -1328.9], cut = applyHeroCuts(m, [{ id: 'bw1411_plaza', rects: [street], detailRects: [] }], ox, oz).shell;
    for (const g of [m.buildings, m.ground]) if (g.index.length) w.createCollider(RAPIER.ColliderDesc.trimesh(P(g.position), g.index));
    if (cut) { const ix = openShell(cut.position, cut.index, open, ox, oz); if (ix.length) w.createCollider(RAPIER.ColliderDesc.trimesh(P(cut.position), ix)); }
  }
  put(w, frontBoxes(has, heightAt)); w.step();
  const walk = (z: number) => { const g = heightAt(-522, z) + 0.15, h = w.castRay(new RAPIER.Ray({ x: -521, y: g + 1.2, z }, { x: -1, y: 0, z: 0 }), 30, true); return h ? -521 - h.timeOfImpact : null; };
  assert.ok(Math.abs(walk(-1343)! + 529.65) < 0.05, `between columns: ${walk(-1343)}`); assert.ok(Math.abs(walk(-1345.81)! + 525.2) < 0.05, `column: ${walk(-1345.81)}`);
  for (const z of [-1332, -1343, -1359]) { const y = down(w, -527.5, heightAt(-527.5, z) + 3, z)!; assert.ok(Math.abs(y - heightAt(-527.5, z) - 0.17) < 0.25, `floor at ${z}: ${y}`); }
  w.free();
});
test('every box has a size', () => { for (const s of Object.values(FRONT_SOLIDS)) for (const b of s.boxes?.(() => 0) ?? []) assert.ok(b.hx > 0 && b.hy > 0 && b.hz > 0); });

test("Two Penn's forecourt: the ground one walks on follows exteriors' plan on the real slope of Seventh, and nothing stands there while it is off", async () => {
  await RAPIER.init(); setTerrainData(buf('public/data/terrain.bin')); const live = FORECOURT.live; FORECOURT.live = false; assert.equal(frontBoxes(() => false, heightAt).length, 0); assert.equal(raisedAt(-640, -740, heightAt), null);
  FORECOURT.live = true; try {
    const P = JSON.parse(readFileSync('docs/exteriors/raised_ground.json', 'utf8')).places[0] as { sidewalkX: number; walk: { what: string; x: number[]; z: number[]; h: number }[]; solid: { x: number[]; z: number[]; h: number }[] }, w = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); put(w, frontBoxes(() => false, heightAt)); w.step();
    for (const [list, tol] of [[P.walk, 0.17], [P.solid, 0.1]] as const) for (const r of list) for (const u of [0.1, 0.5, 0.9]) for (const v of [0.05, 0.5, 0.95]) {
      const x = r.x[0] + (r.x[1] - r.x[0]) * u, z = r.z[0] + (r.z[1] - r.z[0]) * v, want = heightAt(P.sidewalkX, z) + 0.15 + r.h, got = down(w, x, want + 5, z); if (list === P.walk && P.solid.some((q) => x >= q.x[0] && x <= q.x[1] && z >= q.z[0] && z <= q.z[1])) continue;
      assert.ok(got !== null && Math.abs(got - want) < tol, `${x.toFixed(2)}, ${z.toFixed(2)}: ${got}, wanted ${want}`);
      if (list === P.walk) assert.ok(Math.abs(raisedAt(x, z, heightAt)! - got) < 0.06, `people at ${x.toFixed(2)}, ${z.toFixed(2)}`); }
    let last = down(w, -626, 30, -743) ?? heightAt(-625.4, -743) + 0.15; for (let x = -626.1; x > -644; x -= 0.05) { const y = down(w, x, 30, -743) ?? last; assert.ok(Math.abs(y - last) < 0.05, `a jump of ${(y - last).toFixed(2)} m at ${x.toFixed(2)}`); last = y; } w.free();
  } finally { FORECOURT.live = live; }
});
