/** The stretches of building shell that cross a story room (public/data/interiors/cuts.json) are baked and answer per wall edge. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { setWallCuts, wallCuts } from '../src/interiors/wallCuts';
import { buildChunk } from '../src/world/meshBuilder';
const ROOT = path.resolve(import.meta.dirname, '..');
test('cuts.json matches the rooms and the buildings', () => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'tools/interiors/bakeCuts.ts', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr.slice(-400));
});
test('the wall across the Shamrock Rail is left out of both buildings it belongs to', () => {
  setWallCuts(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/cuts.json'), 'utf8')));
  for (const id of [1562, 2380]) for (const [a, b] of [[-840, -862], [-862, -840]]) { const q = wallCuts(id, a, -650.04, b, -650.04); assert.ok(q.some((c) => c.s1 - c.s0 > 6.5 && c.y1 - c.y0 > 3), `building ${id}: ${JSON.stringify(q)}`); }   // (Abend Bail crosses the same wall further along)
  assert.equal(wallCuts(1562, -840, -657, -862, -657).length, 0, 'the street wall stays');
});
test('a roof with a story stairhead in it is open there, and only there', () => {
  setWallCuts({ v: 1, b: {}, r: { 7: [[-3, -3, 3, -3, 3, 3, -3, 3]] } }); const ring = Float32Array.from([-10, -10, 10, -10, 10, 10, -10, 10]);
  const data = { i: 0, j: 0, buildings: [{ id: 7, year: 1920, use: 0, style: 0, floors: 3, flags: 0, height: 12, minHeight: 0, rings: [ring] }], ground: [], pois: [], paint: [], doors: [] }, m = buildChunk(data as never, 200, () => 0, 0, { oz: 0, openings: () => [] } as never).buildings;
  const up = (x: number, z: number) => { let n = 0; for (let t = 0; t < m.index.length; t += 3) { const q = [0, 1, 2].map((k) => [m.position[m.index[t + k] * 3], m.position[m.index[t + k] * 3 + 1], m.position[m.index[t + k] * 3 + 2]]); if (q.some((v) => v[1] < 5) || new Set(q.map((v) => v[1])).size > 1) continue; const s = (a: number[], b: number[]) => (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0]), d = [s(q[0], q[1]), s(q[1], q[2]), s(q[2], q[0])]; if (d.every((v) => v > 0) || d.every((v) => v < 0)) n++; } return n; };
  assert.equal(up(0.3, 0.2), 0, 'open at the stairhead'); assert.equal(up(7.1, 6.3), 1, 'roof beside it'); setWallCuts({ v: 1, b: {} });
});
