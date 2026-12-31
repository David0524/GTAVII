/**
 * The stretches of building shell that stand inside a story room, for the engine to leave out (public/data/interiors/cuts.json,
 * read by src/interiors/wallCuts.ts). Many story rooms are deeper than the lot their door is on, so the rear or party wall of
 * their own building or the one next door crossed them (UI, Dec 2026: the Shamrock Rail cut in half at 414 / 416 8th Ave).
 * Rooms below the street are left alone (the shells don't go down there).
 *   npx tsx tools/interiors/bakeCuts.ts [--check] [--list]     --check: exit 1 when the file is out of date
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { readChunk } from '../../src/shared/chunkFormat';
import type { CutsFile } from '../../src/interiors/wallCuts';
import { M8 } from '../../src/interiors/gen/heroes/ardenRoofs';
import { SLICE, SLICE_OWN } from '../../src/interiors/slice';
const ROOT = path.resolve(import.meta.dirname, '../..'), D = path.join(ROOT, 'public/data'), FILE = path.join(D, 'interiors/cuts.json');
type Shell = { id: number; y: number; rings: number[][] };
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(D, 'interiors/index.json'), 'utf8')) as WireIndex, () => undefined), chunks = new Map<string, Shell[]>();
const chunk = (i: number, j: number): Shell[] => { const k = `${i}_${j}`, h = chunks.get(k); if (h) return h; const f = path.join(D, 'chunks', `${k}.bin`); let v: Shell[] = [];
  if (fs.existsSync(f)) { const b = fs.readFileSync(f); v = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings.map((q) => ({ id: q.id, y: q.minHeight, rings: q.rings.map((r) => Array.from(r, (c, n) => c + ((n % 2 ? j : i) + 0.5) * 200)) })); } chunks.set(k, v); return v; };
/** a wall this near a room's own side is that side's outer face, not a wall across it */
const inRing = (r: number[], x: number, z: number) => { let c = false; const n = r.length / 2; for (let a = 0, b = n - 1; a < n; b = a++) { const xi = r[2 * a], zi = r[2 * a + 1], xj = r[2 * b], zj = r[2 * b + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const SIDE = 0.3, MIN = 0.3, r2 = (v: number) => Math.round(v * 100) / 100;
/** can the wall be seen from outdoors there (a yard or the street on one side)? */
const open = (W: number[], t: number, near: Shell[]) => { const x = W[0] + (W[2] - W[0]) * t, z = W[1] + (W[3] - W[1]) * t, l = Math.hypot(W[2] - W[0], W[3] - W[1]), nx = (W[3] - W[1]) / l, nz = -(W[2] - W[0]) / l; return [0.4, -0.4].some((o) => !near.some((s) => inRing(s.rings[0], x + nx * o, z + nz * o))); };
const fitted = new Set(Object.entries(SLICE).filter(([h]) => !SLICE_OWN.has(h)).flatMap(([, h]) => h.units.map((q) => q.id)));
const out: CutsFile = { v: 1, b: {} }, say: string[] = [];
for (const b of idx.buildings) for (const u of b.units) {
  if (u.kind !== 'hero') continue;   // (the Madison Square rooms too: exteriors' fronts replace the shell to look at, but physics keeps it: the prow's cigar store could not be entered)
  const near = [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((c) => chunk(b.i + a, b.j + c))), own = near.find((q) => q.id === b.id);
  const B = buildInterior({ unit: u, building: b, quality: 'low', ring: own?.rings[0] ?? null, street: '', noBake: true } as unknown as Parameters<typeof buildInterior>[0]);
  const found = new Map<string, CutsFile['b'][string][number]>();
  for (const c of B.cells) { if (c.variant || c.outdoor || c.box[4] < 0.6 || c.name === 'bulkhead') continue; const [X0, Y0, Z0, X1, Y1, Z1] = c.box;
    const lo = [X0 + SIDE, Z0 + SIDE], hi = [X1 - SIDE, Z1 - SIDE]; if (hi[0] <= lo[0] || hi[1] <= lo[1]) continue;
    for (const s of near) if (s.y < Y1) s.rings.forEach((r) => { const n = r.length / 2; for (let k = 0; k < n; k++) { const m = (k + 1) % n, W = [r[2 * k], r[2 * k + 1], r[2 * m], r[2 * m + 1]];
      const L = (x: number, z: number) => { const dx = x - u.ox, dz = z - u.oz; return [dx * u.ux + dz * u.uz, dx * u.nx + dz * u.nz]; }, a = L(W[0], W[1]), e = L(W[2], W[3]);
      let t0 = 0, t1 = 1; for (const q of [0, 1]) { const d = e[q] - a[q]; if (Math.abs(d) < 1e-6) { if (a[q] < lo[q] || a[q] > hi[q]) t1 = -1; continue; } const p0 = (lo[q] - a[q]) / d, p1 = (hi[q] - a[q]) / d; t0 = Math.max(t0, Math.min(p0, p1)); t1 = Math.min(t1, Math.max(p0, p1)); }
      const len = Math.hypot(e[0] - a[0], e[1] - a[1]); if ((t1 - t0) * len < MIN) continue;
      // the clip was made with the sides pulled in: let it out to the room's own walls
      t0 = Math.max(0, t0 - (SIDE + 0.05) / len); t1 = Math.min(1, t1 + (SIDE + 0.05) / len);
      const P = (t: number) => [r2(W[0] + (W[2] - W[0]) * t), r2(W[1] + (W[3] - W[1]) * t)], key = `${s.id}:${P(t0)}:${P(t1)}`, y0 = r2(u.y + Y0 - 0.3), y1 = r2(u.y + Y1), have = found.get(key);
      if (have && y0 <= have[5] + 0.5 && y1 >= have[4] - 0.5) { have[4] = Math.min(have[4], y0); have[5] = Math.max(have[5], y1); } else found.set(have ? key + y0 : key, [...P(t0), ...P(t1), y0, y1, open(W, (t0 + t1) / 2, near) ? u.id : ''] as CutsFile['b'][string][number]);
    } });
  }
  for (const [k, v] of found) { const id = k.split(':')[0]; (out.b[id] ??= []).push(v); say.push(`${u.id} (b${b.id}): wall of b${id}, ${Math.hypot(v[2] - v[0], v[3] - v[1]).toFixed(1)} m from ${v[0]}, ${v[1]} to ${v[2]}, ${v[3]}, y ${v[4]} to ${v[5]}${v[6] ? ', seen from outdoors' : ''}`); }
}
// and the low roof is open where the stairhead's stair comes up (interior of the old house: its flat top lay across the first flight down)
if (idx.buildings.some((b) => b.units.some((u) => u.id === 'interior.arden_roofs'))) { const { x: [x0, x1], z: [z0, z1] } = M8.bulkhead; out.r = { 1296: [[x0, z0, x1, z0, x1, z1, x0, z1]] }; say.push('m8 (b1296): the roof at the stairhead'); }
// M8, the roofs behind the Hotel Arden: the map's shells of the two buildings stand higher than the roofs one runs over, and one closes the shaft
if (idx.buildings.some((b) => b.units.some((u) => u.id === 'interior.arden_roofs'))) for (const [id, roof] of [[522, M8.wingRoof], [1296, M8.lowRoof]] as const) { const b = idx.buildings.find((q) => q.id === id)!, own = chunk(b.i, b.j).find((q) => q.id === id)!, r = own.rings[0], n = r.length / 2, south = M8.back + 0.1, E = M8.wing[0];
  const add = (x0: number, z0: number, x1: number, z1: number, y0: number) => { if (Math.hypot(x1 - x0, z1 - z0) > 0.1) { (out.b[id] ??= []).push([r2(x0), r2(z0), r2(x1), r2(z1), r2(y0), 120, ''] as CutsFile['b'][string][number]); say.push(`m8 (b${id})`); } };
  for (let k = 0; k < n; k++) { const m = (k + 1) % n, x0 = r[2 * k], z0 = r[2 * k + 1], x1 = r[2 * m], z1 = r[2 * m + 1], hi = Math.max(z0, z1); if (id === 1296 && Math.min(z0, z1) > south - 0.3) continue; const t = hi > south && Math.abs(z1 - z0) > 1 ? (south - z0) / (z1 - z0) : NaN, a = t === t && z0 > z1 ? [x0 + (x1 - x0) * t, south] : [x0, z0], e = t === t && z1 > z0 ? [x0 + (x1 - x0) * t, south] : [x1, z1];
    if (id === 522 && Math.max(x0, x1) < E) { add(a[0], a[1], e[0], e[1], -20); continue; }   // the old west wall stands in the shaft
    if (id === 522 && Math.min(x0, x1) < E - 0.2 && Math.abs(x1 - x0) > 1) { const q = (E - x0) / (x1 - x0), p: [number, number] = [E, z0 + (z1 - z0) * q]; if (x0 < x1) { add(x0, z0, ...p, -20); add(...p, x1, z1, roof + 0.05); } else { add(...p, x1, z1, -20); add(x0, z0, ...p, roof + 0.05); } continue; }
    add(a[0], a[1], e[0], e[1], roof + 0.05); } }
// shops fitted to exteriors' fronts (liveBays.json): the front's plane is not always the old shell's, so where that wall, or a jog in it, crosses the
// street door it gives way there (tools/interiors/doorsOpen.ts finds them; those doors may not move). A story room's door gets the
// same way through the house next door only: the tower of 1240 Broadway stands 0.2 m before the wall Hanyang House opens in
for (const b of idx.buildings) for (const u of b.units) { if (!fitted.has(u.id) && u.kind !== 'hero') continue; const h = u.door.w / 2 + 0.12, lo = [u.door.t - h, -0.35], hi = [u.door.t + h, 1.7];
  for (const own of [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => chunk(b.i + i, b.j + j))).filter((q) => (q.id === b.id && fitted.has(u.id)) || (q.id !== b.id && q.y < 3))) for (const r of own.rings) {   /* the house next door too: at W 30th St its corner stands in a door */ const n = r.length / 2; for (let k = 0; k < n; k++) { const m = (k + 1) % n, W = [r[2 * k], r[2 * k + 1], r[2 * m], r[2 * m + 1]], L = (x: number, z: number) => { const dx = x - u.ox, dz = z - u.oz; return [dx * u.ux + dz * u.uz, dx * u.nx + dz * u.nz]; }, a = L(W[0], W[1]), e = L(W[2], W[3]); let t0 = 0, t1 = 1;
    for (const q of [0, 1]) { const d = e[q] - a[q]; if (Math.abs(d) < 1e-6) { if (a[q] < lo[q] || a[q] > hi[q]) t1 = -1; continue; } const p0 = (lo[q] - a[q]) / d, p1 = (hi[q] - a[q]) / d; t0 = Math.max(t0, Math.min(p0, p1)); t1 = Math.min(t1, Math.max(p0, p1)); }
    if ((t1 - t0) * Math.hypot(e[0] - a[0], e[1] - a[1]) < 0.1) continue; const P = (t: number) => [r2(W[0] + (W[2] - W[0]) * t), r2(W[1] + (W[3] - W[1]) * t)], q = [...P(t0), ...P(t1), r2(u.y - 0.3), r2(u.y + 2.3), u.id] as CutsFile['b'][string][number]; (out.b[own.id] ??= []).push(q); say.push(`${u.id} (b${b.id}): door through the wall of b${own.id} at ${q[0]}, ${q[1]}`); } } }
// a story room whose front stands before an older neighbor's wall (the Hanyang House: 1250 Broadway of the 1974 survey covers the front of 1240 by a hand's breadth): that wall gives way over
// the width of the shop, if it crosses the door
for (const b of idx.buildings) for (const u of b.units) { if (u.kind !== 'hero') continue; const near = [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((c) => chunk(b.i + a, b.j + c)));
  for (const s of near) if (s.id !== b.id && s.y < u.y + 2) for (const r of s.rings) { const n = r.length / 2; for (let k = 0; k < n; k++) { const m = (k + 1) % n, L = (x: number, z: number) => { const dx = x - u.ox, dz = z - u.oz; return [dx * u.ux + dz * u.uz, dx * u.nx + dz * u.nz]; }, a = L(r[2 * k], r[2 * k + 1]), e = L(r[2 * m], r[2 * m + 1]), len = Math.hypot(e[0] - a[0], e[1] - a[1]);
    if (Math.abs(e[0] - a[0]) < len * 0.98) continue; const at = (x: number) => (x - a[0]) / (e[0] - a[0]), d = a[1] + (e[1] - a[1]) * at(u.door.t); if (d < 0.02 || d > SIDE + 0.05 || at(u.door.t) < 0 || at(u.door.t) > 1) continue;
    const q0 = Math.max(0, Math.min(at(0), at(u.w))), q1 = Math.min(1, Math.max(at(0), at(u.w))), P = (q: number) => [r2(r[2 * k] + (r[2 * m] - r[2 * k]) * q), r2(r[2 * k + 1] + (r[2 * m + 1] - r[2 * k + 1]) * q)], v = [...P(q0), ...P(q1), r2(u.y - 0.3), r2(u.y + 3.2), u.id] as CutsFile['b'][string][number]; (out.b[s.id] ??= []).push(v); say.push(`${u.id} (b${b.id}): the wall of b${s.id} right behind its front`); } } }
const text = JSON.stringify(out) + '\n';
if (process.argv.includes('--list')) console.log(say.join('\n'));
if (process.argv.includes('--check')) { const ok = fs.existsSync(FILE) && fs.readFileSync(FILE, 'utf8') === text; console.log(ok ? 'cuts.json is up to date' : 'cuts.json is out of date: run tools/interiors/bakeCuts.ts'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(FILE, text); console.log(`${say.length} stretches of wall in ${Object.keys(out.b).length} buildings, ${(text.length / 1024).toFixed(1)} KB`);
