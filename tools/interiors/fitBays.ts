/**
 * Real shops behind exteriors' modelled fronts (docs/exteriors/herald_bays.json, tenderloin_bays.json and the like). The generated
 * shops were laid out for the old plain walls, so their doors and windows did not meet the new fronts' and showed twice. Here every
 * shop door of a front gets a unit of the front's own kind, from pier to pier; a stair or lobby door gets the building's hall.
 * Story rooms stay where they are. The old generated units of those buildings are taken out (flag GONE).
 *   Writes src/interiors/liveBays.json (which bays are live: slice.ts sliceBays() hands them to the fronts) and the index.
 *   Belongs in the merge that brings the fronts in; run on an index that has not been fitted yet, with all the lists at once:
 *   npx tsx tools/interiors/fitBays.ts <list.json> [more lists] && npx tsx tools/interiors/clearHeroes.ts && npx tsx tools/interiors/bakeCuts.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, isCoreKind, type WireIndex } from '../../src/interiors/indexFormat';
import { SLICE_OWN, type SliceHero } from '../../src/interiors/slice';
import { SHOP_KIND_ID } from '../../src/interiors/windowRooms';
import { readChunk } from '../../src/shared/chunkFormat';
import { decodeTerrain } from '../../src/shared/terrain';
const ROOT = path.resolve(import.meta.dirname, '../..'), DATA = path.join(ROOT, 'public/data'), FILE = path.join(DATA, 'interiors/index.json'), OUT = path.join(ROOT, 'src/interiors/liveBays.json');
type Front = { id: string; building: number; glass: { head: number }; faces: { a: [number, number]; b: [number, number]; length: number; pierCentres: number[]; doors: { s: number; w: number; h: number; kindId: number; /** a steel freight door: nothing behind it */ freight?: boolean }[] }[] };
type U = (number | string)[]; type V = [number, number];
const raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex, byId = new Map(I.b.map((b) => [(b as unknown[])[0] as number, b as unknown[]])), r2 = (v: number, p = 100) => Math.round(v * p) / p;
const KIND = new Map(Object.entries(SHOP_KIND_ID).map(([k, v]) => [v, k])), kindIx = (k: string) => { let i = I.kinds.indexOf(k); if (i < 0) { i = I.kinds.length; I.kinds.push(k); } return i; };
const tb = fs.readFileSync(path.join(DATA, 'terrain.bin')), T = decodeTerrain(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength) as ArrayBuffer);
const heightAt = (x: number, z: number) => { const fx = (x - T.minX) / T.cell, fz = (z - T.minZ) / T.cell, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * T.nx + i, h = T.h; return ((h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + T.nx] * (1 - a) + h[k + T.nx + 1] * a) * b) / 100; };
const chunks = new Map<string, { id: number; rings: ArrayLike<number>[] }[]>();
function ring(b: unknown[]): V[] | null { const k = `${b[1]}_${b[2]}`; if (!chunks.has(k)) { const q = fs.readFileSync(path.join(DATA, `chunks/${k}.bin`)); chunks.set(k, readChunk(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) as ArrayBuffer).buildings as never); }
  const r = chunks.get(k)!.find((q) => q.id === b[0])?.rings[0]; if (!r) return null; /* the map has no such house any more */ return Array.from({ length: r.length / 2 }, (_, i): V => [r[2 * i] + ((b[1] as number) + 0.5) * 200, r[2 * i + 1] + ((b[2] as number) + 0.5) * 200]); }
