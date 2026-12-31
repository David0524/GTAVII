/** What hand-skin.py paints on: a plain body at rest, its triangles by their places in the skin picture, and the arm's joints.  npx tsx tools/characters/hand-skin-export.ts <dir> */
import fs from 'node:fs'; import { BodyModel } from '../../src/characters/body/BodyModel'; import { formatReady } from '../../src/characters/format'; import { JOINTS } from '../../src/characters/rig'; import { generateAppearance } from '../../src/characters/body/appearance';
void (async () => {
  await formatReady(); const b = fs.readFileSync('public/characters/body.bin'), m = new BodyModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), a = generateAppearance(7, { sex: 1, age: 40 } as never), s = m.evaluate({ ...a.body, stature: a.stature }), dir = process.argv[2];
  const F = (n: string, x: ArrayBufferView) => fs.writeFileSync(`${dir}/${n}`, Buffer.from(x.buffer, x.byteOffset, x.byteLength)), idx = Uint32Array.from(m.indices('body', 0));
  F('pos.f32', Float32Array.from(s.pos)); F('nrm.f32', Float32Array.from((s as { nrm?: Float32Array }).nrm ?? [])); F('src.u16', m.splitSrc.slice()); F('uv.f32', m.splitUV.slice()); F('idx.u32', idx); F('sj.u8', m.skinJ.slice()); F('sw.u8', m.skinW.slice()); F('joints.f32', Float32Array.from(s.joints));
  fs.writeFileSync(`${dir}/meta.json`, JSON.stringify({ joints: JOINTS.map((j) => j.name) })); console.log('verts', s.pos.length / 3, 'split', m.splitSrc.length, 'triangles', idx.length / 3); process.exit(0);
})();
