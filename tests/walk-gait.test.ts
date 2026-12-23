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
test('no skin through the tops of the near ring, and none of the mid ring\'s gaping holes', () => {
  const out = run(['tools/characters/top-poke.ts', '--n', '40']);
  const rows = (lod: number) => [...(out.split(`LOD ${lod}:`)[1] ?? '').split('LOD ')[0].matchAll(/points mean ([\d.]+) max (\d+)/g)].map((m) => +m[2]);
  assert.ok(rows(1).length && rows(2).length, out);
  // (near: a few points on an open jacket's edge; mid, bare armholes count too. Before: near up to 11, mid up to 463)
  assert.ok(Math.max(...rows(1)) <= 9, out); assert.ok(Math.max(...rows(2)) <= 70, out);
});
test('an actor carried along cutscene marks walks them: same leg angles, feet on the ground', () => {
  // (as a looping clip the feet skated at the actor's speed, and with ground under it the locked feet trailed 70-85 degrees behind)
  const out = run(['tools/characters/gait-angles.ts', '--marks', '--seeds', '1,20', '--speeds', '1.0,1.3']);
  const rows = [...out.matchAll(/^IK .*$/gm)].flatMap((l) => [...l[0].matchAll(/(-?\d+)\.\.(-?\d+) knee (\d+) slide (-?\d+)%/g)]);
  assert.equal(rows.length, 4, out);
  for (const [t, back, fwd, knee, slide] of rows) assert.ok(+fwd <= 42 && +back >= -38 && +knee <= 75 && Math.abs(+slide) <= 2, t);
});
test('an upper-body clip plays over the walk, not instead of it', async () => {
  const src = (await import('node:fs')).readFileSync('src/characters/anim/authored.ts', 'utf8');
  assert.match(src, /name: 'cs\.m01\.mayhew_wave'[^\n]*mask: MASKS\.upper/);
  const out = run(['tools/characters/gait-angles.ts', '--marks', '--over', 'cs.m01.mayhew_wave', '--seeds', '1', '--speeds', '1.0']);
  const m = /^IK .*?(-?\d+)\.\.(-?\d+) knee (\d+) slide (-?\d+)%/m.exec(out); assert.ok(m && +m[1] >= -38 && +m[3] >= 50 && Math.abs(+m[4]) <= 2, out);
});
