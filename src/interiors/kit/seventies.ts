/**
 * Furniture and fittings of 1974 shared by the story rooms: soft shapes with seams and rounded edges on the room's one material, so a
 * piece costs triangles but no draw. Used on Medium and up; Low keeps the plain pieces of props.ts. Nothing here rolls the kit's
 * random streams, and sizes, seat heights and colliders are those of the pieces they stand in for.
 */
import PAPERS from '../../../content/room_papers.json';
import type { Kit } from './Kit';
import type { VariantWhen } from '../spec';
import { M, Pat, tint, type Mat } from './materials';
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

/** A parchment shade standing on yS, its bulb inside: open above and below, so it throws a pool up and a pool down */
export function lampShade(k: Kit, x: number, yS: number, z: number, R: number, H: number, lit: number, power: number, flicker?: number) {
  const brass = tint(M.chrome, '#9a7c48'), ring = (r: number, yy: number, S = 18): V3[] => Array.from({ length: S }, (_, j) => { const a = (j / S) * Math.PI * 2; return [x + Math.cos(a) * r, yy, z + Math.sin(a) * r]; });
  const r1 = R * 0.62, S = 28, pap = tint(M.bulb, lit > 0.4 ? '#f2d3a2' : '#b9a482', { p: 5, e: 0.95 * lit }), wall = (d: number, flip: boolean) => { const rs = [0, 0.25, 0.5, 0.75, 1].map((t) => ring(R + (r1 - R) * t - d, yS + H * t, S)); k.loft(rs, pap, { metres: true, flip }); };
  wall(0, true); wall(0.003, false);
  for (const [r, yy] of [[R, yS], [r1, yS + H]]) { const g = ring(r + 0.0015, yy - 0.006, S), g2 = ring(r + 0.0015, yy + 0.008, S); k.loft([g, g2], tint(M.fabricBrown, '#7a5c38'), { metres: true, flip: true }); }   // binding
  k.tube([x - r1, yS + H - 0.03, z], [x + r1, yS + H - 0.03, z], 0.002, brass, 4); k.tube([x, yS + H - 0.03, z - r1], [x, yS + H - 0.03, z + r1], 0.002, brass, 4); k.cyl(x, yS + H - 0.03, z, 0.008, 0.03, brass, 8);
  if (lit > 0) k.cyl(x, yS + H * 0.3, z, 0.028, 0.06, tint(M.bulb, '#ffe2b4', { e: 3 * lit }), 10, { r1: 0.018 });
  k.light(x, yS + H * 0.55, z, [1.0, 0.72, 0.42], power, 'bulb', flicker); k.lights[k.lights.length - 1].shade = true;
}

/** A table lamp with a turned or glazed base and a paper shade: open above and below, glowing from its bulb. lit = 0..1 */
export function shadeLamp(k: Kit, x: number, y: number, z: number, glaze: Mat, lit: number, power: number, o: { r?: number; h?: number; base?: number; flicker?: number } = {}) {
  const R = o.r ?? 0.2, H = o.h ?? 0.25, B = o.base ?? 0.4, brass = tint(M.chrome, '#9a7c48'), ring = (r: number, yy: number, S = 18): V3[] => Array.from({ length: S }, (_, j) => { const a = (j / S) * Math.PI * 2; return [x + Math.cos(a) * r, yy, z + Math.sin(a) * r]; });
  k.cyl(x, y, z, 0.075, 0.018, tint(M.woodDark, '#3a2416'), 18);
  k.loft([[0.05, 0.018], [0.07, 0.06], [0.082, 0.12], [0.078, 0.17], [0.05, 0.225], [0.026, 0.26], [0.03, 0.275], [0.02, 0.29]].map(([r, h]) => ring(r, y + h * (B / 0.36))), glaze, { metres: true, flip: true });
  k.cyl(x, y + B * 0.8, z, 0.009, B * 0.2 + H * 0.45, brass, 8);
  lampShade(k, x, y + B, z, R, H, lit, power, o.flicker);
}

