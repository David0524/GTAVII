/**
 * Soft goods (oversight 9 Dec: "the flats top out on soft goods"): cloth that hangs, folds and sags rather than boxes.
 * Built from subdivided quads with procedural folds, so it stays cheap and bakes like everything else.
 *   pleatedCurtain  - a drape with vertical pleats and a sagging hem, on its rod
 *   drapedCloth     - a tablecloth / throw over a flat top with a wavy, hanging skirt
 *   slipcover       - the clear plastic cover over a good sofa (glass-pass sheen)
 *   doily           - a crocheted round with a scalloped edge
 *   clothesHorse    - a folding wooden drying rack with laundry hung over its rails
 *   turnDown        - a bed's top sheet folded back over the spread, with the pillow
 */
import { type Kit, type V3 } from './Kit';
import { M, type Mat, tint, Pat } from './materials';
import { toWorld, type Frame } from './props';

const lowSeg = (k: Kit, n: number) => (k.low ? Math.max(2, Math.round(n / 2)) : n);

/** A cloth on a table: over the edge in a soft round, hanging in shallow folds that differ along each side, a full fold standing out at every
 *  corner where the cloth has too much of itself. One skin: the sides meet at the corners. y: the table's top */
export function tableCloth(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, drop: number, mat: Mat) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = (x1 - x0) / 2, D = (z1 - z0) / 2, T = k.low ? [0, 0.05, 0.5, 1] : [0, 0.05, 0.25, 0.5, 0.75, 1], nT = T.length, yt = y + 0.004;
  /** side: 0 -x, 1 +x, 2 -z, 3 +z; a: along it from the middle, meters; t: 0 at the edge, 1 at the hem */
  const hang = (side: number, a: number, t: number): V3 => { const half = side < 2 ? D : W, s = side % 2 ? 1 : -1, e = half - Math.abs(a), w = Math.exp(-((e / 0.08) ** 2)), v = side * 2.1 + x0 * 3, wave = 0.5 + 0.5 * Math.sin(a * 19 + v + Math.sin(a * 7.3 + v * 2) * 1.6);
    if (t <= 0) return side < 2 ? [cx + s * W, yt, cz + a] : [cx + a, yt, cz + s * D];
    const rnd = Math.min(1, t / 0.05), corner = 0.005 * rnd + 0.03 * t + 0.022 * Math.sin(t * Math.PI * 0.8) * t, out = (0.006 * rnd + t * (0.004 + 0.022 * wave)) * (1 - w) + corner * w, sl = Math.sign(a) * corner * w, h = yt - (t < 0.05 ? 0.006 * rnd : 0.006 + (drop * (1 + 0.2 * w) - 0.006) * (t - 0.05) / 0.95) + (1 - w) * 0.004 * Math.sin(a * 11 + v) * t;
    return side < 2 ? [cx + s * (W + out), h, cz + a + sl] : [cx + a + sl, h, cz + s * (D + out)]; };
  const n = (L: number) => Math.max(4, Math.round(L / (k.low ? 0.16 : 0.036)) + 1), nz = n(D * 2), nx = k.low ? 2 : 4, dense = (N: number, half: number) => (j: number) => { const u = (j / N) * 2 - 1; return half * (Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.25)); };
  const az = dense(nz, D); k.surface(nx, 2, (i, j) => [x0 + (i / nx) * 2 * W, yt, z0 + j * D], [cx, y + 9, cz], mat);
  for (const q of [0, 1]) k.surface(nT - 1, nz, (i, j) => hang(q, az(j), T[i]), [cx + (q ? 9 : -9), y, cz], mat);
  const NX = n(W * 2), ax = dense(NX, W); for (const s of [2, 3]) k.surface(NX, nT - 1, (i, j) => hang(s, ax(i), T[j]), [cx, y, cz + (s === 2 ? -9 : 9)], mat);
}

/** One strip of quads through a list of points (each point a column bottom/top pair). */
function strip(k: Kit, cols: [V3, V3][], n: V3, m: Mat, glass = false, alt?: Mat) {
  for (let i = 0; i < cols.length - 1; i++) {
    const [a0, a1] = cols[i], [b0] = cols[i + 1];
    k.quad(a0, [b0[0] - a0[0], b0[1] - a0[1], b0[2] - a0[2]], [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]], n, alt && i % 2 ? alt : m, { tess: 99, glass });
  }
}

