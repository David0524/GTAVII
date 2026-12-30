/**
 * 34th St-Herald Square station (content/interiors.json interior.herald_sq_station, real station, 1974 line names
 * BMT Broadway / IND Sixth Avenue) with the old 33rd Street passage (interior.passage_33rd, child). Below grade:
 * reachable in game once engine request 12 (ground cut-outs) lands; buildable and testable in the gallery now.
 *   street door -> stairs down to the mezzanine (-4.2 m): white tile walls with a mosaic band and name tablets (art
 *   slots), painted I-beam columns, the token booth (glass, bars, the clerk), a turnstile row (vault marks, noisy: police
 *   notice fare evasion), a newsstand, the half-shuttered gate to the 33rd St passage;
 *   stairs down to the platform (-8.6 m): island platform with the yellow edge strip, benches, columns, the track bed
 *   below (rails, the third rail with its wooden cover board: a visible hazard), litter and rats;
 *   the 33rd St passage: a long tiled corridor, dead bulbs, shuttered shop windows, a flooded dip, rats, a locked gate
 *   (Teddy's keys open it in side content).
 * Grade DERELICT/WORN: 1974 subway: grime, graffiti on cars (not modelled here), puddles, dim tubes.
 * vs GTA V / VI / RDR2: GTA V's subway is a closed set seen from trains; RDR2 has no metro. A walkable 1974 station with
 * a fare-evasion vault and a hazard third rail is new ground; the bar is GTA VI's dense interiors for clutter and light.
 */