/** A banker's lamp: weighted brass foot, a stem with a pull chain, a trough of green cased glass, white inside. Glass runs along z */
export function bankersLamp(k: Kit, x: number, y: number, z: number, toward: 1 | -1, lit = 1) {
  const br = tint(M.chrome, '#a88450'), L = 0.155, N = 22, CASED: Mat = { ...tint(M.glass, '#3f9a5c'), pat: Pat.Bottle, p: 0, wear: 0 },   // green glass over white: dark and glossy from outside
    ring = (r: number, yy: number): V3[] => Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * Math.PI * 2; return [x + Math.cos(a) * r, yy, z + Math.sin(a) * r * 1.3]; });
  k.loft([ring(0.072, y), ring(0.074, y + 0.012), ring(0.05, y + 0.024), ring(0.018, y + 0.034), ring(0.008, y + 0.06)], br, { metres: true, flip: true }); k.tube([x, y + 0.05, z], [x, y + 0.3, z], 0.007, br, 8); k.tube([x, y + 0.29, z - 0.07], [x, y + 0.29, z + 0.07], 0.006, br, 6);
  const cx = x + toward * 0.035, cy = y + 0.235, prof = (R0: number) => Array.from({ length: N + 1 }, (_, i): [number, number] => { const a = Math.PI * (0.02 + 0.8 * (i / N)); return [cx + toward * Math.cos(a) * R0, cy + Math.sin(a) * R0 * 0.95]; });
  for (const [R0, m, out] of [[0.078, CASED, 1], [0.0745, tint(M.bulb, '#fff0d0', { e: 1.5 * lit }), -1]] as [number, Mat, number][]) { const p = prof(R0); k.surface(N, 8, (i, j) => { const t = (j / 8) * 2 - 1, e = 1 - 0.1 * Math.pow(Math.abs(t), 6); return [cx + (p[i][0] - cx) * e, cy + (p[i][1] - cy) * e, z + t * L]; }, [cx, out > 0 ? y + 2 : cy - 0.01, z], m); }
  for (const s of [-1, 1]) { const p = prof(0.0702); for (let i = 0; i < N; i++) k.surface(1, 1, (a, b) => (b ? [cx, cy + 0.004, z + s * L] : [p[i + a][0], p[i + a][1], z + s * L]), [cx, cy, z + s * 2], CASED); }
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
export function paper(k: Kit, id: string, x: number, y: number, z: number, nx: number, nz: number, o: { flat?: number; w?: number; /** up only while this holds */ when?: VariantWhen } = {}) {
  const p = PAPERS.papers.find((q) => q.id === `paper.${id}`); if (!p) return; const s = o.w ? o.w / p.sizeM[0] : 1;
  const style = /pen|ballpoint|marker|Odessa|Hollis,|Carmen|Gus|Teddy|Manny/i.test(p.hand ?? '') && !/^typed/.test(p.hand ?? '') ? 'hand' : /yellow/.test(p.hand ?? '') ? 'yellow' : 'typed';
  k.artSlot('notice', x, y, z, p.sizeM[0] * s, p.sizeM[1] * s, nx, nz, undefined, undefined, `int.paper_${style}`, o.flat === undefined ? undefined : { yaw: o.flat }); k.art[k.art.length - 1].text = p.text.join('|'); if (o.when) k.art[k.art.length - 1].when = o.when;
}
/** A cork notice board in an oak frame, for real sheets to be pinned on (center x, y, z at the wall; n = out of the wall) */
export function corkBoard(k: Kit, x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, cork = '#a67c4e') {
  const tx = Math.abs(nz), tz = Math.abs(nx), OAK = tint(M.wood, '#6e4a28'), CORK = { ...tint(M.fabricCamel, cork), wear: 0.15 };
  const q = (a: number, b: number, c: number, d: number, dep: number, m: Mat) => { const e = [x + tx * a, x + tx * b + nx * dep, z + tz * a, z + tz * b + nz * dep]; k.box(Math.min(e[0], e[1]), y + c, Math.min(e[2], e[3]), Math.max(e[0], e[1]), y + d, Math.max(e[2], e[3]), m, { occlude: false }); };
  const W = w / 2, V = h / 2, t = 0.028; q(-W + t, W - t, -V + t, V - t, 0.012, CORK); q(-W, W, V - t, V, 0.022, OAK); q(-W, W, -V, -V + t, 0.022, OAK); q(-W, -W + t, -V + t, V - t, 0.022, OAK); q(W - t, W, -V + t, V - t, 0.022, OAK);
}
/** A framed print under glass: molded frame, a mat, the photograph (invented subjects: runtime/photoCards.ts) */
export function framed(k: Kit, x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, wood: Mat = tint(M.wood, '#5a3c20'), art?: string) {
  const tx = -nz, tz = nx, q = (a: number, b: number, c: number, d: number, dep: number) => { const p0: V3 = [x + tx * a + nx * dep, y + c, z + tz * a + nz * dep], p1: V3 = [x + tx * b, y + d, z + tz * b]; k.box(Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.min(p0[2], p1[2]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), Math.max(p0[2], p1[2]), wood, { occlude: false }); };
  const W = w / 2, Hh = h / 2, t = 0.035; q(-W, W, Hh - t, Hh, 0.026); q(-W, W, -Hh, -Hh + t, 0.026); q(-W, -W + t, -Hh, Hh, 0.026); q(W - t, W, -Hh, Hh, 0.026); q(-W + t, W - t, Hh - t - 0.008, Hh - t, 0.018); q(-W + t, W - t, -Hh + t, -Hh + t + 0.008, 0.018); q(-W + t, -W + t + 0.008, -Hh + t, Hh - t, 0.018); q(W - t - 0.008, W - t, -Hh + t, Hh - t, 0.018);
  k.artSlot('photo', x + nx * 0.008, y, z + nz * 0.008, w - 2 * t - 0.016, h - 2 * t - 0.016, nx, nz, undefined, undefined, art);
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

type Bb = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat, r?: number, o?: object) => void;
const boxes = (k: Kit, f: Fr): Bb => (x0, y0, z0, x1, y1, z1, m, r = 0.006, o = {}) => { const [wx, wz] = at(f, (x0 + x1) / 2, (z0 + z1) / 2); k.bbox(wx, (y0 + y1) / 2, wz, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, f.yaw, m, r, { occlude: false, ...o }); };

