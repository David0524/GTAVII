/**
 * The Iron Gate Chop House (missions 20, 21, 29): dark oak, oxblood leather, white cloths, brass and little light. Every booth, table, stool, slot and marker
 * stands where the diner layout it began as had them (missions depend on them); what they are made of, the bar, the walls and the lamps are its own.
 */
import { type Kit, type V3 } from '../../kit/Kit';
import { M, Pat, type Mat, tint } from '../../kit/materials';
import * as P from '../../kit/props';
import * as LC from '../../kit/lunchCounter';
import * as SG from '../../kit/soft';
import { bb } from '../../kit/propsGap';
import { bentwoodChair } from '../../kit/cafe';
import { lampShade } from '../../kit/seventies';
import { foodHere } from '../../foodSpots';
import { type GenCtx, shopShell, backGap, backRoom, inDoorPath, doorPath } from '../common';
import { counterRun, wallFrame } from '../food';

const N = { occlude: false } as const, OAK = tint(M.paneling, '#4a2c18', { wear: 0.5 }), OAKD = tint(M.wood, '#3a2212', { wear: 0.4 }), BRASS = tint({ ...M.chrome, pat: Pat.Stainless, p: 2, wear: 0.2 }, '#b08a42'), IRON = tint(M.black, '#1a1918'), LINEN: Mat = { ...tint(M.enamelWhite, '#e4dfd2'), pat: Pat.Fabric, p: 0, wear: 0.1 };

