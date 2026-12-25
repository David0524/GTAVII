/** The stretches of building shell that cross a story room (public/data/interiors/cuts.json) are baked and answer per wall edge. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { setWallCuts, wallCuts } from '../src/interiors/wallCuts';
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
