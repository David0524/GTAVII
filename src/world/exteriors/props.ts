/**
 * Street prop kits for the slice (pure data). Local frame: x across, y up, z = the prop's front (the engine's
 * StreetFurniture convention: items [type, x, z, yaw] rotate local +z by yaw). Each builder writes into a Kit whose
 * frame the caller places; LOD 0 Ultra / 1 High / 2 Low.
 *
 *   newsstand  the 1974 sidewalk kiosk: green-painted sheet metal on a timber frame, a deep roof overhang, the front
 *              flap propped up as an awning, a counter of folded papers in stacks, magazines clipped up the sides and
 *              across the back, a hand-lettered fascia, a milk-crate stool and a bundle of tomorrow's papers
 *   hydrant    the squat NYC pattern: barrel, bonnet, operating nut, two side nozzles with caps and chains, base flange
 *   trash      the wire litter basket: rim rings and vertical wires round a cone, a little litter in it
 *   mailbox    the domed street collection box on legs, painted (1971 postal blue), a pull-down chute
 * Printed matter is an atlas (tools/exteriors/papers.py, the game's parody mastheads and headlines).
 */
import { trashcan } from '../streets/canKit';
import { Kit, frame, type MatKey } from './kit';
import { glowTube, IN_LIGHT, TUBES } from '../streets/standLamp';
import { AREA_CLUTTER } from './areaClutter';
import { SLICE_CLUTTER } from './curbClutter';
import { GLYPHS } from './glyphs';
import { pavePool } from './facade';

/** papers atlas tile (4×4): u0, v0 of tile k (row-major from the top), flipY-aware (v up) */
const tile = (k: number): [number, number] => [(k % 4) / 4, 1 - (Math.floor(k / 4) + 1) / 4];

