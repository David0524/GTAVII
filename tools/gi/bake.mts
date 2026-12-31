/**
 * Bakes the light volume for the Madison Square block (docs/BAKED_GI.md; src/render/gi/format.ts says what is stored).
 *   npx tsx tools/gi/bake.mts [--block madison] [--quality draft|final] [--seed 1974] [--threads 4] [--out public/data/gi/<block>.bin]
 * The block's box comes from tools/gi/blocks.json (x0, x1, z0, z1 in world metres, multiples of 4); --region overrides it.
 * Same seed, same file, whatever the thread count.
 *
 * Method: 1. the scene from the game's builders (scene.mts). 2. Its surfaces cut into surfels; each traces cosine-weighted
 * rays once and remembers what they hit, plus shadow rays to every sun keyframe and street lamp. 3. Bounces: outgoing =
 * albedo × (direct + mean of the hit surfels' outgoing), iterated; all layers share the remembered rays. 4. Probes trace
 * a sphere of rays and gather sky and outgoing light as L1. 5. Probes inside walls copy their open neighbours, so the
 * hardware's filtering never mixes in black. 6. Quantize, delta-code, deflate.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Worker } from 'node:worker_threads';
import { buildScene, LEAF, ROOT, TWO_SIDED } from './scene.mts';
import { buildBvh } from './bvh';
import { CURB_HEIGHT, heightAt } from '../../src/shared/terrain';
import { makeTable, surfelLookup } from './surfels';
import { GI_DATE, GI_SUN_KEYS, sunVector } from '../../src/render/gi/sunKeys';
import { encodeBoth } from './encode.mts';
import { GI_MAGIC, groundAt, groundCode, probeCount, type GiGrid, type GiHeader } from '../../src/render/gi/format';

const argv = process.argv.slice(2), arg = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const final = arg('quality', 'final') === 'final', seed = Number(arg('seed', '1974')), threads = Number(arg('threads', String(os.cpus().length))), block = arg('block', 'madison'), out = path.resolve(ROOT, arg('out', `public/data/gi/${block}.bin`));
const BOX = (JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'blocks.json'), 'utf8')) as Record<string, { box: number[] }>)[block]?.box; if (!BOX && !argv.includes('--region')) throw new Error(`no block '${block}' in tools/gi/blocks.json`);
const REGION: [number, number, number, number] = (arg('region', '') ? arg('region', '').split(',').map(Number) : BOX) as [number, number, number, number], SP = 4;
// --cell 1: a story block. --cell 2: an ordinary one, about an eighth of the probes (the whole-map estimate)
if (REGION.some((v) => v % 4)) throw new Error('a block\'s edges must be multiples of 4 m: all blocks share one lattice (docs/GI_STREAMING.md)');
const cell = Number(arg('cell', '1')), [x0, x1, z0, z1] = REGION, cover = (a: number, b: number, s: number) => Math.ceil((b - a) / s - 1e-6);
const GRIDS: GiGrid[] = [
  { origin: [x0 + cell / 2, -3.5, z0 + cell / 2], cell: [cell, cell, cell], dims: [cover(x0, x1, cell), cover(-4, 9, cell), cover(z0, z1, cell)] }, // the street: 3 m under it (the subway wells) to 8.5 m
  { origin: [x0 + cell * 2, 6, z0 + cell * 2], cell: [cell * 4, cell * 4, cell * 4], dims: [cover(x0, x1, cell * 4), cover(4, 96, cell * 4), cover(z0, z1, cell * 4)] }, // the walls above, to 94 m
];
const surfelRays = final ? 128 : 48, probeRays = final ? 320 : 96, bounces = 5;
const t00 = performance.now(), log = (s: string) => console.log(`${((performance.now() - t00) / 1000).toFixed(1).padStart(6)} s  ${s}`);
const sF = (n: number) => new Float32Array(new SharedArrayBuffer(n * 4)), sU = (n: number) => new Uint8Array(new SharedArrayBuffer(n));

const { soup, log: sl, glows } = await buildScene(REGION, 150, seed); sl.forEach(log);
const nt = soup.index.length / 3, P = soup.position, I = soup.index, normal = sF(nt * 3), flags = sU(nt), area = new Float32Array(nt); flags.set(soup.flags);
for (let t = 0; t < nt; t++) {
  const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
  const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); area[t] = l / 2; if (l > 0) { normal[t * 3] = x / l; normal[t * 3 + 1] = y / l; normal[t * 3 + 2] = z / l; }
}
const bvh = buildBvh(P, I); log(`bvh: ${bvh.node.length / 2} nodes`);

// ---- surfels: random points on every triangle, area-weighted, merged per cell
let r0 = seed >>> 0; const rnd = () => { r0 = (r0 + 0x6d2b79f5) >>> 0; let t = Math.imul(r0 ^ (r0 >>> 15), 1 | r0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let top = -99; for (let x = REGION[0]; x <= REGION[1]; x += 8) for (let z = REGION[2]; z <= REGION[3]; z += 8) top = Math.max(top, heightAt(x, z)); // streets are up to 12 m above Madison's: fine surfels up to 14 m over the highest
const near = [REGION[0] - 6, REGION[1] + 6, REGION[2] - 6, REGION[3] + 6, 14 + top], table = makeTable(22, near), pts: number[] = [], cnt: number[] = [], alb: number[] = [], wgt: number[] = [], leafs: number[] = [];
let ns = 0;
for (let t = 0; t < nt; t++) {
  if (area[t] < 1e-7) continue;
  const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, fine = P[a] > near[0] && P[a] < near[1] && P[a + 2] > near[2] && P[a + 2] < near[3] && Math.min(P[a + 1], P[b + 1], P[c + 1]) < near[4];
  const n = Math.max(1, Math.ceil(area[t] * (fine ? 6 : 1))), fl = flags[t], w = area[t] / n;
  for (let k = 0; k < n; k++) {
    let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const q = 1 - u - v;
    const x = P[a] * q + P[b] * u + P[c] * v, y = P[a + 1] * q + P[b + 1] * u + P[c + 1] * v, z = P[a + 2] * q + P[b + 2] * u + P[c + 2] * v;
    for (const sg of fl & TWO_SIDED && !(fl & LEAF) ? [1, -1] : [1]) {
      const nx = normal[t * 3] * sg, ny = normal[t * 3 + 1] * sg, nz = normal[t * 3 + 2] * sg, s = surfelLookup(table, x, y, z, nx, ny, nz, !!(fl & LEAF), ns);
      if (s === ns) { ns++; cnt.push(0); wgt.push(0); alb.push(0, 0, 0); leafs.push(fl & LEAF ? 1 : 0); for (let e = 0; e < SP * 6; e++) pts.push(0); if (ns > table.mask * 0.7) throw new Error('surfel table full'); }
      wgt[s] += w; for (let e = 0; e < 3; e++) alb[s * 3 + e] += soup.albedo[t * 3 + e] * w;
      // up to 4 sample points, kept in proportion to area
      const slot = cnt[s] < SP ? cnt[s]++ : rnd() < (w / wgt[s]) * SP ? Math.floor(rnd() * SP) : -1; if (slot < 0) continue;
      const o = (s * SP + slot) * 6; pts[o] = x; pts[o + 1] = y; pts[o + 2] = z; pts[o + 3] = nx; pts[o + 4] = ny; pts[o + 5] = nz;
    }
  }
}
for (let s = 0; s < ns; s++) for (let e = 0; e < 3; e++) alb[s * 3 + e] /= wgt[s];
log(`${ns} surfels`);

// ---- lights
const suns = GI_SUN_KEYS.map((m) => sunVector(GI_DATE, m)), layerNames = ['skyB', ...GI_SUN_KEYS.map((_, k) => `sun${k}`), 'lamps', 'shops', 'shopsDirect'], L = layerNames.length;
const { placeStreetLights, lampsOf } = await import('../../src/world/StreetLights');
const J = (f: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8'));
const TINT = [[0.73, 0.87, 0.83], [1, 0.56, 0.2], [1, 0.72, 0.42]], inR = (x: number, z: number) => x > REGION[0] - 70 && x < REGION[1] + 70 && z > REGION[2] - 70 && z < REGION[3] + 70;
const lamps = [...lampsOf(placeStreetLights(J('streets.json'))), ...(J('parks.json').lamps as number[][]).map(([x, z]) => ({ x, y: heightAt(x, z) + CURB_HEIGHT + 3.85, z, ax: 0, az: 0, kind: 2 }))]
  .filter((l) => inR(l.x, l.z)).map((l) => [l.x, l.y, l.z, l.kind, l.ax, l.az, ...TINT[l.kind].map((v) => v * 520)]);
log(`${lamps.length} lamps, ${suns.length} sun keys`);

// ---- probes
const np = GRIDS.reduce((s, g) => s + probeCount(g), 0), pPos = sF(np * 3);
// columns stand on the ground: its height at each street column, a byte, goes into the file
const ground = new Uint8Array(GRIDS[0].dims[0] * GRIDS[0].dims[2]); { const g = GRIDS[0]; for (let k = 0; k < g.dims[2]; k++) for (let i = 0; i < g.dims[0]; i++) ground[k * g.dims[0] + i] = groundCode(heightAt(g.origin[0] + i * g.cell[0], g.origin[2] + k * g.cell[2])); }
{ let o = 0; for (const g of GRIDS) for (let k = 0; k < g.dims[2]; k++) for (let j = 0; j < g.dims[1]; j++) for (let i = 0; i < g.dims[0]; i++) { pPos[o++] = g.origin[0] + i * g.cell[0] + 0.0137; pPos[o++] = g.origin[1] + j * g.cell[1] + 0.0091 + groundAt(GRIDS[0], ground, g.origin[0] + i * g.cell[0], g.origin[2] + k * g.cell[2]); pPos[o++] = g.origin[2] + k * g.cell[2] + 0.0173; } }
const sPoints = sF(ns * SP * 6), sCount = sU(ns), sLeaf = sU(ns), hits = new Int32Array(new SharedArrayBuffer(ns * surfelRays * 4)); sPoints.set(pts); sCount.set(cnt); sLeaf.set(leafs); pts.length = 0;
const LOOKS = 1 << 21, ROUNDS = final ? 12 : 3; // rays from the street that choose the surfels' points
const shared = { bvh, flags, normal, table, sPoints, sCount, sLeaf, hits, surfelRays, sSky: sF(ns), sSun: sF(ns * suns.length), suns, sLamp: sF(ns * 3), lamps, sShop: sF(ns * 3), shops: glows.map((w) => [w.x, w.y, w.z, ...w.u, ...w.v, ...w.n, ...w.rgb]), sOut: sF(ns * L * 3), sPrev: sF(ns * L * 3), direct: sF(ns * L * 3), albedo: sF(ns * 3), layers: L, missOut: [] as number[], pPos, probeRays, pSky: sF(np * 4), pA: sF(np * L * 3), pB: sF(np * L * 3), pC: sF(np * (L + 1) * 2), pValid: sU(np),
  lookS: new Int32Array(new SharedArrayBuffer(LOOKS * 4)), lookT: new Int32Array(new SharedArrayBuffer(LOOKS * 4)), lookP: sF(LOOKS * 3), street: probeCount(GRIDS[0]) };
const lumOf = (a: ArrayLike<number>, i: number) => a[i * 3] * 0.2126 + a[i * 3 + 1] * 0.7152 + a[i * 3 + 2] * 0.0722;
const pool = Array.from({ length: threads }, () => new Worker(new URL('./worker.mts', import.meta.url), { workerData: shared }));
shared.albedo.set(alb);
const run = (kind: 'looks' | 'surfels' | 'bounce' | 'probes', n: number, missOut?: number[], from = 0) => new Promise<void>((res, rej) => {
  let next = 0, done = 0; const step = 2048, give = (w: Worker) => { if (next < n) { w.postMessage({ kind, a: from + next, b: from + Math.min(n, next + step), missOut }); next += step; } };
  for (const w of pool) { w.removeAllListeners(); w.on('error', rej); w.on('message', (k: number) => { done += k; if (done >= n) res(); else give(w); }); give(w); }
});
// ---- 2b. A cell of a wall also holds what lies behind the front: the shell under the kit, backs of cornices, floors. Averaged in, they made sunlit walls throw back a
// fifth too little (2026-12-25). So where rays from the street hit a cell, the places they hit are its points, and its colour is theirs; the rest keep their random ones.
{
  const seen = new Uint32Array(ns), sum = new Float64Array(ns * 3), at = new Float32Array(ns * SP * 6);
  for (let k = 0; k < ROUNDS; k++) {
    await run('looks', LOOKS, undefined, k * LOOKS);
    for (let q = 0; q < LOOKS; q++) {
      const s = shared.lookS[q]; if (s < 0) continue; const T = shared.lookT[q], t = T >> 1, sg = T & 1 ? -1 : 1; for (let e = 0; e < 3; e++) sum[s * 3 + e] += soup.albedo[t * 3 + e];
      const n = seen[s]++, i = n < SP ? n : Math.floor(rnd() * (n + 1)); if (i >= SP) continue; const o = (s * SP + i) * 6; for (let e = 0; e < 3; e++) { at[o + e] = shared.lookP[q * 3 + e]; at[o + 3 + e] = normal[t * 3 + e] * sg; }
    }
  }
  let own = 0; for (let s = 0; s < ns; s++) if (seen[s] >= SP) { own++; sPoints.set(at.subarray(s * SP * 6, (s + 1) * SP * 6), s * SP * 6); sCount[s] = SP; for (let e = 0; e < 3; e++) shared.albedo[s * 3 + e] = alb[s * 3 + e] = sum[s * 3 + e] / seen[s]; }
  log(`${((LOOKS * ROUNDS) / 1e6).toFixed(0)} M rays from the street: ${own} surfels seen`);
}
await run('surfels', ns); log(`surfel rays: ${((ns * surfelRays) / 1e6).toFixed(1)} M`);
if (argv.includes('--check')) { // do the surfels hold the sun that really falls on them? Seen from random street probes, by what the ray hits
  const { Tracer } = await import('./bvh'), tr = new Tracer(bvh), N = 300000, bins: Record<string, [number, number, number, number]> = {}; let lostN = 0, backN = 0;
  const d = suns[2];
  for (let q = 0; q < N; q++) {
    const p = Math.floor(rnd() * probeCount(GRIDS[0])) * 3, u = rnd() * 2 - 1, ph = rnd() * 6.283185, r = Math.sqrt(1 - u * u), D = [r * Math.cos(ph), u, r * Math.sin(ph)], f = tr.closest(pPos[p], pPos[p + 1], pPos[p + 2], D[0], D[1], D[2], 1e9); if (f < 0) continue;
    const two = !!(flags[f] & TWO_SIDED), sg = tr.back ? -1 : 1; if (tr.back && !two) { backN++; continue; }
    const n = [0, 1, 2].map((e) => normal[f * 3 + e] * sg), h = [0, 1, 2].map((e) => pPos[p + e] + D[e] * tr.t), t = tr.t, s = surfelLookup(table, h[0], h[1], h[2], n[0], n[1], n[2], !!(flags[f] & LEAF)); if (s < 0) { lostN++; continue; }
    const c = n[0] * d[0] + n[1] * d[1] + n[2] * d[2], w = c > 0 && tr.closest(h[0] + n[0] * 0.02, h[1] + n[1] * 0.02, h[2] + n[2] * 0.02, d[0], d[1], d[2], 1e9, true) < 0 ? c : 0, ex = lumOf(soup.albedo, f) * w, su = lumOf(shared.albedo, s) * shared.sSun[s * suns.length + 2];
    for (const k of ['all', n[1] > 0.7 ? 'ground, ledges' : n[1] < -0.7 ? 'soffits' : 'walls', t < 8 ? 'near' : t < 40 ? 'middle' : 'far']) { const b = (bins[k] ??= [0, 0, 0, 0]); b[0] += ex; b[1] += su; b[2] += w; b[3] += shared.sSun[s * suns.length + 2]; }
  }
  for (const [k, b] of Object.entries(bins)) console.log(`  ${k.padEnd(15)} surfels' sunlight thrown back against the exact: ${((b[1] / b[0] - 1) * 100).toFixed(1)}%, without colour ${((b[3] / b[2] - 1) * 100).toFixed(1)}%`); console.log(`  no surfel ${lostN}, backs ${backN} of ${N}`); process.exit(0);
}

// ---- bounces. direct[layer] in irradiance; out = albedo × (direct + gathered)
const O = shared.sOut, Z = L * 3, direct = shared.direct, K = suns.length;
for (let s = 0; s < ns; s++) { const o = s * Z; direct.fill(shared.sSky[s], o, o + 3); for (let k = 0; k < K; k++) direct.fill(shared.sSun[s * K + k], o + 3 + k * 3, o + 6 + k * 3); for (let e = 0; e < 3; e++) { direct[o + (K + 1) * 3 + e] = shared.sLamp[s * 3 + e]; direct[o + (K + 2) * 3 + e] = shared.sShop[s * 3 + e]; } }
const missOut = [0.1, 0.1, 0.1, ...suns.flatMap((d) => Array(3).fill(0.1 * d[1] * 0.6)), ...Array((L - 1 - suns.length) * 3).fill(0)]; // off the edge of the map: plain grey ground, no lamps or windows
for (let s = 0; s < ns; s++) for (let i = 0; i < Z; i++) O[s * Z + i] = alb[s * 3 + (i % 3)] * direct[s * Z + i];
let lost = 0; for (const h of hits) if (h === -4) lost++;
for (let b = 1; b < bounces; b++) { shared.sPrev.set(O); await run('bounce', ns, missOut); }
log(`${bounces} bounces (${((100 * lost) / (ns * surfelRays)).toFixed(3)}% of rays found no surfel)`);
await run('probes', np, missOut);
await Promise.all(pool.map((w) => w.terminate()));
const { pSky, pA, pB, pC, pValid } = shared, M = (L + 1) * 2; let ok = 0; for (let p = 0; p < np; p++) ok += pValid[p];
log(`probe rays: ~${((ok * probeRays) / 1e6).toFixed(0)} M, ${ok} open probes of ${np}`);

// ---- probes in walls take the mean of their open neighbours, two cells deep
let base = 0; const seen = new Uint8Array(np); // probes some lookup can reach
for (const g of GRIDS) {
  const [nx, ny, nz] = g.dims, n = probeCount(g), deep = 2; let have = pValid.slice(base, base + n);
  for (let pass = 0; pass < deep; pass++) {
    const now = have.slice();
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = (k * ny + j) * nx + i; if (have[p]) continue; let w = 0; const q = base + p;
      for (let dk = -1; dk <= 1; dk++) for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj, c = k + dk; if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) continue; const m = (c * ny + b) * nx + a; if (!have[m]) continue;
        const f = 1 / (di * di + dj * dj * 2 + dk * dk), s = base + m; w += f; for (let e = 0; e < 4; e++) pSky[q * 4 + e] += pSky[s * 4 + e] * f; for (let e = 0; e < Z; e++) { pA[q * Z + e] += pA[s * Z + e] * f; pB[q * Z + e] += pB[s * Z + e] * f; } for (let e = 0; e < M; e++) pC[q * M + e] += pC[s * M + e] * f;
      }
      if (w) { now[p] = 1; for (let e = 0; e < 4; e++) pSky[q * 4 + e] /= w; for (let e = 0; e < Z; e++) { pA[q * Z + e] /= w; pB[q * Z + e] /= w; } for (let e = 0; e < M; e++) pC[q * M + e] /= w; }
    }
    have = now;
  }
  seen.set(have, base);
  base += n;
}

// ---- raw result (not in git), then the shipped file
const layers = layerNames.map((name, l) => { const v = new Float32Array(np); for (let p = 0; p < np; p++) v[p] = Math.max(pA[p * Z + l * 3], pA[p * Z + l * 3 + 1], pA[p * Z + l * 3 + 2]); v.sort(); return { name, peak: +Math.max(1e-6, v[Math.floor(np * 0.9999)]).toPrecision(5) }; });
{ const bad = layers.filter((l) => !Number.isFinite(l.peak)); if (bad.length || missOut.length !== Z) throw new Error(`layers without a number: ${bad.map((l) => l.name)}`); }
const header: GiHeader = { magic: GI_MAGIC, block, seed, grids: GRIDS, date: GI_DATE, sunKeys: GI_SUN_KEYS, layers };
const raw = path.resolve(ROOT, arg('raw', `tools/gi/out/${block}`)); fs.mkdirSync(path.dirname(raw), { recursive: true });
fs.writeFileSync(`${raw}.json`, JSON.stringify(header)); for (const [n, d] of [['sky', pSky], ['a', pA], ['b', pB], ['c', pC], ['valid', seen], ['ground', ground]] as [string, Float32Array | Uint8Array][]) fs.writeFileSync(`${raw}.${n}`, new Uint8Array(d.buffer, d.byteOffset, d.byteLength));
log('raw written'); encodeBoth(header, { sky: pSky, a: pA, b: pB, c: pC, seen, ground }, out, log);
// spot checks a person can judge: E up / down / toward the street
const at = (x: number, y: number, z: number) => { const g = GRIDS[0], i = Math.round((x - g.origin[0]) / g.cell[0]), j = Math.round((y - g.origin[1]) / g.cell[1]), k = Math.round((z - g.origin[2]) / g.cell[2]), p = (k * g.dims[1] + j) * g.dims[0] + i; const f = (a: number, b: number) => Math.max(0, a + b).toFixed(2); return `sky up ${f(pSky[p * 4], pSky[p * 4 + 2])} down ${f(pSky[p * 4], -pSky[p * 4 + 2])} | 15:00 bounce up ${f(pA[p * Z + 13], pB[p * Z + 13])} down ${f(pA[p * Z + 13], -pB[p * Z + 13])} | valid ${pValid[p]}`; };
for (const [n, x, y, z] of [['mid 5th & 23rd', -10, 1, -40], ['prow plaza', -8, 1, -20], ['23rd St well, 2 m down', 40.4, -2, -43.6], ['park', 60, 1, -110], ['wu186 23rd St wall', -45, 1, -17.5]] as [string, number, number, number][]) console.log(n.padEnd(26), at(x, y, z));
