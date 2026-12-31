/**
 * Diners, coffee shops, luncheonettes, bars, delis: the counter trades. Layouts follow 1970s
 * Manhattan storefront practice: a long counter with stools down one party wall, booths or deuces
 * down the other, a back bar with urns and a pie case, and the kitchen or office behind.
 */
import { fullShop } from '../slice';
import { M, Pat, tint } from '../kit/materials';
import { bodegaHero, realGoods, nearZ } from './sliceHero';
import { coffeeHero } from './rowShops';
import { deliDress } from './shops3';
import type { Frame } from '../kit/props';
import * as P from '../kit/props';
import * as D from '../kit/dress';
import * as LC from '../kit/lunchCounter';
import { barLight, dinerLife, hooks, sheet, specials } from './lunchLife';
import { foodHere } from '../foodSpots';
import * as S70 from '../kit/seventies';
import { type GenCtx, type ShopShell, shopShell, shopLights, backGap, backRun, backRoom, inDoorPath, doorPath, clearOfDoor, goodsStrips } from './common';
import { smokeStain } from '../kit/wear';
import { wornLane } from './heroes/pennDress';

export type Side = 'x0' | 'x1' | 'z1';
/** where counterRun put a diner's griddle (world x, z), for the grease dressing */
/** counters whose wall has no room for a hood beside the menu boards */
const noHood = new WeakSet<ShopShell>();
const grillAt = new WeakMap<ShopShell, [number, number]>();
/** Frame on a wall: frame x runs along the wall, frame z points into the wall; `depth` from the wall. */
export function wallFrame(s: ShopShell, side: Side, along: number, depth: number): Frame {
  if (side === 'z1') return { x: s.x0 + along, z: s.z1 - depth, yaw: 0 };
  if (side === 'x1') return { x: s.x1 - depth, z: s.z1 - along, yaw: Math.PI / 2 };
  return { x: s.x0 + depth, z: s.z0 + along, yaw: -Math.PI / 2 };
}

/** A shallow room (181 of 1,423 had no counter at all, 30 Dec): the counter stands across it before the back wall, the staff's lane and the back
 *  counter behind, open at the end away from `side`. Nothing where even that has no room between the door's path and the wall */
function crossCounter(c: GenCtx, s: ShopShell, side: 'x0' | 'x1', o: { seat: typeof M.vinylRed; top: typeof M.formicaCream; front: typeof M.formicaRed; backBar: 'diner' | 'bar' | 'deli' }) {
  const { k } = c, bar = o.backBar === 'bar', W = s.x1 - s.x0, dp = doorPath(s), most = Math.min(3.6, W - (W >= 6.9 ? 2.95 : 2.1)), beside = Math.min(most, side === 'x1' ? s.x1 - dp.x1 - 0.05 : dp.x0 - s.x0 - 0.05);
  // the usual depths, then a tight lunch stand's; where the door's path reaches the counter it keeps to one side of it
  let zf = 0, len = 0, BD = 0.55, CD = 0.55; for (const [b, lane, d] of [[0.55, 0.8, 0.55], [0.42, 0.68, 0.48]]) { const z = s.z1 - b - lane - d, l = z >= dp.z - 0.02 ? most : z >= s.z0 + 0.95 ? beside : 0; if (l >= 1.3 && l > len + 0.4) { zf = z; len = l; BD = b; CD = d; } } if (len < 1.3) return;
  const a0 = side === 'x1' ? W - len - 0.03 : 0.03, x0 = s.x0 + a0, h = bar ? 1.07 : 1.0, cf: Frame = { x: x0, z: zf, yaw: 0 };
  P.counter(k, cf, len, { h, d: CD, top: o.top, front: o.front, overhang: 0.2 });
  // the back counter, stopping short of the back room's door
  let b0 = 0, b1 = len; if (s.backDoorX !== null) { const d0 = s.backDoorX - 0.62 - x0, d1 = s.backDoorX + 0.62 - x0; if (d1 > 0 && d0 < len) { if (d0 > len - d1) b1 = d0; else b0 = d1; } }
  const bl = b1 - b0, bf: Frame = { x: x0 + b0, z: s.z1 - BD, yaw: 0 }, at = (a: number, z: number): [number, number] => P.toWorld(bf, a, z);
  if (bl > 0.6) {
    P.counter(k, bf, bl, { h: 0.92, d: BD, top: bar ? M.woodDark : k.low ? M.steel : STAINLESS, front: bar ? M.woodDark : M.steel, kick: M.black, overhang: 0.02 });
    if (bar) D.backBar(k, { x: bf.x + 0.05, z: s.z1 - 0.22, yaw: 0 }, bl - 0.1, 3);
    else {
      let a = 0.12; const put = (w: number, fn: (f: Frame) => void) => { if (a + w > bl - 0.05) return; const [x, z] = at(a, BD - 0.57); fn({ x, z, yaw: 0 }); a += w + 0.14; };
      if (!k.low) { put(0.75, (f) => LC.urn(k, f, 0.92)); put(0.9, (f) => LC.pieCase(k, f, 0.92)); put(0.35, (f) => LC.maltMixer(k, f, 0.92)); const [x, z] = at(0.1, BD - 0.31); if (bl > 1) LC.cupShelf(k, { x, z, yaw: 0 }, bl - 0.2, 1.55); }
      else { put(0.7, (f) => P.pbox(k, f, 0, 0.92, 0.12, 0.7, 1.5, 0.45, M.chrome)); put(0.8, (f) => P.pbox(k, f, 0, 0.92, 0.1, 0.8, 1.4, 0.5, M.glass, { glass: true })); P.pbox(k, bf, 0.1, 1.55, BD - 0.3, bl - 0.1, 1.58, BD - 0.02, M.steel, { occlude: false }); }
      const bw = Math.min(1.5, bl - 0.2), m = b0 + bl / 2, y = 2.24; P.pbox(k, { x: x0, z: s.z1, yaw: 0 }, m - bw / 2 - 0.04, y - 0.4, -0.04, m + bw / 2 + 0.04, y + 0.4, 0, tint(M.chrome, '#a8a49a'), { occlude: false }); k.artSlot('menu', x0 + m, y, s.z1 - 0.045, bw, 0.72, 0, -1, undefined, undefined, 'int.diner_menu_lunch');
    }
  }
  // stools where the door's path leaves them room; what stands on the counter
  const free = zf - 0.42 - 0.24 > dp.z; let first: number | null = null;
  for (let a = 0.35; a < len - 0.2; a += 0.62) { const x = x0 + a; if (!free && x + 0.24 > dp.x0 && x - 0.24 < dp.x1) continue; const seated = P.stool(k, x, zf - 0.42, o.seat, bar ? 0.78 : 0.72); if (!seated) continue; first ??= x; k.stools.push([x, zf - 0.42, 0, bar ? 0.78 : 0.72]); if (Math.round(a / 0.62) % 3 === 1) k.slot('customer_counter', x, 0, zf - 0.42, 0, { pose: 'sit', seat: bar ? 0.78 : 0.72 }); }
  if (!bar && !k.low) { LC.condiments(k, { x: x0 + len * 0.42, z: zf + 0.33, yaw: 0 }, h, { ketchup: true, mustard: true }); LC.coffee(k, { x: x0 + 0.35, z: zf + 0.06, yaw: 0 }, 0, h, 0, 1.3); if (len > 2.2) LC.coffee(k, { x: x0 + len - 0.8, z: zf + 0.04, yaw: 0 }, 0, h, 0, 4.1); }
  if (bar) D.barTopClutter(k, { x: x0 + 0.1, z: zf + 0.12, yaw: 0 }, len - 0.8, h);
  P.register(k, { x: side === 'x1' ? x0 + 0.32 : x0 + len - 0.32, z: zf + 0.3, yaw: Math.PI }, h);
  k.slot(bar ? 'bartender' : 'counterman', x0 + len / 2, 0, (zf + CD + s.z1 - BD) / 2, Math.PI); k.marker('shop', x0 + len / 2, 0, zf - 0.7, bar ? 'bar' : 'counter'); if (first !== null) k.marker('wait', first, 0.72, zf - 0.42, bar ? 'bar stool' : 'counter stool');
  if (bar) { P.pendant(k, x0 + len * 0.3, zf + 0.2, s.H, Math.min(1.4, s.H - 2.2), 1.2, tint(M.enamelCream, '#b07a3a')); if (len > 2) P.pendant(k, x0 + len * 0.75, zf + 0.2, s.H, Math.min(1.4, s.H - 2.2), 1.2, tint(M.enamelCream, '#b07a3a')); }
}

/** Counter run along a side wall: back bar against the wall, staff aisle, counter, stools. */
/** The back counter is a row of cooler and cupboard doors, not a slab: panels with a gasket line, hinges and latches, louvers over the
 *  compressor, and on a diner's top the stacks a lunch rush uses. Placed by position alone, so no later roll of the room changes. */
