/**
 * Civic and office kit (art pass, oversight 3 Dec: "real meshes, with bevels, legs, panels and trim"): the pieces the
 * bank, precinct and other public interiors share. Shapes are built from bevelled boxes, cylinders and tubes so each
 * object reads by silhouette, not as a slab. Frame convention as props.ts: local x runs along the wall, local z is
 * depth into the wall (+z = toward the wall), the object faces local -z.
 */
import type { Kit } from './Kit';
import { M, type Mat, tint, Pat } from './materials';
import { pbox, toWorld, type Frame } from './props';
import { bb } from './propsGap';
import models from '../props/manifest.json';

/** A scanned leaf crown from the model manifest at scale s: its key, plan radius and height (null when not fetched). */
export function plantCrown(key: 'fern' | 'fern_small' | 'calathea' | 'potted_plant', s = 1) {
  const e = (models as Record<string, { bounds: number[] }>)[key]; if (!e) return null;
  const b = e.bounds; return { key, s, r: Math.max(-b[0], -b[2], b[3], b[5]) * s, h: b[4] * s };
}

const fr = (f: Frame, x: number, z: number) => toWorld(f, x, z);

/**
 * A potted plant in a bronze or ceramic urn. Medium and up (oversight 3 Dec: the folded-paper fronds read as green slabs):
 * a CC0 scanned leaf crown with alpha-card leaves (Poly Haven, props/manifest.json) seated in the kit urn, a big fern for
 * lobby-height plants (h >= 1.6), a calathea otherwise. Low (phone budget) keeps the cheap procedural fronds. Records a
 * 'plant' box so the validator's camera check sees the leaves, not only the urn.
 */
export function pottedPalm(k: Kit, x: number, z: number, urn: Mat = tint(M.chrome, '#8a6a3a'), h = 1.7) {
  k.cyl(x, 0, z, 0.2, 0.08, urn, 12, { collide: true });
  k.cyl(x, 0.08, z, 0.16, 0.42, urn, 14, { r1: 0.26 });
  k.cyl(x, 0.5, z, 0.27, 0.05, tint(urn, '#a8885a'), 14);
  k.cyl(x, 0.52, z, 0.24, 0.02, tint(M.concrete, '#3a2a1c'), 12);
  const crown = plantCrown(h >= 1.6 ? 'fern' : 'calathea', h >= 1.6 ? 1.8 : Math.min(2, Math.max(0.9, (h - 0.54) / 0.42)));
  if (!k.low && crown) {
    k.model(crown.key, x, 0.53, z, k.rng.range(0, Math.PI * 2), crown.s);
    k.record('plant', x - crown.r, 0, z - crown.r, x + crown.r, 0.53 + crown.h, z + crown.r);
    return;
  }
  k.record('plant', x - h * 0.4, 0, z - h * 0.4, x + h * 0.4, h, z + h * 0.4);
  const leaf = tint(M.fabricBrown, '#4a6a34'), dark = tint(M.fabricBrown, '#34502a');
  const r = k.rng;
  const nf = k.low ? 5 : 9;
  for (let q = 0; q < nf; q++) {
    const a = (q / nf) * Math.PI * 2 + r.range(-0.2, 0.2), lean = r.range(0.35, 0.7), len = h * r.range(0.55, 0.8);
    const sx = x + Math.cos(a) * 0.04, sz = z + Math.sin(a) * 0.04;
    const mx = sx + Math.cos(a) * len * lean * 0.6, mz = sz + Math.sin(a) * len * lean * 0.6, my = 0.54 + len * 0.85;
    const ex = sx + Math.cos(a) * len * lean, ez = sz + Math.sin(a) * len * lean, ey = 0.54 + len * 0.55;
    k.tube([sx, 0.54, sz], [mx, my, mz], 0.012, dark, 4);
    k.tube([mx, my, mz], [ex, ey, ez], 0.01, dark, 4);
    // leaflets: flat blades either side of the frond's outer half
    for (let t = 0.3; t < 1; t += k.low ? 0.45 : 0.14) {
      const px = mx + (ex - mx) * t, py = my + (ey - my) * t, pz = mz + (ez - mz) * t, s = 0.16 * (1.1 - t);
      k.tube([px, py, pz], [px - Math.sin(a) * s, py - 0.06, pz + Math.cos(a) * s], 0.022, q % 2 ? leaf : dark, 3);
      k.tube([px, py, pz], [px + Math.sin(a) * s, py - 0.06, pz - Math.cos(a) * s], 0.022, q % 2 ? dark : leaf, 3);
    }
  }
}

