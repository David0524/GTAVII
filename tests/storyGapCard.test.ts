/** The "later that week" offer: asked once, after the card and on waking, and never while something is going on. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { GapOffer, gapWords } from '../src/ui/storyGap';
const g = { date: '1974-07-04', minutes: 1230, mission: 'mission.x' };
test('it says how far off the day is', () => {
  assert.deepEqual(gapWords('1974-07-01', g), { when: 'Later that week', day: 'Thursday', date: 'July 4' });
  assert.equal(gapWords('1974-06-29', g).when, 'A few days later', 'over a weekend');
  assert.equal(gapWords('1974-07-03', g).when, 'The next day'); assert.equal(gapWords('1974-06-22', g).when, 'The following week'); assert.equal(gapWords('1974-06-15', g).when, 'A few weeks later');
  assert.equal(gapWords('1974-06-25', { ...g, date: '1974-06-25', minutes: 480 }).when, 'This morning'); assert.equal(gapWords('1974-06-25', { ...g, date: '1974-06-25', minutes: 1260 }).when, 'Tonight');
});
test('asked once when he is free, not again until he has slept', () => {
  const o = new GapOffer(() => g), run = (s: number, free = true) => { let hit = 0; for (let t = 0; t < s; t += 0.1) if (o.update(0.1, free)) hit++; return hit; };
  assert.equal(run(5), 0, 'nothing happened yet'); o.jobDone(); assert.equal(run(10, false), 0, 'the card, a chase'); assert.equal(run(5), 1); assert.equal(run(5), 0);
  o.notNow(g); o.jobDone(); assert.equal(run(5), 0, 'he said not now'); o.woke(); assert.equal(run(5), 1);
});
test('no gap, no question', () => { const o = new GapOffer(() => null); o.jobDone(); for (let i = 0; i < 100; i++) assert.equal(o.update(0.1, true), null); });
