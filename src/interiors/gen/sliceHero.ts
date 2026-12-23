/**
 * The vertical slice's hero shops (oversight 17 Dec, exteriors' live boards: "still greybox against VISUAL_BAR; make them
 * dense and photographic, dressing driven by shop kind"): the beauty parlor, pawnshop and bodega units (ids b<n>s<k>) get a
 * second dressing pass on top of their generator: the room finish (dado, chair rail, skirting grime), the kind's clutter at
 * 1974 density (painted product, tool and photo panels from runtime/shopCards.ts, plus modelled fixtures), and practical
 * lights with falloff. Runs last, on its own random stream, so the base layout and the shared rolls are untouched.
 */
import { M, Pat, tint, type Mat } from '../kit/materials';
import * as P from '../kit/props';
import * as D from '../kit/dress';
import type { Kit } from '../kit/Kit';
import type { GenCtx, ShopShell } from './common';

import { paperLitter, PENN_MAGS } from './heroes/pennDress';
import { PACKS, SALON, GEAR } from '../runtime/shopCards';

type Side = 'x0' | 'x1';
export const HERO_SHOPS = new Set(['beauty', 'pawn', 'bodega']);
function rng(seed: string) { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 16777216; }; }
/** false when a footprint stands in the street door's path (2.2 m landing) or the back room door's */
const clear = (s: ShopShell, x0: number, x1: number, z0: number, z1: number) => !(x1 > s.doorX - 0.9 && x0 < s.doorX + 0.9 && z0 < s.z0 + 2.2) && !(s.backDoorX !== null && x1 > s.backDoorX - 0.6 && x0 < s.backDoorX + 0.6 && z1 > s.z1 - 1.1);

function finish(k: Kit, s: ShopShell, dado: Mat, rail: Mat) {
  const h = 1.1, grime = tint(M.black, '#1e1a14');
  for (const [x, n] of [[s.x0, 1], [s.x1, -1]]) {
    const b = (d: number, y0: number, y1: number, m: Mat) => k.box(n > 0 ? x : x - d, y0, s.z0 + 0.02, n > 0 ? x + d : x, y1, s.z1 - 0.02, m, { occlude: false });
    b(0.02, 0, h, dado); b(0.035, h, h + 0.05, rail); b(0.024, 0, 0.14, grime);
  }
  const door = s.backDoorX, runs: [number, number][] = door === null ? [[s.x0, s.x1]] : [[s.x0, door - 0.52], [door + 0.52, s.x1]];
  for (const [a, b] of runs) if (b - a > 0.1) { k.box(a, 0, s.z1 - 0.02, b, h, s.z1, dado, { occlude: false }); k.box(a, h, s.z1 - 0.035, b, h + 0.05, s.z1, rail, { occlude: false }); k.box(a, 0, s.z1 - 0.024, b, 0.14, s.z1, grime, { occlude: false }); }
}
/** how many different paintings of each panel a city needs: shops share them, so the card atlas stays small */
const VARIANTS: Record<string, number> = { shop_salon: 5, shop_snacks: 4, shop_candy: 3, shop_hair: 8, shop_mirror: 3, shop_pegboard: 3, shop_brass: 3, shop_guitars: 3 };
/** a painted panel (shopCards.ts 'shop_<kind>', or a goods row) centred at (x, y, z), facing (nx, nz) */
function card(k: Kit, x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, art: string, text: string) {
  const n = VARIANTS[art]; if (n) { let v = 0; for (const ch of text) v = (v * 31 + ch.charCodeAt(0)) >>> 0; text = `v${v % n}`; }   // shared paintings: the atlas holds one of each
  k.artSlot('packaging', x, y, z, w, h, nx, nz, undefined, undefined, `int.slice.${art}`); k.art[k.art.length - 1].text = text;
}
/** a magazine rack face: real covers (artCards '*.mag', CC0 photographs) in wire tiers, a few pockets sold out, on (x, z) facing (nx, nz) */
function magRack(k: Kit, x: number, y0: number, z: number, w: number, h: number, nx: number, nz: number, seed: string) {
  const R = rng(seed + 'mag'), cols = Math.max(2, Math.round(w / 0.24)), rows = Math.max(1, Math.round(h / 0.33)), cw = w / cols, rh = h / rows, tx = Math.abs(nz), tz = Math.abs(nx);
  const slab = (a0: number, a1: number, ya: number, yb: number, d0: number, d1: number, m: Mat) => { const X = [x + tx * a0 + nx * d0, x + tx * a1 + nx * d1], Z = [z + tz * a0 + nz * d0, z + tz * a1 + nz * d1]; k.box(Math.min(...X), ya, Math.min(...Z), Math.max(...X), yb, Math.max(...Z), m, { occlude: false }); };
  slab(-w / 2 - 0.02, w / 2 + 0.02, y0 - 0.03, y0 + h + 0.02, 0, 0.012, tint(M.steel, '#4a4c46'));
  for (let r = 0; r < rows; r++) { for (let c = 0; c < cols; c++) { if (R() < 0.1) continue; const a = -w / 2 + cw * (c + 0.5) + (R() - 0.5) * 0.015; k.artSlot('packaging', x + tx * a + nx * 0.02, y0 + rh * r + 0.155, z + tz * a + nz * 0.02, Math.min(0.215, cw - 0.012), 0.285, nx, nz, undefined, undefined, 'int.slice.mag'); k.art[k.art.length - 1].text = PENN_MAGS[Math.floor(R() * 8)]; } slab(-w / 2, w / 2, y0 + rh * r + 0.045, y0 + rh * r + 0.052, 0.03, 0.037, M.chrome); }
}
/** panels in a row along a side wall (n = the wall's normal in x), from z0 to z1, alternating kinds; skips nothing */
function wallRun(k: Kit, x: number, n: number, z0: number, z1: number, y: number, h: number, w: number, kinds: string[], seed: string, gap = 0.04) {
  const c = Math.max(1, Math.floor((z1 - z0 + gap) / (w + gap))), p = (z1 - z0) / c;
  for (let q = 0; q < c; q++) { const z = z0 + p * (q + 0.5), kd = kinds[q % kinds.length]; k.box(Math.min(x, x + n * 0.02), y - h / 2 - 0.02, z - p / 2 + gap / 2, Math.max(x, x + n * 0.02), y + h / 2 + 0.02, z + p / 2 - gap / 2, M.woodDark, { occlude: false }); card(k, x + n * 0.022, y, z, p - gap - 0.03, h, n, 0, kd, `${seed}${q}`); }
}
/** a back-wall shelf unit filled with a painted product row per level */
function stocked(k: Kit, x0: number, z: number, len: number, h: number, lv: number, art: string, seed: string) {
  k.box(x0, 0, z, x0 + len, h, z + 0.02, M.woodDark, { occlude: false }); const st = (h - 0.12) / lv;
  for (const x of [x0, x0 + len - 0.025]) k.box(x, 0, z - 0.3, x + 0.025, h, z, M.wood, { occlude: false });
  for (let l = 0; l <= lv; l++) k.box(x0, 0.08 + l * st, z - 0.3, x0 + len, 0.105 + l * st, z, M.wood, { occlude: false, collide: l === 1 ? 'cover' : false });
  for (let l = 0; l < lv; l++) { const n = Math.max(1, Math.round(len / 1.2)), w = len / n, ch = Math.min(0.3, st - 0.06); for (let q = 0; q < n; q++) for (const dz of [0.2, 0.08]) card(k, x0 + w * (q + 0.5), 0.107 + l * st + ch / 2, z - dz, w - 0.06, ch, 0, -1, art, `${seed}${l}${q}${dz}`); }   // two ranks deep
}

