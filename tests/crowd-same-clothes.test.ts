/** The people in the game's files wear what the near ring puts on them (tools/crowd/bake/match.ts; the full check, colours too, runs at the bake). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('the first 40 baked people have the outline of their near body', () => {
  const r = spawnSync('npx', ['tsx', 'tools/crowd/bake/match.ts', 'public/characters/crowd', '-', '--most', '40'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
