/**
 * Modelled-garment fitting, pure math (no three.js): runs on the main thread, in workers and in Node
 * tools. See build/rbGarment.ts for loading and drawing.
 */
import { cuffsToForearm, roundCuffs } from './cuffs';
import { cuffInSleeve, jacketClose, OLD_HANG, trousersUnderJacket } from './jacketHem';
import { SLICE_MS, runToEnd, tag } from '../slice';
import { JOINT_INDEX as JI, JOINTS } from '../rig';

/** T: the texture type (three.Texture where drawn; opaque to the fitter, so three.js stays out of workers) */
export interface GarmentAsset<T = unknown> {
  meta: { id: string; source: string; joints: Record<string, number[]>; tex: number; kind?: 'mh'; /** per piece (kits) or one [a, b, dist] triple per axis (single garments) */ scales?: number[][][] | number[][]; maps?: string[]; lo?: boolean; /** mean texture luminance (display space) per tint slot */ slotLum?: number[]; /** a draped skirt: the thighs' turns against the pelvis in the pose it was hung in (quaternions) */ hang?: { l: number[]; r: number[] } | null };
  pos: Float32Array; nrm: Int8Array; uv: Uint16Array; sj: Uint8Array; sw: Uint8Array; idx: Uint16Array | Uint32Array;
  /** MakeHuman garments (meta.kind 'mh'): base-mesh binding (3 compact body vertices, weights, scaled offset) and the body vertices hidden */
  ref?: Uint16Array; w?: Float32Array; off?: Float32Array; hide?: Uint16Array; piece?: Uint8Array; /** a kit draped once for its wearer (tools/characters/drape): 3 = trousers under a long coat's skirt, which swing with it; 2 = hung cloth with its folds in the maps, 1 = fitted beforehand; both keep the shape they are bound with */ hung?: Uint8Array; role?: Uint8Array; fab?: Uint8Array; slot?: Uint8Array; vcol?: Uint8Array; idx_l2?: Uint16Array | Uint32Array; idx_l3?: Uint16Array | Uint32Array;
  maps: { c: T; n: T | null; r: T | null };
}
export interface FitBody { pos: Float32Array; nrm: Float32Array; joints: Float32Array; ids: Int32Array; skinJ: Uint8Array; skinW: Uint8Array }
export interface GarmentStyle { /** 0..1: the top and the jacket drawn in to a tailor's ease (closeFitSteps) */ close?: number; /** extra hem radius of the trousers, metres (flares) */ flare?: number; /** jacket waist suppression 0..1 */ waist?: number; /** minimum ease over the body (m) */ ease?: number; /** MakeHuman coats: minimum ease over the legs, so our trousers underneath never poke through (m) */ legEase?: number; /** a coat over our blouse: clearance over the torso so the blouse never pokes through (m) */ torsoEase?: number; /** 1974 lapel width factor (role 1 vertices widen away from the roll line), e.g. 1.6 */ lapel?: number; /** 1974: a deeper V (m): the lapels' lower tips reach this much further down over the fronts */ vDepth?: number; /** 1974: longer shirt-collar points (m) */ collarPoint?: number; /** skirt bones for loose cloth below the hips (dresses, coat skirts): 0..1 share moved off the legs */ skirt?: number; /** 0..1: cloth over the front torso bridges from the bust down and across the cleavage instead of clinging (a dress hung over a body, not shrink-wrapped: board 82 "sheer" dresses) */ drape?: number }

/** joint → the joint its bone points at (the axis of the skeleton map) */
const CHILD: Record<string, string> = {
  pelvis: 'spine_01', spine_01: 'spine_02', spine_02: 'spine_03', spine_03: 'neck_01', neck_01: 'Head',
  clavicle_l: 'upperarm_l', upperarm_l: 'lowerarm_l', lowerarm_l: 'hand_l', hand_l: 'middle_01_l',
  clavicle_r: 'upperarm_r', upperarm_r: 'lowerarm_r', lowerarm_r: 'hand_r', hand_r: 'middle_01_r',
  thigh_l: 'calf_l', calf_l: 'foot_l', foot_l: 'ball_l', thigh_r: 'calf_r', calf_r: 'foot_r', foot_r: 'ball_r',
};
const TORSO = new Set(['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r'].map((n) => JI[n]));
const LIMBS = ['upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r', 'thigh_l', 'calf_l', 'thigh_r', 'calf_r'].map((n) => JI[n]);

type M3 = number[]; // row-major 3×3
const mul3 = (a: M3, b: M3): M3 => { const r = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) r[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j]; return r; };
/** minimal rotation taking unit a to unit b */
function rotBetween(a: number[], b: number[]): M3 {
  const v = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (c < -0.9999) return [-1, 0, 0, 0, -1, 0, 0, 0, 1];
  const k = 1 / (1 + c), vx: M3 = [0, -v[2], v[1], v[2], 0, -v[0], -v[1], v[0], 0], vx2 = mul3(vx, vx);
  return [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (i % 4 === 0 ? 1 : 0) + vx[i] + vx2[i] * k);
}
const norm = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

export interface FitResult { pos: Float32Array; /** the weights to draw with, where covered vertices take their cover's (else the garment's own); weights 0..1 */ follow?: { sj: Uint8Array; sw: Float32Array }; /** the triangles to draw, where some lie well under another piece (else the garment's own) */ idx?: Uint32Array; nrm: Float32Array; /** generated folds: (strength 0..1, ring coordinate along the bone, m) per vertex */ crease?: Float32Array; /** per vertex: the fold site's bone axis (xyz) and offset (ring = dot(p, axis) + w) */ creaseAxis?: Float32Array; /** with style.skirt: per-fit skinning (joint indices >= NUM joints are skirt bones) and the skirt pivot (rest, metres) */ skin?: { /** a jacket over trousers: short */ jacket?: boolean; /** a draped kit's skirt (SkirtBones) */ hung?: boolean; hang?: { l: number[]; r: number[] }; /** indices from here on are skirt bones */ nj: number; dirs: number[]; sj: Uint16Array; sw: Float32Array; pivot: [number, number, number]; bones: number; /** [sample][bone]: the cloth's radius from the pivot axis at SKIRT_SAMPLES rest heights (heights, m), hips to hem */ radius: Float32Array; heights: Float32Array; /** body surface points under the skirt (rest, fit coords) and the joint carrying each */ pts: Float32Array; ptsJ: Uint8Array }; stats: { ms: number; pushed: number; maxPush: number } }