const STAINLESS = tint({ ...M.chrome, pat: Pat.Stainless, p: 0, wear: 0.6 }, '#b3b3ad');
/** along each back counter: where the griddle and the urn stand (their frame's x) */
const machines = new WeakMap<ShopShell, [number, number][]>();
function backDoors(c: GenCtx, f: Frame, len: number, kind: 'diner' | 'bar' | 'deli', s0: ShopShell) {
  const { k } = c, bar = kind === 'bar', n = Math.max(1, Math.round((len - 0.1) / (bar ? 0.62 : 0.7))), w = (len - 0.1) / n, h1 = 0.84, h = (a: number) => { const v = Math.sin(a * 127.1 + f.x * 17.3 + f.z * 7.7) * 43758.5453; return v - Math.floor(v); };
  const PAN = bar ? tint(M.woodDark, '#4a2e1c') : tint(STAINLESS, '#a9a9a3'), GAP = tint(M.black, '#141312'), LATCH = bar ? tint(M.chrome, '#a8864a') : tint(M.chrome, '#b4b0a6');
  for (let q = 0; q < n; q++) {
    const x0 = 0.05 + q * w, x1 = x0 + w, m = (x0 + x1) / 2, v = h(q);
    P.pbox(k, f, x0 + 0.004, 0.14, -0.003, x1 - 0.004, h1 + 0.012, 0, GAP, { occlude: false });
    if (v < 0.16) { P.pbox(k, f, x0 + 0.012, 0.15, -0.016, x1 - 0.012, h1, -0.003, PAN, { occlude: false }); for (let u = 0; u < 9; u++) P.pbox(k, f, x0 + 0.07, 0.24 + u * 0.05, -0.022, x1 - 0.07, 0.262 + u * 0.05, -0.016, GAP, { occlude: false }); continue; }   // the compressor behind louvers
    if (v > 0.8 && !bar) { for (let u = 0; u < 3; u++) { const y0 = 0.15 + u * 0.233; P.pbox(k, f, x0 + 0.012, y0, -0.018, x1 - 0.012, y0 + 0.222, -0.003, PAN, { occlude: false }); P.pbox(k, f, m - 0.07, y0 + 0.15, -0.04, m + 0.07, y0 + 0.166, -0.018, LATCH, { occlude: false }); } continue; }   // drawers
    P.pbox(k, f, x0 + 0.012, 0.15, -0.02, x1 - 0.012, h1, -0.003, PAN, { occlude: false });
    if (bar) { const e = 0.07; for (const [a, b, y0, y1] of [[x0 + 0.012, x1 - 0.012, 0.15, 0.15 + e], [x0 + 0.012, x1 - 0.012, h1 - e, h1], [x0 + 0.012, x0 + 0.012 + e, 0.15 + e, h1 - e], [x1 - 0.012 - e, x1 - 0.012, 0.15 + e, h1 - e]]) P.pbox(k, f, a, y0, -0.03, b, y1, -0.02, PAN, { occlude: false }); }   // a framed wooden cooler door
    const hx = q % 2 ? x0 + 0.05 : x1 - 0.05, gx = q % 2 ? x1 - 0.03 : x0 + 0.03;
    P.pbox(k, f, hx - 0.014, 0.56, -0.052, hx + 0.014, 0.7, -0.03, LATCH, { occlude: false }); P.pbox(k, f, hx - 0.02, 0.6, -0.034, hx + 0.02, 0.66, -0.02, LATCH, { occlude: false });
    for (const y of [0.24, 0.72]) P.pbox(k, f, gx - 0.02, y, -0.034, gx + 0.02, y + 0.05, -0.02, LATCH, { occlude: false });
  }
  if (kind !== 'diner') return;
  // on the front edge of the top, clear of the machines behind: plates in stacks, bowls, glasses upside down on a towel
  const busy = machines.get(s0) ?? [];
  for (let x = 0.4, q = 0; x < len - 0.4; x += 0.55 + h(q + 40) * 0.5, q++) {
    const v = h(q + 70); if (busy.some(([a, b]) => x + 0.3 > a && x - 0.1 < b)) continue;   // the cook's hands need the front of the griddle and the taps
    if (v < 0.45) LC.plateStack(k, f, x, 0.92, 0.12, 5 + Math.floor(v * 25)); else if (v < 0.75) LC.glassesDry(k, f, x, 0.92, 0.09); else { LC.plateStack(k, f, x, 0.92, 0.11, 6, 0.07); LC.plateStack(k, f, x + 0.17, 0.92, 0.13, 9, 0.07); }
  }
}
export function counterRun(c: GenCtx, s: ShopShell, side: 'x0' | 'x1', zStart: number, zEnd: number, o: { seat: typeof M.vinylRed; top: typeof M.formicaCream; front: typeof M.formicaRed; backBar: 'diner' | 'bar' | 'deli'; aisle?: number; /** false: no set over the bar */ tv?: boolean }) {
  const { k, r } = c;
  { const wx = side === 'x1' ? s.x1 : s.x0, reach = (o.backBar === 'bar' ? 0.5 : 0.62) + (o.aisle ?? 0.85) + 0.62 + 0.25; if (inDoorPath(s, wx, wx + (side === 'x1' ? -reach : reach))) zStart = Math.max(zStart, doorPath(s).z); }   // the run starts behind the door's path
  const len = zEnd - zStart; if (len < 1.2) { if (o.backBar !== 'deli') crossCounter(c, s, side, o); return; }
  const aisle = o.aisle ?? 0.85, backD = o.backBar === 'bar' ? 0.5 : 0.62;
  const along0 = side === 'x1' ? s.z1 - zEnd : zStart - s.z0;
  // back bar / back counter against the wall
  const bf = wallFrame(s, side, along0, backD);
  P.counter(k, bf, len, { h: 0.92, d: backD, top: o.backBar === 'bar' ? M.woodDark : k.low ? M.steel : STAINLESS, front: o.backBar === 'bar' ? M.woodDark : M.steel, kick: M.black, overhang: 0.02 });
    // the customer counter: front faces the room (frame z into the wall => front at frame z = 0 faces room)
  const cf = wallFrame(s, side, along0, backD + aisle + 0.62);
  const isBar = o.backBar === 'bar';
  P.counter(k, cf, len, { h: isBar ? 1.07 : 1.0, d: 0.62, top: o.top, front: o.front, overhang: isBar ? 0.28 : 0.22 });
  // flip-up gap at the far end is implied by leaving 0.7 m: block the aisle ends with colliders so the player enters only via the end gap
  const sx = side === 'x1' ? -1 : 1; // room direction in x
  const wallX = side === 'x1' ? s.x1 : s.x0;
  const counterFrontX = wallX + sx * (backD + aisle + 0.62);
  // stools
  const stoolX = counterFrontX + sx * 0.42;
  // stools start behind the street door's path when their row stands in it (doorway rule)
  for (let z = inDoorPath(s, stoolX - 0.22, stoolX + 0.22) ? Math.max(zStart + 0.45, doorPath(s).z + 0.22) : zStart + 0.45; z < zEnd - 0.3; z += isBar ? 0.66 : 0.6) {
    const h = isBar ? 0.78 : 0.72, seated = P.stool(k, stoolX, z, o.seat, h); if (seated) k.stools.push([stoolX, z, side === 'x1' ? Math.PI / 2 : -Math.PI / 2, h]);
    // on the stool, facing the counter: the root is the floor under him, the seat says how high he sits
    if (r.chance(0.35) && seated && (c.unit.id.startsWith('interior.') || Math.abs(z - zStart - 0.5) > 0.5)) /* not before the register: she had her hands on it */ k.slot('customer_counter', stoolX, 0, z, side === 'x1' ? Math.PI / 2 : -Math.PI / 2, { pose: 'sit', seat: h });
  }
  if (isBar) k.box(counterFrontX + sx * 0.18 - 0.025, 0.18, zStart, counterFrontX + sx * 0.18 + 0.025, 0.23, zEnd, tint(M.chrome, '#b08a4a'), { occlude: false });
  // staff slot behind the counter, facing the room
  const staffX = wallX + sx * (backD + aisle / 2);
  k.slot(isBar ? 'bartender' : 'counterman', staffX, 0, (zStart + zEnd) / 2, side === 'x1' ? -Math.PI / 2 : Math.PI / 2);
  k.marker('shop', counterFrontX + sx * 0.6, 0, (zStart + zEnd) / 2, isBar ? 'bar' : 'counter');
  k.marker('wait', stoolX, 0.72, zStart + 0.45, isBar ? 'bar stool' : 'counter stool');
  // register at the door end of the counter
  const regZ = side === 'x1' ? zStart + 0.5 : zStart + 0.5;
  k.tills.push([counterFrontX - sx * 0.35, regZ]); P.register(k, { x: counterFrontX - sx * 0.35, z: regZ, yaw: side === 'x1' ? Math.PI / 2 : -Math.PI / 2 }, isBar ? 1.07 : 1.0);
  // back bar dressing
  const topY = 0.92;
  const stand = (w: number) => { const l = machines.get(s) ?? []; l.push([standX - along0, standX - along0 + w]); machines.set(s, l); }; let standX = 0;
  if (o.backBar === 'diner') {
    // coffee urns, pie case, milkshake mixer, toaster; menu board on the wall above
    let a = along0 + 0.3;
    const place = (fn: (f: Frame) => void, w: number) => { if (a + w > along0 + len - 0.2) return; standX = a; fn(wallFrame(s, side, a, backD - 0.05)); a += w + r.range(0.1, 0.4); };
    // v5 (oversight 10 Dec: "the griddle wall is grey boxes"): simple but proper equipment, steel and grease
    const ST = tint(M.steel, '#9a9a94'), CH = M.chrome, BLK = tint(M.black, '#1a1816'), GREASE = tint(M.paper, '#8a7240', { wear: 0.9 });
    place((f) => { if (!k.low) { LC.urn(k, f, topY); stand(0.75); return; }   // twin coffee urn: tapered bodies on a base, domed lids, gauge glasses, spigots over drip trays
      P.pbox(k, f, 0.0, topY, 0.12, 0.75, topY + 0.06, 0.5, ST);
      for (const ox of [0.18, 0.57]) {
        P.pcyl(k, f, ox, topY + 0.06, 0.3, 0.15, 0.48, CH, 16, { r1: 0.14 }); P.pcyl(k, f, ox, topY + 0.54, 0.3, 0.14, 0.06, CH, 16, { r1: 0.07 }); P.pcyl(k, f, ox, topY + 0.6, 0.3, 0.025, 0.04, BLK, 8);
        P.pcyl(k, f, ox + 0.1, topY + 0.12, 0.17, 0.008, 0.36, tint(M.glass, '#8a6a3a'), 6, { glass: true });   // gauge glass, coffee in it
        P.pbox(k, f, ox - 0.02, topY + 0.14, 0.12, ox + 0.02, topY + 0.18, 0.16, BLK); P.pcyl(k, f, ox, topY + 0.1, 0.11, 0.01, 0.04, CH, 6);   // spigot
        P.pbox(k, f, ox - 0.07, topY + 0.06, 0.05, ox + 0.07, topY + 0.075, 0.15, ST);   // drip tray
      }
    }, 0.8);
    place((f) => { if (!k.low) { for (let q = 0; q < 6; q++) r.pick([0, 0, 0]); LC.pieCase(k, f, topY); return; } P.pbox(k, f, 0, topY, 0.05, 0.9, topY + 0.5, 0.55, M.glass, { glass: true }); for (const y of [0.05, 0.27]) for (let q = 0; q < 3; q++) P.pcyl(k, f, 0.15 + q * 0.3, topY + y, 0.3, 0.12, 0.05, tint(M.paper, r.pick(['#c99a5a', '#b04a3a', '#e0c9a0'])), 10); }, 0.9);
    place((f) => { if (!k.low) { LC.maltMixer(k, f, topY); return; }   // three-spindle milkshake mixer: green enamel column, motor heads, steel cups on the rests
      P.pbox(k, f, 0.02, topY, 0.3, 0.28, topY + 0.05, 0.45, tint(M.enamelGreen, '#4a7a5a'));
      P.pbox(k, f, 0.11, topY + 0.05, 0.36, 0.19, topY + 0.42, 0.44, tint(M.enamelGreen, '#4a7a5a'));
      P.pbox(k, f, 0.0, topY + 0.42, 0.18, 0.3, topY + 0.5, 0.44, tint(M.enamelGreen, '#3e6a4c'));
      for (let q = 0; q < 3; q++) { const ox = 0.05 + q * 0.1; P.pcyl(k, f, ox, topY + 0.46, 0.22, 0.03, 0.06, CH, 10); P.pcyl(k, f, ox, topY + 0.22, 0.22, 0.004, 0.24, CH, 5); P.pcyl(k, f, ox, topY + 0.06, 0.22, 0.04, 0.18, ST, 12, { r1: 0.045, top: false }); }
    }, 0.3);
    place((f) => { if (!k.low) { LC.toaster(k, f, topY); return; }   // a two-slice chrome toaster: rounded body, the slots, the levers, the crumb tray
      P.pbox(k, f, 0.03, topY, 0.15, 0.32, topY + 0.02, 0.4, BLK); P.pbox(k, f, 0.04, topY + 0.02, 0.17, 0.31, topY + 0.2, 0.38, CH);
      for (const oz of [0.22, 0.31]) P.pbox(k, f, 0.08, topY + 0.2, oz, 0.27, topY + 0.201, oz + 0.03, BLK);
      P.pbox(k, f, 0.31, topY + 0.13, 0.25, 0.33, topY + 0.15, 0.3, BLK);
    }, 0.35);
    place((f) => { if (!k.low) { LC.griddle(k, f, topY); stand(0.9); grillAt.set(s, P.toWorld(f, 0.45, 0.3)); return; }   // the flat-top griddle: steel body, knobs, a thick dark plate with burnt deposits, grease trough, backsplash, spatula
      P.pbox(k, f, 0, topY, 0.05, 0.9, topY + 0.16, 0.55, ST);
      for (let q = 0; q < 3; q++) P.pcyl(k, f, 0.18 + q * 0.27, topY + 0.07, 0.04, 0.022, 0.02, BLK, 10);   // control knobs (on the front)
      P.pbox(k, f, 0.02, topY + 0.16, 0.08, 0.88, topY + 0.19, 0.53, tint(M.steel, '#2e2c2a', { wear: 0.8 }));   // the plate, seasoned black
      for (let q = 0; q < 6; q++) P.pbox(k, f, 0.08 + ((q * 0.37) % 0.7), topY + 0.1905, 0.12 + ((q * 0.53) % 0.33), 0.14 + ((q * 0.37) % 0.7), topY + 0.191, 0.17 + ((q * 0.53) % 0.33), tint(M.black, '#0e0c0a'), { occlude: false });   // burnt deposits
      P.pbox(k, f, 0.02, topY + 0.14, 0.04, 0.88, topY + 0.18, 0.08, ST); P.pbox(k, f, 0.04, topY + 0.155, 0.045, 0.86, topY + 0.165, 0.075, GREASE, { occlude: false });   // grease trough
      P.pbox(k, f, 0, topY + 0.19, 0.53, 0.9, topY + 0.45, 0.55, ST);   // backsplash
      for (const ox of [0.0, 0.88]) P.pbox(k, f, ox, topY + 0.19, 0.08, ox + 0.02, topY + 0.3, 0.55, ST);   // side guards
      P.pbox(k, f, 0.6, topY + 0.192, 0.2, 0.7, topY + 0.196, 0.3, ST); P.pbox(k, f, 0.64, topY + 0.196, 0.3, 0.66, topY + 0.205, 0.46, tint(M.woodDark, '#3a2618'));   // the spatula
      grillAt.set(s, P.toWorld(f, 0.45, 0.3));
    }, 0.9);   // dinerDress puts its grease over it
    if (!k.low) backDoors(c, bf, len, o.backBar, s);
    // menu board with changeable letters
    let board = along0 + len * 0.15;   // clear of the hood over the griddle (dinerDress)
    { const g = grillAt.get(s), span = 2 * Math.min(1.6, (len * 0.7 - 0.2) / 2) + 0.2, ga = g ? (side === 'x1' ? s.z1 - g[1] : g[1] - s.z0) : -9; if (g && ga + 0.7 > board && ga - 0.7 < board + span) { if (ga + 0.7 + span < along0 + len) board = ga + 0.7; else if (ga - 0.7 - span > along0) board = ga - 0.7 - span; else noHood.add(s); } }
    const mf = wallFrame(s, side, board, 0.04);
    // v5 (oversight 10 Dec: "title plus blank stripes"): two framed felt letter boards, BREAKFAST and LUNCH, real 1974 copy and
    // prices in white plastic letters (art ids int.diner_menu_breakfast / _lunch, exact text in artText.ts)
    { const bw = Math.min(1.6, (len * 0.7 - 0.2) / 2), bh = 0.9, y0m = 1.6;
      ['int.diner_menu_lunch', 'int.diner_menu_breakfast'].forEach((id, q) => { /* the frame's 'along' runs right-to-left for a viewer facing either side wall: lunch first puts BREAKFAST on the left */ const a0 = q * (bw + 0.2);
        P.pbox(k, mf, a0 - 0.04, y0m - 0.04, -0.005, a0 + bw + 0.04, y0m + bh + 0.04, 0.04, tint(M.chrome, '#a8a49a'), { occlude: false });   // aluminium frame
        P.pbox(k, mf, a0, y0m, -0.01, a0 + bw, y0m + bh, -0.005, tint(M.black, '#141412'), { occlude: false });
        const [ax, az] = P.toWorld(mf, a0 + bw / 2, -0.012); k.artSlot('menu', ax, y0m + bh / 2, az, bw, bh, side === 'x1' ? -1 : 1, 0, undefined, undefined, id); }); }
    if (!k.low) { const g = grillAt.get(s), bw = Math.min(1.6, (len * 0.7 - 0.2) / 2), ga = g ? (side === 'x1' ? s.z1 - g[1] : g[1] - s.z0) : -9, taken: [number, number][] = [[board - 0.08, board + 2 * bw + 0.28], [ga - 0.68, ga + 0.68]], free: [number, number][] = []; let q = along0 + 0.3;
      for (const [a, b] of taken.sort((u, v) => u[0] - v[0])) { if (a > q) free.push([q, a]); q = Math.max(q, b); } if (q < along0 + len) free.push([q, along0 + len]);
      const toZ = (v: number) => (side === 'x1' ? s.z1 - v : s.z0 + v); specials(k, wallX, sx, free.map(([a, b]): [number, number] => (side === 'x1' ? [toZ(b), toZ(a)] : [toZ(a), toZ(b)])), 1.78, Math.floor(Math.abs(wallX * 7 + s.z1 * 3))); }
    // shelf of cups above the back bar
    const sf = wallFrame(s, side, along0 + 0.2, 0.3);
    if (!k.low) LC.cupShelf(k, sf, len - 0.4, 1.45); else {
    P.pbox(k, sf, 0, 1.45, 0, len - 0.4, 1.48, 0.3, M.steel, { occlude: false });
    for (let q = 0.1; q < len - 0.5; q += 0.12) { const [wx, wz] = P.toWorld(sf, q, 0.15); k.cyl(wx, 1.48, wz, 0.04, 0.08, M.porcelain, k.low ? 6 : 14); }
    }
    k.slot('cook', staffX, 0, zStart + len * 0.75, side === 'x1' ? Math.PI / 2 : -Math.PI / 2);
  } else if (o.backBar === 'bar') {
    if (!k.low) backDoors(c, bf, len, o.backBar, s);
    // mirror, tiered bottle shelves, cash register, TV on a high shelf
    const mf = wallFrame(s, side, along0 + 0.3, 0.02);
    P.pbox(k, mf, 0, topY + 0.25, 0, len - 0.6, topY + 1.25, 0.02, k.low ? M.mirror : { ...tint(M.mirror, '#5a4c3e'), p: 2 }, { occlude: false });
    P.pbox(k, mf, -0.1, topY + 1.25, -0.08, len - 0.5, topY + 1.5, 0.02, M.woodDark, { occlude: false });
    for (const [y, dz] of [[topY, 0.3], [topY + 0.32, 0.18], [topY + 0.62, 0.12]] as [number, number][]) {
      const tf = wallFrame(s, side, along0 + 0.35, dz + 0.04);
      P.pbox(k, tf, 0, y, 0, len - 0.7, y + 0.025, dz, M.woodDark, { occlude: false });
      const row = D.shelfRow(Math.ceil(len / 0.08) + 4, y * 9.1 + s.z0 + c.unit.seed % 97); let at = 0;
      for (let q = 0.05; q < len - 0.8; q += r.range(0.08, 0.14)) { const [wx, wz] = P.toWorld(tf, q, dz / 2); const bc = r.pick([tint(M.glass, '#5a3a1a'), tint(M.glass, '#2e4a2a'), tint(M.glass, '#b08a4a'), M.glass, tint(M.glass, '#7a2a1a')]); const bh = r.range(0.2, 0.28);
        if (k.low) { k.cyl(wx, y + 0.025, wz, 0.035, bh, bc, 7, { top: false, glass: true, breakable: 'bottle' }); k.cyl(wx, y + 0.27, wz, 0.012, 0.06, bc, 5); }
        else { const pick = row[at++]; if (!pick) continue; const v = (pick.brand * 0.6180339) % 1, kind = v < 0.2 ? 1 : v < 0.36 ? 2 : v < 0.5 ? 3 : v < 0.62 ? 4 : v < 0.66 ? 5 : v < 0.76 ? 6 : 0, [bx2, bz2] = P.toWorld(tf, q + pick.pull * 0.08, dz / 2); D.bottle(k, bx2, y + 0.025, bz2, 0.23 + ((pick.brand * 0.317) % 1) * 0.06, 0.036, D.GLASS_COLS[pick.brand % D.GLASS_COLS.length], kind, 8, side === 'x0' ? 0 : Math.PI, { brand: pick.brand, level: pick.level, dust: dz < 0.15 ? 0.35 : 0.05 }); } }
    }
    // beer taps on the counter
    for (let q = 0; q < 3; q++) { const z = zStart + len * 0.4 + q * 0.18; k.cyl(counterFrontX - sx * 0.45, 1.07, z, 0.015, 0.3, M.chrome, 6); k.box(counterFrontX - sx * 0.45 - 0.02, 1.3, z - 0.02, counterFrontX - sx * 0.45 + 0.02, 1.42, z + 0.02, M.black, { occlude: false }); }
    if (o.tv === false) return;
    // TV on a high shelf in the corner
    const tf = wallFrame(s, side, along0 + len - 0.5, 0.45);
    P.pbox(k, tf, -0.05, 2.25, 0, 0.6, 2.28, 0.45, M.woodDark, { occlude: false });
    P.pbox(k, tf, 0.02, 2.28, 0.05, 0.55, 2.7, 0.42, M.woodDark, { occlude: false });
    P.pbox(k, tf, 0.07, 2.33, 0.04, 0.45, 2.64, 0.05, r.chance(0.7) ? M.tvGlow : tint(M.glass, '#2a3230'), { occlude: false });
    { const [tx, tz] = P.toWorld(tf, 0.26, 0.04); k.marker('tv', tx, 2.48, tz, 'bar TV'); }
  }
}

