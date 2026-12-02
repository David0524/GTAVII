/**
 * Modelled garments (Rocketbox clothed bodies, MIT; tools/characters/build-rb-garments.ts) fitted
 * onto our parametric bodies. The asset is the clothed body minus hands and bare skin, skinned to
 * our joint indices, with the Biped's rest joints as landmarks. Fitting, per body:
 *   1. skeleton map: each joint carries its vertices from the Biped bone (head → child) onto ours
 *      (translation, minimal rotation, length scale), blended by the skin weights (LBS-style);
 *   2. girth: torso slices (front, back, sides separately) and limb slices are scaled so the
 *      garment keeps its own ease over THIS body (a barrel chest, a thick waist, long thin limbs);
 *   3. restyle edits for 1974 (trouser flare from the knee, a suppressed jacket waist);
 *   4. collision: anything still inside the body plus a minimum ease is pushed out along the body
 *      normal, and the push is smoothed over the garment so it never creases.
 * The fitted mesh is a third skinned draw with its own textured material (colour, normal, roughness).
 */
import * as THREE from 'three/webgpu';
import { readContainer, formatReady } from '../format';
import { JOINT_INDEX as JI, JOINTS } from '../rig';
import { attribute, texture, positionGeometry, normalGeometry, normalView, normalMap, positionView, dFdx, dFdy, cross, dot, sign, mx_noise_float, smoothstep, sin, pow, abs, vec3, float, normalize, uv as uvNode } from 'three/tsl';
import { fabricMaps } from '../render/materials';

export interface GarmentAsset {
  meta: { id: string; source: string; joints: Record<string, number[]>; tex: number; kind?: 'mh'; /** per piece (kits) or one [a, b, dist] triple per axis (single garments) */ scales?: number[][][] | number[][]; maps?: string[]; lo?: boolean };
  pos: Float32Array; nrm: Int8Array; uv: Uint16Array; sj: Uint8Array; sw: Uint8Array; idx: Uint16Array | Uint32Array;
  /** MakeHuman garments (meta.kind 'mh'): base-mesh binding (3 compact body vertices, weights, scaled offset) and the body vertices hidden */
  ref?: Uint16Array; w?: Float32Array; off?: Float32Array; hide?: Uint16Array; piece?: Uint8Array; role?: Uint8Array; fab?: Uint8Array;
  maps: { c: THREE.Texture; n: THREE.Texture | null; r: THREE.Texture | null };
}
export interface FitBody { pos: Float32Array; nrm: Float32Array; joints: Float32Array; ids: Int32Array; skinJ: Uint8Array; skinW: Uint8Array }
export interface GarmentStyle { /** extra hem radius of the trousers, metres (flares) */ flare?: number; /** jacket waist suppression 0..1 */ waist?: number; /** minimum ease over the body (m) */ ease?: number; /** MakeHuman coats: minimum ease over the legs, so our trousers underneath never poke through (m) */ legEase?: number; /** a coat over our blouse: clearance over the torso so the blouse never pokes through (m) */ torsoEase?: number; /** 1974 lapel width factor (role 1 vertices widen away from the roll line), e.g. 1.6 */ lapel?: number }

