/**
 * Takes the engine's new buildings into a tree where others have worked on the same city files. A chunk is one binary file, so git can only take
 * one side whole and lose the other's work (integration, 25 Dec: 34 tiles hold streets' curbs and W 33rd Street). Here each part of a tile is
 * merged by itself, from three versions: what both began with (base), the engine's, and this tree's (ours).
 *   npm run data:graft -- <engine commit> [--base <commit>] [--ours <commit>]
 *   - tiles: buildings with their wall shadows, doors, ground, paint and marks; a part both sides changed stops the run, nothing is written;
 *   - furniture, parks: entry by entry, ours keeps its order; an entry the engine took away and ours moved stays, and is named;
 *   - the rooms' index, roofs and wall cuts are NOT merged but worked out again on ours (rooms.ts, clearHeroes.ts, bakeCuts.ts).
 * In the middle of `git merge` too: it reads commits, not the files with conflict marks, and writes the merged files; `git add public/data` after it.
 * Default base: the merge base; ours: HEAD. The same command does for the next batch.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { join, parts, type Parts } from './tileParts';
export { join, parts, type Parts };

/** wall shadows are listed by building: the two go together */
const GROUP: Record<string, string> = { 'WAO ': 'BLDG' };
/** the houses of a tile one by one: 16 bytes, then rings (shared/chunkFormat.ts) */
export function houses(b: Buffer): Map<number, Buffer> {
  const m = new Map<number, Buffer>(); let o = 4;
  for (let k = b.readUInt32LE(0); k > 0; k--) { const at = o, n = b.readUInt16LE(o + 14); o += 16; for (let r = 0; r < n; r++) o += 2 + 4 * b.readUInt16LE(o); m.set(b.readUInt32LE(at), b.subarray(at, o)); }
  if (o !== b.length || m.size !== b.readUInt32LE(0)) throw new Error('houses not understood'); return m;
}
/** both sides touched houses of one tile: the engine's list, with the houses only this tree changed (year, height, use: not the outline, the wall shadows hang on it) as they are here. A house here that the engine
 *  changed otherwise, took away, or never had, is for a person to decide */