export function newsstand(k: Kit, lod: 0 | 1 | 2) {
  const W = 2.6, D = 1.5, H = 2.25, x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, CT = 1.0;
  const G: [number, number, number] = [0.11, 0.175, 0.13], Gd: [number, number, number] = [0.062, 0.1, 0.075]; // sun-dulled park green
  const before = (['paint', 'roofkit'] as const).map((m) => [m, k.buf(m).uv.length] as const), inLight = (m: MatKey, from: number) => { const uv = k.buf(m).uv; for (let i = from; i < uv.length; i += 2) uv[i] += IN_LIGHT; }; // its own lamp reaches all of it, by distance and angle
  k.col = G;
  // the shell: sheet steel on a frame, open at the front above the counter
  k.grime = 0.8; k.box('paint', x0, x1, 0.06, H, z0, z0 + 0.05, [], 0.85, 0.55);
  k.box('paint', x0, x0 + 0.05, 0.06, H, z0, z1, [], 0.85, 0.55); k.box('paint', x1 - 0.05, x1, 0.06, H, z0, z1, [], 0.85, 0.55);
  k.box('paint', x0, x1, 0.06, CT, z1 - 0.05, z1, [], 0.8, 0.5); // counter front
  k.col = Gd; k.grime = 0.6; k.box('paint', x0 - 0.01, x1 + 0.01, 0, 0.18, z0 - 0.01, z1 + 0.01, ['bottom'], 0.6, 0.4); // kick plate, scuffed
  k.col = G; k.grime = 0.75; k.box('paint', x0 - 0.03, x1 + 0.03, CT, CT + 0.05, z1 - 0.35, z1 + 0.28, []); // counter top out over the sidewalk; behind it room for the seller's legs, a plank floor
  k.col = [0.07, 0.055, 0.04]; k.grime = 0.7; k.poly('roofkit', [[x0 + 0.05, 0.06, z1 - 0.05], [x1 - 0.05, 0.06, z1 - 0.05], [x1 - 0.05, 0.06, z0 + 0.05], [x0 + 0.05, 0.06, z0 + 0.05]], [0, 1, 0]);
  if (lod < 2) { // panel seams: standing strips on the back and sides, a rail under the counter lip
    for (let x = x0 + 0.65; x < x1 - 0.1; x += 0.65) k.box('paint', x - 0.015, x + 0.015, 0.18, H, z0 - 0.015, z0, ['back']);
    for (const sx of [x0, x1]) for (let z = z0 + 0.5; z < z1; z += 0.5) k.box('paint', sx - (sx < 0 ? 0.015 : 0), sx + (sx < 0 ? 0 : 0.015), 0.18, H, z - 0.015, z + 0.015, []);
    k.col = Gd; k.box('paint', x0, x1, 0.55, 0.6, z1, z1 + 0.02, ['back']);
  }
  // roof: a shallow pitch to the back, overhanging; the fascia carries NEWS and the trade bands
  k.col = G; k.grime = 0.7; k.box('paint', x0 - 0.18, x1 + 0.18, H, H + 0.07, z0 - 0.12, z1 + 0.6, []);
  k.grime = 0.85; k.box('paint', x0 - 0.18, x1 + 0.18, H + 0.07, H + 0.42, z1 + 0.55, z1 + 0.6, []);
  plate(k, 8, 0, 0.9, H + 0.09, H + 0.4, z1 + 0.601, 1, [0.2, 0.86]);
  if (lod < 2) { plate(k, 14, x0 + 0.42, 0.8, H + 0.15, H + 0.34, z1 + 0.601, 1, [0.3, 0.6]); plate(k, 15, x1 - 0.42, 0.8, H + 0.15, H + 0.34, z1 + 0.601, 1, [0.3, 0.6]); }
  // the front flap propped up as an awning on two struts
  k.col = G; k.grime = 0.75; k.strip('paint', [[x0, H - 0.05, z1 + 0.55], [x1, H - 0.05, z1 + 0.55]], [[x0, H - 0.38, z1 + 1.15], [x1, H - 0.38, z1 + 1.15]], true);
  k.strip('paint', [[x0, H - 0.05, z1 + 0.55], [x1, H - 0.05, z1 + 0.55]], [[x0, H - 0.38, z1 + 1.15], [x1, H - 0.38, z1 + 1.15]]);
  if (lod < 2) { k.col = PAINT.steel; k.grime = 0.6; k.bar('paint', [x0 + 0.1, CT + 0.05, z1 + 0.22], [x0 + 0.1, H - 0.36, z1 + 1.1], 0.025); k.bar('paint', [x1 - 0.1, CT + 0.05, z1 + 0.22], [x1 - 0.1, H - 0.36, z1 + 1.1], 0.025); }
  // magazines: 24 titles in the papers atlas, dealt so that no title lies beside itself
  type P3 = [number, number, number]; const cover = (t: number): [number, number, number, number] => { const c = (t * 7) % 24; return [(c % 8) * 128 + 1, 513 + Math.floor(c / 8) * 170, (c % 8) * 128 + 127, 681 + Math.floor(c / 8) * 170]; };
  const old = (t: number) => (t % 4 === 3 ? 0.55 : t % 7 === 2 ? 0.3 : t % 3 === 1 ? 0.14 : 0); // last month's, up since the first of June
  const mag = (mx: number, my: number, mz: number, t: number, w = 0.24, h = 0.32) => {
    hang(k, [[mx, my, mz], [mx + w, my, mz], [mx + w, my + h, mz], [mx, my + h, mz]], [0, 0, 1], cover(t), old(t), lod === 0 && t % 5 === 2 ? 0.26 : 0, lod === 0 ? 0.006 + (t % 3) * 0.003 : 0); };
  // what its lamp throws on the sidewalk before it (exteriors' pavement pool; +2 in blue: only while it is open)
  if (lod < 2) { k.rgb = [2.2, 1.05, 2.3]; k.uvMap = (s, _y, d) => [s, d - z1 - 0.28]; for (let i = 0; i < 2; i++) { const a = z1 + 0.28 + i * 1.6, b = a + 1.6; k.poly('pavespill', [[-3.1, 0.02, a], [-3.1, 0.02, b], [3.1, 0.02, b], [3.1, 0.02, a]], [0, 1, 0]); } k.rgb = null; k.uvMap = null; }
  // papers: stacks on the counter (each top shows a folded front page), a steel weight bar on each
  const stacks = 6; // three to each side of the seller, who leans on the bare middle (x -0.25 to 0.35)
  for (let i = 0; i < stacks; i++) {
    const side = i < 3 ? [x0 + 0.06, -0.27] : [0.37, x1 - 0.06], sw = (side[1] - side[0]) / 3, sx = side[0] + (i % 3) * sw + 0.012, ex = sx + sw - 0.024, h = 0.05 + ((i * 37) % 5) * 0.022;
    const [u0, v0] = tile(i % 4);
    if (lod === 2) { k.col = [0.62, 0.59, 0.51]; k.grime = 0.9; k.box('roofkit', sx, ex, CT + 0.05, CT + 0.05 + h, z1 - 0.12, z1 + 0.24, ['back', 'bottom', 'top']); }
    else { // copy on copy, each folded once and dropped where the hand let go: a round fold to the customer, loose leaves at the sides, now and then one pulled half out
      const f = (n: number) => Math.abs(Math.sin(i * 12.9 + n * 7.3) * 43758.5) % 1, copies = Math.max(3, Math.round(h / (lod === 0 ? 0.0105 : 0.021))), th = h / copies, xc = (sx + ex) / 2, zc = z1 + 0.06, wx = (ex - sx) / 2 - 0.007, dz = 0.175;
      for (let c = 0; c < copies; c++) {
        const last = c === copies - 1, a = last ? (f(1) < 0.5 ? -1 : 1) * (0.05 + f(14) * 0.1) : (f(c * 5 + 2) - 0.5) * 0.12, out = f(c * 5 + 3) < 0.2 && !last ? 0.012 + f(c * 5 + 4) * 0.022 : 0, ox = (f(c * 5 + 5) - 0.5) * 0.011 + (f(c * 5 + 6) < 0.5 ? -out : out), oz = (f(c * 5 + 7) - 0.5) * 0.011 + out * 0.6, y0 = CT + 0.05 + c * th, y1 = y0 + th * (0.86 + f(c + 60) * 0.1), cs = Math.cos(a), sn = Math.sin(a), v = 0.86 + f(c * 5 + 8) * 0.18, ym = (y0 + y1) / 2;
        const P = (x: number, y: number, z: number): P3 => [xc + ox + x * wx * cs + z * dz * sn, y, zc + oz - x * wx * sn + z * dz * cs];
        k.col = [0.52 * v, 0.485 * v, 0.4 * v]; k.grime = 1; k.poly('roofkit', [P(-1, y0, 0.985), P(1, y0, 0.985), P(1, ym, 1), P(-1, ym, 1)], [sn, -0.4, cs], [0.5, 0.5, 1, 1]); k.poly('roofkit', [P(-1, ym, 1), P(1, ym, 1), P(1, y1, 0.98), P(-1, y1, 0.98)], [sn, 0.45, cs], 1);
        for (const x of [-1, 1] as const) { const q = [P(x, y0, x), P(x, y0, -x), P(x, ym, -x), P(x, ym, x)], q2 = [P(x * 0.988, ym, x), P(x * 0.988, ym, -x), P(x, y1, -x), P(x, y1, x)]; k.poly('roofkit', q, [x * cs, 0, -x * sn], [0.42, 0.42, 0.86, 0.86]); k.poly('roofkit', q2, [x * cs, 0, -x * sn], [0.55, 0.55, 0.98, 0.98]); }
        if (out && !last) k.poly('roofkit', [P(-1, y1, 0.98), P(1, y1, 0.98), P(1, y1, -1), P(-1, y1, -1)], [0, 1, 0], 0.95);
        if (!last) continue; // the top copy's front page, a corner of it lifting
        const nx = lod === 0 ? 5 : 2, nz = lod === 0 ? 4 : 2, lift = (x: number, z: number) => y1 + 0.0006 + (lod === 0 ? 0.042 * Math.pow(Math.max(0, (f(9) < 0.5 ? x : 1 - x) + z - 1.35), 1.5) + 0.0016 * Math.sin(x * 9 + i) * Math.sin(z * 7) : 0), Q = (m: number, n: number): P3 => P(-1 + (2 * m) / nx, lift(m / nx, n / nz), -1 + (1.98 * n) / nz);
        k.col = null; k.rgb = [0.93, 0.92, 0.88]; for (let m = 0; m < nx; m++) for (let n = 0; n < nz; n++) { let g = 0; const uv = [[m, n + 1], [m + 1, n + 1], [m + 1, n], [m, n]]; k.uvMap = () => { const [p, q] = uv[g++ % 4]; return [u0 + 0.0015 + (p / nx) * 0.247, v0 + 0.0015 + (1 - q / nz) * 0.247]; }; k.poly('papers', [Q(m, n + 1), Q(m + 1, n + 1), Q(m + 1, n), Q(m, n)], [0, 1, 0]); } k.rgb = null; k.uvMap = null;
        if (lod === 0) { // what keeps the wind off it: a brick, a flat iron bar, a sash weight
          const w = xc + (f(11) - 0.5) * 0.05, z = z1 + 0.0 + f(12) * 0.05, t = (f(13) - 0.5) * 0.5, kind = i % 3, B = (x: number, y: number, d: number): P3 => [w + x * Math.cos(t) + d * Math.sin(t), y1 + 0.002 + y, z - x * Math.sin(t) + d * Math.cos(t)], solid = (hx: number, hy: number, hz: number, m: MatKey) => { const N = (x: number, d: number): P3 => [x * Math.cos(t) + d * Math.sin(t), 0, -x * Math.sin(t) + d * Math.cos(t)], e = 0.004; k.poly(m, [B(-hx + e, hy, hz - e), B(hx - e, hy, hz - e), B(hx - e, hy, -hz + e), B(-hx + e, hy, -hz + e)], [0, 1, 0], 1); for (const [x, d] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const l = x ? hz : hx, o = x ? hx : hz, A = (u: number, y: number, q: number) => B(x * q - d * -u * 1 * (x ? 0 : 1) * (d ? 1 : 1), y, d * q - x * u); k.poly(m, [A(-l, 0, o), A(l, 0, o), A(l, hy - e, o), A(-l, hy - e, o)], N(x, d), [0.7, 0.7, 1, 1]); k.poly(m, [A(-l, hy - e, o), A(l, hy - e, o), A(l - e, hy, o - e), A(-l + e, hy, o - e)], [N(x, d)[0] * 0.7, 0.7, N(x, d)[2] * 0.7], 1.1); } };
          k.grime = 1; if (kind === 0) { k.col = [0.27, 0.105, 0.07]; solid(0.098, 0.056, 0.047, 'roofkit'); k.col = [0.36, 0.33, 0.29]; k.poly('roofkit', [B(-0.07, 0.0568, 0.03), B(-0.02, 0.0568, 0.036), B(0.0, 0.0568, 0.012), B(-0.05, 0.0568, -0.004)], [0, 1, 0], 0.9); /* a scab of old mortar */ }
          else if (kind === 1) { k.col = [0.095, 0.07, 0.055]; solid(0.13, 0.016, 0.022, 'paint'); } else { k.col = [0.08, 0.066, 0.057]; const c0 = B(-0.11, 0.02, 0), ax: P3 = [Math.cos(t), 0, -Math.sin(t)]; k.lathe('paint', c0, ax, [[0.012, 0], [0.0195, 0.012], [0.0195, 0.2], [0.012, 0.212], [0.007, 0.225]], 12, [true, true]); }
        }
      }
    }
    k.col = null; k.rgb = null; k.uvMap = null; if (lod === 2) { k.rgb = [1, 1, 1]; k.uvMap = (s2, _y, d) => [u0 + ((s2 - sx) / (ex - sx)) * 0.25, v0 + ((z1 + 0.24 - d) / 0.36) * 0.25]; k.poly('papers', [[sx, CT + 0.05 + h, z1 + 0.24], [ex, CT + 0.05 + h, z1 + 0.24], [ex, CT + 0.05 + h, z1 - 0.12], [sx, CT + 0.05 + h, z1 - 0.12]], [0, 1, 0]); k.rgb = null; k.uvMap = null; }
  }
  if (lod < 2) {
    let t = 0;
    // inside: the back wall in rows; the vendor's slot (stool, cash box, change dish)
    for (let r = 0; r < 3; r++) { let x = x0 + 0.07 + (r % 2) * 0.05; for (let c = 0; x < x1 - 0.24 && c < 15; c++) { // racked by hand, each row over the foot of the one above: digests, weeklies, big picture papers, two of a kind now and then, none quite level
      const f = (n: number) => Math.abs(Math.sin(r * 31.7 + c * 9.13 + n * 3.7) * 43758.5) % 1, kind = f(1), w = kind < 0.16 ? 0.165 : kind > 0.8 ? 0.268 : 0.222 + f(2) * 0.018, hh = w * (kind < 0.16 ? 1.4 : 1.32), tilt = (f(3) - 0.5) * (f(4) < 0.15 ? 0.2 : 0.055), y = CT + 0.78 - r * 0.29 + (f(5) - 0.5) * 0.035, z = z0 + 0.06 + r * 0.02 + (c % 3) * 0.0055, cs = Math.cos(tilt), sn = Math.sin(tilt), xr = Math.min(x, x1 - 0.08 - w), Q = (a: number, b: number): P3 => [xr + w / 2 + (a - w / 2) * cs - b * sn, y + (a - w / 2) * sn + b * cs, z];
      if (f(6) > 0.13 || !c) t++; hang(k, [Q(0, 0), Q(w, 0), Q(w, hh), Q(0, hh)], [0, 0, 1], cover(t), old(t), 0, lod === 0 ? 0.006 + f(7) * 0.006 : 0); x += w * (0.62 + f(8) * 0.3); } }
    k.col = [0.15, 0.1, 0.07]; k.grime = 0.7; k.lathe('roofkit', [0.05, 0.06, 0.24], UP, [[0.165, 0.675], [0.175, 0.69], [0.175, 0.7], [0.16, 0.71]], 14, [true, true]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.bar('roofkit', [0.05 + a * 0.17, 0.06, 0.24 + b * 0.15], [0.05 + a * 0.11, 0.74, 0.24 + b * 0.1], 0.032); for (const b of [-1, 1]) k.bar('roofkit', [0.05 - 0.15, 0.3, 0.24 + b * 0.135], [0.05 + 0.15, 0.3, 0.24 + b * 0.135], 0.022); // the seller's high stool: seat at 0.77 (crowd's pose leans from it onto the counter)
    k.col = [0.2, 0.22, 0.2]; k.box('paint', -0.75, -0.45, CT + 0.05, CT + 0.17, z1 - 0.45, z1 - 0.25, []);
    // the side shutters, hinged at the front corners and swung open, their inner faces hung with magazines
    for (const sx of [-1, 1] as const) {
      const hx = sx > 0 ? x1 : x0, sw = 0.8, y0 = CT - 0.05, y1 = H - 0.1, ang = sx * 0.35; // swung ~110° open, angled forward
      const ex = hx + sx * Math.cos(ang) * sw, ez = z1 + Math.sin(Math.abs(ang)) * sw;
      k.col = G; k.grime = 0.8;
      const bot: [number, number, number][] = [[hx, y0, z1], [ex, y0, ez]], top: [number, number, number][] = [[hx, y1, z1], [ex, y1, ez]];
      k.strip('paint', bot, top); k.strip('paint', bot, top, true);
      // magazines on the face that looks forward and out
      const nx = -(ez - z1) / sw * sx, nz = (ex - hx) / sw * sx; void nx; void nz;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        const lean = (((t * 13) % 7) - 3) * 0.004, f0 = 0.022 + c * 0.242 + ((t * 5) % 3) * 0.004, f1 = f0 + 0.232, yy = y1 - 0.42 - r * 0.33 + ((t * 11) % 4) * 0.004, o = 0.006 + (c % 2) * 0.004 + r * 0.004, /* side by side, so that every title reads; each a little askew */ P = (f: number, y: number): P3 => [hx + (ex - hx) * f, y + (f - f0) * lean * 4, z1 + (ez - z1) * f + o];
        hang(k, sx > 0 ? [P(f0, yy), P(f1, yy), P(f1, yy + 0.36), P(f0, yy + 0.36)] : [P(f1, yy), P(f0, yy), P(f0, yy + 0.36), P(f1, yy + 0.36)], [0, 0, 1], cover(t), old(t), lod === 0 && t % 5 === 2 ? 0.26 : 0, lod === 0 ? 0.007 + (t % 4) * 0.002 : 0); t++;
      }
    }
    // a line of magazines hung on clips across the opening
    k.col = PAINT.steel; k.grime = 0.5; k.bar('paint', [x0 + 0.05, H - 0.2, z1 - 0.02], [x1 - 0.05, H - 0.2, z1 - 0.02], 0.008);
    for (let c = 0; c < 8; c++) { const mx = x0 + 0.12 + c * 0.3; mag(mx, H - 0.56, z1 - 0.01, t++); if (lod === 0) { k.col = [0.6, 0.5, 0.35]; k.box('paint', mx + 0.1, mx + 0.14, H - 0.25, H - 0.17, z1 - 0.03, z1 + 0.005, []); } }
    // tin signs on the outside: back and both sides
    plate(k, 9, x0 + 0.5, 0.5, 1.0, 1.5, z0 - 0.03, -1);
    // bills pasted over one another on the back and both sides, the last ones torn; the city's permit plate riveted by the back's edge
    pasted(k, (s, y, o) => [-s, y, z0 - 0.016 - o], [0, 0, -1], W, lod === 0 ? 13 : 9, 1); pasted(k, (s, y, o) => [x1 + 0.016 + o, y, -s], [1, 0, 0], D, lod === 0 ? 7 : 5, 2); pasted(k, (s, y, o) => [x0 - 0.016 - o, y, s], [-1, 0, 0], D, lod === 0 ? 7 : 5, 3);
    print(k, [[-0.93, 1.9, z0 - 0.02], [-1.19, 1.9, z0 - 0.02], [-1.19, 2.03, z0 - 0.02], [-0.93, 2.03, z0 - 0.02]], [0, 0, -1], [864, 272, 1024, 352], 0.8);
    // front pages hung over the counter's front, headline out
    { const p0 = k.buf('papers').uv.length;
      for (let i = 0; i < 6; i++) { const a = x0 + 0.1 + i * 0.41, q = (i * 3 + 1) % 4; print(k, [[a, 0.5, z1 + 0.024], [a + 0.37, 0.5, z1 + 0.024], [a + 0.37, 0.865, z1 + 0.024], [a, 0.865, z1 + 0.024]], [0, 0, 1], [q * 256 + 1, 1, q * 256 + 255, 253], 0.86); }
      inLight('papers', p0); }
    // on the counter's back half: candy, gum and cigars in their open boxes, the change dish, a transistor radio with its aerial out
    k.col = Gd; k.grime = 0.8; for (const [a, b] of [[-1.2, -0.27], [0.37, 1.12]]) k.box('paint', a, b, CT + 0.05, CT + 0.17, z1 - 0.31, z1 - 0.135, ['bottom']); // a step to show them over the papers
    const y = CT + 0.17, zb = z1 - 0.145, goods: [number, number, P3, number][] = [[-1.18, 0.2, [0.45, 0.33, 0.06], 0], [-0.95, 0.2, [0.42, 0.41, 0.37], 1], [-0.72, 0.18, [0.03, 0.075, 0.045], 2], [0.62, 0.24, [0.16, 0.035, 0.03], 4], [0.9, 0.2, [0.38, 0.13, 0.035], 3]]; // the box's color; which candy (papers.py)
    for (const [gx, gw, box, m] of goods) {
      const lid: [number, number, number, number] = m === 4 ? [864.5, 448.5, 959.5, 479.5] : [864.5 + (m % 2) * 80, 352.5 + (m >> 1) * 48, 943.5 + (m % 2) * 80, 399.5 + (m >> 1) * 48], wrap: [number, number, number, number] = [864.5 + (m % 2) * 48, 480.5 + (m >> 1) * 16, 911.5 + (m % 2) * 48, 495.5 + (m >> 1) * 16], f = (n: number) => Math.abs(Math.sin(m * 17.3 + n * 5.9) * 43758.5) % 1;
      k.grime = 0.9; k.col = box; k.box('roofkit', gx, gx + gw, y, y + 0.032, zb - 0.13, zb, ['bottom', 'top']); k.col = box.map((v) => v * 0.35) as P3; k.poly('roofkit', [[gx, y + 0.006, zb], [gx + gw, y + 0.006, zb], [gx + gw, y + 0.006, zb - 0.13], [gx, y + 0.006, zb - 0.13]], [0, 1, 0]);
      print(k, [[gx, y + 0.032, zb - 0.131], [gx + gw, y + 0.032, zb - 0.131], [gx + gw, y + 0.138, zb - 0.155], [gx, y + 0.138, zb - 0.155]], [0, 0.22, 0.97], lid, 0.86); k.col = box; k.poly('roofkit', [[gx + gw, y + 0.032, zb - 0.133], [gx, y + 0.032, zb - 0.133], [gx, y + 0.138, zb - 0.157], [gx + gw, y + 0.138, zb - 0.157]], [0, -0.2, -0.97]);
      print(k, [[gx + 0.004, y + 0.003, zb + 0.001], [gx + gw - 0.004, y + 0.003, zb + 0.001], [gx + gw - 0.004, y + 0.03, zb + 0.001], [gx + 0.004, y + 0.03, zb + 0.001]], [0, 0, 1], m === 4 ? [870, 455, 954, 468] : wrap, 0.82);
      const n = lod === 0 ? (m === 4 ? 8 : m === 1 ? 7 : 5) : 2, w = (gw - 0.014) / n;
      for (let i = 0; i < n; i++) { if (lod === 0 && f(i) < 0.14) continue; const a = gx + 0.007 + i * w, top = y + 0.03 + f(i + 20) * 0.008, z = zb - 0.008 - f(i + 30) * 0.008, back = zb - 0.12;
        if (m === 4) { k.col = [0.1 + f(i + 40) * 0.05, 0.05 + f(i + 40) * 0.02, 0.025]; k.grime = 1; k.lathe('roofkit', [a + w / 2, y + 0.022, back], [0, 0, 1], [[0.006, 0], [w * 0.46, 0.012], [w * 0.46, 0.09], [0.004, 0.108]], lod === 0 ? 8 : 5, [true, true]); k.col = [0.36, 0.05, 0.03]; if (lod === 0) k.lathe('roofkit', [a + w / 2, y + 0.022, back + 0.06], [0, 0, 1], [[w * 0.475, 0], [w * 0.475, 0.014]], 8, [false, false]); continue; }
        // lying with its name along: on its side, seen from above and from the front
        const b = a + w - 0.003, uv: [number, number][] = [[wrap[0], wrap[3]], [wrap[2], wrap[3]], [wrap[2], wrap[1]], [wrap[0], wrap[1]]].map(([p, q]) => [p / 1024, 1 - q / 1024]); let g = 0; const v = 0.8 + f(i + 50) * 0.13; k.rgb = [v, v, v]; k.uvMap = () => uv[g++ % 4]; k.poly('papers', [[a, top, back], [a, top, z], [b, top, z], [b, top, back]].map((q) => q as P3), [0, 1, 0]); k.rgb = null; k.uvMap = null; k.col = box.map((c) => c * 0.8) as P3; k.poly('roofkit', [[a, y + 0.008, z], [b, y + 0.008, z], [b, top, z], [a, top, z]], [0, 0, 1]); }
    }
    k.col = [0.3, 0.31, 0.31]; k.lathe('paint', [0.47, y, zb - 0.02], UP, [[0.05, 0], [0.085, 0.018], [0.08, 0.018], [0.045, 0.004]], lod === 0 ? 14 : 8, [false, true]); if (lod === 0) { k.col = [0.34, 0.33, 0.3]; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.012 + i * 0.005; k.lathe('paint', [0.47 + Math.cos(a) * r, y + 0.005 + (i % 3) * 0.002, zb - 0.02 + Math.sin(a) * r], UP, [[0.011, 0], [0.011, 0.002]], 7, [false, true]); } }
    { const a = -0.48, b = -0.3, z = zb - 0.1; k.col = [0.4, 0.37, 0.3]; k.box('roofkit', a, b, y, y + 0.115, z - 0.045, z, ['bottom']); k.col = [0.035, 0.035, 0.035]; k.box('roofkit', a + 0.01, a + 0.105, y + 0.012, y + 0.103, z, z + 0.002, ['back']); k.col = [0.55, 0.53, 0.45]; k.box('roofkit', a + 0.115, b - 0.01, y + 0.07, y + 0.1, z, z + 0.002, ['back']); k.col = [0.3, 0.05, 0.04]; k.lathe('roofkit', [b - 0.035, y + 0.036, z], [0, 0, 1], [[0.018, 0], [0.018, 0.012]], 9, [false, true]); k.col = PAINT.steel; k.bar('paint', [a + 0.015, y + 0.11, z - 0.03], [a - 0.13, y + 0.42, z - 0.05], 0.004); }
    // forty thousand elbows: along the counter's lip the green is worn thin to an older, darker green, then to brown primer, bare steel only at the very edge
    if (lod === 0) for (let i = 0; i < 26; i++) { const f = (n: number) => Math.abs(Math.sin(i * 12.9 + n * 4.1) * 43758.5) % 1, a = x0 + (i / 26) * W + f(1) * 0.07, l = 0.03 + f(2) * f(2) * 0.15, zf = z1 + 0.2806, T = CT + 0.0503, e = Math.min(x1 + 0.02, a + l), deep = 0.004 + f(4) * 0.012;
      for (const [q, c] of [[1, [0.06, 0.085, 0.066]], [0.6, [0.085, 0.052, 0.036]], [0.24, [0.15, 0.143, 0.13]]] as [number, P3][]) { const m = (a + e) / 2, h2 = ((e - a) / 2) * (0.55 + 0.45 * q), n = 6, lift = (1 - q) * 0.0006, D = (u: number, s: number) => deep * q * (0.55 + 0.45 * Math.sin(u * 5 + i * s)) * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)); k.col = c; k.grime = 1;
        const at = (u: number) => m - h2 + 2 * h2 * u, us = Array.from({ length: n + 1 }, (_, v) => v / n); k.poly('paint', [[m, T, zf + lift], ...us.map((u): P3 => [at(u), T - D(u, 1.3) - 0.0004, zf + lift])], [0, 0, 1]); k.poly('paint', [[m, T + lift, zf], ...us.map((u): P3 => [at(1 - u), T + lift, zf - D(1 - u, 2.1) * 1.6 - 0.0004])], [0, 1, 0]); } }
    // the fixture under the front of the roof: white enamel, two tubes, one end cap gray with age (its light: streets/standLight.ts)
    { const { half, y, z } = TUBES; k.col = [0.5, 0.49, 0.44]; k.grime = 1; k.box('roofkit', -half - 0.05, half + 0.05, y + 0.035, y + 0.085, z - 0.07, z + 0.07, ['top']); k.box('roofkit', -half - 0.05, -half, y - 0.03, y + 0.035, z - 0.06, z + 0.06, []); k.box('roofkit', half, half + 0.05, y - 0.03, y + 0.035, z - 0.06, z + 0.06, []);
      for (const s of [-0.032, 0.032]) glowTube(k, -half, half, y, z + s, 0.019, lod === 0 ? 8 : 5); }
    // the seller's lamp: a bulb in a tin shade on its cord from the awning. What prints at full white here hangs in its light (nodes.ts, standLamp)
    k.col = [0.03, 0.03, 0.03]; k.bar('paint', [0.15, H - 0.05, z1 + 0.18], [0.15, H - 0.24, z1 + 0.18], 0.008); k.col = [0.05, 0.13, 0.08]; k.lathe('paint', [0.15, H - 0.33, z1 + 0.18], UP, [[0.13, 0], [0.11, 0.03], [0.04, 0.09], [0.025, 0.11]], lod === 0 ? 16 : 9, [false, true]);
    for (const a of [0, Math.PI / 2]) { const c = Math.cos(a) * 0.032, s = Math.sin(a) * 0.032, q: [number, number, number][] = [[0.15 - c, H - 0.37, z1 + 0.18 - s], [0.15 + c, H - 0.37, z1 + 0.18 + s], [0.15 + c, H - 0.3, z1 + 0.18 + s], [0.15 - c, H - 0.3, z1 + 0.18 - s]]; print(k, q, [-s, 0, c], [968, 456, 1016, 504], 1); print(k, [q[1], q[0], q[3], q[2]], [s, 0, -c], [968, 456, 1016, 504], 1); }
    k.f = { ...k.f }; // side tins: a plate on each side wall facing out (local ±x): built in a turned frame
    const F = k.f;
    for (const [sx, t2] of [[-1, 10], [1, 13]] as const) {
      // frame whose +z is local ±x
      const tx = F.tx, tz = F.tz, nx2 = F.nx, nz2 = F.nz;
      const ox = F.ox + tx * (sx > 0 ? x1 : x0) * 1, oz = F.oz + tz * (sx > 0 ? x1 : x0);
      k.f = { ox, oy: F.oy, oz, tx: sx > 0 ? -nx2 : nx2, tz: sx > 0 ? -nz2 : nz2, nx: sx * tx, nz: sx * tz };
      plate(k, t2, 0, 0.55, 1.05, 1.6, 0.003, 1);
      k.f = F;
    }
  } else {
    plate(k, 9, x0 + 0.5, 0.5, 1.0, 1.5, z0 - 0.002, -1);
    // Low (iPhone): the same read in a dozen tris, no new texture or draw: one quad on the back wall showing a 4 × 2
    // block of the magazine atlas, and each side shutter swung open with a 2 × 2 block on its face
    const block = (q: [number, number, number][], u0: number, u1: number, v0: number, v1: number) => {
      k.rgb = [1, 1, 1]; let i = 0; const uv: [number, number][] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      k.uvMap = () => uv[i++ % 4]; k.poly('papers', q, [0, 0, 1]); k.rgb = null; k.uvMap = null;
    };
    block([[x0 + 0.08, CT + 0.1, z0 + 0.06], [x1 - 0.08, CT + 0.1, z0 + 0.06], [x1 - 0.08, H - 0.12, z0 + 0.06], [x0 + 0.08, H - 0.12, z0 + 0.06]], 0, 1, 0, 0.5);
    for (const sx of [-1, 1] as const) {
      const hx = sx > 0 ? x1 : x0, ex = hx + sx * 0.75, ez = z1 + 0.27, y0 = CT - 0.05, y1 = H - 0.1;
      k.col = G; k.grime = 0.8; k.strip('paint', [[hx, y0, z1], [ex, y0, ez]], [[hx, y1, z1], [ex, y1, ez]]); k.strip('paint', [[hx, y0, z1], [ex, y0, ez]], [[hx, y1, z1], [ex, y1, ez]], true); k.col = null;
      const P = (f: number, y: number): [number, number, number] => [hx + (ex - hx) * f, y, z1 + (ez - z1) * f + 0.012];
      const q: [number, number, number][] = sx > 0 ? [P(0.05, y0 + 0.08), P(0.95, y0 + 0.08), P(0.95, y1 - 0.08), P(0.05, y1 - 0.08)] : [P(0.95, y0 + 0.08), P(0.05, y0 + 0.08), P(0.05, y1 - 0.08), P(0.95, y1 - 0.08)];
      block(q, sx > 0 ? 0 : 0.5, sx > 0 ? 0.5 : 1, 0, 0.5);
    }
  }
  // a milk-crate stool and a tied bundle of tomorrow's papers on the sidewalk
  if (lod < 2) {
    const c = [x1 + 0.25, x1 + 0.58, z1 - 0.2, z1 + 0.13], cx = (c[0] + c[1]) / 2, cz = (c[2] + c[3]) / 2; k.col = [0.36, 0.1, 0.06]; k.grime = 0.6; k.box('paint', c[0], c[1], 0, 0.28, c[2], c[3], ['bottom']);
    if (lod === 0) { k.col = [0.035, 0.02, 0.018]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a = -0.145 + i * 0.076, y = 0.035 + j * 0.08; k.box('paint', cx + a, cx + a + 0.06, y, y + 0.06, c[2] - 0.001, c[3] + 0.001, ['bottom', 'top']); k.box('paint', c[0] - 0.001, c[1] + 0.001, y, y + 0.06, cz + a, cz + a + 0.06, ['bottom', 'top']); } }
    k.col = [0.26, 0.17, 0.09]; k.box('roofkit', c[0] + 0.02, c[1] - 0.03, 0.28, 0.29, c[2] + 0.03, c[3] - 0.01, ['bottom']); // a flap of carton to sit on
    const F0 = k.f, bx = x0 - 0.42; k.f = { ...F0, ox: F0.ox + F0.tx * bx + F0.nx * (z1 + 0.05), oz: F0.oz + F0.tz * bx + F0.nz * (z1 + 0.05) }; bundles(k, lod, 0); k.f = F0;
  } else { const { half, y, z } = TUBES; k.rgb = [1, 1, 1]; k.uvMap = () => [0.969, 0.531]; k.poly('papers', [[-half, y, z - 0.05], [half, y, z - 0.05], [half, y - 0.02, z + 0.05], [-half, y - 0.02, z + 0.05]], [0, -1, 0]); k.poly('papers', [[-half, y - 0.02, z + 0.05], [half, y - 0.02, z + 0.05], [half, y + 0.03, z + 0.05], [-half, y + 0.03, z + 0.05]], [0, 0, 1]); k.rgb = null; k.uvMap = null; }
  for (const [m, from] of before) inLight(m, from);
  k.col = null; k.grime = 1;
}