const cache = new Map<string, Promise<GarmentAsset>>();
/** garments already loaded, by id: Character builds are synchronous, so leads' kits are preloaded (factory) */
const READY = new Map<string, GarmentAsset>();
export const readyGarment = (id: string) => READY.get(id);
/** ktx: a KTX2 loader (initialised with the renderer) and the maps shipped as KTX2 for this kit (rbg/index.json) */
export function loadGarment(base: string, id: string, lo = false, ktx?: { loader: { loadAsync(url: string): Promise<THREE.Texture> }; maps: string[] }): Promise<GarmentAsset> {
  let p = cache.get(base + id + (lo ? ':lo' : ''));
  if (!p) {
    p = (async () => {
      const [buf] = await Promise.all([fetch(`${base}${id}.bin`).then((r) => r.arrayBuffer()), formatReady()]);
      const c = readContainer(buf), b = c.blobs;
      const tl = new THREE.TextureLoader();
      const sfx = lo && c.meta.lo ? '_lo' : '';
      const tex = (s: string, srgb: boolean) => ktx?.maps.includes(s)
        // KTX2: pre-flipped by the tool (compressed textures can't flip on upload); colour space from the file
        ? ktx.loader.loadAsync(`${base}${id}_${s}${sfx}.ktx2`).then((t) => { t.flipY = false; t.anisotropy = 4; if (!srgb) t.colorSpace = THREE.NoColorSpace; return t; })
        : tl.loadAsync(`${base}${id}_${s}${sfx}.webp`).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = true; t.anisotropy = 4; return t; });
      const has = (k: string) => !c.meta.maps || c.meta.maps.includes(k);
      const [cm, nm, rm] = await Promise.all([tex('c', true), has('n') ? tex('n', false) : null, has('r') ? tex('r', false) : null]);
      const mh = c.meta.kind === 'mh';
      return { meta: c.meta, pos: (b.get('pos') as Float32Array) ?? new Float32Array(0), nrm: (b.get('nrm') as Int8Array) ?? new Int8Array(0), uv: b.get('uv') as Uint16Array, sj: (b.get('sj') as Uint8Array) ?? new Uint8Array(0), sw: (b.get('sw') as Uint8Array) ?? new Uint8Array(0), idx: b.get('idx') as Uint16Array,
        ...(mh ? { ref: b.get('ref') as Uint16Array, w: b.get('w') as Float32Array, off: b.get('off') as Float32Array, hide: b.get('hide') as Uint16Array, piece: b.get('piece') as Uint8Array | undefined, role: b.get('role') as Uint8Array | undefined, fab: b.get('fab') as Uint8Array | undefined } : {}), maps: { c: cm, n: nm, r: rm } };
    })();
    p.then((g) => READY.set(id, g)).catch(() => undefined);
    cache.set(base + id + (lo ? ':lo' : ''), p);
  }
  return p;
}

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

