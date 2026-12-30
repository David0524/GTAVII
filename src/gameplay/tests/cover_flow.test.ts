import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

/** a car-sized low cover at the origin's +z side, a newsstand to the east */
function street() {
  const r = rig();
  r.g.addCover('car', [0, 0.65, 2.5], [0.9, 0.65, 2.3], 0); // a 1974 sedan stands about 1.3 m
  r.g.addCover('stand', [5, 1.1, 2.5], [1.0, 1.1, 0.6], 0);
  r.pos[0] = 1.6; r.pos[2] = 2.5; // beside the car's +x face
  return r;
}

test('snap reads the threat: with a gunman to the east you land on the side of the car that shields you', () => {
  const r = street();
  r.g.spawnCombatant({ id: 'gun', faction: 'hood', squad: 's', pos: [15, 0, 2.5], yaw: Math.PI / 2, weapon: 'weapon.pistol' });
  r.g.ai.alert('gun', [r.pos[0], r.pos[2]], 'player');
  r.pos[0] = 0; r.pos[2] = 5.2; // at the car's end, equally near both long sides
  const c = r.g.toggleCover()!;
  assert.ok(c, 'in cover');
  assert.ok(c.nx < -0.9, `the west face (normal ${c.nx.toFixed(2)}), away from the gunman`);
  assert.equal(r.g.coverState()!.height, 'low');
});

test('slide along the car, round its corner, then cover to cover to the newsstand', () => {
  const r = street();
  const c = r.g.toggleCover()!;
  assert.ok(c.nx > 0.9, 'the east face');
  let steps = 0, at = c;
  // slide right (+1): facing the east face you look west, so right runs toward -z; keep going until the corner
  while (steps < 10) { const q = r.g.coverSlide(1); if (!q) break; steps++; if (Math.abs(q.nx - at.nx) > 0.1) { at = q; break; } at = q; }
  assert.ok(steps >= 2, `slid ${steps}`);
  assert.ok(Math.abs(at.nx) < 0.1, 'round the corner onto the end face');
  // back to the east face and dash for the newsstand
  r.g.toggleCover(); r.pos[0] = 1.6; r.pos[2] = 2.5; r.g.toggleCover();
  const target = r.g.coverSwapTarget([1, 0]);
  assert.ok(target && target.obj === 'stand', 'the newsstand is the next cover east');
  assert.equal(r.g.takeCoverAt(target!.id), null, "not until you've run there");
  r.pos[0] = target!.x; r.pos[2] = target!.z;
  assert.equal(r.g.takeCoverAt(target!.id)!.obj, 'stand');
  assert.equal(r.g.coverState()!.height, 'high');
});

test('he walks off, or climbs up from it: no longer in cover, and he may fire again', () => {
  const r = street(); assert.ok(r.g.toggleCover()); r.g.update(0.05); assert.ok(r.g.pc.cover, 'beside the car');
  r.pos[1] = 3; r.g.update(0.05); assert.equal(r.g.pc.cover, null, 'up a ladder'); r.pos[1] = 0;
  assert.ok(r.g.toggleCover()); r.pos[0] = 9; r.g.update(0.05); assert.equal(r.g.pc.cover, null, 'eight metres off');
});
