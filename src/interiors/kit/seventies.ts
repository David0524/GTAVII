/**
 * Furniture and fittings of 1974 shared by the story rooms: soft shapes with seams and rounded edges on the room's one material, so a
 * piece costs triangles but no draw. Used on Medium and up; Low keeps the plain pieces of props.ts. Nothing here rolls the kit's
 * random streams, and sizes, seat heights and colliders are those of the pieces they stand in for.
 */
import PAPERS from '../../../content/room_papers.json';
import type { Kit } from './Kit';
import { M, tint, type Mat } from './materials';
type V3 = [number, number, number];
export interface Fr { x: number; z: number; yaw: number }
const at = (f: Fr, x: number, z: number): [number, number] => { const c = Math.cos(f.yaw), s = Math.sin(f.yaw); return [f.x + x * c + z * s, f.z - x * s + z * c]; };
const dark = (m: Mat, v: number): Mat => tint(m, m.c.map((q) => q * v) as [number, number, number]);

/** A stuffed cushion filling the box: rounded all over, fuller in the middle; `puff` = how far the big faces swell (m), axis = the thin one */
export function cushion(k: Kit, f: Fr, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: Mat, axis: 'y' | 'z' = 'y', puff = 0.018) {
  const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], S = 20, A = axis === 'y' ? 1 : 2, B = axis === 'y' ? 2 : 1;
  const T = [-1, -0.82, -0.35, 0.35, 0.82, 1], IN = [0.075, 0.014, 0, 0, 0.014, 0.075], rings: V3[][] = [];   // outline pulled in toward the two faces
  T.forEach((t, i) => { const r: V3[] = []; for (let j = 0; j < S; j++) { const a = (j / S) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), pw = 0.24, px = Math.sign(ca) * Math.abs(ca) ** pw * (h[0] - IN[i] * 0.55), pb = Math.sign(sa) * Math.abs(sa) ** pw * (h[B] - IN[i] * 0.55); const p: V3 = [0, 0, 0]; p[0] = c[0] + px; p[B] = c[B] + pb; p[A] = c[A] + t * h[A]; r.push(p); } rings.push(r); });
  // the faces: smaller rings rising to the crown
  const face = (s: number) => [0.72, 0.38, 0.08].map((q, i) => rings[0].map((p): V3 => { const o: V3 = [c[0] + (p[0] - c[0]) * q, p[1], p[2]]; o[B] = c[B] + (p[B] - c[B]) * q; o[A] = c[A] + s * (h[A] + puff * [0.62, 0.92, 1][i]); return o; }));
  const all = [...face(-1).reverse(), ...rings, ...face(1)].map((r) => r.map((p): V3 => { const [wx, wz] = at(f, p[0], p[2]); return [wx, p[1], wz]; }));
  k.loft(all, mat, { metres: true, flip: axis === 'y', capEnd: true, capStart: true });
}
/** welt cord round the front edge of a cushion */
export function welt(k: Kit, f: Fr, x0: number, x1: number, y: number, z: number, mat: Mat) { const [ax, az] = at(f, x0 + 0.02, z), [bx, bz] = at(f, x1 - 0.02, z); k.tube([ax, y, az], [bx, y, bz], 0.007, dark(mat, 0.62), 6); }
/** A rolled arm: a post, a roll along z, and a pleated disc with a button on its front */
export function rolledArm(k: Kit, f: Fr, x: number, z0: number, z1: number, yTop: number, w: number, y0: number, mat: Mat) {
  const R = w / 2 + 0.018, cy = yTop - R, prof: [number, number][] = [];
  for (let j = 0; j <= 15; j++) { const a = Math.PI * 1.2 - (j / 15) * Math.PI * 1.4; prof.push([Math.cos(a) * R, cy + Math.sin(a) * R]); }
  prof.push([w / 2 - 0.012, (y0 + cy) / 2 + 0.02], [w / 2 - 0.004, y0], [-w / 2 + 0.004, y0], [-w / 2 + 0.012, (y0 + cy) / 2 + 0.02]);
  const ring = (z: number, s: number): V3[] => prof.map(([px, py]) => { const [wx, wz] = at(f, x + px * s, z); return [wx, y0 + (py - y0) * (0.5 + 0.5 * s), wz]; });
  k.loft([ring(z0 + 0.004, 0.9), ring(z0, 0.96), ring(z0 + 0.016, 1), ring((z0 + z1) / 2, 1), ring(z1, 1)], mat, { metres: true, flip: true });
  // the front panel, drawn back into the arm's end
  { const [cx, cz] = at(f, x, z0 + 0.004), out: V3[] = ring(z0 + 0.004, 0.9), mid: V3[] = out.map((p) => [cx + (p[0] - cx) * 0.5, cy + (p[1] - cy) * 0.5, cz + (p[2] - cz) * 0.5]), [dx, dz] = at({ x: 0, z: 0, yaw: f.yaw }, 0, 0.012), ctr: V3[] = out.map((p) => [cx + (p[0] - cx) * 0.06 + dx, cy + (p[1] - cy) * 0.06, cz + (p[2] - cz) * 0.06 + dz]); k.loft([out, mid, ctr], mat, { metres: true });
    const [b0, b1] = at(f, x, z0 - 0.004), [e0, e1] = at(f, x, z0 + 0.02); k.tube([b0, cy, b1], [e0, cy, e1], 0.014, dark(mat, 0.75), 8); }
}
/** short turned legs under a skirted base */
export function legs(k: Kit, f: Fr, hx: number, hz: number, h = 0.13) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [wx, wz] = at(f, sx * hx, sz * hz); k.cyl(wx, 0, wz, 0.017, h, tint(M.woodDark, '#2c1a10'), 10, { r1: 0.03, occlude: false }); } }
/** brass nail heads along an edge */
export function nails(k: Kit, f: Fr, x0: number, x1: number, y: number, z: number, step = 0.055) { for (let x = x0; x <= x1; x += step) { const [ax, az] = at(f, x, z), [bx, bz] = at(f, x, z - 0.004); k.tube([ax, y, az], [bx, y, bz], 0.0055, tint(M.chrome, '#8a6c3c'), 5); } }

