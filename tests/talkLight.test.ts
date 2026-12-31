import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createTalkLight, faceOf, liftSpeaker, roomSource } from '../src/engine/talkLight';

const man = (tone: string) => ({ appearance: { skin: { tone } }, jointWorld: (n: string) => new THREE.Vector3(...({ Head: [0, 1.6, 0], eye_l: [0.03, 1.65, 0.09], eye_r: [-0.03, 1.65, 0.09] } as Record<string, [number, number, number]>)[n]) });
const shot = () => ({ eye: { x: 0.6, y: 1.65, z: 1.8 }, at: { x: 0, y: 1.6, z: 0 }, fov: 36, over: false, side: 1 as const, hide: [] });
const E = (l: THREE.PointLight, p: [number, number, number]) => l.intensity / l.position.distanceToSquared(new THREE.Vector3(...p));
const withLamp = () => { const s = new THREE.Scene(), l = new THREE.PointLight(0xffd9a0, 30, 20); l.position.set(2, 4, 3); s.add(l); s.updateMatrixWorld(true); return s; };

test('who speaks at night has light on the face, from before it; it comes up, and goes with the talk', () => {
  const f = faceOf(man('#6b4630'))!; assert.ok(f.fwd[1] > 0.99, 'he looks along z');
  const lights = [new THREE.PointLight(), new THREE.PointLight()], scene = withLamp(), t = createTalkLight(), s = shot(); for (const l of lights) l.intensity = 0;
  assert.ok(t.update(1 / 60, s, man('#6b4630'), lights, scene, 1)); const first = E(lights[0], f.eye);
  for (let i = 0; i < 60; i++) t.update(1 / 60, s, man('#6b4630'), lights, scene, 1);
  assert.ok(first < E(lights[0], f.eye) * 0.2, 'not in one frame'); for (const l of lights) { assert.ok(l.position.z > 0.4, 'before the face'); assert.ok(l.intensity > 0); }
  const dark = E(lights[0], f.eye) + E(lights[1], f.eye); for (let i = 0; i < 60; i++) t.update(1 / 60, s, man('#e8c4a8'), lights, scene, 1); assert.ok(E(lights[0], f.eye) + E(lights[1], f.eye) < dark, 'a pale face needs less');
  for (const l of lights) l.intensity = 0; assert.equal(t.update(1 / 60, null, null, lights, scene, 1), false); assert.equal(lights[0].intensity, 0, 'the talk is over');
});
test('a body without eyes, or no light to spare (Low): nothing happens', () => { const t = createTalkLight(); assert.equal(t.update(0.1, shot(), {}, [new THREE.PointLight()], new THREE.Scene(), 1), false); assert.equal(t.update(0.1, shot(), man('#fff'), [], new THREE.Scene(), 1), false); });
test('no light without a source: a street without a lamp stays as dark as it is', () => { const l = [new THREE.PointLight(), new THREE.PointLight()]; for (const q of l) q.intensity = 0; const t = createTalkLight(); for (let i = 0; i < 30; i++) assert.equal(t.update(0.1, shot(), man('#6b4630'), l, new THREE.Scene(), 1), false); assert.equal(l[0].intensity, 0); });
test('in a room its own light does more for a dark face in a dark corner, and nothing for one that has enough', () => {
  const room = (k: number) => ({ key: [k, k * 0.8, k * 0.5], fillUp: [k / 2, k / 2, k / 2], fillDown: [k / 4, k / 4, k / 4], dir: [0, 1, 0] }), dim = room(0.25), was = [...dim.key], g = liftSpeaker(dim, 0.08, 1);
  assert.ok(g > 1.3 && g <= 2.6, `${g}`); assert.ok(Math.abs(dim.key[2] / dim.key[0] - was[2] / was[0]) < 1e-9, 'the lamp keeps its color'); assert.equal(liftSpeaker(room(1.5), 0.4, 1), 1);
});

test("indoors who speaks has the room's own main light, from where it comes (M27, Delphine in Rita's bar)", () => {
  const q = roomSource({ key: [0.4, 0.2, 0.1], dir: [0.6, 0.8, 0] }, [1, 2, 3])!; assert.deepEqual(q.colour, [1, 0.5, 0.25]); assert.ok(Math.abs(q.at[0] - 2.8) < 1e-9 && Math.abs(q.at[1] - 4.4) < 1e-9 && q.at[2] === 3);
  assert.equal(roomSource({ key: [0, 0, 0], dir: [0, 1, 0] }, [0, 0, 0]), null, 'a dark room gives none');
});
