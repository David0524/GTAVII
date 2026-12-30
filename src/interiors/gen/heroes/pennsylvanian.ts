/**
 * Hotel Pennsylvania (content: interior.pennsylvania_ballroom, 7th Ave & W 33rd St; real building, the 1919 hotel across
 * from Penn Station). Used by M06 (Claudette's payout, staff entrance on W 33rd), M14 Brownout (Nick's introduction), the
 * M15 opener, M22 The Address (the lobby deals) and side.buyers_banquet (seat the buyers, find the man spiking the
 * champagne, quietly remove Kallis's bellhop in the service corridor).
 *   7th Ave doors -> the lobby: marble floor with a border, square marble columns, the front desk with key rack, the
 *   elevator bank, a cigar and newspaper counter, seating groups, palms and sand urns, a clock;
 *   a short gallery -> the ballroom (Café Rouge grammar): parquet dance floor, ten round tables in white cloth, red
 *   banquettes along the walls, mirrored pilasters, three chandeliers, the bandstand on the far wall, the champagne
 *   station by the service doors; the service corridor behind: carts, linen, a staff exit toward W 33rd St.
 * Grade KEPT/WORN (1974: a big hotel past its peak, carpet runners worn, a dead chandelier arm).
 * vs GTA V / VI / RDR2: GTA V hotels are lobby shells; RDR2's Saint Denis ballroom is the closest bar for a lit,
 * populated function room. This one is built for a social-stealth beat: seating, a station to watch, a quiet corridor.
 */
import { footlights, stageCurtain } from '../../kit/seventies';
import { M, tint, Pat } from '../../kit/materials';
import { W as WEAR, smokeStain } from '../../kit/wear';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T, PARTY, coarse } from '../common';
import { facadeOpenings } from '../../facade';
import * as FS from './foreshadow';
import * as CV from '../../kit/civic';
import * as DM from '../../kit/domestic';
import * as D from '../../kit/dress';
import { ceilingCoffers, wallBreakup } from '../../kit/arch';

const MARBLE = tint(M.marble, '#d8d0c0');
const MARBLE_DK = tint(M.marble, '#6a5a4a');
const PLASTER = tint(M.plasterCream, '#e0d4b8');
const GILT = tint(M.chrome, '#c8a860');
const CLOTH = tint(M.enamelWhite, '#f0ece2');
const RED = tint(M.vinylBrown, '#8a1e1a');

/** Art pass: a CC0 scanned plant (Medium+) in a green-glazed urn; procedural fronds on Low (civic.pottedPalm). */
function palm(k: Kit, x: number, z: number) { CV.pottedPalm(k, x, z, tint(M.enamelGreen, '#2a4a3a'), 1.5); }
function marbleColumn(k: Kit, x: number, z: number, y1: number) {
  const t0 = k.tess; if (k.low) k.tess = 99;   // Low: the shafts untessellated
  k.box(x - 0.35, 0, z - 0.35, x + 0.35, y1, z + 0.35, MARBLE, { collide: true });
  k.box(x - 0.4, 0, z - 0.4, x + 0.4, 0.3, z + 0.4, MARBLE_DK, { occlude: false });
  k.box(x - 0.42, y1 - 0.35, z - 0.42, x + 0.42, y1, z + 0.42, PLASTER, { occlude: false });
  k.tess = t0;
}
/** v4 (High): a crystal chandelier about 1.5 m across: a gilt canopy and stem, two tiers of candle bulbs on gilt rings, swags
 *  and strings of lit crystal drops, a cut-glass bowl at the foot. Low keeps the kit chandelier. */
function crystalChandelier(k: Kit, x: number, z: number, ceil: number, intensity = 3.0) {
  const G2 = tint(M.chrome, '#c8a456'), CRY = tint(M.bulb, '#fff2dc', { e: 0.55 }), BULB = tint(M.bulb, '#ffd8a0', { e: 1.2 });
  k.cyl(x, ceil - 0.08, z, 0.22, 0.08, G2, 16); k.cyl(x, ceil - 0.62, z, 0.02, 0.54, G2, 6, { top: false });
  k.cyl(x, ceil - 0.95, z, 0.12, 0.33, G2, 12, { r1: 0.05 });
  for (const [rr, yy, nb] of [[0.75, ceil - 1.0, 12], [0.45, ceil - 0.78, 8]] as [number, number, number][]) {
    k.cyl(x, yy, z, rr, 0.02, G2, 24, { top: false });
    for (let a = 0; a < nb; a++) { const ca = Math.cos((a / nb) * 6.283), sa = Math.sin((a / nb) * 6.283), bx = x + ca * rr, bz = z + sa * rr;
      k.tube([x, yy + 0.12, z], [bx, yy + 0.01, bz], 0.007, G2, 4);
      k.cyl(bx, yy + 0.02, bz, 0.03, 0.03, G2, 6); k.cyl(bx, yy + 0.05, bz, 0.012, 0.09, BULB, 5);
      k.cyl(bx, yy - 0.17, bz, 0.01, 0.17, CRY, 4); k.cyl(bx, yy - 0.2, bz, 0.018, 0.04, CRY, 4, { r1: 0.006 });   // a string of crystal under each arm, a pendant drop
    }
    for (let a = 0; a < nb; a++) { const a0 = (a / nb) * 6.283, a1 = ((a + 1) / nb) * 6.283;   // swags of crystal between the arms
      let pp: [number, number, number] = [x + Math.cos(a0) * rr, yy, z + Math.sin(a0) * rr];
      for (let q = 1; q <= 4; q++) { const t = q / 4, aa = a0 + (a1 - a0) * t, sag = Math.sin(t * Math.PI) * 0.1, np: [number, number, number] = [x + Math.cos(aa) * rr, yy - sag, z + Math.sin(aa) * rr]; k.tube(pp, np, 0.009, CRY, 3); pp = np; } }
  }
  k.cyl(x, ceil - 1.17, z, 0.05, 0.22, tint(M.glass, '#f4ecdc', { e: 0.4 }), 10, { r1: 0.28 });   // the cut-glass bowl, up to the stem body
  k.cyl(x, ceil - 1.23, z, 0.03, 0.06, CRY, 6);
  k.light(x, ceil - 0.9, z, [1.0, 0.82, 0.58], intensity, 'bulb');
}
/** Round banquet table for six: white cloth to the floor, place settings, a centrepiece. */
function roundTable(k: Kit, x: number, z: number, r: () => number) {
  // v3 (oversight: "hard cylinders"): a draped skirt, a loft of rings whose folds deepen toward a slightly flared hem
  { const n = k.low ? 16 : 32, ys = k.low ? [0.005, 0.4, 0.74] : [0.005, 0.12, 0.3, 0.5, 0.66, 0.74], rings: [number, number, number][][] = [];
    const ph = r() * 6.28;
    for (const y of ys) { const t = 1 - y / 0.74, A = (k.low ? 0.032 : 0.05) * t ** 1.4, R = 0.79 + 0.025 * t; const ring: [number, number, number][] = []; for (let q = 0; q < n; q++) { const a = (q / n) * Math.PI * 2, rr = R + A * Math.sin(a * 11 + ph) + A * 0.4 * Math.sin(a * 23 + ph * 2); ring.push([x + Math.cos(a) * rr, y, z - Math.sin(a) * rr]); } rings.push(ring); }
    k.loft(rings, CLOTH); k.collider({ c: [x, 0.37, z], h: [0.6, 0.37, 0.6], yaw: 0, cover: true }); }
  k.cyl(x, 0.74, z, 0.8, 0.01, CLOTH, 16);
  k.cyl(x, 0.75, z, 0.08, 0.2, tint(M.glass, '#c8d0c8'), 8); k.cyl(x, 0.95, z, 0.14, 0.12, tint(M.fabricRust, '#b02a2a'), 8, { r1: 0.06 });  // vase and carnations
  for (let q = 0; q < 6; q++) {
    const a = q * Math.PI / 3 + 0.2, cx = x + Math.cos(a) * 1.15, cz = z + Math.sin(a) * 1.15;
    const cyaw = Math.atan2(Math.cos(a), Math.sin(a));
    if (k.low) { k.obox(cx, 0.24, cz, 0.21, 0.24, 0.21, cyaw, RED); k.obox(cx + Math.cos(a) * 0.19, 0.72, cz + Math.sin(a) * 0.19, 0.2, 0.25, 0.025, cyaw, tint(M.woodDark, '#3a2616')); }   // Low: a skirted seat block and the back
    else P.chair(k, { x: cx, z: cz, yaw: cyaw }, tint(M.woodDark, '#3a2616'), RED);
    const px = x + Math.cos(a) * 0.58, pz = z + Math.sin(a) * 0.58;
    k.cyl(px, 0.751, pz, 0.12, 0.008, tint(M.enamelWhite, '#f8f4ec'), 10);
    if (r() < 0.7) k.cyl(px + Math.cos(a + 1.2) * 0.14, 0.751, pz + Math.sin(a + 1.2) * 0.14, 0.03, 0.14, tint(M.glass, '#d8e0d8'), 6, { r1: 0.04 });
    // art pass: a folded napkin on the plate, knife and fork either side
    if (!k.low) k.obox(px, 0.765, pz, 0.06, 0.008, 0.09, a, tint(M.enamelWhite, '#fcfaf4'));
    if (!k.low) for (const sd of [-1, 1]) { const fx = px + Math.cos(a + Math.PI / 2) * 0.16 * sd, fz = pz + Math.sin(a + Math.PI / 2) * 0.16 * sd; k.obox(fx, 0.752, fz, 0.09, 0.002, 0.008, a, M.chrome); }
  }
  // a candle pair either side of the carnations, an ashtray, a menu card
  for (const sd of [-1, 1]) { if (!k.low) k.cyl(x + 0.25 * sd, 0.75, z, 0.035, 0.04, tint(M.chrome, '#c8b880'), 8); k.cyl(x + 0.25 * sd, k.low ? 0.751 : 0.79, z, 0.012, k.low ? 0.199 : 0.16, tint(M.enamelWhite, '#f4eee0'), 6); k.cyl(x + 0.25 * sd, 0.95, z, 0.006, 0.02, tint(M.bulb, '#ffc070', { e: 1.4 }), 5); }
  k.cyl(x, 0.75, z + 0.32, 0.05, 0.015, tint(M.glass, '#c8d0c8'), 10);
  k.obox(x - 0.05, 0.85, z - 0.3, 0.05, 0.1, 0.004, 0.3, tint(M.paper, '#f0e4c8'));
}

