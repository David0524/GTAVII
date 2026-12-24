/** Vehicles: crashes into the city's collision (one big trimesh) must damage the car like a box wall.
 * Rapier compat 0.21 reads back zero contact impulses on trimesh pairs; physics.ts falls back to the
 * velocity lost against the contact normal. A kerb strike must not count as a crash. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
function stubDom() {
  if (typeof (globalThis as { document?: unknown }).document !== 'undefined') return;
  const ctx: unknown = new Proxy({}, { get: (_t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (_x: number, _y: number, w = 1, h = 1) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }) : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} }) : () => undefined, set: () => true });
  const el = () => ({ width: 1, height: 1, style: {}, getContext: () => ctx, addEventListener() {}, removeEventListener() {}, setAttribute() {}, toDataURL: () => '' });
  (globalThis as Record<string, unknown>).document = { createElement: el, createElementNS: () => el() };
}
test('trimesh wall = box wall; kerbs do not damage', async () => {
  const res: Record<string, { evs: [number, number][]; front: number; right: number; left: number }> = {};
  stubDom();
  const RAPIER = (await import('@dimforge/rapier3d-compat')).default; await RAPIER.init();
  const THREE = await import('three/webgpu');
  const { Vehicle } = await import('../src/vehicles/Vehicle.ts');
  const { MODEL_BY_ID } = await import('../src/vehicles/models.ts');
  const { getAsset, variantOf } = await import('../src/vehicles/assets.ts');
  const spec = MODEL_BY_ID.get('bancroft')!, variant = variantOf(spec, 3);
  for (const kind of ['kerbBox', 'kerbTri', 'wallTri', 'wallBox']) {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    world.createCollider(RAPIER.ColliderDesc.cuboid(200, 0.1, 200).setTranslation(0, -0.1, 0));
    if (kind === 'wallBox') world.createCollider(RAPIER.ColliderDesc.cuboid(5, 1, 30).setTranslation(55, 1, 30));
    else if (kind === 'kerbBox') world.createCollider(RAPIER.ColliderDesc.cuboid(5, 0.075, 30).setTranslation(55, 0.075, 30));
    else {
      // a box as a trimesh (as the city's collision is): kerb 0.15 high, or a 2 m wall
      const h = kind === 'kerbTri' ? 0.15 : 2, x0 = 50, x1 = 60, z0 = 0, z1 = 60;
      const v = new Float32Array([x0,0,z0, x1,0,z0, x1,0,z1, x0,0,z1, x0,h,z0, x1,h,z0, x1,h,z1, x0,h,z1]);
      const i = new Uint32Array([0,2,1,0,3,2, 4,5,6,4,6,7, 0,1,5,0,5,4, 1,2,6,1,6,5, 2,3,7,2,7,6, 3,0,4,3,4,7]);
      world.createCollider(RAPIER.ColliderDesc.trimesh(v, i));
    }
    const car = new Vehicle(world, new THREE.Scene(), getAsset(spec, variant), variant, { x: 40, y: 0.3, z: 30, yaw: -Math.PI / 2 }, 'medium');
    const evs: unknown[] = []; car.on('impact', (e: { severity: number; speedChange: number }) => evs.push([e.severity, +e.speedChange.toFixed(1)]));
    const step = () => { car.setInput({ throttle: 0, brake: 0, steer: 0, handbrake: false }); car.update(1 / 60); world.step(); };
    for (let k = 0; k < 30; k++) step();
    car.body.setLinvel({ x: 13, y: 0, z: 0 }, true);
    const sp: number[] = [];
    let maxJ = 0;
    const ph = (car as unknown as { physics: { colliders: InstanceType<typeof RAPIER.Collider>[] } }).physics;
    for (let k = 0; k < 120; k++) { step(); maxJ = Math.max(maxJ, (car as unknown as { contact: { impulse: number } }).contact.impulse); if (k % 10 === 0) { const l = car.body.linvel(), t = car.body.translation(); sp.push(+Math.hypot(l.x, l.z).toFixed(1), +t.x.toFixed(1)); } }
    res[kind] = { evs: evs as [number, number][], front: car.zones.front, left: car.zones.left, right: car.zones.right };
    car.dispose();
  }
  assert.equal(res.wallBox.evs.length, 1);
  assert.deepEqual(res.wallTri.evs, res.wallBox.evs, `trimesh ${JSON.stringify(res.wallTri.evs)} vs box ${JSON.stringify(res.wallBox.evs)}`);
  assert.ok(Math.abs(res.wallTri.front - res.wallBox.front) < 0.05 && res.wallTri.front > 0.5, `front zone ${res.wallTri.front} vs ${res.wallBox.front}`);
  for (const k of ['kerbBox', 'kerbTri']) assert.equal(res[k].evs.length, 0, `${k}: ${JSON.stringify(res[k].evs)}`);
});
