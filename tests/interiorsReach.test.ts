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
