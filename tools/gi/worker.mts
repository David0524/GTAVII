/** Bake worker: traces whatever range of surfels or probes it is handed, over shared memory (bake.mts explains the method). */
import { parentPort, workerData } from 'node:worker_threads';
import { Tracer, type Bvh } from './bvh';
import { LEAF, TWO_SIDED } from './scene.mts';
import { surfelLookup, type SurfelTable } from './surfels';

export interface Shared {
  bvh: Bvh; flags: Uint8Array; normal: Float32Array; table: SurfelTable;
  /** surfels: up to SP sample points each, [pos xyz, normal xyz] */
  sPoints: Float32Array; sCount: Uint8Array; sLeaf: Uint8Array; hits: Int32Array; surfelRays: number;
  /** direct light per surfel: sky fraction, then one irradiance per sun key (unit sun) */
  sSky: Float32Array; sSun: Float32Array; suns: number[][]; sLamp: Float32Array; lamps: number[][];
  /** outgoing light per surfel, layer × rgb (albedo × irradiance), filled by the main thread between passes */
  sOut: Float32Array; sPrev: Float32Array; direct: Float32Array; albedo: Float32Array; layers: number; missOut: number[];
  /** probes */
  pPos: Float32Array; probeRays: number; pSky: Float32Array; pA: Float32Array; pB: Float32Array; pValid: Uint8Array;
}
export const SP = 4;
const S = workerData as Shared, tr = new Tracer(S.bvh), N = S.normal;
let seed = 1; const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R2 = [0.7548776662466927, 0.5698402909980532]; // low-discrepancy sequence, shifted per point