/** A plain wooden chair of a bar, kitchen or office: splayed legs with rungs, a shaped seat (or a tacked pad), raked posts, a bent top rail
 *  and three slats. Seat 0.49, back 0.92; `broken` = the back gone but for one post */
export function woodChair(k: Kit, f: Fr, mat: Mat, seat: Mat | null, broken = false) {
  const p = (x: number, y: number, z: number): V3 => { const [wx, wz] = at(f, x, z); return [wx, y, wz]; }, bb = boxes(k, f), low = dark(mat, 0.82);
  for (const sx of [-1, 1]) { k.tube(p(sx * 0.215, 0, -0.205), p(sx * 0.18, 0.455, -0.175), 0.0165, mat, 7); k.tube(p(sx * 0.21, 0, 0.225), p(sx * 0.178, 0.455, 0.185), 0.0165, mat, 7);
    k.tube(p(sx * 0.202, 0.17, -0.193), p(sx * 0.2, 0.17, 0.21), 0.009, low, 5); k.tube(p(sx * 0.194, 0.29, -0.186), p(sx * 0.192, 0.29, 0.2), 0.009, low, 5); }
  k.tube(p(-0.2, 0.23, -0.19), p(0.2, 0.23, -0.19), 0.01, low, 5); k.tube(p(-0.196, 0.23, 0.205), p(0.196, 0.23, 0.205), 0.009, low, 5);
  bb(-0.2, 0.415, -0.19, 0.2, 0.452, 0.195, low, 0.004); bb(-0.226, 0.45, -0.226, 0.226, seat ? 0.468 : 0.49, 0.222, mat, 0.012, { breakable: 'chair' });
  if (seat) { cushion(k, f, -0.208, 0.466, -0.208, 0.208, 0.496, 0.19, seat, 'y', 0.006); nails(k, f, -0.19, 0.19, 0.474, -0.209, 0.05); }
  const post = (sx: number, top: number) => { const t = (top - 0.45) / 0.45; k.tube(p(sx * 0.178, 0.45, 0.188), p(sx * (0.178 + 0.012 * t), top, 0.188 + 0.05 * t), 0.0145, mat, 7); };
  if (broken) { post(-1, 0.74); return; } post(-1, 0.9); post(1, 0.9);
  const rail = (y0: number, y1: number, z: number, m: Mat) => { let a = 0; const n = 5, X = (i: number) => -0.196 + (0.392 * i) / n, Z = (i: number) => z + 0.028 * (1 - Math.pow((2 * i) / n - 1, 2)); for (; a < n; a++) { const q0 = p(X(a), y0, Z(a)), q1 = p(X(a + 1), y0, Z(a + 1)), dx = q1[0] - q0[0], dz = q1[2] - q0[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, th = 0.016, h = y1 - y0;
      // both faces, the top and the underside; the ends are inside the posts
      k.quad([q0[0], y0, q0[2]], [dx, 0, dz], [0, h, 0], [nx, 0, nz], m, { tess: 99 }); k.quad([q0[0] - nx * th, y0, q0[2] - nz * th], [dx, 0, dz], [0, h, 0], [-nx, 0, -nz], m, { tess: 99 }); for (const [y, u] of [[y1, 1], [y0, -1]]) k.quad([q0[0], y, q0[2]], [dx, 0, dz], [-nx * th, 0, -nz * th], [0, u, 0], m, { tess: 99 }); } };
  rail(0.835, 0.92, 0.232, mat); rail(0.57, 0.605, 0.205, low);
  for (const x of [-0.1, 0, 0.1]) k.tube(p(x, 0.6, 0.226), p(x, 0.84, 0.25), 0.008, mat, 5);
}

/** A mechanical cash register: an enameled case on its drawer, a raked bank of round keys, the crank, amount flags behind glass */
export function cashRegister(k: Kit, f: Fr, y: number) {
  const p = (x: number, h: number, z: number): V3 => { const [wx, wz] = at(f, x, z); return [wx, y + h, wz]; }, bb: Bb = (x0, y0, z0, x1, y1, z1, m, r, o) => boxes(k, f)(x0, y + y0, z0, x1, y + y1, z1, m, r, o);
  const CASE = tint(M.paintGrey, '#8d8871', { wear: 0.6 }), TRIM = tint(M.chrome, '#a39c86'), INK = tint(M.black, '#1a1816'), IVORY = tint(M.enamelWhite, '#d8d0b8'), RED = tint(M.enamelWhite, '#8a3226');
  bb(-0.21, 0, -0.21, 0.21, 0.095, 0.2, CASE, 0.008, { occlude: true }); bb(-0.195, 0.012, -0.217, 0.195, 0.083, -0.205, TRIM, 0.004); bb(-0.03, 0.036, -0.228, 0.03, 0.052, -0.214, INK, 0.004); k.tube(p(0.14, 0.048, -0.216), p(0.14, 0.048, -0.221), 0.009, INK, 8);   // drawer, pull, lock
  bb(-0.2, 0.095, -0.03, 0.2, 0.33, 0.19, CASE, 0.02, { occlude: true }); bb(-0.2, 0.095, -0.17, -0.183, 0.17, 0.0, CASE, 0.006); bb(0.183, 0.095, -0.17, 0.2, 0.17, 0.0, CASE, 0.006);
  // the raked key bed: seven columns of five
  k.quad(p(-0.183, 0.1, -0.175), [p(0.183, 0, 0)[0] - p(-0.183, 0, 0)[0], 0, p(0.183, 0, 0)[2] - p(-0.183, 0, 0)[2]], [p(0, 0, -0.03)[0] - p(0, 0, -0.175)[0], 0.09, p(0, 0, -0.03)[2] - p(0, 0, -0.175)[2]], (() => { const [zx, zz] = at({ x: 0, z: 0, yaw: f.yaw }, 0, -1); return [zx * 0.53, 0.85, zz * 0.53] as V3; })(), INK, { tess: 99 });
  for (let c = 0; c < 7; c++) for (let r = 0; r < 5; r++) { const x = -0.156 + c * 0.047 + (c > 4 ? 0.018 : 0), z = -0.158 + r * 0.027, h = 0.112 + r * 0.0168; k.tube(p(x, h - 0.01, z), p(x, h + 0.016, z - 0.007), 0.0088, c > 4 ? RED : r % 2 ? IVORY : INK, 6); }
  k.tube(p(0.2, 0.2, 0.06), p(0.232, 0.2, 0.06), 0.012, TRIM, 8); k.tube(p(0.226, 0.2, 0.06), p(0.226, 0.27, -0.02), 0.007, TRIM, 6); k.tube(p(0.226, 0.27, -0.02), p(0.262, 0.27, -0.02), 0.011, INK, 8);   // crank
  bb(-0.17, 0.325, 0.03, 0.17, 0.435, 0.13, CASE, 0.016); bb(-0.15, 0.345, 0.022, 0.15, 0.418, 0.034, INK, 0.004); for (const [x, m] of [[-0.09, IVORY], [-0.03, IVORY], [0.035, IVORY], [0.1, RED]] as [number, Mat][]) bb(x - 0.024, 0.352, 0.018, x + 0.024, 0.405, 0.0225, m, 0.002);   // amount flags
  for (const [x, h] of [[-0.09, 1], [-0.03, 0], [0.035, 1]]) bb(x - (h ? 0.003 : 0.011), 0.362, 0.0165, x + (h ? 0.003 : 0.011), 0.395, 0.0182, INK, 0.0005);
  // the customer's side: the same amount behind glass, a brass plate, two bright moldings, a darker plinth
  bb(-0.15, 0.345, 0.126, 0.15, 0.418, 0.138, INK, 0.004); for (const [x, m, h] of [[0.09, IVORY, 1], [0.03, IVORY, 0], [-0.035, IVORY, 1], [-0.1, RED, 2]] as [number, Mat, number][]) { bb(x - 0.024, 0.352, 0.1375, x + 0.024, 0.405, 0.142, m, 0.002); if (h < 2) bb(x - (h ? 0.003 : 0.011), 0.362, 0.1418, x + (h ? 0.003 : 0.011), 0.395, 0.1435, INK, 0.0005); }
  for (const h of [0.3, 0.118]) bb(-0.185, h, 0.187, 0.185, h + 0.012, 0.196, TRIM, 0.003); bb(-0.1, 0.175, 0.187, 0.1, 0.25, 0.195, tint(M.chrome, '#8a7440'), 0.004); bb(-0.082, 0.19, 0.194, 0.082, 0.235, 0.197, INK, 0.002); bb(-0.205, 0.004, 0.196, 0.205, 0.03, 0.204, INK, 0.003);
  bb(-0.185, 0.3, -0.036, 0.185, 0.312, -0.028, TRIM, 0.003); bb(-0.07, 0.22, -0.034, 0.07, 0.26, -0.029, tint(M.chrome, '#8a7440'), 0.003);   // trim, maker's plate
}

/** The iron foot of a small bar table: a round post on four low arms with leveling pads, a spider under the top */
export function ironPedestal(k: Kit, f: Fr, h: number, mat: Mat) {
  const p = (x: number, y: number, z: number): V3 => { const [wx, wz] = at(f, x, z); return [wx, y, wz]; }; k.tube(p(0, 0.05, 0), p(0, h, 0), 0.032, mat, 12); k.tube(p(0, 0.045, 0), p(0, 0.13, 0), 0.05, mat, 12);
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { k.tube(p(dx * 0.02, 0.085, dz * 0.02), p(dx * 0.13, 0.06, dz * 0.13), 0.026, mat, 7); k.tube(p(dx * 0.125, 0.061, dz * 0.125), p(dx * 0.225, 0.026, dz * 0.225), 0.02, mat, 7); k.tube(p(dx * 0.218, 0, dz * 0.218), p(dx * 0.218, 0.03, dz * 0.218), 0.024, mat, 8); k.tube(p(0, h - 0.014, 0), p(dx * 0.17, h - 0.01, dz * 0.17), 0.012, mat, 5); }
}

/** A coin phonograph of the early 1960s: walnut sides, a lit amber grille behind chrome bars, the raked key bed, title strips under a glass lid */
export function phonograph(k: Kit, f: Fr) {
  const bb = boxes(k, f), p = (x: number, y: number, z: number): V3 => { const [wx, wz] = at(f, x, z); return [wx, y, wz]; }, dir = (x: number, y: number, z: number): V3 => { const [wx, wz] = at({ x: 0, z: 0, yaw: f.yaw }, x, z); return [wx, y, wz]; };
  const WOOD = tint(M.wood, '#4a2f1c'), CH = tint(M.chrome, '#b2aa98'), INK = tint(M.black, '#181512'), AMBER = tint(M.neonPink, '#ff9a48', { e: 0.85 }), WARM = tint(M.neonPink, '#ffd6a0', { e: 0.55 }), STRIP = tint(M.paper, '#e8dcbc'), CARD = tint(M.paper, '#b23a2a');
  bb(-0.4, 0.05, -0.27, 0.4, 0.98, 0.3, WOOD, 0.02, { collide: 'cover', occlude: true }); bb(-0.37, 0, -0.23, 0.37, 0.06, 0.27, INK, 0.004); for (const sx of [-1, 1]) { bb(sx * 0.405 - 0.018, 0.04, -0.29, sx * 0.405 + 0.018, 1.04, 0.3, WOOD, 0.014); k.tube(p(sx * 0.405, 0.06, -0.293), p(sx * 0.405, 1.0, -0.293), 0.009, CH, 7); }
  // speaker grille: a warm panel, chrome bars across it, a frame
  bb(-0.36, 0.14, -0.278, 0.36, 0.7, -0.268, AMBER, 0.004); for (let q = 0; q < 13; q++) { const x = -0.336 + q * 0.056; k.tube(p(x, 0.14, -0.284), p(x, 0.7, -0.284), 0.0052, CH, 6); } for (const y of [0.13, 0.42, 0.71]) bb(-0.375, y - 0.011, -0.296, 0.375, y + 0.011, -0.276, CH, 0.005);
  // key bed: two rows of buttons, the coin slot and its light
  bb(-0.375, 0.76, -0.3, 0.375, 0.93, -0.25, CH, 0.012); for (let r = 0; r < 2; r++) for (let q = 0; q < 14; q++) bb(-0.33 + q * 0.036, 0.8 + r * 0.055, -0.313, -0.304 + q * 0.036, 0.836 + r * 0.055, -0.298, r ? STRIP : tint(M.enamelWhite, '#c8bfa4'), 0.003); bb(0.22, 0.79, -0.311, 0.34, 0.9, -0.298, INK, 0.005); bb(0.274, 0.82, -0.315, 0.286, 0.875, -0.31, CH, 0.001); bb(0.232, 0.835, -0.314, 0.258, 0.86, -0.31, AMBER, 0.002);
  // the raked title board, lit from inside, eight columns of paper strips; the glass lid over the record rack
  { const n = dir(0, 0.62, -0.785); k.quad(p(-0.37, 0.985, -0.27), dir(0.74, 0, 0), dir(0, 0.34, 0.268), n, WARM, { tess: 99 }); const at2 = (x: number, t: number, o: number): V3 => p(x, 0.985 + 0.34 * t + 0.62 * o, -0.27 + 0.268 * t - 0.785 * o);
    for (let c = 0; c < 8; c++) for (let r = 0; r < 7; r++) { const x = -0.352 + c * 0.089, t = 0.06 + r * 0.128; k.quad(at2(x, t, 0.002), dir(0.08, 0, 0), dir(0, 0.034, 0.0268), n, STRIP, { tess: 99 }); k.quad(at2(x + 0.004, t + 0.043, 0.0028), dir(0.072, 0, 0), dir(0, 0.0045, 0.0035), n, CARD, { tess: 99 }); k.quad(at2(x + 0.012, t + 0.018, 0.0028), dir(0.05 - ((c * 5 + r * 3) % 4) * 0.006, 0, 0), dir(0, 0.0028, 0.0022), n, INK, { tess: 99 }); k.quad(at2(x + 0.012, t + 0.074, 0.0028), dir(0.046 - ((c + r * 7) % 5) * 0.005, 0, 0), dir(0, 0.0028, 0.0022), n, INK, { tess: 99 }); }
    k.quad(at2(-0.375, 0, 0.012), dir(0.75, 0, 0), dir(0, 0.34, 0.268), n, M.glass, { glass: true, tess: 99 }); for (const sx of [-1, 1]) k.tube(at2(sx * 0.378, -0.02, 0.01), at2(sx * 0.378, 1.03, 0.01), 0.011, CH, 7); k.tube(at2(-0.378, 1.02, 0.01), at2(0.378, 1.02, 0.01), 0.011, CH, 7); k.tube(at2(-0.378, -0.02, 0.012), at2(0.378, -0.02, 0.012), 0.012, CH, 7); }
  bb(-0.4, 0.97, 0.0, 0.4, 1.33, 0.3, WOOD, 0.012, { occlude: true }); bb(-0.405, 1.325, -0.01, 0.405, 1.36, 0.3, CH, 0.012);
}

/** A hand extinguisher on its wall bracket (floor y 0, wall behind at local +z = 0): domed red shell, valve and lever, hose and horn, rating label, inspection tag */
export function extinguisher(k: Kit, f: Fr) {
  const p = (x: number, y: number, z: number): V3 => { const [wx, wz] = at(f, x, z); return [wx, y, wz]; }, bb = boxes(k, f), RED = tint(M.paintRed, '#a31f18', { wear: 0.5 }), BLK = tint(M.black, '#1b1916'), CH = tint(M.chrome, '#b0a998'), [cx, cz] = at(f, 0, -0.105);
  const ring = (r: number, y: number): V3[] => Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * Math.PI * 2; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; });
  k.loft([[0.066, 0.85], [0.078, 0.858], [0.079, 0.87], [0.079, 1.27], [0.074, 1.3], [0.058, 1.327], [0.034, 1.343], [0.022, 1.347]].map(([r, y]) => ring(r, y)), RED, { metres: true, flip: true });
  k.cyl(cx, 1.34, cz, 0.021, 0.035, CH, 12); bb(-0.022, 1.37, -0.13, 0.022, 1.405, -0.08, CH, 0.006); bb(-0.012, 1.405, -0.2, 0.012, 1.417, -0.075, BLK, 0.004); bb(-0.011, 1.38, -0.19, 0.011, 1.389, -0.12, BLK, 0.003); k.tube(p(-0.02, 1.397, -0.1), p(0.03, 1.397, -0.1), 0.0025, CH, 5);
  const H: V3[] = [[0.02, 1.385, -0.105], [0.075, 1.375, -0.11], [0.105, 1.32, -0.115], [0.108, 1.2, -0.118], [0.104, 1.08, -0.12], [0.098, 1.02, -0.122]]; for (let i = 0; i + 1 < H.length; i++) k.tube(p(...H[i]), p(...H[i + 1]), 0.0085, BLK, 8); k.tube(p(0.098, 1.03, -0.122), p(0.092, 0.9, -0.126), 0.016, BLK, 10);
  bb(-0.095, 1.21, -0.115, 0.095, 1.235, -0.003, tint(M.steel, '#77756b'), 0.003); bb(-0.03, 1.02, -0.012, 0.03, 1.3, 0, tint(M.steel, '#77756b'), 0.003);
  // the label wraps the front third; the tag hangs on a wire from the valve
  { const n = 6, A = (i: number) => -0.62 + (1.24 * i) / n; for (const [y0, y1, m] of [[1.0, 1.17, tint(M.paper, '#d9cfae')], [1.135, 1.16, BLK], [1.01, 1.03, tint(M.paper, '#8c2a20')]] as [number, number, Mat][]) for (let i = 0; i < n; i++) { const r = m === BLK || y1 < 1.05 ? 0.0806 : 0.0799, a = p(Math.sin(A(i)) * r, y0, -0.105 - Math.cos(A(i)) * r), b = p(Math.sin(A(i + 1)) * r, y0, -0.105 - Math.cos(A(i + 1)) * r), mid = p(Math.sin((A(i) + A(i + 1)) / 2), 0, -Math.cos((A(i) + A(i + 1)) / 2)), o = p(0, 0, 0); k.quad(a, [b[0] - a[0], 0, b[2] - a[2]], [0, y1 - y0, 0], [mid[0] - o[0], 0, mid[2] - o[2]], m, { tess: 99 }); } }
  k.tube(p(-0.018, 1.38, -0.12), p(-0.05, 1.33, -0.175), 0.0012, CH, 4); bb(-0.075, 1.235, -0.181, -0.03, 1.33, -0.179, tint(M.paper, '#e0c98a'), 0.0005);
}

