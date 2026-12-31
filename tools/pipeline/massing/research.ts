/**
 * Building research into the city: reads what the two research streams wrote (massing/research/east from claude/building-research-74,
 * massing/research/west from claude/building-research-74-west, copied as they are) and writes research.json, which build.ts takes like
 * the exteriors' files beside it. Then: npm run data:build, massing/rooms.ts, tools/interiors/clearHeroes.ts, bakeCuts.ts, data:lanes.
 *   npx tsx tools/pipeline/massing/research.ts [madison|chelsea|all]      each batch holds the ones before it; default all
 *
 * Entries that name the same old building hang together: half of a group would leave a hole or two houses in one place, so a
 * group goes in whole or waits whole. It waits when
 *   - one of its entries isn't certain (east: height and outline, or a removal; west: `ready`);
 *   - asked.json holds it for somebody's yes (and accepts single estimates);
 *   - exteriors have given one of its buildings a shape themselves (theirs stands);
 *   - a story room is in a building that would go;
 *   - a place of the story in the open would be inside the new house (a scene on a lot, or on a sidewalk the outline covers).
 * What waits, and why, is in CHANGES.md with everything that changed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { before } from './oldOutlines';
import { inRing, storySpots, wallDist, type Spot } from './spots';

type P = [number, number];
export interface Src { building: string | number; new: boolean; replaces: (string | number)[]; address?: string; built?: string | null; storeys?: string | null; heightCertain: boolean; outlineCertain: boolean; ready?: boolean; notReadyBecause?: string; parts: { id: string; top: number; ring: P[] }[] }
export interface File { /** houses the generator invented on lots that were car parks: taken out, and the ground is a bare lot */ carParks?: { replaces: number[]; address?: string }[]; remove?: { id: string | number; certain: boolean; why: string }[]; buildings: Src[] }
export interface Entry { building: number; address?: string; add?: boolean; like?: number; remove?: boolean; lot?: boolean; top?: number; floors?: number; parts?: { id: string; keepsId?: boolean; top: number; floors?: number; year?: number; ring: P[] }[] }
interface Item { block: string; old: number[]; gone?: string; src?: Src; ok: boolean; why?: string; lot?: boolean }
export interface Held { block: string; ids: number[]; why: string }

const MADISON = ['824', '825', '826', '827', '849', '850', '851', '853', '854', '855', '856', '857'];
const CHELSEA = (b: string) => +b >= 744 && +b <= 752 || +b >= 770 && +b <= 778 || +b >= 796 && +b <= 803 || +b >= 822 && +b <= 823;
export const inBatch = (batch: string, block: string) => batch === 'all' || MADISON.includes(block) || batch === 'chelsea' && CHELSEA(block);

/** the first whole number of a free-text field ("14 (demolition filing)", "about 11 for the tall part") */
const first = (s: unknown, lo: number, hi: number) => { const m = String(s ?? '').match(/\d+/g)?.map(Number).find((n) => n >= lo && n <= hi); return m; };

