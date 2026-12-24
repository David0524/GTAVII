/** Park railings, lamps and benches that stand in the roadway, or on its curb, step back behind it (the pipeline cuts a park at the street, but laid these
 *  along the uncut outline).    npx tsx tools/streets/parkEdge.ts [--write]     public/data/parks.json; order kept: vegetation's baked files count on it.
 *  Run after tools/pipeline/build.ts and plan1974.ts. */
import fs from 'node:fs';
import { FIELDS } from '../../src/world/streets/roadFields';
const F = 'public/data/parks.json', park = JSON.parse(fs.readFileSync(F, 'utf8')) as { rails: number[][]; lamps: number[][]; benches: number[][] };
const segs = [...(JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')) as { w: number; p: number[]; g?: number }[]).filter((s) => !s.g), ...FIELDS].flatMap((s) => Array.from({ length: s.p.length / 2 - 1 }, (_, i) => [s.p[2 * i], s.p[2 * i + 1], s.p[2 * i + 2] - s.p[2 * i], s.p[2 * i + 3] - s.p[2 * i + 1], s.w / 2]));
/** the point moved out of every roadway until `gap` meters behind the curb; null when that takes more than 6.5 m */
export function behindCurb(x: number, z: number, gap: number): [number, number] | null {
  let a = x, b = z;
  for (let k = 0; k < 6; k++) {
    let deep = 0, nx = 0, nz = 0;
    for (const [ax, az, u, v, h] of segs) { const t = Math.min(1, Math.max(0, ((a - ax) * u + (b - az) * v) / (u * u + v * v || 1))), dx = a - ax - u * t, dz = b - az - v * t, l = Math.hypot(dx, dz) || 1e-6, d = h + gap - l; if (d > deep) { deep = d; nx = dx / l; nz = dz / l; } }
    if (deep < 0.005) return Math.hypot(a - x, b - z) <= 6.5 ? [+a.toFixed(2), +b.toFixed(2)] : null;
    a += nx * deep; b += nz * deep;
  }
  return null;
}
const n = { rails: 0, lamps: 0, benches: 0 }, stuck: string[] = [];
const put = (k: keyof typeof n, q: number[], i: number, gap: number) => { const to = behindCurb(q[i], q[i + 1], gap); if (!to) { stuck.push(`${k} ${q[i]}, ${q[i + 1]}`); return false; } const moved = Math.hypot(to[0] - q[i], to[1] - q[i + 1]) > 0.02; q[i] = to[0]; q[i + 1] = to[1]; return moved; };
for (const q of park.rails) { if (q[0] === q[2] && q[1] === q[3]) continue; // blank
  const a = put('rails', q, 0, 0.45), b = put('rails', q, 2, 0.45); if (a || b) n.rails++; }
// a span whose ends are clear but whose middle bows over a street's end: both ends go with the middle, and the neighbors' ends with them
for (const q of park.rails) { if (q[0] === q[2] && q[1] === q[3]) continue; // blank
  const x = (q[0] + q[2]) / 2, z = (q[1] + q[3]) / 2, to = behindCurb(x, z, 0.3); if (!to || Math.hypot(to[0] - x, to[1] - z) < 0.02) continue; const ends = [[q[0], q[1]], [q[2], q[3]]]; for (const r of park.rails) for (const i of [0, 2]) if (ends.some(([a, b]) => Math.hypot(r[i] - a, r[i + 1] - b) < 0.03)) { r[i] = +(r[i] + to[0] - x).toFixed(2); r[i + 1] = +(r[i + 1] + to[1] - z).toFixed(2); } n.rails++; }
for (const q of park.lamps) if (put('lamps', q, 0, 0.75)) n.lamps++;
for (const q of park.benches) if (put('benches', q, 0, 0.9)) n.benches++;
if (process.argv.includes('--write')) fs.writeFileSync(F, JSON.stringify(park));
console.log('moved back:', n, 'left:', stuck.length, stuck.slice(0, 12).join(' | '));
