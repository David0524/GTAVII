/**
 * Foot locks after a teleport (engine: newGame moves the lead 120 m while idle; the planted-foot locks kept the old
 * world spot and the IK folded the legs: feet 0.61 m up). Moved by teleport() or by setting position directly, both
 * feet must end up under the character and on the ground.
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

test('teleport: foot locks reset, feet under the character and grounded', async () => {
  await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  for (const how of ['position', 'teleport'] as const) {
    const ch = new Character(body, lib, { seed: 7, hero: 'char.teddy_arce' }, { lod: 3, build: HEROES['char.teddy_arce']() });
    ch.setGround(() => ({ y: 0 }));
    const idle = () => { for (let f = 0; f < 120; f++) { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); } };
    idle();
    if (how === 'teleport') ch.teleport(-18.6, 0, -140.9); else ch.object.position.set(-18.6, 0, -140.9);
    idle();
    ch.object.updateMatrixWorld(true);
    const wp = new THREE.Vector3();
    for (const s of ['l', 'r']) {
      const f = (ch as any).bones[(JI as any)[`foot_${s}`]].getWorldPosition(wp);
      assert.ok(Math.hypot(f.x + 18.6, f.z + 140.9) < 0.5, `${how}: foot ${s} at (${f.x.toFixed(2)}, ${f.z.toFixed(2)}), not under the character`);
      assert.ok(f.y < 0.15 && f.y > -0.05, `${how}: foot ${s} height ${f.y.toFixed(3)}`);
    }
  }
});