const within = (r: V[], x: number, z: number) => { let ins = false; for (let k = 0, q = r.length - 1; k < r.length; q = k++) if ((r[k][1] > z) !== (r[q][1] > z) && x < ((r[q][0] - r[k][0]) * (z - r[k][1])) / (r[q][1] - r[k][1]) + r[k][0]) ins = !ins; return ins; };
interface Rect { o: V; u: V; w: number; d: number }
const at = (q: Rect, s: number, t: number): V => [q.o[0] + q.u[0] * s - q.u[1] * t, q.o[1] + q.u[1] * s + q.u[0] * t], holds = (q: Rect, p: V) => { const dx = p[0] - q.o[0], dz = p[1] - q.o[1], s = dx * q.u[0] + dz * q.u[1], t = -dx * q.u[1] + dz * q.u[0]; return s > 0.05 && s < q.w - 0.05 && t > 0.05 && t < q.d - 0.05; };
/** how deep a room `w` wide can go behind o before it leaves its building or meets another room */
function deep(q: Rect, r: V[], others: Rect[], cap: number) { let d = 0; for (let t = 0.4; t <= cap + 0.01; t += 0.4) { for (let s = 0.15; ; s += 0.5) { const e = Math.min(s, q.w - 0.15), p = at(q, e, t); if (!within(r, p[0], p[1]) || others.some((o) => holds(o, p))) return d; if (e === q.w - 0.15) break; } d = t; } return Math.min(cap, d); }
/** corner houses where the first front's rooms would fill the lot: so deep and no deeper, the shops round the corner have theirs (reopened on oversight's word, 31 Dec) */
const CAP: Record<string, number> = { fa2154_2: 9.5, tl4044_1: 7 };
const DEEP: Record<string, number> = { diner: 18, bar: 18, laundromat: 18, office_lobby: 18, tenement: 16, loft: 14 }, ANY = ['newsstand', 'deli', 'tailor', 'barber', 'bodega', 'liquor', 'coffee_shop', 'shoe_repair', 'hardware', 'laundromat'];
/** doors where the shop on the sign does not fit behind them (building:meters along the face) */
const ODD = new Set(['2006:9', '2005:4', '1438:15']);
/** W 34th St's stores keep the trades of exteriors 2's boards, which follow the photographs (their record has stair doors only for some of them) */
const TRADE: Record<number, string> = { 2148: 'clothing', 3065: 'clothing', 2938: 'clothing', 603: 'clothing', 2462: 'clothing', 1323: 'clothing', 547: 'tailor', 1518: 'tailor', 610: 'pawn', 2529: 'pawn', 1572: 'newsstand',
  // Fifth's boards (exteriors 6): radios, thread and tape, rugs, hats, buttons, lamps, linens; 307 has no trade of its own yet
  3354: 'pawn', 3295: 'tailor', 1030: 'garment_showroom', 752: 'clothing', 1123: 'tailor', 1762: 'hardware', 2147: 'garment_showroom', 618: 'clothing' };