export function genDiner(c: GenCtx, coffee = false) {
  const { k, r } = c, slice0 = coffee && c.unit.w < 5 && fullShop(c.unit);
  const s = shopShell(c, coffee ? 'coffee_shop' : 'diner', { ceil: c.era === 'modern' ? M.acoustic : M.tin, ...(slice0 ? { floor: tint(M.checkerBW, '#b8ab90', { wear: 0.8 }) } : {}) });   // oversight 10 Dec: a diner of the era wants pressed tin (acoustic tile if modernised)
  shopLights(c, s, { kind: c.era === 'original' ? 'globe' : undefined }); k.lampDayOf(s.cell, 0.3);    // at noon the street lights a coffee shop, the lamps hardly count (look critic, from photographs)
  const W = s.x1 - s.x0;
  const doorLeft = s.doorX < (s.x0 + s.x1) / 2;
  const side: 'x0' | 'x1' = doorLeft ? 'x1' : 'x0';
  const slice = coffee && fullShop(c.unit);
  let zStart = s.z0 + 1.5; const zEnd = s.z1 - Math.max(backGap(s, side), s.backCell === null ? 1.4 : 0.6);
  const seat = r.pick([M.vinylRed, M.vinylGreen, M.vinylBrown, M.vinylOrange]);
  const formica = r.pick([M.formicaCream, M.formicaTeal, tint(M.formicaCream, '#c9c2b0')]), top = c.k.grade >= 3 ? tint(M.formicaCream, '#e6dcc4', { p: 0 }) /* pale boomerang Formica (kept/pristine; oversight 10 Dec: plain white read as no material) */ : formica;
  const front = r.pick([M.formicaRed, M.steel, tint(M.formicaRed, '#7a4a2a'), M.subway]);
  counterRun(c, s, side, zStart, zEnd, { seat, top, front, backBar: 'diner' });
  { const wx = side === 'x1' ? s.x1 : s.x0; if (inDoorPath(s, wx, wx + (side === 'x1' ? -2.34 : 2.34))) zStart = Math.max(zStart, doorPath(s).z); }   // counterRun started behind the door's path: the cups and ketchup go with it
  dinerDress(c, s, side, zStart, zEnd);
  const counterSpan = 0.62 + 0.85 + 0.62 + 0.42 + 0.45; // back bar + aisle + counter + stools reach
  const freeW = W - counterSpan;
  const bx = side === 'x1' ? s.x0 : s.x1;
  const booths: number[] = [], tables: [number, number][] = [];
  if (freeW >= 2.6) {
    // booth row along the opposite wall
    const len = 1.85; const along = side === 'x1' ? 1 : -1;
    for (let z = s.z0 + 1.6; z + len < s.z1 - Math.max(0.5, backGap(s, side === 'x1' ? 'x0' : 'x1')); z += len) {
      P.booth(k, { x: bx + along * 0.6, z, yaw: 0 }, len, seat, top);
      booths.push(z);
      if (r.chance(0.4)) k.slot('customer_booth', bx + along * 0.6, 0, z + 0.36, 0, { pose: 'sit', seat: 0.5 });
      if (r.chance(0.5)) P.pendant(k, bx + along * 0.6, z + len / 2, s.H, Math.min(1.4, s.H - 2.0), 0.9, M.enamelCream);
    }
    if (freeW >= 4.4) for (let z = s.z0 + 2.2; z < s.z1 - 1.5; z += 2.2) { const x = bx + along * 2.3; tables.push([x, z]); P.table(k, { x, z, yaw: 0 }, 0.7, 0.7, top); P.chromeChair(k, { x, z: z - 0.55, yaw: Math.PI }, seat); P.chromeChair(k, { x, z: z + 0.55, yaw: 0 }, seat); }
  }
  // payphone + restroom door at the back, coat hooks, ceiling fans in older rooms
  P.payphone(k, wallFrame(s, side === 'x1' ? 'x0' : 'x1', s.z1 - s.z0 - 0.7, 0));
  P.wallClock(k, (s.x0 + s.x1) / 2, 2.6, s.z1 - 0.02, 0, -1);
  if (c.era !== 'modern' && s.H > 3.3) P.ceilingFan(k, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.H);
  if (r.chance(0.5)) { const q = backRun(s, side === 'x1' ? 0.18 : W - 1.02, 0.84, 0.84); if (q) P.jukebox(k, wallFrame(s, 'z1', q[0] + 0.42, 0.32)); }
  const neon = r.pick([M.neonRed, M.neonPink, M.neonBlue]); if (!slice) P.neonSign(k, (s.windows[0]?.[0] ?? s.x0 + 0.5) + 0.9, 2.2, 0.35, 1.4, neon, -1, coffee ? 'COFFEE' : c.unit.seed % 2 ? 'EATS' : 'LUNCH', c.unit.ux * c.unit.nz - c.unit.uz * c.unit.nx < 0 ? 1 : -1);
  backRoom(c, s, s.backCell !== null ? 'kitchen' : 'storage');
  c.k.slot('waitress', freeW < 2.6 ? bx + (side === 'x1' ? 0.62 : -0.62) : side === 'x1' ? Math.min((s.x0 + s.x1) / 2, s.x1 - 3.2) : Math.max((s.x0 + s.x1) / 2, s.x0 + 3.2), 0, (s.z0 + s.z1) / 2, 0);   // past the stools in a narrow room
  k.marker('hide', s.x0 + 0.5, 0, s.z1 - 0.5, 'restroom');
  if (!k.low && (!slice || booths.length)) dinerLife(k, s, { unit: c.unit.id, side, booths, boothX: bx + (side === 'x1' ? 0.6 : -0.6), tables });
  if (slice && booths.length && !k.low) {   // the back wall: coats, the health card, what people ask to have taped up, a calendar
    const bz = s.z1 - 0.014, a0 = side === 'x1' ? s.x0 + 1.5 : s.x1 - 2.6, q = backRun(s, a0 - s.x0, 1.1); const h = (a: number, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + s.z1 * 3.1) * 43758.5453; return v - Math.floor(v); };
    if (q && q[1] > 0.9) { const x = s.x0 + q[0]; hooks(k, { x, z: bz, yaw: 0 }, q[1], 1.66, h, 3); for (const [i, t] of ['LUNCH CLUB|PAY FRIDAY', 'WAITRESS|WANTED|6 TO 2'].entries()) sheet(k, x + 0.25 + i * 0.42, 2.12 + i * 0.04, bz, 0, -1, t, 0.24, 0.3); }
  }
  if (slice) coffeeHero(c, s, side, zStart, zEnd, freeW >= 2.6);
}