/** A table lamp with a turned or glazed base and a paper shade: open above and below, glowing from its bulb. lit = 0..1 */
export function shadeLamp(k: Kit, x: number, y: number, z: number, glaze: Mat, lit: number, power: number, o: { r?: number; h?: number; base?: number; flicker?: number } = {}) {
  const R = o.r ?? 0.2, H = o.h ?? 0.25, B = o.base ?? 0.4, brass = tint(M.chrome, '#9a7c48'), ring = (r: number, yy: number, S = 18): V3[] => Array.from({ length: S }, (_, j) => { const a = (j / S) * Math.PI * 2; return [x + Math.cos(a) * r, yy, z + Math.sin(a) * r]; });
  k.cyl(x, y, z, 0.075, 0.018, tint(M.woodDark, '#3a2416'), 18);
  k.loft([[0.05, 0.018], [0.07, 0.06], [0.082, 0.12], [0.078, 0.17], [0.05, 0.225], [0.026, 0.26], [0.03, 0.275], [0.02, 0.29]].map(([r, h]) => ring(r, y + h * (B / 0.36))), glaze, { metres: true, flip: true });
  k.cyl(x, y + B * 0.8, z, 0.009, B * 0.2 + H * 0.45, brass, 8);
  const yS = y + B, r1 = R * 0.62, S = 28, pap = tint(M.bulb, lit > 0.4 ? '#f2d3a2' : '#b9a482', { p: 5, e: 0.95 * lit }), wall = (d: number, flip: boolean) => { const rs = [0, 0.25, 0.5, 0.75, 1].map((t) => ring(R + (r1 - R) * t - d, yS + H * t, S)); k.loft(rs, pap, { metres: true, flip }); };
  wall(0, true); wall(0.003, false);
  for (const [r, yy] of [[R, yS], [r1, yS + H]]) { const g = ring(r + 0.0015, yy - 0.006, S), g2 = ring(r + 0.0015, yy + 0.008, S); k.loft([g, g2], tint(M.fabricBrown, '#7a5c38'), { metres: true, flip: true }); }   // binding
  k.tube([x - r1, yS + H - 0.03, z], [x + r1, yS + H - 0.03, z], 0.002, brass, 4); k.tube([x, yS + H - 0.03, z - r1], [x, yS + H - 0.03, z + r1], 0.002, brass, 4); k.cyl(x, yS + H - 0.03, z, 0.008, 0.03, brass, 8);
  if (lit > 0) k.cyl(x, yS + H * 0.3, z, 0.028, 0.06, tint(M.bulb, '#ffe2b4', { e: 3 * lit }), 10, { r1: 0.018 });
  k.light(x, yS + H * 0.55, z, [1.0, 0.72, 0.42], power, 'bulb', o.flicker); k.lights[k.lights.length - 1].shade = true;
}