export function genPennsylvanian(c: GenCtx) {
  const { k, unit: u, r } = c;
  const x0 = PARTY, x1 = u.w - PARTY, W = x1 - x0, H = 4.6;
  const zl = WALL_T + 13;                                       // lobby depth
  // ------------------------------------------------ the street wall and lobby
  const lob = k.cell('pennsylvanian_lobby', [x0, 0, WALL_T, x1, H, zl], 0);
  const fo = facadeOpenings(u, c.b.year, c.b.fh);
  k.wall(0, WALL_T, u.w, WALL_T, 0, H, PLASTER, 1, fo.map((q) => ({ s0: q.s0, s1: q.s1, y0: q.y0, y1: Math.min(q.y1, H - 0.05) })));
  const d = fo.find((q) => q.kind === 'door')!, t = fo.find((q) => q.kind === 'transom');
  if (t) k.box(t.s0, t.y0, 0.06, t.s1, Math.min(t.y1, H - 0.05), 0.075, M.glass, { glass: true, occlude: false });
  k.portalRect(lob, -1, d.s0, 0, d.s1, 0, 0, d.y1);
  k.door(`${u.id}:street`, d.s0, 0, 0.12, d.s1 - d.s0, d.y1, 0, -1, { street: true, glazed: true, cellA: lob, cellB: -1, mat: GILT });
  const gal = { x0: x0 + W / 2 - 1.8, x1: x0 + W / 2 + 1.8 };    // the gallery opening to the ballroom, centred on the back wall
  coarse(k, 2.2, () => { k.room(x0, WALL_T, x1, zl, 0, H, { floor: MARBLE, wall: tint(M.wallpaper, '#ddcca4'),   // v3: striped paper above the dado
    ceiling: tint(M.ceilingPlaster, '#e8dcc0') },
    { z1: [{ s0: x1 - gal.x1, s1: x1 - gal.x0, y0: 0, y1: 3.4 }] }, { collide: true, skip: ['z0'], dado: tint(M.paneling, '#5a3a24') }); });
  coarse(k, 99, () => { k.box(x0 + 0.6, 0.001, WALL_T + 0.6, x1 - 0.6, 0.006, zl - 0.6, tint(M.marble, '#8a2a2a'), { occlude: false }); });   // red marble border band
  coarse(k, 99, () => { k.box(x0 + 0.9, 0.002, WALL_T + 0.9, x1 - 0.9, 0.007, zl - 0.9, MARBLE, { occlude: false }); });
  for (const z of [WALL_T + 4.2, WALL_T + 8.8]) for (const x of [x0 + W * 0.25, x0 + W * 0.75]) marbleColumn(k, x, z, H);
  // front desk on the left with the key rack and pigeonholes behind it, a bell and the register book
  const dz0 = WALL_T + 3.0, dz1 = zl - 2.0;
  k.at(0, () => G.bb(k, { x: x0 + 1.8, z: (dz0 + dz1) / 2, yaw: Math.PI / 2 }, -(dz1 - dz0) / 2, 0, -0.35, (dz1 - dz0) / 2, 1.02, 0.35, tint(M.woodDark, '#3a2414'), 0.02, { collide: 'cover' }));   // oversight: a 1.06 m counter (the clerks read sunk behind 1.14)
  k.box(x0 + 1.4, 1.02, dz0, x0 + 2.2, 1.06, dz1, MARBLE_DK, { occlude: false });
  k.box(x0 + 0.03, 1.0, dz0 + 0.5, x0 + 0.08, 2.6, dz1 - 0.5, tint(M.woodDark, '#3a2414'), { occlude: false });
  // Low: one dark backing with wood dividers instead of 112 separate cubbies (the key draws are kept, so the rolls match)
  if (k.low) { const za = dz0 + 0.6, zb = dz1 - 0.6, cw = (zb - za) / 14, WD = tint(M.woodDark, '#3a2414');
    k.box(x0 + 0.08, 1.08, za, x0 + 0.1, 1.08 + 8 * 0.18, zb, tint(M.black, '#1a140e'), { occlude: false });
    for (let row = 1; row < 8; row++) k.box(x0 + 0.08, 1.07 + row * 0.18, za, x0 + 0.11, 1.09 + row * 0.18, zb, WD, { occlude: false });
    for (let col = 1; col < 14; col++) k.box(x0 + 0.08, 1.08, za + col * cw - 0.015, x0 + 0.11, 1.08 + 8 * 0.18, za + col * cw + 0.015, WD, { occlude: false }); }
  for (let row = 0; row < 8; row++) for (let col = 0; col < 14; col++) { const zz = dz0 + 0.6 + col * ((dz1 - dz0 - 1.2) / 14); if (!k.low) k.box(x0 + 0.08, 1.08 + row * 0.18, zz, x0 + 0.1, 1.22 + row * 0.18, zz + (dz1 - dz0 - 1.2) / 14 - 0.03, tint(M.woodDark, '#2e1e12'), { occlude: false }); if (r.chance(0.5)) k.box(x0 + 0.1, 1.12 + row * 0.18, zz + 0.04, x0 + 0.105, 1.18 + row * 0.18, zz + 0.08, GILT, { occlude: false }); }
  // v5.1 (oversight 10 Dec: "the key wall below the plate renders pure black"): a wood lattice over the cubbies, mail slips in
  // some, and three brass picture lights over the wall (the counter shadowed it from the lobby lamps)
  if (!k.low) { const za = dz0 + 0.6, zb = dz1 - 0.6, cw = (zb - za) / 14, WD = tint(M.woodDark, '#5a3a22');
    for (let row = 0; row <= 8; row++) k.box(x0 + 0.08, 1.06 + row * 0.18, za - 0.01, x0 + 0.115, 1.085 + row * 0.18, zb, WD, { occlude: false });
    for (let col = 0; col <= 14; col++) k.box(x0 + 0.08, 1.06, za + col * cw - 0.03, x0 + 0.115, 1.085 + 8 * 0.18, za + col * cw, WD, { occlude: false });
    for (let row = 0; row < 8; row++) for (let col = 0; col < 14; col++) if (Math.abs(Math.sin(row * 12.9 + col * 78.2) * 43758.5) % 1 > 0.62) k.box(x0 + 0.1, 1.09 + row * 0.18, za + col * cw + 0.03, x0 + 0.106, 1.2 + row * 0.18, za + col * cw + cw * 0.55, tint(M.paper, '#ece4cc'), { occlude: false });   // mail and messages
    for (const zl2 of [za + (zb - za) * 0.17, (za + zb) / 2, za + (zb - za) * 0.83]) {
      k.box(x0 + 0.04, 2.6, zl2 - 0.02, x0 + 0.2, 2.63, zl2 + 0.02, GILT, { occlude: false });   // the arm
      k.box(x0 + 0.16, 2.54, zl2 - 0.3, x0 + 0.28, 2.6, zl2 + 0.3, GILT, { occlude: false });      // the brass hood
      k.light(x0 + 0.3, 2.5, zl2, [1.0, 0.84, 0.6], 0.75, 'bulb'); } }
  k.cyl(x0 + 2.0, 1.06, dz0 + 0.5, 0.05, 0.05, GILT, 8);
  k.box(x0 + 1.6, 1.06, dz0 + 1.2, x0 + 2.0, 1.09, dz0 + 1.7, tint(M.paper, '#7a2a24'), { occlude: false });
  k.artSlot('sign', x0 + 0.06, 2.95, (dz0 + dz1) / 2, 2.4, 0.35, 1, 0, undefined, undefined, 'int.pennsylvanian_desk_sign');   // FRONT DESK · CASHIER
  k.slot('desk_clerk', x0 + 1.0, 0, (dz0 + dz1) / 2, Math.PI / 2); k.slot('desk_clerk', x0 + 1.0, 0, dz0 + 1.2, Math.PI / 2);
  k.marker('service', x0 + 2.8, 0, (dz0 + dz1) / 2, 'front desk (Hotel Pennsylvania)');
  // the elevator bank on the right wall, a cigar and newspaper counter by the doors
  for (let q = 0; q < 3; q++) { const ez = WALL_T + 4.0 + q * 2.2; if (ez > zl - 1.2) break; k.at(0, () => P.elevatorDoors(k, { x: x1 - 0.02, z: ez, yaw: -Math.PI / 2 }, 1.1, 2.4, GILT)); k.box(x1 - 0.04, 2.55, ez - 0.45, x1 - 0.02, 2.75, ez + 0.45, GILT, { occlude: false }); }
  k.at(0, () => G.bb(k, { x: x1 - 1.4, z: WALL_T + 1.6, yaw: 0 }, -0.9, 0, -0.35, 0.9, 1.05, 0.35, tint(M.woodDark, '#4a2e1a'), 0.02, { collide: 'cover' }));
  k.box(x1 - 2.3, 1.05, WALL_T + 1.25, x1 - 0.5, 1.4, WALL_T + 1.95, M.glass, { glass: true, occlude: false });
  k.artSlot('packaging', x1 - 1.4, 1.2, WALL_T + 1.24, 0.9, 0.2, 0, -1, undefined, 'brand.ny_tomes');
  k.slot('counterman', x1 - 1.4, 0, WALL_T + 2.3, Math.PI); k.marker('shop', x1 - 1.4, 0, WALL_T + 0.8, 'cigar and newspaper counter', { yaw: 0, shop: 'shop.pennsylvania_cigar' });
  // seating groups between the columns, palms and sand urns, a clock over the gallery
  k.at(0, () => {
    for (const [sx, sz, yaw] of [[x0 + W / 2 - 2.2, WALL_T + 6.5, Math.PI / 2], [x0 + W / 2 + 2.2, WALL_T + 6.5, -Math.PI / 2]] as number[][]) {
      CV.chesterfield(k, { x: sx, z: sz, yaw }, 2.0, { ...tint(M.vinylBrown, '#6a2420'), p: 1 });   // v3: oxblood chesterfields and club chairs
      CV.clubChair(k, { x: sx + (yaw > 0 ? 1.4 : -1.4), z: sz - 1.6, yaw: yaw > 0 ? Math.PI * 0.75 : -Math.PI * 0.75 }, { ...tint(M.vinylBrown, '#4a2e1c'), p: 1 });
    }
    P.table(k, { x: x0 + W / 2, z: WALL_T + 6.5, yaw: 0 }, 1.0, 0.6, tint(M.woodDark, '#3a2416'), 0.45, tint(M.woodDark, '#3a2416'));
    for (const [px, pz] of [[x0 + 3.6, WALL_T + 0.9], [x1 - 3.0, WALL_T + 0.8], [gal.x0 - 0.7, zl - 0.6], [gal.x1 + 0.7, zl - 0.6]] as [number, number][]) palm(k, px, pz);
    for (const ux of [x0 + W * 0.25 + 0.7, x0 + W * 0.75 - 0.7]) { k.cyl(ux, 0, WALL_T + 4.2, 0.18, 0.62, tint(M.chrome, '#8a8478'), 12, { collide: true }); k.cyl(ux, 0.62, WALL_T + 4.2, 0.16, 0.01, tint(M.paper, '#c8b890'), 10); }
  });
  P.wallClock(k, (gal.x0 + gal.x1) / 2, 3.95, zl - 0.03, 0, -1);
  FS.fsEasel(k, 'buyers_banquet', gal.x1 + 1.6, zl - 1.4, 0.4);   // foreshadow: WELCOME FURRIERS · BUYERS' DINNER · GRAND BALLROOM
  for (const x of [x0 + W * 0.25, x0 + W * 0.5, x0 + W * 0.75]) { P.chandelier(k, x, (WALL_T + zl) / 2, H, x === x0 + W * 0.5 ? 2.1 : 1.6); const R = 1.7; k.quad([x - R, 0.009, (WALL_T + zl) / 2 - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Glint, p: R, wear: 0.1 }, { glass: true, tess: 99, uv0: [-R, -R] }); }   // v3: a darker mood, warm glints in the marble
  k.marker('spawn', x0 + W / 2, 0, WALL_T + 1.4, 'Hotel Pennsylvania lobby');
  k.marker('wait', x0 + W / 2 - 2.2, 0.42, WALL_T + 6.5, 'lobby sofa');
  for (let q = 0; q < 4; q++) k.slot('hotel_guest', r.range(x0 + 3, x1 - 3), 0, r.range(WALL_T + 2, zl - 2), r.range(0, 6.28));
  k.slot('bellhop', x0 + W / 2 + 1.5, 0, WALL_T + 1.8, Math.PI);
  // ------------------------------------------------ the gallery and the ballroom (the service corridor takes the last 2.4 m of the frontage)
  const xb1 = x1 - 2.4;
  const bz0 = zl + 2.4, bz1 = bz0 + Math.min(24, Math.max(16, u.d - bz0 - 1)), Hb = Math.min(6.0, c.b.fh * 1.4 + 1.2);
  const g = k.cell('pennsylvanian_gallery', [gal.x0, 0, zl, gal.x1, 3.4, bz0], 0);
  k.portalRect(lob, g, gal.x0, zl, gal.x1, zl, 0, 3.4);
  k.room(gal.x0, zl, gal.x1, bz0, 0, 3.4, { floor: tint(M.carpetRed, '#7a1e1e'), wall: tint(M.paneling, '#5a3a24'), ceiling: tint(M.ceilingPlaster, '#e8dcc0') }, {}, { collide: true, skip: ['z0', 'z1'] });
  for (const gx of [gal.x0 + 0.03, gal.x1 - 0.03]) k.artSlot('photo', gx, 1.7, (zl + bz0) / 2, 0.7, 0.5, gx < gal.x1 - 1 ? 1 : -1, 0);   // framed photographs of the big bands that played here
  P.globeLight(k, (gal.x0 + gal.x1) / 2, (zl + bz0) / 2, 3.4, 1.6);
  const bal = k.cell('interior.pennsylvania_ballroom', [x0, 0, bz0, xb1, Hb, bz1], 0);
  k.portalRect(g, bal, gal.x0, bz0, gal.x1, bz0, 0, 3.4);
  const svc = { z0: bz1 - 6.0, z1: bz1 - 4.2 };                   // service doors in the right wall near the bandstand end
  coarse(k, 2.2, () => { k.room(x0, bz0, xb1, bz1, 0, Hb, { floor: tint(M.carpetRed, '#6a1a1a'), wall: tint(M.wallpaperGreen, '#8c3a30'), ceiling: tint(M.ceilingPlaster, '#ece0c4') },   // v3: a red trellis damask
    { z0: [{ s0: gal.x0 - x0, s1: gal.x1 - x0, y0: 0, y1: 3.4 }], x1: [{ s0: svc.z0 - bz0, s1: svc.z1 - bz0, y0: 0, y1: 2.3 }] }, { collide: true, dado: tint(M.paneling, '#4a2a1a') }); });
  // mirrored pilasters with gilt capitals, red banquettes along both side walls
  for (let z = bz0 + 2.5; z < bz1 - 1.5; z += 3.5) for (const [px, nx] of [[x0, 1], [xb1, -1]] as [number, number][]) {
    if (nx < 0 && z > svc.z0 - 0.8 && z < svc.z1 + 0.8) continue;
    k.box(Math.min(px, px + nx * 0.18), 0, z - 0.4, Math.max(px, px + nx * 0.18), Hb - 0.4, z + 0.4, PLASTER, { collide: true });
    k.box(Math.min(px + nx * 0.18, px + nx * 0.19), 0.9, z - 0.3, Math.max(px + nx * 0.18, px + nx * 0.19), Hb - 1.0, z + 0.3, tint(M.marble, '#e8dfca'), { occlude: false });   // touch-up: veined cream marble (the antiqued mirror read as mottle)
    k.box(Math.min(px, px + nx * 0.22), Hb - 0.6, z - 0.46, Math.max(px, px + nx * 0.22), Hb - 0.4, z + 0.46, GILT, { occlude: false });
    k.light(px + nx * 0.3, 2.4, z, [1.0, 0.82, 0.55], 0.6, 'bulb');
    if (!k.low) for (const [ya, yb] of [[0, 0.22], [0.82, 0.9], [Hb - 1.06, Hb - 0.98]]) k.box(Math.min(px, px + nx * 0.2), ya, z - 0.42, Math.max(px, px + nx * 0.2), yb, z + 0.42, GILT, { occlude: false });   // v4: gilt base, dado and capital bands
    // v4: a two-arm crystal sconce on the wall between this pilaster and the next (light on both tiers; the fixture on High)
    const sz = z + 1.75; if (sz < bz1 - 1.5 && !(nx < 0 && sz > svc.z0 - 0.8 && sz < svc.z1 + 0.8)) {
      if (!k.low) { const bx = px + nx * 0.01; k.box(Math.min(bx, bx + nx * 0.03), 2.15, sz - 0.08, Math.max(bx, bx + nx * 0.03), 2.55, sz + 0.08, GILT, { occlude: false });
        for (const sd of [-1, 1]) { k.tube([bx + nx * 0.03, 2.3, sz], [bx + nx * 0.2, 2.42, sz + sd * 0.16], 0.008, GILT, 4); k.cyl(bx + nx * 0.2, 2.42, sz + sd * 0.16, 0.025, 0.03, GILT, 6); k.cyl(bx + nx * 0.2, 2.45, sz + sd * 0.16, 0.012, 0.08, tint(M.bulb, '#ffd8a0', { e: 1.1 }), 5); k.cyl(bx + nx * 0.2, 2.47, sz + sd * 0.16, 0.06, 0.09, tint(M.glass, '#f4e4c4', { e: 0.5 }), 8, { r1: 0.035, top: false }); }
        for (let q = 0; q < 5; q++) k.box(bx + nx * 0.03, 2.08 - q * 0.01, sz - 0.1 + q * 0.05 - 0.005, bx + nx * 0.035, 2.14 - q * 0.01, sz - 0.1 + q * 0.05 + 0.005, tint(M.bulb, '#fff4e0', { e: 0.6 }), { occlude: false }); }   // crystal drops
      k.light(px + nx * 0.3, 2.5, sz, [1.0, 0.78, 0.5], 1.05, 'bulb');   // 0.3 m out: the same peak on the wall, a pool ~1.5x wider and soft   // touch-up: close to the wall and brighter, a warm falloff on the damask
    }
  }
  for (const [bx, nx] of [[x0, 1], [xb1, -1]] as [number, number][]) for (let z = bz0 + 0.6; z < bz1 - 5; z += 3.5) {
    if (nx < 0 && z > svc.z0 - 3.5 && z < svc.z1 + 0.5) continue;
    k.box(Math.min(bx + nx * 0.2, bx + nx * 0.8), 0, z + 0.5, Math.max(bx + nx * 0.2, bx + nx * 0.8), 0.45, z + 2.9, RED, { collide: 'cover' });
    k.box(Math.min(bx + nx * 0.2, bx + nx * 0.35), 0.45, z + 0.5, Math.max(bx + nx * 0.2, bx + nx * 0.35), 1.15, z + 2.9, RED, { occlude: false });
  }
  // the bandstand on the far wall: riser with a scalloped front, music stands, a drum kit, an upright piano
  const bw = Math.min(10, xb1 - x0 - 4), bd = 3.2, bsx = (x0 + xb1) / 2;
  k.box(bsx - bw / 2, 0, bz1 - bd, bsx + bw / 2, 0.6, bz1, tint(M.woodDark, '#4a2a18'), { collide: true });
  for (let x = bsx - bw / 2 + 0.25; x < bsx + bw / 2; x += 0.5) k.cyl(x, 0.3, bz1 - bd, 0.25, 0.3, GILT, 8, { r1: 0.2 });
  k.box(bsx - 0.6, 0, bz1 - bd - 0.9, bsx + 0.6, 0.3, bz1 - bd, tint(M.woodDark, '#4a2a18'), { collide: true });               // the step up
  k.at(0.6, () => {
    for (let q = 0; q < 6; q++) { const mx = bsx - bw / 2 + 1.0 + q * (bw - 2) / 5, mz = bz1 - bd + 0.9; k.cyl(mx, 0, mz, 0.15, 0.02, M.black, 8); k.cyl(mx, 0.02, mz, 0.012, 0.95, M.chrome, 5); k.box(mx - 0.28, 0.95, mz - 0.02, mx + 0.28, 1.25, mz + 0.02, tint(M.black, '#1a1a1a'), { occlude: false }); k.artSlot('sign', mx, 1.1, mz - 0.025, 0.5, 0.26, 0, -1, undefined, undefined, 'int.pennsylvanian_bandstand_logo'); }
    const dx = bsx + bw / 2 - 1.4, dz = bz1 - 1.0;
    k.cyl(dx, 0, dz, 0.3, 0.4, tint(M.paintRed, '#c82a2a'), 14); for (const [ox, oz] of [[-0.55, -0.1], [0.5, -0.15], [0.1, -0.55]]) { k.cyl(dx + ox, 0.45, dz + oz, 0.18, 0.2, tint(M.paintRed, '#c82a2a'), 12); k.cyl(dx + ox, 0, dz + oz, 0.012, 0.45, M.chrome, 5); }   // on their stands
    k.cyl(dx + 0.7, 0, dz + 0.3, 0.012, 1.1, M.chrome, 5); k.cyl(dx + 0.7, 1.1, dz + 0.3, 0.22, 0.005, GILT, 12);
    G.bb(k, { x: bsx - bw / 2 + 1.2, z: bz1 - 0.45, yaw: 0 }, -0.75, 0, -0.3, 0.75, 1.3, 0.3, tint(M.black, '#141210'), 0.02, { collide: 'cover' });
  });
  k.artSlot('sign', bsx, 3.35, bz1 - 0.37, 3.6, 0.6, 0, -1, undefined, undefined, 'int.pennsylvanian_cafe_rouge'); k.box(bsx - 0.94, 3.03, bz1 - 0.36, bsx + 0.94, 3.67, bz1 - 0.31, tint(M.black, '#120e0c'), { occlude: false }); for (const sx of [-0.7, 0.7]) k.tube([bsx + sx, 3.67, bz1 - 0.335], [bsx + sx, 5.2, bz1 - 0.335], 0.006, M.steel, 4);    // The Carmine Room (red neon script) over the bandstand
  for (const lx of [bsx - bw / 3, bsx, bsx + bw / 3]) k.light(lx, Hb - 0.6, bz1 - bd / 2, [1.0, 0.86, 0.62], 1.6, 'shade', 0, 2);
  footlights(k, bsx - bw / 2 + 0.1, bsx - 0.7, bz1 - bd + 0.03, 0.6); footlights(k, bsx + 0.7, bsx + bw / 2 - 0.1, bz1 - bd + 0.03, 0.6);
  for (const lx of [-0.33, 0.33]) k.light(bsx + bw * lx, 0.95, bz1 - 0.95, [1.0, 0.76, 0.46], 0.95, 'bulb');   // what the footlights throw up the curtain
  k.slot('bandleader', bsx, 0.6, bz1 - bd + 0.6, 0);
  // parquet dance floor in the middle, ten round tables around it, chandeliers
  const dfx0 = bsx - 2.6, dfx1 = bsx + 2.6, dfz0 = bz1 - bd - 5.2, dfz1 = bz1 - bd - 0.4;
  k.box(dfx0, 0.001, dfz0, dfx1, 0.008, dfz1, tint(M.planks, '#8a5a32'), { occlude: false });
  if (!k.low) {   // touch-up: basket-weave parquet: 0.4 m squares of four 10 cm boards, turned square to square, two woods, a walnut border
    const PA = tint(M.planks, '#9a6a3a'), PB = tint(M.planks, '#7e5230'), sq = 0.4, bw = sq / 4, g = 0.003;
    for (let i = 0, x = dfx0 + 0.3; x + sq <= dfx1 - 0.29; x += sq, i++) for (let j = 0, z = dfz0 + 0.3; z + sq <= dfz1 - 0.29; z += sq, j++) {
      const alongX = (i + j) % 2 === 0;
      for (let b = 0; b < 4; b++) { const m = (b + i + j) % 2 ? PA : PB;
        if (alongX) k.quad([x + g, 0.0085, z + b * bw + g], [sq - 2 * g, 0, 0], [0, 0, bw - 2 * g], [0, 1, 0], m, { tess: 99, uv0: [0, b * 0.37] });
        else k.quad([x + b * bw + g, 0.0085, z + g], [0, 0, sq - 2 * g], [bw - 2 * g, 0, 0], [0, 1, 0], m, { tess: 99, uv0: [b * 0.37, 0] }); }
    }
    k.quad([dfx0 + 0.3, 0.0082, dfz0 + 0.3], [dfx1 - dfx0 - 0.6, 0, 0], [0, 0, dfz1 - dfz0 - 0.6], [0, 1, 0], tint(M.planks, '#2a1a10'), { tess: 99 });   // dark gaps between the boards
    for (const [ax, az, bx, bz] of [[dfx0, dfz0, dfx1, dfz0 + 0.3], [dfx0, dfz1 - 0.3, dfx1, dfz1], [dfx0, dfz0, dfx0 + 0.3, dfz1], [dfx1 - 0.3, dfz0, dfx1, dfz1]]) k.quad([ax, 0.0088, az], [bx - ax, 0, 0], [0, 0, bz - az], [0, 1, 0], tint(M.planks, '#3e2414'), { tess: 99 });
    for (const [ax, az, bx, bz] of [[dfx0 + 0.27, dfz0 + 0.27, dfx1 - 0.27, dfz0 + 0.3], [dfx0 + 0.27, dfz1 - 0.3, dfx1 - 0.27, dfz1 - 0.27], [dfx0 + 0.27, dfz0 + 0.27, dfx0 + 0.3, dfz1 - 0.27], [dfx1 - 0.3, dfz0 + 0.27, dfx1 - 0.27, dfz1 - 0.27]]) k.quad([ax, 0.009, az], [bx - ax, 0, 0], [0, 0, bz - az], [0, 1, 0], tint(M.planks, '#d8b47a'), { tess: 99 });
  }
  const tables: [number, number][] = [];
  for (const tx of [x0 + 3.0, x0 + (xb1 - x0) * 0.27, xb1 - (xb1 - x0) * 0.27, xb1 - 3.0]) for (let tz = bz0 + 2.6; tz < bz1 - bd - 1.2; tz += 3.0) {
    if (tx > dfx0 - 1.6 && tx < dfx1 + 1.6 && tz > dfz0 - 1.6) continue;
    if (tx > xb1 - 4 && tz > svc.z0 - 4.5) continue;
    tables.push([tx, tz]);
  }
  k.at(0, () => { for (const [tx, tz] of tables.slice(0, 12)) roundTable(k, tx, tz, () => r.next()); });
  tables.slice(0, 12).forEach(([tx, tz], q) => { if (q % 3 === 0) { const a = 0.2; k.slot('banquet_guest', tx + Math.cos(a) * 1.15, 0, tz + Math.sin(a) * 1.15, Math.atan2(-Math.cos(a), -Math.sin(a)), { pose: 'sit', seat: 0.45 }); } k.marker('wait', tx - 1.15, 0.45, tz, `table ${q + 1}`); });
  for (const cz of [bz0 + (bz1 - bz0) * 0.25, bz0 + (bz1 - bz0) * 0.55, bz0 + (bz1 - bz0) * 0.85]) (k.low ? P.chandelier : crystalChandelier)(k, bsx, cz, Hb, cz > bz0 + (bz1 - bz0) * 0.8 ? 1.3 : 2.8);   // the far one has dead arm; v4: crystal on Highs
  // the champagne station by the service doors: a draped table, ice buckets, a coupe tower (side.buyers_banquet o4)
  const csx = xb1 - 2.0, csz = svc.z0 - 1.6;
  k.at(0, () => {
    k.box(csx - 1.0, 0, csz - 0.4, csx + 1.0, 0.8, csz + 0.4, CLOTH, { collide: 'cover' });
    for (const dx of [-0.65, 0.65]) { k.cyl(csx + dx, 0.8, csz, 0.13, 0.24, tint(M.chrome, '#c8c4b8'), 10); for (let q = 0; q < 2; q++) k.cyl(csx + dx - 0.04 + q * 0.08, 0.9, csz, 0.035, 0.32, tint(M.glass, '#2a4a2a'), 6); }
    for (let lv = 0; lv < 4; lv++) { const n = 4 - lv; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) k.cyl(csx - (n - 1) * 0.05 + i * 0.1, 0.8 + lv * 0.11, csz - (n - 1) * 0.05 + j * 0.1, 0.045, 0.11, tint(M.glass, '#e0e8e0'), 6, { r1: 0.02 }); }
  });
  k.marker('service', csx, 0.8, csz, 'champagne station');
  // v4 (9 Dec): the room after twenty years of dinners. Worn lanes in the carpet from the gallery to the floor and along the
  // table rows, cigarette burns by the tables, a smoke band yellowing the upper walls, dropped napkins and a program
  k.fillOf(bal, 0.6);   // chandelier pools over the tables, the corners falling off
  { const wr = k.wr, y = 0.0016;
    const lane = (ax: number, az: number, bx: number, bz: number, lw: number) => { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, px = (-dz / L) * lw, pz = (dx / L) * lw;
      k.quad([ax - px / 2, y, az - pz / 2], [dx, 0, dz], [px, 0, pz], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Wear, p: lw / 2, wear: 0, e: L } as never, { glass: true, tess: 99, uv0: [0, -lw / 2] }); };
    lane((gal.x0 + gal.x1) / 2, bz0 + 0.3, bsx, dfz0 - 0.2, 1.4);
    for (const tx of [x0 + (xb1 - x0) * 0.27 + 1.6, xb1 - (xb1 - x0) * 0.27 - 1.6]) lane(tx, bz0 + 1.0, tx, bz1 - bd - 1.0, 0.9);
    lane(dfx0 - 0.3, dfz1, dfx1 + 0.3, dfz1, 0.8);   // along the bandstand step
    for (const [tx, tz] of tables.slice(0, 12)) for (let q = 0; q < (k.low ? 1 : 3); q++) { const a = wr.range(0, 6.28), rr = wr.range(1.0, 1.6), bx = tx + Math.cos(a) * rr, bz = tz + Math.sin(a) * rr, s2 = wr.range(0.012, 0.025);
      k.quad([bx - s2, y + 0.0004, bz - s2 * 0.7], [s2 * 2, 0, 0], [0, 0, s2 * 1.4], [0, 1, 0], tint(M.black, '#1a0e0a'), { tess: 99 }); }   // cigarette burns
    for (const [ax, az, bx, bz, nx, nz] of [[x0, bz1, x0, bz0, 1, 0], [xb1, bz0, xb1, bz1, -1, 0], [x0, bz0, xb1, bz0, 0, 1]] as number[][]) smokeStain(k, ax, az, bx, bz, nx, nz, Hb - 1.6, Hb - 0.05);
    if (!k.low) for (let q = 0; q < 6; q++) { const [tx, tz] = tables[q % tables.length], a = wr.range(0, 6.28), bx = tx + Math.cos(a) * 1.35, bz = tz + Math.sin(a) * 1.35;
      k.obox(bx, 0.006, bz, 0.11, 0.006, 0.08, wr.range(0, 3.14), tint(M.enamelWhite, '#f4f0e6')); }   // dropped napkins
    k.obox(dfx0 + 0.8, 0.01, dfz0 + 0.6, 0.11, 0.002, 0.15, 0.4, tint(M.paper, '#e8d8b0'));   // a trodden program on the parquet
  }
  k.slot('waiter', csx, 0, csz + 0.8, Math.PI); k.slot('bellhop', csx + 0.9, 0, csz + 0.5, -Math.PI / 2);
  // ------------------------------------------------ service corridor behind the right wall: carts, linen, the staff exit
  const scx0 = xb1, scx1 = x1, scz0 = bz0 + 4, scz1 = bz1 + 0.5;
  const sv = k.cell('pennsylvanian_service', [scx0, 0, scz0, scx1, 3.0, scz1], 0);
  k.portalRect(bal, sv, xb1, svc.z0, xb1, svc.z1, 0, 2.3);
  k.door(`${u.id}:service_a`, xb1 + 0.05, 0, svc.z0, 0.9, 2.2, -Math.PI / 2, 1, { cellA: bal, cellB: sv, mat: tint(M.paneling, '#4a2a1a') });
  k.door(`${u.id}:service_b`, xb1 + 0.05, 0, svc.z1, 0.9, 2.2, Math.PI / 2, -1, { cellA: bal, cellB: sv, mat: tint(M.paneling, '#4a2a1a') });
  k.room(scx0, scz0, scx1, scz1, 0, 3.0, { floor: tint(M.lino, '#6a6a5a'), wall: tint(M.plasterGreen, '#a8b09a'), ceiling: M.acoustic },
    { x0: [{ s0: scz1 - svc.z1, s1: scz1 - svc.z0, y0: 0, y1: 2.3 }] }, { collide: true });
  k.at(0, () => {
    for (const cz of [scz0 + 1.0, scz0 + 3.0]) { for (const [wx, wz] of [[-0.32, -0.5], [0.32, -0.5], [-0.32, 0.5], [0.32, 0.5]]) k.cyl(scx0 + 1.1 + wx, 0, cz + wz, 0.06, 0.15, M.black, 8); G.bb(k, { x: scx0 + 1.1, z: cz, yaw: 0 }, -0.4, 0.15, -0.6, 0.4, 0.95, 0.6, tint(M.steel, '#9a9a92'), 0.02, { collide: 'cover' }); for (let q = 0; q < 3; q++) k.cyl(scx0 + 0.95 + q * 0.14, 0.95, cz - 0.3 + q * 0.2, 0.11, 0.008, tint(M.enamelWhite, '#ece8de'), 10); }
    G.bb(k, { x: scx1 - 0.45, z: scz1 - 1.6, yaw: 0 }, -0.35, 0, -0.5, 0.35, 0.9, 0.5, tint(M.fabricCamel, '#d8d0bc'), 0.06, { collide: 'cover' });   // linen hamper
  });
  for (let z = scz0 + 1.5; z < scz1; z += 3.5) P.fluorescent(k, (scx0 + scx1) / 2, z, 3.0, 1.22, 1.2, Math.PI / 2, r.chance(0.3) ? 1 : 0);
  k.artSlot('notice', scx1 - 0.02, 1.6, scz0 + 2.0, 0.3, 0.4, -1, 0);   // STAFF ONLY · NO GUESTS BEYOND THIS POINT
  k.marker('hide', scx1 - 0.5, 0, scz1 - 0.6, 'behind the linen hamper (the quiet takedown spot)');
  k.marker('prop', (scx0 + scx1) / 2, 0, scz1 - 0.2, 'staff corridor toward the W 33rd St staff entrance');
  k.at(0, () => k.zone('interior.pennsylvania_service', (scx0 + scx1) / 2, (scz0 + scz1) / 2, (scz1 - scz0) / 2, true));
  hpDress(k, { x0, x1, W, H, zl, gal, xb1, bz0, bz1, Hb, svc, bsx, bw, bd, dz0, dz1, scx0, scx1, scz0, scz1, lob, bal, sv });
  k.use(lob);
}

