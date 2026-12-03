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
import { M, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T, PARTY } from '../common';
import { facadeOpenings } from '../../facade';
import * as FS from './foreshadow';

const MARBLE = tint(M.marble, '#d8d0c0');
const MARBLE_DK = tint(M.marble, '#6a5a4a');
const PLASTER = tint(M.plasterCream, '#e0d4b8');
const GILT = tint(M.chrome, '#c8a860');
const CLOTH = tint(M.enamelWhite, '#f0ece2');
const RED = tint(M.vinylBrown, '#8a1e1a');

function palm(k: Kit, x: number, z: number) {
  k.cyl(x, 0, z, 0.24, 0.55, tint(M.enamelGreen, '#2a4a3a'), 12, { collide: true, r1: 0.28 });
  for (let q = 0; q < 8; q++) { const a = q * 0.8; k.tube([x, 0.55, z], [x + Math.cos(a) * 0.6, 1.25 + (q % 3) * 0.18, z + Math.sin(a) * 0.6], 0.013, tint(M.enamelGreen, '#3a6a2a'), 4); }
}
function marbleColumn(k: Kit, x: number, z: number, y1: number) {
  k.box(x - 0.35, 0, z - 0.35, x + 0.35, y1, z + 0.35, MARBLE, { collide: true });
  k.box(x - 0.4, 0, z - 0.4, x + 0.4, 0.3, z + 0.4, MARBLE_DK, { occlude: false });
  k.box(x - 0.42, y1 - 0.35, z - 0.42, x + 0.42, y1, z + 0.42, PLASTER, { occlude: false });
}
/** Round banquet table for six: white cloth to the floor, place settings, a centrepiece. */
function roundTable(k: Kit, x: number, z: number, r: () => number) {
  k.cyl(x, 0, z, 0.78, 0.74, CLOTH, 16, { collide: 'cover' });
  k.cyl(x, 0.74, z, 0.8, 0.01, CLOTH, 16);
  k.cyl(x, 0.75, z, 0.08, 0.2, tint(M.glass, '#c8d0c8'), 8); k.cyl(x, 0.95, z, 0.14, 0.12, tint(M.fabricRust, '#b02a2a'), 8, { r1: 0.06 });  // vase and carnations
  for (let q = 0; q < 6; q++) {
    const a = q * Math.PI / 3 + 0.2, cx = x + Math.cos(a) * 1.15, cz = z + Math.sin(a) * 1.15;
    P.chair(k, { x: cx, z: cz, yaw: Math.atan2(Math.cos(a), Math.sin(a)) }, tint(M.woodDark, '#3a2616'), RED);
    const px = x + Math.cos(a) * 0.58, pz = z + Math.sin(a) * 0.58;
    k.cyl(px, 0.751, pz, 0.12, 0.008, tint(M.enamelWhite, '#f8f4ec'), 10);
    if (r() < 0.7) k.cyl(px + Math.cos(a + 1.2) * 0.14, 0.751, pz + Math.sin(a + 1.2) * 0.14, 0.03, 0.14, tint(M.glass, '#d8e0d8'), 6, { r1: 0.04 });
  }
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
  k.room(x0, WALL_T, x1, zl, 0, H, { floor: MARBLE, wall: PLASTER, ceiling: tint(M.ceilingPlaster, '#e8dcc0') },
    { z1: [{ s0: x1 - gal.x1, s1: x1 - gal.x0, y0: 0, y1: 3.4 }] }, { collide: true, skip: ['z0'], dado: tint(M.paneling, '#5a3a24') });
  k.box(x0 + 0.6, 0.001, WALL_T + 0.6, x1 - 0.6, 0.006, zl - 0.6, tint(M.marble, '#8a2a2a'), { occlude: false });          // red marble border band
  k.box(x0 + 0.9, 0.002, WALL_T + 0.9, x1 - 0.9, 0.007, zl - 0.9, MARBLE, { occlude: false });
  for (const z of [WALL_T + 4.2, WALL_T + 8.8]) for (const x of [x0 + W * 0.25, x0 + W * 0.75]) marbleColumn(k, x, z, H);
  // front desk on the left with the key rack and pigeonholes behind it, a bell and the register book
  const dz0 = WALL_T + 3.0, dz1 = zl - 2.0;
  k.at(0, () => G.bb(k, { x: x0 + 1.8, z: (dz0 + dz1) / 2, yaw: Math.PI / 2 }, -(dz1 - dz0) / 2, 0, -0.35, (dz1 - dz0) / 2, 1.1, 0.35, tint(M.woodDark, '#3a2414'), 0.02, { collide: 'cover' }));
  k.box(x0 + 1.4, 1.1, dz0, x0 + 2.2, 1.14, dz1, MARBLE_DK, { occlude: false });
  k.box(x0 + 0.03, 1.0, dz0 + 0.5, x0 + 0.08, 2.6, dz1 - 0.5, tint(M.woodDark, '#3a2414'), { occlude: false });
  for (let row = 0; row < 8; row++) for (let col = 0; col < 14; col++) { const zz = dz0 + 0.6 + col * ((dz1 - dz0 - 1.2) / 14); k.box(x0 + 0.08, 1.08 + row * 0.18, zz, x0 + 0.1, 1.22 + row * 0.18, zz + (dz1 - dz0 - 1.2) / 14 - 0.03, tint(M.black, '#1a140e'), { occlude: false }); if (r.chance(0.5)) k.box(x0 + 0.1, 1.12 + row * 0.18, zz + 0.04, x0 + 0.105, 1.18 + row * 0.18, zz + 0.08, GILT, { occlude: false }); }
  k.cyl(x0 + 2.0, 1.14, dz0 + 0.5, 0.05, 0.05, GILT, 8);
  k.box(x0 + 1.6, 1.14, dz0 + 1.2, x0 + 2.0, 1.17, dz0 + 1.7, tint(M.paper, '#7a2a24'), { occlude: false });
  k.artSlot('sign', x0 + 0.06, 2.95, (dz0 + dz1) / 2, 2.4, 0.35, 1, 0, undefined, undefined, 'int.pennsylvanian_desk_sign');   // FRONT DESK · CASHIER
  k.slot('desk_clerk', x0 + 1.0, 0, (dz0 + dz1) / 2, Math.PI / 2); k.slot('desk_clerk', x0 + 1.0, 0, dz0 + 1.2, Math.PI / 2);
  k.marker('service', x0 + 2.8, 0, (dz0 + dz1) / 2, 'front desk (Hotel Pennsylvania)');
  // the elevator bank on the right wall, a cigar and newspaper counter by the doors
  for (let q = 0; q < 3; q++) { const ez = WALL_T + 4.0 + q * 2.2; if (ez > zl - 1.2) break; k.at(0, () => P.elevatorDoors(k, { x: x1 - 0.02, z: ez, yaw: -Math.PI / 2 }, 1.1, 2.4, GILT)); k.box(x1 - 0.04, 2.55, ez - 0.45, x1 - 0.02, 2.75, ez + 0.45, GILT, { occlude: false }); }
  k.at(0, () => G.bb(k, { x: x1 - 1.4, z: WALL_T + 1.6, yaw: 0 }, -0.9, 0, -0.35, 0.9, 1.05, 0.35, tint(M.woodDark, '#4a2e1a'), 0.02, { collide: 'cover' }));
  k.box(x1 - 2.3, 1.05, WALL_T + 1.25, x1 - 0.5, 1.4, WALL_T + 1.95, M.glass, { glass: true, occlude: false });
  k.artSlot('packaging', x1 - 1.4, 1.2, WALL_T + 1.24, 0.9, 0.2, 0, -1, undefined, 'brand.ny_tomes');
  k.slot('counterman', x1 - 1.4, 0, WALL_T + 2.3, Math.PI); k.marker('shop', x1 - 1.4, 0, WALL_T + 0.8, 'cigar and newspaper counter');
  // seating groups between the columns, palms and sand urns, a clock over the gallery
  k.at(0, () => {
    for (const [sx, sz, yaw] of [[x0 + W / 2 - 2.2, WALL_T + 6.5, Math.PI / 2], [x0 + W / 2 + 2.2, WALL_T + 6.5, -Math.PI / 2]] as number[][]) {
      P.sofa(k, { x: sx, z: sz, yaw }, 2.0, tint(M.fabricRust, '#7a2a24'));
      P.armchair(k, { x: sx + (yaw > 0 ? 1.4 : -1.4), z: sz - 1.6, yaw: yaw > 0 ? Math.PI * 0.75 : -Math.PI * 0.75 }, tint(M.fabricOlive, '#4a5238'));
    }
    P.table(k, { x: x0 + W / 2, z: WALL_T + 6.5, yaw: 0 }, 1.0, 0.6, tint(M.woodDark, '#3a2416'), 0.45, tint(M.woodDark, '#3a2416'));
    for (const [px, pz] of [[x0 + 0.6, WALL_T + 0.7], [x1 - 3.0, WALL_T + 0.7], [gal.x0 - 0.7, zl - 0.6], [gal.x1 + 0.7, zl - 0.6]] as [number, number][]) palm(k, px, pz);
    for (const ux of [x0 + W * 0.25 + 0.7, x0 + W * 0.75 - 0.7]) { k.cyl(ux, 0, WALL_T + 4.2, 0.18, 0.62, tint(M.chrome, '#8a8478'), 12, { collide: true }); k.cyl(ux, 0.62, WALL_T + 4.2, 0.16, 0.01, tint(M.paper, '#c8b890'), 10); }
  });
  P.wallClock(k, (gal.x0 + gal.x1) / 2, 3.95, zl - 0.03, 0, -1);
  FS.fsEasel(k, 'buyers_banquet', gal.x1 + 1.6, zl - 1.4, 0.4);   // foreshadow: WELCOME FURRIERS · BUYERS' DINNER · GRAND BALLROOM
  for (const x of [x0 + W * 0.25, x0 + W * 0.5, x0 + W * 0.75]) P.chandelier(k, x, (WALL_T + zl) / 2, H, x === x0 + W * 0.5 ? 2.6 : 2.0);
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
  k.room(x0, bz0, xb1, bz1, 0, Hb, { floor: tint(M.carpetRed, '#6a1a1a'), wall: tint(M.plasterCream, '#e4d6b4'), ceiling: tint(M.ceilingPlaster, '#ece0c4') },
    { z0: [{ s0: gal.x0 - x0, s1: gal.x1 - x0, y0: 0, y1: 3.4 }], x1: [{ s0: svc.z0 - bz0, s1: svc.z1 - bz0, y0: 0, y1: 2.3 }] }, { collide: true, dado: tint(M.paneling, '#4a2a1a') });
  // mirrored pilasters with gilt capitals, red banquettes along both side walls
  for (let z = bz0 + 2.5; z < bz1 - 1.5; z += 3.5) for (const [px, nx] of [[x0, 1], [xb1, -1]] as [number, number][]) {
    if (nx < 0 && z > svc.z0 - 0.8 && z < svc.z1 + 0.8) continue;
    k.box(Math.min(px, px + nx * 0.18), 0, z - 0.4, Math.max(px, px + nx * 0.18), Hb - 0.4, z + 0.4, PLASTER, { collide: true });
    k.box(Math.min(px + nx * 0.18, px + nx * 0.19), 0.9, z - 0.3, Math.max(px + nx * 0.18, px + nx * 0.19), Hb - 1.0, z + 0.3, M.mirror, { occlude: false });
    k.box(Math.min(px, px + nx * 0.22), Hb - 0.6, z - 0.46, Math.max(px, px + nx * 0.22), Hb - 0.4, z + 0.46, GILT, { occlude: false });
    k.light(px + nx * 0.3, 2.4, z, [1.0, 0.82, 0.55], 0.6, 'bulb');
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
    k.cyl(dx, 0, dz, 0.3, 0.4, tint(M.paintRed, '#c82a2a'), 14); for (const [ox, oz] of [[-0.55, -0.1], [0.5, -0.15], [0.1, -0.55]]) { k.cyl(dx + ox, 0.45, dz + oz, 0.18, 0.2, tint(M.paintRed, '#c82a2a'), 12); }
    k.cyl(dx + 0.7, 0, dz + 0.3, 0.012, 1.1, M.chrome, 5); k.cyl(dx + 0.7, 1.1, dz + 0.3, 0.22, 0.005, GILT, 12);
    G.bb(k, { x: bsx - bw / 2 + 1.2, z: bz1 - 0.45, yaw: 0 }, -0.75, 0, -0.3, 0.75, 1.3, 0.3, tint(M.black, '#141210'), 0.02, { collide: 'cover' });
  });
  k.artSlot('sign', bsx, 3.6, bz1 - 0.03, 3.6, 0.6, 0, -1, undefined, undefined, 'int.pennsylvanian_cafe_rouge');    // The Carmine Room (red neon script) over the bandstand
  for (const lx of [bsx - bw / 3, bsx, bsx + bw / 3]) k.light(lx, Hb - 0.6, bz1 - bd / 2, [1.0, 0.86, 0.62], 1.6, 'shade', 0, 2);
  k.slot('bandleader', bsx, 0.6, bz1 - bd + 0.6, 0);
  // parquet dance floor in the middle, ten round tables around it, chandeliers
  const dfx0 = bsx - 2.6, dfx1 = bsx + 2.6, dfz0 = bz1 - bd - 5.2, dfz1 = bz1 - bd - 0.4;
  k.box(dfx0, 0.001, dfz0, dfx1, 0.008, dfz1, tint(M.planks, '#8a5a32'), { occlude: false });
  const tables: [number, number][] = [];
  for (const tx of [x0 + 3.0, x0 + (xb1 - x0) * 0.27, xb1 - (xb1 - x0) * 0.27, xb1 - 3.0]) for (let tz = bz0 + 2.6; tz < bz1 - bd - 1.2; tz += 3.0) {
    if (tx > dfx0 - 1.6 && tx < dfx1 + 1.6 && tz > dfz0 - 1.6) continue;
    if (tx > xb1 - 4 && tz > svc.z0 - 4.5) continue;
    tables.push([tx, tz]);
  }
  k.at(0, () => { for (const [tx, tz] of tables.slice(0, 12)) roundTable(k, tx, tz, () => r.next()); });
  tables.slice(0, 12).forEach(([tx, tz], q) => { if (q % 3 === 0) k.slot('banquet_guest', tx + 1.15, 0.45, tz, -Math.PI / 2); k.marker('wait', tx - 1.15, 0.45, tz, `table ${q + 1}`); });
  for (const cz of [bz0 + (bz1 - bz0) * 0.25, bz0 + (bz1 - bz0) * 0.55, bz0 + (bz1 - bz0) * 0.85]) P.chandelier(k, bsx, cz, Hb, cz > bz0 + (bz1 - bz0) * 0.8 ? 1.6 : 3.4);   // the far one has dead arms
  // the champagne station by the service doors: a draped table, ice buckets, a coupe tower (side.buyers_banquet o4)
  const csx = xb1 - 2.0, csz = svc.z0 - 1.6;
  k.at(0, () => {
    k.box(csx - 1.0, 0, csz - 0.4, csx + 1.0, 0.8, csz + 0.4, CLOTH, { collide: 'cover' });
    for (const dx of [-0.65, 0.65]) { k.cyl(csx + dx, 0.8, csz, 0.13, 0.24, tint(M.chrome, '#c8c4b8'), 10); for (let q = 0; q < 2; q++) k.cyl(csx + dx - 0.04 + q * 0.08, 0.9, csz, 0.035, 0.32, tint(M.glass, '#2a4a2a'), 6); }
    for (let lv = 0; lv < 4; lv++) { const n = 4 - lv; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) k.cyl(csx - (n - 1) * 0.05 + i * 0.1, 0.8 + lv * 0.11, csz - (n - 1) * 0.05 + j * 0.1, 0.045, 0.11, tint(M.glass, '#e0e8e0'), 6, { r1: 0.02 }); }
  });
  k.marker('service', csx, 0.8, csz, 'champagne station');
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
    for (const cz of [scz0 + 1.0, scz0 + 3.0]) { G.bb(k, { x: scx0 + 1.1, z: cz, yaw: 0 }, -0.4, 0.15, -0.6, 0.4, 0.95, 0.6, tint(M.steel, '#9a9a92'), 0.02, { collide: 'cover' }); for (let q = 0; q < 3; q++) k.cyl(scx0 + 0.95 + q * 0.14, 0.95, cz - 0.3 + q * 0.2, 0.11, 0.008, tint(M.enamelWhite, '#ece8de'), 10); }
    G.bb(k, { x: scx1 - 0.45, z: scz1 - 1.6, yaw: 0 }, -0.35, 0, -0.5, 0.35, 0.9, 0.5, tint(M.fabricCamel, '#d8d0bc'), 0.06, { collide: 'cover' });   // linen hamper
  });
  for (let z = scz0 + 1.5; z < scz1; z += 3.5) P.fluorescent(k, (scx0 + scx1) / 2, z, 3.0, 1.22, 1.2, Math.PI / 2, r.chance(0.3) ? 1 : 0);
  k.artSlot('notice', scx1 - 0.02, 1.6, scz0 + 2.0, 0.3, 0.4, -1, 0);   // STAFF ONLY · NO GUESTS BEYOND THIS POINT
  k.marker('hide', scx1 - 0.5, 0, scz1 - 0.6, 'behind the linen hamper (the quiet takedown spot)');
  k.marker('prop', (scx0 + scx1) / 2, 0, scz1 - 0.2, 'staff corridor toward the W 33rd St staff entrance');
  k.at(0, () => k.zone('interior.pennsylvania_service', (scx0 + scx1) / 2, (scz0 + scz1) / 2, (scz1 - scz0) / 2, true));
  k.use(lob);
}