function mergeHouses(b: Buffer, e: Buffer, o: Buffer): Buffer | null {
  const [B, E, O] = [b, e, o].map(houses); for (const id of B.keys()) if (!O.has(id)) return null;
  for (const [id, h] of O) { const was = B.get(id); if (was && h.equals(was)) continue; const eng = E.get(id); if (!was || !eng || !was.subarray(16).equals(h.subarray(16)) || !(eng.equals(was) || eng.equals(h))) return null; E.set(id, h); }
  return Buffer.concat([e.subarray(0, 4), ...E.values()]);
}
/** wall shadows house by house (2 bytes a corner, in the order of the tile's houses): those the engine changed, on a house that has its outline here too; on one drawn otherwise here it is for a person to decide */
function mergeShadows(lists: [Buffer, Buffer, Buffer], shades: [Buffer, Buffer, Buffer]): Buffer | null {
  const [B, E, O] = lists.map((list, k) => {
    const m = new Map<number, { rings: Buffer; at: number; ao: Buffer }>(); let at = 4;
    for (const [id, h] of houses(list)) { let n = 0; for (let r = h.readUInt16LE(14), q = 16; r > 0; r--) { const c = h.readUInt16LE(q); n += 2 * c; q += 2 + 4 * c; } m.set(id, { rings: h.subarray(16), at, ao: shades[k].subarray(at, at + n) }); at += n; }
    if (at !== shades[k].length) throw new Error('wall shadows not understood'); return m;
  }), out = Buffer.from(shades[2]);
  for (const [id, o] of O) { const b = B.get(id), e = E.get(id); if (!b || !e || b.ao.equals(e.ao)) continue; if (!o.rings.equals(e.rings)) return null; if (!o.ao.equals(b.ao) && !o.ao.equals(e.ao)) return null; e.ao.copy(out, o.at); }
  return out;
}
/** house by house, three ways: what only one side changed, added or took away is as that side has it; null where both changed the same house differently. Ours keeps its order */
function mergeById(b: Map<number, Buffer>, e: Map<number, Buffer>, o: Map<number, Buffer>): Map<number, Buffer> | null {
  const out = new Map<number, Buffer>(); for (const id of new Set([...o.keys(), ...e.keys()])) { const B = b.get(id), E = e.get(id), O = o.get(id), v = same(B, E) ? O : same(B, O) || same(E, O) ? E : null; if (v === null) return null; if (v) out.set(id, v); }
  return out;
}
/** doors (16 bytes) and walls (8): the house's number first, a count before them all */
const RECORD: Record<string, number> = { DOOR: 16, WALL: 8 };
function byHouse(b: Buffer, size: number): Map<number, Buffer> {
  if (b.length !== 4 + size * b.readUInt32LE(0)) throw new Error('records not understood'); const m = new Map<number, Buffer>();
  for (let at = 4; at < b.length; at += size) { const id = b.readUInt32LE(at), r = b.subarray(at, at + size), was = m.get(id); m.set(id, was ? Buffer.concat([was, r]) : r); } return m;
}
const counted = (n: number, l: Iterable<Buffer>) => { const c = Buffer.alloc(4); c.writeUInt32LE(n); return Buffer.concat([c, ...l]); };
/** a house's shadows are listed by corner, so they go with its outline: taken as one with it */
function shaded(list: Buffer, ao: Buffer): Map<number, Buffer> {
  const m = new Map<number, Buffer>(); let at = 4; for (const [id, h] of houses(list)) { let n = 0; for (let r = h.readUInt16LE(14), q = 16; r > 0; r--) { const c = h.readUInt16LE(q); n += 2 * c; q += 2 + 4 * c; } m.set(id, Buffer.concat([h.subarray(16), ao.subarray(at, at + n)])); at += n; }
  if (at !== ao.length) throw new Error('wall shadows not understood'); return m;
}
/** houses with their shadows. Shadows alone may differ on both sides (each saw other neighbors come or go): the engine's stand then, if it has the outline */
function mergeAll(b: Parts, e: Parts, o: Parts): [Buffer, Buffer] | null {
  const P = [b, e, o]; if (!P.every((x) => x.has('BLDG') && x.has('WAO '))) return null; const [Hb, He, Ho] = P.map((x) => houses(x.get('BLDG')!)), [Sb, Se, So] = P.map((x) => shaded(x.get('BLDG')!, x.get('WAO ')!)), H = mergeById(Hb, He, Ho); if (!H) return null;
  const ao: Buffer[] = []; for (const [id, h] of H) { const own = [same(Sb.get(id), Se.get(id)) ? So : Se, Se, So].map((x) => x.get(id)).find((x) => x && x.subarray(0, h.length - 16).equals(h.subarray(16))); if (!own) return null; ao.push(own.subarray(h.length - 16)); }
  return [counted(H.size, H.values()), counted(H.size, ao)];
}
const same = (a?: Buffer, b?: Buffer) => (a && b ? a.equals(b) : a === b);
/** the ground's polygons (kind 1 byte, rings) as a bag: ours, less what the engine took away, plus what it added; null where the engine took away one that is different here */
export function mergeGround(b: Buffer, e: Buffer, o: Buffer): Buffer | null {
  const list = (g: Buffer) => { const l: Buffer[] = []; let at = 4; for (let k = g.readUInt32LE(0); k > 0; k--) { const from = at, n = g.readUInt16LE(at + 1); at += 3; for (let r = 0; r < n; r++) at += 2 + 4 * g.readUInt16LE(at); l.push(g.subarray(from, at)); } if (at !== g.length) throw new Error('ground not understood'); return l; };
  const [B, E, O] = [b, e, o].map(list), take = (l: Buffer[], x: Buffer) => { const k = l.findIndex((y) => y.equals(x)); if (k >= 0) l.splice(k, 1); return k >= 0; };
  const gone = [...B], added = E.filter((x) => !take(gone, x)); for (const x of gone) if (!take(O, x)) return null; for (const x of added) if (!O.some((y) => y.equals(x))) O.push(x);
  return counted(O.length, O);
}
/** one tile; throws with the names of the parts both sides changed differently */
export function mergeTile(base: Buffer, engine: Buffer, ours: Buffer): Buffer {
  const [b, e, o] = [base, engine, ours].map(parts), tags = [...new Set([...o.keys(), ...e.keys()])], groups = new Map<string, string[]>(), out: Parts = new Map(o), bad: string[] = [];
  for (const t of tags) groups.set(GROUP[t] ?? t, [...(groups.get(GROUP[t] ?? t) ?? []), t]);
  for (const [g, ts] of groups) {
    if (ts.every((t) => same(b.get(t), e.get(t))) || ts.every((t) => same(e.get(t), o.get(t)))) continue; // the engine left it alone, or both did the same
    if (g === 'BLDG' && same(b.get('WAO '), o.get('WAO '))) { const h = mergeHouses(b.get(g)!, e.get(g)!, o.get(g)!); if (h) { out.set(g, h); const w = e.get('WAO '); if (w) out.set('WAO ', w); continue; } }
    // the other way round: the engine changed only years, heights or uses, this tree the outlines (keepMine.ts: what drifted in the public sources)
    if (g === 'BLDG' && same(b.get('WAO '), e.get('WAO '))) { const h = mergeHouses(b.get(g)!, o.get(g)!, e.get(g)!); if (h) { out.set(g, h); continue; } }
    if (g === 'BLDG' && same(b.get(g), e.get(g)) && [b, e, o].every((x) => x.has('WAO '))) { const w = mergeShadows([b, e, o].map((x) => x.get(g)!) as [Buffer, Buffer, Buffer], [b, e, o].map((x) => x.get('WAO ')!) as [Buffer, Buffer, Buffer]); if (w) { out.set('WAO ', w); continue; } }
    if (!ts.every((t) => same(b.get(t), o.get(t)))) { // both sides
      if (g === 'BLDG') { const m = mergeAll(b, e, o); if (m) { out.set(g, m[0]); out.set('WAO ', m[1]); continue; } }
      else if (g === 'GRND' && [b, e, o].every((x) => x.has(g))) { const m = mergeGround(b.get(g)!, e.get(g)!, o.get(g)!); if (m) { out.set(g, m); continue; } }
      else if (RECORD[g] && [b, e, o].every((x) => x.has(g))) { const n = RECORD[g], m = mergeById(byHouse(b.get(g)!, n), byHouse(e.get(g)!, n), byHouse(o.get(g)!, n)); if (m) { const l = [...m.values()]; out.set(g, counted(l.reduce((a, r) => a + r.length / n, 0), l)); continue; } }
    }
    if (!ts.every((t) => same(b.get(t), o.get(t)))) { bad.push(g || 'head'); continue; }
    for (const t of ts) { const p = e.get(t); if (p) out.set(t, p); else out.delete(t); }
  }
  if (bad.length) throw new Error(`both sides changed ${bad.join(', ')}`);
  return join(out);
}
/** entries as a bag: ours, less what the engine took away, plus what it added, at the end. `kept`: taken away there, changed here */
export function mergeList(base: unknown[], engine: unknown[], ours: unknown[]) {
  const bag = (l: unknown[]) => { const m = new Map<string, number>(); for (const v of l) { const k = JSON.stringify(v); m.set(k, (m.get(k) ?? 0) + 1); } return m; };
  const B = bag(base), E = bag(engine), gone = new Map<string, number>(), add = new Map<string, number>();
  for (const [k, n] of B) if (n > (E.get(k) ?? 0)) gone.set(k, n - (E.get(k) ?? 0)); for (const [k, n] of E) if (n > (B.get(k) ?? 0)) add.set(k, n - (B.get(k) ?? 0));
  const O = bag(ours); for (const [k, n] of add) { const has = (O.get(k) ?? 0) - (B.get(k) ?? 0); if (has > 0) add.set(k, Math.max(0, n - has)); } // taken over already
  const list = ours.filter((v) => { const k = JSON.stringify(v), n = gone.get(k) ?? 0; if (!n) return true; gone.set(k, n - 1); return false; });
  for (const v of engine) { const k = JSON.stringify(v), n = add.get(k) ?? 0; if (n) { add.set(k, n - 1); list.push(v); } }
  return { list, kept: [...gone].filter(([, n]) => n > 0).map(([k]) => k) };
}
type Json = Record<string, unknown>;
export function mergeJson(base: unknown, engine: unknown, ours: unknown, at: string, notes: string[]): unknown {
  const s = JSON.stringify; if (s(base) === s(engine) || s(engine) === s(ours)) return ours; if (s(base) === s(ours)) return engine;
  if (Array.isArray(base) && Array.isArray(engine) && Array.isArray(ours)) { const r = mergeList(base, engine, ours); for (const k of r.kept) notes.push(`${at}: the engine took away ${k.slice(0, 80)}, changed here: stays as here`); return r.list; }
  if ([base, engine, ours].every((v) => v && typeof v === 'object' && !Array.isArray(v))) { const [b, e, o] = [base, engine, ours] as Json[], out: Json = {}; for (const k of new Set([...Object.keys(o), ...Object.keys(e)])) { const v = mergeJson(b[k], e[k], o[k], `${at}.${k}`, notes); if (v !== undefined) out[k] = v; } return out; }
  throw new Error(`${at}: both sides changed it`);
}