/** real goods stand on the shelves up to this z (the first metres the player walks past), painted cards beyond it */
export const nearZ = (k: Kit, s: ShopShell) => s.z0 + (k.low ? 2.9 : 4.4);
/** Modelled groceries on a P.shelves run, in front of z = `to`: runs of one product, two ranks deep, each item a little
 *  turned, some sold through, one now and then on its side. Bodies are solids; fronts and labels are 'shop_pack' paintings
 *  (label cards wrap the can). A pale back panel shows through the gaps. Call inside k.variant(.., { lod: 'near' }, ..): one
 *  merged mesh a shop, swapped for the painted strips when the player is further off. */
export function realGoods(k: Kit, f: { x: number; z: number; yaw: number }, len: number, o: { h: number; d: number; levels: number }, to: number, seed: string) {
  const R = rng(seed + 'goods'), step = (o.h - 0.25) / o.levels, seg = k.low ? 6 : 10;
  const zAt = (x: number) => P.toWorld(f, x, 0)[1];
  let a = 0, b = len; if (zAt(0) > zAt(len)) { while (a < len && zAt(a) >= to) a += 0.05; } else while (b > 0 && zAt(b) >= to) b -= 0.05;
  if (b - a < 0.3) return;
  P.pbox(k, f, a, 0.02, o.d - 0.02, b, o.h - 0.02, o.d - 0.01, tint(M.enamelCream, k.low ? '#6e6852' : '#b9b092'), { occlude: false });
  let last = -1, prev = -1;
  for (let l = 0; l < o.levels; l++) {
    const y = 0.121 + l * step, room = step - 0.05;
    for (let x = a + 0.05; x < b - 0.12;) {
      const pi = Math.floor(R() * SALON), p = PACKS[pi]; if (p.h > room || pi === last || pi === prev) { if (R() < 0.02) x += 0.05; continue; }
      prev = last; last = pi;
      const run = 3 + Math.floor(R() * 3.99), stack = p.h * 2 < room && p.k !== 'bottle' ? 2 : 1;
      for (let q = 0; q < run && x < b - p.w; q++, x += p.w + 0.006 + R() * 0.01) for (const rank of [0, 1]) {
        if (rank === 0 && R() < 0.2) continue;                                      // sold: the next one back shows
        if (rank === 1 && R() < 0.35) continue;
        const depth = p.k === 'box' ? Math.min(0.09, p.w * 0.45) : p.w, lz = 0.045 + rank * (Math.max(0.11, depth + 0.03)) + R() * 0.02 + depth / 2, [wx, wz] = P.toWorld(f, x + p.w / 2, lz), yw = f.yaw + (R() - 0.5) * (p.k === 'box' ? 0.22 : 0.9);
        for (let u = 0; u < (rank === 0 ? (R() < 0.7 ? stack : 1) : stack); u++) { const y0 = y + u * p.h;
          packItem(k, pi, wx, y0, wz, yw, seg, depth);
        }
      }
      if (R() < 0.12) { const [wx, wz] = P.toWorld(f, x + 0.09, 0.12), c = PACKS[8 + Math.floor(R() * 5)]; if (x < b - 0.3) { const e = (h: number, r: number, m: Mat) => k.tube([wx - Math.cos(f.yaw) * h / 2, y + c.w / 2 + 0.001, wz + Math.sin(f.yaw) * h / 2], [wx + Math.cos(f.yaw) * h / 2, y + c.w / 2 + 0.001, wz - Math.sin(f.yaw) * h / 2], r, m, seg); e(c.h, c.w / 2, M.steel); e(c.h * 0.88, c.w / 2 + 0.0012, tint(M.paper, c.ink)); }; x += 0.2; }   // knocked over
      x += 0.01 + (R() < 0.16 ? 0.08 + R() * 0.16 : 0);
    }
  }
}

