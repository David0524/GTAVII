/**
 * Window displays for the live Madison Square slice shop units (exteriors 5d / oversight: "the night shopfront glows,
 * goods in silhouette"; exteriors keeps its interior-mapped room behind the clear glass until these land). A shallow
 * display shelf at sill height just inside each street window, the kind's goods standing on it, a price card, and a
 * warm display lamp over it (stable light: lit at 1 while open, 0.35 after dusk when shut, per Interiors.ts).
 * Runs after the generator and dressCells, with local hashes only, so no shared-stream roll moves.
 */
import { M, tint, type Mat } from '../kit/materials';
import * as G from '../kit/propsGap';
import { facadeOpenings } from '../facade';
import { wholeShop } from '../slice';
import { WALL_T, PARTY, type GenCtx } from './common';
import { smokeStain } from '../kit/wear';
import { wornLane } from './heroes/pennDress';

const ROW: Record<string, number> = { beauty: 1, barber: 1, bodega: 2, clothing: 3, tailor: 3, garment_showroom: 3, fur_showroom: 3, florist: 5, newsstand: 6, pawn: 7, shoe_repair: 8, toy_store: 9, jeweler: 10 };
const HERO = new Set(['beauty', 'barber', 'clothing', 'tailor', 'garment_showroom', 'fur_showroom']);
const SKIP = new Set(['diner', 'coffee_shop', 'bar', 'laundromat', 'hero', 'deli']);
export const isSliceShopUnit = (id: string) => /^b\d+s\d+$/.test(id);

