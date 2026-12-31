/**
 * The batch list for the whole playable map (docs/GI_STREAMING.md): the blocks to bake, what each costs, which ones the story
 * uses, and what a player downloads who follows it. Sizes and minutes are scaled by area from the blocks already baked.
 *   npx tsx tools/gi/plan.mts [--cap 60] [--min-per-block 6.5] [--sizes id=fullMB/lowMB/km2,...]
 */
import fs from 'node:fs';
import { Places, type PlaceRec } from '../../src/mission/places';
import { PLAYABLE_CORE as C, PLAYABLE_ANNEX as A } from '../../src/shared/bounds';
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const J = (f: string) => JSON.parse(fs.readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')), MB = 1048576;
const out4 = (v: number, s: number) => (s < 0 ? Math.floor(v / 4) : Math.ceil(v / 4)) * 4;
// Edges: Madison's west and north edges are kept, the rest divides the playable area evenly; multiples of 4 m (one lattice).
const split = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => i === n ? b : a + 4 * Math.round((b - a) * i / n / 4));
const xs = [...split(out4(C.minX, -1), -136, 4), out4(C.maxX, 1)], zs = [...split(out4(C.minZ, -1), -284, 4), out4(C.maxZ, 1)];
interface Block { id: string; box: [number, number, number, number]; km2: number; missions: Set<number>; refs: Map<string, number>; route: number }
const blocks: Block[] = [];
const add = (id: string, box: Block['box']) => blocks.push({ id, box, km2: (box[1] - box[0]) * (box[3] - box[2]) / 1e6, missions: new Set(), refs: new Map(), route: 0 });
for (let j = zs.length - 2; j >= 0; j--) for (let i = xs.length - 2; i >= 0; i--) add(`${'edcba'[i]}${zs.length - 1 - j}`, [xs[i], xs[i + 1], zs[j], zs[j + 1]]);
add('annex', [out4(A.minX, 1), out4(A.maxX, 1), out4(A.minZ, -1), out4(A.maxZ, 1)]);
const at = (x: number, z: number) => blocks.find(({ box: b }) => x >= b[0] && x < b[1] && z >= b[2] && z < b[3]);
const dist = ({ box: b }: Block, x: number, z: number) => Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3]));
// The story: every place a mission file names, in the order it names them.
const P = J('content/places.json'), recs: PlaceRec[] = Array.isArray(P) ? P : Array.isArray(P.places) ? P.places : Object.values(P).flat().filter((v): v is PlaceRec => !!(v as PlaceRec)?.at);
const places = new Places(J('public/data/streets.json'), new Map(recs.map((r) => [r.id, r])), new Map(J('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const warn = console.warn; console.warn = () => {};
const stops = new Map<number, { x: number; z: number }[]>(); let outside = 0;
for (const f of fs.readdirSync(new URL('../../content/missions/', import.meta.url)).filter((n) => n.endsWith('.json'))) {
  const m = J(`content/missions/${f}`), n: number = m.number ?? 99, list: { x: number; z: number }[] = []; stops.set(n, [...(stops.get(n) ?? []), ...list]);
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) return o.forEach(walk); if (o && typeof o === 'object') return Object.values(o).forEach(walk);
    if (typeof o !== 'string' || o.length > 60 || !(/^(loc|lm)\./.test(o) || /(St|Ave|Broadway) & /.test(o))) return;
    const r = places.resolve(o); if (!r) return; const b = at(r.x, r.z); if (!b) { outside++; return; }
    b.missions.add(n); b.refs.set(r.name, (b.refs.get(r.name) ?? 0) + 1); list.push({ x: r.x, z: r.z });
  };
  walk(m); stops.set(n, list);
}
console.warn = warn;
/** along the street grid from story place to story place, a call every 20 m */
const follow = (each: (x: number, z: number, m: number) => void, done: (n: number) => void) => {
  let p: { x: number; z: number } | null = null;
  for (const n of [...stops.keys()].sort((a, b) => a - b)) {
    for (const s of stops.get(n)!) {
      if (p) for (const [a, b] of [[p, { x: s.x, z: p.z }], [{ x: s.x, z: p.z }, s]]) { const L = Math.hypot(b.x - a.x, b.z - a.z); for (let d = 0; d < L; d += 20) each(a.x + (b.x - a.x) * d / L, a.z + (b.z - a.z) * d / L, Math.min(20, L - d)); }
      each(s.x, s.z, 0); p = s;
    }
    done(n);
  }
};
follow((x, z, m) => { const b = at(x, z); if (b) b.route += m; }, () => {});
// Measured sizes: the shipped files, or --sizes for blocks baked elsewhere.
const known: { id: string; full: number; low: number; km2: number }[] = [];
for (const { id, box: q } of J('public/data/gi/blocks.json').blocks as { id: string; box: number[] }[]) { // (x0, z0, x1, z1 here)
  const s = (n: string) => fs.statSync(new URL(`../../public/data/gi/${n}`, import.meta.url)).size / MB;
  known.push({ id, full: s(`${id}.bin`), low: s(`${id}.low.bin`), km2: (q[2] - q[0]) * (q[3] - q[1]) / 1e6 });
}
for (const s of arg('sizes', '').split(',').filter(Boolean)) { const [id, v] = s.split('='), [full, low, km2] = v.split('/').map(Number); known.push({ id, full, low, km2 }); }
const sum = (f: (k: typeof known[0]) => number) => known.reduce((a, k) => a + f(k), 0), K = sum((k) => k.km2), full = sum((k) => k.full) / K, low = sum((k) => k.low) / K, mins = Number(arg('min-per-block', '6.5')) / 0.1165;
const cap = Number(arg('cap', '60')), order = [...blocks].sort((a, b) => b.missions.size - a.missions.size || b.route - a.route), all = blocks.reduce((a, b) => a + b.km2, 0);
let total = all * low; const fine = new Set<Block>(); for (const b of order) if (b.route > 0 && total + b.km2 * full <= cap) { fine.add(b); total += b.km2 * full; }
console.log(`measured: ${known.map((k) => `${k.id} ${k.full.toFixed(2)} + ${k.low.toFixed(2)} MB for ${k.km2.toFixed(3)} km2`).join('; ')} -> ${full.toFixed(1)} + ${low.toFixed(1)} MB per km2`);
console.log(`${blocks.length} blocks, ${all.toFixed(2)} km2: everything ${(all * (full + low)).toFixed(0)} MB, coarse only ${(all * low).toFixed(1)} MB, ${(all * mins / 60).toFixed(1)} h of baking; under ${cap} MB: ${fine.size} in full, ${total.toFixed(0)} MB (${outside} story places lie outside)\n`);
console.log('| block | box x0,x1,z0,z1 | missions | km driven | places | full MB | coarse MB | min | ship |\n|---|---|---|---|---|---|---|---|---|');
for (const b of order) console.log(`| ${b.id} | ${b.box.join(', ')} | ${b.missions.size} | ${(b.route / 1000).toFixed(1)} | ${[...b.refs].sort((p, q) => q[1] - p[1]).slice(0, 2).map(([n, c]) => `${n} x${c}`).join('; ') || '-'} | ${(b.km2 * full).toFixed(1)} | ${(b.km2 * low).toFixed(2)} | ${(b.km2 * mins).toFixed(1)} | ${fine.has(b) ? 'full' : 'coarse'} |`);
// The download along the story: straight along the street grid from place to place; the game's own distances (BakedLight.ts).
const got = new Set<string>(); let mb = 0, before = 0, metres = 0;
console.log('\nfollowing the story, each file fetched once:');
follow((x, z, m) => {
  metres += m;
  for (const b of blocks) for (const [k, r, s] of [['low', 330, low], ['full', 150, full]] as const) if ((k === 'low' || fine.has(b)) && dist(b, x, z) < r && !got.has(k + b.id)) { got.add(k + b.id); mb += b.km2 * s; }
}, (n) => { if (mb > before) console.log(`  mission ${n}: +${(mb - before).toFixed(1)} MB, ${mb.toFixed(1)} so far, ${(metres / 1000).toFixed(1)} km`); before = mb; });