/** A rectangular rug with a border and a field (a centre medallion when large). */
export function rug(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, field: Mat, border: Mat, fringe?: Mat) {
  k.box(x0, y + 0.002, z0, x1, y + 0.012, z1, border, { occlude: false });
  k.box(x0 + 0.14, y + 0.012, z0 + 0.14, x1 - 0.14, y + 0.016, z1 - 0.14, field, { occlude: false });
  if (x1 - x0 > 1.6 && z1 - z0 > 1.6) k.cyl((x0 + x1) / 2, y + 0.016, (z0 + z1) / 2, Math.min(x1 - x0, z1 - z0) * 0.18, 0.004, border, 16);
  // knotted fringe on the two short ends: threads on High/Medium, one strip on Low
  if (fringe) {
    const alongX = x1 - x0 < z1 - z0;   // the short ends run along x when the rug is longer in z
    for (const e of [0, 1]) {
      if (k.low) { if (alongX) { const z = e ? z1 : z0 - 0.07; k.box(x0, y + 0.002, z, x1, y + 0.006, z + 0.07, fringe, { occlude: false }); } else { const x = e ? x1 : x0 - 0.07; k.box(x, y + 0.002, z0, x + 0.07, y + 0.006, z1, fringe, { occlude: false }); } continue; }
      const L = alongX ? x1 - x0 : z1 - z0;
      for (let t = 0.02; t < L - 0.01; t += 0.04) {
        const len = 0.06 + k.wr.range(-0.012, 0.012);
        if (alongX) { const x = x0 + t, z = e ? z1 : z0 - len; k.box(x, y + 0.002, z, x + 0.012, y + 0.006, z + len, fringe, { occlude: false }); }
        else { const z = z0 + t, x = e ? x1 : x0 - len; k.box(x, y + 0.002, z, x + len, y + 0.006, z + 0.012, fringe, { occlude: false }); }
      }
    }
  }
}

/**
 * A chesterfield (oversight: "the lobby sofas are boxes"): bun feet, a plinth with piping, loose seat cushions, a back
 * as high as the rolled arms, a diamond of tufting buttons on the back. Frame: x along the length, front toward -z.
 */
export function chesterfield(k: Kit, f: Frame, len: number, mat: Mat, wood: Mat = tint(M.woodDark, '#3a2416')) {
  const dark = { ...mat, c: mat.c.map((v) => v * 0.62) as Mat['c'] }, h = len / 2;
  for (const [lx, lz] of [[-h + 0.1, -0.36], [h - 0.1, -0.36], [-h + 0.1, 0.36], [h - 0.1, 0.36]]) { const [wx, wz] = fr(f, lx, lz); k.cyl(wx, 0, wz, 0.04, 0.09, wood, 8); }
  bb(k, f, -h, 0.09, -0.43, h, 0.42, 0.43, mat, 0.05, { collide: 'cover' });
  { const [ax, az] = fr(f, -h + 0.2, -0.43), [bx2, bz2] = fr(f, h - 0.2, -0.43); k.tube([ax, 0.42, az], [bx2, 0.42, bz2], 0.012, dark, 5); }
  const n = Math.max(1, Math.round((len - 0.5) / 0.68)), cw = (len - 0.5) / n;
  for (let q = 0; q < n; q++) { const cx = -h + 0.25 + q * cw; bb(k, f, cx + 0.008, 0.42, -0.41, cx + cw - 0.008, 0.535, 0.25, mat, 0.05); }
  bb(k, f, -h + 0.17, 0.42, 0.25, h - 0.17, 0.8, 0.45, mat, 0.06);
  for (let row = 0; row < 3; row++) for (let x = -h + 0.3 + (row % 2) * 0.08; x < h - 0.28; x += 0.16) pbox(k, f, x - 0.011, 0.56 + row * 0.08 - 0.011, 0.236, x + 0.011, 0.56 + row * 0.08 + 0.011, 0.252, dark);
  for (const sd of [-1, 1]) {
    const ax = sd * (h - 0.09);
    bb(k, f, ax - 0.09, 0.42, -0.43, ax + 0.09, 0.68, 0.45, mat, 0.04);
    const [p0x, p0z] = fr(f, ax + sd * 0.01, -0.44), [p1x, p1z] = fr(f, ax + sd * 0.01, 0.45);
    k.tube([p0x, 0.71, p0z], [p1x, 0.71, p1z], 0.11, mat, k.low ? 6 : 10);
    k.tube([p0x, 0.6, p0z], [p0x, 0.82, p0z], 0.012, dark, 4);   // piping round the scroll face (a hint)
  }
  const [c0x, c0z] = fr(f, -h, -0.45), [c1x, c1z] = fr(f, h, 0.45);
  k.record('sofa', Math.min(c0x, c1x), 0, Math.min(c0z, c1z), Math.max(c0x, c1x), 0.82, Math.max(c0z, c1z));
}