/** one modelled packet, can, jar or bottle (PACKS[pi]) standing at (wx, y0, wz), its front along -z turned by yw */
function packItem(k: Kit, pi: number, wx: number, y0: number, wz: number, yw: number, seg: number, depth = PACKS[pi].w * 0.45) {
  const p = PACKS[pi], nx = -Math.sin(yw), nz = -Math.cos(yw), body = tint(p.k === 'can' && p.t !== 'COFFEE' ? M.steel : p.k === 'box' ? M.paper : M.porcelain, p.c);
  if (p.k === 'box') { k.obox(wx, y0 + p.h / 2, wz, p.w / 2, p.h / 2, depth / 2, yw, body, { occlude: false }); card(k, wx + nx * (depth / 2 - 0.004), y0 + p.h / 2, wz + nz * (depth / 2 - 0.004), p.w, p.h, nx, nz, 'shop_pack', `${pi}`); }
  else { const r = p.w / 2, solid = p.k !== 'can', bh = p.k === 'bottle' ? p.h * 0.6 : p.k === 'jar' ? p.h * 0.89 : p.h, lh = p.k === 'can' ? p.h * 0.9 : bh * 0.62;
    k.cyl(wx, y0, wz, r, bh, body, seg, { top: !solid }); if (p.k === 'can') k.cyl(wx, y0 + p.h - 0.003, wz, r + 0.0015, 0.004, M.chrome, seg);
    if (p.k === 'jar') { k.cyl(wx, y0 + bh, wz, r, p.h * 0.04, body, seg, { r1: r * 0.86, top: false }); k.cyl(wx, y0 + p.h * 0.93, wz, r * 0.88, 0.011, tint(M.chrome, '#a89a72'), seg); }
    if (p.k === 'bottle') { k.cyl(wx, y0 + bh, wz, r, p.h * 0.18, body, seg, { r1: r * 0.38, top: false }); k.cyl(wx, y0 + p.h * 0.78, wz, r * 0.38, p.h * 0.14, body, 8, { top: false }); k.cyl(wx, y0 + p.h * 0.91, wz, r * 0.46, p.h * 0.09, tint(M.porcelain, '#e8e0cc'), 8); }
    card(k, wx, y0 + (p.k === 'can' ? p.h / 2 : bh * 0.5), wz, r * 2.5, lh, nx, nz, 'shop_pack', `${pi}`); k.art[k.art.length - 1].curve = r; }
}
/** Pledged goods on the pawnshop's shelves in front of z = `to` (inside a 'near' variant): each one different, ticketed, a
 *  little askew, close-packed as a pawnbroker keeps them. */
export function pledges(k: Kit, f: { x: number; z: number; yaw: number }, len: number, o: { h: number; d: number; levels: number }, to: number, seed: string) {
  const R = rng(seed + 'pledge'), step = (o.h - 0.25) / o.levels; let last = -1;
  for (let l = 0; l < o.levels; l++) for (let x = 0.06; x < len - 0.2;) {
    const gi = Math.floor(R() * GEAR.length), g = GEAR[gi], [wx, wz] = P.toWorld(f, x + g.w / 2, 0.03 + g.d / 2 + R() * 0.03); if (gi === last || g.h > step - 0.05) { x += 0.004; last = -1; continue; } last = gi;
    if (wz < to && x + g.w < len) { const yw = f.yaw + (R() - 0.5) * 0.3, nx = -Math.sin(yw), nz = -Math.cos(yw), y = 0.121 + l * step, wood = /^#(5a3820|6a4426|6e4524)/.test(g.c), m = tint(wood ? M.wood : g.t === 'toaster' ? M.chrome : M.paintGrey, g.c, { wear: 0.7 });
      k.obox(wx, y + g.h / 2, wz, g.w / 2, g.h / 2, g.d / 2, yw, m, { occlude: false }); card(k, wx + nx * (g.d / 2 - 0.004), y + g.h / 2, wz + nz * (g.d / 2 - 0.004), g.w * 0.985, g.h * 0.97, nx, nz, 'shop_gear', `${gi}`);
      if (g.t === 'tv') { const e = 0.32; k.tube([wx, y + g.h, wz], [wx + e * 0.45, y + g.h + e * 0.5, wz + e * 0.2], 0.003, M.chrome, 4); k.tube([wx, y + g.h, wz], [wx - e * 0.4, y + g.h + e * 0.5, wz + e * 0.25], 0.003, M.chrome, 4); }
      if ((g.t === 'radio' || g.t === 'case') && R() < 0.6) { const [hx, hz] = [Math.cos(yw) * g.w * 0.3, -Math.sin(yw) * g.w * 0.3]; k.tube([wx - hx, y + g.h + 0.025, wz - hz], [wx + hx, y + g.h + 0.025, wz + hz], 0.008, M.black, 5); }
      if (R() < 0.35 && g.h < 0.2 && step - g.h > 0.24) { const q = 1 + Math.floor(R() * 2), t = GEAR[q]; k.obox(wx, y + g.h + t.h / 2, wz, t.w / 2, t.h / 2, Math.min(t.d, g.d) / 2, yw + 0.15, tint(M.paintGrey, t.c), { occlude: false }); const n2 = [-Math.sin(yw + 0.15), -Math.cos(yw + 0.15)], dd = Math.min(t.d, g.d) / 2 - 0.004; card(k, wx + n2[0] * dd, y + g.h + t.h / 2, wz + n2[1] * dd, t.w * 0.98, t.h * 0.97, n2[0], n2[1], 'shop_gear', `${q}`); } }
    x += g.w + 0.012 + R() * 0.03;
  }
}
/** a soft grime gradient (Pat.Smoke), heaviest along the far edge of `rise`: skirtings, shelf feet, ceiling edges */
function grime(k: Kit, at: [number, number, number], along: [number, number, number], rise: [number, number, number], n: [number, number, number]) {
  k.quad(at, along, rise, n, { c: [1, 1, 1], pat: Pat.Smoke, p: Math.hypot(...rise), wear: 0, e: Math.hypot(...along) } as Mat, { glass: true, tess: 99 });
}
/** Years of use (oversight: "clean plaster and floor are the main giveaway"): dirt rising from the skirting and spreading from
 *  the wall feet, smoke at the ceiling edges, scuffs and bare patches at cart and shoulder height, odd replaced tiles in
 *  the dado, gum, litter and a patched floor, dust on the high ledges. */
