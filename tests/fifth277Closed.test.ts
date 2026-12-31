import { MAP_952 } from '../src/world/exteriors/fifth/index'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings'; import { buildHeroBuilding } from '../src/world/exteriors/facade'; import { EXT_MATS } from '../src/world/exteriors/materials'; import type { MatKey } from '../src/world/exteriors/kit';

// eyes on both streets: a ray that meets the back of a wall (not drawn) must meet a front within 2 m of it, or one sees into the building
const NOT = new Set<string>(['streak', 'pavespill', 'shadow', 'relief']), EYES: [number, number, number][] = [[-33, 1.7, -592], [-33, 1.7, -566], [-20, 1.7, -559], [-9, 1.7, -590], [12, 1.7, -593], [24, 1.7, -592], [-9, 1.7, -581], [-8.5, 1.7, -569], [-31, 1.7, -545], [-12, 1.7, -553], [-12, 1.7, -540]];
type Row = [string, string[], [number, number, number][], (e: number) => number[]];
const ROWS: Row[] = [
  ['271 to 281', ['fifth277', 'fifth275', 'fifth273', 'fifth271'], EYES, (e) => [8, 9, e > 7 ? -550 : -567]],
  ['290 to 296', ['fifth290', 'fifth292'], [[-7, 1.7, -637], [-7, 1.7, -612], [-20, 1.7, -630], [-31.5, 1.7, -630], [-31, 1.7, -640], [-31, 1.7, -646], [-7, 1.7, -665], [-31.2, 1.7, -660]], () => [-48, 9, -637.6]],
  ['282 (the Wilbraham),', ['wilbraham'], [[-20, 1.7, -603.3], [-31.5, 1.7, -594], [-8, 1.7, -575], [-31, 1.7, -607], [-50, 1.7, -583], [-70, 1.7, -584], [-12, 1.7, -625]], (e) => [e === 4 ? -52 : e === 5 ? -66 : -46, e === 0 || e === 2 ? 14 : 9, -602]],
  ...(HERO_BUILDINGS.fifth444 ? [['444 to 448', ['fifth444', 'fifth446', 'fifth448'], [[-6, 1.7, -1375], [-8, 1.7, -1330], [-8, 1.7, -1300], [-28, 1.7, -1372], [-60, 1.7, -1296], [-28, 1.7, -1300]], (e: number) => (e === 4 ? [-66, 14, -1325] : [-48, 14, -1336])]] as Row[] : []), /* (when registered) */
  ['314', ['fifth314'], [[-14, 1.7, -722], [-10, 1.7, -735], [-12, 1.7, -712], [-20, 1.7, -731], [-19, 1.7, -717], [-24, 1.7, -724.5]], () => [-38, 9, -724.5]], ['321', ['fifth321'], [[-26, 1.7, -768], [-28, 1.7, -780], [-24, 1.7, -758], [-20, 1.7, -776], [-18, 1.7, -763]], () => [-4, 8, -770]], ['329', ['fifth329'], [[-26, 1.7, -802], [-28, 1.7, -812], [-24, 1.7, -792], [-19, 1.7, -809], [-18, 1.7, -797]], () => [-4, 8, -803]],
  ['335 to 339', ['fifth339'], [[-26, 1.7, -812], [-26, 1.7, -842], [-20, 1.7, -870], [10, 1.7, -812], [30, 1.7, -814], [-12, 1.7, -822]], () => [0, 10, -840]],
  ['390 (Gorham),', ['gorham'], [[-6, 1.7, -1045], [-6, 1.7, -1085], [-20, 1.7, -1090], [-55, 1.7, -1092], [-85, 1.7, -1090], [-12, 1.7, -1064]], (e) => (e > 2 && e < 5 ? [-66, 18, -1060] : [-50, 20, -1056])],
  ['264,', ['fifth264'], [[-12, 1.7, -492], [-12, 1.7, -510], [-30, 1.7, -514], [-50, 1.7, -514], [-66, 1.7, -514]], () => [-46, 8, -496]],
  ...(HERO_BUILDINGS.fifth385 ? [['381 to 387,', ['fifth385'], [[-32, 1.7, -1040], [-32, 1.7, -1055], [-34, 1.7, -1078], [-12, 1.7, -1076], [14, 1.7, -1078], [-20, 1.7, -1030]], (e: number) => (e > 2 && e < 5 ? [10, 16, -1055] : [4, 18, -1050])]] as Row[] : []),
  ...(HERO_BUILDINGS.fifth406 ? [['406 (the white corner store),', ['fifth406'], [[-12, 1.7, -1150], [-12, 1.7, -1168], [-34, 1.7, -1146], [-60, 1.7, -1146]], (e: number) => (e > 2 ? [-62, 6, -1167] : [-52, 7, -1167])]] as Row[] : []),
  ['375 to 379,', ['fifth375'], [[-28, 1.7, -1008], [-28, 1.7, -1021], [-28, 1.7, -1034], [-14, 1.7, -1021]], () => [6, 10, -1021]],
  ['389 and 391,', ['fifth389'], [[-32, 1.7, -1075], [-32, 1.7, -1092], [-30, 1.7, -1108], [6, 1.7, -1066], [30, 1.7, -1066]], (e) => (e > 2 ? [18, 14, -1086] : [8, 18, -1093])],
  ['384,', ['fifth384'], [[-20, 1.7, -1037.7], [-18, 1.7, -1044], [-18, 1.7, -1031], [-26, 1.7, -1037.7], [-24, 1.7, -1041], [-22, 1.7, -1034]], () => [-44, 12, -1037.7]],
  ['392 to 398,', ['fifth392'], [[-12, 1.7, -1075], [-12, 1.7, -1094], [-12, 1.7, -1112], [-30, 1.7, -1068], [-60, 1.7, -1068]], (e) => (e > 2 ? [-55, 18, -1086] : [-50, 16, -1093])],
  ...(MAP_952 ? [['323 to 325,', ['fifth323'], [[-28, 1.7, -770], [-28, 1.7, -786], [-28, 1.7, -802], [-14, 1.7, -786]], () => [8, 8, -786]], ['262,', ['fifth262'], [[-20, 1.7, -482], [-20, 1.7, -485], [-20, 1.7, -488], [-20, 1.7, -491], [-20, 1.7, -494], [-25, 1.7, -488]], () => [-50, 8, -488]]] as any : []),
  ['255 to 257,', ['fifth255'], [[-28, 1.7, -448], [-28, 1.7, -462], [-28, 1.7, -478], [-12, 1.7, -462]], () => [6, 10, -462]],
  ['272 (Marble Collegiate Church),', ['marble'], [[-8, 1.7, -500], [-8, 1.7, -532], [-8, 1.7, -560], [-30, 1.7, -505], [-52, 1.7, -503], [-85, 1.7, -503]], (e) => (e > 2 ? [-55, 12, -530] : [-42, 22, -532])],
  ['445 (the five-and-ten),', ['fifth445'], [[-32, 1.7, -1312], [-32, 1.7, -1335], [-28, 1.7, -1360], [-14, 1.7, -1296], [14, 1.7, -1294], [40, 1.7, -1298]], () => [4, 14, -1326]],
  ['420 (the furniture store),', ['store38'], /* (far enough that no wall of 42 m runs past the eye: the check drops those) */ [[-10, 1.7, -1238], [-8, 1.7, -1200], [-8, 1.7, -1170], [-28, 1.7, -1243], [-6, 1.7, -1222], [-48, 1.7, -1246]], () => [-47, 15, -1206]]];