export function convert(files: { side: 'east' | 'west'; block: string; data: File }[], taken: ReadonlySet<number>, story: ReadonlyMap<number, string>, open: readonly Spot[] = [], asked: { accept?: Record<string, string>; hold?: Record<string, string> } = {}): { entries: (Entry & { block: string })[]; held: Held[] } {
  const items: Item[] = [];
  for (const { side, block, data } of files) {
    for (const r of data.remove ?? []) items.push({ block, old: [+r.id], gone: r.why, ok: r.certain, why: `building ${r.id}: not proven open in 1974` });
    for (const c of data.carParks ?? []) items.push({ block, old: c.replaces.map(Number), gone: 'car park', ok: true, lot: true });
    for (const b of data.buildings) items.push({ block, old: b.replaces.map(Number), src: b, ok: !!asked.accept?.[b.building] || (side === 'west' ? !!b.ready : b.heightCertain && b.outlineCertain),
      why: `${b.address ?? b.building}: ${side === 'west' ? b.notReadyBecause ?? 'not ready' : [!b.heightCertain && 'height', !b.outlineCertain && 'outline'].filter(Boolean).join(' and ') + ' not certain'}` });
  }
  const up = items.map((_, i) => i), root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i]))), by = new Map<number, number>();
  items.forEach((it, i) => { for (const id of [...it.old, ...(it.src && !it.src.new ? [+it.src.building] : [])]) { const o = by.get(id); if (o === undefined) by.set(id, i); else up[root(i)] = root(o); } });
  const groups = new Map<number, Item[]>(); items.forEach((it, i) => { const r = root(i); groups.set(r, [...(groups.get(r) ?? []), it]); });
  const entries: (Entry & { block: string })[] = [], held: Held[] = [];
  for (const g of groups.values()) {
    const old = [...new Set(g.flatMap((i) => i.old))], stays = new Set(g.filter((i) => i.src && !i.src.new).map((i) => +i.src!.building)), goes = old.filter((id) => !stays.has(id));
    const bad = g.filter((i) => !i.ok), mine = old.filter((id) => taken.has(id)), rooms = goes.filter((id) => story.has(id));
    const why = [...new Set(bad.map((i) => i.why!)), ...(mine.length ? [`exteriors gave ${mine.join(', ')} a shape`] : []), ...old.filter((id) => asked.hold?.[id]).map((id) => asked.hold![id]), ...rooms.map((id) => `${id} holds the story room ${story.get(id)}`)];
    for (const i of g) for (const p of i.src?.parts ?? []) { const s = open.filter((o) => inRing(o.x, o.z, p.ring) && wallDist(o.x, o.z, p.ring) > 0.5); if (s.length) why.push(`${i.src!.address ?? i.src!.building} would stand on ${s.length} places of the story in ${[...new Set(s.map((o) => o.at.split('.json')[0].replace(/^content\//, '')))].join(', ')}`); }
    if (why.length) { held.push({ block: g[0].block, ids: [...new Set([...old, ...g.flatMap((i) => (i.src ? [+i.src.building] : []))])], why: why.join('; ') }); continue; }
    for (const { src, block } of g) {
      if (!src) continue; const floors = first(src.storeys, 1, 110), year = first(src.built, 1800, 1974), id = +src.building;
      entries.push({ block, building: id, ...(src.address ? { address: src.address } : {}), ...(src.new ? { add: true, ...(src.replaces.length ? { like: +src.replaces[0] } : {}) } : {}), parts: src.parts.map((p, k) => ({ id: p.id, ...(k ? {} : { keepsId: true }), top: p.top, ...(floors && src.parts.length === 1 ? { floors } : {}), ...(year ? { year } : {}), ring: p.ring })) });
    }
    for (const id of goes) entries.push({ block: g.find((i) => i.old.includes(id))!.block, building: id, remove: true, ...(g.some((i) => i.lot && i.old.includes(id)) ? { lot: true } : {}) });
  }
  return { entries, held };
}