/** A leather club chair: short legs, a deep plinth with piping, a loose cushion, rolled arms and a rolled, tufted back. */
export function clubChair(k: Kit, f: Frame, mat: Mat, wood: Mat = tint(M.woodDark, '#3a2416')) {
  const dark = { ...mat, c: mat.c.map((v) => v * 0.62) as Mat['c'] };
  for (const [lx, lz] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) { const [wx, wz] = fr(f, lx, lz); k.cyl(wx, 0, wz, 0.022, 0.12, wood, 6, { r1: 0.016 }); }
  bb(k, f, -0.42, 0.12, -0.41, 0.42, 0.4, 0.42, mat, 0.06, { collide: 'cover' });
  { const [ax, az] = fr(f, -0.28, -0.41), [bx2, bz2] = fr(f, 0.28, -0.41); k.tube([ax, 0.4, az], [bx2, 0.4, bz2], 0.011, dark, 5); }
  bb(k, f, -0.27, 0.4, -0.39, 0.27, 0.51, 0.24, mat, 0.05);
  bb(k, f, -0.29, 0.4, 0.22, 0.29, 0.86, 0.42, mat, 0.07);
  { const [ax, az] = fr(f, -0.3, 0.33), [bx2, bz2] = fr(f, 0.3, 0.33); k.tube([ax, 0.88, az], [bx2, 0.88, bz2], 0.09, mat, k.low ? 6 : 10); }
  for (let row = 0; row < 2; row++) for (let q = 0; q < 4 - row; q++) { const x = -0.18 + row * 0.06 + q * 0.12; pbox(k, f, x - 0.011, 0.6 + row * 0.1 - 0.011, 0.206, x + 0.011, 0.6 + row * 0.1 + 0.011, 0.222, dark); }
  for (const sd of [-1, 1]) {
    bb(k, f, sd * 0.35 - 0.07, 0.4, -0.41, sd * 0.35 + 0.07, 0.6, 0.42, mat, 0.035);
    const [p0x, p0z] = fr(f, sd * 0.35, -0.42), [p1x, p1z] = fr(f, sd * 0.35, 0.4);
    k.tube([p0x, 0.63, p0z], [p1x, 0.63, p1z], 0.08, mat, k.low ? 6 : 10);
  }
}

/** Bronze stanchions with velvet ropes between points (a queue lane). */
export function stanchions(k: Kit, pts: [number, number][], metal: Mat, rope: Mat, y = 0) {
  pts.forEach(([x, z], q) => {
    k.cyl(x, y, z, 0.15, 0.03, metal, 12); k.cyl(x, y + 0.03, z, 0.05, 0.05, metal, 10, { r1: 0.025 });
    k.cyl(x, y + 0.08, z, 0.022, 0.86, metal, 8); k.cyl(x, y + 0.94, z, 0.045, 0.05, metal, 10);
    k.cyl(x, y + 0.99, z, 0.03, 0.03, metal, 8, { r1: 0.01 });
    const n = pts[q + 1]; if (!n) return;
    const mx = (x + n[0]) / 2, mz = (z + n[1]) / 2;   // a rope sags between posts
    k.tube([x, y + 0.9, z], [mx, y + 0.74, mz], 0.022, rope, 6); k.tube([mx, y + 0.74, mz], [n[0], y + 0.9, n[1]], 0.022, rope, 6);
  });
}