/** A pleated drape hanging from yTop to yBot across (ax,az)-(bx,bz), standing off the wall along its normal (nx,nz). */
export function pleatedCurtain(k: Kit, ax: number, az: number, bx: number, bz: number, nx: number, nz: number, yTop: number, yBot: number, mat: Mat, o: { pleat?: number; sag?: number; off?: number; rod?: boolean } = {}) {
  const L = Math.hypot(bx - ax, bz - az); if (L < 0.2) return;
  const ux = (bx - ax) / L, uz = (bz - az) / L, pw = o.pleat ?? 0.09, off = o.off ?? 0.08, sag = o.sag ?? 0.05;
  const n = Math.max(2, Math.round(L / pw)), segs = k.low ? Math.ceil(n / 2) : n;
  const cols: [V3, V3][] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, s = t * L, depth = off + (i % 2 ? 0.065 : -0.015) * (1 - 0.3 * Math.abs(t - 0.5));   // v2: deeper pleats
    const hem = yBot + sag * Math.sin(Math.PI * t) * 0.6 + (i % 2 ? 0.015 : 0);                              // the hem dips between hooks
    const flare = (i % 2 ? 0.035 : 0.01);                                                                      // and flares out at the bottom
    cols.push([[ax + ux * s + nx * (depth + flare), hem, az + uz * s + nz * (depth + flare)], [ax + ux * s + nx * depth, yTop, az + uz * s + nz * depth]]);
  }
  strip(k, cols, [nx, 0, nz], mat, false, { ...mat, c: mat.c.map((v) => v * 0.62) as typeof mat.c });   // pleat faces alternate light and shadow
  if (o.rod !== false) k.tube([ax - ux * 0.08 + nx * (off + 0.02), yTop + 0.03, az - uz * 0.08 + nz * (off + 0.02)], [bx + ux * 0.08 + nx * (off + 0.02), yTop + 0.03, bz + uz * 0.08 + nz * (off + 0.02)], 0.011, tint(M.chrome, '#a08850'), 6);
}

/** A cloth over an axis-aligned top (x0..x1, z0..z1 at height y), its skirt falling `drop` with a wavy hem. */
export function drapedCloth(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, drop: number, mat: Mat) {
  k.quad([x0, y + 0.003, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, 1, 0], mat, { tess: 99 });
  const side = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => {
    const L = Math.hypot(bx - ax, bz - az), n = lowSeg(k, Math.max(3, Math.round(L / 0.08)));
    const cols: [V3, V3][] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, w = Math.sin(t * Math.PI * Math.max(2, Math.round(L / 0.25))) * 0.018;
      const corner = Math.min(t, 1 - t) < 0.08 ? 0.75 : 1;   // the cloth lifts at the corners
      cols.push([[x + nx * (0.012 + w + 0.01), y - drop * corner, z + nz * (0.012 + w + 0.01)], [x + nx * 0.006, y + 0.003, z + nz * 0.006]]);
    }
    strip(k, cols, [nx, 0, nz], mat);
  };
  side(x0, z0, x1, z0, 0, -1); side(x1, z1, x0, z1, 0, 1); side(x0, z1, x0, z0, -1, 0); side(x1, z0, x1, z1, 1, 0);
}

/**
 * A box with rounded edges and corners (radius r), as plain geometry with smooth normals: each face is a grid whose outer
 * rows bend through the edge round, so neighbouring faces meet on a shared 45-degree seam. Local frame (x along, y up,
 * z back), centred at (cx, cy, cz), half extents (hx, hy, hz). The bottom face is left open.
 */
function roundedBox(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, r: number, low: boolean) {
  const P: number[] = [], N: number[] = [], I: number[] = [];
  const steps = (h: number) => { const rr = Math.min(r, h * 0.9); return low ? [-h, -h + rr, h - rr, h] : [-h, -h + rr * 0.3, -h + rr, 0, h - rr, h - rr * 0.3, h]; };
  const H = [hx, hy, hz], R = H.map((h) => Math.min(r, h * 0.9));
  for (const [ax, sg] of [[0, -1], [0, 1], [1, 1], [2, -1], [2, 1]] as [number, number][]) {   // no bottom face (y-)
    const ua = (ax + 1) % 3, va = (ax + 2) % 3, us = steps(H[ua]), vs = steps(H[va]), base = P.length / 3;
    for (const v of vs) for (const u of us) {
      const p = [0, 0, 0]; p[ax] = sg * H[ax]; p[ua] = u; p[va] = v;
      const q = p.map((x, a) => Math.max(-(H[a] - R[a]), Math.min(H[a] - R[a], x)));
      let n = p.map((x, a) => x - q[a]); const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((x) => x / l);
      P.push(cx + q[0] + n[0] * R[0], cy + q[1] + n[1] * R[1], cz + q[2] + n[2] * R[2]); N.push(n[0], n[1], n[2]);
    }
    const nu = us.length;
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const a = base + j * nu + i, b = a + 1, c = a + nu, d = c + 1;
      // outward winding: (u x v) points along +ax, so flip for the negative faces
      if (sg > 0) I.push(a, b, d, a, d, c); else I.push(a, d, b, a, c, d);
    }
  }
  return { P, N, I };
}

