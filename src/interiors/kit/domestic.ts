/**
 * Domestic kit (art pass, oversight 3 Dec: homes at 8+ props per m2, real shapes with legs, bevels and trim). Shared by
 * the hero flats (Carmen, Varelas, Delphine, the Corwin units). Frame convention as props.ts: local x along the wall,
 * local z depth into the wall (+z = toward the wall), the piece faces local -z. Beds are the exception: as P.bed, the
 * head is at local z = 0 and the mattress runs toward +z.
 */
import { lampShade } from './seventies';
import type { Kit } from './Kit';
import { pleatedCurtain } from './soft';
import { M, type Mat, tint } from './materials';
import { pbox, toWorld, recordFrame, type Frame } from './props';

const W = (f: Frame, x: number, y: number, z: number): [number, number, number] => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; };
const B = (k: Kit, f: Frame, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat, r = 0.012, o: { collide?: boolean | 'cover'; occlude?: boolean } = { occlude: false }) => {
  const [cx, cz] = toWorld(f, (x0 + x1) / 2, (z0 + z1) / 2); k.bbox(cx, (y0 + y1) / 2, cz, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, f.yaw, m, r, o);
};
const legs = (k: Kit, f: Frame, hw: number, hd: number, h: number, m: Mat, r = 0.018, taper = true) => {
  for (const [lx, lz] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]]) k.tube(W(f, lx * (taper ? 1.04 : 1), 0, lz * (taper ? 1.04 : 1)), W(f, lx, h, lz), r, m, 6);
};

/** A wooden bed: shaped headboard with posts and finials, a lower footboard, a mattress, a spread that drapes over the
 *  sides with chenille rows, two pillows and a folded blanket at the foot. */
export function bed(k: Kit, f: Frame, w: number, len: number, wood: Mat, spread: Mat, o: { blanket?: Mat } = {}) {
  recordFrame(k, 'bed', f, -w / 2, 0, w / 2, len, 0, 0.62);
  const post = 0.05;
  for (const sx of [-w / 2, w / 2]) {
    B(k, f, sx - post, 0, -0.06, sx + post, 1.15, 0.04, wood, 0.015, { collide: true });
    const [px, pz] = toWorld(f, sx, -0.01); k.cyl(px, 1.15, pz, 0.04, 0.06, wood, 8, { r1: 0.02 });
    B(k, f, sx - post, 0, len - 0.04, sx + post, 0.75, len + 0.06, wood, 0.015, { collide: true });
    const [qx, qz] = toWorld(f, sx, len + 0.01); k.cyl(qx, 0.75, qz, 0.04, 0.05, wood, 8, { r1: 0.02 });
  }
  B(k, f, -w / 2, 0.45, -0.04, w / 2, 1.0, 0.0, wood, 0.01);                                                // head panel
  B(k, f, -w / 2 + 0.25, 1.0, -0.04, w / 2 - 0.25, 1.08, 0.0, wood, 0.02);                                  // its raised crest
  B(k, f, -w / 2 + 0.06, 0.52, -0.045, w / 2 - 0.06, 0.93, -0.04, tint(wood, '#8a6040'), 0.004);             // inset field
  B(k, f, -w / 2, 0.35, len, w / 2, 0.68, len + 0.04, wood, 0.01);                                          // foot panel
  for (const sx of [-w / 2, w / 2 - 0.03]) pbox(k, f, sx, 0.22, 0.04, sx + 0.03, 0.36, len - 0.04, wood, { occlude: false });   // side rails
  pbox(k, f, -w / 2 + 0.02, 0.3, 0.02, w / 2 - 0.02, 0.5, len - 0.02, tint(M.enamelWhite, '#e8e4d8'), { collide: 'cover' });   // mattress
  B(k, f, -w / 2 - 0.02, 0.5, 0.3, w / 2 + 0.02, 0.56, len - 0.01, spread, 0.02);                          // spread over the top
  for (const sx of [-1, 1]) pbox(k, f, sx < 0 ? -w / 2 - 0.03 : w / 2 + 0.01, 0.2, 0.3, sx < 0 ? -w / 2 - 0.01 : w / 2 + 0.03, 0.55, len - 0.02, spread, { occlude: false });   // the drape
  // v3 (oversight: 'a bare slatted frame'): no chenille rows; a turned-down sheet over the spread at the head, the spread
  // falling over the foot board side
  B(k, f, -w / 2 + 0.01, 0.556, 0.36, w / 2 - 0.01, 0.575, 0.62, tint(M.enamelWhite, '#f4f0e6'), 0.01);
  B(k, f, -w / 2 - 0.02, 0.25, len - 0.03, w / 2 + 0.02, 0.56, len + 0.0, spread, 0.01);
  for (const px of w > 1.1 ? [-w / 4, w / 4] : [0]) B(k, f, px - (w > 1.1 ? w / 4 - 0.06 : 0.3), 0.5, 0.06, px + (w > 1.1 ? w / 4 - 0.06 : 0.3), 0.66, 0.36, tint(M.enamelWhite, '#f4f0e6'), 0.06);   // pillows
  B(k, f, -w / 2 + 0.05, 0.56, len - 0.5, w / 2 - 0.05, 0.62, len - 0.12, o.blanket ?? tint(M.fabricCamel, '#a85a3a'), 0.03);   // folded blanket
}

