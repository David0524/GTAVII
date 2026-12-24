/**
 * Lays streets of 1974 that today's map has lost back into the finished map (docs/streets/STREETS_1974.md).
 *    npx tsx tools/streets/plan1974.ts <patch name> [--write]
 *  public/data/streets.json gets the center line; the chunks it crosses get roadway in place of sidewalk, plaza or park, its lane dashes and
 *  crosswalks, all as tools/pipeline/build.ts makes them. Buildings, doors and everything else in a chunk stay byte for byte. Refuses to pave
 *  under a building, and does nothing the second time. Afterwards: npm run data:lanes, roadnoise, furniture.ts, curbTrash.ts, shopWork.ts.
 */
import fs from 'node:fs';
import { ByteWriter, GroundKind, PaintKind, readChunk, TAG_GRND, TAG_PNT, writeChunk, type WGround, type WPaint } from '../../src/shared/chunkFormat';
import { bufferLines, difference, intersect, union } from '../pipeline/clip';

type P = [number, number]; type Poly = P[][];
interface Street { n: string; c: string; w: number; o: number; p: number[] }
export interface Patch {
  /** center lines to add, paved to their width */ streets: Street[];
  /** today's center lines to take out: name and first point */ drop?: [string, number, number][];
  /** roadway that goes back to sidewalk, before anything is paved */ close?: Poly[];
  /** open asphalt besides the streets' own strips */ pave?: Poly[];
  /** kept as sidewalk inside the new roadway */ islands?: Poly[];
}
const box = (x0: number, z0: number, x1: number, z1: number): Poly => [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]];
export const PATCHES: Record<string, Patch> = {
  // beside the Garden, Seventh to Eighth: from the end of the block to the east to the start of the one to the west, one-way west
  w33: { streets: [{ n: 'West 33rd Street', c: 'residential', w: 10.4, o: 1, p: [-605.3, -824.5, -879.3, -823.5] }] },
  // Madison Square before 2008, after the measured plan in the city's own presentation (3 March 2008, slide 17; read by eye, about 1.5 m): Broadway
  // keeps its line past Worth Square, as the fronts on its west side still show (4 m of sidewalk before them), and crosses Fifth on open asphalt between 24th and 23rd. PROPOSAL, for the other chats to answer
  madison: {
    drop: [['Broadway', -18.6, -144.9]], close: [box(-80, -188.8, -27.3, -121.4)],
    streets: [{ n: 'Broadway', c: 'secondary', w: 15, o: 1, p: [-67.4, -194, -55.5, -168, -39.5, -132, -29, -108, -8, -76, 12, -49, 25.4, -31.8] }],
    pave: [[[[-12, -124], [-2, -124], [10, -92], [22, -41], [6, -41], [-9, -72], [-12, -78]]]],
    islands: [[[[-11.3, -41.2], [5.8, -41.2], [-9, -71]]], [[[14.8, -42.4], [18.5, -42.4], [16.4, -57], [15.6, -57]]]],
  },
};

const area = (p: Poly) => Math.abs(p.reduce((s, r, k) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s + (k ? -1 : 1) * Math.abs(a / 2); }, 0));
const within = ([x, z]: P, l: Poly[]) => l.some((p) => p.reduce((s, r) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) s = !s; return s; }, false));
/** the same areas and 3 m round them: old paint there belonged to the old layout */
const bufferClose = (l: Poly[]) => union([...l, ...bufferLines(l.map((p) => ({ half: 3, pts: [...p[0], p[0][0]] })))]);
const total = (l: Poly[]) => l.reduce((s, p) => s + area(p), 0);

