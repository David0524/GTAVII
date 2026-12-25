import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('no generated shop, lobby or stair runs into a story room', () => {
  const r = spawnSync('npx', ['tsx', 'tools/interiors/clearHeroes.ts', '--check'], { encoding: 'utf8', cwd: new URL('..', import.meta.url).pathname });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