/**
 * The clear plastic slipcover over a good sofa (frame as the sofa's, len its length). v2 (oversight 9 Dec: "reads
 * lavender-grey, not red under plastic"): rounded cushions with smooth normals so the sheen grows toward the silhouettes
 * instead of drawing pale box lines; the material is fresnel-rim only (face-on ~0, no white base), so the red reads first.
 */
export function slipcover(k: Kit, f: Frame, len: number) {
  const PL = { c: [0.95, 0.96, 0.97], pat: Pat.Plastic, p: 0, wear: 0 } as unknown as Mat;
  const parts: [number, number, number, number, number, number, number][] = [   // x0, y0, z0, x1, y1, z1, edge radius
    [-len / 2 + 0.15, 0.36, -0.43, len / 2 - 0.15, 0.51, 0.23, 0.06],   // seat
    [-len / 2 + 0.15, 0.5, 0.19, len / 2 - 0.15, 0.87, 0.44, 0.09],     // back
    [len / 2 - 0.2, 0.3, -0.43, len / 2 + 0.02, 0.67, 0.44, 0.08],      // arms
    [-len / 2 - 0.02, 0.3, -0.43, -len / 2 + 0.2, 0.67, 0.44, 0.08],
  ];
  for (const [x0, y0, z0, x1, y1, z1, r] of parts) {
    const g = roundedBox((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, r, k.low);
    const positions: number[] = [], normals: number[] = [];
    for (let i = 0; i < g.P.length; i += 3) {
      const [wx, wz] = toWorld(f, g.P[i], g.P[i + 2]); positions.push(wx, g.P[i + 1], wz);
      const [nx, nz] = toWorld({ x: 0, z: 0, yaw: f.yaw }, g.N[i], g.N[i + 2]); normals.push(nx, g.N[i + 1], nz);
    }
    k.rawMesh({ positions, normals, colors: positions.map((_, i) => PL.c[i % 3]), indices: g.I }, 0, 0, 0, 0, 1, Pat.Plastic as Mat['pat'], true);
  }
  // the plastic sags off the seat front in a loose skirt that bellies between the arms
  const n = k.low ? 4 : 8, cols: [V3, V3][] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, lx = -len / 2 + 0.05 + t * (len - 0.1), belly = Math.sin(t * Math.PI) * 0.025; const [bx, bz] = toWorld(f, lx, -0.45 - belly), [tx, tz] = toWorld(f, lx, -0.425); cols.push([[bx, 0.26 - belly * 1.5, bz], [tx, 0.5, tz]]); }
  const [fnx, fnz] = toWorld({ x: 0, z: 0, yaw: f.yaw }, 0, -1); strip(k, cols, [fnx, 0, fnz], { ...PL } as Mat, true);
}

/** A crocheted doily lying on a surface at (x, y, z), radius r. */
export function doily(k: Kit, x: number, y: number, z: number, r: number, col = '#f4f0e4') {
  if (k.low) return;   // too small to read on a phone
  const m = tint(M.paper, col);
  k.cyl(x, y, z, r * 0.82, 0.002, m, lowSeg(k, 16));
  const n = lowSeg(k, 12);
  for (let q = 0; q < n; q++) { const a = (q / n) * Math.PI * 2; k.cyl(x + Math.cos(a) * r * 0.85, y, z + Math.sin(a) * r * 0.85, r * 0.2, 0.0018, m, 6); }
}

/** A folding clothes horse at a frame (local x along it), w wide, h tall, with laundry over the rails. */
export function clothesHorse(k: Kit, f: Frame, w = 0.9, h = 1.3, laundry: string[] = ['#e8e4d8', '#9ab0c8', '#d8a8a0', '#c8c0a0']) {
  const WOOD = tint(M.wood, '#c8a870'), W = (x: number, y: number, z: number): V3 => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; };
  for (const sz of [-0.28, 0.28]) for (const sx of [-w / 2, w / 2]) k.tube(W(sx, 0, sz), W(sx, h, sz * 0.15), 0.014, WOOD, 5);   // splayed legs
  const rails = [0.55, 0.9, h - 0.04];
  for (const y of rails) for (const sz of [-1, 1]) { const zz = sz * 0.28 * (1 - y / h) + sz * 0.04; k.tube(W(-w / 2, y, zz), W(w / 2, y, zz), 0.009, WOOD, 5); }
  // laundry: each piece hangs over a rail as two sagging panels (front and back)
  let q = 0;
  for (const y of rails.slice(1)) for (let x = -w / 2 + 0.08; x < w / 2 - 0.15 && q < (k.low ? 2 : 5); x += 0.3, q++) {
    const cw = 0.24, drop = 0.28 + (q % 3) * 0.08, m = tint(M.fabricCamel, laundry[q % laundry.length]), zz = 0.28 * (1 - y / h) + 0.04;
    for (const s of [-1, 1]) {
      const cols: [V3, V3][] = [];
      for (let i = 0; i <= 3; i++) { const t = i / 3, lx = x + t * cw, sagY = y - drop - Math.sin(t * Math.PI) * 0.03; cols.push([W(lx, sagY, s * (zz + 0.02)), W(lx, y + 0.01, s * zz)]); }
      const [nx, nz] = toWorld({ x: 0, z: 0, yaw: f.yaw }, 0, s); strip(k, cols, [nx, 0, nz], m);
    }
  }
}