/** A nightstand or end table: tapered legs, a drawer with a knob, a shelf, a bevelled top. */
export function nightstand(k: Kit, f: Frame, wood: Mat, w = 0.45, d = 0.38, h = 0.6) {
  recordFrame(k, 'nightstand', f, -w / 2, -d / 2, w / 2, d / 2, 0, h);
  legs(k, f, w / 2 - 0.03, d / 2 - 0.03, h - 0.03, wood, 0.016);
  B(k, f, -w / 2 + 0.02, h - 0.2, -d / 2 + 0.02, w / 2 - 0.02, h - 0.03, d / 2 - 0.02, wood, 0.008, { collide: 'cover' });
  pbox(k, f, -w / 2 + 0.05, h - 0.18, -d / 2 + 0.005, w / 2 - 0.05, h - 0.05, -d / 2 + 0.02, tint(wood, '#7a5434'), { occlude: false });
  const [kx, kz] = toWorld(f, 0, -d / 2); k.cyl(kx, h - 0.115, kz, 0.012, 0.012, tint(M.chrome, '#b08a4a'), 6);
  pbox(k, f, -w / 2 + 0.03, 0.14, -d / 2 + 0.03, w / 2 - 0.03, 0.16, d / 2 - 0.03, wood, { occlude: false });
  B(k, f, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2, wood, 0.01);
}

/** A table lamp: a turned base, a pleated shade, a warm light. */
export function tableLamp(k: Kit, x: number, y: number, z: number, base: Mat, shade: Mat = tint(M.paper, '#f0e4c8', { e: 0.55 }), power = 0.9) {
  // real scale (oversight v3): base 13 cm, shade 28 cm across at the bottom, 18 cm at the top, 18 cm tall
  k.cyl(x, y, z, 0.065, 0.025, base, 12); k.cyl(x, y + 0.025, z, 0.05, 0.16, base, 12, { r1: 0.03 }); k.cyl(x, y + 0.185, z, 0.01, 0.1, tint(M.chrome, '#b08a4a'), 6);
  k.cyl(x, y + 0.27, z, 0.14, 0.18, shade, 14, { r1: 0.09 });
  k.record('lamp_shade', x - 0.14, y + 0.27, z - 0.14, x + 0.14, y + 0.45, z + 0.14);
  k.light(x, y + 0.36, z, [1.0, 0.82, 0.58], power, 'shade');
}

/** A floor lamp: a weighted base, a brass pole, a drum shade, a warm light. */
export function floorLamp(k: Kit, x: number, z: number, y = 0, shade: Mat = tint(M.paper, '#e8dcc0', { e: 0.55 }), power = 1.1) {
  const brass = tint(M.chrome, '#a08850');
  if (!k.low) { k.cyl(x, y, z, 0.145, 0.014, brass, 22); k.cyl(x, y + 0.014, z, 0.12, 0.018, brass, 22, { r1: 0.03 }); k.cyl(x, y + 0.03, z, 0.011, 1.3, brass, 10); k.cyl(x, y + 0.9, z, 0.022, 0.035, brass, 12); k.cyl(x, y + 0.45, z, 0.017, 0.025, brass, 12); k.record('lamp_shade', x - 0.22, y + 1.3, z - 0.22, x + 0.22, y + 1.56, z + 0.22); lampShade(k, x, y + 1.3, z, 0.22, 0.26, 0.8, power * 1.5); return; }
  k.cyl(x, y, z, 0.15, 0.03, brass, 12); k.cyl(x, y + 0.03, z, 0.012, 1.35, brass, 6); k.cyl(x, y + 0.9, z, 0.025, 0.04, brass, 8);
  k.cyl(x, y + 1.3, z, 0.22, 0.26, shade, 14, { r1: 0.18 });
  k.record('lamp_shade', x - 0.22, y + 1.3, z - 0.22, x + 0.22, y + 1.56, z + 0.22);
  k.light(x, y + 1.4, z, [1.0, 0.84, 0.6], power, 'shade');
}

