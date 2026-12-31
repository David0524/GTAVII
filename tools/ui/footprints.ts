/** Building footprints and ground kinds from the city data, for checking a cutscene's marks and cameras against the real street. */
import fs from 'node:fs';
import path from 'node:path';
import { readChunk, GroundKind } from '../../src/shared/chunkFormat';
type Ring = [number, number][];
const DIR = path.resolve(import.meta.dirname, '../../public/data/chunks');
let data: { B: { id: number; r: Ring; h: number; m: number }[]; G: { k: number; r: Ring }[] } | null = null;
function load() {
  if (data) return data; data = { B: [], G: [] };
  for (const f of fs.readdirSync(DIR)) {
    const m = /^(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m) continue;
    const b = fs.readFileSync(path.join(DIR, f)), c = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    const ox = +m[1] * 200 + 100, oz = +m[2] * 200 + 100; // rings are local to the chunk's centre
    const ring = (r: Float32Array): Ring => { const o: Ring = []; for (let k = 0; k < r.length; k += 2) o.push([ox + r[k], oz + r[k + 1]]); return o; };
    for (const q of c.buildings) data.B.push({ id: q.id, r: ring(q.rings[0]), h: q.height, m: q.minHeight });
    for (const g of c.ground) data.G.push({ k: g.kind, r: ring(g.rings[0]) });
  }
  return data;
}
const inside = (x: number, z: number, r: Ring) => { let i = false; for (let a = 0, b = r.length - 1; a < r.length; b = a++) if ((r[a][1] > z) !== (r[b][1] > z) && x < ((r[b][0] - r[a][0]) * (z - r[a][1])) / (r[b][1] - r[a][1]) + r[a][0]) i = !i; return i; };
/** the building a point stands in (y: only when it is below the roof), or null on the street */
export function buildingAt(x: number, z: number, y = 0) { return load().B.find((q) => q.m < 2.5 && y < q.h && inside(x, z, q.r)) ?? null; }
/** 'sidewalk' | 'plaza' | 'park' | 'road' | null */
export function groundAt(x: number, z: number) { const k = load().G.filter((q) => inside(x, z, q.r)).map((q) => q.k); return k.includes(GroundKind.Sidewalk) ? 'sidewalk' : k.includes(GroundKind.Plaza) ? 'plaza' : k.includes(GroundKind.Park) ? 'park' : k.includes(GroundKind.Road) ? 'road' : null; }
/** metres to the nearest wall */
export function wallDistance(x: number, z: number) { let d = Infinity; for (const { r, m } of load().B) if (m < 2.5) for (let i = 0; i < r.length; i++) { const [a, b] = [r[i], r[(i + 1) % r.length]], ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)); } return d; }

/** a building's outline as interiors' worker hands it to the room builder (x, z, x, z, ..): rooms on upper floors are fitted into it, and stand elsewhere without it */
export function outlineOf(id: number): number[] | null { const b = load().B.find((q) => q.id === id); return b ? b.r.flat() : null; }