/** A banker's lamp: weighted brass foot, a stem with a pull chain, a trough of green cased glass, white inside. Glass runs along z */
export function bankersLamp(k: Kit, x: number, y: number, z: number, toward: 1 | -1, lit = 1) {
  const br = tint(M.chrome, '#a88450'), L = 0.155, N = 9, ring = (r: number, yy: number): V3[] => Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * Math.PI * 2; return [x + Math.cos(a) * r, yy, z + Math.sin(a) * r * 1.3]; });
  k.loft([ring(0.072, y), ring(0.074, y + 0.012), ring(0.05, y + 0.024), ring(0.018, y + 0.034), ring(0.008, y + 0.06)], br, { metres: true, flip: true }); k.tube([x, y + 0.05, z], [x, y + 0.3, z], 0.007, br, 8); k.tube([x, y + 0.29, z - 0.07], [x, y + 0.29, z + 0.07], 0.006, br, 6);
  const cx = x + toward * 0.035, cy = y + 0.235, prof = (R0: number) => Array.from({ length: N + 1 }, (_, i): [number, number] => { const a = Math.PI * (0.02 + 0.8 * (i / N)); return [cx + toward * Math.cos(a) * R0, cy + Math.sin(a) * R0 * 0.95]; });
  for (const [R0, m, out] of [[0.078, tint(M.bulb, '#2f7a48', { e: 0.42 * lit }), 1], [0.0745, tint(M.bulb, '#fff0d0', { e: 1.5 * lit }), -1]] as [number, Mat, number][]) { const p = prof(R0); k.surface(N, 1, (i, j) => [p[i][0], p[i][1], z - L + j * 2 * L], [cx, out > 0 ? y + 2 : cy - 0.01, z], m); }
  for (const s of [-1, 1]) { const p = prof(0.078); for (let i = 0; i < N; i++) k.surface(1, 1, (a, b) => (b ? [cx, cy + 0.004, z + s * L] : [p[i + a][0], p[i + a][1], z + s * L]), [cx, cy, z + s * 2], tint(M.bulb, '#2f7a48', { e: 0.3 * lit })); }
  k.tube([x + toward * 0.02, y + 0.23, z + 0.05], [x + toward * 0.02, y + 0.17, z + 0.05], 0.0015, br, 4); k.tube([x + toward * 0.02, y + 0.17, z + 0.05], [x + toward * 0.02, y + 0.16, z + 0.05], 0.004, br, 6);
}

/** Bell-type three-slot wall pay phone: black case, rotary dial, chrome coin head and vault, handset on its hook, armored cord, shelf */
export function rotaryPayphone(k: Kit, f: Fr, bb: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat, r?: number) => void) {
  const blk = tint(M.black, '#17150f'), chr = tint(M.chrome, '#b4b0a4'), p = (x: number, y: number, z: number): V3 => { const [wx, wz] = at(f, x, z); return [wx, y, wz]; };
  bb(-0.27, 1.02, 0.0, 0.27, 2.02, 0.018, tint(M.steel, '#5d6258'), 0.01);
  bb(-0.115, 1.2, -0.155, 0.115, 1.52, 0, blk, 0.022); bb(-0.108, 1.515, -0.135, 0.108, 1.655, 0, blk, 0.026);
  bb(-0.1, 1.215, -0.162, 0.1, 1.29, -0.15, chr, 0.006); bb(0.045, 1.235, -0.17, 0.075, 1.27, -0.16, blk, 0.004);   // vault door and its lock, coin return
  bb(-0.085, 1.225, -0.166, -0.03, 1.265, -0.158, blk, 0.004);
  for (const [i, r] of [[-1, 0.0105], [0, 0.0085], [1, 0.0125]]) k.tube(p(i * 0.045, 1.655, -0.07), p(i * 0.045, 1.668, -0.07), r + 0.006, chr, 12);   // nickel, dime, quarter
  bb(-0.095, 1.545, -0.141, 0.095, 1.635, -0.133, tint(M.paper, '#cfc6a8'), 0.004);   // dialing instructions
  { const y = 1.405, z = -0.158; k.tube(p(0, y, z), p(0, y, z - 0.006), 0.062, tint(M.paper, '#d6cfb6'), 26); k.tube(p(0, y, z - 0.006), p(0, y, z - 0.011), 0.054, chr, 26); for (let q = 0; q < 10; q++) { const a = 0.75 + q * 0.515; k.tube(p(Math.sin(a) * 0.041, y + Math.cos(a) * 0.041, z - 0.0105), p(Math.sin(a) * 0.041, y + Math.cos(a) * 0.041, z - 0.0125), 0.0078, blk, 10); } k.tube(p(0, y, z - 0.011), p(0, y, z - 0.013), 0.021, tint(M.paper, '#d8d0b4'), 14); k.tube(p(0.044, y - 0.035, z - 0.012), p(0.028, y - 0.022, z - 0.016), 0.0035, chr, 5); }
  { const hx = -0.155, z = -0.085; bb(hx - 0.02, 1.47, -0.07, hx + 0.045, 1.5, -0.04, chr, 0.006); k.tube(p(hx, 1.33, z), p(hx, 1.5, z), 0.0155, blk, 12); k.tube(p(hx, 1.505, z + 0.006), p(hx, 1.512, z - 0.032), 0.029, blk, 16); k.tube(p(hx, 1.315, z + 0.006), p(hx, 1.322, z - 0.032), 0.027, blk, 16); }   // handset
  let q0 = p(-0.155, 1.3, -0.08); for (let i = 1; i <= 8; i++) { const t = i / 8, q1 = p(-0.155 + t * 0.09, 1.3 - Math.sin(t * Math.PI) * 0.22 - t * 0.06, -0.08 - Math.sin(t * Math.PI) * 0.02); k.tube(q0, q1, 0.006, chr, 7); q0 = q1; }
  bb(-0.24, 1.0, -0.24, 0.24, 1.018, 0.0, tint(M.steel, '#4c5048'), 0.005); bb(-0.2, 1.018, -0.2, 0.04, 1.062, -0.03, tint(M.paper, '#b89a3c'), 0.006); bb(-0.198, 1.022, -0.202, 0.038, 1.058, -0.198, tint(M.paper, '#d8cfb4'), 0.002);   // shelf, the directory
}

