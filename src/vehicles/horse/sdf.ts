/**
 * Signed-distance body modelling for the horse (ours): ellipsoids and round cones blended with a
 * smooth minimum, meshed by surface nets on a narrow band, vertices projected onto the surface and
 * normals from the field gradient. Each primitive names the bone(s) it moves with, so the mesher
 * also returns skin weights.
 */
import type { V3 } from './rig';

export type Part = 'body' | 'neck' | 'head' | 'muzzle' | 'legF' | 'legH' | 'hoof' | 'tail' | 'mane';
export const PART_ID: Record<Part, number> = { body: 0, neck: 1, head: 2, muzzle: 3, legF: 4, legH: 5, hoof: 6, tail: 7, mane: 8 };

export interface Prim {
  kind: 'ell' | 'cone';
  /** ell: centre; cone: end a */
  a: V3;
  /** cone: end b */
  b?: V3;
  /** ell: radii; cone: [ra, rb, -] */
  r: V3;
  /** blend radius */
  k: number;
  /** lateral squash (cones): x distances are divided by this */
  sx?: number;
  /** carve: smoothly subtracted from everything added (grooves, hollows, nostrils); never the nearest part */
  sub?: boolean;
  /** cut flat at the ground (hooves) */
  floor?: boolean;
  /** bone index, or -1 = along the spine (weights by z) */
  bone: number;
  part: Part;
  /** leg index 0..3 for leg parts (markings), else -1 */
  leg: number;
  // derived
  lo?: V3; hi?: V3;
}

function bounds(p: Prim) {
  const m = p.k + 0.02;
  if (p.kind === 'ell') {
    p.lo = [p.a[0] - p.r[0] - m, p.a[1] - p.r[1] - m, p.a[2] - p.r[2] - m];
    p.hi = [p.a[0] + p.r[0] + m, p.a[1] + p.r[1] + m, p.a[2] + p.r[2] + m];
  } else {
    const b = p.b!, R = Math.max(p.r[0], p.r[1]) + m;
    p.lo = [Math.min(p.a[0], b[0]) - R, Math.min(p.a[1], b[1]) - R, Math.min(p.a[2], b[2]) - R];
    p.hi = [Math.max(p.a[0], b[0]) + R, Math.max(p.a[1], b[1]) + R, Math.max(p.a[2], b[2]) + R];
  }
}

/** Distance to one primitive (a bound, close to exact near the surface). */
export function primDist(p: Prim, x: number, y: number, z: number): number {
  let d: number;
  if (p.kind === 'ell') {
    const [rx, ry, rz] = p.r;
    const qx = (x - p.a[0]) / rx, qy = (y - p.a[1]) / ry, qz = (z - p.a[2]) / rz;
    const k0 = Math.sqrt(qx * qx + qy * qy + qz * qz);
    // first-order correction (Quilez): good near the surface
    const k1 = Math.sqrt((qx / rx) ** 2 + (qy / ry) ** 2 + (qz / rz) ** 2);
    d = k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
  } else {
    const a = p.a, b = p.b!, sx = p.sx ?? 1;
    // squash about the axis: x offsets from the axis line are divided by sx
    const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
    const L2 = bax * bax + bay * bay + baz * baz;
    let t = ((x - a[0]) * bax + (y - a[1]) * bay + (z - a[2]) * baz) / L2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = a[0] + bax * t;
    const px = cx + (x - cx) / sx;
    d = roundCone(px - a[0], y - a[1], z - a[2], bax, bay, baz, p.r[0], p.r[1]) * Math.min(1, sx);
  }
  if (p.floor) d = Math.max(d, -y);
  return d;
}

