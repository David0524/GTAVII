/**
 * Architectural breakup for big rooms (art pass, oversight 3 Dec: "no blank plane larger than about 2 m"). Kit.room's trim
 * gives baseboards, casings, a crown cove and an optional dado; this adds what tall public rooms need above that:
 *   wallBreakup: pilasters at a rhythm, raised panel mouldings between them, a frieze band and a stepped cornice;
 *   ceilingCoffers: a beam grid with a rosette medallion at each crossing (or under each pendant you name).
 * Edges run a->b with the visible side given by the inward normal (nx, nz); openings (s0..s1 along the edge) are skipped.
 */
import { F, type Kit, type V3 } from './Kit';
import { type Mat, tint } from './materials';

export interface Breakup { pilaster: Mat; panel: Mat; cornice: Mat; every?: number; y0?: number; skip?: [number, number][]; panels?: boolean }

/** Pilasters, panel mouldings and a cornice along one wall from (ax,az) to (bx,bz), floor y0f, ceiling y1. */
export function wallBreakup(k: Kit, ax: number, az: number, bx: number, bz: number, nx: number, nz: number, y0f: number, y1: number, b: Breakup) {
  const L = Math.hypot(bx - ax, bz - az); if (L < 1.2) return;
  const ux = (bx - ax) / L, uz = (bz - az) / L, every = b.every ?? 2.6, base = y0f + (b.y0 ?? 1.0);
  const at = (s: number, d: number): [number, number] => [ax + ux * s + nx * d, az + uz * s + nz * d];
  // faces nobody sees are skipped: the back against the wall; the ends of full-length runs (they meet the corner returns);
  // `hide` adds more (floor, ceiling, neighbouring moulding)
  const back = nx > 0.5 ? F.NX : nx < -0.5 ? F.PX : nz > 0.5 ? F.NZ : F.PZ;
  const alongX = Math.abs(ux) > 0.5, endsF = alongX ? F.NX | F.PX : F.NZ | F.PZ;
  const slab = (s0: number, s1: number, ya: number, yb: number, d0: number, d1: number, m: Mat, hide = 0, ends = false) => {
    const [x0, z0] = at(s0, d0), [x1, z1] = at(s1, d1);
    k.box(Math.min(x0, x1), ya, Math.min(z0, z1), Math.max(x0, x1), yb, Math.max(z0, z1), m, { occlude: false, faces: F.ALL & ~(back | hide | (ends ? endsF : 0)) });
  };
  const free = (s0: number, s1: number) => !(b.skip ?? []).some(([a, c]) => s1 > a - 0.15 && s0 < c + 0.15);
  // cornice: a frieze band and two stepped mouldings under the ceiling, broken at openings that reach it
  const cy = y1 - 0.42;
  slab(0, L, cy, cy + 0.22, 0, 0.025, tint(b.cornice, '#e8dcc4'), F.PY | F.NY, true);
  slab(0, L, cy + 0.22, cy + 0.3, 0, 0.07, b.cornice, 0, true);
  slab(0, L, cy + 0.3, y1 - 0.02, 0, 0.12, b.cornice, F.PY, true);
  // pilasters: base block, shaft, capital; n bays spread evenly
  const nb = Math.max(1, Math.round(L / every)), bw = L / nb, pw = 0.36;
  for (let q = 0; q <= nb; q++) {
    const s = Math.min(L - pw / 2, Math.max(pw / 2, q * bw));
    if (!free(s - pw / 2, s + pw / 2)) continue;
    slab(s - pw / 2 - 0.04, s + pw / 2 + 0.04, y0f, y0f + 0.32, 0, 0.09, b.pilaster, F.NY);
    slab(s - pw / 2, s + pw / 2, y0f + 0.32, cy - 0.18, 0, 0.06, b.pilaster, F.NY | F.PY, k.low);
    slab(s - pw / 2 - 0.05, s + pw / 2 + 0.05, cy - 0.18, cy, 0, 0.1, b.pilaster, F.PY);
  }
  // raised panel mouldings in each bay above the dado line: a rectangle of thin rails
  if (b.panels !== false && !k.low) for (let q = 0; q < nb; q++) {
    const s0 = q * bw + pw / 2 + 0.18, s1 = (q + 1) * bw - pw / 2 - 0.18; if (s1 - s0 < 0.6 || !free(s0, s1)) continue;
    const ya = base + 0.25, yb = cy - 0.35; if (yb - ya < 0.8) continue;
    const t = 0.045, d = 0.02;
    slab(s0, s1, ya, ya + t, 0, d, b.panel); slab(s0, s1, yb - t, yb, 0, d, b.panel);
    slab(s0, s0 + t, ya + t, yb - t, 0, d, b.panel, F.NY | F.PY); slab(s1 - t, s1, ya + t, yb - t, 0, d, b.panel, F.NY | F.PY);
  }
}