/**
 * Photoreal-slice dressing for the diner (oversight 10 Dec: "photoreal rooms are never clean"): counter condiments and
 * cups, a newspaper on a stool, a coat rack by the door, a worn path in the tile, scuffed kick plate, grease on the wall
 * behind the grill, odd replacement tiles, dust along the wall bases. Placement uses its own position hash, never the
 * generator's rng, so every later roll (and Low/High parity) is untouched. Counter geometry follows counterRun.
 */
function dinerDress(c: GenCtx, s: ShopShell, side: 'x0' | 'x1', zStart: number, zEnd: number) {
  const { k } = c; if (zEnd - zStart < 2) return;
  const h = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + s.x0 * 17.3 + s.z1 * 7.7) * 43758.5453; return v - Math.floor(v); };
  const sx = side === 'x1' ? -1 : 1, wallX = side === 'x1' ? s.x1 : s.x0, backD = 0.62, aisle = 0.85;
  const cfx = wallX + sx * (backD + aisle + 0.62), topY = 1.0, ex = cfx + sx * 0.02;   // counter front plane; items just inside the overhang
  const CHROME = M.chrome, KETCH = tint(M.paintRed, '#a01a10'), MUST = tint(M.paintRed, '#c8a020'), CUP = M.porcelain;
  // condiment stations every ~1.8 m along the counter: napkin dispenser, sugar pourer, ketchup and mustard, salt and pepper
  if (!k.low) for (let z = zStart + 0.75, i = 0; z < zEnd - 0.4; z += 1.8, i++) LC.condiments(k, { x: cfx - sx * 0.49, z, yaw: -Math.PI / 2 }, topY, { ketchup: h(i, 1) > 0.3 && !foodHere(c.unit.id, cfx - sx * 0.49, z - 0.12, 0.2), mustard: h(i, 1) > 0.55 });   // on the staff's side of the top, clear of the plates
  else for (let z = zStart + 0.75, i = 0; z < zEnd - 0.4; z += 1.8, i++) {
    k.box(ex - 0.06, topY, z - 0.07, ex + 0.06, topY + 0.13, z + 0.07, CHROME);
    k.box(ex - 0.055, topY + 0.02, z - 0.071, ex + 0.055, topY + 0.11, z - 0.07, tint(M.paper, '#f0ece0'), { occlude: false });   // the napkins showing
    k.cyl(ex + sx * 0.0, topY, z + 0.16, 0.035, 0.11, M.glass, 8, { glass: true }); k.cyl(ex, topY + 0.11, z + 0.16, 0.036, 0.035, CHROME, 8, { r1: 0.012 });   // sugar pourer
    const kept = foodHere(c.unit.id, ex, z + 0.265, 0.07); if (!kept) k.cyl(ex, topY, z + 0.235, 0.028, 0.17, KETCH, 8, { r1: 0.012 }); if (!kept && h(i, 1) > 0.4) k.cyl(ex, topY, z + 0.295, 0.026, 0.15, MUST, 8, { r1: 0.012 });
    for (const dz of [-0.2, -0.26]) k.cyl(ex, topY, z + dz, 0.016, 0.07, dz < -0.22 ? tint(M.glass, '#6a6a6a') : M.glass, 6, { glass: true });
  }
  // cups and saucers, a plate with a fork, ashtrays: at about half the stools, set back from the edge
  // (to the sitter's left: straight before him a plate can be set down, gameplay's meal)
  for (let z = zStart + 0.45 + sx * 0.21, i = 0; i < Math.ceil((zEnd - 0.3 - zStart - 0.45) / 0.6); z += 0.6, i++) {
    const q = h(i, 2), px = cfx - sx * (k.low ? 0.12 : 0.2); if (foodHere(c.unit.id, px, z, 0.12)) continue;
    if (!k.low && q < 0.45) { const cf = { x: px, z, yaw: sx > 0 ? -Math.PI / 2 : Math.PI / 2 }; LC.coffee(k, cf, 0, topY, 0, 0.6 + q * 9); continue; }
    if (q < 0.45) { k.cyl(px, topY, z, 0.075, 0.008, CUP, 20); k.cyl(px, topY + 0.008, z, 0.042, 0.075, CUP, 18, { r1: 0.036, top: false }); k.cyl(px, topY + 0.066, z, 0.0345, 0.004, tint(M.paper, "#3a2214"), 16); }   // coffee
    else if (q < 0.6 && !k.low) { k.cyl(px - sx * 0.05, topY, z, 0.11, 0.012, CUP, 14); k.box(px - sx * 0.08 - 0.008, topY + 0.012, z - 0.09, px - sx * 0.08 + 0.008, topY + 0.016, z + 0.06, CHROME, { occlude: false }); }   // a plate, a fork
    else if (q < 0.72) k.cyl(px, topY, z, 0.055, 0.02, tint(M.glass, '#5a4a3a'), 10, { glass: true });   // glass ashtray
  }
  // what the last hour left (oversight, food: "the counter is very even"): crumbs, a tip, the check face down, a balled napkin, a wiped arc that dried in streaks
  if (!k.low) for (let z = zStart + 0.5, i = 0; z < zEnd - 0.35; z += 0.6, i++) { const X = (d: number) => cfx + sx * (0.13 - d), y = topY, free = !foodHere(c.unit.id, X(0.2), z, 0.05);
    if (!foodHere(c.unit.id, X(0.16), z + 0.16, 0.13) && h(i, 40) < 0.55) for (let q = 0, n = 5 + Math.floor(h(i, 41) * 12); q < n; q++) { const a = h(i * 17 + q, 42) * 6.28, r = Math.sqrt(h(i * 17 + q, 43)) * 0.13; k.cyl(X(0.16) + Math.cos(a) * r * 0.7, y, z + 0.16 + Math.sin(a) * r, 0.0018 + (q % 4) * 0.001, 0.0022, tint(M.paper, q % 3 ? '#a87a40' : '#5a3418'), 5); }
    if (!foodHere(c.unit.id, X(0.09), z - 0.2, 0.05) && h(i, 44) < 0.34) for (let q = 0; q < 2 + Math.floor(h(i, 45) * 2); q++) k.cyl(X(0.09) + q * 0.013 * sx, y + (q === 2 ? 0.0017 : 0), z - 0.2 + q * 0.024 * (h(i, 46) - 0.3), q % 2 ? 0.0122 : 0.0089, 0.0017, tint(M.chrome, '#b0aca0'), 14);
    if (free && !foodHere(c.unit.id, X(0.3), z + 0.24, 0.09) && h(i, 47) < 0.24) { const a = (h(i, 48) - 0.5) * 0.9; k.obox(X(0.3), y + 0.001, z + 0.24, 0.045, 0.0006, 0.075, a, tint(M.paper, '#c9d6bc'), { occlude: false }); LC.footShade(k, { x: X(0.3), z: z + 0.24, yaw: 0 }, 0, 0, 0.11, 0.17, y - 0.0009); }
    if (free && !foodHere(c.unit.id, X(0.24), z - 0.17, 0.05) && h(i, 49) < 0.26) { const nx = X(0.24), nz = z - 0.17; LC.footShade(k, { x: nx, z: nz, yaw: 0 }, 0, 0, 0.11, 0.1, y); k.loft([0, 1, 2, 3].map((e) => Array.from({ length: 9 }, (_, j): [number, number, number] => { const a = -(j / 9) * Math.PI * 2, r = [0.024, 0.034, 0.027, 0.007][e] * (0.7 + h(j + e * 9, i + 50) * 0.65); return [nx + Math.cos(a) * r, y + 0.001 + [0, 0.012, 0.025, 0.031][e], nz + Math.sin(a) * r]; })), tint(M.paper, '#e6e0d0'), { capEnd: true }); }
    if (h(i, 51) < 0.3) k.quad([X(0.1) - (sx > 0 ? 0.34 : 0), y + 0.0011, z - 0.3], [0.34, 0, 0], [0, 0, 0.62], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Wear, p: 0.31, wear: 1, e: 0.34 } as never, { glass: true, tess: 99, uv0: [0, -0.31] }); }
  // elbows: worn, dulled patches on the counter top in front of each stool
  for (let z = zStart + 0.45, i = 0; z < zEnd - 0.3; z += 0.6, i++) k.quad([cfx + sx * 0.18 - (sx > 0 ? 0.32 : 0), topY + 0.0015, z - 0.18], [0.32, 0, 0], [0, 0, 0.36], [0, 1, 0], { c: [1, 1, 1], pat: 30, p: 0.16, wear: 0, e: 0.32 } as never, { glass: true, tess: 99, uv0: [0, -0.18] });
  // a folded newspaper left on a stool
  { const i = Math.floor(h(9, 3) * Math.max(1, (zEnd - zStart - 0.75) / 0.6)), z = zStart + 0.45 + i * 0.6, sxs = cfx + sx * 0.42;
    k.box(sxs - 0.14, 0.725, z - 0.1, sxs + 0.14, 0.745, z + 0.1, tint(M.newsprint, '#d8d2c0'), { occlude: false }); }
  // the kick plate along the counter base is scuffed by a decade of shoes: a dull band where the chrome is kicked
  smokeStain(k, cfx, zEnd - 0.1, cfx, zStart + 0.1, sx, 0, 0.0, 0.3);
  // the grill wall: grease climbs the wall behind the grill (back bar) and glosses the floor in front of it
  { const g = grillAt.get(s), gz = g ? g[1] : zStart + (zEnd - zStart) * 0.62, bx = wallX + sx * 0.002;
    if (!k.low && g && !noHood.has(s)) {   // a sheet-steel hood over the griddle, its lip and filters brown with grease, a flue to the ceiling
      const HD = tint(M.steel, '#8f8d84'), GR = tint(M.paper, '#4a3416', { wear: 0.9 }), q = (x: number, yy: number, z: number): [number, number, number] => [wallX + sx * x, yy, z], rg = (d: number, w: number, yy: number) => { const o = [q(0.01, yy, gz - w), q(d, yy, gz - w), q(d, yy, gz + w), q(0.01, yy, gz + w)]; return sx > 0 ? o.reverse() : o; };
      k.loft([rg(0.68, 0.58, 2.02), rg(0.68, 0.58, 2.14), rg(0.3, 0.22, 2.44), rg(0.3, 0.2, s.H)], HD);
      k.box(Math.min(wallX + sx * 0.67, wallX + sx * 0.688), 2.0, gz - 0.585, Math.max(wallX + sx * 0.67, wallX + sx * 0.688), 2.035, gz + 0.585, GR, { occlude: false });
      for (let u = 0; u < 7; u++) { const z = gz - 0.5 + u * 0.16 + h(u, 31) * 0.05, L = 0.03 + h(u, 32) * 0.1; k.box(Math.min(wallX + sx * 0.681, wallX + sx * 0.6835), 2.035, z, Math.max(wallX + sx * 0.681, wallX + sx * 0.6835), 2.035 + L, z + 0.012, GR, { occlude: false }); }
      k.quad([wallX + sx * (sx > 0 ? 0.03 : 0.66), 2.05, gz - 0.55], [0.63, 0, 0], [0, 0, 1.1], [0, -1, 0], GR, { tess: 99 });
    }
    smokeStain(k, bx, gz - 0.9, bx, gz + 0.9, sx, 0, 0.95, 2.6);
    { const H = s.H - 0.004, w = 1.6; k.quad([bx + sx * w, H, gz - 1.1], [0, 0, 2.2], [-sx * w, 0, 0], [0, -1, 0], { c: [1, 1, 1], pat: 32, p: w, wear: 0, e: 2.2 } as never, { glass: true, tess: 99 }); }   // grease film on the ceiling over the grill, heaviest at the wall
    k.quad([wallX + sx * (backD + 0.08), 0.0012, gz - 0.6], [sx * 0.6, 0, 0], [0, 0, 1.2], [0, 1, 0], { c: [1, 1, 1], pat: 31, p: 0.5, wear: 0, e: 0 } as never, { glass: true, tess: 99, uv0: [-0.3, -0.6] });   // greasy sheen on the tile
  }
  // a worn path down the customer aisle (stools to booths) and in from the door
  { const ax = cfx + sx * 1.0; const DUST: [number, number, number] = s.floor.pat === M.lino.pat ? [0.26, 0.23, 0.19] : [0.5, 0.48, 0.44]; /* on brown linoleum dirt is darker than the floor: the pale lane read as a streak of light */ wornLane(k, ax, s.z0 + 0.6, ax, s.z1 - 1.2, 0.42, 0.0015, DUST); wornLane(k, s.doorX, s.z0 + 0.2, ax, s.z0 + 2.4, 0.35, 0.0015, DUST); }
  // odd tiles: a few replacement squares a shade off, one cracked (the floor was re-laid piecemeal)
  for (let i = 0; i < (k.low ? 4 : s.floor.pat === M.lino.pat ? 5 : 10); i++) {
    const tx = s.x0 + 0.3 + Math.floor(h(i, 4) * ((s.x1 - s.x0 - 0.6) / 0.3)) * 0.3, tz = s.z0 + 0.3 + Math.floor(h(i, 5) * ((s.z1 - s.z0 - 0.6) / 0.3)) * 0.3;
    k.quad([tx, 0.0008, tz], [0.3, 0, 0], [0, 0, 0.3], [0, 1, 0], s.floor.pat === M.lino.pat ? { ...s.floor, c: s.floor.c.map((v) => v * (h(i, 6) > 0.5 ? 1.08 : 0.88)) as [number, number, number] } : tint(M.enamelCream, h(i, 6) > 0.5 ? '#d8cfb8' : '#2a2a28'), { tess: 99 });   // (on linoleum a patch from another roll, not a white square)
    if (i === 3 && !k.low) k.quad([tx + 0.04, 0.001, tz + 0.15], [0.22, 0, 0.03], [0, 0, 0.004], [0, 1, 0], M.black, { tess: 99 });   // the crack
  }
  // dust and mop-line grime along the wall bases
  for (const [ax, az, bx, bz, nx, nz] of [[s.x0, s.z0, s.x0, s.z1, 1, 0], [s.x1, s.z1, s.x1, s.z0, -1, 0], [s.x1, s.z1, s.x0, s.z1, 0, -1]] as [number, number, number, number, number, number][]) smokeStain(k, ax, az, bx, bz, nx, nz, 0.0, 0.14);
  // a coat rack by the door: a wall rail with hooks, one raincoat and a hat
  { const wz = s.z0 + 0.02, rx = s.doorX + (s.doorX < (s.x0 + s.x1) / 2 ? 1.2 : -1.8);
    k.box(rx, 1.7, wz, rx + 0.6, 1.76, wz + 0.03, M.woodDark, { occlude: false });
    for (let q = 0; q < 4; q++) k.box(rx + 0.07 + q * 0.15, 1.66, wz + 0.03, rx + 0.09 + q * 0.15, 1.72, wz + 0.09, CHROME, { occlude: false });
    k.box(rx + 0.1, 0.75, wz + 0.04, rx + 0.34, 1.68, wz + 0.16, tint(M.fabricBrown, '#7a6a4a'), { occlude: false });   // the raincoat
    k.cyl(rx + 0.52, 1.72, wz + 0.12, 0.13, 0.02, tint(M.fabricBrown, '#3a3028'), 10); k.cyl(rx + 0.52, 1.74, wz + 0.12, 0.08, 0.09, tint(M.fabricBrown, '#3a3028'), 10); }
}

