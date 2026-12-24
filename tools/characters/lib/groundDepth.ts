/** the skinned body of a street person through the ground clips: the lowest vertex per clip (ground-depth.ts, tests/tackle.test.ts) */
import * as THREE from 'three/webgpu';
import { BodyModel } from '../../../src/characters/body/BodyModel';
import { AnimLibrary } from '../../../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../../../src/characters/anim/authored';
import { Character } from '../../../src/characters/Character';
import { assemble } from '../../../src/characters/build/assemble';
import { formatReady } from '../../../src/characters/format';
import { JOINTS } from '../../../src/characters/rig';

let body: BodyModel | null = null, lib: AnimLibrary | null = null;
export async function groundDepth(seed: number, fs: { readFileSync(f: string): Buffer }, names = ['fall_run', 'down_prone', 'get_up_prone', 'fall_down', 'down', 'get_up']) {
  THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  if (!body) { body = new BodyModel(rd('public/characters/body.bin')); lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib); }
  const out: { name: string; min: number; at: number; joint: string; along: number[] }[] = []; let who = '';
  for (const name of names) {
    const c = new Character(body, lib!, { seed } as never, { lod: 1 } as never), world = new THREE.Scene(); world.add(c.object); c.setGround((() => ({ y: 0 })) as never);
    who = `seed ${seed}, ${c.appearance.sex < 0.5 ? 'woman' : 'man'} ${c.appearance.stature.toFixed(2)} m`;
    const sh = body.evaluate({ ...c.appearance.body, stature: c.appearance.stature }), asm = assemble(body, sh, c.appearance, c.outfit, 1, false, { noStrands: true } as never), A = { asm, bones: (c as unknown as { bones: THREE.Bone[] }).bones }, M = asm.main, n = M.vertexCount;
    const step = () => { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / 60); };
    for (let i = 0; i < 40; i++) step();
    // (as the game plays them: what comes before runs first; what they held is on the ground)
    const go = (x: string, s: number) => { void c.play(x).catch(() => undefined); for (let i = 0; i < s * 60; i++) step(); };
    if (/prone/.test(name)) go('fall_run', name === 'down_prone' ? 0.9 : 2.2); else if (name === 'down' || name === 'get_up') go('fall_down', 2.2);
    if (name !== 'down_prone') void c.play(name).catch(() => undefined);
    const held = new Set<number>(); for (const r of asm.carried ?? []) for (let v = r.v0; v < r.v1; v++) held.add(v);
    const d = lib!.clips[lib!.byName.get(name) ?? lib!.get('down_lie')].info.duration, N = Math.round(Math.min(d, 2.6) * 60), res = { name, min: 9, at: 0, joint: '', along: [] as number[] };
    for (let f = 0; f <= N; f++) {
      step(); if (f % 4 && f !== N) continue; c.object.updateMatrixWorld(true);
      let low = 9, who2 = 0; const m = A.bones.map((b, j) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, new THREE.Matrix4().makeTranslation(-A.asm.joints[j * 3], -A.asm.joints[j * 3 + 1] - A.asm.lift, -A.asm.joints[j * 3 + 2])).elements);
      for (let v = 0; v < n; v++) { if (held.has(v)) continue; let y = 0, bw = 0, bj = 0; for (let q = 0; q < 4; q++) { const w = M.skinWeight[v * 4 + q]; if (!w) continue; const j = M.skinIndex[v * 4 + q], e = m[j]; if (!e) continue; y += w * (e[1] * M.position[v * 3] + e[5] * M.position[v * 3 + 1] + e[9] * M.position[v * 3 + 2] + e[13]); if (w > bw) { bw = w; bj = j; } } if (y < low) { low = y; who2 = bj; } }
      if (low < res.min) { res.min = low; res.at = f / N; res.joint = JOINTS[who2].name; } if (res.along.length < 5 * (f / N) + 0.99 || f === N) { if (f === N || f / N >= res.along.length / 5) res.along.push(low); }
    }
    out.push(res); c.dispose();
  }
  return { who, clips: out };
}