/** Coffered ceiling: a beam grid at `step` with a rosette at each crossing; returns the crossing points. */
export function ceilingCoffers(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, step: number, beam: Mat, rosette: Mat, trimMat?: Mat) {
  const pts: [number, number][] = [];
  const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step));
  // beams run wall to wall and sit against the ceiling: no top, no end caps; the broad under-trim is High only
  const trim = trimMat ?? tint(beam, '#c8bca4');   // the broad under-trim (High): a gilt edge in the grand rooms
  for (let i = 1; i < nx; i++) { const x = x0 + (i * (x1 - x0)) / nx; k.box(x - 0.11, y - 0.24, z0, x + 0.11, y, z1, beam, { occlude: false, faces: F.ALL & ~(F.PY | F.NZ | F.PZ) }); if (!k.low) k.box(x - 0.16, y - 0.27, z0, x + 0.16, y - 0.24, z1, trim, { occlude: false, faces: F.ALL & ~(F.PY | F.NZ | F.PZ) }); }
  for (let j = 1; j < nz; j++) { const z = z0 + (j * (z1 - z0)) / nz; k.box(x0, y - 0.24, z - 0.11, x1, y, z + 0.11, beam, { occlude: false, faces: F.ALL & ~(F.PY | F.NX | F.PX) }); if (!k.low) k.box(x0, y - 0.27, z - 0.16, x1, y - 0.24, z + 0.16, trim, { occlude: false, faces: F.ALL & ~(F.PY | F.NX | F.PX) }); }
  for (let i = 1; i < nx; i++) for (let j = 1; j < nz; j++) { const x = x0 + (i * (x1 - x0)) / nx, z = z0 + (j * (z1 - z0)) / nz; pts.push([x, z]); if (!k.low || (i + j) % 2 === 0) rosetteAt(k, x, y - (k.low ? 0.24 : 0.27), z, rosette); }
  return pts;
}
/** A plaster ceiling rosette (medallion) hanging from y. */
export function rosetteAt(k: Kit, x: number, y: number, z: number, m: Mat, r = 0.32) {
  k.cyl(x, y - 0.03, z, r, 0.03, m, 14);
  if (!k.low) k.cyl(x, y - 0.06, z, r * 0.62, 0.03, tint(m, '#d8ccb4'), 12);
  if (!k.low) for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; k.cyl(x + Math.cos(a) * r * 0.82, y - 0.045, z + Math.sin(a) * r * 0.82, r * 0.12, 0.02, m, 4, { top: false }); }
}

