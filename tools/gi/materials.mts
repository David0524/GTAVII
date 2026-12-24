/**
 * Mean diffuse albedo of every material in the baked block, area-weighted, as the bake sees it: texture mean × tint ×
 * vertex colour (grime) for exteriors' kits, the shader's mid tones for the procedural facades and ground. Fine shader
 * detail (weathering, decals) is not in it.
 *   npx tsx tools/gi/materials.mts           the table; exit code 1 if a drawn average is out of range
 * Covers the hero blocks and the ground. NOT yet: vehicles, props, cloth, interiors, the procedural facades.
 */
import fs from 'node:fs';
import path from 'node:path';
import { HERO_BUILDINGS, HERO_GROUPS } from '../../src/world/exteriors/buildings';
import { buildHeroBuilding } from '../../src/world/exteriors/facade';
import { EXT_MATS } from '../../src/world/exteriors/materials';
import type { Arrays, MatKey } from '../../src/world/exteriors/kit';
import { GROUND } from './scene.mts';

const SETS = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'albedo.json'), 'utf8')) as Record<string, number[]>, Y = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
/** drawn reflectance %, soot included (oversight, 2026-12-23; aim for the middle, the floor is for the dirtiest walls) and red/blue ratio (mine, from common reference albedos: a guard against casts) */
type Range = { y: [number, number]; rb: [number, number] };
const R = (a: number, b: number, c: number, d: number): Range => ({ y: [a, b], rb: [c, d] });
const RANGE: Record<string, Range> = {
  brick: R(15, 30, 1.6, 4.5), brick_soot: R(15, 30, 1.3, 4.5), brick_paint: R(6, 10, 0.5, 2), shopfront: R(6, 10, 0.5, 2), limestone: R(30, 55, 1, 1.45), limestone_smooth: R(30, 55, 1, 1.45),
  terracotta_buff: R(30, 55, 1, 1.7), stone: R(10, 25, 0.95, 1.6), brownstone: R(10, 20, 1.4, 3), slate: R(5, 10, 0.75, 1.2), asphalt: R(8, 12, 0.9, 1.1), sidewalk: R(25, 40, 0.95, 1.25), plaza: R(25, 40, 0.95, 1.25),
};
let bad = 0;
const verdict = (k: string, y: number, rb: number) => { const r = RANGE[k]; if (!r) return ''; const w: string[] = []; if (y < r.y[0] || y > r.y[1]) w.push(`${y < r.y[0] ? 'too dark' : 'too light'} (${r.y.join('-')}%)`); if (rb < r.rb[0] || rb > r.rb[1]) w.push(`hue: red/blue ${rb.toFixed(2)} (${r.rb.join('-')})`); if (w.length) bad++; return w.length ? `  <- ${w.join(', ')}` : '  ok'; };
const acc = new Map<string, { a: number; g: number; low: number; la: number }>();
for (const parts of Object.values(HERO_GROUPS)) for (const id of parts) for (const [key, m] of Object.entries(buildHeroBuilding(HERO_BUILDINGS[id], 0.2, { night: true, seed: 7, lod: 1, clearGlass: true }).kit.finish()) as [MatKey, Arrays][]) {
  const s = acc.get(key) ?? { a: 0, g: 0, low: 0, la: 0 }, P = m.position; acc.set(key, s);
  for (let t = 0; t < m.index.length; t += 3) {
    const [i, j, k] = [m.index[t] * 3, m.index[t + 1] * 3, m.index[t + 2] * 3], u = [0, 1, 2].map((c) => P[j + c] - P[i + c]), v = [0, 1, 2].map((c) => P[k + c] - P[i + c]);
    const w = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2, g = (Y([m.color[i], m.color[i + 1], m.color[i + 2]]) + Y([m.color[j], m.color[j + 1], m.color[j + 2]]) + Y([m.color[k], m.color[k + 1], m.color[k + 2]])) / 3;
    s.a += w; s.g += w * g; if ((P[i + 1] + P[j + 1] + P[k + 1]) / 3 < 5) { s.la += w; s.low += w * g; }
  }
}
console.log('exteriors kit (hero fronts)     area m²   clean%   grime    drawn%   below 5 m: grime  drawn%');
for (const [k, s] of [...acc].sort((a, b) => b[1].a - a[1].a)) {
  const d = EXT_MATS[k as MatKey]; if (d.kind === 'window' || d.kind === 'shop' || !(d.set || d.color)) continue;
  const rgb = d.set ? SETS[d.set].map((v, c) => v * (d.tint?.[c] ?? 1)) : d.color!, base = Y(rgb), g = s.g / s.a, l = s.la ? s.low / s.la : NaN;
  console.log(`${k.padEnd(20)} ${s.a.toFixed(0).padStart(18)} ${(base * 100).toFixed(1).padStart(8)} ${g.toFixed(2).padStart(7)} ${(base * g * 100).toFixed(1).padStart(9)} ${l.toFixed(2).padStart(18)} ${(base * l * 100).toFixed(1).padStart(7)}${verdict(k, base * g * 100, rgb[0] / rgb[2])}`);
}
console.log('ground (GroundMaterial mid tones)');
for (const [n, k] of Object.entries({ asphalt: 0, sidewalk: 1, park: 2, lot: 3, plaza: 4, kerb: 10, 'white paint': 20 })) console.log(`${n.padEnd(20)} ${(Y(GROUND[k]) * 100).toFixed(1).padStart(6)}%${verdict(n, Y(GROUND[k]) * 100, GROUND[k][0] / GROUND[k][2])}`);
console.log(bad ? `${bad} out of range` : 'all in range'); process.exitCode = bad ? 1 : 0;