const live: Record<string, SliceHero> = {}; let made = 0, halls = 0, off = 0, none = 0, tight = 0, nostreet = 0, away = 0; const lost: string[] = [];
const STREETS = JSON.parse(fs.readFileSync(path.join(DATA, 'streets.json'), 'utf8')) as { n: string; p: number[] }[], named = new Map<string, number[][]>(); for (const { n, p } of STREETS) named.set(n, [...(named.get(n) ?? []), p]);
/** how far the middle of a named street is (running along `t`, if given) */
const toStreet = (n: string, x: number, z: number, t?: V) => { let d = Infinity; for (const p of named.get(n) ?? []) for (let k = 2; k < p.length; k += 2) { const ex = p[k] - p[k - 2], ez = p[k + 1] - p[k - 1], l = Math.hypot(ex, ez) || 1; if (t && Math.abs((ex * t[1] - ez * t[0]) / l) > 0.2) continue; const q = Math.max(0, Math.min(1, ((x - p[k - 2]) * ex + (z - p[k - 1]) * ez) / (l * l))); d = Math.min(d, Math.hypot(p[k - 2] + ex * q - x, p[k - 1] + ez * q - z)); } return d; };
/** trades of the painted windows that have no room of their own: the nearest one */
const ROOM_FOR: Record<string, string> = { menswear: 'clothing', wholesale: 'garment_showroom', drugstore: 'newsstand', jewelry: 'pawn', services: 'tailor', empty: '', closing: 'clothing', books: 'newsstand', records: 'newsstand' };
/** a house with several fronts (a corner, a tower's records): its old units, the rooms its earlier fronts have, their number */
let stay = 0;
const done = new Map<number, { old: U[]; n: number; hall: boolean; taken: Rect[]; faces: [V, V][] }>();
for (const list of process.argv.slice(2)) for (const f of ((q: { fronts: Front[] } | Front[]) => (Array.isArray(q) ? q : q.fronts))(JSON.parse(fs.readFileSync(list, 'utf8')))) {
  if (live[f.id] && live[f.id].building !== f.building) f.id = `${f.id}_${f.building}`;   // two houses drawn as one front
  if (SLICE_OWN.has(f.id)) continue;   // Madison Square's first fronts are laid out by hand in slice.ts
  const b = byId.get(f.building), rg = b && ring(b); if (!b || !rg || live[f.id]) { if (!b || !rg) lost.push(`${f.id} (${f.building})`); continue; }
  const units = b[14] as U[], was = done.get(f.building), old = was?.old ?? units.filter((u) => u[0] !== kindIx('hero') && !((u[11] as number) & GONE)), heroes = units.filter((u) => u[13] && !((u[11] as number) & GONE));
  const core = old.find((u) => isCoreKind(I.kinds[u[0] as number])), coreKind = core ? I.kinds[core[0] as number] : (b[6] as number) <= 6 ? 'tenement' : 'office_lobby', taken: Rect[] = heroes.map((u) => ({ o: [u[1], u[2]] as V, u: [Math.cos(u[3] as number), Math.sin(u[3] as number)] as V, w: u[4] as number, d: u[5] as number })).concat(was?.taken ?? []);
  const h: SliceHero = { building: f.building, faces: {}, units: [] }, add: { q: Rect; u: U; cap: number; core: boolean }[] = []; let n = was?.n ?? 0, hall = !!was?.hall || heroes.some((u) => /lobby|station|loft/.test(String(u[13])));
  const plain = f.faces.flatMap((face, fi) => face.doors.map((d) => ({ face, fi, d })));
  for (const [fi, face] of f.faces.entries()) {
    const P = face.pierCentres, L = Math.hypot(face.b[0] - face.a[0], face.b[1] - face.a[1]); if (P.length < 2 || !face.doors.length) continue; const tx = (face.b[0] - face.a[0]) / L, tz = (face.b[1] - face.a[1]) / L, nb = P.length - 1, bayOf = (s: number) => { for (let i = 0; i < nb; i++) if (s >= P[i] - 0.01 && s <= P[i + 1] + 0.01) return i; return s < P[0] ? 0 : nb - 1; };
    const own: (number | null)[] = Array(nb).fill(null), door: { i: number; s: number; w: number; h: number; kind: string }[] = [];
    // bays a story room looks out of are its own
    for (const u of heroes) { const dx = (u[1] as number) - face.a[0], dz = (u[2] as number) - face.a[1], o = Math.abs(dx * tz - dz * tx), s1 = dx * tx + dz * tz; if (o > 2.2 || Math.abs(Math.cos(u[3] as number) * tx + Math.sin(u[3] as number) * tz) < 0.9) continue; const s0 = s1 - (u[4] as number); for (let i = 0; i < nb; i++) if (Math.min(P[i + 1], s1) - Math.max(P[i], s0) > 0.4) own[i] = -1; }
    for (const d of face.doors) if (d.freight) own[bayOf(d.s)] ??= -1;
    const HALL = SHOP_KIND_ID.office_lobby, bayHall = new Set(face.doors.filter((q) => q.kindId === HALL).map((q) => bayOf(q.s)));   // a bay with the house's own entrance in it is no shop's
    for (const d of [...face.doors].filter((q) => !q.freight && (q.kindId === HALL || !bayHall.has(bayOf(q.s)))).sort((p, q) => (q.kindId ? 1 : 0) - (p.kindId ? 1 : 0))) { const i = bayOf(d.s); if (own[i] !== null) continue; const bw = P[i + 1] - P[i], narrow = bw < 2.75; let kind = KIND.get(d.kindId) ?? ''; kind = ROOM_FOR[kind] ?? kind; if (kind.startsWith('interior.')) kind = '';
      if (kind === 'office_lobby' || (!kind && narrow)) { if (hall) { if (kind) { own[i] = -1; continue; } /* a second entrance hall: its bay stays exteriors' own */ } else { kind = coreKind; hall = true; } if (!kind) kind = 'newsstand'; } if (!kind) { const near = old.map((u) => ({ u, d: Math.hypot((u[1] as number) + Math.cos(u[3] as number) * (u[6] as number) - face.a[0] - tx * d.s, (u[2] as number) + Math.sin(u[3] as number) * (u[6] as number) - face.a[1] - tz * d.s) })).filter((q) => !isCoreKind(I.kinds[q.u[0] as number]) && q.d < 6).sort((p, q) => p.d - q.d)[0]; kind = near ? I.kinds[near.u[0] as number] : ANY[(f.building * 7 + Math.round(d.s * 3)) % ANY.length]; if (['pool_hall', 'gym'].includes(kind) && !narrow) kind = ANY[(f.building + i) % ANY.length]; }
      if (kind === 'pool_hall' || kind === 'gym') kind = ANY[(f.building + i) % ANY.length];   // an upstairs hall's stair is laid out for its own door
      if (ODD.has(`${f.building}:${Math.round(d.s)}`)) kind = 'tailor';
      if (TRADE[f.building] && !isCoreKind(kind)) kind = TRADE[f.building];
      own[i] = door.length; door.push({ i, s: d.s, w: d.w, h: d.h, kind }); }
    // a bay without a door is the show window of the shop beside it (a hall keeps its one bay)
    for (let k = 0; k < nb; k++) for (let i = 0; i < nb; i++) if (own[i] === null) for (const j of [i - 1, i + 1]) { const o = own[j]; if (o !== null && o !== undefined && o >= 0 && !isCoreKind(door[o].kind)) { const span = own.reduce<number>((m, v, q) => m + (v === o ? P[q + 1] - P[q] : 0), 0) + P[i + 1] - P[i]; if (span < 13) { own[i] = o; break; } } }
    // the towers' street fronts lie in several records: a front that is not its building's own wall is left painted
    { const q = (p: V) => Math.min(...rg.map((A, k) => { const B = rg[(k + 1) % rg.length], ex = B[0] - A[0], ez = B[1] - A[1], l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((p[0] - A[0]) * ex + (p[1] - A[1]) * ez) / l2)); return Math.hypot(p[0] - A[0] - ex * t, p[1] - A[1] - ez * t); })); if (Math.max(q(face.a), q(face.b)) > 3) { away++; continue; } }
    if (!door.length) continue; const near0 = old.concat(heroes).find((u) => Math.abs(((u[1] as number) - face.a[0]) * tz - ((u[2] as number) - face.a[1]) * tx) < 1.5 && Math.abs(Math.cos(u[3] as number) * tx + Math.sin(u[3] as number) * tz) > 0.9), mx = (face.a[0] + face.b[0]) / 2, mz = (face.a[1] + face.b[1]) / 2; let st = near0 ? near0[10] as number : -1, bs = 45;
    // no old unit on this front: the street of the nearest frontage in line with it
    if (st < 0) for (const o of I.b as unknown[][]) { const F = o[13] as number[]; for (let k = 0; k < F.length; k += 5) { const ex = F[k + 2] - F[k], ez = F[k + 3] - F[k + 1], l = Math.hypot(ex, ez) || 1; if (Math.abs((ex * tz - ez * tx) / l) > 0.12 || Math.abs((F[k] - face.a[0]) * tz - (F[k + 1] - face.a[1]) * tx) > 4) continue; const m = Math.hypot((F[k] + F[k + 2]) / 2 - mx, (F[k + 1] + F[k + 3]) / 2 - mz); if (m < bs) { bs = m; st = F[k + 4]; } } }
    { const far = st < 0 ? Infinity : toStreet(I.streets[st], mx, mz); if (far >= 29) { let b = 29; st = -1; for (const s of STREETS) { const i = I.streets.indexOf(s.n), d = i < 0 ? 99 : toStreet(s.n, mx, mz, [tx, tz]); if (d < b) { b = d; st = i; } } } }   // the label was that of a street round the corner; a wall in the middle of a block has none
    if (st < 0) { nostreet++; continue; }
    h.faces[fi] = { a: face.a, b: face.b, margin: P[0], bay: 0, street: I.streets[st], edges: P, head: f.glass.head, doorH: 2.25 };
    const spans = door.map((d, k) => { let i0 = d.i, i1 = d.i; while (own[i0 - 1] === k) i0--; while (own[i1 + 1] === k) i1++; return { k, from: i0 === 0 ? -1 : i0, to: i1 === nb - 1 ? nb : i1, s0: i0 === 0 ? 0 : P[i0], s1: i1 === nb - 1 ? L : P[i1 + 1], moved: false }; }).sort((p, q) => p.s0 - q.s0);
    // room to walk in beside the door, and a hall wide enough for its stair: the next shop gives up what is missing
    const push = (j: number, lo: number, hi: number) => { const a = spans[j], p = spans[j - 1], n = spans[j + 1]; lo = Math.max(0, lo); hi = Math.min(L, hi);
      if (lo < a.s0 - 0.01) { if (p && lo < p.s1) { if (door[p.k].s + 0.95 > lo || lo - p.s0 < 2.6) lo = a.s0; else { p.s1 = lo; p.moved = true; } } else if (own[Math.max(0, a.from) - 1] === -1) lo = a.s0; } else lo = a.s0;
      if (hi > a.s1 + 0.01) { if (n && hi > n.s0) { if (door[n.k].s - 0.95 < hi || n.s1 - hi < 2.6) hi = a.s1; else { n.s0 = hi; n.moved = true; } } else if (own[Math.min(nb - 1, a.to) + 1] === -1) hi = a.s1; } else hi = a.s1;
      if (lo !== a.s0 || hi !== a.s1) { a.s0 = lo; a.s1 = hi; a.moved = true; } };
    for (let j = 0; j < spans.length; j++) { const a = spans[j], d = door[a.k], need = Math.min(d.w, 1.8) / 2 + 0.45; push(j, d.s - need, d.s + need); const min = isCoreKind(d.kind) ? (d.kind === 'office_lobby' ? 4.2 : 3.0) : 3.6, miss = min - (a.s1 - a.s0); if (miss > 0) { push(j, a.s0, a.s1 + miss); const m2 = min - (a.s1 - a.s0); if (m2 > 0.05) push(j, a.s0 - m2, a.s1); }
      if (d.kind === 'office_lobby' && a.s1 - a.s0 < 3.95) d.kind = a.s1 - a.s0 < 2.9 ? 'tenement' : 'loft'; }
    for (const { k, from, to, s0, s1, moved } of spans) { const d = door[k]; d.w = Math.min(d.w, 1.8); if (d.s - s0 < d.w / 2 + 0.2 || s1 - d.s < d.w / 2 + 0.2) { tight++; continue; } const q: Rect = { o: [face.a[0] + tx * s1, face.a[1] + tz * s1], u: [-tx, -tz], w: s1 - s0, d: 0 };
      const dx = face.a[0] + tx * d.s, dz = face.a[1] + tz * d.s, y = r2(heightAt(dx - tz * 1.0, dz + tx * 1.0) + 0.15), id = `b${f.building}s${++n}`, avenue = /avenue|broadway/i.test(I.streets[st]) ? 1 : 0, core2 = isCoreKind(d.kind);
      add.push({ q, cap: Math.min(DEEP[d.kind] ?? 15, CAP[f.id] ?? 99), core: core2, u: [kindIx(d.kind), r2(q.o[0]), r2(q.o[1]), r2(Math.atan2(-tz, -tx), 10000), r2(q.w), 0, r2(s1 - d.s), d.w, 0, y, st, 4 | avenue | (core2 && core ? (core[11] as number) & 8 : 0), (f.building * 7919 + n * 104729 + Math.round(d.s * 100) * 31) >>> 0, '', 0, 1, id] });
      h.units.push({ id, face: fi, from, to, kind: d.kind, door: d.i, doorW: d.w, doorS: d.s, ...(moved ? { span: [r2(s0), r2(s1)] as [number, number] } : {}) }); }
  }
  if (!add.length) { none++; void plain; continue; }
  // depths: everybody claims a shallow strip first, then halls and shops in turn go as deep as the rest leaves
  for (const a of add) a.q.d = deep(a.q, rg.length ? rg : [], taken, 4); const all = add.map((a) => a.q);
  for (const a of [...add].sort((p, q) => (q.core ? 1 : 0) - (p.core ? 1 : 0))) a.q.d = Math.max(a.q.d, deep(a.q, rg, [...taken, ...all.filter((o) => o !== a.q)], a.cap));
  const keep = add.filter((a) => a.q.d >= 2.8 && a.q.w >= 1.9); tight += add.length - keep.length;
  for (const a of keep) { a.u[5] = r2(Math.floor(a.q.d * 4) / 4); if (a.u[5] < 4.5 && !a.core) a.u[11] = (a.u[11] as number) | 2; const def = h.units.find((q) => q.id === a.u[16])!; def.depth = a.u[5] as number; }
  h.units = h.units.filter((q) => keep.some((a) => a.u[16] === q.id)); if (!h.units.length) { none++; continue; }
  // place on the outer ring, as buildIndex.ts counts it
  for (const a of keep) { let acc = 0, best = Infinity; for (let k = 0; k < rg.length; k++) { const A = rg[k], B = rg[(k + 1) % rg.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 0.001) continue; const ex = (B[0] - A[0]) / l, ez = (B[1] - A[1]) / l, dx = (a.u[1] as number) - A[0], dz = (a.u[2] as number) - A[1], t = dx * ex + dz * ez, o = Math.abs(dx * ez - dz * ex); if (t > -0.05 && t < l + 0.05 && o < best) { best = o; a.u[14] = r2(acc + Math.max(0, Math.min(l, t))); a.u[15] = ex * a.q.u[0] + ez * a.q.u[1] >= 0 ? 1 : -1; } acc += l; } }
  done.set(f.building, { old, n, hall, taken: [...(was?.taken ?? []), ...keep.map((a) => a.q)], faces: [...(was?.faces ?? []), ...f.faces.map((q) => [q.a, q.b] as [V, V])] });
  units.push(...keep.map((a) => a.u)); live[f.id] = h; made += keep.filter((a) => !a.core).length; halls += keep.filter((a) => a.core).length;
}
// the old units go where a new front stands or a new room needs the place; those on the house's other streets stay (until 30 Dec all of a house's went)
for (const { old, taken, faces } of done.values()) for (const u of old) {
  const q: Rect = { o: [u[1], u[2]] as V, u: [Math.cos(u[3] as number), Math.sin(u[3] as number)], w: u[4] as number, d: u[5] as number }, left = ((u[11] as number) & 4) !== 0;
  const P = (s: number, t: number) => at(q, s, left ? t : -t), front = [0.1, 0.5, 0.9].some((s) => { const p = P(q.w * s, 0); return faces.some(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, along = (p[0] - a[0]) * tx + (p[1] - a[1]) * tz; return Math.abs((p[0] - a[0]) * tz - (p[1] - a[1]) * tx) < 2.2 && along > 0.2 && along < L - 0.2 && Math.abs(q.u[0] * tx + q.u[1] * tz) > 0.9; }); });
  let meets = false; for (let i = 0; i <= 8 && !meets; i++) for (let j = 0; j <= 12 && !meets; j++) { const p = P(0.15 + (q.w - 0.3) * i / 8, 0.15 + (q.d - 0.3) * j / 12); meets = taken.some((t) => holds(t, p)); }
  if (front || meets) { u[11] = (u[11] as number) | GONE; off++; } else stay++; }
fs.writeFileSync(OUT, JSON.stringify(live)); fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
for (const h of Object.values(live)) for (const fc of Object.values(h.faces)) { fc.a = [r2(fc.a[0]), r2(fc.a[1])]; fc.b = [r2(fc.b[0]), r2(fc.b[1])]; }
console.log(`${Object.keys(live).length} fronts: ${made} shops and ${halls} halls behind their doors, ${off} old units taken out, ${stay} on other sides of those houses stay, ${tight} doors without room for one, ${none} fronts without any, ${away} not on their building's wall, ${nostreet} without a street${lost.length ? `; not in the index: ${lost.join(', ')}` : ''}`);
