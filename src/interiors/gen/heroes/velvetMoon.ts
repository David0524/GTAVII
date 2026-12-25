/**
 * The Velvet Moon, W 42nd St (content: interior.velvet_moon_lobby; child interior.velvet_moon_auditorium). A 1918 legit
 * house turned 42nd St grindhouse by 1974: open 10 a.m. to 4 a.m., double features, 800 worn seats, the balcony closed and
 * full of rats. Used by side.the_lost_husband (a man asleep in row M for three days) and side.projectionist (reel 4 of 12).
 *   street doors -> the lobby: ticket booth inside the doors, concession counter, poster frames, the film-can foreshadow,
 *   two pairs of doors -> the auditorium: the full width of the building behind the lobby, raked rows stepping down to the
 *   proscenium (red curtains, the screen glowing), side aisles with sconces and exit signs, the balcony overhead (closed);
 *   a staff stair from the lobby -> the projection booth over the back of the house: two carbon-arc projectors on their
 *   pedestals, the reel rewind bench, film cans, the ports onto the screen.
 * vs GTA V / VI / RDR2: RDR2's Saint Denis theatre is the bar for a period house; GTA V's cinemas are exterior signs.
 */
import { M, tint, Pat } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as C from '../../kit/civic';
import * as G from '../../kit/propsGap';
import * as D from '../../kit/dress';
import * as FS from './foreshadow';
import { type GenCtx, WALL_T, PARTY, fitRect } from '../common';
import { facadeOpenings } from '../../facade';
import { theatreRow, wallBreakup, rosetteAt } from '../../kit/arch';

const CARPET = tint(M.carpetRed, '#8e2a2c');
const PAPER_RED = tint(M.wallpaper, '#b45a48');   // lighter than true oxblood so the room reads under the baked light
const PLUSH = tint(M.fabricRust, '#b03a3c');   // worn red mohair plush
const GILT = tint(M.chrome, '#b08a4a');

/** A row of shaped theatre seats (kit/arch.ts theatreRow): plush cushions and backs, cast standards, wooden armrests. */
function seatRow(k: Kit, x0: number, x1: number, z: number, y: number, skip: [number, number][], r: () => number, rim = 0, audience = false) {
  theatreRow(k, x0, x1, z, y, skip, PLUSH, tint(M.steel, '#5a524a'), tint(M.woodDark, '#7a4c2c'), r, rim, audience ? 'public_audience' : undefined);
}

/** Rosettes down the centre of the house ceiling, each with a small pendant glow (most dead). */
function ceilingRosettes(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number) {
  for (let z = z0 + 4, q = 0; z < z1 - 2; z += 5, q++) { rosetteAt(k, (x0 + x1) / 2, y, z, tint(M.plasterCream, '#8a6a4a'), 0.7); k.cyl((x0 + x1) / 2, y - 0.5, z, 0.25, 0.4, tint(M.glass, '#d8c8a0'), 12, { r1: 0.18 }); k.light((x0 + x1) / 2, y - 0.7, z, [1, 0.8, 0.55], q % 2 ? 2.2 : 1.3, 'bulb'); }   // house lights at half (v3: brighter so seat backs read)
}