import { M, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as S from '../../kit/sets';
import * as G from '../../kit/propsGap';
import * as FS from './foreshadow';
import { dressStationHall, paperLitter, wallGrime, graffiti, waterStreaks } from './pennDress';
import { W as WEAR } from '../../kit/wear';
import { type GenCtx, WALL_T, PARTY, aroundWell } from '../common';

const TILE = tint(M.subway, '#d8d2c0');
const BAND = tint(M.subway, '#8a6a3a');          // the mosaic band (ochre on the Broadway line)
const GRIME_FLOOR = tint(M.concrete, '#6a665e');
const BEAM = tint(M.paintDarkGreen, '#3e4a3a');

/** Ageing on a poster (oversight: "aged and torn"): a torn-off corner showing the wall, a strip peeling, a grime wash at the foot. */
function agedPoster(k: Kit, x: number, y: number, z: number, w: number, h: number, nx: number, nz: number) {
  const r = k.wr, off = 0.004, T = tint(M.subway, '#c8c0a8'), D = tint(M.concrete, '#4a4438');
  const at = (u: number, v: number, du: number, dv: number, m: typeof T, o2: number) => { const cx = x + (nz !== 0 ? u : 0) + nx * o2, cz = z + (nx !== 0 ? u : 0) + nz * o2; const hx = nz !== 0 ? du : 0.002, hz = nx !== 0 ? du : 0.002; k.box(cx - hx, v - dv, cz - hz, cx + hx, v + dv, cz + hz, m, { occlude: false }); };
  const cu = (r.chance(0.5) ? 1 : -1) * (w / 2 - 0.09), cv = y + (r.chance(0.5) ? 1 : -1) * (h / 2 - 0.08);
  at(cu, cv, 0.09, 0.08, T, off);                                              // the torn corner
  at(r.range(-w / 3, w / 3), y - h / 2 + 0.06, r.range(0.08, 0.2), 0.06, D, off + 0.001);   // grime at the foot
  if (r.chance(0.5)) {   // a peeled flap (oversight v3.1: the old 4 cm grey band read as a stray bar): tile shows through at the top
    // edge, and the torn sheet curls out from the wall with its pale back facing up, shading under it
    const u = r.range(-w / 3, w / 3), fw = r.range(0.1, 0.18), fh = r.range(0.12, 0.22), top = y + h / 2;
    at(u, top - fh / 2, fw / 2, fh / 2, T, off);
    const ux = nz !== 0 ? 1 : 0, uz = nx !== 0 ? 1 : 0, bx = x + ux * (u - fw / 2) + nx * (off + 0.002), bz = z + uz * (u - fw / 2) + nz * (off + 0.002), by = top - fh;
    k.quad([bx, by, bz], [ux * fw, 0, uz * fw], [nx * 0.07, fh * 0.75, nz * 0.07], [nx * 0.7, -0.7, nz * 0.7], tint(M.paper, '#e8dfc4'));   // the curled sheet, back side out
    at(u, by - 0.012, fw / 2, 0.012, D, off + 0.001);   // its shadow on the poster
  }
}

function column(k: Kit, x: number, z: number, y0: number, y1: number) {
  // painted I-beam: web plus two flanges, a riveted base plate
  k.box(x - 0.04, y0, z - 0.15, x + 0.04, y1, z + 0.15, BEAM, { collide: true });
  for (const s of [-1, 1]) k.box(x - 0.15, y0, z + s * 0.15 - 0.012, x + 0.15, y1, z + s * 0.15 + 0.012, BEAM, { occlude: false });
  k.box(x - 0.2, y0, z - 0.22, x + 0.2, y0 + 0.03, z + 0.22, tint(M.steel, '#4a4a44'), { occlude: false });
}
function tileRoom(k: Kit, x0: number, z0: number, x1: number, z1: number, y0: number, H: number, ops: Parameters<Kit['room']>[7] = {}, skip: ('z0' | 'x1' | 'z1' | 'x0')[] = [], well?: [number, number, number, number]) {
  if (well) aroundWell([x0 - 0.06, z0 - 0.06, x1 + 0.06, z1 + 0.06], well, (a, b, p, q) => k.floor(a, b, p, q, y0, GRIME_FLOOR));
  k.room(x0, z0, x1, z1, y0, y0 + H, { floor: well ? null : GRIME_FLOOR, wall: TILE, ceiling: tint(M.ceilingPlaster, '#9a968a') }, ops, { collide: true, skip });
  // mosaic band at 2.0 m on every drawn wall
  for (const [ax, az, bx, bz, nx, nz, side] of [[x0, z0, x1, z0, 0, 1, 'z0'], [x1, z0, x1, z1, -1, 0, 'x1'], [x1, z1, x0, z1, 0, -1, 'z1'], [x0, z1, x0, z0, 1, 0, 'x0']] as [number, number, number, number, number, number, string][]) {
    if (skip.includes(side as never)) continue;
    k.quad([ax + nx * 0.005, y0 + 1.95, az + nz * 0.005], [bx - ax, 0, bz - az], [0, 0.22, 0], [nx, 0, nz], BAND);
  }
  aroundWell([x0, z0, x1, z1], well ?? [x0, z0, x0, z0], (a, b, p, q) => k.box(a, y0 - 0.3, b, p, y0, q, M.concrete, { collide: true, faces: 0b001000 }));
}

/** the four tiled sides of a stair opening between a ceiling and the floor above it, facing in */
export function stairShaft(k: Kit, w: [number, number, number, number], y0: number, y1: number, mat = TILE) {
  k.wall(w[0], w[1], w[2], w[1], y0, y1, mat, 1, [], { collide: false }); k.wall(w[2], w[1], w[2], w[3], y0, y1, mat, 1, [], { collide: false });
  k.wall(w[2], w[3], w[0], w[3], y0, y1, mat, 1, [], { collide: false }); k.wall(w[0], w[3], w[0], w[1], y0, y1, mat, 1, [], { collide: false });
}

export function genHeraldSquare(c: GenCtx) {
  const { k, unit: u, r } = c;
  const x0 = PARTY, W = Math.max(8, u.w - 2 * PARTY);
  // ------------------------------------------------ street door and stair down (inside the building line)
  const xe = Math.max(x0, Math.min(u.w - PARTY - 3.2, u.door.t - 1.6));   // the entrance stands behind the doorway cut in the street wall (it stood 3 m to one side of it)
  const ent = k.cell('subway_entrance', [xe, -4.4, WALL_T, xe + 3.2, 3.2, WALL_T + 1.6 + 2 * (2.1 / 0.19) * 0.27 + 1.4], 0);   // v3.1: the box now reaches the mezzanine (the lower flight fell outside every cell and drew nothing)
  k.room(xe, WALL_T, xe + 3.2, WALL_T + 1.6, 0, 3.0, { floor: GRIME_FLOOR, wall: TILE, ceiling: M.ceilingPlaster }, { z0: [{ s0: 0.9, s1: 2.3, y0: 0, y1: 2.3 }], z1: [{ s0: 0.4, s1: 2.8, y0: 0, y1: 2.6 }] }, { collide: true });
  k.portalRect(ent, -1, xe + 0.9, WALL_T, xe + 2.3, WALL_T, 0, 2.3);
  k.door(`${u.id}:street`, xe + 0.9, 0, WALL_T + 0.05, 1.4, 2.3, 0, -1, { street: true, glazed: true, cellA: ent, cellB: -1, mat: tint(M.steel, '#6a6a62') });
  const sz0 = WALL_T + 1.6, sz1 = sz0 + 4.2 / 0.19 * 0.27 * 0.5;                       // two flights with a landing
  // stair x is the flight's right edge for travel +z (across runs to -x): the shaft is xe + 0.4 .. xe + 2.8
  k.stair(xe + 2.8, sz0, 0, 1, 2.4, 0, -2.1, GRIME_FLOOR, { run: 0.27, rail: 'both', railMat: M.steel });
  const land = sz0 + (2.1 / 0.19) * 0.27;
  k.box(xe + 0.4, -2.4, land, xe + 2.8, -2.1, land + 1.4, GRIME_FLOOR, { collide: true });
  k.stair(xe + 2.8, land + 1.4, 0, 1, 2.4, -2.1, -4.2, GRIME_FLOOR, { run: 0.27, rail: 'both', railMat: M.steel });
  const mz0 = land + 1.4 + (2.1 / 0.19) * 0.27;
  for (const sx of [xe + 0.38, xe + 2.82]) k.wall(sx, sz0, sx, mz0, -4.4, 3.0, TILE, sx < xe + 1 ? -1 : 1, [], { collide: true });
  k.wall(xe + 2.8, mz0 - 0.01, xe + 0.4, mz0 - 0.01, -1.6, 0.25, TILE, 1, [], { collide: false });   // over the passage at the foot of the stair (sky showed through)
  // full height over the upper flight, then a tiled soffit down to the lower ceiling past the landing (the ceiling stood at floor level from the door: eyes passed through it)
  k.ceiling(xe + 0.34, sz0 - 0.04, xe + 2.86, land + 1.44, 3.0, tint(M.ceilingPlaster, '#9a968a'));
  k.wall(xe + 2.8, land + 1.4, xe + 0.4, land + 1.4, 0.2, 3.0, TILE, 1, [], { collide: false });
  k.ceiling(xe + 0.34, land + 1.36, xe + 2.86, mz0 + 0.02, 0.2, tint(M.ceilingPlaster, '#9a968a'));
  P.globeLight(k, xe + 1.6, sz0 + 1.2, 3.0, 0.5); P.globeLight(k, xe + 1.6, land + 2.0, 0.2, 0.9);   // v3.1 (oversight: "stair opening blown out"): dim globes, the shaft lit by cool daylight from the street door
  k.light(xe + 1.6, 1.6, WALL_T + 0.9, [0.82, 0.9, 1.0], 1.3, 'shade'); k.light(xe + 1.6, -0.6, land + 0.4, [0.8, 0.88, 1.0], 0.7, 'shade');
  k.slot('street_stair_landing', xe + 1.6, -2.1, land + 0.95, 0);   // scenes only: Brannock over the token booth (M23), feet to waist from the mezzanine
  void sz1;
  // ------------------------------------------------ mezzanine (-4.2)
  const ym = -4.2, Hm = 2.9, mx0 = x0 - 3, mx1 = x0 + W + 3, mzE = mz0 + 14;
  const mez = k.cell('subway_mezzanine', [mx0, ym, mz0, mx1, ym + Hm, mzE], -1);
  k.portalRect(ent, mez, xe + 0.4, mz0, xe + 2.8, mz0, ym, ym + 2.6);
  tileRoom(k, mx0, mz0, mx1, mzE, ym, Hm, { z0: [{ s0: xe + 0.4 - mx0, s1: xe + 2.8 - mx0, y0: ym, y1: ym + 2.6 }], x0: [{ s0: (mzE - mz0) - 5.0, s1: (mzE - mz0) - 2.0, y0: ym, y1: ym + 2.5 }] }, [], [x0 + 2.0, mzE - 4.6, x0 + 4.2, mzE + 1]);   // the well of the platform stair (px0 + 1.0 .. px1 - 1.0 below)
  for (const wx of [x0 + 1.97, x0 + 4.2]) k.box(wx, ym, mzE - 4.6, wx + 0.03, ym + 1.0, mzE, M.steel, { collide: true });   // x0-wall openings run from z1: the passage mouth (it was cut 7 m off, a hole into nothing that read as blown-out white)
  for (let x = mx0 + 3; x < mx1 - 1; x += 4.5) for (const z of [mz0 + 4.5, mz0 + 9.5]) column(k, x, z, ym, ym + Hm);
  // token booth: a glass-and-steel box with a bars window, the clerk's slot, a token tray
  const tbx = x0 + W * 0.55, tbz = mz0 + 6.8;
  k.box(tbx - 1.1, ym, tbz - 0.9, tbx + 1.1, ym + 1.0, tbz + 0.9, tint(M.steel, '#5a5a52'), { collide: 'cover' });
  k.box(tbx - 1.1, ym + 1.0, tbz - 0.9, tbx + 1.1, ym + 2.3, tbz - 0.88, M.glass, { glass: true, occlude: false });
  k.box(tbx - 1.12, ym + 2.3, tbz - 0.92, tbx + 1.12, ym + 2.55, tbz + 0.92, tint(M.steel, '#4a4a44'), { collide: true });
  for (let x = tbx - 1.0; x <= tbx + 1.0; x += 0.12) k.tube([x, ym + 1.0, tbz - 0.86], [x, ym + 2.3, tbz - 0.86], 0.006, M.steel, 4);
  k.collider({ c: [tbx, ym + 1.6, tbz], h: [1.1, 0.7, 0.9], yaw: 0 });
  k.slot('token_clerk', tbx, ym, tbz, Math.PI, { booth: true, prio: 1 });
  k.marker('shop', tbx, ym, tbz - 1.5, 'token booth (tokens 35¢ in 1974)', { yaw: 0, shop: 'shop.token_booth_herald' });   // facing the booth (+z)
  k.light(tbx, ym + 2.1, tbz, [1.0, 0.86, 0.6], 1.6, 'bulb');   // v3: a warm lit booth
  k.box(tbx - 0.9, ym + 2.27, tbz - 0.6, tbx + 0.9, ym + 2.3, tbz + 0.6, tint(M.bulb, '#fff0d0', { e: 1.1 }), { occlude: false });   // its ceiling light, seen through the glass
  k.box(tbx - 0.5, ym + 1.0, tbz - 0.3, tbx + 0.5, ym + 1.03, tbz + 0.2, tint(M.paper, '#e8dcc0'), { occlude: false });   // the counter's tray and ledger
  // turnstile row between the free and paid areas (vault marks: fare evasion is noisy, police notice)
  const tz = mz0 + 9.5;
  for (let q = 0; q < 6; q++) {
    const qx = x0 + 0.6 + q * 1.08;   // 84 cm between two: he is 70 cm wide
    G.bb(k, { x: qx, z: tz, yaw: 0 }, -0.12, ym, -0.4, 0.12, ym + 0.95, 0.4, tint(M.steel, '#8a8a82'), 0.02, { collide: 'cover' });
    for (let a = 0; a < 3; a++) { const ang = a * 2.09; k.tube([qx + 0.14, ym + 0.85, tz], [qx + 0.14 + Math.cos(ang) * 0.42 + 0.05, ym + 0.85 + Math.sin(ang) * 0.12, tz + Math.sin(ang) * 0.3], 0.018, M.chrome, 6); }
    k.traversal.push({ kind: 'vault', a: [qx + 0.54, ym, tz - 0.6], b: [qx + 0.54, ym, tz + 0.6], h: 0.95, flags: 2 });
  }
  k.collider({ c: [mx0 + (x0 + 0.1 - mx0) / 2, ym + 0.6, tz], h: [(x0 + 0.1 - mx0) / 2, 0.6, 0.05], yaw: 0 }); // railing beside the turnstiles
  k.tube([mx0, ym + 1.0, tz], [x0 + 0.1, ym + 1.0, tz], 0.03, M.steel, 6);
  k.tube([x0 + 6.6, ym + 1.0, tz], [mx1, ym + 1.0, tz], 0.03, M.steel, 6);
  k.collider({ c: [(x0 + 6.3 + mx1) / 2, ym + 0.6, tz], h: [(mx1 - x0 - 6.3) / 2, 0.6, 0.05], yaw: 0 });
  // newsstand, name tablets, a payphone, litter
  k.at(ym, () => { G.bb(k, { x: mx1 - 1.3, z: mz0 + 2.5, yaw: -Math.PI / 2 }, -1.0, 0, -0.5, 1.0, 1.0, 0.5, tint(M.wood, '#5a4a30'), 0.02, { collide: 'cover' }); G.wallPayphone(k, { x: mx0 + 0.02, z: mz0 + 8.0, yaw: -Math.PI / 2 }, 'station payphone'); });
  k.marker('shop', mx1 - 2.2, ym, mz0 + 2.5, 'newsstand', { yaw: Math.PI / 2, shop: 'shop.newsstand_herald_mezz' });   // facing the stand (+x)
  for (const [ax, nx] of [[mx0 + 0.03, 1], [mx1 - 0.03, -1]] as [number, number][]) k.artSlot('sign', ax, ym + 2.3, (mz0 + mzE) / 2, 2.4, 0.4, nx, 0); // 34 ST name tablets
  for (let x = mx0 + 2; x < mx1; x += 4) P.fluorescent(k, x, mz0 + 2.2, ym + Hm, 1.22, 1.7, 0, r.chance(0.3) ? 1 : 0);
  for (let x = mx0 + 2; x < mx1; x += 4) P.fluorescent(k, x, mz0 + 11.5, ym + Hm, 1.22, 1.5, 0, r.chance(0.3) ? 1 : 0);
  { const pv = k.cur; k.use(mez); S.transitSet(k, [mx0, ym, mz0, mx1, ym + Hm, mzE]); k.use(pv); }   // dressing kit: posters, trash cans, gum, newspapers
  k.marker('spawn', xe + 1.6, ym, mz0 + 1.0, 'Herald Square mezzanine');
  k.marker('hide', mx0 + 0.5, ym, mzE - 0.5, 'behind the column by the far wall');
  // ------------------------------------------------ stairs down to the platform and the platform (-8.6)
  const yp = -8.6, Hp = 3.4, pz0 = mzE, pLen = 34, px0 = x0 + 1.0, px1 = px0 + 4.2;
  k.stair((px0 + px1) / 2 + 1.1, mzE - 4.6, 0, 1, 2.2, ym, yp, GRIME_FLOOR, { run: 0.27, rail: 'both', railMat: M.steel });
  k.portalFloor(mez, -1, px0 + 1.0, mzE - 4.6, px1 - 1.0, mzE, ym);
  const plat = k.cell('subway_platform', [px0 - 3.2, yp - 1.3, pz0 - 5, px1 + 3.2, yp + Hp, pz0 + pLen], -2);
  k.portalRect(mez, plat, px0 + 1.0, mzE, px1 - 1.0, mzE, yp, ym + 2.4);
  k.box(px0, yp - 1.4, pz0 - 5, px1, yp, pz0 + pLen, GRIME_FLOOR, { collide: true });   // full-depth slab: the edge face down to the track bed (no void under the lip)
  for (const ex of [px0 - 0.003, px1]) k.box(ex, yp - 1.2, pz0 - 5, ex + 0.003, yp - 0.05, pz0 + pLen, tint(M.concrete, '#6a645a'), { occlude: false });   // stained concrete edge face
  k.floor(px0, pz0 - 5, px1, pz0 + pLen, yp, GRIME_FLOOR);
  for (const ex of [px0, px1 - 0.3]) k.box(ex, yp + 0.001, pz0 - 5, ex + 0.3, yp + 0.004, pz0 + pLen, tint(M.plasterYellow, '#d8b830'), { occlude: false }); // yellow edge strips
  for (let z = pz0; z < pz0 + pLen; z += 5) { column(k, (px0 + px1) / 2 - 1.0, z, yp, yp + Hp); column(k, (px0 + px1) / 2 + 1.0, z, yp, yp + Hp); }
  k.at(yp, () => { for (let z = pz0 + 2.5; z < pz0 + pLen; z += 10) P.bench(k, { x: (px0 + px1) / 2 - 0.3, z, yaw: Math.PI / 2 }, 1.8, tint(M.wood, '#5a4430')); });
  // track beds both sides: ballast, sleepers, running rails, the third rail under its cover board (hazard)
  const tessT = k.tess; if (k.low) k.tess = 99;   // Low (phone budget): the long track pieces untessellated (the bed is dark; no light gradient to carry)
  for (const side of [-1, 1]) {
    const tx0 = side < 0 ? px0 - 3.0 : px1, tx1 = side < 0 ? px0 : px1 + 3.0, ty = yp - 1.2;
    k.box(tx0, ty - 0.2, pz0 - 5, tx1, ty, pz0 + pLen, tint(M.concrete, '#5e5850'), { collide: true });
    // v3.1 (oversight: "a pure black void"): grey ballast between the ties, oil-dark centre strip, ties, running rails with a
    // bright worn head, the third rail on insulator chairs under its board on brackets, all lit by fixtures over the track
    k.box(tx0 + 0.3, ty + 0.001, pz0 - 5, tx1 - 0.3, ty + 0.06, pz0 + pLen, tint(M.concrete, '#6e685e'), { occlude: false });
    k.box(tx0 + 1.1, ty + 0.062, pz0 - 5, tx0 + 1.9, ty + 0.064, pz0 + pLen, tint(M.concrete, '#2e2a26'), { occlude: false });
    for (let z = pz0 - 4.8; z < pz0 + pLen; z += k.low ? 1.2 : 0.6) k.box(tx0 + 0.08, ty + 0.03, z, tx1 - 0.08, ty + 0.13, z + 0.22, tint(M.wood, '#5a4a38'), { occlude: false });
    for (const rx of [tx0 + 0.75, tx0 + 2.2]) { k.box(rx - 0.07, ty + 0.13, pz0 - 5, rx + 0.07, ty + 0.15, pz0 + pLen, tint(M.steel, '#5a5048'), { occlude: false }); k.box(rx - 0.012, ty + 0.15, pz0 - 5, rx + 0.012, ty + 0.25, pz0 + pLen, tint(M.steel, '#5a5048'), { occlude: false }); k.box(rx - 0.035, ty + 0.25, pz0 - 5, rx + 0.035, ty + 0.29, pz0 + pLen, tint(M.chrome, '#c8c4bc'), { occlude: false }); }
    const rail3 = side < 0 ? tx0 + 0.2 : tx1 - 0.2;
    for (let z = pz0 - 4.8 + 0.11; z < pz0 + pLen; z += 1.8) { k.box(rail3 - 0.05, ty + 0.13, z - 0.05, rail3 + 0.05, ty + 0.2, z + 0.05, tint(M.enamelWhite, '#b8b0a0'), { occlude: false }); k.box(Math.min(rail3 + side * 0.13, rail3 + side * 0.16), ty, z - 0.03, Math.max(rail3 + side * 0.13, rail3 + side * 0.16), ty + 0.36, z + 0.03, tint(M.steel, '#4a443c'), { occlude: false }); }   // insulator chairs, board brackets
    k.box(rail3 - 0.04, ty + 0.2, pz0 - 5, rail3 + 0.04, ty + 0.3, pz0 + pLen, tint(M.steel, '#7a7268'), { occlude: false });
    k.box(rail3 - 0.17, ty + 0.36, pz0 - 5, rail3 + 0.17, ty + 0.39, pz0 + pLen, tint(M.wood, '#7a6448'), { occlude: false });   // cover board
    for (let z = pz0 + 3; z < pz0 + pLen; z += 12) { const lx = (tx0 + tx1) / 2; k.box(lx - 0.08, yp + Hp - 0.08, z - 0.6, lx + 0.08, yp + Hp, z + 0.6, tint(M.steel, '#3a3a34'), { occlude: false }); k.box(lx - 0.05, yp + Hp - 0.09, z - 0.55, lx + 0.05, yp + Hp - 0.08, z + 0.55, tint(M.bulb, '#f0f4e8', { e: 1.0 }), { occlude: false }); k.light(lx, yp + Hp - 0.3, z, [0.9, 0.95, 0.88], 1.6, 'shade'); }
    for (let q = 0; q < (k.low ? 5 : 10); q++) paperLitter(k, k.wr.range(tx0 + 0.4, tx1 - 0.4), ty + 0.065, k.wr.range(pz0, pz0 + pLen));
    k.wall(side < 0 ? tx0 : tx1, pz0 + pLen, side < 0 ? tx0 : tx1, pz0 - 5, ty, yp + Hp, TILE, side < 0 ? 1 : -1, [], { collide: true });
    k.marker('prop', rail3, ty + 0.3, pz0 + pLen / 2, 'third rail (600 V DC): touching it kills');
    for (let q = 0; q < 3; q++) k.marker('prop', (tx0 + tx1) / 2 + r.range(-0.8, 0.8), ty + 0.15, pz0 + r.range(0, pLen), 'rats');
    k.marker('spawn', (tx0 + tx1) / 2, ty + 0.2, pz0 - 4, side < 0 ? 'downtown track (train arrivals: sim)' : 'uptown track (train arrivals: sim)');
  }
  k.tess = tessT;
  // v4 (oversight: 'the track pit is a black void'): dim work lights along both beds so the rails, ties and cover boards
  // catch light, and a signal head at each tunnel mouth (a red and a green point, glowing into the dark)
  for (const side of [-1, 1]) { const lx = side < 0 ? px0 - 1.5 : px1 + 1.5;
    for (let z = pz0 + 1; z < pz0 + pLen; z += 8) k.light(lx, yp - 0.2, z, [0.85, 0.82, 0.7], 0.45, 'bulb');
    for (const [ez, dir] of [[pz0 - 4.0, 1], [pz0 + pLen - 1.0, -1]] as [number, number][]) {
      const sx = side < 0 ? px0 - 2.55 : px1 + 2.55, sy = yp - 1.2;   // between the third rail and the near running rail
      k.box(sx - 0.04, sy, ez - 0.04, sx + 0.04, sy + 2.2, ez + 0.04, tint(M.steel, '#2a2a26'), { occlude: false });
      k.box(sx - 0.1, sy + 1.8, ez - 0.08, sx + 0.1, sy + 2.3, ez + 0.08, tint(M.black, '#121210'), { occlude: false });
      for (const [yy, c, e] of [[sy + 2.18, '#ff3a2a', [1.0, 0.2, 0.15]], [sy + 1.95, '#3aff6a', [0.2, 1.0, 0.4]]] as [number, string, number[]][]) {
        k.cyl(sx, yy - 0.04, ez + dir * 0.081, 0.035, 0.08, tint(M.bulb, c, { e: 2.0 }), 8);
        k.light(sx, yy, ez + dir * 0.2, e as [number, number, number], 0.18, 'bulb'); }
    } }
  // the ceiling opens round the stair, with tiled shaft walls up to the mezzanine floor (from the stair it was open sky)
  const well: [number, number, number, number] = [px0 + 1.0, mzE - 4.6, px1 - 1.0, mzE + 1.0];
  aroundWell([px0 - 3.0, pz0 - 5, px1 + 3.0, pz0 + pLen], well, (a, b, p, q) => k.ceiling(a, b, p, q, yp + Hp, tint(M.ceilingPlaster, '#8a867a')));
  stairShaft(k, well, yp + Hp, ym); k.ceiling(well[0], mzE - 0.05, well[2], well[3], ym, tint(M.ceilingPlaster, '#8a867a'));   // the last metre runs on past the mezzanine's end wall
  // platform ends: tiled end walls over the platform, black tunnel mouths over each track (no sky at the ends)
  const TUNNEL = { c: [0.02, 0.02, 0.02], pat: 0, p: 0, wear: 0 } as never;
  for (const [ez, side] of [[pz0 - 5, 1], [pz0 + pLen, -1]] as [number, 1 | -1][]) {
    k.wall(side > 0 ? px1 : px0, ez, side > 0 ? px0 : px1, ez, yp, yp + Hp, TILE, 1, [], { collide: true });
    for (const [a0, a1] of [[px0 - 3.0, px0], [px1, px1 + 3.0]]) k.quad([side > 0 ? a1 : a0, yp - 1.4, ez + side * 0.5], [side > 0 ? a0 - a1 : a1 - a0, 0, 0], [0, Hp + 1.4, 0], [0, 0, side], TUNNEL);
  }
  for (let z = pz0; z < pz0 + pLen; z += 4) P.fluorescent(k, (px0 + px1) / 2, z, yp + Hp, 1.22, 1.6, Math.PI / 2, r.chance(0.25) ? 1 : 0);
  // v4: tags across the track walls (the station's 1974 skin), water streaks from the ceiling
  for (const [wx, nx] of [[px0 - 3.0, 1], [px1 + 3.0, -1]] as [number, number][]) {
    // clusters, not scattered words: dense and layered by the stair end and opposite the benches, a few strays between
    for (const [ca, cb] of [[pz0 - 4, pz0 + 1.5], [pz0 + 0.5, pz0 + 5], [pz0 + 10, pz0 + 15.5], [pz0 + 20.5, pz0 + 25]] as [number, number][]) graffiti(k, 'x', wx, nx, ca, cb, yp - 0.9, yp + 1.9, k.low ? 2 : 4);
    graffiti(k, 'x', wx, nx, pz0 + 26, pz0 + pLen - 1, yp - 0.9, yp + 1.9, k.low ? 1 : 2);
    // water streaks (oversight: 'hard black bars'): a dark rust source under the ceiling, fading and narrowing as it runs down
    waterStreaks(k, wx, nx, pz0 - 4, pz0 + pLen - 1, yp + Hp - 0.05, k.low ? 4 : 9);
  }
  k.artSlot('sign', px0 - 2.97, yp + 1.6, pz0 + pLen / 2, 2.4, 0.5, 1, 0); k.artSlot('sign', px1 + 2.97, yp + 1.6, pz0 + pLen / 2, 2.4, 0.5, -1, 0);
  k.marker('wait', (px0 + px1) / 2, yp + 0.45, pz0 + 2.5, 'platform bench');
  S.transitFloor(k, [px0 + 0.35, yp, pz0 - 4.8, px1 - 0.35, yp + Hp, pz0 + pLen - 0.2]);
  // station clutter (dressing kit pass 2): gum and candy machines strapped to the columns, a trash can at every other column,
  // a heap of garbage bags at the far end, newspapers thick on the platform, framed poster panels across the tracks
  for (let z = pz0, q = 0; z < pz0 + pLen; z += 5, q++) for (const sx of [-1, 1]) {
    const cx = (px0 + px1) / 2 + sx * 1.0, fx = cx - sx * 0.16;                        // the column face toward the platform centre
    if ((q + (sx > 0 ? 1 : 0)) % 2 === 0) {
      k.box(fx - (sx > 0 ? 0.16 : 0), yp + 0.95, z - 0.13, fx + (sx > 0 ? 0 : 0.16), yp + 1.55, z + 0.13, tint(M.paintRed, r.pick(['#b02018', '#c8a020', '#2a6a3a'])), { occlude: false });
      k.box(fx - (sx > 0 ? 0.165 : -0.16), yp + 1.25, z - 0.1, fx + (sx > 0 ? -0.16 : 0.165), yp + 1.5, z + 0.1, M.glass, { glass: true, occlude: false });
      k.box(fx - (sx > 0 ? 0.17 : -0.155), yp + 1.05, z - 0.04, fx + (sx > 0 ? -0.155 : 0.17), yp + 1.1, z + 0.04, M.chrome, { occlude: false });
    } else if (r.chance(0.8)) k.at(yp, () => P.trashCan(k, cx - sx * 0.5, z + 0.6));
  }
  k.at(yp, () => { for (let q = 0; q < 6; q++) { const gx = px1 - 0.5 - r.range(0, 0.8), gz = pz0 + pLen - 0.6 - r.range(0, 1.2); k.loft([0, 0.12, 0.3, 0.42].map((y, i) => Array.from({ length: 8 }, (_, j) => { const a = (j / 8) * Math.PI * 2, rr = [0.2, 0.28, 0.24, 0.08][i]; return [gx + Math.cos(a) * rr, y, gz - Math.sin(a) * rr] as [number, number, number]; })), tint(M.black, '#1a1a18'), { capEnd: true }); } });
  for (let q = 0; q < (k.low ? 12 : 26); q++) paperLitter(k, r.range(px0 + 0.4, px1 - 0.4), yp, r.range(pz0 - 4.5, pz0 + pLen - 0.5));   // v3: folded tabloids and crumpled balls, not broadsheets
  let adN = 3;   // v3: distinct brands in sequence (oversight: the same two posters everywhere)
  for (const side of [-1, 1]) for (let z = pz0 + 4; z < pz0 + pLen - 3; z += 7) {          // poster frames on the far track walls
    const wx = side < 0 ? px0 - 2.97 : px1 + 2.97;
    k.box(wx - (side < 0 ? 0 : 0.03), yp + 0.7, z - 0.65, wx + (side < 0 ? 0.03 : 0), yp + 2.3, z + 0.65, tint(M.steel, '#3a3a34'), { occlude: false });
    k.artSlot('poster', wx + (side < 0 ? 0.04 : -0.04), yp + 1.5, z, 1.1, 1.4, side < 0 ? 1 : -1, 0, undefined, S.AMBIENT[(adN++) % S.AMBIENT.length]);
    agedPoster(k, wx + (side < 0 ? 0.045 : -0.045), yp + 1.5, z, 1.1, 1.4, side < 0 ? 1 : -1, 0);
  }   // dressing kit: gum, newspapers, grime (not past the yellow strips)
  // ------------------------------------------------ the old 33rd St passage (west off the mezzanine, half-shuttered)
  const pasz0 = mz0 + 2.0, pasz1 = pasz0 + 3.0, pLen2 = 40, pasx1 = mx0, pasx0 = mx0 - pLen2;
  const pas = k.cell('interior.passage_33rd', [pasx0, ym - 0.6, pasz0, pasx1, ym + 2.8, pasz1], -1);
  k.portalRect(mez, pas, mx0, pasz0, mx0, pasz1, ym, ym + 2.5);
  tileRoom(k, pasx0, pasz0, pasx1, pasz1, ym, 2.8, {}, ['x1']);
  // the half-shuttered gate (locked roll-down grille) a little way in
  // the grille is rolled most of the way up: over the gate there is room for a body
  k.tube([pasx1 - 0.99, ym + 2.42, pasz0], [pasx1 - 0.99, ym + 2.42, pasz1], 0.09, tint(M.steel, '#5a5a52'), k.low ? 6 : 12);
  for (let y = ym + 2.12; y < ym + 2.36; y += 0.1) k.box(pasx1 - 1.0, y, pasz0, pasx1 - 0.98, y + 0.02, pasz1, M.steel, { occlude: false });
  k.door(`${u.id}:passage_gate`, pasx1 - 1.0, ym, pasz0 + 0.05, pasz1 - pasz0 - 0.1, 1.2, -Math.PI / 2, -1, { locked: true, cellA: pas, cellB: mez, mat: tint(M.steel, '#4a4a42'), key: 'key.teddy.passage' });
  { // a sawhorse knocked over in front of it, its board still on
    const sx = pasx1 + 0.75, sz = pasz1 - 0.75, W = tint(M.wood, '#b8843c', { wear: 0.8 });
    k.obox(sx, ym + 0.36, sz, 0.045, 0.06, 0.6, 0.35, W, { occlude: false }); for (const e of [-0.5, 0.5]) { const ex = sx + Math.sin(0.35) * e, ez = sz + Math.cos(0.35) * e; k.tube([ex, ym + 0.36, ez], [ex + 0.62, ym + 0.03, ez + 0.1], 0.025, W, 5); k.tube([ex, ym + 0.36, ez], [ex + 0.05, ym + 0.02, ez - 0.06], 0.025, W, 5); }
    k.artSlot('notice', sx - 0.05, ym + 0.26, sz, 0.95, 0.24, -Math.cos(0.35), Math.sin(0.35), undefined, undefined, 'int.herald_sq.notice'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'PASSAGE CLOSED'; } }
  FS.fsPadlock(k, pasx1 - 1.0, ym + 1.0, (pasz0 + pasz1) / 2);   // foreshadow: a padlock newer than the gate
  // shuttered shop windows, dead bulbs, the flooded dip, rats
  // v3 (oversight: "black rectangles read as missing textures"): old shop windows boarded with plywood and battens, alternating
  // with tiled ad frames holding torn posters
  for (let x = pasx1 - 5, q = 0; x > pasx0 + 2; x -= 6, q++) {
    if (q % 2 === 0) { for (let b = 0; b < 6; b++) k.box(x - 1.4 + b * 0.47, ym + 0.4, pasz1 - 0.05, x - 1.4 + (b + 1) * 0.47 - 0.01, ym + 2.3, pasz1 - 0.02, tint(WEAR.plywood, b % 2 ? '#c4aa80' : '#b29a70'), { occlude: false }); for (const by of [ym + 0.7, ym + 2.0]) k.box(x - 1.45, by, pasz1 - 0.07, x + 1.45, by + 0.09, pasz1 - 0.05, tint(WEAR.plywood, '#9a8460'), { occlude: false }); k.light(x, ym + 2.3, pasz1 - 0.9, [1, 0.84, 0.6], 1.2, 'shade'); k.artSlot('notice', x + 0.6, ym + 1.4, pasz1 - 0.055, 0.4, 0.5, 0, -1); }
    else { k.box(x - 1.2, ym + 0.7, pasz1 - 0.05, x + 1.2, ym + 2.2, pasz1 - 0.02, tint(M.subway, '#6a6252'), { occlude: false }); k.artSlot('poster', x, ym + 1.45, pasz1 - 0.055, 2.0, 1.3, 0, -1, undefined, S.AMBIENT[(q + 2) % S.AMBIENT.length]); agedPoster(k, x, ym + 1.45, pasz1 - 0.058, 2.0, 1.3, 0, -1); }
  }
  for (let x = pasx1 - 3, q = 0; x > pasx0; x -= 5, q++) { const on = q % 3 !== 2; P.bareBulb(k, x, (pasz0 + pasz1) / 2, ym + 2.8, on ? 0.35 : 0.03); if (on) { k.cyl(x, ym + 2.55, (pasz0 + pasz1) / 2, 0.16, 0.1, tint(M.steel, '#3a3a34'), 8, { top: false }); k.light(x, ym + 2.5, (pasz0 + pasz1) / 2, [1, 0.82, 0.58], 2.2, 'shade'); } }   // v3: caged fixtures cast pools; every third dead
  const dip0 = pasx0 + pLen2 * 0.45;
  k.box(dip0, ym - 0.35, pasz0, dip0 + 4, ym - 0.05, pasz1, GRIME_FLOOR, { collide: true });
  k.box(dip0, ym - 0.06, pasz0 + 0.01, dip0 + 4, ym - 0.05, pasz1 - 0.01, { c: [0.15, 0.17, 0.16], pat: 17, p: 0, wear: 0.1 } as never, { occlude: false }); // standing water
  k.marker('prop', dip0 + 2, ym - 0.05, (pasz0 + pasz1) / 2, 'flooded dip (splash: noisy)');
  for (let q = 0; q < 4; q++) k.marker('prop', pasx0 + r.range(2, pLen2 - 2), ym, pasz0 + r.range(0.3, 2.7), 'rats');
  // the shoeshine stand left behind when the passage closed (its price list still up), a dust sheet over one chair
  { const sx = pasx0 + 27.5, z0 = pasz0, OAK = tint(M.wood, '#5a3c24'), HIDE = tint(M.vinylBrown, '#5a241a'), BR = tint(M.chrome, '#8a7440');
    k.at(ym, () => {
      k.box(sx - 1.15, 0, z0, sx + 1.15, 0.42, z0 + 0.8, OAK, { collide: true }); k.box(sx - 1.15, 0, z0 + 0.8, sx + 1.15, 0.2, z0 + 1.08, tint(M.woodDark, '#34200f'), { collide: true }); k.box(sx - 1.15, 0.4, z0 + 0.79, sx + 1.15, 0.42, z0 + 0.81, BR, { occlude: false });
      for (const dx of [-0.55, 0.55]) { const cx = sx + dx;
        k.cyl(cx, 0.42, z0 + 0.42, 0.1, 0.42, OAK, 10); G.bb(k, { x: cx, z: z0 + 0.42, yaw: 0 }, -0.28, 0.84, -0.26, 0.28, 0.95, 0.28, HIDE, 0.03); G.bb(k, { x: cx, z: z0 + 0.14, yaw: 0 }, -0.27, 0.95, -0.06, 0.27, 1.62, 0.06, HIDE, 0.03);
        for (const s of [-1, 1]) { k.tube([cx + s * 0.31, 1.18, z0 + 0.12], [cx + s * 0.31, 1.18, z0 + 0.62], 0.022, OAK, 6); k.tube([cx + s * 0.31, 0.9, z0 + 0.6], [cx + s * 0.31, 1.18, z0 + 0.6], 0.016, OAK, 6); k.cyl(cx + s * 0.13, 0.42, z0 + 0.72, 0.014, 0.2, BR, 6); k.box(cx + s * 0.13 - 0.045, 0.62, z0 + 0.6, cx + s * 0.13 + 0.045, 0.64, z0 + 0.86, BR, { occlude: false }); } }
      G.bb(k, { x: sx + 0.55, z: z0 + 0.38, yaw: 0 }, -0.36, 0.8, -0.34, 0.36, 1.0, 0.36, tint(M.fabricCamel, '#9a9282'), 0.05); G.bb(k, { x: sx + 0.55, z: z0 + 0.16, yaw: 0 }, -0.35, 0.95, -0.13, 0.35, 1.67, 0.11, tint(M.fabricCamel, '#a29a88'), 0.05);   // the sheet
      k.box(sx - 1.0, 0.42, z0 + 0.5, sx - 0.88, 0.52, z0 + 0.72, OAK, { occlude: false }); for (let q = 0; q < 3; q++) k.cyl(sx + 0.02 + q * 0.09, 0.42, z0 + 0.65, 0.035, 0.03, M.black, 10);   // the brush box, polish tins
    });
    k.box(sx - 0.34, ym + 1.72, z0, sx + 0.34, ym + 2.36, z0 + 0.025, M.woodDark, { occlude: false }); k.artSlot('notice', sx, ym + 2.04, z0 + 0.03, 0.6, 0.56, 0, 1); { const a = k.art[k.art.length - 1]; if (a) a.text = 'SHOE SHINE|REGULAR 35|WITH DYE 75|BOOTS 60|LADIES 35'; }
    k.light(sx + 0.2, ym + 2.45, z0 + 1.1, [1, 0.8, 0.52], 0.5, 'bulb'); k.cyl(sx + 0.2, ym + 2.5, z0 + 1.1, 0.03, 0.08, tint(M.bulb, '#ffd9a0', { e: 0.9 }), 8); k.tube([sx + 0.2, ym + 2.56, z0 + 1.1], [sx + 0.2, ym + 2.8, z0 + 1.1], 0.006, M.black, 4);
    k.slot('passage_stand', sx - 0.3, ym, z0 + 1.75, Math.PI); k.slot('passage_gate', pasx1 - 2.2, ym, z0 + 1.5, Math.PI / 2); }   // scenes only
  k.marker('hide', pasx0 + 1.0, ym, pasz1 - 0.6, 'dead end by the far shutters');
  // the way on (M23 o6, tv.passage_hatch): a steel service door in the end wall, ajar on the dark, a caged work light over it
  { const cz = (pasz0 + pasz1) / 2, STEEL = tint(M.steel, '#4c524c'); k.at(ym, () => {
      k.box(pasx0 + 0.01, 0, cz - 0.52, pasx0 + 0.05, 2.12, cz + 0.52, tint(M.steel, '#2c302c'), { occlude: false }); k.box(pasx0 + 0.05, 0.02, cz - 0.44, pasx0 + 0.055, 2.04, cz + 0.44, tint(M.black, '#060606'), { occlude: false });
      k.box(pasx0 + 0.06, 0.03, cz - 0.44, pasx0 + 0.1, 2.02, cz + 0.2, STEEL, { occlude: false }); k.box(pasx0 + 0.1, 0.98, cz + 0.06, pasx0 + 0.15, 1.02, cz + 0.16, tint(M.chrome, '#8a8a84'), { occlude: false }); });
    k.cyl(pasx0 + 0.16, ym + 2.3, cz, 0.05, 0.12, tint(M.bulb, '#ffd9a0', { e: 1.2 }), 8); k.light(pasx0 + 0.6, ym + 2.25, cz, [1, 0.8, 0.5], 0.9, 'bulb'); k.slot('passage_hatch', pasx0 + 0.9, ym, cz, -Math.PI / 2); }
  // art pass v2 (9 Dec, Penn's grammar): litter at the walls and column feet, newspapers, gum, worn lanes, puddles, a sleeper
  { const mez = k.cells.findIndex((cc) => cc.name === 'subway_mezzanine'), plat = k.cells.findIndex((cc) => cc.name === 'subway_platform');
    const mcols: [number, number][] = []; for (let x = mx0 + 3; x < mx1 - 1; x += 4.5) for (const z of [mz0 + 4.5, mz0 + 9.5]) mcols.push([x, z]);
    if (mez >= 0) dressStationHall(k, mez, ym, [mx0 + 0.3, mz0 + 0.3, mx1 - 0.3, mzE - 0.3], { columns: mcols,
      lanes: [[xe + 1.6, mz0 + 0.3, (mx0 + mx1) / 2 + 1.5, mzE - 0.8, 2.6], [xe + 1.6, mz0 + 0.6, mx0 + 0.4, (pasz0 + pasz1) / 2, 2.0], [xe + 1.6, mz0 + 0.3, mx1 - 2.0, mz0 + 4.0, 2.2]],
      puddles: [[xe + 1.6, mz0 + 1.1, 0.8], [xe + 2.6, mz0 + 2.0, 0.5]] });
    // mid-height for the mezzanine: lit ad frames on the far wall, hung blade signs, trash cans at the columns, a wall bench
    if (mez >= 0) { const pv = k.cur; k.use(mez);
      for (let x = mx0 + 2.0; x < mx1 - 1.5; x += 3.2) { k.box(x - 0.62, ym + 0.95, mzE - 0.06, x + 0.62, ym + 2.15, mzE, tint(M.steel, '#2a2a28'), { occlude: false }); k.box(x - 0.58, ym + 0.98, mzE - 0.064, x + 0.58, ym + 2.12, mzE - 0.06, tint(M.bulb, '#f4eedc', { e: 0.5 }), { occlude: false }); k.artSlot('poster', x, ym + 1.55, mzE - 0.066, 1.05, 1.05, 0, -1, undefined, S.AMBIENT[(Math.round((x - mx0) / 3.2) + 7) % S.AMBIENT.length]); agedPoster(k, x, ym + 1.55, mzE - 0.07, 1.05, 1.05, 0, -1); }
      for (const [cx, cz] of mcols.filter((_, q) => q % 3 === 1)) { const sx = cx + 1.3; k.box(sx - 0.8, ym + 2.2, cz - 0.03, sx + 0.8, ym + 2.55, cz + 0.03, tint(M.black, '#121212'), { occlude: false }); for (const dx of [-0.6, 0.6]) k.tube([sx + dx, ym + 2.55, cz], [sx + dx, ym + Hm, cz], 0.008, M.steel, 4); for (const nz of [-1, 1]) k.artSlot('sign', sx, ym + 2.37, cz + nz * 0.034, 1.5, 0.3, 0, nz); }
      k.at(ym, () => { for (const [cx, cz] of mcols.filter((_, q) => q % 2 === 0)) P.trashCan(k, cx + 0.45, cz + 0.2); P.bench(k, { x: mx1 - 0.35, z: (mz0 + mzE) / 2, yaw: Math.PI / 2 }, 2.4, tint(M.wood, '#6a5038')); });
      k.use(pv); }
    // v3: grime on the white tile (dirt band, water streaks): mezzanine, passage, track walls
    { const pv = k.cur;
      if (mez >= 0) { k.use(mez); wallGrime(k, mx0, mzE, mx1, mzE, 0, -1, ym, ym + Hm, 14); wallGrime(k, mx0, mz0, mx0, mzE, 1, 0, ym, ym + Hm, 8); wallGrime(k, mx1, mzE, mx1, mz0, -1, 0, ym, ym + Hm, 8); }
      k.use(pas); wallGrime(k, pasx1, pasz1, pasx0, pasz1, 0, -1, ym, ym + 2.8, 30); wallGrime(k, pasx0, pasz0, pasx1, pasz0, 0, 1, ym, ym + 2.8, 30);
      if (plat >= 0) { k.use(plat); wallGrime(k, px0 - 3.0, pz0 + pLen, px0 - 3.0, pz0 - 5, 1, 0, yp - 1.2, yp + Hp, 18); wallGrime(k, px1 + 3.0, pz0 - 5, px1 + 3.0, pz0 + pLen, -1, 0, yp - 1.2, yp + Hp, 18); }
      k.use(pv); }
    const pcols: [number, number][] = []; for (let z = pz0; z < pz0 + pLen; z += 5) { pcols.push([(px0 + px1) / 2 - 1.0, z], [(px0 + px1) / 2 + 1.0, z]); }
    if (plat >= 0) dressStationHall(k, plat, yp, [px0 + 0.35, pz0 + 0.5, px1 - 0.35, pz0 + pLen - 0.5], { columns: pcols,
      lanes: [[(px0 + px1) / 2, pz0 + 1.0, (px0 + px1) / 2, pz0 + pLen - 1.0, 2.4]], puddles: [[px0 + 0.9, pz0 + 12, 0.6], [px1 - 0.8, pz0 + 23, 0.5]], sleeper: [(px0 + px1) / 2, pz0 + pLen - 2.5, 'z'] });
    dressStationHall(k, pas, ym, [pasx0 + 0.3, pasz0 + 0.2, pasx1 - 1.3, pasz1 - 0.2], { lanes: [[pasx1 - 1.4, (pasz0 + pasz1) / 2, pasx0 + 1.0, (pasz0 + pasz1) / 2, 1.8]], puddles: [[pasx0 + 14, (pasz0 + pasz1) / 2 - 0.4, 0.9]] }); }
  k.use(ent);
}
