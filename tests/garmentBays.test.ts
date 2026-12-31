import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { heightAt, setTerrainData } from '../src/shared/terrain';
import { buildHeroBuilding } from '../src/world/exteriors/facade';
import { AREA_BUILDINGS, LOADING_BAYS } from '../src/world/exteriors/garment';

// Sim's racks roll through these doors: each steel sill lies on the pavement in front of it, whatever the slope, and the opening is wide and high enough.
setTerrainData(fs.readFileSync('public/data/terrain.bin').buffer as ArrayBuffer);
for (const b of LOADING_BAYS) test(`${b.id}: level with the sidewalk`, () => {
  const near = (f: { a: [number, number]; b: [number, number] }) => { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]); return Math.abs((b.x - f.a[0]) * (f.b[1] - f.a[1]) - (b.z - f.a[1]) * (f.b[0] - f.a[0])) / L < 0.1; };
  const s = Object.values(AREA_BUILDINGS).find((q) => q.gameId === b.gameId && !q.lift && q.faces.some((f) => f.freight?.length && near(f)))!; assert.ok(s, 'its front is built');
  const seat = s.seat ?? s.faces.flatMap((f) => [f.a, f.b]), oy = seat.reduce((n, p) => n + heightAt(p[0], p[1]), 0) / seat.length + 0.15, g = heightAt(b.x - Math.sin(b.yaw) * 0.4, b.z - Math.cos(b.yaw) * 0.4) + 0.15;
  const P = buildHeroBuilding(s, oy, { lod: 1, bays: () => null }).kit.finish().roofkit!; let y = 1e9;
  for (let i = 0; i < P.position.length; i += 3) if (P.normal[i + 1] > 0.9 && Math.hypot(P.position[i] - b.x, P.position[i + 2] - b.z) < b.width / 2 + 0.3) y = Math.min(y, P.position[i + 1]);
  assert.ok(Math.abs(y - g) < 0.03, `sill ${(y - g).toFixed(3)} m off the pavement`);
  assert.ok(b.width >= 1.6 && oy + s.floors[0].h - 1 - g > 2.3, 'room for a rack');
});