export function useWear(k: Kit, s: ShopShell, seed: string, o: { tiles?: Mat; ledges?: [number, number, number, number, number][] } = {}) {
  const R = rng(seed + 'wear'), L = s.z1 - s.z0 - 0.1, DK = tint(M.concrete, '#4a4136', { wear: 0.2 });
  for (const [x, n] of [[s.x0, 1], [s.x1, -1]]) {
    const a = x + n * 0.037;
    for (let q = 0; q < 2; q++) grime(k, [a + n * 0.001 * q, q ? 0.36 : 0.95, s.z0 + 0.05], [0, 0, L], [0, q ? -0.36 : -0.95, 0], [n, 0, 0]);   // up from the floor, twice: soft, then thick at the foot
    grime(k, [x + n * 0.75, 0.0045, s.z0 + 0.05], [0, 0, L], [-n * 0.72, 0, 0], [0, 1, 0]); grime(k, [x + n * 0.9, s.H - 0.004, s.z0 + 0.05], [0, 0, L], [-n * 0.88, 0, 0], [0, -1, 0]);
    for (let q = 0; q < (k.low ? 14 : 44); q++) { const z = s.z0 + 0.3 + R() * (L - 0.6), y = R() < 0.6 ? 0.18 + R() * 0.4 : 1.2 + R() * 0.45, w = 0.03 + R() * R() * 0.3, d = y > 1.16 ? 0.0015 : 0.0225; k.box(Math.min(x + n * d, x + n * (d + 0.001)), y, z, Math.max(x + n * d, x + n * (d + 0.001)), y + 0.003 + R() * 0.007, z + w, R() < 0.75 ? DK : tint(M.paper, '#8a7a60'), { occlude: false }); }   // scuffs
    for (let q = 0; q < (k.low ? 3 : 8); q++) k.wallBlob(x + n * 0.002, n, s.z0 + 0.6 + R() * (L - 1.2), 1.35 + R() * 1.3, 0.04 + R() * 0.13, 0.03 + R() * 0.1, tint(M.concrete, R() < 0.5 ? '#a89f88' : '#8f8468'), 0.55, 11);   // paint knocked off to the plaster
    if (o.tiles) for (let q = 0; q < (k.low ? 5 : 16); q++) { const z = s.z0 + 0.3 + Math.floor(R() * (L - 0.6) / 0.15) * 0.15, y = 0.225 + Math.floor(R() * 10) * 0.075; k.box(Math.min(x + n * 0.0205, x + n * 0.0222), y + 0.003, z + 0.003, Math.max(x + n * 0.0205, x + n * 0.0222), y + 0.072, z + 0.147, R() < 0.35 ? tint(M.concrete, '#5a5044') : tint(o.tiles, ['#a89a78', '#d2caaf', '#97907e'][Math.floor(R() * 3)]), { occlude: false }); }
  }
  const W = s.x1 - s.x0;
  for (let q = 0; q < (k.low ? 14 : 46); q++) { const z = s.z0 + 0.3 + R() * R() * L, x = s.x0 + 0.5 + R() * (W - 1); k.cyl(x, 0.0008, z, 0.008 + R() * 0.012, 0.0012, DK, 6); }   // gum
  for (let q = 0; q < 3; q++) { const x = s.x0 + 0.7 + R() * (W - 2.2), z = s.z0 + 1.4 + R() * (L - 3), w = 0.45 + R() * 0.5, tone = R() < 0.5 ? 0.74 : 1.18; k.box(x, 0, z, x + w, 0.0011 + q * 0.0002, z + w * (0.7 + R() * 0.6), { ...s.floor, c: s.floor.c.map((v) => v * tone) as [number, number, number] }, { occlude: false }); }   // patched lino
  for (let q = 0; q < (k.low ? 2 : 5); q++) paperLitter(k, s.x0 + 0.6 + R() * (W - 1.2), 0.001, s.z0 + 1.6 + R() * (L - 2.4));
  for (const [x0, y, z0, x1, z1] of o.ledges ?? []) k.box(x0, y, z0, x1, y + 0.0015, z1, tint(M.concrete, '#a29884', { wear: 0.9 }), { occlude: false });   // dust
}