/** Two sliding hoistway doors of the 1920s in a molded metal frame: sunk panels, a bead round each, a worn sill, the call plate and the floor lamp over them */
export function hoistwayDoors(k: Kit, f: Fr, w: number, h: number, mat: Mat, indicator: boolean, frame: Mat) {
  const bb = boxes(k, f), p = (x: number, y: number, z: number): V3 => { const [wx, wz] = at(f, x, z); return [wx, y, wz]; }, deep = dark(mat, 0.6), bead = tint(mat, mat.c.map((q) => Math.min(1, q * 1.35)) as [number, number, number]), BR = tint(M.chrome, '#a8864a');
  bb(-w / 2 - 0.15, 0, -0.05, w / 2 + 0.15, h + 0.18, 0, frame, 0.008); for (const s of [-1, 1]) bb(s * (w / 2 + 0.035) - 0.03, 0, -0.078, s * (w / 2 + 0.035) + 0.03, h + 0.05, -0.045, mat, 0.012); bb(-w / 2 - 0.065, h, -0.078, w / 2 + 0.065, h + 0.06, -0.045, mat, 0.012);
  for (const s of [-1, 1]) { const x0 = s < 0 ? -w / 2 : 0.003, x1 = s < 0 ? -0.001 : w / 2, m = 0.085; bb(x0, 0.006, -0.06, x1, h, -0.05, mat, 0.003);
    for (const [a, b] of [[0.14, h * 0.4], [h * 0.4 + 0.1, h - 0.13]]) { bb(x0 + m, a, -0.0625, x1 - m, b, -0.0595, deep, 0.001); bb(x0 + m + 0.035, a + 0.035, -0.066, x1 - m - 0.035, b - 0.035, -0.061, mat, 0.004);
      for (const [xa, ya, xb, yb] of [[x0 + m, a, x1 - m, a], [x0 + m, b, x1 - m, b], [x0 + m, a, x0 + m, b], [x1 - m, a, x1 - m, b]]) k.tube(p(xa, ya, -0.0625), p(xb, yb, -0.0625), 0.006, bead, 6); }
    bb(x0 + 0.004, 0.012, -0.0625, x1 - 0.004, 0.1, -0.059, BR, 0.001); }
  k.tube(p(0.001, 0.01, -0.0605), p(0.001, h, -0.0605), 0.0035, tint(M.black, '#1a1712'), 4); bb(-w / 2 - 0.02, 0, -0.13, w / 2 + 0.02, 0.008, -0.05, tint(M.chrome, '#8a8272', { wear: 0.8 }), 0.002); for (const z of [-0.075, -0.095, -0.115]) bb(-w / 2, 0.0078, z - 0.003, w / 2, 0.0092, z + 0.003, deep, 0.0004);
  if (indicator) { bb(-0.35, h + 0.22, -0.045, 0.35, h + 0.4, 0.02, BR, 0.01); bb(-0.3, h + 0.25, -0.05, 0.3, h + 0.37, -0.043, tint(M.bulb, '#ffb060', { e: 0.8 }), 0.003); for (const x of [-0.1, 0.1]) bb(x - 0.005, h + 0.25, -0.054, x + 0.005, h + 0.37, -0.046, BR, 0.001); }
  bb(w / 2 + 0.235, 1.02, -0.035, w / 2 + 0.345, 1.28, 0.02, BR, 0.006); for (const y of [1.19, 1.11]) { k.tube(p(w / 2 + 0.29, y, -0.034), p(w / 2 + 0.29, y, -0.044), 0.017, tint(M.black, '#1d1a16'), 14); k.tube(p(w / 2 + 0.29, y, -0.044), p(w / 2 + 0.29, y, -0.047), 0.011, tint(M.enamelWhite, '#d6cdb2'), 12); }
}