/** 1974 NYC street paint (linear albedo; the 'paint' material chips it to primer and rust). PLAUSIBLE colours. */
const PAINT = {
  hydrant: [0.024, 0.024, 0.025] as [number, number, number], // black barrel and caps under a silver-gray dome: photograph of 1974, Sixth Avenue at Herald Square (docs/refs/streets.md)
  hydrantDome: [0.36, 0.36, 0.34] as [number, number, number], // aluminum paint, dulled
  mail: [0.06, 0.13, 0.32] as [number, number, number], // USPS blue (the 1971 scheme)
  alarm: [0.48, 0.05, 0.035] as [number, number, number], // FDNY red
  alarmGlobe: [0.95, 0.55, 0.22] as [number, number, number],
  meterHead: [0.36, 0.37, 0.36] as [number, number, number],
  post: [0.12, 0.13, 0.12] as [number, number, number],
  transit: [0.06, 0.16, 0.1] as [number, number, number], // subway railing and lamp green
  steel: [0.55, 0.56, 0.55] as [number, number, number],
  black: [0.03, 0.03, 0.03] as [number, number, number],
};
const UP: [number, number, number] = [0, 1, 0];
/** a piece of the papers atlas, given by its pixels [left, top, right, bottom], on a quad (left foot, right foot, right head, left head) or on the
 *  same quad with its right head torn off */
export function print(k: Kit, q: [number, number, number][], n: [number, number, number], px: [number, number, number, number], tone: number, torn = 0) {
  const [a, b, c, d] = q, mid = (p: number[], r: number[], t: number) => p.map((v, i) => v + (r[i] - v) * t) as [number, number, number], U = (x: number, y: number) => [(px[0] + (px[2] - px[0]) * x) / 1024, 1 - (px[3] + (px[1] - px[3]) * y) / 1024] as [number, number];
  const pts = torn ? [a, b, mid(b, c, 1 - torn), mid(d, c, 1 - torn * 0.8), d] : q, uv = torn ? [U(0, 0), U(1, 0), U(1, 1 - torn), U(1 - torn * 0.8, 1), U(0, 1)] : [U(0, 0), U(1, 0), U(1, 1), U(0, 1)]; let i = 0;
  k.rgb = [tone, tone, tone * 0.97]; k.uvMap = () => uv[i++ % uv.length]; k.poly('papers', pts, n); k.rgb = null; k.uvMap = null;
}
/** a magazine that has hung a while: `fade` bleached by the sun (0 to 1, the shader reads it), its lower right corner curled forward by `curl` of its width */
function hang(k: Kit, q: [number, number, number][], n: [number, number, number], px: [number, number, number, number], fade: number, curl: number, bow = 0) {
  if (bow) { // close by: a sheaf of paper that sags between its clip and its foot, one corner rolling up
    const seg = 4, rows = 5, V = (u: number, v: number): [number, number, number] => { const e = u * (1 - v), out = bow * Math.sin(v * 2.9 + 0.12) * (0.75 + 0.5 * u) + (curl ? 0.09 * Math.pow(Math.max(0, u + (1 - v) - 1.45), 1.7) : 0); return [0, 1, 2].map((i) => q[0][i] * (1 - u) * (1 - v) + q[1][i] * e + q[2][i] * u * v + q[3][i] * (1 - u) * v + n[i] * out) as [number, number, number]; };
    let i = 0; k.rgb = [1, 1 - fade, 1]; k.uvMap = () => { const c = i % (seg + 1), r = Math.floor(i / (seg + 1)); i++; return [(px[2] + (px[0] - px[2]) * (c / seg)) / 1024, 1 - (px[3] + (px[1] - px[3]) * (r / rows)) / 1024]; };
    k.skin('papers', (u, v) => V(1 - u, v), seg, rows); k.rgb = null; k.uvMap = null; return;
  }
  const [a, b, c, d] = q, mid = (p: number[], r: number[], t: number) => p.map((v, i) => v + (r[i] - v) * t) as [number, number, number], U = (x: number, y: number) => [(px[0] + (px[2] - px[0]) * x) / 1024, 1 - (px[3] + (px[1] - px[3]) * y) / 1024] as [number, number];
  const put = (pts: [number, number, number][], uv: [number, number][], m: [number, number, number]) => { let i = 0; k.rgb = [1, 1 - fade, 1]; k.uvMap = () => uv[i++ % uv.length]; k.poly('papers', pts, m); k.rgb = null; k.uvMap = null; };
  if (!curl) { put(q, [U(0, 0), U(1, 0), U(1, 1), U(0, 1)], n); return; }
  const foot = mid(a, b, 1 - curl), edge = mid(b, c, curl * 0.8), w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), in1 = mid(b, mid(a, c, 0.5), curl * 0.5), tip = in1.map((v, i) => v + n[i] * w * curl * 0.5) as [number, number, number];
  put([a, foot, edge, c, d], [U(0, 0), U(1 - curl, 0), U(1, curl * 0.8), U(1, 1), U(0, 1)], n);
  const s = (i: 0 | 1 | 2) => (b[i] - a[i]) / w, m: [number, number, number] = [n[0] * 0.8 - s(0) * 0.45, n[1] * 0.8 + 0.4, n[2] * 0.8 - s(2) * 0.45], l = Math.hypot(...m); put([foot, tip, edge], [U(1 - curl, 0), U(1, 0), U(1, curl * 0.8)], [m[0] / l, m[1] / l, m[2] / l]);
}
/** wall bills on a side `wide` across; at(s, y, off) with s to the right as one reads it */
export function pasted(k: Kit, at: (s: number, y: number, off: number) => [number, number, number], n: [number, number, number], wide: number, count: number, seed: number) {
  const r = (i: number) => { const v = Math.sin(seed * 91.7 + i * 47.3) * 43758.5; return v - Math.floor(v); }, w = 0.31, h = 0.48, across = Math.max(3, Math.floor((wide - 0.1) / 0.36));
  for (let i = 0; i < count; i++) { const col = i % across, row = Math.floor(i / across), s = Math.max(-wide / 2 + w / 2 + 0.05, Math.min(wide / 2 - w / 2 - 0.05, -wide / 2 + (wide * (col + 0.5)) / across + (r(i) - 0.5) * 0.14)), y = (row % 2 ? 0.46 : 1.13) + r(i + 30) * 0.12, t = (r(i + 60) - 0.5) * 0.1, /* clear of the counter's edge at 1.0 to 1.05 */ c = Math.cos(t), z = Math.sin(t), P = (a: number, b: number) => at(s + a * c - b * z, y + (row % 2 ? 0.93 : 1) * h / 2 + a * z + b * c, 0.001 + i * 0.0009), k0 = (i * 5 + seed * 2 + Math.floor(r(i + 90) * 2)) % 6;
    print(k, [P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)], n, [k0 * 144 + 1, 273, k0 * 144 + 143, 495], 0.62 + r(i + 120) * 0.25, r(i + 150) < 0.45 ? 0.16 + r(i + 180) * 0.4 : 0); }
}
/** an atlas plate (propsigns.png tile k, 4×4) facing local +z (dir 1) or −z (dir −1), centred at s, from y0 to y1, at depth d */
function plate(k: Kit, t: number, s: number, w: number, y0: number, y1: number, d: number, dir: 1 | -1 = 1, band: [number, number] = [0, 1]) {
  const u0 = (t % 4) / 4, a = s - w / 2, b = s + w / 2, vb = 1 - (Math.floor(t / 4) + 1) / 4, v0 = vb + band[0] * 0.25, vs = (band[1] - band[0]) * 0.25;
  k.rgb = [1, 1, 1];
  if (dir > 0) { k.uvMap = (x, y) => [u0 + ((x - a) / w) * 0.25, v0 + ((y - y0) / (y1 - y0)) * vs]; k.poly('propsigns', [[a, y0, d], [b, y0, d], [b, y1, d], [a, y1, d]], [0, 0, 1]); }
  else { k.uvMap = (x, y) => [u0 + ((b - x) / w) * 0.25, v0 + ((y - y0) / (y1 - y0)) * vs]; k.poly('propsigns', [[b, y0, d], [a, y0, d], [a, y1, d], [b, y1, d]], [0, 0, -1]); }
  k.rgb = null; k.uvMap = null;
}
/** a sphere by lathe (globes, finials) */
const ball = (r: number, n = 8): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (i / n); return [Math.sin(a) * r, r - Math.cos(a) * r] as [number, number]; });

/** The squat NYC hydrant, turned: flanged base, barrel with a drain ring, bonnet, dome, pentagon nut; two hose
 *  nozzles and the big pumper outlet to the street, each with a capped, chained cap. */
/** `open`: the front cap off and hanging on its chain, the wrench left on the nut (for a street scene; the water is weather's) */
export function hydrant(k: Kit, lod: 0 | 1 | 2, _seed = 0, open = false) {
  const seg = lod === 2 ? 6 : lod === 1 ? 8 : 18;
  k.col = PAINT.hydrant; k.grime = 0.8;
  k.lathe('paint', [0, 0, 0], UP, [[0.19, 0], [0.19, 0.035], [0.15, 0.05], [0.135, 0.08], [0.135, 0.12], [0.145, 0.13], [0.145, 0.15], [0.128, 0.165], [0.122, 0.52], [0.15, 0.535], [0.162, 0.56], [0.162, 0.578]], seg, [true, false]);
  k.col = PAINT.hydrantDome; k.lathe('paint', [0, 0, 0], UP, [[0.162, 0.578], [0.162, 0.6], [0.14, 0.615], [0.12, 0.66], [0.08, 0.705], [0.04, 0.72]], seg, [false, true]);
  k.grime = 0.9; k.lathe('paint', [0, 0.72, 0], UP, [[0.034, 0], [0.034, 0.055], [0.022, 0.07]], 5, [false, true]); // operating nut
  if (lod < 2) {
    for (const sx of [-1, 1] as const) {
      k.col = PAINT.hydrant; k.lathe('paint', [sx * 0.11, 0.4, 0], [sx, 0, 0], [[0.055, 0], [0.055, 0.07], [0.065, 0.075], [0.065, 0.09]], seg, [false, false]);
      k.col = PAINT.hydrant; k.lathe('paint', [sx * 0.2, 0.4, 0], [sx, 0, 0], [[0.07, 0], [0.07, 0.045], [0.06, 0.055], [0.03, 0.06]], lod === 0 ? 6 : seg, [true, true]); // hex-ish cap
      if (lod === 0) { k.col = PAINT.post; k.bar('paint', [sx * 0.23, 0.36, 0.04], [sx * 0.14, 0.33, 0.12], 0.008); }
    }
    k.col = PAINT.hydrant; k.lathe('paint', [0, 0.36, 0.1], [0, 0, 1], [[0.075, 0], [0.075, 0.08], [0.09, 0.085], [0.09, 0.1]], seg, [false, false]);
    const cap = (at: [number, number, number], ax: [number, number, number]) => { k.col = PAINT.hydrant; k.lathe('paint', at, ax, [[0.095, 0], [0.095, 0.05], [0.08, 0.065], [0.035, 0.07]], lod === 0 ? 6 : seg, [true, true]); };
    if (!open) cap([0, 0.36, 0.2], [0, 0, 1]);
    else {
      k.col = [0.02, 0.02, 0.02]; k.lathe('paint', [0, 0.36, 0.196], [0, 0, 1], [[0.074, 0], [0, 0.001]], seg, [false, false]); // the bore
      cap([0.13, 0.1, 0.17], [0.55, 0.1, 0.83]); k.col = PAINT.post; const c: [number, number, number][] = [[0.07, 0.31, 0.16], [0.1, 0.25, 0.175], [0.115, 0.19, 0.18], [0.13, 0.17, 0.19]]; for (let i = 0; i < 3; i++) k.bar('paint', c[i], c[i + 1], 0.009);
      k.col = [0.16, 0.15, 0.14]; k.grime = 0.9; k.bar('paint', [-0.03, 0.765, 0], [0.36, 0.775, 0.1], 0.022); k.box('paint', -0.05, 0.05, 0.735, 0.785, -0.05, 0.05, []);
    }
  }
  k.col = null; k.grime = 1;
}

