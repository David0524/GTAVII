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

test('a car beaten from every side stays a car: no panel far from where it was', async () => {
  stubDom();
  const RAPIER = (await import('@dimforge/rapier3d-compat')).default;
  await RAPIER.init();
  const THREE = await import('three/webgpu');
  const { Vehicle, DENT_DEEPEST, DENTS_KEPT } = await import('../src/vehicles/Vehicle.ts');
  const { MODEL_BY_ID } = await import('../src/vehicles/models.ts');
  const { getAsset, variantOf } = await import('../src/vehicles/assets.ts');
  const spec = MODEL_BY_ID.get('bancroft_cab')!, variant = variantOf(spec, 3), asset = getAsset(spec, variant), world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  const car = new Vehicle(world, new THREE.Scene(), asset, variant, { x: 0, y: 0.3, z: 0, yaw: 0 }, 'medium');
  car.object.updateMatrixWorld();
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const g = asset.lod0;
  for (let k = 0; k < 150; k++) {
    const x = (r() * 2 - 1) * g.halfW, z = g.minZ + r() * (g.maxZ - g.minZ);
    if (k % 3 === 0) car.roofCrush(new THREE.Vector3(x, g.height, z * 0.4), 0.3);
    else { const p = car.object.localToWorld(new THREE.Vector3(x > 0 ? g.halfW : -g.halfW, 0.6, z)); car.dent(p, 0.2, 0.8, k % 3 === 1 ? { flat: [x > 0 ? -1 : 1, 0, 0] } : undefined); }
  }
  let n = 0; while (car.stepDents() && n++ < 9000) { /* all of them */ }
  let far = 0;
  const body = (car as unknown as { bodyMesh: import('three').Mesh }).bodyMesh.geometry.getAttribute('position'), rest = asset.lod0.body.getAttribute('position');
  for (let i = 0; i < rest.count; i++) far = Math.max(far, Math.hypot(body.getX(i) - rest.getX(i), body.getY(i) - rest.getY(i), body.getZ(i) - rest.getZ(i)));
  console.log(`farthest vertex ${far.toFixed(2)} m, ${n} steps`);
  assert.ok(far > 0.1 && far <= (DENT_DEEPEST ?? 0.4) + 1e-3, `a vertex moved ${far.toFixed(2)} m`);
  assert.ok(n <= (DENTS_KEPT ?? 40) * 3 + 3, `${n} steps of denting`);
  car.dispose();
});
