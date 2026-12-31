/**
 * Shared generator pieces: the generation context, the storefront shell (facade wall with a
 * recessed entry, display windows and transom, street portals), back rooms, and style picks by
 * building year (a 1890s cast-iron front gets a tin ceiling; a 1950s remodel gets acoustic tile
 * and an aluminium front).
 */
import { type Kit, type Opening, Rng } from '../kit/Kit';
import { M, type Mat, tint } from '../kit/materials';
import * as P from '../kit/props';
import type { UnitRec } from '../indexFormat';
import { fullShop, sliceUnit } from '../slice';
import { KINDS, type InteriorKind } from '../catalog';
import { facadeOpenings, groundCeiling, unitEra } from '../facade';
import { shipLadder } from './vertical';
import { bayWidth, sillFrac, windowFrac } from '../../shared/facade';

export interface BuildingInfo { id: number; use: number; style: number; year: number; floors: number; fh: number; top: number; gAvg: number; district: string; roof: boolean; address?: string; cond?: number }
export interface GenCtx {
  k: Kit;
  unit: UnitRec;
  b: BuildingInfo;
  r: Rng;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  /** footprint outer ring in unit-local x/z (for upper floors that spread beyond the unit rect) */
  ring: Float64Array | null;
  /** street name for signage/marker naming */
  street: string;
  /** ground-floor ceiling height */
  H: number;
  /** remodel era of the storefront: original | 1930s | 1950s-60s */
  era: 'original' | 'deco' | 'modern';
  /** open now (affects lights on/off baked as lamp state, shutters): handled at runtime; kept for gallery */
  hero?: string;
}
/** Content overrides of the shared grade for heroes (homes.json grades: Teddy's Corwin worn; Delphine kept; Nick pristine). */
export const HERO_COND: Record<string, number> = { 'interior.corwin_lobby': 1, 'interior.station_house_desk': 1, 'interior.penn_south_delphine': 3, 'interior.varelas_apartment': 4, 'interior.pennington_er': 1, 'interior.arden_lobby': 1, 'interior.varelas_office': 2, 'interior.herald_sq_station': 1 };
/** Low: run fn with a coarser tessellation edge (big room shells, long trims); other tiers unchanged. */
export function coarse<T>(k: Kit, t: number, fn: () => T): T { const t0 = k.tess; if (k.low) k.tess = t; try { return fn(); } finally { k.tess = t0; } }
export const WALL_T = 0.3; // facade wall thickness (engine facade quad at z=0)
export const PARTY = 0.12; // party-wall inset

export function makeCtx(k: Kit, unit: UnitRec, b: BuildingInfo, quality: GenCtx['quality'], ring: Float64Array | null, street: string): GenCtx {
  const r = new Rng(unit.seed ^ 0x51ed);
  const H = groundCeiling(b.fh);
  const era = unitEra(unit, b.year);
  const hc = unit.kind === 'hero' ? HERO_COND[unit.hero ?? ''] : undefined;
  k.setCondition(hc !== undefined ? hc : b.cond ?? 2);
  return { k, unit, b, r, quality, ring, street, H, era };
}

export function wallMatFor(c: GenCtx, kind: InteriorKind): Mat {
  const r = c.r;
  if (c.k.grade >= 4 && c.k.wr.chance(0.75)) return c.k.wr.pick([M.paneling, M.marble, M.wallpaper, M.panelingLight]);
  if (c.k.grade === 0 && c.k.wr.chance(0.5)) return c.k.wr.pick([M.brickPainted, tint(M.plasterCream, '#a89a7a'), M.brick]);
  switch (kind) {
    case 'diner': case 'coffee_shop': return r.pick([M.subway, M.plasterCream, tint(M.subway, '#d9cfae')]);
    case 'bar': return r.pick([M.paneling, M.wallpaper, M.brick, tint(M.plasterCream, '#8c6a4a')]);
    case 'barber': case 'beauty': return r.pick([M.subway, M.plasterBlue, tint(M.subway, '#c9d6c9'), M.plasterCream]);
    case 'pawn': case 'hardware': return r.pick([M.plasterCream, M.brickPainted, M.panelingLight]);
    case 'laundromat': return r.pick([M.plasterYellow, M.plasterBlue, tint(M.plasterCream, '#c9c19a')]);
    case 'clothing': case 'fur_showroom': case 'garment_showroom': return r.pick([M.wallpaper, M.plasterCream, M.panelingLight, M.wallpaperGreen]);
    default: return r.pick([M.plasterCream, M.plasterGreen, M.brickPainted, M.panelingLight, M.plasterYellow]);
  }
}
/** Goods strips on a run of shelves (oversight, slice sidewalk review: "untextured boxes"): on each level a card cut from
 *  the painted, labelled goods atlas (row `row`) stands at the back of the shelf facing the aisle, at true scale, and a
 *  row of paper price tags along the shelf edge. Local hash only (no shared-stream rolls). Levels as P.shelves draws them. */