/** Drapes either side of a window and a sheer between, on a rod with finials (along x from x0 to x1 at z, facing nz). */
export function curtains(k: Kit, x0: number, x1: number, z: number, nz: number, yTop: number, yBot: number, drape: Mat, sheer: Mat = tint(M.paper, '#f4f0e0')) {
  const rod = tint(M.chrome, '#a08850'), d = nz * 0.08;
  k.tube([x0 - 0.2, yTop, z + d], [x1 + 0.2, yTop, z + d], 0.012, rod, 6);
  for (const ex of [x0 - 0.22, x1 + 0.22]) k.cyl(ex, yTop - 0.025, z + d, 0.025, 0.05, rod, 8);
  k.box(x0, yBot + 0.1, Math.min(z + nz * 0.04, z + nz * 0.05), x1, yTop - 0.03, Math.max(z + nz * 0.04, z + nz * 0.05), sheer, { occlude: false });
  for (const [a, b] of [[x0 - 0.22, x0 + 0.18], [x1 - 0.18, x1 + 0.22]]) {   // v4.2 (soft goods): pleated drapes with a sagging hem
    pleatedCurtain(k, a, z, b, z, 0, nz, yTop - 0.03, yBot, drape, { pleat: 0.06, off: 0.1, sag: 0.03, rod: false });
    const ty = yBot + (yTop - yBot) * 0.42; k.box(a, ty, Math.min(z + nz * 0.08, z + nz * 0.14), b, ty + 0.05, Math.max(z + nz * 0.08, z + nz * 0.14), tint(drape, '#c8a860'), { occlude: false });   // tie-back
  }
}

/** A picture rail (or chair rail) round a room at height y: a thin moulding on each wall, broken where `gaps` say. */
export function railRound(k: Kit, r: [number, number, number, number], y: number, m: Mat, h = 0.035, d = 0.018) {
  const [x0, z0, x1, z1] = r;
  k.box(x0, y, z0, x1, y + h, z0 + d, m, { occlude: false }); k.box(x0, y, z1 - d, x1, y + h, z1, m, { occlude: false });
  k.box(x0, y, z0, x0 + d, y + h, z1, m, { occlude: false }); k.box(x1 - d, y, z0, x1, y + h, z1, m, { occlude: false });
}

/** A coffee table: tapered legs, a lower magazine shelf, a bevelled top; a doily, an ashtray and magazines on it. */
export function coffeeTable(k: Kit, f: Frame, w: number, d: number, wood: Mat) {
  legs(k, f, w / 2 - 0.05, d / 2 - 0.05, 0.4, wood, 0.016);
  pbox(k, f, -w / 2 + 0.06, 0.12, -d / 2 + 0.06, w / 2 - 0.06, 0.14, d / 2 - 0.06, wood, { occlude: false });
  B(k, f, -w / 2, 0.4, -d / 2, w / 2, 0.44, d / 2, wood, 0.012, { collide: 'cover' });
  const [cx, cz] = toWorld(f, 0, 0); k.cyl(cx, 0.44, cz, 0.16, 0.003, tint(M.paper, '#f4f0e6'), 14);
  const [ax, az] = toWorld(f, w / 2 - 0.15, 0); k.cyl(ax, 0.44, az, 0.07, 0.025, tint(M.glass, '#b8783a'), 10);
  for (let q = 0; q < 3; q++) pbox(k, f, -w / 2 + 0.08 + q * 0.02, 0.44 + q * 0.006, -0.12 + q * 0.015, -w / 2 + 0.3 + q * 0.02, 0.446 + q * 0.006, 0.16 + q * 0.015, tint(M.paper, ['#c84a3a', '#3a6ac8', '#e8d870'][q]), { occlude: false });
  for (let q = 0; q < 4; q++) pbox(k, f, -0.2 + q * 0.1, 0.14, -0.1, -0.12 + q * 0.1, 0.165, 0.12, tint(M.paper, q % 2 ? '#d8c8a8' : '#a8b8c8'), { occlude: false });
}