for (const [street, ids, eyes, look] of ROWS) for (const lod of [0, 1, 2] as const) test(`no ray gets into ${street} Fifth, step ${lod}`, () => {
  const T: { p: number[]; two: boolean }[] = [];
  for (const id of ids) for (const [k, a] of Object.entries(buildHeroBuilding(HERO_BUILDINGS[id], 0, { night: true, seed: 7, clearGlass: true, lod }).kit.finish())) if (!NOT.has(k)) for (let i = 0; i < a!.index.length; i += 3) T.push({ two: !!EXT_MATS[k as MatKey].doubleSide, p: [0, 1, 2].flatMap((j) => { const v = a!.index[i + j] * 3; return [a!.position[v], a!.position[v + 1], a!.position[v + 2]]; }) });
  let through = 0, rays = 0; const at: string[] = [];
  eyes.forEach(([ex, ey, ez], e) => { const [cx, cy, cz] = look(e), l = Math.hypot(cx - ex, cy - ey, cz - ez), f = [(cx - ex) / l, (cy - ey) / l, (cz - ez) / l], rl = Math.hypot(f[0], f[2]), r = [-f[2] / rl, 0, f[0] / rl], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], W = 520, H = 400, q = 0.9;
    const F = new Float32Array(W * H).fill(1e9), B = new Float32Array(W * H).fill(1e9);
    for (const t of T) { const p: number[][] = []; for (let j = 0; j < 9; j += 3) { const d = [t.p[j] - ex, t.p[j + 1] - ey, t.p[j + 2] - ez], z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (z < 0.3) break; p.push([((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z / q / 2 + 0.5) * W, ((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z / q / 2 + 0.5) * H, 1 / z]); } if (p.length < 3) continue;
      const [a, b, c] = p, ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-7) continue; const Q = ar > 0 || t.two ? F : B;
      for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)); y < H && y + 0.5 <= Math.max(a[1], b[1], c[1]); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)); x < W && x + 0.5 <= Math.max(a[0], b[0], c[0]); x++) {
        const w1 = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (y + 0.5 - a[1]) * (c[0] - a[0])) / ar, w2 = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (b[1] - a[1]) * (x + 0.5 - a[0])) / ar; if (w1 < -1e-4 || w2 < -1e-4 || w1 + w2 > 1.0001) continue; const z = 1 / (a[2] + (b[2] - a[2]) * w1 + (c[2] - a[2]) * w2), n = y * W + x; if (z < Q[n]) Q[n] = z; } }
    for (let n = 0; n < W * H; n++) if (B[n] < 1e9 || F[n] < 1e9) { rays++; if (B[n] < F[n] - 2) { const z = B[n], X = ((n % W) + 0.5) / W * 2 * q - q, Y = (Math.floor(n / W) + 0.5) / H * 2 * q - q, w = [0, 1, 2].map((i) => [ex, ey, ez][i] + z * (f[i] + r[i] * X + u[i] * Y)); if (w[1] < 0.35) continue; /* (below the pavement of a sloping street) */ through++; if (through % 40 === 1 && at.length < 14) at.push(`eye ${e}: ${w.map((v) => v.toFixed(1)).join(' ')}`); } } });
  // (the far step's awnings are one-sided: a few rays from right under them meet their backs)
  assert.ok(rays > 100000, `${rays} rays`); assert.ok(through < rays * (lod === 2 ? 3e-3 : 3e-4), `${through} of ${rays} see in: ${at.join(' | ')}`);
});
