/**
 * The horse's body mesh (ours, generated): primitives laid on the skeleton (rig.ts), meshed by sdf.ts,
 * skin weights from the primitives each vertex sits near, plus separate small parts the field would
 * lose at coarse cell sizes (ears, eyes) and hair ribbons (mane, forelock, tail, draft feathering).
 *
 * Geometry is per build and LOD and shared by every horse; coat colours are per horse (coat.ts).
 */
import * as THREE from 'three/webgpu';
import { bones, B, LEG_BONES, BUILDS, LEGS, HEAD_STRETCH, type HorseBuild, type V3, type BoneDef } from './rig';
import { mesh, fieldOf, primDist, PART_ID, type Prim, type Part } from './sdf';

export type HorseLod = 0 | 1 | 2 | 3;
/** Cell size per LOD (m): hero, near, mid, far/phone. */
export const LOD_CELL: Record<HorseLod, number> = { 0: 0.0165, 1: 0.023, 2: 0.033, 3: 0.056 };

export function prims(build: HorseBuild, bd: BoneDef[]): Prim[] {
  const D = BUILDS[build];
  const k = D.k, xs = build === 'draft' ? 1.08 : 1;
  const out: Prim[] = [];
  const P = (p: V3): V3 => [p[0] * xs, p[1] * k, p[2] * k];
  const ell = (c: V3, r: V3, kk: number, bone: number, part: Part, leg = -1, w = 1) =>
    out.push({ kind: 'ell', a: P(c), r: [r[0] * k * w, r[1] * k * (w > 1 ? 1 + (w - 1) * 0.6 : 1), r[2] * k * (w > 1 ? 1 + (w - 1) * 0.3 : 1)], k: kk * k, bone, part, leg });
  const cone = (a: V3, b: V3, ra: number, rb: number, kk: number, bone: number, part: Part, leg = -1, o: { sx?: number; floor?: boolean; w?: number } = {}) =>
    out.push({ kind: 'cone', a: P(a), b: P(b), r: [ra * k * (o.w ?? 1), rb * k * (o.w ?? 1), 0], k: kk * k, bone, part, leg, sx: o.sx, floor: o.floor });
  const W = D.wide, S = -1;
  // trunk
  ell([0, 1.2, -0.02], [0.31, 0.325, 0.52], 0.08, S, 'body', -1, W);
  ell([0, 1.19, -0.52], [0.26, 0.335, 0.32], 0.08, S, 'body', -1, W);
  ell([0, 1.27, 0.5], [0.285, 0.32, 0.4], 0.08, S, 'body', -1, W);
  for (const s of [-1, 1]) ell([0.11 * s, 1.33, 0.6], [0.17, 0.24, 0.29], 0.06, B.pelvis, 'body', -1, W);
  for (const s of [-1, 1]) ell([0.19 * s, 1.37, 0.38], [0.07, 0.07, 0.1], 0.1, B.pelvis, 'body', -1, W);
  cone([0, 1.4, -0.55], [0, 1.43, 0.55], 0.14, 0.15, 0.08, S, 'body', -1, { w: W });
  cone([0, 1.46, -0.6], [0, 1.45, -0.22], 0.085, 0.1, 0.07, S, 'body');
  cone([0, 1.46, 0.35], [0, 1.42, 0.8], 0.12, 0.1, 0.06, B.pelvis, 'body', -1, { w: W });
  ell([0, 1.08, -0.8], [0.19, 0.2, 0.14], 0.07, B.chest, 'body', -1, W);
  // neck: deep and narrow
  cone([0, 1.26, -0.7], [0, 1.56, -0.98], 0.29, 0.19, 0.1, B.neck1, 'neck', -1, { sx: 0.68, w: W });
  cone([0, 1.56, -0.98], [0, 1.78, -1.17], 0.19, 0.12, 0.08, B.neck2, 'neck', -1, { sx: 0.6, w: Math.sqrt(W) });
  cone([0, 1.74, -1.13], [0, 1.85, -1.25], 0.11, 0.095, 0.06, B.neck3, 'neck', -1, { sx: 0.66 });
  cone([0, 1.47, -0.62], [0, 1.68, -0.92], 0.1, 0.085, 0.07, B.neck1, 'neck', -1, { sx: 0.8, w: W });
  cone([0, 1.71, -0.9], [0, 1.88, -1.19], 0.085, 0.06, 0.06, B.neck2, 'neck', -1, { sx: 0.8 });
  // the crest: the top line arches up between the withers and the poll
  ell([0, 1.7, -0.86], [0.06, 0.07, 0.2], 0.07, B.neck2, 'neck');
  cone([0, 1.12, -0.82], [0, 1.36, -1.02], 0.15, 0.12, 0.08, B.neck1, 'neck', -1, { sx: 0.75 });
  cone([0, 1.36, -1.02], [0, 1.62, -1.2], 0.115, 0.08, 0.07, B.neck2, 'neck', -1, { sx: 0.62 });
  // head, in a frame along the face: a = down the face from the poll toward the lips, f = out of the
  // forehead (negative toward the jaw), x = across. The face runs at the same angle as before (poll to
  // muzzle (0, -0.47, -0.31)), so the gait's muzzle reach is unchanged.
  const HU: V3 = [0, -0.835, -0.551], HN: V3 = [0, 0.551, -0.835];
  const Hf = (x: number, a: number, f: number): V3 => { a += Math.max(0, a - 0.2) * HEAD_STRETCH; return [x, 1.88 + HU[1] * a + HN[1] * f, -1.27 + HU[2] * a + HN[2] * f]; };
  const carve = (a: V3, b: V3, ra: number, rb: number, kk: number, o: { sx?: number } = {}) =>
    out.push({ kind: 'cone', a: P(a), b: P(b), r: [ra * k, rb * k, 0], k: kk * k, bone: B.head, part: 'head', leg: -1, sx: o.sx, sub: true });
  const hb = B.head;
  // cranium and broad, flat forehead (widest across the eyes)
  cone(Hf(0, 0.0, -0.035), Hf(0, 0.16, -0.01), 0.075, 0.09, 0.04, hb, 'head', -1, { sx: 1.08 });
  // the face: the nasal bone tapering to the muzzle, flat-fronted
  cone(Hf(0, 0.16, -0.02), Hf(0, 0.45, -0.025), 0.082, 0.048, 0.05, hb, 'head', -1, { sx: 0.84 });
  // the deep jowl behind the jaw, then the cheek plates (masseters): round, flat discs on each side
  cone(Hf(0, 0.08, -0.1), Hf(0, 0.27, -0.09), 0.1, 0.06, 0.06, hb, 'head', -1, { sx: 0.78 });
  for (const s of [-1, 1]) {
    cone(Hf(0.052 * s, 0.17, -0.105), Hf(0.052 * s, 0.18, -0.105), 0.098, 0.096, 0.028, hb, 'head', -1, { sx: 0.4 });
    // the jaw's lower edge (mandible) from the jowl to the chin
    cone(Hf(0.05 * s, 0.13, -0.19), Hf(0.028 * s, 0.47, -0.1), 0.026, 0.017, 0.025, B.jaw, 'head');
    // orbit: the eye's bony rim stands out from the forehead; a hollow above it
    cone(Hf(0.078 * s, 0.11, 0.0), Hf(0.088 * s, 0.19, -0.012), 0.024, 0.02, 0.022, hb, 'head');
    out.push({ kind: 'ell', a: P(Hf(0.079 * s, 0.155, -0.012)), r: [0.024 * k, 0.03 * k, 0.032 * k], k: 0.018 * k, bone: hb, part: 'head', leg: -1 });
    carve(Hf(0.093 * s, 0.055, 0.004), Hf(0.095 * s, 0.075, 0.0), 0.012, 0.011, 0.025);
    // the face crest (facial ridge) under the eye, running down the cheek
    cone(Hf(0.075 * s, 0.2, -0.04), Hf(0.064 * s, 0.31, -0.036), 0.013, 0.004, 0.03, hb, 'head');
    // nostrils: a flared rim, the opening carved into it (comma-shaped: wide at the top, facing out-forward)
    cone(Hf(0.042 * s, 0.47, 0.012), Hf(0.05 * s, 0.53, 0.0), 0.03, 0.026, 0.022, hb, 'muzzle');
    carve(Hf(0.05 * s, 0.475, 0.026), Hf(0.058 * s, 0.525, 0.012), 0.016, 0.011, 0.012, { sx: 0.75 });
    // mouth corner: a thin slit between the lips
    carve(Hf(0.05 * s, 0.505, -0.082), Hf(0.034 * s, 0.6, -0.07), 0.005, 0.004, 0.006);
  }
  // muzzle: soft and round, the upper lip rolling over the lower; chin below
  cone(Hf(0, 0.38, -0.03), Hf(0, 0.53, -0.04), 0.047, 0.057, 0.045, hb, 'muzzle', -1, { sx: 0.9 });
  cone(Hf(-0.03, 0.572, -0.042), Hf(0.03, 0.572, -0.042), 0.034, 0.034, 0.025, hb, 'muzzle');
  cone(Hf(-0.02, 0.548, -0.086), Hf(0.02, 0.548, -0.086), 0.018, 0.018, 0.014, B.jaw, 'muzzle');
  out.push({ kind: 'ell', a: P(Hf(0, 0.5, -0.108)), r: [0.02 * k, 0.018 * k, 0.02 * k], k: 0.02 * k, bone: B.jaw, part: 'muzzle', leg: -1 });
  // the channel between the jaw bones, under the head
  carve(Hf(0, 0.2, -0.215), Hf(0, 0.42, -0.135), 0.024, 0.016, 0.03);
  // ---- muscle groups and landmarks (ours, after standard equine surface anatomy)
  const sub = (a: V3, b: V3, ra: number, rb: number, kk: number, bone: number) =>
    out.push({ kind: 'cone', a: P(a), b: P(b), r: [ra * k, rb * k, 0], k: kk * k, bone, part: 'body', leg: -1, sub: true });
  // withers: the spines of the thoracic vertebrae standing up between the shoulder blades
  ell([0, 1.53, -0.47], [0.055, 0.05, 0.17], 0.06, S, 'body');
  for (const s of [-1, 1]) {
    // shoulder blade: a flat slanting plate from the withers to the point of the shoulder
    cone([0.13 * s, 1.43, -0.5], [0.165 * s, 1.15, -0.78], 0.075, 0.06, 0.05, B.chest, 'body', -1, { sx: 0.55, w: W });
    ell([0.165 * s, 1.12, -0.83], [0.05, 0.055, 0.05], 0.04, B.chest, 'body', -1, W);
    // triceps: the big mass behind the elbow, with the groove at its upper edge
    ell([0.16 * s, 1.0, -0.56], [0.085, 0.12, 0.11], 0.07, LEG_BONES[s < 0 ? 'FL' : 'FR'][1], 'body', -1, W);
    sub([0.268 * s * W, 1.3, -0.38], [0.238 * s * W, 1.05, -0.47], 0.009, 0.008, 0.05, B.chest);
    // chest: two pectoral swells with the groove between
    ell([0.085 * s, 1.0, -0.8], [0.085, 0.11, 0.08], 0.06, B.chest, 'body', -1, W);
  }
  sub([0, 1.12, -0.95], [0, 0.92, -0.87], 0.016, 0.014, 0.03, B.chest);
  // tail dock
  cone([0, 1.47, 0.84], [0, 1.39, 0.95], 0.065, 0.05, 0.04, B.tail1, 'tail');
  cone([0, 1.39, 0.95], [0, 1.27, 1.0], 0.05, 0.04, 0.03, B.tail2, 'tail');
  // legs
  const L = D.leg, F = D.hoof;
  LEGS.forEach((leg, li) => {
    const s = leg.endsWith('L') ? -1 : 1;
    const [b0, b1, b2, b3, b4, b5] = LEG_BONES[leg];
    if (leg[0] === 'F') {
      ell([0.13 * s, 1.2, -0.6], [0.1, 0.27, 0.2], 0.12, b0, 'body', -1, W);
      cone([0.14 * s, 1.12, -0.78], [0.15 * s, 0.95, -0.64], 0.09, 0.09, 0.13, b1, 'body', -1, { w: W });
      cone([0.17 * s, 0.93, -0.63], [0.17 * s, 0.56, -0.63], 0.1, 0.052, 0.035, b2, 'legF', li, { w: L });
      ell([0.165 * s, 0.82, -0.655], [0.075, 0.14, 0.085], 0.035, b2, 'legF', li, L);
      ell([0.17 * s, 0.53, -0.635], [0.06, 0.068, 0.058], 0.02, b2, 'legF', li, L);
      cone([0.17 * s, 0.5, -0.638], [0.17 * s, 0.19, -0.64], 0.037, 0.034, 0.012, b3, 'legF', li, { w: L, sx: 0.8 });
      cone([0.17 * s, 0.47, -0.598], [0.17 * s, 0.21, -0.596], 0.024, 0.027, 0.012, b3, 'legF', li, { w: L, sx: 0.62 });
      ell([0.17 * s, 0.165, -0.622], [0.054, 0.056, 0.064], 0.02, b4, 'legF', li, L);
      // knee: the accessory carpal bone standing out behind; the cannon's groove between bone and tendon; ergot
      ell([0.17 * s, 0.535, -0.592], [0.034, 0.04, 0.028], 0.018, b2, 'legF', li, L);
      for (const g of [-1, 1]) out.push({ kind: 'cone', a: P([0.17 * s + g * 0.035 * L, 0.45, -0.616]), b: P([0.17 * s + g * 0.035 * L, 0.24, -0.618]), r: [0.0045 * k, 0.0045 * k, 0], k: 0.024 * k, bone: b3, part: 'legF', leg: li, sub: true });
      ell([0.17 * s, 0.148, -0.578], [0.018, 0.018, 0.02], 0.02, b4, 'legF', li);
      cone([0.17 * s, 0.16, -0.63], [0.17 * s, 0.09, -0.666], 0.034, 0.04 * F, 0.015, b4, 'legF', li, { w: L });
      // coronet: the band of hair standing a little proud of the hoof wall
      cone([0.17 * s, 0.092, -0.667], [0.17 * s, 0.078, -0.672], 0.045 * F, 0.046 * F, 0.006, b5, 'legF', li);
      cone([0.17 * s, 0.08, -0.672], [0.17 * s, 0.012, -0.69], 0.042 * F, 0.055 * F, 0.006, b5, 'hoof', li, { floor: true });
    } else {
      ell([0.16 * s, 1.1, 0.5], [0.145, 0.26, 0.26], 0.08, b1, 'body', -1, W);
      cone([0.17 * s, 1.2, 0.56], [0.18 * s, 0.99, 0.38], 0.15, 0.085, 0.14, b1, 'body', -1, { w: W });
      cone([0.22 * s, 0.97, 0.33], [0.18 * s, 0.58, 0.66], 0.105, 0.054, 0.04, b2, 'legH', li, { w: L });
      ell([0.2 * s, 0.84, 0.47], [0.075, 0.13, 0.1], 0.04, b2, 'legH', li, L);
      ell([0.17 * s, 0.56, 0.67], [0.055, 0.072, 0.074], 0.02, b3, 'legH', li, L);
      cone([0.17 * s, 0.6, 0.69], [0.17 * s, 0.6, 0.735], 0.03, 0.028, 0.02, b3, 'legH', li, { w: L });
      cone([0.17 * s, 0.52, 0.665], [0.17 * s, 0.19, 0.63], 0.039, 0.035, 0.012, b3, 'legH', li, { w: L, sx: 0.8 });
      cone([0.17 * s, 0.5, 0.706], [0.17 * s, 0.21, 0.668], 0.025, 0.027, 0.012, b3, 'legH', li, { w: L, sx: 0.62 });
      ell([0.17 * s, 0.165, 0.642], [0.054, 0.056, 0.064], 0.02, b4, 'legH', li, L);
      for (const g of [-1, 1]) out.push({ kind: 'cone', a: P([0.17 * s + g * 0.036 * L, 0.46, 0.686]), b: P([0.17 * s + g * 0.036 * L, 0.24, 0.65]), r: [0.0045 * k, 0.0045 * k, 0], k: 0.024 * k, bone: b3, part: 'legH', leg: li, sub: true });
      ell([0.17 * s, 0.148, 0.686], [0.018, 0.018, 0.02], 0.02, b4, 'legH', li);
      cone([0.17 * s, 0.16, 0.632], [0.17 * s, 0.09, 0.592], 0.034, 0.039 * F, 0.015, b4, 'legH', li, { w: L });
      cone([0.17 * s, 0.092, 0.591], [0.17 * s, 0.078, 0.587], 0.044 * F, 0.045 * F, 0.006, b5, 'legH', li);
      cone([0.17 * s, 0.08, 0.587], [0.17 * s, 0.012, 0.572], 0.041 * F, 0.053 * F, 0.006, b5, 'hoof', li, { floor: true });
    }
  });
  void bd;
  return out;
}

