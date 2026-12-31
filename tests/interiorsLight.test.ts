/** The traced light of a story room (public/data/interiors/light) was made for the room as it stands now; a moved or changed piece means a new trace. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const ROOT = path.resolve(import.meta.dirname, '..');
for (const id of Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/interiors/roomLight.json'), 'utf8')))) test(`the traced light fits ${id}`, () => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'tools/interiors/bakeRooms.ts', id, '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr.slice(-400));
});
