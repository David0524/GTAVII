import { test } from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '../src/shared/rapier';
import { Physics } from '../src/physics/Physics';

// Physics steps the pipeline without Rapier's per-step JS map resync (perf). The simulation must be identical to
// world.step(), and the JS-side body/collider maps must stay in sync through creates and removes.
test('raw pipeline step matches world.step() and keeps the JS maps in sync', async () => {
  const a = await Physics.create(), b = await Physics.create();
  const build = (p: Physics) => {
    const w = p.world;
    w.createCollider(RAPIER.ColliderDesc.cuboid(20, 0.5, 20));
    const bodies = [0, 1, 2].map((k) => {
      const rb = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(k * 1.5, 3 + k, 0).setAngvel({ x: 0.3 * k, y: 1, z: 0 }));
      w.createCollider(RAPIER.ColliderDesc.ball(0.4), rb); return rb;
    });
    return bodies;
  };
  const ba = build(a), bb = build(b);
  for (let i = 0; i < 240; i++) {
    a.update(1 / 60, () => undefined);
    b.world.step();
    if (i === 100) { a.world.removeRigidBody(ba[1]); b.world.removeRigidBody(bb[1]); }
    if (i === 150) { for (const p of [a, b]) p.world.createCollider(RAPIER.ColliderDesc.cuboid(0.5, 0.5, 0.5).setTranslation(3, 0.5, 0)); }
  }
  for (const k of [0, 2]) {
    const pa = ba[k].translation(), pb = bb[k].translation();
    assert.deepEqual([pa.x, pa.y, pa.z], [pb.x, pb.y, pb.z]);
  }
  const count = (p: Physics) => { let c = 0, r = 0; p.world.forEachCollider(() => c++); p.world.forEachRigidBody(() => r++); return [c, r]; };
  assert.deepEqual(count(a), count(b));
  assert.deepEqual(count(a), [4, 2]);
});
