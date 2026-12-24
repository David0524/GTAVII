import * as THREE from 'three/webgpu';
import { hairMaterial } from '../render/materials';
import { strandTangentsSteps } from '../render/meshes';
import { KIND } from './MeshBuilder';
import { SLICE_MS, runToEnd } from '../slice';
import type { Appearance } from '../body/appearance';

/**
 * Layered strand cards over an authored hair shell (oversight's hair rebuild: Albertine's grey shell read as a helmet,
 * Mei-lin's MakeHuman bob as a plastic shell with smeared strands). The shell keeps the cut's authored silhouette and
 * stays under as the inner layer (coverage: no scalp between cards); on it, ribbons traced along the shell's own strand
 * flow in three layers, each a strip of the strand texture (alpha-to-coverage, hairMaterial's card path, sub 4) with
 * a tapering, fading tip, the outer layer lifted toward its tip so the silhouette breaks into strands and the ends run
 * a little past the shell's edge (soft ends instead of a cut line). ?shellcards turns it on (comparison), ?shellcards0
 * keeps the shell alone.
 */
export interface ShellCardOpts {
  /** strips per m² of shell (before the per-layer share) */
  density?: number;
  /** ribbon width at the root (m) */
  width?: number;
  /** strip length range (m) */
  len?: [number, number];
  /** max outward lift of the outer layer at its tips (m) */
  lift?: number;
  seed?: number;
  /** a hat sits on the hair (the pillbox: hair.ts keeps the hair under it): cards on the crown lie flat, or they poke through */
  hat?: boolean;
}

type V3 = [number, number, number];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lin = (h: string): V3 => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as V3;

export function shellCardsMesh(shell: THREE.BufferGeometry, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, o: ShellCardOpts = {}) { return runToEnd(shellCardsSteps(shell, app, skeleton, bindMatrix, o)); }

