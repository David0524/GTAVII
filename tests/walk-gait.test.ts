/** People, not marchers: thigh and knee angles of the walk (oversight on board 163), and no leg through a crowd woman's dress. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const run = (args: string[]) => execFileSync('npx', ['tsx', ...args], { encoding: 'utf8', maxBuffer: 1e8 });

test('the walk keeps to human leg angles and its feet hold the ground', () => {
  const out = run(['tools/characters/gait-angles.ts', '--seeds', '1,20', '--speeds', '1.05,1.3,1.6']);
  const rows = [...out.matchAll(/^IK .*$/gm)].flatMap((l) => [...l[0].matchAll(/(-?\d+)\.\.(-?\d+) knee (\d+) slide (-?\d+)%/g)]);
  assert.equal(rows.length, 6, out);
  for (const [t, back, fwd, knee, slide] of rows) assert.ok(+fwd <= 42 && +back >= -38 && +knee <= 75 && Math.abs(+slide) <= 2, t);
});
test('no leg through the skirts of the near ring', () => {
  const out = run(['tools/characters/skirt-poke.ts', '--n', '16']);
  const near = [...out.matchAll(/near .*poking peds (\d+)/g)]; assert.ok(near.length >= 2, out);
  for (const m of near) assert.equal(+m[1], 0, m[0]);
});