export function trash(k: Kit, lod: 0 | 1 | 2) {
  const r0 = 0.22, r1 = 0.29, h = 0.82, n = lod === 0 ? 20 : lod === 1 ? 12 : 0;
  k.grime = 0.8;
  if (lod === 2) { k.cyl('wire', 0, 0, 0, h, r0, r1, 10, [true, false]); k.grime = 1; return; }
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; k.bar('wire', [Math.cos(a) * r0, 0.02, Math.sin(a) * r0], [Math.cos(a) * r1, h, Math.sin(a) * r1], 0.008); }
  for (const [y, r] of [[0.03, r0], [h * 0.5, (r0 + r1) / 2], [h, r1]] as const) {
    const N = 16; for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2; k.bar('wire', [Math.cos(a0) * r, y, Math.sin(a0) * r], [Math.cos(a1) * r, y, Math.sin(a1) * r], y === h ? 0.022 : 0.012); }
  }
  k.cyl('wire', 0, 0, 0.0, 0.02, r0, r0, 12, [false, true]); // bottom plate
  // litter: crumpled paper and a carton inside, a bag poking over the rim
  if (lod === 0) { k.grime = 1; k.box('papers', -0.12, 0.1, 0.02, 0.5, -0.1, 0.12, ['bottom']); k.box('papers', -0.05, 0.16, 0.5, 0.86, -0.15, 0.05, ['bottom']); }
  k.grime = 1;
}

export function mailbox(k: Kit, lod: 0 | 1 | 2) {
  const w = 0.5, d = 0.45, h = 1.05;
  k.grime = 0.85; k.col = PAINT.mail;
  if (lod < 2) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box('paint', sx * (w / 2 - 0.05) - 0.025, sx * (w / 2 - 0.05) + 0.025, 0, 0.14, sz * (d / 2 - 0.05) - 0.025, sz * (d / 2 - 0.05) + 0.025, ['bottom'], 0.8, 0.45); // legs
  k.box('paint', -w / 2, w / 2, 0.14, h, -d / 2, d / 2, [], 0.9, 0.6);
  if (lod < 2) k.box('paint', -w / 2 - 0.012, w / 2 + 0.012, 0.14, 0.2, -d / 2 - 0.012, d / 2 + 0.012, ['top', 'bottom'], 0.6, 0.5); // base band
  // domed top: a half cylinder along x
  const N = lod === 2 ? 4 : 10, arc: [number, number, number][] = [], arcB: [number, number, number][] = [];
  for (let i = 0; i <= N; i++) { const a = Math.PI * (1 - i / N); arc.push([-w / 2, h + Math.sin(a) * d * 0.5 * 0.6, Math.cos(a) * d / 2]); arcB.push([w / 2, h + Math.sin(a) * d * 0.5 * 0.6, Math.cos(a) * d / 2]); }
  k.grime = 0.95; k.strip('paint', arcB, arc);
  k.poly('paint', arc.slice().reverse(), [-1, 0, 0]); k.poly('paint', arcB, [1, 0, 0]);
  if (lod < 2) { // pull-down chute with a handle, a pickup-times plate
    k.grime = 0.7; k.box('paint', -0.17, 0.17, h - 0.24, h - 0.05, d / 2, d / 2 + 0.045, ['back']);
    k.col = PAINT.steel; k.grime = 0.8; k.bar('paint', [-0.08, h - 0.08, d / 2 + 0.06], [0.08, h - 0.08, d / 2 + 0.06], 0.018);
    k.col = [0.75, 0.74, 0.7]; k.wall('paint', -0.12, 0.12, 0.55, 0.72, d / 2 + 0.002);
  }
  k.col = null; k.grime = 1;
}

/** The single-head 1970s parking meter: a steel post, a grey cast housing with a domed glass window over the dial
 *  (one in six shows the red VIOLATION flag), a coin slot and a crank. */
export function meter(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  if (lod === 2) { // iPhone: a bar and a block (76 of them in the slice)
    k.col = PAINT.post; k.grime = 0.7; k.bar('paint', [0, 0, 0], [0, 1.1, 0], 0.065);
    k.col = PAINT.meterHead; k.grime = 0.85; k.box('paint', -0.1, 0.1, 1.1, 1.38, -0.08, 0.08, ['bottom']); k.col = null; k.grime = 1; return;
  }
  const seg = 10;
  k.col = PAINT.post; k.grime = 0.7;
  k.lathe('paint', [0, 0, 0], UP, [[0.045, 0], [0.045, 0.04], [0.032, 0.06], [0.032, 1.05], [0.045, 1.08], [0.045, 1.1]], seg, [false, true]);
  k.col = PAINT.meterHead; k.grime = 0.85;
  // housing: a squat drum on its side (axis along z), a hood on top
  k.lathe('paint', [0, 1.26, -0.08], [0, 0, 1], [[0.0, 0], [0.11, 0], [0.12, 0.02], [0.12, 0.14], [0.11, 0.16], [0, 0.16]], lod === 1 ? 10 : 16, [false, false]);
  k.box('paint', -0.07, 0.07, 1.1, 1.2, -0.06, 0.06, ['bottom']);
  if (lod < 2) {
    const t = (seed % 6) === 0 ? 6 : 5;
    plate(k, t, 0, 0.19, 1.165, 1.355, 0.081, 1); plate(k, t, 0, 0.19, 1.165, 1.355, -0.081, -1);
    k.col = PAINT.black; k.box('paint', -0.035, 0.035, 1.16, 1.175, 0.07, 0.085, ['back']); // coin slot
    k.col = PAINT.steel; k.bar('paint', [0.11, 1.2, 0.02], [0.17, 1.2, 0.02], 0.016); // crank
  }
  k.col = null; k.grime = 1;
}

/** The FDNY street alarm pedestal (the box the game uses as a call box): a fluted red column on a flared foot,
 *  the alarm box with its door (EMERGENCY: FIRE · POLICE), and the lamp column with an amber globe on top. */
export function callbox(k: Kit, lod: 0 | 1 | 2) {
  const seg = lod === 2 ? 8 : 14;
  k.col = PAINT.alarm; k.grime = 0.75;
  k.lathe('paint', [0, 0, 0], UP, [[0.17, 0], [0.17, 0.05], [0.13, 0.09], [0.1, 0.16], [0.085, 0.24], [0.085, 0.9], [0.1, 0.93], [0.1, 0.96]], seg, [false, true]);
  k.grime = 0.9;
  k.box('paint', -0.17, 0.17, 0.96, 1.42, -0.12, 0.12, ['bottom']); // the box
  const N = lod === 2 ? 3 : 8, A: [number, number, number][] = [], B: [number, number, number][] = [];
  for (let i = 0; i <= N; i++) { const a = Math.PI * (1 - i / N); A.push([-0.17, 1.42 + Math.sin(a) * 0.07, Math.cos(a) * 0.12]); B.push([0.17, 1.42 + Math.sin(a) * 0.07, Math.cos(a) * 0.12]); }
  k.strip('paint', B, A); k.poly('paint', A.slice().reverse(), [-1, 0, 0]); k.poly('paint', B, [1, 0, 0]);
  if (lod < 2) plate(k, 4, 0, 0.28, 1.0, 1.38, 0.121, 1);
  // lamp column and globe
  k.lathe('paint', [0, 1.49, 0], UP, [[0.035, 0], [0.03, 0.5], [0.05, 0.53], [0.05, 0.56]], seg, [false, true]);
  k.col = PAINT.alarmGlobe; k.grime = 1; k.lathe('globe', [0, 2.05, 0], UP, ball(0.09, lod === 2 ? 4 : 8), seg, [false, false]);
  k.col = PAINT.alarm; k.grime = 0.8; k.lathe('paint', [0, 2.23, 0], UP, [[0.04, 0], [0.012, 0.06]], seg, [true, true]);
  k.col = null; k.grime = 1;
}

/** The open pedestal payphone of the 1970s street: a post, a brushed-steel hood with two splayed wings, a TELEPHONE
 *  header, the set (black body, handset in the cradle, armoured cord) and a directory shelf. */
export function payphone(k: Kit, lod: 0 | 1 | 2) {
  k.col = PAINT.post; k.grime = 0.7;
  k.lathe('paint', [0, 0, -0.18], UP, [[0.07, 0], [0.07, 0.04], [0.05, 0.07], [0.05, 1.0]], lod === 2 ? 6 : 10, [false, true]);
  k.col = PAINT.steel; k.grime = 0.85;
  k.box('paint', -0.36, 0.36, 0.95, 2.05, -0.26, -0.22, []); // back
  for (const sx of [-1, 1] as const) { // splayed wings, 0.5 deep
    const x0 = sx * 0.36, x1 = sx * 0.5, z0 = -0.24, z1 = 0.26, y0 = 0.95, y1 = 2.05;
    const bot: [number, number, number][] = [[x0, y0, z0], [x1, y0, z1]], top: [number, number, number][] = [[x0, y1, z0], [x1, y1, z1]];
    k.strip('paint', bot, top); k.strip('paint', bot, top, true); // both faces, normals from the geometry
  }
  k.box('paint', -0.52, 0.52, 2.05, 2.3, -0.27, 0.28, []); // header
  plate(k, 2, 0, 0.9, 2.08, 2.27, 0.281, 1, [0.33, 0.72]);
  if (lod < 2) {
    k.col = PAINT.black; k.grime = 1;
    k.box('paint', -0.12, 0.12, 1.25, 1.75, -0.22, -0.1, ['back']); // set body
    k.box('paint', -0.16, -0.12, 1.42, 1.7, -0.2, -0.07, ['back']); // handset in the cradle
    k.col = PAINT.steel; k.box('paint', -0.05, 0.08, 1.6, 1.68, -0.099, -0.095, ['back']); // dial plate
    k.col = PAINT.black; k.bar('paint', [-0.14, 1.42, -0.1], [-0.08, 1.2, -0.08], 0.02); k.bar('paint', [-0.08, 1.2, -0.08], [0.0, 1.3, -0.1], 0.02); // cord
    k.col = PAINT.steel; k.grime = 0.7; k.box('paint', -0.34, 0.34, 1.05, 1.09, -0.22, 0.06, ['back']); // directory shelf
  }
  k.col = null; k.grime = 1;
}

/** Bus stop: a pole with the red-on-white plate, both faces. */
export function busstop(k: Kit, lod: 0 | 1 | 2) {
  k.col = PAINT.post; k.grime = 0.75;
  k.lathe('paint', [0, 0, 0], UP, [[0.04, 0], [0.04, 0.05], [0.032, 0.07], [0.032, 3.0], [0.02, 3.03]], lod === 2 ? 6 : 10, [false, true]);
  k.col = [0.75, 0.74, 0.7]; k.box('paint', -0.24, 0.24, 2.1, 2.72, 0.04, 0.05, []);
  plate(k, 3, 0, 0.46, 2.12, 2.7, 0.051, 1); plate(k, 3, 0, 0.46, 2.12, 2.7, 0.039, -1);
  k.col = null; k.grime = 1;
}

/** A subway stair entrance (no kiosk): a green cast-iron railing round three sides of the stair well, two lamp posts
 *  with globes at the open end, enamel plates (SUBWAY / BMT 23 STREET). Local: the stair descends along −z from the
 *  open end at z = +L/2; the well is W across. The well itself is a dark plate on the sidewalk until engine cuts the
 *  ground (ENGINE_REQUESTS #7). */