/** What a night leaves on a bar: ashtrays with butts, coasters, half a beer, a bowl of pretzels, wet rings, a rag; a clock over the back door */
function barLife(c: GenCtx, s: ShopShell, side: 'x0' | 'x1', z0: number, z1: number) {
  const { k } = c, sx = side === 'x1' ? -1 : 1, wall = side === 'x1' ? s.x1 : s.x0, face = wall + sx * (0.5 + 0.8 + 0.62), y = 1.07, h = (a: number) => { const v = Math.sin(a * 91.7 + z0 * 13.1 + face * 7.3) * 43758.5453; return v - Math.floor(v); };
  const ring = (x: number, z: number, r: number) => { const N = 16, at = (rr: number) => Array.from({ length: N }, (_, i): [number, number, number] => { const a = (i / N) * Math.PI * 2; return [x + Math.cos(a) * rr, y + 0.0008, z - Math.sin(a) * rr]; }); k.loft([at(r), at(r - 0.004)], tint(M.woodDark, '#2c1a10')); };
  for (let z = z0 + 0.9, q = 0; z < z1 - 0.4; z += 0.42 + h(q) * 0.4, q++) {
    const x = face + sx * (0.02 + h(q + 30) * 0.12), v = h(q + 60);
    if (v < 0.26) { k.cyl(x, y, z, 0.055, 0.022, tint(M.glass, '#6a4a22'), 18, { r1: 0.062 }); k.cyl(x, y + 0.0205, z, 0.05, 0.002, tint(M.paper, '#5e5a54'), 14); for (let u = 0; u < 3; u++) { const a = h(q * 7 + u) * 6.28; k.tube([x + Math.cos(a) * 0.02, y + 0.026, z + Math.sin(a) * 0.02], [x + Math.cos(a) * 0.052, y + 0.03, z + Math.sin(a) * 0.052], 0.0038, tint(M.paper, u ? '#d9cfba' : '#c08a4a'), 6); } }
    else if (v < 0.56) { k.cyl(x, y, z, 0.047, 0.002, tint(M.paper, '#c9b48e'), 18); if (v < 0.46) { k.cyl(x, y + 0.002, z, 0.03, 0.14, tint(M.glass, '#dfe6e2'), 14, { glass: true, r1: 0.036 }); k.cyl(x, y + 0.006, z, 0.028, 0.05 + h(q + 9) * 0.06, tint(M.paper, '#b9742a'), 14, { r1: 0.031 }); } }
    else if (v < 0.86) { ring(x, z, 0.034); if (v > 0.7) ring(x + 0.03, z + 0.045, 0.034); }
    else if (v < 0.93) { k.cyl(x, y, z, 0.05, 0.045, tint(M.woodDark, '#5a3a20'), 16, { r1: 0.075, top: false }); k.cyl(x, y + 0.03, z, 0.064, 0.008, tint(M.paper, '#a8702e'), 14); }
    else k.box(x - 0.07, y, z - 0.1, x + 0.07, y + 0.014, z + 0.1, tint(M.fabricOlive, '#b8b09a'), { occlude: false });
  }
  P.wallClock(k, (s.x0 + s.x1) / 2 + sx * 0.6, 2.55, s.z1 - 0.02, 0, -1);
}

