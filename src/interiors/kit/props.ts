/**
 * Period prop library (1974): every prop is built from kit primitives in its own frame
 * (x right, z forward/away from the user-facing side, y up), placed at (x,z) with a yaw.
 * No modern fixtures (STYLE_GUIDE §10): incandescent and fluorescent light only, rotary
 * phones, mechanical registers, console TVs, chrome-and-vinyl seating.
 */
import * as S70 from './seventies';
import * as GAP from './propsGap';
import { foodHere } from '../foodSpots';
import { type Kit, type BoxOpts, type V3, F } from './Kit';
import { M, Pat, type Mat, tint, hex } from './materials';
import { seatWear, antimacassar, tableDressing, mismatch, W as WM } from './wear';
/** the city's incandescent lamp color (linear), the engine's INCANDESCENT_RGB (render/lampLight.ts at d6e07f26): one tungsten white for hero lamps */
export const TUNGSTEN: [number, number, number] = [1.0, 0.72, 0.42];

export interface Frame { x: number; z: number; yaw: number }
/** Box in a prop frame (axis-aligned in the frame). */
export function pbox(k: Kit, f: Frame, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: Mat, o: BoxOpts = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  const wx = f.x + cx * c + cz * s, wz = f.z - cx * s + cz * c;
  const q = ((f.yaw % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
  if (q < 1e-4 || Math.PI / 2 - q < 1e-4) {
    // axis aligned: use the tessellating box
    const swap = Math.abs(Math.sin(f.yaw)) > 0.5, hx = (swap ? z1 - z0 : x1 - x0) / 2, hz = (swap ? x1 - x0 : z1 - z0) / 2;
    k.box(wx - Math.abs(hx), y0, wz - Math.abs(hz), wx + Math.abs(hx), y1, wz + Math.abs(hz), mat, { ...o, faces: o.faces === undefined ? undefined : rotFaces(o.faces, f.yaw) });
  } else k.obox(wx, (y0 + y1) / 2, wz, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, f.yaw, mat, o);
}
function rotFaces(m: number, yaw: number) {
  const q = Math.round(((yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (Math.PI / 2)) % 4;
  let out = m & (F.NY | F.PY);
  // rotation by +90deg about y maps local +x -> world -z ... (x' = x c + z s, z' = -x s + z c with yaw=90: x' = z, z' = -x)
  const map = [[F.NX, F.PX, F.NZ, F.PZ], [F.PZ, F.NZ, F.NX, F.PX], [F.PX, F.NX, F.PZ, F.NZ], [F.NZ, F.PZ, F.PX, F.NX]][q];
  if (m & F.NX) out |= map[0]; if (m & F.PX) out |= map[1]; if (m & F.NZ) out |= map[2]; if (m & F.PZ) out |= map[3];
  return out;
}
export function pcyl(k: Kit, f: Frame, x: number, y: number, z: number, r: number, h: number, mat: Mat, seg = 10, o: BoxOpts & { top?: boolean; r1?: number } = {}) {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  k.cyl(f.x + x * c + z * s, y, f.z - x * s + z * c, r, h, mat, seg, o);
}
/** a typed scale record (validate.ts) for a frame-local footprint x0..x1, z0..z1 and height y0..y1 */
export function recordFrame(k: Kit, type: string, f: Frame, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) {
  const c = [toWorld(f, x0, z0), toWorld(f, x1, z0), toWorld(f, x0, z1), toWorld(f, x1, z1)];
  k.record(type, Math.min(...c.map((p) => p[0])), y0, Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[0])), y1, Math.max(...c.map((p) => p[1])));
}
export const toWorld = (f: Frame, x: number, z: number): [number, number] => {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw); return [f.x + x * c + z * s, f.z - x * s + z * c];
};

// ---------------------------------------------------------------- seating
/** Returns false when the seat is torn off its post (nobody can sit there). */
export function stool(k: Kit, x: number, z: number, seat: Mat = M.vinylRed, h = 0.72): boolean {
  const CH = k.low ? tint(M.chrome, '#8e8b84') : tint({ ...M.chrome, pat: Pat.Stainless, p: 2, wear: 0.25 }, '#a09c93'), rings = (q: [number, number][], m: Mat, S = 20) => k.loft(q.map(([r, y]) => Array.from({ length: S }, (_, i): V3 => { const a = (i / S) * Math.PI * 2; return [x + Math.cos(a) * r, y, z - Math.sin(a) * r]; })), m, { capEnd: true });
  if (k.low) { k.cyl(x, 0, z, 0.2, 0.03, M.chrome, 10); k.cyl(x, 0.03, z, 0.035, h - 0.1, M.chrome, 6, { top: false }); }
  else { rings([[0.205, 0], [0.2, 0.012], [0.15, 0.03], [0.06, 0.05], [0.042, 0.075]], tint(CH, '#5f5b54'), k.ultra ? 24 : 16); k.cyl(x, 0.07, z, 0.034, h - 0.15, CH, 12, { top: false }); }   // a bell foot, a post
  // derelict/worn: a seat torn off its post; otherwise tape or splits on the vinyl
  const torn = k.wr.chance([0.25, 0.07, 0, 0, 0][k.grade]);
  if (torn) k.cyl(x, h - 0.1, z, 0.06, 0.02, M.steel, 8);
  else {
    const m = mismatch(k, seat);
    if (k.low) k.cyl(x, h - 0.08, z, 0.19, 0.08, m, 12);
    else { rings([[0.1, h - 0.1], [0.186, h - 0.086], [0.19, h - 0.05], [0.186, h - 0.044]], CH, k.ultra ? 24 : 16); rings([[0.183, h - 0.046], [0.193, h - 0.03], [0.188, h - 0.012], [0.165, h - 0.002], [0.12, h]], m, k.ultra ? 24 : 16); k.cyl(x, h - 0.006, z, 0.121, 0.006, m, k.ultra ? 24 : 16); }   // a ribbed chrome pan, a stuffed seat
    seatWear(k, { x, z, yaw: k.wr.range(0, 6.28) }, -0.12, -0.12, 0.12, 0.12, h); }
  k.collider({ c: [x, h / 2, z], h: [0.18, h / 2, 0.18], yaw: 0 });
  return !torn;
}
export function chair(k: Kit, f: Frame, mat: Mat = M.wood, seat: Mat = mat) {
  recordFrame(k, 'chair', f, -0.21, -0.21, 0.21, 0.21, 0, 0.9);
  if (k.grade <= 1 && k.wr.chance(k.grade === 0 ? 0.4 : 0.28)) { mat = k.wr.pick([M.wood, M.woodDark, M.woodLight, M.paintGrey]); seat = mismatch(k, mat); }
  const broken = k.wr.chance([0.3, 0.06, 0, 0, 0][k.grade]);
  if (!k.low) S70.woodChair(k, f, mat, seat === mat || seat.pat === Pat.Wood ? null : seat, broken); else {
  for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) pbox(k, f, lx - 0.02, 0, lz - 0.02, lx + 0.02, 0.45, lz + 0.02, mat, { occlude: false });
  pbox(k, f, -0.23, 0.45, -0.23, 0.23, 0.49, 0.23, seat, { breakable: 'chair' });
  if (broken) pbox(k, f, -0.22, 0.49, 0.19, -0.18, 0.75, 0.23, mat, { occlude: false }); // back snapped off, one upright left
  else pbox(k, f, -0.22, 0.49, 0.19, 0.22, 0.92, 0.23, mat, { occlude: false });
  }
  if (seat !== mat) seatWear(k, f, -0.2, -0.2, 0.2, 0.2, 0.49);
  k.collider({ c: [f.x, 0.25, f.z], h: [0.22, 0.25, 0.22], yaw: f.yaw, breakable: 'chair' });
}
export function chromeChair(k: Kit, f: Frame, seat: Mat = M.vinylRed) {
  seat = mismatch(k, seat);
  if (k.low) {
    for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) pbox(k, f, lx - 0.012, 0, lz - 0.012, lx + 0.012, 0.44, lz + 0.012, M.chrome, { occlude: false });
    pbox(k, f, -0.22, 0.44, -0.22, 0.22, 0.5, 0.22, seat);
    pbox(k, f, -0.2, 0.58, 0.18, 0.2, 0.86, 0.24, seat, { occlude: false });
    pbox(k, f, -0.2, 0.5, 0.2, -0.18, 0.62, 0.22, M.chrome, { occlude: false }); pbox(k, f, 0.18, 0.5, 0.2, 0.2, 0.62, 0.22, M.chrome, { occlude: false });
  } else {   // bent tube, a thin padded seat with piping round its edge, a curved back (thick boxes before: oversight)
    const W = (x: number, y: number, z: number): [number, number, number] => { const [a, b] = toWorld(f, x, z); return [a, y, b]; }, pipe = tint(seat, seat.c.map((v) => v * 0.55) as [number, number, number]), T = 0.0115;
    const run = (pts: [number, number, number][], r: number, m: Mat, n: number) => k.rod(pts.map((p) => W(...p)), r, m, n);
    for (const s of [-1, 1]) { run([[s * 0.2, 0.012, -0.2], [s * 0.19, 0.44, -0.175], [s * 0.19, 0.452, 0.15]], T, M.chrome, 7); run([[s * 0.205, 0.012, 0.23], [s * 0.19, 0.45, 0.17], [s * 0.18, 0.84, 0.245]], T, M.chrome, 7); for (const z of [-0.2, 0.23]) k.cyl(...W(s * 0.202, 0, z), 0.015, 0.02, M.black, 7); }
    const pad = (w: number, d: number, r: number, inset: number): [number, number][] => { const o: [number, number][] = []; for (const [cx, cz, a0] of [[w - r, d - r, 0], [-w + r, d - r, 1], [-w + r, -d + r, 2], [w - r, -d + r, 3]]) for (let q = 0; q <= 3; q++) { const a = (a0 + q / 3) * Math.PI / 2; o.push([cx + Math.cos(a) * (r - inset), cz + Math.sin(a) * (r - inset)]); } return o.reverse(); };
    const shrink = (r: [number, number, number][]) => { const c = [0, 1, 2].map((q) => r.reduce((s, p) => s + p[q], 0) / r.length); return r.map((p) => p.map((v, q) => c[q] + (v - c[q]) * 0.02) as [number, number, number]); };   // (the last ring closes the surface: smoother than a flat cap)
    const ringS = (inset: number, y: number) => pad(0.215, 0.205, 0.05, inset).map(([x, z]) => W(x, y, z - 0.01)), rim = ringS(0, 0.478);
    k.loft([shrink(ringS(0.02, 0.4545)), ringS(0.012, 0.455), ringS(0, 0.466), ringS(0, 0.484), ringS(0.012, 0.496), ringS(0.045, 0.503), shrink(ringS(0.045, 0.504))], seat, { metres: true }); k.rod([...rim, rim[0]], 0.004, pipe, 4, true);
    const bend = (x: number) => 0.245 - 0.028 * (1 - (x / 0.21) ** 2) * -1, back = (inset: number, dz: number) => pad(0.21, 0.125, 0.045, inset).map(([x, y]) => W(x, 0.735 + y, bend(x) + dz + (y + 0.1) * 0.12));
    k.loft([shrink(back(0.03, 0.015)), back(0.012, 0.014), back(0, 0.006), back(0, -0.008), back(0.014, -0.018), shrink(back(0.03, -0.02))], seat, { metres: true }); const br = back(0, -0.001); k.rod([...br, br[0]], 0.004, pipe, 4, true);
  }
  seatWear(k, f, -0.2, -0.2, 0.2, 0.2, 0.5);
  k.collider({ c: [f.x, 0.25, f.z], h: [0.22, 0.25, 0.22], yaw: f.yaw, breakable: 'chair' });
}
/** Diner/bar booth: two benches facing each other with a table, along local x width w (~1.2). Frame z points along the booth's length. */
const WOOD_BOOTH = tint(M.woodDark, '#4a3020');
export function booth(k: Kit, f: Frame, len: number, seat: Mat, table: Mat = M.formicaRed, /** no napkins, ketchup and menu on its table: the room lays it */ bare = false) {
  if (!k.low && seat.pat === Pat.Vinyl) seat = { ...seat, p: 2 };
  const w = 1.15, own = (n: number) => { const v = Math.sin(f.x * 41.3 + f.z * 87.1 + n * 23.9) * 43758.5453; return v - Math.floor(v); }, seat0 = seat;
  for (const side of [-1, 1]) {
    // no two benches have faded alike; now and then a split in the cushion, taped over
    if (!k.low && !bare) { const t = 0.84 + own(side) * 0.3; seat = { ...seat0, c: seat0.c.map((v, i) => v * (t + (i ? 0.03 : 0) * (1 - t))) as Mat['c'], wear: 0.45 + own(side + 5) * 0.55 };
      if (own(side + 9) < 0.42) { const cx = (own(side + 11) - 0.5) * 0.5, cz = side < 0 ? 0.36 : len - 0.36, y = 0.5006, T = tint(M.vinylBrown, own(side + 13) < 0.5 ? '#8a8a84' : '#5a2a1e', { p: 0 }), sl = own(side + 15) * 0.8 - 0.4, tape = (a: number, b: number, L: number, W: number, turn: number, h: number) => { const c = Math.cos(turn), s = Math.sin(turn), q = (u: number, v: number): V3 => { const [wx, wz] = toWorld(f, a + u * c - v * s, b + u * s + v * c); return [wx, y + h, wz]; }; const p0 = q(-L / 2, -W / 2), p1 = q(L / 2, -W / 2), p3 = q(-L / 2, W / 2); k.quad(p0, [p1[0] - p0[0], 0, p1[2] - p0[2]], [p3[0] - p0[0], 0, p3[2] - p0[2]], [0, 1, 0], T, { tess: 99 }); };
        tape(cx, cz, 0.21, 0.048, sl, 0); tape(cx + 0.02, cz + 0.022, 0.17, 0.048, sl + 0.12, 0.0004); if (own(side + 17) < 0.5) tape(cx - 0.03, cz, 0.12, 0.048, sl + 1.45, 0.0008); } }
    const z0 = side < 0 ? 0 : len - 0.55, z1 = side < 0 ? 0.55 : len;
    const soft = !k.low, back = side < 0 ? z0 : z1, inn = -side;   // the back's plane, and the way it faces
    if (soft) {   // a recessed kick, the box in the seat's own vinyl, a stuffed cushion with a rolled front
      pbox(k, f, -w / 2 + 0.03, 0, z0 + (side > 0 ? 0.06 : 0), w / 2 - 0.03, 0.1, z1 - (side < 0 ? 0.06 : 0), M.black, { occlude: false });
      pbox(k, f, -w / 2, 0.1, z0, w / 2, 0.36, z1, WOOD_BOOTH, { collide: 'cover' });
      GAP.bb(k, f, -w / 2 + 0.01, 0.35, side < 0 ? z0 + 0.02 : z0 - 0.02, w / 2 - 0.01, 0.5, side < 0 ? z1 + 0.02 : z1 - 0.02, seat, 0.035);
    } else {
      pbox(k, f, -w / 2, 0, z0, w / 2, 0.44, z1, M.woodDark, { collide: 'cover' });
      pbox(k, f, -w / 2 + 0.02, 0.44, z0 + 0.006, w / 2 - 0.02, 0.5, z1 - 0.006, seat, { faces: F.ALL & ~F.NY });
    }
    seatWear(k, f, -w / 2 + 0.1, z0 + 0.1, w / 2 - 0.1, z1 - 0.1, 0.5);
    const bz0 = side < 0 ? 0 : len - 0.14, bz1 = side < 0 ? 0.14 : len;
    if (soft) {   // the wood frame behind, six upright channels of vinyl leaning a little, a rolled top
      const fz = back + inn * 0.045; pbox(k, f, -w / 2, 0.36, Math.min(back, fz), w / 2, 1.14, Math.max(back, fz), WOOD_BOOTH, { collide: 'cover' });
      const N = 7, cw = (w - 0.03) / N, wp = (lx: number, y: number, lz: number): V3 => { const [wx, wz] = toWorld(f, lx, lz); return [wx, y, wz]; };
      for (let q = 0; q < N; q++) { const c0 = -w / 2 + 0.015 + cw * (q + 0.5), ring = (y: number, z: number, d: number) => Array.from({ length: k.ultra ? 9 : 6 }, (_, i) => { const a = Math.PI * (i / (k.ultra ? 8 : 5)); return wp(c0 - Math.cos(a) * cw * 0.5, y, z + inn * Math.sin(a) * d); });
        const rs = [ring(0.47, back + inn * 0.11, 0.03), ring(0.6, back + inn * 0.1, 0.04), ring(0.95, back + inn * 0.055, 0.045), ring(1.1, back + inn * 0.04, 0.035)]; k.loft(side < 0 ? rs : rs.map((g) => g.reverse()), seat); }
      const PIPE = tint(seat, '#c9b99a'), pz = side < 0 ? z1 + 0.012 : z0 - 0.012;   // piping: along the cushion's front edge, under the roll
      k.tube(wp(-w / 2 + 0.03, 0.488, pz), wp(w / 2 - 0.03, 0.488, pz), 0.006, PIPE, 6); k.tube(wp(-w / 2 + 0.02, 1.078, back + inn * 0.088), wp(w / 2 - 0.02, 1.078, back + inn * 0.088), 0.006, PIPE, 6);
      k.tube(wp(-w / 2, 1.13, back + inn * 0.05), wp(w / 2, 1.13, back + inn * 0.05), 0.055, seat, k.ultra ? 14 : 9);
      for (const lx of [-w / 2 - 0.004, w / 2 - 0.004]) { const a0 = Math.min(back + inn * 0.004, back + inn * 0.12); pbox(k, f, lx, 0.36, a0, lx + 0.008, 1.12, a0 + 0.116, WOOD_BOOTH, { occlude: false }); }
    } else {
      pbox(k, f, -w / 2 + 0.004, 0.5, bz0 + (side < 0 ? 0.004 : 0), w / 2 - 0.004, 1.15, bz1 - (side < 0 ? 0 : 0.004), seat, { collide: 'cover', faces: F.ALL & ~F.NY });
      pbox(k, f, -w / 2, 1.15, bz0 - 0.01, w / 2, 1.2, bz1 + 0.01, M.woodDark, { faces: F.ALL & ~F.NY });
    }
  }
  pbox(k, f, -w / 2 + 0.05, 0.72, 0.62, w / 2 - 0.05, 0.75, len - 0.62, table, { collide: true });
  if (!k.low) for (const [x0, z0, x1, z1] of [[-w / 2 + 0.046, 0.616, w / 2 - 0.046, 0.62], [-w / 2 + 0.046, len - 0.62, w / 2 - 0.046, len - 0.616], [-w / 2 + 0.046, 0.62, -w / 2 + 0.05, len - 0.62], [w / 2 - 0.05, 0.62, w / 2 - 0.046, len - 0.62]]) pbox(k, f, x0, 0.717, z0, x1, 0.752, z1, tint(M.chrome, '#9a978e'), { occlude: false });   // ribbed metal edge
  pbox(k, f, -0.04, 0, len / 2 - 0.04, 0.04, 0.72, len / 2 + 0.04, bare ? tint(M.black, '#1a1918') : M.chrome, { occlude: false });
  if (bare) return;
  // napkin dispenser, sugar, ketchup
  pbox(k, f, -0.45, 0.75, len / 2 - 0.06, -0.33, 0.88, len / 2 + 0.06, M.chrome);
  if (k.low) {
    k.cyl(toWorld(f, -0.25, len / 2)[0], 0.75, toWorld(f, -0.25, len / 2)[1], 0.03, 0.13, M.glass, 6);
    k.cyl(toWorld(f, -0.17, len / 2 + 0.03)[0], 0.75, toWorld(f, -0.17, len / 2 + 0.03)[1], 0.025, 0.17, M.paintRed, 6);
  } else {   // napkins showing in the holder, a sugar pourer, a ketchup squeezer, salt and pepper, a menu stood against the wall side
    const c = len / 2, at = (x: number, z: number, y: number, r: number, h: number, m: Mat, r1 = r, g = false) => { const [wx, wz] = toWorld(f, x, z); k.cyl(wx, y, wz, r, h, m, 16, { r1, ...(g ? { glass: true } : {}) }); }, CH = tint(M.chrome, '#b4b1a8'), RED = tint(M.paintRed, '#a3160e');
    for (const s of [-1, 1]) pbox(k, f, -0.445, 0.765, c + s * 0.0605 - 0.001, -0.335, 0.865, c + s * 0.0605 + 0.001, tint(M.paper, '#f0ece0'), { occlude: false });
    at(-0.25, c, 0.75, 0.034, 0.1, tint(M.enamelWhite, '#ece8dc'), 0.03); at(-0.25, c, 0.75, 0.037, 0.125, M.glass, 0.032, true); at(-0.25, c, 0.875, 0.033, 0.03, CH, 0.012);
    at(-0.17, c + 0.03, 0.75, 0.028, 0.125, RED, 0.027); at(-0.17, c + 0.03, 0.875, 0.027, 0.014, RED, 0.012); at(-0.17, c + 0.03, 0.889, 0.007, 0.04, RED, 0.003);
    for (const [z, m] of [[-0.05, M.enamelWhite], [-0.09, tint(M.black, '#4a423a')]] as [number, Mat][]) { at(-0.19, c + z, 0.75, 0.016, 0.045, m, 0.014); at(-0.19, c + z, 0.75, 0.018, 0.055, M.glass, 0.015, true); at(-0.19, c + z, 0.805, 0.016, 0.014, CH, 0.01); }
    pbox(k, f, -0.5, 0.75, c - 0.09, -0.492, 0.98, c + 0.09, tint(M.paper, '#7a2a22'), { occlude: false });
  }
}
export function bench(k: Kit, f: Frame, len: number, mat: Mat = M.wood) {
  pbox(k, f, 0, 0.42, -0.2, len, 0.47, 0.2, mat, { collide: true });
  for (const lx of [0.1, len - 0.1]) pbox(k, f, lx - 0.04, 0, -0.18, lx + 0.04, 0.42, 0.18, mat, { occlude: false });
}
export function armchair(k: Kit, f: Frame, mat: Mat = M.fabricBrown) {
  // club/lobby armchair: skirted base, seat cushion with piping, rolled arms, a slightly reclined back, short tapered legs
  const W = (x: number, y: number, z: number): V3 => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; };
  pbox(k, f, -0.4, 0.12, -0.38, 0.4, 0.36, 0.38, mat, { collide: 'cover' });
  if (k.low) pbox(k, f, -0.41, 0.115, -0.385, 0.41, 0.125, 0.385, M.woodDark, { occlude: false }); else { S70.legs(k, f, 0.33, 0.31); S70.nails(k, f, -0.36, 0.36, 0.145, -0.38); }
  // derelict: the seat cushion is gone (springs and hessian showing); worn: sagging and taped
  if (k.wr.chance([0.5, 0.1, 0, 0, 0][k.grade])) pbox(k, f, -0.27, 0.34, -0.34, 0.27, 0.36, 0.2, tint(WM.stuffing, '#8a7a5a'), { occlude: false });
  else {
    const sag = k.grade <= 1 ? 0.035 : 0;
    if (k.low) pbox(k, f, -0.27, 0.36, -0.36, 0.27, 0.47 - sag, 0.2, mat, { occlude: false }); else { S70.cushion(k, f, -0.272, 0.35, -0.385, 0.272, 0.462 - sag, 0.2, mat, 'y', 0.014); S70.welt(k, f, -0.27, 0.27, 0.452 - sag, -0.378, mat); S70.welt(k, f, -0.27, 0.27, 0.362, -0.378, mat); }
    if (k.low) k.tube(W(-0.27, 0.47 - sag, -0.36), W(0.27, 0.47 - sag, -0.36), 0.012, tint(mat, mat.c.map((c) => c * 0.7) as [number, number, number]), 6);
    seatWear(k, f, -0.25, -0.34, 0.25, 0.18, 0.47 - sag);
  }
  if (k.low) pbox(k, f, -0.26, 0.47, 0.18, 0.26, 0.88, 0.3, mat, { occlude: false }); else S70.cushion(k, f, -0.268, 0.45, 0.17, 0.268, 0.9, 0.32, mat, 'z', 0.014);                                   // back cushion
  antimacassar(k, f, -0.18, 0.18, 0.95, 0.3, 0.38);
  if (k.low) pbox(k, f, -0.4, 0.36, 0.3, 0.4, 0.95, 0.38, mat, { occlude: false }); else S70.cushion(k, f, -0.4, 0.3, 0.28, 0.4, 0.955, 0.385, mat, 'z', 0.004);
  if (!k.low) { for (const sx of [-1, 1]) S70.rolledArm(k, f, sx * 0.335, -0.39, 0.33, 0.68, 0.135, 0.14, mat); } else for (const sx of [-1, 1]) { pbox(k, f, sx * 0.335 - 0.065, 0.36, -0.36, sx * 0.335 + 0.065, 0.58, 0.36, mat, { occlude: false }); k.tube(W(sx * 0.335, 0.6, -0.38), W(sx * 0.335, 0.6, 0.34), 0.075, mat, 10); }
  for (const [lx, lz] of [[-0.33, -0.3], [0.33, -0.3], [-0.33, 0.3], [0.33, 0.3]]) { const [wx, wz] = toWorld(f, lx, lz); k.cyl(wx, 0, wz, 0.02, 0.12, M.woodDark, 6, { r1: 0.028 }); }
}
export function sofa(k: Kit, f: Frame, len = 2, mat: Mat = M.fabricPlaid) {
  recordFrame(k, 'sofa', f, -len / 2, -0.4, len / 2, 0.4, 0, 0.85);
  // 1940s lobby sofa (Aberdeen reference): skirted base on tapered legs, separate seat and back cushions, rolled arms, piping
  const W = (x: number, y: number, z: number): V3 => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; };
  const arm = 0.17, inner = len / 2 - arm;
  pbox(k, f, -len / 2 + 0.02, 0.12, -0.4, len / 2 - 0.02, 0.36, 0.4, mat, { collide: 'cover' });             // base / skirt
  if (k.low) pbox(k, f, -len / 2 + 0.03, 0.115, -0.405, len / 2 - 0.03, 0.125, 0.405, M.woodDark, { occlude: false });  // skirt hem
  else { S70.legs(k, f, len / 2 - 0.09, 0.33); S70.nails(k, f, -len / 2 + 0.06, len / 2 - 0.06, 0.145, -0.4); S70.welt(k, f, -len / 2 + 0.02, len / 2 - 0.02, 0.35, -0.402, mat); }
  const n = len > 1.6 ? 3 : 2, cw = (2 * inner) / n;
  for (let q = 0; q < n; q++) {
    const x0 = -inner + q * cw + 0.01, x1 = x0 + cw - 0.02;
    if (k.wr.chance([0.45, 0.08, 0, 0, 0][k.grade])) pbox(k, f, x0, 0.34, -0.36, x1, 0.36, 0.2, tint(WM.stuffing, '#8a7a5a'), { occlude: false }); // cushion gone
    else {
      const sag = k.grade <= 1 ? k.wr.range(0.01, 0.045) : 0;
      if (k.low) pbox(k, f, x0, 0.36, -0.38, x1, 0.47 - sag, 0.2, mat, { occlude: false }); else { S70.cushion(k, f, x0 - 0.004, 0.35, -0.4, x1 + 0.004, 0.462 - sag, 0.2, mat, 'y', 0.012); S70.welt(k, f, x0, x1, 0.452 - sag, -0.392, mat); S70.welt(k, f, x0, x1, 0.362, -0.392, mat); }   // seat cushion
      if (k.low) k.tube(W(x0, 0.47 - sag, -0.38), W(x1, 0.47 - sag, -0.38), 0.012, tint(mat, mat.c.map((c) => c * 0.7) as [number, number, number]), 6); // piping
      seatWear(k, f, x0 + 0.04, -0.36, x1 - 0.04, 0.18, 0.47 - sag);
    }
    if (k.low) pbox(k, f, x0 + 0.02, 0.47, 0.18, x1 - 0.02, 0.86, 0.34, mat, { occlude: false }); else S70.cushion(k, f, x0 + 0.004, 0.45, 0.185, x1 - 0.004, 0.87, 0.35, mat, 'z', 0.012);   // back cushion
    antimacassar(k, f, (x0 + x1) / 2 - 0.15, (x0 + x1) / 2 + 0.15, 0.9, 0.32, 0.42);
  }
  if (k.low) pbox(k, f, -len / 2 + 0.02, 0.36, 0.32, len / 2 - 0.02, 0.9, 0.42, mat, { occlude: false }); else S70.cushion(k, f, -len / 2 + 0.02, 0.34, 0.31, len / 2 - 0.02, 0.905, 0.42, mat, 'z', 0.004);   // frame back
  if (k.grade >= 4) for (const sx of [-1, 1]) { const [wx, wz] = toWorld(f, sx * (inner - 0.2), 0.08); k.obox(wx, 0.62, wz, 0.18, 0.15, 0.06, f.yaw + sx * 0.25, k.wr.pick([M.fabricRust, M.fabricCamel, M.fabricOlive]), {}); } // throw cushions
  for (const sx of [-1, 1]) {
    const ax = sx * (len / 2 - arm / 2); if (!k.low) { S70.rolledArm(k, f, ax, -0.41, 0.36, 0.695, arm, 0.14, mat); continue; }
    pbox(k, f, ax - arm / 2, 0.36, -0.38, ax + arm / 2, 0.58, 0.4, mat, { occlude: false });
    k.tube(W(ax, 0.6, -0.4), W(ax, 0.6, 0.38), arm / 2 + 0.01, mat, 12);                                      // rolled arm
  }
  for (const [lx, lz] of [[-len / 2 + 0.08, -0.32], [len / 2 - 0.08, -0.32], [-len / 2 + 0.08, 0.32], [len / 2 - 0.08, 0.32]]) { const [wx, wz] = toWorld(f, lx, lz); k.cyl(wx, 0, wz, 0.022, 0.12, M.woodDark, 6, { r1: 0.03 }); }
}