export function subway(k: Kit, lod: 0 | 1 | 2) {
  const W = 1.7, L = 4.6, x0 = -W / 2 - 0.05, x1 = W / 2 + 0.05, z0 = -L / 2, z1 = L / 2, H = 1.0;
  // the well (contract with engine 7b: engine cuts the 1.7 × 4.6 m rect from the sidewalk and adds the colliders):
  // 14 risers of 0.19 m with 0.28 m treads, the top nosing at the open end z = +2.3, the last riser at z = −1.34;
  // a landing at y = −2.66 from there to the closed end z = −2.3; tiled side and end walls down to the landing.
  // Under the ground plane, so nothing shows until the cut lands.
  const hw = W / 2, R = STAIR.rise, T = STAIR.tread, N = STAIR.risers, yB = -R * N, zL = z1 - (N - 1) * T;
  // well surfaces use the 'well' material: paint × grime, plus an after-dusk warm glow by distance to the nearest
  // caged bulb (uv.x, metres): the bulbs' light baked in, no real lights (engine 7b)
  const bulbs: [number, number, number][] = [[-hw + 0.02, -0.25, (z1 + zL) / 2], [-hw + 0.02, yB + 2.0, (zL + z0) / 2]];
  // uv.x = metres to the nearest bulb (the glow); uv.y = the along-surface coordinate for the shader's tile grid and tread
  // wear: local z on the side walls, local x on the end wall and on the treads (across the stair: worn in the middle)
  // plain (untiled) surfaces: treads, risers, the base course; flagged by +100 on uv.y
  let alongZ = false, plain = true;
  k.uvMap = (sx, y, d) => [Math.min(...bulbs.map(([bx, by, bz]) => Math.hypot(sx - bx, y - by, d - bz))), (alongZ ? d : sx) + (plain ? 100 : 0)];
  k.col = [0.36, 0.35, 0.33]; k.grime = 0.6;
  for (let i = 0; i < N; i++) {
    const zf = z1 - i * T, yt = -R * (i + 1); // riser i drops from −R·i to −R·(i+1) at zf; its tread runs back to zf − T
    // step definition (board 6b): the riser darker than the tread and darkest at its foot (grime per corner: bl, br, tr,
    // tl); on the tread, dirt banks up at the back against the next riser, the front by the nosing is scuffed cleaner
    // daylight from the street opening: the top of the flight bright, the landing dim (no light: baked in the grime)
    const day = 1 - 0.42 * (i / (N - 1)), dr = (g: number[]) => g.map((v) => v * day);
    k.poly('well', [[-hw, yt, zf], [hw, yt, zf], [hw, yt + R, zf], [-hw, yt + R, zf]], [0, 0, 1], dr([0.3, 0.3, 0.46, 0.46])); // riser faces up the stair (+z)
    const zb = i === N - 1 ? z0 : zf - T, last = i === N - 1;
    k.poly('well', [[-hw, yt, zf], [hw, yt, zf], [hw, yt, zb], [-hw, yt, zb]], [0, 1, 0], last ? 0.6 * day : dr([0.72, 0.72, 0.5, 0.5])); // tread (the last one is the landing)
    // grime banked into the tread-riser corner: a strip at the back of the tread, darkest against the riser
    if (!last && lod < 2) k.poly('well', [[-hw, yt + 0.0015, zb + 0.08], [hw, yt + 0.0015, zb + 0.08], [hw, yt + 0.0015, zb], [-hw, yt + 0.0015, zb]], [0, 1, 0], dr([0.5, 0.5, 0.16, 0.16]));
    if (lod === 2) { const um: Kit["uvMap"] = k.uvMap; k.uvMap = null; k.col = [0.66, 0.64, 0.6]; k.box('nosing', -hw, hw, yt - 0.014, yt + 0.004, zf - 0.075, zf + 0.006, ['back', 'bottom', 'left', 'right']); k.col = [0.36, 0.35, 0.33]; k.uvMap = um; } // Low: the bright nosing alone
    if (lod < 2) { const um: Kit["uvMap"] = k.uvMap; k.uvMap = null; k.col = [0.66, 0.64, 0.6]; k.box('nosing', -hw, hw, yt - 0.014, yt + 0.004, zf - 0.075, zf + 0.006, ['back', 'bottom']); k.col = [0.16, 0.15, 0.14]; k.box('paint', -hw + 0.12, hw - 0.12, yt + 0.004, yt + 0.006, zf - 0.055, zf - 0.02, ['back', 'bottom']); k.col = [0.36, 0.35, 0.33]; k.uvMap = um; } // worn-bright steel nosing with an abrasive strip on it
  }
  // side and end walls: cream tile, dirtier toward the bottom
  k.col = [0.93, 0.93, 0.9]; // white glazed tile
  // a grid (a column per step, rows at fixed heights over the stair line) so the grime can carry: daylight falling off
  // from the street opening to the landing, a darker band rubbed by hands and shoulders 0.65–1.2 m over the nosings,
  // and the dirtier foot
  const ys = (z: number) => Math.max(yB, Math.min(0, -R * (z1 - z) / T));
  const dayW = (y: number, z: number) => (0.42 + 0.58 * Math.pow(Math.max(0, 1 + y / -yB), 0.8)) * (0.82 + 0.18 * (z - z0) / L);
  const rub = (h: number) => (h > 0.62 && h < 1.22 ? 0.78 : h < 0.3 ? 0.86 : 1);
  const G = (y: number, z: number) => 0.8 * dayW(y, z) * rub(y - ys(z));
  const cols = lod === 2 ? [z1, zL, z0] : [...Array.from({ length: N }, (_, i) => z1 - i * T), (zL + z0) / 2, z0];
  const rel = [0, 0.3, 0.62, 0.64, 1.2, 1.22, 1.3];
  alongZ = true; plain = false;
  for (const sx of [-1, 1] as const) {
    for (let c = 0; c + 1 < cols.length; c++) {
      const za = cols[c], zb2 = cols[c + 1];
      const levels = (z: number) => { const l = [yB, ...rel.map((h) => ys(z) + h), 0].map((y) => Math.max(yB, Math.min(0, y))); for (let j = 1; j < l.length; j++) l[j] = Math.max(l[j], l[j - 1]); return l; };
      const la = levels(za), lb = levels(zb2);
      for (let j = 0; j + 1 < la.length; j++) {
        if (la[j + 1] - la[j] < 1e-4 && lb[j + 1] - lb[j] < 1e-4) continue;
        const q: [number, number, number][] = sx < 0 ? [[-hw, la[j], za], [-hw, lb[j], zb2], [-hw, lb[j + 1], zb2], [-hw, la[j + 1], za]] : [[hw, lb[j], zb2], [hw, la[j], za], [hw, la[j + 1], za], [hw, lb[j + 1], zb2]];
        k.poly('well', q, [-sx, 0, 0], q.map(([, y, z]) => G(y, z)));
      }
    }
  }
  alongZ = false;
  { const ye = [yB, yB + 0.3, yB + 0.62, yB + 0.64, yB + 1.2, yB + 1.22, 0]; for (let j = 0; j + 1 < ye.length; j++) k.poly('well', [[-hw, ye[j], z0], [hw, ye[j], z0], [hw, ye[j + 1], z0], [-hw, ye[j + 1], z0]], [0, 0, 1], [ye[j], ye[j], ye[j + 1], ye[j + 1]].map((y) => G(y, z0))); }
  // 1974 (DOCUMERICA 548271): subwaygraf atlas, 4 × 4 cells of 256: 0–3 single tags (hand-drawn strokes), 4 poster,
  // 5 BMT sign, 6 NO SMOKING, 7 EXIT arrow; rows 2 and 3 are seamless 4:1 bands of dense small tags. Every decal is
  // level (world up): side walls get u to the viewer's right (−z on the left wall, +z on the right)
  {
    const um0 = k.uvMap; k.col = [1, 1, 1];
    const quad = (sx: -1 | 0 | 1, c0: number, c1: number, y0: number, y1: number, uv: (t: number, v: number) => [number, number], g: number) => {
      k.grime = g;
      if (sx === 0) { k.uvMap = (x, y) => uv((x - c0) / (c1 - c0), (y - y0) / (y1 - y0)); k.poly('subwaygraf', [[c0, y0, z0 + 0.006], [c1, y0, z0 + 0.006], [c1, y1, z0 + 0.006], [c0, y1, z0 + 0.006]], [0, 0, 1]); return; }
      const xw = sx * (hw - 0.006); // c0 < c1 in z
      k.uvMap = (_x, y, d) => uv(sx < 0 ? (c1 - d) / (c1 - c0) : (d - c0) / (c1 - c0), (y - y0) / (y1 - y0));
      k.poly('subwaygraf', sx < 0 ? [[xw, y0, c1], [xw, y0, c0], [xw, y1, c0], [xw, y1, c1]] : [[xw, y0, c0], [xw, y0, c1], [xw, y1, c1], [xw, y1, c0]], [-sx, 0, 0]);
    };
    const cellUV = (cell: number) => (t: number, v: number): [number, number] => [(cell % 4) / 4 + t * 0.25, 1 - (Math.floor(cell / 4) + 1) / 4 + v * 0.25];
    // the dense tag layer: level 0.55 m bands in 1.1 m columns stepping down with the stair (rows 2 and 3, 2.2 m period),
    // on every tier: on Low this is the wall's whole tag-and-grime layer
    const band = (row: 2 | 3, sx: -1 | 1, za: number, zb4: number, h: number, phase: number) => {
      const zm = (za + zb4) / 2, y0 = Math.max(yB + 0.25, ys(zm) + h), y1 = Math.min(-0.05, y0 + 0.55);
      if (y1 - y0 < 0.2) return;
      const u0 = phase, u1 = phase + (zb4 - za) / 2.2; // stays inside 0..1: the atlas is clamped, not repeated
      quad(sx, za, zb4, y0, y1, (t, v) => [u0 + (u1 - u0) * t, 1 - (row + 1) / 4 + v * 0.25 * ((y1 - y0) / 0.55)], G(y0, zm) * 1.1);
    };
    for (const sx of [-1, 1] as const) {
      const step = 1.1;
      for (let z = z0 + 0.05, i = 0; z < z1 - 0.3; z += step, i++) {
        const za = z, zb4 = Math.min(z1 - 0.2, z + step);
        band(sx < 0 ? 2 : 3, sx, za, zb4, 0.32, ((i + (sx < 0 ? 0 : 1)) % 2) * 0.5);
        band(sx < 0 ? 3 : 2, sx, za, zb4, 0.9, ((i + (sx < 0 ? 1 : 0)) % 2) * 0.5);
        band(sx < 0 ? 2 : 3, sx, za, zb4, 1.5, ((i + 1) % 2) * 0.5); // above the green course: small tags up to ~2 m (reference density)
        // DOCUMERICA 548271 runs to ~2.6-3 m: a fourth, sparser band (every other column) for the reach-up pieces
        if (i % 2 === (sx < 0 ? 0 : 1)) band(sx < 0 ? 3 : 2, sx, za, zb4, 2.1, 0.25);
      }
    }
    quad(0, -hw + 0.05, hw - 0.05, yB + 0.3, yB + 0.3 + 0.42, (t, v) => [0.1 + t * 0.7, 1 - 3 / 4 + v * 0.25], G(yB + 0.5, z0) * 1.1);
    if (lod < 2) {
      // the few large pieces, the poster, the enamel signs, the EXIT arrow
      const one = (cell: number, sx: -1 | 0 | 1, c: number, h: number, w: number) => {
        const y0 = sx === 0 ? yB + h : Math.min(ys(c) + h, -0.04 - w); quad(sx, c - w / 2, c + w / 2, y0, y0 + w, cellUV(cell), G(y0, sx === 0 ? z0 : c) * 1.15);
      };
      // the thin single tags only (the fat spray and bubble cells 0 and 3 read as stickers: oversight)
      one(4, -1, -0.4, 1.0, 0.48); one(1, -1, -1.85, 0.55, 0.5);
      one(2, 1, 0.6, 1.0, 0.5); one(7, 1, -1.8, 1.35, 0.4);
      one(5, 0, -0.35, 1.62, 0.5); one(6, 0, 0.45, 0.95, 0.36);
    }
    k.uvMap = um0; k.grime = 0.8;
  }
  // a dark base course along the foot of both side walls, following the stair line, and across the end wall
  k.col = [0.16, 0.15, 0.14]; k.grime = 0.8;
  for (const sx of [-1, 1] as const) {
    const foot: [number, number, number][] = [], cap: [number, number, number][] = [];
    for (let i = 0; i <= N; i++) { const zz = i === N ? z0 : z1 - i * T, yy = i === 0 ? 0 : -R * Math.min(i, N); foot.push([sx * (hw - 0.003), yy, zz]); cap.push([sx * (hw - 0.003), yy + 0.22, zz]); }
    alongZ = true; plain = true; k.strip('well', foot, cap); k.strip('well', foot, cap, true);
  }
  alongZ = false; plain = true; k.poly('well', [[-hw, yB, z0 + 0.003], [hw, yB, z0 + 0.003], [hw, yB + 0.22, z0 + 0.003], [-hw, yB + 0.22, z0 + 0.003]], [0, 0, 1]);
  // a dark green accent band 1.3–1.45 m over the nosings (the period stations' coloured course), following the stair
  // line and level along the landing; plain (no tile grid)
  k.col = [0.08, 0.24, 0.16]; k.grime = 0.85; plain = true;
  for (const sx of [-1, 1] as const) {
    const lo: [number, number, number][] = [], hi: [number, number, number][] = [];
    for (let i = 0; i <= N; i++) { const zz = i === N ? z0 : z1 - i * T, yy = -R * Math.min(i, N); if (yy + 1.3 > -0.02) continue; lo.push([sx * (hw - 0.004), yy + 1.3, zz]); hi.push([sx * (hw - 0.004), Math.min(-0.01, yy + 1.45), zz]); }
    if (lo.length > 1) { alongZ = true; k.strip('well', lo, hi); k.strip('well', lo, hi, true); }
  }
  alongZ = false; k.poly('well', [[-hw, yB + 1.3, z0 + 0.004], [hw, yB + 1.3, z0 + 0.004], [hw, yB + 1.45, z0 + 0.004], [-hw, yB + 1.45, z0 + 0.004]], [0, 0, 1]);
  // the landing: a cast-iron drain grate along the end wall, a crumpled paper, a coffee cup
  k.uvMap = null;
  if (lod < 2) {
    // cast-iron drain grate: a dark slot under a frame and cross bars (geometry, so it reads at any angle)
    k.col = [0.03, 0.03, 0.03]; k.grime = 1; k.poly('paint', [[-hw + 0.05, yB + 0.001, z0 + 0.2], [hw - 0.05, yB + 0.001, z0 + 0.2], [hw - 0.05, yB + 0.001, z0 + 0.03], [-hw + 0.05, yB + 0.001, z0 + 0.03]], [0, 1, 0]);
    k.grime = 0.7; k.box('vault', -hw + 0.05, hw - 0.05, yB, yB + 0.014, z0 + 0.03, z0 + 0.05, ['bottom']); k.box('vault', -hw + 0.05, hw - 0.05, yB, yB + 0.014, z0 + 0.18, z0 + 0.2, ['bottom']);
    const nb = lod === 0 ? 30 : 15, gw = (W - 0.1) / nb;
    for (let b = 0; b < nb; b++) { const xb = -hw + 0.05 + (b + 0.5) * gw; k.box('vault', xb - gw * 0.22, xb + gw * 0.22, yB, yB + 0.014, z0 + 0.05, z0 + 0.18, ['bottom', 'back', 'front']); }
    k.col = [0.82, 0.8, 0.72]; k.grime = 0.9; k.lathe('paint', [0.3, yB, z0 + 0.55], [0.3, 0.2, 0.93], [[0.035, 0], [0.045, 0.1]], 8, [true, false]); // cup on its side
    k.col = [0.74, 0.72, 0.65]; k.grime = 0.85; k.lathe('paint', [-0.35, yB, z0 + 0.5], [0.2, 1, 0.1], [[0.0, 0], [0.07, 0.015], [0.09, 0.04], [0.06, 0.075], [0.075, 0.09], [0.02, 0.11]], 7, [false, true]); // crumpled newspaper: an off-white wad (the atlas box read as a black cube on 6b)
  }
  k.uvMap = (sx, y, d) => [Math.min(...bulbs.map(([bx, by, bz]) => Math.hypot(sx - bx, y - by, d - bz))), (alongZ ? d : sx) + (plain ? 100 : 0)];
  k.col = [0.72, 0.7, 0.62];
  k.uvMap = null;
  { // handrails on every tier (Low: 4-sided tube, 2 brackets; oversight: missing rails on iPhone read as a regression), 0.85 m over the nosings: a newel post at the top (just inside the rim), a return to the end wall at the landing
    // 1.5 in. steel pipe on wall brackets, polished on top by hands ('rail'), a level run and return at the landing
    const zt = z1 - 0.3, yt = -R * (0.3 / T) + 0.85, zb = zL, yb2 = yB + 0.85, pr = 0.022, ps = lod === 0 ? 10 : lod === 1 ? 6 : 4;
    const pipe = (a: [number, number, number], b: [number, number, number]) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); k.lathe('rail', a, [d[0] / l, d[1] / l, d[2] / l], [[pr, 0], [pr, l]], ps, [false, false]); };
    for (const sx of [-1, 1]) {
      const x = sx * (hw - 0.07), xw = sx * (hw - 0.002);
      k.col = [0.42, 0.41, 0.39]; k.grime = 1;
      pipe([x, yt, zt], [x, yb2, zb]); pipe([x, yb2, zb], [x, yb2, z0 + 0.07]); pipe([x, yb2, z0 + 0.07], [xw, yb2, z0 + 0.07]);
      k.col = [0.1, 0.1, 0.09]; k.grime = 0.8;
      const nbk = lod === 2 ? 1 : 4; for (let b = 0; b <= nbk; b++) { const t = b / nbk, zz = zt + (zb - zt) * t, yy = yt + (yb2 - yt) * t; k.bar('paint', [xw, yy - 0.07, zz], [x, yy - 0.025, zz], 0.018); k.box('paint', Math.min(xw, xw - sx * 0.012), Math.max(xw, xw - sx * 0.012), yy - 0.12, yy - 0.02, zz - 0.04, zz + 0.04, []); } // arm and wall plate
    }
  }
  // caged bulbs on the side walls, one at mid-flight and one over the landing (period stairwells were lit; without them
  // the well reads as a black void from the street). 'globe' glass: lit after dusk, a faint glow by day
  k.col = [1.0, 0.85, 0.6]; k.grime = 1;
  for (const [zz, yy] of [[(z1 + zL) / 2, -0.25], [(zL + z0) / 2, yB + 2.0]] as const) {
    k.col = [1.0, 0.85, 0.6]; k.lathe('globe', [-hw + 0.02, yy, zz], [1, 0, 0], [[0.04, 0], [0.045, 0.03], [0.032, 0.07], [0.0, 0.08]], lod === 2 ? 6 : 10, [true, false]); // a 40 W lamp, 9 cm
    if (lod < 2) { // wire cage: six ribs from the wall plate over the lamp, two rings
      k.col = [0.12, 0.11, 0.1];
      for (let c = 0; c < 6; c++) { const a = (c / 6) * Math.PI * 2; k.bar('paint', [-hw + 0.005, yy + Math.cos(a) * 0.065, zz + Math.sin(a) * 0.065], [-hw + 0.11, yy + Math.cos(a) * 0.02, zz + Math.sin(a) * 0.02], 0.006); }
      for (const [xo, rr] of [[0.04, 0.06], [0.085, 0.04]] as const) k.lathe('paint', [-hw + xo, yy, zz], [1, 0, 0], [[rr, 0], [rr, 0.008]], 10, [false, false]);
      k.box('paint', -hw, -hw + 0.012, yy - 0.08, yy + 0.08, zz - 0.08, zz + 0.08, ['back']); // wall plate
    }
    // the glow halo on the tile round the lamp (additive; strong after dusk, faint by day)
    k.rgb = [1, 0, 0]; k.uvMap = (_s, y2, d2) => [d2 - zz, y2 - yy];
    k.poly('halo', [[-hw + 0.004, yy - 0.45, zz + 0.45], [-hw + 0.004, yy - 0.45, zz - 0.45], [-hw + 0.004, yy + 0.45, zz - 0.45], [-hw + 0.004, yy + 0.45, zz + 0.45]], [1, 0, 0]);
    k.rgb = null; k.uvMap = null;
  }
  k.col = [1.0, 0.85, 0.6];
  k.col = [0.62, 0.6, 0.52];
  void zL;
  // until engine's sidewalk cut is in (setSubwayCut(true)), a dark plate stands in for the opening at ground level
  if (!subwayCut) { k.col = [0.04, 0.04, 0.04]; k.grime = 1; k.poly('paint', [[x0, 0.006, z1], [x1, 0.006, z1], [x1, 0.006, z0], [x0, 0.006, z0]], [0, 1, 0]); }
  // railings: long sides and the closed end
  k.col = PAINT.transit; k.grime = 0.85;
  const runs: [[number, number], [number, number]][] = [[[x0, z1], [x0, z0]], [[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]]];
  for (const [[ax, az], [bx, bz]] of runs) {
    const len = Math.hypot(bx - ax, bz - az), posts = Math.max(2, Math.round(len / 1.15) + 1);
    k.bar('paint', [ax, H, az], [bx, H, bz], 0.05); k.bar('paint', [ax, 0.12, az], [bx, 0.12, bz], 0.03);
    for (let i = 0; i < posts; i++) { const t = i / (posts - 1), x = ax + (bx - ax) * t, z = az + (bz - az) * t; k.bar('paint', [x, 0, z], [x, H + 0.02, z], 0.06); if (lod === 0) k.lathe('paint', [x, H + 0.02, z], UP, ball(0.04, 6), 8, [false, false]); }
    if (lod === 0) { const pk = Math.floor(len / 0.13); for (let i = 1; i < pk; i++) { const t = i / pk; k.bar('paint', [ax + (bx - ax) * t, 0.12, az + (bz - az) * t], [ax + (bx - ax) * t, H, az + (bz - az) * t], 0.016); } }
  }
  // lamp posts at the open end, globes, plates on the closed end facing out and over the open end
  for (const sx of [-1, 1] as const) {
    const x = sx > 0 ? x1 : x0;
    k.col = PAINT.transit; k.grime = 0.8;
    k.lathe('paint', [x, 0, z1], UP, [[0.08, 0], [0.08, 0.06], [0.05, 0.1], [0.045, 2.2], [0.07, 2.25], [0.07, 2.3]], lod === 2 ? 6 : 10, [false, true]);
    k.col = [0.2, 0.65, 0.35]; k.grime = 1; k.lathe('globe', [x, 2.3, z1], UP, ball(0.15, lod === 2 ? 4 : 8), lod === 2 ? 8 : 14, [false, false]);
  }
  k.col = PAINT.transit; k.grime = 0.85; k.box('paint', x0, x1, 1.75, 2.15, z1 - 0.02, z1 + 0.02, []);
  plate(k, 0, 0, W - 0.1, 1.77, 2.13, z1 + 0.021, 1, [0.3, 0.72]); plate(k, 1, 0, 0.9, 1.77, 2.13, z1 - 0.021, -1, [0.12, 0.88]);
  plate(k, 0, 0, 0.5, 0.4, 0.9, z0 - 0.04, -1);
  k.col = null; k.grime = 1;
}

