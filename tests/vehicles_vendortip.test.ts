import { test } from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three/webgpu';
import { VendorProps } from '../src/vehicles/props/VendorProps';
import { VENDOR_SPECS } from '../src/vehicles/props/vendorModels';

/** A cart as VendorProps stands it, without its pictures (those need a page). */
function stand(id: 'cart_hot_dog' | 'cart_pretzel' | 'cart_coffee', y = 0) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), props = new VendorProps(world, new THREE.Group(), 'low'), spec = VENDOR_SPECS[id];
  world.createCollider(RAPIER.ColliderDesc.cuboid(20, 0.1, 20).setTranslation(0, y - 0.1, 0));
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.4).setAngularDamping(0.6).setTranslation(0, y, 0));
  const collider = world.createCollider(RAPIER.ColliderDesc.cuboid(spec.w / 2, spec.h / 2, spec.l / 2).setTranslation(0, spec.h / 2, 0).setFriction(0.25).setMass(spec.mass), body);
  const it = { view: { id: 'c', prop: id }, spec, body, collider, object: new THREE.Group(), kinematic: false, hitLock: false, tipped: false, spilled: 0, hitCooldown: 0 };
  (props as unknown as { items: Map<string, unknown> }).items.set('c', it);
  const up = () => { const r = body.rotation(); return new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w)); };
  return { world, props, body, up };
}

test('a cart tipped on foot goes down on its side, away from whoever pushed, and spills', async () => {
  await RAPIER.init();
  for (const id of ['cart_hot_dog', 'cart_pretzel', 'cart_coffee'] as const) for (const side of [-1, 1]) {
    const { world, props, up } = stand(id);
    for (let i = 0; i < 30; i++) world.step();
    assert.ok(up().y > 0.99, `${id} stands`);
    props.tip('c', { x: side, z: 0.2 });
    for (let i = 0; i < 180; i++) world.step();
    assert.ok(up().y < 0.55, `${id} from ${side}: up ${up().y.toFixed(2)}`);
    assert.ok(up().x * side < 0, `${id} falls away`);
    assert.ok(props.liveGoods > 0, `${id} spills`);
  }
});

test('the ground under a cart is found on a hill and under a deck', async () => {
  await RAPIER.init();
  const { world, props } = stand('cart_hot_dog', 14);
  world.createCollider(RAPIER.ColliderDesc.cuboid(5, 0.1, 5).setTranslation(0, 19, 0));
  world.step();
  props.landAt = () => 13.9;
  const y = (props as unknown as { ground(x: number, z: number): number }).ground(3, 3);
  assert.ok(Math.abs(y - 14) < 0.02, `ground ${y}`);
});
