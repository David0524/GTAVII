/**
 * Buildings changed: which blocks need new light, and bake them.
 *   npx tsx tools/gi/rebake.mts --ids 5652,457,2598:7 [--dry]          ids of the map's buildings; `:7` = it was 7 m high before, so its shadow moves too
 *   npx tsx tools/gi/rebake.mts --ids @changed.txt                      the same from a file (any separators)
 *   npx tsx tools/gi/rebake.mts --since <commit>                        every house of the map that is new, gone, redrawn or higher or lower than in that commit (the one the light
 *                                                                       was baked on), or between two: a..b; --ids adds the detailed fronts, which the map doesn't know
 *   npx tsx tools/gi/rebake.mts --blocks herald,penn                    these blocks, whatever changed
 *   --all: blocks that have no light yet as well (else only those with a file in public/data/gi)
 * A block is affected when a changed building stands within 40 m of it (its colour and shape in the light thrown back), or within the reach of the shadow it gained
 * or lost (2.7 x the change in height: a sun 20 degrees up; 150 m at most, as far as a bake looks). The checkout it runs in is what gets baked: merge the buildings first.
 * Each block: baked, compared with the file it replaces (near the change it should differ, far from it not), written with its boot file, entered in blocks.json.
 * About 3 to 6 minutes a block on 4 cores. Ends with 1 if a block failed or its light changed far from any change.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { readChunk } from '../../src/shared/chunkFormat';
import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings';

const ROOT = path.resolve(import.meta.dirname, '../..'), DATA = path.join(ROOT, 'public/data'), OUT = path.join(DATA, 'gi'), argv = process.argv.slice(2), arg = (k: string, d = '') => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
type Box = [x0: number, x1: number, z0: number, z1: number];
const gap = (a: Box, b: Box) => Math.hypot(Math.max(a[0] - b[1], b[0] - a[1], 0), Math.max(a[2] - b[3], b[2] - a[3], 0));
const join = (a: Box | undefined, b: Box): Box => (a ? [Math.min(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3])] : [...b]);
export const REACH = 40, SHADOW = 2.7, FAR = 150;
/** the blocks a set of changes touches, with why */
export function affected(blocks: Record<string, Box>, changes: { id: number; box: Box; dh: number }[]): Map<string, { ids: number[]; box: Box }> {
  const out = new Map<string, { ids: number[]; box: Box }>();
  for (const c of changes) for (const [b, box] of Object.entries(blocks)) if (gap(box, c.box) <= Math.min(FAR, Math.max(REACH, Math.abs(c.dh) * SHADOW))) { const o = out.get(b); out.set(b, { ids: [...(o?.ids ?? []), c.id], box: join(o?.box, c.box) }); }
  return out;
}
type House = { box: Box; h: number; /** its outline, to see a redrawn one */ key: string };
/** what changed between two maps: an outline or a height; a house that came or went throws or takes a whole shadow */
export function differences(was: Map<number, House>, now: Map<number, House>): { id: number; box: Box; dh: number }[] {
  const out: { id: number; box: Box; dh: number }[] = [];
  for (const [id, b] of now) { const a = was.get(id); if (!a) out.push({ id, box: b.box, dh: b.h }); else if (a.key !== b.key) out.push({ id, box: join(a.box, b.box), dh: Math.max(a.h, b.h) }); else if (Math.abs(a.h - b.h) > 0.05) out.push({ id, box: b.box, dh: b.h - a.h }); }
  for (const [id, a] of was) if (!now.has(id)) out.push({ id, box: a.box, dh: -a.h }); return out;
}
/** where the map's buildings stand and how high they are, now or in a commit; now with their detailed fronts, unless `bare` */
async function buildings(rev = '', bare = false): Promise<Map<number, House>> {
  const get = (f: string): Buffer | null => { if (!rev) return fs.readFileSync(path.join(DATA, f)); try { return execFileSync('git', ['show', `${rev}:public/data/${f}`], { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
  // corrections can sit in the reader itself (chunkFormat.ts: houses left out or reshaped), so an old map is read by its own reader
  let read = readChunk; if (rev) { const f = path.join(ROOT, 'src/shared', `.since_${process.pid}.ts`); try { fs.writeFileSync(f, execFileSync('git', ['show', `${rev}:src/shared/chunkFormat.ts`], { cwd: ROOT })); read = ((await import(f)) as { readChunk: typeof readChunk }).readChunk; } finally { fs.rmSync(f, { force: true }); } }
  const m = new Map<number, House>(), text = get('world.json'); if (!text) throw new Error(`no map in '${rev}'`);
  const world = JSON.parse(text.toString('utf8')) as { chunkSize: number; chunks: { key: string; i: number; j: number }[] }, S = world.chunkSize;
  const put = (id: number, box: Box, h: number, key = '') => { const o = m.get(id); m.set(id, { box: join(o?.box, box), h: Math.max(o?.h ?? 0, h), key: (o?.key ?? '') + key }); };
  for (const c of world.chunks) {
    const b = get(`chunks/${c.key}.bin`); if (!b) continue; const ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S;
    for (const q of read(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) { const r = q.rings[0]; if (!r?.length) continue; const xs = r.filter((_, i) => !(i & 1)), zs = r.filter((_, i) => i & 1); put(q.id, [Math.min(...xs) + ox, Math.max(...xs) + ox, Math.min(...zs) + oz, Math.max(...zs) + oz], q.height, `${c.key}:${r.map((v) => Math.round(v * 20)).join()};`); }
  }
  if (!rev && !bare) for (const s of Object.values(HERO_BUILDINGS)) if (s.gameId) put(s.gameId, s.bbox as Box, 0);
  return m;
}
if (process.argv[1]?.endsWith('rebake.mts')) {
  const blocks = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'blocks.json'), 'utf8')) as Record<string, { box: Box }>).map(([k, v]) => [k, v.box])), have = (b: string) => fs.existsSync(path.join(OUT, `${b}.bin`));
  let work: Map<string, { ids: number[]; box: Box | null }>;
  if (arg('blocks')) { work = new Map(arg('blocks').split(',').map((b) => { if (!blocks[b]) throw new Error(`no block '${b}' in tools/gi/blocks.json`); return [b, { ids: [], box: null }]; })); }
  else {
    const raw = arg('ids'), text = raw.startsWith('@') ? fs.readFileSync(raw.slice(1), 'utf8') : raw, since = arg('since'), list = text.split(/[^\d:.]+/).filter(Boolean).map((t) => t.split(':').map(Number)); if (!list.length && !since) throw new Error('needs --ids, --since or --blocks (see the top of this file)');
    const all = await buildings(), gone = list.filter(([id]) => !all.has(id)).map(([id]) => id), changes = list.filter(([id]) => all.has(id)).map(([id, was]) => { const b = all.get(id)!; return { id, box: b.box, dh: was === undefined ? 0 : b.h - was }; });
    if (since) { const d = differences(await buildings(since.split('..')[0]), await buildings(since.split('..')[1] ?? '', true)); console.log(`${d.length} houses differ from ${since}`); changes.push(...d); }
    if (gone.length) console.log(`NOT ON THE MAP: ${gone.join(', ')} (taken down? then name a neighbour, or the block with --blocks)`);
    const hit = affected(blocks, changes), out = changes.filter((c) => ![...hit.values()].some((h) => h.ids.includes(c.id))); if (out.length) console.log(`in no baked block's reach: ${out.map((c) => c.id).join(', ')}`);
    work = hit;
  }
  if (!argv.includes('--all') && !arg('blocks')) for (const b of [...work.keys()]) if (!have(b)) { console.log(`${b}: touched, but it has no light yet (--all bakes it)`); work.delete(b); }
  for (const [b, w] of work) console.log(`${b}: ${w.ids.length ? `buildings ${[...new Set(w.ids)].join(', ')}` : 'asked for'}`);
  if (argv.includes('--dry') || !work.size) process.exit(0);
  const tmp = path.join(ROOT, 'tools/gi/out/before'); fs.mkdirSync(tmp, { recursive: true }); let bad = 0; const rows: string[] = [];
  for (const [b, w] of work) {
    const file = path.join(OUT, `${b}.bin`), old = path.join(tmp, `${b}.bin`), t0 = Date.now(), had = have(b); if (had) fs.copyFileSync(file, old);
    const log = path.join(tmp, `${b}.log`), fd = fs.openSync(log, 'w'), r = spawnSync('npx', ['tsx', path.join(import.meta.dirname, 'bake.mts'), '--block', b], { cwd: ROOT, stdio: ['ignore', fd, fd] }); fs.closeSync(fd);
    if (r.status !== 0) { bad++; if (had) fs.copyFileSync(old, file); rows.push(`${b}: FAILED, the old file stays (${log})`); console.log(rows.at(-1)); continue; }
    const size = [file, file.replace(/\.bin$/, '.low.bin')].map((f) => `${(fs.statSync(f).size / 1e6).toFixed(2)} MB`).join(' + '); let note = 'first light';
    if (had && w.box) {
      const c = spawnSync('npx', ['tsx', path.join(import.meta.dirname, 'compare.mts'), file, old, '--box', w.box.join(','), '--times', '12:00,22:00'], { cwd: ROOT, encoding: 'utf8' });
      // medians by distance from the changed buildings; beyond 64 m two bakes of one scene differ by 1 to 3%
      const med = (c.stdout ?? '').split('\n').map((l) => /^ {2}(\d+) to \S+\s+(\d+)\s+([\d.]+)%/.exec(l)).filter((m) => m !== null).map((m) => ({ from: +m[1], n: +m[2], v: +m[3] })), at = (f: (d: number) => boolean) => Math.max(0, ...med.filter((m) => f(m.from) && m.n > 200).map((m) => m.v)), nearBy = at((d) => d < 48), far = at((d) => d >= 64);
      if (c.status !== 0 || !med.length) { note = 'NOT COMPARED (the block changed its size, or an old format)'; } else { note = `light changed by ${nearBy.toFixed(1)}% near the buildings, ${far.toFixed(1)}% beyond 64 m`; if (far > 6) { bad++; note += ': MORE THAN CHANCE. Did something else change there too?'; } }
    } else if (had) note = 'not compared (no buildings named)';
    rows.push(`${b}: ${size}, ${((Date.now() - t0) / 1000).toFixed(0)} s, ${note}`); console.log(rows.at(-1));
  }
  console.log(`\n${rows.join('\n')}\n${bad ? `${bad} to look at` : 'all good'}`); process.exit(bad ? 1 : 0);
}