export function genVelvetMoon(c: GenCtx) {
  const { k, unit: u, r } = c;
  const x0 = PARTY, x1 = u.w - PARTY, H = 5.5, zl = WALL_T + 7.2;
  // ------------------------------------------------ the lobby
  const lob = k.cell('velvet_moon_lobby', [x0, 0, WALL_T, x1, H, zl], 0);
  const fo = facadeOpenings(u, c.b.year, c.b.fh);
  k.wall(0, WALL_T, u.w, WALL_T, 0, H, PAPER_RED, 1, fo.map((q) => ({ s0: q.s0, s1: q.s1, y0: q.y0, y1: Math.min(q.y1, H - 0.05) })));
  const d = fo.find((q) => q.kind === 'door')!, t = fo.find((q) => q.kind === 'transom');
  if (t) k.box(t.s0, t.y0, 0.06, t.s1, Math.min(t.y1, H - 0.05), 0.075, M.glass, { glass: true, occlude: false });
  k.portalRect(lob, -1, d.s0, 0, d.s1, 0, 0, d.y1);
  // a pair of glazed brass leaves (229 W 42nd; exteriors draw the frame round them)
  { const hw = (d.s1 - d.s0) / 2, BR = tint(M.chrome, '#a28f69', { wear: 0.5 });
    k.door(`${u.id}:street`, d.s0, 0, 0.12, hw - 0.004, d.y1, 0, -1, { street: true, glazed: true, push: true, cellA: lob, cellB: -1, mat: BR });
    k.door(`${u.id}:street_b`, d.s1, 0, 0.12, hw - 0.004, d.y1, Math.PI, 1, { glazed: true, push: true, cellA: lob, cellB: -1, mat: BR }); }
  const dw = 1.4, dA = [x0 + 0.9, x0 + 0.9 + dw], dB = [x1 - 0.9 - dw, x1 - 0.9];
  const stairDoor = { z0: WALL_T + 0.5, z1: WALL_T + 1.4 };
  k.room(x0, WALL_T, x1, zl, 0, H, { floor: CARPET, wall: PAPER_RED, ceiling: tint(M.tin, '#d0c0a0') },
    { z1: [{ s0: x1 - dA[1], s1: x1 - dA[0], y0: 0, y1: 2.3 }, { s0: x1 - dB[1], s1: x1 - dB[0], y0: 0, y1: 2.3 }], x1: [{ s0: stairDoor.z0 - WALL_T, s1: stairDoor.z1 - WALL_T, y0: 0, y1: 2.05 }] },
    { collide: true, skip: ['z0'], dado: tint(M.paneling, '#7a4a2c') });
  // ticket booth, concession, poster frames, the film-can foreshadow
  // the ticket booth (NPC slots, 9 Dec: it was a solid block with the cashier inside it, the glass on the facade side): a
  // hollow gilt booth facing the lobby, the counter and the glass on the lobby side, the cashier standing inside
  k.box(x0 + 0.3, 0, WALL_T + 1.45, x0 + 1.8, 1.0, WALL_T + 1.8, GILT, { collide: true });                                     // counter
  k.box(x0 + 0.3, 1.0, WALL_T + 1.77, x0 + 1.8, 2.2, WALL_T + 1.8, M.glass, { glass: true, occlude: false });                 // the window
  for (const sx of [x0 + 0.3, x0 + 1.75]) k.box(sx, 0, WALL_T + 0.6, sx + 0.05, 2.2, WALL_T + 1.45, GILT, { collide: true });  // sides
  k.box(x0 + 0.3, 0, WALL_T + 0.6, x0 + 1.8, 2.2, WALL_T + 0.65, GILT, { collide: true });                                     // back
  k.box(x0 + 0.25, 2.2, WALL_T + 0.55, x0 + 1.85, 2.45, WALL_T + 1.85, GILT, { collide: true });
  k.slot('staff_cashier', x0 + 1.05, 0, WALL_T + 1.05, 0, { prio: 1, tag: 'counting' }); k.marker('register', x0 + 1.0, 1.0, WALL_T + 1.6, 'ticket booth');
  // the counter stands 0.9 m off the back bar with a staff aisle behind it (validator: it was jammed against the shelving,
  // and the popcorn machine stood in the air past its end); the frame's local x runs toward -z, so it spans z 1.9..4.9
  const ccx = x1 - 1.6, cz0 = WALL_T + 1.9, cz1 = WALL_T + 4.9;
  P.displayCase(k, { x: ccx, z: cz1, yaw: Math.PI / 2 }, cz1 - cz0, { goods: 'candy', d: 0.7 });
  P.fluorescent(k, ccx + 0.35, WALL_T + 3.4, H, 1.22, 1.8, Math.PI / 2);   // v3: the concession's own light
  k.slot('staff_concession', x1 - 0.55, 0, WALL_T + 3.4, -Math.PI / 2, { prio: 2 }); k.marker('shop', ccx - 0.5, 0, WALL_T + 3.4, 'concession', { yaw: Math.PI / 2, shop: 'shop.velvet_moon_concession' });
  const SHEETS = ['int.velvet_moon_onesheet_hot_asphalt', 'int.velvet_moon_onesheet_brass_fist', 'int.velvet_moon_onesheet_blood_moon', 'int.velvet_moon_onesheet_switchyard'];
  for (let z = WALL_T + 2.4, q = 0; z < zl - 1.2; z += 1.4, q++) { k.box(x0 + 0.01, 1.0, z, x0 + 0.05, 2.4, z + 0.9, tint(M.bulb, '#fff0d4', { e: 0.9 }), { occlude: false }); k.light(x0 + 0.5, 1.9, z + 0.45, [1.0, 0.9, 0.72], 0.55, 'bulb'); k.artSlot('poster', x0 + 0.06, 1.7, z + 0.45, 0.8, 1.2, 1, 0, undefined, undefined, SHEETS[q % SHEETS.length]); }   // one-sheets 2:3
  FS.fsFilmCan(k, (x0 + x1) / 2 + 0.9, 0, WALL_T + 2.6);
  // art pass (3 Dec): panelled walls with pilasters and a cornice, a rosette and chandelier, a velvet-rope queue to the
  // doors, the popcorn machine on the concession, a cigarette machine, sand-urn ashtrays, a cardboard standee, a runner
  const LB = { pilaster: tint(M.paneling, '#8a5434'), panel: GILT, cornice: tint(M.plasterCream, '#b88a5a'), y0: 1.0, every: 2.2 };
  wallBreakup(k, x0, zl, x0, WALL_T, 1, 0, 0, H, { ...LB, skip: [[0.3, 1.9]] });
  wallBreakup(k, x1, WALL_T, x1, zl, -1, 0, 0, H, { ...LB, skip: [[stairDoor.z0 - WALL_T - 0.1, stairDoor.z1 - WALL_T + 0.1]] });
  rosetteAt(k, (x0 + x1) / 2, H, (WALL_T + zl) / 2, tint(M.plasterCream, '#c8a878'), 0.45);
  P.chandelier(k, (x0 + x1) / 2, (WALL_T + zl) / 2, H, 5.0);
  for (const x of [x0 + 1.4, x1 - 1.4]) P.globeLight(k, x, (WALL_T + zl) / 2, H, 4.4);
  for (let z = WALL_T + 1.6; z < zl - 0.6; z += 2.2) { C.sconce(k, x0 + 0.06, 2.75, z, 1, 0, 1.1, GILT); if (Math.abs(z - (stairDoor.z0 + stairDoor.z1) / 2) > 1.0) C.sconce(k, x1 - 0.06, 2.75, z, -1, 0, 1.1, GILT); }   // v3: wall practicals
  for (const sx of [x0 + 0.9, (x0 + x1) / 2 - 1.1, (x0 + x1) / 2 + 1.1, x1 - 0.9]) if (![dA, dB].some((dd) => sx > dd[0] - 0.35 && sx < dd[1] + 0.35)) C.sconce(k, sx, 2.6, zl - 0.06, 0, -1, 1.25, GILT);   // flanking the house doors
  k.box(x0 + 2.4, 0.004, WALL_T + 0.4, x1 - 2.4, 0.01, zl - 0.2, tint(M.carpetRed, '#8a1a1e'), { occlude: false });   // runner
  for (let q = 0; q < 4; q++) { const sx = (x0 + x1) / 2 - 1.6 + q * 1.05; k.cyl(sx, 0, zl - 1.6, 0.13, 0.03, GILT, 10); k.cyl(sx, 0.03, zl - 1.6, 0.02, 0.92, GILT, 6); k.cyl(sx, 0.95, zl - 1.6, 0.04, 0.04, GILT, 8); if (q < 3) k.tube([sx, 0.88, zl - 1.6], [sx + 1.05, 0.88, zl - 1.6], 0.025, tint(M.fabricRust, '#7a1418'), 6); }
  k.at(0, () => {
    const pcx = ccx + 0.35, pcz = cz1 - 0.55;   // on the counter's far end
    k.box(pcx - 0.3, 1.0, pcz - 0.3, pcx + 0.3, 1.08, pcz + 0.3, tint(M.paintRed, '#b02018'), { occlude: false });
    k.box(pcx - 0.28, 1.08, pcz - 0.28, pcx + 0.28, 1.6, pcz + 0.28, M.glass, { glass: true, occlude: false });
    k.box(pcx - 0.27, 1.08, pcz - 0.27, pcx + 0.27, 1.3, pcz + 0.27, tint(M.paper, '#f0d890'), { occlude: false });      // popcorn
    k.box(pcx - 0.3, 1.6, pcz - 0.3, pcx + 0.3, 1.72, pcz + 0.3, tint(M.paintRed, '#b02018'), { occlude: false });
    k.light(pcx, 1.5, pcz, [1.0, 0.85, 0.5], 0.5, 'bulb');
    P.cigaretteMachine(k, { x: x0 + 0.35, z: zl - 1.2, yaw: -Math.PI / 2 });
    for (const ux of [x0 + 2.2, x1 - 2.2]) { k.cyl(ux, 0, WALL_T + 0.8, 0.16, 0.62, tint(M.chrome, '#8a8478'), 12, { collide: true }); k.cyl(ux, 0.62, WALL_T + 0.8, 0.14, 0.01, tint(M.paper, '#c8b890'), 10); }
    { const sx = x0 + 2.7, sz = WALL_T + 2.2;   // cardboard standee facing the doors, propped on a strut (v4.1: was edge-on, read as a plank)
      k.box(sx - 0.36, 0, sz, sx + 0.36, 1.8, sz + 0.02, tint(M.paper, '#d8c8a0'), { occlude: false });
      k.obox(sx, 0.6, sz + 0.25, 0.015, 0.6, 0.25, 0, tint(M.paper, '#b8a880'));
      k.box(sx - 0.38, 0, sz - 0.04, sx + 0.38, 0.06, sz + 0.06, tint(M.paper, '#a89870'), { occlude: false }); }
  });
  k.artSlot('poster', x0 + 2.7, 0.95, WALL_T + 2.195, 0.65, 1.5, 0, -1, undefined, undefined, 'int.velvet_moon_onesheet_brass_fist');
  // density pass: a bench between the house doors under a coming-attractions letter board, butt cans in the corners, framed
  // stills over the concession, a clock by the entrance, radiators under the one-sheets, a payphone by the front
  k.at(0, () => {
    P.bench(k, { x: (x0 + x1) / 2, z: zl - 0.3, yaw: 0 }, 1.6, tint(M.woodDark, '#6a4428'));
    D.letterBoard(k, { x: (x0 + x1) / 2, z: zl - 0.02, yaw: 0 }, 1.4, 0.7, 2.5);
    for (const tx of [x0 + 0.4, x1 - 0.4]) P.trashCan(k, tx, zl - 0.4);
    // v4: the concession back bar: a lit menu board (white letters on black), a neon-red REFRESHMENTS fascia, a strip
    // light under the counter lip, poster frames either side of the board
    { const mz0 = WALL_T + 2.1, mz1 = WALL_T + 4.7;
      k.box(x1 - 0.05, 2.0, mz0, x1 - 0.02, 2.65, mz1, tint(M.black, '#141210'), { occlude: false });
      k.box(x1 - 0.055, 2.04, mz0 + 0.05, x1 - 0.05, 2.61, mz1 - 0.05, { ...M.sign, c: [0.92, 0.9, 0.84], p: 2 }, { occlude: false });
      k.box(x1 - 0.06, 2.7, mz0 - 0.1, x1 - 0.03, 2.86, mz1 + 0.1, tint(M.bulb, '#ff3a2a', { e: 1.6 }), { occlude: false });
      k.light(x1 - 0.6, 2.6, (mz0 + mz1) / 2, [1.0, 0.85, 0.7], 1.6, 'bulb'); k.light(x1 - 0.5, 2.8, (mz0 + mz1) / 2, [1.0, 0.3, 0.2], 0.7, 'neon');
      k.box(ccx - 0.03, 0.5, cz0 + 0.05, ccx, 0.54, cz1 - 0.05, tint(M.bulb, '#fff0d0', { e: 1.2 }), { occlude: false });   // under the counter's lip, on its face
      [mz0 - 0.7, mz1 + 0.15].forEach((pz, q) => { k.box(x1 - 0.04, 1.6, pz, x1 - 0.02, 2.5, pz + 0.55, tint(M.bulb, '#fff0d4', { e: 0.9 }), { occlude: false }); k.artSlot('poster', x1 - 0.045, 2.05, pz + 0.275, 0.49, 0.8, -1, 0, undefined, undefined, q ? 'int.velvet_moon_onesheet_blood_moon' : 'int.velvet_moon_onesheet_switchyard'); });
      k.artSlot('menu', x1 - 0.058, 2.325, (mz0 + mz1) / 2, mz1 - mz0 - 0.12, 0.55, -1, 0); }
    P.wallClock(k, x0 + 0.02, 2.6, WALL_T + 1.2, 1, 0);
    for (const rz of [WALL_T + 2.85, WALL_T + 5.65]) if (rz < zl - 2) P.radiator(k, { x: x0 + 0.12, z: rz, yaw: -Math.PI / 2 }, 0.8);
    P.payphone(k, { x: x0 + 0.15, z: WALL_T + 1.55, yaw: -Math.PI / 2 });   // (it hung across the booth stair's door)
    P.shelves(k, { x: x1 - 0.2, z: WALL_T + 4.6, yaw: Math.PI / 2 }, 2.8, { h: 1.7, d: 0.3, levels: 5, goods: 'boxes', fill: 0.95 });   // candy stock behind the counter
    for (let q = 0; q < 12; q++) k.box(ccx + 0.6 - (q % 3) * 0.13, 1.0, cz0 + 0.3 + Math.floor(q / 3) * 0.14, ccx + 0.7 - (q % 3) * 0.13, 1.18, WALL_T + 2.3 + Math.floor(q / 3) * 0.14, tint(M.paper, q % 2 ? '#e8d8b0' : '#c83a2a'), { occlude: false });   // popcorn boxes on the case
  });

  k.marker('spawn', (x0 + x1) / 2, 0, WALL_T + 1.4, 'Velvet Moon lobby');
  // ------------------------------------------------ the auditorium: the full width of the building behind the lobby
  const ar = fitRect(c.ring, [x0, zl, x1, zl + 12], [x0 - 12, zl, x1 + 14, zl + 26], [], 0.25);
  const ax0 = ar[0], ax1 = ar[2], az0 = zl + 0.15, az1 = Math.max(ar[3], zl + 14), AH = 9.0, yS = -1.6;   // floor steps down to the stage at yS
  const aud = k.cell('interior.velvet_moon_auditorium', [ax0, yS - 0.2, az0, ax1, AH, az1], 0);
  k.wall(x0, az0, x1, az0, 0, AH, tint(PAPER_RED, '#7a3428'), 1, [{ s0: dA[0] - x0, s1: dA[1] - x0, y0: 0, y1: 2.3 }, { s0: dB[0] - x0, s1: dB[1] - x0, y0: 0, y1: 2.3 }]);
  for (const dd of [dA, dB]) k.portalRect(lob, aud, dd[0], zl, dd[1], zl, 0, 2.3);
  const tessA = k.tess; if (k.low) k.tess = 2.2;   // Low: the big auditorium planes and the rake take a coarser baked-light grid (restored after the rows)
  k.room(ax0, az0, ax1, az1, yS, AH, { floor: CARPET, wall: tint(PAPER_RED, '#7a3428'), ceiling: tint(M.ceilingPlaster, '#8a7258') }, {}, { collide: true, skip: ['z0'] });
  if (ax0 < x0) k.wall(ax0, az0, x0, az0, yS, AH, tint(PAPER_RED, '#4a1a18'), 1, [], { collide: true });
  if (ax1 > x1) { k.wall(x1, az0, ax1, az0, yS, AH, tint(PAPER_RED, '#4a1a18'), 1, [], { collide: false }); const sx = x1 + 1.62; if (ax1 > sx) k.collider({ c: [(sx + ax1) / 2, (yS + AH) / 2, az0 - 0.1], h: [(ax1 - sx) / 2, (AH - yS) / 2, 0.1], yaw: 0 }); }   // solid past the booth stair, which climbs through this line
  // raked rows: a cross aisle at lobby level, then rows stepping down toward the stage; two aisles split three banks
  const stageZ = az1 - 4.0, rows: number[] = [];
  const aisle = [[ax0 + (ax1 - ax0) * 0.3 - 0.6, ax0 + (ax1 - ax0) * 0.3 + 0.6], [ax0 + (ax1 - ax0) * 0.7 - 0.6, ax0 + (ax1 - ax0) * 0.7 + 0.6]] as [number, number][];
  k.box(ax0, -0.3, az0, ax1, 0, az0 + 2.0, CARPET, { collide: true });
  for (let z = az0 + 2.0, q = 0; z < stageZ - 1.2; z += 0.92, q++) rows.push(z);
  rows.forEach((z, q) => {
    const y = -Math.min(-yS - 0.1, (q + 1) * (-yS / rows.length));
    k.box(ax0, yS - 0.2, z, ax1, y, z + 0.92, CARPET, { collide: true });
    const rowEnd = z < az0 + 3.2 ? Math.min(ax1 - 0.9, x1 - 0.25) : ax1 - 0.9;   // the front rows stop short of the booth stair's enclosure
    seatRow(k, ax0 + 0.9, rowEnd, z + 0.45, y, aisle, () => r.next(), 0, true);   // v4.1: no emissive rim (it striped); the screen spill lifts the front rows instead
    if (q >= rows.length - 3) k.light((ax0 + ax1) / 2, y + 1.4, z + 0.5, [0.62, 0.68, 0.82], 1.1, 'neon', 2);
    // v3: aisle lights at the seat ends (amber step lights low on the end standards) and a darker worn aisle runner
    for (const [a0, a1] of aisle) {
      if (a1 > rowEnd) continue;   // no seats beyond the row's end on this row: no step lights
      // on the aisle face of the end standards (theatreRow: seats every 0.54 m from x0 + 0.27, a standard at each seat's edge);
      // they hung 4 cm out in the aisle before (validator)
      const sx0 = ax0 + 0.9 + 0.27, sEnd = sx0 + Math.floor((a0 - sx0) / 0.54) * 0.54 + 0.27, sStart = sx0 + Math.ceil((a1 - sx0) / 0.54) * 0.54 - 0.27;
      for (const ex of [sEnd + 0.02, sStart - 0.06]) { k.box(ex, y + 0.12, z + 0.5, ex + 0.04, y + 0.2, z + 0.7, tint(M.bulb, '#ffb060', { e: 1.4 }), { occlude: false }); if (k.low) k.box(ex, y, z + 0.55, ex + 0.04, y + 0.12, z + 0.65, tint(M.black, '#1a1614'), { occlude: false }); }   // Low: no end standards, so a short post to the tread
      if (q % 2 === 0) k.light((a0 + a1) / 2, y + 0.25, z + 0.4, [1.0, 0.7, 0.4], 0.35, 'bulb');
      k.box(a0 + 0.15, y + 0.003, z, a1 - 0.15, y + 0.008, z + 0.92, tint(M.carpetRed, '#4a1012'), { occlude: false });
    }
    // v5 (oversight: "gum and soda stains"): sticky soda spills under the seats (small Pat.Puddle decals), gum, spilled popcorn
    for (let q = 0; q < (k.low ? 1 : 3); q++) { const px = r.range(ax0 + 1.2, ax1 - 1.2), pz = z + r.range(0.2, 0.75), R = r.range(0.1, 0.24); k.quad([px - R, y + 0.004, pz - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Puddle, p: R, wear: 0 }, { glass: true, tess: 99, uv0: [-R, -R] }); }
    for (let q = 0; q < (k.low ? 3 : 8); q++) k.cyl(r.range(ax0 + 1, ax1 - 1), y + 0.001, z + r.range(0.1, 0.85), 0.012, 0.002, tint(M.black, '#2a2622'), 5);
    for (let q = 0; q < (k.low ? 2 : 6); q++) { const px = r.range(ax0 + 1, ax1 - 1), pz = z + r.range(0.2, 0.8); k.box(px, y + 0.001, pz, px + 0.02, y + 0.016, pz + 0.02, tint(M.paper, '#f0e0a0'), { occlude: false }); }
  });
  k.tess = tessA;
  // the stage: apron, proscenium arch with gilt, red curtains drawn back, the screen
  k.box(ax0 + 1.0, yS, stageZ - 0.2, ax1 - 1.0, yS + 0.9, az1, tint(M.woodDark, '#6a3e24'), { collide: true });
  for (const [cx, w] of [[ax0 + 0.2, 1.6], [ax1 - 1.8, 1.6]] as [number, number][]) k.box(cx, yS, stageZ - 0.6, cx + w, AH - 0.5, stageZ, tint(M.plasterCream, '#8a6a4a'), { collide: true });
  k.box(ax0 + 0.2, AH - 2.2, stageZ - 0.6, ax1 - 0.2, AH - 0.5, stageZ, tint(M.plasterCream, '#8a6a4a'), { occlude: false });
  k.box(ax0 + 1.8, AH - 2.3, stageZ - 0.62, ax1 - 1.8, AH - 2.2, stageZ - 0.6, GILT, { occlude: false });
  for (const [c0, c1] of [[ax0 + 1.8, ax0 + 3.2], [ax1 - 3.2, ax1 - 1.8]]) for (let x = c0; x < c1; x += 0.2) k.box(x, yS + 0.9, stageZ + 0.1 + (Math.round(x * 5) % 2) * 0.08, x + 0.2, AH - 2.3, stageZ + 0.18 + (Math.round(x * 5) % 2) * 0.08, tint(M.fabricRust, '#8a1a1a'), { occlude: false });
  // the ghost light (UI s10: the beam-off shot is lit by it): a bare caged bulb on a pole stand, centre stage, always on
  { const gx = (ax0 + ax1) / 2 + 0.6, gz = stageZ + 1.1, gy = yS + 0.9;
    k.cyl(gx, gy, gz, 0.22, 0.04, tint(M.steel, '#2a2a28'), 10); k.cyl(gx, gy + 0.04, gz, 0.02, 1.5, tint(M.steel, '#3a3a36'), 6);
    k.cyl(gx, gy + 1.54, gz, 0.03, 0.06, M.black, 6); k.cyl(gx, gy + 1.6, gz, 0.06, 0.14, tint(M.bulb, '#fff0d0', { e: 2.2 }), 8);
    for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2; k.tube([gx + Math.cos(a) * 0.08, gy + 1.56, gz + Math.sin(a) * 0.08], [gx + Math.cos(a) * 0.08, gy + 1.78, gz + Math.sin(a) * 0.08], 0.004, M.steel, 3); }
    k.light(gx, gy + 1.67, gz, [1.0, 0.88, 0.7], 0.9, 'bulb');
    k.marker('prop', gx, gy, gz, 'ghost light (center stage, always on)'); }
  const sw = ax1 - ax0 - 7.4, sx0 = ax0 + 3.7;
  // v3 (oversight: "that one change carries the room"): the screen runs a projected film (material Pat.Film: our own
  // grainy night footage, three shots, 18 fps flicker) inside a black masking border; its light is cool and flickers
  // with the shutter onto the front rows, the side walls and the ceiling; a beam crosses the haze from the booth port
  const sh2 = sw * 0.42, scy = yS + 1.6 + sh2 / 2;
  k.box(sx0 - 0.25, yS + 1.35, az1 - 0.24, sx0 + sw + 0.25, yS + 1.85 + sh2, az1 - 0.2, M.black, { occlude: false });
  for (let bx = sx0; bx <= sx0 + sw + 0.01; bx += sw / 4) for (const byy of [yS + 1.4, yS + 1.7 + sh2]) k.box(bx - 0.03, byy, az1 - 0.21, bx + 0.03, byy + 0.08, az1, tint(M.steel, '#2a2a28'), { occlude: false });   // the frame's wall brackets (validator: the screen hung on nothing)
  k.quad([sx0 + sw, yS + 1.6, az1 - 0.26], [-sw, 0, 0], [0, sh2, 0], [0, 0, -1], { c: [1, 1, 1], pat: Pat.Film, p: sw, e: 1.5 }, { tess: 99 });
  k.light((ax0 + ax1) / 2, scy, az1 - 2.5, [0.72, 0.78, 0.92], 9.0, 'neon', 2);
  k.light((ax0 + ax1) / 2, scy - 0.6, az1 - 8, [0.62, 0.68, 0.82], 4.6, 'neon', 2);
  k.light((ax0 + ax1) / 2, scy, az1 - 14, [0.6, 0.66, 0.8], 2.6, 'neon', 2);   // the far rows still catch the screen    // the screen's spill on the front rows
  for (const lx of [ax0 + 1.2, ax1 - 1.2]) k.light(lx, scy, az1 - 6, [0.62, 0.68, 0.82], 1.8, 'neon', 2);   // on the side walls
  k.light((ax0 + ax1) / 2, AH - 1.2, az1 - 7, [0.55, 0.6, 0.75], 1.4, 'neon', 2);      // up onto the ceiling
  k.haze = Math.max(k.haze, 0.018);
  // the screen's spill is switched with the projector (UI s10, 'the beam off'): baked into the auditorium's window channel
  for (const l of k.lights) if (l.cell === aud && l.kind === 'neon' && l.flicker === 2) l.screen = true;
  (k.cells[aud] as { screenLit?: boolean }).screenLit = true;
  // art pass: pilasters, panel mouldings and a cornice down both side walls of the house (the sconces sit on the pilasters)
  const AB = { pilaster: tint(M.plasterCream, '#6a4a34'), panel: tint(GILT, '#7a6038'), cornice: tint(M.plasterCream, '#7a5a40'), y0: 1.2, every: 4.0 };
  wallBreakup(k, ax0, stageZ - 3.0, ax0, az0 + 0.3, 1, 0, yS, AH, AB);
  wallBreakup(k, ax1, az0 + 0.3, ax1, stageZ - 3.0, -1, 0, yS, AH, AB);
  ceilingRosettes(k, ax0, az0, ax1, stageZ, AH);
  // side aisles: sconces with amber shades, exit signs, a fire door each side
  for (let z = az0 + 3; z < stageZ - 1; z += 4) for (const [x, nx] of [[ax0, 1], [ax1, -1]] as [number, number][]) { k.box(Math.min(x, x + nx * 0.12), 2.6, z - 0.15, Math.max(x, x + nx * 0.12), 2.9, z + 0.15, tint(M.bulb, '#ff9050', { e: 1.2 }), { occlude: false }); k.light(x + nx * 0.5, 2.7, z, [1, 0.62, 0.38], 1.3, 'bulb', r.chance(0.3) ? 1 : 0); }
  for (const [x, nx] of [[ax0, 1], [ax1, -1]] as [number, number][]) k.light(x + nx * 0.4, yS + 2.4, stageZ - 2.25, [1.0, 0.25, 0.18], 0.45, 'neon');   // v5: the exit signs' red glow on the wall and the aisle
  for (const [x, nx] of [[ax0, 1], [ax1, -1]] as [number, number][]) { k.box(Math.min(x, x + nx * 0.03), yS + 2.3, stageZ - 2.6, Math.max(x, x + nx * 0.03), yS + 2.5, stageZ - 1.9, M.exitSign, { occlude: false }); k.box(Math.min(x, x + nx * 0.04), yS, stageZ - 2.8, Math.max(x, x + nx * 0.04), yS + 2.2, stageZ - 1.7, tint(M.steel, '#7a5446'), { collide: true }); }
  // the balcony overhead (closed: chained stair, rats): a slab over the back rows with a parapet and stepped seats on it
  const bz0 = az0 + 0.3, bz1 = az0 + Math.min(8, (stageZ - az0) * 0.45), by = 4.2;
  k.box(ax0, by - 0.4, bz0, ax1, by, bz1, tint(M.plasterCream, '#6a5a48'), { collide: true });
  for (let x = ax0 + 2; x < ax1 - 1; x += 3) { k.cyl(x, by - 0.46, (bz0 + bz1) / 2, 0.14, 0.06, tint(M.bulb, '#ffd8a0', { e: 1.0 }), 10); k.light(x, by - 0.6, (bz0 + bz1) / 2, [1, 0.82, 0.6], 1.4, 'bulb'); }   // under-balcony downlights
  k.light((ax0 + ax1) / 2, AH - 1.0, bz1 + 1.5, [0.8, 0.85, 1.0], 2.2, 'bulb'); k.lights[k.lights.length - 1].screen = true;   // projector beam spill off the booth port
  k.box(ax0, by, bz1 - 0.2, ax1, by + 0.9, bz1, tint(M.plasterCream, '#8a6a4a'), { collide: true });
  k.box(ax0, by + 0.88, bz1 - 0.24, ax1, by + 0.95, bz1 + 0.04, GILT, { occlude: false });
  // the back 3 m of the balcony sit under the projection booth
  for (let z = bz1 - 1.1, q = 0; z > az0 + 3.6; z -= 0.9, q++) { const y = by + q * 0.3; k.box(ax0, by, z - 0.45, ax1, y, z + 0.45, CARPET, { collide: true }); seatRow(k, ax0 + 0.9, ax1 - 0.9, z, y, aisle, () => r.next()); }
  for (let q = 0; q < 4; q++) k.marker('prop', ax0 + r.range(1, ax1 - ax0 - 1), by + 0.3, r.range(bz0 + 1, bz1 - 1), 'rats (balcony closed)');
  // moviegoers, the lost husband's row, hide spots
  for (let q = 0; q < 10; q++) { void rows[Math.floor(r.range(2, rows.length))]; void r.range(ax0 + 1.5, ax1 - 1.5); }   // (the old random moviegoers' rolls, kept so later rolls match; every seat is a public_audience slot now)
  { // two ushers with torches on the cross aisle at the head of each aisle, walking between the two posts
    const xa = (aisle[0][0] + aisle[0][1]) / 2, xb = (aisle[1][0] + aisle[1][1]) / 2;
    const ua = `${u.id}:staff_usher:0`, ub = `${u.id}:staff_usher:1`;
    k.slot('staff_usher', xa, 0, az0 + 1.2, 0, { tag: 'torch', walk: [ub] }); k.slot('staff_usher', xb, 0, az0 + 1.2, 0, { tag: 'torch', walk: [ua] }); }
  // standing room behind the last row, flat and clear of the ushers' beat: Lou Ferraro (alone in each piece's first scene)
  // and Albertine Cho; empty unless a scene fills them
  { const xm = (aisle[0][1] + aisle[1][0]) / 2; for (const [q, [n, dx, dz, yaw]] of ([['house_lou', -0.55, 1.05, 0.5], ['house_albertine', 0.45, 1.25, -0.6]] as [string, number, number, number][]).entries()) { void q; k.slot(n, xm + dx, 0, az0 + dz, yaw); } }
  const rowM = rows[Math.min(rows.length - 1, 12)] + 0.45;
  k.marker('bed', ax0 + (ax1 - ax0) * 0.15, 0, rowM, 'row M, aisle seat (the lost husband)');
  k.marker('hide', ax0 + 0.5, yS, stageZ - 1.0, 'beside the stage, in the dark');
  k.marker('hide', ax1 - 0.6, 0, az0 + 1.0, 'back of the house, under the balcony');
  // ------------------------------------------------ staff stair from the lobby to the projection booth over the back of the house
  const by0 = 6.0, stx0 = x1 + 0.1, stx1 = x1 + 1.5, nR = Math.round(by0 / 0.19), sRun = nR * 0.26;
  const st = k.cell('velvet_moon_booth_stair', [stx0, 0, WALL_T, stx1, by0 + 2.6, az0 + 3.0], 0);
  k.portalRect(lob, st, x1, stairDoor.z0, x1, stairDoor.z1, 0, 2.05);
  k.door(`${u.id}:booth_stair`, x1 + 0.05, 0, stairDoor.z0, 0.9, 2.05, -Math.PI / 2, 1, { cellA: lob, cellB: st, mat: tint(M.paintBrown, '#4a3a2a') });
  k.artSlot('notice', x1 - 0.03, 2.3, (stairDoor.z0 + stairDoor.z1) / 2, 0.3, 0.12, -1, 0);   // PROJECTION · STAFF ONLY
  k.room(stx0, WALL_T, stx1, az0 + 3.0, 0, by0 + 2.6, { floor: tint(M.planksWorn, '#4a3424'), wall: tint(M.plasterCream, '#8a7a5a'), ceiling: M.ceilingPlaster }, { x0: [{ s0: az0 + 3.0 - stairDoor.z1, s1: az0 + 3.0 - stairDoor.z0, y0: 0, y1: 2.05 }, { s0: 0.25, s1: 1.45, y0: by0, y1: by0 + 2.1 }] }, { collide: true });
  k.stair(stx1 - 0.05, WALL_T + 1.6, 0, 1, stx1 - stx0 - 0.1, 0, by0, tint(M.planksWorn, '#4a3424'), { run: 0.26, rail: 'right', railMat: M.steel });
  P.bareBulb(k, (stx0 + stx1) / 2, WALL_T + 4, by0 + 2.6, 0.8);
  // (the foot of the stair stays clear: the reel crates, trash can and papers that stood here shut the door to the booth)
  D.fireBuckets(k, { x: stx1 - 0.1, z: WALL_T + 0.9, yaw: Math.PI / 2 }, 2);
  // the booth: a long room over the lobby end of the auditorium at by0, ports onto the screen
  const bx0 = x0 + 1.0, bx1 = stx0, bzz0 = az0, bzz1 = az0 + 3.0;   // the booth ends at the stair's wall; the stair arrives at its top end
  const booth = k.cell('velvet_moon_projection_booth', [bx0, by0, bzz0, bx1, by0 + 2.6, bzz1], 0);
  k.portalRect(st, booth, stx0, az0 + 1.55, stx0, az0 + 2.75, by0, by0 + 2.1);
  void sRun;
  k.room(bx0, bzz0, bx1, bzz1, by0, by0 + 2.6, { floor: tint(M.concrete, '#5a5650'), wall: tint(M.plasterGreen, '#6a7a6a'), ceiling: M.ceilingPlaster },
    { z1: [{ s0: bx1 - (bx0 + 1.9), s1: bx1 - (bx0 + 1.5), y0: by0 + 1.3, y1: by0 + 1.6 }, { s0: bx1 - (bx0 + 3.9), s1: bx1 - (bx0 + 3.5), y0: by0 + 1.3, y1: by0 + 1.6 }] }, { collide: true, skip: ['x1'] });
  k.box(bx1 - 0.02, by0, bzz0, bx1, by0 + 2.6, az0 + 1.55, tint(M.plasterGreen, '#6a7a6a'), { collide: true });   // the booth's end wall beside the stair opening
  for (const px of [bx0 + 1.7, bx0 + 3.7]) {
    k.portalRect(booth, aud, px - 0.2, bzz1, px + 0.2, bzz1, by0 + 1.3, by0 + 1.6);
    k.at(by0, () => {
      k.box(px - 0.3, 0, bzz1 - 1.3, px + 0.3, 0.9, bzz1 - 0.7, tint(M.steel, '#3a4a3a'), { collide: 'cover' });                         // pedestal
      k.box(px - 0.25, 0.9, bzz1 - 1.5, px + 0.25, 1.45, bzz1 - 0.5, tint(M.steel, '#2a3a2a'), { occlude: false });                    // lamphouse and head
      k.cyl(px, 1.15, bzz1 - 0.42, 0.06, 0.1, M.chrome, 8);                                                                          // lens
      for (const dz of [-1.3, -0.6]) k.cyl(px + 0.28, 1.25, bzz1 + dz, 0.32, 0.04, tint(M.steel, '#5a5a52'), 16);                      // reels (edge-on would need a rotated disc; flat stand-ins)
    });
    k.light(px, by0 + 1.4, bzz1 - 1.0, [1.0, 0.95, 0.85], 0.8, 'bulb');
  }
  // cutscene marks (UI/cinematics: the Projectionist's Reels and Mrs. Cho's midnight screening): two seats on the left aisle
  // of the centre block in the 6th row from the back, the booth port, the screen centre, three camera marks
  { const pv = k.cur; k.use(aud);
    const rq = Math.min(rows.length - 1, 5), rz = rows[rq] + 0.45, ry = -Math.min(-yS - 0.1, (rq + 1) * (-yS / rows.length));
    const sx = aisle[0][1] + 0.27;
    // UI blocking (3 Dec): the aisle seat stays empty, Mrs. Cho one in, the lead beside her
    k.marker('prop', sx, ry, rz, 'screening aisle seat (kept empty)');
    k.slot('screening_cho', sx + 0.54, ry, rz, 0); k.slot('screening_lead', sx + 1.08, ry, rz, 0);
    k.marker('prop', bx0 + 1.7, by0 + 1.45, bzz1, 'booth port (projector A, the running one)');
    k.marker('prop', sx0 + sw / 2, scy, az1 - 0.26, 'screen center');
    const back = { x: (ax0 + ax1) / 2, y: 1.6, z: az0 + 1.0 };
    k.camMark('screen_from_back_rows', back.x, back.y, back.z, 0, -Math.atan2(back.y - scy, (az1 - 0.3) - back.z) * 180 / Math.PI);
    const pd = [sx0 + sw / 2 - (bx0 + 1.7), scy - (by0 + 1.45), (az1 - 0.3) - (bzz1 + 0.15)];
    k.camMark('booth_down_the_beam', bx0 + 1.7, by0 + 1.45, bzz1 + 0.15, Math.atan2(pd[0], pd[2]), Math.atan2(pd[1], Math.hypot(pd[0], pd[2])) * 180 / Math.PI);
    k.camMark('faces_lit_by_screen', sx + 0.81, ry + 1.15, rz + 1.45, Math.PI, -6);
    k.use(pv); }
  // the beam from the running projector's port to the screen, through the house haze (auditorium-owned, glass mesh)
  { const pv = k.cur; k.use(aud); k.beam([bx0 + 1.7, by0 + 1.45, bzz1 + 0.05], [sx0 + sw / 2, scy, az1 - 0.3], 0.07, sw * 0.5, sh2 * 0.5, { c: [1, 1, 1], pat: Pat.Beam }); k.use(pv); }
  k.at(by0, () => {
    G.bb(k, { x: bx1 - 2.4, z: bzz0 + 0.45, yaw: 0 }, -0.9, 0, -0.3, 0.9, 0.85, 0.3, tint(M.woodDark, '#4a3424'), 0.02, { collide: 'cover' });   // rewind bench
    for (let q = 0; q < 6; q++) k.cyl(bx1 - 3.1 + (q % 3) * 0.42, 0.85 + Math.floor(q / 3) * 0.05, bzz0 + 0.45, 0.19, 0.04, tint(M.steel, '#8a8478'), 14);   // film cans
    for (let q = 0; q < 8; q++) k.cyl(bx0 + 0.4 + (q % 2) * 0.42, Math.floor(q / 2) * 0.045, bzz0 + 0.5, 0.19, 0.04, tint(M.steel, '#7a7468'), 14);   // two stacks of cans by the wall (validator: they hovered)
    // density pass: reel shelving, a file cabinet of cue sheets, the operator's chair, coat hook, radio, fire buckets, butt can
    P.shelves(k, { x: bx0 + 2.6, z: bzz0 + 0.2, yaw: Math.PI }, 1.8, { h: 1.9, d: 0.35, levels: 4, goods: 'boxes', mat: tint(M.steel, '#6a7066') });
    P.fileCabinet(k, { x: bx1 - 0.6, z: bzz0 + 0.35, yaw: Math.PI });
    P.chair(k, { x: bx1 - 2.4, z: bzz0 + 1.15, yaw: 0 }, tint(M.wood, '#7a5434'));
    P.coatRack(k, bx0 + 0.4, bzz1 - 0.4);
    P.trashCan(k, bx1 - 1.2, bzz1 - 0.4);
    P.tableRadio(k, bx1 - 1.75, 0.85, bzz0 + 0.4, Math.PI);
    D.paperStacks(k, bx1 - 2.05, 0.85, bzz0 + 0.45, 2);
    D.fireBuckets(k, { x: bx0 + 0.1, z: bzz0 + 1.6, yaw: -Math.PI / 2 }, 3);
  });
  // seen from the house: the booth and the stair are boxes in the back corner; give them outward faces (auditorium-owned)
  { const pv = k.cur; k.use(aud);
    const SHELL = tint(PAPER_RED, '#3a1614');
    k.box(stx0 - 0.06, 0, az0, stx1 + 0.06, by0 + 2.75, az0 + 3.06, SHELL);   // stair enclosure (drawn only: the stair's own walls stop people; a solid block here filled the stair)
    k.box(bx0, by0 - 0.25, bzz0, bx1, by0, bzz1, SHELL, { collide: true });                                        // booth floor slab underside
    k.box(bx0, by0 + 2.6, bzz0, bx1, by0 + 2.75, bzz1, SHELL, { occlude: false });                                 // booth roof
    k.wall(bx0, bzz1 + 0.04, bx1, bzz1 + 0.04, by0 - 0.25, by0 + 2.75, SHELL, 1, [1.5, 3.5].map((o) => ({ s0: o, s1: o + 0.4, y0: by0 + 1.3, y1: by0 + 1.6 })), { collide: true });
    k.wall(bx0 - 0.02, bzz1, bx0 - 0.02, bzz0, by0 - 0.25, by0 + 2.75, SHELL, -1, [], { collide: true });
    k.use(pv); }
  k.marker('stash', bx0 + 0.6, by0 + 0.4, bzz0 + 0.5, 'film cans (reel 4 of 12 is missing)');
  k.marker('service', bx0 + 1.7, by0, bzz1 - 1.8, 'projector 1');
  k.slot('staff_projectionist', bx0 + 2.7, by0, bzz1 - 1.6, 0, { tag: 'threading' });
  P.bareBulb(k, (bx0 + bx1) / 2, bzz0 + 1.5, by0 + 2.6, 0.9);
  k.use(lob);
}