/** Spine bones weighted by z (pelvis .. chest). */
function spineWeights(z: number, bd: BoneDef[], out: Map<number, number>, w: number) {
  const ids = [B.pelvis, B.spine1, B.spine2, B.chest];
  const zs = ids.map((i) => bd[i].pos[2]);
  if (z >= zs[0]) { out.set(ids[0], (out.get(ids[0]) ?? 0) + w); return; }
  if (z <= zs[3]) { out.set(ids[3], (out.get(ids[3]) ?? 0) + w); return; }
  for (let i = 0; i < 3; i++) if (z <= zs[i] && z >= zs[i + 1]) {
    const t = (zs[i] - z) / (zs[i] - zs[i + 1]);
    const s = t * t * (3 - 2 * t);
    out.set(ids[i], (out.get(ids[i]) ?? 0) + w * (1 - s)); out.set(ids[i + 1], (out.get(ids[i + 1]) ?? 0) + w * s);
    return;
  }
}

export interface BodyGeo {
  geo: THREE.BufferGeometry;
  /** per-vertex part id and leg index (coat.ts) */
  part: Uint8Array; leg: Int8Array;
  /** per-vertex cavity, 1 open .. 0 deep in a groove */
  ao: Float32Array;
  tris: number;
}

export interface BodyArrays { pos: Float32Array; nrm: Float32Array; index: Uint32Array; skinI: Uint16Array; skinW: Float32Array; part: Uint8Array; leg: Int8Array; ao: Float32Array }

