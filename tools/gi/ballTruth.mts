/**
 * Do people get the light they should? The light on six faces of a small thing (up, down, four sides) at points where nobody stands on a baked surface: the shipped
 * volume, read as the game reads it, against a brute-force path trace of the same scene (8 bounces, no surfels, no probes). (oversight, 2026-12-24: grey balls)
 *   npx tsx tools/gi/ballTruth.mts [--time 12:00] [--at "-10,1.6,0;62,1.2,-92"] [--paths 6000] [--night] [--dir 1,0,0] [--surfaces 80 [--list]]      (y above the ground)
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildScene, ROOT, TWO_SIDED } from './scene.mts';
import { buildBvh, Tracer } from './bvh';
import { LightFile } from '../../src/render/gi/unpack';
import { BOXES, fillBoxes, placeAt, sampleBox, TEX, type Block, type BoxName } from '../../src/render/gi/window';
import { sunTint, clearSkyFill } from '../../src/world/skyModel';
import { sunVector } from '../../src/render/gi/sunKeys';
import { sunPosition } from '../../src/world/Clock';
import { heightAt, CURB_HEIGHT } from '../../src/shared/terrain';
import { placeStreetLights, lampsOf } from '../../src/world/StreetLights';
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const min = Number(arg('time', '12:00').slice(0, 2)) * 60 + Number(arg('time', '12:00').slice(3)), at = arg('at', '-10,1.6,0').split(';').map((p) => p.split(',').map(Number)), N = Number(arg('paths', '6000')), block = arg('block', 'madison');
const file = (f: string) => { const b = fs.readFileSync(path.join(ROOT, 'public/data/gi', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const full = await LightFile.open(file(`${block}.bin`), min), low = await LightFile.open(file(`${block}.low.bin`), min), bl = (f: LightFile): Block => ({ header: f.header, rec: f.rec, ground: f.ground });
const Y = (c: ArrayLike<number>) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const el = sunPosition(full.header.date, min).elevation, tint = sunTint(el), sky = clearSkyFill(el), L = sunVector(full.header.date, min), I = 4.65 * ramp(-4, 12, el) * (1 - 0.45 * (1 - ramp(2, 18, el))), sunE = tint.map((v) => v * I), skyE = sky.rgb.map((v) => v * sky.level); // the HDR look's levels, sun x1.5
const g = full.header.grids[0], region: [number, number, number, number] = [g.origin[0] - 0.5, g.origin[0] - 0.5 + g.dims[0], g.origin[2] - 0.5, g.origin[2] - 0.5 + g.dims[2]];
const { soup, glows } = await buildScene(region, 150, 1974), bvh = buildBvh(soup.position, soup.index), tr = new Tracer(bvh), V = soup.position, I3 = soup.index;
const src: Record<BoxName, Block[]> = { near: [bl(full)], far: [bl(low)], walls: [bl(full)], high: [bl(low)] }, tex = new Uint8Array(TEX.w * TEX.h * TEX.d * 4), texSky = new Uint8Array(tex.length);
let s = 7; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const normal = (f: number, d: number[]) => { const a = I3[f * 3] * 3, b = I3[f * 3 + 1] * 3, c = I3[f * 3 + 2] * 3, u = [0, 1, 2].map((k) => V[b + k] - V[a + k]), v = [0, 1, 2].map((k) => V[c + k] - V[a + k]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l); return n[0] * d[0] + n[1] * d[1] + n[2] * d[2] > 0 ? n.map((q) => -q) : n; };
const lit = (P: number[], n: number[]) => { const c = n[0] * L[0] + n[1] * L[1] + n[2] * L[2]; return c > 0 && tr.closest(P[0], P[1], P[2], L[0], L[1], L[2], 1e9, true) < 0 ? c : 0; };
// after dark (--night): street lamps at the game's strength and lit shop windows; the lamps' own direct light is live in the game and counted on neither side
const night = process.argv.includes('--night'), J = (f: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8'));
const TINT = [[0.73, 0.87, 0.83], [1, 0.56, 0.2], [1, 0.72, 0.42]];
const lamps = night ? [...lampsOf(placeStreetLights(J('streets.json'))), ...(J('parks.json').lamps as number[][]).map(([x, z]) => ({ x, y: heightAt(x, z) + CURB_HEIGHT + 3.85, z, ax: 0, az: 0, kind: 2 }))] : [];
const hidden = (P: number[], d: number[], l: number) => tr.closest(P[0], P[1], P[2], d[0], d[1], d[2], l, true) >= 0;
// how far a window or sign is followed, squared: the rule in worker.mts
const reach2 = glows.map((w) => { const A = 4 * Math.hypot(w.u[1] * w.v[2] - w.u[2] * w.v[1], w.u[2] * w.v[0] - w.u[0] * w.v[2], w.u[0] * w.v[1] - w.u[1] * w.v[0]); return Math.min(90, 15 * Math.max(1, Math.sqrt((A * Y(w.rgb)) / 3))) ** 2; });
/** light of lamps and windows on a surface point (one random point of each window); `own`: windows only */
function artificial(P: number[], n: number[], own: boolean): number[] {
  const E = [0, 0, 0];
  if (!own) for (const l of lamps) {
    const v = [l.x - P[0], l.y - P[1], l.z - P[2]], d2 = Math.max(0.3, v[0] ** 2 + v[1] ** 2 + v[2] ** 2), park = l.kind === 2, R = park ? 10 : 20; if (d2 > R * R) continue; const d = Math.sqrt(d2), u = v.map((q) => q / d), c = n[0] * u[0] + n[1] * u[1] + n[2] * u[2]; if (c <= 0) continue;
    const ct = Math.max(u[1], 0), D = park ? (0.5 + 0.5 * ct * ct) * 0.1 : (0.05 + 0.95 * ct * ct) * ramp(-0.08, 0.3, u[1]), h = Math.hypot(v[0], v[2]) || 1, A = 1 + ((-v[0] / h) * l.ax + (-v[2] / h) * l.az) * 0.6 * (1 - ct), W = (1 - (d / R) ** 4) ** 2; if (hidden(P, u, d - 0.45)) continue;
    for (let k = 0; k < 3; k++) E[k] += (170 * TINT[l.kind][k] * D * A * c * W) / d2;
  }
  for (let i = 0; i < glows.length; i++) { const w = glows[i], R2 = reach2[i];
    const s2 = rnd() * 2 - 1, t = rnd() * 2 - 1, q = [w.x + w.u[0] * s2 + w.v[0] * t + w.n[0] * 0.08, w.y + w.u[1] * s2 + w.v[1] * t + w.n[1] * 0.08, w.z + w.u[2] * s2 + w.v[2] * t + w.n[2] * 0.08], v = q.map((e, k) => e - P[k]), d2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; if (d2 > R2 || d2 < 1e-4) continue;
    const d = Math.sqrt(d2), u = v.map((e) => e / d), c = n[0] * u[0] + n[1] * u[1] + n[2] * u[2], cw = -(w.n[0] * u[0] + w.n[1] * u[1] + w.n[2] * u[2]); if (c <= 0 || cw <= 0 || hidden(P, u, d - 0.02)) continue;
    const area = 4 * Math.hypot(w.u[1] * w.v[2] - w.u[2] * w.v[1], w.u[2] * w.v[0] - w.u[0] * w.v[2], w.u[0] * w.v[1] - w.u[1] * w.v[0]), f = (1 - d2 / R2) ** 2; for (let k = 0; k < 3; k++) E[k] += (2 * w.rgb[k] * area * c * cw * f) / Math.max(0.09, d2);
  }
  return E;
}
/** [sky, sun's bounce] arriving on a face, without direct sun; at night [windows seen directly, all that is reflected] */
function truth(P0: number[], n0: number[]): [number, number, number] {
  let a = 0, b = 0; const C = [0, 0, 0], add = (v: number[]) => { for (let k = 0; k < 3; k++) C[k] += v[k] / N; return Y(v) / N; }; // C: the colour
  for (let q = 0; q < N; q++) {
    if (night) a += add(artificial(P0, n0, true));
    let P = P0, n = n0; const T = [1, 1, 1];
    for (let d = 0; d < 8; d++) {
      const u = rnd(), ph = rnd() * 6.283185307, r = Math.sqrt(u), h = Math.sqrt(1 - u), sg = n[2] >= 0 ? 1 : -1, k = -1 / (sg + n[2]), m = n[0] * n[1] * k, X = r * Math.cos(ph), Z = r * Math.sin(ph);
      const e = [X * (1 + sg * n[0] * n[0] * k) + Z * m + h * n[0], X * sg * m + Z * (sg + n[1] * n[1] * k) + h * n[1], -X * sg * n[0] - Z * n[1] + h * n[2]], f = tr.closest(P[0], P[1], P[2], e[0], e[1], e[2]);
      if (f < 0) { if (e[1] > 0 && !night) a += add(T.map((t, c) => t * skyE[c])); break; } if (tr.back && !(soup.flags[f] & TWO_SIDED)) break;
      const n1 = normal(f, e), P1 = P.map((p, c) => p + e[c] * tr.t + n1[c] * 0.01); for (let c = 0; c < 3; c++) T[c] *= soup.albedo[f * 3 + c]; if (night) b += add(artificial(P1, n1, false).map((v, c) => v * T[c])); const w = night ? 0 : lit(P1, n1); if (w) b += add(T.map((t, c) => t * w * sunE[c])); P = P1; n = n1;
    }
  }
  return [a, b, C[0] / Math.max(1e-6, C[2])];
}
const D: [string, number[]][] = [['up', [0, 1, 0]], ['down', [0, -1, 0]], ['+x', [1, 0, 0]], ['-x', [-1, 0, 0]], ['+z', [0, 0, 1]], ['-z', [0, 0, -1]]];
if (arg('surfaces', '')) {
  // --surfaces 80: what people see at eye height: places hit by rays from the street, under 4 m, the light there by path trace against what the game reads (0.55 m in front of them)
  const want = Number(arg('surfaces', '80')), box = region, rows: Record<string, [number, number][]> = {}; let n = 0;
  for (let tries = 0; n < want && tries < want * 400; tries++) {
    const x = box[0] + 12 + rnd() * (box[1] - box[0] - 24), z = box[2] + 12 + rnd() * (box[3] - box[2] - 24), y0 = heightAt(x, z) + 1.6; if (tr.closest(x, y0, z, 0, 1, 0, 1e9) >= 0) continue; const f0 = tr.closest(x, y0, z, 0, -1, 0, 1e9); if (f0 < 0 || tr.back || Math.abs(tr.t - 1.5) > 0.35) continue;
    const ph = rnd() * 6.2832, dy = (rnd() - 0.6) * 0.5, r = Math.sqrt(1 - dy * dy), e = [r * Math.cos(ph), dy, r * Math.sin(ph)], f = tr.closest(x, y0, z, e[0], e[1], e[2], 25); if (f < 0 || tr.t > 25 || soup.flags[f] || tr.back) continue;
    const m = normal(f, e), H = [x + e[0] * tr.t, y0 + e[1] * tr.t, z + e[2] * tr.t], up = H[1] - heightAt(H[0], H[2]); if (up > 4 || up < 0.05) continue;
    fillBoxes(src, placeAt(H[0], H[2]), { sky: night ? [0, 0, 0] : skyE, fill: [0, 0, 0], ground: [0, 0, 0], sun: night ? [0, 0, 0] : sunE, minutes: min, lamps: night ? 170 / 520 : 0, shops: night ? 2 : 0 } as never, tex);
    const P = H.map((v, c) => v + m[c] * 0.02), [a, b] = truth(P, m), g = Y(sampleBox(tex, BOXES.near, H[0] + m[0] * 0.55, up + m[1] * 0.55, H[2] + m[2] * 0.55, m)), roof = tr.closest(P[0] + m[0] * 0.05, P[1] + 0.02, P[2] + m[2] * 0.05, 0, 1, 0, 1e9) >= 0 && tr.t < 5; n++;
    (rows[`${m[1] > 0.7 ? 'ground, steps' : m[1] < -0.7 ? 'undersides' : 'upright'}, ${roof ? 'under a roof' : 'in the open'}`] ??= []).push([a + b, g]);
    if (process.argv.includes('--list') && (g > 1.7 * (a + b) || g < 0.6 * (a + b)) && Math.abs(g - a - b) > (night ? 0.01 : 0.03)) console.log(`  ${H.map((v) => v.toFixed(2)).join(', ')}  ${up.toFixed(2)} m up, facing ${m.map((v) => v.toFixed(1)).join()}: trace ${(a + b).toFixed(3)}, game ${g.toFixed(3)}, roof ${roof ? tr.t.toFixed(1) : '-'}`);
  }
  console.log(`\n${arg('time', '12:00')}: light at ${n} random places people see, path trace against what the game reads`);
  for (const [k, v] of Object.entries(rows).sort()) { const q = v.map(([t, g]) => g / Math.max(t, 1e-3)).sort((c, d) => c - d), at = (s: number) => `${Math.round((q[Math.min(q.length - 1, Math.floor(q.length * s))] - 1) * 100)}%`, sum = (i: 0 | 1) => v.reduce((t, c) => t + c[i], 0) / v.length; console.log(`  ${k.padEnd(28)} ${String(v.length).padStart(3)}   trace ${sum(0).toFixed(3)}   game ${sum(1).toFixed(3)}   ${Math.round((sum(1) / sum(0) - 1) * 100)}%   each: a tenth below ${at(0.1)}, half below ${at(0.5)}, a tenth above ${at(0.9)}`); }
  process.exit(0);
}
if (arg('dir', '')) { const v = arg('dir', '').split(',').map(Number), l = Math.hypot(...v); D.push(['face', v.map((q) => q / l)]); } // --dir x,y,z: one more face, turned that way; it is also read as the game reads a surface (OFFSET in BakedLight.ts)
for (const [x, y, z] of at) {
  fillBoxes(src, placeAt(x, z), { sky: night ? [0, 0, 0] : skyE, fill: [0, 0, 0], ground: [0, 0, 0], sun: night ? [0, 0, 0] : sunE, minutes: min, lamps: night ? 170 / 520 : 0, shops: night ? 2 : 0 } as never, tex); const P = [x, heightAt(x, z) + y, z];
  if (!night) fillBoxes(src, placeAt(x, z), { sky: skyE, fill: [0, 0, 0], ground: [0, 0, 0], sun: [0, 0, 0], minutes: min, lamps: 0, shops: 0 } as never, texSky);
  console.log(`\n${arg('time', '12:00')}, ${x}, ${y} m up, ${z}: ${lit(P, [0, 1, 0]) ? 'IN THE SUN (direct sun not counted)' : 'in shade'}; level ground in full sun gets ${(Y(sunE) * L[1]).toFixed(2)}`);
  let A = 0, B = 0; for (const [n, d] of D) { const [a, b, hue] = truth(P, d), q = sampleBox(tex, BOXES.near, x, y, z, d), v = Y(q); A += a + b; B += v; console.log(`  ${n.padEnd(5)} truth ${(a + b).toFixed(3)} (${night ? 'windows' : 'sky'} ${a.toFixed(3)}, ${night ? 'reflected' : "sun's bounce"} ${b.toFixed(3)})   volume ${v.toFixed(3)}${night ? '' : ` (sky ${Y(sampleBox(texSky, BOXES.near, x, y, z, d)).toFixed(3)})`}   ${((v / (a + b) - 1) * 100).toFixed(0)}%   red/blue ${hue.toFixed(2)} / ${(q[0] / q[2]).toFixed(2)}`); }
  if (D.length > 6) { const [, d] = D[6], [a, b] = truth(P, d), q = Y(sampleBox(tex, BOXES.near, x + d[0] * 0.55, y + d[1] * 0.55, z + d[2] * 0.55, d)); console.log(`  the game reads that face 0.55 m in front of it: ${q.toFixed(3)}, ${((q / (a + b) - 1) * 100).toFixed(0)}% against the trace at the surface`); }
  console.log(`  mean  truth ${(A / 6).toFixed(3)}   volume ${(B / 6).toFixed(3)}   ${((B / A - 1) * 100).toFixed(0)}%`);
}