// ---------------------------------------------------------------- tables & counters
export function table(k: Kit, f: Frame, w: number, d: number, top: Mat = M.formicaCream, h = 0.75, legs: Mat = M.chrome, /** a bar's table: no cloth */ bare = false) {
  pbox(k, f, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2, top, { collide: 'cover', breakable: 'table' });
  if ((!bare || k.grade < 3) && !foodHere(k.id, f.x, f.z, 0.1)) tableDressing(k, f, w, d, h);
  if (w < 0.9 && d < 0.9 && !k.low) S70.ironPedestal(k, f, h - 0.03, legs);
  else if (w < 0.9 && d < 0.9) { pbox(k, f, -0.035, 0, -0.035, 0.035, h - 0.03, 0.035, legs, { occlude: false }); pbox(k, f, -0.25, 0, -0.25, 0.25, 0.02, 0.25, legs); }
  else for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pbox(k, f, lx * (w / 2 - 0.06) - 0.025, 0, lz * (d / 2 - 0.06) - 0.025, lx * (w / 2 - 0.06) + 0.025, h - 0.03, lz * (d / 2 - 0.06) + 0.025, legs, { occlude: false });
}
/** Long counter with a kick plate and an overhanging top; front face toward -z of the frame. */
export function counter(k: Kit, f: Frame, len: number, o: { h?: number; d?: number; top?: Mat; front?: Mat; kick?: Mat; overhang?: number } = {}) {
  const h = o.h ?? 1.0, d = o.d ?? 0.6, oh = o.overhang ?? 0.22;
  pbox(k, f, 0, 0, 0.08, len, 0.12, d, o.kick ?? M.chrome);
  pbox(k, f, 0, 0.12, 0, len, h - 0.04, d, o.front ?? M.formicaRed, { collide: 'cover' });
  pbox(k, f, -0.03, h - 0.04, -oh, len + 0.03, h, d + 0.02, o.top?.pat === Pat.Wood && !k.low ? { ...o.top, pat: Pat.BarTop, p: 0 } : o.top ?? M.formicaCream);
  pbox(k, f, -0.03, h - 0.07, -oh, len + 0.03, h - 0.04, -oh + 0.025, M.chrome, { occlude: false });
  if (k.ultra) {   // Ultra: a half-round chrome edge banding along the top's front (oversight: real trim profiles)
    const [ax, az] = toWorld(f, -0.03, -oh), [bx, bz] = toWorld(f, len + 0.03, -oh), [cx, cz] = toWorld(f, 0, -oh - 1), nx = cx - toWorld(f, 0, -oh)[0], nz = cz - toWorld(f, 0, -oh)[1];
    const r = 0.022, yc = h - 0.03, prof: [number, number][] = []; for (let q = 0; q <= 8; q++) { const t = -Math.PI / 2 + (q / 8) * Math.PI; prof.push([r * Math.cos(t), yc + r * Math.sin(t)]); }
    k.sweep(ax, az, bx, bz, nx, nz, prof, M.chrome);
  }
}
export function register(k: Kit, f: Frame, y: number) {
  // mechanical cash register: a stepped chrome-and-enamel body with a key bank and pop-up flags
  if (!k.low) S70.cashRegister(k, f, y); else {
  pbox(k, f, -0.2, y, -0.2, 0.2, y + 0.15, 0.2, M.paintGrey);
  pbox(k, f, -0.18, y + 0.15, -0.05, 0.18, y + 0.35, 0.2, M.chrome);
  pbox(k, f, -0.17, y + 0.15, -0.19, 0.17, y + 0.22, -0.05, M.black);
  pbox(k, f, -0.14, y + 0.35, 0.02, 0.14, y + 0.43, 0.08, M.sign);
  }
  const [wx, wz] = toWorld(f, 0, 0); k.marker('register', wx, y + 0.3, wz);
}
export function payphone(k: Kit, f: Frame, label = 'payphone') {
  if (!k.low) S70.rotaryPayphone(k, { ...f }, (x0, y0, z0, x1, y1, z1, m, r) => GAP.bb(k, f, x0, y0, z0, x1, y1, z1, m, r ?? 0.004)); else {
  // Low: a wall-mounted coin phone in a shallow aluminium hood
  pbox(k, f, -0.32, 1.0, -0.02, 0.32, 1.95, 0.0, M.steel, { occlude: false });
  pbox(k, f, -0.32, 1.0, -0.32, -0.3, 1.95, 0, M.steel, { occlude: false }); pbox(k, f, 0.3, 1.0, -0.32, 0.32, 1.95, 0, M.steel, { occlude: false });
  pbox(k, f, -0.12, 1.15, -0.14, 0.12, 1.6, -0.02, M.black);
  pbox(k, f, -0.1, 1.42, -0.16, 0.1, 1.5, -0.14, M.steel);
  pbox(k, f, 0.09, 1.25, -0.2, 0.14, 1.52, -0.13, M.black);
  pbox(k, f, -0.32, 0.95, -0.34, 0.32, 1.0, 0, M.steel);
  }
  const [wx, wz] = toWorld(f, 0, -0.4), [hx, hz] = toWorld(f, 0, -0.1); k.payphoneMarker(wx, wz, f.yaw + Math.PI, [hx, 1.4, hz], label);   // facing the phone (frame +z): heading yaw + pi
}
export function stoolsAlong(k: Kit, x0: number, z: number, x1: number, step = 0.62, seat: Mat = M.vinylRed, h = 0.72) {
  for (let x = x0; x <= x1 + 1e-6; x += step) stool(k, x, z, seat, h);
}