/** The body mesh as plain arrays (runs in the horse worker, or inline). */
export function computeBody(build: HorseBuild, lod: HorseLod): BodyArrays {
  const bd = bones(build);
  const pr = prims(build, bd);
  const k = BUILDS[build].k;
  const h = LOD_CELL[lod];
  const m = mesh(pr, [-0.5 * (build === 'draft' ? 1.12 : 1), -0.02, -1.85 * k], [0.5 * (build === 'draft' ? 1.12 : 1), 2.15 * k, 1.15 * k], h);
  const nv = m.pos.length / 3;
  const skinI = new Uint16Array(nv * 4), skinW = new Float32Array(nv * 4);
  const part = new Uint8Array(nv), leg = new Int8Array(nv);
  const acc = new Map<number, number>();
  const ds = new Float64Array(pr.length);
  for (let v = 0; v < nv; v++) {
    const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2];
    acc.clear();
    let dmin = 1e9;
    for (let i = 0; i < pr.length; i++) { const d = pr[i].sub ? 1e9 : primDist(pr[i], x, y, z); ds[i] = d; if (d < dmin) dmin = d; }
    for (let i = 0; i < pr.length; i++) {
      const p = pr[i];
      const band = Math.max(0.02, p.k * 0.9);
      const t = 1 - (ds[i] - dmin) / band;
      if (t <= 0) continue;
      const w = t * t;
      if (p.bone < 0) spineWeights(z, bd, acc, w); else acc.set(p.bone, (acc.get(p.bone) ?? 0) + w);
    }
    const top = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((a, e) => a + e[1], 0) || 1;
    top.forEach(([b, w], i) => { skinI[v * 4 + i] = b; skinW[v * 4 + i] = w / sum; });
    const np = pr[m.near[v]];
    part[v] = PART_ID[np.part]; leg[v] = np.leg;
  }
  // cavity: how open the space just outside each vertex is (the field a few cm out along the normal, over that
  // distance). Grooves between muscle groups, the elbow, the flank fold and the throat come out < 1: the coat darkens there
  const ao = new Float32Array(nv);
  for (let v = 0; v < nv; v++) {
    let a = 0;
    for (const r of [0.035, 0.08]) {
      const f = fieldOf(pr, m.pos[v * 3] + m.nrm[v * 3] * r, m.pos[v * 3 + 1] + m.nrm[v * 3 + 1] * r, m.pos[v * 3 + 2] + m.nrm[v * 3 + 2] * r);
      a += Math.max(0, Math.min(1, f / r)) * 0.5;
    }
    ao[v] = a;
  }
  return { pos: m.pos, nrm: m.nrm, index: m.index, skinI, skinW, part, leg, ao };
}

