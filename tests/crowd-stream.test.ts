/** The crowd's people are fetched a few before play and the rest after it, nearest first, each once, two at a time. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BakedPool } from '../src/characters/crowd/bakedPool';
import { sameSide, farthest } from '../src/characters/crowd/casting';

test('a few before play, the others after, whoever is nearest first', async () => {
  const p = new BakedPool('', {} as never), q = p as unknown as { fetchPerson(k: number): Promise<{ k: number }>; people: { i: number }[] }; q.people = Array.from({ length: 30 }, (_, i) => ({ i })) as never;
  const got: number[] = []; let busy = 0, most = 0; q.fetchPerson = async (k) => { most = Math.max(most, ++busy); await new Promise((r) => setTimeout(r, 1)); busy--; if (k === 7) throw new Error('lost'); got.push(k); return { k }; };
  const warn = console.warn; console.warn = () => {}; const settle = async () => { for (let i = 0; i < 40; i++) { p.stream(most ? limit : limit, (l) => l[l.length - 1]); await new Promise((r) => setTimeout(r, 2)); } }; let limit = 10;
  await settle(); assert.equal(got.length, 9, 'the first person came with open()'); assert.equal(got[0], 29);
  limit = Infinity; await settle(); console.warn = warn; assert.equal(new Set(got).size, 28); assert.equal(got.length, 28); assert.ok(!got.includes(0) && !got.includes(7)); assert.ok(most <= 2, `${most} at once`);
});
test('a copy goes round the corner rather than down the same sidewalk', () => {
  assert.ok(sameSide(2, 90) && sameSide(-120, 1) && !sameSide(20, 40) && !sameSide(1, 200));
  // person 1 is 70 m on along this sidewalk, person 2 as far away round the corner
  assert.equal(farthest([1, 2], 0, 0, 0, 0, [{ want: 1, x: 0, y: 0, z: 70 }, { want: 2, x: 45, y: 0, z: 54 }], () => null), 2);
});
