/**
 * Compares the light at street level under the old fill (hemisphere + street-bounce directional) and the bake, averaged
 * over every open probe 1.5 m up and the six axis directions, so the sky gain in BakedLight.ts is measured, not guessed.
 *   npx tsx tools/gi/levels.mts [--raw tools/gi/out/madison]
 */
import fs from 'node:fs';
import path from 'node:path';
import { sunBlend, type GiHeader } from '../../src/render/gi/format';
import { sunVector } from '../../src/render/gi/sunKeys';
import { sunPosition } from '../../src/world/Clock';
const i = process.argv.indexOf('--raw'), raw = path.resolve(i > 0 ? process.argv[i + 1] : 'tools/gi/out/madison'), h = JSON.parse(fs.readFileSync(`${raw}.json`, 'utf8')) as GiHeader;
const F = (n: string) => { const b = fs.readFileSync(`${raw}.${n}`); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); }, sky = F('sky'), A = F('a'), B = F('b'), ok = fs.readFileSync(`${raw}.valid`), Z = h.layers.length * 3;
const Y = (r: number, g: number, b: number) => r * 0.2126 + g * 0.7152 + b * 0.0722, sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const g = h.grids[0], [nx, ny, nz] = g.dims, DIR = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
for (const [name, m, oc] of [['09:00 clear', 540, 0], ['12:00 clear', 720, 0], ['15:00 clear', 900, 0], ['15:00 overcast', 900, 1], ['18:00 clear', 1080, 0]] as [string, number, number][]) {
  // Atmosphere.ts's levels (neutral fill), luminance only
  const el = sunPosition(h.date, m).elevation, day = sm(-4, 12, el), gold = 1 - sm(2, 18, el), sun = 3.1 * day * (1 - 0.45 * gold) * (1 - 0.75 * oc) * (0.95 - 0.27 * gold), hemi = (1.5 * day + 0.2 + 1.4 * gold * day) * (1 + 0.33 * oc * day);
  const S = hemi * (Y(0.6, 0.69, 0.84) * (1 - gold) + Y(0.36, 0.41, 0.56) * gold), G = hemi * Y(0.36, 0.335, 0.3), sv = sunVector(h.date, m), bl = Math.hypot(sv[0], 0.12, sv[2]), bd = [-sv[0] / bl, -0.12, -sv[2] / bl], bi = 0.45 * sun * 0.93 * (0.55 + 0.45 * Math.cos((el * Math.PI) / 180)), k = sunBlend(h.sunKeys, m);
  const old = [0, 0, 0, 0, 0, 0], neu = [0, 0, 0, 0, 0, 0], skyOnly = [0, 0, 0, 0, 0, 0]; let n = 0;
  for (let c = 12; c < nz - 12; c += 2) for (let e = 12; e < nx - 12; e += 2) {
    const p = (c * ny + 5) * nx + e; if (!ok[p] || sky[p * 4] < 0.02) continue; n++;
    DIR.forEach((d, q) => {
      const E = (l: number) => { const o = p * Z + l * 3; return Math.max(0, Y(A[o], A[o + 1], A[o + 2]) + B[o] * d[0] + B[o + 1] * d[1] + B[o + 2] * d[2]); };
      const sk = Math.max(0, sky[p * 4] + sky[p * 4 + 1] * d[0] + sky[p * 4 + 2] * d[1] + sky[p * 4 + 3] * d[2]) + E(0);
      old[q] += G + (S - G) * (0.5 + 0.5 * d[1]) + bi * Math.max(0, d[0] * bd[0] + d[1] * bd[1] + d[2] * bd[2]); skyOnly[q] += S * sk; neu[q] += sun * (E(1 + k.i) * (1 - k.t) + E(1 + k.j) * k.t);
    });
  }
  const f = (v: number[]) => v.map((x) => (x / n).toFixed(2)).join(' '), mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / n / 6;
  console.log(`${name.padEnd(15)} open sky ${S.toFixed(2)} sun ${sun.toFixed(2)} | old mean ${mean(old).toFixed(2)} (up down +x -x +z -z: ${f(old)}) | baked sky ${mean(skyOnly).toFixed(2)} (${f(skyOnly)}) + sun bounce ${mean(neu).toFixed(2)} (${f(neu)}) | sky gain to match ${((mean(old) - mean(neu)) / mean(skyOnly)).toFixed(2)}`);
}