/** Brass number plate over or on a door (the digits are engraved: art card) */
export function numberPlate(k: Kit, x: number, y: number, z: number, nx: number, nz: number, label: string, w = 0.13, h = 0.055) {
  k.artSlot('sign', x, y, z, w, h, nx, nz, undefined, undefined, 'int.brass_plate'); k.art[k.art.length - 1].text = label;
}
/** One of narrative's papers (content/room_papers.json) on a wall; lean = pinned a little askew (degrees) */
export function paper(k: Kit, id: string, x: number, y: number, z: number, nx: number, nz: number, o: { flat?: number; w?: number } = {}) {
  const p = PAPERS.papers.find((q) => q.id === `paper.${id}`); if (!p) return; const s = o.w ? o.w / p.sizeM[0] : 1;
  const style = /pen|ballpoint|marker|Odessa|Hollis,|Carmen|Gus|Teddy|Manny/i.test(p.hand ?? '') && !/^typed/.test(p.hand ?? '') ? 'hand' : /yellow/.test(p.hand ?? '') ? 'yellow' : 'typed';
  k.artSlot('notice', x, y, z, p.sizeM[0] * s, p.sizeM[1] * s, nx, nz, undefined, undefined, `int.paper_${style}`, o.flat === undefined ? undefined : { yaw: o.flat }); k.art[k.art.length - 1].text = p.text.join('|');
}
/** A framed print under glass: molded frame, a mat, the photograph (invented subjects: runtime/photoCards.ts) */
export function framed(k: Kit, x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, wood: Mat = tint(M.wood, '#5a3c20')) {
  const tx = -nz, tz = nx, q = (a: number, b: number, c: number, d: number, dep: number) => { const p0: V3 = [x + tx * a + nx * dep, y + c, z + tz * a + nz * dep], p1: V3 = [x + tx * b, y + d, z + tz * b]; k.box(Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.min(p0[2], p1[2]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), Math.max(p0[2], p1[2]), wood, { occlude: false }); };
  const W = w / 2, Hh = h / 2, t = 0.035; q(-W, W, Hh - t, Hh, 0.026); q(-W, W, -Hh, -Hh + t, 0.026); q(-W, -W + t, -Hh, Hh, 0.026); q(W - t, W, -Hh, Hh, 0.026); q(-W + t, W - t, Hh - t - 0.008, Hh - t, 0.018); q(-W + t, W - t, -Hh + t, -Hh + t + 0.008, 0.018); q(-W + t, -W + t + 0.008, -Hh + t, Hh - t, 0.018); q(W - t - 0.008, W - t, -Hh + t, Hh - t, 0.018);
  k.artSlot('photo', x + nx * 0.008, y, z + nz * 0.008, w - 2 * t - 0.016, h - 2 * t - 0.016, nx, nz);
}