/** The slice's subway entrances: the 23rd Street BMT station's stairs at Broadway & 23rd (OSM entrance nodes;
 *  1974 positions PLAUSIBLE), [x, z, yaw] with local +z (the open end) toward the corner. */
/** BMT stair profile shared with engine's cut and colliders (request 7b): risers, rise (m), tread (m); the top nosing at
 *  local z = +2.3, the last riser at z = +2.3 − (risers − 1)·tread = −1.34, the landing at y = −risers·rise = −2.66. */
/** engine sets this once the sidewalk holes are cut (request 7b), so the stand-in plate over the well goes */
let subwayCut = false;
export function setSubwayCut(on: boolean) { subwayCut = on; }
export const STAIR = { risers: 14, rise: 0.19, tread: 0.28, width: 1.7, length: 4.6 };
export const SLICE_SUBWAYS: [number, number, number][] = [[40.4, -43.6, 1.578 + Math.PI], [47.4, -17.4, 1.578 + Math.PI]];
// dropped: [27.0, -53.5, 0.284], the OSM node lands inside Broadway's carriageway (engine 7b: its hole cut the roadway)
/** Distance (m) from a world point to the nearest subway stair footprint (the 1.7 × 4.6 m well plus its 5 cm railing);
 *  0 inside. Placement rule (oversight): benches and other furniture ≥ 1.2 m from it, nothing inside. */
export function stairClearance(x: number, z: number): number {
  let best = Infinity;
  for (const [sx, sz, yaw] of SLICE_SUBWAYS) {
    const c = Math.cos(yaw), s = Math.sin(yaw), dx = x - sx, dz = z - sz, lx = dx * c - dz * s, lz = dx * s + dz * c;
    best = Math.min(best, Math.hypot(Math.max(0, Math.abs(lx) - 0.9), Math.max(0, Math.abs(lz) - 2.35)));
  }
  return best;
}

/** the galvanized can: streets/canKit.ts */
export { trashcan };

/** Black plastic garbage bags heaped at the curb (2 to 4): slack, folded, sagging on their own weight, the neck twisted and tied. */
export function bags(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const n = lod === 2 ? 2 : 2 + (seed % 3), seg = lod === 2 ? 7 : lod === 1 ? 22 : 40, rows = lod === 2 ? 0 : lod === 1 ? 8 : 16;
  k.grime = 1;
  const BAGC: [number, number, number][] = [[0.045, 0.048, 0.046], [0.04, 0.056, 0.044], [0.07, 0.07, 0.071], [0.052, 0.05, 0.047]]; // black-green, green, grey, dull black
  for (let i = 0; i < n; i++) {
    k.col = BAGC[(seed + i * 3) % 4];
    const a = i * 2.1 + seed, r = 0.24 + ((seed + i * 3) % 4) * 0.03, x = Math.cos(a) * 0.3 * (i ? 1 : 0), z = Math.sin(a) * 0.25 * (i ? 1 : 0);
    const h = r * (1.75 + ((i + seed) % 3) * 0.28), y0 = i === n - 1 && n > 2 ? 0.17 : 0;
    const tl = 0.18 + ((seed + i) % 3) * 0.12, ax0: [number, number, number] = [Math.sin(a * 1.7) * tl, 1, Math.cos(a * 1.3) * tl], al = Math.hypot(...ax0); // slumped, each its own way
    if (lod === 2) { k.lathe('bag', [x, y0, z], [ax0[0] / al, ax0[1] / al, ax0[2] / al], [[r * 0.94, 0], [r * 1.04, h * 0.2], [r * 0.8, h * 0.58], [r * 0.12, h * 0.94], [r * 0.34, h + 0.12]], seg, [false, false]); continue; }
    // a slack skin: broad bulges from what is inside, folds that gather toward the tie
    const q = seed * 7.3 + i * 4.1, P = (u: number, v: number): [number, number, number] => {
      const tv = Math.min(1, v / 0.86), tail = Math.max(0, (v - 0.86) / 0.14), t = tv * tv * (3 - 2 * tv), w = u * Math.PI * 2, neck = Math.max(0, (v - 0.55) / 0.31), body = v < 0.3 ? 0.93 + 0.13 * Math.sin((v / 0.3) * Math.PI / 2) : tail ? 0.09 + 0.36 * tail : 1.06 * Math.cos(((v - 0.3) / 0.56) * 1.5) ** 0.8; // tied, with a ruffled tail; it sits on its own weight: widest just over the ground
      const bulge = 1 + 0.12 * Math.sin(w * 2 + q) + 0.09 * Math.sin(w * 3 - q * 1.7 + v * 4) + 0.07 * Math.sin(w * 5 + q * 2.3 + v * 9), pleat = (f: number, o: number) => Math.asin(Math.sin(w * f + o)) / 1.571, slack = v > 0.12 && v < 0.86 ? Math.min(1, (v - 0.12) * 4) * Math.min(1, (0.9 - v) * 5) : 0, fold = 1 + (tail ? 0.42 * tail * pleat(5, q) : Math.pow(neck, 0.8) * (0.2 * pleat(9, q + v * 1.5) + 0.12 * pleat(14, q * 2 - v * 2))) - slack * (0.13 * Math.pow(Math.max(0, Math.cos(w * 1.5 + q * 1.3 + v * 1.6)), 14) + 0.09 * Math.pow(Math.max(0, Math.cos(w * 2.5 - q + v * 2.7)), 20)) /* creases that run from the knot down between two bulges */, R = r * body * bulge * fold;
      const y = h * t + tail * (0.15 + 0.05 * Math.sin(w * 2 + q) + 0.025 * Math.sin(w * 5 + q)); return [x + Math.cos(w) * R + (ax0[0] / al) * y, Math.max(0.002, y0 + y * (ax0[1] / al)), z + Math.sin(w) * R + (ax0[2] / al) * y]; };
    k.skin('bag', (u, v) => P(u, Math.min(0.86, v * 0.86)), seg, rows - 1); k.skin('bag', (u, v) => P(u, 0.861 + v * 0.139), seg, 1); // the tail apart: its shading breaks at the tie
  }
  k.col = null;
}

const CARD: [number, number, number][] = [[0.36, 0.25, 0.14], [0.3, 0.2, 0.11], [0.42, 0.31, 0.19]];
/** Shop cartons put out at the curb: one or two boxes with their flaps open, a third on its side, and a sheaf of flattened ones. */
export function cartons(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const f0 = k.f, h = (i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };
  const at = (x: number, z: number, r: number) => { const c = Math.cos(r), s = Math.sin(r); k.f = { ox: f0.ox + f0.tx * x + f0.nx * z, oy: f0.oy, oz: f0.oz + f0.tz * x + f0.nz * z, tx: f0.tx * c - f0.nx * s, tz: f0.tz * c - f0.nz * s, nx: f0.tx * s + f0.nx * c, nz: f0.tz * s + f0.nz * c }; };
  const n = 1 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const w = 0.2 + h(i) * 0.1, d = 0.16 + h(i + 5) * 0.08, t = 0.26 + h(i + 9) * 0.2; at((i - (n - 1) / 2) * 0.52, (h(i + 3) - 0.5) * 0.14, (h(i + 7) - 0.5) * 0.9);
    k.col = CARD[(seed + i) % 3]; k.grime = 1; k.box('roofkit', -w, w, 0, t, -d, d, ['top', 'bottom'], 1, 0.72);
    k.col = [0.07, 0.05, 0.03]; k.poly('roofkit', [[-w, t - 0.05, d], [w, t - 0.05, d], [w, t - 0.05, -d], [-w, t - 0.05, -d]], [0, 1, 0]); // the dark inside
    k.col = CARD[(seed + i) % 3];
    if (lod < 2) for (const sd of [-1, 1]) { const o = 0.07 + h(i + sd + 11) * 0.09; for (const nl of [1, -1]) { const q: [number, number, number][] = [[-w, t, sd * d], [w, t, sd * d], [w, t + 0.08, sd * (d + o)], [-w, t + 0.08, sd * (d + o)]]; k.poly('roofkit', sd * nl > 0 ? q : [...q].reverse(), [0, nl * 0.6, -sd * nl * 0.8]); } } // flaps
    if (lod === 0) { k.col = [0.5, 0.42, 0.27]; k.wall('roofkit', -0.03, 0.03, 0.02, t, d + 0.002); } // packing tape
  }
  // flattened ones, leaning on the pile
  at(n * 0.26 + 0.1, -0.02, 0.35 + h(20)); k.col = CARD[(seed + 1) % 3]; for (let i = 0; i < (lod === 0 ? 4 : 2); i++) k.box('roofkit', -0.3 + i * 0.015, 0.28 - i * 0.02, 0, 0.5 - i * 0.05, 0.03 * i, 0.03 * i + 0.012, ['bottom'], 1, 0.7);
  k.f = f0; k.col = null; k.grime = 1;
}
/** Yesterday's newspapers tied with string for the paper drive: one to three bundles, a front page up. */
export function bundles(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const n = 1 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const cx = i === 2 ? 0.02 : (i - (Math.min(n, 2) - 1) / 2) * 0.42, y0 = i === 2 ? 0.2 : 0, t = 0.17 + ((seed + i * 5) % 4) * 0.02, w = 0.17, d = 0.125;
    k.col = [0.5, 0.47, 0.39]; k.grime = 0.95; k.box('roofkit', cx - w, cx + w, y0, y0 + t, -d, d, ['top', 'bottom'], 1, 0.7);
    if (lod === 0) { k.col = [0.33, 0.31, 0.26]; for (let q = 1; q < 6; q++) k.box('roofkit', cx - w - 0.001, cx + w + 0.001, y0 + (t * q) / 6, y0 + (t * q) / 6 + 0.003, -d - 0.001, d + 0.001, ['top', 'bottom']); }
    const [u0, v0] = tile((seed + i * 3) % 4); k.col = null; k.rgb = [0.8, 0.78, 0.72]; k.uvMap = (s, _y, dd) => [u0 + ((s - cx + w) / (2 * w)) * 0.25, v0 + ((d - dd) / (2 * d)) * 0.25];
    k.poly('papers', [[cx - w, y0 + t, d], [cx + w, y0 + t, d], [cx + w, y0 + t, -d], [cx - w, y0 + t, -d]], [0, 1, 0]); k.rgb = null; k.uvMap = null;
    if (lod < 2) { k.col = [0.55, 0.48, 0.34]; k.box('roofkit', cx - 0.006, cx + 0.006, y0, y0 + t + 0.005, -d - 0.005, d + 0.005, ['bottom']); k.box('roofkit', cx - w - 0.005, cx + w + 0.005, y0, y0 + t + 0.005, -0.006, 0.006, ['bottom']); }
  }
  k.col = null; k.grime = 1;
}
/** Slatted wooden produce crates, stacked, the top one tipped open. */
export function crates(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const n = 1 + (seed % 3), w = 0.25, d = 0.17, t = 0.24;
  for (let i = 0; i < n; i++) {
    const x = i === 2 ? 0.05 : i * 0.56 - (Math.min(n, 2) - 1) * 0.28, y = i === 2 ? t : 0; k.grime = 0.95;
    const c = 0.8 + ((seed * 3 + i) % 4) * 0.1; k.col = [0.34 * c, 0.25 * c, 0.15 * c];
    if (lod === 2) { k.box('roofkit', x - w, x + w, y, y + t, -d, d, ['bottom'], 1, 0.7); continue; }
    for (const sx of [-1, 1]) k.box('roofkit', x + sx * w - 0.012, x + sx * w + 0.012, y, y + t, -d, d, ['bottom'], 1, 0.75);
    for (const q of [0.0, 0.085, 0.17]) for (const sz of [-1, 1]) k.box('roofkit', x - w, x + w, y + q, y + q + 0.065, sz * d - 0.006, sz * d + 0.006, ['left', 'right']);
    k.col = [0.1, 0.075, 0.05]; k.poly('roofkit', [[x - w, y + 0.02, d], [x + w, y + 0.02, d], [x + w, y + 0.02, -d], [x - w, y + 0.02, -d]], [0, 1, 0]);
  }
  k.col = null; k.grime = 1;
}

