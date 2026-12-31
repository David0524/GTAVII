/** Nick's signet ring (left little finger) and wedding band (right ring finger), Delphine's bracelet (left wrist): in every outfit, touching the skin, never in it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { formatReady } from '../src/characters/format';
import { BodyModel } from '../src/characters/body/BodyModel';
import { assemble } from '../src/characters/build/assemble';
import { HEROES } from '../src/characters/heroes';
import { JOINT_INDEX as JI } from '../src/characters/rig';
import { KIND } from '../src/characters/build/MeshBuilder';

test('the leads never take their jewellery off', async () => {
  await formatReady(); const b = fs.readFileSync('public/characters/body.bin'), body = new BodyModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
  for (const [who, bones] of [['nick', ['pinky_01_l', 'ring_01_r']], ['delphine', ['lowerarm_l']]] as [string, string[]][]) {
    const h = HEROES[who](), shape = body.evaluate({ ...h.appearance.body, stature: h.appearance.stature });
    for (const [set, make] of Object.entries(h.wardrobeSets ?? { own: () => h.outfit })) {
      const asm = assemble(body, shape, h.appearance, (make as (n: number) => typeof h.outfit)(0), 1, false, { noStrands: true } as never), M = asm.main as unknown as { m1: Float32Array; skinIndex: ArrayLike<number>; skinWeight: ArrayLike<number>; position: Float32Array };
      for (const n of bones) {
        const j = JI[n as keyof typeof JI], at: number[] = []; for (let v = 0; v < M.m1.length / 4; v++) if (Math.round(M.m1[v * 4]) === KIND.metal && M.skinIndex[v * 4] === j && M.skinWeight[v * 4] === 1) at.push(v);
        assert.ok(at.length >= 100, `${who}, ${set}: nothing on ${n}`);
        const J = asm.joints, r = at.map((v) => Math.hypot(M.position[v * 3] - J[j * 3], M.position[v * 3 + 1] - asm.lift - J[j * 3 + 1], M.position[v * 3 + 2] - J[j * 3 + 2])); assert.ok(Math.max(...r) < (n.startsWith('lower') ? 0.32 : 0.05), `${who}, ${set}: off ${n}`);
      }
    }
  }
});