// ---------------------------------------------------------------- shelving & goods
/** Wall shelving unit with procedural goods (cans, boxes, bottles) across `len`, depth d, facing -z of frame. */
export function shelves(k: Kit, f: Frame, len: number, o: { h?: number; d?: number; levels?: number; goods?: 'files' | 'cans' | 'bottles' | 'boxes' | 'mixed' | 'shoes' | 'folded' | 'hardware' | 'jars'; mat?: Mat; fill?: number } = {}) {
  const h = o.h ?? 2.1, d = o.d ?? 0.4, lv = o.levels ?? 5, mat = o.mat ?? M.woodDark, goods = o.goods ?? 'mixed', fill = o.fill ?? 0.85;
  pbox(k, f, 0, 0, 0, len, h, 0.03 + d, mat, { faces: F.PZ | F.PY | F.NX | F.PX, collide: true, occlude: true });
  const r = k.rng;
  if (goods !== 'folded' && goods !== 'shoes' && goods !== 'files' && len > 0.8 && h > 1.4) {                // one branded packet facing at eye level (brands.json)
    const [ax, az] = toWorld(f, len * r.range(0.2, 0.8), d * 0.1 - 0.012), nx = -Math.sin(f.yaw), nz = -Math.cos(f.yaw);
    k.artSlot('packaging', ax, 1.45, az, 0.3, 0.2, nx, nz, undefined, r.pick(['brand.cola_coma', 'brand.pep_up', 'brand.marlbrawl', 'brand.ghoul', 'brand.chock_nerves', 'brand.shafter', 'brand.rhinegilt']));
  }
  for (let l = 0; l < lv; l++) {
    const y = 0.12 + (l * (h - 0.25)) / lv;
    pbox(k, f, 0.01, y - 0.025, -0.0, len - 0.01, y, d, mat, { occlude: false });
    let x = 0.04;
    while (x < len - 0.1) {
      if (r.next() > fill) { x += r.range(0.1, 0.4); continue; }
      if (goods === 'files') {   // an office's dead files: transfer cases in kraft and gray, a typed label and a pull on each, binders between, one lid askew
        const step = (h - 0.25) / lv, t = r.next(), g = r.next();
        if (t < 0.2) { const n = r.int(3, 7), hh = Math.min(0.29, step - 0.05), c2 = tint(M.vinylBrown, ['#2f3a34', '#4a2a22', '#26282c', '#3a3f52'][Math.floor(g * 4)]); for (let q = 0; q < n && x < len - 0.07; q++, x += 0.056) { pbox(k, f, x, y, d * 0.12, x + 0.052, y + hh, d * 0.85, c2, { occlude: false }); if (!k.low) pbox(k, f, x + 0.008, y + hh * 0.5, d * 0.12 - 0.002, x + 0.044, y + hh * 0.8, d * 0.12, tint(M.paper, '#ddd2b4'), { occlude: false }); } x += 0.03; }
        else { const ww = 0.31, hh = Math.min(0.26, step - 0.06), c2 = tint(M.paper, ['#a5875a', '#9a7c50', '#8c8a80', '#b0946a'][Math.floor(g * 4)], { wear: 0.5 }), j = r.range(0, 0.02); if (x + ww > len - 0.03) { x += ww; continue; }
          pbox(k, f, x, y, d * 0.06 + j, x + ww, y + hh * 0.78, d * 0.94, c2, { occlude: false }); pbox(k, f, x - 0.004, y + hh * 0.74, d * 0.06 + j - 0.006, x + ww + 0.004, y + hh, d * 0.96, c2, { occlude: false });
          if (!k.low) { pbox(k, f, x + 0.08, y + hh * 0.3, d * 0.06 + j - 0.003, x + 0.23, y + hh * 0.6, d * 0.06 + j, tint(M.paper, '#e6dcc2'), { occlude: false }); for (const ly of [0.38, 0.46, 0.54]) pbox(k, f, x + 0.095, y + hh * ly, d * 0.06 + j - 0.004, x + 0.17 + (ly * 100) % 5 * 0.01, y + hh * ly + 0.006, d * 0.06 + j - 0.003, M.black, { occlude: false }); const [wx, wz] = toWorld(f, x + ww / 2, d * 0.06 + j - 0.004); k.obox(wx, y + hh * 0.17, wz, 0.018, 0.012, 0.003, f.yaw, M.black, { occlude: false }); }
          x += ww + 0.02; }
        continue;
      }
      const kind = goods === 'mixed' ? r.pick(['cans', 'boxes', 'bottles', 'jars'] as const) : goods;
      const col = goodsColour(r.next(), kind);
      if (k.low && (kind === 'cans' || kind === 'jars' || kind === 'bottles')) {
        // Low: a row of goods becomes one block with the same silhouette height
        const n = r.int(2, 6), ww = n * (kind === 'bottles' ? 0.085 : 0.08), hh = kind === 'bottles' ? 0.27 : 0.13;
        pbox(k, f, x, y, d * 0.25, Math.min(len - 0.05, x + ww), y + hh, d * 0.7, col, { occlude: false }); x += ww + 0.02;
      } else if (kind === 'cans' || kind === 'jars') {
        const rad = kind === 'cans' ? 0.038 : 0.045, hh = kind === 'cans' ? 0.12 : 0.14, n = r.int(2, 6);
        const band = LABEL[Math.floor(r.next() * LABEL.length)];
        for (let q = 0; q < n && x < len - 0.1; q++, x += rad * 2.1) { const [wx, wz] = toWorld(f, x + rad, d * 0.45); k.cyl(wx, y, wz, rad, hh, col, 7, { top: true }); if (!k.low) k.cyl(wx, y + hh * 0.3, wz, rad + 0.002, hh * 0.4, band, 7, { top: false }); }
      } else if (kind === 'bottles') {
        const n = r.int(2, 5);
        for (let q = 0; q < n && x < len - 0.1; q++, x += 0.085) { const [wx, wz] = toWorld(f, x + 0.04, d * 0.45); k.cyl(wx, y, wz, 0.036, 0.2, col, 7, { top: false, glass: col === M.glass }); k.cyl(wx, y + 0.2, wz, 0.014, 0.08, col, 5); }
      } else if (kind === 'shoes') {
        pbox(k, f, x, y, d * 0.2, x + 0.28, y + 0.1, d * 0.8, col); x += 0.32;
      } else if (kind === 'folded') {
        const hh = r.range(0.08, 0.3); pbox(k, f, x, y, d * 0.15, x + 0.36, y + hh, d * 0.9, col); x += 0.4;
      } else if (kind === 'hardware') {
        const t = r.next();
        if (t < 0.15 && !k.low) { const [wx, wz] = toWorld(f, x + 0.12, d * 0.5); k.tube([wx - Math.cos(f.yaw) * 0.04, y + 0.12, wz + Math.sin(f.yaw) * 0.04], [wx + Math.cos(f.yaw) * 0.04, y + 0.12, wz - Math.sin(f.yaw) * 0.04], 0.11, r.chance(0.5) ? tint(M.fabricCamel, '#b89a60') : M.rubber, 10); x += 0.27; }   // coil of rope or hose
        else { const n = r.int(2, 4), ww = r.range(0.08, 0.2), hh = r.range(0.06, 0.22), lab = LABEL[Math.floor(r.next() * LABEL.length)];   // facings: the same packet repeated
          for (let q = 0; q < n && x < len - 0.1; q++) { pbox(k, f, x, y, d * 0.2, x + ww, y + hh, d * 0.85, col); if (!k.low) pbox(k, f, x + ww * 0.15, y + hh * 0.3, d * 0.2 - 0.003, x + ww * 0.85, y + hh * 0.7, d * 0.2, lab, { occlude: false }); x += ww + 0.01; } x += 0.03; }
      } else {
        const ww = r.range(0.1, 0.24), hh = r.range(0.12, Math.min(0.34, (h - 0.25) / lv - 0.05)), n = r.int(2, 5), lab = LABEL[Math.floor(r.next() * LABEL.length)];
        if (k.low) {   // Low: the run of facings as one block (same rolls, same extent)
          const xs = x; for (let q = 0; q < n && x < len - 0.08; q++) { r.range(-0.004, 0.004); x += ww + 0.006; }
          if (x > xs) pbox(k, f, xs, y, d * 0.1, x - 0.006, y + hh, d * 0.9, col); x += 0.03; continue;
        }
        for (let q = 0; q < n && x < len - 0.08; q++) {                                 // facings: a run of the same packet, label panel and a top band
          const j = r.range(-0.004, 0.004);
          pbox(k, f, x, y, d * 0.1 + j, x + ww, y + hh, d * 0.9, col);
          if (!k.low) { pbox(k, f, x + ww * 0.12, y + hh * 0.35, d * 0.1 + j - 0.003, x + ww * 0.88, y + hh * 0.78, d * 0.1 + j, lab, { occlude: false }); pbox(k, f, x, y + hh * 0.86, d * 0.1 + j - 0.002, x + ww, y + hh * 0.95, d * 0.1 + j, lab, { occlude: false }); }
          x += ww + 0.006;
        }
        x += 0.03;
      }
    }
  }
}
/** Label panels: pale fields and bold primaries over the packet colour (1970s packaging read from a distance). */
const LABEL = ['#f4efe0', '#f0d040', '#ffffff', '#e8382a', '#1a3a8a', '#f2e6c0', '#101010'].map((c) => tint(M.paper, c));
const PACK = ['#b2302a', '#e3a92a', '#d8cdb4', '#3c4a63', '#6b6b3a', '#c79a3c', '#8e4a2e', '#efe3c4', '#2f5e3a', '#a44030', '#5a3326', '#d9d4c8'].map((c) => tint(M.paper, c));
const BOTTLE = ['#5a3a1a', '#2e4a2a', '#7a5a2a', '#9fb0aa', '#3a2414', '#b08a4a'].map((c) => tint(M.glass, c));
function goodsColour(r: number, kind: string): Mat {
  if (kind === 'bottles') return BOTTLE[Math.floor(r * BOTTLE.length)];
  if (kind === 'shoes') return [M.black, M.paintBrown, M.woodDark, tint(M.paper, '#7a5a3a')][Math.floor(r * 4)];
  if (kind === 'folded') return [M.fabricBrown, M.fabricRust, M.fabricCamel, M.fabricPlaid, M.fabricDenim, M.fabricOlive, M.enamelWhite][Math.floor(r * 7)];
  return PACK[Math.floor(r * PACK.length)];
}