export function paintOf(streets: Street[], all: Street[]): { kind: number; width: number; pts: P[] }[] {
  const out: { kind: number; width: number; pts: P[] }[] = [], near = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5;
  for (const s of streets) {
    const pts: P[] = []; for (let i = 0; i < s.p.length; i += 2) pts.push([s.p[i], s.p[i + 1]]);
    // the streets it meets at either end: how far the crossing reaches
    const cross = (e: P) => Math.max(s.w, ...all.filter((q) => q.p.some((_, i) => i % 2 === 0 && near([q.p[i], q.p[i + 1]], e))).map((q) => q.w));
    const L = pts.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]), 0), at = (t: number): { p: P; u: P } => { let k = 1; while (k < pts.length - 1) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (t <= l) break; t -= l; k++; } const a = pts[k - 1], b = pts[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { p: [a[0] + u[0] * t, a[1] + u[1] * t], u }; };
    const lanes = Math.max(1, Math.round(s.w / 3.4)), DASH = 3.05, GAP = 9.15, clear0 = cross(pts[0]) / 2 + 9, clear1 = cross(pts[pts.length - 1]) / 2 + 9;
    for (let k = 1; k < lanes; k++) { const o = -s.w / 2 + (k * s.w) / lanes, kind = s.o === 0 && k * 2 === lanes ? PaintKind.Yellow : PaintKind.LaneDash;
      for (let t = clear0; t + DASH < L - clear1; t += DASH + GAP) { const a = at(t), b = at(t + DASH); out.push({ kind, width: 0.11, pts: [[a.p[0] - a.u[1] * o, a.p[1] + a.u[0] * o], [b.p[0] - b.u[1] * o, b.p[1] + b.u[0] * o]] }); } }
    for (const [end, dir] of [[pts[0], 1], [pts[pts.length - 1], -1]] as [P, number][]) for (const d of [cross(end) / 2 + 1.2, cross(end) / 2 + 4.2]) { const a = at(dir > 0 ? d : L - d), h = s.w / 2; out.push({ kind: PaintKind.CrosswalkLine, width: 0.3, pts: [[a.p[0] + a.u[1] * h, a.p[1] - a.u[0] * h], [a.p[0] - a.u[1] * h, a.p[1] + a.u[0] * h]] }); }
  }
  return out;
}

/** the chunk's bytes with other ground and paint, every other section as it was */
export function splice(old: Uint8Array, ground: WGround[], paint: WPaint[], i: number, j: number): Uint8Array {
  const sections = (b: Uint8Array) => { const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), m: { tag: number; bytes: Uint8Array }[] = []; for (let o = 12; o < b.length;) { const len = dv.getUint32(o + 4, true); m.push({ tag: dv.getUint32(o, true), bytes: b.subarray(o, o + 8 + len) }); o += 8 + len; } return m; };
  const fresh = sections(writeChunk(i, j, [], ground, [], paint)), w = new ByteWriter(); for (const v of old.subarray(0, 12)) w.u8(v);
  for (const s of sections(old)) for (const v of s.tag === TAG_GRND || s.tag === TAG_PNT ? fresh.find((f) => f.tag === s.tag)!.bytes : s.bytes) w.u8(v);
  return w.bytes();
}

