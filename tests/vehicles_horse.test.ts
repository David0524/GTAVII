/** Vehicles: the procedural horse (body mesh, gaits, coats). Pure; no WebGL. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { computeBody } from '../src/vehicles/horse/body.ts';
import { HorseGait, gaitWeights } from '../src/vehicles/horse/gait.ts';
import { LEGS, LEG_BONES, B } from '../src/vehicles/horse/rig.ts';
import { coatFor } from '../src/vehicles/horse/coat.ts';

test('horse body: closed, outward-wound, phone LOD under 7k triangles, weights sum to 1', () => {
  const a = computeBody('light', 3);
  const tris = a.index.length / 3;
  assert.ok(tris > 2000 && tris < 7000, `phone LOD ${tris} tris`);
  let agree = 0;
  for (let t = 0; t < a.index.length; t += 3) {
    const [i, j, k] = [a.index[t], a.index[t + 1], a.index[t + 2]];
    const p = (v: number) => new THREE.Vector3(a.pos[v * 3], a.pos[v * 3 + 1], a.pos[v * 3 + 2]);
    const f = p(j).sub(p(i)).cross(p(k).sub(p(i)));
    if (f.dot(new THREE.Vector3(a.nrm[i * 3], a.nrm[i * 3 + 1], a.nrm[i * 3 + 2])) > 0) agree++;
  }
  assert.ok(agree / tris > 0.99, `winding agrees with normals on ${(agree / tris * 100).toFixed(1)}%`);
  for (let v = 0; v < a.skinW.length / 4; v++) {
    const s = a.skinW[v * 4] + a.skinW[v * 4 + 1] + a.skinW[v * 4 + 2] + a.skinW[v * 4 + 3];
    assert.ok(Math.abs(s - 1) < 1e-3);
  }
  // all four hooves reach the ground and nothing goes below it
  let minY = Infinity; for (let v = 1; v < a.pos.length; v += 3) minY = Math.min(minY, a.pos[v]);
  assert.ok(minY >= 0 && minY < 0.01);
});

test('horse gaits: stance hooves stay planted, the IK reaches every target, gaits by speed', () => {
  for (const [state, v, gait] of [['walk', 1.4, 'walk'], ['trot', 3.2, 'trot'], ['bolt', 5.6, 'canter'], ['bolt', 8, 'gallop']] as const) {
    const g = new HorseGait('light', 5);
    const dt = 1 / 60;
    let z = 0;
    for (let i = 0; i < 300; i++) { g.update(dt, { speed: v, state }); z -= v * dt; }
    const w = gaitWeights(v, state === 'bolt');
    assert.ok(w[gait] > 0.99, `${state} at ${v} m/s is a ${gait}`);
    const prev: Record<string, number> = {}, run: Record<string, number> = {};
    let slip = 0, reach = 0;
    for (let i = 0; i < 180; i++) {
      g.update(dt, { speed: v, state }); z -= v * dt;
      for (const L of LEGS) {
        const toe = g.toe[L], wz = toe.z + z;
        if (toe.y < 1e-6) { run[L] = (run[L] ?? 0) + 1; if (run[L] > 2) slip = Math.max(slip, Math.abs(wz - prev[L])); } else run[L] = 0;
        prev[L] = wz;
        reach = Math.max(reach, g.p[LEG_BONES[L][4]].distanceTo(g.target[L]));
      }
    }
    assert.ok(slip < 0.002, `${gait}: planted hooves slip ${(slip * 1000).toFixed(1)} mm/frame`);
    assert.ok(reach < 0.005, `${gait}: IK misses by ${(reach * 1000).toFixed(1)} mm`);
  }
});

test('horse states: grazing reaches the grass, eating reaches the hand', () => {
  const muzzle = (g: HorseGait) => new THREE.Vector3(0, g.rest[B.head].y - 0.47, g.rest[B.head].z - 0.31).sub(g.rest[B.head]).applyQuaternion(g.q[B.head]).add(g.p[B.head]);
  const g = new HorseGait('light', 1);
  for (let i = 0; i < 600; i++) g.update(1 / 60, { speed: 0, state: 'graze' });
  assert.ok(muzzle(g).y < 0.12, `grazing muzzle at ${muzzle(g).y.toFixed(2)} m`);
  const e = new HorseGait('draft', 1);
  for (let i = 0; i < 600; i++) e.update(1 / 60, { speed: 0, state: 'eat', handY: 1.1 });
  assert.ok(Math.abs(muzzle(e).y - 1.1) < 0.12, `eating muzzle at ${muzzle(e).y.toFixed(2)} m`);
});

test('horse coats: seeds spread over the colours; the police pool is bays and browns', () => {
  const ids = new Set(Array.from({ length: 40 }, (_, i) => coatFor(i).id));
  assert.ok(ids.size >= 5, `only ${[...ids].join(', ')}`);
  for (let i = 0; i < 30; i++) assert.ok(['bay', 'darkBay', 'chestnut', 'black'].includes(coatFor(i, ['bay', 'darkBay', 'chestnut', 'black']).id));
});