/**
 * The direction the coat's hair lies, as a tangent per vertex (rest pose), for the anisotropic sheen:
 * back along the barrel, down and back on the neck, down the face, down the legs.
 */
function hairFlow(a: BodyArrays): Float32Array {
  const nv = a.pos.length / 3, out = new Float32Array(nv * 4);
  const FLOW: Record<number, V3> = {
    [PART_ID.body]: [0, -0.3, 1], [PART_ID.neck]: [0, -0.6, 0.55], [PART_ID.head]: [0, -0.835, -0.551], [PART_ID.muzzle]: [0, -0.835, -0.551],
    [PART_ID.legF]: [0, -1, 0.05], [PART_ID.legH]: [0, -1, -0.05], [PART_ID.hoof]: [0, -1, 0], [PART_ID.tail]: [0, -1, 0.4],
  };
  for (let v = 0; v < nv; v++) {
    const n: V3 = [a.nrm[v * 3], a.nrm[v * 3 + 1], a.nrm[v * 3 + 2]];
    let f = FLOW[a.part[v]] ?? FLOW[PART_ID.body];
    // the belly and chest underside: hair runs back along the midline
    if (a.part[v] === PART_ID.body && n[1] < -0.5) f = [0, 0, 1];
    const d = f[0] * n[0] + f[1] * n[1] + f[2] * n[2];
    let t: V3 = [f[0] - n[0] * d, f[1] - n[1] * d, f[2] - n[2] * d];
    let l = Math.hypot(...t);
    if (l < 1e-3) { t = [n[1], -n[0], 0]; l = Math.hypot(...t) || 1; }
    out[v * 4] = t[0] / l; out[v * 4 + 1] = t[1] / l; out[v * 4 + 2] = t[2] / l; out[v * 4 + 3] = 1;
  }
  return out;
}

