/** How big the head looks with its hair, on the baked bodies: npx tsx tools/crowd/bake/silhouette.ts. Oversight (30 Dec): from 20 m the eye takes the hair for the head, and a round
 *  head of hair over thin arms and legs reads as a girl.
 *   seen    height to the top of the hair over (top of the hair to the chin)
 *   round   how wide the hair is over the width of the shoulders
 *   thin    the girth of the upper arms and calves against the pool's middle woman or man (cloth included) */
import fs from 'node:fs';
import { unpackMesh } from '../../../src/characters/crowd/bakedPool';
import { CROWD_INDEX } from '../../../src/characters/crowd/bake';
import { JOINT_INDEX as JI } from '../../../src/characters/rig';
import { generateAppearance } from '../../../src/characters/body/appearance';
import { crowdHeads } from '../../characters/cast-heads';
export interface Silhouette { seen: number; round: number; width: number }
const HEAD = CROWD_INDEX[JI.Head];
export async function silhouette(p: { i: number; seed: number; verts: number; headId: string | null }, dir = 'public/characters/crowd'): Promise<Silhouette> {
  const b = fs.readFileSync(`${dir}/${p.i}.bin`), m = unpackMesh(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, p.verts), H = generateAppearance(p.seed).stature;
  let top = -9, low = 9, x0 = 9, x1 = -9, foot = 9, s = 0; for (let v = 0; v < p.verts; v++) foot = Math.min(foot, m.pos[v * 3 + 1]);
  const chin = H * (1 - 1 / (await crowdHeads(p))); // (soles at 0; the shoes lift nobody here: the bake keeps the body's own heights)
  for (let v = 0; v < p.verts; v++) { const x = m.pos[v * 3], y = m.pos[v * 3 + 1]; let w = 0; for (let c = 0; c < 4; c++) if (m.ji[v * 4 + c] === HEAD) w += m.jw[v * 4 + c];
    if (w > 0.5) { top = Math.max(top, y); low = Math.min(low, y); if (y > chin) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } } else if (!m.held![v] && y > H * 0.79 && y < H * 0.83) s = Math.max(s, Math.abs(x)); }
  return { seen: (top - foot) / (top - chin), round: (x1 - x0) / (2 * s), width: x1 - x0 };
}
if (process.argv[1]?.endsWith('silhouette.ts')) { const people = JSON.parse(fs.readFileSync('public/characters/crowd/pool.json', 'utf8')).people, R = []; for (const p of people) { const a = generateAppearance(p.seed), q = await silhouette(p); R.push({ i: p.i, sex: p.sex < 0.5 ? 'w' : 'm', age: p.age, H: a.stature.toFixed(2), weight: (a.body.macro as { weight: number }).weight.toFixed(2), hair: a.hair.style, grey: a.hair.grey.toFixed(2), seen: +q.seen.toFixed(2), round: +q.round.toFixed(2), width: +q.width.toFixed(2) }); }
  R.sort((a, b) => a.seen - b.seen); for (const r of R.slice(0, 40)) console.log(Object.values(r).join(' ')); for (const s of ['w', 'm']) { const v = R.filter((r) => r.sex === s).map((r) => r.seen); console.log(s, v.length, 'least', v[0], 'middle', v[v.length >> 1]); } }