/** Glass-fronted display case / counter (pawn, deli, bakery), goods inside. */
export function displayCase(k: Kit, f: Frame, len: number, o: { h?: number; d?: number; goods?: 'jewelry' | 'deli' | 'pastry' | 'watches' | 'candy' | 'cigars' | 'none'; base?: Mat } = {}) {
  const h = o.h ?? 1.0, d = o.d ?? 0.65, base = o.base ?? M.woodDark;
  pbox(k, f, 0, 0, 0, len, 0.55, d, base, { collide: 'cover' });
  const jewel = (o.goods ?? 'jewelry') === 'jewelry' || o.goods === 'watches';
  pbox(k, f, 0, 0.55, 0.02, len, 0.58, d - 0.02, jewel ? tint(M.fabricBrown, '#3a1018') : M.paper);   // jewelry/watches on dark velvet
  if (jewel && len > 0.5) {   // slice sidewalk review ("the cases are empty grey slabs"): the painted goods atlas's jewelry row standing at the back of the case, under the glass
    const [cx, cz] = toWorld(f, len / 2, d - 0.1);
    k.artSlot('packaging', cx, 0.58 + 0.16, cz, len - 0.1, 0.3, -Math.sin(f.yaw), -Math.cos(f.yaw), undefined, undefined, 'int.case.goods_row10'); { const a = k.art[k.art.length - 1]; if (a) a.text = `${f.x.toFixed(1)}:${f.z.toFixed(1)}`; }
  }
  // glass front (sloped look via a front pane + top pane), chrome edges
  pbox(k, f, 0, 0.58, 0, len, h, 0.012, M.glass, { glass: true, occlude: false });
  pbox(k, f, 0, h - 0.012, 0, len, h, d, M.glass, { glass: true, occlude: false });
  pbox(k, f, 0, 0.58, d - 0.04, len, h, d, base, { occlude: false });
  for (const x of [0, len - 0.03]) pbox(k, f, x, 0.55, 0, x + 0.03, h, d, M.chrome, { occlude: false });
  k.collider({ c: [toWorld(f, len / 2, d / 2)[0], h / 2, toWorld(f, len / 2, d / 2)[1]], h: [len / 2, h / 2, d / 2], yaw: f.yaw, cover: true, breakable: 'glass' });
  if (o.goods === 'none') return;   // the caller fills it
  const r = k.rng, g = o.goods ?? 'jewelry';
  for (let x = 0.08; x < len - 0.12; x += r.range(0.12, 0.28)) {
    if (g === 'deli') { pbox(k, f, x, 0.58, 0.15, x + 0.22, 0.58 + r.range(0.06, 0.16), 0.5, r.pick([tint(M.paper, '#b0574a'), tint(M.paper, '#c9a27a'), tint(M.paper, '#e8d7b0'), tint(M.paper, '#8a4a3a')])); x += 0.12; }
    else if (g === 'pastry') { const [wx, wz] = toWorld(f, x + 0.1, 0.32); k.cyl(wx, 0.58, wz, 0.1, 0.06, r.pick([tint(M.paper, '#c99a5a'), tint(M.paper, '#e0c9a0'), tint(M.paper, '#7a3a2a')]), 10); }
    else if (g === 'candy' || g === 'cigars') { pbox(k, f, x, 0.58, 0.1, x + 0.16, 0.62, 0.55, r.pick(PACK)); }
    else { pbox(k, f, x, 0.58, 0.2, x + 0.1, 0.6, 0.35, r.pick([M.chrome, tint(M.chrome, '#c9a24a'), M.black])); }
  }
}