/** A big wall clock facing (nx, nz): bronze bezel, cream dial, twelve hour marks, two hands. */
export function bigClock(k: Kit, x: number, y: number, z: number, nx: number, nz: number, R = 0.45, bezel: Mat = tint(M.chrome, '#8a6a3a')) {
  const p = (d: number): [number, number, number] => [x + nx * d, y, z + nz * d];
  k.tube(p(0), p(0.08), R, bezel, 24);
  k.tube(p(0.08), p(0.085), R * 0.9, tint(M.enamelWhite, '#f0e8d4'), 24);
  const ux = -nz, uz = nx;   // the dial's horizontal axis
  for (let q = 0; q < (k.low ? 0 : 12); q++) {
    const a = (q / 12) * Math.PI * 2, rr = R * 0.78, s = q % 3 ? 0.03 : 0.06;
    const cx = x + nx * 0.088 + ux * Math.cos(a) * rr, cy = y + Math.sin(a) * rr, cz = z + nz * 0.088 + uz * Math.cos(a) * rr;
    k.tube([cx, cy, cz], [cx + ux * Math.cos(a) * s, cy + Math.sin(a) * s, cz + uz * Math.cos(a) * s], 0.008, M.black, 3);
  }
  const hand = (a: number, l: number, w: number) => k.tube(p(0.092), [x + nx * 0.092 + ux * Math.cos(a) * l, y + Math.sin(a) * l, z + nz * 0.092 + uz * Math.cos(a) * l], w, M.black, 3);
  hand(Math.PI / 2 - 0.9, R * 0.5, 0.012); hand(Math.PI / 2 + 2.2, R * 0.72, 0.008);
  k.tube(p(0.085), p(0.1), 0.025, bezel, 8);
}

/** A flag on a floor stand: weighted base, a pole with an eagle finial, the flag hanging in folds. */
export function flagStand(k: Kit, x: number, z: number, cloth: Mat, metal: Mat = tint(M.chrome, '#b08a4a')) {
  k.cyl(x, 0, z, 0.2, 0.06, metal, 12, { collide: true }); k.cyl(x, 0.06, z, 0.08, 0.08, metal, 10, { r1: 0.03 });
  k.cyl(x, 0.14, z, 0.018, 2.2, tint(M.woodDark, '#6a4a2a'), 8);
  k.cyl(x, 2.34, z, 0.04, 0.05, metal, 8); k.cyl(x, 2.39, z, 0.03, 0.1, metal, 6, { r1: 0.005 });
  for (let q = 0; q < 6; q++) k.box(x + 0.02 + q * 0.0, 1.35 - q * 0.02, z - 0.04 + (q % 2) * 0.02, x + 0.05, 2.3, z + 0.04 + (q % 2) * 0.02 + q * 0.11, cloth, { occlude: false });
}

/** A pedestal desk: plinth, two drawer pedestals with panelled drawers and brass pulls, a modesty panel, a bevelled top
 *  with a leather inset, then a blotter, pen set, phone, in-tray and a nameplate. */