/** A turned-down top sheet and a pillow on a bed built with DM.bed at the same frame (w wide, top at y). */
export function turnDown(k: Kit, f: Frame, w: number, y = 0.62, sheet = '#f2efe6') {
  const S = tint(M.fabricCamel, sheet), W = (x: number, yy: number, z: number): V3 => { const [wx, wz] = toWorld(f, x, z); return [wx, yy, wz]; };
  const [nx, nz] = toWorld({ x: 0, z: 0, yaw: f.yaw }, 0, 1);
  // the fold: a band of sheet lying back over the spread, with a soft rolled edge
  k.quad(W(-w / 2 + 0.05, y + 0.012, 0.55), [W(w / 2 - 0.05, 0, 0)[0] - W(-w / 2 + 0.05, 0, 0)[0], 0, W(w / 2 - 0.05, 0, 0)[2] - W(-w / 2 + 0.05, 0, 0)[2]], [nx * 0.32, 0, nz * 0.32], [0, 1, 0], S, { tess: 99 });
  { const a = W(-w / 2 + 0.05, y + 0.02, 0.86), b = W(w / 2 - 0.05, y + 0.02, 0.86); k.quad(a, [b[0] - a[0], 0, b[2] - a[2]], [nx * 0.06, 0, nz * 0.06], [0, 1, 0], S, { tess: 99 }); }   // the rolled edge (a raised strip; cloth is not a prop)
  // the pillow: a soft bolster-like lump at the head
  k.tube(W(-w / 2 + 0.18, y + 0.06, 0.28), W(w / 2 - 0.18, y + 0.06, 0.28), 0.07, tint(M.fabricCamel, '#f6f4ee'), k.low ? 6 : 10);
}

/**
 * A crocheted afghan folded over one arm of a sofa (frame as the sofa's, len its length; side -1 = the local -x arm):
 * it runs up the inside of the arm, over the top and hangs down the outside to a wavy hem, in granny-square stripes with
 * a dark border colour. Lies just proud of the slipcover's arm (top 0.67 m).
 */
export function throwOverArm(k: Kit, f: Frame, len: number, side: -1 | 1 = -1, cols = ['#c89a3a', '#d8642a', '#6a3a22', '#e8d8a8', '#8a6a2a']) {
  const ax = side * (len / 2 + 0.03), inner = side * (len / 2 - 0.22);
  // the profile across the arm (local x, y), from the inside drape over the top to the outside hem
  const prof: [number, number][] = [[inner, 0.52], [inner + side * 0.01, 0.62], [inner + side * 0.05, 0.695], [side * (len / 2 - 0.06), 0.705], [ax - side * 0.01, 0.69], [ax + side * 0.012, 0.6], [ax + side * 0.02, 0.45], [ax + side * 0.026, 0.3]];
  const z0 = -0.32, z1 = 0.28, nz = k.low ? 3 : 6;
  const R = (lx: number, ly: number, lz: number): V3 => { const [wx, wz] = toWorld(f, lx, lz); return [wx, ly, wz]; };
  const mats = cols.map((c) => tint(M.fabricCamel, c));
  for (let i = 0; i < prof.length - 1; i++) {
    const [xa, ya] = prof[i], [xb, yb] = prof[i + 1];
    let nx = -(yb - ya) * side, ny = (xb - xa) * side; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;   // outward
    const [wnx, wnz] = toWorld({ x: 0, z: 0, yaw: f.yaw }, nx, 0);
    for (let j = 0; j < nz; j++) {
      const za = z0 + (z1 - z0) * j / nz, zb = z0 + (z1 - z0) * (j + 1) / nz;
      const hem = (z: number) => (i === prof.length - 2 ? Math.sin(z * 31) * 0.018 : 0);   // the scalloped bottom edge
      const p = R(xa, ya, za), q = R(xb, yb + hem(za), za), r2 = R(xa, ya, zb);
      k.quad(p, [q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r2[0] - p[0], r2[1] - p[1], r2[2] - p[2]], [wnx, ny, wnz], mats[(i + j * 2) % mats.length], { tess: 99 });
    }
  }
}
