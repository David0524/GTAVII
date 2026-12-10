/** Door "Go in" steer (oversight 9.4): the use verb walks the lead through the opening. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '../src/shared/rapier';
import { Physics } from '../src/physics/Physics';
import { PlayerController } from '../src/player/PlayerController';
import { GROUPS } from '../src/shared/physicsGroups';
import type { Input } from '../src/input/Input';
import { doorWalk, findDoor } from '../src/engine/DoorSteer';

const stick = (mx: number, my: number) => ({ move: { x: mx, y: my }, isHeld: () => false, pressed: () => false } as unknown as Input);

/** a wall along x = 0 with a 1.0 m opening at z in [-0.5, 0.5]; the door's outside faces +x (yaw = -PI/2: (-sin, -cos) = (1, 0)) */
async function room(px: number, pz: number) {
  const ph = await Physics.create();
  ph.world.createCollider(RAPIER.ColliderDesc.cuboid(50, 0.5, 50).setTranslation(0, -0.5, 0).setCollisionGroups(GROUPS.world));
  ph.world.createCollider(RAPIER.ColliderDesc.cuboid(0.15, 2, 10).setTranslation(0, 1.5, 10.5).setCollisionGroups(GROUPS.world));
  ph.world.createCollider(RAPIER.ColliderDesc.cuboid(0.15, 2, 10).setTranslation(0, 1.5, -10.5).setCollisionGroups(GROUPS.world));
  const p = new PlayerController(ph, px, 0.05, pz, 0); p.active = true;
  for (let k = 0; k < 10; k++) { p.fixedUpdate(1 / 60, stick(0, 0), 0, false); ph.world.step(); }
  return { ph, p };
}
const door = { id: 'u1', x: 0, z: 0, yaw: -Math.PI / 2, locked: false };

test('doorWalk squares up on the lead\'s side and ends 1.3 m past the opening, both ways', () => {
  const inPts = doorWalk(door, { x: 1.5, z: 0.9 })!;
  assert.equal(inPts.length, 2);
  assert.ok(Math.abs(inPts[0].x - 0.5) < 1e-9 && Math.abs(inPts[0].z) < 1e-9);
  assert.ok(Math.abs(inPts[1].x + 1.3) < 1e-9);
  const outPts = doorWalk(door, { x: -1.2, z: 0 })!;
  assert.ok(outPts[outPts.length - 1].x > 1.2, 'from inside it walks out');
  assert.equal(doorWalk(door, { x: 5, z: 0 }), null, 'too far');
  assert.equal(doorWalk(door, { x: 0.5, z: 2.5 }), null, 'off to the side');
});

test('findDoor matches a unit id or its street door id, nearest first', () => {
  const recs = [{ id: 'u1', x: 0, z: 0 }, { id: 'u2', x: 1, z: 0 }, { id: 'u1', x: 150, z: 0 }];
  const f = (i: number, j: number) => (i === 0 && j === 0 ? recs : []);
  assert.equal(findDoor(f, 'u1:street', 10, 10)?.x, 0);
  assert.equal(findDoor(f, 'u2', 10, 10)?.x, 1);
  assert.equal(findDoor(f, 'u9', 10, 10), null);
});

test('a guided walk takes the lead from 0.9 m off-axis through a 1 m opening', async () => {
  const { ph, p } = await room(1.5, 0.9);
  p.guideTo(doorWalk(door, p.pos)!, 3);
  let k = 0; for (; k < 240 && p.guided; k++) { p.fixedUpdate(1 / 60, stick(0, 0), 0, false); ph.world.step(); }
  assert.ok(p.pos.x < -1.0, `inside: x ${p.pos.x.toFixed(2)} after ${(k / 60).toFixed(2)} s`);
  assert.ok(Math.abs(p.pos.z) < 0.3, `through the opening: z ${p.pos.z.toFixed(2)}`);
});

test('the stick takes over a guided walk at once; a shut door ends it instead of pushing forever', async () => {
  const a = await room(1.5, 0);
  a.p.guideTo(doorWalk(door, a.p.pos)!, 3);
  a.p.fixedUpdate(1 / 60, stick(0, 1), 0, false);
  assert.equal(a.p.guided, false);
  const b = await room(1.5, 0);
  b.ph.world.createCollider(RAPIER.ColliderDesc.cuboid(0.05, 2, 0.6).setTranslation(0, 1.5, 0).setCollisionGroups(GROUPS.world));
  b.ph.world.step();
  b.p.guideTo(doorWalk(door, b.p.pos)!, 3);
  let k = 0; for (; k < 240 && b.p.guided; k++) { b.p.fixedUpdate(1 / 60, stick(0, 0), 0, false); b.ph.world.step(); }
  assert.equal(b.p.guided, false);
  assert.ok(k < 150, `gave up after ${(k / 60).toFixed(2)} s`);
  assert.ok(b.p.pos.x > 0.3, 'stopped at the door');
});
