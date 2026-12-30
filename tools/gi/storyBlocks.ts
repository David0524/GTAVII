/**
 * Which map tiles (the bake's block size) the story uses most, to choose the ones baked at 1 m: every place a mission
 * file names, resolved by the game's own Places.   npx tsx tools/gi/storyBlocks.ts [--first 5]  (missions 1..n apart)
 */
import fs from 'node:fs';
import { Places, type PlaceRec } from '../../src/mission/places';
const J = (f: string) => JSON.parse(fs.readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'));
const P = J('content/places.json'), recs: PlaceRec[] = Array.isArray(P) ? P : Array.isArray(P.places) ? P.places : Object.values(P).flat().filter((v): v is PlaceRec => !!(v as PlaceRec)?.at);
const W = J('public/data/world.json') as { heroes: { id: string; x: number; z: number; name: string }[] };
const places = new Places(J('public/data/streets.json'), new Map(recs.map((r) => [r.id, r])), new Map(W.heroes.map((h) => [h.id, h])));
const i = process.argv.indexOf('--first'), first = i > 0 ? Number(process.argv[i + 1]) : 5;
const tiles = new Map<string, { x: number; z: number; missions: Set<number>; early: Set<number>; refs: Map<string, number> }>();
for (const f of fs.readdirSync(new URL('../../content/missions/', import.meta.url)).filter((n) => n.endsWith('.json'))) {
  const m = J(`content/missions/${f}`), n = m.number ?? 99;
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) return o.forEach(walk); if (o && typeof o === 'object') return Object.values(o).forEach(walk);
    if (typeof o !== 'string' || o.length > 60 || !(/^(loc|lm)\./.test(o) || /(St|Ave|Broadway) & /.test(o))) return;
    const r = places.resolve(o); if (!r) return;
    const a = Math.floor((r.x + 136) / 320), b = Math.floor((r.z + 144) / 224), k = `${a},${b}`, t = tiles.get(k) ?? { x: a * 320 - 136, z: b * 224 - 144, missions: new Set(), early: new Set(), refs: new Map() }; tiles.set(k, t);
    t.missions.add(n); if (n <= first) t.early.add(n); t.refs.set(r.name, (t.refs.get(r.name) ?? 0) + 1);
  };
  walk(m);
}
console.log(`unresolved: ${[...new Set(places.misses)].join(', ') || 'none'}`);
for (const [k, t] of [...tiles].sort((a, b) => b[1].early.size - a[1].early.size || b[1].missions.size - a[1].missions.size).slice(0, 12))
  console.log(`tile ${k.padEnd(6)} x ${t.x}..${t.x + 320} z ${t.z}..${t.z + 224}: ${t.missions.size} missions, of the first ${first}: ${[...t.early].sort().join(',') || '-'} | ${[...t.refs].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, c]) => `${n} ×${c}`).join(', ')}`);