/** a wine glass, empty or with a finger of red in it */
function stemware(k: Kit, f: P.Frame, x: number, y: number, z: number, wine = 0) {
  const g = tint(M.glass, '#dfe6e4'), S = k.low ? 10 : 20; LC.lathe(k, f, x, z, [[0.001, y + 0.003], [0.032, y + 0.001], [0.031, y + 0.004], [0.005, y + 0.009], [0.0038, y + 0.075], [0.012, y + 0.088], [0.034, y + 0.118], [0.037, y + 0.145], [0.031, y + 0.178]], g, S, { glass: true, cap: false });
  if (k.low) return; LC.lathe(k, f, x, z, [[0.0298, y + 0.1775], [0.0313, y + 0.1782], [0.0304, y + 0.1792]], tint(M.porcelain, '#c3cbc8'), S, { cap: false }); LC.lathe(k, f, x, z, [[0.029, y + 0.0036], [0.032, y + 0.004], [0.0318, y + 0.0048]], tint(M.porcelain, '#aab4b0'), S, { cap: false }); if (wine) LC.lathe(k, f, x, z, [[0.004, y + 0.086], [0.02, y + 0.102], [0.0325, y + 0.121], [0.001, y + 0.1212]], tint(M.porcelain, '#3a0a10'), S);
}
/** a napkin folded to stand: a soft cone of linen */
function standingNapkin(k: Kit, x: number, y: number, z: number, turn: number) { const S = 12; k.loft([[0, 0.044], [0.05, 0.036], [0.105, 0.019], [0.142, 0.004]].map(([h, r], i) => Array.from({ length: S }, (_, j): V3 => { const a = -(j / S) * Math.PI * 2, q = r * (1 + 0.2 * Math.sin(a * 3 + turn + i * 0.4)); return [x + Math.cos(a + turn) * q, y + h + (i === 3 ? 0.012 * Math.cos(a) : 0), z + Math.sin(a + turn) * q * 0.7]; })), LINEN, { capEnd: true }); }
/** the small lamp on every table: brass foot, a pleated shade the color of old parchment, or a red glass with a candle */
function tableLight(k: Kit, x: number, y: number, z: number, lamp: boolean) {
  const f = { x, z, yaw: 0 }; if (!k.low) LC.footShade(k, f, 0, 0, 0.16, 0.16, y);
  if (lamp) { LC.lathe(k, f, 0, 0, [[0.045, y], [0.046, y + 0.008], [0.02, y + 0.018], [0.008, y + 0.03], [0.007, y + 0.17]], BRASS, 16); lampShade(k, x, y + 0.15, z, 0.075, 0.1, 0.85, 0.75); }
  else { LC.lathe(k, f, 0, 0, [[0.026, y + 0.003], [0.034, y + 0.02], [0.038, y + 0.055], [0.034, y + 0.085]], { ...tint(M.glass, '#a02418'), pat: Pat.Bottle, p: 0, wear: 0 }, 16, { cap: false }); k.tube([x, y + 0.02, z], [x, y + 0.05, z], 0.006, tint(M.bulb, '#ffb060', { e: 1.5 }), 6); k.light(x, y + 0.13, z, [1, 0.6, 0.32], 0.5, 'bulb', 0.35); }
}
/** a place laid: napkin on the plate's spot, forks left, knife right, a wine glass and a water glass; f faces the eater with -z ahead */
function placeLaid(k: Kit, f: P.Frame, y: number, seed: number) {
  if (k.low) return; const at = (x: number, z: number) => P.toWorld(f, x, z), [nx, nz] = at(0, 0.02); standingNapkin(k, nx, y, nz, seed); LC.footShade(k, f, 0, 0.03, 0.13, 0.12, y);
  LC.cutlery(k, f, -0.15, y, 0.02, 'fork', 0.02); LC.cutlery(k, f, -0.185, y, 0.03, 'fork', -0.01); LC.cutlery(k, f, 0.15, y, 0.02, 'knife', 0.01); LC.footShade(k, f, 0.13, -0.14, 0.09, 0.09, y); LC.footShade(k, f, 0.2, -0.11, 0.09, 0.09, y); stemware(k, f, 0.13, y, -0.15, seed % 5 === 2 ? 1 : 0); LC.tumbler(k, f, 0.205, y, -0.12, 0.6, '#cfdada', 0.1);
}
/** oak panels to 1.62 m, a plate rail over them with pewter; along frame x from 0 to len, the wall at z = 0 */
function wainscot(k: Kit, f: P.Frame, len: number, gaps: [number, number][] = [], plates = true) {
  const runs: [number, number][] = []; let a = 0; for (const [p, q] of gaps.slice().sort((u, v) => u[0] - v[0])) { if (p > a + 0.1) runs.push([a, p]); a = Math.max(a, q); } if (len > a + 0.1) runs.push([a, len]);
  for (const [p, q] of runs) { const n = Math.max(1, Math.round((q - p) / 0.62)), w = (q - p) / n; P.pbox(k, f, p, 0, -0.018, q, 1.62, 0, OAK, N); P.pbox(k, f, p, 0, -0.034, q, 0.15, -0.012, OAKD, N); P.pbox(k, f, p, 1.6, -0.095, q, 1.632, 0, OAKD, N); P.pbox(k, f, p, 1.545, -0.05, q, 1.6, -0.01, OAKD, N); P.pbox(k, f, p, 0.96, -0.028, q, 1.02, -0.016, OAKD, N);
    if (!k.low) for (let i = 0; i < n; i++) { const c = p + i * w; P.pbox(k, f, c - 0.035, 0.15, -0.027, c + 0.035, 1.545, -0.016, OAKD, N); for (const [y0, y1] of [[0.21, 0.9], [1.08, 1.49]]) bb(k, f, c + 0.085, y0, -0.03, c + w - 0.085, y1, -0.016, OAK, 0.012, N); }
    if (plates && !k.low) for (let x = p + 0.4, i = 0; x < q - 0.3; x += 0.78 + ((i * 37) % 7) * 0.06, i++) { const R = 0.095 + (i % 3) * 0.018, w3 = (z: number): V3 => { const [wx, wz] = P.toWorld(f, x, z); return [wx, 1.636 + R, wz]; }, PW = tint(M.steel, i % 4 === 1 ? '#8a6a3a' : '#7f7f78', { wear: 0.5 }); if (i % 5 === 3) { const [wx, wz] = P.toWorld(f, x, -0.05); LC.lathe(k, { x: wx, z: wz, yaw: 0 }, 0, 0, [[0.03, 1.632], [0.042, 1.645], [0.045, 1.74], [0.036, 1.76], [0.038, 1.775]], PW, 16); continue; } { /* a pewter plate: its rim turned up, the well sunk, a bead round the edge; every third one engraved */ const S = 28, ring = (r: number, z: number) => Array.from({ length: S }, (_, n): V3 => { const a = (n / S) * Math.PI * 2, [wx, wz] = P.toWorld(f, x + Math.cos(a) * r, z); return [wx, 1.636 + R + Math.sin(a) * r, wz]; }), lean = 0;
      void lean; void w3; const POL: Mat = { ...tint(M.chrome, i % 4 === 1 ? '#a8843c' : '#8f8e86'), pat: Pat.Stainless, p: 2, wear: 0.5 }; k.loft([ring(R * 0.9, -0.008), ring(R, -0.024), ring(R * 1.012, -0.0275), ring(R * 0.985, -0.03), ring(R * 0.95, -0.0275), ring(R * 0.7, -0.0205), ring(R * 0.64, -0.0165), ring(R * 0.6, -0.0145), ring(R * 0.02, -0.014)], POL, { capEnd: true, flip: true });
      if (i % 3 === 0) for (const q of [0.78, 0.86]) k.loft([ring(R * q + 0.0012, -0.0232 - (q - 0.78) * 0.028), ring(R * q - 0.0012, -0.0228 - (q - 0.78) * 0.028)], tint(M.black, '#3a3833'), { flip: true }); } } }
}
/** a brass arm on the paneling with two small shades */
function sconce(k: Kit, f: P.Frame, x: number, y: number) { const p = (a: number, h: number, z: number): V3 => { const [wx, wz] = P.toWorld(f, x + a, z); return [wx, y + h, wz]; }; bb(k, f, x - 0.035, y - 0.11, -0.045, x + 0.035, y + 0.09, -0.02, BRASS, 0.012, N); for (const s of [-1, 1]) { k.rod([p(0, -0.04, -0.04), p(s * 0.05, -0.07, -0.09), p(s * 0.1, -0.05, -0.12), p(s * 0.11, 0.0, -0.12)], 0.006, BRASS, 7); const q = p(s * 0.11, 0, -0.12); k.cyl(q[0], q[1], q[2], 0.018, 0.012, BRASS, 10); lampShade(k, q[0], q[1] + 0.03, q[2], 0.055, 0.085, 0.9, s > 0 ? 0.8 : 0.45); } }

