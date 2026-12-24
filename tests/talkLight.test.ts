import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createTalkLight, faceOf } from '../src/engine/talkLight';

const man = (tone: string) => ({ appearance: { skin: { tone } }, jointWorld: (n: string) => new THREE.Vector3(...({ Head: [0, 1.6, 0], eye_l: [0.03, 1.65, 0.09], eye_r: [-0.03, 1.65, 0.09] } as Record<string, [number, number, number]>)[n]) });
const shot = () => ({ eye: { x: 0.6, y: 1.65, z: 1.8 }, at: { x: 0, y: 1.6, z: 0 }, fov: 36, over: false, side: 1 as const, hide: [] });
const E = (l: THREE.PointLight, p: [number, number, number]) => l.intensity / l.position.distanceToSquared(new THREE.Vector3(...p));

test('who speaks at night has light on the face, from before it; it comes up, and goes with the talk', () => {
  const f = faceOf(man('#6b4630'))!; assert.ok(f.fwd[1] > 0.99, 'he looks along z');
  const lights = [new THREE.PointLight(), new THREE.PointLight()], scene = new THREE.Scene(), t = createTalkLight(), s = shot(); for (const l of lights) l.intensity = 0;
  assert.ok(t.update(1 / 60, s, man('#6b4630'), lights, scene, 1)); const first = E(lights[0], f.eye);
  for (let i = 0; i < 60; i++) t.update(1 / 60, s, man('#6b4630'), lights, scene, 1);
  assert.ok(first < E(lights[0], f.eye) * 0.2, 'not in one frame'); for (const l of lights) { assert.ok(l.position.z > 0.4, 'before the face'); assert.ok(l.intensity > 0); }
  const dark = E(lights[0], f.eye) + E(lights[1], f.eye); for (let i = 0; i < 60; i++) t.update(1 / 60, s, man('#e8c4a8'), lights, scene, 1); assert.ok(E(lights[0], f.eye) + E(lights[1], f.eye) < dark, 'a pale face needs less');
  for (const l of lights) l.intensity = 0; assert.equal(t.update(1 / 60, null, null, lights, scene, 1), false); assert.equal(lights[0].intensity, 0, 'the talk is over');
});
test('a body without eyes, or no light to spare (Low): nothing happens', () => { const t = createTalkLight(); assert.equal(t.update(0.1, shot(), {}, [new THREE.PointLight()], new THREE.Scene(), 1), false); assert.equal(t.update(0.1, shot(), man('#fff'), [], new THREE.Scene(), 1), false); });