export function genBar(c: GenCtx) {
  const { k, r } = c;
  const s = shopShell(c, 'bar', c.k.low ? {} : { smoky: true });
  const W = s.x1 - s.x0;
  const doorLeft = s.doorX < (s.x0 + s.x1) / 2;
  const side: 'x0' | 'x1' = doorLeft ? 'x1' : 'x0';
  const zStart = s.z0 + 1.2, zEnd = s.z1 - Math.max(backGap(s, side), s.backCell === null ? 1.6 : 0.8);
  counterRun(c, s, side, zStart, zEnd, { seat: r.pick([M.vinylRed, M.vinylBrown, M.black]), top: M.woodDark, front: r.pick([M.paneling, M.woodDark, M.vinylRed]), backBar: 'bar', aisle: 0.8 });
  // dim lighting: a few pendants over the bar, wall sconces
  const lx = side === 'x1' ? s.x1 - 1.6 : s.x0 + 1.6;
  for (let z = zStart + 0.8; z < zEnd; z += 2.2) P.pendant(k, lx, z, s.H, Math.min(1.5, s.H - 2.2), k.low ? 1.1 : 1.5, tint(M.enamelCream, '#b07a3a'));
  const ox = side === 'x1' ? s.x0 : s.x1, inward = side === 'x1' ? 1 : -1;
  const freeW = W - 2.9;
  if (freeW > 1.4) {
    // deuce tables along the other wall, or booths in a deep room
    for (let z = s.z0 + 1.8; z < s.z1 - 1.2; z += 1.9) {
      if (z + 1.8 > s.z1 - backGap(s, side === 'x1' ? 'x0' : 'x1') && backGap(s, side === 'x1' ? 'x0' : 'x1')) break;
      if (r.chance(0.5) && freeW > 2.3) { P.booth(k, { x: ox + inward * 0.6, z, yaw: 0 }, 1.8, M.vinylRed, M.woodDark); z += 0.1; }
      else { const x = ox + inward * 0.7; P.table(k, { x, z: z + 0.5, yaw: 0 }, 0.6, 0.6, M.woodDark, 0.74, M.black, true); P.chair(k, { x: x + inward * 0.45, z: z + 0.5, yaw: inward > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
      if (k.low) { k.light(ox + inward * 0.1, 2.0, z + 0.8, [1, 0.7, 0.42], 0.55, 'bulb'); k.box(ox + inward * 0.01, 1.85, z + 0.7, ox + inward * 0.08, 2.05, z + 0.9, tint(M.bulb, '#ffc080', { e: 1.2 }), { occlude: false }); }
      else { const b = tint(M.chrome, '#8a6a3a'), x0 = ox + inward * 0.01, xs = ox + inward * 0.13; k.box(Math.min(x0, x0 + inward * 0.02), 1.7, z + 0.76, Math.max(x0, x0 + inward * 0.02), 1.92, z + 0.84, b, { occlude: false }); k.tube([x0, 1.78, z + 0.8], [xs, 1.78, z + 0.8], 0.008, b, 6); k.cyl(xs, 1.77, z + 0.8, 0.012, 0.09, b, 8); S70.lampShade(k, xs, 1.84, z + 0.8, 0.085, 0.12, 0.9, 1.1); }   // a brass arm, a small paper shade
    }
  }
  // pool table in a deep room, cigarette machine and payphone, jukebox
  if (s.z1 - s.z0 > 11 && W > 4.6) { P.poolTable(k, { x: (s.x0 + s.x1) / 2 + inward * 0.4, z: s.z1 - 2.2, yaw: 0 }); P.pendant(k, (s.x0 + s.x1) / 2 + inward * 0.4, s.z1 - 2.2, s.H, 1.2, 1.2, M.enamelGreen); k.slot('pool_player', (s.x0 + s.x1) / 2, 0, s.z1 - 0.9, 0); }
  { const os = side === 'x1' ? 'x0' : 'x1', wx = os === 'x0' ? s.x0 : s.x1, blocks = inDoorPath(s, wx, wx + (os === 'x0' ? 0.6 : -0.6));   // off the door's path
    P.cigaretteMachine(k, wallFrame(s, os, os === 'x0' ? (blocks ? doorPath(s).z + 0.4 - s.z0 : 0.9) : 0.9, 0.3)); }
  P.payphone(k, wallFrame(s, 'z1', side === 'x1' ? 0.5 : W - 1.0, 0));
  { const os = side === 'x1' ? 'x0' : 'x1'; let jf = wallFrame(s, os, (s.z1 - s.z0) * 0.6, 0.32); if (!clearOfDoor(s, jf.x - 0.45, jf.x + 0.45, jf.z - 0.45)) jf = wallFrame(s, os, os === 'x1' ? 0.9 : s.z1 - s.z0 - 0.9, 0.32); P.jukebox(k, jf); }   // the jukebox stays out of the door's path
  if (!k.low) barLife(c, s, side, zStart, zEnd); if (!k.low) barLight(k, s, side, zStart, zEnd);
  // window neon: generic script and a "BAR" block
  for (const [w0, w1] of s.windows) P.neonSign(k, (w0 + w1) / 2, 2.0, 0.35, Math.min(1.6, w1 - w0 - 0.2), r.pick([M.neonRed, M.neonBlue, M.neonPink]), -1, w0 === s.windows[0][0] ? 'BAR' : 'OPEN', c.unit.ux * c.unit.nz - c.unit.uz * c.unit.nx < 0 ? 1 : -1);
  backRoom(c, s, 'office');
  k.marker('hide', ox + inward * 0.5, 0, s.z1 - 0.4, 'men\'s room');
}

export function genDeli(c: GenCtx, bodega = false) {
  const { k, r } = c;
  const s = shopShell(c, bodega ? 'bodega' : 'deli');
  shopLights(c, s, { kind: 'fluor' });
  const doorLeft = s.doorX < (s.x0 + s.x1) / 2;
  const side: 'x0' | 'x1' = doorLeft ? 'x1' : 'x0';
  const other: 'x0' | 'x1' = side === 'x1' ? 'x0' : 'x1';
  const D = s.z1 - s.z0, W = s.x1 - s.x0;
  // deli case + slicer counter down one side (deli), or a short register counter by the door (bodega)
  const full = !bodega && fullShop(c.unit), stock = bodega || full; let caseFace = 0, caseLen = 0;
  if (!bodega) {
    const a0 = D < 4.5 ? 0.45 : 1.5, len = Math.min(D - a0 - (D < 4.5 ? 1.3 : 1.5), 6);   // (a shallow shop: the case starts at the front)
    // the counterman's lane runs between the cutting counter on the wall and the back of the case (he stood inside the case)
    const face = W > 4.4 && !inDoorPath(s, side === 'x1' ? s.x1 - 2.08 : s.x0, side === 'x1' ? s.x1 : s.x0 + 2.08) ? 2.05 : 1.8, man = (0.64 + face - 0.65) / 2;
    caseFace = face; caseLen = len; P.displayCase(k, wallFrame(s, side, side === 'x1' ? D - a0 - len : a0, face), len, { goods: full ? 'none' : 'deli', ...(full ? { base: tint(M.enamelWhite, '#d8d2c0') } : {}) });
    P.counter(k, wallFrame(s, side, side === 'x1' ? D - a0 - len : a0, 0.62), len, { top: M.steel, front: M.steel, h: 0.92, overhang: 0.02 });
    k.slot('counterman', side === 'x1' ? s.x1 - man : s.x0 + man, 0, s.z0 + a0 + len / 2, side === 'x1' ? -Math.PI / 2 : Math.PI / 2);
    k.marker('shop', side === 'x1' ? s.x1 - face - 0.7 : s.x0 + face + 0.7, 0, s.z0 + a0 + len / 2, 'deli counter');
    // hanging salamis over the case
    { const hx = side === 'x1' ? s.x1 - face + 0.3 : s.x0 + face - 0.3, ry = s.H - 0.78, z0 = s.z0 + a0 + 0.15, z1 = s.z0 + a0 + len;
      k.tube([hx, ry, z0], [hx, ry, z1], 0.012, M.steel, 5); for (const z of [z0 + 0.1, z1 - 0.1]) k.tube([hx, ry, z], [hx, s.H, z], 0.006, M.steel, 4);
      for (let z = s.z0 + a0 + 0.3; z < z1; z += 0.25) { const y = s.H - 1.3 - r.range(0, 0.3); k.cyl(hx, y, z, 0.04, 0.45, tint(M.paper, '#7a3a2a'), 6); if (!k.low) k.tube([hx, y + 0.45, z], [hx, ry, z], 0.003, M.paper, 3); } }
    { const q = backRun(s, side === 'x1' ? 0.2 : W - 2.6, Math.min(2.4, W - 0.6)); if (q) P.cooler(k, wallFrame(s, 'z1', q[0], 0.72), q[1], { goods: 'soda' }); }
    P.register(k, { x: side === 'x1' ? s.x1 - 0.32 : s.x0 + 0.32, z: s.z0 + a0 + 0.4, yaw: side === 'x1' ? Math.PI / 2 : -Math.PI / 2 }, 0.92);
  } else {
    const cf = wallFrame(s, side, side === 'x1' ? D - 2.6 : 0.4, 0.62 + 0.9);
    P.counter(k, cf, 2.2, { top: M.formicaCream, front: M.panelingLight, h: 0.95 });
    const [rx, rz] = P.toWorld(cf, 0.5, 0.3);
    P.register(k, { x: rx, z: rz, yaw: cf.yaw + Math.PI }, 0.95);
    // candy rack on the counter front, cigarette rack behind, lottery-free (no state lottery terminals in 1974)
    P.shelves(k, wallFrame(s, side, side === 'x1' ? D - 2.6 : 0.4, 0.35), 2.2, { h: 2.0, d: 0.3, goods: 'boxes', levels: 6, fill: bodega ? 0.1 : undefined });
    if (bodega) goodsStrips(k, wallFrame(s, side, side === 'x1' ? D - 2.6 : 0.4, 0.35), 2.2, { h: 2.0, d: 0.3, levels: 6, row: 11, seed: `${c.unit.id}c` });   // oversight: strips, not tiny cubes
    k.slot('counterman', side === 'x1' ? s.x1 - 0.6 : s.x0 + 0.6, 0, s.z0 + 1.6, side === 'x1' ? -Math.PI / 2 : Math.PI / 2);
    k.marker('shop', side === 'x1' ? s.x1 - 2.0 : s.x0 + 2.0, 0, s.z0 + 1.6, 'counter');
    { const by = s.backDoorX !== null && (s.backDoorX > (s.x0 + s.x1) / 2) === (side === 'x1'), gap = by ? 0.95 : 0.3, cl = Math.min(3, D - 3.2 - gap);   // it ends short of the back room's door
      P.cooler(k, wallFrame(s, side, side === 'x1' ? gap : D - gap - cl, 0.72), cl, { goods: 'beer' }); }
  }
  const slice = fullShop(c.unit), from = slice ? nearZ(k, s) : undefined, shelfMat = slice ? tint(M.enamelGreen, '#8a9078') : undefined;   // painted steel shelving
  // grocery shelving: wall shelves on the other side + a gondola down the middle if wide enough
  P.shelves(k, wallFrame(s, other, 1.2, 0.42), D - 2.0, { goods: 'mixed', h: 2.2, fill: stock ? 0 : undefined, mat: shelfMat });
  if (stock) goodsStrips(k, wallFrame(s, other, 1.2, 0.42), D - 2.0, { h: 2.2, d: 0.4, levels: 5, row: 11, seed: `${c.unit.id}w`, from });
  if (W > 4.8) {
    const gx = (s.x0 + s.x1) / 2 + (side === 'x1' ? -0.6 : 0.6);
    const gl = Math.max(1, D - 4.4), gd = 0.38;
    P.shelves(k, { x: gx + gd, z: s.z0 + 2.4, yaw: -Math.PI / 2 }, gl, { goods: 'mixed', h: 1.5, d: gd, levels: 4, fill: stock ? 0 : undefined, mat: shelfMat });
    P.shelves(k, { x: gx - gd, z: s.z0 + 2.4 + gl, yaw: Math.PI / 2 }, gl, { goods: 'mixed', h: 1.5, d: gd, levels: 4, fill: stock ? 0 : undefined, mat: shelfMat });
    if (stock) {
      goodsStrips(k, { x: gx + gd, z: s.z0 + 2.4, yaw: -Math.PI / 2 }, gl, { h: 1.5, d: gd, levels: 4, row: 11, seed: `${c.unit.id}a`, from });
      goodsStrips(k, { x: gx - gd, z: s.z0 + 2.4 + gl, yaw: Math.PI / 2 }, gl, { h: 1.5, d: gd, levels: 4, row: 11, seed: `${c.unit.id}b`, from });
      // gondola end caps: a brand card on each end instead of a bare slab (registered brands)
      for (const [ez, nz2, b] of [[s.z0 + 2.4 - 0.005, -1, 'brand.cola_coma'], [s.z0 + 2.4 + gl + 0.005, 1, 'brand.pep_up']] as [number, number, string][]) k.artSlot('packaging', gx, 0.9, ez, 0.6, 0.8, 0, nz2, undefined, b);
    }
  }
  if (slice) k.variant('goods', { lod: 'near' }, () => { realGoods(k, wallFrame(s, other, 1.2, 0.42), D - 2.0, { h: 2.2, d: 0.42, levels: 5 }, from!, `${c.unit.id}w`);
    if (W > 4.8) { const gx = (s.x0 + s.x1) / 2 + (side === 'x1' ? -0.6 : 0.6), gl = Math.max(1, D - 4.4); realGoods(k, { x: gx + 0.38, z: s.z0 + 2.4, yaw: -Math.PI / 2 }, gl, { h: 1.5, d: 0.38, levels: 4 }, from!, `${c.unit.id}a`); realGoods(k, { x: gx - 0.38, z: s.z0 + 2.4 + gl, yaw: Math.PI / 2 }, gl, { h: 1.5, d: 0.38, levels: 4 }, from!, `${c.unit.id}b`); } });
  // bread rack, newspaper bundle, cat (no), a fan
  k.box(s.doorX + (doorLeft ? 0.8 : -1.4), 0, s.z0 + 0.4, s.doorX + (doorLeft ? 1.4 : -0.8), 0.25, s.z0 + 0.8, M.newsprint, { collide: true });
  backRoom(c, s, 'storage');
  if (full) deliDress(c, s, side, caseFace, caseLen);
  if (bodega && fullShop(c.unit)) bodegaHero(c, s, side);   // the slice's hero bodega (sliceHero.ts)
}