// ---------------------------------------------------------------- light fixtures (emissive geometry + bake light)
export function pendant(k: Kit, x: number, z: number, ceil: number, drop = 0.7, intensity = 2.2, shade: Mat = M.enamelCream) {
  k.cyl(x, ceil - drop + 0.18, z, 0.008, drop - 0.18, M.black, 4, { top: false });
  // the shade, inside and out (seen from below or close by a one-sided one looked torn open)
  const y = ceil - drop, seg = k.low ? 12 : 24, ring = ([r, h]: [number, number]) => Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2; return [x + Math.cos(a) * r, y + h, z - Math.sin(a) * r]; });
  k.loft(([[0.03, 0.165], [0.1, 0.14], [0.17, 0.08], [0.2, 0.02], [0.212, 0]] as [number, number][]).map(ring), tint(M.enamelWhite, '#efe6d2')); k.loft(([[0.212, 0], [0.221, 0.003], [0.215, 0.02], [0.182, 0.088], [0.112, 0.15], [0.05, 0.178], [0.04, 0.21]] as [number, number][]).map(ring), shade, { capEnd: true });
  k.cyl(x, ceil - drop - 0.005, z, 0.06, 0.04, M.bulb, 8);
  k.light(x, ceil - drop - 0.08, z, [1.0, 0.78, 0.5], intensity, 'shade');
}
export function globeLight(k: Kit, x: number, z: number, ceil: number, intensity = 2.0) {
  // schoolhouse fixture: brass canopy, short stem, fitter collar and a smooth opal-glass globe (lofted sphere)
  k.cyl(x, ceil - 0.03, z, 0.09, 0.03, tint(M.chrome, '#9a8458'), 12);
  k.cyl(x, ceil - 0.16, z, 0.012, 0.13, tint(M.chrome, '#9a8458'), 6, { top: false });
  k.cyl(x, ceil - 0.21, z, 0.07, 0.05, tint(M.chrome, '#9a8458'), 12, { r1: 0.06 });
  const rings: V3[][] = [], cy = ceil - 0.36, R0 = 0.15, seg = k.low ? 10 : 16;
  for (let i = 0; i <= 8; i++) {
    const t = -Math.PI / 2 + (i / 8) * (Math.PI * 0.86), rr = Math.max(0.004, Math.cos(t) * R0), yy = cy + Math.sin(t) * R0;
    const rg: V3[] = []; for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2; rg.push([x + Math.cos(a) * rr, yy, z - Math.sin(a) * rr]); } rings.push(rg);
  }
  k.loft(rings, M.bulb);
  k.light(x, ceil - 0.3, z, [1.0, 0.8, 0.55], intensity, 'bulb');
}
export function bareBulb(k: Kit, x: number, z: number, ceil: number, intensity = 1.2) {
  k.cyl(x, ceil - 0.08, z, 0.05, 0.08, M.porcelain, 8);
  k.cyl(x, ceil - 0.17, z, 0.035, 0.09, M.bulb, 8);
  k.light(x, ceil - 0.15, z, [1.0, 0.74, 0.45], intensity, 'bulb');
}
/** Two-tube fluorescent fixture (along x), cool-white with a slight green cast (period tubes). */
export function fluorescent(k: Kit, x: number, z: number, ceil: number, len = 1.22, intensity = 2.4, yaw = 0, flicker = 0) {
  const f: Frame = { x, z, yaw };
  pbox(k, f, -len / 2, ceil - 0.08, -0.15, len / 2, ceil, 0.15, M.enamelWhite, { occlude: false });
  if (k.low) pbox(k, f, -len / 2 + 0.04, ceil - 0.1, -0.1, len / 2 - 0.04, ceil - 0.08, 0.1, M.tube, { occlude: false });   // Low: the tube pair as one lit panel
  else { pbox(k, f, -len / 2 + 0.04, ceil - 0.1, -0.1, len / 2 - 0.04, ceil - 0.08, -0.04, M.tube, { occlude: false });
    pbox(k, f, -len / 2 + 0.04, ceil - 0.1, 0.04, len / 2 - 0.04, ceil - 0.08, 0.1, M.tube, { occlude: false }); }
  if (Math.abs(Math.sin(yaw)) > 0.5) { k.light(x, ceil - 0.15, z - len * 0.3, [0.86, 0.95, 0.88], intensity / 2, 'bulb', flicker); k.light(x, ceil - 0.15, z + len * 0.3, [0.86, 0.95, 0.88], intensity / 2, 'bulb', flicker); }
  else k.light(x, ceil - 0.15, z, [0.86, 0.95, 0.88], intensity, 'tube', flicker);
}
/** Crystal-and-brass chandelier (pristine grade): a ring of candle bulbs and drops. */
export function chandelier(k: Kit, x: number, z: number, ceil: number, intensity = 3.0) {
  const brass = tint(M.chrome, '#b08a4a');
  k.cyl(x, ceil - 0.5, z, 0.012, 0.5, brass, 4, { top: false });
  k.cyl(x, ceil - 0.75, z, 0.08, 0.25, brass, 8, { r1: 0.04 });
  for (let a = 0; a < 6; a++) { const ca = Math.cos(a * 1.047) * 0.38, sa = Math.sin(a * 1.047) * 0.38; k.cyl(x + ca, ceil - 0.8, z + sa, 0.02, 0.05, brass, 6); k.cyl(x + ca, ceil - 0.75, z + sa, 0.025, 0.08, M.bulb, 6); k.cyl(x + ca * 0.8, ceil - 0.95, z + sa * 0.8, 0.012, 0.14, M.glass, 4, { glass: true }); }
  k.cyl(x, ceil - 0.82, z, 0.4, 0.015, brass, 16, { top: false });
  for (let a = 0; a < 6; a++) k.tube([x, ceil - 0.74, z], [x + Math.cos(a * 1.047 + 0.52) * 0.39, ceil - 0.81, z + Math.sin(a * 1.047 + 0.52) * 0.39], 0.008, brass, 4);   // arms from the body to the ring (validator: the ring hung free)
  k.light(x, ceil - 0.8, z, [1.0, 0.82, 0.58], intensity, 'bulb');
}
export function ceilingFan(k: Kit, x: number, z: number, ceil: number) {
  k.cyl(x, ceil - 0.35, z, 0.015, 0.35, M.woodDark, 5, { top: false });
  k.cyl(x, ceil - 0.48, z, 0.1, 0.13, M.woodDark, 10);
  for (let b = 0; b < 4; b++) k.obox(x + Math.cos(b * Math.PI / 2 + 0.3) * 0.42, ceil - 0.44, z + Math.sin(b * Math.PI / 2 + 0.3) * 0.42, 0.36, 0.008, 0.07, -(b * Math.PI / 2 + 0.3), M.wood);
}
/** Neon sign facing the street, inside the display window: emissive tubes + light baked into the room. */
/** single-stroke letters for bent glass tube, on a 1 x 1 cell */
const TUBE: Record<string, [number, number][][]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.38], [0.8, 0.38]]], B: [[[0, 0], [0, 1], [0.7, 0.95], [0.8, 0.75], [0.65, 0.53], [0, 0.52]], [[0.65, 0.53], [0.95, 0.35], [0.9, 0.1], [0.65, 0], [0, 0]]], C: [[[0.95, 0.85], [0.7, 1], [0.3, 1], [0.03, 0.75], [0, 0.3], [0.25, 0], [0.7, 0], [0.95, 0.15]]],
  E: [[[0.9, 1], [0, 1], [0, 0], [0.9, 0]], [[0, 0.52], [0.7, 0.52]]], F: [[[0.9, 1], [0, 1], [0, 0]], [[0, 0.52], [0.7, 0.52]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.52], [1, 0.52]]], K: [[[0, 0], [0, 1]], [[0.95, 1], [0.05, 0.45], [1, 0]]], L: [[[0, 1], [0, 0], [0.85, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], O: [[[0.3, 0], [0.03, 0.25], [0.03, 0.75], [0.3, 1], [0.7, 1], [0.97, 0.75], [0.97, 0.25], [0.7, 0], [0.3, 0]]], P: [[[0, 0], [0, 1], [0.7, 1], [0.95, 0.78], [0.7, 0.5], [0, 0.48]]], R: [[[0, 0], [0, 1], [0.7, 1], [0.95, 0.78], [0.7, 0.5], [0, 0.48]], [[0.5, 0.48], [1, 0]]],
  S: [[[0.93, 0.87], [0.65, 1], [0.3, 1], [0.05, 0.78], [0.25, 0.56], [0.75, 0.45], [0.95, 0.22], [0.7, 0], [0.3, 0], [0.04, 0.13]]], T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], U: [[[0, 1], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25], [1, 1]]],
};
/** `text`: the word bent in tube, read from the `facing` side; `rx` is +1 where +x runs to the reader's right */
export function neonSign(k: Kit, x: number, y: number, z: number, w: number, mat: Mat = M.neonRed, facing: 1 | -1 = -1, text = '', rx: 1 | -1 = 1, /** on a wall that faces +x: the word runs along z */ side = false) {
  const r = k.rng, t = 0.012;
  if (text) {
    for (let px = x - w / 2 + 0.05; px < x + w / 2 - 0.08;) { px += r.range(0.04, 0.12); r.range(0, 0.25); }   // the rolls of the old scribble: nothing after it moves
    const n = text.length, cw = Math.min(0.2, w / (n * 1.35)), h = cw * 1.5, W = cw * 1.35 * n - cw * 0.35, zf = z + 0.03 * facing, at = (i: number, p: [number, number]): [number, number, number] => { const a = -W / 2 + i * cw * 1.35 + p[0] * cw; return side ? [x + 0.03, y + 0.03 + p[1] * h, z - a] : [x + rx * a, y + 0.03 + p[1] * h, zf]; };
    for (let i = 0; i < n; i++) for (const line of TUBE[text[i]] ?? []) for (let q = 1; q < line.length; q++) k.tube(at(i, line[q - 1]), at(i, line[q]), 0.0065, mat, k.low ? 3 : 5);
    for (const e of [-0.35, 0.35]) { k.tube([x + e * W, y - 0.02, z], [x + e * W, y + h + 0.06, z], 0.004, M.black, 3); if (!k.low) k.tube([x + e * W, y + h + 0.06, z], [x + e * W, y + h + 0.5, z], 0.0015, M.steel, 3); }
    k.box(x - W * 0.3, y - 0.05, z - 0.02, x + W * 0.3, y - 0.01, z + 0.03, M.black, { occlude: false });   // the transformer
    k.light(x, y + 0.15, z + 0.3, [mat.c[0], mat.c[1], mat.c[2]], 0.9, 'neon'); return;
  }
  // backing frame and a script-like zigzag of tube segments
  k.box(x - w / 2, y - 0.02, z, x + w / 2, y + 0.02, z + 0.02, M.black, { occlude: false });
  let px = x - w / 2 + 0.05, py = y + 0.15;
  while (px < x + w / 2 - 0.08) {
    const nx = px + r.range(0.04, 0.12), ny = y + 0.05 + r.range(0, 0.25);
    const L = Math.hypot(nx - px, ny - py), a = Math.atan2(ny - py, nx - px);
    k.quad([px, py, z - 0.03 * facing], [nx - px, ny - py, 0], [-Math.sin(a) * t * 2, Math.cos(a) * t * 2, 0], [0, 0, facing], mat, { tess: 9 });
    k.quad([px, py, z - 0.03 * facing], [nx - px, ny - py, 0], [-Math.sin(a) * t * 2, Math.cos(a) * t * 2, 0], [0, 0, -facing], mat, { tess: 9 });
    void L; px = nx; py = ny;
  }
  k.light(x, y + 0.15, z + 0.3, [mat.c[0], mat.c[1], mat.c[2]], 0.9, 'neon');
}

