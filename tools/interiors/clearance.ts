/**
 * Can he get through? The player is 70 cm wide (0.32 m radius and the controller's 3 cm skin a side); two landings of 69 and 51 cm shut missions' ways
 * (oversight, 30 Dec). Measured on every unit's own colliders, open or locked doors alike: the clear width through each door, up each flight, across the
 * landing from each flight to every flight and door beside it, and on the widest way from the street door to each of them.
 *   npx tsx tools/interiors/clearance.ts [unit ids | --story | --city] [--under 0.76] [--walk] [--part 0/4]
 *   --walk: the game's own player (tools/gameplay/walkRoom.ts) walks each place found, both ways, and says where he stops.   exit 1 if anything is found
 */
import fs from 'node:fs';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import type { BuiltInterior, ColliderOut } from '../../src/interiors/spec';
import { ringOf } from '../gameplay/ringOf';

export type P3 = [number, number, number];
export interface Pinch { unit: string; kind: string; what: 'door' | 'flight' | 'landing' | 'way'; name: string; /** clear width, m */ width: number; at: P3; cell: string; /** the walk that shows it */ path: P3[]; /** what stands on either side */ by: string }
const G = 0.1, CAP = 0.6, HS = [0.6, 0.8, 1.1, 1.4, 1.6];

