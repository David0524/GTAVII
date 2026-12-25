import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import RAPIER from '@dimforge/rapier3d-compat';
import { FRONT_SOLIDS, frontBoxes, frontOpen, frontPosts, openShell, type Box } from '../src/world/frontSolids';
import { applyHeroCuts, type Rect } from '../src/world/heroCut';
import { buildChunk } from '../src/world/meshBuilder';
import { readChunk } from '../src/shared/chunkFormat';
import { heightAt, setTerrainData } from '../src/shared/terrain';

const buf = (p: string) => { const b = readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const put = (w: RAPIER.World, l: Box[]) => { for (const b of l) { const cy = Math.cos(b.yaw / 2), sy = Math.sin(b.yaw / 2), cp = Math.cos(b.pitch / 2), sp = Math.sin(b.pitch / 2); w.createCollider(RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x, b.y, b.z).setRotation({ w: cy * cp, x: cy * sp, y: sy * cp, z: -sy * sp })); } };
const down = (w: RAPIER.World, x: number, y: number, z: number) => { const h = w.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 60, true); return h ? y - h.timeOfImpact : null; };

test('a front that is not in the build leaves nothing in the street', () => {
  assert.equal(frontBoxes(() => false, () => 0).length + frontPosts(() => false, () => 0).length + frontOpen(() => false).length, 0);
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
