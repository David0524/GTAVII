/** Bake worker: traces whatever range of surfels or probes it is handed, over shared memory (bake.mts explains the method). */
import { parentPort, workerData } from 'node:worker_threads';
import { Tracer, type Bvh } from './bvh';
import { LEAF, TWO_SIDED } from './scene.mts';
import { surfelLookup, type SurfelTable } from './surfels';
import { INCANDESCENT_GAIN, INCANDESCENT_RANGE, LAMP_RANGE } from '../../src/world/lampField'; // (the game's own reach: a bake with another one gives back light the lamps don't throw)

export interface Shared {
  bvh: Bvh; flags: Uint8Array; normal: Float32Array; table: SurfelTable;
  /** surfels: up to SP sample points each, [pos xyz, normal xyz] */
  sPoints: Float32Array; sCount: Uint8Array; sLeaf: Uint8Array; hits: Int32Array; surfelRays: number;
  /** direct light per surfel: sky fraction, then one irradiance per sun key (unit sun) */
  sSky: Float32Array; sSun: Float32Array; suns: number[][]; sLamp: Float32Array; lamps: number[][];
  /** lit shop windows, marquees, signs: glowing rectangles [centre, half width as a vector, half height as a vector, the way they shine (3 each), rgb: unit radiance x colour]. Their bounced light is the last layer but one ('shops'), and unlike the lamps their DIRECT light at the probes is kept too, as the last ('shopsDirect') */
  sShop: Float32Array; shops: number[][];
  /** outgoing light per surfel, layer × rgb (albedo × irradiance), filled by the main thread between passes */
  sOut: Float32Array; sPrev: Float32Array; direct: Float32Array; albedo: Float32Array; layers: number; missOut: number[];
  /** probes */
  pPos: Float32Array; probeRays: number; pSky: Float32Array; pA: Float32Array; pB: Float32Array; pC: Float32Array; pValid: Uint8Array;
  /** what rays from the street hit (bake.mts, step 2b): surfel or below 0, triangle × 2 + 1 if from behind, place; `street`: probes of the first grid */
  lookS: Int32Array; lookT: Int32Array; lookP: Float32Array; street: number;
}
export const SP = 4;
const S = workerData as Shared, tr = new Tracer(S.bvh), N = S.normal;
let seed = 1; const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R2 = [0.7548776662466927, 0.5698402909980532]; // low-discrepancy sequence, shifted per point

