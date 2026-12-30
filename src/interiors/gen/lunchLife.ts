/**
 * What years of customers leave in a lunch counter or a bar (look critic: "big, clean, empty boxes"): paper on the walls, coats on hooks, wall boxes
 * at the booths, half-eaten lunches, smoke in the paint, taped seats; behind a bar the signs, lamps and strings of bulbs that light it. Placed by
 * position alone. Medium and up. Things on the floor stand against walls and are solid; aisles, doors, slots and marks stay as they are.
 */
import { type Kit, type V3 } from '../kit/Kit';
import { M, Pat, type Mat, tint } from '../kit/materials';
import { toWorld, type Frame } from '../kit/props';
import { bb } from '../kit/propsGap';
import { lampShade } from '../kit/seventies';
import { smokeStain } from '../kit/wear';
import * as D from '../kit/dress';
import * as LC from '../kit/lunchCounter';
import { foodHere } from '../foodSpots';
import type { ShopShell } from './common';

const E = Math.PI / 2;
const hashAt = (s: ShopShell) => (a: number, b = 0) => { const v = Math.sin(a * 91.7 + b * 47.3 + s.x1 * 13.1 + s.z1 * 7.3) * 43758.5453; return v - Math.floor(v); };
/** a handwritten or typed sheet taped to a wall that faces (nx, 0) or (0, nz) */
export function sheet(k: Kit, x: number, y: number, z: number, nx: number, nz: number, text: string, w = 0.22, h = 0.28, art = 'int.paper_hand') { k.artSlot('notice', x + nx * 0.006, y, z + nz * 0.006, w, h, nx, nz, undefined, undefined, art); k.art[k.art.length - 1].text = text; }
const SPECIALS = ['TODAY|LAMB STEW|WITH ROLL|1.85', 'SOUP|SPLIT PEA|CUP .35|BOWL .55', 'LIVER &|ONIONS|1.75', 'FRESH|LEMON PIE|.50', 'NO CHECKS|DONT ASK', 'MEAT LOAF|2 VEG|1.65', 'HOT CIDER|.30', 'TRY OUR|RICE PUDDING|.40', 'SMALL TABLES|1 HOUR AT|LUNCH PLEASE', 'BREAKFAST|TILL 11|NO EXCEPTIONS'];
const LOST = ['LOST CAT|GRAY, ONE EAR|ASK AT COUNTER', 'ROOM FOR RENT|W 28 ST|28.00 WK', 'PIANO|UPRIGHT 60.00|YOU HAUL', 'DAY WORK|MOVERS WANTED|SEE EDDIE', 'BLOCK MEETING|THURSDAY 8 PM|CHURCH HALL', 'FOUND KEYS|DESCRIBE THEM'];
/** a coat on a hook against a wall: hx, hz the hook, facing (nx, nz) */
function coat(k: Kit, x: number, y: number, z: number, nx: number, nz: number, col: string, len = 0.95) {
  const tx = -nz, tz = nx, up = nx * tz - nz * tx > 0, h = (a: number) => { const v = Math.sin(a * 91.7 + x * 7.3 + z * 13.1) * 43758.5453; return v - Math.floor(v); }, m: Mat = { ...tint(M.fabricBrown, col), pat: Pat.Fabric }, DK = tint(M.fabricBrown, '#191512'), lean = (h(1) - 0.5) * 0.05;
  /** across the wall, down from the hook, out from the wall */
  const P = (a: number, d: number, o: number): V3 => [x + tx * (a + lean * d) + nx * o, y - d, z + tz * (a + lean * d) + nz * o], S = 26;
  // hung by its loop: the shoulders fall in on both sides of the hook, the cloth hangs in deep folds from there and spreads at the hem
  const body = ([[0, 0.02, 0.014, 0], [0.035, 0.06, 0.028, 0.05], [0.09, 0.115, 0.046, 0.08], [0.17, 0.158, 0.062, 0.12], [0.3, 0.166, 0.07, 0.17], [len * 0.5, 0.166, 0.074, 0.22], [len * 0.78, 0.182, 0.08, 0.27], [len, 0.205, 0.085, 0.3], [len + 0.002, 0.196, 0.077, 0.3], [len * 0.93, 0.188, 0.07, 0.28]] as [number, number, number, number][]).map(([d, w, t, f]) => Array.from({ length: S }, (_, i): V3 => { const a = (i / S) * Math.PI * 2, s = Math.sin(a), r = 1 + f * (0.55 * Math.sin(a * 7 + h(2) * 6 + d * 1.1) + 0.45 * Math.sin(a * 4 + h(3) * 6)) * (s > -0.2 ? 1 : 0.25); return P(Math.cos(a) * w * (0.86 + 0.14 * r), d + (i % 2) * 0.004 * (d > 0.8 ? 1 : 0), 0.012 + t + s * t * r); }));
  k.loft(body, m, { flip: up });
  // the sleeves, each its own bend, a cuff at the end
  for (const q of [-1, 1]) { const L = 0.56 + h(4 + q) * 0.03, out = 0.05 + h(6 + q) * 0.03, R = ([[0.1, 0.105, 0.05], [0.17, 0.15, 0.054], [0.3, 0.172, 0.05], [0.42, 0.176, 0.047], [L, 0.165, 0.045], [L + 0.05, 0.16, 0.043], [L + 0.052, 0.16, 0.034], [L + 0.02, 0.16, 0.03]] as [number, number, number][]).map(([d, a, r], i) => Array.from({ length: 12 }, (_, j): V3 => { const g = (j / 12) * Math.PI * 2, w = 1 + 0.1 * Math.sin(g * 3 + i * 1.3 + q); return P(q * a + Math.cos(g) * r * 0.86 * w, d + Math.cos(g) * q * 0.012, 0.075 + out * Math.min(1, d * 2.4) + Math.sin(g) * r * 0.8 * w); })); k.loft(R, m, { flip: up }); }
  // the front edges, turned-back lapels and buttons; the lining at the neck
  const F = (a: number, d: number) => P(a, d, 0.03 + (d < 0.17 ? 0.028 + d * 0.42 : 0.1) * 1.06 + (d < 0.1 ? 0.006 : 0.012));
  k.rod([F(0.006, 0.09), F(0.012, 0.2), F(0.008, 0.36), F(0.016, len * 0.62), F(0.012, len * 0.82), F(0.022, len - 0.03)], 0.0042, DK, 5);
  for (const q of [-1, 1]) { const L = [F(q * 0.012, 0.055), F(q * 0.075, 0.085), F(q * 0.088, 0.15), F(q * 0.058, 0.165), F(q * 0.012, 0.31)], B = L.map((p) => [p[0] + nx * 0.007, p[1], p[2] + nz * 0.007] as V3); k.loft((q > 0) === up ? [L, B] : [L.slice().reverse(), B.slice().reverse()], tint(m, col), { capEnd: true, capStart: true }); }
  for (let q = 0; q < 3; q++) { const p = F(0.034, 0.36 + q * 0.13); k.tube([p[0] - nx * 0.004, p[1], p[2] - nz * 0.004], [p[0] + nx * 0.005, p[1], p[2] + nz * 0.005], 0.0095, DK, 8); }
}
/** hooks on a rail, coats and hats on some */
export function hooks(k: Kit, f: Frame, len: number, y: number, h: (a: number, b?: number) => number, id: number) {
  bb(k, f, 0, y, -0.02, len, y + 0.07, 0, tint(M.woodDark, '#4a3020'), 0.005); const nx = -Math.sin(f.yaw), nz = -Math.cos(f.yaw);
  for (let q = 0, x = 0.12; x < len - 0.05; x += 0.24, q++) { const [wx, wz] = toWorld(f, x, -0.02), v = h(id, q), BR = tint(M.chrome, '#a08850'); k.tube([wx, y + 0.03, wz], [wx + nx * 0.05, y + 0.045, wz + nz * 0.05], 0.005, BR, 6); if (v < 0.55) coat(k, wx, y + 0.03, wz, nx, nz, ['#5a4a34', '#23262e', '#6a3a26', '#3a4436', '#7a6a50'][Math.floor(v * 9) % 5], 0.8 + v * 0.4); else if (v < 0.72) { const c = tint(M.fabricBrown, v < 0.63 ? '#3a3028' : '#6a6256'); k.tube([wx + nx * 0.03, y + 0.03, wz + nz * 0.03], [wx + nx * 0.045, y + 0.032, wz + nz * 0.045], 0.15, c, 16); k.tube([wx + nx * 0.045, y + 0.032, wz + nz * 0.045], [wx + nx * 0.14, y + 0.04, wz + nz * 0.14], 0.085, c, 14); } }
}
/** fifteen years of cigarettes: brown from the ceiling down both long walls, and round the lamps over the counter */
function smoke(k: Kit, s: ShopShell, depth: number, times = 1) {
  for (let q = 0; q < times; q++) { smokeStain(k, s.x0, s.z0, s.x0, s.z1, 1, 0, s.H - depth, s.H); smokeStain(k, s.x1, s.z1, s.x1, s.z0, -1, 0, s.H - depth, s.H); smokeStain(k, s.x1, s.z1, s.x0, s.z1, 0, -1, s.H - depth, s.H); }
}
/** a plate somebody has finished with, a cup, a paper, an ashtray, in the frame of a booth's or table's top */
export function lunchLeft(k: Kit, f: Frame, y: number, v: number, unit: string) {
  const at = (x: number, z: number): Frame => { const [wx, wz] = toWorld(f, x, z); return { x: wx, z: wz, yaw: f.yaw }; }, [cx, cz] = toWorld(f, 0.05, 0); if (foodHere(unit, cx, cz, 0.3)) return;
  const C = M.porcelain, plate = (x: number, z: number, r: number) => { const p = at(x, z); LC.lathe(k, p, 0, 0, [[r * 0.6, y], [r * 0.7, y + 0.003], [r, y + 0.016], [r, y + 0.018]], C, 22, { cap: false }); LC.lathe(k, p, 0, 0, [[r, y + 0.018], [r * 0.68, y + 0.006], [0.001, y + 0.0055]], C, 22, { cap: false }); return p; };
  if (v < 0.4) { const p = plate(0.12, -0.12, 0.115); for (let q = 0; q < 7; q++) { const a = q * 2.4, r = 0.02 + q * 0.007; k.cyl(p.x + Math.cos(a) * r, y + 0.0065, p.z + Math.sin(a) * r, 0.004 + (q % 3) * 0.002, 0.003, tint(M.paper, q % 2 ? '#a0682e' : '#7a1c10'), 6); } LC.cup(k, at(0.28, 0.1), 0, y, 0, v * 15, { seg: 12 }); LC.lathe(k, at(0.28, 0.1), 0, 0, [[0.033, y + 0.03], [0.001, y + 0.0301]], tint(M.paper, '#2c170c'), 12); }
  if (v > 0.25 && v < 0.62) { const p = at(0.36, -0.14), a = f.yaw + v; k.obox(p.x, y + 0.006, p.z, 0.15, 0.005, 0.11, a, tint(M.newsprint, '#d8d2c0'), { occlude: false }); k.obox(p.x + 0.01, y + 0.013, p.z, 0.14, 0.003, 0.1, a + 0.12, tint(M.newsprint, '#cfc8b4'), { occlude: false }); }
  if (v > 0.5) { const p = at(-0.02, 0.12), G = tint(M.glass, '#7a5a2e'); LC.lathe(k, p, 0, 0, [[0.045, y], [0.052, y + 0.006], [0.054, y + 0.022]], G, 16, { cap: false }); LC.lathe(k, p, 0, 0, [[0.054, y + 0.022], [0.042, y + 0.008], [0.001, y + 0.0075]], tint(M.paper, '#6a665e'), 16, { cap: false }); for (let q = 0; q < 3; q++) { const a = v * 20 + q * 2; k.tube([p.x + Math.cos(a) * 0.015, y + 0.013, p.z + Math.sin(a) * 0.015], [p.x + Math.cos(a) * 0.05, y + 0.021, p.z + Math.sin(a) * 0.05], 0.0038, tint(M.paper, q ? '#d9cfba' : '#c08a4a'), 6); } }
}
/** a gumball machine on its iron foot, a waste can, a stack of soda crates: against walls only */
export function gumball(k: Kit, x: number, z: number) { const f = { x, z, yaw: 0 }, R = tint(M.paintRed, '#a01c14'); LC.lathe(k, f, 0, 0, [[0.16, 0], [0.16, 0.02], [0.05, 0.05], [0.025, 0.1], [0.025, 0.72], [0.06, 0.76]], tint(M.black, '#1e1a18'), 18); LC.lathe(k, f, 0, 0, [[0.09, 0.76], [0.12, 0.78], [0.12, 0.96], [0.1, 0.98]], R, 18); LC.lathe(k, f, 0, 0, [[0.09, 0.98], [0.135, 1.06], [0.145, 1.13], [0.12, 1.22], [0.08, 1.26]], tint(M.glass, '#dfe8e4'), 20, { glass: true, cap: false }); LC.lathe(k, f, 0, 0, [[0.09, 0.985], [0.128, 1.06], [0.13, 1.12], [0.001, 1.15]], { ...M.paintRed, c: [0.55, 0.2, 0.16], pat: Pat.Terrazzo, p: 0 } as Mat, 18); LC.lathe(k, f, 0, 0, [[0.088, 1.255], [0.09, 1.275], [0.05, 1.31], [0.012, 1.325], [0.012, 1.345]], R, 18); k.collider({ c: [x, 0.66, z], h: [0.14, 0.66, 0.14], yaw: 0 }); }