export class Field {
  private grid = new Map<number, number[]>(); private c: (ColliderOut & { cy: number; sy: number; cp: number; sp: number })[]; private clr = new Map<number, number>();
  constructor(cols: ColliderOut[]) {
    this.c = cols.map((q) => ({ ...q, cy: Math.cos(q.yaw), sy: Math.sin(q.yaw), cp: Math.cos(q.pitch ?? 0), sp: Math.sin(q.pitch ?? 0) }));
    this.c.forEach((q, n) => { const r = Math.hypot(q.h[0], q.h[2] + (q.pitch ? q.h[1] : 0)) + CAP + 0.05; for (let i = Math.floor(q.c[0] - r); i <= Math.floor(q.c[0] + r); i++) for (let j = Math.floor(q.c[2] - r); j <= Math.floor(q.c[2] + r); j++) { const k = i * 65536 + j; (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(n); } });
  }
  private near(x: number, z: number) { return this.grid.get(Math.floor(x) * 65536 + Math.floor(z)) ?? []; }
  /** the part of box q at height y: how far (x, z) is from it across the floor (0 inside); Infinity if the box is not that high or low */
  private off(q: Field['c'][number], x: number, y: number, z: number): number {
    const dx = x - q.c[0], dz = z - q.c[2], dy = y - q.c[1], lx = dx * q.cy - dz * q.sy, lz = dx * q.sy + dz * q.cy; let a = -q.h[2], b = q.h[2];
    if (q.pitch) { // local (z', y') of the plane at dy: z = z' cp - y' sp, dy = z' sp + y' cp
      const { cp, sp } = q, lim = (u: number, v: number, h: number): [number, number] => { if (Math.abs(v) < 1e-9) return Math.abs(u) <= h ? [-1e9, 1e9] : [1, -1]; const p = (-h - u) / v, r = (h - u) / v; return p < r ? [p, r] : [r, p]; };
      const A = lim(dy * sp, cp, q.h[2]), B = lim(dy * cp, -sp, q.h[1]); a = Math.max(A[0], B[0]); b = Math.min(A[1], B[1]); if (a > b) return Infinity;
    } else if (Math.abs(dy) > Math.max(q.h[1], 0.16)) return Infinity;   // (a thin table top lies between two of the heights looked at)
    return Math.hypot(Math.max(0, Math.abs(lx) - q.h[0]), Math.max(0, a - lz, lz - b));
  }
  /** what he stands on near height y */
  floor(x: number, y: number, z: number): number | null {
    let best = -Infinity; for (const n of this.near(x, z)) { const q = this.c[n]; const dx = x - q.c[0], dz = z - q.c[2], lx = dx * q.cy - dz * q.sy, lz = dx * q.sy + dz * q.cy; if (Math.abs(lx) > q.h[0]) continue; let t: number;
      if (q.pitch) { if (Math.abs(q.pitch) > 0.95) continue; const zz = (lz + q.h[1] * q.sp) / q.cp; if (Math.abs(zz) > q.h[2]) continue; t = q.c[1] + zz * q.sp + q.h[1] * q.cp; } else { if (Math.abs(lz) > q.h[2]) continue; t = q.c[1] + q.h[1]; }
      if (t <= y + 0.42 && t >= y - 0.7 && t > best) best = t; }
    return best > -Infinity ? best : null;
  }
  /** how far his middle is from the nearest thing he can't step onto */
  clear(x: number, y: number, z: number): number {
    const k = (Math.round(x * 50) + 32768) * 4294967296 + (Math.round(z * 50) + 32768) * 65536 / 2 + Math.round((y + 60) * 20) % 32768, had = this.clr.get(k); if (had !== undefined) return had;
    let d = CAP; for (const n of this.near(x, z)) for (const h of HS) { const o = this.off(this.c[n], x, y + h, z); if (o < d) d = o; if (d <= 0) break; } this.clr.set(k, d); return d;
  }
  /** the two boxes that make it narrow */
  beside(x: number, y: number, z: number): string { return this.near(x, z).map((n) => ({ q: this.c[n], d: Math.min(...HS.map((h) => this.off(this.c[n], x, y + h, z))) })).sort((a, b) => a.d - b.d).slice(0, 2).map(({ q, d }) => `${d.toFixed(2)} m to ${q.c.map((v) => v.toFixed(2)).join()} half ${q.h.map((v) => v.toFixed(2)).join()}${q.pitch ? ' tilted' : ''}`).join(' | '); }
  /** as clear(), but the grid may lie a few cm beside the middle of a gap */
  best(x: number, y: number, z: number): number { let d = this.clear(x, y, z); if (d < 0.5) for (const [a, b] of [[0.04, 0], [-0.04, 0], [0, 0.04], [0, -0.04]]) d = Math.max(d, this.clear(x + a, y, z + b)); return d; }
  /** the widest way from the seeds: every spot with the clear radius of the narrowest place on it, and where that was */
  spread(seeds: P3[], within?: [number, number, number, number, number, number], jumps?: (p: P3, go: (q: P3) => void) => void) {
    const spots = new Map<string, Spot[]>(), Q: Spot[][] = Array.from({ length: 61 }, () => []); let left = 0;
    const put = (i: number, y: number, j: number, w: number, from: Spot | null) => { const x = i * G, z = j * G; if (within && (x < within[0] || x > within[3] || z < within[2] || z > within[5] || y < within[1] || y > within[4])) return; const k = `${i},${j}`, l = spots.get(k) ?? spots.set(k, []).get(k)!, s = l.find((q) => Math.abs(q.y - y) < 0.25); if (s && (s.done || s.w >= w - 1e-6)) return; const c = this.best(x, y, z); if (c < 0.2) return; const t: Spot = { i, j, y, w: Math.min(w, c), c, from, done: false }; if (s) { if (t.w <= s.w + 1e-6) return; l[l.indexOf(s)] = t; } else l.push(t); Q[Math.floor(t.w * 100)].push(t); left++; };
    for (const [x, y, z] of seeds) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const i = Math.round(x / G) + a, j = Math.round(z / G) + b, f = this.floor(i * G, y + 0.1, j * G); if (f !== null) put(i, f, j, CAP, null); }
    while (left) { let b = 60; while (!Q[b].length) b--; const s = Q[b].pop()!; left--; if (s.done || !(spots.get(`${s.i},${s.j}`)?.includes(s))) continue; s.done = true;
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (s.i + a) * G, z = (s.j + c) * G; let f = this.floor(x, s.y, z); if (f === null) for (const [e, g] of [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) { const h = this.floor(x + e, s.y, z + g); if (h !== null && (f === null || h > f)) f = h; } if (f !== null) put(s.i + a, f, s.j + c, s.w, s); }
      jumps?.([s.i * G, s.y, s.j * G], ([x, y, z]) => { const i = Math.round(x / G), j = Math.round(z / G), f = this.floor(i * G, y + 0.1, j * G); if (f !== null) put(i, f, j, s.w, s); }); }
    return { size: spots.size, all: () => [...spots.values()].flat().filter((s) => s.done).map((s) => ({ p: [s.i * G, s.y, s.j * G] as P3, c: s.c })), at: (x: number, y: number, z: number, r = 0.35): Spot | null => { let b: Spot | null = null; const n = Math.ceil(r / G), ci = Math.round(x / G), cj = Math.round(z / G); for (let a = -n; a <= n; a++) for (let c = -n; c <= n; c++) if (a * a + c * c <= n * n) for (const s of spots.get(`${ci + a},${cj + c}`) ?? []) if (Math.abs(s.y - y) < 0.6 && (!b || s.w > b.w || s.w === b.w && Math.hypot(a, c) < Math.hypot(b.i - ci, b.j - cj))) b = s; return b; } };
  }
}
interface Spot { i: number; j: number; y: number; w: number; c: number; from: Spot | null; done: boolean }
const trail = (s: Spot): Spot[] => { const L: Spot[] = []; for (let q: Spot | null = s; q; q = q.from) L.push(q); return L.reverse(); };
const pos = (s: Spot): P3 => [+(s.i * G).toFixed(2), +s.y.toFixed(2), +(s.j * G).toFixed(2)];