export function pedestalDesk(k: Kit, f: Frame, w: number, d: number, wood: Mat, o: { leather?: Mat; phone?: boolean; lamp?: boolean } = {}) {
  const pull = tint(M.chrome, '#b08a4a'), dk = tint(wood, '#2a1a10');
  for (const sx of [-w / 2, w / 2 - 0.44]) {
    pbox(k, f, sx - 0.01, 0, 0.0, sx + 0.45, 0.08, d - 0.02, dk, { occlude: false });                                   // plinth
    pbox(k, f, sx, 0.08, 0.02, sx + 0.44, 0.72, d - 0.04, wood, { collide: 'cover', breakable: 'table' });
    for (let q = 0; q < 3; q++) {
      const y0 = 0.11 + q * 0.2;
      pbox(k, f, sx + 0.03, y0, 0.005, sx + 0.41, y0 + 0.17, 0.02, tint(wood, '#5a3820'), { occlude: false });           // drawer front
      pbox(k, f, sx + 0.06, y0 + 0.03, -0.002, sx + 0.38, y0 + 0.14, 0.005, tint(wood, '#6a4428'), { occlude: false });    // its raised field
      const [px, pz] = fr(f, sx + 0.22, -0.01); k.cyl(px, y0 + 0.08, pz, 0.012, 0.012, pull, 6);
    }
  }
  pbox(k, f, -w / 2 + 0.44, 0.3, d - 0.08, w / 2 - 0.44, 0.7, d - 0.05, wood, { occlude: false });                        // modesty panel
  pbox(k, f, -w / 2 + 0.46, 0.64, 0.02, w / 2 - 0.46, 0.72, 0.05, tint(wood, '#5a3820'), { occlude: false });              // centre drawer
  { const [cx, cz] = fr(f, 0, d / 2); const yaw = f.yaw; k.bbox(cx, 0.745, cz, w / 2 + 0.03, 0.025, d / 2 + 0.03, yaw, wood, 0.012, { occlude: false }); }
  pbox(k, f, -w / 2 + 0.12, 0.77, 0.1, w / 2 - 0.12, 0.774, d - 0.1, o.leather ?? tint(M.vinylBrown, '#2a4a34'), { occlude: false });   // leather inset
  pbox(k, f, -0.32, 0.774, 0.14, 0.32, 0.78, 0.5, tint(M.paper, '#3a5a44'), { occlude: false });                          // blotter
  pbox(k, f, -0.31, 0.774, 0.14, -0.27, 0.784, 0.5, tint(M.vinylBrown, '#3a2414'), { occlude: false });
  pbox(k, f, 0.27, 0.774, 0.14, 0.31, 0.784, 0.5, tint(M.vinylBrown, '#3a2414'), { occlude: false });
  { const [px, pz] = fr(f, 0, 0.6); k.bbox(px, 0.79, pz, 0.12, 0.015, 0.05, f.yaw, tint(M.marble, '#3a3a34'), 0.005, { occlude: false }); k.tube([px - 0.05, 0.8, pz], [px - 0.07, 0.95, pz + 0.03], 0.006, M.black, 4); k.tube([px + 0.05, 0.8, pz], [px + 0.07, 0.95, pz + 0.03], 0.006, M.black, 4); }   // pen set
  if (o.phone !== false) {   // a rotary desk phone: body, dial, the handset on its cradle
    const [hx, hz] = fr(f, w / 2 - 0.28, 0.3);
    k.bbox(hx, 0.81, hz, 0.1, 0.035, 0.12, f.yaw, M.black, 0.02, { occlude: false });
    k.cyl(hx, 0.845, hz, 0.045, 0.006, tint(M.chrome, '#c8c4b8'), 12);
    const [a0, b0] = fr(f, w / 2 - 0.4, 0.3), [a1, b1] = fr(f, w / 2 - 0.16, 0.3);
    k.tube([a0, 0.88, b0], [a1, 0.88, b1], 0.022, M.black, 6);
  }
  { let y = 0.774; for (let q = 0; q < 3; q++) { pbox(k, f, -w / 2 + 0.12, y, 0.2 + q * 0.004, -w / 2 + 0.42, y + 0.008, 0.52, tint(M.paper, q % 2 ? '#f0ead8' : '#e0d8c0'), { occlude: false }); y += 0.008; }
    pbox(k, f, -w / 2 + 0.1, 0.774, 0.18, -w / 2 + 0.44, 0.83, 0.54, tint(wood, '#7a5434'), { occlude: false, collide: false }); }   // in-tray with letters
  pbox(k, f, -0.16, 0.774, 0.02, 0.16, 0.83, 0.05, tint(M.chrome, '#b08a4a'), { occlude: false });                        // nameplate
  if (o.lamp) bankersLamp(k, ...fr(f, w / 2 - 0.25, d - 0.18));
}

/** The banker's lamp: brass base and stem, a green glass shade, a warm pool of light. */
export function bankersLamp(k: Kit, x: number, z: number, y = 0.78, power = 1.0) {
  const brass = tint(M.chrome, '#b08a4a');
  k.cyl(x, y, z, 0.07, 0.02, brass, 10); k.cyl(x, y + 0.02, z, 0.012, 0.3, brass, 6);
  k.tube([x - 0.17, y + 0.33, z], [x + 0.17, y + 0.33, z], 0.07, tint(M.glass, '#2a7a44', { e: 0.25 }), 10);
  k.light(x, y + 0.25, z, [1.0, 0.86, 0.6], power, 'shade', 0, 2);
}