export interface LunchPlan { unit: string; side: 'x0' | 'x1'; booths: number[]; boothX: number; tables: [number, number][] }
export function dinerLife(k: Kit, s: ShopShell, p: LunchPlan) {
  const h = hashAt(s), wx = p.side === 'x1' ? s.x0 : s.x1, nx = p.side === 'x1' ? 1 : -1, yaw = nx > 0 ? -E : E, pv = k.cur; k.use(s.cell); const zb = s.z1;
  smoke(k, s, 1.0);
  // the booth wall: a coin box for the jukebox at every table, over it by turns pictures, a mirror, coats and paper
  p.booths.forEach((z, i) => { const c = z + 0.925, v = h(i, 1), f: Frame = { x: wx, z: c, yaw };
    bb(k, f, -0.15, 0.84, -0.11, 0.15, 1.1, 0, tint(M.chrome, '#b4b0a6'), 0.02); bb(k, f, -0.125, 0.95, -0.116, 0.125, 1.08, -0.109, tint(M.paper, '#e8d8a8', { e: 0.35 }), 0.002); for (let q = 0; q < 8; q++) { const [ax, az] = toWorld(f, -0.1 + q * 0.0285, -0.115); k.box(ax - 0.007, 0.88, az - 0.007, ax + 0.007, 0.897, az + 0.007, tint(M.enamelWhite, q % 4 ? '#e8e2d2' : '#a8201a'), { occlude: false }); }
    if (v < 0.3) { bb(k, f, -0.5, 1.4, -0.03, 0.5, 1.98, 0, tint(M.woodDark, '#4a3020'), 0.012); bb(k, f, -0.45, 1.45, -0.034, 0.45, 1.93, -0.028, { ...M.mirror, p: 4 }, 0.002); }
    else if (v < 0.62) { const w = 0.44 + h(i, 2) * 0.2, t = 0.36 + h(i, 3) * 0.12; bb(k, f, -w / 2, 1.42, -0.028, w / 2, 1.42 + t, 0, h(i, 4) < 0.5 ? tint(M.woodDark, '#3a2616') : M.black, 0.006); const [ax, az] = toWorld(f, 0, -0.031); k.artSlot('photo', ax, 1.42 + t / 2, az, w - 0.08, t - 0.08, nx, 0); if (h(i, 5) < 0.6) sheet(k, wx, 1.5, c + 0.52, nx, 0, LOST[Math.floor(h(i, 6) * LOST.length)], 0.18, 0.23); }
    else hooks(k, { x: wx, z: c + (nx > 0 ? -0.55 : 0.55), yaw }, 1.1, 1.62, h, i);
    lunchLeft(k, { x: p.boothX, z: c, yaw: 0 }, 0.75, h(i, 9), p.unit);
    if (h(i, 11) < 0.45) { const e = h(i, 12) < 0.5 ? 0.3 : 1.55, tx = p.boothX + (h(i, 13) - 0.5) * 0.5; k.obox(tx, 0.5035, z + e, 0.12, 0.0016, 0.024, h(i, 14) * 1.2, tint(M.vinylBrown, '#8f8f88'), { occlude: false }); k.obox(tx + 0.03, 0.505, z + e, 0.1, 0.0016, 0.024, h(i, 14) * 1.2 + 1.3, tint(M.vinylBrown, '#a2a29a'), { occlude: false }); }   // a split mended with silver tape
  });
  p.tables.forEach(([x, z], i) => lunchLeft(k, { x, z, yaw: h(i, 20) < 0.5 ? 0 : E }, 0.75, h(i, 21), p.unit));
  // by the door: gumballs, a mat worn gray; at the back crates of empties and a mop in its bucket
  if (Math.abs(s.doorX - wx) > 1.5) gumball(k, wx + nx * 0.25, s.z0 + 1.1);
  k.box(s.doorX - 0.6, 0.001, s.z0 + 0.15, s.doorX + 0.6, 0.012, s.z0 + 1.0, tint(M.black, '#2e2b27'), { occlude: false }); for (let q = 0; q < 7; q++) k.box(s.doorX - 0.55, 0.012, s.z0 + 0.22 + q * 0.11, s.doorX + 0.55, 0.016, s.z0 + 0.25 + q * 0.11, tint(M.black, '#3b3732'), { occlude: false });
  // the ceiling over the counter: old leaks, each with its brown rim
  for (let q = 0; q < 3; q++) { const x = s.x0 + 0.8 + h(q, 31) * (s.x1 - s.x0 - 1.6), z = s.z0 + 1 + h(q, 32) * (zb - s.z0 - 2), w = 0.5 + h(q, 33) * 0.7; k.quad([x - w / 2, s.H - 0.005, z - w / 2], [w, 0, 0], [0, 0, w], [0, -1, 0], { c: [0.8, 0.62, 0.4], pat: Pat.Wear, p: w / 2, wear: 0, e: w } as Mat, { glass: true, tess: 99, uv0: [0, -w / 2] }); }
  k.use(pv);
}
/** sheets for the tile wall behind the counter, where neither boards nor the hood hang */
export function specials(k: Kit, x: number, nx: number, spans: [number, number][], y: number, seed: number) {
  let n = seed; for (const [a, b] of spans) for (let z = a + 0.2; z < b - 0.12; z += 0.34 + ((n * 7) % 5) * 0.05) { const t = SPECIALS[n++ % SPECIALS.length]; sheet(k, x, y + ((n * 5) % 3 - 1) * 0.045, z, nx, 0, t, 0.25, 0.3, n % 4 === 1 ? 'int.paper_yellow_hand' : 'int.paper_hand'); }
}

