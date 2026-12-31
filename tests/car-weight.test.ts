/** A car under the man who gets in: the springs give a centimeter or two on his side, a door shut by hand rocks it a little, and it comes to rest where it stood. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
test('it settles on his side, rocks when the door shuts, and stands as before once he is out', async () => {
  const RAPIER = (await import('@dimforge/rapier3d-compat')).default; await RAPIER.init(); const { generate } = await import('../src/vehicles/gen/body'), { MODEL_BY_ID } = await import('../src/vehicles/models'), { VehiclePhysics } = await import('../src/vehicles/physics'); const DT = 1 / 60;
  for (const id of ['bancroft', 'ferris', 'bancroft_cab']) {
    const spec = MODEL_BY_ID.get(id); if (!spec) continue; const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = DT; world.createCollider(RAPIER.ColliderDesc.cuboid(50, 0.5, 50).setTranslation(0, -0.5, 0).setFriction(1));
    const ph = new VehiclePhysics(world, spec, generate(spec, { lod: 1, vinyl: 'none', whitewall: false, wheelStyle: spec.wheelStyle } as never), { x: 0, y: 0.5, z: 0, yaw: 0 }); ph.parked = true; ph.input.brake = 1; ph.input.handbrake = true; const go = (n: number, f?: () => void) => { for (let i = 0; i < n; i++) { ph.step(DT); world.step(); f?.(); } };
    const sill = (sg: number) => { const t = ph.body.translation(), r = ph.body.rotation(); return new THREE.Vector3(sg * 0.95, 0.3, 0.4).applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w)).y + t.y; };
    go(400); const l0 = sill(-1), r0 = sill(1), kg = { x: -0.38, y: 0.62, z: 0.45, kg: 0 }; ph.riders.set('lead', kg); for (let i = 0; i < 36; i++) { kg.kg = (78 * (i + 1)) / 36; go(1); } go(300);
    const down = (l0 - sill(-1)) * 100, far = (r0 - sill(1)) * 100; assert.ok(down > 0.7 && down < 3, `${id}: his side goes down ${down.toFixed(2)} cm`); assert.ok(far < down - 0.3, `${id}: the far side ${far.toFixed(2)} cm`);
    const s = sill(-1); let lo = 9, hi = -9; ph.knock(-0.95, 0.85, 0.3, 35); go(120, () => { const d = (sill(-1) - s) * 1000; lo = Math.min(lo, d); hi = Math.max(hi, d); }); const rock = hi - lo; assert.ok(rock > 0.8 && rock < 12, `${id}: the door rocks it ${rock.toFixed(1)} mm`); go(240); assert.ok(Math.abs(sill(-1) - s) < 0.001, `${id}: still rocking`);
    ph.riders.delete('lead'); go(300); assert.ok(Math.abs(sill(-1) - l0) < 0.0015, `${id}: it does not come up again`); /* (sideways it creeps 1.4 cm a second, empty or not: the physics' own, reported to vehicles) */ console.log(`${id}: down ${down.toFixed(2)} cm, far side ${far.toFixed(2)}, rock ${rock.toFixed(1)} mm`); world.free();
  }
});
