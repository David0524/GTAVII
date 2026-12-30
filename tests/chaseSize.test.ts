/** The camera behind a car asks how tall and long he is: every model of the game, real cars, measured on what is solid. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import RAPIER from '../src/shared/rapier';
import { MODEL_BY_ID } from '../src/vehicles/models';
import { getAsset, variantOf } from '../src/vehicles/assets';
import { Driving, chaseEye, standStill } from '../src/engine/Driving';

// no page here: the scanned textures and dial faces are blank
(globalThis as Record<string, unknown>).document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }), createElement: () => ({ getContext: () => new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 1 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => undefined), set: () => true }) }) };

test('every car, van, truck and bus is measured as it is: a cab from 2.5 m up, not from 5 (M3), and nothing begins inside a van (M10)', async () => {
  await RAPIER.init(); const { Vehicle } = await import('../src/vehicles/Vehicle'); const d = new Driving({ input: { isTouch: false }, player: { pos: { x: 0, z: 0 } }, sim: null, parked: () => [] } as never) as unknown as { sizeOf(v: unknown): { top: number; half: number } }, bad: string[] = [];
  for (const [id, spec] of MODEL_BY_ID) {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), variant = variantOf(spec, 3), v = new Vehicle(world, new THREE.Scene(), getAsset(spec, variant), variant, { x: 0, y: 0.3, z: 0, yaw: 0 }, 'medium');
    const s = d.sizeOf(v), e = chaseEye(s, 0), line = `${id} (${spec.cls}): top ${s.top.toFixed(2)}, half ${s.half.toFixed(2)}, L ${spec.L}, eye ${e.up.toFixed(1)} up ${e.back.toFixed(1)} back`; console.log(`# ${line}`);
    const small = /sedan|police|coupe|compact|wagon|taxi/.test(spec.cls); if (small ? s.top > 1.9 || e.up > 2.7 : s.top < 1.6 || s.top > 4.6) bad.push(line); if (s.half < spec.L / 2 - 0.1 || s.half > 7) bad.push(`length ${line}`); /* (a truck's L is its cab alone) */ world.free();
  }
  assert.deepEqual(bad, []);
});

test('somebody talks at the window: the cab rolls out and stands, for half a minute, also when it was in reverse; without it, it creeps away (M3)', async () => {
  await RAPIER.init(); const { Vehicle } = await import('../src/vehicles/Vehicle'); const spec = MODEL_BY_ID.get('bancroft_cab')!, h = 1 / 60;
  const run = (hold: boolean, back: boolean) => {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), variant = variantOf(spec, 3); world.timestep = h; world.createCollider(RAPIER.ColliderDesc.cuboid(300, 0.5, 300).setTranslation(0, -0.5, 0).setFriction(0.8));
    const v = new Vehicle(world, new THREE.Scene(), getAsset(spec, variant), variant, { x: 0, y: 0.3, z: 0, yaw: 0 }, 'medium'); v.ignition(true);
    const go = (s: number, input: () => { throttle: number; brake: number; steer: number; handbrake: boolean }) => { for (let t = 0; t < s; t += h) { v.setInput(input()); v.update(h); world.step(); } };
    go(1, () => ({ throttle: 0, brake: 0.3, steer: 0, handbrake: false })); go(back ? 3 : 1.5, () => (back ? { throttle: 0, brake: 1, steer: 0, handbrake: false } : { throttle: 0.5, brake: 0, steer: 0, handbrake: false }));
    const at = () => v.body.translation(), a = { ...at() }; go(30, () => (hold ? standStill(v.gear) : { throttle: 0, brake: 0, steer: 0, handbrake: false })); const b = { ...at() }; go(3, () => (hold ? standStill(v.gear) : { throttle: 0, brake: 0, steer: 0, handbrake: false })); const c = at();
    const r = { way: Math.hypot(b.x - a.x, b.z - a.z), last: Math.hypot(c.x - b.x, c.z - b.z), gear: v.gear }; world.free(); return r;
  };
  const free = run(false, false); assert.ok(free.way > 20, `it creeps: ${free.way.toFixed(1)} m`);
  for (const back of [false, true]) { const r = run(true, back); assert.ok(r.way < 8 && r.last < 0.15 && r.gear > 0, `${back ? 'from reverse' : 'rolling'}: ${r.way.toFixed(1)} m, then ${r.last.toFixed(2)}, gear ${r.gear}`); }
});

test('F in a car that rolls: it brakes to a stand and he is out; gas, or F again, and he drives on (M10: the key was ignored above 3 m/s, and he sat in the van while they beat it)', async () => {
  await RAPIER.init(); const { Vehicle } = await import('../src/vehicles/Vehicle'); const spec = MODEL_BY_ID.get('bancroft_cab')!, h = 1 / 60;
  const run = (after: 'nothing' | 'gas' | 'again') => {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), variant = variantOf(spec, 3); world.timestep = h; world.createCollider(RAPIER.ColliderDesc.cuboid(300, 0.5, 300).setTranslation(0, -0.5, 0).setFriction(0.8));
    const v = new Vehicle(world, new THREE.Scene(), getAsset(spec, variant), variant, { x: 0, y: 0.4, z: 0, yaw: 0 }, 'medium'); v.ignition(true); v.isPlayer = true; let out = 0, gas = 0;
    const input = { isTouch: false, activeDevice: 'kbm', get gas() { return gas; }, brake: 0, move: { x: 0, y: 0 }, isHeld: () => false }, d = new Driving({ input, player: { pos: { x: 0, z: 0 }, teleport() {}, collider: { setEnabled() {} } }, sim: null, parked: () => [], gameplay: () => null, seat() {} } as never), D = d as unknown as { car: unknown; cars: unknown[]; fixed(h: number): void; tryExit(): unknown; leaving: boolean };
    D.car = { v, vclass: 'taxi' }; D.cars.push(D.car); const step = (s: number) => { for (let t = 0; t < s; t += h) { D.fixed(h); world.step(); v.sync?.(); if (d.leaving && gas > 0.05) d.leaving = false; else if (d.leaving && Math.abs(v.speed) < 1 && D.tryExit()) out++; } };
    gas = 1; step(4); gas = 0; const was = v.speed; assert.ok(was > 5, `${was}`); assert.equal(d.useInCar(), 'moving'); step(0.2); if (after === 'gas') { gas = 0.6; step(1); gas = 0; } if (after === 'again') d.useInCar(); step(5); const r = { out, there: !!D.car }; world.free(); return r;
  };
  assert.deepEqual(run('nothing'), { out: 1, there: false }); assert.deepEqual(run('gas'), { out: 0, there: true }); assert.deepEqual(run('again'), { out: 0, there: true });
});
