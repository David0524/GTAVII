/** A cutscene places its actors: their feet plant on the ground the mark stands on. The walk itself is Character's (markVelocity). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { placeActor, type Placed } from '../src/cinematics/placeActor';

test('street marks use the scene ground, upper floors their own', () => {
  const grounds: ((x: number, z: number) => { y: number } | null)[] = [];
  const ch = { object: new THREE.Object3D(), setLocomotion() {}, setGround(f: (x: number, z: number) => { y: number } | null) { grounds.push(f); } };
  const a: Placed = { ch }, at = (x: number, y?: number) => placeActor(a, { x, z: 0, heading: 0, ...(y !== undefined ? { y } : {}) }, () => 0.2);
  at(0); for (let i = 1; i <= 10; i++) at(i * 0.02);
  assert.equal(ch.object.position.y, 0.2); assert.equal(grounds.at(-1)!(0, 0)!.y, 0.2, 'feet on the same ground as the mark');
  at(0.2, 3.4); assert.equal(grounds.at(-1)!(0, 0)!.y, 3.4, 'an upper floor'); at(0.2); assert.equal(grounds.at(-1)!(0, 0)!.y, 0.2, 'and back on the street');
});