export interface FitResult { pos: Float32Array; nrm: Float32Array; /** generated folds: (strength 0..1, ring coordinate along the bone, m) per vertex */ crease?: Float32Array; stats: { ms: number; pushed: number; maxPush: number } }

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
function fitMh(g: GarmentAsset, body: FitBody, style: GarmentStyle): FitResult {
  const t0 = performance.now();
  const B = body.pos, n = g.ref!.length / 3, Q = new Float32Array(n * 3);
  // kits carry one scale triple per piece
  const raw = g.meta.scales!, perPiece = (Array.isArray(raw[0][0]) ? raw : [raw]) as number[][][];
  const SC = perPiece.map((tr) => tr.map(([a, b, d], ax) => Math.abs(B[a * 3 + ax] - B[b * 3 + ax]) / d));
  for (let v = 0; v < n; v++) for (let ax = 0; ax < 3; ax++) {
    const sc = SC[g.piece ? g.piece[v] : 0];
    let x = g.off![v * 3 + ax] * sc[ax];
    for (let i = 0; i < 3; i++) x += g.w![v * 3 + i] * B[g.ref![v * 3 + i] * 3 + ax];
    Q[v * 3 + ax] = x;
  }
  if (g.sj.length !== n * 4) {
    const sj = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    // 1. weights from the bound body vertices
    let W: Map<number, number>[] = [];
    for (let v = 0; v < n; v++) {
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
      for (let v = 0; v < n; v++) { const k = `${g.ref![v * 3]},${g.ref![v * 3 + 1]},${g.ref![v * 3 + 2]},${g.w![v * 3].toFixed(3)},${g.w![v * 3 + 1].toFixed(3)},${g.off![v * 3].toFixed(4)},${g.off![v * 3 + 2].toFixed(4)}`; let w = key.get(k); if (w === undefined) { w = key.size; key.set(k, w); } wid[v] = w; }
      const nb: Set<number>[] = Array.from({ length: key.size }, () => new Set());
      for (let i = 0; i < g.idx.length; i += 3) for (let e = 0; e < 3; e++) { const a = wid[g.idx[i + e]], b = wid[g.idx[i + (e + 1) % 3]]; if (a !== b) { nb[a].add(b); nb[b].add(a); } }
      let WW: Map<number, number>[] = Array.from({ length: key.size }, () => new Map());
      for (let v = 0; v < n; v++) WW[wid[v]] = W[v];
      for (let it = 0; it < 3; it++) {
        const next = WW.map((m, w) => {
          const o = new Map<number, number>(); for (const [j, x] of m) o.set(j, x * 2);
          for (const u of nb[w]) for (const [j, x] of WW[u]) o.set(j, (o.get(j) ?? 0) + x);
          const tot = [...o.values()].reduce((a, x) => a + x, 0) || 1; for (const [j, x] of o) o.set(j, x / tot);
          return o;
        });
        WW = next;
      }
      W = Array.from({ length: n }, (_, v) => WW[wid[v]]);
    }
    for (let v = 0; v < n; v++) {
      const acc = W[v];
      const top = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), tw = top.reduce((a, x) => a + x[1], 0) || 1;
      let rem = 255;
      top.forEach(([j, w], c) => { const q = c === top.length - 1 ? Math.max(0, rem) : Math.min(rem, Math.floor((w / tw) * 255)); sj[v * 4 + c] = j; sw[v * 4 + c] = q; rem -= q; });
    }
    g.sj = sj; g.sw = sw;
  }
  // 1974 restyle: trouser legs flare from the knee (bell-bottoms, moderate), radially about the shin
  if (style.flare) {
    const J = body.joints, jp = (j: number) => [J[j * 3], J[j * 3 + 1], J[j * 3 + 2]];
    for (const [calf, foot] of [[JI.calf_l, JI.foot_l], [JI.calf_r, JI.foot_r]]) {
      const k = jp(calf), f = jp(foot), ax = norm([f[0] - k[0], f[1] - k[1], f[2] - k[2]]), len = Math.hypot(f[0] - k[0], f[1] - k[1], f[2] - k[2]);
      for (let v = 0; v < n; v++) {
        let w = 0; for (let c = 0; c < 4; c++) if (g.sj[v * 4 + c] === calf || g.sj[v * 4 + c] === foot) w += g.sw[v * 4 + c] / 255;
        if (w < 0.5) continue;
        const d = [Q[v * 3] - k[0], Q[v * 3 + 1] - k[1], Q[v * 3 + 2] - k[2]], t = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2];
        const u = Math.min(1, Math.max(0, t / (len + 0.06))), px = d[0] - ax[0] * t, pz = d[2] - ax[2] * t, py = d[1] - ax[1] * t, r = Math.hypot(px, py, pz) || 1e-3;
        const s = (r + style.flare * u * u) / r;
        Q[v * 3] = k[0] + ax[0] * t + px * s; Q[v * 3 + 1] = k[1] + ax[1] * t + py * s; Q[v * 3 + 2] = k[2] + ax[2] * t + pz * s;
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
      const inner = new Map<number, number>();
      for (let v = 0; v < n; v++) if (g.role[v] === 1 && Math.sign(Q[v * 3] - cx) === side) { const b = Math.round(Q[v * 3 + 1] / bin), d = Math.abs(Q[v * 3] - cx); inner.set(b, Math.min(inner.get(b) ?? Infinity, d)); }
      for (let v = 0; v < n; v++) {
        if (g.role[v] !== 1 || Math.sign(Q[v * 3] - cx) !== side) continue;
        const b = Math.round(Q[v * 3 + 1] / bin), i0 = Math.min(inner.get(b) ?? Infinity, inner.get(b - 1) ?? Infinity, inner.get(b + 1) ?? Infinity);
        const d = Math.abs(Q[v * 3] - cx), extra = (d - i0) * (style.lapel - 1);
        if (!(extra > 0)) continue;
        Q[v * 3] += side * extra; Q[v * 3 + 2] += 0.002 + extra * 0.08;
      }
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
  if (style.legEase) {
    // hip band (waist to crotch): clear the trousers' waistband along the body normal
    const J = body.joints, wy = J[JI.spine_01 * 3 + 1] + 0.03, cy = (J[JI.thigh_l * 3 + 1] + J[JI.thigh_r * 3 + 1]) / 2 - 0.08;
    const r = pushOff(Q, body, (v) => { const y = Q[v * 3 + 1]; return y < wy && y > cy ? 0.03 * Math.min(1, (wy - y) / 0.03, (y - cy) / 0.03) : 0; });
    pushed += r.pushed; maxPush = Math.max(maxPush, r.maxPush);
  }
  if (style.torsoEase) {
    const J = body.joints, y0 = J[JI.spine_01 * 3 + 1] - 0.04, y1 = J[JI.neck_01 * 3 + 1] - 0.02;
    const r = pushOff(Q, body, (v) => { const y = Q[v * 3 + 1]; if (y < y0 || y > y1) return 0; let arm = 0; for (let c = 0; c < 4; c++) { const j = g.sj[v * 4 + c]; if (j === JI.upperarm_l || j === JI.upperarm_r || j === JI.lowerarm_l || j === JI.lowerarm_r) arm += g.sw[v * 4 + c] / 255; } return style.torsoEase! * Math.min(1, (y - y0) / 0.04, (y1 - y) / 0.03) * (arm > 0.5 ? 0.7 : 1); });
    pushed += r.pushed; maxPush = Math.max(maxPush, r.maxPush);
  }
  const N = weldedNormals(Q, g.idx, null);
  return { pos: Q, nrm: N, crease: creaseField(Q, g, body), stats: { ms: performance.now() - t0, pushed, maxPush } };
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
  const out = new Float32Array(n * 2);
  // [joint, axis-to joint, reach (m), side vector (null = all round), strength, limb joints that own the vertices]
  type Site = [number, number, number, number[] | null, number, number[]];
  const sites: Site[] = [];
  for (const s of ['l', 'r'] as const) {
    const L = (k: string) => JI[`${k}_${s}`];
    sites.push([L('lowerarm'), L('hand'), 0.07, [0, 0, 1], 1.0, [L('upperarm'), L('lowerarm')]]); // inside of the elbow
    sites.push([L('hand'), L('lowerarm'), 0.07, null, 0.8, [L('lowerarm'), L('hand')]]); // sleeve stack over the wrist
    sites.push([L('calf'), L('foot'), 0.08, [0, 0, -1], 0.9, [L('thigh'), L('calf')]]); // back of the knee
    sites.push([L('foot'), L('calf'), 0.09, [0, 0, 1], 0.9, [L('calf'), L('foot')]]); // trouser break over the shoe
    sites.push([L('thigh'), L('calf'), 0.08, [0, 0, 1], 0.6, [JI.pelvis, L('thigh')]]); // front of the hip
    sites.push([L('upperarm'), L('lowerarm'), 0.06, [0, -1, 0], 0.7, [L('clavicle'), L('upperarm')]]); // under the arm
  }
  sites.push([JI.spine_01, JI.spine_02, 0.06, [0, 0, 1], 0.35, [JI.pelvis, JI.spine_01, JI.spine_02]]); // waist
  for (const [j, to, reach, side, k, owners] of sites) {
    const a = jp(j), b = jp(to), ax = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    for (let v = 0; v < n; v++) {
      let own = 0; for (let c = 0; c < 4; c++) if (owners.includes(g.sj[v * 4 + c])) own += g.sw[v * 4 + c] / 255;
      if (own < 0.3) continue;
      const d = [Q[v * 3] - a[0], Q[v * 3 + 1] - a[1], Q[v * 3 + 2] - a[2]], t = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2];
      const w0 = Math.exp(-((t / reach) ** 2) * 2); if (w0 < 0.05) continue;
      let sideW = 1;
      if (side) { const r = norm([d[0] - ax[0] * t, d[1] - ax[1] * t, d[2] - ax[2] * t]); sideW = Math.max(0, r[0] * side[0] + r[1] * side[1] + r[2] * side[2]) * 0.8 + 0.2; }
      const st = w0 * sideW * k * Math.min(1, own);
      if (st > out[v * 2]) { out[v * 2] = st; out[v * 2 + 1] = t + j * 0.37; } // offset per site so neighbouring sites don't phase-lock
    }
  }
  return out;
}

