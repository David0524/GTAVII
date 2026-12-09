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

/** The clear plastic slipcover over a sofa built with P.sofa at the same frame and length (seat, back and arms). */
export function slipcover(k: Kit, f: Frame, len: number) {
  const PL = { c: [0.95, 0.96, 0.97], pat: Pat.Plastic, p: 0, wear: 0 } as unknown as Mat;
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([lx, lz]) => toWorld(f, lx, lz));
    const xs = c.map((p) => p[0]), zs = c.map((p) => p[1]);
    k.box(Math.min(...xs), y0, Math.min(...zs), Math.max(...xs), y1, Math.max(...zs), PL, { glass: true, occlude: false });
  };
  box(-len / 2 + 0.15, 0.36, -0.42, len / 2 - 0.15, 0.5, 0.22);   // seat
  box(-len / 2 + 0.15, 0.5, 0.2, len / 2 - 0.15, 0.86, 0.43);     // back
  for (const s of [-1, 1]) box(s > 0 ? len / 2 - 0.19 : -len / 2 - 0.01, 0.3, -0.42, s > 0 ? len / 2 + 0.01 : -len / 2 + 0.19, 0.66, 0.43);   // arms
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