export function goodsStrips(k: Kit, f: { x: number; z: number; yaw: number }, len: number, o: { h: number; d: number; levels: number; row: number; seed: string; /** no cards nearer the front than this z: real goods stand there (sliceHero.ts realGoods) */ from?: number }) {
  const nx = -Math.sin(f.yaw), nz = -Math.cos(f.yaw), lv = o.levels, step = (o.h - 0.25) / lv;
  for (let l = 0; l < lv; l++) {
    const y = 0.12 + l * step, ch = Math.min(0.5, step - 0.04);
    if (ch < 0.12) continue;
    // in runs of at most 2.5 m: one card per run keeps its texels (a 13 m strip was squeezed into a quarter atlas page)
    const nSeg = Math.max(1, Math.ceil((len - 0.04) / (o.from !== undefined ? 1.25 : 2.5))), segW = (len - 0.04) / nSeg;
    for (let sg = 0; sg < nSeg; sg++) {
      const [cx, cz] = P.toWorld(f, 0.02 + segW * (sg + 0.5), o.d * 0.82); const far = o.from !== undefined && cz < o.from;   // real goods stand here when the player is near: the card is their distance level
      k.artSlot('packaging', cx, y + ch / 2, cz, segW - 0.01, ch, nx, nz, undefined, undefined, `int.shelf.goods_row${o.row}`); { const a = k.art[k.art.length - 1]; if (a) a.text = /^b\d+[su]?\d*/.test(o.seed) ? `v${(l * 5 + sg * 3) % 7}` : `${o.seed}:${l}:${sg}`; if (a && far) a.when = { lod: 'far' }; }   // slice shops share seven paintings a row (atlas space)
    }
    for (let x = 0.15; x < len - 0.1; x += 0.36) {
      const [tx, tz] = P.toWorld(f, x, -0.004), hv = Math.sin(x * 31.7 + l * 7.3 + f.x) * 43758.5; const v = hv - Math.floor(hv);
      k.obox(tx, y - 0.04, tz, 0.022, 0.014, 0.002, f.yaw, tint(M.paper, v < 0.2 ? '#e8b030' : '#f0ece0'));
    }
  }
}
export function ceilingMatFor(c: GenCtx): Mat { return tint(ceilingBase(c), '#b4ac9c'); }   // slice sidewalk review: the shop ceiling was a blown-out white slab under the tubes
function ceilingBase(c: GenCtx): Mat { if (c.k.grade >= 4) return c.era === 'modern' ? M.ceilingPlaster : M.tin; return c.era === 'modern' ? (c.k.wr.chance(0.6) ? M.acoustic : M.ceilingPlaster) : c.era === 'deco' ? M.ceilingPlaster : M.tin; }
export function floorMatFor(c: GenCtx, kind: InteriorKind): Mat {
  const r = c.r;
  if (c.k.grade >= 4 && c.k.wr.chance(0.7)) return c.k.wr.pick([M.terrazzo, M.marble, M.carpetRed]);
  if (c.k.grade <= 1 && c.k.wr.chance(0.6)) return c.k.wr.pick([M.planksWorn, M.lino, M.linoGreen, M.concrete]);
  switch (kind) {
    case 'diner': return r.pick([M.checkerBW, M.checkerRed, M.terrazzo, M.lino]);
    case 'coffee_shop': return r.pick([M.hexWhite, M.terrazzo, M.lino, M.checkerBW]);
    case 'bar': return r.pick([M.hexWhite, M.planksWorn, M.lino, tint(M.hexWhite, '#b9ad96')]);
    case 'barber': case 'beauty': return r.pick([M.checkerBW, M.hexWhite, M.lino]);
    case 'deli': case 'bodega': case 'liquor': return r.pick([M.lino, M.hexWhite, M.planksWorn, M.linoGreen]);
    case 'laundromat': return r.pick([M.lino, M.linoGreen, M.terrazzo]);
    case 'clothing': case 'fur_showroom': case 'garment_showroom': return r.pick([M.carpetRed, M.carpetGreen, M.planks, M.terrazzo]);
    default: return r.pick([M.planksWorn, M.lino, M.linoGreen, M.hexWhite]);
  }
}

/** The street door's walking path (validator doorway rule, gameplay 10 Dec M1.3): the x band a 0.3 m capsule needs through
 *  the door and the z dressing must keep behind (0.9 m past the leaf plus the capsule and a margin). */
export function doorPath(s: { doorX: number; doorZ: number }, dw = 1.0) { return { x0: s.doorX - dw / 2 - 0.35, x1: s.doorX + dw / 2 + 0.35, z: s.doorZ + 1.3 }; }
/** Does an x span [xa, xb] stand in the street door's path band? */
export function inDoorPath(s: { doorX: number; doorZ: number }, xa: number, xb: number) { const p = doorPath(s); return Math.max(xa, xb) > p.x0 && Math.min(xa, xb) < p.x1; }
/** A floor box clear of the street door's path (its x span outside the path band, or its front behind the path's depth). */
export function clearOfDoor(s: { doorX: number; doorZ: number }, x0: number, x1: number, zFront: number) { return !inDoorPath(s, x0, x1) || zFront >= doorPath(s).z; }
export interface ShopShell {
  cell: number;
  /** interior usable box (inside the walls) */
  x0: number; x1: number; z0: number; z1: number; H: number;
  /** clear zone in front of the door (keep props out) */
  doorX: number; doorZ: number;
  /** display window spans along x (for window displays) */
  windows: [number, number][];
  backCell: number | null;
  /** back wall door x (into the back room), if any */
  backDoorX: number | null;
  wall: Mat; floor: Mat; ceil: Mat;
}