/** a hydraulic styling chair facing (sx): chrome base and stem, vinyl seat, back and arms */
function stylingChair(k: Kit, x: number, z: number, yaw: number, m: Mat) {
  const f = { x, z, yaw };
  k.cyl(x, 0, z, 0.24, 0.035, M.chrome, 16, { r1: 0.2 }); k.cyl(x, 0.035, z, 0.045, 0.36, M.chrome, 8);
  P.pbox(k, f, -0.25, 0.4, -0.24, 0.25, 0.52, 0.24, m, { collide: 'cover' }); P.pbox(k, f, -0.24, 0.55, 0.18, 0.24, 0.98, 0.27, m);
  for (const a of [-1, 1]) { P.pbox(k, f, a * 0.28 - 0.025, 0.52, -0.16, a * 0.28 + 0.025, 0.68, -0.13, M.chrome, { occlude: false }); P.pbox(k, f, a * 0.28 - 0.035, 0.68, -0.2, a * 0.28 + 0.035, 0.715, 0.2, M.black, { occlude: false }); }
  P.pbox(k, f, -0.17, 0.14, -0.42, 0.17, 0.165, -0.32, M.chrome, { occlude: false });
}
/** a hood dryer: vinyl chair, pedestal, a domed hood tipped over the seat with its control band; back = direction to the wall in x */
function hoodDryer(k: Kit, x: number, z: number, back: number, m: Mat) {
  const yaw = back > 0 ? Math.PI / 2 : -Math.PI / 2, f = { x, z, yaw }, hx = x + back * 0.05, cream = tint(M.enamelCream, '#e4d8bc');
  P.pbox(k, f, -0.25, 0.32, -0.25, 0.25, 0.46, 0.22, m, { collide: 'cover' }); P.pbox(k, f, -0.25, 0.46, 0.16, 0.25, 1.0, 0.28, m); for (const a of [-0.27, 0.27]) P.pbox(k, f, a - 0.03, 0.02, -0.24, a + 0.03, 0.64, 0.24, M.chrome, { occlude: false });
  const px = x + back * 0.4; k.cyl(px, 0, z, 0.12, 0.03, M.chrome, 12); k.cyl(px, 0.03, z, 0.022, 1.38, M.chrome, 8, { top: false }); k.box(Math.min(hx, px), 1.4, z - 0.02, Math.max(hx, px), 1.44, z + 0.02, M.chrome, { occlude: false });
  k.cyl(hx, 1.12, z, 0.225, 0.17, cream, 18, { top: false }); k.cyl(hx, 1.29, z, 0.225, 0.08, cream, 18, { r1: 0.18, top: false }); k.cyl(hx, 1.37, z, 0.18, 0.06, cream, 18, { r1: 0.1, top: false }); k.cyl(hx, 1.43, z, 0.1, 0.02, cream, 18, { r1: 0.03 });
  k.cyl(hx, 1.15, z, 0.231, 0.035, M.chrome, 18); k.cyl(hx, 1.118, z, 0.21, 0.004, M.black, 18);
}
/** a vanity: framed mirror, bulbs up both sides, a formica shelf crowded with product; wall face at x, normal n */
function vanity(k: Kit, x: number, n: number, z: number, seed: string, R: () => number) {
  const b = (d0: number, d1: number, y0: number, y1: number, z0: number, z1: number, m: Mat) => k.box(Math.min(x + n * d0, x + n * d1), y0, z + z0, Math.max(x + n * d0, x + n * d1), y1, z + z1, m, { occlude: false });
  b(0, 0.03, 0.98, 2.02, -0.52, 0.52, tint(M.enamelWhite, '#e2d8c4')); card(k, x + n * 0.031, 1.5, z, 0.82, 0.96, n, 0, 'shop_mirror', seed); b(0, 0.34, 0.9, 0.94, -0.66, 0.66, tint(M.formicaCream, '#d9a0a4')); b(0, 0.3, 0.62, 0.9, -0.6, 0.6, tint(M.enamelWhite, '#cfc6b2')); b(0.3, 0.312, 0.74, 0.77, -0.2, 0.2, M.chrome);
  for (const zz of [-0.46, 0.46]) for (let q = 0; q < 4; q++) k.obox(x + n * 0.055, 1.18 + q * 0.23, z + zz, 0.03, 0.03, 0.03, 0.785, M.bulb, { occlude: false });
  k.variant('salon', { lod: 'near' }, () => { for (let zz = -0.4; zz < 0.42;) { const pi = SALON + Math.floor(R() * 6), w = PACKS[pi].w; if (R() < 0.3) { zz += 0.07; continue; } packItem(k, pi, x + n * (0.08 + R() * 0.12), 0.941, z + zz + w / 2, Math.atan2(-n, 0) + (R() - 0.5) * 0.9, k.low ? 6 : 10); zz += w + 0.015 + R() * 0.03; } });
  card(k, x + n * 0.06, 0.941 + 0.11, z, 1.0, 0.22, n, 0, 'shop_salon', seed); k.art[k.art.length - 1].when = { lod: 'far' };
  k.cyl(x + n * 0.2, 0.94, z - 0.5, 0.04, 0.17, tint(M.glass, '#2f7a94'), 10); for (let q = 0; q < 3; q++) k.cyl(x + n * (0.19 + q * 0.01), 1.05, z - 0.52 + q * 0.018, 0.005, 0.13, M.black, 4);   // combs in blue disinfectant
  k.cyl(x + n * 0.22, 0.94, z + 0.5, 0.055, 0.03, M.chrome, 10); if (R() < 0.6) k.cyl(x + n * 0.24, 0.94, z + 0.3, 0.035, 0.08, M.porcelain, 8);
  k.light(x + n * 0.45, 1.55, z, [1.0, 0.86, 0.68], 1.5, 'bulb', undefined, 2, true);
}