/** The Madison Square Park bench: three cast-iron end frames (bars), green-painted oak slats, three on the seat and
 *  two on the back, 1.8 m long. Local: the sitter faces +z. */
export function bench(k: Kit, lod: 0 | 1 | 2) {
  const L = 1.8, IRON = PAINT.black, SLAT: [number, number, number] = [0.07, 0.19, 0.1];
  k.col = IRON; k.grime = 0.55; // dirtier iron at the feet and joints
  for (const x of lod === 2 ? [-L / 2 + 0.08, L / 2 - 0.08] : [-L / 2 + 0.08, 0, L / 2 - 0.08]) {
    k.bar('paint', [x, 0, 0.22], [x, 0.44, 0.18], 0.04); k.bar('paint', [x, 0, -0.22], [x, 0.44, -0.2], 0.04); // legs
    k.bar('paint', [x, 0.42, 0.26], [x, 0.42, -0.26], 0.04); // seat bearer
    k.bar('paint', [x, 0.42, -0.24], [x, 0.86, -0.36], 0.035); // back upright, raked
    if (lod < 2) k.bar('paint', [x, 0.12, 0.2], [x, 0.12, -0.2], 0.025);
    if (lod < 2) { // soil-dark feet and the grimy joint where the bearer meets the legs
      const c0: typeof k.col = k.col, g0 = k.grime; k.col = [0.028, 0.03, 0.026]; k.grime = 0.6;
      for (const fz of [0.22, -0.22]) k.bar('paint', [x, 0, fz], [x, 0.07, fz * 0.98], 0.046);
      k.bar('paint', [x, 0.4, 0.2], [x, 0.445, 0.2], 0.045); k.bar('paint', [x, 0.4, -0.2], [x, 0.445, -0.2], 0.045);
      k.col = c0; k.grime = g0;
    }
  }
  k.col = SLAT; k.grime = 0.85;
  // seat slats in thirds: the middle of each sitting place worn darker and smoother by use (chips to primer and rust
  // come from the 'paint' shader); Low keeps one box per slat
  for (let i = 0; i < 3; i++) {
    const z = 0.2 - i * 0.16;
    const wl = (sit: boolean) => (i === 0 ? 2 : 1) + (sit ? 2 : 0); // wear level: back rails 0, seat 1, front slat 2, +2 where people sit
    k.uvMap = (s2, y2, d2) => [s2, y2 + d2 + 100 * wl(false)];
    if (lod === 2) { k.box('woodpaint', -L / 2, L / 2, 0.44, 0.475, z - 0.065, z + 0.065, ['bottom']); k.uvMap = null; continue; }
    const cuts = [-L / 2, -0.55, -0.15, 0.15, 0.55, L / 2];
    for (let j = 0; j + 1 < cuts.length; j++) { k.uvMap = (s2, y2, d2) => [s2, y2 + d2 + 100 * wl(j % 2 === 1)]; k.box('woodpaint', cuts[j], cuts[j + 1], 0.44, 0.475, z - 0.065, z + 0.065, j === 0 ? ['right'] : j === cuts.length - 2 ? ['left'] : ['left', 'right']); }
    k.col = SLAT; k.grime = 0.85; k.uvMap = null;
  }
  for (let i = 0; i < 2; i++) { const y = 0.58 + i * 0.17, z = -0.28 - i * 0.045; k.uvMap = (s2, y2, d2) => [s2, y2 + d2]; k.box('woodpaint', -L / 2, L / 2, y, y + 0.11, z - 0.02, z + 0.02, []); k.uvMap = null; }
  if (lod === 0) { k.col = IRON; k.grime = 0.6; for (const sx of [-1, 1]) k.bar('paint', [sx * (L / 2 - 0.08), 0.5, 0.22], [sx * (L / 2 - 0.08), 0.62, 0.22], 0.035); } // armrest stubs
  k.col = null; k.grime = 1;
}

/** The NYC parks lamp post (the cast-iron pattern with the acorn globe), ~3.9 m to the finial. */
export function parklamp(k: Kit, lod: 0 | 1 | 2) {
  const seg = lod === 2 ? 6 : lod === 1 ? 10 : 16;
  k.col = [0.06, 0.08, 0.06]; k.grime = 0.75;
  k.lathe('paint', [0, 0, 0], UP, [[0.22, 0], [0.22, 0.08], [0.18, 0.12], [0.17, 0.5], [0.14, 0.56], [0.11, 0.62], [0.09, 0.9], [0.075, 3.0], [0.1, 3.05], [0.12, 3.1], [0.12, 3.16]], seg, [false, true]);
  if (lod === 0) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.bar('paint', [Math.cos(a) * 0.17, 0.14, Math.sin(a) * 0.17], [Math.cos(a) * 0.165, 0.48, Math.sin(a) * 0.165], 0.02); } // base flutes
  k.col = [0.95, 0.88, 0.72]; k.grime = 1;
  k.lathe('globe', [0, 3.16, 0], UP, [[0.07, 0], [0.16, 0.08], [0.2, 0.22], [0.19, 0.36], [0.13, 0.5], [0.05, 0.56]], seg, [false, false]);
  k.col = [0.06, 0.08, 0.06]; k.grime = 0.8; k.lathe('paint', [0, 3.7, 0], UP, [[0.06, 0], [0.06, 0.04], [0.015, 0.16]], seg, [true, true]);
  k.col = null; k.grime = 1;
}

/** Low wrought-iron hoop fence round the lawns: overlapping semicircular hoops 0.45 m high, every 0.3 m, along
 *  local +x for `len` metres from the origin. */
export function hoopfence(k: Kit, lod: 0 | 1 | 2, _seed = 0, len = 3) {
  const r = 0.3, step = 0.3, n = Math.max(1, Math.round(len / step)), segs = lod === 2 ? 4 : lod === 1 ? 6 : 10, t = lod === 2 ? 0.02 : 0.014;
  k.col = PAINT.black; k.grime = 0.7;
  for (let i = 0; i < n; i++) {
    const c = i * step + r;
    let prev: [number, number, number] | null = null;
    for (let j = 0; j <= segs; j++) {
      const a = Math.PI * (j / segs), p: [number, number, number] = [c - Math.cos(a) * r, Math.sin(a) * 0.45 - (j === 0 || j === segs ? 0.05 : 0), 0];
      if (prev) k.bar('paint', prev, p, t); prev = p;
    }
  }
  k.col = null; k.grime = 1;
}

/** The hoop fence as one alpha card per run (vegetation: Low and beyond ~30 m): 2 tris per straight run of any length. */
export function hoopfenceCard(k: Kit, len = 3) {
  k.rgb = null; k.uvMap = (s2, y) => [s2, y];
  k.poly('hoopcard', [[0, 0, 0], [len, 0, 0], [len, 0.5, 0], [0, 0.5, 0]], [0, 0, 1]); // 5 cm headroom over the hoop crowns
  k.uvMap = null;
}

/** One prop for another stream (vegetation's park dressing): id, world position (y = ground there), yaw (three's
 *  rotation.y: local +z → (sin yaw, cos yaw)), and for the hoop fence the run length along local +x. */
export interface PropPlacement { id: 'bench' | 'parklamp' | 'hoopfence' | 'hoopfence_card' | keyof typeof PROP_BUILDERS; x: number; y: number; z: number; yaw: number; len?: number; seed?: number }
/** Build placed props into one Kit (merge per material: one draw per material), e.g. buildPlacedProps(items, lod).finish(). */
export function buildPlacedProps(items: PropPlacement[], lod: 0 | 1 | 2, k = new Kit()): Kit {
  for (const it of items) {
    const c = Math.cos(it.yaw), s = Math.sin(it.yaw);
    k.f = frame(it.x, it.y, it.z, c, -s, s, c); k.resetState();
    if (it.id === 'hoopfence') hoopfence(k, lod, it.seed ?? 0, it.len ?? 3);
    else if (it.id === 'hoopfence_card') hoopfenceCard(k, it.len ?? 3);
    else PROP_BUILDERS[it.id]?.(k, lod, it.seed ?? 0);
  }
  return k;
}

/** ---- Rooftop kit (oversight: the far boards read 1974 roofs as flat brown slabs). Everything is vertex-coloured
 *  'roofkit', so a whole roof (or a chunk of them) is ONE buffer / one draw when engine merges or instances it.
 *  Local: y = 0 is the roof deck, +z is the roof's street side. */
const CEDAR: [number, number, number][] = [[0.22, 0.15, 0.1], [0.26, 0.2, 0.14], [0.3, 0.28, 0.25]]; // fresh, weathered, silver-grey
const TARC: [number, number, number] = [0.085, 0.08, 0.075];

/** The wooden water tank on its steel stand: cedar staves with steel hoops, a conical lid with a finial, a hatch, a
 *  ladder; radius ~2.4 m, ~9–11 m to the finial. */
export function watertank(k: Kit, lod: 0 | 1 | 2, seed = 0, size?: { r: number; legH: number; tankH: number }) {
  const seg = lod === 2 ? 8 : lod === 1 ? 12 : 18, r = size?.r ?? 2.1 + (seed % 3) * 0.3, legH = size?.legH ?? 3.0 + (seed % 4) * 0.6, tankH = size?.tankH ?? 4.2 + (seed % 2) * 0.8;
  k.col = [0.13, 0.12, 0.11]; k.grime = 0.75; // steel stand: four legs, cross braces, platform beams
  for (const [lx, lz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.bar('roofkit', [lx * r * 0.62, 0, lz * r * 0.62], [lx * r * 0.62, legH, lz * r * 0.62], lod === 2 ? 0.16 : 0.12);
  if (lod < 2) {
    for (const [a, b] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]] as [number, number][][]) {
      k.bar('roofkit', [a[0] * r * 0.62, 0.3, a[1] * r * 0.62], [b[0] * r * 0.62, legH - 0.3, b[1] * r * 0.62], 0.04);
      k.bar('roofkit', [b[0] * r * 0.62, 0.3, b[1] * r * 0.62], [a[0] * r * 0.62, legH - 0.3, a[1] * r * 0.62], 0.04);
    }
  }
  k.box('roofkit', -r * 0.85, r * 0.85, legH - 0.25, legH, -r * 0.85, r * 0.85, ['bottom']);
  // the tank: staves (vertex colour by seed), slightly flared at the base
  const wood = CEDAR[seed % 3]; k.col = wood; k.grime = 0.85;
  k.lathe('roofkit', [0, legH, 0], UP, [[r * 1.02, 0], [r, tankH * 0.5], [r * 0.98, tankH]], seg, [false, false]);
  if (lod < 2) { // stave lines: thin dark slivers every ~0.5 m (cheap: 2 tris each on Ultra/High)
    k.col = [wood[0] * 0.55, wood[1] * 0.55, wood[2] * 0.55];
    const nSt = lod === 0 ? 24 : 12;
    for (let i = 0; i < nSt; i++) { const a = (i / nSt) * Math.PI * 2, c = Math.cos(a), s2 = Math.sin(a), rr = r * 1.012;
      k.poly('roofkit', [[c * rr - s2 * 0.015, legH + 0.05, s2 * rr + c * 0.015], [c * rr + s2 * 0.015, legH + 0.05, s2 * rr - c * 0.015], [c * rr + s2 * 0.015, legH + tankH - 0.05, s2 * rr - c * 0.015], [c * rr - s2 * 0.015, legH + tankH - 0.05, s2 * rr + c * 0.015]], [c, 0, s2]); }
    k.col = [0.1, 0.07, 0.05]; // steel hoops, rusted
    const hoops = lod === 0 ? 7 : 4;
    for (let i = 0; i < hoops; i++) { const y = legH + 0.25 + (i / (hoops - 1)) ** 1.4 * (tankH - 0.5); k.lathe('roofkit', [0, y, 0], UP, [[r * 1.035, 0], [r * 1.035, 0.06]], seg, [false, false]); }
  }
  // conical lid (shingled: darker), finial, hatch
  k.col = [wood[0] * 0.7, wood[1] * 0.7, wood[2] * 0.72]; k.grime = 0.8;
  k.lathe('roofkit', [0, legH + tankH, 0], UP, [[r * 1.08, 0], [r * 0.5, 0.9], [0.08, 1.45]], seg, [true, false]);
  k.col = [0.1, 0.09, 0.08]; k.bar('roofkit', [0, legH + tankH + 1.4, 0], [0, legH + tankH + 1.85, 0], 0.04);
  if (lod < 2) {
    k.box('roofkit', -0.35, 0.35, legH + tankH + 0.32, legH + tankH + 0.55, r * 0.72, r * 0.88, ['back']); // hatch
    // ladder up the stand and the tank side (+z)
    k.col = [0.12, 0.11, 0.1];
    for (const sx of [-0.22, 0.22]) k.bar('roofkit', [sx, 0, r * 0.95], [sx, legH + tankH + 0.4, r * 1.1], 0.025);
    if (lod === 0) for (let y = 0.3; y < legH + tankH + 0.3; y += 0.35) { const zz = r * 0.95 + (y / (legH + tankH + 0.4)) * r * 0.15; k.bar('roofkit', [-0.22, y, zz], [0.22, y, zz], 0.015); }
  }
  k.col = null; k.grime = 1;
}

/** Stair bulkhead: a tar-papered box over the roof stair, a steel door, a slightly larger flat roof. */
export function roofbulkhead(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const w = 2.4 + (seed % 3) * 0.4, d = 3.0, h = 2.5;
  k.col = seed % 2 ? [0.32, 0.18, 0.14] : [0.24, 0.23, 0.22]; k.grime = 0.8; // brick red or grey stucco
  k.box('roofkit', -w / 2, w / 2, 0, h, -d / 2, d / 2, ['bottom']);
  k.col = TARC; k.box('roofkit', -w / 2 - 0.1, w / 2 + 0.1, h, h + 0.12, -d / 2 - 0.1, d / 2 + 0.1, ['bottom']);
  if (lod < 2) { k.col = [0.12, 0.16, 0.13]; k.grime = 0.7; k.box('roofkit', -0.45, 0.45, 0, 2.05, d / 2, d / 2 + 0.04, ['back']); } // door
  if (lod === 0) { k.col = [0.1, 0.1, 0.1]; k.bar('roofkit', [w / 2 - 0.2, h + 0.12, -0.5], [w / 2 - 0.2, h + 0.8, -0.5], 0.06); } // a vent pipe through its roof
  k.col = null; k.grime = 1;
}

/** Brick chimney stack with a stone cap and clay pots (old boiler flues), sooty at the top. */
export function chimney(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const w = 0.7 + (seed % 3) * 0.25, h = 1.6 + (seed % 4) * 0.5;
  k.col = [0.34, 0.17, 0.12]; k.box('roofkit', -w / 2, w / 2, 0, h, -0.4, 0.4, ['bottom'], 0.45, 0.9); // soot at the top
  k.col = [0.42, 0.4, 0.37]; k.box('roofkit', -w / 2 - 0.06, w / 2 + 0.06, h, h + 0.1, -0.46, 0.46, ['bottom'], 0.6, 0.6);
  if (lod < 2) { k.col = [0.45, 0.24, 0.15]; k.grime = 0.55; const n = 1 + (seed % 2); for (let i = 0; i < n; i++) k.lathe('roofkit', [(i - (n - 1) / 2) * 0.32, h + 0.1, 0], UP, [[0.12, 0], [0.1, 0.35], [0.12, 0.42]], 8, [false, false]); }
  k.col = null; k.grime = 1;
}

/** Roof vents: a mushroom cap or a gooseneck (galvanized, dull). */
export function roofvent(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  k.col = [0.38, 0.39, 0.38]; k.grime = 0.75; const seg = lod === 2 ? 5 : 8;
  if (seed % 2 === 0) { k.lathe('roofkit', [0, 0, 0], UP, [[0.15, 0], [0.15, 0.7], [0.32, 0.72], [0.3, 0.86], [0.02, 0.95]], seg, [false, false]); }
  else { k.bar('roofkit', [0, 0, 0], [0, 0.9, 0], 0.09); if (lod < 2) k.bar('roofkit', [0, 0.9, 0], [0.3, 1.05, 0], 0.09); }
  k.col = null; k.grime = 1;
}