/**
 * Storefront: room shell, facade wall with the street door (recessed alcove or flush), display
 * windows with a raised display bed, transom; a back room behind a partition if deep enough.
 */
/** shops behind a front whose windows are clear glass on the real room (exteriors' ShopDress.open) */
export const OPEN_FRONTS = new Set(['b1896u7', 'b1896s6', 'interior.zelnicks']);
/** shops whose show windows are closed boxes of exteriors' own (541 to 547 Ninth Avenue, garment/longRow.ts: 1.42 m behind the wall line): how deep that strip is.
 *  The room starts behind it; a short passage leads in from the street door. */
export const BOXED_FRONTS: Record<string, number> = { b1122u1: 1.5, b1122u2: 1.5, b1122u3: 1.5 };
export function shopShell(c: GenCtx, kind: InteriorKind, o: { back?: number | false; noWindows?: boolean; wall?: Mat; floor?: Mat; ceil?: Mat; /** a bar on High: bare brick is smoked brown or painted over */ smoky?: boolean } = {}): ShopShell {
  const boxed = BOXED_FRONTS[c.unit.id] ?? 0; if (boxed) o = { ...o, noWindows: true };
  const { k, unit: u, r } = c, top = Math.max(0, ...facadeOpenings(u, c.b.year, c.b.fh).map((q) => q.y1));
  // lunch counters and bars hang their tin low, just clear of the show windows (look critic: "as high and wide as a hall"); what is above it is nobody's business
  const H = kind === 'diner' || kind === 'coffee_shop' || kind === 'bar' ? Math.min(c.H, Math.max(3.1, top + 0.12)) : c.H;
  const W = u.w, D = u.d;
  const x0 = PARTY, x1 = W - PARTY, z0 = WALL_T, z1 = D - PARTY;
  let wall = o.wall ?? wallMatFor(c, kind), floor = o.floor ?? floorMatFor(c, kind); const ceil = o.ceil ?? ceilingMatFor(c);
  // slice shopfronts (oversight, sidewalk review: "flat cream walls with even light, a hospital"): the viewer's exposure
  // adapts to the room, so contrast has to come from albedo: walls a good shade darker, floors a little, as decades of smoke
  // and mopping leave them (the lamps then pool and the corners fall away)
  let ceilS = ceil;
  if (o.smoky && wall.pat === M.brick.pat && (wall.p ?? 0) < 0.5) wall = c.unit.seed % 3 === 0 ? tint(M.brickPainted, '#6a523c', { wear: 0.8 }) : tint(M.brick, '#62402f', { wear: 0.7 });
  if (fullShop(c.unit) && kind === 'pawn') wall = tint(M.plasterGreen, '#b0ab88', { wear: 0.9 });   // the old block pattern read as a game texture
  if (fullShop(c.unit) && kind === 'beauty') wall = tint(M.plasterCream, '#dcc3a4', { wear: 0.75 });
  if (fullShop(c.unit) && kind === 'bodega') wall = tint(M.plasterCream, '#cfc09a', { wear: 0.9 });   // painted plaster, decades of grime (the room's reference finish)
  if (fullShop(c.unit)) {
    // hero slice shops (oversight, live boards: "flat untextured colour; scuffed lino, pressed tin"): a period floor per kind and
    // a pressed-tin ceiling, the walls and floors a shade down as before
    if (!o.floor) floor = kind === 'beauty' || kind === 'barber' ? M.checkerBW : kind === 'pawn' ? M.planksWorn : kind === 'bodega' || kind === 'deli' ? tint(M.lino, '#a3907a', { wear: 0.8 }) : floor;
    if (!o.ceil) ceilS = tint(M.tin, '#c8bea4', { wear: 0.85 });
    wall = { ...wall, c: [wall.c[0] * 0.72, wall.c[1] * 0.68, wall.c[2] * 0.6] }; floor = { ...floor, c: [floor.c[0] * 0.85, floor.c[1] * 0.82, floor.c[2] * 0.78] };
  }
  const backDepth = o.back === false ? 0 : (o.back ?? (D > 9 ? Math.min(4.5, D * 0.28) : 0));
  const zb = backDepth > 0 ? z1 - backDepth : z1; // partition line
  const main = k.cell('shop', [x0, 0, 0, x1, H, zb], 0);
  const dt = u.door.t, dw = u.door.w, recess = u.door.recess;
  const doorH = 2.25, winTop = Math.min(H - 0.35, 2.9);
  const fo = facadeOpenings(u, c.b.year, c.b.fh).filter((q) => !(o.noWindows && q.kind === 'window'));
  const sill = fo.find((q) => q.kind === 'window')?.y0 ?? 0.55;
  const frame = c.era === 'modern' ? tint(M.chrome, '#a8a49a') : c.era === 'deco' ? M.steel : M.paintDarkGreen;
  const ops: Opening[] = fo.map((q) => ({ s0: q.s0, s1: q.s1, y0: q.y0, y1: q.y1, depth: WALL_T, revealMat: frame }));
  const windows: [number, number][] = fo.filter((q) => q.kind === 'window').map((q) => [q.s0, q.s1]);
  const door = fo.find((q) => q.kind === 'door' || q.kind === 'alcove')!;
  const a0 = door.s0, a1 = door.s1;
  // facade inner wall, at z = WALL_T, visible from inside (side=1 for +x travel faces +z)
  k.wall(0, WALL_T, W, WALL_T, 0, H, wall, 1, ops.map((q) => ({ ...q, depth: 0 })));
  // reveals: through-wall jambs between z=0 and z=WALL_T (visible from the street and inside)
  if (!sliceUnit(u) && !OPEN_FRONTS.has(u.id)) for (const q of ops) revealBox(k, q.s0, q.s1, q.y0, q.y1, frame, q.y0 > 0.01);   // (exteriors' fronts bring their own reveals)
  // above-ceiling spandrel cap so you can't see into the wall from the street
  if (OPEN_FRONTS.has(u.id)) {   // exteriors 5's clear window is taller and wider than the room: what it shows round the room's own openings is a dark board, not the street behind
    const DARK = tint(M.woodDark, '#2b2520', { wear: 0.6 }), E = 0.45, q = (a: number, b: number, y0: number, y1: number) => { if (b - a > 0.01 && y1 - y0 > 0.01) k.quad([a, y0, 0.05], [b - a, 0, 0], [0, y1 - y0, 0], [0, 0, -1], DARK, { tess: 99 }); };
    const os = ops.slice().sort((a, b) => a.s0 - b.s0); let at = -E; for (const o of os) { if (o.s0 > at - 0.01) q(at, o.s0, -0.05, 4.7); /* a transom shares its door's place: boards only where neither is */ if (os.some((p) => p !== o && Math.abs(p.s0 - o.s0) < 0.05 && p.y0 < o.y0)) continue; let y = -0.05; for (const p of os.filter((e) => Math.abs(e.s0 - o.s0) < 0.05).sort((e, g) => e.y0 - g.y0)) { q(o.s0, o.s1, y, p.y0); y = p.y1; } q(o.s0, o.s1, y, 4.7); at = Math.max(at, o.s1); } q(at, W + E, -0.05, 4.7);
    for (const o of os) { for (const x of [o.s0, o.s1]) k.quad([x, Math.max(0, o.y0), 0.05], [0, 0, WALL_T - 0.05], [0, o.y1 - Math.max(0, o.y0), 0], [x === o.s0 ? 1 : -1, 0, 0], DARK, { tess: 99 }); k.quad([o.s0, o.y1, 0.05], [o.s1 - o.s0, 0, 0], [0, 0, WALL_T - 0.05], [0, -1, 0], DARK, { tess: 99 }); if (o.y0 > 0.02) k.quad([o.s0, o.y0, 0.05], [o.s1 - o.s0, 0, 0], [0, 0, WALL_T - 0.05], [0, 1, 0], DARK, { tess: 99 }); }
  }
  // glass + street portals
  const boarded = k.grade === 0 && k.wr.chance(0.55); // derelict storefronts: plywood over the display glass (DOCUMERICA street refs)
  const theirs = !!sliceUnit(u);   // Madison Square fronts are exteriors' (slice.ts): the glass, mullions and transom bar are theirs, 0.35 m farther out
  for (const [s0, s1] of windows) {
    if (boarded) for (let x = s0; x < s1 - 0.05; x += 1.22) k.box(x, sill - 0.05, 0.08, Math.min(s1, x + 1.2), winTop + 0.05, 0.1, tint(M.planksWorn, '#8a7a5a'), { occlude: true, collide: true });
    if (!theirs) k.box(s0, sill, 0.06, s1, winTop, 0.075, M.glass, { glass: true, occlude: false });
    k.portalRect(main, -1, s0, 0.06, s1, 0.06, sill, winTop);
    // display bed (raised platform behind the glass), with a low back screen on older fronts
    const bedD = r.range(0.8, 1.2);
    // the bed keeps out of the way in: a show window beside a flush door in the same bay ran up to its frame
    const e0 = recess > 0 || s0 > dt ? Math.max(s0, recess > 0 ? s0 : dt + dw / 2 + 0.36) : s0, e1 = recess > 0 || s1 < dt ? Math.min(s1, recess > 0 ? s1 : dt - dw / 2 - 0.36) : s1;
    if (e1 - e0 > 0.2) k.box(e0, 0, WALL_T, e1, sill, WALL_T + bedD, c.era === 'modern' ? M.carpetRed : M.planks, { collide: true });
    if (!boarded) k.beds.push({ x0: e0 + 0.02, x1: e1 - 0.02, y: sill + 0.002, z0: WALL_T, z1: WALL_T + bedD - 0.03, top: winTop });
    k.box(e0, sill, WALL_T + bedD - 0.03, e1, sill + 0.01, WALL_T + bedD, M.woodDark, { occlude: false });
    if (theirs) continue;
    // transom bars and a mullion every ~1.5 m
    const nm = Math.floor((s1 - s0) / 1.6);
    for (let m = 1; m <= nm; m++) { const x = s0 + ((s1 - s0) * m) / (nm + 1); k.box(x - 0.025, sill, 0.04, x + 0.025, winTop, 0.09, frame, { occlude: false }); }
    if (winTop < H - 0.6 && c.era !== 'modern') k.box(s0, winTop - 0.55, 0.04, s1, winTop - 0.5, 0.09, frame, { occlude: false });
  }
  if (!theirs && recess === 0 && winTop - doorH > 0.4) {   // (over exteriors' doors the light and its bar are theirs too)
    k.box(a0, doorH + 0.08, 0.06, a1, winTop, 0.075, M.glass, { glass: true, occlude: false });
    k.box(a0, doorH, 0.04, a1, doorH + 0.08, WALL_T + 0.02, frame, { occlude: false });   // (2 cm proud: flush, it flickered with the wall over the door)
  }
  // the street door
  let doorZ = 0.12;
  if (recess > 0) {
    // alcove: tiled floor, angled-in display glass on both sides (modelled straight), door at the back
    const zr = Math.min(recess, (zb - z0) * 0.4);
    doorZ = zr;
    k.floor(a0, 0, a1, zr + 0.02, 0.005, tint(M.hexWhite, '#cfc6b0'));
    k.ceiling(a0, 0.0, a1, zr, winTop, M.ceilingPlaster);
    for (const side of [0, 1]) {
      const x = side ? a1 : a0;
      // display glass flanking the alcove, low bulkhead below it
      k.box(x - 0.02, sill, 0.05, x + 0.02, winTop, zr, M.glass, { glass: true, occlude: false });
      k.box(x - 0.05, 0, 0.05, x + 0.05, sill, zr, frame, { collide: true });
      k.collider({ c: [x, winTop / 2, (zr + 0.05) / 2], h: [0.05, winTop / 2, (zr - 0.05) / 2], yaw: 0 });
    }
    // back wall of the alcove (the door wall) across a0..a1 at z=zr, with the door opening
    const doorOp: Opening = { s0: dt - dw / 2 - a0, s1: dt + dw / 2 - a0, y0: 0, y1: doorH, depth: 0 };
    k.wall(a0, zr, a1, zr, 0, winTop, frame, -1, [doorOp, { s0: doorOp.s0, s1: doorOp.s1, y0: doorH + 0.08, y1: winTop - 0.05 }]);
    k.wall(a0, zr + 0.06, a1, zr + 0.06, 0, H, wall, 1, [doorOp, { s0: doorOp.s0, s1: doorOp.s1, y0: doorH + 0.08, y1: winTop - 0.05 }], { collide: false });
    k.box(dt - dw / 2, doorH + 0.08, zr + 0.02, dt + dw / 2, winTop - 0.05, zr + 0.035, M.glass, { glass: true, occlude: false });
    // alcove side display windows open into the room: the display beds continue to the alcove
    k.portalRect(main, -1, a0, 0.0, a1, 0.0, 0, winTop);
  } else {
    k.portalRect(main, -1, a0, 0.0, a1, 0.0, 0, doorH);
  }
  k.door(`${u.id}:street`, dt - dw / 2, 0, doorZ + 0.03, dw, doorH, 0, -1, { street: true, glazed: true, locked: u.locked, cellA: main, cellB: -1, mat: c.era === 'modern' ? tint(M.chrome, '#a8a49a') : M.woodDark });
  if (!u.locked) for (const shut of [false, true]) { k.artSlot('notice', dt, Math.min(1.62, doorH - 0.45), doorZ - 0.012, 0.27, 0.17, 0, -1, undefined, undefined, 'int.shop.turncard'); Object.assign(k.art[k.art.length - 1], { text: shut ? 'CLOSED|PLEASE CALL AGAIN' : 'OPEN|COME IN', when: { shut } }); }
  k.marker('spawn', dt, 0, doorZ + 1.2, 'entry');
  // room shell (facade wall built above)
  // architecture layer: pre-war shops get a dado (tile for food, beadboard or panelled wainscot elsewhere)
  let dado: Mat | undefined = c.era === 'modern' ? undefined : (['diner', 'deli', 'bakery', 'butcher', 'luncheonette', 'bar'] as string[]).includes(kind) ? (r.chance(0.5) ? M.subway : tint(M.hexWhite, '#d8d0bc')) : r.chance(0.75) ? (r.chance(0.5) ? M.paneling : tint(M.panelingLight, '#8a6a48')) : undefined;
  // tile stops at door-head height and paint goes on above it (look critic 7: "one repeated tile" up to the ceiling)
  const tiled = (kind === 'diner' || kind === 'coffee_shop') && wall.pat === M.subway.pat, tile = wall; if (tiled) { wall = tint(M.plasterCream, '#c4ae7a', { wear: 0.9 }); if (fullShop(c.unit)) wall = { ...wall, c: [wall.c[0] * 0.8, wall.c[1] * 0.78, wall.c[2] * 0.72] }; dado = { ...tile, c: [tile.c[0] * 0.78, tile.c[1] * 0.73, tile.c[2] * 0.6], wear: 0.85 }; k.dadoTop = 1.98; }   // (glaze gone yellow behind the smoke)
  k.room(x0, z0, x1, zb, 0, H, { floor, wall, ceiling: ceilS }, {}, { skip: ['z0', ...(backDepth > 0 ? ['z1' as const] : [])], dado });
  // side walls between facade and z0 (wall thickness strip) closed by the party walls already
  k.floor(x0, 0.0, a0, z0, 0, floor); k.floor(a1, 0.0, x1, z0, 0, floor);
  k.ceiling(x0, 0, x1, z0, H, ceilS);
  // (baseboards now come from room()'s architecture layer)
  let backCell: number | null = null, backDoorX: number | null = null;
  if (backDepth > 0) {
    const bdx = r.chance(0.5) || c.unit.roofAccess ? x0 + 0.5 : x1 - 1.4;   /* the roof stair has the right corner */ backDoorX = bdx + 0.45;
    const bop: Opening = { s0: x1 - (bdx + 0.9), s1: x1 - bdx, y0: 0, y1: 2.1, depth: 0.12 };
    // partition, visible both sides
    k.wall(x1, zb, x0, zb, 0, H, wall, 1, [bop]);
    k.trimEdge(x1, zb, x0, zb, 0, H, [bop], wall, dado, false); k.dadoTop = 1.05;
    backCell = k.cell('back', [x0, 0, zb + 0.12, x1, H, z1], 0);
    k.wall(x0, zb + 0.12, x1, zb + 0.12, 0, H, M.plasterCream, 1, [{ s0: bdx - x0, s1: bdx - x0 + 0.9, y0: 0, y1: 2.1 }], { collide: false });
    k.room(x0, zb + 0.12, x1, z1, 0, H, { floor: M.concrete, wall: r.pick([M.plasterCream, M.brickPainted, M.brick]), ceiling: M.ceilingPlaster }, {}, { skip: ['z0'] });
    k.portalRect(main, backCell, bdx + 0.9, zb, bdx, zb, 0, 2.1);
    k.door(`${u.id}:back`, bdx, 0, zb + 0.06, 0.9, 2.05, 0, 1, { cellA: main, cellB: backCell, locked: r.chance(0.35), mat: M.woodDark });
    k.use(main);
  }
  if (boxed) {   // the backs of the window boxes, and the passage between them
    const a = Math.max(x0, dt - dw / 2 - 0.12), b = Math.min(x1, dt + dw / 2 + 0.12); k.wall(x0, boxed, x1, boxed, 0, H, wall, 1, [{ s0: a - x0, s1: b - x0, y0: 0, y1: H - 0.35, depth: 0 }]);
    for (const [x, n] of [[a, 1], [b, -1]]) k.quad([x, 0, WALL_T], [0, 0, boxed - WALL_T], [0, H, 0], [n, 0, 0], wall);
    for (const [p, q] of [[x0, a], [b, x1]]) if (q - p > 0.05) k.collider({ c: [(p + q) / 2, H / 2, (WALL_T + boxed) / 2], h: [(q - p) / 2, H / 2, (boxed - WALL_T) / 2], yaw: 0 });
    return { cell: main, x0, x1, z0: boxed, z1: zb, H, doorX: dt, doorZ: boxed + 0.9, windows: [], backCell, backDoorX, wall, floor, ceil: ceilS };
  }
  return { cell: main, x0, x1, z0, z1: zb, H, doorX: dt, doorZ: doorZ + 1.4, windows, backCell, backDoorX, wall, floor, ceil: ceilS };
}

