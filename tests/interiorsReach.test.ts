/** Every story room can be walked to from its street door, with floor under its places (tools/interiors/reachRooms.ts). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const ROOT = path.resolve(import.meta.dirname, '..'), REF = 'origin/claude/sharp-maxwell-jnb6hr', local = fs.existsSync(path.join(ROOT, 'content/interiors.json'));
const ref = local ? [] : [REF], have = local || spawnSync('git', ['cat-file', '-e', `${REF}:content/interiors.json`], { cwd: ROOT }).status === 0;
test('every story room is reachable from the street', { skip: have ? false : 'narrative content not fetched' }, () => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'tools/interiors/reachRooms.ts', ...ref], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 });
  const bad = r.stdout.split('\n').filter((l) => /^BAD|NOT BUILT/.test(l));
  assert.equal(r.status, 0, bad.join('\n') || r.stderr.slice(-800));
});

/** The inside doors of the city's ordinary shops and halls: a back room or roof door that can't be used fails here (Dec 2026: a
 *  slab over every stairhead and shelves across one back door in five had gone unseen). A handful of 4 m deep lots can't fit a stair. */
test('back rooms and roofs of ordinary shops can be reached', () => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'tools/interiors/reachRooms.ts', '--shops', '23', '--only', 'none'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 });
  const bad = r.stdout.split('\n').filter((l) => / (true|false),(true|false) at /.test(l)), doors = [...r.stdout.matchAll(/, (\d+) inside doors/g)].reduce((a, m) => a + +m[1], 0);
  assert.ok(doors > 100, `only ${doors} doors looked at: ${r.stderr.slice(-400)}`); assert.ok(bad.length <= 2, bad.join('\n'));
});