export function beautyHero(c: GenCtx, s: ShopShell, side: Side) {
  const { k } = c; k.use(s.cell); const id = c.unit.id, R = rng(id + 'beauty');
  const n = side === 'x1' ? -1 : 1, mx = side === 'x1' ? s.x1 : s.x0, ox = side === 'x1' ? s.x0 : s.x1, L = s.z1 - s.z0, W = s.x1 - s.x0, pink = tint(M.vinylRed, '#a8606a'), teal = tint(M.vinylGreen, '#4d8078');
  finish(k, s, tint(M.subway, '#d8c4bc'), tint(M.enamelGreen, '#4f6a62'));
  const yw = side === 'x1' ? -Math.PI / 2 : Math.PI / 2, st = Math.max(1, Math.min(4, Math.floor((L - 2.5) / 1.6)));
  for (let q = 0; q < st; q++) { const z = side === 'x1' ? s.z1 - 1.4 - q * 1.6 - 0.8 : s.z0 + 1.4 + q * 1.6 + 0.8; vanity(k, mx, n, z, `${id}v${q}`, R); stylingChair(k, mx + n * 1.0, z, yw, q % 2 ? pink : teal); }
  // the other wall: a bank of hood dryers, framed salon photographs above, the price board among them
  const nd = Math.min(7, Math.floor((L - 2.4) / 0.95));
  for (let q = 0; q < nd; q++) { const z = s.z0 + 1.7 + q * 0.95, x = ox + n * -0.62; if (clear(s, x - 0.45, x + 0.45, z - 0.4, z + 0.4) && z < s.z1 - 0.6) hoodDryer(k, x, z, n, q % 3 === 2 ? pink : teal); }
  for (let z = s.z0 + 1.0, q = 0; z < s.z1 - 0.5; z += 0.62, q++) { const w = q % 3 === 1 ? 0.5 : 0.4, h = q % 3 === 1 ? 0.66 : 0.52; card(k, ox - n * 0.012, 1.98 + (q % 2) * 0.07, z, w, h, -n, 0, 'shop_hair', `${id}h${q}`); }
  // the middle: a back-to-back vanity island (its long side seen from the street), and a manicure table by the window
  const cx = (s.x0 + s.x1) / 2 + n * -0.05, cz = s.z0 + Math.min(4.6, L * 0.5);
  if (W > 5.6 && clear(s, cx - 1.4, cx + 1.4, cz - 0.8, cz + 0.8)) {
    k.box(cx - 0.04, 0, cz - 0.68, cx + 0.04, 2.02, cz + 0.68, tint(M.enamelWhite, '#ddd2be'), { collide: true });
    for (const d of [-1, 1]) { vanity(k, cx + d * 0.04, d, cz, `${id}i${d}`, R); stylingChair(k, cx + d * 0.95, cz, d > 0 ? Math.PI / 2 : -Math.PI / 2, d > 0 ? teal : pink); }
    card(k, cx, 1.35, cz - 0.69, 0.0 + 0.07, 1.2, 0, -1, 'shop_salon', `${id}e`);
  }
  // back wall: two bays of stocked shelves with wig heads along the top, photographs, the price list
  const len = Math.min(2.7, W - 2.6), bx = s.backDoorX !== null && s.backDoorX < (s.x0 + s.x1) / 2 ? s.x1 - 0.7 - len : s.x0 + 0.7;
  if (len > 1) { stocked(k, bx, s.z1 - 0.04, len, 1.75, 5, 'shop_salon', `${id}b`);
    for (let q = 0; q * 0.36 + 0.2 < len; q++) { const x = bx + 0.2 + q * 0.36, z = s.z1 - 0.19, hc = [tint(M.fur, '#3a2016'), tint(M.fur, '#c09040'), tint(M.fur, '#17110e'), tint(M.fur, '#7a3a1c')][Math.floor(R() * 4)]; k.cyl(x, 1.76, z, 0.05, 0.08, M.porcelain, 8); k.cyl(x, 1.84, z, 0.065, 0.1, tint(M.porcelain, '#d8b8a0'), 10, { r1: 0.085 }); k.cyl(x, 1.9, z + 0.02, 0.12, 0.09, hc, 12, { r1: 0.125 }); k.cyl(x, 1.99, z + 0.01, 0.125, 0.07, hc, 12, { r1: 0.07 }); }
    card(k, bx + len / 2, 2.42, s.z1 - 0.012, 1.5, 0.56, 0, -1, 'shop_board', '#OUR PRICES|SHAMPOO & SET~3.50|PERMANENT WAVE~12.00|FROST & TIP~9.00|MANICURE~2.00'); }
  // reception by the door: appointment book, telephone, flowers, a rack of magazines behind
  const dz = s.z0 + 1.0, dx = mx + n * 0.32;
  k.obox(dx, 0.975, dz - 0.05, 0.15, 0.012, 0.11, 0.2, tint(M.paper, '#efe6cc')); k.box(dx - 0.08, 0.96, dz + 0.16, dx + 0.08, 1.03, dz + 0.27, M.black, { occlude: false }); k.box(dx - 0.11, 1.03, dz + 0.19, dx + 0.11, 1.065, dz + 0.24, M.black, { occlude: false });
  magRack(k, mx + n * 0.02, 1.3, dz, 0.75, 0.95, n, 0, `${id}m`);
  // a roller trolley mid-floor and a towel cart by the basins
  for (const [tx, tz] of [[mx + n * 1.75, s.z0 + 3.1], [ox - n * 1.6, s.z1 - 1.3]]) if (clear(s, tx - 0.3, tx + 0.3, tz - 0.25, tz + 0.25)) {
    for (const y of [0.18, 0.48, 0.78]) { k.box(tx - 0.2, y, tz - 0.16, tx + 0.2, y + 0.02, tz + 0.16, tint(M.enamelCream, '#d8c8a4'), { collide: y > 0.7 ? 'cover' : false }); card(k, tx, y + 0.09, tz - 0.12, 0.36, 0.14, 0, -1, 'shop_salon', `${id}t${tz}${y}`); card(k, tx + n * 0.17, y + 0.09, tz, 0.28, 0.14, n, 0, 'shop_salon', `${id}u${tz}${y}`); }
    for (const a of [-0.19, 0.19]) for (const b of [-0.15, 0.15]) k.cyl(tx + a, 0, tz + b, 0.01, 0.8, M.chrome, 5); }
  P.pendant(k, dx + n * 0.4, dz + 0.4, s.H, 0.8, 1.6, tint(M.enamelCream, '#d8a8a0')); P.pendant(k, ox - n * 1.4, s.z0 + 2.4, s.H, 0.8, 1.7, tint(M.enamelCream, '#d8a8a0')); P.pendant(k, cx, s.z1 - 1.8, s.H, 0.8, 1.7, tint(M.enamelCream, '#d8a8a0'));
  useWear(k, s, id, { tiles: tint(M.subway, '#d8c4bc'), ledges: [[bx, 1.752, s.z1 - 0.34, bx + len, s.z1 - 0.05]] });
}