/** Through-wall reveal frame for an opening (z from 0 to WALL_T): jambs, head, optional sill. */
export function revealBox(k: Kit, s0: number, s1: number, y0: number, y1: number, mat: Mat, sill: boolean) {
  k.quad([s0, y0, 0], [0, 0, WALL_T], [0, y1 - y0, 0], [1, 0, 0], mat);
  k.quad([s1, y0, 0], [0, 0, WALL_T], [0, y1 - y0, 0], [-1, 0, 0], mat);
  k.quad([s0, y1, 0], [s1 - s0, 0, 0], [0, 0, WALL_T], [0, -1, 0], mat);
  if (sill) k.quad([s0, y0, 0], [s1 - s0, 0, 0], [0, 0, WALL_T], [0, 1, 0], mat);
}

/** Lights for a shop by era: fluorescent rows (modern), schoolhouse globes (deco), pendants (original). */
export function shopLights(c: GenCtx, s: ShopShell, o: { intensity?: number; kind?: 'fluor' | 'globe' | 'pendant' | 'bulb' } = {}) {
  const { k } = c;
  // grade-driven fixtures (references: grade 3-4 chandeliers and pendants, Gottscho 1939-41; grade 0-1 bare bulbs and tubes, DOCUMERICA 1973-74)
  const g = k.grade;
  let kind: 'fluor' | 'globe' | 'pendant' | 'bulb' | 'chandelier' = o.kind ?? (c.era === 'modern' ? 'fluor' : c.era === 'deco' ? 'globe' : 'pendant');
  if (g >= 4 && kind !== 'fluor') kind = 'chandelier';
  else if (g >= 4 && kind === 'fluor') kind = 'globe';
  else if (g <= 1 && kind === 'pendant') kind = k.wr.chance(0.5) ? 'bulb' : 'pendant';
  else if (g === 0) kind = k.wr.chance(0.6) ? 'bulb' : kind;
  const I = o.intensity ?? 1;
  const W = s.x1 - s.x0, D = s.z1 - s.z0;
  const cols = Math.max(1, Math.round(W / 3.2)), rows = Math.max(1, Math.round(D / 3.2));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = s.x0 + ((i + 0.5) * W) / cols, z = s.z0 + ((j + 0.5) * D) / rows;
    if (kind === 'fluor') P.fluorescent(k, x, z, s.H, 1.22, 2.6 * I, Math.PI / 2, c.r.chance(0.08) ? 1 : 0);
    else if (kind === 'chandelier') P.chandelier(k, x, z, s.H, 3.0 * I);
    else if (kind === 'globe') P.globeLight(k, x, z, s.H, 2.4 * I);
    else if (kind === 'pendant') P.pendant(k, x, z, s.H, Math.min(1.2, s.H - 2.5), 2.6 * I);
    else P.bareBulb(k, x, z, s.H, 1.6 * I);
  }
}

