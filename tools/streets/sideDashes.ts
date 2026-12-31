/** One-way side streets have no lane lines: cars park along both curbs and one line of traffic runs between. The pipeline draws an avenue's dashes there, two rows of them. Crosswalks and stop lines stay.
 *  GUESSED from what the city's side streets of 60 ft (34 ft of roadway) are like, asked for by oversight for W 20th.
 *    npx tsx tools/streets/sideDashes.ts [--write]      Safe to run again, on any map. */
import fs from 'node:fs'; import { PaintKind, readChunk, type WGround, type WPaint } from '../../src/shared/chunkFormat'; import { splice } from './plan1974';
type P = [number, number]; const J = (f: string) => JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8')), S = J('world.json').chunkSize as number, write = process.argv.includes('--write');
const seg = (s: { w: number; p: number[] }) => s.p.slice(2).flatMap((_, k) => (k % 2 ? [] : [{ a: [s.p[k], s.p[k + 1]] as P, b: [s.p[k + 2], s.p[k + 3]] as P, h: s.w / 2 }])), all = (J('streets.json') as { n?: string; w: number; o?: number; g?: number; p: number[] }[]).filter((s) => !s.g);
const isSide = (s: { n?: string; w: number; o?: number }) => s.o === 1 && s.w <= 10.6 && /^(East|West) \d+\w* Street$/.test(s.n ?? ''), side = all.filter(isSide).flatMap(seg), other = all.filter((s) => !isSide(s)).flatMap(seg);
/** how far (x, z) lies off a piece, and how square (ux, uz) runs to it */
const by = (q: { a: P; b: P }, x: number, z: number, ux: number, uz: number) => { const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], L = Math.hypot(dx, dz) || 1, t = Math.min(1, Math.max(0, ((x - q.a[0]) * dx + (z - q.a[1]) * dz) / (L * L))); return [Math.hypot(x - q.a[0] - dx * t, z - q.a[1] - dz * t), Math.abs((ux * dx + uz * dz) / L)]; };
let gone = 0; const touched: string[] = [];
for (const c of J('world.json').chunks as { key: string; i: number; j: number }[]) {
  const f = `public/data/chunks/${c.key}.bin`, old = new Uint8Array(fs.readFileSync(f)), d = readChunk(old.buffer.slice(old.byteOffset, old.byteOffset + old.byteLength) as ArrayBuffer), ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S;
  const paint = d.paint.map((q): WPaint => ({ kind: q.kind, width: q.width, pts: Array.from({ length: q.pts.length / 2 }, (_, k): P => [q.pts[2 * k], q.pts[2 * k + 1]]) }));
  const kept = paint.filter((q) => { if (q.kind !== PaintKind.LaneDash) return true; const a = q.pts[0], b = q.pts[q.pts.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, on = (l: typeof side) => l.some((s) => { const [off, along] = by(s, (a[0] + b[0]) / 2 + ox, (a[1] + b[1]) / 2 + oz, (b[0] - a[0]) / L, (b[1] - a[1]) / L); return off < s.h && along > 0.97; }); return !on(side) || on(other); });
  if (kept.length === paint.length) continue; gone += paint.length - kept.length; touched.push(c.key);
  if (write) fs.writeFileSync(f, splice(old, d.ground.map((g): WGround => ({ kind: g.kind, rings: g.rings.map((r) => Array.from({ length: r.length / 2 }, (_, k): P => [r[2 * k], r[2 * k + 1]])) })), kept, c.i, c.j));
}
console.log(`${gone} dashes gone from ${touched.length} chunks${write ? '' : ' (not written)'}: ${touched.join(' ')}`);
