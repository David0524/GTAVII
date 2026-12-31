/**
 * What the crowd wears, in the categories of research 1's count from film (docs/research/people/STREET_CLOTHES_1974.md, 247 adults on
 * midtown office plazas in warm weather), so that the two can be compared in numbers.
 *   npx tsx tools/crowd/wear.ts [--ids 1,2,...]    the pool's first 120 street people, or these bake ids, with their dyes
 * castcheck.ts uses it for real streets by hour and district.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { generateAppearance } from '../../src/characters/body/appearance';
import { generateOutfit, type Outfit } from '../../src/characters/wardrobe/outfit';
import { dyesOf, linOf, wearDye, type Dye, type RGB } from '../../src/characters/wardrobe/dye';
import { hash2 } from '../../src/characters/util/rng';

export interface Worn { sex: 'M' | 'F'; age: number; upper: string; upperCol: string; lower: string; lowerCol: string; build: 'slim' | 'avg' | 'full' }
/** the film's colour groups: black, navy and charcoal are one ("dark": the copy cannot split them) */
export function group(c: RGB): string {
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), X = f((0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.9505), Y = f(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]), Z = f((0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.089), L = 116 * Y - 16, a = 500 * (X - Y), b = 200 * (Y - Z), C = Math.hypot(a, b), h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  if (L < 27 && C < 22) return 'dark'; if (L > 78 && C < 14) return 'white'; if (C < 8) return L < 32 ? 'dark' : L > 74 ? 'white' : 'grey';
  if (h > 215 && h < 300) return L > 62 ? 'lightblue' : C < 13 && L > 36 ? 'grey' : L < 30 ? 'dark' : 'blue';
  if (h > 45 && h < 100 && C < 42) return L > 78 ? 'white' : L > 50 ? 'tan' : 'brown';
  if (h > 45 && h < 110) return L < 45 ? 'brown' : 'yellow'; if (h >= 100 && h < 200) return 'green'; if (h >= 300 && h < 345) return L > 60 ? 'pink' : 'purple'; return L > 62 ? 'pink' : h > 30 && h < 70 ? (L < 38 ? 'brown' : 'orange') : 'red';
}
export const STRONG = new Set(['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink']);
export function worn(p: { seed: number; archetype: string }, dye?: Dye | null): Worn {
  const a = generateAppearance(p.seed), o = wearDye(generateOutfit(p.seed ^ 0x5bd1e995, { sex: a.sex, age: a.age, archetype: p.archetype }), dye) as Outfit, f = (o.outer ?? o.top).fabric, w = (a.body.macro as { weight?: number }).weight ?? 0.5, man = a.sex >= 0.5, same = (q: string, r: string) => { const x = linOf(q), y = linOf(r); return Math.hypot(...x.map((v, k) => Math.cbrt(v) - Math.cbrt(y[k]))) < 0.06; };
  const upper = o.outer ? (/suitJacket/.test(o.outer.kind) ? (same(o.outer.fabric.color, o.bottom.fabric.color) ? 'suit' : 'sport') : /sportCoat|leisure/.test(o.outer.kind) ? 'sport' : o.outer.kind) : o.tie ? 'shirttie' : /tee|tank/.test(o.top.kind) ? 'tee' : /knitPolo|sweater|turtleneck/.test(o.top.kind) ? 'knit' : 'shirt', print = !o.outer && /floral|paisley|geometric|stripeH|plaid|check/.test(f.pattern);
  return { sex: man ? 'M' : 'F', age: a.age, upper, upperCol: print ? 'print' : group(linOf(f.color)), lower: o.dress ? 'dress' : o.bottom.kind, lowerCol: group(linOf(o.bottom.fabric.color)), build: w < 0.36 ? 'slim' : w > 0.62 ? 'full' : 'avg' };
}
export const share = (l: Worn[], k: keyof Worn) => { const m = new Map<string, number>(); for (const q of l) m.set(String(q[k]), (m.get(String(q[k])) ?? 0) + 1); return [...m].sort((p, q) => q[1] - p[1]).map(([n, c]) => `${n} ${((100 * c) / l.length).toFixed(0)}%`).join(', '); };
export function report(name: string, l: Worn[]) {
  const m = l.filter((p) => p.sex === 'M'), w = l.filter((p) => p.sex === 'F'), strong = (q: Worn[]) => `${((100 * q.filter((p) => STRONG.has(p.upperCol)).length) / Math.max(1, q.length)).toFixed(0)}%`;
  console.log(`${name}: ${l.length} people\n  men ${m.length}: ${share(m, 'upper')}\n    upper: ${share(m, 'upperCol')} | strong ${strong(m)} (film 12%)\n    trousers: ${share(m, 'lowerCol')}; ${share(m, 'lower')}\n  women ${w.length}: ${share(w, 'lower')}\n    upper: ${share(w, 'upperCol')} | strong ${strong(w)} (film 29%, print 18%)\n  build: ${share(l, 'build')} (film: full 21%, slim 4%)`);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const at = process.argv.indexOf('--ids'), ARCH = ['npc.commuter', 'npc.shopper', 'npc.loiterer', 'npc.gc_commuter'];
  const l: { seed: number; archetype: string }[] = at > 0 ? process.argv[at + 1].split(',').map(Number).filter((i) => i < 1000 || i >= 2000).map((i) => ({ seed: hash2(i * 7 + 1, 0xc0ffee), archetype: ARCH[i % 4] })) : JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../public/characters/crowd/pool.json'), 'utf8')).people.filter((p: { job?: string }) => !p.job).slice(0, 120);
  report('as baked', l.map((p) => worn(p)));
  report('in their dyes', l.flatMap((p) => { const a = generateAppearance(p.seed), o = generateOutfit(p.seed ^ 0x5bd1e995, { sex: a.sex, age: a.age, archetype: p.archetype }); return dyesOf(o, p.seed, a.sex < 0.5, a.skin.tone).map((d) => worn(p, d)); }));
}
