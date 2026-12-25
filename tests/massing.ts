import fs from 'node:fs';
import type { ChunkData } from '../src/shared/chunkFormat';

/** The measured blocks of buildings the footprint data draws as one (docs/exteriors/herald_massing.json), cut into a chunk's records the way
 *  docs/exteriors/ENGINE_REQUEST_MASSING.md asks of the chunk data. Fronts drawn for those blocks are tested against them; once the chunks
 *  carry the parts themselves this finds nothing whole to split and can go. */
const M = JSON.parse(fs.readFileSync('docs/exteriors/herald_massing.json', 'utf8')) as { buildings: { building: number; parts: { top: number; bottom?: number; ring: [number, number][] }[] }[] };
const turn = (r: [number, number][]) => Math.sign(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0));
export function splitMassing(d: ChunkData, size: number): ChunkData {
  const cx = (d.i + 0.5) * size, cz = (d.j + 0.5) * size, buildings = d.buildings.flatMap((src) => {
    const b = M.buildings.find((q) => q.building === src.id); if (!b || d.buildings.filter((q) => q.id === src.id).length > 1) return [src];
    const flat = [...src.rings[0]], want = turn(flat.flatMap((x, i) => (i % 2 ? [] : [[x, flat[i + 1]] as [number, number]])));
    return b.parts.map((p) => { const o = p.ring.slice(0, -1), r = turn(o) === want ? o : [...o].reverse(); return { ...src, height: p.top, minHeight: p.bottom ?? 0, floors: Math.round(p.top / 4.5), ao: undefined, rings: [new Float32Array(r.flatMap(([x, z]) => [x - cx, z - cz]))] }; });
  });
  return { ...d, buildings };
}