/** a lit beer sign in a tin frame; wall (x, z) facing (nx, nz) */
export function beerSign(k: Kit, x: number, y: number, z: number, nx: number, nz: number, text: string, w = 0.8, t = 0.28, art = 'int.bar.litsign_amber', light = 1.0) {
  const side = Math.abs(nx) > 0.5, a = side ? [Math.min(x, x + nx * 0.06), y - t / 2, z - w / 2, Math.max(x, x + nx * 0.06), y + t / 2, z + w / 2] : [x - w / 2, y - t / 2, Math.min(z, z + nz * 0.06), x + w / 2, y + t / 2, Math.max(z, z + nz * 0.06)];
  k.box(a[0], a[1], a[2], a[3], a[4], a[5], tint(M.black, '#1c1714'), { occlude: false }); k.artSlot('sign', x + nx * 0.062, y, z + nz * 0.062, w - 0.05, t - 0.05, nx, nz, undefined, undefined, art); k.art[k.art.length - 1].text = text;
  k.light(x + nx * 0.35, y, z + nz * 0.35, /green/.test(art) ? [0.5, 1, 0.6] : /red/.test(art) ? [1, 0.35, 0.25] : [1, 0.66, 0.3], light, 'neon', undefined, undefined, true);
}
/** Colored bulbs on a sagging wire along z, a few dead; `n` is the way into the room. */
export function bulbString(k: Kit, x: number, z0: number, z1: number, y0: number, n: number, h: (a: number, b: number) => number = () => 1) {
  const C = ['#ffb060', '#ff5a3a', '#58c878', '#ffd27a', '#6a9cff'], sag = (z: number) => y0 - 0.05 - 0.05 * Math.sin(((z * 1.1) % 1) * Math.PI); let i = 0;
  for (let z = z0; z < z1; z += 0.19, i++) { const y = sag(z); if (i) k.tube([x, sag(z - 0.19), z - 0.19], [x, y, z], 0.003, tint(M.black, '#16211a'), 4);
    if (h(i, 40) > 0.1) k.cyl(x, y - 0.04, z, 0.0095, 0.036, tint(M.bulb, C[i % 5], { e: 1.3 }), 8, { r1: 0.006 }); if (i % 6 === 3) k.light(x + n * 0.2, y - 0.1, z, [1, 0.66, 0.42], 0.32, 'neon', undefined, undefined, true); }
}
export function barLight(k: Kit, s: ShopShell, side: 'x0' | 'x1', zStart: number, zEnd: number) {
  const h = hashAt(s), wall = side === 'x1' ? s.x1 : s.x0, n = side === 'x1' ? -1 : 1, ox = side === 'x1' ? s.x0 : s.x1, m = -n, pv = k.cur; k.use(s.cell); smoke(k, s, 1.3, 2);
  // over the back bar: a run of colored bulbs that went up one Christmas and stayed; two lamps among the bottles; signs from the breweries
  bulbString(k, wall + n * 0.13, zStart + 0.35, zEnd - 0.3, Math.min(2.62, s.H - 0.35), n, h);
  for (const u of [0.22, 0.78]) { const z = zStart + (zEnd - zStart) * u, x = wall + n * 0.36; k.cyl(x, 0.92, z, 0.05, 0.015, tint(M.chrome, '#9a7c48'), 16); k.cyl(x, 0.935, z, 0.012, 0.2, tint(M.chrome, '#9a7c48'), 10); lampShade(k, x, 1.12, z, 0.11, 0.13, 0.95, 1.3); }
  const T: [string, string][] = [['RHINEGILT~EXTRA DRY', 'int.bar.litsign_amber'], ['SHAFTER~ON TAP', 'int.bar.litsign_red'], ['OLD CRONY', 'int.bar.litsign_amber'], ['SHUFFLER BEER', 'int.bar.litsign_green']];
  const mid = (zStart + zEnd) / 2; beerSign(k, wall, 2.62, mid, n, 0, T[Math.floor(h(1, 50) * 4)][0], 1.0, 0.3, T[Math.floor(h(1, 50) * 4)][1], 1.4);
  // the other wall: signs, fight pictures, a dart board in its halo of holes, a cork board of paper
  let q = 0; for (let z = s.z0 + 2.7; z < s.z1 - 1.0; z += 1.9, q++) { const v = h(q, 60), f: Frame = { x: ox, z, yaw: m > 0 ? -E : E };
    if (v < 0.36) { const t = T[(q + 1) % 4]; beerSign(k, ox, 2.35, z, m, 0, t[0], 0.78, 0.26, t[1], 0.9); sheet(k, ox, 1.55, z + 0.1, m, 0, LOST[(q * 3 + 1) % LOST.length]); }
    else if (v < 0.72) for (let u = 0; u < 3; u++) { const w = 0.3 + h(q * 3 + u, 61) * 0.14, y = 1.62 + (h(q * 3 + u, 62) - 0.5) * 0.26; bb(k, f, -0.62 + u * 0.46 - w / 2, y - w * 0.6, -0.026, -0.62 + u * 0.46 + w / 2, y + w * 0.6, 0, u % 2 ? M.black : tint(M.woodDark, '#4a3020'), 0.005); const [ax, az] = toWorld(f, -0.62 + u * 0.46, -0.029); k.artSlot('photo', ax, y, az, w - 0.07, w * 1.2 - 0.07, m, 0); }
    else { const [bx, bz] = toWorld(f, 0, -0.02), ring = (r: number, d: number, c: string) => k.tube([bx + m * (d - 0.004), 1.73, bz], [bx + m * d, 1.73, bz], r, tint(M.fabricBrown, c), 28); ring(0.3, 0.004, '#2a1a10'); ring(0.225, 0.028, '#16130f'); ring(0.17, 0.0295, '#c8b890'); ring(0.1, 0.031, '#7a1a14'); ring(0.06, 0.0325, '#c8b890'); ring(0.018, 0.034, '#2a5a34'); for (let u = 0; u < 3; u++) { const a = u * 2.2 + v * 9, dy = Math.sin(a) * 0.09, dz = Math.cos(a) * 0.1; k.tube([bx + m * 0.034, 1.73 + dy, bz + dz], [bx + m * 0.12, 1.735 + dy, bz + dz], 0.004, tint(M.chrome, '#b89a50'), 6); k.box(bx + m * 0.12 - 0.012, 1.722 + dy, bz + dz - 0.012, bx + m * 0.12 + 0.012, 1.748 + dy, bz + dz + 0.012, tint(M.paintRed, '#a01c14'), { occlude: false }); } k.light(bx + m * 0.6, 2.4, bz, [1, 0.8, 0.55], 0.7, 'bulb', undefined, undefined, true); }
  }
  hooks(k, { x: ox, z: s.z0 + (m > 0 ? 1.0 : 2.1), yaw: m > 0 ? -E : E }, 1.1, 1.65, h, 77);
  void D; k.use(pv);
}