/** GREW.md: kept houses that got storeys after 1974, with the height before; a row without storeys there keeps the map's height (the city measured it before the storey was added) */
export function grew(md: string): { block: string; building: number; top: number; floors: number; address: string }[] {
  return md.split('\n').map((l) => l.split('|').map((c) => c.trim())).filter((c) => /^\d+\/\d+$/.test(c[1] ?? '')).flatMap((c) => { const m = c[5].replace(/\*\*|\([^)]*\)/g, '').match(/(\d+) st\D*([\d.]+)/); /* bold and remarks in brackets: corrections by hand */ if (!m) return []; const [, f, t] = m; return { block: c[1].split('/')[0], building: +c[3], top: +t, floors: +f, address: c[2] }; });
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const DIR = import.meta.dirname, R = path.join(DIR, 'research'), batch = process.argv[2] ?? 'all', read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
  const taken = new Set<number>(); for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.json') && n !== 'research.json')) for (const e of read(path.join(DIR, f)).buildings) { taken.add(e.building); if (e.with !== undefined) taken.add(e.with); }
  const story = new Map<number, string>(), I = read(path.resolve(DIR, '../../../public/data/interiors/index.json')); for (const b of I.b) for (const u of b[14]) if (I.kinds[u[0]] === 'hero') story.set(b[0], String(u[13] ?? 'hero'));
  const files = (['east', 'west'] as const).flatMap((side) => fs.readdirSync(path.join(R, side)).filter((n) => /^\d+(-\w+)?\.json$/.test(n)).map((n) => ({ side, block: n.match(/^\d+/)![0], data: read(path.join(R, side, n)) as File }))).filter((f) => inBatch(batch, f.block));
  const old = [...before().values()], indoors = (x: number, z: number) => old.some((r) => inRing(x, z, r[0]) && !r.slice(1).some((h) => inRing(x, z, h))), open = storySpots(path.resolve(DIR, '../../../content')).map((o) => ({ ...o, at: o.at.slice(o.at.indexOf('content/')) })).filter((o) => !indoors(o.x, o.z));
  const asked = read(path.join(DIR, 'asked.json')) as { accept?: Record<string, string>; hold?: Record<string, string> };
  const { entries, held } = convert(files, taken, story, open, asked), busy = new Set([...taken, ...entries.map((e) => e.building), ...held.flatMap((h) => h.ids)]);
  const heights = [...grew(fs.readFileSync(path.join(R, 'east/GREW.md'), 'utf8')), ...(read(path.join(R, 'west/heights_west.json')).buildings as { building: number; block: string; top: number; storeys: number | string; certainty: string; address: string }[])
    .filter((h) => { if (h.certainty !== 'assumed') return true; if (inBatch(batch, h.block)) held.push({ block: h.block, ids: [h.building], why: `${h.address}: height ${h.top} m is assumed` }); return false; }).map((h) => ({ ...h, floors: first(h.storeys, 1, 110)! }))];
  for (const h of heights) { if (!inBatch(batch, h.block)) continue; const hold = asked.hold?.[h.building]; if (hold) { held.push({ block: h.block, ids: [h.building], why: hold }); continue; } if (busy.has(h.building)) { if (!entries.some((e) => e.building === h.building)) held.push({ block: h.block, ids: [h.building], why: `${h.address}: old height ${h.top} m waits with its group or exteriors' shape` }); continue; } busy.add(h.building); entries.push({ block: h.block, building: h.building, address: h.address, top: h.top, floors: h.floors }); }
  entries.sort((a, b) => +a.block - +b.block || a.building - b.building);
  fs.writeFileSync(path.join(DIR, 'research.json'), `{"note": "written by research.ts (batch: ${batch}); do not edit", "buildings": [\n${entries.map((e) => JSON.stringify(e)).join(',\n')}\n]}\n`);
  const line = (e: Entry & { block: string }) => `| ${e.block} | ${e.building} | ${e.address ?? ''} | ${e.remove ? 'gone' : e.add ? `new, ${e.parts![0].top} m${e.like ? `, in place of ${e.like}` : ', on an empty lot'}` : e.parts ? `new outline, ${e.parts[0].top} m` : `height ${e.top} m, ${e.floors} storeys`} |`;
  fs.writeFileSync(path.join(DIR, 'CHANGES.md'), `# Buildings changed from the research (batch: ${batch})\n\nWritten by research.ts. ${entries.filter((e) => e.remove).length} gone, ${entries.filter((e) => e.add).length} new, ${entries.filter((e) => !e.add && e.parts).length} with a new outline, ${entries.filter((e) => !e.parts && !e.remove).length} with a new height.\n\n| Block | Building | Address | Change |\n|---|---|---|---|\n${entries.map(line).join('\n')}\n\n## Waiting\n\n| Block | Buildings | Why |\n|---|---|---|\n${held.sort((a, b) => +a.block - +b.block).map((h) => `| ${h.block} | ${h.ids.join(', ')} | ${h.why} |`).join('\n')}\n`);
  console.log(`research (${batch}): ${entries.length} entries, ${held.length} groups wait`);
}
