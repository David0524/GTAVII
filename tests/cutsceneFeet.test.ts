/** A cutscene moves its actors' roots itself: no foot may stay locked to the pavement while one walks, and all may once he stands. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { placeActor, type Placed } from '../src/cinematics/placeActor';

test('walking actors let go of the ground, standing ones do not; street marks use the scene ground', () => {
  let resets = 0; const grounds: ((x: number, z: number) => { y: number } | null)[] = [];
  const ch = { object: new THREE.Object3D(), setLocomotion() {}, resetFootLocks() { resets++; }, setGround(f: (x: number, z: number) => { y: number } | null) { grounds.push(f); } };
  const a: Placed = { ch }, at = (x: number, y?: number) => placeActor(a, { x, z: 0, heading: 0, ...(y !== undefined ? { y } : {}) }, () => 0.2);
  at(0); resets = 0;
  for (let i = 1; i <= 10; i++) at(i * 0.02); assert.equal(resets, 10, 'every moving frame');
  for (let i = 0; i < 10; i++) at(0.2); assert.equal(resets, 10, 'none while he stands');
  assert.equal(ch.object.position.y, 0.2); assert.equal(grounds.at(-1)!(0, 0)!.y, 0.2, 'feet on the same ground as the mark');
  at(0.2, 3.4); assert.equal(grounds.at(-1)!(0, 0)!.y, 3.4, 'an upper floor'); at(0.2); assert.equal(grounds.at(-1)!(0, 0)!.y, 0.2, 'and back on the street');
});