/** A superellipse section in the (z, y) plane, clockwise seen from +x (Kit.loft's outward normals for rings along +x). */
function sec(x: number, cz: number, cy: number, a: number, b: number, n: number, e: number, tilt = 0): V3[] {
  const out: V3[] = [], c = Math.cos(tilt), s = Math.sin(tilt);
  for (let q = 0; q < n; q++) {
    const t = -(q / n) * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t);
    const dz = a * Math.sign(ct) * Math.abs(ct) ** e, dy = b * Math.sign(st) * Math.abs(st) ** e;
    out.push([x, cy + dz * s + dy * c, cz + dz * c - dy * s]);
  }
  return out;
}
/**
 * A row of 1970s movie-house seats facing +z from x0 to x1 at floor y (oversight 3 Dec: "a real seat, not slabs"):
 *   a curved, reclined upholstered back (a loft bowed toward the sitter) on a wooden rear shell; a rounded tip-up cushion
 *   (some tipped up: an empty-seat story beat) with a darker sat-in patch; cast-iron standards shared between neighbours,
 *   an octagonal ornament plate and a brass row plate on the aisle-end standards; rounded wooden armrests.
 * About 170 tris a seat on High (5 back rings), ~120 on Medium (3), two boxes on Low. Merged into the cell mesh, not
 * GPU-instanced: the house is lit by baked screen spill that the projector switches (screenLook), which instanced
 * models (point-lit) would not receive. `skip` holds aisle ranges.
 */
