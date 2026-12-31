/** Eating at a counter: the fork gets to the mouth and the cup to the lips on every body, in order, without a jump, a broken wrist or fingers in the counter. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
test('bite, bite, sip: the food reaches the mouth, the hand holds what it carries', async () => {
  (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u)); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin']) lib.addContainer(rd(f)); registerAuthored(lib); const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), DT = 1 / 60;
  for (const seed of [29, 3, 9]) {
    const c = new Character(body, lib, { seed } as never, { lod: 2 } as never); c.setGround(() => ({ y: 0 }) as never); c.object.position.set(0, 0.26, 0); void c.play(lib.byName.has('seat_6') ? 'seat_6' : 'sit', { loop: true }).catch(() => undefined);
    const go = () => { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(DT); c.object.updateMatrixWorld(true); }; for (let i = 0; i < 60; i++) go();
    // (the hips' own height: a chair's or a stool's pose, the counter goes with it)
    const J = (n: string) => c.jointWorld(n).clone(), top = J('pelvis').y + 0.17, z = J('pelvis').z + 0.47, told: string[] = [], m = c.eat({ plate: V(0, top, z), cup: V(-0.27, top + 0.043, z + 0.135), cupZ: V(1, 0, 0.1), order: ['bite', 'bite', 'sip'], chew: 2 }, (x) => told.push(x))!; let was = J('hand_r'), fast = 0, bend = 0, off = 0, ring = 0, at = '';
    const lips = (c as never as { lipsAt(): { y: number; z: number } }).lipsAt(), mouth = () => J('eye_l').add(J('eye_r')).multiplyScalar(0.5).add(V(0, lips.y, lips.z).applyQuaternion((c as never as { bones: THREE.Bone[] }).bones.find((b) => b.name === 'Head')!.getWorldQuaternion(new THREE.Quaternion())));
    for (let i = 0; i < 26 / DT && !m.done; i++) {
      const n = told.length; go(); const h = J('hand_r'); fast = Math.max(fast, h.distanceTo(was) / DT); was = h;
      if (m.w >= 1) { const b0 = bend; bend = Math.max(bend, (J('middle_01_r').sub(h).angleTo(h.clone().sub(J('lowerarm_r'))) * 180) / Math.PI); if (bend > b0) at = `${(i * DT).toFixed(1)} s, ${m.held}`; if (m.held === 'fork' && i * DT > 1.2) off = Math.max(off, J('index_03_r').add(J('thumb_03_r')).multiplyScalar(0.5).distanceTo(V(0, 0, 0.02).applyQuaternion(m.fork.q).add(m.fork.p))); if (m.held === 'cup') ring = Math.max(ring, J('index_02_r').lerp(J('index_03_r'), 0.5).distanceTo(m.cup.p)); }
      if (told.length > n && told.at(-1) === 'mouth') { const t = V(0, 0, 0.108).applyQuaternion(m.fork.q).add(m.fork.p); assert.ok(t.distanceTo(mouth()) < 0.03, `${seed}: the tines are ${(t.distanceTo(mouth()) * 100).toFixed(1)} cm from the mouth`); }
      if (told.length > n && told.at(-1) === 'sip') assert.ok(Math.abs(m.cup.p.distanceTo(mouth())) < 0.12, `${seed}: the cup is at the lips`);
    }
    assert.deepEqual(told, ['bite', 'mouth', 'bite', 'mouth', 'sip', 'cup_down', 'done']); assert.ok(fast < 1.8, `${seed}: the hand at ${fast.toFixed(1)} m/s`); assert.ok(bend < (lib.byName.has("seat_6") ? 85 : 95), `${seed}: the wrist bent ${bend.toFixed(0)} degrees (${at})`); assert.ok(off < 0.035, `${seed}: ${(off * 100).toFixed(1)} cm between fingers and handle`); assert.ok(ring < (lib.byName.has('seat_6') ? 0.015 : 0.02), `${seed}: the first finger ${(ring * 100).toFixed(1)} cm from the middle of the cup's ring`); c.dispose();
  }
});