// ---------------------------------------------------------------- appliances & fixtures
export function radiator(k: Kit, f: Frame, len = 0.9, paint: Mat = tint(M.enamelCream, '#a8a08c', { wear: 1 })) {
  // cast-iron column radiator (oversight Arden v3: "a flat white block"): rounded columns in relief between top and bottom
  // hubs, painted and chipped, on two feet, a dark contact smudge on the floor under it
  const step = k.low ? 0.14 : 0.07, iron = tint(M.black, '#2a2622');
  const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat, r: number) => { const [wx, wz] = toWorld(f, (x0 + x1) / 2, (z0 + z1) / 2); k.bbox(wx, (y0 + y1) / 2, wz, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, f.yaw, m, r); };
  for (let x = 0; x < len; x += step) {
    B(x, 0.12, 0.03, x + step * 0.72, 0.66, 0.15, paint, k.low ? 0.01 : 0.022);
    B(x + step * 0.1, 0.18, 0.0, x + step * 0.62, 0.6, 0.18, paint, k.low ? 0.01 : 0.02);   // the column's front and back bulge
  }
  B(-0.01, 0.62, 0.05, len, 0.7, 0.13, paint, 0.03); B(-0.01, 0.1, 0.05, len, 0.16, 0.13, paint, 0.03);   // hubs
  for (const fx of [0.04, len - 0.08]) pbox(k, f, fx, 0, 0.05, fx + 0.05, 0.1, 0.13, iron, { occlude: false });          // feet
  pbox(k, f, -0.05, 0.001, -0.06, len + 0.05, 0.003, 0.24, tint(M.black, '#1a1612'), { occlude: false });                // contact smudge
  pbox(k, f, len * 0.3, 0.4, -0.001, len * 0.3 + 0.03, 0.46, 0.0005, tint(M.black, '#3a3028'), { occlude: false });     // a chip
}
export function cigaretteMachine(k: Kit, f: Frame) {
  // 1960s pull-knob vendor: cabinet, lit marquee header, a window of pack faces in rows, a chrome knob under each column,
  // coin slot and return cup, a scuffed kick plate (no real brands: the pack faces are colour fields)
  pbox(k, f, -0.35, 0, -0.25, 0.35, 1.6, 0.25, M.paintRed, { collide: 'cover' });
  pbox(k, f, -0.33, 1.47, -0.27, 0.33, 1.58, -0.25, tint(M.neonPink, '#fff0c8', { e: 1.0 }), { occlude: false });
  { const [mx, mz] = toWorld(f, 0, -0.275); const nx = -Math.sin(f.yaw), nz = -Math.cos(f.yaw); k.artSlot('sign', mx, 1.525, mz, 0.62, 0.1, nx, nz, undefined, k.wr.pick(['brand.marlbrawl', 'brand.ghoul'])); }   // marquee: a parody cigarette brand
  pbox(k, f, -0.3, 0.78, -0.255, 0.3, 1.42, -0.25, tint(M.paintGrey, '#e8e4dc'), { occlude: false });
  const packs = [M.paintRed, M.enamelWhite, tint(M.paintGrey, '#c8a040'), tint(M.enamelGreen, '#2a6a3a'), tint(M.paintGrey, '#1a2a6a'), M.enamelCream, tint(M.paintRed, '#8a1a1a'), tint(M.paintGrey, '#e0c890')];
  for (let row = 0; row < 3; row++) for (let c = 0; c < 8; c++) pbox(k, f, -0.28 + c * 0.07, 0.82 + row * 0.2, -0.262, -0.23 + c * 0.07, 0.97 + row * 0.2, -0.255, packs[(c * 3 + row * 5) % packs.length], { occlude: false });
  pbox(k, f, -0.3, 0.78, -0.268, 0.3, 1.42, -0.262, M.glass, { glass: true, occlude: false });
  for (let c = 0; c < 8; c++) { const [wx, wz] = toWorld(f, -0.255 + c * 0.07, -0.25); k.tube([wx, 0.7, wz], [wx + (toWorld(f, 0, -0.06)[0] - f.x), 0.7, wz + (toWorld(f, 0, -0.06)[1] - f.z)], 0.012, M.chrome, 6); }
  pbox(k, f, 0.18, 1.2, -0.265, 0.24, 1.3, -0.25, M.chrome, { occlude: false });                                    // coin slot plate
  pbox(k, f, -0.1, 0.38, -0.3, 0.1, 0.5, -0.25, M.chrome, { occlude: false });                                     // pack tray
  pbox(k, f, -0.35, 0, -0.26, 0.35, 0.15, -0.25, tint(M.steel, '#6a6a66'), { occlude: false });                    // kick plate
}
export function jukebox(k: Kit, f: Frame) {
  if (!k.low) S70.phonograph(k, f); else {
  pbox(k, f, -0.42, 0, -0.3, 0.42, 1.0, 0.3, M.woodDark, { collide: 'cover' });
  pbox(k, f, -0.42, 1.0, -0.2, 0.42, 1.45, 0.3, M.chrome);
  pbox(k, f, -0.36, 0.6, -0.31, 0.36, 0.95, -0.3, tint(M.neonPink, '#ffb070', { e: 1.2 }), { occlude: false });
  pbox(k, f, -0.3, 1.05, -0.21, 0.3, 1.38, -0.2, M.glass, { glass: true, occlude: false });
  }
  const [wx, wz] = toWorld(f, 0, -0.5); k.light(wx, 0.9, wz, [1.0, 0.6, 0.35], 0.5, 'neon');
}
export function cooler(k: Kit, f: Frame, len: number, o: { h?: number; goods?: 'beer' | 'soda' | 'milk' } = {}) {
  const h = o.h ?? 1.9;
  pbox(k, f, 0, 0, 0, len, h, 0.7, M.enamelWhite, { collide: true, faces: F.ALL });
  const doors = Math.max(1, Math.round(len / 0.75));
  for (let d = 0; d < doors; d++) {
    const x0 = (d * len) / doors + 0.05, x1 = ((d + 1) * len) / doors - 0.05;
    pbox(k, f, x0, 0.25, -0.012, x1, h - 0.25, 0, M.glass, { glass: true, occlude: false });
    pbox(k, f, x1 - 0.06, 0.9, -0.05, x1 - 0.04, 1.3, -0.012, M.chrome, { occlude: false });
    for (let l = 0; l < 4; l++) for (let x = x0 + 0.04; x < x1 - 0.05; x += 0.08) {
      const [wx, wz] = toWorld(f, x, 0.15);
      k.cyl(wx, 0.3 + l * 0.33, wz, 0.032, 0.22, k.rng.pick(o.goods === 'milk' ? [M.enamelWhite, M.paper] : [tint(M.glass, '#5a3a1a'), tint(M.glass, '#2e4a2a'), M.paintRed, tint(M.paper, '#e3a92a')]), 6, { top: false });
    }
  }
  pbox(k, f, 0.02, h - 0.22, -0.01, len - 0.02, h - 0.04, 0, tint(M.tube, '#ffffff', { e: 1.0 }), { occlude: false });
  const [wx, wz] = toWorld(f, len / 2, -0.4); k.light(wx, h - 0.2, wz, [0.85, 0.95, 0.95], 0.7, 'bulb');
}
export function sink(k: Kit, f: Frame) {
  pbox(k, f, -0.3, 0.7, -0.25, 0.3, 0.85, 0.22, M.porcelain);
  pbox(k, f, -0.04, 0, 0.0, 0.04, 0.7, 0.08, M.porcelain, { occlude: false });
  pbox(k, f, -0.03, 0.85, 0.12, 0.03, 1.0, 0.16, M.chrome, { occlude: false });
}
export function mirror(k: Kit, f: Frame, w: number, h: number, y: number, glass: Mat = M.mirror) {
  pbox(k, f, -w / 2 - 0.04, y - 0.04, 0.0, w / 2 + 0.04, y + h + 0.04, 0.03, M.woodDark, { occlude: false });
  pbox(k, f, -w / 2, y, -0.005, w / 2, y + h, 0.0, glass, { occlude: false });
}
/** Round schoolroom wall clock (steel rim, white face, hour ticks, hands at ten past ten), face along (nx, nz). */
export function wallClock(k: Kit, x: number, y: number, z: number, nx: number, nz: number) {
  const rx = nz, rz = -nx, at = (lx: number, ly: number, d: number): [number, number, number] => [x + rx * lx + nx * d, y + ly, z + rz * lx + nz * d];
  k.tube(at(0, 0, 0), at(0, 0, 0.045), 0.17, tint(M.steel, '#5a5a56'), 20);
  k.tube(at(0, 0, 0.045), at(0, 0, 0.05), 0.15, M.enamelWhite, 20);
  for (let q = 0; q < 12; q++) { const a = (q / 12) * Math.PI * 2, r0 = q % 3 ? 0.125 : 0.11; k.tube(at(Math.sin(a) * r0, Math.cos(a) * r0, 0.051), at(Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0.051), 0.004, M.black, 4); }
  const ha = (-50 / 360) * Math.PI * 2, ma = (60 / 360) * Math.PI * 2;
  k.tube(at(0, 0, 0.053), at(Math.sin(ha) * 0.075, Math.cos(ha) * 0.075, 0.053), 0.007, M.black, 4);
  k.tube(at(0, 0, 0.055), at(Math.sin(ma) * 0.115, Math.cos(ma) * 0.115, 0.055), 0.005, M.black, 4);
}
export function trashCan(k: Kit, x: number, z: number) { k.cyl(x, 0, z, 0.22, 0.65, M.steel, 10, { top: false, collide: true }); }
export function coatRack(k: Kit, x: number, z: number) {
  k.cyl(x, 0, z, 0.2, 0.03, M.woodDark, 8); k.cyl(x, 0.03, z, 0.025, 1.7, M.woodDark, 6);
  for (let a = 0; a < 4; a++) k.obox(x + Math.cos(a * 1.57) * 0.12, 1.65, z + Math.sin(a * 1.57) * 0.12, 0.12, 0.012, 0.012, -a * 1.57, M.woodDark);
  if (k.rng.chance(0.6)) k.obox(x + 0.12, 1.2, z, 0.06, 0.45, 0.22, 0, k.rng.pick([M.fabricCamel, M.fabricBrown, M.fabricPlaid]));
}
export function consoleTV(k: Kit, f: Frame, on: boolean) {
  // 1960s console set: bevelled walnut cabinet on splayed legs, a bulging CRT behind a rounded bezel, speaker cloth, knobs
  const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat, r: number, o: BoxOpts = {}) => { const [wx, wz] = toWorld(f, (x0 + x1) / 2, (z0 + z1) / 2); k.bbox(wx, (y0 + y1) / 2, wz, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, f.yaw, m, r, o); };
  B(-0.52, 0.16, -0.25, 0.52, 0.8, 0.25, M.wood, 0.025, { collide: 'cover' });
  for (const [lx, lz] of [[-0.44, -0.18], [0.44, -0.18], [-0.44, 0.18], [0.44, 0.18]]) { const [a, b] = toWorld(f, lx, lz), [c2, d2] = toWorld(f, lx * 1.06, lz * 1.15); k.tube([c2, 0, d2], [a, 0.17, b], 0.014, M.woodDark, 6); }
  B(-0.36, 0.26, -0.262, 0.16, 0.72, -0.25, M.woodDark, 0.03);                                  // bezel
  // CRT face: shallow dome lofted out of the bezel opening (rounded-rectangle rings)
  const ringAt = (s: number, zf: number): V3[] => { const out: V3[] = []; const n = 16; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c = Math.cos(t), si = Math.sin(t); const px = -0.1 + Math.sign(c) * Math.pow(Math.abs(c), 0.6) * 0.21 * s, py = 0.49 + Math.sign(si) * Math.pow(Math.abs(si), 0.6) * 0.18 * s; const [wx, wz] = toWorld(f, px, zf); out.push([wx, py, wz]); } return out; };
  k.loft([ringAt(1, -0.263), ringAt(0.85, -0.278), ringAt(0.5, -0.288), ringAt(0.22, -0.291), ringAt(0.01, -0.292)], on ? M.tvGlow : tint(M.glass, '#2a3230'), { capEnd: true, flip: true });
  B(0.2, 0.3, -0.262, 0.46, 0.68, -0.25, tint(M.fabricBrown, '#6a5a40'), 0.01);                // speaker cloth
  for (const ky of [0.62, 0.52]) { const [ax, az] = toWorld(f, 0.33, -0.25), [bx, bz] = toWorld(f, 0.33, -0.285); k.tube([ax, ky, az], [bx, ky, bz], 0.022, M.chrome, 8); }
  if (on) { const [sx, sz] = toWorld(f, -0.1, -0.3), [ox, oz] = toWorld(f, -0.1, -1.3); k.tv = [sx, 0.49 + k.oy, sz, ox - sx, oz - sz]; const [wx, wz] = toWorld(f, -0.05, -0.9); k.light(wx, 0.5, wz, [0.6, 0.75, 1.0], 0.35, 'neon', 2); }
}
export function bed(k: Kit, f: Frame, w = 1.35, len = 1.95, spread: Mat = M.fabricRust) {
  recordFrame(k, 'bed', f, -w / 2, 0, w / 2, len, 0, 0.65);
  pbox(k, f, -w / 2, 0, 0, w / 2, 0.35, len, M.steel, { collide: 'cover' });
  if (k.grade === 0) { pbox(k, f, -w / 2 + 0.02, 0.35, 0.02, w / 2 - 0.02, 0.5, len - 0.02, WM.ticking); if (k.wr.chance(0.5)) { const [wx, wz] = toWorld(f, 0.1, len * 0.6); k.obox(wx, 0.52, wz, w * 0.35, 0.02, 0.5, f.yaw + 0.4, M.fabricOlive); } } // bare ticking, an army blanket
  else {
    pbox(k, f, -w / 2 + 0.02, 0.35, 0.02, w / 2 - 0.02, 0.55, len - 0.02, k.grade >= 3 ? spread : mismatch(k, spread));
    if (k.grade >= 3) pbox(k, f, -w / 2 + 0.015, 0.5, 0.42, w / 2 - 0.015, 0.556, 0.7, WM.linen, { occlude: false }); // turned-down sheet
    pbox(k, f, -w / 2 + 0.1, 0.55, 0.05, w / 2 - 0.1, 0.65, 0.4, k.grade <= 1 ? tint(M.enamelWhite, '#b8ab8a') : M.enamelWhite);
  }
  pbox(k, f, -w / 2, 0, -0.04, w / 2, 1.05, 0.0, M.steel, { occlude: false });
}
export function dresser(k: Kit, f: Frame, w = 1.0) {
  pbox(k, f, -w / 2, 0, 0, w / 2, 0.95, 0.48, M.wood, { collide: 'cover' });
  for (let d = 0; d < 3; d++) pbox(k, f, -w / 2 + 0.04, 0.08 + d * 0.29, -0.01, w / 2 - 0.04, 0.33 + d * 0.29, 0, M.woodDark, { occlude: false });
}
export function fileCabinet(k: Kit, f: Frame) {
  pbox(k, f, -0.23, 0, 0, 0.23, 1.32, 0.66, M.paintGrey, { collide: 'cover' });
  for (let d = 0; d < 4; d++) pbox(k, f, -0.2, 0.06 + d * 0.32, -0.01, 0.2, 0.34 + d * 0.32, 0, M.steel, { occlude: false });
}
export function desk(k: Kit, f: Frame, w = 1.5, d = 0.75, mat: Mat = M.steel, props = true) {
  pbox(k, f, -w / 2, 0.72, 0, w / 2, 0.76, d, mat === M.steel ? M.formicaCream : mat, { collide: 'cover', breakable: 'table' });
  pbox(k, f, -w / 2, 0, 0.02, -w / 2 + 0.42, 0.72, d - 0.02, mat, { occlude: true });
  pbox(k, f, w / 2 - 0.05, 0, 0.02, w / 2, 0.72, d - 0.02, mat, { occlude: false });
  pbox(k, f, -w / 2 + 0.42, 0.3, d - 0.03, w / 2 - 0.05, 0.72, d - 0.01, mat, { occlude: false });
  if (!props) return;
  const r = k.rng;
  // rotary phone, blotter, typewriter or papers, ashtray
  pbox(k, f, w / 2 - 0.35, 0.76, 0.1, w / 2 - 0.12, 0.86, 0.32, M.black);
  pbox(k, f, -0.3, 0.76, 0.15, 0.3, 0.765, 0.55, tint(M.paper, '#4a6a4a'));
  if (r.chance(0.6)) { pbox(k, f, -0.24, 0.76, 0.12, 0.24, 0.88, 0.45, M.paintGrey); pbox(k, f, -0.2, 0.88, 0.38, 0.2, 0.98, 0.42, M.black); }
  else for (let q = 0; q < r.int(1, 4); q++) pbox(k, f, -0.5 + q * 0.12, 0.76, 0.1, -0.28 + q * 0.12, 0.77 + r.range(0, 0.06), 0.4, M.paper);
  k.cyl(toWorld(f, -w / 2 + 0.2, 0.2)[0], 0.76, toWorld(f, -w / 2 + 0.2, 0.2)[1], 0.06, 0.025, M.glass, 8);
}
export function mailboxes(k: Kit, f: Frame, cols: number, rows: number) {
  pbox(k, f, 0, 1.0, 0, cols * 0.14 + 0.06, 1.0 + rows * 0.16 + 0.06, 0.06, tint(M.chrome, '#b08a4a'), { occlude: false });
  if (k.low) {   // Low: one door strip per column, the row seams as thin dark bars over them (same grid read at phone scale)
    for (let c = 0; c < cols; c++) pbox(k, f, 0.04 + c * 0.14, 1.04, -0.005, 0.15 + c * 0.14, 1.17 + (rows - 1) * 0.16, 0, tint(M.chrome, '#8a6a3a'), { occlude: false });
    for (let r = 1; r < rows; r++) pbox(k, f, 0.03, 1.165 + (r - 1) * 0.16, -0.007, cols * 0.14 + 0.03, 1.205 + (r - 1) * 0.16, -0.004, tint(M.chrome, '#5a4426'), { occlude: false });
    return;
  }
  // a door a box: beaded brass edge, a glazed slot with mail behind it, the name card in its holder, a lock
  const dr = tint(M.chrome, '#8a6a3a'), bead = tint(M.chrome, '#a8854c'), hole = tint(M.black, '#0e0b08');
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const x = 0.04 + c * 0.14, y = 1.04 + r * 0.16, h = (c * 7 + r * 13) % 11; pbox(k, f, x, y, -0.005, x + 0.11, y + 0.13, 0, dr, { occlude: false });
    pbox(k, f, x, y + 0.122, -0.01, x + 0.11, y + 0.13, -0.005, bead, { occlude: false }); pbox(k, f, x, y, -0.01, x + 0.11, y + 0.008, -0.005, bead, { occlude: false }); pbox(k, f, x, y, -0.01, x + 0.008, y + 0.13, -0.005, bead, { occlude: false }); pbox(k, f, x + 0.102, y, -0.01, x + 0.11, y + 0.13, -0.005, bead, { occlude: false });
    pbox(k, f, x + 0.02, y + 0.074, -0.0062, x + 0.09, y + 0.108, -0.005, h < 5 ? tint(M.paper, h & 1 ? '#cfc6b0' : '#b8b4a4') : hole, { occlude: false }); pbox(k, f, x + 0.03, y + 0.046, -0.0065, x + 0.08, y + 0.062, -0.005, tint(M.paper, '#d8d0b8'), { occlude: false }); pbox(k, f, x + 0.05, y + 0.02, -0.008, x + 0.06, y + 0.032, -0.005, hole, { occlude: false }); }
}
export function elevatorDoors(k: Kit, f: Frame, w = 1.1, h = 2.2, mat: Mat = tint(M.chrome, '#8a7a5a'), indicator = true) {
  if (!k.low) S70.hoistwayDoors(k, f, w, h, mat, indicator, M.marble); else {
  pbox(k, f, -w / 2 - 0.15, 0, -0.05, w / 2 + 0.15, h + 0.18, 0, M.marble, { occlude: false });
  pbox(k, f, -w / 2, 0, -0.06, 0, h, -0.05, mat, { occlude: false }); pbox(k, f, 0.003, 0, -0.06, w / 2, h, -0.05, mat, { occlude: false });
  if (indicator) { pbox(k, f, -0.35, h + 0.22, -0.04, 0.35, h + 0.4, 0.02, tint(M.chrome, '#b08a4a'), { occlude: false }); pbox(k, f, -0.3, h + 0.25, -0.045, 0.3, h + 0.37, -0.04, tint(M.bulb, '#ffb060', { e: 0.8 }), { occlude: false }); }
  pbox(k, f, w / 2 + 0.25, 1.05, -0.04, w / 2 + 0.33, 1.25, 0.02, tint(M.chrome, '#b08a4a'), { occlude: false });   // indicator and call button sit on the wall (frames may stand 2 cm proud of it)
  }
  k.collider({ c: [toWorld(f, 0, -0.03)[0], h / 2, toWorld(f, 0, -0.03)[1]], h: [w / 2 + 0.15, h / 2, 0.06], yaw: f.yaw });
}
/** a ball, smooth on High */
function round(k: Kit, x: number, y: number, z: number, r: number, m: Mat) {
  const N = 7, S = 14; k.loft(Array.from({ length: N + 1 }, (_, j) => { const a = -Math.PI / 2 + (j / N) * Math.PI, rr = Math.max(0.0004, Math.cos(a) * r); return Array.from({ length: S }, (_, i): V3 => { const b = (i / S) * Math.PI * 2; return [x + Math.cos(b) * rr, y + Math.sin(a) * r, z - Math.sin(b) * rr]; }); }), m);
}
export function poolTable(k: Kit, f: Frame) {
  const w = 1.4, l = 2.6;
  pbox(k, f, -w / 2, 0.62, -l / 2, w / 2, 0.8, l / 2, M.woodDark, { collide: 'cover' });
  pbox(k, f, -w / 2 + 0.12, 0.8, -l / 2 + 0.12, w / 2 - 0.12, 0.81, l / 2 - 0.12, M.baize);
  for (const [sx, sz, sw, sd] of [[-w / 2, -l / 2, w, 0.12], [-w / 2, l / 2 - 0.12, w, 0.12], [-w / 2, -l / 2, 0.12, l], [w / 2 - 0.12, -l / 2, 0.12, l]]) pbox(k, f, sx, 0.8, sz, sx + sw, 0.86, sz + sd, M.woodDark);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pbox(k, f, lx * 0.55 - 0.07, 0, lz * 1.15 - 0.07, lx * 0.55 + 0.07, 0.62, lz * 1.15 + 0.07, M.woodDark, { occlude: false });
  const r = k.rng; for (let b = 0; b < r.int(3, 9); b++) { const [wx, wz] = toWorld(f, r.range(-0.5, 0.5), r.range(-1.1, 1.1)); const m = r.pick([M.enamelWhite, M.paintRed, tint(M.paper, '#e3a92a'), M.black, tint(M.paper, '#3c4a63')]); if (k.low) k.cyl(wx, 0.81, wz, 0.028, 0.055, m, 6); else round(k, wx, 0.8385, wz, 0.0285, m); }
  if (k.low) return;
  // cloth-covered cushions with an undercut nose, six pockets in leather, pearl sights along the rails, a cue left across the table
  const p = (x: number, y: number, z: number): V3 => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; }, iw = w / 2 - 0.12, il = l / 2 - 0.12, G = tint(M.baize, '#1d5a34'), BLK = tint(M.black, '#0d0b0a'), LEA = tint(M.vinylBrown, '#2e1c12');
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-il + 0.07, -0.06], [0.06, il - 0.07]]) k.tube(p(s * (iw - 0.012), 0.842, a), p(s * (iw - 0.012), 0.842, b), 0.02, G, 8);
    k.tube(p(-iw + 0.07, 0.842, s * (il - 0.012)), p(iw - 0.07, 0.842, s * (il - 0.012)), 0.02, G, 8);
    for (const z of [-1, 0, 1]) { const [px, pz] = toWorld(f, s * (iw + (z ? 0.012 : 0.03)), z * (il + 0.012)); k.cyl(px, 0.8, pz, 0.068, 0.0625, LEA, 18); k.cyl(px, 0.8626, pz, 0.052, 0.001, BLK, 18); }
    for (const q of [-0.75, -0.5, -0.25, 0.25, 0.5, 0.75]) { const [px, pz] = toWorld(f, s * (w / 2 - 0.055), q * il); k.cyl(px, 0.86, pz, 0.007, 0.0008, M.porcelain, 8); }
  }
  k.tube(p(-0.46, 0.872, -0.95), p(0.5, 0.872, 0.35), 0.009, tint(M.wood, '#c99a5c'), 8); k.tube(p(0.27, 0.8725, 0.04), p(0.5, 0.8725, 0.35), 0.0135, tint(M.woodDark, '#2c1710'), 8);
}
export function rollingRack(k: Kit, f: Frame, len = 1.5, fill = 0.85) {
  for (const x of [0, len]) { pbox(k, f, x - 0.015, 0.1, -0.015, x + 0.015, 1.7, 0.015, M.chrome, { occlude: false }); pbox(k, f, x - 0.02, 0, -0.3, x + 0.02, 0.1, 0.3, M.chrome, { occlude: false }); }
  pbox(k, f, 0, 1.68, -0.015, len, 1.71, 0.015, M.chrome, { occlude: false });
  const r = k.rng, col = r.pick([M.fabricCamel, M.fabricRust, M.fabricBrown, M.fabricPlaid, M.fabricDenim, M.fabricOlive, tint(M.fabricBrown, '#c9b48a'), tint(M.fabricBrown, '#2a2a3a')]);
  // garments, v3 (oversight: "narrow coats: uniform width and spacing; vary the types per rail, let them bunch and overlap,
  // turn some"). Each one is a lofted shell on a wire hanger, drawn from a hash of its slot, so the shared rolls are those of
  // the old boards. Types: a coat, a dress (pinched waist, flared hem), a blouse or shirt (short, short sleeves), trousers
  // folded over the hanger bar, and a shirt in a dry-cleaner's bag. Hems are curved and folds deepen toward them; each
  // garment swings from its hook, is pushed along the rail into bunches and gaps, and some are turned on their hooks.
  const hsh = (q: number) => { const v = Math.sin(q * 127.1 + f.x * 3.17 + f.z * 1.71) * 43758.5453; return v - Math.floor(v); };
  const PAL = [M.fabricCamel, M.fabricRust, M.fabricBrown, M.fabricPlaid, M.fabricDenim, M.fabricOlive, tint(M.fabricBrown, '#c9b48a'), tint(M.fabricBrown, '#2a2a3a'), tint(M.fabricCamel, '#e8e0cc'), tint(M.fabricDenim, '#7a96b8'), tint(M.fabricRust, '#a8324a'), tint(M.fabricOlive, '#3a5a4a')];
  const BAG = tint(M.glass, '#dfe6e8'), rackMix = hsh(len * 7.7);
  for (let x = 0.05; x < len - 0.04; x += 0.05) if (r.next() < fill) {
    const bot0 = r.range(0.55, 0.9), m0 = r.chance(0.8) ? col : r.pick([M.fabricRust, M.paper]), lean = ((x * 37.1) % 1 - 0.5) * 0.012;
    const h1 = hsh(x), h2 = hsh(x + 0.31), h3 = hsh(x + 0.77);
    const type = rackMix < 0.3 ? (h1 < 0.75 ? 0 : h1 < 0.9 ? 3 : 4) : rackMix < 0.6 ? (h1 < 0.5 ? 1 : h1 < 0.85 ? 2 : 4) : Math.floor(h1 * 4.99);   // coat racks, dress-and-blouse racks, mixed racks
    const m = h2 < 0.55 ? m0 : PAL[Math.floor(h3 * PAL.length)];   // runs of the rail's colour, broken by others
    const cx = x + 0.0175 + (h2 - 0.5) * 0.035, turn = h3 < 0.35 ? (h3 - 0.175) * 3.2 : (h3 - 0.5) * 0.25;   // bunched along the rail; a third turned on the hook
    const ct = Math.cos(turn), st = Math.sin(turn);
    const at = (lx: number, z: number, y: number): [number, number, number] => { const dx = lx - cx, [wx, wz] = toWorld(f, cx + dx * ct - z * st, dx * st + z * ct); return [wx, y, wz]; };
    const [hx, , hz] = at(cx, 0, 0); k.tube([hx, 1.69, hz], [hx, 1.62, hz], 0.003, M.chrome, 4);   // the hook
    if (!k.low) { k.tube(at(cx, -0.2, 1.56), [hx, 1.62, hz], 0.003, M.chrome, 3); k.tube(at(cx, 0.2, 1.56), [hx, 1.62, hz], 0.003, M.chrome, 3); if (type === 3) k.tube(at(cx, -0.2, 1.5), at(cx, 0.2, 1.5), 0.003, M.chrome, 3); }   // wire shoulders (and the trouser bar)
    const sw = lean * 4 + Math.sin(x * 91.7) * 0.012, ph = (x * 13.37) % 6.283;
    const bot = type === 1 ? Math.max(0.38, bot0 - 0.2) : type === 2 || type === 4 ? 0.98 + h2 * 0.12 : type === 3 ? 0.92 + h2 * 0.1 : bot0;
    const prof: [number, number, number][] =
      type === 1 ? [[bot, 0.25, 0.014], [bot + 0.22, 0.2, 0.018], [1.16, 0.13, 0.02], [1.3, 0.15, 0.024], [1.5, 0.19, 0.02], [1.585, 0.11, 0.012]]
      : type === 2 || type === 4 ? [[bot, 0.19, 0.016], [bot + 0.12, 0.185, 0.02], [1.4, 0.19, 0.024], [1.53, 0.2, 0.02], [1.585, 0.12, 0.013]]
      : type === 3 ? [[bot, 0.17, 0.02], [(bot + 1.46) / 2, 0.17, 0.024], [1.46, 0.17, 0.022], [1.505, 0.16, 0.01]]
      : [[bot, 0.205, 0.017], [bot + 0.14, 0.198, 0.022], [(bot + 1.48) / 2, 0.19, 0.026], [1.44, 0.2, 0.026], [1.53, 0.215, 0.022], [1.585, 0.125, 0.015]];
    const S = k.low ? 6 : 12;
    const shell = (pr: [number, number, number][], grow: number, mat: Mat, glass: boolean) => {
      const use = k.low && pr.length > 4 ? [pr[0], pr[2], pr[pr.length - 2], pr[pr.length - 1]] : pr;
      k.loft(use.map(([y, W, T], i) => {
        const fold = Math.max(0, (1.3 - y) / Math.max(0.2, 1.3 - bot)), ring: [number, number, number][] = [];
        for (let j = 0; j < S; j++) {
          const a = (j / S) * Math.PI * 2, s2 = Math.sin(a), z = (W + grow) * (1 + fold * 0.06) * s2;
          const yy = i === 0 ? y - 0.012 * Math.abs(s2) + 0.008 * Math.sin(ph + s2 * 3) : y;   // the hem: sides a touch lower, a little uneven
          ring.push(at(cx + sw * (1.6 - yy) + (T + grow) * Math.cos(a) * (1 + (glass ? 0.2 : 0.7) * fold * Math.sin(s2 * 7.5 + ph)), z, yy));
        }
        return ring;
      }), mat, { capStart: true, capEnd: true, flip: true, glass });
    };
    shell(prof, 0, m, false);
    if (type === 4 && !k.low) shell([[0.84, 0.215, 0.03], [1.2, 0.21, 0.032], [1.53, 0.215, 0.028], [1.6, 0.11, 0.01]], 0.012, BAG, true);   // the cleaner's bag, longer than the shirt
    if (!k.low && (type === 0 || type === 2)) for (const sz of [-1, 1]) {   // sleeves: long on coats, short on blouses
      const sy0 = type === 0 ? Math.max(bot + 0.1, 0.95) : 1.28, sl = sw * (1.6 - (sy0 + 1.5) / 2), zc = sz * (type === 0 ? 0.215 : 0.2);
      const p = at(cx + sl, zc, 0); k.obox(p[0], (sy0 + 1.5) / 2, p[2], 0.01, (1.5 - sy0) / 2, 0.028, f.yaw + turn, m, { occlude: false });
    }
  }
  k.collider({ c: [toWorld(f, len / 2, 0)[0], 0.85, toWorld(f, len / 2, 0)[1]], h: [len / 2, 0.85, 0.28], yaw: f.yaw, cover: true });
}
export function sewingMachine(k: Kit, f: Frame) {
  table(k, f, 1.1, 0.55, M.woodLight, 0.74, M.paintGrey);
  pbox(k, f, -0.25, 0.75, -0.08, 0.2, 0.83, 0.12, M.black); pbox(k, f, 0.1, 0.83, -0.06, 0.2, 1.05, 0.1, M.black); pbox(k, f, -0.25, 0.97, -0.05, 0.2, 1.05, 0.08, M.black);
  pbox(k, f, -0.05, 0, 0.05, 0.25, 0.18, 0.25, M.paintGrey);   // the foot-pedal housing stands on the floor (it used to hang 0.12 m up under the table)
  if (k.rng.chance(0.6)) pbox(k, f, -0.45, 0.75, -0.2, -0.1, 0.78, 0.2, k.rng.pick([M.fabricRust, M.fabricCamel, M.fabricDenim]));
}
export function cuttingTable(k: Kit, f: Frame, len: number) {
  pbox(k, f, 0, 0.86, -0.75, len, 0.92, 0.75, M.woodLight, { collide: 'cover', occlude: true });
  for (let x = 0.2; x < len; x += 1.6) for (const z of [-0.65, 0.65]) pbox(k, f, x - 0.05, 0, z - 0.05, x + 0.05, 0.86, z + 0.05, M.woodDark, { occlude: false });
  // layered fabric "lay" and paper markers, shears
  const r = k.rng; const layLen = len * r.range(0.4, 0.85);
  pbox(k, f, 0.15, 0.92, -0.65, layLen, 0.92 + r.range(0.03, 0.12), 0.65, r.pick([M.fabricCamel, M.fabricDenim, M.fabricRust, M.fabricOlive, M.fabricPlaid]));
  pbox(k, f, 0.15, 0.97, -0.6, layLen * 0.9, 0.975, 0.6, M.paper, { occlude: false });
  if (r.chance(0.7)) pbox(k, f, layLen + 0.2, 0.92, -0.1, layLen + 0.55, 0.96, 0.1, M.steel);
  // bolt rolls at the end
  for (let b = 0; b < r.int(1, 4); b++) { const [wx, wz] = toWorld(f, len - 0.3, -0.5 + b * 0.32); k.obox(wx, 1.05, wz, 0.12, 0.12, 0.75, f.yaw + Math.PI / 2, r.pick([M.fabricCamel, M.fabricDenim, M.fabricRust, M.fabricOlive])); }
}
export function dressForm(k: Kit, x: number, z: number) {
  k.cyl(x, 0, z, 0.18, 0.03, M.black, 8); k.cyl(x, 0.03, z, 0.02, 0.9, M.black, 5, { top: false });
  k.cyl(x, 0.93, z, 0.13, 0.25, M.fabricCamel, 10, { r1: 0.17 }); k.cyl(x, 1.18, z, 0.17, 0.25, M.fabricCamel, 10, { r1: 0.12 });
  k.cyl(x, 1.43, z, 0.04, 0.08, M.woodDark, 6);
}
export function barberChair(k: Kit, f: Frame) {
  k.cyl(f.x, 0, f.z, 0.28, 0.05, M.chrome, 12); k.cyl(f.x, 0.05, f.z, 0.09, 0.42, M.chrome, 8);
  pbox(k, f, -0.3, 0.47, -0.3, 0.3, 0.62, 0.3, M.vinylRed, { collide: 'cover' });
  pbox(k, f, -0.28, 0.62, 0.18, 0.28, 1.25, 0.3, M.vinylRed);
  pbox(k, f, -0.12, 1.25, 0.2, 0.12, 1.4, 0.28, M.vinylRed);
  pbox(k, f, -0.33, 0.62, -0.25, -0.27, 0.8, 0.2, M.chrome); pbox(k, f, 0.27, 0.62, -0.25, 0.33, 0.8, 0.2, M.chrome);
  pbox(k, f, -0.15, 0.2, -0.55, 0.15, 0.24, -0.35, M.chrome);
  pbox(k, f, -0.02, 0, -0.47, 0.02, 0.2, -0.43, M.chrome);   // the footrest's post (validator: it hung free)
}
export function washer(k: Kit, f: Frame, dryer = false) {
  pbox(k, f, -0.33, 0, -0.35, 0.33, 0.95, 0.35, M.enamelWhite, { collide: 'cover' });
  pbox(k, f, -0.33, 0.95, 0.15, 0.33, 1.15, 0.35, M.enamelWhite);
  if (dryer) { const [wx, wz] = toWorld(f, 0, -0.36); void wx; void wz; pbox(k, f, -0.24, 0.3, -0.36, 0.24, 0.78, -0.35, M.glass, { glass: true }); }
  else pbox(k, f, -0.28, 0.951, -0.3, 0.28, 0.955, 0.1, M.steel);
  pbox(k, f, -0.2, 1.02, 0.14, 0.2, 1.1, 0.15, M.chrome, { occlude: false });
}