function main() {
  const root = path.resolve(import.meta.dirname, '../../..'), git = (...a: string[]) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 28 });
  const arg = process.argv.slice(2), opt = (n: string) => { const i = arg.indexOf(n); return i < 0 ? undefined : arg.splice(i, 2)[1]; }, baseArg = opt('--base'), ours = git('rev-parse', opt('--ours') ?? 'HEAD').toString().trim();
  if (!arg[0]) throw new Error('npm run data:graft -- <engine commit> [--base <commit>] [--ours <commit>]');
  const engine = git('rev-parse', arg[0]).toString().trim(), bases = baseArg ? [baseArg] : git('merge-base', '--all', ours, engine).toString().trim().split('\n'), base = git('rev-parse', bases[0]).toString().trim();
  for (const b of bases.slice(1)) if (git('diff', '--name-only', base, b, '--', 'public/data').length) throw new Error(`several merge bases with different city data: name one with --base (${bases.join(' ')})`);
  const at = (r: string, f: string) => { try { return execFileSync('git', ['show', `${r}:${f}`], { cwd: root, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
  const changed = git('diff', '--name-only', base, engine, '--', 'public/data').toString().trim().split('\n').filter(Boolean), write = new Map<string, Buffer | null>(), bad: string[] = [], notes: string[] = []; let tiles = 0, both = 0;
  for (const f of changed) {
    if (f.startsWith('public/data/interiors/')) continue; // worked out again below
    const b = at(base, f), e = at(engine, f), o = at(ours, f);
    try {
      if (same(b ?? undefined, o ?? undefined)) { write.set(f, e); continue; } if (same(e ?? undefined, o ?? undefined)) { write.set(f, o); continue; }
      if (!b || !e || !o) throw new Error('added or taken away on one side, changed on the other');
      if (f.includes('/chunks/')) { write.set(f, mergeTile(b, e, o)); tiles++; } else if (f.endsWith('.json')) write.set(f, Buffer.from(JSON.stringify(mergeJson(...([b, e, o].map((x) => JSON.parse(x.toString())) as [unknown, unknown, unknown]), path.basename(f), notes)))); else throw new Error('changed on both sides'); both++;
    } catch (x) { bad.push(`${f}: ${(x as Error).message}`); }
  }
  if (bad.length) { console.error(`Nothing written. Needs a decision:\n  ${bad.join('\n  ')}`); process.exit(1); }
  // the index and what hangs on it start from ours
  for (const f of git('ls-tree', '-r', '--name-only', ours, '--', 'public/data/interiors/index.json', 'public/data/interiors/cuts.json', 'public/data/interiors/traversal').toString().trim().split('\n')) write.set(f, at(ours, f));
  for (const [f, b] of write) { const p = path.join(root, f); if (b) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); } else fs.rmSync(p, { force: true }); }
  console.log(`base ${base.slice(0, 9)}, engine ${engine.slice(0, 9)}, ours ${ours.slice(0, 9)}: ${write.size} files written, ${both} changed on both sides and merged (${tiles} tiles)`); for (const n of notes) console.log('  ' + n);
  for (const t of ['tools/pipeline/massing/walls.ts', 'tools/pipeline/massing/houseIds.ts', 'tools/pipeline/massing/rooms.ts', 'tools/interiors/clearHeroes.ts', 'tools/interiors/bakeCuts.ts']) execFileSync(process.execPath, ['--import', 'tsx', t], { cwd: root, stdio: 'inherit' });
  console.log('Now: git add public/data src/world/houseIds.json, then npx tsx --test tests/cityShapes.test.ts tests/openings.test.ts');
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
