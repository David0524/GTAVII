/**
 * Is each story room really there? For every interior id used in content/: walk the unit's colliders from its street door
 * (0.2 m grid, 0.4 m steps, a 0.22 m wide body, elevators between their stops) and report rooms and placements nobody can get
 * to, placements with no floor, and rooms with nothing in them but halls and stairs.
 *   npx tsx tools/interiors/reachRooms.ts [git ref with content/] [--only id,id]     exit code 1 when a room is hollow or shut off
 * The rooms next door are loaded too: any wall or box of theirs that stands inside a story room is a hard fault, and so is a
 * place or marker that can be reached without them but not with them (a liquor store once stood across the Shamrock Rail).
 * Colliders only: it does not know the street outside, the engine's ground, or what the game does with locked doors (rooms
 * and places past a locked door or a turnstile are listed as such).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { HERO_CHILDREN } from '../../src/interiors/heroChildren';
import { buildInterior } from '../../src/interiors/build';
import { readChunk } from '../../src/shared/chunkFormat';
import type { BuiltInterior, ColliderOut } from '../../src/interiors/spec';
import { standIn } from './neighbors';
const ROOT = path.resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null, ref = args[0] && !args[0].startsWith('--') ? args[0] : undefined;
const files = (ref ? execSync(`git ls-tree -r --name-only ${ref} content`, { cwd: ROOT, encoding: 'utf8' }).split('\n') : fs.readdirSync(path.join(ROOT, 'content'), { recursive: true, encoding: 'utf8' }).map((f) => `content/${f}`)).filter((f) => f.endsWith('.json'));
const read = (f: string) => (ref ? execSync(`git show ${ref}:${f}`, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9 }) : fs.readFileSync(path.join(ROOT, f), 'utf8'));
const ids = new Set<string>(only ?? files.flatMap((f) => read(f).match(/interior\.[a-z0-9_]+/g) ?? []));
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
const CIRC = /_stair|stair\d|^floor\d+$|bulkhead|^roof|shaft|^passage_|^(home|feld)_hall|_shaft|elevator|machine_room|^back$/;

interface Flood { view(box: number[]): [number, number, number, number] | null; why(x: number, y: number, z: number): string; near(x: number, y: number, z: number, r?: number): boolean; within(box: number[]): boolean; floorAt(x: number, y: number, z: number): number | null; dist(x: number, y: number, z: number): number; n: number }
function flood(B: BuiltInterior, start: [number, number, number], openLocked: boolean, theirs: ColliderOut[] = []): Flood {
  const cols: ColliderOut[] = [...B.colliders, ...theirs];
  for (const d of B.doors) if (d.locked && !d.street && !openLocked) { const c = Math.cos(d.yaw), s = Math.sin(d.yaw); cols.push({ c: [d.hinge[0] + c * d.w / 2, d.hinge[1] + d.h / 2, d.hinge[2] - s * d.w / 2], h: [d.w / 2, d.h / 2, 0.06], yaw: d.yaw }); }
  // the roof itself is the engine's: lay it round the stairhead so what stands on it can be walked to
  { const rf = B.cells.find((c) => c.outdoor && c.name === 'roof'), bk = B.cells.find((c) => c.name === 'bulkhead'); if (rf && bk) { const [x0, , z0, x1, , z1] = bk.box, y = bk.box[1] + 0.3, slab = (a: number, b: number, c: number, d: number) => cols.push({ c: [(a + c) / 2, y - 0.1, (b + d) / 2], h: [(c - a) / 2, 0.1, (d - b) / 2], yaw: 0 });
    slab(x0 - 8, z0 - 12, x1 + 8, z0); slab(x0 - 8, z0, x0 - 0.12, z1 + 6); slab(x1 + 0.12, z0, x1 + 8, z1 + 6); } }
  const grid = new Map<number, ColliderOut[]>(), key = (i: number, j: number) => (i + 5000) * 10007 + j + 5000, trig = new Map(cols.map((c) => [c, [Math.cos(c.yaw), Math.sin(c.yaw), Math.cos(-(c.pitch ?? 0)), Math.sin(-(c.pitch ?? 0))]])), none: ColliderOut[] = [], R = (c: ColliderOut) => Math.hypot(c.h[0], c.h[2]) + (c.pitch ? c.h[1] : 0);
  for (const c of cols) { const r = R(c) + 0.3; for (let i = Math.floor(c.c[0] - r); i <= Math.floor(c.c[0] + r); i++) for (let j = Math.floor(c.c[2] - r); j <= Math.floor(c.c[2] + r); j++) { const k = key(i, j); (grid.get(k) ?? grid.set(k, []).get(k)!).push(c); } }
  const at = (x: number, z: number) => grid.get(key(Math.floor(x), Math.floor(z))) ?? none;
  const inside = (c: ColliderOut, x: number, y: number, z: number) => { const dx = x - c.c[0], dy = y - c.c[1], dz = z - c.c[2], [cy, sy, ca, sa] = trig.get(c)!, lx = dx * cy - dz * sy, l0 = dx * sy + dz * cy; if (Math.abs(lx) > c.h[0]) return false; if (!c.pitch) return Math.abs(dy) <= c.h[1] && Math.abs(l0) <= c.h[2]; return Math.abs(dy * ca + l0 * sa) <= c.h[1] && Math.abs(-dy * sa + l0 * ca) <= c.h[2]; };
  const floorAt = (x: number, y: number, z: number) => { const L = at(x, z); let best: number | null = null; for (const c of L) { if (!c.pitch) { const t = c.c[1] + c.h[1]; if (t <= y + 0.42 && t >= y - 0.7 && (best === null || t > best) && inside(c, x, t - 1e-4, z)) best = t; } else for (let h = y + 0.42; h > y - 0.7; h -= 0.04) if (inside(c, x, h, z)) { if (best === null || h > best) best = h; break; } } return best; };
  const step = (x: number, y: number, z: number) => floorAt(x, y, z) ?? [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].reduce<number | null>((b, [a, c]) => { const f = floorAt(x + a, y, z + c); return f !== null && (b === null || f > b) ? f : b; }, null);   // a body spans the crack at a threshold
  const memo = new Map<number, boolean>();   // the same spot is asked about from four sides
  const free = (x: number, y: number, z: number) => { const m = Math.round(x * 50) * 4e9 + Math.round(z * 50) * 4e4 + Math.round((y + 40) * 100), v = memo.get(m); if (v !== undefined) return v; const w = free0(x, y, z); memo.set(m, w); return w; };
  const free0 = (x: number, y: number, z: number) => { for (const [ox, oz] of [[0, 0], [0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]]) for (const c of at(x + ox, z + oz)) for (const h of [0.55, 1.1, 1.7]) if (inside(c, x + ox, y + h, z + oz)) return false; return true; };
  const G = 0.2, seen = new Map<string, number[]>(), Q: [number, number, number][] = [];
  const push = (i: number, y: number, j: number) => { const k = `${i},${j}`, ys = seen.get(k) ?? seen.set(k, []).get(k)!; if (ys.some((q) => Math.abs(q - y) < 0.25)) return; ys.push(y); Q.push([i, y, j]); };
  const seed = (x: number, y: number, z: number) => { for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const i = Math.round(x / G) + a, j = Math.round(z / G) + b, f = floorAt(i * G, y, j * G); if (f !== null && Math.abs(f - y) < 0.75 && free(i * G, f, j * G)) push(i, f, j); } };
  seed(...start); const vaults = openLocked ? (B.traversal ?? []).filter((v) => v.kind === 'vault') : [], over = new Set<number>(); const rode = new Set<string>();
  for (let q = 0; q < Q.length && q < 900000; q++) { const [i, y, j] = Q[q];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * G, z = (j + b) * G, f = step(x, y, z); if (f !== null && free(x, f, z)) push(i + a, f, j + b); }
    if (q % 7 === 0) vaults.forEach((v, n) => { if (!over.has(n) && Math.hypot(i * G - v.a[0], j * G - v.a[2]) < 0.8 && Math.abs(v.a[1] - y) < 0.6) { over.add(n); seed(v.b[0], v.b[1], v.b[2]); } });   // over the turnstiles
    if (q % 7 === 0) for (const m of B.movers ?? []) { if (rode.has(m.id)) continue; const fx = m.x - Math.sin(m.yaw) * (m.d / 2 + 0.7), fz = m.z - Math.cos(m.yaw) * (m.d / 2 + 0.7); if (m.stops.some((s) => Math.abs(s - y) < 0.5) && Math.hypot(i * G - fx, j * G - fz) < 1) { rode.add(m.id); for (const s of m.stops) seed(fx, s, fz); } }
  }
  /** where the walk stops on the way to a spot, and what stands there (WHY=x,y,z with --only) */
  const why = (x: number, y: number, z: number) => { let b = Infinity, p: [number, number, number] = [0, 0, 0]; for (const [i, h, j] of Q) { const d = Math.hypot(i * G - x, (h - y) * 2, j * G - z); if (d < b) { b = d; p = [i * G, h, j * G]; } }
    const L: string[] = []; for (let t = 0; t <= 1; t += 0.05) { const X = p[0] + (x - p[0]) * t, Y = p[1], Z = p[2] + (z - p[2]) * t; if (floorAt(X, Y, Z) === null) L.push(`no floor at ${X.toFixed(2)},${Y.toFixed(2)},${Z.toFixed(2)}`); for (const c of at(X, Z)) for (const h of [0.55, 1.1, 1.7]) if (inside(c, X, Y + h, Z)) L.push(`box ${c.c.map((v) => v.toFixed(2)).join()} half ${c.h.map((v) => v.toFixed(2)).join()}`); }
    return `reached ${Q.length} spots, nearest ${p.map((v) => v.toFixed(2)).join()} (${b.toFixed(1)} m off); then ${[...new Set(L)].slice(0, 5).join(' | ')}`; };
  /** a place to photograph a room from: the reached spot and heading with the longest clear view over a 70 degree fan */
  const view = (box: number[]): [number, number, number, number] | null => { const P = Q.filter(([i, y, j]) => i * G > box[0] + 0.35 && i * G < box[3] - 0.35 && j * G > box[2] + 0.35 && j * G < box[5] - 0.35 && y > box[1] - 0.3 && y < box[4] - 1), n = Math.max(1, Math.floor(P.length / 90)); let b = 0, r: [number, number, number, number] | null = null;
    for (let q = 0; q < P.length; q += n) { const x = P[q][0] * G, y = P[q][1], z = P[q][2] * G, ray: number[] = []; for (let a = 0; a < 36; a++) { const w = a * Math.PI / 18, dx = -Math.sin(w), dz = -Math.cos(w); let d = 0.1; for (; d < 11; d += 0.2) { const X = x + dx * d, Z = z + dz * d; if (X < box[0] || X > box[3] || Z < box[2] || Z > box[5] || at(X, Z).some((c) => inside(c, X, y + 1.5, Z))) break; } ray.push(d); }
      for (let a = 0; a < 36; a++) { let s = 0; for (let k = -3; k <= 3; k++) { const d = ray[(a + k + 36) % 36]; s += d < 1 ? -3 : Math.sqrt(d); } if (s > b) { b = s; r = [x, y + 1.6, z, a * 10]; } } }
    return r; };
  // how far the nearest standing place is, across the floor; places more than 2.8 m above or below don't count
  const dist = (x: number, y: number, z: number) => Q.reduce((m, [i, h, j]) => (h > y - 2.8 && h < y + 0.8 ? Math.min(m, Math.hypot(i * G - x, j * G - z)) : m), Infinity);
  return { n: Q.length, floorAt, why, view, dist, within: (b) => Q.filter(([i, y, j]) => i * G > b[0] + 0.1 && i * G < b[3] - 0.1 && j * G > b[2] + 0.1 && j * G < b[5] - 0.1 && y > b[1] - 0.3 && y < b[4] - 1).length > 3, near: (x, y, z, r = 1.1) => { const n = Math.ceil(r / G), ci = Math.round(x / G), cj = Math.round(z / G); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (a * a + b * b <= n * n && (seen.get(`${ci + a},${cj + b}`) ?? []).some((h) => h > y - 1.3 && h < y + 0.8)) return true; return false; } };
}