interface Way { locked?: boolean; name: string; what: 'door' | 'flight'; /** both ends */ a: P3; b: P3 }
/** every door and every flight of the unit */
export function ways(B: BuiltInterior): Way[] {
  const W: Way[] = []; for (const d of B.doors) { if (/:street_b$|_b$/.test(d.id) || d.w < 0.45 || d.locked && !d.street && (d.cellA < 0 || d.cellB < 0) /* a painted door: nothing behind it */) continue; const x = d.hinge[0] + Math.cos(d.yaw) * d.w / 2, z = d.hinge[2] - Math.sin(d.yaw) * d.w / 2, nx = Math.sin(d.yaw), nz = Math.cos(d.yaw), y = d.hinge[1]; W.push({ name: d.id.replace(/^.*?:/, ''), what: 'door', locked: d.locked, a: [x - nx * 0.55, y, z - nz * 0.55], b: [x + nx * 0.55, y, z + nz * 0.55] }); }
  let n = 0; for (const q of B.colliders) if (q.pitch && Math.abs(q.pitch) > 0.2 && Math.abs(q.pitch) < 0.95 && q.h[0] >= 0.3 && q.h[2] >= 0.35 && q.h[1] > 0.04) { const s = Math.sin(q.pitch), c = Math.cos(q.pitch), fx = Math.sin(q.yaw), fz = Math.cos(q.yaw), e = (k: number): P3 => [q.c[0] + fx * k * (q.h[2] * c + 0.25), q.c[1] + q.h[1] * c + k * q.h[2] * s, q.c[2] + fz * k * (q.h[2] * c + 0.25)]; W.push({ name: `flight${n++}`, what: 'flight', a: e(-1), b: e(1) }); }
  return W;
}
/** The narrowest that passes: 80 cm in the drawings; the grid can lie 2 or 3 cm beside the middle of a gap. */
export const NARROW = 0.76;
/** just inside the street door */
export const inside = (B: BuiltInterior): P3 | null => { const d = B.doors.find((q) => q.street); return d ? [d.hinge[0] + Math.cos(d.yaw) * d.w / 2, d.hinge[1], Math.max(0.9, d.hinge[2] + 0.6)] : null; };
export function pinches(unit: string, kind: string, B: BuiltInterior, under = NARROW, start?: P3): { found: Pinch[]; n: number; shut: string[]; /** up and down each flight and round each landing, for the game's own player */ routes: { name: string; path: P3[] }[] } {
  const dead = B.doors.filter((d) => d.locked && !d.street && (d.cellA < 0 || d.cellB < 0)).map((d): ColliderOut => ({ c: [d.hinge[0] + Math.cos(d.yaw) * d.w / 2, d.hinge[1] + d.h / 2, d.hinge[2] - Math.sin(d.yaw) * d.w / 2], h: [d.w / 2, d.h / 2, 0.05], yaw: d.yaw })); // locked for good, nothing behind
  const F = new Field([...B.colliders, ...dead]), W = ways(B), out: Pinch[] = [], shut: string[] = [], routes: { name: string; path: P3[] }[] = [], had = new Set<string>(); let n = 0;
  const cell = (p: P3) => B.cells.find((c) => !c.outdoor && p[0] > c.box[0] - 0.05 && p[0] < c.box[3] + 0.05 && p[2] > c.box[2] - 0.05 && p[2] < c.box[5] + 0.05 && p[1] > c.box[1] - 0.3 && p[1] < c.box[4])?.name ?? 'outside';
  const add = (what: Pinch['what'], name: string, s: Spot) => { const T = trail(s), L = what === 'way' && T.length > 12 ? T.slice(0, -4) : T /* the last steps are the door's own, measured by itself */, w = Math.min(...L.map((q) => q.c)), m = L.find((q) => q.c <= w + 1e-6)!; if (process.env.TRAIL) console.log(name, L.filter((q) => q.c < w + 0.04).map((q) => `${pos(q).join()}:${(q.c * 2).toFixed(2)}`).join('  ')); if (w * 2 >= under - 1e-6) return; const at = pos(m), k = `${at.map((v) => Math.round(v * 2)).join()}`; if (had.has(k)) return; had.add(k); const i = L.indexOf(m); out.push({ unit, kind, what, name, width: +(w * 2).toFixed(2), at, cell: cell(at), path: L.slice(Math.max(0, i - 15), i + 16).filter((_, q, a) => q % 5 === 0 || q === a.length - 1).map(pos), by: F.beside(...at) }); };
  /** from p to q without leaving their surroundings */
  const local = (p: P3, q: P3, pad: number, what: Pinch['what'], name: string, /** he cannot walk it without the key */ locked = false) => { n++; const R = F.spread([p], [Math.min(p[0], q[0]) - pad, Math.min(p[1], q[1]) - 0.7, Math.min(p[2], q[2]) - pad, Math.max(p[0], q[0]) + pad, Math.max(p[1], q[1]) + 0.7, Math.max(p[2], q[2]) + pad]), s = R.at(...q); if (s) { add(what, name, s); if (what !== 'door' && !locked) { const L = trail(s); routes.push({ name, path: L.filter((_, i) => i % 2 === 0 || i === L.length - 1).map(pos) }); } } return !!s; };
  for (const w of W) if (w.name !== 'street') { const f = F.floor(...w.a), g = F.floor(...w.b); if (f === null || g === null) continue; /* one side is the street, or a void */ if (!local(w.a, w.b, 0.45, w.what, w.name)) shut.push(`${w.name} (${w.what}) ${w.a.map((v) => v.toFixed(1)).join()}`); }
  const ends = W.flatMap((w) => [w.a, w.b].map((p, k) => ({ w, p, k })));
  for (let i = 0; i < ends.length; i++) if (ends[i].w.what === 'flight') for (let j = 0; j < ends.length; j++) { const A = ends[i], C = ends[j]; if (A.w === C.w || C.w.what === 'flight' && j < i || Math.abs(A.p[1] - C.p[1]) > 0.35 || Math.hypot(A.p[0] - C.p[0], A.p[2] - C.p[2]) > 3.2) continue; if (F.floor(...C.p) === null) continue; local(A.p, C.p, 0.6, 'landing', `${A.w.name} to ${C.w.name}`, C.w.locked); }
  // the widest way from the street
  const s = start ?? inside(B);
  if (s) { const rode = new Set<string>(), R = F.spread([s], undefined, (p, go) => { for (const m of B.movers ?? []) { const x = m.x - Math.sin(m.yaw) * (m.d / 2 + 0.7), z = m.z - Math.cos(m.yaw) * (m.d / 2 + 0.7); if (rode.has(m.id) || Math.hypot(p[0] - x, p[2] - z) > 0.5 || !m.stops.some((y) => Math.abs(y - p[1]) < 0.5)) continue; rode.add(m.id); for (const y of m.stops) go([x, y, z]); } });
    for (const e of ends) { if (F.floor(...e.p) === null) continue; n++; const q = R.at(...e.p); if (q) add('way', `from the street to ${e.w.name}`, q); } }
  return { found: out, n, shut, routes };
}