export { hex };
/** Steel folding chair (church-hall grey, slatted seat, splayed tube legs, a curved back plate); faces local -z. */
export function foldingChair(k: Kit, f: Frame, paint: Mat = tint(M.paintGrey, '#7a7c74')) {
  for (const [lx, lz0, lz1] of [[-0.2, -0.24, 0.16], [0.2, -0.24, 0.16]] as number[][]) {
    const [ax, az] = toWorld(f, lx, lz0), [bx, bz] = toWorld(f, lx, lz1);
    k.tube([ax, 0, az], [bx, 0.45, bz], 0.012, paint, 5);           // front leg to the seat's back edge
    k.tube([bx, 0, bz], [ax, 0.45, az], 0.012, paint, 5);           // rear leg crossing it (the X)
    const [cx, cz] = toWorld(f, lx, 0.2); k.tube([bx, 0.45, bz], [cx, 0.88, cz], 0.012, paint, 5);
  }
  for (let q = 0; q < 4; q++) pbox(k, f, -0.21, 0.44, -0.2 + q * 0.1, 0.21, 0.465, -0.12 + q * 0.1, tint(M.wood, '#8a6a42'), { occlude: false });
  pbox(k, f, -0.2, 0.7, 0.17, 0.2, 0.86, 0.2, paint, { occlude: false });
  k.collider({ c: [f.x, 0.25, f.z], h: [0.22, 0.25, 0.22], yaw: f.yaw, breakable: 'chair' });
}
/** Folding card table: green baize top, a deck and a fanned hand, an ashtray. */
export function cardTable(k: Kit, f: Frame) {
  pbox(k, f, -0.42, 0.68, -0.42, 0.42, 0.72, 0.42, tint(M.vinylBrown, '#2a2420'), { collide: 'cover' });
  pbox(k, f, -0.39, 0.72, -0.39, 0.39, 0.725, 0.39, tint(M.fabricOlive, '#2e5a34'), { occlude: false });
  for (const [lx, lz] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) { const [x, z] = toWorld(f, lx, lz); k.cyl(x, 0, z, 0.012, 0.68, M.steel, 5); }
  pbox(k, f, -0.04, 0.725, -0.06, 0.04, 0.75, 0.06, tint(M.enamelWhite, '#e8e4d8'), { occlude: false });
  for (let q = 0; q < 5; q++) { const [x, z] = toWorld(f, -0.18 + q * 0.03, 0.22); k.obox(x, 0.727, z, 0.03, 0.002, 0.045, f.yaw + (q - 2) * 0.25, tint(M.enamelWhite, '#f0ece0')); }
  const [ax, az] = toWorld(f, 0.25, -0.22); k.cyl(ax, 0.725, az, 0.07, 0.025, tint(M.glass, '#8a9a8a'), 10);
}
/** 1950s tabletop radio: walnut cabinet with a rounded top, cloth speaker grille, a lit dial, two knobs; faces local -z. */
export function tableRadio(k: Kit, x: number, y: number, z: number, yaw: number) {
  const f: Frame = { x, z, yaw };
  pbox(k, f, -0.2, y, -0.1, 0.2, y + 0.2, 0.1, tint(M.woodDark, '#4a2e1a'), { occlude: false });
  const [tx, tz] = toWorld(f, 0, 0); k.obox(tx, y + 0.205, tz, 0.19, 0.012, 0.095, yaw, tint(M.woodDark, '#4a2e1a'));
  pbox(k, f, -0.18, y + 0.03, -0.102, -0.02, y + 0.17, -0.1, tint(M.fabricCamel, '#b89a6a'), { occlude: false });
  pbox(k, f, 0.01, y + 0.1, -0.102, 0.17, y + 0.16, -0.1, tint(M.bulb, '#e8c070'), { occlude: false });
  for (const lx of [0.05, 0.13]) { const [kx, kz] = toWorld(f, lx, -0.11); k.cyl(kx, y + 0.04, kz, 0.018, 0.03, tint(M.black, '#1a1410'), 8); }
}
