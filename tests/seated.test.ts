/**
 * Seated actors (UI cinematics: an actor placed at a theatre seat plays Sitting_Idle_Loop). The clip used to sit the
 * pelvis 0.34 m behind the root, so an actor placed AT the seat sat inside the seat back and read as a bust on top of it
 * (board_cine_09 "House lights up", P0). A seated body must keep its hips over the root, stay in front of a seat back
 * 0.25 m behind the hips, with knees forward, feet down and hands on the lap.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Character } from '../src/characters/Character';
import { HEROES } from '../src/characters/heroes';
import { formatReady } from '../src/characters/format';
import { JOINT_INDEX as JI } from '../src/characters/rig';

THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as any;

test('seated: full body in front of the seat back, hips over the root, hands on the lap', async () => {
  await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); registerAuthored(lib);
  for (const clip of ['Sitting_Idle_Loop', 'Sitting_Talking_Loop']) for (const hero of ['char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas']) {
    const ch = new Character(body, lib, { seed: 7, hero }, { lod: 3, build: HEROES[hero]() });
    ch.setGround(() => ({ y: 0 }));
    ch.object.position.set(3, 0, 5); // placed at the seat point
    void ch.play(clip, { loop: true, blendIn: 0.3 }).catch(() => {});
    for (let f = 0; f < 120; f++) { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); }
    ch.object.updateMatrixWorld(true);
    const b = (n: string) => (ch as any).bones[(JI as any)[n]].getWorldPosition(new THREE.Vector3()).sub(new THREE.Vector3(3, 0, 5));
    const tag = `${hero} ${clip}`;
    const pelvis = b('pelvis');
    assert.ok(Math.hypot(pelvis.x, pelvis.z) < 0.06, `${tag}: hips ${pelvis.z.toFixed(2)} m off the seat point`);
    assert.ok(pelvis.y > 0.4 && pelvis.y < 0.7, `${tag}: hip height ${pelvis.y.toFixed(2)}`);
    for (const n of ['spine_03', 'neck_01', 'Head', 'upperarm_l', 'upperarm_r', 'hand_l', 'hand_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'])
      assert.ok(b(n).z > -0.25, `${tag}: ${n} behind the seat back (z ${b(n).z.toFixed(2)})`);
    assert.ok(b('Head').y - pelvis.y > 0.45, `${tag}: torso folded (head ${(b('Head').y - pelvis.y).toFixed(2)} over the hips)`);
    for (const s of ['l', 'r']) {
      assert.ok(b(`calf_${s}`).z > 0.25, `${tag}: knee ${s} not forward`);
      assert.ok(b(`foot_${s}`).y < 0.2, `${tag}: foot ${s} off the floor (${b(`foot_${s}`).y.toFixed(2)})`);
      const h = b(`hand_${s}`); assert.ok(h.y > 0.35 && h.y < 0.9, `${tag}: hand ${s} at ${h.y.toFixed(2)} (lap/armrest height)`);
    }
  }
});
