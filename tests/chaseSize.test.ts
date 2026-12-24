/** The camera behind a car asks how tall and long he is: every model of the game, real cars, measured on what is solid. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import RAPIER from '../src/shared/rapier';
import { MODEL_BY_ID } from '../src/vehicles/models';
import { getAsset, variantOf } from '../src/vehicles/assets';
import { Driving, chaseEye } from '../src/engine/Driving';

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