/** A crucifix on the wall facing (nx, nz). */
export function crucifix(k: Kit, x: number, y: number, z: number, nx: number, nz: number, wood: Mat = tint(M.woodDark, '#5a3a24')) {
  const ux = -nz, uz = nx;
  k.box(Math.min(x, x + nx * 0.025) - Math.abs(ux) * 0.02, y - 0.2, Math.min(z, z + nz * 0.025) - Math.abs(uz) * 0.02, Math.max(x, x + nx * 0.025) + Math.abs(ux) * 0.02, y + 0.16, Math.max(z, z + nz * 0.025) + Math.abs(uz) * 0.02, wood, { occlude: false });
  k.box(Math.min(x, x + nx * 0.025) - Math.abs(ux) * 0.12, y + 0.02, Math.min(z, z + nz * 0.025) - Math.abs(uz) * 0.12, Math.max(x, x + nx * 0.025) + Math.abs(ux) * 0.12, y + 0.06, Math.max(z, z + nz * 0.025) + Math.abs(uz) * 0.12, wood, { occlude: false });
  k.box(Math.min(x + nx * 0.025, x + nx * 0.035) - Math.abs(ux) * 0.012, y - 0.12, Math.min(z + nz * 0.025, z + nz * 0.035) - Math.abs(uz) * 0.012, Math.max(x + nx * 0.025, x + nx * 0.035) + Math.abs(ux) * 0.012, y + 0.04, Math.max(z + nz * 0.025, z + nz * 0.035) + Math.abs(uz) * 0.012, tint(M.chrome, '#c8a860'), { occlude: false });
}

/** A wall calendar (a picture page over a grid of days) facing (nx, nz). */
export function wallCalendar(k: Kit, x: number, y: number, z: number, nx: number, nz: number, pic = '#5a8ab8') {
  const ux = Math.abs(nz), uz = Math.abs(nx), t = 0.004;
  const slab = (y0: number, y1: number, hw: number, d0: number, d1: number, m: Mat) => k.box(Math.min(x + nx * d0, x + nx * d1) - ux * hw, y0, Math.min(z + nz * d0, z + nz * d1) - uz * hw, Math.max(x + nx * d0, x + nx * d1) + ux * hw, y1, Math.max(z + nz * d0, z + nz * d1) + uz * hw, m, { occlude: false });
  slab(y - 0.3, y + 0.22, 0.17, 0, t, tint(M.paper, '#f4f0e6'));
  slab(y, y + 0.2, 0.15, t, t * 2, tint(M.paper, pic));
  for (let r = 0; r < 4; r++) slab(y - 0.27 + r * 0.065, y - 0.265 + r * 0.065, 0.15, t, t * 2, tint(M.paper, '#8a8478'));
}

/** A hall tree: a mirror, coat hooks with a coat and a hat, a lift-lid bench box; an umbrella beside it. */
export function hallTree(k: Kit, f: Frame, wood: Mat) {
  B(k, f, -0.45, 0, -0.32, 0.45, 0.45, 0, wood, 0.012, { collide: 'cover' });
  B(k, f, -0.47, 0.45, -0.34, 0.47, 0.48, 0.0, wood, 0.01);
  B(k, f, -0.45, 0.48, -0.03, 0.45, 1.95, 0.0, wood, 0.01);
  pbox(k, f, -0.25, 1.05, -0.035, 0.25, 1.6, -0.03, M.mirror, { occlude: false });
  B(k, f, -0.5, 1.95, -0.06, 0.5, 2.02, 0.0, wood, 0.012);
  for (const hx of [-0.36, -0.12, 0.12, 0.36]) k.tube(W(f, hx, 1.78, -0.03), W(f, hx, 1.82, -0.12), 0.01, tint(M.chrome, '#a08850'), 4);
  B(k, f, -0.44, 1.05, -0.2, -0.24, 1.75, -0.06, tint(M.fabricCamel, '#7a5a3a'), 0.05);                    // the hanging coat
  const [hx, hz] = toWorld(f, 0.36, -0.14); k.cyl(hx, 1.7, hz, 0.12, 0.02, tint(M.fabricBrown, '#3a3028'), 12); k.cyl(hx, 1.72, hz, 0.075, 0.08, tint(M.fabricBrown, '#3a3028'), 12);   // the hat
  const [ux, uz] = toWorld(f, 0.62, -0.15); k.cyl(ux, 0, uz, 0.1, 0.5, tint(M.chrome, '#8a8478'), 10, { top: false }); k.tube([ux, 0.1, uz], [ux + 0.02, 0.85, uz + 0.02], 0.02, M.black, 5);
}