type Rec = { b: ReturnType<typeof decodeIndex>['buildings'][number]; u: ReturnType<typeof decodeIndex>['buildings'][number]['units'][number] };
export const everyRoom = (): Rec[] => decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as WireIndex, () => undefined).buildings.flatMap((b) => b.units.map((u) => ({ b, u })));
export const buildRoom = (e: Rec, quality: 'low' | 'high' = 'low'): BuiltInterior => buildInterior({ unit: e.u, building: e.b, quality, ring: ringOf(e.b as never), street: '', noBake: true } as unknown as Parameters<typeof buildInterior>[0]);

async function main() {
  const A = process.argv.slice(2), opt = (k: string) => (A.includes(k) ? A[A.indexOf(k) + 1] : undefined), under = +(opt('--under') ?? NARROW), [part, of] = (opt('--part') ?? '0/1').split('/').map(Number), ids = A.filter((a, i) => !a.startsWith('--') && !['--under', '--part'].includes(A[i - 1]));
  let L = everyRoom(); if (ids.length) L = L.filter((e) => ids.includes(e.u.id)); else if (!A.includes('--city')) L = L.filter((e) => e.u.kind === 'hero'); L = L.filter((_, i) => i % of === part);
  let n = 0, bad = 0; const by = new Map<string, number>(); for (const e of L) { let r; try { r = pinches(e.u.id, e.u.kind, buildRoom(e), under); } catch (x) { console.log(`${e.u.id}: ${(x as Error).message}`); continue; } n += r.n; bad += r.found.length;
    for (const f of r.found) { const k = `${f.kind} ${f.what} ${f.name.replace(/\d+/g, '#')}`; by.set(k, (by.get(k) ?? 0) + 1); let no = ''; if (A.includes('--walk')) { const { walk } = await import('../gameplay/walkRoom'); const a = await walk(f.unit, f.path), b = await walk(f.unit, [...f.path].reverse()); no = a || b ? `   HE STOPS ${(a ?? b)!.split('\n')[0]}` : '   he gets through'; } console.log(`${f.width.toFixed(2)} m  ${f.unit} (${f.kind}) ${f.what} ${f.name}, ${f.cell} at ${f.at.join(',')}${no}${A.includes('--why') ? `\n        ${f.by}` : ''}`); }
    if (process.env.SHUT) for (const s of r.shut) console.log(`shut  ${e.u.id} ${s}`); }
  console.log(`${L.length} rooms, ${n} ways measured, ${bad} narrower than ${under} m`); for (const [k, v] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`  ${v} x ${k}`); if (bad) process.exitCode = 1;
}
if (process.argv[1]?.endsWith('clearance.ts')) void main();