/** shellCardsMesh sliced for the staged build (slice.ts). `shell`: the fitted hair shell (positions lifted and conformed, normals, uv, skin). */
export function* shellCardsSteps(shell: THREE.BufferGeometry, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, o: ShellCardOpts = {}): Generator<void, THREE.SkinnedMesh | null> {
  let t0 = performance.now();
  const P = shell.attributes.position.array as Float32Array, NR = shell.attributes.normal.array as Float32Array, UV = shell.attributes.uv.array as Float32Array;
  const SJ = shell.attributes.skinIndex.array as ArrayLike<number>, SW = shell.attributes.skinWeight.array as ArrayLike<number>;
  const I = shell.index!.array, n = P.length / 3;
  // the shell's open edge (mhHairMesh's tip: 0 on the boundary): strips stop there rather than walk on down the head
  const EDGE = shell.attributes.tip?.array as Float32Array | undefined;
  // strand direction: the uv axis that runs down the sides (MakeHuman hair textures are not all oriented alike)
  const Tv = yield* strandTangentsSteps(P, UV, I, n);
  const UVs = new Float32Array(UV.length); for (let i = 0; i < UV.length; i += 2) { UVs[i] = UV[i + 1]; UVs[i + 1] = UV[i]; }
  const Tu = yield* strandTangentsSteps(P, UVs, I, n);
  let cx = 0, cy = 0, cz = 0, ymax = -Infinity; for (let v = 0; v < n; v++) { cx += P[v * 3]; cy += P[v * 3 + 1]; cz += P[v * 3 + 2]; ymax = Math.max(ymax, P[v * 3 + 1]); }
  cx /= n; cy /= n; cz /= n;
  let sv = 0, su = 0; for (let v = 0; v < n; v++) if (P[v * 3 + 1] < cy) { sv += Math.abs(Tv[v * 4 + 1]); su += Math.abs(Tu[v * 4 + 1]); }
  const T = sv >= su ? Tv : Tu;
  // root → tip: away from the crown (the top of the shell, a little back)
  const crown: V3 = [cx, ymax, cz - 0.01];
  const dir = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    let d: V3 = [T[v * 4], T[v * 4 + 1], T[v * 4 + 2]];
    const away: V3 = [P[v * 3] - crown[0], P[v * 3 + 1] - crown[1], P[v * 3 + 2] - crown[2]];
    if (dot(d, away) < 0) d = [-d[0], -d[1], -d[2]];
    dir[v * 3] = d[0]; dir[v * 3 + 1] = d[1]; dir[v * 3 + 2] = d[2];
  }
  yield;
  t0 = performance.now();
  // vertex grid (1.5 cm) for nearest-vertex lookups while tracing
  const CELL = 0.015, grid = new Map<number, number[]>();
  const key = (x: number, y: number, z: number) => ((Math.floor(x / CELL) + 512) * 1024 + (Math.floor(y / CELL) + 512)) * 1024 + (Math.floor(z / CELL) + 512);
  for (let v = 0; v < n; v++) { const k = key(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(v); }
  const nearest = (x: number, y: number, z: number) => {
    let best = -1, bd = Infinity;
    const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL), gz = Math.floor(z / CELL);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const L = grid.get(((gx + a + 512) * 1024 + (gy + b + 512)) * 1024 + (gz + c + 512)); if (!L) continue;
      for (const v of L) { const d = (P[v * 3] - x) ** 2 + (P[v * 3 + 1] - y) ** 2 + (P[v * 3 + 2] - z) ** 2; if (d < bd) { bd = d; best = v; } }
    }
    return { v: best, d: Math.sqrt(bd) };
  };
  // seeds: area-weighted over the shell's triangles
  const tri: number[] = [], cum: number[] = []; let area = 0;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2];
    const e1: V3 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], e2: V3 = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]];
    const ar = Math.hypot(...cross(e1, e2)) / 2; if (!(ar > 0)) continue;
    area += ar; tri.push(i); cum.push(area);
  }
  let s = (o.seed ?? 1974) >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const pick = () => { const r = rnd() * area; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; } return tri[lo]; };
  const QP = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null, qn = (k: string, d: number) => (QP?.has(k) ? +QP.get(k)! : d);
  const DENS = qn('scdens', o.density ?? 26000), W0 = qn('scw', o.width ?? 0.009), LEN = o.len ?? [0.035, 0.09], LIFT = qn('sclift', 1) * (o.lift ?? 0.004);
  const count = Math.min(4200, Math.round(area * DENS * 1.4));
  const hairC = lin(app.hair.color), grey = QP?.has('scgrey') ? +QP.get('scgrey')! : app.hair.grey;
  if (QP?.has('scdbg')) console.log('CHAR SCDBG grey', app.hair.grey, 'colour', app.hair.color);
  const root: V3 = [hairC[0] * 0.8, hairC[1] * 0.8, hairC[2] * 0.8], tip: V3 = [Math.min(1, hairC[0] * 1.15), Math.min(1, hairC[1] * 1.15), Math.min(1, hairC[2] * 1.15)];
  const TG: number[] = [];
  const out = { P: [] as number[], N: [] as number[], UV: [] as number[], SJ: [] as number[], SW: [] as number[], CA: [] as number[], CB: [] as number[], M0: [] as number[], M1: [] as number[], I: [] as number[] };
  const SEG = 7, STEP = 0.006;
  // three layers: inner (wide, lying on the shell), mid, outer (narrower, sparser, lifted toward the tip)
  const LAYERS = [{ share: 0.42, off: 0.0012, w: 1.2, lift: 0.2 }, { share: 0.36, off: 0.0026, w: 1.0, lift: 0.5 }, { share: 0.22, off: 0.0042, w: 0.8, lift: 1 }];
  let id = 0;
  // the front edge (the hairline, the fringe): strips that END on it, traced up the flow from each edge point and reversed.
  // Seeded over the shell, the strips there ran off the edge in a step or two and the shell showed as a bare band.
  const edgeSeeds: number[] = [];
  if (EDGE) for (let v = 0; v < n; v++) {
    if (EDGE[v] >= 0.01) continue;
    const fx = P[v * 3] - cx, fz = P[v * 3 + 2] - cz, fl = Math.hypot(fx, fz) || 1;
    if (fz / fl < 0.45) continue;
    if (edgeSeeds.some((u) => (P[u * 3] - P[v * 3]) ** 2 + (P[u * 3 + 1] - P[v * 3 + 1]) ** 2 + (P[u * 3 + 2] - P[v * 3 + 2]) ** 2 < 0.0035 ** 2)) continue;
    edgeSeeds.push(v);
  }
  for (let k = 0; k < count + edgeSeeds.length * 2; k++) {
    if ((k & 31) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    const edgeV = k >= count ? edgeSeeds[(k - count) >> 1] : -1, sg = edgeV >= 0 ? -1 : 1;
    const r0 = rnd(), L = edgeV >= 0 ? (k & 1 ? 1 : 0) : r0 < LAYERS[0].share ? 0 : r0 < LAYERS[0].share + LAYERS[1].share ? 1 : 2, lay = LAYERS[L];
    const t = pick(), a = I[t], b = I[t + 1], c = I[t + 2];
    let u1 = rnd(), u2 = rnd(); if (u1 + u2 > 1) { u1 = 1 - u1; u2 = 1 - u2; }
    let p: V3 = edgeV >= 0 ? [P[edgeV * 3], P[edgeV * 3 + 1], P[edgeV * 3 + 2]] : [0, 1, 2].map((q) => P[a * 3 + q] * (1 - u1 - u2) + P[b * 3 + q] * u1 + P[c * 3 + q] * u2) as V3;
    const len = LEN[0] + (LEN[1] - LEN[0]) * rnd(), nSeg = Math.max(2, Math.min(SEG, Math.round(len / STEP / 1.5)));
    const stepL = len / nSeg;
    // start part-way up the flow from the seed (toward the root), so strips cover the seed's area, the hairline too: traced
    // forward only, the strips seeded along the front edge ran straight off it and the shell showed there as a bare band
    { const back = edgeV >= 0 ? 0 : Math.floor(rnd() * nSeg * 0.6);
      for (let i = 0; i < back; i++) {
        const q = nearest(p[0], p[1], p[2]); if (q.v < 0 || (EDGE && EDGE[q.v] < 0.01)) break;
        const d: V3 = [dir[q.v * 3], dir[q.v * 3 + 1], dir[q.v * 3 + 2]];
        p = [p[0] - d[0] * stepL, p[1] - d[1] * stepL, p[2] - d[2] * stepL];
        const q2 = nearest(p[0], p[1], p[2]); if (q2.v < 0 || q2.d > 0.012 || (EDGE && EDGE[q2.v] < 0.01)) { p = [p[0] + d[0] * stepL, p[1] + d[1] * stepL, p[2] + d[2] * stepL]; break; }
      } }
    // trace: along the flow, pulled back onto the shell each step; past the shell's edge it carries on straight (soft ends)
    const pts: V3[] = [], nrm: V3[] = [], vtx: number[] = [];
    let prevD: V3 | null = null, off = false, offN = 0;
    for (let i = 0; i <= nSeg; i++) {
      const q = nearest(p[0], p[1], p[2]);
      if (q.v < 0) break;
      const nv: V3 = [NR[q.v * 3], NR[q.v * 3 + 1], NR[q.v * 3 + 2]];
      if (!off && q.d < 0.012 && !(EDGE && EDGE[q.v] < 0.01 && i > 0 && sg > 0)) { const dd = (P[q.v * 3] - p[0]) * nv[0] + (P[q.v * 3 + 1] - p[1]) * nv[1] + (P[q.v * 3 + 2] - p[2]) * nv[2]; p = [p[0] + nv[0] * dd, p[1] + nv[1] * dd, p[2] + nv[2] * dd]; }
      else { off = true; offN++; }
      pts.push(p); nrm.push(nv); vtx.push(q.v);
      let d: V3 = off && prevD ? prevD : [sg * dir[q.v * 3], sg * dir[q.v * 3 + 1], sg * dir[q.v * 3 + 2]];
      // stay in the surface's tangent plane, and turn smoothly (no zig-zags)
      const dn = dot(d, nv); d = norm([d[0] - nv[0] * dn, d[1] - nv[1] * dn, d[2] - nv[2] * dn]);
      if (prevD) d = norm([prevD[0] * 0.5 + d[0] * 0.5, prevD[1] * 0.5 + d[1] * 0.5, prevD[2] * 0.5 + d[2] * 0.5]);
      prevD = d;
      p = [p[0] + d[0] * stepL, p[1] + d[1] * stepL, p[2] + d[2] * stepL];
      if (offN > 1) break; // past the shell's edge: under a centimetre of free end
    }
    if (pts.length < 3) continue;
    if (sg < 0) { pts.reverse(); nrm.reverse(); vtx.reverse(); } // root up the flow, tip on the edge
    const base = out.P.length / 3, m = pts.length - 1;
    const underHat = !!o.hat && pts[0][1] > ymax - 0.045;
    // the top (the shell facing up) takes finer cards lying flat: lifted top cards caught the sky at scattered angles and
    // their sheen broke into blocks; the sides and the outer layer keep a little lift for a broken silhouette
    const up = Math.max(0, nrm[0][1]), top = Math.min(1, Math.max(0, (up - 0.35) / 0.4));
    const w0 = W0 * lay.w * (0.75 + 0.5 * rnd()) * (1 - 0.4 * top), liftK = underHat ? 0 : LIFT * lay.lift * (0.5 + rnd()) * (1 - top), off0 = underHat ? 0.0008 : lay.off;
    for (let i = 0; i <= m; i++) {
      const tt = i / m, pp = pts[i], nv = nrm[i];
      const along = norm(i < m ? [pts[i + 1][0] - pp[0], pts[i + 1][1] - pp[1], pts[i + 1][2] - pp[2]] : [pp[0] - pts[i - 1][0], pp[1] - pts[i - 1][1], pp[2] - pts[i - 1][2]]);
      const ac = norm(cross(nv, along)), w = w0 * (1 - 0.6 * tt * tt), h = off0 + liftK * tt * tt;
      const v = vtx[i];
      for (const side of [-0.5, 0.5]) {
        out.P.push(pp[0] + ac[0] * w * side + nv[0] * h, pp[1] + ac[1] * w * side + nv[1] * h, pp[2] + ac[2] * w * side + nv[2] * h);
        out.N.push(nv[0], nv[1], nv[2]);
        { const dv: V3 = [dir[v * 3], dir[v * 3 + 1], dir[v * 3 + 2]], dn = dot(dv, nv), tg = norm([dv[0] - nv[0] * dn, dv[1] - nv[1] * dn, dv[2] - nv[2] * dn]); TG.push(tg[0], tg[1], tg[2], 1); }
        out.UV.push(id + side + 0.5, tt);
        for (let q = 0; q < 4; q++) { out.SJ.push(SJ[v * 4 + q]); out.SW.push(SW[v * 4 + q]); }
        out.CA.push(root[0], root[1], root[2]); out.CB.push(tip[0], tip[1], tip[2]);
        // m0: layer (inner darker), density, strand frequency, texture; m1: hair, card path (4), grey amount, coarse card
        out.M0.push((L + 1) / 3, 1, 1, app.hair.texture); out.M1.push(KIND.hair, 4, grey, 4); // (m1.w 4: coarse card, a third of the strand texture's width: materials.ts)
      }
      if (i) { const r0i = base + (i - 1) * 2, r1i = base + i * 2; out.I.push(r0i, r1i, r1i + 1, r0i, r1i + 1, r0i + 1); }
    }
    id++;
  }
  if (!out.I.length) return null;
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(out.P), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(out.N), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(out.UV), 2));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(out.SJ), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(out.SW), 4));
  geo.setAttribute('cA', new THREE.BufferAttribute(Float32Array.from(out.CA), 3));
  geo.setAttribute('cB', new THREE.BufferAttribute(Float32Array.from(out.CB), 3));
  geo.setAttribute('m0', new THREE.BufferAttribute(Float32Array.from(out.M0), 4));
  geo.setAttribute('m1', new THREE.BufferAttribute(Float32Array.from(out.M1), 4));
  geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(out.I), 1));
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  // the highlight's tangent: the shell's own flow at each point (one coherent anisotropic band), not each ribbon's direction
  geo.setAttribute('tangent', new THREE.BufferAttribute(Float32Array.from(TG), 4));
  geo.computeBoundingSphere();
  const mesh = new THREE.SkinnedMesh(geo, hairMaterial());
  mesh.bind(skeleton, bindMatrix);
  mesh.frustumCulled = false; mesh.castShadow = false;
  mesh.name = 'hairShellCards';
  return mesh;
}