/**
 * A fitting `len` long along the back wall (from s.x0 + along) moved or cut so that it never stands across the back-room door;
 * null when less than `min` is left. The shelves, coolers, benches and counters there covered one back door in five.
 */
export function backRun(s: ShopShell, along: number, len: number, min = 0.8): [number, number] | null {
  if (s.backDoorX === null) return [along, len];
  const a = s.backDoorX - 0.62 - s.x0, b = s.backDoorX + 0.62 - s.x0, W = s.x1 - s.x0;
  if (along + len <= a || along >= b) return [along, len];
  const left = a - 0.2, right = W - 0.2 - b, L = Math.min(len, Math.max(left, right)); if (L < min) return null;
  return right >= left ? [b, L] : [Math.min(along, a - L), L];
}
/** How far short of the back wall a counter run along `side` stops, so its end doesn't close the back-room door. */
export const backGap = (s: ShopShell, side: 'x0' | 'x1') => (s.backDoorX !== null && s.backDoorX > (s.x0 + s.x1) / 2 === (side === 'x1') ? 1.5 : 0);

/** Fill a back room with storage clutter, a desk or a kitchen by kind. Returns nothing. */
export function backRoom(c: GenCtx, s: ShopShell, style: 'storage' | 'kitchen' | 'office') {
  if (s.backCell === null) return;
  const { k, r } = c; k.use(s.backCell);
  const b = k.cells[s.backCell].box; const x0 = b[0], z0 = b[2], z1 = b[5], X1 = b[3];
  const x1 = c.unit.roofAccess && X1 - x0 > 3.9 ? X1 - 2.0 : X1;   // the ship's stair to the roof has the back right corner to itself (a stove stood on its foot)
  P.bareBulb(k, (x0 + x1) / 2, (z0 + z1) / 2, s.H, 1.4);
  if (style === 'kitchen') {
    P.counter(k, { x: x0 + 0.1, z: z1 - 0.7, yaw: 0 }, Math.min(3, x1 - x0 - 0.3), { top: M.steel, front: M.steel, h: 0.9, overhang: 0.02 });
    k.box(x1 - 1.1, 0, z1 - 0.9, x1 - 0.1, 0.9, z1 - 0.1, M.black, { collide: true });
    k.box(x1 - 1.0, 0.9, z1 - 0.8, x1 - 0.2, 0.93, z1 - 0.2, M.steel);
    P.sink(k, { x: x0 + 0.5, z: z0 + 0.35, yaw: Math.PI });
  } else if (style === 'office') {
    P.desk(k, { x: (x0 + x1) / 2, z: z1 - 1.3, yaw: 0 }, 1.4, 0.7, M.woodDark);
    P.chair(k, { x: (x0 + x1) / 2, z: z1 - 0.35, yaw: Math.PI });
    P.fileCabinet(k, { x: x1 - 0.4, z: z1 - 0.75, yaw: 0 });
    k.box(x0 + 0.1, 0, z1 - 0.7, x0 + 0.8, 0.9, z1 - 0.1, M.black, { collide: 'cover' }); // safe
    k.marker('safe', x0 + 0.45, 0.9, z1 - 0.8, 'office safe');
  }
  // cartons stacked along a wall
  for (let x = x0 + 0.2; x < x1 - 0.6; x += r.range(0.5, 0.8)) {
    if (r.chance(0.35)) continue;
    let y = 0; const h = r.int(1, 4);
    const inDoor = s.backDoorX !== null && x + 0.48 > s.backDoorX - 0.8 && x < s.backDoorX + 0.8;   // never across the door it was carried through
    for (let q = 0; q < h; q++) { const hh = r.range(0.3, 0.45); if (!inDoor) k.box(x, y, z0 + 0.15, x + 0.48, y + hh, z0 + 0.6, tint(M.paper, r.pick(['#b8996a', '#a98a5a', '#c4a87a'])), { collide: q === 0 }); y += hh; }
  }
  k.marker('hide', (x0 + X1) / 2, 0, (z0 + z1) / 2, 'back room');
  if (c.unit.roofAccess) shipLadder(c, s.backCell, s.H);
  k.use(s.cell);
}