/** A ticket clerk's high stool: four splayed steel legs, a foot ring, a round wood seat with a low bent back. The clerk who sits on it faces yaw
 *  (the slot's), the back stands behind. No dice, so a room keeps its own. Returns the seat's height for the slot. */
export function clerkStool(k: Kit, x: number, z: number, yaw: number, h = 0.74): number {
  const S = tint(M.steel, '#4a4c4a'), O = tint(M.wood, '#8a5e36'), n = k.low ? 4 : 6, bx = -Math.sin(yaw), bz = -Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.tube([x + (sx * a + bx * b) * 0.2, 0, z + (sz * a + bz * b) * 0.2], [x + (sx * a + bx * b) * 0.11, h - 0.03, z + (sz * a + bz * b) * 0.11], 0.011, S, n);
  const R = (y: number) => 0.2 - 0.09 * (y / (h - 0.03)), y = 0.26, q = R(y), c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [x + (sx * a + bx * b) * q, y, z + (sz * a + bz * b) * q] as [number, number, number]);
  for (let i = 0; i < 4; i++) k.tube(c[i], c[(i + 1) % 4], 0.008, S, n);
  k.cyl(x, h - 0.03, z, 0.18, 0.03, O, k.low ? 10 : 20);
  for (const a of [-1, 1]) k.tube([x + sx * a * 0.12 + bx * 0.14, h - 0.02, z + sz * a * 0.12 + bz * 0.14], [x + sx * a * 0.14 + bx * 0.21, h + 0.3, z + sz * a * 0.14 + bz * 0.21], 0.01, S, n);
  k.tube([x - sx * 0.17 + bx * 0.215, h + 0.27, z - sz * 0.17 + bz * 0.215], [x + sx * 0.17 + bx * 0.215, h + 0.27, z + sz * 0.17 + bz * 0.215], 0.035, O, k.low ? 5 : 10);
  return h;
}