/** the lit shop windows seen from a point, n samples each: add(solid angle of the sample, direction to it, window) */
const REACH = 15;
/** how far a glowing rectangle is followed: until it gives what a 4 m² shop window gives at REACH, so a 70 m² sign over Times Square reaches the road; 90 m at most */
const reaches = S.shops.map((w) => { const A = 4 * Math.hypot(w[4] * w[8] - w[5] * w[7], w[5] * w[6] - w[3] * w[8], w[3] * w[7] - w[4] * w[6]), Y = w[12] * 0.2126 + w[13] * 0.7152 + w[14] * 0.0722; return Math.min(90, REACH * Math.max(1, Math.sqrt((A * Y) / 3))); });
function shopLight(x: number, y: number, z: number, few: number, add: (e: number, dx: number, dy: number, dz: number, w: number[]) => void) {
  for (let i = 0; i < S.shops.length; i++) { const w = S.shops[i], R2MAX = reaches[i] * reaches[i]; // [centre, half width u, half height v, normal: 3 each, rgb]
    const rx = x - w[0], ry = y - w[1], rz = z - w[2], out = rx * w[9] + ry * w[10] + rz * w[11], r2 = rx * rx + ry * ry + rz * rz; if (out <= 0.05 || r2 > R2MAX) continue;
    const area = 4 * Math.hypot(w[4] * w[8] - w[5] * w[7], w[5] * w[6] - w[3] * w[8], w[3] * w[7] - w[4] * w[6]), n = r2 < 6 * area ? few * 8 : few /* close to the glass a dozen points missed or overshot: cells there held twice what a window can give (Seventh Avenue, 2026-12-31) */, dA = area / n, u0 = rnd(), v0 = rnd(), fade = (1 - r2 / R2MAX) ** 2; // to nothing at REACH: no edge
    for (let k = 0; k < n; k++) {
      const s = ((u0 + k * R2[0]) % 1) * 2 - 1, t = ((v0 + k * R2[1]) % 1) * 2 - 1; // (8 cm off the rectangle, clear of its own glass or bulbs)
      const lx = w[0] + w[3] * s + w[6] * t + w[9] * 0.08 - x, ly = w[1] + w[4] * s + w[7] * t + w[10] * 0.08 - y, lz = w[2] + w[5] * s + w[8] * t + w[11] * 0.08 - z, d2 = Math.max(0.04, lx * lx + ly * ly + lz * lz), d = Math.sqrt(d2), dx = lx / d, dy = ly / d, dz = lz / d, cw = -(dx * w[9] + dy * w[10] + dz * w[11]); if (cw <= 0) continue;
      if (tr.closest(x, y, z, dx, dy, dz, d - 0.02, true) >= 0) continue;
      add((cw * dA * fade) / d2, dx, dy, dz, w);
    }
  }
}
/** the surfel a ray sees: ≥ 0, -1 sky, -2 the back of a one-sided wall (inside a building), -3 below the horizon */
let last = -1; // the triangle it hit
function see(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): number {
  const f = tr.closest(ox, oy, oz, dx, dy, dz); last = f;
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
        const lx = l[0] - x, ly = l[1] - y, lz = l[2] - z, park = l[3] === 2, range = park ? INCANDESCENT_RANGE : LAMP_RANGE, d2 = Math.max(0.3, lx * lx + ly * ly + lz * lz); if (d2 > range * range) continue;
        const d = Math.sqrt(d2), ux = lx / d, uy = ly / d, uz = lz / d, ndl = leaf ? 0.5 : nx * ux + ny * uy + nz * uz; if (ndl <= 0) continue;
        const ct = Math.max(uy, 0), e = Math.min(1, Math.max(0, (uy + 0.08) / 0.38)), D = park ? (0.5 + 0.5 * ct * ct) * INCANDESCENT_GAIN : (0.05 + 0.95 * ct * ct) * e * e * (3 - 2 * e);
        const hl = Math.hypot(lx, lz) || 1, A = 1 + ((-lx / hl) * l[4] + (-lz / hl) * l[5]) * 0.6 * (1 - ct), r4 = (d / range) ** 4, W = (1 - r4) ** 2;
        if (tr.closest(x + nx * 0.02, y + ny * 0.02, z + nz * 0.02, ux, uy, uz, d - 0.45, true) >= 0) continue; // stop short of the fixture
        const E = (D * A * ndl * W) / d2 / c; for (let q2 = 0; q2 < 3; q2++) S.sLamp[s * 3 + q2] += E * l[6 + q2];
      }
      if (S.shops.length) shopLight(x + nx * 0.02, y + ny * 0.02, z + nz * 0.02, 4, (e, dx, dy, dz, w) => { const f = (leaf ? 0.5 : nx * dx + ny * dy + nz * dz) * e / c; if (f > 0) for (let q2 = 0; q2 < 3; q2++) S.sShop[s * 3 + q2] += f * w[12 + q2]; });
    }
  }
}
/** one bounce: outgoing = albedo × (direct + the mean of what the remembered rays hit, as it stood after the last pass) */
/** rays from random probes: what do they hit? `a`, `b` count on over the rounds, the arrays hold one round */
function looks(a: number, b: number) {
  const n = S.lookS.length, np = S.pPos.length / 3;
  for (let q = a; q < b; q++) {
    seed = Math.imul(q + 1, 2654435761) >>> 0; const w = q % n, p = (rnd() < 0.7 ? Math.floor(rnd() * S.street) : S.street + Math.floor(rnd() * (np - S.street))) * 3, dy = rnd() * 2 - 1, ph = rnd() * 6.283185307, r = Math.sqrt(1 - dy * dy), dx = r * Math.cos(ph), dz = r * Math.sin(ph);
    const x = S.pPos[p], y = S.pPos[p + 1], z = S.pPos[p + 2], s = see(x, y, z, dx, dy, dz); S.lookS[w] = s; if (s < 0) continue;
    S.lookT[w] = last * 2 + (tr.back ? 1 : 0); S.lookP[w * 3] = x + dx * tr.t; S.lookP[w * 3 + 1] = y + dy * tr.t; S.lookP[w * 3 + 2] = z + dz * tr.t;
  }
}
function bounce(a: number, b: number) {
  const n = S.surfelRays, Z = S.layers * 3, acc = new Float64Array(Z), P = S.sPrev, O = S.sOut, D = S.direct, M = S.missOut, H = S.hits;
  for (let s = a; s < b; s++) {
    acc.fill(0);
    for (let r = s * n, e = r + n; r < e; r++) { const h = H[r]; if (h >= 0) { const o = h * Z; for (let i = 0; i < Z; i++) acc[i] += P[o + i]; } else if (h === -3) for (let i = 0; i < Z; i++) acc[i] += M[i]; }
    for (let i = 0; i < Z; i++) O[s * Z + i] = S.albedo[s * 3 + (i % 3)] * (D[s * Z + i] + acc[i] / n);
  }
}
function probes(a: number, b: number) {
  const n = S.probeRays, L = S.layers * 3, A = new Float64Array(L), B = new Float64Array(S.layers * 3), C = new Float64Array(S.layers), D2 = new Float64Array(S.layers), O = S.sOut;
  for (let p = a; p < b; p++) {
    seed = (p * 2654435761 + 77) >>> 0; const x = S.pPos[p * 3], y = S.pPos[p * 3 + 1], z = S.pPos[p * 3 + 2], u0 = rnd(), v0 = rnd();
    let back = 0, sa = 0, sx = 0, sy = 0, sz = 0, sc = 0, sd = 0, m = 0; A.fill(0); B.fill(0); C.fill(0); D2.fill(0);
    for (; m < n; m++) {
      if (m === 48 && back > 14) break; // inside a building or under the ground
      const dy = 1 - 2 * ((u0 + m * R2[0]) % 1), q = Math.sqrt(1 - dy * dy), phi = ((v0 + m * R2[1]) % 1) * 6.283185307, dx = q * Math.cos(phi), dz = q * Math.sin(phi);
      const h = see(x, y, z, dx, dy, dz);
      if (h === -2) { back++; continue; } if (h === -4) continue;
      // the fit to the six axes (format.ts): a = the mean of their irradiances, c = up and down against the sides, d = along x against along z
      const ay = Math.abs(dy), as = Math.abs(dx) + Math.abs(dz), wa = (ay + as) * (2 / 3), wc = 2 * ay - as, wd = Math.abs(dx) - Math.abs(dz);
      if (h === -1) { sa += wa; sc += wc; sd += wd; sx += dx; sy += dy; sz += dz; continue; }
      const o = h * L;
      for (let l = 0; l < S.layers; l++) { const i = l * 3, r = h < 0 ? S.missOut[i] : O[o + i], g = h < 0 ? S.missOut[i + 1] : O[o + i + 1], bl = h < 0 ? S.missOut[i + 2] : O[o + i + 2]; A[i] += r * wa; A[i + 1] += g * wa; A[i + 2] += bl * wa; const Y = r * 0.2126 + g * 0.7152 + bl * 0.0722; C[l] += Y * wc; D2[l] += Y * wd; B[i] += Y * dx; B[i + 1] += Y * dy; B[i + 2] += Y * dz; }
    }
    if (m < n || back > n * 0.25) continue;
    S.pValid[p] = 1; // sky radiance 1/π, surfels radiate out/π: a = mean(·(|x|+|y|+|z|) 2/3), b = 2 × mean(·ω), c = mean(·(2|y| - |x| - |z|)), d = mean(·(|x| - |z|))
    S.pSky[p * 4] = sa / n; S.pSky[p * 4 + 1] = (2 * sx) / n; S.pSky[p * 4 + 2] = (2 * sy) / n; S.pSky[p * 4 + 3] = (2 * sz) / n; const W = p * (S.layers + 1) * 2; S.pC[W] = sc / n; S.pC[W + 1] = sd / n; for (let l = 0; l < S.layers; l++) { S.pC[W + 2 + l * 2] = C[l] / n; S.pC[W + 3 + l * 2] = D2[l] / n; }
    for (let i = 0; i < L; i++) { S.pA[p * L + i] = A[i] / n; S.pB[p * L + i] = (2 * B[i]) / n; }
    // the windows' direct light: radiance over solid angle e, by the same fit
    if (S.shops.length) shopLight(x, y, z, 12, (e, dx, dy, dz, w) => { const o = p * L + L - 3, ay = Math.abs(dy), as = Math.abs(dx) + Math.abs(dz); for (let i = 0; i < 3; i++) S.pA[o + i] += (e * w[12 + i] * (ay + as)) / 6; const Y = (e * (w[12] * 0.2126 + w[13] * 0.7152 + w[14] * 0.0722)) / 2; S.pB[o] += Y * dx; S.pB[o + 1] += Y * dy; S.pB[o + 2] += Y * dz; S.pC[W + S.layers * 2] += (Y / 2) * (2 * ay - as); S.pC[W + S.layers * 2 + 1] += (Y / 2) * (Math.abs(dx) - Math.abs(dz)); });
  }
}
parentPort!.on('message', (m: { kind: 'looks' | 'surfels' | 'bounce' | 'probes'; a: number; b: number; layers?: number; missOut?: number[] }) => {
  if (m.missOut) S.missOut = m.missOut;
  ({ looks, surfels, bounce, probes })[m.kind](m.a, m.b); parentPort!.postMessage(m.b - m.a);
});