export function pawnHero(c: GenCtx, s: ShopShell, side: Side) {
  const { k } = c; k.use(s.cell); const id = c.unit.id, R = rng(id + 'pawn');
  const n = side === 'x1' ? -1 : 1, cx = side === 'x1' ? s.x1 : s.x0, wx = side === 'x1' ? s.x0 : s.x1, L = s.z1 - s.z0, W = s.x1 - s.x0;
  finish(k, s, tint(M.paneling, '#54382a'), M.woodDark);
  // the counter wall, floor to picture rail: pledged brass, clocks and radios, then pegboard; guitars over the shelves opposite
  wallRun(k, cx, n, s.z0 + 0.5, s.z1 - 0.4, 1.95, 1.3, 1.3, ['shop_brass', 'shop_pegboard'], `${id}w`);
  for (let z = s.z0 + 0.9, q = 0; z < s.z1 - 0.7; z += 1.25, q++) card(k, wx - n * 0.07, Math.min(3.05, s.H - 0.62), z, 1.22, 1.1, -n, 0, 'shop_guitars', `${id}g${q}`);
  k.box(Math.min(wx, wx - n * 0.06), Math.min(3.05, s.H - 0.62) + 0.52, s.z0 + 0.3, Math.max(wx, wx - n * 0.06), Math.min(3.05, s.H - 0.62) + 0.56, s.z1 - 0.2, M.wood, { occlude: false });
  // the back wall over the watch cases
  const d = s.backDoorX; for (let x = s.x0 + 0.75, q = 0; x < s.x1 - 0.5; x += 1.25, q++) if (d === null || Math.abs(x - d) > 1.15) { k.box(x - 0.61, 1.28, s.z1 - 0.02, x + 0.61, 2.52, s.z1, M.woodDark, { occlude: false }); card(k, x, 1.9, s.z1 - 0.022, 1.17, 1.18, 0, -1, q % 2 ? 'shop_brass' : 'shop_pegboard', `${id}b${q}`); }
  card(k, (s.x0 + s.x1) / 2, 2.82, s.z1 - 0.012, 1.9, 0.4, 0, -1, 'shop_board', '#MONEY TO LOAN|WATCHES · DIAMONDS · CAMERAS · TOOLS');
  // the floor: an island case, amplifiers and televisions stacked at its ends, a typewriter and radio on the glass
  const ix = (s.x0 + s.x1) / 2 - n * 0.15, z0 = s.z0 + 2.7, il = Math.min(2.4, L - 5.0);
  if (il > 0.9 && W > 4.4) {
    P.displayCase(k, { x: ix + 0.3, z: z0, yaw: -Math.PI / 2 }, il, { goods: 'jewelry', d: 0.6 });
    P.tableRadio(k, ix, 1.0, z0 + il * 0.2, 0); D.typewriter(k, ix, 1.0, z0 + il * 0.55, 0.3); card(k, ix, 1.15, z0 + il * 0.88, 0.34, 0.22, 0, -1, 'shop_board', 'NO REFUNDS|CASH ONLY');
    let y = 0; for (const [q, gi] of [11, 3, 9, 4].entries()) {   // the stack that faces the door: a trunk case, two televisions, a tape deck
      const g = GEAR[gi], w = g.w * 1.25, h = g.h * 1.15, d = Math.max(0.2, g.d), x = ix + (R() - 0.5) * 0.07, yw = (R() - 0.5) * 0.16, zf = z0 - 0.27, nx = -Math.sin(yw), nz = -Math.cos(yw);
      k.obox(x, y + h / 2, zf, w / 2, h / 2, d / 2, yw, tint(gi === 9 ? M.wood : M.paintGrey, g.c, { wear: 0.7 }), { collide: q === 0 ? true : false }); card(k, x + nx * (d / 2 - 0.004), y + h / 2, zf + nz * (d / 2 - 0.004), w * 0.985, h * 0.97, nx, nz, 'shop_gear', `${gi}`); y += h; }
  }
  // a drum kit's worth of cases and tool chests under the counter's street end, pledges on the counter glass
  for (let q = 0; q < 5; q++) { const z = s.z0 + 1.75 + q * 0.55, x = cx + n * 1.2; card(k, x, 1.0 + 0.11, z, 0.3, 0.22, n, 0, q % 2 ? 'goods_row7' : 'goods_row10', `${id}c${q}`); }
  card(k, cx + n * 1.4, 1.12, s.z0 + 1.38, 0.5, 0.24, 0, -1, 'goods_row7', `${id}s`);
  const g = tint(M.enamelGreen, '#2f5a40'); P.pendant(k, cx + n * 1.3, s.z0 + 2.0, s.H, 0.95, 3.2, g); P.pendant(k, cx + n * 1.3, s.z0 + 4.4, s.H, 0.95, 3.2, g); P.pendant(k, wx - n * 1.3, s.z0 + 2.4, s.H, 0.95, 3.0, g); P.pendant(k, wx - n * 1.3, s.z0 + 5.4, s.H, 0.95, 3.0, g); P.pendant(k, (s.x0 + s.x1) / 2, s.z1 - 1.5, s.H, 0.95, 3.2, g);
  k.light(cx + n * 1.2, 1.25, s.z0 + 3, [1.0, 0.9, 0.74], 0.9, 'tube', undefined, 2, true);   // the case lights
  k.lampShutOf(0, 0.62);   // a pawnbroker leaves lights burning over the cases at night
  useWear(k, s, id);
}

