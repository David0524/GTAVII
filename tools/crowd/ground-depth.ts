/** How far below the ground each fall, lying and get-up clip goes, at five moments: npx tsx tools/crowd/ground-depth.ts [seed ...]
 *  The lowest vertex of the body on flat ground (cm), and where on the resting person it sits (share of the height: 0 foot, 0.3 knee,
 *  about 0.6 a hanging hand). Baked frames of the crowd: the same clips the near ring plays. */
import fs from 'node:fs';
import { BodyModel } from '../../src/characters/body/BodyModel';
import { AnimLibrary } from '../../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../../src/characters/anim/authored';
import { formatReady } from '../../src/characters/format';
import { computeTemplate } from '../../src/characters/crowd/templateBuild';
import { CROWD_INDEX } from '../../src/characters/crowd/bake';
import { crowdJoint } from '../../src/characters/rig';

await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); registerAuthored(lib);
for (const seed of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [101, 7, 33, 90]) {
  const r = computeTemplate(body, lib, { i: 0, seed, kind: 'general', ctx: { archetype: 'npc.commuter' }, police: false, actions: 8, kits: false } as never, () => undefined), { data, clips } = r.baked, per = data.length / r.baked.frames;
  const m = r.lods[0].main as unknown as { vertexCount: number; position: Float32Array; skinIndex: ArrayLike<number>; skinWeight: ArrayLike<number> }; let o = 0;
  console.log(`seed ${seed}, ${r.appearance.sex < 0.5 ? 'woman' : 'man'} ${r.appearance.stature.toFixed(2)} m, ${r.outfit.bottom.kind}`);
  for (const c of clips) {
    if (/fall|down|get_up|pick_up/.test(c.name)) console.log(`  ${c.name.padEnd(13)}`, [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const k = (o + Math.round(f * (c.frames - 1))) * per; let low = 9, at = 0;
      for (let v = 0; v < m.vertexCount; v++) { let y = 0; for (let q = 0; q < 4; q++) { const w = m.skinWeight[v * 4 + q], b = k + CROWD_INDEX[crowdJoint(m.skinIndex[v * 4 + q])] * 12 + 4; if (w) y += w * (data[b] * m.position[v * 3] + data[b + 1] * m.position[v * 3 + 1] + data[b + 2] * m.position[v * 3 + 2] + data[b + 3]); } if (y < low) { low = y; at = m.position[v * 3 + 1] / r.appearance.stature; } }
      return `${(low * 100).toFixed(0)} (${at.toFixed(2)})`.padStart(11);
    }).join(''));
    o += c.frames;
  }
}
