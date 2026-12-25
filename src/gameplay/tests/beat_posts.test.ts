import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { BEAT_POSTS } from '../index';

/** A stand-in for the engine's corner resolver: avenues run north–south (x), streets east–west (z = -80 per block from 23rd). */
const AVE: Record<string, number> = { '8th Ave': -600, '7th Ave': -450, '6th Ave': -300, Broadway: -200, '5th Ave': -150 };
function resolve(corner: string) {
  const ave = Object.keys(AVE).find((a) => corner.includes(a)); const st = corner.match(/(\d+)(st|nd|rd|th) St/);
  if (!ave || !st) return null;
  return { x: AVE[ave], z: -(Number(st[1]) - 23) * 80 };
}

test('beat posts: nine men on foot, four on the squares and five walking the avenues; unknown corners are skipped', () => {
  const r = rig();
  const got = r.g.registerBeatPosts(resolve);
  assert.equal(got.length, BEAT_POSTS.length);
  assert.equal(got.filter((b) => b.beat === 0 || b.beat === 1).length, 4, 'four fixed posts');
  assert.equal(got.filter((b) => b.beat >= 2).length, 5, 'five walking beats');
  for (const b of got) assert.equal(r.g.policeSys.units.get(b.unit)!.kind, 'foot');
  const none = rig().g.registerBeatPosts(() => null);
  assert.equal(none.length, 0, 'nothing placed when nothing resolves');
});

test('a walking beat goes out to the far end and comes back; a fixed post stays on its corner', () => {
  const r = rig();
  r.pos[0] = 5000; r.pos[2] = 5000; // the player far away: nothing to react to
  const got = r.g.registerBeatPosts(resolve);
  const walker = r.g.policeSys.units.get(got.find((b) => b.name.startsWith('8th Ave'))!.unit)!;
  const post = r.g.policeSys.units.get(got.find((b) => b.name === 'Herald Square post')!.unit)!;
  const [x0, z0] = [post.x, post.z];
  const far = walker.beat!.at(-1)!;
  let reached = false, back = false;
  for (let t = 0; t < 2000 && !back; t += 0.5) {
    r.step(0.5, 0.5);
    if (!reached && Math.hypot(walker.x - far[0], walker.z - far[1]) < 3) reached = true;
    if (reached && Math.hypot(walker.x - walker.beat![0][0], walker.z - walker.beat![0][1]) < 3) back = true;
  }
  assert.ok(reached, 'walked to 42nd'); assert.ok(back, 'and back to 34th');
  assert.ok(Math.hypot(post.x - x0, post.z - z0) < 15, 'the post cop strolls round his corner');
});