type Unit = { b: (typeof idx.buildings)[number]; u: (typeof idx.buildings)[number]['units'][number] };
const every: Unit[] = idx.buildings.flatMap((b) => b.units.map((u) => ({ b, u }))), built = new Map<string, BuiltInterior>();
function build(e: Unit, quality: 'low' | 'high') {
  const k = e.u.id + quality, have = built.get(k); if (have) return have;
  const buf = fs.readFileSync(path.join(ROOT, `public/data/chunks/${e.b.i}_${e.b.j}.bin`)), rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer).buildings.find((x) => x.id === e.b.id), ring = rec ? Array.from(rec.rings[0], (v, q) => v + ((q % 2 ? e.b.j : e.b.i) + 0.5) * 200) : null;
  const B = buildInterior({ unit: e.u, building: e.b, quality, ring, street: '', noBake: true } as Parameters<typeof buildInterior>[0]); if (quality === 'low') built.set(k, B); return B;
}
/** the boxes of every other unit that stand inside this one's rooms, in its own frame, and whose they are */
function intruders(e: Unit, B: BuiltInterior): { c: ColliderOut; id: string; cell: string }[] {
  const cells = B.cells.filter((c) => !c.variant && !c.outdoor), reach = Math.max(...cells.map((c) => Math.max(Math.hypot(c.box[0], c.box[2]), Math.hypot(c.box[3], c.box[5]), Math.hypot(c.box[0], c.box[5]), Math.hypot(c.box[3], c.box[2])))), H = e.u, out: { c: ColliderOut; id: string; cell: string }[] = [];
  for (const o of every) { if (o.u.id === H.id || Math.hypot(o.u.ox - H.ox, o.u.oz - H.oz) > reach + 40) continue; const u = o.u;
    for (const h of standIn(H, B, u, build(o, 'low').colliders)) out.push({ ...h, id: u.id });
  }
  return out;
}
if (args.includes('--shops')) {   // --shops N: the inside doors of every Nth ordinary shop, office and hall in the city, by kind
  const N = +args[args.indexOf('--shops') + 1] || 10, tally = new Map<string, [number, number, number]>(), eg: string[] = []; let q = 0;
  for (const e of every) { if (e.u.kind === 'hero' || q++ % N) continue; const B = build(e, 'low'), F = flood(B, [e.u.door.t, 0, 0.9], true); built.clear();
    const t = tally.get(e.u.kind) ?? tally.set(e.u.kind, [0, 0, 0]).get(e.u.kind)!; t[0]++;
    for (const d of B.doors) { if (d.street || !/:(back|staff|roof)$/.test(d.id)) continue; const ux = Math.cos(d.yaw), uz = -Math.sin(d.yaw), mx = d.hinge[0] + ux * d.w / 2, mz = d.hinge[2] + uz * d.w / 2, ok = [0.6, -0.6].map((o) => F.near(mx - uz * o, d.hinge[1], mz + ux * o, 0.45)); t[1]++; if (!ok[0] || !ok[1]) { t[2]++; const near = B.colliders.filter((c) => !c.pitch && c.c[1] + c.h[1] > d.hinge[1] + 0.45 && c.c[1] - c.h[1] < d.hinge[1] + 1.9 && Math.abs(c.c[0] - mx) < c.h[0] + 0.3 && Math.abs(c.c[2] - mz) < c.h[2] + 1.1).map((c) => `x ${(c.c[0] - c.h[0] - mx).toFixed(1)}..${(c.c[0] + c.h[0] - mx).toFixed(1)} z ${(c.c[2] - c.h[2] - mz).toFixed(1)}..${(c.c[2] + c.h[2] - mz).toFixed(1)} h ${(c.c[1] + c.h[1] - d.hinge[1]).toFixed(1)}`);
      eg.push(`${e.u.kind} ${d.id} ${ok} at ${mx.toFixed(2)}, ${d.hinge[1].toFixed(2)}, ${mz.toFixed(2)}: ${near.slice(0, 4).join(' | ')}`); } } }
  for (const [k, t] of tally) console.log(`${k}: ${t[0]} units, ${t[1]} inside doors, ${t[2]} blocked`); console.log(eg.sort().slice(0, 200).join('\n')); process.exit(eg.length ? 1 : 0);
}
const cams = args.includes('--cams') ? args[args.indexOf('--cams') + 1] : null, shots: string[][] = [];   // --cams file.json: a camera for one picture per room
let bad = 0; const units = new Map<string, string[]>(); for (const id of [...ids].sort()) { const p = HERO_CHILDREN[id] ?? id; (units.get(p) ?? units.set(p, []).get(p)!).push(id); }
for (const [parent, rooms] of units) {
  const e = idx.buildings.flatMap((b) => b.units.filter((u) => u.id === parent).map((u) => ({ b, u })))[0]; if (!e) { console.log(`${parent}: NOT BUILT`); bad++; continue; }
  const B = build(e, 'high'), start = (process.env.START ? process.env.START.split(',').map(Number) : [e.u.door.t, 0, 0.9]) as [number, number, number],   /* START=x,y,z: from a place only a climb leads to */
     theirs = intruders(e, B), F = flood(B, start, false), F2 = B.doors.some((d) => d.locked && !d.street) || (B.traversal ?? []).some((v) => v.kind === 'vault') ? flood(B, start, true) : F, F3 = theirs.length ? flood(B, start, true, theirs.map((t) => t.c)) : F2;
  if (process.env.WHY) { const [x, y, z] = process.env.WHY.split(',').map(Number); console.log('why', F2.why(x, y, z)); }
  for (const id of rooms) {
    const cells = B.cells.filter((c) => !c.variant && !c.outdoor && (id === parent ? !Object.keys(HERO_CHILDREN).some((q) => q !== id && (c.name === q || (c as { unit?: string }).unit === q)) : c.name === id || (c as { unit?: string }).unit === id)), real = cells.filter((c) => !CIRC.test(c.name));
    const size = (c: (typeof cells)[number]) => (c.box[3] - c.box[0]) * (c.box[5] - c.box[2]), tris = (c: (typeof cells)[number]) => ((c.opaque?.index.length ?? 0) + (c.glass?.index.length ?? 0)) / 3;
    const reached = (f: Flood, c: (typeof cells)[number]) => f.within(c.box);
    const out: string[] = []; if (!real.length && !/elevator_shaft/.test(id)) out.push('HOLLOW: only halls and stairs');
    for (const c of real) { if (!reached(F, c)) out.push(`${reached(F2, c) ? 'past a locked door or turnstile' : 'CANNOT BE REACHED'}: ${c.name}`); if (size(c) > 6 && tris(c) / size(c) < 45) out.push(`nearly bare: ${c.name}, ${Math.round(size(c))} m2, ${Math.round(tris(c) / size(c))} triangles per m2`); }
    const inRoom = (x: number, y: number, z: number) => cells.some((c) => x >= c.box[0] - 0.2 && x <= c.box[3] + 0.2 && y >= c.box[1] - 0.4 && y <= c.box[4] && z >= c.box[2] - 0.2 && z <= c.box[5] + 0.2);
    for (const s of B.slots) if (s.z > 0 && !s.booth && inRoom(s.x, s.y, s.z)) { const low = s.pose === 'sit' || s.pose === 'lie' ? 0.9 : 0.25; if (F.floorAt(s.x, s.y, s.z) === null && F.floorAt(s.x, s.y - low, s.z) === null) out.push(`NO FLOOR under ${s.role}`); else if (!F.near(s.x, s.y, s.z, 1.5)) out.push(`${F2.near(s.x, s.y, s.z, 1.5) ? 'past a locked door or turnstile' : 'nobody can get to'}: ${s.role}`); }
    // every door inside: can the player stand on both sides of it? (upper floors' doors need the stairs, so they test those too)
    for (const d of B.doors) { if (d.street) continue; const ux = Math.cos(d.yaw), uz = -Math.sin(d.yaw), mx = d.hinge[0] + ux * d.w / 2, mz = d.hinge[2] + uz * d.w / 2; if (!inRoom(mx, d.hinge[1], mz)) continue;
      const side = [0.6, -0.6].map((o) => F2.near(mx - uz * o, d.hinge[1], mz + ux * o, 0.45)); if (!side[0] || !side[1]) out.push(`DOOR ${side[0] || side[1] ? 'with a side nobody can stand on' : 'nobody can get to'}: ${d.id} at ${mx.toFixed(1)}, ${d.hinge[1].toFixed(1)}, ${mz.toFixed(1)}`); }
    for (const m of B.markers) if (inRoom(m.x, m.y, m.z) && F2.dist(m.x, m.y, m.z) > 1.2) { const d = F2.dist(m.x, m.y, m.z); out.push(`marker out of reach: ${m.type} "${m.name ?? ''}", ${d < 99 ? d.toFixed(1) + ' m from the nearest standing place' : 'no standing place on its level'}, ${m.y.toFixed(1)} m up`); }
    if (/_roof$/.test(id) && B.cells.some((c) => c.outdoor)) out.length = 0;   // a roof is the room
    for (const t of theirs) if (cells.some((c) => c.name === t.cell)) out.push(`INTRUDER: a wall or box of ${t.id} stands in ${t.cell}`);
    if (theirs.length) for (const m of [...B.slots.map((q) => ({ ...q, name: q.role })), ...B.markers.map((q) => ({ ...q, name: q.name ?? q.type }))]) if (inRoom(m.x, m.y, m.z) && F2.near(m.x, m.y, m.z, 1.5) && !F3.near(m.x, m.y, m.z, 1.5)) out.push(`BLOCKED by a neighbor: ${m.name}`);
    if (cams) { const at = (c: (typeof cells)[number]) => (c.name === id ? 100 : /_view$|lobby$/.test(c.name) && real.length > 3 ? -100 : 0) + B.slots.filter((s) => s.x > c.box[0] && s.x < c.box[3] && s.z > c.box[2] && s.z < c.box[5] && s.y > c.box[1] - 0.3 && s.y < c.box[4]).length, roof = /_roof$/.test(id) ? B.cells.filter((c) => c.outdoor) : [], big = [...(roof.length ? roof : real.length ? real : cells)].sort((a, c) => at(c) - at(a) || size(c) - size(a)), v = big.map((c) => F2.view(c.box)).find(Boolean); shots.push([id, parent, v ? v.map((q) => +q.toFixed(2)).join(',') : '']); }
    const uniq = [...new Set(out)], hard = uniq.filter((q) => /INTRUDER|BLOCKED|HOLLOW|CANNOT(?!.*(_view|ticket_office|elevator_shaft))|NO FLOOR(?! under vehicle)/.test(q)).length; if (hard) bad++;
    console.log(`${hard ? 'BAD ' : uniq.length ? 'note' : 'ok  '} ${id}  [${real.length} rooms, ${Math.round(real.reduce((a, c) => a + size(c), 0))} m2, ${B.slots.filter((s) => inRoom(s.x, s.y, s.z)).length} places]${uniq.length ? '\n       ' + uniq.join('\n       ') : ''}`);
  }
}
if (cams) fs.writeFileSync(cams, JSON.stringify(shots));
console.log(`${ids.size} ids, ${bad} with a hard fault`); process.exitCode = bad ? 1 : 0;
