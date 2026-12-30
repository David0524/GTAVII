/**
 * Keep generated units out of the story rooms. A hero room is as deep as its story needs, and the shops and lobbies round it
 * were laid out without it, so some ran into it (UI, 23 Dec: a liquor store inside the Shamrock Rail). Every generated unit
 * whose built rooms share space with a hero's, or whose walls stand in one, is made shallower until they don't; one with less than MIN_D left stays as a
 * locked front with a shallow room behind its window, and one that cannot fit at all is taken out (flag GONE: the record
 * stays, so the ids of its neighbors don't move).
 * Edits public/data/interiors/index.json in place; run by buildIndex.ts, and by hand on a branch that must not regenerate it.
 *   npx tsx tools/interiors/clearHeroes.ts [--check]     (--check: list what still overlaps, change nothing, exit 1 if any)
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, unitId, GONE, type BuildingIdx, type UnitRec, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { standIn } from './neighbors';
import { readChunk } from '../../src/shared/chunkFormat';

const DATA = path.join(import.meta.dirname, '../../public/data'), FILE = path.join(DATA, 'interiors/index.json'), CHECK = process.argv.includes('--check');
const TOUCH = 0.1, MIN_H = 0.4, MIN_D = 4.5, STEP = 0.25, LEAST = 1.5;
const wire = JSON.parse(fs.readFileSync(FILE, 'utf8')) as WireIndex, idx = decodeIndex(wire, () => undefined);
type E = { b: BuildingIdx; u: UnitRec; raw: number[] };
const all: E[] = idx.buildings.flatMap((b, i) => b.units.map((u) => ({ b, u, raw: ((wire.b[i] as unknown[])[14] as unknown[][]).find((r, k) => unitId(b.id, r, wire.kinds, k) === u.id) as number[] })));
const rings = new Map<number, number[] | null>();
function ringOf(b: BuildingIdx) {
  if (!rings.has(b.id)) { const f = path.join(DATA, `chunks/${b.i}_${b.j}.bin`), buf = fs.readFileSync(f), rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer).buildings.find((x) => x.id === b.id); rings.set(b.id, rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null); }
  return rings.get(b.id)!;
}
type Vol = { name: string; q: [number, number][]; y0: number; y1: number };
const built = (e: E, d = e.u.d) => buildInterior({ unit: { ...e.u, d }, building: e.b, quality: 'low', ring: ringOf(e.b), street: '', noBake: true } as Parameters<typeof buildInterior>[0]);
function volumes(e: E, r: ReturnType<typeof built>): Vol[] {
  const u = e.u;
  return r.cells.filter((c) => !c.variant && !c.outdoor).map((c) => ({ name: c.name, y0: c.box[1] + u.y, y1: c.box[4] + u.y,
    q: ([[c.box[0], c.box[2]], [c.box[3], c.box[2]], [c.box[3], c.box[5]], [c.box[0], c.box[5]]] as [number, number][]).map(([x, z]) => [u.ox + u.ux * x + u.nx * z, u.oz + u.uz * x + u.nz * z]) }));
}
/** how far two upright boxes reach into each other in plan (separating axes); negative = apart */
function depth(a: Vol, b: Vol) {
  if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < MIN_H) return -1;
  let m = Infinity;
  for (const p of [a.q, b.q]) for (let i = 0; i < 2; i++) {
    const s = p[i], t = p[i + 1], l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1, nx = (t[1] - s[1]) / l, nz = (s[0] - t[0]) / l, span = (q: [number, number][]) => { const v = q.map(([x, z]) => x * nx + z * nz); return [Math.min(...v), Math.max(...v)]; };
    const [a0, a1] = span(a.q), [b0, b1] = span(b.q); m = Math.min(m, Math.min(a1, b1) - Math.max(a0, b0));
  }
  return m;
}
const worst = (A: Vol[], B: Vol[]) => { let w = { d: -1, a: '', b: '' }; for (const a of A) for (const b of B) { const d = depth(a, b); if (d > w.d) w = { d, a: a.name, b: b.name }; } return w; };
const heroes = all.filter((e) => e.u.kind === 'hero').map((e) => { const room = built(e), v = volumes(e, room), p = v.flatMap((x) => x.q); return { e, room, v, r: Math.max(...p.map(([x, z]) => Math.hypot(x - e.u.ox, z - e.u.oz))) }; });
let shorter = 0, shut = 0, gone = 0; const left: string[] = [];
for (const e of all) {
  if (e.u.kind === 'hero') continue;
  const near = heroes.filter((h) => Math.hypot(h.e.u.ox - e.u.ox, h.e.u.oz - e.u.oz) < h.r + Math.hypot(e.u.w, e.u.d) + 3); if (!near.length) continue;
  const hit = (d: number) => { const b = built(e, d), v = volumes(e, b); let w = { d: -1, a: '', b: '', h: '' }; for (const h of near) { const x = worst(h.v, v); if (x.d > w.d) w = { ...x, h: h.e.u.id }; if (x.d <= TOUCH) { const t = standIn(h.e.u, h.room, e.u, b.colliders)[0]; if (t && w.d <= TOUCH) w = { d: TOUCH + 0.01, a: t.cell, b: 'a wall', h: h.e.u.id }; } } return w; };
  const w0 = hit(e.u.d); if (w0.d <= TOUCH) continue;
  const what = `${e.u.id} (${e.u.kind}, ${w0.b}) runs ${w0.d.toFixed(1)} m into ${w0.h} (${w0.a})`;
  if (CHECK) { left.push(what); continue; }
  let d = Math.floor(e.u.d / STEP) * STEP; while (d >= LEAST && hit(d).d > TOUCH) d -= STEP;
  if (d < LEAST) { e.raw[11] |= GONE; gone++; console.log(`${what}: taken out`); continue; }
  e.raw[5] = d; if (d < MIN_D) { e.raw[11] |= 2; shut++; } else shorter++;
  console.log(`${what}: ${e.u.d} m deep -> ${d}${d < MIN_D ? ', locked' : ''}`);
}
if (!CHECK && shorter + shut + gone) fs.writeFileSync(FILE, JSON.stringify(wire));
console.log(`story rooms: ${shorter} units made shallower, ${shut} shut, ${gone} taken out, ${left.length} still overlapping`); for (const l of left) console.log('  ', l);
if (left.length) process.exitCode = 1;