function toGeo(a: BodyArrays): BodyGeo {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(a.pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(a.nrm, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(a.skinI, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(a.skinW, 4));
  geo.setIndex(new THREE.BufferAttribute(a.index, 1));
  geo.setAttribute('tangent', new THREE.BufferAttribute(hairFlow(a), 4));
  geo.computeBoundingSphere();
  return { geo, part: a.part, leg: a.leg, ao: a.ao, tris: a.index.length / 3 };
}

const cache = new Map<string, BodyGeo>();
const pending = new Map<string, Promise<BodyGeo>>();
/** The cached body mesh for a build and LOD, generating it now (on this thread) if needed. */
export function bodyGeometry(build: HorseBuild, lod: HorseLod): BodyGeo {
  const key = `${build}:${lod}`;
  let g = cache.get(key);
  if (!g) { g = toGeo(computeBody(build, lod)); cache.set(key, g); }
  return g;
}
export const bodyCached = (build: HorseBuild, lod: HorseLod) => cache.has(`${build}:${lod}`);

let worker: Worker | null | undefined;
let reqId = 0;
const waiting = new Map<number, (a: BodyArrays | null) => void>();
function horseWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = typeof Worker !== 'undefined' ? new Worker(new URL('./horseWorker.ts', import.meta.url), { type: 'module' }) : null;
    worker?.addEventListener('message', (e: MessageEvent<{ id: number; arrays?: BodyArrays; error?: string }>) => { const cb = waiting.get(e.data.id); waiting.delete(e.data.id); cb?.(e.data.arrays ?? null); });
  } catch { worker = null; }
  return worker;
}
/** The body mesh, generated off the main thread when workers are available (falls back to inline). */
export function bodyGeometryAsync(build: HorseBuild, lod: HorseLod): Promise<BodyGeo> {
  const key = `${build}:${lod}`;
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  let p = pending.get(key);
  if (p) return p;
  const w = horseWorker();
  p = !w ? Promise.resolve(bodyGeometry(build, lod)) : new Promise<BodyGeo>((res) => {
    const id = ++reqId;
    waiting.set(id, (a) => { const g = a ? toGeo(a) : toGeo(computeBody(build, lod)); cache.set(key, g); pending.delete(key); res(g); });
    w.postMessage({ id, build, lod });
  });
  pending.set(key, p);
  return p;
}

