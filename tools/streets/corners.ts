/**
 * Rounds the curb where two streets meet. New York's Street Design Manual gives 12 feet as the usual radius (docs/refs/streets.md); today's map has square corners.
 * One rule for any stretch of the map: everything that is not roadway shrinks by the radius and grows back. Straight curbs come back as they were, corners come
 * back round, and small jogs in the line disappear. What the blocks lose becomes roadway; center lines, lanes and paint stay.
 *    npx tsx tools/streets/corners.ts <x> <z> <reach> [--write]      one place
 *    npx tsx tools/streets/corners.ts all [--write]                  the whole map
 *  Then: furniture.ts --write (poles and pieces step back), curbTrash.ts, shopWork.ts, busSigns.ts, npm run -s data:lanes.
 */
import fs from 'node:fs';
import { GroundKind, readChunk } from '../../src/shared/chunkFormat';
import { difference, intersect, offset, union } from '../pipeline/clip';
import { apply } from './plan1974';

type P = [number, number]; type Poly = P[][];
export const RADIUS = 3.66; const /** an arc's own area at the sharpest corner, a sliver's at the least */ MOST = 9, LEAST = 0.06;
const area = (r: P[]) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a / 2); };

/** the pieces of sidewalk outside the arcs, within `reach` of (x, z) */
export function outside(at: { x: number; z: number; reach: number } | null, dir = 'public/data'): { pieces: Poly[]; built: P[] } {
  const world = JSON.parse(fs.readFileSync(`${dir}/world.json`, 'utf8')) as { chunkSize: number; chunks: { key: string; i: number; j: number }[] }, S = world.chunkSize, EDGE = 14, roads: Poly[] = [], houses: Poly[] = [], squares: Poly[] = [];
  for (const c of world.chunks) { const ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S, h = S / 2; if (at && (Math.abs(ox - at.x) > h + at.reach + EDGE || Math.abs(oz - at.z) > h + at.reach + EDGE)) continue; const d = readChunk(new Uint8Array(fs.readFileSync(`${dir}/chunks/${c.key}.bin`)).buffer), poly = (rings: ArrayLike<number>[]): Poly => rings.map((r) => Array.from({ length: r.length / 2 }, (_, k): P => [r[2 * k] + ox, r[2 * k + 1] + oz]));
    squares.push([[[ox - h, oz - h], [ox + h, oz - h], [ox + h, oz + h], [ox - h, oz + h]]]); for (const g of d.ground) if (g.kind === GroundKind.Road) roads.push(poly(g.rings)); for (const b of d.buildings) if (b.minHeight < 3) houses.push(poly(b.rings)); }
  let field = union(squares); if (at) { const w = at.reach + EDGE; field = intersect(field, [[[[at.x - w, at.z - w], [at.x + w, at.z - w], [at.x + w, at.z + w], [at.x - w, at.z + w]]]]); }
  // hairlines between chunks and between a street's own strips are not corners
  const road = offset(offset(union(roads), 0.06), -0.06), blocks = difference(field, road), kept = offset(offset(blocks, -RADIUS), RADIUS), rim = offset(field, -EDGE + 2), lost = difference(blocks, offset(kept, 0.02)).filter((p) => { const a = area(p[0]); return a > LEAST && a < MOST && p[0].every((q) => rim.some((f) => inside(q, f[0]))) && (!at || Math.hypot(p[0][0][0] - at.x, p[0][0][1] - at.z) < at.reach); });
  // never up to a house: a sidewalk that narrow keeps its corner
  const near = offset(houses, 0.9), built: P[] = [], pieces = lost.filter((p) => { if (intersect([p], near).length === 0) return true; built.push(p[0][0]); return false; }).flatMap((p) => difference(offset([p], 0.15), kept).filter((q) => area(q[0]) > LEAST)); // a hand past the old edge, or a hair of sidewalk stays there and draws its own curb
  return { pieces, built };
}
const inside = ([x, z]: P, r: P[]) => { let s = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) s = !s; return s; };

if (process.argv[1]?.endsWith('corners.ts')) {
  const a = process.argv.slice(2).filter((q) => !q.startsWith('--')), at = a[0] === 'all' ? null : { x: +a[0], z: +a[1], reach: +a[2] }; if (at && [at.x, at.z, at.reach].some((v) => !Number.isFinite(v))) throw new Error('corners.ts <x> <z> <reach> | all  [--write]');
  const { pieces, built } = outside(at), big = pieces.filter((p) => area(p[0]) > 1); console.log(`${pieces.length} pieces, ${big.length} of them corners, ${pieces.reduce((n, p) => n + area(p[0]), 0).toFixed(1)} m2; ${built.length} left square beside a house`); if (at) for (const p of pieces) console.log(' ', p[0][0].map((v) => v.toFixed(1)).join(','), area(p[0]).toFixed(2)); if (built.length) console.log('  square:', built.slice(0, 12).map((p) => p.map((v) => v.toFixed(0)).join(',')).join(' '));
  if (pieces.length) { const r = apply({ streets: [], pave: pieces, keepPaint: true }); if (process.argv.includes('--write')) r.write(); console.log(`${r.paved.toFixed(1)} m2 changed in ${[...r.chunks.keys()].join(', ')}${process.argv.includes('--write') ? '' : ' (not written)'}`); }
}