export function apply(patch: Patch, dir = 'public/data') {
  const file = `${dir}/streets.json`, streets = JSON.parse(fs.readFileSync(file, 'utf8')) as Street[], world = JSON.parse(fs.readFileSync(`${dir}/world.json`, 'utf8')), S = world.chunkSize as number;
  const add = patch.streets.filter((s) => !streets.some((q) => q.n === s.n && String(q.p) === String(s.p))), lines = patch.streets.map((s) => ({ half: s.w / 2, pts: s.p.flatMap((_, i) => (i % 2 ? [] : [[s.p[i], s.p[i + 1]] as P])) }));
  const drop = (q: Street) => !!patch.drop?.some(([n, x, z]) => q.n === n && Math.hypot(q.p[0] - x, q.p[1] - z) < 0.2), kept = streets.filter((q) => !drop(q)), close = patch.close ?? [];
  const laid = union([...bufferLines(lines), ...(patch.pave ?? [])]), strip = patch.islands?.length ? difference(laid, patch.islands) : laid, touched = patch.close || patch.pave ? bufferClose([...(patch.pave ?? []), ...close]) : [], strokes = add.length ? paintOf(add, kept) : [], chunks = new Map<string, Uint8Array>(); let paved = 0;
  for (const c of world.chunks as { key: string; i: number; j: number }[]) {
    const ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S, h = S / 2, square: Poly = [[[ox - h, oz - h], [ox + h, oz - h], [ox + h, oz + h], [ox - h, oz + h]]], here = intersect(strip, [square]), shut = close.length ? intersect(close, [square]) : [], isles = patch.islands?.length ? intersect(patch.islands, [square]) : []; if (!here.length && !shut.length) continue;
    const bytes = new Uint8Array(fs.readFileSync(`${dir}/chunks/${c.key}.bin`)), d = readChunk(bytes.buffer.slice(0)), polys = (kind: number): Poly[] => d.ground.filter((g) => g.kind === kind).map((g) => g.rings.map((r) => Array.from({ length: r.length / 2 }, (_, k) => [r[2 * k] + ox, r[2 * k + 1] + oz] as P)));
    const under = intersect(d.buildings.filter((b) => b.minHeight < 3).map((b) => b.rings.map((r) => Array.from({ length: r.length / 2 }, (_, k) => [r[2 * k] + ox, r[2 * k + 1] + oz] as P))), here); if (total(under) > 0.5) throw new Error(`${c.key}: ${total(under).toFixed(1)} m2 of building in the new roadway`);
    const old = polys(GroundKind.Road), open = shut.length || isles.length ? difference(old, [...shut, ...isles]) : old, road = union([...open, ...here]), more = total(difference(road, old)) + total(difference(old, road)), freed = shut.length || isles.length ? difference(intersect(old, [...shut, ...isles]), here) : []; const mine = strokes.filter((s) => { const x = (s.pts[0][0] + s.pts[1][0]) / 2 - ox, z = (s.pts[0][1] + s.pts[1][1]) / 2 - oz; return x >= -h && x < h && z >= -h && z < h; }); if (more < 0.5 && !mine.length) continue; paved += more;
    const ground: WGround[] = []; for (const kind of [GroundKind.Road, GroundKind.Sidewalk, GroundKind.Park, GroundKind.Plaza, GroundKind.Lot]) for (const p of kind === GroundKind.Road ? road : kind === GroundKind.Sidewalk && freed.length ? union([...difference(polys(kind), here), ...freed]) : difference(polys(kind), here)) if (area(p) > 0.05) ground.push({ kind, rings: p.map((r) => r.map(([x, z]) => [x - ox, z - oz] as P)) });
    const paint: WPaint[] = [...d.paint.filter((q) => { const n = q.pts.length; return !(shut.length || isles.length) || !within([(q.pts[0] + q.pts[n - 2]) / 2 + ox, (q.pts[1] + q.pts[n - 1]) / 2 + oz], touched); }).map((q) => ({ kind: q.kind, width: q.width, pts: Array.from({ length: q.pts.length / 2 }, (_, k) => [q.pts[2 * k], q.pts[2 * k + 1]] as P) })), ...mine.map((q) => ({ ...q, pts: q.pts.map(([x, z]) => [x - ox, z - oz] as P) }))];
    chunks.set(c.key, splice(bytes, ground, paint, c.i, c.j));
  }
  return { add, streets: [...kept, ...add], chunks, paved, strokes: strokes.length, write() { fs.writeFileSync(file, JSON.stringify([...kept, ...add])); for (const [k, b] of chunks) fs.writeFileSync(`${dir}/chunks/${k}.bin`, b); } };
}

if (process.argv[1]?.endsWith('plan1974.ts')) {
  const name = process.argv[2], patch = PATCHES[name]; if (!patch) throw new Error(`patches: ${Object.keys(PATCHES)}`);
  const r = apply(patch); if (process.argv.includes('--write')) r.write();
  console.log(`${name}: ${r.add.length} streets, ${r.paved.toFixed(0)} m2 changed, ${r.strokes} strokes of paint in ${[...r.chunks.keys()].join(', ')}${process.argv.includes('--write') ? '' : ' (not written)'}`);
}