/** Where a ray from `o` along `d` meets the body (rest pose), for placing eyes, mane roots and tack. */
const primCache = new Map<HorseBuild, { pr: Prim[]; bd: BoneDef[] }>();
function primsOf(build: HorseBuild) {
  let c = primCache.get(build);
  if (!c) { const bd = bones(build); const pr = prims(build, bd); for (const p of pr) primBounds(p); c = { pr, bd }; primCache.set(build, c); }
  return c;
}

/** Skin weights (top four bones) for a point on or near the body, as the body mesh itself is weighted. */
export function skinAt(build: HorseBuild, x: number, y: number, z: number, only?: (p: Prim) => boolean): [number[], number[]] {
  const { pr, bd } = primsOf(build);
  const list = pr.filter((p) => !p.sub && (!only || only(p)));
  const acc = new Map<number, number>();
  const ds = list.map((p) => primDist(p, x, y, z));
  const dmin = Math.min(...ds);
  list.forEach((p, i) => {
    const t = 1 - (ds[i] - dmin) / Math.max(0.02, p.k * 0.9);
    if (t <= 0) return;
    if (p.bone < 0) spineWeights(z, bd, acc, t * t); else acc.set(p.bone, (acc.get(p.bone) ?? 0) + t * t);
  });
  const top = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = top.reduce((a, e) => a + e[1], 0) || 1;
  const I = [0, 0, 0, 0], W = [0, 0, 0, 0];
  top.forEach(([b, w], i) => { I[i] = b; W[i] = w / sum; });
  return [I, W];
}