/** Box in a piece's frame with eased edges (r) */
const bev = (k: Kit, f: Fr, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat, r = 0.006, o: { collide?: boolean | 'cover' } = {}) => { const [wx, wz] = at(f, (x0 + x1) / 2, (z0 + z1) / 2); k.bbox(wx, (y0 + y1) / 2, wz, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, f.yaw, m, r, { occlude: !!o.collide, ...o }); };
const pt = (f: Fr, x: number, y: number, z: number): V3 => { const [wx, wz] = at(f, x, z); return [wx, y, wz]; };
/** cheap roll that leaves the kit's streams alone */
const roll = (a: number, b: number) => { const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return s - Math.floor(s); };

/** The desk's key rack: a varnished board of hooks in rows by floor, brass tags with fiber fobs; the keys that are out leave a bare hook. Front = -z */
export function keyRack(k: Kit, f: Fr, y: number, cols = 10, rows = 6) {
  const W = cols * 0.075 + 0.05, H = rows * 0.105 + 0.05, wood = tint(M.wood, '#5a3a20'), br = tint(M.chrome, '#a88848'); bev(k, f, -W / 2, y, -0.02, W / 2, y + H, 0, wood);
  for (const [a, b, c, d] of [[-W / 2 - 0.02, y - 0.02, W / 2 + 0.02, y], [-W / 2 - 0.02, y + H, W / 2 + 0.02, y + H + 0.025], [-W / 2 - 0.02, y, -W / 2, y + H], [W / 2, y, W / 2 + 0.02, y + H]]) bev(k, f, a, b, -0.032, c, d, 0, tint(M.woodDark, '#3a2414'), 0.005);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = -W / 2 + 0.0625 + c * 0.075, yy = y + H - 0.045 - r * 0.105, out = roll(c, r) < 0.34; k.tube(pt(f, x, yy, -0.02), pt(f, x, yy + 0.004, -0.038), 0.0022, br, 4);
    if (out) continue; const s = (roll(r, c) - 0.5) * 0.012; bev(k, f, x - 0.013 + s, yy - 0.062, -0.034, x + 0.013 + s, yy - 0.024, -0.031, tint(M.fabricBrown, roll(c + 3, r) < 0.5 ? '#7a2a20' : '#4a3a2a'), 0.0015); k.tube(pt(f, x + s, yy - 0.002, -0.034), pt(f, x + s, yy - 0.026, -0.033), 0.0014, br, 4); k.tube(pt(f, x + 0.008, yy - 0.004, -0.036), pt(f, x + 0.012, yy - 0.05, -0.036), 0.0026, br, 4); }
}
/** A suitcase standing on its long edge: fiber or cowhide, corner caps, two latches, handle, straps on the older ones. Front = -z */
export function suitcase(k: Kit, f: Fr, w = 0.62, h = 0.42, d = 0.18, hide: Mat = tint(M.vinylBrown, '#6a4426', { p: 1 }), o: { y?: number; straps?: boolean } = {}) {
  const y = o.y ?? 0, br = tint(M.chrome, '#a08040'), dk = dark(hide, 0.6), cap = dark(hide, 0.72); bev(k, f, -w / 2, y + 0.004, -d / 2, w / 2, y + h, d / 2, hide, 0.022, { collide: 'cover' }); bev(k, f, -w / 2 - 0.002, y + 0.012, -0.004, w / 2 + 0.002, y + h + 0.002, 0.004, dk, 0.003);   // the seam where it opens
  for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) bev(k, f, sx * w / 2 - (sx > 0 ? 0.05 : -0.003) - (sx > 0 ? 0 : 0.006), y + (sy ? h - 0.05 : 0.001), sz * d / 2 - (sz > 0 ? 0.03 : -0.0) - (sz > 0 ? 0 : 0.004), sx * w / 2 + (sx > 0 ? 0.003 : 0.05), y + (sy ? h + 0.003 : 0.05), sz * d / 2 + (sz > 0 ? 0.004 : 0.03), cap, 0.01);
  for (const sx of [-1, 1]) { bev(k, f, sx * w * 0.27 - 0.02, y + h - 0.002, -0.022, sx * w * 0.27 + 0.02, y + h + 0.008, 0.022, br, 0.003); if (o.straps) for (const sz of [-1, 1]) bev(k, f, sx * w * 0.27 - 0.016, y + 0.01, sz * (d / 2 + 0.002) - 0.003, sx * w * 0.27 + 0.016, y + h - 0.01, sz * (d / 2 + 0.002) + 0.003, dk, 0.002); }
  let p = pt(f, -0.07, y + h, 0); for (let i = 1; i <= 8; i++) { const t = i / 8, q = pt(f, -0.07 + 0.14 * t, y + h + Math.sin(t * Math.PI) * 0.035, 0); k.tube(p, q, 0.0085, dk, 7); p = q; }
}
/** A wire newspaper rack: three tiers of folded papers leaning back, a tin header. Front = -z */
export function newsRack(k: Kit, f: Fr) {
  const wire = tint(M.steel, '#3c3e3a'), w = 0.46; for (const sx of [-1, 1]) { k.tube(pt(f, sx * w / 2, 0, -0.16), pt(f, sx * w / 2, 1.12, 0.12), 0.006, wire, 6); k.tube(pt(f, sx * w / 2, 0, 0.16), pt(f, sx * w / 2, 1.12, 0.12), 0.006, wire, 6); } for (const [y, z] of [[0.05, -0.15], [0.05, 0.158], [1.12, 0.12]]) k.tube(pt(f, -w / 2, y, z), pt(f, w / 2, y, z), 0.005, wire, 6);
  for (let t = 0; t < 3; t++) { const y = 0.22 + t * 0.29, z = -0.13 + y * 0.25; k.tube(pt(f, -w / 2, y, z - 0.05), pt(f, w / 2, y, z - 0.05), 0.005, wire, 6); k.tube(pt(f, -w / 2, y + 0.07, z - 0.07), pt(f, w / 2, y + 0.07, z - 0.07), 0.004, wire, 6); k.tube(pt(f, -w / 2, y, z + 0.01), pt(f, w / 2, y, z + 0.01), 0.005, wire, 6);
    const n = 3 + Math.floor(roll(t, 2) * 4); for (let q = 0; q < n; q++) { const s = (roll(q, t) - 0.5) * 0.03, a = pt(f, -0.19 + s, y + 0.004, z - 0.045 + q * 0.009), b = pt(f, 0.19 + s, y + 0.004, z - 0.045 + q * 0.009), c = pt(f, -0.19 + s, y + 0.27, z + 0.03 + q * 0.009), e = pt(f, 0, 0, -1), g = pt(f, 0, 0, 0); k.quad(a, [b[0] - a[0], 0, b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]], [e[0] - g[0], 0.27, e[2] - g[2]].map((v) => v / Math.hypot(1, 0.27)) as V3, tint(M.newsprint, ['#cdc6b2', '#d6cfbb', '#c4bca6'][q % 3]), { tess: 99 }); } }
  bev(k, f, -w / 2, 1.1, 0.1, w / 2, 1.24, 0.108, tint(M.paintRed, '#8a2a1e'), 0.003); k.collider({ c: [f.x, 0.6, f.z], h: [0.23, 0.6, 0.17], yaw: f.yaw });
}
/** A standing ashtray: weighted foot, turned stem, glass-lined bowl with butts */
export function ashStand(k: Kit, x: number, z: number, metal: Mat = tint(M.chrome, '#8a7a5c')) {
  const S = 20, ring = (r: number, y: number): V3[] => Array.from({ length: S }, (_, j) => { const a = (j / S) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; });
  k.loft([[0.13, 0], [0.132, 0.012], [0.11, 0.026], [0.04, 0.04], [0.014, 0.06], [0.012, 0.28], [0.022, 0.3], [0.012, 0.32], [0.012, 0.55], [0.03, 0.57], [0.085, 0.592], [0.1, 0.62], [0.103, 0.626], [0.096, 0.628], [0.07, 0.604], [0.004, 0.6]].map(([r, y]) => ring(r, y)), metal, { metres: true, flip: true });
  for (let q = 0; q < 5; q++) { const a = q * 1.9, r = 0.03 + roll(q, 1) * 0.03; k.tube([x + Math.cos(a) * r, 0.607, z + Math.sin(a) * r], [x + Math.cos(a + 0.8) * (r + 0.02), 0.613, z + Math.sin(a + 0.8) * (r + 0.02)], 0.0038, tint(M.paper, q % 2 ? '#c8a060' : '#ddd6c6'), 6); }
}