/** Quilez's round cone between a (origin, radius r1) and b (offset ba, radius r2). */
function roundCone(px: number, py: number, pz: number, bx: number, by: number, bz: number, r1: number, r2: number) {
  const l2 = bx * bx + by * by + bz * bz;
  const rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const y = px * bx + py * by + pz * bz;
  const z = y - l2;
  const qx = px * l2 - bx * y, qy = py * l2 - by * y, qz = pz * l2 - bz * y;
  const x2 = qx * qx + qy * qy + qz * qz;
  const y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

export function fieldOf(list: Prim[], x: number, y: number, z: number): number {
  let d = 1e9;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p.sub) continue;
    if (x < p.lo![0] - 0.05 || y < p.lo![1] - 0.05 || z < p.lo![2] - 0.05 || x > p.hi![0] + 0.05 || y > p.hi![1] + 0.05 || z > p.hi![2] + 0.05) {
      // outside the box: a cheap lower bound is enough unless it might be the nearest
      const dx = Math.max(p.lo![0] - x, 0, x - p.hi![0]), dy = Math.max(p.lo![1] - y, 0, y - p.hi![1]), dz = Math.max(p.lo![2] - z, 0, z - p.hi![2]);
      const lb = Math.hypot(dx, dy, dz);
      if (lb > d + p.k) continue;
    }
    d = smin(d, primDist(p, x, y, z), p.k);
  }
  // carves (smooth subtraction), only where their box reaches
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (!p.sub) continue;
    const m = p.k + 0.01;
    if (x < p.lo![0] - m || y < p.lo![1] - m || z < p.lo![2] - m || x > p.hi![0] + m || y > p.hi![1] + m || z > p.hi![2] + m) continue;
    d = -smin(-d, primDist(p, x, y, z), p.k);
  }
  return d;
}

export interface MeshOut {
  pos: Float32Array; nrm: Float32Array; index: Uint32Array;
  /** per vertex: the primitive that is nearest (for parts, legs and weights) */
  near: Int32Array;
}

/**
 * Surface nets over [lo, hi] at cell size h, evaluated only in blocks near the surface.
 */
