/**
 * Puts a pool in the order the game takes it (44 people on High, 53 on Ultra, 30 on Medium, more with ?crowdpeople=), so that any first N
 * look like a 1973 street (docs/refs/crowd.md): half women, hats rare, hardly a skirt below the knee, scanned faces used evenly,
 * ages near the 1970 census of Manhattan (docs/refs/crowd.md; fewer past 65: working streets), one in five with grey hair, no haircut on everyone.
 *   npx tsx tools/crowd/bake/order.ts <pool dir>      rewrites pool.json; people with a job stay last
 */
import fs from 'node:fs';
import path from 'node:path';
import { generateAppearance } from '../../../src/characters/body/appearance';
import { generateOutfit } from '../../../src/characters/wardrobe/outfit';
import { kitFor } from '../../../src/characters/wardrobe/kits';

/** the most of each among the first N, as a share */
const GREY = 0.2, AGES: [number, number, number][] = [[25, 34, 0.22], [35, 44, 0.24], [45, 54, 0.23], [55, 64, 0.18], [65, 120, 0.13]], HATS = 0.045, LONG_SKIRTS = 0.03, WOMEN = 0.5;
const file = path.join(process.argv[2], 'pool.json'), pool = JSON.parse(fs.readFileSync(file, 'utf8'));
interface P { i: number; seed: number; archetype: string; sex: number; headId: string | null; job?: string }
const jobs: P[] = pool.people.filter((p: P) => p.job), left: (P & { hat: boolean; long: boolean; cut: string; age: number; grey: boolean; hair: string })[] = pool.people.filter((p: P) => !p.job).map((p: P) => {
  const a = generateAppearance(p.seed), o = generateOutfit(p.seed ^ 0x5bd1e995, { sex: a.sex, age: a.age, archetype: p.archetype }), k = kitFor(o, a.sex, p.seed)?.id ?? '';
  return { ...p, age: a.age, grey: a.hair.grey > 0.4, hair: `${a.sex < 0.5}${a.hair.style}${a.hair.grey > 0.4}`, hat: !!o.hat, long: k === 'mh_women_top_skirt', cut: `${o.outer?.kind ?? o.top.kind}|${o.dress ? 'dress' : o.bottom.kind}` };
});
const out: typeof left = [], faces = new Map<string, number>(), cuts = new Map<string, number>(); const ages = AGES.map(() => 0), hairs = new Map<string, number>(), band = (p: { age: number }) => AGES.findIndex(([a, b]) => p.age >= a && p.age < b + 1); let w = 0, hats = 0, long = 0, grey = 0;
while (left.length) {
  const n = out.length + 1, cost = (p: (typeof left)[0]) => ((p.sex < 0.5) === (w < WOMEN * n) ? 0 : 100) + (p.hat && hats + 1 > HATS * n + 0.5 ? 40 : 0) + (p.long && long + 1 > LONG_SKIRTS * n + 0.5 ? 40 : 0) + (p.headId ? 6 * (faces.get(p.headId) ?? 0) : 2) + 1.5 * (cuts.get(p.cut) ?? 0)
    + Math.max(0, ages[band(p)] + 1 - AGES[band(p)][2] * n - 0.5) * 14 + (p.grey && grey + 1 > GREY * n + 0.5 ? 30 : 0) + 120 * Math.max(0, ((hairs.get(p.hair) ?? 0) + 1) / (n + 6) - 0.1);
  const p = left.reduce((a, b) => (cost(b) < cost(a) ? b : a)); left.splice(left.indexOf(p), 1); out.push(p);
  ages[band(p)]++; if (p.grey) grey++; hairs.set(p.hair, (hairs.get(p.hair) ?? 0) + 1); if (p.sex < 0.5) w++; if (p.hat) hats++; if (p.long) long++; if (p.headId) faces.set(p.headId, (faces.get(p.headId) ?? 0) + 1); cuts.set(p.cut, (cuts.get(p.cut) ?? 0) + 1);
}
for (const N of [30, 44, 90, 167, out.length]) { const L = out.slice(0, N); console.log(`first ${L.length}: ${L.filter((p) => p.sex < 0.5).length} women, ages ${AGES.map(([a, b]) => L.filter((p) => p.age >= a && p.age < b + 1).length).join('/')}, ${L.filter((p) => p.grey).length} grey, ${L.filter((p) => p.hat).length} hats, ${L.filter((p) => p.long).length} long skirts, most of one scanned face ${Math.max(0, ...Object.values(L.reduce((c: Record<string, number>, p) => { if (p.headId) c[p.headId] = (c[p.headId] ?? 0) + 1; return c; }, {})))}`); }
pool.people = [...out.map(({ hat: _h, long: _l, cut: _c, grey: _g, hair: _k, ...p }) => p), ...jobs]; fs.writeFileSync(file, JSON.stringify(pool));