export function fitGarment(g: GarmentAsset, body: FitBody, style: GarmentStyle = {}): FitResult {
  if (g.meta.kind === 'mh') return fitMh(g, body, style);
  const t0 = performance.now();
  const n = g.pos.length / 3, J = body.joints;
  const ours = (name: string) => { const i = JI[name]; return [J[i * 3], J[i * 3 + 1], J[i * 3 + 2]]; };
  // --- 1. skeleton map -------------------------------------------------------------------------
  const xf = new Map<number, { r: number[]; q: number[]; M: M3 }>();
  for (const j of JOINTS.map((x) => x.name)) {
    const ji = JI[j];
    const rb = g.meta.joints[j];
    if (!rb || !CHILD[j] || !g.meta.joints[CHILD[j]]) continue;
    const rc = g.meta.joints[CHILD[j]], q = ours(j), qc = ours(CHILD[j]);
    const ra = [rc[0] - rb[0], rc[1] - rb[1], rc[2] - rb[2]], qa = [qc[0] - q[0], qc[1] - q[1], qc[2] - q[2]];
    const la = Math.hypot(...ra), lq = Math.hypot(...qa), a = norm(ra);
    const s = lq / (la || 1);
    // scale along the Biped axis, then rotate onto ours
    const S: M3 = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (i % 4 === 0 ? 1 : 0) + (s - 1) * a[Math.floor(i / 3)] * a[i % 3]);
    xf.set(ji, { r: rb, q, M: mul3(rotBetween(a, norm(qa)), S) });
  }
  // joints without their own transform (Head, fingers, balls) use their nearest mapped ancestor's
  const xfOf = (j: number): { r: number[]; q: number[]; M: M3 } => { let k = j; while (k >= 0 && !xf.has(k)) k = JOINTS[k].parent; return xf.get(k < 0 ? JI.pelvis : k)!; };
  const P = new Float32Array(n * 3);
  const dom = new Int32Array(n);
  for (let v = 0; v < n; v++) {
    const x = g.pos[v * 3], y = g.pos[v * 3 + 1], z = g.pos[v * 3 + 2];
    let ox = 0, oy = 0, oz = 0, best = -1;
    for (let c = 0; c < 4; c++) {
      const w = g.sw[v * 4 + c] / 255; if (w <= 0) continue;
      const j = g.sj[v * 4 + c];
      if (w > best) { best = w; dom[v] = j; }
      const T = xfOf(j), dx = x - T.r[0], dy = y - T.r[1], dz = z - T.r[2], M = T.M;
      ox += w * (T.q[0] + M[0] * dx + M[1] * dy + M[2] * dz);
      oy += w * (T.q[1] + M[3] * dx + M[4] * dy + M[5] * dz);
      oz += w * (T.q[2] + M[6] * dx + M[7] * dy + M[8] * dz);
    }
    P[v * 3] = ox; P[v * 3 + 1] = oy; P[v * 3 + 2] = oz;
  }
  // body vertices by dominant joint
  const bdom = new Int32Array(body.ids.length);
  body.ids.forEach((k, i) => { let b = 0, bw = -1; for (let c = 0; c < 4; c++) { const w = body.skinW[k * 4 + c]; if (w > bw) { bw = w; b = body.skinJ[k * 4 + c]; } } bdom[i] = b; });
  const ease = style.ease ?? 0.012;
  const smooth = (a: Float64Array, it = 2) => { for (let r = 0; r < it; r++) { const b = Float64Array.from(a); for (let i = 0; i < a.length; i++) a[i] = (b[Math.max(0, i - 1)] + 2 * b[i] + b[Math.min(a.length - 1, i + 1)]) / 4; } };
  const pct = (arr: number[], p: number) => { if (!arr.length) return NaN; arr.sort((x, y) => x - y); return arr[Math.min(arr.length - 1, Math.floor(arr.length * p))]; };
  // --- 2a. torso slices -------------------------------------------------------------------------
  const pelvis = ours('pelvis'), neck = ours('neck_01');
  const y0 = pelvis[1] - 0.2, y1 = neck[1] + 0.02, NB = 24, bh = (y1 - y0) / NB;
  const axisZ = (y: number) => { // spine axis z at height y (piecewise through pelvis…neck)
    const ch = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01'].map(ours);
    if (y <= ch[0][1]) return [ch[0][0], ch[0][2]];
    for (let i = 0; i < ch.length - 1; i++) if (y <= ch[i + 1][1]) { const t = (y - ch[i][1]) / (ch[i + 1][1] - ch[i][1]); return [ch[i][0] + (ch[i + 1][0] - ch[i][0]) * t, ch[i][2] + (ch[i + 1][2] - ch[i][2]) * t]; }
    return [ch[4][0], ch[4][2]];
  };
  const ext = (get: (i: number) => number[], count: number, isT: (i: number) => boolean) => {
    const side: number[][] = [], front: number[][] = [], back: number[][] = [];
    for (let b = 0; b < NB; b++) { side.push([]); front.push([]); back.push([]); }
    for (let i = 0; i < count; i++) {
      if (!isT(i)) continue;
      const p = get(i), b = Math.floor((p[1] - y0) / bh); if (b < 0 || b >= NB) continue;
      const [ax, az] = axisZ(p[1]);
      side[b].push(Math.abs(p[0] - ax)); if (p[2] > az) front[b].push(p[2] - az); else back[b].push(az - p[2]);
    }
    return { side: side.map((a) => pct(a, 0.92)), front: front.map((a) => pct(a, 0.92)), back: back.map((a) => pct(a, 0.92)) };
  };
  const bx = ext((i) => { const k = body.ids[i]; return [body.pos[k * 3], body.pos[k * 3 + 1], body.pos[k * 3 + 2]]; }, body.ids.length, (i) => TORSO.has(bdom[i]));
  const gx = ext((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], n, (v) => TORSO.has(dom[v]));
  const ratio = (b: number[], gg: number[]) => {
    const r = new Float64Array(NB);
    let last = 1;
    for (let i = 0; i < NB; i++) { const v = isFinite(b[i]) && isFinite(gg[i]) && gg[i] > 0.02 ? (b[i] + ease) / gg[i] : NaN; r[i] = isFinite(v) ? Math.min(1.5, Math.max(0.75, v)) : NaN; }
    for (let i = 0; i < NB; i++) if (isNaN(r[i])) r[i] = last; else last = r[i];
    smooth(r, 3); return r;
  };
  const sSide = ratio(bx.side, gx.side), sFront = ratio(bx.front, gx.front), sBack = ratio(bx.back, gx.back);
  // --- 2b. limb slices --------------------------------------------------------------------------
  const LB = 8;
  const limb = new Map<number, { q: number[]; a: number[]; len: number; s: Float64Array }>();
  for (const j of LIMBS) {
    const name = JOINTS[j].name, q = ours(name), qc = ours(CHILD[name]);
    const av = [qc[0] - q[0], qc[1] - q[1], qc[2] - q[2]], len = Math.hypot(...av), a = norm(av);
    const prof = (get: (i: number) => number[], count: number, is: (i: number) => boolean) => {
      const bins: number[][] = Array.from({ length: LB }, () => []);
      for (let i = 0; i < count; i++) {
        if (!is(i)) continue;
        const p = get(i), d = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], t = (d[0] * a[0] + d[1] * a[1] + d[2] * a[2]) / len;
        const b = Math.floor(t * LB); if (b < 0 || b >= LB) continue;
        const r = Math.hypot(d[0] - a[0] * t * len, d[1] - a[1] * t * len, d[2] - a[2] * t * len); bins[b].push(r);
      }
      return bins.map((x) => (x.length ? x.reduce((s, y) => s + y, 0) / x.length : NaN));
    };
    const rb = prof((i) => { const k = body.ids[i]; return [body.pos[k * 3], body.pos[k * 3 + 1], body.pos[k * 3 + 2]]; }, body.ids.length, (i) => bdom[i] === j);
    const rg = prof((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], n, (v) => dom[v] === j);
    const s = new Float64Array(LB); let last = 1;
    for (let b = 0; b < LB; b++) { const v = isFinite(rb[b]) && isFinite(rg[b]) && rg[b] > 0.015 ? (rb[b] + ease * 0.8) / rg[b] : NaN; s[b] = isFinite(v) ? Math.min(1.5, Math.max(0.75, v)) : NaN; }
    for (let b = 0; b < LB; b++) if (isNaN(s[b])) s[b] = last; else last = s[b];
    for (let b = LB - 1; b >= 0; b--) if (isNaN(s[b])) s[b] = 1;
    smooth(s, 1);
    limb.set(j, { q, a, len, s });
  }
  const sample = (arr: Float64Array, t: number) => { const f = Math.min(arr.length - 1, Math.max(0, t * arr.length - 0.5)), i = Math.floor(f), u = f - i; return arr[i] * (1 - u) + arr[Math.min(arr.length - 1, i + 1)] * u; };
  // per-vertex: blend of the girth ops of its joints
  const Q = new Float32Array(n * 3);
  const knee = { l: ours('calf_l'), r: ours('calf_r') }, ankle = { l: ours('foot_l'), r: ours('foot_r') };
  const waistY = ours('spine_01')[1] + 0.02;
  for (let v = 0; v < n; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    let dx = 0, dy = 0, dz = 0;
    for (let c = 0; c < 4; c++) {
      const w = g.sw[v * 4 + c] / 255; if (w <= 0) continue;
      const j = g.sj[v * 4 + c];
      if (TORSO.has(j) || j === JI.neck_01) {
        const t = (y - y0) / (y1 - y0), [ax, az] = axisZ(y);
        let ss = sample(sSide, t), sz = z > az ? sample(sFront, t) : sample(sBack, t);
        if (j === JI.neck_01) { ss = 1 + (ss - 1) * 0.5; sz = 1 + (sz - 1) * 0.5; }
        // 1974: a suppressed jacket waist (the hourglass of the period's cut), strongest at the waist
        if (style.waist) { const wk = Math.exp(-(((y - waistY) / 0.07) ** 2)) * style.waist * 0.06; ss *= 1 - wk; sz *= 1 - wk * 0.5; }
        dx += w * (ax + (x - ax) * ss - x); dz += w * (az + (z - az) * sz - z);
      } else {
        const L = limb.get(j);
        if (!L) continue;
        const d = [x - L.q[0], y - L.q[1], z - L.q[2]], tl = d[0] * L.a[0] + d[1] * L.a[1] + d[2] * L.a[2];
        let s = sample(L.s, tl / L.len);
        // 1974: trousers flare from the knee to the hem (bell-bottoms, moderate)
        if (style.flare && (j === JI.calf_l || j === JI.calf_r)) {
          const side = j === JI.calf_l ? 'l' : 'r', k0 = knee[side][1], a0 = ankle[side][1];
          const u = Math.min(1, Math.max(0, (k0 - y) / (k0 - a0 + 0.06)));
          const r = Math.hypot(d[0] - L.a[0] * tl, d[1] - L.a[1] * tl, d[2] - L.a[2] * tl) * s || 1e-3;
          s *= (r + style.flare * u * u) / r;
        }
        const px = d[0] - L.a[0] * tl, py = d[1] - L.a[1] * tl, pz = d[2] - L.a[2] * tl;
        dx += w * px * (s - 1); dy += w * py * (s - 1); dz += w * pz * (s - 1);
      }
    }
    Q[v * 3] = x + dx; Q[v * 3 + 1] = y + dy; Q[v * 3 + 2] = z + dz;
  }
  // --- 4. collision push-out (grid of body vertices) -----------------------------------------------
  const cell = 0.04, grid = new Map<string, number[]>();
  const keyOf = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  body.ids.forEach((k, i) => { const kk = keyOf(body.pos[k * 3], body.pos[k * 3 + 1], body.pos[k * 3 + 2]); let a = grid.get(kk); if (!a) grid.set(kk, (a = [])); a.push(i); });
  // adjacency (welded by position: the asset splits UV seams)
  const weld = new Map<string, number>(), wid = new Int32Array(n);
  for (let v = 0; v < n; v++) { const k = `${Math.round(g.pos[v * 3] * 2e3)},${Math.round(g.pos[v * 3 + 1] * 2e3)},${Math.round(g.pos[v * 3 + 2] * 2e3)}`; let w = weld.get(k); if (w === undefined) { w = weld.size; weld.set(k, w); } wid[v] = w; }
  const nw = weld.size, nb: Set<number>[] = Array.from({ length: nw }, () => new Set());
  for (let i = 0; i < g.idx.length; i += 3) for (let e = 0; e < 3; e++) { const a = wid[g.idx[i + e]], b = wid[g.idx[i + (e + 1) % 3]]; if (a !== b) { nb[a].add(b); nb[b].add(a); } }
  const disp = new Float64Array(nw * 3), cnt = new Float64Array(nw);
  let pushed = 0, maxPush = 0;
  const minEase = (v: number) => (dom[v] === JI.neck_01 ? 0.004 : dom[v] === JI.foot_l || dom[v] === JI.foot_r || dom[v] === JI.ball_l || dom[v] === JI.ball_r ? 0 : 0.006);
  for (let v = 0; v < n; v++) {
    const e = minEase(v); if (e <= 0) continue;
    const x = Q[v * 3], y = Q[v * 3 + 1], z = Q[v * 3 + 2];
    let best = -1, bd = Infinity;
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const arr = grid.get(`${cx + a},${cy + b},${cz + c}`); if (!arr) continue;
      for (const i of arr) { const k = body.ids[i], d = (body.pos[k * 3] - x) ** 2 + (body.pos[k * 3 + 1] - y) ** 2 + (body.pos[k * 3 + 2] - z) ** 2; if (d < bd) { bd = d; best = k; } }
    }
    if (best < 0) continue;
    const nx = body.nrm[best * 3], ny = body.nrm[best * 3 + 1], nz = body.nrm[best * 3 + 2];
    const d = (x - body.pos[best * 3]) * nx + (y - body.pos[best * 3 + 1]) * ny + (z - body.pos[best * 3 + 2]) * nz;
    if (d < e) { const p = e - d, w = wid[v]; disp[w * 3] += nx * p; disp[w * 3 + 1] += ny * p; disp[w * 3 + 2] += nz * p; cnt[w]++; pushed++; maxPush = Math.max(maxPush, p); }
  }
  for (let w = 0; w < nw; w++) if (cnt[w]) for (let a = 0; a < 3; a++) disp[w * 3 + a] /= cnt[w];
  // smooth the push field (max-preserving: a pushed vertex keeps at least its own push)
  const own = Float64Array.from(disp);
  for (let it = 0; it < 4; it++) {
    const prev = Float64Array.from(disp);
    for (let w = 0; w < nw; w++) {
      if (!nb[w].size) continue;
      let sx = prev[w * 3] * 2, sy = prev[w * 3 + 1] * 2, sz = prev[w * 3 + 2] * 2;
      for (const o of nb[w]) { sx += prev[o * 3]; sy += prev[o * 3 + 1]; sz += prev[o * 3 + 2]; }
      const k = nb[w].size + 2;
      const m0 = Math.hypot(own[w * 3], own[w * 3 + 1], own[w * 3 + 2]), m1 = Math.hypot(sx / k, sy / k, sz / k);
      const f = m1 < m0 && m1 > 0 ? m0 / m1 : 1;
      disp[w * 3] = (sx / k) * f; disp[w * 3 + 1] = (sy / k) * f; disp[w * 3 + 2] = (sz / k) * f;
    }
  }
  for (let v = 0; v < n; v++) { const w = wid[v]; Q[v * 3] += disp[w * 3]; Q[v * 3 + 1] += disp[w * 3 + 1]; Q[v * 3 + 2] += disp[w * 3 + 2]; }
  // --- normals, welded across UV seams --------------------------------------------------------------
  const acc = new Float64Array(nw * 3);
  for (let i = 0; i < g.idx.length; i += 3) {
    const a = g.idx[i], b = g.idx[i + 1], c = g.idx[i + 2];
    const e1 = [Q[b * 3] - Q[a * 3], Q[b * 3 + 1] - Q[a * 3 + 1], Q[b * 3 + 2] - Q[a * 3 + 2]], e2 = [Q[c * 3] - Q[a * 3], Q[c * 3 + 1] - Q[a * 3 + 1], Q[c * 3 + 2] - Q[a * 3 + 2]];
    const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    for (const v of [a, b, c]) { const w = wid[v]; acc[w * 3] += fn[0]; acc[w * 3 + 1] += fn[1]; acc[w * 3 + 2] += fn[2]; }
  }
  const N = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const w = wid[v]; let nx = acc[w * 3], ny = acc[w * 3 + 1], nz = acc[w * 3 + 2];
    // keep the asset's hard edges (normals that differ at the same position): fall back to its own
    const ox = g.nrm[v * 3] / 127, oy = g.nrm[v * 3 + 1] / 127, oz = g.nrm[v * 3 + 2] / 127;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (nx * ox + ny * oy + nz * oz < 0.5) { nx = ox; ny = oy; nz = oz; }
    N[v * 3] = nx; N[v * 3 + 1] = ny; N[v * 3 + 2] = nz;
  }
  return { pos: Q, nrm: N, stats: { ms: performance.now() - t0, pushed, maxPush } };
}

/**
 * MakeHuman binding: p = Σ wᵢ·B[refᵢ] + offset ⊙ scale, scale per axis = this body's distance between
 * two reference vertices over the garment author's (MakeClothes' x/y/z_scale). Skin weights: the
 * bound body vertices' weights, blended by the binding weights. Fills g.sj / g.sw on first use.
 */