export function theatreRow(k: Kit, x0: number, x1: number, z: number, y: number, skip: [number, number][], plush: Mat, iron: Mat, wood: Mat, r: () => number, rim = 0, slotRole?: string) {
  const RIM: Mat = { c: [0.7, 0.74, 0.84], pat: 16 as Mat['pat'], p: 0, wear: 0, e: rim };
  const pitch = 0.54, xs: number[] = [];
  for (let x = x0 + pitch / 2; x < x1 - pitch / 2 + 0.01; x += pitch) if (!skip.some(([a, b]) => x > a && x < b)) xs.push(x);
  const nb = k.tess <= 0.6 ? 5 : 3;   // High/Ultra tessellate at 0.6
  if (slotRole) for (const x of xs) k.slot(slotRole, x, y, z + 0.2, 0, { pose: 'sit', prio: 3, seat: 0.45 });   // the root on the row's floor, the seat 0.45 up   // NPC occupancy: one sitter per seat, facing the screen (+z)
  const dk = (m: Mat, f: number): Mat => ({ ...m, c: m.c.map((v) => v * f) as Mat['c'] });
  const sat = dk(plush, 0.8), worn = dk(plush, 0.72), brass = tint(wood, '#b08a4a');
  const standard = (sx: number, end: boolean) => {
    k.box(sx - 0.02, y, z - 0.2, sx + 0.02, y + 0.05, z + 0.3, iron, { occlude: false });              // the foot
    k.box(sx - 0.015, y + 0.05, z - 0.04, sx + 0.015, y + 0.58, z + 0.14, iron, { occlude: false });   // the leg
    k.box(sx - 0.018, y + 0.56, z - 0.14, sx + 0.018, y + 0.62, z + 0.3, iron, { occlude: false });    // the arm bracket
    k.tube([sx, y + 0.645, z - 0.13], [sx, y + 0.645, z + 0.33], 0.028, wood, 6);                       // the armrest
    if (end) {   // aisle end: an octagonal cast ornament and the brass row plate
      for (const side of [-1, 1]) { const ox = sx + side * 0.016; k.loft([sec(ox, z + 0.06, y + 0.34, 0.12, 0.12, 8, 1), sec(ox + side * 0.012, z + 0.06, y + 0.34, 0.12, 0.12, 8, 1)], iron, { capEnd: true, flip: side < 0 }); }
      k.box(sx - 0.03, y + 0.44, z + 0.14, sx + 0.03, y + 0.52, z + 0.152, brass, { occlude: false });   // on the leg's face
    }
  };
  // Low (oversight 9 Dec, phone budget): one strip per run of seats between aisles instead of per-seat boxes. A dark base
  // block on the tread, the cushion, the back (and its screen-lit rim), with a thin dark seam at each seat boundary on the
  // back's two faces so it still reads as seats. About 40 tris a run plus 4 a seat (it was ~48 a seat)
  if (k.low) {
    const SEAM = tint(plush, '#1a0808'), tess0 = k.tess; k.tess = 99;   // untessellated strips (the spill varies little along a run)
    for (let q = 0; q < xs.length;) {
      let e = q; while (e + 1 < xs.length && xs[e + 1] - xs[e] < pitch + 0.01) e++;
      const ax = xs[q] - pitch / 2 + 0.03, bx = xs[e] + pitch / 2 - 0.03;
      k.box(ax + 0.02, y, z + 0.04, bx - 0.02, y + 0.06, z + 0.36, iron, { occlude: false, faces: F.ALL & ~F.NY });
      k.box(ax, y + 0.05, z - 0.02, bx, y + 0.45, z + 0.42, plush, { occlude: false, faces: F.ALL & ~F.NY });
      k.box(ax, y + 0.4, z - 0.12, bx, y + 0.95, z - 0.02, plush, { occlude: false, faces: F.ALL & ~F.NY });
      if (rim > 0.02) k.box(ax, y + 0.95, z - 0.12, bx, y + 0.96, z - 0.02, RIM, { occlude: false, faces: F.PY });
      for (let t = q; t < e; t++) {
        const sx = (xs[t] + xs[t + 1]) / 2;
        k.quad([sx - 0.006, y + 0.42, z - 0.019], [0.012, 0, 0], [0, 0.52, 0], [0, 0, 1], SEAM, { tess: 99 });    // sitter side
        k.quad([sx - 0.006, y + 0.42, z - 0.121], [0.012, 0, 0], [0, 0.52, 0], [0, 0, -1], SEAM, { tess: 99 });   // the row behind sees this
      }
      q = e + 1;
    }
    k.tess = tess0;
  }
  for (const [q, x] of xs.entries()) {
    const up = r() < 0.12, torn = r() < 0.08;
    if (k.low) continue;   // Low: built as run strips after this loop (the rolls above still advance, so later rolls match)
    const runStart = q === 0 || x - xs[q - 1] > pitch + 0.01, runEnd = q === xs.length - 1 || xs[q + 1] - x > pitch + 0.01;
    standard(x - pitch / 2, runStart);
    if (runEnd) standard(x + pitch / 2, true);
    // the back: rings across the seat, bowed toward the sitter at the edges, reclined; the wooden shell behind it
    const back: V3[][] = [], shell: V3[][] = [];
    for (let i = 0; i < nb; i++) {
      const u = -1 + (2 * i) / (nb - 1), bx = x + u * 0.225, bow = -0.035 * (1 - u * u);
      back.push(sec(bx, z - 0.13 + bow, y + 0.72, 0.05, 0.29, 8, 0.45, 0.17));
      if (i % 2 === 0) shell.push(sec(bx, z - 0.2 + bow, y + 0.71, 0.014, 0.31, 6, 0.6, 0.17));   // the shell: every other ring
    }
    k.loft(back, torn ? worn : plush, { capStart: true, capEnd: true });
    k.loft(shell, wood, { capStart: true, capEnd: true });
    if (rim > 0.02) k.box(x - 0.225, y + 1.0, z - 0.27, x + 0.225, y + 1.012, z - 0.2, RIM, { occlude: false });
    // the cushion: down (with the sat-in patch and the pan under it) or tipped up against the back
    if (up) { k.loft([sec(x - 0.22, z - 0.01, y + 0.42, 0.05, 0.2, 8, 0.4), sec(x + 0.22, z - 0.01, y + 0.42, 0.05, 0.2, 8, 0.4)], plush, { capStart: true, capEnd: true }); k.box(x - pitch / 2 + 0.02, y + 0.2, z - 0.03, x + pitch / 2 - 0.02, y + 0.24, z + 0.01, iron, { occlude: false }); }
    else {
      k.loft([sec(x - 0.225, z + 0.19, y + 0.41, 0.215, 0.055, 8, 0.4), sec(x + 0.225, z + 0.19, y + 0.41, 0.215, 0.055, 8, 0.4)], torn ? worn : plush, { capStart: true, capEnd: true });
      k.box(x - 0.13, y + 0.464, z + 0.1, x + 0.13, y + 0.467, z + 0.3, sat, { occlude: false });
      k.box(x - pitch / 2 + 0.02, y + 0.3, z + 0.02, x + pitch / 2 - 0.02, y + 0.355, z + 0.34, iron, { occlude: false });   // the pan spans standard to standard
    }
  }
}