export function mesh(prims: Prim[], lo: V3, hi: V3, h: number): MeshOut {
  for (const p of prims) bounds(p);
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const N = nx * ny * nz;
  const val = new Float32Array(N).fill(NaN);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const BS = 4;
  const bx = Math.ceil((nx - 1) / BS), by = Math.ceil((ny - 1) / BS), bz = Math.ceil((nz - 1) / BS);
  const diag = Math.sqrt(3) * BS * h;
  // block-local primitive lists
  for (let K = 0; K < bz; K++) for (let J = 0; J < by; J++) for (let I = 0; I < bx; I++) {
    const x0 = lo[0] + I * BS * h, y0 = lo[1] + J * BS * h, z0 = lo[2] + K * BS * h, s = BS * h;
    const cx = x0 + s / 2, cy = y0 + s / 2, cz = z0 + s / 2;
    const dc = fieldOf(prims, cx, cy, cz);
    if (Math.abs(dc) > diag * 0.75 + h) {
      // whole block on one side: fill its points with a sign-correct far value
      for (let k = 0; k <= BS; k++) for (let j = 0; j <= BS; j++) for (let i = 0; i <= BS; i++) {
        const ii = I * BS + i, jj = J * BS + j, kk = K * BS + k;
        if (ii >= nx || jj >= ny || kk >= nz) continue;
        const q = id(ii, jj, kk);
        if (Number.isNaN(val[q])) val[q] = dc;
      }
      continue;
    }
    const m = s * 0.9 + 0.12;
    const local = prims.filter((p) => !(p.hi![0] < x0 - m || p.lo![0] > x0 + s + m || p.hi![1] < y0 - m || p.lo![1] > y0 + s + m || p.hi![2] < z0 - m || p.lo![2] > z0 + s + m));
    for (let k = 0; k <= BS; k++) for (let j = 0; j <= BS; j++) for (let i = 0; i <= BS; i++) {
      const ii = I * BS + i, jj = J * BS + j, kk = K * BS + k;
      if (ii >= nx || jj >= ny || kk >= nz) continue;
      const q = id(ii, jj, kk);
      const v = fieldOf(local, lo[0] + ii * h, lo[1] + jj * h, lo[2] + kk * h);
      // a far fill from a neighbouring block may already be there: the exact value wins
      val[q] = v;
    }
  }
  // vertices: one per cell with a sign change
  const cellV = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1);
  const cid = (i: number, j: number, k: number) => i + (nx - 1) * (j + (ny - 1) * k);
  const P: number[] = [];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { const v = val[id(i + corners[c][0], j + corners[c][1], k + corners[c][2])]; cv[c] = v; if (v < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [e0, e1] of edges) {
      const a = cv[e0], b = cv[e1];
      if ((a < 0) === (b < 0)) continue;
      const t = a / (a - b);
      sx += corners[e0][0] + (corners[e1][0] - corners[e0][0]) * t;
      sy += corners[e0][1] + (corners[e1][1] - corners[e0][1]) * t;
      sz += corners[e0][2] + (corners[e1][2] - corners[e0][2]) * t;
      n++;
    }
    cellV[cid(i, j, k)] = P.length / 3;
    P.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
  }
  // quads across sign-changing grid edges
  const I: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (!flip) { const t = b; b = d; d = t; }
    // shorter diagonal
    const dac = (P[a * 3] - P[c * 3]) ** 2 + (P[a * 3 + 1] - P[c * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[c * 3 + 2]) ** 2;
    const dbd = (P[b * 3] - P[d * 3]) ** 2 + (P[b * 3 + 1] - P[d * 3 + 1]) ** 2 + (P[b * 3 + 2] - P[d * 3 + 2]) ** 2;
    if (dac <= dbd) I.push(a, b, c, a, c, d); else I.push(a, b, d, b, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = val[id(i, j, k)], b = val[id(i + 1, j, k)];
    if ((a < 0) === (b < 0)) continue;
    quad(cellV[cid(i, j - 1, k - 1)], cellV[cid(i, j, k - 1)], cellV[cid(i, j, k)], cellV[cid(i, j - 1, k)], a < 0);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = val[id(i, j, k)], b = val[id(i, j + 1, k)];
    if ((a < 0) === (b < 0)) continue;
    quad(cellV[cid(i - 1, j, k - 1)], cellV[cid(i - 1, j, k)], cellV[cid(i, j, k)], cellV[cid(i, j, k - 1)], a < 0);
  }
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = val[id(i, j, k)], b = val[id(i, j, k + 1)];
    if ((a < 0) === (b < 0)) continue;
    quad(cellV[cid(i - 1, j - 1, k)], cellV[cid(i, j - 1, k)], cellV[cid(i, j, k)], cellV[cid(i - 1, j, k)], a < 0);
  }
  // project onto the surface; normals from the gradient
  const nv = P.length / 3;
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), near = new Int32Array(nv);
  const e = h * 0.25;
  for (let v = 0; v < nv; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    const m = 0.15;
    const local = prims.filter((p) => !(p.hi![0] < x - m || p.lo![0] > x + m || p.hi![1] < y - m || p.lo![1] > y + m || p.hi![2] < z - m || p.lo![2] > z + m));
    const f = (a: number, b: number, c: number) => fieldOf(local, a, b, c);
    let gx = 0, gy = 0, gz = 0;
    for (let it = 0; it < 3; it++) {
      const d = f(x, y, z);
      gx = (f(x + e, y, z) - f(x - e, y, z)) / (2 * e); gy = (f(x, y + e, z) - f(x, y - e, z)) / (2 * e); gz = (f(x, y, z + e) - f(x, y, z - e)) / (2 * e);
      const g2 = gx * gx + gy * gy + gz * gz;
      if (g2 < 1e-8) break;
      const step = Math.max(-h * 0.5, Math.min(h * 0.5, d / g2));
      x -= gx * step; y -= gy * step; z -= gz * step;
      if (Math.abs(d) < h * 0.01) break;
    }
    const gl = Math.hypot(gx, gy, gz) || 1;
    pos[v * 3] = x; pos[v * 3 + 1] = Math.max(0, y); pos[v * 3 + 2] = z;
    nrm[v * 3] = gx / gl; nrm[v * 3 + 1] = gy / gl; nrm[v * 3 + 2] = gz / gl;
    let best = -1, bd = 1e9;
    for (let pi = 0; pi < prims.length; pi++) { if (prims[pi].sub) continue; const d = primDist(prims[pi], x, y, z); if (d < bd) { bd = d; best = pi; } }
    near[v] = best;
  }
  return { pos, nrm, index: new Uint32Array(I), near };
}