/** push vertices out along the nearest body vertex's normal until they clear it by ease(v) */
function pushOff(Q: Float32Array, body: FitBody, ease: (v: number) => number) {
  const cell = 0.04, grid = new Map<string, number[]>(), B = body.pos;
  for (const k of body.ids) { const kk = `${Math.floor(B[k * 3] / cell)},${Math.floor(B[k * 3 + 1] / cell)},${Math.floor(B[k * 3 + 2] / cell)}`; let a = grid.get(kk); if (!a) grid.set(kk, (a = [])); a.push(k); }
  let pushed = 0, maxPush = 0;
  for (let v = 0; v < Q.length / 3; v++) {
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
  return N;
}

let MAT = new Map<string, THREE.Material>();
export function garmentMaterial(g: GarmentAsset) {
  let m = MAT.get(g.meta.id);
  if (!m) {
    const mh = g.meta.kind === 'mh';
    const mm = new THREE.MeshPhysicalNodeMaterial({ map: g.maps.c, normalMap: g.maps.n, roughnessMap: g.maps.r, roughness: g.maps.r ? 1 : 0.85, metalness: 0, side: mh ? THREE.DoubleSide : THREE.FrontSide });
    if (!mh) mm.normalScale.set(1, -1); // 3ds Max (DirectX-style) green channel
    if (mh && g.fab) {
      // detail layers over the garment's own maps:
      //  - fabric micro-relief (CC0 Poly Haven scans, triplanar in rest pose, 0.27 m tiles) by fabric:
      //    wool herringbone, gabardine twill, jersey, poplin, corduroy; polyester stays smooth
      //  - generated folds where cloth bunches over joints (creaseField)
      //  - roughness and sheen by fabric (polyester and satin ties shine, wool and jersey stay matte)
      const p = positionGeometry, fab = attribute('gfab', 'float'), cr = attribute('gcrease', 'vec2');
      const tq = p.div(0.27), tw0 = pow(abs(normalGeometry), vec3(4)), tw = tw0.div(tw0.x.add(tw0.y).add(tw0.z).add(1e-5));
      const tri = (t: THREE.Texture) => texture(t, tq.yz).mul(tw.x).add(texture(t, tq.xz).mul(tw.y)).add(texture(t, tq.xy).mul(tw.z));
      const fa = tri(fabricMaps.a), fb = tri(fabricMaps.b);
      const sel = (i: number) => smoothstep(0.5, 0, abs(fab.sub(i)));
      const weave = fa.x.mul(sel(0)).add(fa.y.mul(sel(1))).add(fa.z.mul(sel(2))).add(fb.x.mul(sel(3))).add(fb.y.mul(sel(4))).add(fb.x.mul(0.15).mul(sel(5)));
      const ring = sin(cr.y.mul(170).add(mx_noise_float(p.mul(40)).mul(3.5))).mul(0.5).add(0.5);
      const folds = cr.x.mul(pow(ring, float(3))).mul(smoothstep(-0.2, 0.4, mx_noise_float(p.mul(18))));
      const h = weave.mul(0.22).add(folds.mul(8));
      const base = g.maps.n ? normalMap(texture(g.maps.n, uvNode())) : normalView;
      // screen-space-derivative bump (Mikkelsen): three's bumpMap differentiates by re-sampling UV
      // textures, which gives nothing for this position- and noise-driven height
      const dpx = dFdx(positionView), dpy = dFdy(positionView), hx = dFdx(h).mul(0.0009), hy = dFdy(h).mul(0.0009);
      const r1 = cross(dpy, base), r2 = cross(base, dpx), det = dot(dpx, r1);
      const grad = sign(det).mul(r1.mul(hx).add(r2.mul(hy)));
      mm.normalNode = normalize(abs(det).mul(base).sub(grad));
      const rf = float(1).sub(sel(5).mul(0.45)).sub(sel(3).mul(0.12)).sub(sel(1).mul(0.08));
      mm.roughnessNode = (g.maps.r ? texture(g.maps.r, uvNode()).g : float(0.85)).mul(rf).clamp(0.25, 1);
      mm.sheenNode = vec3(sel(5).mul(0.3).add(sel(0).mul(0.08)));
      mm.sheenRoughnessNode = float(0.45);
      if ((globalThis as { __creaseDebug?: boolean }).__creaseDebug) mm.colorNode = vec3(cr.x, folds, weave.mul(0.3));
    }
    MAT.set(g.meta.id, (m = mm));
  }
  return m;
}
export function resetGarmentMaterials() { MAT = new Map(); }

export function garmentMesh(g: GarmentAsset, fit: FitResult, lift: number, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4) {
  const n = fit.pos.length / 3;
  const pos = Float32Array.from(fit.pos); for (let v = 0; v < n; v++) pos[v * 3 + 1] += lift;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(fit.nrm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(Array.from(g.uv, (x) => x / 65535)), 2));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(g.sj), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(Array.from(g.sw, (x) => x / 255)), 4));
  geo.setIndex(new THREE.BufferAttribute(g.idx, 1));
  if (g.fab && g.fab.length === n) {
    geo.setAttribute('gfab', new THREE.BufferAttribute(Float32Array.from(g.fab), 1));
    geo.setAttribute('gcrease', new THREE.BufferAttribute(fit.crease ?? new Float32Array(n * 2), 2));
  }
  if (g.maps.n) geo.computeTangents();
  geo.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(geo, garmentMaterial(g));
  m.name = `garment.${g.meta.id}`;
  m.bind(skeleton, bindMatrix);
  m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
  return m;
}