function fitMh(g: GarmentAsset, body: FitBody, style: GarmentStyle): FitResult { return runToEnd(fitMhSteps(g, body, style)); }
/** fitGarment sliced for the staged build (slice.ts): MakeHuman assets (hair, kits) only; the rest run whole */
export function* fitGarmentSteps(g: GarmentAsset, body: FitBody, style: GarmentStyle = {}): Generator<void, FitResult> { return g.meta.kind === 'mh' ? yield* fitMhSteps(g, body, style) : fitGarment(g, body, style); }
function* fitMhSteps(g: GarmentAsset, body: FitBody, style: GarmentStyle): Generator<void, FitResult> {
  const t0 = performance.now();
  let tS = t0;
  const B = body.pos, n = g.ref!.length / 3, Q = new Float32Array(n * 3);
  // kits carry one scale triple per piece
  const raw = g.meta.scales!, perPiece = (Array.isArray(raw[0][0]) ? raw : [raw]) as number[][][];
  const SC = perPiece.map((tr) => tr.map(([a, b, d], ax) => Math.abs(B[a * 3 + ax] - B[b * 3 + ax]) / d));
  for (let v = 0; v < n; v++) { if ((v & 127) === 0 && performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); } for (let ax = 0; ax < 3; ax++) {
    const sc = SC[g.piece ? g.piece[v] : 0];
    let x = g.off![v * 3 + ax] * sc[ax];
    for (let i = 0; i < 3; i++) x += g.w![v * 3 + i] * B[g.ref![v * 3 + i] * 3 + ax];
    Q[v * 3 + ax] = x;
  } }
  if (g.hung) {
    if (!OLD_CUFFS) { cuffsToForearm(g); roundCuffs(g, Q, body.joints); cuffInSleeve(g, Q, body.joints); jacketClose(g, Q, body.joints); }
    // the kits are cut with straight trousers; a wider leg opens from the knee to the hem (the reach of LEG and the cut above)
    const open = ((style.flare ?? 0.003) - 0.003 + (style.legEase ?? 0)) * 0.68;
    if (open > 1e-4 && !style.skirt) for (const [calf, foot] of [[JI.calf_l, JI.foot_l], [JI.calf_r, JI.foot_r]]) {
      const J = body.joints, k = [J[calf * 3], J[calf * 3 + 1], J[calf * 3 + 2]], ax = norm([J[foot * 3] - k[0], J[foot * 3 + 1] - k[1], J[foot * 3 + 2] - k[2]]), len = Math.hypot(J[foot * 3] - k[0], J[foot * 3 + 1] - k[1], J[foot * 3 + 2] - k[2]);
      for (let v = 0; v < n; v++) {
        if (g.slot?.[v] !== 2) continue; let w = 0; for (let c = 0; c < 4; c++) if (g.sj[v * 4 + c] === calf || g.sj[v * 4 + c] === foot) w += g.sw[v * 4 + c] / 255; if (w < 0.5) continue;
        const d = [Q[v * 3] - k[0], Q[v * 3 + 1] - k[1], Q[v * 3 + 2] - k[2]], a = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2]; if (a <= 0) continue;
        const p = [d[0] - ax[0] * a, d[1] - ax[1] * a, d[2] - ax[2] * a], r = Math.hypot(p[0], p[1], p[2]) || 1e-3, s = open * Math.pow(Math.min(1, a / (len + 0.06)), 1.4) / r;
        Q[v * 3] += p[0] * s; Q[v * 3 + 1] += p[1] * s; Q[v * 3 + 2] += p[2] * s;
      }
    }
    const N = weldedNormals(Q, g.idx, null); if (performance.now() - tS > SLICE_MS) yield;
    // a woman's draped skirt says how its thighs stood (meta.hang); a man's coat swings over trousers that keep the legs' weights
    return { pos: Q, nrm: N, idx: trousersUnderJacket(g, Q, body.joints) ?? undefined, skin: !style.skirt ? undefined : g.meta.hang ? { ...skirtSkin(Q, g, body, style.skirt, SKIRT_BONES, 1), hung: true, hang: g.meta.hang } : skirtSkin(Q, g, body, style.skirt, undefined, undefined, undefined, g.slot?.includes(3) ? 3 : 0), // (its folds are the cloth's own: none generated)
      stats: { ms: performance.now() - t0, pushed: 0, maxPush: 0 } };
  }
  tag('fit: slots/weights');
  // tint slots from UV rectangles can catch a stray island: the double-breasted suit's trouser rectangle (slot 2) also
  // covers part of the jacket's upper collar, which then took the trousers' colour normalisation (a light flap by the
  // neck) and counted as an under-layer. Bottoms never sit above the chest: reassign to the outer layer (or the top).
  if (g.slot && !(g as { slotFixed?: boolean }).slotFixed) {
    const chestY = body.joints[JI.spine_02 * 3 + 1], has3 = g.slot.includes(3);
    for (let v = 0; v < n; v++) if (g.slot[v] === 2 && Q[v * 3 + 1] > chestY) g.slot[v] = has3 ? 3 : 1;
    // one sewn piece, one garment: a shirt collar was half the jacket's (Nick's left leaf navy on a white shirt), and jacket panels
    // had some trouser vertices. Pieces round the neck take their larger part; elsewhere only a stray tenth is brought in
    if (!OLD_FIT) {
      const p = new Int32Array(n).map((_, i) => i), top = (x: number) => { while (p[x] !== x) x = p[x] = p[p[x]]; return x; };
      for (let i = 0; i < g.idx.length; i += 3) { p[top(g.idx[i])] = top(g.idx[i + 1]); p[top(g.idx[i])] = top(g.idx[i + 2]); }
      const cnt = new Map<number, { s: number[]; lo: number; hi: number }>(), ny = body.joints[JI.neck_01 * 3 + 1];
      for (let v = 0; v < n; v++) { const r = top(v), c = cnt.get(r) ?? { s: [0, 0, 0, 0, 0, 0, 0, 0], lo: Infinity, hi: -Infinity }; c.s[g.slot[v]]++; c.lo = Math.min(c.lo, Q[v * 3 + 1]); c.hi = Math.max(c.hi, Q[v * 3 + 1]); cnt.set(r, c); }
      for (let v = 0; v < n; v++) { const c = cnt.get(top(v))!, tot = c.s.reduce((x, y) => x + y, 0), best = c.s.indexOf(Math.max(...c.s)); if (g.slot[v] !== best && (c.lo > ny - 0.1 || c.s[g.slot[v]] < tot * 0.1)) g.slot[v] = best; }
    }
    (g as { slotFixed?: boolean }).slotFixed = true;
  }
  if (g.sj.length !== n * 4) {
    const sj = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    // 1. weights from the bound body vertices
    let W: Map<number, number>[] = [];
    for (let v = 0; v < n; v++) {
      if ((v & 127) === 0 && performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
      const acc = new Map<number, number>();
      for (let i = 0; i < 3; i++) { const w = Math.max(0, g.w![v * 3 + i]), k = g.ref![v * 3 + i]; if (w <= 0) continue; for (let c = 0; c < 4; c++) { const bw = body.skinW[k * 4 + c]; if (bw) acc.set(body.skinJ[k * 4 + c], (acc.get(body.skinJ[k * 4 + c]) ?? 0) + (w * bw) / 255); } }
      W.push(acc);
    }
    // 2. loose cloth (jacket skirts, coat hems, dress skirts standing off the thigh) moves with the
    //    pelvis more than with the leg, or neighbouring vertices bound to pelvis and thigh shear apart
    //    on every step: thigh influence fades toward the pelvis with the garment's offset from the body
    for (let v = 0; v < n; v++) {
      const ox = g.off![v * 3], oy = g.off![v * 3 + 1], oz = g.off![v * 3 + 2], o = Math.hypot(ox, oy, oz);
      const loose = Math.min(1, Math.max(0, (o - 0.015) / 0.04)) * 0.6;
      if (loose <= 0) continue;
      const acc = W[v];
      for (const tj of [JI.thigh_l, JI.thigh_r]) { const w = acc.get(tj); if (!w) continue; acc.set(tj, w * (1 - loose)); acc.set(JI.pelvis, (acc.get(JI.pelvis) ?? 0) + w * loose); }
    }
    // 3. diffuse over the garment surface (welded by binding: the same body triangle and weights = the same point)
    {
      const key = new Map<string, number>(), wid = new Int32Array(n);
      for (let v = 0; v < n; v++) { if ((v & 127) === 0 && performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); } const k = `${g.ref![v * 3]},${g.ref![v * 3 + 1]},${g.ref![v * 3 + 2]},${g.w![v * 3].toFixed(3)},${g.w![v * 3 + 1].toFixed(3)},${g.off![v * 3].toFixed(4)},${g.off![v * 3 + 2].toFixed(4)}`; let w = key.get(k); if (w === undefined) { w = key.size; key.set(k, w); } wid[v] = w; }
      const nb: Set<number>[] = Array.from({ length: key.size }, () => new Set());
      if (performance.now() - tS > 1) { yield; tS = performance.now(); }
      for (let i = 0; i < g.idx.length; i += 3) for (let e = 0; e < 3; e++) { const a = wid[g.idx[i + e]], b = wid[g.idx[i + (e + 1) % 3]]; if (a !== b) { nb[a].add(b); nb[b].add(a); } }
      let WW: Map<number, number>[] = Array.from({ length: key.size }, () => new Map());
      for (let v = 0; v < n; v++) WW[wid[v]] = W[v];
      for (let it = 0; it < 3; it++) {
        const next: Map<number, number>[] = new Array(WW.length);
        for (let w = 0; w < WW.length; w++) {
          if ((w & 127) === 0 && performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
          const m = WW[w], o = new Map<number, number>(); for (const [j, x] of m) o.set(j, x * 2);
          for (const u of nb[w]) for (const [j, x] of WW[u]) o.set(j, (o.get(j) ?? 0) + x);
          const tot = [...o.values()].reduce((a, x) => a + x, 0) || 1; for (const [j, x] of o) o.set(j, x / tot);
          next[w] = o;
        }
        WW = next;
      }
      W = Array.from({ length: n }, (_, v) => WW[wid[v]]);
    }
    for (let v = 0; v < n; v++) {
      if ((v & 127) === 0 && performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
      const acc = W[v];
      const top = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), tw = top.reduce((a, x) => a + x[1], 0) || 1;
      let rem = 255;
      top.forEach(([j, w], c) => { const q = c === top.length - 1 ? Math.max(0, rem) : Math.min(rem, Math.floor((w / tw) * 255)); sj[v * 4 + c] = j; sw[v * 4 + c] = q; rem -= q; });
    }
    g.sj = sj; g.sw = sw;
  }
  tag('fit: shape');
  // 1974 restyle: trouser legs flare from the knee (bell-bottoms, moderate), radially about the shin
  const FLAREK = typeof location !== 'undefined' && location.search.includes('flarek=') ? +new URLSearchParams(location.search).get('flarek')! : 1;
  if (style.flare && FLAREK) {
    const J = body.joints, jp = (j: number) => [J[j * 3], J[j * 3 + 1], J[j * 3 + 2]];
    for (const [calf, foot] of [[JI.calf_l, JI.foot_l], [JI.calf_r, JI.foot_r]]) {
      const k = jp(calf), f = jp(foot), ax = norm([f[0] - k[0], f[1] - k[1], f[2] - k[2]]), len = Math.hypot(f[0] - k[0], f[1] - k[1], f[2] - k[2]);
      for (let v = 0; v < n; v++) {
        let w = 0; for (let c = 0; c < 4; c++) if (g.sj[v * 4 + c] === calf || g.sj[v * 4 + c] === foot) w += g.sw[v * 4 + c] / 255;
        if (w < 0.5) continue;
        const d = [Q[v * 3] - k[0], Q[v * 3 + 1] - k[1], Q[v * 3 + 2] - k[2]], t = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2];
        const u = Math.min(1, Math.max(0, t / (len + 0.06))), px = d[0] - ax[0] * t, pz = d[2] - ax[2] * t, py = d[1] - ax[1] * t, r = Math.hypot(px, py, pz) || 1e-3;
        const s = (r + style.flare * FLAREK * u * u) / r;
        Q[v * 3] = k[0] + ax[0] * t + px * s; Q[v * 3 + 1] = k[1] + ax[1] * t + py * s; Q[v * 3 + 2] = k[2] + ax[2] * t + pz * s;
      }
    }
  }
  // trouser legs: one line from the seat to the hem. The kit's own leg is wide, and scaled by this body's hips it ballooned; a cap
  // on the shin alone stepped in at the knee (full thigh, 6 cm knee: riding breeches, oversight on board 168). The radius about
  // the leg's axis runs from the seat's own, straight down to the knee, then opens a little to the hem, and the cloth is
  // held to it from both sides near and below the knee. Skirt-boned cloth (dresses, coats) is left alone. ?legcap=0, ?oldleg
  if (!style.skirt && !(typeof location !== 'undefined' && location.search.includes('legcap=0'))) {
    const J = body.joints, jp = (j: number) => [J[j * 3], J[j * 3 + 1], J[j * 3 + 2]];
    for (const [thigh, calf, foot] of [[JI.thigh_l, JI.calf_l, JI.foot_l], [JI.thigh_r, JI.calf_r, JI.foot_r]]) {
      const h = jp(thigh), k = jp(calf), f = jp(foot), sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      const lo = norm(sub(f, k) as [number, number, number]), up = norm(sub(k, h) as [number, number, number]), len = Math.hypot(...sub(f, k)), lenT = Math.hypot(...sub(k, h)), size = Math.min(1.08, Math.max(0.84, len / 0.42));
      const f0 = style.flare ?? 0, rKnee = (OLD_CUT ? LEG.knee : LEG.knee - 0.004) * size, rHem = OLD_CUT ? LEG.hem * size + f0 * 0.5 : (0.074 + f0 * 0.68) * size, // (?oldcut: every kit's hem at 33 cm across)
        rSeat = LEG.seat * size;
      for (let v = 0; v < n; v++) {
        let w = 0, wl = 0; for (let c = 0; c < 4; c++) { const j = g.sj[v * 4 + c], x = g.sw[v * 4 + c] / 255; if (j === calf || j === foot) { w += x; wl += x; } else if (j === thigh) w += x; }
        if (OLD_LEG ? wl < 0.5 : w < 0.6) continue;
        const d = [Q[v * 3] - k[0], Q[v * 3 + 1] - k[1], Q[v * 3 + 2] - k[2]], t0 = d[0] * lo[0] + d[1] * lo[1] + d[2] * lo[2], ax = t0 < 0 && !OLD_LEG ? up : lo, t = t0 < 0 ? d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2] : t0;
        if (t < 0 && OLD_LEG) continue;
        const px = d[0] - ax[0] * t, py = d[1] - ax[1] * t, pz = d[2] - ax[2] * t, r = Math.hypot(px, py, pz) || 1e-3;
        let want = r;
        if (OLD_LEG) { const u = Math.min(1, t / (len + 0.06)); want = Math.min(r, 0.06 + (0.035 + (style.flare ?? 0) * 0.5) * u * u); }
        else if (t >= 0) { const u = Math.min(1, t / (len + 0.06)), c = rKnee + (rHem - rKnee) * Math.pow(u, 1.4); want = Math.max(c * 0.93, Math.min(c, r)); }
        else {
          const u = -t / (lenT * 0.8); if (u >= 1) continue;
          const c = rKnee + (rSeat - rKnee) * u, hold = 1 - Math.min(1, u / 0.45); // (the thigh's own shape comes back above it)
          want = Math.max(r + (Math.max(r, c * 0.93) - r) * hold, 0); want = Math.min(want, c + Math.max(0, r - c) * u * u);
        }
        if (Math.abs(want - r) < 1e-5) continue; const sc = want / r;
        Q[v * 3] = k[0] + ax[0] * t + px * sc; Q[v * 3 + 1] = k[1] + ax[1] * t + py * sc; Q[v * 3 + 2] = k[2] + ax[2] * t + pz * sc;
      }
    }
  }
  // 1974: wide lapels. Per side, each lapel vertex's lateral distance from the roll line (the lapel's
  // innermost point at that height) grows by style.lapel; the free outer edge sweeps out over the
  // front panel and lifts a hair so the two never z-fight. The roll line itself (shared with the
  // front panel) stays put, so nothing tears.
  if (style.lapel && g.role) {
    const cx = body.joints[JI.spine_03 * 3], bin = 0.015;
    for (const side of [-1, 1]) {
      const inner = new Map<number, number>(); let yTop = -Infinity;
      for (let v = 0; v < n; v++) if (g.role[v] === 1 && Math.sign(Q[v * 3] - cx) === side) { const b = Math.round(Q[v * 3 + 1] / bin), d = Math.abs(Q[v * 3] - cx); inner.set(b, Math.min(inner.get(b) ?? Infinity, d)); yTop = Math.max(yTop, Q[v * 3 + 1]); }
      for (let v = 0; v < n; v++) {
        if (g.role[v] !== 1 || Math.sign(Q[v * 3] - cx) !== side) continue;
        const b = Math.round(Q[v * 3 + 1] / bin), i0 = Math.min(inner.get(b) ?? Infinity, inner.get(b - 1) ?? Infinity, inner.get(b + 1) ?? Infinity);
        // the collar beside the neck (top ~10 cm of the island, above the gorge) stays: widened, it stood up off the
        // shoulder as a light flap (Teddy's grey jacket)
        const above = Math.min(1, Math.max(0, (yTop - Q[v * 3 + 1] - 0.05) / 0.05));
        const d = Math.abs(Q[v * 3] - cx), extra = (d - i0) * (style.lapel - 1) * above;
        if (!(extra > 0)) continue;
        Q[v * 3] += side * extra; Q[v * 3 + 2] += 0.002 + extra * 0.08;
      }
    }
  }
  // 1974: a deeper V. The lapels' lower part stretches down over the front panels (the lapel lies on
  // top of them, so its tip sets where the V closes); the collar end stays put.
  if (style.vDepth && g.role) {
    let y0 = Infinity, y1 = -Infinity;
    for (let v = 0; v < n; v++) if (g.role[v] === 1) { y0 = Math.min(y0, Q[v * 3 + 1]); y1 = Math.max(y1, Q[v * 3 + 1]); }
    const mid = y0 + (y1 - y0) * 0.6;
    for (let v = 0; v < n; v++) if (g.role[v] === 1) { const y = Q[v * 3 + 1]; if (y < mid) { const t = (mid - y) / Math.max(1e-3, mid - y0); Q[v * 3 + 1] -= style.vDepth * t; Q[v * 3 + 2] += 0.001 * t; } }
  }
  // 1974: long shirt-collar points. The collar leaves' lower front ends pull down and a little out.
  if (style.collarPoint && g.role) {
    const cx = body.joints[JI.spine_03 * 3];
    let y0 = Infinity, y1 = -Infinity;
    for (let v = 0; v < n; v++) if (g.role[v] === 2) { y0 = Math.min(y0, Q[v * 3 + 1]); y1 = Math.max(y1, Q[v * 3 + 1]); }
    for (let v = 0; v < n; v++) if (g.role[v] === 2) {
      const t = Math.max(0, Math.min(1, (y1 - Q[v * 3 + 1]) / Math.max(1e-3, y1 - y0))) ** 1.5, side = Math.sign(Q[v * 3] - cx);
      Q[v * 3 + 1] -= style.collarPoint * t; Q[v * 3] += side * style.collarPoint * 0.25 * t; Q[v * 3 + 2] += 0.002 * t;
    }
  }
  let pushed = 0, maxPush = 0;
  if (style.legEase) {
    // a coat skirt over trousers: keep legEase clear of the leg surface (smooth radial push about each thigh/shin axis)
    const J = body.joints, jp = (j: number) => [J[j * 3], J[j * 3 + 1], J[j * 3 + 2]];
    const segs = [[JI.thigh_l, JI.calf_l], [JI.calf_l, JI.foot_l], [JI.thigh_r, JI.calf_r], [JI.calf_r, JI.foot_r]];
    const bodyR = segs.map(([a, b]) => { // mean leg radius in 6 bins along the segment, from our body
      const A = jp(a), Bv = jp(b), ax = norm([Bv[0] - A[0], Bv[1] - A[1], Bv[2] - A[2]]), len = Math.hypot(Bv[0] - A[0], Bv[1] - A[1], Bv[2] - A[2]);
      const bins = Array.from({ length: 6 }, () => [] as number[]);
      for (const k of body.ids) { let dw = 0; for (let c = 0; c < 4; c++) if (body.skinJ[k * 4 + c] === a) dw += body.skinW[k * 4 + c]; if (dw < 128) continue;
        const d = [B[k * 3] - A[0], B[k * 3 + 1] - A[1], B[k * 3 + 2] - A[2]], t = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2], bi = Math.floor((t / len) * 6); if (bi < 0 || bi > 5) continue;
        bins[bi].push(Math.hypot(d[0] - ax[0] * t, d[1] - ax[1] * t, d[2] - ax[2] * t)); }
      return { A, ax, len, r: bins.map((x) => (x.length ? Math.max(...x) : 0)) };
    });
    for (let v = 0; v < n; v++) {
      let best = -1, bw = 0;
      segs.forEach(([a], i) => { let w = 0; for (let c = 0; c < 4; c++) if (g.sj[v * 4 + c] === a) w += g.sw[v * 4 + c] / 255; if (w > bw) { bw = w; best = i; } });
      // the coat's hips (pelvis-weighted, below the hip joints): pushed off the nearer thigh too
      if (bw < 0.3) { let pw = 0; for (let c = 0; c < 4; c++) if (g.sj[v * 4 + c] === JI.pelvis || g.sj[v * 4 + c] === JI.spine_01) pw += g.sw[v * 4 + c] / 255;
        const hy = (J[JI.thigh_l * 3 + 1] + J[JI.thigh_r * 3 + 1]) / 2; if (pw > 0.5 && Q[v * 3 + 1] < hy + 0.11) { best = Q[v * 3] > 0 ? 0 : 2; bw = Math.min(1, (hy + 0.13 - Q[v * 3 + 1]) / 0.05); } }
      if (best < 0 || bw < 0.1) continue;
      const S = bodyR[best], d = [Q[v * 3] - S.A[0], Q[v * 3 + 1] - S.A[1], Q[v * 3 + 2] - S.A[2]], t = d[0] * S.ax[0] + d[1] * S.ax[1] + d[2] * S.ax[2];
      const bi = Math.min(5, Math.max(0, Math.floor((t / S.len) * 6))), p = [d[0] - S.ax[0] * t, d[1] - S.ax[1] * t, d[2] - S.ax[2] * t], r = Math.hypot(p[0], p[1], p[2]) || 1e-3;
      const want = S.r[bi] + style.legEase;
      if (r < want) { const f = 1 + ((want - r) / r) * bw; for (let a = 0; a < 3; a++) Q[v * 3 + a] = S.A[a] + S.ax[a] * t + p[a] * f; pushed++; maxPush = Math.max(maxPush, want - r); }
    }
  }
  tag('fit: ease');
  if (style.legEase) {
    // hip band (waist to crotch): clear the trousers' waistband along the body normal
    const J = body.joints, wy = J[JI.spine_01 * 3 + 1] + 0.03, cy = (J[JI.thigh_l * 3 + 1] + J[JI.thigh_r * 3 + 1]) / 2 - 0.08;
    const r = yield* pushOffSteps(Q, body, (v) => { const y = Q[v * 3 + 1]; return y < wy && y > cy ? 0.03 * Math.min(1, (wy - y) / 0.03, (y - cy) / 0.03) : 0; });
    pushed += r.pushed; maxPush = Math.max(maxPush, r.maxPush);
  }
  if (style.torsoEase) {
    const J = body.joints, y0 = J[JI.spine_01 * 3 + 1] - 0.04, y1 = J[JI.neck_01 * 3 + 1] - 0.02;
    const r = yield* pushOffSteps(Q, body, (v) => { const y = Q[v * 3 + 1]; if (y < y0 || y > y1) return 0; let arm = 0; for (let c = 0; c < 4; c++) { const j = g.sj[v * 4 + c]; if (j === JI.upperarm_l || j === JI.upperarm_r || j === JI.lowerarm_l || j === JI.lowerarm_r) arm += g.sw[v * 4 + c] / 255; } return style.torsoEase! * Math.min(1, (y - y0) / 0.04, (y1 - y) / 0.03) * (arm > 0.5 ? 0.7 : 1); });
    pushed += r.pushed; maxPush = Math.max(maxPush, r.maxPush);
  }
  {
    // over the shoulders (neck base to 9 cm below, out from the neck): a strap or yoke lies on the acromion, where the
    // binding's offset is thinnest and the skin came through a sleeveless dress's strap in notches (Odessa, board 111).
    // 4 mm clear, fading out over the band's edges; never pulls in (?noshoulderease)
    const J = body.joints, ny = J[JI.neck_01 * 3 + 1], nx = J[JI.neck_01 * 3], y0 = ny - 0.09, y1 = ny + 0.01;
    if (!(typeof location !== 'undefined' && location.search.includes('noshoulderease'))) {
      const r = yield* pushOffSteps(Q, body, (v) => { const y = Q[v * 3 + 1], ax = Math.abs(Q[v * 3] - nx);
        // a jacket's collar round the back of the neck: the skin came through it by up to 1.6 mm
        if (g.slot && g.slot[v] === 3 && ax > 0.03 && y > ny - 0.03 && y < ny + 0.11 && Q[v * 3 + 2] < body.joints[JI.neck_01 * 3 + 2] + 0.03) return 0.004 * Math.min(1, (ax - 0.03) / 0.008, (ny + 0.11 - y) / 0.02);
        if (y < y0 || y > y1 || ax < 0.05) return 0; return 0.004 * Math.min(1, (y - y0) / 0.02, (y1 - y) / 0.02, (ax - 0.05) / 0.02); });
      pushed += r.pushed; maxPush = Math.max(maxPush, r.maxPush);
    }
  }
  if (performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
  tag('fit: drape');
  if (g.slot && !OLD_TOP) looseTop(Q, g, body);
  if (performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
  if (style.drape) { const r = OLD_TOP ? drapeFront(Q, body, style.drape) : drapeSpan(Q, g, body); pushed += r; }
  if (g.slot && style.close && !OLD_FIT) { tag('fit: close'); yield* closeFitSteps(Q, g, body, style.close); }
  tag('fit: layer');
  if (g.slot && g.off && g.ref && !(globalThis as { __noLayer?: boolean }).__noLayer) { const r = yield* layerPassSteps(Q, g, body.joints[JI.spine_02 * 3 + 1], [body.joints[JI.pelvis * 3], body.joints[JI.pelvis * 3 + 2]]); pushed += r.pushed; maxPush = Math.max(maxPush, r.maxPush); }
  if (performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
  if (g.slot && !OLD_TOP) levelHem(Q, g, body); if (g.slot && style.close && !style.skirt && !OLD_FIT) levelHem(Q, g, body, true); // (a jacket's hem too)
  if (performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
  tag('fit: normals');
  const N = weldedNormals(Q, g.idx, null);
  if (performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
  tag('fit: under');
  const hid = g.slot && !OLD_UNDER ? yield* hideUnderPieceSteps(Q, N, g, body.joints[JI.spine_02 * 3 + 1]) : null, idx = hid?.idx ?? null;
  if (performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
  tag('fit: crease');
  const cf = creaseField(Q, g, body);
  const skin = style.skirt ? skirtSkin(Q, g, body, style.skirt) : undefined;
  return { pos: Q, nrm: N, crease: cf.crease, creaseAxis: cf.axis, skin, idx: idx ?? undefined, follow: hid?.follow, stats: { ms: performance.now() - t0, pushed, maxPush } };
}

/**
 * Generated fold and crease field (the "fold normals" layer): where cloth bunches over a bending
 * joint, ridges run across the bone. Each site: a joint, the bone axis, how far along it the folds
 * reach, and which side of the limb gathers them (inside of the elbow, back of the knee, front of
 * the hip, under the arm). Plus the stacks: sleeve cuffs over the wrist, the trouser break over the shoe.
 * Out: per vertex (strength, signed distance along the axis), turned into ridges in the shader.
 */
function creaseField(Q: Float32Array, g: GarmentAsset, body: FitBody) {
  const n = Q.length / 3, J = body.joints, jp = (j: number) => [J[j * 3], J[j * 3 + 1], J[j * 3 + 2]];
  const out = new Float32Array(n * 2), axis = new Float32Array(n * 4);
  // [joint, axis-to joint, reach (m), side vector (null = all round), strength, limb joints that own the vertices]
  type Site = [number, number, number, number[] | null, number, number[]];
  const sites: Site[] = [];
  for (const s of ['l', 'r'] as const) {
    const L = (k: string) => JI[`${k}_${s}`];
    sites.push([L('lowerarm'), L('hand'), 0.07, [0, 0, 1], 1.0, [L('upperarm'), L('lowerarm')]]); // inside of the elbow
    sites.push([L('hand'), L('lowerarm'), 0.07, null, 0.8, [L('lowerarm'), L('hand')]]); // sleeve stack over the wrist
    if (OLD_FOLDS) sites.push([L('calf'), L('foot'), 0.08, [0, 0, -1], 0.9, [L('thigh'), L('calf')]]); // back of the knee (a ragged lump on a straight leg and a bent one alike: oversight on board 184)
    sites.push([L('foot'), L('calf'), 0.09, [0, 0, 1], 0.9, [L('calf'), L('foot')]]); // trouser break over the shoe
    sites.push([L('thigh'), L('calf'), 0.08, [0, 0, 1], 0.3, [JI.pelvis, L('thigh')]]); // front of the hip
    sites.push([L('upperarm'), L('lowerarm'), 0.06, [0, -1, 0], 0.7, [L('clavicle'), L('upperarm')]]); // under the arm
  }
  sites.push([JI.spine_01, JI.spine_02, 0.06, [0, 0, 1], 0.12, [JI.pelvis, JI.spine_01, JI.spine_02]]); // waist
  for (const [j, to, reach, side, k, owners] of sites) {
    const a = jp(j), b = jp(to), ax = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    for (let v = 0; v < n; v++) {
      let own = 0; for (let c = 0; c < 4; c++) if (owners.includes(g.sj[v * 4 + c])) own += g.sw[v * 4 + c] / 255;
      if (own < 0.3) continue;
      const d = [Q[v * 3] - a[0], Q[v * 3 + 1] - a[1], Q[v * 3 + 2] - a[2]], t = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2];
      const w0 = Math.exp(-((t / reach) ** 2) * 2); if (w0 < 0.05) continue;
      let sideW = 1;
      if (side) { const r = norm([d[0] - ax[0] * t, d[1] - ax[1] * t, d[2] - ax[2] * t]); const f = Math.max(0, r[0] * side[0] + r[1] * side[1] + r[2] * side[2]); sideW = j === JI.calf_l || j === JI.calf_r ? (OLD_FOLDS ? f * 0.8 + 0.2 : f * f) : f * 0.8 + 0.2; }
      // (the knee's folds stay behind it: on the front of a straight leg they read as worms on the cloth. An untucked shirt
      // hangs free of the hip joint: none on its hem. ?oldfolds)
      if (!OLD_FOLDS && g.slot?.[v] === 1 && (j === JI.thigh_l || j === JI.thigh_r)) continue;
      // outerwear (slot 3: coats, jackets) is heavier cloth: no front-of-hip or waist bands across its body (they read
      // as corrugation on the trench and the camel jacket), a gentler share elsewhere
      const outer = g.slot?.[v] === 3, bodySite = j === JI.spine_01 || j === JI.thigh_l || j === JI.thigh_r;
      const st = w0 * sideW * k * Math.min(1, own) * (outer ? (bodySite ? 0 : 0.6) : 1);
      if (st > out[v * 2]) {
        out[v * 2] = st; out[v * 2 + 1] = t + j * 0.37; // offset per site so neighbouring sites don't phase-lock
        // the site's axis and offset, so the shader rebuilds the ring coordinate per pixel from the rest
        // position (an interpolated coordinate has a per-triangle derivative: blocky bands in the bump)
        axis[v * 4] = ax[0]; axis[v * 4 + 1] = ax[1]; axis[v * 4 + 2] = ax[2]; axis[v * 4 + 3] = -(a[0] * ax[0] + a[1] * ax[1] + a[2] * ax[2]) + j * 0.37;
      }
    }
  }
  return { crease: out, axis };
}

const OLD_UNDER = typeof location !== 'undefined' && location.search.includes('oldunder');
/** Trousers under an untucked shirt, or a shirt's tail in the waistband: the few millimetres the layer pass leaves hold at rest, but
 *  the two pieces follow different joints, and a thigh swinging forward brought the trousers' front through the shirt in every
 *  stride. What lies well under the other piece (covered along its normal, there and COVER to every side of it) is never seen:
 *  not drawn. Only kits without a jacket: a coat's front moves and opens. ?oldunder */
const COVER = 0.022, TUCK = 0.015, UNDER_MAX = 0.05;
function* hideUnderPieceSteps(Q: Float32Array, N: Float32Array, g: GarmentAsset, maxY: number): Generator<void, { idx: Uint32Array | null; follow?: FitResult['follow'] }> {
  const S = g.slot!, n = Q.length / 3, I = g.idx, cell = 0.05; let t0 = performance.now(), coat = 0; for (let v = 0; v < n; v++) if (S[v] === 3) coat++;
  const jacket = coat > 100;
  const grid = new Map<number, number[]>(), key = (x: number, y: number, z: number) => (x + 64) * 65536 + (y + 64) * 256 + (z + 64);
  for (let i = 0; i < I.length; i += 3) {
    if ((i & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    const s = S[I[i]]; if ((s !== 1 && s !== 2 && !(jacket && s === 3)) || Math.min(Q[I[i] * 3 + 1], Q[I[i + 1] * 3 + 1], Q[I[i + 2] * 3 + 1]) > maxY + 0.05) continue;
    const lo = [0, 0, 0], hi = [0, 0, 0]; for (let k = 0; k < 3; k++) { const a = Q[I[i] * 3 + k], b = Q[I[i + 1] * 3 + k], c = Q[I[i + 2] * 3 + k]; lo[k] = Math.floor(Math.min(a, b, c) / cell); hi[k] = Math.floor(Math.max(a, b, c) / cell); }
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z), e = grid.get(k); if (e) e.push(i); else grid.set(k, [i]); }
  }
  let hi = -1, hu = 0, hw = 0, hd = 0; // (the spot of the cover last met)
  const over = (s: number, x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    let last = -1;
    for (let t = -0.004; t <= UNDER_MAX + 1e-6; t += 0.018) {
      const k = key(Math.floor((x + dx * t) / cell), Math.floor((y + dy * t) / cell), Math.floor((z + dz * t) / cell)); if (k === last) continue; last = k;
      for (const i of grid.get(k) ?? NONE) {
        if (S[I[i]] === s || (jacket && S[I[i]] < s)) continue; const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (N[a] * dx + N[a + 1] * dy + N[a + 2] * dz < 0.1) continue; // (its lining)
        const e1x = Q[b] - Q[a], e1y = Q[b + 1] - Q[a + 1], e1z = Q[b + 2] - Q[a + 2], e2x = Q[c] - Q[a], e2y = Q[c + 1] - Q[a + 1], e2z = Q[c + 2] - Q[a + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-14) continue;
        const tx = x - Q[a], ty = y - Q[a + 1], tz = z - Q[a + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || u + w > 1) continue;
        const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (d > -0.004 && d < UNDER_MAX) { hi = i; hu = u; hw = w; hd = d; return true; }
      }
    }
    return false;
  };
  const under = new Uint8Array(n), near: number[] = []; let follow: FitResult['follow'];
  for (let v = 0; v < n; v++) {
    if ((v & 63) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    const s = S[v], x = Q[v * 3], y = Q[v * 3 + 1], z = Q[v * 3 + 2]; if ((s !== 1 && s !== 2) || y > maxY) continue;
    const dx = N[v * 3], dy = N[v * 3 + 1], dz = N[v * 3 + 2]; if (!over(s, x, y, z, dx, dy, dz)) continue; const ci = hi, cu = hu, cw = hw, cd = hd;
    const h = Math.sqrt(dx * dx + dz * dz), ax = h > 0.1 ? dz / h : 1, az = h > 0.1 ? -dx / h : 0, bx = dy * az, by = dz * ax - dx * az, bz = -dy * ax;
    let c = 0; if (over(s, x + ax * COVER, y, z + az * COVER, dx, dy, dz)) c++; if (over(s, x - ax * COVER, y, z - az * COVER, dx, dy, dz)) c++;
    if (over(s, x + bx * COVER, y + by * COVER, z + bz * COVER, dx, dy, dz)) c++; if (over(s, x - bx * COVER, y - by * COVER, z - bz * COVER, dx, dy, dz)) c++;
    under[v] = c === 4 || (!OLD_FOLLOW && c === 3) ? 2 : 1;
    // covered cloth that stays drawn moves with what covers it: by its own bones a waistband came through the shirt when its wearer
    // sat down (up to 39 mm; tests/layers.test.ts). ?oldfollow
    if (!OLD_FOLLOW) {
      if (c >= 3) near.push(v, cd - (jacket ? 0.01 : 0.006)); // (and lies close under it: 3 cm further in it swung through where the cloth folds at the hip)
      follow ??= { sj: Uint8Array.from(g.sj), sw: Float32Array.from(g.sw, (q) => q / 255) };
      mixWeights(follow.sj, follow.sw, v, g.sj, g.sw, 1 / 255, [I[ci], I[ci + 1], I[ci + 2]], [1 - cu - cw, cu, cw], c === 4 ? 1 : 0.85 + 0.05 * c);
    }
  }
  for (let q = 0; q < near.length; q += 2) if (near[q + 1] > 0) for (let k = 0; k < 3; k++) Q[near[q] * 3 + k] += N[near[q] * 3 + k] * near[q + 1];
  if (jacket) return { idx: null, follow }; // (a suit's trousers and shirt stay drawn whole under it: an open front shows them)
  const out = new Uint32Array(I.length); let o = 0;
  for (let i = 0; i < I.length; i += 3) { if (under[I[i]] > 1 && under[I[i + 1]] > 1 && under[I[i + 2]] > 1) continue; out[o++] = I[i]; out[o++] = I[i + 1]; out[o++] = I[i + 2]; }
  // (what stays drawn under it, by the outer piece's hem, sits further in: a stride opens and closes that gap)
  for (let v = 0; v < n; v++) if (OLD_FOLLOW && under[v] && S[v] === 2) for (let k = 0; k < 3; k++) Q[v * 3 + k] -= N[v * 3 + k] * TUCK; // (trousers: the skin under them is not drawn; a tucked top would sink into the belly)
  return { idx: o < I.length ? out.slice(0, o) : null, follow };
}
const OLD_FOLLOW = typeof location !== 'undefined' && location.search.includes('oldfollow');
/** vertex v's weights moved by k toward those of a point on a triangle (corners `tri`, shares `at`) of the source arrays */
export function mixWeights(sj: Uint8Array | Uint16Array, sw: Float32Array, v: number, srcJ: ArrayLike<number>, srcW: ArrayLike<number>, scale: number, tri: number[], at: number[], k: number) {
  const m = new Map<number, number>(); for (let c = 0; c < 4; c++) { const w = sw[v * 4 + c] * (1 - k); if (w > 0) m.set(sj[v * 4 + c], (m.get(sj[v * 4 + c]) ?? 0) + w); }
  for (let e = 0; e < 3; e++) for (let c = 0; c < 4; c++) { const w = srcW[tri[e] * 4 + c] * scale * at[e] * k; if (w > 0) m.set(srcJ[tri[e] * 4 + c], (m.get(srcJ[tri[e] * 4 + c]) ?? 0) + w); }
  const top = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((a, x) => a + x[1], 0) || 1; for (let c = 0; c < 4; c++) { sj[v * 4 + c] = top[c]?.[0] ?? 0; sw[v * 4 + c] = (top[c]?.[1] ?? 0) / tot; }
}
const NONE: number[] = [], OLD_CUFFS = typeof location !== 'undefined' && location.search.includes('oldcuffs');

/** Layering across a kit's pieces (waist and hips, below maxY): where a piece was under another in the source (smaller binding offset than the
 *  nearest vertex of a different tint slot within 2.5 cm) but this body's fit put it outside, push it back in along the body
 *  normal to 4 mm under. (Teddy's trouser fly poked through his shirt front at the belly.) Then by majority: where a piece
 *  lies under another at 75% or more of their shared area, the rest of it goes under too, easing out over the
 *  vertices round it (past the outer piece's hem) so it leaves no step (the source offsets are ambiguous at the seat: Teddy's trousers showed through his shirt's
 *  back as a dark notch). ?oldlayer */
/** a 1974 trouser leg's radius (m) at the seat's end of the thigh, the knee and the hem (22 cm across there) */
const LEG = { seat: 0.105, knee: 0.08, hem: 0.092 };
const OLD_CUT = typeof location !== 'undefined' && location.search.includes('oldcut');
const OLD_LEG = typeof location !== 'undefined' && location.search.includes('oldleg');
const OLD_FOLDS = typeof location !== 'undefined' && location.search.includes('oldfolds');
const OLD_LAYER = typeof location !== 'undefined' && location.search.includes('oldlayer');
function* layerPassSteps(Q: Float32Array, g: GarmentAsset, maxY: number, ax0: [number, number]): Generator<void, { pushed: number; maxPush: number }> {
  let t0 = performance.now();
  const n = Q.length / 3, cell = 0.04, grid = new Map<string, number[]>();
  // triangles bucketed by every cell their bounding box touches
  for (let i = 0; i < g.idx.length; i += 3) {
    if ((i & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    const a = g.idx[i], b = g.idx[i + 1], c = g.idx[i + 2]; if (g.slot![a] !== g.slot![b] || g.slot![a] !== g.slot![c]) continue;
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(Q[a * 3 + k], Q[b * 3 + k], Q[c * 3 + k]) / cell)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(Q[a * 3 + k], Q[b * 3 + k], Q[c * 3 + k]) / cell));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = `${x},${y},${z}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
  }
  const offL = (v: number) => Math.hypot(g.off![v * 3], g.off![v * 3 + 1], g.off![v * 3 + 2]);
  let pushed = 0, maxPush = 0;
  const e1 = [0, 0, 0], e2 = [0, 0, 0];
  // the garment's own outward normals (the body vertices under a kit are hidden, and carry no normal)
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  const GN = weldedNormals(Q, g.idx, null);
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  // sweep -1: the vote; 0: by the source offsets, never an outer piece under its inner one (the shirt hem's lining was pushed
  // out through the hem as pale flaps); 1, 2: the rest of an inner piece under its outer one
  const votes = new Map<number, [number, number]>();
  const under = (a: number, b: number) => { const x = votes.get(a * 256 + b); return !!x && x[0] + x[1] >= 40 && x[0] >= 0.75 * (x[0] + x[1]); };
  for (let sweep = OLD_LAYER ? 0 : -1; sweep < (OLD_LAYER ? 1 : 3); sweep++) {
  const need = new Float32Array(sweep > 0 ? n : 0);
  for (let v = 0; v < n; v++) {
    if ((v & 63) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    // waist and hips only: around the collar the pieces fold over each other by design (collar stand, undercollar,
    // shirt collar) and the offset rule tore the back of the neck into jagged patches (Teddy's suit, board 65 follow-up)
    if (Q[v * 3 + 1] > maxY || (g.role && g.role[v])) continue;
    const N = [GN[v * 3], GN[v * 3 + 1], GN[v * 3 + 2]]; if (!N[0] && !N[1] && !N[2]) continue;
    const O = [Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]];
    // the majority rule is for the trunk's outer faces: a lining or a pocket faces in, and pushed 'in' along its own normal it came
    // out through the jacket (the suit's right pocket, 14 of the cast); a cuff at the hip's height is not under the coat's skirt
    if (sweep !== 0 && (Math.abs(O[0] - ax0[0]) > 0.24 || (O[0] - ax0[0]) * N[0] + (O[2] - ax0[1]) * N[2] < 0)) continue;
    const k = `${Math.floor(O[0] / cell)},${Math.floor(O[1] / cell)},${Math.floor(O[2] / cell)}`;
    // signed distance along v's normal to the nearest other piece's surface (+: that piece is outside v)
    let du = Infinity, uOff = 0, uSlot = -1;
    for (const i of grid.get(k) ?? []) {
      const A = g.idx[i], Bv = g.idx[i + 1], C = g.idx[i + 2]; if (g.slot![A] === g.slot![v]) continue;
      for (let q = 0; q < 3; q++) { e1[q] = Q[Bv * 3 + q] - Q[A * 3 + q]; e2[q] = Q[C * 3 + q] - Q[A * 3 + q]; }
      const p = [N[1] * e2[2] - N[2] * e2[1], N[2] * e2[0] - N[0] * e2[2], N[0] * e2[1] - N[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
      if (Math.abs(det) < 1e-12) continue;
      const tv = [O[0] - Q[A * 3], O[1] - Q[A * 3 + 1], O[2] - Q[A * 3 + 2]], uu = (tv[0] * p[0] + tv[1] * p[1] + tv[2] * p[2]) / det; if (uu < 0 || uu > 1) continue;
      const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]], vv = (N[0] * qv[0] + N[1] * qv[1] + N[2] * qv[2]) / det; if (vv < 0 || uu + vv > 1) continue;
      const t = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) / det;
      if (Math.abs(t) > 0.03 || Math.abs(t) >= Math.abs(du)) continue;
      du = t; uSlot = g.slot![A]; uOff = (1 - uu - vv) * offL(A) + uu * offL(Bv) + vv * offL(C);
    }
    if (du === Infinity) continue; // no other piece here
    const s = g.slot![v];
    if (sweep < 0) { const k2 = s * 256 + uSlot, x = votes.get(k2) ?? [0, 0]; x[du > 0 ? 0 : 1]++; votes.set(k2, x); continue; }
    if (sweep) { if (du < 0.007 && under(s, uSlot)) need[v] = 0.007 - du; continue; }
    if (offL(v) >= uOff - 0.002 || under(uSlot, s)) continue; // v wasn't under it in the source
    const over = 0.004 - du; if (over <= 0) continue;
    Q[v * 3] -= N[0] * over; Q[v * 3 + 1] -= N[1] * over; Q[v * 3 + 2] -= N[2] * over;
    pushed++; maxPush = Math.max(maxPush, over);
  }
  if (sweep > 0) {
    // welded (UV splits move together), each push falling off by 0.3 of the distance along the piece's edges
    const at = new Map<string, number>(), id = new Int32Array(n);
    for (let v = 0; v < n; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } const k = `${g.slot![v]},${Math.round(Q[v * 3] * 2e4)},${Math.round(Q[v * 3 + 1] * 2e4)},${Math.round(Q[v * 3 + 2] * 2e4)}`; let w = at.get(k); if (w === undefined) { w = v; at.set(k, w); } id[v] = w; if (need[v] > need[w]) need[w] = need[v]; }
    if (!need.some((x) => x > 0)) break;
    for (let it = 0; it < 6; it++) {
      if (performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
      for (let i = 0; i < g.idx.length; i += 3) for (let e = 0; e < 3; e++) {
        const a = id[g.idx[i + e]], b = id[g.idx[i + (e + 1) % 3]]; if (!need[a] && !need[b]) continue;
        const d = 0.3 * Math.sqrt((Q[a * 3] - Q[b * 3]) ** 2 + (Q[a * 3 + 1] - Q[b * 3 + 1]) ** 2 + (Q[a * 3 + 2] - Q[b * 3 + 2]) ** 2);
        if (need[a] - d > need[b]) need[b] = need[a] - d; else if (need[b] - d > need[a]) need[a] = need[b] - d;
      }
    }
    const P0 = Float32Array.from(Q);
    for (let v = 0; v < n; v++) { const w = id[v], d = need[w]; if (!d) continue; const f = (P0[w * 3] - ax0[0]) * GN[w * 3] + (P0[w * 3 + 2] - ax0[1]) * GN[w * 3 + 2] < 0 ? -d : d; /* (a lining's normal faces in: it goes in with its shell) */ for (let k = 0; k < 3; k++) Q[v * 3 + k] = P0[v * 3 + k] - GN[w * 3 + k] * f; pushed++; maxPush = Math.max(maxPush, d); }
  }
  }
  return { pushed, maxPush };
}

/** Skirt bones: SKIRT_BONES fanned round the hip centre (children of the pelvis; Character drives them).
 *  Loose cloth below the hips moves its leg weights onto the two nearest skirt bones by angle, fading in
 *  over the first 15 cm below the hip joints, so a hem follows the forward knee without splitting between the legs. */
/** the skirt hangs from above the hip joints (waist side), so every weighted vertex is below its pivot and swings out, never in */
export const SKIRT_BONES = 12, SKIRT_SAMPLES = 6, SKIRT_PIVOT_UP = 0.07;
const SKIRT_MIN = Number((globalThis as { process?: { env: Record<string, string> } }).process?.env.SKIRT_MIN ?? 0.7);
/** the skirt bones' directions round the hips (radians from the front, rising): evenly spread, or where the legs push */
export const evenDirs = (B: number) => Array.from({ length: B }, (_, k) => (k / B) * Math.PI * 2);
/** a direction as a position among the bones: 2.3 lies 30% of the way from bone 2 to bone 3 */
export function skirtCoord(x: number, z: number, dirs: number[]) {
  const B = dirs.length, a = (Math.atan2(x, z) - dirs[0] + Math.PI * 4) % (Math.PI * 2);
  for (let k = 0; k < B; k++) { const lo = dirs[k] - dirs[0], hi = k + 1 < B ? dirs[k + 1] - dirs[0] : Math.PI * 2; if (a <= hi) return (k + Math.max(0, a - lo) / (hi - lo)) % B; }
  return 0;
}
/** B: how many bones round the hem (build/skirtRig.ts: fewer, for skirts in the body's own mesh) */
export function skirtSkin(Q: Float32Array, g: GarmentAsset, body: FitBody, share: number, B = SKIRT_BONES, minShare = SKIRT_MIN, dirs = evenDirs(B), /** only cloth of this slot swings (a coat, not the trousers in it) */ slot = 0) {
  const n = Q.length / 3, J = body.joints, NJ = JOINTS.length, draped = !!g.meta?.hang;
  const hipY = (J[JI.thigh_l * 3 + 1] + J[JI.thigh_r * 3 + 1]) / 2, px = J[JI.pelvis * 3], pz = J[JI.pelvis * 3 + 2];
  // below the hips the skirt bones take the legs' and the hips' share (pelvis, lower spine) alike: a hem vertex half on the
  // pelvis next to one fully on a swung skirt bone shears; skirt bones are the pelvis's children, so nothing is lost. Arms stay.
  const legs = new Set([JI.thigh_l, JI.thigh_r, JI.calf_l, JI.calf_r, JI.foot_l, JI.foot_r, JI.pelvis, JI.spine_01, JI.root]);
  let low = Infinity; if (slot) for (let v = 0; v < n; v++) if (g.slot![v] === slot && Math.abs(Q[v * 3] - px) < 0.26) low = Math.min(low, Q[v * 3 + 1]);
  const short = hipY - low < 0.34; // (a jacket, not a coat)
  const sj = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const acc = new Map<number, number>();
    let legW = 0, wl = 0, wr = 0;
    for (let c = 0; c < 4; c++) {
      const j = g.sj[v * 4 + c], w = g.sw[v * 4 + c] / 255; if (!w) continue;
      if (legs.has(j)) legW += w; else acc.set(j, (acc.get(j) ?? 0) + w);
      if (j === JI.thigh_l || j === JI.calf_l) wl += w; else if (j === JI.thigh_r || j === JI.calf_r) wr += w;
    }
    // cloth over one leg may follow that leg (it moves with it, and can't be passed through); cloth bridging the legs
    // (weights split left/right: the centre front and back, where LBS tears) goes to the skirt bones
    const bridge = wl + wr > 0.05 ? 1 - Math.abs(wl - wr) / (wl + wr) : 1;
    // (a draped skirt says it by its weights: cloth on the pelvis is skirt, slacks under a coat are the legs' own)
    // (a jacket is short: drawn out over a skirt's 15 cm, its hem took hardly half the swing and the thigh came through the front)
    const h = slot && !OLD_HANG && short ? Math.min(1, Math.max(0, (hipY + SKIRT_PIVOT_UP - Q[v * 3 + 1]) / 0.13)) : draped && wl + wr > 0.05 ? 0 : Math.min(1, Math.max(0, (hipY + 0.02 - Q[v * 3 + 1]) / 0.15)) * share * (minShare + (1 - minShare) * Math.sqrt(bridge));
    if (slot && g.slot![v] !== slot && g.hung?.[v] !== 3) { for (let c = 0; c < 4; c++) { sj[v * 4 + c] = g.sj[v * 4 + c]; sw[v * 4 + c] = g.sw[v * 4 + c] / 255; } continue; }
    if (legW > 0) {
      // the leg share that stays (tight cloth, the top of the skirt) keeps the original leg weights
      if (h < 1) for (let c = 0; c < 4; c++) { const j = g.sj[v * 4 + c], w = g.sw[v * 4 + c] / 255; if (w && legs.has(j)) acc.set(j, (acc.get(j) ?? 0) + w * (1 - h)); }
      if (h > 0) {
        const a = skirtCoord(Q[v * 3] - px, Q[v * 3 + 2] - pz, dirs), b0 = Math.floor(a) % B, f = a - Math.floor(a);
        acc.set(NJ + b0, (acc.get(NJ + b0) ?? 0) + legW * h * (1 - f));
        acc.set(NJ + (b0 + 1) % B, (acc.get(NJ + (b0 + 1) % B) ?? 0) + legW * h * f);
      }
    }
    const top = [...acc].sort((x, y) => y[1] - x[1]).slice(0, 4), tw = top.reduce((s2, x) => s2 + x[1], 0) || 1;
    top.forEach(([j, w], c) => { sj[v * 4 + c] = j; sw[v * 4 + c] = w / tw; });
  }
  // the cloth's radius round the pivot axis, per bone direction, at SKIRT_SAMPLES heights from the hip joints down to the
  // hem (a leg pushes the cloth only once it reaches it). No cloth at a height that way (an open coat front, below a short
  // hem): 9, the leg is free there.
  let hemY = hipY; for (let v = 0; v < n; v++) if (sj[v * 4] >= NJ && Q[v * 3 + 1] < hemY) hemY = Q[v * 3 + 1];
  const inner = minShare >= 1; // (skirts in the body's mesh: the folds' inner side, a gathered skirt's mean radius let the leg cross them)
  const heights = new Float32Array(SKIRT_SAMPLES), radius = new Float32Array(B * SKIRT_SAMPLES);
  // (a draped kit's cloth is few, large triangles: points spread over them, or whole directions had no cloth and the knee came through)
  let C = Q, m = n, isC = (v: number) => sj[v * 4] >= NJ && (!slot || g.slot![v] === slot);
  if (draped || (g as { spread?: boolean }).spread) {
    const o: number[] = []; for (let i = 0; i < g.idx.length; i += 3) { const a = g.idx[i], b = g.idx[i + 1], c = g.idx[i + 2]; if (sj[a * 4] < NJ || sj[b * 4] < NJ || sj[c * 4] < NJ) continue; for (let u = 0; u <= 4; u++) for (let w = 0; w <= 4 - u; w++) for (let k = 0; k < 3; k++) o.push((Q[a * 3 + k] * u + Q[b * 3 + k] * w + Q[c * 3 + k] * (4 - u - w)) / 4); }
    C = Float32Array.from(o); m = o.length / 3; isC = () => true;
  }
  for (let s2 = 0; s2 < SKIRT_SAMPLES; s2++) {
    const y = (heights[s2] = hipY + (hemY - hipY) * (s2 + 0.5) / SKIRT_SAMPLES), cnt = new Float32Array(B), lists: number[][] = Array.from({ length: B }, () => []);
    for (let v = 0; v < m; v++) {
      if (Math.abs(C[v * 3 + 1] - y) > 0.03 || !isC(v)) continue;
      // the cloth's radius along each bone's direction: the mean over the cloth within ±12° of it
      const dx = C[v * 3] - px, dz = C[v * 3 + 2] - pz;
      const a = skirtCoord(dx, dz, dirs), k = Math.round(a) % B;
      if (Math.abs(a - Math.round(a)) > 0.27) continue;
      radius[s2 * B + k] += Math.hypot(dx, dz); cnt[k]++; if (inner) lists[k].push(Math.hypot(dx, dz));
    }
    if (inner) lists.forEach((l, k) => { if (l.length) { l.sort((a, b) => a - b); radius[s2 * B + k] = l[Math.floor(l.length * 0.15)] * cnt[k]; } });
    for (let k = 0; k < B; k++) radius[s2 * B + k] = cnt[k] ? radius[s2 * B + k] / cnt[k] - (slot ? 0.04 : 0) : 9; // (a coat over trousers: the leg reaches it a trouser's width sooner)
  }
  // (near the hips a draped skirt is still the pelvis's own cloth: the first height it has counts from the top, else clearLeg took it for none)
  if (draped || (g as { spread?: boolean }).spread) for (let k = 0; k < B; k++) { let f = 0; while (f < SKIRT_SAMPLES && radius[f * B + k] === 9) f++; if (f < SKIRT_SAMPLES) for (let s2 = 0; s2 < f; s2++) radius[s2 * B + k] = radius[f * B + k]; }
  // collision points: our body's surface under the skirt (legs and seat), one per 3 cm cell, each carried by its main joint
  const dense = minShare >= 1, pts: number[] = [], ptsJ: number[] = [], cells = new Set<string>(), carry = new Set([JI.thigh_l, JI.thigh_r, JI.calf_l, JI.calf_r, JI.pelvis]);
  for (const k of body.ids) {
    // (dense, skirts in the body's mesh: the knee's points, shared by thigh and calf, and the leg below the hem, which a bent
    // knee lifts into the cloth)
    const y = body.pos[k * 3 + 1]; if (y > hipY - 0.01 || y < hemY - (g.hung ? 0.3 : dense ? 0.16 : 0.02)) continue;
    let bj = -1, bw = 0; for (let c = 0; c < 4; c++) { const w = body.skinW[k * 4 + c]; if (w > bw) { bw = w; bj = body.skinJ[k * 4 + c]; } }
    if (!carry.has(bj) || bw < (dense ? 80 : 128)) continue;
    const key = `${Math.floor(body.pos[k * 3] / 0.03)},${Math.floor(y / 0.03)},${Math.floor(body.pos[k * 3 + 2] / 0.03)}`;
    if (cells.has(key)) continue; cells.add(key);
    pts.push(body.pos[k * 3], y, body.pos[k * 3 + 2]); ptsJ.push(bj);
  }
  return { jacket: !!slot && !OLD_HANG && hipY - hemY < 0.34, nj: NJ, dirs, sj, sw, pivot: [px, hipY + SKIRT_PIVOT_UP, pz] as [number, number, number], bones: B, radius, heights, pts: Float32Array.from(pts), ptsJ: Uint8Array.from(ptsJ) };
}

/** push vertices out along the nearest body vertex's normal until they clear it by ease(v) */
function* pushOffSteps(Q: Float32Array, body: FitBody, ease: (v: number) => number): Generator<void, { pushed: number; maxPush: number }> {
  let t0 = performance.now(), i0 = 0;
  const cell = 0.04, grid = new Map<string, number[]>(), B = body.pos;
  for (const k of body.ids) {
    if ((i0++ & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } const kk = `${Math.floor(B[k * 3] / cell)},${Math.floor(B[k * 3 + 1] / cell)},${Math.floor(B[k * 3 + 2] / cell)}`; let a = grid.get(kk); if (!a) grid.set(kk, (a = [])); a.push(k); }
  let pushed = 0, maxPush = 0;
  for (let v = 0; v < Q.length / 3; v++) {
    if ((v & 127) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    const e = ease(v); if (e <= 0) continue;
    const x = Q[v * 3], y = Q[v * 3 + 1], z = Q[v * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    let best = -1, bd = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const k of grid.get(`${cx + a},${cy + b},${cz + c}`) ?? []) { const d = (B[k * 3] - x) ** 2 + (B[k * 3 + 1] - y) ** 2 + (B[k * 3 + 2] - z) ** 2; if (d < bd) { bd = d; best = k; } }
    if (best < 0) continue;
    const nx = body.nrm[best * 3], ny = body.nrm[best * 3 + 1], nz = body.nrm[best * 3 + 2];
    const d = (x - B[best * 3]) * nx + (y - B[best * 3 + 1]) * ny + (z - B[best * 3 + 2]) * nz;
    if (d < e) { const p = e - d; Q[v * 3] += nx * p; Q[v * 3 + 1] += ny * p; Q[v * 3 + 2] += nz * p; pushed++; maxPush = Math.max(maxPush, p); }
  }
  return { pushed, maxPush };
}

/** vertex normals welded across UV seams (same position); keeps the source's hard edges when given */
function weldedNormals(Q: Float32Array, idx: ArrayLike<number>, src: Int8Array | null) {
  const n = Q.length / 3, weld = new Map<string, number>(), wid = new Int32Array(n);
  for (let v = 0; v < n; v++) { const k = `${Math.round(Q[v * 3] * 2e3)},${Math.round(Q[v * 3 + 1] * 2e3)},${Math.round(Q[v * 3 + 2] * 2e3)}`; let w = weld.get(k); if (w === undefined) { w = weld.size; weld.set(k, w); } wid[v] = w; }
  const acc = new Float64Array(weld.size * 3);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const e1 = [Q[b * 3] - Q[a * 3], Q[b * 3 + 1] - Q[a * 3 + 1], Q[b * 3 + 2] - Q[a * 3 + 2]], e2 = [Q[c * 3] - Q[a * 3], Q[c * 3 + 1] - Q[a * 3 + 1], Q[c * 3 + 2] - Q[a * 3 + 2]];
    const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    for (const v of [a, b, c]) { const w = wid[v]; acc[w * 3] += fn[0]; acc[w * 3 + 1] += fn[1]; acc[w * 3 + 2] += fn[2]; }
  }
  const N = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const w = wid[v]; let nx = acc[w * 3], ny = acc[w * 3 + 1], nz = acc[w * 3 + 2];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (src) { const ox = src[v * 3] / 127, oy = src[v * 3 + 1] / 127, oz = src[v * 3 + 2] / 127; if (nx * ox + ny * oy + nz * oz < 0.5) { nx = ox; ny = oy; nz = oz; } }
    N[v * 3] = nx; N[v * 3 + 1] = ny; N[v * 3 + 2] = nz;
  }
  // cloth folded back on itself: its two faces cancel to a normal of no length, which shades pure black (slits on jackets, by the buttons and at
  // the armpits). Such a point takes its neighbours'
  const dead = (v: number) => N[v * 3] * N[v * 3] + N[v * 3 + 1] * N[v * 3 + 1] + N[v * 3 + 2] * N[v * 3 + 2] < 0.25;
  let any = false; for (let i = 0; i < idx.length && !any; i++) any = dead(idx[i]);
  for (let pass = 0; any && pass < 3; pass++) {
    const sum = new Map<number, [number, number, number]>(); any = false;
    for (let i = 0; i < idx.length; i += 3) for (let c = 0; c < 3; c++) { const v = idx[i + c]; if (!dead(v)) continue; const w = wid[v], q = sum.get(w) ?? [0, 0, 0]; for (const u of [idx[i + (c + 1) % 3], idx[i + (c + 2) % 3]]) if (!dead(u)) { q[0] += N[u * 3]; q[1] += N[u * 3 + 1]; q[2] += N[u * 3 + 2]; } sum.set(w, q); }
    for (let v = 0; v < n; v++) { const q = sum.get(wid[v]); if (!q || !dead(v)) continue; const l = Math.hypot(...q); if (l > 0.05) { N[v * 3] = q[0] / l; N[v * 3 + 1] = q[1] / l; N[v * 3 + 2] = q[2] / l; } else if (pass === 2) N[v * 3 + 2] = 1; else any = true; }
  }
  return N;
}

const OLD_FIT = typeof location !== 'undefined' && location.search.includes('oldfit');
/** how far cloth stands off the body after closeFitSteps, by region (m): shirt, jacket (over its shirt) */
const EASE = {
  1: { shoulder: 0.004, cap: 0.006, arm: 0.007, cuff: 0.008, chest: 0.009, waist: 0.015 },
  3: { shoulder: 0.007, cap: 0.007, arm: 0.010, cuff: 0.012, chest: 0.015, waist: 0.02 },
} as const;
/**
 * A tailor's fit for shirts and jackets (oversight: shoulders like balloons, sleeves twice the arm). The kits were cut for other
 * bodies and keep their own offsets: Teddy's shirt stood 21 mm off his chest all round and 15-20 mm off his arms, Nick's jacket up to
 * 57 mm. Cloth further out than the region's ease comes in along the body's normal and keeps a quarter of what it had beyond it, so
 * its folds survive; nothing is pushed out. Lapels, collar and buttons go with the panel under them. The move is smoothed over the
 * cloth, so panels stay fair. Nothing at the neck, and it fades out below the hip joints (a jacket's skirt hangs). (?oldfit)
 */
function* closeFitSteps(Q: Float32Array, g: GarmentAsset, body: FitBody, share: number): Generator<void> {
  let tS = performance.now();
  const n = Q.length / 3, B = body.pos, BN = body.nrm, J = body.joints, sl = g.slot!, jy = (j: number) => J[j * 3 + 1], sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ARM = new Set([JI.upperarm_l, JI.upperarm_r, JI.lowerarm_l, JI.lowerarm_r, JI.hand_l, JI.hand_r]), armOf = (sj: ArrayLike<number>, sw: ArrayLike<number>, v: number, fore = false) => { let w = 0; for (let c = 0; c < 4; c++) { const j = sj[v * 4 + c]; if (fore ? j === JI.lowerarm_l || j === JI.lowerarm_r || j === JI.hand_l || j === JI.hand_r : ARM.has(j)) w += sw[v * 4 + c] / 255; } return w; };
  const cell = 0.05, key = (x: number, y: number, z: number) => (Math.floor(x / cell) + 64) * 65536 + (Math.floor(y / cell) + 64) * 256 + Math.floor(z / cell) + 64;
  const grid = new Map<number, number[]>(), bArm = new Map<number, number>();
  for (const k of body.ids) { const kk = key(B[k * 3], B[k * 3 + 1], B[k * 3 + 2]); (grid.get(kk) ?? grid.set(kk, []).get(kk)!).push(k); bArm.set(k, armOf(body.skinJ, body.skinW, k)); }
  if (performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
  // welded vertices, so a seam's two sides move as one
  const weld = new Map<string, number>(), id = new Int32Array(n).fill(-1), first: number[] = [];
  for (let v = 0; v < n; v++) if (sl[v] !== 2) { const s = `${Math.round(Q[v * 3] * 5e3)},${Math.round(Q[v * 3 + 1] * 5e3)},${Math.round(Q[v * 3 + 2] * 5e3)},${sl[v]}`; let w = weld.get(s); if (w === undefined) { w = first.length; first.push(v); weld.set(s, w); } id[v] = w; }
  const M = first.length, D = new Float32Array(M * 3), own = new Uint8Array(M);
  // (buttons, flaps, a pocket's welt: small parts sewn on ride with the cloth under them; fitted by themselves they sank into it)
  const up0 = new Int32Array(M).map((_, i) => i), root = (x: number) => { while (up0[x] !== x) x = up0[x] = up0[up0[x]]; return x; }, size = new Int32Array(M);
  for (let i = 0; i < g.idx.length; i += 3) for (let c = 1; c < 3; c++) { const p = id[g.idx[i]], q = id[g.idx[i + c]]; if (p >= 0 && q >= 0) up0[root(p)] = root(q); }
  for (let w = 0; w < M; w++) size[root(w)]++;
  const ny = jy(JI.neck_01), nx = J[JI.neck_01 * 3], hipY = jy(JI.thigh_l), waistY = jy(JI.spine_01), chestY = jy(JI.spine_02);
  for (let w = 0; w < M; w++) {
    if ((w & 63) === 0 && performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
    const v = first[w], E = EASE[sl[v] as 1 | 3]; if (!E || (g.role && g.role[v]) || size[root(w)] < 150) continue;
    const x = Q[v * 3], y = Q[v * 3 + 1], z = Q[v * 3 + 2], a = armOf(g.sj, g.sw, v), fore = armOf(g.sj, g.sw, v, true);
    let bk = -1, bd = 0.0121;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) for (const b of grid.get(key(x + i * cell, y + j * cell, z + k * cell)) ?? []) {
      const d = (B[b * 3] - x) ** 2 + (B[b * 3 + 1] - y) ** 2 + (B[b * 3 + 2] - z) ** 2; if (d >= bd) continue;
      const ba = bArm.get(b)!; if ((a > 0.75 && ba < 0.3) || (a < 0.25 && ba > 0.7)) continue; // (a sleeve against the arm, the body of the shirt against the trunk)
      bd = d; bk = b;
    }
    if (bk < 0) continue; own[w] = 1;
    const Nx = BN[bk * 3], Ny = BN[bk * 3 + 1], Nz = BN[bk * 3 + 2], d = (x - B[bk * 3]) * Nx + (y - B[bk * 3 + 1]) * Ny + (z - B[bk * 3 + 2]) * Nz;
    const up = sm(chestY + 0.06, ny - 0.03, y) * sm(0.07, 0.12, Math.abs(x - nx)), torso = E.chest + (E.shoulder - E.chest) * up + (E.waist - E.chest) * sm(chestY, waistY, y), sleeve = E.arm + (E.cuff - E.arm) * fore, cap = 4 * a * (1 - a);
    const e = (torso * (1 - a) + sleeve * a) * (1 - cap) + E.cap * cap;
    if (d <= e) continue;
    // (free at the neck, where the collar stands; and below the hips)
    const k = share * (d - e) * (0.75 + 0.15 * a) * (1 - sm(ny - 0.03, ny + 0.01, y) * (1 - a) * sm(0.1, 0.07, Math.abs(x - nx))) * sm(hipY - 0.12, hipY + 0.06, a > 0.5 ? 9 : y);
    D[w * 3] = -Nx * k; D[w * 3 + 1] = -Ny * k; D[w * 3 + 2] = -Nz * k;
  }
  // lapels, collar leaves, pockets, buttons: the mean move of the nearest panel
  const loose: number[] = [], pan = new Map<number, number[]>();
  for (let w = 0; w < M; w++) { if (own[w]) { const v = first[w], kk = key(Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]); (pan.get(kk) ?? pan.set(kk, []).get(kk)!).push(w); } else loose.push(w); }
  for (const w of loose) {
    if (performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
    const v = first[w], x = Q[v * 3], y = Q[v * 3 + 1], z = Q[v * 3 + 2]; let sw = 0; const s = [0, 0, 0];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const p of pan.get(key(x + i * cell, y + j * cell, z + k * cell)) ?? []) { const q = first[p], d = (Q[q * 3] - x) ** 2 + (Q[q * 3 + 1] - y) ** 2 + (Q[q * 3 + 2] - z) ** 2, k2 = 1 / (d + 1e-5) ** 2; for (let c = 0; c < 3; c++) s[c] += D[p * 3 + c] * k2; sw += k2; }
    if (sw) for (let c = 0; c < 3; c++) D[w * 3 + c] = s[c] / sw;
  }
  // smoothed over the cloth
  const ed = new Set<number>(); for (let i = 0; i < g.idx.length; i += 3) for (let c = 0; c < 3; c++) { const a = id[g.idx[i + c]], b = id[g.idx[i + (c + 1) % 3]]; if (a >= 0 && b >= 0 && a !== b) ed.add(a < b ? a * M + b : b * M + a); }
  const EA = Int32Array.from([...ed].flatMap((e) => [Math.floor(e / M), e % M])), deg = new Float32Array(M); for (const w of EA) deg[w]++;
  for (let it = 0; it < 8; it++) {
    if (performance.now() - tS > SLICE_MS) { yield; tS = performance.now(); }
    const S = new Float32Array(M * 3); for (let i = 0; i < EA.length; i += 2) for (let c = 0; c < 3; c++) { S[EA[i] * 3 + c] += D[EA[i + 1] * 3 + c]; S[EA[i + 1] * 3 + c] += D[EA[i] * 3 + c]; }
    for (let w = 0; w < M; w++) if (deg[w]) for (let c = 0; c < 3; c++) D[w * 3 + c] = 0.4 * D[w * 3 + c] + (0.6 * S[w * 3 + c]) / deg[w];
  }
  for (let v = 0; v < n; v++) { const w = id[v]; if (w >= 0) for (let c = 0; c < 3; c++) Q[v * 3 + c] += D[w * 3 + c]; }
}

/** ?oldtop: kit tops as they were (body-tight, the bust's own shape under them) */
const OLD_TOP = typeof location !== 'undefined' && location.search.includes('oldtop');
/**
 * A top worn on its own (no jacket over it) hangs loose: the kit's cloth lay 2-4 mm off the skin all over, so knits and tees read
 * as body paint (oversight on the first street view). The cloth moves out along its own normals, which keeps its smoothness:
 * about 9 mm round the chest and back, blousing to about 16 mm just above the waist, 5 mm on the sleeves; nothing at the neckline
 * and the hem, which stay on the neck and in or over the waistband.
 */
function looseTop(Q: Float32Array, g: GarmentAsset, body: FitBody) {
  const n = Q.length / 3, sl = g.slot!, J = body.joints, ny = J[JI.neck_01 * 3 + 1];
  let top = false, hem = Infinity; let coat = 0; for (let v = 0; v < n; v++) { if (sl[v] === 3) coat++; if (sl[v] === 1) top = true; }
  if (!top || coat > 100) return; // (a few faces there are a wristwatch)
  const arm = (v: number) => { let w = 0; for (let c = 0; c < 4; c++) { const j = g.sj[v * 4 + c]; if (j === JI.upperarm_l || j === JI.upperarm_r || j === JI.lowerarm_l || j === JI.lowerarm_r) w += g.sw[v * 4 + c] / 255; } return w; };
  const A = new Float32Array(n); for (let v = 0; v < n; v++) if (sl[v] === 1) { A[v] = arm(v); if (A[v] < 0.2) hem = Math.min(hem, Q[v * 3 + 1]); }
  const N = weldedNormals(Q, g.idx, null), sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // (only a tucked or waist-length top blouses: a tee worn out hangs straight past the waist to its hem, and a dress runs on into its skirt)
  const waist = J[JI.spine_01 * 3 + 1] + 0.02, short = hem > waist - 0.1, blouse = short || hem > J[JI.thigh_l * 3 + 1] - 0.15 ? hem : waist;
  const jp = (j: number) => [J[j * 3], J[j * 3 + 1], J[j * 3 + 2]], tx = J[JI.spine_02 * 3], tz = J[JI.spine_02 * 3 + 2];
  const SEG = (['l', 'r'] as const).flatMap((s) => [[jp(JI[`upperarm_${s}`]), jp(JI[`lowerarm_${s}`])], [jp(JI[`lowerarm_${s}`]), jp(JI[`hand_${s}`])]]);
  for (let v = 0; v < n; v++) {
    if (sl[v] !== 1 || (g.role && g.role[v])) continue;
    const y = Q[v * 3 + 1], a = A[v];
    const torso = 0.009 * sm(ny - 0.02, ny - 0.12, y) * sm(blouse, blouse + 0.04, y) + (short ? 0.006 : 0) * Math.exp(-(((y - blouse - 0.06) / 0.035) ** 2));
    const e = torso * (1 - a) + 0.005 * a;
    // outward from the trunk or the arm, whichever way the cloth faces: a turned cuff's lining went into the arm
    let ox = Q[v * 3] - tx, oy = 0, oz = Q[v * 3 + 2] - tz;
    if (a > 0.5) { let bd = Infinity; const sd = Q[v * 3] > tx ? 0 : 2; for (let s = sd; s < sd + 2; s++) { const [p, q] = SEG[s], ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], wx = Q[v * 3] - p[0], wy = y - p[1], wz = Q[v * 3 + 2] - p[2], t = Math.min(1, Math.max(0, (wx * ax + wy * ay + wz * az) / (ax * ax + ay * ay + az * az))), dx = wx - ax * t, dy = wy - ay * t, dz = wz - az * t, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; ox = dx; oy = dy; oz = dz; } } }
    const k = N[v * 3] * ox + N[v * 3 + 1] * oy + N[v * 3 + 2] * oz < 0 ? -e : e;
    for (let c = 0; c < 3; c++) Q[v * 3 + c] += N[v * 3 + c] * k;
  }
}

/**
 * A top's cut edges round the hips (the hem, and the rib sewn over it) run level and smooth: each hem vertex rides its own
 * triangle of the body, and on a fuller body they came out as scallops 1 cm deep. The edge loops are relaxed along themselves and
 * the cloth within 4 cm goes with them.
 */
function levelHem(Q: Float32Array, g: GarmentAsset, body: FitBody, jacket = false) {
  const n = Q.length / 3, sl = g.slot!, maxY = body.joints[JI.spine_01 * 3 + 1] + 0.04, px = body.joints[JI.pelvis * 3];
  let coat = 0; for (let v = 0; v < n; v++) if (sl[v] === 3) coat++; if (coat > 100 && !jacket) return;
  const near = (v: number) => sl[v] === (jacket ? 3 : 1) && Q[v * 3 + 1] < maxY && (TORSO.has(g.sj[v * 4]) || g.sj[v * 4] === JI.thigh_l || g.sj[v * 4] === JI.thigh_r) && Math.abs(Q[v * 3] - px) < 0.3, weld = new Map<string, number>(), id = new Int32Array(n).fill(-1), V: number[][] = [];
  for (let v = 0; v < n; v++) if (near(v)) { const s = `${Math.round(Q[v * 3] * 5e3)},${Math.round(Q[v * 3 + 1] * 5e3)},${Math.round(Q[v * 3 + 2] * 5e3)}`; let w = weld.get(s); if (w === undefined) { w = V.length; V.push([]); weld.set(s, w); } id[v] = w; V[w].push(v); }
  if (!V.length) return;
  const cut = new Map<number, [number, number] | null>(), M = V.length;
  for (let i = 0; i < g.idx.length; i += 3) for (let c = 0; c < 3; c++) { const a = id[g.idx[i + c]], b = id[g.idx[i + (c + 1) % 3]]; if (a < 0 || b < 0 || a === b) continue; const k = a < b ? a * M + b : b * M + a; cut.set(k, cut.has(k) ? null : [a, b]); }
  const nb = new Map<number, number[]>(); for (const e of cut.values()) if (e) { (nb.get(e[0]) ?? nb.set(e[0], []).get(e[0])!).push(e[1]); (nb.get(e[1]) ?? nb.set(e[1], []).get(e[1])!).push(e[0]); }
  // (only where both neighbours are on the loop: the loop's ends at the region's rim stay)
  const P = V.map((vs) => [Q[vs[0] * 3], Q[vs[0] * 3 + 1], Q[vs[0] * 3 + 2]]), P0 = P.map((p) => p.slice());
  for (let it = 0; it < 24; it++) { const f = it % 2 ? -0.52 : 0.5, mv: [number, number, number, number][] = []; for (const [w, ns] of nb) if (ns.length === 2) { const a = P[ns[0]], b = P[ns[1]], p = P[w]; mv.push([w, ((a[0] + b[0]) / 2 - p[0]) * f, ((a[1] + b[1]) / 2 - p[1]) * f, ((a[2] + b[2]) / 2 - p[2]) * f]); } for (const [w, x, y, z] of mv) { P[w][0] += x; P[w][1] += y; P[w][2] += z; } }
  const E = [...nb.keys()].map((w) => ({ w, d: [0, 1, 2].map((c) => Math.max(-0.015, Math.min(0.015, P[w][c] - P0[w][c]))) }));
  for (let w = 0; w < M; w++) {
    const p = P0[w]; let sw = 0, bd = 0.04; const d = [0, 0, 0];
    if (nb.has(w)) { const e = E.find((x) => x.w === w)!; for (let c = 0; c < 3; c++) d[c] = e.d[c]; sw = 1; bd = 0; }
    else for (const e of E) { const q = P0[e.w], r = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (r > 0.04) continue; const k = 1 / (r * r + 1e-6); for (let c = 0; c < 3; c++) d[c] += e.d[c] * k; sw += k; bd = Math.min(bd, r); }
    if (!sw) continue; const f = (1 - bd / 0.04) / sw; for (const v of V[w]) for (let c = 0; c < 3; c++) Q[v * 3 + c] += d[c] * f;
  }
}

/**
 * The front of a woman's top (style.drape): cloth over a 1974 soft-cup bra. The kit printed the bare body's bust, two points with
 * a tuck under each. The front's depth is read as a height field (cloth and body, whichever is further out), low-passed so no
 * point survives, bridged across between the breasts, and below the fullest line it falls almost straight. The cloth then takes
 * that surface: out where it hung in, in by up to 14 mm where a point stood proud (the skin under it is hidden).
 */
function drapeSpan(Q: Float32Array, g: GarmentAsset, body: FitBody): number {
  const J = body.joints, B = body.pos, cx = J[JI.spine_02 * 3], cz = J[JI.spine_02 * 3 + 2], n = Q.length / 3;
  // the cloth's distance from the spine by angle and height (cells of about 1 cm)
  const y0 = J[JI.spine_01 * 3 + 1] - 0.02, y1 = J[JI.spine_03 * 3 + 1] + 0.1, C = 0.01, DA = 0.07, AW = 1.47;
  const nx = Math.round((2 * AW) / DA) + 1, nyy = Math.round((y1 - y0) / C) + 1, NO = -1e3, mid = (nx - 1) / 2;
  let H = new Float32Array(nx * nyy).fill(NO);
  // (everything that is not torso: the arms, and the hands hanging beside the hips)
  const armW = (sj: ArrayLike<number>, sw: ArrayLike<number>, v: number) => { let w = 0, all = 0; for (let c = 0; c < 4; c++) { const j = sj[v * 4 + c], x = sw[v * 4 + c]; all += x; if (!TORSO.has(j) && j !== JI.thigh_l && j !== JI.thigh_r && j !== JI.neck_01) w += x; } return w / (all || 1); };
  const isTop = (v: number) => !g.slot || g.slot[v] === 1, put = (x: number, y: number, z: number, add: number) => {
    const i = Math.round((Math.atan2(x - cx, z - cz) + AW) / DA), j = Math.round((y - y0) / C); if (i < 0 || j < 0 || i >= nx || j >= nyy) return;
    const r = Math.hypot(x - cx, z - cz) + add; if (r > H[j * nx + i]) H[j * nx + i] = r; };
  for (let v = 0; v < n; v++) if (isTop(v) && armW(g.sj, g.sw, v) < 0.25) put(Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2], 0);
  for (const k of body.ids) if (B[k * 3 + 1] > y0 - C && B[k * 3 + 1] < y1 + C && armW(body.skinJ, body.skinW, k) < 0.1) put(B[k * 3], B[k * 3 + 1], B[k * 3 + 2], 0.006);
  const blur = (s: number) => { // separable, over the filled cells only (which also fills the empty ones)
    const R = Math.ceil((s * 2.5) / C), K = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-(((i - R) * C) ** 2) / (2 * s * s)));
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const O = new Float32Array(H.length).fill(NO);
      for (let j = 0; j < nyy; j++) for (let i = 0; i < nx; i++) { let a = 0, w = 0; for (let r = -R; r <= R; r++) { const x = i + r * dx, y = j + r * dy; if (x < 0 || y < 0 || x >= nx || y >= nyy) continue; const h = H[y * nx + x]; if (h === NO) continue; a += h * K[r + R]; w += K[r + R]; } if (w > 0) O[j * nx + i] = a / w; }
      H = O; } };
  const peak = () => { let m = NO; for (let j = 0; j < nyy; j++) for (let i = 0; i < nx; i++) if (Math.abs(i - mid) * DA < 1) m = Math.max(m, H[j * nx + i]); return m; };
  const p0 = peak(); blur(0.03);
  for (let j = 0; j < nyy; j++) { // across: most of the way to the line between the two fullest points
    const row = (i: number) => H[j * nx + i], z = (i: number) => row(i) * Math.cos((i - mid) * DA); let l = -1, r = -1;
    for (let i = Math.round(mid - 0.95 / DA); i < mid - 1; i++) if (row(i) !== NO && (l < 0 || z(i) > z(l))) l = i;
    for (let i = Math.round(mid + 0.95 / DA); i > mid + 1; i--) if (row(i) !== NO && (r < 0 || z(i) > z(r))) r = i;
    if (l < 0 || r < 0) continue;
    const zl = z(l), zr = z(r); for (let i = l + 1; i < r; i++) { const ch = (zl + ((zr - zl) * (i - l)) / (r - l)) / Math.cos((i - mid) * DA); if (row(i) !== NO && ch > row(i)) H[j * nx + i] += (ch - row(i)) * 0.8; }
  }
  for (let i = 0; i < nx; i++) for (let j = nyy - 2; j >= 0; j--) { const up = H[(j + 1) * nx + i]; if (up !== NO) H[j * nx + i] = Math.max(H[j * nx + i], up - 0.13 * C); }
  blur(0.016);
  const lift = Math.min(0.012, Math.max(0, p0 - peak()) * 0.6), sm = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  // (not the last 7 cm above the hem: the hem's rib is a second layer over the body of the top, and both took the one surface)
  let hem = Infinity; for (let v = 0; v < n; v++) if (isTop(v) && armW(g.sj, g.sw, v) < 0.25) hem = Math.min(hem, Q[v * 3 + 1]);
  const yb = Math.max(y0, hem + 0.07);
  let moved = 0;
  for (let v = 0; v < n; v++) {
    if (!isTop(v)) continue;
    const x = Q[v * 3] - cx, y = Q[v * 3 + 1], z = Q[v * 3 + 2] - cz, az = Math.atan2(x, z), aa = Math.abs(az); if (aa > 1.4 || y <= y0 || y >= y1) continue;
    const aw = armW(g.sj, g.sw, v); if (aw > 0.25) continue;
    const fi = Math.min(nx - 1.001, (az + AW) / DA), fj = Math.min(nyy - 1.001, (y - y0) / C), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, t = fj - j;
    const h = [H[j * nx + i], H[j * nx + i + 1], H[(j + 1) * nx + i], H[(j + 1) * nx + i + 1]]; if (h.includes(NO)) continue;
    const T = (h[0] * (1 - u) + h[1] * u) * (1 - t) + (h[2] * (1 - u) + h[3] * u) * t + lift, r = Math.hypot(x, z);
    const w = sm((1.4 - aa) / 0.45) * sm((y - yb) / 0.05) * sm((y1 - y) / 0.07) * (1 - aw * 4), f = 1 + (Math.max(-0.014, T - r) * w) / Math.max(r, 0.02);
    Q[v * 3] = cx + x * f; Q[v * 3 + 2] = cz + z * f; moved++;
  }
  return moved;
}

/**
 * Drape over the front torso (style.drape): fitted kits follow the body under the bust and between the breasts, which
 * reads as a clinging, sheer slip. Front vertices from the waist to the upper chest are lifted to (a) the profile's
 * upper envelope down the body (the cloth falls straight from the bust apex, no tuck under it) and (b) a smooth span
 * across x (no cleavage). Only outward moves; returns the count moved.
 */
function drapeFront(Q: Float32Array, body: FitBody, k: number): number {
  const J = body.joints, cx = J[JI.spine_02 * 3], cz = J[JI.spine_02 * 3 + 2];
  const y0 = J[JI.spine_01 * 3 + 1], y1 = J[JI.spine_03 * 3 + 1] + 0.06;
  const n = Q.length / 3, BIN = 0.01, nb = Math.ceil((y1 - y0) / BIN) + 1;
  const front = (v: number) => Q[v * 3 + 2] - cz > 0.04 && Math.abs(Q[v * 3] - cx) < 0.16 && Q[v * 3 + 1] > y0 && Q[v * 3 + 1] < y1;
  // (a) the front-most z per height over the central band, then its upper envelope from the top down (a hanging line)
  const zmax = new Float32Array(nb).fill(-Infinity);
  for (let v = 0; v < n; v++) if (front(v) && Math.abs(Q[v * 3] - cx) < 0.12) { const b = Math.floor((Q[v * 3 + 1] - y0) / BIN); zmax[b] = Math.max(zmax[b], Q[v * 3 + 2]); }
  let apex = -1; for (let b = 0; b < nb; b++) if (zmax[b] > (apex >= 0 ? zmax[apex] : -Infinity)) apex = b;
  if (apex < 0) return 0;
  const env = Float32Array.from(zmax);
  // below the apex the cloth hangs: never further in than a line falling ~0.35 m per 0.1 m outward slope back to the waist
  for (let b = apex - 1; b >= 0; b--) { const fall = zmax[apex] - (apex - b) * BIN * 0.35; env[b] = Math.max(Number.isFinite(env[b]) ? env[b] : -Infinity, fall); }
  let moved = 0;
  for (let v = 0; v < n; v++) {
    if (!front(v)) continue;
    const b = Math.floor((Q[v * 3 + 1] - y0) / BIN); const e = env[b]; if (!Number.isFinite(e)) continue;
    // (b) across x: the span drops off with the square of the distance from the centre (a smooth curve, no cleavage)
    const dx = Math.abs(Q[v * 3] - cx), target = e - 2.2 * dx * dx - 0.004;
    // fade at the band's top and bottom and toward the sides
    const w = k * Math.min(1, (Q[v * 3 + 1] - y0) / 0.05, (y1 - Q[v * 3 + 1]) / 0.05) * Math.min(1, (0.16 - dx) / 0.05);
    const z = Q[v * 3 + 2];
    if (target > z && w > 0) { Q[v * 3 + 2] = z + (target - z) * w; moved++; }
  }
  return moved;
}