/** A glazed bookcase: plinth, carcass, four shelves of books in runs of colour, a cornice. */
export function bookcase(k: Kit, f: Frame, w: number, wood: Mat, h = 2.0) {
  pbox(k, f, -w / 2 - 0.02, 0, -0.02, w / 2 + 0.02, 0.1, 0.38, tint(wood, '#2a1a10'), { collide: 'cover' });
  pbox(k, f, -w / 2, 0.1, 0, -w / 2 + 0.03, h, 0.36, wood, { occlude: false }); pbox(k, f, w / 2 - 0.03, 0.1, 0, w / 2, h, 0.36, wood, { occlude: false });
  pbox(k, f, -w / 2, 0.1, 0.34, w / 2, h, 0.36, tint(wood, '#2a1a10'), { occlude: false });
  pbox(k, f, -w / 2 - 0.03, h, -0.03, w / 2 + 0.03, h + 0.08, 0.39, wood, { occlude: false });
  const r = k.rng, cols = ['#6a1a1a', '#1a3a5a', '#2a4a2a', '#5a4a2a', '#3a2a1a', '#7a6a4a', '#1a1a1a', '#8a3a2a'];
  for (let s = 0; s < 4; s++) {
    const y = 0.14 + s * ((h - 0.2) / 4);
    pbox(k, f, -w / 2 + 0.03, y - 0.03, 0.02, w / 2 - 0.03, y, 0.34, wood, { occlude: false });
    if (k.low) { pbox(k, f, -w / 2 + 0.05, y, 0.08, w / 2 - 0.08, y + 0.26, 0.33, tint(M.paper, r.pick(cols)), { occlude: false }); continue; }
    for (let x = -w / 2 + 0.05; x < w / 2 - 0.08;) {
      const bw = r.range(0.025, 0.05), bh = r.range(0.2, 0.32), run = r.int(3, 9), c = r.pick(cols);
      for (let q = 0; q < run && x < w / 2 - 0.08; q++, x += bw + 0.002) pbox(k, f, x, y, 0.06 + r.range(0, 0.03), x + bw, y + bh * r.range(0.92, 1), 0.33, tint(M.paper, c), { occlude: false });
      if (r.chance(0.2)) x += r.range(0.05, 0.15);
    }
  }
}

/** A wall sconce facing (nx, nz): a bronze backplate, an arm, a frosted globe and a warm light. */
export function sconce(k: Kit, x: number, y: number, z: number, nx: number, nz: number, power = 1.0, metal: Mat = tint(M.chrome, '#8a6a3a')) {
  k.tube([x, y - 0.12, z], [x + nx * 0.02, y - 0.12, z + nz * 0.02], 0.07, metal, 10);
  k.tube([x + nx * 0.02, y - 0.12, z + nz * 0.02], [x + nx * 0.2, y - 0.05, z + nz * 0.2], 0.012, metal, 5);
  k.cyl(x + nx * 0.22, y - 0.05, z + nz * 0.22, 0.04, 0.03, metal, 8);
  k.cyl(x + nx * 0.22, y - 0.02, z + nz * 0.22, 0.09, 0.16, tint(M.glass, '#f4ead0', { e: 0.8 }), 12, { r1: 0.06 });
  k.light(x + nx * 0.3, y + 0.05, z + nz * 0.3, [1.0, 0.86, 0.62], power, 'bulb');
}

/** A globe pendant hung from the ceiling: stem, canopy, a three-band frosted globe, a light. */
export function globePendant(k: Kit, x: number, z: number, ceil: number, drop: number, metal: Mat, power = 1.6, floorY?: number) {
  if (floorY !== undefined) { const R = 1.6; k.quad([x - R, floorY + 0.006, z - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Glint, p: R, wear: 0.1 }, { glass: true, tess: 99, uv0: [-R, -R] }); }   // v4: its reflection in a polished floor
  k.cyl(x, ceil - 0.06, z, 0.1, 0.06, metal, 10);
  k.tube([x, ceil - 0.06, z], [x, ceil - drop, z], 0.012, metal, 5);
  const g = tint(M.glass, '#f4ecd8', { e: 0.9 }), y = ceil - drop;
  k.cyl(x, y - 0.06, z, 0.08, 0.06, metal, 10);
  k.cyl(x, y - 0.16, z, 0.2, 0.1, g, 14, { r1: 0.1 });
  k.cyl(x, y - 0.34, z, 0.26, 0.18, g, 14, { r1: 0.2 });
  k.cyl(x, y - 0.46, z, 0.16, 0.12, g, 14, { r1: 0.26 });
  k.cyl(x, y - 0.5, z, 0.04, 0.04, metal, 8);
  // v3: most of a globe's useful light lands in a pool below it; a weaker omni part keeps the ceiling and walls alive
  k.light(x, y - 0.35, z, [1.0, 0.9, 0.72], power * 0.25, 'bulb');
  k.light(x, y - 0.45, z, [1.0, 0.88, 0.68], power * 1.5, 'shade');
}