/** A telephone table (gossip bench): seat and a side top with the phone, a directory shelf beneath, a notepad. */
export function telephoneTable(k: Kit, f: Frame, wood: Mat, seat: Mat) {
  legs(k, f, 0.4, 0.15, 0.42, wood, 0.016);
  B(k, f, -0.45, 0.42, -0.2, 0.05, 0.48, 0.2, seat, 0.03, { collide: 'cover' });
  B(k, f, 0.05, 0.6, -0.2, 0.45, 0.63, 0.2, wood, 0.01);
  pbox(k, f, 0.07, 0.42, -0.18, 0.43, 0.6, -0.16, wood, { occlude: false });
  pbox(k, f, 0.07, 0.18, -0.16, 0.43, 0.2, 0.18, wood, { occlude: false });
  pbox(k, f, 0.1, 0.2, -0.1, 0.4, 0.26, 0.12, tint(M.paper, '#e8d870'), { occlude: false });                  // the directory
  const [px, pz] = toWorld(f, 0.25, 0.02); k.bbox(px, 0.665, pz, 0.1, 0.035, 0.12, f.yaw, M.black, 0.02, { occlude: false });
  const [a, b] = toWorld(f, 0.13, 0.02), [c, d] = toWorld(f, 0.37, 0.02); k.tube([a, 0.71, b], [c, 0.71, d], 0.022, M.black, 6);
  pbox(k, f, 0.08, 0.63, -0.18, 0.18, 0.636, -0.05, tint(M.paper, '#f4f0e6'), { occlude: false });
}

/** Bath fittings on the wall facing (nx, nz) at (x, z): a towel bar with towels, a medicine cabinet, a shelf of bottles. */
export function towelBar(k: Kit, x: number, y: number, z: number, nx: number, nz: number, len: number, towel: Mat) {
  const ux = Math.abs(nz), uz = Math.abs(nx);
  k.tube([x - ux * len / 2 + nx * 0.07, y, z - uz * len / 2 + nz * 0.07], [x + ux * len / 2 + nx * 0.07, y, z + uz * len / 2 + nz * 0.07], 0.01, M.chrome, 6);
  for (const s of [-1, 1]) k.tube([x + s * ux * len / 2, y, z + s * uz * len / 2], [x + s * ux * len / 2 + nx * 0.07, y, z + s * uz * len / 2 + nz * 0.07], 0.008, M.chrome, 4);
  const hw = len * 0.4;
  k.record('towel', x - ux * hw, y - 0.55, z - uz * hw, x + ux * hw, y + 0.01, z + uz * hw);
  k.box(Math.min(x + nx * 0.05, x + nx * 0.09) - ux * hw, y - 0.55, Math.min(z + nz * 0.05, z + nz * 0.09) - uz * hw, Math.max(x + nx * 0.05, x + nx * 0.09) + ux * hw, y + 0.01, Math.max(z + nz * 0.05, z + nz * 0.09) + uz * hw, towel, { occlude: false });
}
export function medicineCabinet(k: Kit, f: Frame, y: number) {
  B(k, f, -0.25, y, -0.12, 0.25, y + 0.6, 0, tint(M.enamelWhite, '#ece8e0'), 0.01);
  pbox(k, f, -0.22, y + 0.03, -0.125, 0.22, y + 0.57, -0.12, M.mirror, { occlude: false });
  pbox(k, f, -0.3, y - 0.06, -0.14, 0.3, y - 0.04, 0, tint(M.glass, '#d8e0e0'), { occlude: false });          // glass shelf
  const cols = ['#e8e0c8', '#3a7a5a', '#c84a3a', '#e8c070', '#5a8ab8'];
  for (let q = 0; q < 5; q++) { const [bx, bz] = toWorld(f, -0.24 + q * 0.11, -0.07); k.cyl(bx, y - 0.04, bz, 0.02 + (q % 2) * 0.008, 0.08 + (q % 3) * 0.03, tint(M.glass, cols[q]), 8); }
}
/** A shower curtain rod and curtain along one side of a tub (x0..x1 at z). */
export function showerCurtain(k: Kit, x0: number, x1: number, z: number, y: number, m: Mat) {
  // v3 (oversight: 'a huge flat multi-panel shape'): a rod with rings, the curtain drawn back to the tap end as soft folds
  // (narrow cylinders in two tints for the print), hem 15 cm above the tub rim
  k.tube([x0, y, z], [x1, y, z], 0.01, M.chrome, 6);
  const n = k.low ? 4 : 11, span = Math.min(0.5, (x1 - x0) * 0.3), alt = { ...m, c: m.c.map((v) => v * 0.82) as typeof m.c };
  for (let q = 0; q < n; q++) {
    const fx = x0 + 0.04 + (q / (n - 1)) * span, fz = z + (q % 2 ? 0.025 : -0.025);
    k.cyl(fx, y - 0.03, z, 0.016, 0.012, M.chrome, 6);                                            // ring
    k.cyl(fx, y - 1.25, fz, 0.026, 1.2, q % 3 === 1 ? alt : m, 6, { top: false });                // fold
  }
}