export function windowDisplay(c: GenCtx) {
  const { k, unit: u } = c;
  if (SKIP.has(u.kind) || wholeShop(u)) return;   // (rowShops2.ts dresses its own windows)
  const wins = facadeOpenings(u, c.b.year, c.b.fh).filter((q) => q.kind === 'window');
  const hh = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233 + u.w * 3.1) * 43758.5453; return v - Math.floor(v); };
  const pv = k.cur; k.use(0);
  for (const [wi, q] of wins.entries()) {
    const sill = q.y0, xa = q.s0 + 0.08, xb = q.s1 - 0.08, z0 = WALL_T + 0.01, z1 = WALL_T + 0.36, y = Math.max(0.45, sill - 0.02);
    if (xb - xa < 0.5) continue;
    const SH = tint(M.woodDark, '#4a3424'), CLOTH = tint(M.fabricBrown, ['#6a1a1a', '#1e2e4a', '#2a4a2a'][wi % 3]);
    k.box(xa, y - 0.04, z0, xb, y, z1, SH, { collide: false });                      // the shelf
    k.box(xa, y - 0.42, z1 - 0.03, xb, y - 0.04, z1, SH, { occlude: false });         // its apron down to the floor side
    k.box(xa + 0.02, y, z0 + 0.02, xb - 0.02, y + 0.004, z1 - 0.02, CLOTH, { occlude: false });   // display cloth
    // v2 (oversight, sidewalk review: primitives): the goods are a slice of the painted, labelled goods atlas (the same art
    // exteriors' shop rooms use), alpha-cut on a card standing on the shelf; a modelled hero piece or two in front where the
    // kind has one (wig stands, dress forms)
    const row = ROW[u.kind] ?? 2;
    if (u.kind === 'beauty') {   // salon products (the atlas's bottle row is wine and liquor), in runs of a metre or so
      const nr = Math.max(1, Math.round((xb - xa) / 1.1)), rw = (xb - xa - 0.06) / nr;
      for (let q = 0; q < nr; q++) { k.artSlot('packaging', xa + 0.03 + rw * (q + 0.5), y + 0.004 + 0.14, z0 + 0.22, rw - 0.02, 0.28, 0, -1, undefined, undefined, 'int.slice.shop_salon'); k.art[k.art.length - 1].text = `v${(wi + q) % 5}`; }
    } else {k.artSlot('packaging', (xa + xb) / 2, y + 0.004 + 0.25, z0 + 0.22, xb - xa - 0.06, 0.5, 0, -1, undefined, undefined, `int.slice.goods_row${row}`); { const a = k.art[k.art.length - 1]; if (a) { a.text = `${u.id}:${wi}`; a.shade = 0.95; } } }
    if (HERO.has(u.kind)) for (const fx of [0.18, 0.82]) { const x = xa + (xb - xa) * fx, v = hh(wi, fx * 10); if (xb - xa > 1.2 || fx < 0.5) goods(u.kind, x, y + 0.004, z0 + 0.1, v, fx < 0.5 ? 0 : 2); }
    const mid = (xa + xb) / 2;
    k.artSlot('notice', mid + (xb - xa) * 0.32, t0(y) + 0.08, z1 - 0.06, 0.12, 0.08, 0, -1, undefined, undefined, 'int.slice.price'); { const a = k.art[k.art.length - 1]; if (a) a.text = ['$1.98', 'SALE', '$4.95', '79c'][wi % 4]; }
    k.light(mid, Math.min(q.y1 - 0.15, sill + 1.3), WALL_T + 0.5, [1.0, 0.82, 0.58], 0.9, 'bulb', undefined, undefined, true);
  }
  k.use(pv);

  function t0(y: number) { return y + 0.004; }
  function goods(kind: string, x: number, y: number, z: number, v: number, i: number) {
    const col = (m: Mat, h: string) => tint(m, h);
    switch (kind) {
      case 'beauty': case 'barber': {   // wig stands and tonic bottles
        if (i % 2 === 0) { k.cyl(x, y, z, 0.06, 0.02, M.black, 10); k.cyl(x, y + 0.02, z, 0.015, 0.16, M.chrome, 6); G.bb(k, { x, z, yaw: 0 }, -0.07, y + 0.18, -0.08, 0.07, y + 0.36, 0.08, col(M.enamelWhite, '#d8c8b0'), 0.06); G.bb(k, { x, z: z + 0.01, yaw: 0 }, -0.085, y + 0.27, -0.09, 0.085, y + 0.4, 0.09, col(M.fabricBrown, ['#2a1a10', '#8a5a2a', '#c8a060'][Math.floor(v * 3)]), 0.07); }
        else for (let q = 0; q < 3; q++) k.cyl(x - 0.08 + q * 0.08, y, z, 0.025, 0.12 + q * 0.03, col(M.glass, ['#8a2a2a', '#2a5a3a', '#c89a3a'][q]), 8);
        return;
      }
      case 'bodega': {   // a pyramid of cans and a stack of boxes
        if (v < 0.5) { for (let r2 = 0; r2 < 3; r2++) for (let q = 0; q < 3 - r2; q++) k.cyl(x - 0.07 + q * 0.07 + r2 * 0.035, y + r2 * 0.1, z, 0.033, 0.1, col(M.paintRed, ['#c83a2a', '#d8b030', '#2a6a3a'][(i + r2) % 3]), 10); }
        else { G.bb(k, { x, z, yaw: v }, -0.12, y, -0.08, 0.12, y + 0.18, 0.08, col(M.paper, '#d8a030'), 0.005); G.bb(k, { x, z, yaw: v + 0.3 }, -0.1, y + 0.18, -0.07, 0.1, y + 0.32, 0.07, col(M.paper, '#3a5aa0'), 0.005); }
        return;
      }
      case 'clothing': case 'tailor': case 'garment_showroom': case 'fur_showroom': {   // a dress form, folded shirts, a bolt of cloth
        if (i % 2 === 0) { k.cyl(x, y, z, 0.08, 0.02, M.black, 10); k.cyl(x, y + 0.02, z, 0.012, 0.42, M.chrome, 6); G.bb(k, { x, z, yaw: 0 }, -0.13, y + 0.44, -0.08, 0.13, y + 0.88, 0.08, col(M.fabricBrown, ['#8a2a2a', '#2a3a5a', '#c8b898'][Math.floor(v * 3)]), 0.06); }
        else { for (let q = 0; q < 3; q++) G.bb(k, { x, z, yaw: 0.1 * q }, -0.13, y + q * 0.04, -0.1, 0.13, y + q * 0.04 + 0.038, 0.1, col(M.fabricBrown, ['#e8e0d0', '#6a8ab0', '#d8c8a0'][q]), 0.01); k.tube([x - 0.15, y + 0.17, z + 0.05], [x + 0.15, y + 0.17, z + 0.05], 0.05, col(M.fabricBrown, '#4a3a6a'), 10); }
        return;
      }
      case 'pawn': {   // a radio, a camera, a trumpet case
        if (v < 0.4) { G.bb(k, { x, z, yaw: 0 }, -0.14, y, -0.07, 0.14, y + 0.18, 0.07, col(M.wood, '#6a4428'), 0.03); k.cyl(x - 0.06, y + 0.09, z - 0.071, 0.04, 0.003, M.black, 12); }
        else if (v < 0.7) { G.bb(k, { x, z, yaw: 0.3 }, -0.07, y, -0.04, 0.07, y + 0.09, 0.04, M.black, 0.01); k.cyl(x, y + 0.045, z - 0.06, 0.03, 0.04, M.chrome, 10); }
        else G.bb(k, { x, z, yaw: -0.2 }, -0.17, y, -0.06, 0.17, y + 0.11, 0.06, col(M.vinylBrown, '#2a1a12'), 0.03);
        return;
      }
      case 'shoe_repair': {   // resoled shoes on the shelf, a polish tin
        for (const dx of [-0.06, 0.06]) G.bb(k, { x: x + dx, z, yaw: 0.2 }, -0.04, y, -0.13, 0.04, y + 0.07, 0.13, col(M.vinylBrown, v < 0.5 ? '#3a1e10' : '#1a1410'), 0.03);
        return;
      }
      case 'newsstand': {   // magazines fanned on the shelf
        for (let q = 0; q < 3; q++) k.obox(x - 0.08 + q * 0.08, y + 0.005 + q * 0.004, z, 0.1, 0.003, 0.13, 0.2 * q - 0.2, col(M.paper, ['#c83a2a', '#e8d8a0', '#2a4a8a'][q]));
        return;
      }
      case 'florist': {   // galvanized buckets of flowers
        k.cyl(x, y, z, 0.07, 0.16, col(M.steel, '#8a8a84'), 10, { r1: 0.085 });
        for (let q = 0; q < 6; q++) { const a = q * 1.05 + v; G.bb(k, { x: x + Math.cos(a) * 0.04, z: z + Math.sin(a) * 0.04, yaw: a }, -0.025, y + 0.18 + (q % 3) * 0.04, -0.025, 0.025, y + 0.23 + (q % 3) * 0.04, 0.025, col(M.paintRed, ['#c82a3a', '#e8c030', '#e8e0d8', '#c84a8a'][q % 4]), 0.02); }
        return;
      }
      default: {   // generic dry goods: boxes and a jar
        G.bb(k, { x, z, yaw: v }, -0.1, y, -0.07, 0.1, y + 0.14 + v * 0.1, 0.07, col(M.paper, ['#d8a030', '#c83a2a', '#3a5a8a'][i % 3]), 0.006);
      }
    }
  }
}