export function bodegaHero(c: GenCtx, s: ShopShell, side: Side) {
  const { k } = c; k.use(s.cell); const id = c.unit.id, R = rng(id + 'bodega');
  const n = side === 'x1' ? -1 : 1, cx = side === 'x1' ? s.x1 : s.x0, ox = side === 'x1' ? s.x0 : s.x1, L = s.z1 - s.z0, W = s.x1 - s.x0;
  finish(k, s, tint(M.subway, '#c4b894'), tint(M.paintRed, '#7a2a20'));
  // the counter (genDeli: 2.2 m from the front, its face 1.52 m off the wall): candy displays to the street and the aisle, jars,
  // a hanging scale of clip strips over it
  const z0 = s.z0 + 0.4, fx = cx + n * 1.52;
  for (let q = 0; q < 5; q++) { const z = z0 + 0.24 + q * 0.4, x = fx - n * 0.16; if (q === 1) continue; k.box(x - 0.12, 0.95, z - 0.17, x + 0.12, 1.14, z + 0.17, tint(M.paper, '#8a6a40'), { occlude: false }); card(k, x + n * 0.123, 1.05, z, 0.34, 0.21, n, 0, 'shop_candy', `${id}a${q}`); if (q === 0) card(k, x, 1.05, z - 0.173, 0.24, 0.21, 0, -1, 'shop_candy', `${id}d`); }
  for (let q = 0; q < 8; q++) card(k, fx + n * 0.012, 0.34 + Math.floor(q / 4) * 0.36, z0 + 0.29 + (q % 4) * 0.54, 0.5, 0.33, n, 0, 'shop_candy', `${id}f${q}`); magRack(k, fx - n * 0.32, 0.18, z0 - 0.002, 0.56, 0.68, 0, -1, `${id}e`);
  for (let q = 0; q < 3; q++) { const x = fx - n * (0.42 + q * 0.13); k.cyl(x, 0.95, z0 + 0.14, 0.055, 0.17, tint(M.glass, ['#b86a4a', '#c8b060', '#8a4a58'][q]), 10); k.cyl(x, 1.12, z0 + 0.14, 0.05, 0.025, tint(M.paintRed, '#a02a1c'), 10); }   // penny-candy jars
  k.box(Math.min(cx + n * 0.5, fx), 2.28, z0 + 0.02, Math.max(cx + n * 0.5, fx), 2.3, z0 + 0.04, M.chrome, { occlude: false });
  for (let q = 0; q < 5; q++) { const x = cx + n * (0.55 + q * 0.23); card(k, x, 1.86, z0 + 0.02, 0.17, 0.82, 0, -1, 'shop_snacks', `${id}k${q}`); }
  for (let q = 0; q < 4; q++) card(k, fx - n * 0.02, 1.9, z0 + 0.5 + q * 0.45, 0.17, 0.76, n, 0, 'shop_snacks', `${id}l${q}`);
  k.box(Math.min(fx - n * 0.05, fx), 2.29, z0, Math.max(fx - n * 0.05, fx), 2.31, z0 + 2.2, M.chrome, { occlude: false });
  // the wall over the cigarettes: the price board, cartons along the top of every shelf run
  card(k, cx + n * 0.03, Math.min(2.72, s.H - 0.36), z0 + 1.1, 2.1, 0.62, n, 0, 'shop_board', '#SANDWICHES|HERO~1.25  |EGG ON A ROLL~.45  |COFFEE~.25  |CIGARETTES~.55  ');
  for (let z = s.z0 + 1.5, q = 0; z < s.z1 - 0.9; z += 0.62, q++) if (R() < 0.85) { const h = 0.24 + R() * 0.2, x = ox - n * 0.22; k.box(x - 0.17, 2.2, z - 0.27, x + 0.17, 2.2 + h, z + 0.27, tint(M.paper, ['#a98a5a', '#b89a68', '#93734a'][q % 3]), { occlude: false }); card(k, x - n * 0.172, 2.2 + h / 2, z, 0.5, h * 0.8, -n, 0, 'shop_board', ['SOUP|24 CANS', 'PAPER TOWELS|12 ROLLS', 'TOMATOES|24 / 16 OZ', 'EVAP. MILK|48 CANS'][q % 4]); }
  // the gondola's street end: a magazine and newspaper rack; the aisle past the counter: a wire rack of bread and cakes
  if (W > 4.8) { const gx = (s.x0 + s.x1) / 2 + n * 0.6 * 1; magRack(k, gx, 0.12, s.z0 + 2.4 - 0.01, 0.72, 1.34, 0, -1, `${id}r`); k.light(gx, 1.7, s.z0 + 1.6, [1.0, 0.9, 0.74], 0.7, 'bulb', undefined, 2, true); }
  // the back: a deli case with sausages hanging over it, the enamel scale on top, cartons; the cooler's cold light on the floor
  const dl = Math.min(2.2, W - 3.4), dx = s.backDoorX !== null && s.backDoorX < (s.x0 + s.x1) / 2 ? s.x1 - 0.6 - dl : s.x0 + 0.6, dz = s.z1 - 1.5;
  if (dl > 0.9 && clear(s, dx, dx + dl, dz, dz + 0.6)) {
    P.displayCase(k, { x: dx, z: dz, yaw: 0 }, dl, { goods: 'deli', d: 0.6, h: 1.1, base: tint(M.enamelWhite, '#d8d2c0') }); k.box(dx + dl * 0.6, 1.1, dz + 0.1, dx + dl * 0.6 + 0.3, 1.45, dz + 0.4, tint(M.enamelWhite, '#e4dece'), { occlude: false }); k.light(dx + dl / 2, 0.95, dz - 0.3, [0.9, 0.96, 1.0], 1.1, 'tube', undefined, 2, true);
    k.box(dx, 2.3, dz + 0.3, dx + dl, 2.32, dz + 0.32, M.steel, { occlude: false }); for (let x = dx + 0.1; x < dx + dl; x += 0.13 + R() * 0.06) { const h = 0.3 + R() * 0.3; k.cyl(x, 2.3 - h, dz + 0.31, 0.03 + R() * 0.015, h, tint(M.paper, ['#7a3626', '#9a5a3a', '#5e2a20'][Math.floor(R() * 3)]), 8); }
    card(k, dx + dl / 2, 2.62, s.z1 - 0.012, dl, 0.5, 0, -1, 'shop_board', 'COLD CUTS|BOILED HAM~1.59 LB|BOLOGNA~.99 LB|SWISS~1.49 LB'); }
  const cl = Math.min(3, L - 3.5), cz = side === 'x1' ? s.z1 - 0.3 - cl / 2 : s.z1 - 0.3 - cl / 2; k.light(cx + n * 1.2, 1.3, cz, [0.82, 0.92, 1.0], 1.6, 'tube', undefined, 2, true);
  P.bareBulb(k, cx + n * 1.0, z0 + 1.2, s.H, 1.8);
  const gx = (s.x0 + s.x1) / 2 + n * 0.6;
  useWear(k, s, id, { tiles: tint(M.subway, '#c4b894'), ledges: W > 4.8 ? [[gx - 0.38, 1.5, s.z0 + 2.42, gx + 0.38, s.z0 + 2.4 + Math.max(1, L - 4.4)]] : [] });
}
