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
  const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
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
    // sat back (oversight, board 96): the hips 6-14 cm behind the seat point, toward the seat back 0.25 m behind it
    assert.ok(Math.abs(pelvis.x) < 0.06 && pelvis.z < -0.06 && pelvis.z > -0.14, `${tag}: hips at z ${pelvis.z.toFixed(2)} (want -0.06..-0.14: sat back)`);
    assert.ok(pelvis.y > 0.4 && pelvis.y < 0.7, `${tag}: hip height ${pelvis.y.toFixed(2)}`);
    for (const n of ['spine_03', 'neck_01', 'Head', 'upperarm_l', 'upperarm_r', 'hand_l', 'hand_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'])
      assert.ok(b(n).z > -0.25, `${tag}: ${n} behind the seat back (z ${b(n).z.toFixed(2)})`);
    assert.ok(b('Head').y - pelvis.y > 0.45, `${tag}: torso folded (head ${(b('Head').y - pelvis.y).toFixed(2)} over the hips)`);
    // the back against the seat back (z -0.25): the body's own back surface (CPU-skinned) at the shoulder blades within
    // 6 cm of it and at the hips within 9 cm, never through it; the head upright over the hips, not hunched forward
    const ms = (ch as any).meshes as THREE.SkinnedMesh[]; for (const m of ms) m.skeleton.update();
    const backZ = (y0: number, y1: number) => { let mz = Infinity; const v = new THREE.Vector3(); for (const m of ms) { if (/^hair/.test(m.name)) continue; const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (v.y > y0 && v.y < y1) mz = Math.min(mz, v.z - 5); } } return mz; };
    const s3 = b('spine_03').y, blades = backZ(s3, s3 + 0.12) + 0.25, hips = backZ(pelvis.y - 0.02, pelvis.y + 0.08) + 0.25;
    assert.ok(blades < 0.06 && blades > -0.01, `${tag}: shoulder blades ${(blades * 100).toFixed(1)} cm from the seat back (want < 6)`);
    assert.ok(hips < 0.09 && hips > -0.01, `${tag}: hips ${(hips * 100).toFixed(1)} cm from the seat back (want < 9)`);
    assert.ok(Math.abs(b('Head').z - pelvis.z) < 0.1, `${tag}: head ${(b('Head').z - pelvis.z).toFixed(2)} m ahead of the hips (hunched)`);
    for (const s of ['l', 'r']) {
      assert.ok(b(`calf_${s}`).z > 0.15, `${tag}: knee ${s} not forward (${b(`calf_${s}`).z.toFixed(2)})`);
      assert.ok(b(`foot_${s}`).y < 0.2, `${tag}: foot ${s} off the floor (${b(`foot_${s}`).y.toFixed(2)})`);
      const h = b(`hand_${s}`); assert.ok(h.y > 0.35 && h.y < (/Talking/.test(clip) ? 1.15 : 0.9), /* talking gestures */ `${tag}: hand ${s} at ${h.y.toFixed(2)} (lap/armrest height)`);
    }
  }
});