export { KINDS };

// ---------------------------------------------------------------- engine facade grid alignment (src/shared/facade.ts)
/**
 * Upper-floor window openings on the unit's facade, seated on the engine's bay grid: centres where the ring coordinate
 * (unit.ringU + ringDir * x) sits mid-bay. Returns local [s0, s1] spans within [x0, x1].
 */
export function bayWindowSpans(c: GenCtx, x0: number, x1: number): [number, number][] {
  const bay = bayWidth(c.b.style), w = bay * windowFrac(c.b.style), ru = c.unit.ringU ?? 0, dir = c.unit.ringDir ?? 1;
  const out: [number, number][] = [];
  const uA = ru + dir * x0, uB = ru + dir * x1;
  for (let k = Math.floor(Math.min(uA, uB) / bay) - 1; k <= Math.ceil(Math.max(uA, uB) / bay) + 1; k++) {
    const x = (k * bay + bay / 2 - ru) * dir;
    if (x - w / 2 >= x0 + 0.15 && x + w / 2 <= x1 - 0.15) out.push([x - w / 2, x + w / 2]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
/** Local y range of the engine's window on floor f (sill and head as fractions of the shared floor height). */
export function floorWindowY(c: GenCtx, f: number): [number, number] {
  const fh = c.b.fh, base = (c.b.gAvg - c.unit.y) + f * fh;
  const head = c.b.style === 2 || c.b.style === 3 ? 0.86 : 0.84;
  return [base + sillFrac(c.b.style) * fh, base + head * fh];
}

/** Point-in-ring (unit-local footprint). */
export function inRing(r: Float64Array, x: number, z: number) {
  let ins = false; const n = r.length / 2;
  for (let k = 0, j = n - 1; k < n; j = k++) {
    const xi = r[2 * k], zi = r[2 * k + 1], xj = r[2 * j], zj = r[2 * j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
type R4 = [number, number, number, number];
/**
 * Grow a rectangle [x0,z0,x1,z1] from `seed` inside the footprint, one 0.5 m strip at a time per side,
 * up to `max` extents, staying clear of `avoid` rects. With no footprint, the seed grows to `max`.
 */
/** Calls fn for the (up to four) pieces of a floor left round a stairwell. One slab across the well is a lid nobody can climb through. */
export function aroundWell(f: R4, w: R4, fn: (x0: number, z0: number, x1: number, z1: number) => void) {
  for (const [a, b, p, q] of [[f[0], f[1], f[2], w[1]], [f[0], w[3], f[2], f[3]], [f[0], Math.max(f[1], w[1]), w[0], Math.min(f[3], w[3])], [w[2], Math.max(f[1], w[1]), f[2], Math.min(f[3], w[3])]]) if (p - a > 0.02 && q - b > 0.02) fn(a, b, p, q);
}
export function fitRect(ring: Float64Array | null, seed: R4, max: R4, avoid: R4[] = [], margin = 0.25): R4 {
  const r: R4 = [...seed];
  const ok = (x0: number, z0: number, x1: number, z1: number) => {
    for (let x = x0; x <= x1 + 1e-6; x += Math.max(0.25, (x1 - x0) / Math.ceil((x1 - x0) / 0.6))) for (let z = z0; z <= z1 + 1e-6; z += Math.max(0.25, (z1 - z0) / Math.ceil((z1 - z0) / 0.6))) {
      if (ring && !inRing(ring, Math.min(Math.max(x, x0 + margin), x1 - margin), Math.min(Math.max(z, z0 + margin), z1 - margin))) return false;
      for (const a of avoid) if (x > a[0] + 0.01 && x < a[2] - 0.01 && z > a[1] + 0.01 && z < a[3] - 0.01) return false;
    }
    return true;
  };
  if (!ok(...r)) return [0, 0, 0, 0];
  const grow = [true, true, true, true];
  while (grow.some((g) => g)) {
    if (grow[0]) { if (r[0] - 0.5 >= max[0] && ok(r[0] - 0.5, r[1], r[0], r[3])) r[0] -= 0.5; else grow[0] = false; }
    if (grow[2]) { if (r[2] + 0.5 <= max[2] && ok(r[2], r[1], r[2] + 0.5, r[3])) r[2] += 0.5; else grow[2] = false; }
    if (grow[3]) { if (r[3] + 0.5 <= max[3] && ok(r[0], r[3], r[2], r[3] + 0.5)) r[3] += 0.5; else grow[3] = false; }
    if (grow[1]) { if (r[1] - 0.5 >= max[1] && ok(r[0], r[1] - 0.5, r[2], r[1])) r[1] -= 0.5; else grow[1] = false; }
  }
  return r;
}