/** One roof's clutter in a w × d footprint (local, centred): tar patches over the deck, a coping inset, a bulkhead,
 *  a water tank (taller stock), chimneys and vents, now and then a wire fence and planters (a roof garden). Engine
 *  calls this per roof with its own rng seed; all 'roofkit', so a chunk merges to one draw. */
export function roofset(k: Kit, lod: 0 | 1 | 2, seed: number, w: number, d: number, floors = 6) {
  let st = (seed * 2654435761) >>> 0; const rnd = () => ((st = (st * 1664525 + 1013904223) >>> 0) / 4294967296);
  const f0 = k.f, at = (x: number, z: number, yaw = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw); k.f = { ...f0, ox: f0.ox + f0.tx * x + f0.nx * z, oz: f0.oz + f0.tz * x + f0.nz * z, tx: f0.tx * c + f0.nx * s, tz: f0.tz * c + f0.nz * s, nx: -f0.tx * s + f0.nx * c, nz: -f0.tz * s + f0.nz * c } as typeof f0; };
  const hw = w / 2, hd = d / 2;
  // tar patches and gravel: a few thin slabs over the engine's deck, darker or paler than it (2 tris + edges each)
  const np = lod === 2 ? 2 : 5;
  for (let i = 0; i < np; i++) { const pw = 2 + rnd() * Math.min(6, w * 0.4), pd = 2 + rnd() * Math.min(6, d * 0.4), px = (rnd() - 0.5) * (w - pw), pz = (rnd() - 0.5) * (d - pd);
    const t = rnd(); k.col = t < 0.5 ? [0.045, 0.043, 0.04] : t < 0.8 ? [0.12, 0.115, 0.105] : [0.1, 0.075, 0.055]; // fresh tar, gravel, rusty flashing paper k.grime = 1;
    at(px, pz); k.box('roofkit', -pw / 2, pw / 2, 0, 0.03, -pd / 2, pd / 2, ['bottom', 'back', 'front', 'left', 'right']); }
  // parapet coping: a pale stone/terracotta cap 0.3 m in from the edge (engine's walls stop at the deck)
  if (w > 6 && d > 6) { at(0, 0); const t = 0.3, ch = 0.75, wall = (c: number) => { k.col = [0.3, 0.17, 0.13]; k.grime = 0.75; return c; };
    const run = (s0: number, s1: number, d0: number, d1: number) => { wall(0); k.box('roofkit', s0, s1, 0, ch, d0, d1, ['bottom', 'top']); k.col = [0.4, 0.38, 0.35]; k.grime = 0.7; k.box('roofkit', s0 - 0.03, s1 + 0.03, ch, ch + 0.07, d0 - 0.03, d1 + 0.03, ['bottom']); };
    run(-hw, hw, hd - t, hd); run(-hw, hw, -hd, -hd + t); run(-hw, -hw + t, -hd + t, hd - t); run(hw - t, hw, -hd + t, hd - t); }
  const inner = (m: number) => [(rnd() - 0.5) * Math.max(0, w - 2 * m), (rnd() - 0.5) * Math.max(0, d - 2 * m)];
  if (w * d > 40 && rnd() < 0.8) { const [x, z] = inner(2.5); at(x, z, Math.floor(rnd() * 4) * Math.PI / 2); roofbulkhead(k, lod, Math.floor(rnd() * 6)); }
  if (floors >= 5 && w * d > 120 && rnd() < 0.75) { const [x, z] = inner(3.5); at(x, z, rnd() * Math.PI * 2); watertank(k, lod, Math.floor(rnd() * 12)); }
  const nc = 1 + Math.floor(rnd() * 3);
  for (let i = 0; i < nc; i++) { const edge = rnd() < 0.5, x = edge ? (rnd() < 0.5 ? -1 : 1) * (hw - 0.8) : (rnd() - 0.5) * (w - 2), z = edge ? (rnd() - 0.5) * (d - 2) : (rnd() < 0.5 ? -1 : 1) * (hd - 0.8); at(x, z); chimney(k, lod, Math.floor(rnd() * 12)); }
  const nv = lod === 2 ? 1 : 2 + Math.floor(rnd() * 4);
  for (let i = 0; i < nv; i++) { const [x, z] = inner(1); at(x, z, rnd() * 6.28); roofvent(k, lod, Math.floor(rnd() * 4)); }
  // a roof garden: tar-paper planters and a chain-link fence run (1 in 7), Ultra/High
  if (lod < 2 && rnd() < 0.15 && w > 8) { const [x, z] = inner(3); at(x, z); k.col = [0.2, 0.13, 0.08]; k.grime = 0.8;
    for (let i = 0; i < 4; i++) k.box('roofkit', -2 + i * 1.1, -1.4 + i * 1.1, 0, 0.45, -0.3, 0.3, ['bottom']);
    k.col = [0.12, 0.2, 0.08]; for (let i = 0; i < 4; i++) k.lathe('roofkit', [-1.7 + i * 1.1, 0.45, 0], UP, [[0.3, 0], [0.25, 0.3], [0.02, 0.5]], 6, [false, false]);
    k.col = [0.3, 0.31, 0.3]; for (let i = 0; i < 4; i++) k.bar('roofkit', [-2.4 + i * 1.6, 0, 1.2], [-2.4 + i * 1.6, 1.8, 1.2], 0.03); k.bar('roofkit', [-2.4, 1.8, 1.2], [2.4, 1.8, 1.2], 0.025); }
  k.f = f0; k.col = null; k.grime = 1;
}

/** the width letters() sets a line to */
export const lettersWidth = (text: string, h: number, track = 0.06, G: typeof GLYPHS = GLYPHS) => [...text].reduce((n, ch) => n + ((ch === ' ' ? 330 : G[ch]?.[0] ?? 0) * h) / 1000 + track * h, 0) - track * h;
/** Standing sign letters: solid capitals `h` tall, centred on s, their feet at y, the back at depth d (LOD 2: faces only). */
export function letters(k: Kit, mat: MatKey, text: string, s: number, y: number, d: number, h: number, thick: number, lod: 0 | 1 | 2, track = 0.06, G: typeof GLYPHS = GLYPHS) {
  const q = h / 1000, adv = (ch: string) => (ch === ' ' ? 330 : G[ch]?.[0] ?? 0) * q + track * h;
  let x = s - ([...text].reduce((n, ch) => n + adv(ch), 0) - track * h) / 2;
  for (const ch of text) {
    const g = G[ch]; if (!g) { x += adv(ch); continue; }
    const [, p, t, loops] = g, at = (i: number, dd: number): [number, number, number] => [x + p[i * 2] * q, y + p[i * 2 + 1] * q, dd];
    for (let i = 0; i < t.length; i += 3) k.poly(mat, [at(t[i], d + thick), at(t[i + 1], d + thick), at(t[i + 2], d + thick)], [0, 0, 1]);
    if (lod < 2) {
      let o = 0; const keep = k.col; if (keep) k.col = [keep[0] * 0.45, keep[1] * 0.45, keep[2] * 0.45]; // the returns: a painted metal can
      for (const n of loops) {
        for (let i = 0; i < n; i++) { const a = o + i, b = o + ((i + 1) % n), ex = p[b * 2] - p[a * 2], ey = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(ex, ey) || 1; k.poly('roofkit', [at(a, d), at(b, d), at(b, d + thick), at(a, d + thick)], [ey / l, -ex / l, 0]); }
        o += n;
      }
      k.col = keep;
    }
    x += adv(ch);
  }
}

/** Penn Station's 8th Ave entrance under the Garden (1968): a flat bronze canopy with a lit soffit, opal letters standing on
 *  its front edge, steel jambs and head round interiors' double doors, precast panels either side (plain steel and concrete: the painted-iron set rusted them). Local: s along the wall,
 *  y from the door sill, +z out over the sidewalk; interiors' cut is 3.6 × 2.6 m and a transom slot 2.68–3.10 m, its doors
 *  3.2 × 2.3 m. The wall is a gentle curve, so everything starts 0.3 m inside it. */
export function pennentrance(k: Kit, lod: 0 | 1 | 2) {
  const STEEL: [number, number, number] = [0.42, 0.41, 0.38], BRONZE: [number, number, number] = [0.085, 0.07, 0.052], CAST: [number, number, number] = [1.05, 1.1, 1.2], OPAL: [number, number, number] = [0.95, 0.9, 0.78];
  // precast panels: open joints between them, a dark granite kick
  for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) {
    const a = 2.17 + i * 1.32, b = a + 1.3; k.col = CAST; k.grime = 0.85;
    k.box('limestone_smooth', Math.min(sd * a, sd * b), Math.max(sd * a, sd * b), 0.42, 3.34, -0.3, 0.1, ['back'], 0.95, 0.7);
    k.col = [0.07, 0.068, 0.066]; k.box('roofkit', Math.min(sd * a, sd * b), Math.max(sd * a, sd * b), -0.4, 0.4, -0.3, 0.13, ['back'], 1, 0.7);
  }
  // steel jambs, the head over the doors, the transom's mullions and the panel above it
  k.col = STEEL; k.grime = 0.9;
  for (const sd of [-1, 1]) k.box('roofkit', sd < 0 ? -2.15 : 1.6, sd < 0 ? -1.6 : 2.15, -0.4, 3.34, -0.3, 0.16, ['back'], 1, 0.75);
  k.box('roofkit', -1.6, 1.6, 2.3, 2.68, -0.3, 0.06, ['back']);
  k.box('roofkit', -1.6, 1.6, 3.1, 3.34, -0.3, 0.06, ['back']);
  for (const s of lod === 2 ? [0] : [-0.8, 0, 0.8]) k.box('roofkit', s - 0.03, s + 0.03, 2.68, 3.1, -0.16, 0.02, ['back', 'top', 'bottom']);
  // canopy: slab, a stepped fascia, the soffit in panels with recessed opal lights
  const W = 4.85, D = 2.6, y0 = 3.36, y1 = 3.8;
  k.col = BRONZE; k.grime = 1; k.box('roofkit', -W, W, y0, y1, -0.3, D, ['back', 'bottom'], 1, 0.85);
  k.box('roofkit', -W - 0.04, W + 0.04, y1 - 0.07, y1, -0.3, D + 0.05, ['back']);
  k.box('roofkit', -W - 0.04, W + 0.04, y0 - 0.02, y0 + 0.05, -0.3, D + 0.05, ['back']);
  k.col = [0.5, 0.49, 0.45]; k.grime = 0.75;
  if (lod === 2) k.box('roofkit', -W, W, y0 - 0.03, y0, -0.3, D, ['front', 'back', 'top', 'left', 'right']);
  else for (let i = 0; i < 6; i++) { const a = -W + (i * 2 * W) / 6; k.box('roofkit', a + 0.02, a + (2 * W) / 6 - 0.02, y0 - 0.05, y0 - 0.02, -0.28, D - 0.02, ['back', 'top']); }
  k.col = OPAL; k.grime = 1;
  for (let i = 0; i < 6; i++) { const c = -W + ((i + 0.5) * 2 * W) / 6; for (const d of [0.75, 1.85]) k.poly('globe', [[c - 0.17, y0 - 0.054, d - 0.17], [c + 0.17, y0 - 0.054, d - 0.17], [c + 0.17, y0 - 0.054, d + 0.17], [c - 0.17, y0 - 0.054, d + 0.17]], [0, -1, 0]); }
  // the light it throws on the sidewalk (the shop windows' pool)
  for (const c of [-3.2, -1.05, 1.05, 3.2]) { k.rgb = [0.75, 0.9, 0.5]; k.uvMap = (s, _y, d) => [s - c, d - 0.02]; pavePool(k, c - 3.1, c + 3.1, 0.02, 4.2); } k.rgb = null; k.uvMap = null;
  // the name on the canopy's edge on a rail and stubs; the services on the fascia
  k.col = BRONZE; k.box('roofkit', -4.7, 4.7, y1 + 0.05, y1 + 0.09, D - 0.12, D - 0.06, []);
  if (lod < 2) for (let i = 0; i < 8; i++) { const s = -4.55 + i * 1.3; k.bar('roofkit', [s, y1, D - 0.09], [s, y1 + 0.06, D - 0.09], 0.03); k.bar('roofkit', [s, y1 + 0.42, D - 0.13], [s, y1, D - 0.55], 0.025); }
  k.col = OPAL; letters(k, 'globe', 'PENNSYLVANIA STATION', 0, y1 + 0.09, D - 0.14, 0.49, 0.1, lod);
  k.col = [0.7, 0.68, 0.6]; letters(k, 'roofkit', 'TRAINS · SUBWAY', 0, y0 + 0.11, D + 0.005, 0.2, 0.025, lod === 0 ? 0 : 2, 0.14);
  k.col = null; k.grime = 1;
}

export const PROP_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { newsstand, hydrant, trash, mailbox, meter, callbox, payphone, busstop, subway, trashcan, bags, cartons, bundles, crates, bench, watertank, roofbulkhead, chimney, roofvent, parklamp, pennentrance, hoopfence: (k, lod, seed) => hoopfence(k, lod, seed) };

/** One-off fronts outside the slice, for engine to place once near them (y = interiors' door sill): Penn Station's 8th Ave
 *  doors in building 4188 (facing 8th Ave: local +z → (sin yaw, cos yaw)) */
export const PLACED_FRONTS: PropPlacement[] = [{ id: 'pennentrance', x: -863.07, y: -2.75, z: -727.06, yaw: Math.atan2(-0.9936, 0.1127) }];

/** Everything engine places for the slice beyond its furniture data: the fronts above and the curb's trash in 100 m cells, each a static
 *  group shown with its chunk (key, CHUNK_SIZE 200) and only within `far` m of the camera (a bag is a few pixels past that). `ground` is
 *  the terrain (the kerb is added here). */
export function placedGroups(ground: (x: number, z: number) => number): { id: string; key: string; far: number; items: PropPlacement[] }[] {
  const cell = (x: number, z: number, m: number) => `${Math.floor(x / m)}_${Math.floor(z / m)}`, by = new Map<string, PropPlacement[]>();
  [...SLICE_CLUTTER, ...AREA_CLUTTER].forEach(([id, x, z, yaw], i) => { const q = cell(x, z, 100), l = by.get(q) ?? []; l.push({ id, x, y: ground(x, z) + 0.15, z, yaw, seed: i }); by.set(q, l); });
  return [...PLACED_FRONTS.map((f) => ({ id: f.id as string, key: cell(f.x, f.z, 200), far: 400, items: [f] })), ...[...by].map(([q, items]) => ({ id: `clutter_${q}`, key: cell(items[0].x, items[0].z, 200), far: 80, items }))];
}

/** Build every slice prop of a known type at its furniture position (world), one Kit (merged per material). */
export function buildSliceProps(items: [string, number, number, number][], hf: (x: number, z: number) => number, bbox: [number, number, number, number], lod: 0 | 1 | 2, kerb = 0.15) {
  const k = new Kit(); let n = 0;
  for (const [type, x, z, yaw] of items) {
    const b = PROP_BUILDERS[type]; if (!b) continue;
    if (x < bbox[0] || x > bbox[1] || z < bbox[2] || z > bbox[3]) continue;
    // local +z (front) rotated by yaw about +y: three's rotation maps z → (sin yaw, cos yaw); s axis = (cos yaw, -sin yaw)
    const c = Math.cos(yaw), s = Math.sin(yaw);
    k.f = frame(x, hf(x, z) + kerb, z, c, -s, s, c);
    k.resetState(); b(k, lod, n); n++;
  }
  for (const [x, z, yaw] of SLICE_SUBWAYS) {
    if (x < bbox[0] || x > bbox[1] || z < bbox[2] || z > bbox[3]) continue;
    const c = Math.cos(yaw), s = Math.sin(yaw); k.f = frame(x, hf(x, z) + kerb, z, c, -s, s, c); k.resetState(); subway(k, lod); n++;
  }
  return { kit: k, count: n };
}