export function surfaceHit(build: HorseBuild, o: V3, d: V3, maxT = 2): V3 | null {
  const { pr } = primsOf(build);
  let t = 0;
  for (let i = 0; i < 200 && t < maxT; i++) {
    const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t;
    const f = fieldOf(pr, x, y, z);
    if (f < 0.0005) return [x, y, z];
    t += Math.max(f * 0.8, 0.001);
  }
  return null;
}
function primBounds(p: Prim) {
  const m = p.k + 0.02;
  if (p.kind === 'ell') { p.lo = [p.a[0] - p.r[0] - m, p.a[1] - p.r[1] - m, p.a[2] - p.r[2] - m]; p.hi = [p.a[0] + p.r[0] + m, p.a[1] + p.r[1] + m, p.a[2] + p.r[2] + m]; }
  else { const b = p.b!, R = Math.max(p.r[0], p.r[1]) + m; p.lo = [Math.min(p.a[0], b[0]) - R, Math.min(p.a[1], b[1]) - R, Math.min(p.a[2], b[2]) - R]; p.hi = [Math.max(p.a[0], b[0]) + R, Math.max(p.a[1], b[1]) + R, Math.max(p.a[2], b[2]) + R]; }
}

/** Outward surface normal of the rest body at p (field gradient). */
export function surfaceNormal(build: HorseBuild, p: V3): V3 {
  const { pr } = primsOf(build);
  const e = 0.004, f = (x: number, y: number, z: number) => fieldOf(pr, x, y, z);
  const g: V3 = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)];
  const l = Math.hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l];
}

/** Where a ray from `o` (inside the body) along `d` first leaves the surface; falls back to surfaceHit from outside. */
export function surfaceExit(build: HorseBuild, o: V3, d: V3, maxT = 0.7): V3 | null {
  const { pr } = primsOf(build);
  if (fieldOf(pr, o[0], o[1], o[2]) >= 0) return surfaceHit(build, [o[0] + d[0] * maxT, o[1] + d[1] * maxT, o[2] + d[2] * maxT], [-d[0], -d[1], -d[2]], maxT);
  let t = 0, prev = 0;
  for (let i = 0; i < 400 && t < maxT; i++) {
    const f = fieldOf(pr, o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
    if (f >= 0) {
      // bisect between prev and t
      let a = prev, b = t;
      for (let k = 0; k < 20; k++) { const m = (a + b) / 2; if (fieldOf(pr, o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) >= 0) b = m; else a = m; }
      return [o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b];
    }
    prev = t; t += Math.max(-f * 0.8, 0.002);
  }
  return null;
}
