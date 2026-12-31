/** In a talk nobody's head lies on a shoulder: the captured listeners bent the neck to 26 degrees and held it (Delphine, M13 and M17). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Character } from '../src/characters/Character';
import { HEROES } from '../src/characters/heroes';
import { JOINT_INDEX as JI } from '../src/characters/rig';
import { formatReady } from '../src/characters/format';

THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };

test('talking and listening, the head never tips more than 15 degrees to a side, and still moves', async () => {
  await formatReady(); const lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin', 'anims_ambient.bin']) lib.addContainer(rd(f)); registerAuthored(lib); lib.wantAmbient = null as never; const body = new BodyModel(rd('body.bin')), q = new THREE.Quaternion(), v = new THREE.Vector3();
  for (const hero of ['char.delphine_moore', 'char.teddy_arce']) for (const act of ['listen', 'talk:warm']) {
    const c = new Character(body, lib, { seed: 7, hero } as never, { lod: 3, build: HEROES[hero]() } as never); c.setGround(() => ({ y: 0 }) as never); c.lookAt(new THREE.Vector3(1, 1.6, 1)); let most = 0; const B = (c as unknown as { bones: THREE.Bone[] }).bones;
    for (let i = 0; i < 30 * 30; i++) { if (i % 420 === 30) c.act(act); c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / 30); if (i % 5) continue; c.object.updateMatrixWorld(true); most = Math.max(most, Math.abs(Math.asin(v.set(1, 0, 0).applyQuaternion(B[JI.Head].getWorldQuaternion(q)).y)) * 57.3); }
    assert.ok(most < 15 && most > 4, `${hero} ${act}: ${most.toFixed(0)} degrees`); c.dispose();
  }
});