/** the surfel a ray sees: ≥ 0, -1 sky, -2 the back of a one-sided wall (inside a building), -3 below the horizon */
function see(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): number {
  const f = tr.closest(ox, oy, oz, dx, dy, dz);
  if (f < 0) return dy >= 0 ? -1 : -3;
  const fl = S.flags[f]; let nx = N[f * 3], ny = N[f * 3 + 1], nz = N[f * 3 + 2];
  if (tr.back) { if (!(fl & TWO_SIDED)) return -2; nx = -nx; ny = -ny; nz = -nz; }
  const t = tr.t; return surfelLookup(S.table, ox + dx * t, oy + dy * t, oz + dz * t, nx, ny, nz, !!(fl & LEAF));
}
function surfels(a: number, b: number) {
  const n = S.surfelRays, K = S.suns.length;
  for (let s = a; s < b; s++) {
    seed = (s * 2654435761) >>> 0; const c = S.sCount[s], leaf = S.sLeaf[s]; let sky = 0; const u0 = rnd(), v0 = rnd();
    for (let r = 0; r < n; r++) {
      const o = (s * SP + (r % c)) * 6, P = S.sPoints; let nx = P[o + 3], ny = P[o + 4], nz = P[o + 5];
      const u = (u0 + r * R2[0]) % 1, phi = ((v0 + r * R2[1]) % 1) * 6.283185307; let dx, dy, dz;
      if (leaf) { const y = 1 - 2 * u, q = Math.sqrt(1 - y * y); dx = q * Math.cos(phi); dy = y; dz = q * Math.sin(phi); nx = dx; ny = dy; nz = dz; }
      else { // cosine-weighted about the normal
        const q = Math.sqrt(u), y = Math.sqrt(1 - u), sg = nz >= 0 ? 1 : -1, k = -1 / (sg + nz), m = nx * ny * k, x = q * Math.cos(phi), z = q * Math.sin(phi);
        dx = x * (1 + sg * nx * nx * k) + z * m + y * nx; dy = x * sg * m + z * (sg + ny * ny * k) + y * ny; dz = -x * sg * nx - z * ny + y * nz;
      }
      const h = see(P[o] + nx * 0.02, P[o + 1] + ny * 0.02, P[o + 2] + nz * 0.02, dx, dy, dz);
      S.hits[s * n + r] = h; if (h === -1) sky++;
    }
    S.sSky[s] = sky / n;
    for (let q = 0; q < c; q++) {
      const o = (s * SP + q) * 6, P = S.sPoints, x = P[o], y = P[o + 1], z = P[o + 2], nx = P[o + 3], ny = P[o + 4], nz = P[o + 5];
      for (let k = 0; k < K; k++) {
        const d = S.suns[k], c0 = leaf ? 0.5 : nx * d[0] + ny * d[1] + nz * d[2]; if (c0 <= 0) continue;
        if (tr.closest(x + nx * 0.02, y + ny * 0.02, z + nz * 0.02, d[0], d[1], d[2], 1e9, true) < 0) S.sSun[s * K + k] += c0 / c;
      }
      for (const l of S.lamps) { // lampLight.ts's distribution: [x, y, z, kind, ax, az, r, g, b (tint × intensity)]
        const lx = l[0] - x, ly = l[1] - y, lz = l[2] - z, park = l[3] === 2, range = park ? 10 : 20, d2 = Math.max(0.3, lx * lx + ly * ly + lz * lz); if (d2 > range * range) continue;
        const d = Math.sqrt(d2), ux = lx / d, uy = ly / d, uz = lz / d, ndl = leaf ? 0.5 : nx * ux + ny * uy + nz * uz; if (ndl <= 0) continue;
        const ct = Math.max(uy, 0), e = Math.min(1, Math.max(0, (uy + 0.08) / 0.38)), D = park ? (0.5 + 0.5 * ct * ct) * 0.1 : (0.05 + 0.95 * ct * ct) * e * e * (3 - 2 * e);
        const hl = Math.hypot(lx, lz) || 1, A = 1 + ((-lx / hl) * l[4] + (-lz / hl) * l[5]) * 0.6 * (1 - ct), r4 = (d / range) ** 4, W = (1 - r4) ** 2;
        if (tr.closest(x + nx * 0.02, y + ny * 0.02, z + nz * 0.02, ux, uy, uz, d - 0.45, true) >= 0) continue; // stop short of the fixture
        const E = (D * A * ndl * W) / d2 / c; for (let q2 = 0; q2 < 3; q2++) S.sLamp[s * 3 + q2] += E * l[6 + q2];
      }
    }
  }
}
/** one bounce: outgoing = albedo × (direct + the mean of what the remembered rays hit, as it stood after the last pass) */
function bounce(a: number, b: number) {
  const n = S.surfelRays, Z = S.layers * 3, acc = new Float64Array(Z), P = S.sPrev, O = S.sOut, D = S.direct, M = S.missOut, H = S.hits;
  for (let s = a; s < b; s++) {
    acc.fill(0);
    for (let r = s * n, e = r + n; r < e; r++) { const h = H[r]; if (h >= 0) { const o = h * Z; for (let i = 0; i < Z; i++) acc[i] += P[o + i]; } else if (h === -3) for (let i = 0; i < Z; i++) acc[i] += M[i]; }
    for (let i = 0; i < Z; i++) O[s * Z + i] = S.albedo[s * 3 + (i % 3)] * (D[s * Z + i] + acc[i] / n);
  }
}
function probes(a: number, b: number) {
  const n = S.probeRays, L = S.layers * 3, A = new Float64Array(L), B = new Float64Array(S.layers * 3), O = S.sOut;
  for (let p = a; p < b; p++) {
    seed = (p * 2654435761 + 77) >>> 0; const x = S.pPos[p * 3], y = S.pPos[p * 3 + 1], z = S.pPos[p * 3 + 2], u0 = rnd(), v0 = rnd();
    let back = 0, sa = 0, sx = 0, sy = 0, sz = 0, m = 0; A.fill(0); B.fill(0);
    for (; m < n; m++) {
      if (m === 48 && back > 14) break; // inside a building or under the ground
      const dy = 1 - 2 * ((u0 + m * R2[0]) % 1), q = Math.sqrt(1 - dy * dy), phi = ((v0 + m * R2[1]) % 1) * 6.283185307, dx = q * Math.cos(phi), dz = q * Math.sin(phi);
      const h = see(x, y, z, dx, dy, dz);
      if (h === -2) { back++; continue; } if (h === -4) continue;
      if (h === -1) { sa++; sx += dx; sy += dy; sz += dz; continue; }
      const o = h * L;
      for (let l = 0; l < S.layers; l++) { const i = l * 3, r = h < 0 ? S.missOut[i] : O[o + i], g = h < 0 ? S.missOut[i + 1] : O[o + i + 1], bl = h < 0 ? S.missOut[i + 2] : O[o + i + 2]; A[i] += r; A[i + 1] += g; A[i + 2] += bl; const Y = r * 0.2126 + g * 0.7152 + bl * 0.0722; B[i] += Y * dx; B[i + 1] += Y * dy; B[i + 2] += Y * dz; }
    }
    if (m < n || back > n * 0.25) continue;
    S.pValid[p] = 1; // sky radiance 1/π, surfels radiate out/π: a = mean, b = 2 × mean(·ω)
    S.pSky[p * 4] = sa / n; S.pSky[p * 4 + 1] = (2 * sx) / n; S.pSky[p * 4 + 2] = (2 * sy) / n; S.pSky[p * 4 + 3] = (2 * sz) / n;
    for (let i = 0; i < L; i++) { S.pA[p * L + i] = A[i] / n; S.pB[p * L + i] = (2 * B[i]) / n; }
  }
}
parentPort!.on('message', (m: { kind: 'surfels' | 'bounce' | 'probes'; a: number; b: number; layers?: number; missOut?: number[] }) => {
  if (m.missOut) S.missOut = m.missOut;
  ({ surfels, bounce, probes })[m.kind](m.a, m.b); parentPort!.postMessage(m.b - m.a);
});