/**
 * The Corwin/Arden lessons at shop scale (oversight, slice sidewalk v1: "flat cream walls with even light, a hospital"):
 * the fill cut so the tubes fall off and the corners go dark, a nicotine gradient high on the long walls, a dirt band at
 * the skirting, a worn lane from the door to the back counter. Slice units only, after the generator; local, no rolls.
 */
export function shopAge(c: GenCtx) {
  const { k, unit: u } = c;
  const ci = k.cells.findIndex((cc) => cc.name === 'shop'); if (ci < 0) return;
  const [x0, , z0, x1, H, z1] = k.cells[ci].box as number[];
  k.fillOf(ci, 0.3);
  // the tubes a little dimmer (aged diffusers; no color shift, the lamps keep their own white): falloff and dark corners instead of an even wash
  const own = k.cells[ci].win !== undefined;   // the W 23rd St row sets its own light (rowShops.ts rowLight) and floor wear
  if (!own) for (const L of k.lights) if (L.cell === ci) { L.intensity *= 0.76; }
  const pv = k.cur; k.use(ci);
  const DIRT = tint(M.concrete, '#3e362c');
  for (const [wx, nx] of [[PARTY, 1], [u.w - PARTY, -1]] as [number, number][]) {
    smokeStain(k, wx, z0 + 0.3, wx, z1 - 0.2, nx, 0, H - 1.3, H - 0.02);
    const a = wx + nx * 0.003, b = wx + nx * 0.005; k.box(Math.min(a, b), 0, z0 + 0.3, Math.max(a, b), 0.12, z1 - 0.2, DIRT, { occlude: false });
  }
  if (!own) wornLane(k, u.door.t, WALL_T + 0.4, (x0 + x1) / 2, z1 - 1.4, 0.9, 0, u.kind === 'bar' ? [0.3, 0.24, 0.19] : u.kind === 'diner' ? [0.5, 0.48, 0.44] : undefined);
  k.use(pv);
}