export function genIronGate(c: GenCtx) {
  c.k.noRiser = true;
  const { k, r } = c, UP = tint(M.wallpaper, '#5a231c', { wear: 0.35 }), s = shopShell(c, 'bar', { wall: UP, floor: tint(M.planks, '#5a3a22', { wear: 0.45, p: 1.057 }), ceil: tint(M.tin, '#7a6444', { wear: 0.7 }) }), W = s.x1 - s.x0, L = s.z1 - s.z0;
  const side: 'x0' | 'x1' = s.doorX < (s.x0 + s.x1) / 2 ? 'x1' : 'x0', other: 'x0' | 'x1' = side === 'x1' ? 'x0' : 'x1', along = side === 'x1' ? 1 : -1, bx = side === 'x1' ? s.x0 : s.x1, wallX = side === 'x1' ? s.x1 : s.x0;
  let zStart = s.z0 + 1.5; const zEnd = s.z1 - Math.max(backGap(s, side), s.backCell === null ? 1.4 : 0.6), LEATHER = tint(M.vinylRed, '#4c1712', { wear: 0.6 }), TOP = tint(M.woodDark, '#4a2a16');
  if (inDoorPath(s, wallX, wallX - along * 2.34)) zStart = Math.max(zStart, doorPath(s).z);
  counterRun(c, s, side, zStart, zEnd, { seat: LEATHER, top: tint(M.woodDark, '#56301a'), front: OAK, backBar: 'bar', tv: false });
  // ------------------------------------------------ paneling, brass, pictures under their lamps
  const door: [number, number][] = s.backDoorX !== null ? [[s.backDoorX - 0.6 - s.x0, s.backDoorX + 0.6 - s.x0]] : []; wainscot(k, wallFrame(s, other, 0, 0), L); wainscot(k, wallFrame(s, 'z1', 0, 0), W, door, false);
  { const f = wallFrame(s, side, 0, 0), a0 = side === 'x1' ? s.z1 - zEnd : zStart - s.z0, a1 = side === 'x1' ? s.z1 - zStart : zEnd - s.z0; wainscot(k, f, L, [[a0 - 0.02, a1 + 0.02]], false); }
  const cf = wallX - along * (0.5 + 0.85 + 0.62);   // the bar's face: a brass foot rail on brackets, a brass edge under the top
  { const x = cf - along * 0.17; for (const h of [0.17]) k.tube([x, h, zStart + 0.06], [x, h, zEnd - 0.06], 0.022, BRASS, 12); for (let z = zStart + 0.35; z < zEnd; z += 1.25) k.rod([[cf, 0.17, z], [x, 0.17, z]], 0.012, BRASS, 7); if (!k.low) for (let z = zStart + 0.45, i = 0; z < zEnd - 0.5; z += 1.2, i++) { const tx = cf + along * 0.02, f: P.Frame = { x: tx, z, yaw: 0 }; if (i % 3 === 0) { LC.ashDish(k, tx, 1.07, z + 0.2); } else if (i % 3 === 1) stemware(k, f, 0, 1.07, 0.1, 1); else LC.tumbler(k, f, 0, 1.07, 0, 0.35, '#9a5a20', 0.09); k.cyl(tx + along * 0.02, 1.07, z - 0.25, 0.045, 0.002, tint(M.paper, '#d8cbb0'), 16); } }
  for (const u of [0.2, 0.5, 0.8]) { const z = zStart + (zEnd - zStart) * u, x = cf + along * 0.36; k.cyl(x, 1.07, z, 0.055, 0.014, BRASS, 18); k.cyl(x, 1.084, z, 0.011, 0.24, BRASS, 10); lampShade(k, x, 1.29, z, 0.12, 0.13, 0.9, 1.5); }
  // ------------------------------------------------ the booths, 1.85 m each as before, high oak screens between them; cloth, places, a lamp
  const len = 1.85, bcx = bx + along * 0.6, of = wallFrame(s, other, 0, 0), alongW = (z: number) => (other === 'x1' ? s.z1 - z : z - s.z0); let i = 0;
  for (let z = s.z0 + 1.6; z + len < s.z1 - Math.max(0.5, backGap(s, other)); z += len, i++) {
    P.booth(k, { x: bcx, z, yaw: 0 }, len, LEATHER, TOP, true); const zc = z + len / 2;
    for (const e of i === 0 ? [z, z + len] : [z + len]) { bb(k, { x: bcx, z: e, yaw: 0 }, -0.6, 0, -0.028, 0.6, 1.5, 0.028, OAK, 0.006, N); bb(k, { x: bcx, z: e, yaw: 0 }, -0.61, 1.5, -0.045, 0.61, 1.535, 0.045, OAKD, 0.008, N); if (!k.low) { for (const q of [-1, 1]) bb(k, { x: bcx, z: e, yaw: 0 }, -0.5, 1.2, q * 0.03 - 0.006, 0.5, 1.44, q * 0.03 + 0.006, OAK, 0.008, N); const px = bcx + along * 0.56; k.tube([px, 1.535, e], [px, 1.8, e], 0.011, BRASS, 8); k.cyl(px, 1.8, e, 0.02, 0.03, BRASS, 10); k.rod([[px, 1.72, e], [px + along * 0.05, 1.7, e], [px + along * 0.07, 1.74, e]], 0.006, BRASS, 6); } }
    const y = 0.75; SG.tableCloth(k, bcx - 0.535, zc - 0.318, bcx + 0.535, zc + 0.318, y, 0.22, LINEN); const yt = y + 0.0042;
    tableLight(k, bcx - along * 0.42, yt, zc, i % 2 === 0); if (!k.low) { const q = bcx + along * 0.05; placeLaid(k, { x: q, z: zc + 0.165, yaw: 0 }, yt, i * 3 + 1); placeLaid(k, { x: q, z: zc - 0.165, yaw: Math.PI }, yt, i * 3 + 2); }
    if (r.chance(0.4)) k.slot('customer_booth', bcx, 0, z + 0.36, 0, { pose: 'sit', seat: 0.5 }); r.chance(0.5);
    sconce(k, of, alongW(zc), 1.86); { const w = 0.62 + (i % 2) * 0.16, h = 0.44, y0 = 2.12, a = alongW(zc); bb(k, of, a - w / 2, y0, -0.03, a + w / 2, y0 + h, 0, i % 2 ? tint(M.chrome, '#8a6c38') : OAKD, 0.012, N); const [ax, az] = P.toWorld(of, a, -0.034); k.artSlot('photo', ax, y0 + h / 2, az, w - 0.1, h - 0.1, along, 0); }
  }
  // ------------------------------------------------ the tables on the floor: cloths to the edge, bentwood chairs
  if (W - 2.96 >= 4.4) for (let z = s.z0 + 2.2, q = 0; z < s.z1 - 1.5; z += 2.2, q++) { const x = bx + along * 2.3, free = foodHere(c.unit.id, x, z, 0.1); P.table(k, { x, z, yaw: 0 }, 0.7, 0.7, TOP, 0.746, IRON, true); SG.tableCloth(k, x - 0.36, z - 0.36, x + 0.36, z + 0.36, 0.746, 0.26, LINEN); bentwoodChair(k, { x, z: z - 0.55, yaw: Math.PI }, OAKD); bentwoodChair(k, { x, z: z + 0.55, yaw: 0 }, OAKD); if (!free) { tableLight(k, x - along * 0.24, 0.7502, z, q % 2 === 1); placeLaid(k, { x: x + along * 0.03, z: z + 0.2, yaw: 0 }, 0.7502, q * 5 + 3); placeLaid(k, { x: x + along * 0.03, z: z - 0.2, yaw: Math.PI }, 0.7502, q * 5 + 4); } else tableLight(k, x - along * 0.27, 0.7502, z + 0.24, false); }
  // ------------------------------------------------ the iron gate itself, its leaves folded back inside the street door; the host's desk
  for (const q of [-1, 1]) { const hx = s.doorX + q * 0.72, z = s.z0 + 0.12, F: P.Frame = { x: hx, z, yaw: -q * 1.35 }, p = (a: number, y: number): V3 => { const [wx, wz] = P.toWorld(F, q * a, 0); return [wx, y, wz]; }; if (hx - 0.1 < s.x0 || hx + 0.1 > s.x1) continue; for (const a of [0, 0.62]) k.tube(p(a, 0), p(a, 2.18), 0.016, IRON, 8); for (const y of [0.12, 0.95, 1.05, 2.0]) k.tube(p(0, y), p(0.62, y), 0.011, IRON, 6); for (let n = 1; n < 6; n++) { const a = (n * 0.62) / 6; k.tube(p(a, 0.12), p(a, 2.1 + 0.1 * Math.sin((n / 6) * Math.PI)), 0.0075, IRON, 6); k.tube(p(a, 2.1 + 0.1 * Math.sin((n / 6) * Math.PI)), p(a, 2.19 + 0.1 * Math.sin((n / 6) * Math.PI)), 0.003, BRASS, 5); }
    if (!k.low) for (const y of [0.55, 1.5]) for (const m of [-1, 1]) { const arc: V3[] = []; for (let n = 0; n <= 14; n++) { const a = n * 0.42, R = 0.12 * (1 - n / 19); arc.push(p(0.31 + m * (0.13 - Math.cos(a) * R), y + m * Math.sin(a) * R)); } k.rod(arc, 0.006, IRON, 5); } k.collider({ c: [P.toWorld(F, q * 0.31, 0)[0], 1.1, P.toWorld(F, q * 0.31, 0)[1]], h: [0.31, 1.1, 0.03], yaw: F.yaw }); }
  { const x = cf - along * 1.12, z = s.z0 + 0.75; if (!inDoorPath(s, x - 0.3, x + 0.3)) { const f: P.Frame = { x, z, yaw: Math.PI }; bb(k, f, -0.27, 0, -0.2, 0.27, 1.06, 0.2, OAK, 0.008, { collide: 'cover' }); bb(k, f, -0.31, 1.06, -0.24, 0.31, 1.1, 0.24, OAKD, 0.008, N); bb(k, f, -0.16, 1.1, -0.12, 0.16, 1.115, 0.1, tint(M.paper, '#e4dcc4'), 0.003, N); const [lx, lz] = P.toWorld(f, 0.22, 0.15); k.cyl(lx, 1.1, lz, 0.045, 0.012, BRASS, 14); k.cyl(lx, 1.11, lz, 0.008, 0.2, BRASS, 8); lampShade(k, lx, 1.28, lz, 0.08, 0.09, 0.9, 0.9); } }
  // ------------------------------------------------ the back wall: a gilt mirror, the grill's daily card, a carving trolley; three brass chandeliers kept low
  { const f = wallFrame(s, 'z1', 0, 0), mid = W / 2 - along * 0.3, clear = !door.length || mid + 0.95 < door[0][0] || mid - 0.95 > door[0][1], m = clear ? mid : door[0][0] > W / 2 ? 1.5 : W - 1.5; bb(k, f, m - 0.85, 1.72, -0.05, m + 0.85, 2.72, 0, tint(M.chrome, '#8a6c38'), 0.02, N); bb(k, f, m - 0.77, 1.8, -0.056, m + 0.77, 2.64, -0.045, { ...tint(M.mirror, '#6a665a'), p: 0 }, 0.002, N); }
  // the street wall: paneled either side of the door, the house's own pictures on it
  { const f: P.Frame = { x: s.x1, z: s.z0, yaw: Math.PI }, g: [number, number][] = [[s.x1 - s.doorX - 0.8, s.x1 - s.doorX + 0.8], ...s.windows.map(([a, b]): [number, number] => [s.x1 - b - 0.08, s.x1 - a + 0.08])]; wainscot(k, f, W, g, false); for (const [a, y, w, h] of [[(s.x1 - s.doorX) / 2 - 0.3, 2.2, 0.8, 0.58], [s.x1 - s.doorX + 1.5, 2.15, 0.5, 0.64]]) { if (a - w / 2 < 0.1 || a + w / 2 > W - 0.1 || g.some(([p, q]) => a + w / 2 > p && a - w / 2 < q)) continue; bb(k, f, a - w / 2, y - h / 2, -0.03, a + w / 2, y + h / 2, 0, tint(M.chrome, '#8a6c38'), 0.012, N); const [ax, az] = P.toWorld(f, a, -0.034); k.artSlot('photo', ax, y, az, w - 0.1, h - 0.1, 0, 1); } }
  for (const u of [0.24, 0.6]) P.chandelier(k, bx + along * 2.9, s.z0 + L * u, s.H, 1.3);
  P.wallClock(k, (s.x0 + s.x1) / 2 + along * 1.4, 2.6, s.z1 - 0.02, 0, -1); P.payphone(k, wallFrame(s, other, L - 0.7, 0), 'house phone');
  { const w0 = s.windows[0]; if (w0) P.neonSign(k, w0[0] + 0.9, 2.15, 0.35, 1.3, M.neonRed, -1, 'STEAKS', c.unit.ux * c.unit.nz - c.unit.uz * c.unit.nx < 0 ? 1 : -1); }
  backRoom(c, s, s.backCell !== null ? 'kitchen' : 'storage');
  k.slot('waitress', side === 'x1' ? Math.min((s.x0 + s.x1) / 2, s.x1 - 3.2) : Math.max((s.x0 + s.x1) / 2, s.x0 + 3.2), 0, (s.z0 + s.z1) / 2, 0); k.marker('hide', s.x0 + 0.5, 0, s.z1 - 0.5, 'restroom'); k.lampDayOf(s.cell, 0.75);
}
