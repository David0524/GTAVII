/** Foot IK keeps the clip's own foot on flat ground (heel strike, toe-off) and adds only the slope (board 163). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../src/characters/body/BodyModel.ts';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary.ts';
import { registerAuthored } from '../src/characters/anim/authored.ts';
import { Character } from '../src/characters/Character.ts';
import { formatReady } from '../src/characters/format.ts';
import { JOINT_INDEX as JI } from '../src/characters/rig.ts';

test('walking feet follow the clip on flat ground and tilt by the slope only', async () => {
  THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const DT = 1 / 60, rnd = Math.random;
  try {
    for (const slope of [0, 0.15]) {
      const make = (ground: boolean) => { let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; const c = new Character(body, lib, { seed: 101 }, { lod: 1 }); if (ground) c.setGround((_x: number, z: number) => ({ y: slope * z })); return c; };
      const ik = make(true), clip = make(false), limit = Math.atan(slope) * 180 / Math.PI + 0.5;
      const q = (c: Character, side: string) => (c as unknown as { bones: THREE.Bone[] }).bones[JI[`foot_${side}`]].getWorldQuaternion(new THREE.Quaternion());
      let worst = 0;
      for (let f = 0; f < 300; f++) {
        for (const c of [ik, clip]) { c.object.position.z += 1.3 * DT; c.object.position.y = c === ik ? slope * c.object.position.z : 0; c.setLocomotion({ velocity: [0, 0, 1.3], grounded: true, heading: 0, mode: 'walk' }, DT); c.update(DT); }
        if (f > 60) for (const s of ['l', 'r']) worst = Math.max(worst, q(ik, s).angleTo(q(clip, s)) * 180 / Math.PI);
      }
      assert.ok(worst <= limit, `slope ${slope}: foot ${worst.toFixed(1)} deg off the clip (limit ${limit.toFixed(1)})`);
      if (slope) assert.ok(worst > 5, `slope ${slope}: the foot does not tilt with the ground (${worst.toFixed(1)} deg)`);
    }
  } finally { Math.random = rnd; }
});