/**
 * Art pass v2 (3 Dec; the bank's grammar, GTA VI bar): the lobby gets a coffered ceiling, pilasters with panel mouldings
 * and a cornice on its three inner walls, a rug under the seating, lamp tables, stanchions at the desk, a banker's lamp,
 * sconces, a brass luggage cart by the elevators; the ballroom a coffered ceiling, a cornice, panel mouldings between
 * its mirrored pilasters, a pleated red drape behind the bandstand, a waiter's sideboard, corner plants; the service
 * corridor linen shelving, stacked banquet chairs, a time clock, a mop bucket.
 */
function hpDress(k: Kit, g: { x0: number; x1: number; W: number; H: number; zl: number; gal: { x0: number; x1: number }; xb1: number; bz0: number; bz1: number; Hb: number; svc: { z0: number; z1: number }; bsx: number; bw: number; bd: number; dz0: number; dz1: number; scx0: number; scx1: number; scz0: number; scz1: number; lob: number; bal: number; sv: number }) {
  const { x0, x1, W, H, zl, gal, xb1, bz0, bz1, Hb, svc, bsx, bw, bd, dz0, dz1 } = g, r = k.wr;
  const WB = { pilaster: tint(M.plasterCream, '#e4d8bc'), panel: tint(M.plasterCream, '#d8ccb0'), cornice: tint(M.plasterCream, '#ece2ca'), every: 2.8 };
  const BRASS = tint(M.chrome, '#b08a4a');
  // ------------------------------------------------ lobby
  k.use(g.lob);
  coarse(k, 99, () => { ceilingCoffers(k, x0, WALL_T, x1, zl, H, 2.4, tint(M.plasterCream, '#e4d8c0'), tint(M.plasterCream, '#d4c4a4')); });
  wallBreakup(k, x0, zl, x0, WALL_T, 1, 0, 0, H, { ...WB, skip: [[zl - dz1 - 0.3, zl - dz0 + 0.3]] });            // left: around the pigeonholes
  wallBreakup(k, x0, zl, x1, zl, 0, -1, 0, H, { ...WB, skip: [[gal.x0 - x0 - 0.3, gal.x1 - x0 + 0.3]] });         // back: around the gallery
  wallBreakup(k, x1, WALL_T, x1, zl, -1, 0, 0, H, { ...WB, panels: false, skip: [[3.2, 9.4]] });                   // right: around the elevators
  for (const sx of [x0 + 3.2, gal.x0 - 2.6, gal.x1 + 2.6, x1 - 3.2]) CV.sconce(k, sx, 2.5, zl - 0.02, 0, -1, 1.3, BRASS);
  // a rug under the seating, lamp tables at the sofas' ends, a desk lamp and stanchions at the front desk
  CV.rug(k, x0 + W / 2 - 3.6, WALL_T + 4.4, x0 + W / 2 + 3.6, WALL_T + 8.8, 0.008, { ...WEAR.rug[0], c: [0.46, 0.17, 0.14] }, tint(M.carpetRed, '#2e2418'), tint(M.paper, '#e0d4b0'));   // v3: a patterned field, a fringe
  // v3: black inlay lines either side of the red marble border band
  coarse(k, 99, () => { for (const o of [0.6, 0.9]) for (const [ax, az, bx2, bz2] of [[x0 + o, WALL_T + o, x1 - o, WALL_T + o + 0.035], [x0 + o, zl - o - 0.035, x1 - o, zl - o], [x0 + o, WALL_T + o, x0 + o + 0.035, zl - o], [x1 - o - 0.035, WALL_T + o, x1 - o, zl - o]] as number[][]) k.box(ax, 0.0075, az, bx2, 0.0085, bz2, tint(M.marble, '#1a1614'), { occlude: false }); });
  k.at(0, () => {
    for (const sx of [x0 + W / 2 - 2.2, x0 + W / 2 + 2.2]) { P.table(k, { x: sx, z: WALL_T + 8.0, yaw: 0 }, 0.5, 0.5, tint(M.woodDark, '#3a2416'), 0.6, tint(M.woodDark, '#3a2416')); DM.tableLamp(k, sx, 0.6, WALL_T + 8.0, BRASS); }
    CV.stanchions(k, [[x0 + 3.0, dz0 + 0.4], [x0 + 3.0, dz0 + 2.0], [x0 + 3.0, dz0 + 3.6]], BRASS, tint(M.fabricRust, '#8a1e1a'));
  });
  CV.bankersLamp(k, x0 + 1.8, dz1 - 0.6, 1.06, 0.8);
  // a brass birdcage luggage cart by the elevators, two cases and a hatbox on it
  k.at(0, () => {
    const lx = x1 - 4.2, lz = zl - 1.0;   // against the back wall, out of the corner camera
    G.bb(k, { x: lx, z: lz, yaw: 0 }, -0.55, 0.16, -0.32, 0.55, 0.24, 0.32, tint(M.carpetRed, '#7a1e1e'), 0.01, { collide: 'cover' });
    for (const [wx, wz] of [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]]) k.cyl(lx + wx, 0, lz + wz, 0.06, 0.16, M.black, 8);
    for (const ex of [-0.52, 0.52]) { k.tube([lx + ex, 0.24, lz - 0.28], [lx + ex, 1.8, lz - 0.28], 0.016, BRASS, 6); k.tube([lx + ex, 0.24, lz + 0.28], [lx + ex, 1.8, lz + 0.28], 0.016, BRASS, 6); k.tube([lx + ex, 1.8, lz - 0.28], [lx + ex, 1.8, lz + 0.28], 0.016, BRASS, 6); }
    k.tube([lx - 0.52, 1.8, lz], [lx + 0.52, 1.8, lz], 0.018, BRASS, 6);
    G.bb(k, { x: lx - 0.2, z: lz, yaw: 0 }, -0.3, 0.24, -0.22, 0.3, 0.42, 0.22, tint(M.fabricBrown, '#5a3a24'), 0.02);
    G.bb(k, { x: lx + 0.25, z: lz, yaw: 0.1 }, -0.22, 0.24, -0.16, 0.22, 0.86, 0.16, tint(M.fabricBrown, '#2a3a5a'), 0.02);
    k.cyl(lx - 0.2, 0.42, lz, 0.16, 0.18, tint(M.paper, '#c8a878'), 12);
  });
  k.artSlot('notice', x1 - 0.03, 1.5, zl - 3.4, 0.5, 0.7, -1, 0);   // the hotel directory by the elevators
  // ------------------------------------------------ ballroom
  k.use(g.bal);
  coarse(k, 99, () => { ceilingCoffers(k, x0, bz0, xb1, bz1, Hb, 2.7, tint(M.plasterCream, '#e8dcc4'), tint(M.chrome, '#c8a860'), GILT); });   // v4: gilt coffer edges (High)
  // a stepped cornice on all four walls
  for (const [ax, az, bx2, bz2] of [[x0, bz0, xb1, bz0 + 0.12], [x0, bz1 - 0.12, xb1, bz1], [x0, bz0, x0 + 0.12, bz1], [xb1 - 0.12, bz0, xb1, bz1]] as number[][]) {
    k.box(ax, Hb - 0.5, az, bx2, Hb - 0.28, bz2, tint(M.plasterCream, '#e8dcc4'), { occlude: false });
    k.box(Math.max(x0, ax - 0.04), Hb - 0.28, Math.max(bz0, az - 0.04), Math.min(xb1, bx2 + 0.04), Hb - 0.02, Math.min(bz1, bz2 + 0.04), tint(M.chrome, '#c8a860'), { occlude: false });
  }
  // raised panel mouldings between the mirrored pilasters, above the banquettes
  for (let z = bz0 + 2.5; z < bz1 - 5; z += 3.5) for (const [px, nx] of [[x0, 1], [xb1, -1]] as [number, number][]) {
    const za = z + 0.65, zb = z + 2.85; if (nx < 0 && zb > svc.z0 - 0.8 && za < svc.z1 + 0.8) continue;
    const xa = Math.min(px, px + nx * 0.025), xb = Math.max(px, px + nx * 0.025);
    for (const [ya, yb] of [[1.5, 1.545], [Hb - 1.3, Hb - 1.255]]) k.box(xa, ya, za, xb, yb, zb, GILT, { occlude: false });
    for (const zz of [za, zb - 0.045]) k.box(xa, 1.5, zz, xb, Hb - 1.255, zz + 0.045, GILT, { occlude: false });
  }
  // a red velvet stage curtain behind the bandstand, lit from below by the footlights
  stageCurtain(k, bsx - bw / 2, bsx + bw / 2, bz1 - 0.04, 0.6, Hb - 0.52, tint(M.fabricRust, '#8e1c1a'), tint(M.fabricCamel, '#c49a48'));
  // a waiter's sideboard with stacked plates and folded napkins near the service doors; corner plants
  k.at(0, () => {
    const sbz = svc.z1 + 1.6, sbx = xb1 - 0.35;
    G.bb(k, { x: sbx, z: sbz, yaw: -Math.PI / 2 }, -0.9, 0, -0.25, 0.9, 0.9, 0.25, tint(M.woodDark, '#3a2416'), 0.02, { collide: 'cover' });
    for (let q = 0; q < 3; q++) for (let n = 0; n < 8; n++) k.cyl(sbx, 0.9 + n * 0.012, sbz - 0.5 + q * 0.5, 0.12, 0.01, tint(M.enamelWhite, '#f8f4ec'), 10);
    for (const [px, pz] of [[x0 + 0.9, bz0 + 1.0], [xb1 - 0.9, bz0 + 1.0]] as [number, number][]) CV.pottedPalm(k, px, pz, tint(M.chrome, '#b08a4a'), 1.7);
  });
  void bd;
  // ------------------------------------------------ service corridor
  k.use(g.sv);
  const { scx0, scx1, scz0, scz1 } = g;
  P.shelves(k, { x: scx1 - 0.2, z: scz0 + 6.5, yaw: Math.PI / 2 }, 2.4, { h: 1.9, d: 0.4, levels: 5, goods: 'folded', fill: 0.9 });
  k.at(0, () => {
    for (let q = 0; q < 4; q++) P.chair(k, { x: scx0 + 0.4, z: scz1 - 4.4 + q * 0.55, yaw: -Math.PI / 2 }, tint(M.woodDark, '#3a2616'), RED);   // spare banquet chairs along the wall
    k.cyl(scx0 + 0.4, 0, scz0 + 5.0, 0.18, 0.32, tint(M.paintRed, '#c8a020'), 10); k.tube([scx0 + 0.4, 0.3, scz0 + 5.0], [scx0 + 0.25, 1.35, scz0 + 5.2], 0.014, tint(M.wood, '#b08a5a'), 5);   // mop and bucket
  });
  D.timeClock(k, { x: scx1 - 0.05, z: scz0 + 1.2, yaw: Math.PI / 2 });
  void r;
}
