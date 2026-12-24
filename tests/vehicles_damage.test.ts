/** Vehicles: damage at three severity steps (round 3), headless. A car is driven into a fixed wall at
 * three speeds; the per-vehicle 'impact' event (ENGINE_REQUESTS #17) must carry severity 1, 2 and 3 once
 * per blow, and the parts must follow the steps (bumper hangs at 2, comes off at 3; the hood stays on). */
import { test } from 'node:test';
import assert from 'node:assert/strict';

/** Just enough DOM for the vehicle's canvas-drawn textures (decals, dial face, scuffs) to build headless. */
function stubDom() {
  if (typeof (globalThis as { document?: unknown }).document !== 'undefined') return;
  const ctx: unknown = new Proxy({}, {
    get: (_t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (_x: number, _y: number, w = 1, h = 1) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h })
      : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} }) : () => undefined,
    set: () => true,
  });
  const el = () => ({ width: 1, height: 1, style: {}, getContext: () => ctx, addEventListener() {}, removeEventListener() {}, setAttribute() {}, toDataURL: () => '' });
  (globalThis as Record<string, unknown>).document = { createElement: el, createElementNS: () => el() };
}

test('impactSeverity: steps at 5 and 10 m/s', async () => {
  const { impactSeverity } = await import('../src/vehicles/Vehicle.ts');
  assert.equal(impactSeverity(3), 1); assert.equal(impactSeverity(5), 1);
  assert.equal(impactSeverity(7), 2); assert.equal(impactSeverity(10), 2);
  assert.equal(impactSeverity(12), 3);
});

test('wall crash: one impact event per blow with the right severity, parts by step', async () => {
  stubDom();
  const RAPIER = (await import('@dimforge/rapier3d-compat')).default;
  await RAPIER.init();
  const THREE = await import('three/webgpu');
  // straight to the Vehicle (the factory also loads decal fonts, which needs a browser)
  const { Vehicle } = await import('../src/vehicles/Vehicle.ts');
  const { MODEL_BY_ID } = await import('../src/vehicles/models.ts');
  const { getAsset, variantOf } = await import('../src/vehicles/assets.ts');
  const spec = MODEL_BY_ID.get('bancroft')!, variant = variantOf(spec, 3);
  const want: [number, 1 | 2 | 3][] = [[5.2, 1], [10, 2], [14, 3]];
  for (const [speed, sev] of want) {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    world.createCollider(RAPIER.ColliderDesc.cuboid(200, 0.1, 200).setTranslation(0, -0.1, 0));
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.2, 1, 30).setTranslation(55, 1, 30));
    const scene = new THREE.Scene();
    const car = new Vehicle(world, scene, getAsset(spec, variant), variant, { x: 40, y: 0.3, z: 30, yaw: -Math.PI / 2 }, 'medium');
    const evs: { severity: number; speedChange: number; zone: string }[] = [];
    car.on('impact', (e) => evs.push(e as { severity: number; speedChange: number; zone: string }));
    const step = () => { car.setInput({ throttle: 0, brake: 0, steer: 0, handbrake: false }); car.update(1 / 60); world.step(); };
    for (let k = 0; k < 30; k++) step();
    car.body.setLinvel({ x: speed, y: 0, z: 0 }, true);
    for (let k = 0; k < 180; k++) step();
    assert.equal(evs.length, 1, `${speed} m/s: ${evs.length} impact events`);
    assert.equal(evs[0].severity, sev, `${speed} m/s: severity ${evs[0].severity} (dv ${evs[0].speedChange.toFixed(1)})`);
    assert.equal(evs[0].zone, 'front');
    const detached = car.components.detached ?? [];
    assert.equal(detached.includes('bumperF'), sev === 3, `${speed} m/s: front bumper detached = ${detached.includes('bumperF')}`);
    assert.ok(!detached.includes('hood'), `${speed} m/s: hood came off`);
    car.dispose();
  }
});
