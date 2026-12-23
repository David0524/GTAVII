/**
 * Mean diffuse albedo of every material in the baked block, area-weighted, as the bake sees it: texture mean × tint ×
 * vertex colour (grime) for exteriors' kits, the shader's mid tones for the procedural facades and ground. Fine shader
 * detail (weathering, decals) is not in it.   npx tsx tools/gi/materials.mts
 */
import fs from 'node:fs';
import path from 'node:path';
import { HERO_BUILDINGS, HERO_GROUPS } from '../../src/world/exteriors/buildings';
import { buildHeroBuilding } from '../../src/world/exteriors/facade';
import { EXT_MATS } from '../../src/world/exteriors/materials';
import type { Arrays, MatKey } from '../../src/world/exteriors/kit';
import { GROUND } from './scene.mts';

const SETS = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'albedo.json'), 'utf8')) as Record<string, number[]>, Y = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
const acc = new Map<string, { a: number; g: number; low: number; la: number }>();
for (const parts of Object.values(HERO_GROUPS)) for (const id of parts) for (const [key, m] of Object.entries(buildHeroBuilding(HERO_BUILDINGS[id], 0.2, { night: true, seed: 7, lod: 1, clearGlass: true }).kit.finish()) as [MatKey, Arrays][]) {
  const s = acc.get(key) ?? { a: 0, g: 0, low: 0, la: 0 }, P = m.position; acc.set(key, s);
  for (let t = 0; t < m.index.length; t += 3) {
    const [i, j, k] = [m.index[t] * 3, m.index[t + 1] * 3, m.index[t + 2] * 3], u = [0, 1, 2].map((c) => P[j + c] - P[i + c]), v = [0, 1, 2].map((c) => P[k + c] - P[i + c]);
    const w = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2, g = (Y([m.color[i], m.color[i + 1], m.color[i + 2]]) + Y([m.color[j], m.color[j + 1], m.color[j + 2]]) + Y([m.color[k], m.color[k + 1], m.color[k + 2]])) / 3;
    s.a += w; s.g += w * g; if ((P[i + 1] + P[j + 1] + P[k + 1]) / 3 < 5) { s.la += w; s.low += w * g; }
  }
}
console.log('exteriors kit (5 hero blocks)   area m²   clean%   grime    drawn%   below 5 m: grime  drawn%');
for (const [k, s] of [...acc].sort((a, b) => b[1].a - a[1].a)) {
  const d = EXT_MATS[k as MatKey]; if (d.kind === 'window' || d.kind === 'shop' || !(d.set || d.color)) continue;
  const base = Y(d.set ? SETS[d.set].map((v, c) => v * (d.tint?.[c] ?? 1)) : d.color!), g = s.g / s.a, l = s.la ? s.low / s.la : NaN;
  console.log(`${k.padEnd(20)} ${s.a.toFixed(0).padStart(18)} ${(base * 100).toFixed(1).padStart(8)} ${g.toFixed(2).padStart(7)} ${(base * g * 100).toFixed(1).padStart(9)} ${l.toFixed(2).padStart(18)} ${(base * l * 100).toFixed(1).padStart(7)}`);
}
console.log('ground (GroundMaterial mid tones), %:', Object.entries({ asphalt: 0, sidewalk: 1, park: 2, lot: 3, plaza: 4, kerb: 10, 'white paint': 20 }).map(([n, k]) => `${n} ${(Y(GROUND[k]) * 100).toFixed(1)}`).join(', '));