/** A velvet stage curtain on the wall plane z, seen from -z: full folds of uneven width that open toward the hem, dark in their depths and lit on
 *  their ridges, under a valance of swags with a gold fringe. Heights are the room's own (no floor offset); no dice. */
export function stageCurtain(k: Kit, x0: number, x1: number, z: number, y0: number, y1: number, mat: Mat, gold: Mat) {
  const mb = k.cells[k.cur].opaque, L = x1 - x0, pitch = 0.34, folds = Math.max(3, Math.round(L / pitch)), per = k.low ? 4 : 10, rows = k.low ? [0, 1] : [0, 0.04, 0.3, 0.65, 1], N = folds * per;
  const sheet = (n: number, m: number, at: (i: number, j: number) => V3, shade: (i: number, j: number) => number, M: Mat) => {
    const v0 = mb.vcount; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const a = at(Math.max(0, i - 1), j), b = at(Math.min(n, i + 1), j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(m, j + 1)), u = b.map((v, q) => v - a[q]), w = d.map((v, q) => v - c[q]);
      const q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], s = q[2] > 0 ? -1 : 1, l = Math.hypot(q[0], q[1], q[2]) || 1, p = at(i, j); mb.v(p[0], p[1], p[2], q[0] / l * s, q[1] / l * s, q[2] / l * s, p[0], p[1], M, shade(i, j)); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = v0 + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; mb.tri(a, c, d); mb.tri(a, d, b); } };
  // a fold's middle wanders and its depth differs from its neighbor's; the cloth turns back sharply in the valleys
  const wave = (i: number, r: number) => { const f = i / per, n = Math.floor(f), deep = 0.7 + 0.3 * roll(n, 5), c = 0.5 - 0.5 * Math.cos((f + 0.16 * Math.sin(f * 2.3 + r)) * Math.PI * 2); return Math.pow(c, 0.75) * deep; };
  sheet(N, rows.length - 1, (i, j) => { const r = rows[j], d = wave(i, r * 0.5); return [x0 + L * i / N + (r < 0.5 ? 0.02 * Math.sin(i * 0.9) * (1 - r) : 0), y0 + (y1 - y0) * r + (j ? 0 : 0.012 * d), z - 0.03 - d * (0.15 - 0.05 * r)]; },
    (i, j) => { const d = wave(i, rows[j] * 0.5); return (0.16 + 0.84 * Math.pow(d, 1.3)) * (j === 0 ? 0.75 : 1); }, mat);
  // the swags: each hangs in an arc between two gathers, its folds following the arc
  const S = Math.max(2, Math.round(L / 1.5)), sw = L / S, H = Math.min(0.75, (y1 - y0) * 0.24), nx = k.low ? 6 : 14, ny = k.low ? 3 : 12;
  for (let s = 0; s < S; s++) { const a = x0 + s * sw, drop = (t: number) => H * (0.42 + 0.58 * Math.sin(Math.PI * t)), rip = (v: number) => 0.5 + 0.5 * Math.cos(v * Math.PI * 2 * 5);
    const P = (i: number, j: number): V3 => { const t = i / nx, v = j / ny, m = Math.sin(Math.PI * t); return [a + sw * t, y1 + 0.02 - drop(t) * v, z - 0.2 - 0.05 * m * Math.sin(Math.PI * v) - 0.035 * rip(v) * (0.3 + 0.7 * m)]; };
    sheet(nx, ny, P, (i, j) => (0.35 + 0.65 * rip(j / ny)) * (0.7 + 0.3 * Math.sin(Math.PI * i / nx)), mat);
    for (let i = 0; i < nx; i++) { const p = P(i, ny), q = P(i + 1, ny); k.tube([p[0], p[1] - 0.012, p[2]], [q[0], q[1] - 0.012, q[2]], 0.02, gold, k.low ? 4 : 6); } // the bullion fringe's cord
    const n = k.low ? 0 : 26; for (let i = 0; i < n; i++) { const p = P(i / n * nx, ny); k.box(p[0], p[1] - 0.09, p[2] - 0.004, p[0] + sw / n * 0.72, p[1] - 0.015, p[2] + 0.004, gold, { occlude: false }); } }
  for (let s = 0; s <= S; s++) { const x = Math.min(x1 - 0.06, Math.max(x0 + 0.06, x0 + s * sw)); for (const [r, h] of [[0.055, 0.62], [0.035, 0.7]]) k.cyl(x, y1 - H * h, z - 0.24, r, H * h + 0.02, mat, k.low ? 6 : 10); } // the gathers between them
}
/** Footlights along a stage's front edge: bulbs behind a tin hood, open to the stage (+z). y: the stage floor */
export function footlights(k: Kit, x0: number, x1: number, z: number, y: number) {
  const tin = tint(M.steel, '#3c3a34'), n = Math.max(3, Math.round((x1 - x0) / 0.42));
  k.box(x0, y, z - 0.02, x1, y + 0.13, z, tin, { occlude: false }); k.box(x0, y + 0.12, z, x1, y + 0.135, z + 0.06, tin, { occlude: false }); k.box(x0, y, z, x1, y + 0.012, z + 0.16, tint(M.steel, '#8a8474'), { occlude: false });
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; k.cyl(x, y + 0.012, z + 0.07, 0.014, 0.03, tint(M.chrome, '#a08850'), 8); k.cyl(x, y + 0.04, z + 0.07, 0.026, 0.055, tint(M.bulb, '#ffdca0', { e: 0.9 }), k.low ? 6 : 10); }
}
