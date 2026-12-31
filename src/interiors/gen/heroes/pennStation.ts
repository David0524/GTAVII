/**
 * Penn Station, 1974 (content/interiors.json interior.penn_station_concourse, child interior.penn_ind_platform): the 1968
 * station under the Garden, entered from the 8th Ave doors (the hero unit sits in the Garden's 8th Ave frontage, a thin
 * 1968 strip), with the second way out at 7th Ave (M09 o9: the escape is route knowledge, two exits). Below grade
 * (ENGINE_REQUESTS 12): the 8th Ave stair stays inside the building footprint; the 7th Ave stair rises to a sidewalk kiosk
 * and publishes a ground cut-out (BuiltInterior.below). Local frame: x = s along 8th Ave (+ toward W 33rd), z = d inward
 * (toward 7th Ave: its west building line runs d ≈ 245–248 and the kerb d ≈ 250 near W 32nd; the sidewalk is 2.73 m above the 8th Ave floor).
 *   8th Ave vestibule (doors, a newsstand) -> stair down 5 m -> the junction:
 *     west: the IND Eighth Avenue mezzanine under the avenue (token booth, turnstiles) and the island platform (-9.6)
 *     east: the connector into the main concourse (-5): low eggcrate ceilings on clad columns, the split-flap departures
 *           board, Amtrak and LIRR ticket windows, waiting benches, track gates with stairs down (closed off), the coin
 *           lockers (loc.penn_station_lockers), a hot-dog counter, a shoeshine stand, a payphone bank, the police post
 *     then the long 7th Ave passage (shuttered shops at night, a stair up halfway) and the 7th Ave stair to the street.
 * Grade WORN: 1974 Penn was six years old and already grim (stained ceiling tiles, dead tubes, litter, sleepers on benches).
 * vs GTA V / VI / RDR2: GTA V's Union Depot is a facade; RDR2's stations are small halls. A walkable 1974 Penn with two
 * real exits for a chase and a working subway platform underneath is new ground; GTA VI's density is the bar for clutter.
 */
import { M, tint, Pat, type Mat } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as S from '../../kit/sets';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T, aroundWell } from '../common';
import { stairShaft } from './subway';
import { dressPenn, dressPennV3, pennCopy, stationBench, stationBin, shoeshineStand, luggageSits, floorBed, carDisplay, fashionBank, graffiti, waterStreaks } from './pennDress';

const TERRAZZO = tint(M.terrazzo, '#8a7a64', { p: 1 });   // photoreal pass: darker again so the scan's aggregate and the pools read   // v4: the muted terrazzo (finer, quieter chips); m09: a step darker, so the tube pools and the glints read on it
const WALLTILE = tint(M.subway, '#cfc6ae');          // 1968 buff glazed tile
const PLASTER = tint(M.plasterCream, '#c8c0a8');
const EGGCRATE = tint(M.acoustic, '#6e665c');   // photoreal pass: the dark 1968 ceiling of the DOCUMERICA photos
const CLAD = tint(M.terrazzo, '#8a847a');            // clad square columns
const IND_TILE = tint(M.subway, '#d8d2c0');
const IND_BAND = tint(M.subway, '#2a5a8a');           // IND blue band
const GRIME = tint(M.concrete, '#6a665e');
const BEAM = tint(M.paintDarkGreen, '#3e4a3a');

/** Where the 7th Ave stair meets the sidewalk (local; d = 7th Ave west sidewalk, y = sidewalk above the 8th Ave floor). */
export const PENN_7TH = { s0: 15.6, s1: 26.4, d0: 247.2, d1: 249.2, y: 2.73 };   // on the sidewalk clear of 392 7th Ave and the kerb, from the 8th Ave door of building 4188 (tests/interiorsPins.test.ts)

function squareColumn(k: Kit, x: number, z: number, y0: number, y1: number, h = 0.32) {
  k.box(x - h, y0, z - h, x + h, y1, z + h, CLAD, { collide: true });
  k.box(x - h - 0.02, y0, z - h - 0.02, x + h + 0.02, y0 + 0.12, z + h + 0.02, tint(M.terrazzo, '#4a4640'), { occlude: false });
}
function ibeam(k: Kit, x: number, z: number, y0: number, y1: number) {
  k.box(x - 0.15, y0, z - 0.04, x + 0.15, y1, z + 0.04, BEAM, { collide: true });
  for (const s of [-1, 1]) k.box(x - 0.15 + 0, y0, z + s * 0.15 - 0.012, x + 0.15, y1, z + s * 0.15 + 0.012, BEAM, { occlude: false });
}
/** A local hash in [0, 1) (m09 additions draw from this, not k.rng / k.wr, so every later roll and prop stays where UI blocked it). */
const hash2 = (a: number, b: number) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
/** Recessed fluorescent troffers on a grid (the 1968 eggcrate ceiling), some dead. */
function troffers(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, step: number, dead: number, floorY?: number) {
  // v2: dead fixtures (grey tubes, no light) break the even wash into pools; a few more flicker
  // v4 (oversight: 'bright/dim banding, not flat fill'): whole runs go dead together, decided by a hash of the 3 x 2 block
  // the fixture sits in (deterministic, clustered, never a checkerboard); the per-fixture roll stays so the stream is kept
  const blockDead = (i: number, j: number) => { const h = Math.sin(Math.floor(i / 3) * 127.1 + Math.floor(j / 2) * 311.7) * 43758.5453; return h - Math.floor(h) < dead * 1.4; };
  for (let x = x0 + step / 2, i = 0; x < x1; x += step, i++) for (let z = z0 + step / 2, j = 0; z < z1; z += step, j++) {
    const q = k.rng.next();
    if (blockDead(i, j)) { k.cyl(x, y - 0.05, z, 0.38, 0.05, tint(M.black, '#2a2622'), 16, { occlude: false }); k.box(x - 0.26, y - 0.062, z - 0.26, x + 0.26, y - 0.052, z + 0.26, tint(M.enamelWhite, '#6a6258'), { occlude: false }); }   // a dead can
    else {
      // photoreal pass v2 (DOCUMERICA 1974 refs, NARA 556684/556685/556703: round recessed lights in a dark ceiling, a warm
      // tungsten cast, pools mirrored in a polished floor): a round can per fixture, warm, its strength varying by hash, a
      // few flickering; one light per fixture as before, so the shared rolls stay where they were
      const hv = hash2(x * 1.7, z * 0.9);
      k.cyl(x, y - 0.05, z, 0.38, 0.05, tint(M.black, '#2a2622'), 16, { occlude: false });   // the can's trim ring
      k.box(x - 0.26, y - 0.062, z - 0.26, x + 0.26, y - 0.052, z + 0.26, tint(M.bulb, hv < 0.15 ? '#d8b080' : '#fff0d0', { e: 2.6 + hv * 1.2 }), { occlude: false });   // the lens (a flat face below the trim)   // the lens
      k.light(x, y - 0.12, z, [1.0, 0.7, 0.4], 4.4 + hv * 1.6, 'shade', !k.low && (q < 0.02 || hv < 0.06) ? 0.35 : 0);
      // m09 (oversight: "no specular on the terrazzo"): the tube's streaked reflection in the polished floor (Pat.Glint), duller
      // where the traffic has worn the polish off (pat.z), none on Low
      if (floorY !== undefined && !k.low) { const R = 2.2; k.quad([x - R, floorY + 0.007, z - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Glint, p: R, wear: 0.15 + 0.4 * hash2(x, z) }, { glass: true, tess: 99, uv0: [-R, -R] }); }
    }
  }
}

/** The station's shells are huge and evenly lit: a 1.2 m tessellation edge on High/Medium (floors 0.5 m), 2.4 m on Low;
 *  the track runs untessellated on Low. */
export function genPennStation(c: GenCtx) { const k = c.k, t0 = k.tess; k.tess = k.low ? 2.4 : Math.max(t0, 1.2); try { return genPennStationBody(c); } finally { k.tess = t0; } }
function genPennStationBody(c: GenCtx) {
  const { k, unit: u, r } = c;
  const yC = -5.0, HC = 3.4;                         // concourse level and height
  // ------------------------------------------------ 8th Ave vestibule and the stair down (inside the 1968 strip)
  const vx0 = -12.4, vx1 = Math.min(12, u.w), vz0 = WALL_T, vz1 = 2.9;
  const ent = k.cell('penn_8th_ave_entrance', [vx0, yC - 0.2, vz0, vx1, 3.2, vz1], 0);
  const door = { s0: u.door.t - 1.6, s1: u.door.t + 1.6 };     // a double pair of doors
  k.room(-0.2, vz0, vx1, vz1, 0, 3.2, { floor: TERRAZZO, wall: WALLTILE, ceiling: EGGCRATE }, { z0: [{ s0: door.s0 + 0.2, s1: door.s1 + 0.2, y0: 0, y1: 2.3 }, { s0: door.s0 + 0.2, s1: door.s1 + 0.2, y0: 2.68, y1: 3.1 }] }, { collide: true, skip: ['x0'] });
  k.portalRect(ent, -1, door.s0, vz0, door.s1, vz0, 0, 2.3); k.portalRect(ent, -1, door.s0, vz0, door.s1, vz0, 2.68, 3.1); k.box(door.s0, 2.68, vz0 - 0.03, door.s1, 3.1, vz0 - 0.015, M.glass, { glass: true, occlude: false });   // the transom
  k.door(`${u.id}:street_a`, door.s0, 0, vz0 + 0.05, 1.6, 2.3, 0, -1, { street: true, glazed: true, cellA: ent, cellB: -1, mat: tint(M.steel, '#8a8a82') });
  k.door(`${u.id}:street_b`, door.s1, 0, vz0 + 0.05, 1.6, 2.3, Math.PI, 1, { cellA: ent, cellB: -1, glazed: true, mat: tint(M.steel, '#8a8a82') });
  k.artSlot('sign', u.door.t, 2.65, vz1 - 0.02, 2.4, 0.4, 0, -1, undefined, undefined, 'int.penn_station_sign');   // PENNSYLVANIA STATION · TRAINS · SUBWAY ▼
  k.at(0, () => G.bb(k, { x: vx1 - 1.0, z: (vz0 + vz1) / 2, yaw: Math.PI / 2 }, -0.9, 0, -0.4, 0.9, 1.1, 0.4, tint(M.wood, '#5a4a30'), 0.02, { collide: 'cover' }));
  k.artSlot('packaging', vx1 - 1.0, 1.25, (vz0 + vz1) / 2 + 0.41, 0.8, 0.3, 0, 1, undefined, 'brand.ny_tomes');
  k.marker('shop', vx1 - 2.1, 0, (vz0 + vz1) / 2, 'newsstand at the 8th Ave doors', { yaw: Math.PI / 2, shop: 'shop.penn_8th_news' });   // facing the stand (+x)
  P.fluorescent(k, 3, (vz0 + vz1) / 2, 3.2, 1.22, 1.8, 0); P.fluorescent(k, 8, (vz0 + vz1) / 2, 3.2, 1.22, 1.6, 0);
  // the stair runs along -x inside the strip: 0 -> -2.5 (landing) -> -5.0, then the junction landing
  const sw = 2.1, sz = (vz0 + vz1) / 2, run = 0.27;   // k.stair's z is the flight's right edge (it spans w to the left of travel, -z here): sz + sw/2 centres it (gameplay 10 Dec: it was centred on the vestibule's z0 wall, half the flight behind the tile and a void beside the rail)
  const f1 = (2.5 / 0.19 | 0) * run;
  k.stair(-0.2, sz + sw / 2, -1, 0, sw, 0, -2.5, TERRAZZO, { run, rail: 'both', railMat: M.chrome });
  const land1 = -0.2 - Math.round(2.5 / 0.19) * run;
  k.box(land1 - 1.2, -2.8, vz0, land1, -2.5, vz1, TERRAZZO, { collide: true });
  k.stair(land1 - 1.2, sz + sw / 2, -1, 0, sw, -2.5, yC, TERRAZZO, { run, rail: 'both', railMat: M.chrome });
  const sBot = land1 - 1.2 - Math.round(2.5 / 0.19) * run;
  void f1;
  for (const wz of [vz0, vz1]) k.wall(sBot - 0.2, wz, -0.2, wz, yC, 3.2, WALLTILE, wz === vz0 ? 1 : -1, [], { collide: true });
  // the stair hall is open to the vestibule's ceiling (3.2) and closed at its far end: a ceiling at street level (0.0)
  // showed only its back from the doors, the sky past the far end, and its tubes floating
  k.ceiling(sBot, vz0, -0.2, vz1, 3.2, EGGCRATE); k.wall(sBot, vz1, sBot, vz0, yC + 2.8, 3.2, WALLTILE, 1);
  P.fluorescent(k, -2.5, sz, 3.2, 1.22, 1.4, 0); P.fluorescent(k, land1 - 0.6, sz, 3.2, 1.22, 1.3, 0);
  // junction landing at the stair foot: IND west (through the z0 side, under the sidewalk), concourse east (z1 side)
  const jx0 = vx0, jx1 = sBot;
  k.room(jx0, vz0, jx1, vz1, yC, yC + 2.8, { floor: TERRAZZO, wall: WALLTILE, ceiling: EGGCRATE },
    { z0: [{ s0: 0.4, s1: jx1 - jx0 - 0.4, y0: yC, y1: yC + 2.5 }], z1: [{ s0: 0.4, s1: jx1 - jx0 - 0.4, y0: yC, y1: yC + 2.5 }] }, { collide: true, skip: ['x1'] });
  k.artSlot('sign', jx0 + 0.03, yC + 2.2, sz, 1.6, 0.35, 1, 0, undefined, undefined, 'int.penn_wayfinding');   // ← IND 8 AV SUBWAY · AMBLETRAK · LI RAILWAY →
  P.fluorescent(k, (jx0 + jx1) / 2, sz, yC + 2.8, 1.22, 1.5, 0);
  // ------------------------------------------------ IND Eighth Avenue mezzanine (under the avenue) and platform (child)
  const ind = indPlatform(c, ent, jx0, jx1, yC);
  // ------------------------------------------------ connector east into the main concourse
  const cz0 = vz1, cz1 = 10;
  const con = k.cell('penn_8th_ave_passage', [jx0 - 0.6, yC, cz0, jx1 + 0.6, yC + 2.8, cz1], -1);
  k.portalRect(ent, con, jx0 + 0.4, vz1, jx1 - 0.4, vz1, yC, yC + 2.5);
  k.room(jx0 - 0.6, cz0, jx1 + 0.6, cz1, yC, yC + 2.8, { floor: TERRAZZO, wall: WALLTILE, ceiling: EGGCRATE }, {}, { collide: true, skip: ['z0', 'z1'] });
  P.fluorescent(k, (jx0 + jx1) / 2, (cz0 + cz1) / 2, yC + 2.8, 1.22, 1.4, Math.PI / 2, r.chance(0.3) ? 1 : 0);
  k.at(yC, () => G.wallPayphone(k, { x: jx0 - 0.58, z: cz0 + 2.0, yaw: -Math.PI / 2 }, 'passage payphone'));
  // ------------------------------------------------ main concourse
  const mx0 = -14, mx1 = 30, mz0 = cz1, mz1 = 64;
  const main = k.cell('interior.penn_station_concourse', [mx0, yC, mz0, mx1, yC + HC, mz1], -1); k.fillOf(main, 0.6);   // v4: low enough that the dead runs go dim; m09 (oversight: "flat and grey"): lower still, the live tubes up, so each run pools
  k.portalRect(con, main, jx0 - 0.6, mz0, jx1 + 0.6, mz0, yC, yC + 2.8);
  const pass = { x0: 17.5, x1: 26.5 };                                        // the 7th Ave passage leaves the far wall here
  k.room(mx0, mz0, mx1, mz1, yC, yC + HC, { floor: TERRAZZO, wall: WALLTILE, ceiling: EGGCRATE },
    { z0: [{ s0: jx0 - 0.6 - mx0, s1: jx1 + 0.6 - mx0, y0: yC, y1: yC + 2.8 }], z1: [{ s0: mx1 - pass.x1, s1: mx1 - pass.x0, y0: yC, y1: yC + 2.8 }] }, { collide: true, dado: PLASTER });
  for (let x = mx0 + 7; x < mx1 - 3; x += 8) for (let z = mz0 + 9; z < mz1 - 4; z += 9) squareColumn(k, x, z, yC, yC + HC);
  troffers(k, mx0, mz0, mx1, mz1, yC + HC, 4.5, 0.18, yC);
  // photoreal pass (oversight 11:26: "departures board: not in your refs"): the hanging board is now the backlit route map
  // the 1974 concourse did have (NARA 556704, Pickerell, Apr 1974), double-faced, 4.4 x 1.2 m, a big glowing panel over
  // the middle that throws light on the floor (ref 556684). The old flap rows' rolls are still drawn so later rolls hold
  const bx = (mx0 + mx1) / 2, bz = mz0 + 20;
  const dw = 4.4, dh = 1.2, dy1 = yC + 3.15, dy0 = dy1 - dh;
  k.box(bx - dw / 2 - 0.08, dy0 - 0.08, bz - 0.16, bx + dw / 2 + 0.08, dy1 + 0.06, bz + 0.16, tint(M.chrome, '#9a968a'), { occlude: false });   // the brushed frame
  k.box(bx - dw / 2, dy0, bz - 0.17, bx + dw / 2, dy1, bz + 0.17, tint(M.bulb, '#ffd898', { e: 1.4 }), { occlude: false });   // the lit diffuser (~3200 K, yellowed acrylic)
  for (let row = 0; row < 6; row++) for (let q = 0; q < 24; q++) r.chance(0.7);
  for (const sx of [-1.8, 1.8]) k.tube([bx + sx, dy1 + 0.06, bz], [bx + sx, yC + HC, bz], 0.02, M.steel, 4);
  for (const nz of [-1, 1]) {
    k.artSlot('sign', bx, (dy0 + dy1) / 2, bz + nz * 0.175, dw - 0.06, dh - 0.06, 0, nz, undefined, undefined, 'int.penn.litsign_map');
    const a = k.art[k.art.length - 1]; if (a) a.text = nz < 0 ? 'AMBLETRAK|ROUTES FROM PENNSYLVANIA STATION' : 'AMBLETRAK · LI RAILWAY|WHERE THE TRAINS GO';
    for (const sx of [-1.4, 1.4]) k.light(bx + sx, dy0 - 0.25, bz + nz * 0.6, [1.0, 0.8, 0.55], 1.6, 'bulb', undefined, undefined, true);   // the panel's spill on the floor
  }
  { const cx = bx + dw / 2 + 1.4, cy = yC + 2.55;
    k.tube([cx, cy + 0.34, bz], [cx, yC + HC, bz], 0.012, M.steel, 4);
    k.box(cx - 0.36, cy - 0.36, bz - 0.07, cx + 0.36, cy + 0.36, bz + 0.07, tint(M.black, '#1a1a18'), { occlude: false });
    for (const nz of [-1, 1]) { k.artSlot('sign', cx, cy, bz + nz * 0.072, 0.66, 0.66, 0, nz, undefined, undefined, 'int.penn.clock'); const a = k.art[k.art.length - 1]; if (a) a.text = '10:41'; } }
  for (const sx of [-2.6, 0, 2.6]) k.light(bx + sx, yC + 2.25, bz - 0.9, [0.92, 0.96, 1.0], 1.1, 'shade');   // v4: the board's own downlights, a lit focal point
  k.light(bx, yC + 2.6, bz - 0.8, [0.9, 0.95, 1.0], 1.0, 'tube');
  // ticket windows along the near wall (Amtrak left of the passage, LIRR right): counters with grilles and the window signs
  for (const [t0, t1, art] of [[mx0 + 1.0, jx0 - 1.8, 'int.penn_amtrak_tickets'], [jx1 + 1.8, mx1 - 6.0, 'int.penn_lirr_tickets']] as [number, number, string][]) {
    if (t1 - t0 < 1.2) continue;   // m09: the Amtrak run has no room on this frontage (it drew a negative-width sign)
    k.at(yC, () => G.bb(k, { x: (t0 + t1) / 2, z: mz0 + 0.4, yaw: 0 }, -(t1 - t0) / 2, 0, -0.35, (t1 - t0) / 2, 1.05, 0.35, tint(M.formicaCream, '#b8ae96'), 0.02, { collide: 'cover' }));
    k.box(t0, yC + 1.05, mz0 + 0.74, t1, yC + 2.3, mz0 + 0.76, M.glass, { glass: true, occlude: false });
    // photoreal pass (oversight 17 Dec: "brass grilles, worn counters, stacked timetables"): each window a brass frame and
    // grille, a brass money trough let into the counter, the Formica rubbed pale where elbows and coins go, timetable
    // folders stacked beside it and a pamphlet rack on the pier between windows (local hash: the shared rolls stay put)
    const BRASS = tint(M.chrome, '#a8884a'), hz = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let x = t0 + 0.6; x < t1; x += 1.6) {
      k.box(x - 0.36, yC + 1.08, mz0 + 0.77, x + 0.36, yC + 1.11, mz0 + 0.8, BRASS, { occlude: false }); k.box(x - 0.36, yC + 1.6, mz0 + 0.77, x + 0.36, yC + 1.64, mz0 + 0.8, BRASS, { occlude: false });
      for (const dx of [-0.36, 0.33]) k.box(x + dx, yC + 1.08, mz0 + 0.77, x + dx + 0.03, yC + 1.64, mz0 + 0.8, BRASS, { occlude: false });
      k.box(x - 0.16, yC + 1.045, mz0 + 0.62, x + 0.16, yC + 1.052, mz0 + 0.76, BRASS, { occlude: false });   // the money trough
      // photoreal pass 3 (refs NARA 556685/556706): the booth behind the glass lit warm, the wall between windows panelled in
      // dark wood, a fare card taped inside the glass, a chrome speak-hole at mouth height
      k.box(x - 0.34, yC + 1.11, mz0 + 0.02, x + 0.34, yC + 1.62, mz0 + 0.03, tint(M.bulb, '#f0d6a0', { e: 0.45 }), { occlude: false });   // the lit booth back
      k.box(x + 0.4, yC + 1.05, mz0 + 0.76, x + 1.2, yC + 2.3, mz0 + 0.765, tint(M.wood, '#5a3422'), { occlude: false });   // wood panel on the pier
      k.artSlot('notice', x + 0.2, yC + 1.42, mz0 + 0.73, 0.14, 0.18, 0, 1, undefined, undefined, 'int.penn.ratecard'); { const a = k.art[k.art.length - 1]; if (a) a.text = FARES[(((Math.floor(x)) % FARES.length) + FARES.length) % FARES.length]; }
      k.box(x - 0.09, yC + 1.36, mz0 + 0.766, x - 0.01, yC + 1.44, mz0 + 0.772, M.chrome, { occlude: false });   // the speak-hole plate on the glass
      k.box(x - 0.42, yC + 1.0505, mz0 + 0.15, x + 0.42, yC + 1.0515, mz0 + 0.7, tint(M.formicaCream, '#cfc6ae'), { occlude: false });   // rubbed pale in front of the window
      if (!k.low) for (let q = 0; q < 2; q++) { const sx2 = x + (q ? 0.5 : -0.62), n = 3 + Math.floor(hz(x, q) * 4); for (let t = 0; t < n; t++) k.box(sx2, yC + 1.052 + t * 0.006, mz0 + 0.3 + hz(x + t, q) * 0.02, sx2 + 0.1, yC + 1.057 + t * 0.006, mz0 + 0.52, tint(M.paper, ['#e8e0cc', '#d8c890', '#c8d8e8', '#e8c8b8'][Math.floor(hz(x * 3, q + t) * 4)]), { occlude: false }); }   // stacked timetable folders
      if (x + 1.6 < t1) { const rx = x + 0.8;   // a wire leaflet rack on the pier between windows: printed timetables and route folders (oversight: "real leaflets, not colour blocks")
        k.box(rx - 0.18, yC + 1.15, mz0 + 0.765, rx + 0.18, yC + 1.75, mz0 + 0.775, tint(M.steel, '#3a3a36'), { occlude: false });
        for (let rr = 0; rr < 3; rr++) { k.box(rx - 0.18, yC + 1.17 + rr * 0.19, mz0 + 0.775, rx + 0.18, yC + 1.18 + rr * 0.19, mz0 + 0.83, tint(M.chrome, '#9a9a92'), { occlude: false });   // the wire pocket lip
          for (let cc = 0; cc < 2; cc++) { k.artSlot('notice', rx - 0.085 + cc * 0.17, yC + 1.27 + rr * 0.19, mz0 + 0.79, 0.15, 0.17, 0, 1, undefined, undefined, 'int.penn.mag'); const a = k.art[k.art.length - 1]; if (a) a.text = LEAFLETS[(((rr * 2 + cc + Math.floor(x)) % LEAFLETS.length) + LEAFLETS.length) % LEAFLETS.length]; } } }
      { for (let q = 0; q < 8; q += k.low ? 2 : 1) k.tube([x - 0.3 + q * 0.085, yC + 1.1, mz0 + 0.78], [x - 0.3 + q * 0.085, yC + 1.6, mz0 + 0.78], 0.005, BRASS, 4); k.slot('ticket_clerk', x, yC, mz0 + 0.1, 0, art.includes('lirr') ? { serves: 'penn_lirr' } : {}); } }
    k.box(t0, yC + 2.3, mz0 + 0.02, t1, yC + 2.75, mz0 + 0.8, tint(M.steel, '#3a3a36'), { collide: true });
    // m09 (oversight: "a blank band reads as greybox"): the whole fascia is lettered, the operator over the middle windows
    // and route boards over the rest, one lit panel per pair of windows
    { const n = Math.max(1, Math.floor((t1 - t0) / 3.2)), mid = Math.floor(n / 2), pitch = (t1 - t0) / n;
      const ROUTES = ['WINDOWS 1 · 2 · COMMUTATION', 'PORT WASHINGTON · GREAT NECK', 'BABYLON · MONTAUK · PATCHOGUE', 'HUNTINGTON · PORT JEFFERSON', 'RONKONKOMA · GREENPORT', 'HEMPSTEAD · WEST HEMPSTEAD', 'FAR ROCKAWAY · LONG BEACH', 'REFUNDS · LOST TICKETS', 'WINDOWS 15 · 16 · RESERVATIONS'];
      for (let q = 0; q < n; q++) {
        if (q === mid) { k.artSlot('sign', t0 + (q + 0.5) * pitch, yC + 2.52, mz0 + 0.81, Math.min(pitch - 0.3, 4), 0.36, 0, 1, undefined, undefined, art); continue; }
        k.artSlot('sign', t0 + (q + 0.5) * pitch, yC + 2.52, mz0 + 0.81, pitch - 0.3, 0.32, 0, 1, undefined, undefined, 'int.penn.litsign_amber');
        k.light(t0 + (q + 0.5) * pitch, yC + 2.25, mz0 + 1.3, [1.0, 0.86, 0.62], 0.45, 'bulb', undefined, undefined, true);   // photoreal pass: warm signage glow spilling on the counter
        const a = k.art[k.art.length - 1]; if (a) a.text = ROUTES[(q - (q > mid ? 1 : 0)) % ROUTES.length];
      } }
    k.marker('shop', (t0 + t1) / 2, yC, mz0 + 1.6, art.includes('lirr') ? 'Long Isle Railway ticket windows' : 'Ambletrak ticket windows');
  }
  // waiting area: rows of benches under the board (the M09 o10 breather), sleepers on two of them
  // photoreal pass (oversight 11:26: "your refs show people sitting on luggage, not benches"): one row of benches stays;
  // rows 2 and 3 become luggage islands with people sitting on their cases, and the sleepers lie on cardboard on the floor
  k.at(yC, () => { for (const sx of [-1, 1]) stationBench(k, { x: bx + sx * 3.0, z: bz + 3.0, yaw: 0 }, 3.2, tint(M.wood, '#6a5038')); });
  k.at(yC, () => { for (let row = 1; row < 3; row++) for (const sx of [-1, 1]) {
    const x = bx + sx * 3.0 + 1.6, z = bz + 3.0 + row * 2.2;   // the middle of where the bench stood
    if ((sx > 0 && row === 1) || (sx < 0 && row === 2)) floorBed(k, x, z); else luggageSits(k, x, z, row * 2 + (sx > 0 ? 1 : 0));
  } });
  k.marker('wait', bx - 3.0, yC + 0.45, bz + 3.0, 'waiting-room bench under the board (catch your breath)');
  // photoreal pass: wire litter baskets between the waiting rows and by the gates, half full, a paper or two on top
  k.at(yC, () => { for (const [wx, wz] of [[bx + 1.6, bz + 4.1], [bx - 4.2, bz + 6.3], [bx + 7.2, bz + 5.2], [mx0 + 8.5, mz1 - 11.2], [mx0 + 26.5, mz1 - 11.2]] as [number, number][]) {
    k.cyl(wx, 0, wz, 0.22, 0.74, tint(M.paintDarkGreen, '#2a3a2c'), 12, { collide: 'cover' }); k.cyl(wx, 0.74, wz, 0.235, 0.03, tint(M.steel, '#4a5048'), 12);
    k.cyl(wx, 0.7, wz, 0.2, 0.01, tint(M.black, '#141210'), 12);
    k.box(wx - 0.08, 0.71, wz - 0.05, wx + 0.06, 0.8, wz + 0.04, tint(M.newsprint, '#d8d0bc'), { occlude: false }); k.box(wx + 0.02, 0.71, wz - 0.1, wx + 0.12, 0.76, wz, tint(M.paper, '#c8281e'), { occlude: false });
  } });
  k.slot('sleeper', bx + 4.6, yC + 0.04, bz + 5.2, Math.PI / 2, { pose: 'lie', tag: 'sleeper', hours: ['22:00', '05:30'], prio: 1 }); k.slot('sleeper', bx - 1.4, yC + 0.04, bz + 7.4, -Math.PI / 2, { pose: 'lie', tag: 'sleeper', hours: ['22:00', '05:30'], prio: 1 });   // stretched out on cardboard on the floor (root = the cardboard top)
  // track gates on the far wall: stair heads down to the platforms, closed off by folding gates at night
  for (let q = 0; q < 3; q++) {
    const gx = mx0 + 4 + q * 9, gz = mz1 - 3.4;
    k.box(gx - 1.6, yC - 0.02, gz - 1.6, gx + 1.6, yC, gz + 3.4, GRIME, { occlude: false });
    k.stair(gx, gz - 1.4, 0, 1, 2.6, yC, yC - 1.9, TERRAZZO, { run: 0.27, rail: 'both', railMat: M.chrome });
    k.box(gx - 1.4, yC - 1.9, gz + 1.0, gx + 1.4, yC - 1.88, gz + 3.3, GRIME, { collide: true });
    k.box(gx - 1.6, yC - 1.9, gz + 3.3, gx + 1.6, yC + 0.3, gz + 3.4, tint(M.black, '#0c0c0c'), { collide: true });   // the dark below
    for (let t = -1.4; t <= 1.4; t += k.low ? 0.28 : 0.14) k.box(gx + t, yC, gz - 1.6, gx + t + 0.02, yC + 2.1, gz - 1.58, M.steel, { occlude: false });   // folding gate
    k.collider({ c: [gx, yC + 1.05, gz - 1.6], h: [1.45, 1.05, 0.05], yaw: 0 });
    for (const sx of [-1.6, 1.6]) k.box(gx + sx - 0.05, yC, gz - 1.6, gx + sx + 0.05, yC + 1.0, gz + 3.4, tint(M.steel, '#6a6a62'), { collide: true });
    k.artSlot('sign', gx, yC + 2.6, gz - 1.62, 2.2, 0.35, 0, -1, undefined, undefined, `int.penn_track_${q}`);   // TRACKS 13·14 / 15·16 / 17·18
  }
  // coin lockers (loc.penn_station_lockers): banks of small steel doors along the west wall, a stash marker, a hiding gap
  for (let q = 0; q < 3; q++) {
    const lz0 = mz0 + 14 + q * 6.0;
    k.box(mx0 + 0.02, yC, lz0, mx0 + 0.55, yC + 1.95, lz0 + 4.2, tint(M.steel, '#7a7e74'), { collide: true });
    if (k.low) k.box(mx0 + 0.55, yC + 0.12, lz0 + 0.05, mx0 + 0.558, yC + 0.44 + 4 * 0.36, lz0 + 0.36 + 11 * 0.345, tint(M.steel, '#8a8e84'), { occlude: false });   // Low: one locker face, the odd red door on it
    for (let row = 0; row < 5; row++) for (let col = 0; col < 12; col++) { const red = r.chance(0.08); if (k.low && !red) continue; k.box(mx0 + 0.55, yC + 0.12 + row * 0.36, lz0 + 0.05 + col * 0.345, mx0 + 0.56, yC + 0.44 + row * 0.36, lz0 + 0.36 + col * 0.345, tint(M.steel, red ? '#a83020' : '#8a8e84'), { occlude: false }); }
    k.artSlot('notice', mx0 + 0.57, yC + 2.15, lz0 + 2.1, 0.8, 0.25, 1, 0);   // LOCKERS 25¢ · 24 HOURS
  }
  k.marker('stash', mx0 + 0.6, yC + 0.9, mz0 + 16.1, 'coin locker 1147 (loc.penn_station_lockers)');
  k.marker('hide', mx0 + 0.6, yC, mz0 + 18.6, 'the gap between two locker banks');
  // hot-dog counter, the shoeshine stand, a payphone bank, the police post
  const hx = mx1 - 3.0, hz = mz0 + 14;
  k.at(yC, () => { G.bb(k, { x: hx, z: hz, yaw: -Math.PI / 2 }, -2.2, 0, -0.45, 2.2, 1.05, 0.45, tint(M.formicaCream, '#c87a2a'), 0.02, { collide: 'cover' }); for (let q = 0; q < 4; q++) G.dinetteChair(k, { x: hx - 1.0, z: hz - 1.5 + q * 1.0, yaw: Math.PI / 2 }, tint(M.vinylOrange, '#b84a20')); });
  k.box(hx + 0.6, yC, hz - 2.4, mx1 - 0.02, yC + 2.6, hz + 2.4, tint(M.enamelWhite, '#e8dcc0'), { collide: true });
  k.artSlot('sign', hx - 0.05, yC + 2.95, hz, 3.0, 0.5, -1, 0, undefined, 'brand.nadines');
  k.light(hx - 0.4, yC + 2.4, hz, [1.0, 0.85, 0.6], 1.4, 'tube');
  k.slot('counterman', hx + 0.3, yC, hz, -Math.PI / 2, { booth: true }); k.marker('shop', hx - 1.4, yC, hz, "Nadine's Infamous hot dogs", { yaw: Math.PI / 2, shop: 'shop.penn_nadine_franks' });
  const shx = mx1 - 1.2, shz = mz0 + 26;
  k.at(yC, () => shoeshineStand(k, shx, shz)); k.light(shx - 0.4, yC + 2.6, shz - 0.3, [1.0, 0.78, 0.5], 1.6, 'bulb', undefined, undefined, true);
  k.artSlot('notice', mx1 - 0.03, yC + 1.55, shz - 1.15, 0.5, 0.36, -1, 0, undefined, undefined, 'int.penn.ratecard'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'SHINE|SHOES 50c|BOOTS 75c|SUEDE 75c'; }
  k.slot('shoeshine', shx - 1.1, yC, shz, Math.PI / 2); k.marker('shop', shx - 1.3, yC, shz, 'shoeshine stand (loc.poole_shine)');
  k.at(yC, () => { for (let q = 0; q < 4; q++) G.wallPayphone(k, { x: mx1 - 0.02, z: mz0 + 33 + q * 1.1, yaw: Math.PI / 2 }, `concourse payphone ${q + 1}`); });
  const pbx = (mx0 + mx1) / 2 + 9, pbz = mz0 + 6;
  k.at(yC, () => G.bb(k, { x: pbx, z: pbz, yaw: 0 }, -0.9, 0, -0.9, 0.9, 2.3, 0.9, tint(M.paintGrey, '#4a5a6a'), 0.03, { collide: true }));
  k.box(pbx - 0.92, yC + 1.2, pbz - 0.92, pbx + 0.92, yC + 1.9, pbz - 0.9, M.glass, { glass: true, occlude: false });
  k.artSlot('sign', pbx, yC + 2.1, pbz - 0.93, 1.2, 0.22, 0, -1, undefined, undefined, 'int.penn_police_post');   // POLICE · TRANSIT AUTHORITY
  k.slot('transit_cop', pbx, yC, pbz - 1.3, 0);
  // porters, holiday strollers, sleepers; posters and the transit dressing kit
  for (let q = 0; q < 3; q++) {   // on open floor: past any bench, kiosk or column in the way
    const x = mx0 + 6 + q * 12; let z = mz0 + 6 + r.range(0, 30); const hit = () => k.colliders.some((c) => c.c[1] + c.h[1] > yC + 0.3 && c.c[1] - c.h[1] < yC + 1.7 && Math.abs(c.c[0] - x) < Math.max(c.h[0], c.yaw ? c.h[2] : 0) + 0.45 && Math.abs(c.c[2] - z) < Math.max(c.h[2], c.yaw ? c.h[0] : 0) + 0.45);
    for (let n = 0; n < 30 && hit(); n++) z += 0.5;
    k.slot('penn_porter', x, yC, z, r.range(0, 6.28));
  }
  for (let q = 0; q < 6; q++) k.slot('commuter', r.range(mx0 + 3, mx1 - 3), yC, r.range(mz0 + 4, mz1 - 6), r.range(0, 6.28));
  // m09 (oversight 17 Dec: "the hall is empty"): seated travellers on the waiting rows (not the sleepers' benches), a queue
  // at the LIRR windows, two at the hot-dog counter, browsers at the concourse newsstand; prio 2-3 so sim can thin them on
  // Low, and the cut set (UI) keeps the hero sightline clear
  k.at(yC, () => {
    for (let row = 0; row < 1; row++) for (const sx of [-1, 1]) {   // the one bench row left (the luggage islands carry their own sit slots)
      const ids = k.benchSlots('traveler', { x: bx + sx * 3.0, z: bz + 3.0 + row * 2.2, yaw: 0 }, 3.2, { prio: row === 0 ? 2 : 3 });
      void ids;
    }
    k.queueSlots('traveler', 'penn_lirr', jx1 + 2.4, mz0 + 1.4, 0, 1, 4, { prio: 2 });
    for (const q of [0, 2]) k.slot('diner', hx - 1.0, 0, hz - 1.5 + q * 1.0, Math.PI / 2, { pose: 'sit', seat: 0.45, prio: 2, hours: ['06:00', '01:00'] });
  });
  // photoreal pass (oversight 11:26): the east wall's posters are big backlit lightboxes (refs 556703/556706); the roll
  // the old poster drew is still drawn so later rolls hold. The car display stands in the open bay between the columns
  for (let z = mz0 + 10; z < mz1 - 6; z += 8) r.pick(S.AMBIENT);   // the rolls the old wall posters drew
  // photoreal pass (oversight v4: "one continuous bright fashion bank, edge to edge, above the shopfronts", ref 556703):
  // the east wall carries a high run of 2 m backlit fashion panels from end to end, broken only over Nadine's counter sign
  fashionBank(k, mx1, yC + 2.22, yC + 3.12, mz0 + 1.2, mz1 - 1.2, [[hz - 2.8, hz + 2.8]]);
  k.at(yC, () => carDisplay(k, 21, 32.5, 0));
  // m09 (oversight: "posters, timetables"): the west wall between the ticket windows and the lockers gets two backlit ad frames
  // and a glazed timetable board
  for (const [z, kind] of [[mz0 + 4.2, 'ad'], [mz0 + 7.4, 'tt'], [mz0 + 10.6, 'ad']] as [number, string][]) {
    if (kind === 'ad') {
      k.box(mx0, yC + 0.9, z - 0.62, mx0 + 0.07, yC + 2.4, z + 0.62, tint(M.steel, '#2a2a28'), { occlude: false });
      k.box(mx0 + 0.07, yC + 0.94, z - 0.58, mx0 + 0.074, yC + 2.36, z + 0.58, tint(M.bulb, '#f4eedc', { e: 0.55 }), { occlude: false });
      k.artSlot('poster', mx0 + 0.076, yC + 1.65, z, 1.04, 1.34, 1, 0, undefined, undefined, 'int.penn.litsign_poster'); { const a = k.art[k.art.length - 1]; if (a) a.text = z < mz0 + 6 ? "MERCY'S|The world's largest store, give or take|sun" : 'KOMODO COLOR|It bites the light|sun'; }
      k.light(mx0 + 0.8, yC + 1.8, z, [1.0, 0.9, 0.74], 1.1, 'bulb', undefined, undefined, true);
    } else {
      k.box(mx0, yC + 1.0, z - 0.75, mx0 + 0.06, yC + 2.1, z + 0.75, tint(M.steel, '#3a3a36'), { occlude: false });
      for (const [dz, t] of [[-0.37, 'LI RAILWAY|LAST TRAINS|BABYLON 1:40A|HUNTINGTON 12:49A|PT WASH 2:10A'], [0.37, 'AMBLETRAK|TO WASHINGTON|METROFLYER|HOURLY 6A-9P|NIGHT HERON 12:05A']] as [number, string][]) {
        k.artSlot('notice', mx0 + 0.062, yC + 1.55, z + dz, 0.68, 1.0, 1, 0, undefined, undefined, 'int.penn.notice'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
    }
  }
  { const pv = k.cur; k.use(main); S.transitFloor(k, [mx0 + 1, yC, mz0 + 2, mx1 - 1, yC + HC, mz1 - 6]); k.use(pv); }
  // information booth under the board's near edge, queue stanchions at the windows, baggage carts, trash cans at the
  // columns, hanging direction signs (art slots), newspaper stacks
  const ibx = bx + 7, ibz = bz - 4;
  k.at(yC, () => { k.cyl(ibx, 0, ibz, 1.3, 1.05, tint(M.formicaCream, '#b8a888'), 16, { collide: true }); k.cyl(ibx, 1.05, ibz, 1.35, 0.05, M.chrome, 16); k.cyl(ibx, 1.1, ibz, 0.05, 1.3, M.chrome, 6); k.cyl(ibx, 2.4, ibz, 0.6, 0.35, tint(M.enamelWhite, '#e8e4d8'), 12); });
  k.artSlot('sign', ibx, yC + 2.58, ibz - 0.61, 1.0, 0.25, 0, -1, undefined, undefined, 'int.penn_information');
  k.slot('info_clerk', ibx, yC, ibz, Math.PI, { booth: true, prio: 1 }); k.marker('service', ibx, yC, ibz - 1.7, 'information booth');
  for (const [t0, t1] of [[mx0 + 1.0, jx0 - 1.8], [jx1 + 1.8, mx1 - 6.0]] as [number, number][]) for (let x = t0 + 0.6; x < t1; x += 1.6) for (const dz of [1.4, 2.6]) { k.cyl(x - 0.4, yC, mz0 + dz, 0.12, 0.02, M.chrome, 8); k.cyl(x - 0.4, yC + 0.02, mz0 + dz, 0.025, 0.95, M.chrome, 6); k.cyl(x + 0.4, yC, mz0 + dz, 0.12, 0.02, M.chrome, 8); k.cyl(x + 0.4, yC + 0.02, mz0 + dz, 0.025, 0.95, M.chrome, 6); k.box(x - 0.4, yC + 0.85, mz0 + dz - 0.015, x + 0.4, yC + 0.92, mz0 + dz + 0.015, tint(M.fabricRust, '#7a1a1a'), { occlude: false }); }
  for (let q = 0; q < 4; q++) { const cx = r.range(mx0 + 4, mx1 - 8), cz = r.range(mz0 + 8, mz1 - 10); k.at(yC, () => { G.bb(k, { x: cx, z: cz, yaw: r.range(0, 3) }, -0.5, 0.35, -0.9, 0.5, 0.42, 0.9, tint(M.steel, '#5a5a52'), 0.01, { collide: 'cover' }); for (const [lx, lz] of [[-0.4, -0.8], [0.4, -0.8], [-0.4, 0.8], [0.4, 0.8]]) k.cyl(cx + lx, 0, cz + lz, 0.08, 0.35, M.rubber, 8); if (r.chance(0.6)) G.bb(k, { x: cx, z: cz + 0.2, yaw: 0 }, -0.35, 0.42, -0.25, 0.35, 0.82, 0.25, tint(M.vinylBrown, r.pick(['#4a2a1a', '#2a3a4a', '#6a5a3a'])), 0.04); }); }
  for (let x = mx0 + 7; x < mx1 - 3; x += 16) for (let z = mz0 + 9; z < mz1 - 4; z += 18) k.at(yC, () => stationBin(k, x + 0.7, z));
  for (const [sx2, sz2, art] of [[jx0 + 2, mz0 + 4, 'int.penn_wayfinding'], [bx - 8, bz + 10, 'int.penn_7th_ave_exit'], [bx + 8, mz1 - 8, 'int.penn_wayfinding']] as [number, number, string][]) { k.box(sx2 - 1.0, yC + 2.6, sz2 - 0.04, sx2 + 1.0, yC + 3.0, sz2 + 0.04, tint(M.black, '#1a1a1a'), { occlude: false }); for (const sx3 of [-0.8, 0.8]) k.tube([sx2 + sx3, yC + 3.0, sz2], [sx2 + sx3, yC + HC, sz2], 0.012, M.steel, 4); k.artSlot('sign', sx2, yC + 2.8, sz2 - 0.05, 1.9, 0.36, 0, -1, undefined, undefined, art); }
  k.at(yC, () => { for (let q = 0; q < 5; q++) G.bb(k, { x: ibx + 1.6 + q * 0.1, z: ibz + 0.6, yaw: r.range(0, 0.4) }, -0.2, q * 0.06, -0.15, 0.2, q * 0.06 + 0.055, 0.15, M.newsprint, 0.003); });
  // density (v2): a retail island between the columns (coffee shop, lunch counter, florist), glass fronts on the long
  // sides, signs above, a solid roof at 2.8 under the eggcrate; low soffit bulkheads around the walls so the hall closes in
  const ix0 = 12.6, ix1 = 23.4, iz0 = mz0 + 32, iz1 = mz0 + 40.5, ih = 2.8;
  k.box(ix0, yC, iz0, ix1, yC + 0.9, iz1, tint(M.terrazzo, '#6a5e52'), { collide: true });
  k.box(ix0, yC + ih, iz0, ix1, yC + ih + 0.25, iz1, tint(M.steel, '#3a3630'), { collide: true });
  for (const [x, w] of [[ix0, 0.15], [ix1 - 0.15, 0.15], [(ix0 + ix1) / 2 - 0.08, 0.16]] as [number, number][]) k.box(x, yC, iz0, x + w, yC + ih, iz1, tint(M.terrazzo, '#6a5e52'), { collide: true });
  for (const [z, nz] of [[iz0, -1], [iz1, 1]] as [number, 1 | -1][]) {
    k.box(ix0, yC + 0.9, Math.min(z, z + nz * 0.02), ix1, yC + 2.3, Math.max(z, z + nz * 0.02), M.glass, { glass: true, occlude: false });
    k.box(ix0, yC + 2.3, Math.min(z, z + nz * 0.04), ix1, yC + ih, Math.max(z, z + nz * 0.04), tint(M.black, '#1a1814'), { occlude: false });
    for (let q = 0; q < 2; q++) {
      const sx = ix0 + (ix1 - ix0) * (0.25 + q * 0.5);
      k.artSlot('sign', sx, yC + 2.55, z + nz * 0.05, 3.6, 0.36, 0, nz, undefined, nz < 0 ? (q ? 'brand.the_commuter_s_counter' : 'brand.chock_nerves') : (q ? 'brand.mr_lucky_s_lunch' : 'brand.nadines'));
      k.light(sx, yC + 2.0, z - nz * 1.2, [1.0, 0.9, 0.7], 0.9, 'tube');
      k.at(yC, () => { for (let w = 0; w < 4; w++) G.bb(k, { x: sx - 1.6 + w * 1.0, z: z - nz * 0.6, yaw: 0 }, -0.35, 0.9, -0.2, 0.35, 1.0, 0.2, tint(M.formicaCream, '#d8c8a0'), 0.01); });   // counters seen through the glass
    }
  }
  k.marker('shop', (ix0 + ix1) / 2, yC, iz0 - 0.8, 'concourse coffee shop (shuttered at night)', { yaw: 0, shop: 'shop.penn_coffee' });
  k.marker('hide', ix1 + 0.5, yC, iz1 - 0.6, 'the corner of the retail island');
  for (const [ax, az, bx2, bz2] of [[mx0, mz0, mx1, mz0 + 1.3], [mx0, mz1 - 1.3, mx1, mz1], [mx0, mz0, mx0 + 1.3, mz1], [mx1 - 1.3, mz0, mx1, mz1]] as number[][]) k.box(ax, yC + 2.9, az, bx2, yC + HC, bz2, PLASTER, { occlude: false });
  k.marker('spawn', bx, yC, mz0 + 4, 'Penn Station concourse');
  k.at(yC, () => k.zone('interior.penn_station_concourse', bx, (mz0 + mz1) / 2, 30, false));   // M09 o9 safe zone (the evade breaks inside)
  // ------------------------------------------------ the 7th Ave passage: level, a stair up halfway, level, the stair hall
  const pz0 = mz1, pzS = 196, pzS1 = pzS + Math.round(2.7 / 0.19) * 0.27, pz1 = PENN_7TH.d0 - 2.6, yU = yC + 2.7;
  const p1 = k.cell('penn_7th_ave_passage', [pass.x0, yC, pz0, pass.x1, yU + 2.8, pz1], -1);
  k.portalRect(main, p1, pass.x0, mz1, pass.x1, mz1, yC, yC + 2.8);
  k.room(pass.x0, pz0, pass.x1, pzS, yC, yC + 2.8, { floor: TERRAZZO, wall: WALLTILE, ceiling: EGGCRATE }, {}, { collide: true, skip: ['z0', 'z1'] });
  // v4: the passage after dark: water streaks from the ceiling joints, tags clustered at the stair and the far end, pools
  k.fillOf(p1, 0.5);
  for (const [wx, nx] of [[pass.x0, 1], [pass.x1, -1]] as [number, number][]) {
    waterStreaks(k, wx, nx, pz0 + 2, pzS - 2, yC + 2.75, k.low ? 1 : 10);
    if (!k.low) for (const [a, b] of [[pzS - 10, pzS - 3], [pz0 + 30, pz0 + 38], [pz0 + 80, pz0 + 88]] as [number, number][]) graffiti(k, 'x', wx, nx, a, b, yC + 0.3, yC + 2.0, 2);
  }
  k.stair(pass.x1 - 0.1 /* the flight's right-hand edge */, pzS, 0, 1, pass.x1 - pass.x0 - 0.2, yC, yU, TERRAZZO, { run: 0.27, rail: 'both', railMat: M.chrome });
  for (const [wx, side] of [[pass.x0, -1], [pass.x1, 1]] as [number, 1 | -1][]) k.wall(wx, pzS, wx, pzS1, yC, yU + 2.8, WALLTILE, side === -1 ? 1 : -1, [], { collide: true });
  k.ceiling(pass.x0, pzS, pass.x1, pzS1, yU + 2.8, EGGCRATE);
  k.room(pass.x0, pzS1, pass.x1, pz1, yU, yU + 2.8, { floor: TERRAZZO, wall: WALLTILE, ceiling: EGGCRATE }, {}, { collide: true, skip: ['z0', 'z1'] });
  // shuttered shopfronts along the passage (night), dead tubes, litter
  for (let z = pz0 + 6; z < pz1 - 4; z += 9) {
    if (z > pzS - 3 && z < pzS1 + 3) continue;
    const y = z < pzS ? yC : yU, wx = r.chance(0.5) ? pass.x0 + 0.02 : pass.x1 - 0.02, sgn = wx < (pass.x0 + pass.x1) / 2 ? 1 : -1;
    k.box(Math.min(wx, wx + sgn * 0.04), y + 0.1, z - 1.6, Math.max(wx, wx + sgn * 0.04), y + 2.4, z + 1.6, tint(M.steel, '#5a5850'), { occlude: false });
    for (let yy = y + 0.2; yy < y + 2.4; yy += k.low ? 0.48 : 0.12) k.box(Math.min(wx, wx + sgn * 0.05), yy, z - 1.6, Math.max(wx, wx + sgn * 0.05), yy + 0.02, z + 1.6, tint(M.steel, '#4a4840'), { occlude: false });
    k.artSlot('sign', wx + sgn * 0.06, y + 2.55, z, 2.4, 0.3, sgn, 0, undefined, r.pick(['brand.chock_nerves', 'brand.the_commuter_s_counter', 'brand.mr_lucky_s_lunch', 'brand.ny_tomes']));
  }
  for (let z = pz0 + 4; z < pz1; z += 7) { const y = z < pzS ? yC : z < pzS1 ? -99 : yU; if (y > -50) P.fluorescent(k, (pass.x0 + pass.x1) / 2, z, y + 2.8, 1.22, 1.3, Math.PI / 2, r.chance(0.3) ? 1 : 0); }
  { const pv = k.cur; k.use(p1); S.transitFloor(k, [pass.x0 + 0.6, yC, pz0 + 1, pass.x1 - 0.6, yC + 2.8, pzS - 1]); k.use(pv); }
  k.marker('hide', pass.x0 + 0.5, yU, pz1 - 1.0, 'dark corner by the 7th Ave stair');
  // ------------------------------------------------ the 7th Ave stair hall: two flights up along -x to the sidewalk kiosk
  const E = PENN_7TH, hx0 = E.s0 - 1.4, hx1 = Math.max(E.s1 + 1.2, pass.x1), hz1 = E.d1 + 0.3;
  const sh = k.cell('penn_7th_ave_stair', [hx0, yU, pz1, hx1, E.y + 3.0, hz1], -1);
  k.portalRect(p1, sh, pass.x0, pz1, pass.x1, pz1, yU, yU + 2.8);
  const rise = E.y - yU, nR = Math.round(rise / 2 / 0.19), fl = nR * 0.27, ym = yU + rise / 2, sc = (E.d0 + E.d1) / 2;
  k.room(hx0, pz1, hx1, E.d0 - 0.1, yU, yU + 2.8, { floor: TERRAZZO, wall: WALLTILE, ceiling: EGGCRATE }, { z0: [{ s0: pass.x0 - hx0, s1: pass.x1 - hx0, y0: yU, y1: yU + 2.8 }], z1: [{ s0: hx1 - E.s1, s1: hx1 - E.s0, y0: yU, y1: yU + 2.8 }] }, { collide: true });
  // bottom of flight 1 at x = E.s1, climbing toward -x; landing; flight 2 continues -x to the street at E.s0
  k.floor(E.s0 - 1.2, E.d0, E.s1 + 1.0, E.d1, yU, TERRAZZO);
  k.stair(E.s1, E.d1, -1, 0, E.d1 - E.d0, yU, ym, TERRAZZO, { run: 0.27, rail: 'both', railMat: M.chrome });
  const lx1 = E.s1 - fl, lx0 = lx1 - 1.2;
  k.box(lx0, ym - 0.3, E.d0, lx1, ym, E.d1, TERRAZZO, { collide: true });
  k.stair(lx0, E.d1, -1, 0, E.d1 - E.d0, ym, E.y, TERRAZZO, { run: 0.27, rail: 'both', railMat: M.chrome });
  for (const [wz, side] of [[E.d0, 1], [E.d1, -1]] as [number, 1 | -1][]) k.wall(E.s1 + 1.0, wz, E.s0 - 1.2, wz, yU, E.y, WALLTILE, side === 1 ? -1 : 1, [], { collide: true });
  k.wall(E.s1 + 1.0, E.d1, E.s1 + 1.0, E.d0, yU, E.y, WALLTILE, 1, [], { collide: true });
  k.wall(E.s0 - 1.2, E.d0, E.s0 - 1.2, E.d1, yU, E.y, WALLTILE, 1, [], { collide: true });
  P.fluorescent(k, E.s1 - 0.6, E.d0 + 0.17, ym + 2.2, 1.22, 1.3, 0);   /* on the side wall: the well is open above it (validator) */ P.fluorescent(k, lx0 - 1.5, sc, E.y - 0.2, 1.22, 1.2, 0);
  k.portalRect(sh, -1, E.s0 - 1.2, E.d0, E.s0 - 1.2 + (lx0 - (E.s0 - 1.2)), E.d0, E.y - 0.1, E.y + 2.5);   // open to the sky over the top flight
  k.artSlot('sign', E.s1 + 0.97, yU + 2.2, sc, 1.6, 0.35, -1, 0, undefined, undefined, 'int.penn_7th_ave_exit');   // 7 AV · 32 ST ↑ STREET
  k.marker('spawn', E.s0 - 0.6, E.y, sc, 'Penn Station 7th Ave exit (sidewalk kiosk)');
  // ground cut-out over the stairwell for the engine (ENGINE_REQUESTS 12): kiosk railings around it, globe lamps
  k.below.push({ kind: 'subway_stair', poly: [[E.s0 - 1.2, E.d0], [E.s1 + 1.0, E.d0], [E.s1 + 1.0, E.d1], [E.s0 - 1.2, E.d1]], open: [E.s0 - 1.2, E.d0, E.s0 - 0.2, E.d1], y: E.y });
  void ind;
  // v2 art pass (pennDress.ts): column ads, blade signs, litter at the walls, luggage and sleepers, a newsstand, gate benches
  dressPenn(k, { yC, HC, mx0, mx1, mz0, mz1, bx, bz, main, p1, plat: ind, mez: k.cells.findIndex((cc) => cc.name === 'penn_ind_mezzanine'), ent,
    pass, pz0, pzS, pzS1, pz1, yU, yp: yC - 4.6, px0: -45, px1: 30, isl0: -17.5, isl1: -12.5,
    mezBox: [jx0 - 3.6, -22, jx1 + 3.6, WALL_T], vest: [door.s0 - 0.3, vz0, door.s1 + 0.3, vz1], island: [ix0, iz0, ix1, iz1] });
  // v3 (oversight): floor wear, phone booths, redcap carts, gate signs, ceiling beams, ducts and stains
  dressPennV3(k, { yC, HC, mx0, mx1, mz0, mz1, bx, bz, main, p1, plat: ind, mez: -1, ent, pass, pz0, pzS, pzS1, pz1, yU, yp: yC - 4.6, px0: -45, px1: 30, isl0: -17.5, isl1: -12.5,
    mezBox: [0, 0, 0, 0], vest: [0, 0, 0, 0], island: [ix0, iz0, ix1, iz1], conn: [(jx0 + jx1) / 2, mz0 + 0.6], gates: [0, 1, 2].map((q) => mx0 + 4 + q * 9) });
  pennCopy(k, 0);   // m09 (oversight 17 Dec): every sign, board and poster gets its copy, drawn in code (lit signs glow)
  k.use(ent);
}

/** IND Eighth Avenue: the mezzanine under the avenue (token booth, turnstiles) and an island platform below (child id). */
function indPlatform(c: GenCtx, ent: number, jx0: number, jx1: number, yC: number) {
  const { k, r } = c;
  const zx0 = -22, zx1 = WALL_T, ix0 = jx0 - 3.6, ix1 = jx1 + 3.6, Hm = 2.8;
  const mez = k.cell('penn_ind_mezzanine', [ix0, yC, zx0, ix1, yC + Hm, zx1], -1);
  k.portalRect(ent, mez, jx0 + 0.4, WALL_T, jx1 - 0.4, WALL_T, yC, yC + 2.5);
  const isl0 = -17.5, isl1 = -12.5, sx = (isl0 + isl1) / 2;
  const sTop = ix0 + 1.2, nR = Math.round(4.6 / 0.19), sLen = nR * 0.27;
  aroundWell([ix0 - 0.06, zx0 - 0.06, ix1 + 0.06, zx1 + 0.06], [sTop, isl0 + 1.0, sTop + sLen, isl1 - 1.0], (a, b, p, q) => k.floor(a, b, p, q, yC, GRIME));   // round the platform stair's well
  k.room(ix0, zx0, ix1, zx1, yC, yC + Hm, { floor: null, wall: IND_TILE, ceiling: tint(M.ceilingPlaster, '#9a968a') }, { z1: [{ s0: ix1 - (jx1 - 0.4), s1: ix1 - (jx0 + 0.4), y0: yC, y1: yC + 2.5 }] }, { collide: true });
  for (const [ax, az, bx, bz, nx, nz] of [[ix0, zx0, ix1, zx0, 0, 1], [ix1, zx0, ix1, zx1, -1, 0], [ix0, zx1, ix0, zx0, 1, 0]] as number[][]) k.quad([ax + nx * 0.005, yC + 1.95, az + nz * 0.005], [bx - ax, 0, bz - az], [0, 0.22, 0], [nx, 0, nz], IND_BAND);
  // token booth and the turnstile line across the mezzanine (free side toward the 8th Ave stair, paid side west)
  const tz = -7.0, tbx = ix1 - 1.6;
  k.box(tbx - 1.0, yC, tz + 0.6, tbx + 1.0, yC + 1.0, tz + 2.2, tint(M.steel, '#5a5a52'), { collide: 'cover' });
  k.box(tbx - 1.0, yC + 1.0, tz + 2.2, tbx + 1.0, yC + 2.3, tz + 2.22, M.glass, { glass: true, occlude: false });
  k.box(tbx - 1.02, yC + 2.3, tz + 0.58, tbx + 1.02, yC + 2.55, tz + 2.24, tint(M.steel, '#4a4a44'), { collide: true });
  k.collider({ c: [tbx, yC + 1.6, tz + 1.4], h: [1.0, 0.7, 0.8], yaw: 0 });
  k.slot('token_clerk', tbx, yC, tz + 1.4, 0, { booth: true }); k.marker('shop', tbx, yC, tz + 2.9, 'IND token booth', { yaw: Math.PI, shop: 'shop.token_booth_penn' });   // facing the booth (-z)
  let lastQ = ix0 + 0.8;
  for (let q = 0; q < 8; q++) {
    const qx = ix0 + 0.8 + q * 1.08; if (qx > tbx - 1.6) break;
    G.bb(k, { x: qx, z: tz, yaw: 0 }, -0.12, yC, -0.4, 0.12, yC + 0.95, 0.4, tint(M.steel, '#8a8a82'), 0.02, { collide: 'cover' });
    k.traversal.push({ kind: 'vault', a: [qx + 0.54, yC, tz + 0.6], b: [qx + 0.54, yC, tz - 0.6], h: 0.95, flags: 2 });
    lastQ = qx;
  }
  // railings close the line: wall to the first turnstile, last turnstile to the booth, booth to the far wall (vaultable)
  for (const [a0, a1] of [[ix0, ix0 + 0.66], [lastQ + 0.14, tbx - 1.0], [tbx + 1.0, ix1]] as [number, number][]) {
    if (a1 - a0 < 0.05) continue;
    k.tube([a0, yC + 1.0, tz], [a1, yC + 1.0, tz], 0.03, M.steel, 6); for (let x = a0 + 0.02; x < a1; x += 0.9) k.tube([x, yC, tz], [x, yC + 1.0, tz], 0.02, M.steel, 5);
    k.collider({ c: [(a0 + a1) / 2, yC + 0.5, tz], h: [(a1 - a0) / 2, 0.5, 0.05], yaw: 0 });
    k.traversal.push({ kind: 'vault', a: [(a0 + a1) / 2, yC, tz + 0.6], b: [(a0 + a1) / 2, yC, tz - 0.6], h: 1.0, flags: 2 });
  }
  // stair down from the paid side onto the island platform (runs -z... along x toward the far end)
  k.portalFloor(mez, -1, sTop, isl0 + 1.0, sTop + sLen, isl1 - 1.0, yC);
  k.stair(sTop, sx - 1.2, 1, 0, 2.4, yC, yC - 4.6, GRIME, { run: 0.27, rail: 'both', railMat: M.steel });
  for (const wz of [isl0 + 1.0, isl1 - 1.0]) k.box(sTop, yC, wz - 0.03, sTop + sLen, yC + 1.0, wz + 0.03, M.steel, { collide: true });
  k.artSlot('sign', ix0 + 0.03, yC + 2.3, (zx0 + zx1) / 2, 2.4, 0.4, 1, 0, undefined, undefined, 'int.penn_ind_tablet');   // 34 ST · PENN STATION (IND blue)
  for (let x = ix0 + 2; x < ix1; x += 4) P.fluorescent(k, x, -4, yC + Hm, 1.22, 1.5, 0, r.chance(0.3) ? 1 : 0);
  for (let x = ix0 + 2; x < ix1; x += 4) P.fluorescent(k, x, -15, yC + Hm, 1.22, 1.4, 0, r.chance(0.3) ? 1 : 0);
  k.at(yC, () => G.wallPayphone(k, { x: ix1 - 0.02, z: -3.0, yaw: Math.PI / 2 }, 'IND payphone'));
  // ------------------------------------------------ the platform (child interior.penn_ind_platform)
  const yp = yC - 4.6, Hp = 3.4, px0 = -45, px1 = 30, tw = 3.0;
  const plat = k.cell('interior.penn_ind_platform', [px0, yp - 1.3, isl0 - tw, px1, yp + Hp, isl1 + tw], -2);
  k.portalRect(mez, plat, sTop, isl0 + 1.0, sTop, isl1 - 1.0, yp, yC);
  k.box(px0, yp - 1.25, isl0, px1, yp, isl1, GRIME, { collide: true });   // the island is solid down to the track bed (no void under the edge)
  k.floor(px0, isl0, px1, isl1, yp, GRIME);
  for (const ez of [isl0, isl1 - 0.3]) k.box(px0, yp + 0.001, ez, px1, yp + 0.004, ez + 0.3, tint(M.plasterYellow, '#d8b830'), { occlude: false });
  for (let x = px0 + 3; x < px1; x += 5) { ibeam(k, x, isl0 + 0.9, yp, yp + Hp); ibeam(k, x, isl1 - 0.9, yp, yp + Hp); }
  k.at(yp, () => { for (let x = px0 + 6; x < px1 - 2; x += 12) if (Math.abs(x - (sTop + sLen)) > 4) P.bench(k, { x, z: sx, yaw: 0 }, 1.8, tint(M.wood, '#5a4430')); });
  const tessT = k.tess; if (k.low) k.tess = 99;   // Low: the track bed runs untessellated (restored before the ceiling)
  for (const side of [-1, 1]) {
    const tz0 = side < 0 ? isl0 - tw : isl1, tz1 = side < 0 ? isl0 : isl1 + tw, ty = yp - 1.2;
    k.box(px0, ty - 0.2, tz0, px1, ty, tz1, tint(M.concrete, '#3a3630'), { collide: true });
    for (let x = px0 + 0.2; x < px1; x += k.low ? 1.2 : 0.6) k.box(x, ty, tz0 + 0.4, x + 0.22, ty + 0.12, tz1 - 0.4, tint(M.wood, '#3a2e22'), { occlude: false });
    for (const rz of [tz0 + 0.75, tz0 + 2.2]) k.box(px0, ty + 0.12, rz - 0.04, px1, ty + 0.27, rz + 0.04, tint(M.steel, '#6a6058'), { occlude: false });
    const r3 = side < 0 ? tz0 + 0.2 : tz1 - 0.2;
    k.box(px0, ty + 0.12, r3 - 0.04, px1, ty + 0.3, r3 + 0.04, tint(M.steel, '#5a5048'), { occlude: false });
    k.box(px0, ty + 0.36, r3 - 0.12, px1, ty + 0.39, r3 + 0.12, tint(M.wood, '#4a3a28'), { occlude: false });
    k.wall(px0, side < 0 ? tz0 : tz1, px1, side < 0 ? tz0 : tz1, ty, yp + Hp, IND_TILE, side < 0 ? 1 : -1, [], { collide: true });
    k.quad([px0, yp + 1.95, (side < 0 ? tz0 : tz1) - side * 0.005], [px1 - px0, 0, 0], [0, 0.22, 0], [0, 0, -side], IND_BAND);
    k.marker('prop', (px0 + px1) / 2, ty + 0.3, r3, 'third rail (600 V DC): touching it kills');
    k.marker('spawn', px0 + 4, ty + 0.2, (tz0 + tz1) / 2, side < 0 ? 'downtown A/C/E track (train arrivals: sim)' : 'uptown A/C/E track (train arrivals: sim)');
    for (let x = px0 + 8; x < px1 - 4; x += 15) k.artSlot('poster', x, yp + 1.5, (side < 0 ? tz0 : tz1) - side * 0.04, 1.1, 1.4, 0, -side, undefined, r.pick(S.AMBIENT));
  }
  k.tess = tessT;
  const well: [number, number, number, number] = [sTop, isl0 + 1.0, sTop + sLen, isl1 - 1.0];   // open round the stair, tiled up to the mezzanine
  aroundWell([px0, isl0 - tw, px1, isl1 + tw], well, (a, b, p, q) => k.ceiling(a, b, p, q, yp + Hp, tint(M.ceilingPlaster, '#8a867a')));
  stairShaft(k, well, yp + Hp, yC, IND_TILE);
  // v4: tag clusters across both track walls, dim work lights along the beds (rails and ties catch light), a signal head
  // with red and green points at each tunnel mouth; the cell's bounce fill cut so the platform tubes pool
  k.fillOf(plat, 0.65);
  for (const [wz, nz] of [[isl0 - tw, 1], [isl1 + tw, -1]] as [number, number][]) {
    for (let x = px0 + 4; x < px1 - 6; x += k.low ? 30 : 9) graffiti(k, 'z', wz, nz, x, x + 6, yp - 0.9, yp + 1.85, k.low ? 1 : 3);
    // (oversight: 'the flattest surface in the station') a second tile band under the IND band, a grime gradient up from
    // the track bed, rust streaks from the ceiling, a red standpipe cabinet every 25 m
    k.quad([px0, yp + 1.62, wz + nz * 0.005], [px1 - px0, 0, 0], [0, 0.06, 0], [0, 0, nz], tint(M.subway, '#2a3a6a'), { tess: 99 });
    k.quad([px0, yp - 0.65, wz + nz * 0.004], [px1 - px0, 0, 0], [0, -0.55, 0], [0, 0, nz], { c: [1, 1, 1], pat: Pat.Smoke, p: 0.55, wear: 0, e: px1 - px0 } as Mat, { glass: true, tess: 99 });
    if (!k.low) waterStreaks(k, wz, nz, px0 + 2, px1 - 2, yp + Hp - 0.05, 12, 'z');
    if (!k.low) for (let x = px0 + 12; x < px1 - 4; x += 25) { const a = Math.min(wz, wz + nz * 0.14), b = Math.max(wz, wz + nz * 0.14);
      k.box(x - 0.3, yp + 0.4, a, x + 0.3, yp + 1.35, b, tint(M.paintRed, '#9a2a22'), { occlude: false });
      k.box(x - 0.24, yp + 0.48, Math.min(wz + nz * 0.141, wz + nz * 0.146), x + 0.24, yp + 1.2, Math.max(wz + nz * 0.141, wz + nz * 0.146), M.glass, { glass: true, occlude: false }); }
    const lz = wz + nz * 1.5; for (let x = px0 + 3; x < px1; x += 10) k.light(x, yp - 0.2, lz, [0.85, 0.82, 0.7], 0.45, 'bulb');
    for (const [ex, dir] of [[px0 + 0.8, 1], [px1 - 0.8, -1]] as [number, number][]) {
      const sz = wz + nz * 0.45, sy = yp - 1.2;
      k.box(ex - 0.04, sy, sz - 0.04, ex + 0.04, sy + 2.2, sz + 0.04, tint(M.steel, '#2a2a26'), { occlude: false });
      k.box(ex - 0.08, sy + 1.8, sz - 0.1, ex + 0.08, sy + 2.3, sz + 0.1, tint(M.black, '#121210'), { occlude: false });
      for (const [yy, c, e] of [[sy + 2.18, '#ff3a2a', [1.0, 0.2, 0.15]], [sy + 1.95, '#3aff6a', [0.2, 1.0, 0.4]]] as [number, string, [number, number, number]][]) {
        k.box(ex + dir * 0.08, yy - 0.035, sz - 0.035, ex + dir * 0.09, yy + 0.035, sz + 0.035, tint(M.bulb, c, { e: 2.0 }), { occlude: false });
        k.light(ex + dir * 0.25, yy, sz, e, 0.18, 'bulb'); }
    }
  }
  const TUNNEL = { c: [0.02, 0.02, 0.02], pat: 0, p: 0, wear: 0 } as never;
  // platform ends: a tiled end wall over the island, black tunnel mouths over the tracks (solid boxes: no sky either way)
  for (const [ex, side] of [[px0, 1], [px1, -1]] as [number, 1 | -1][]) {
    const e0 = side > 0 ? ex : ex - 0.3, e1 = side > 0 ? ex + 0.3 : ex;
    k.box(e0, yp, isl0, e1, yp + Hp, isl1, IND_TILE, { collide: true });
    k.box(side > 0 ? ex - 0.6 : ex, yp - 1.45, isl0 - tw, side > 0 ? ex : ex + 0.6, yp + Hp, isl0, TUNNEL, { collide: true });
    k.box(side > 0 ? ex - 0.6 : ex, yp - 1.45, isl1, side > 0 ? ex : ex + 0.6, yp + Hp, isl1 + tw, TUNNEL, { collide: true });
  }
  for (let x = px0 + 2; x < px1; x += 4) P.fluorescent(k, x, sx, yp + Hp, 1.22, 1.6, 0, r.chance(0.25) ? 1 : 0);
  for (const sz of [isl0 - tw + 0.03, isl1 + tw - 0.03]) k.artSlot('sign', (px0 + px1) / 2, yp + 1.6, sz, 2.4, 0.5, 0, sz < sx ? 1 : -1, undefined, undefined, 'int.penn_ind_tablet');
  k.slot('platform_one', px1 - 12, yp, sx, -Math.PI / 2); k.slot('platform_two', px1 - 13.4, yp, sx + 0.2, Math.PI / 2);   // two people talking, clear of the stair (scenes only: RIZO, the commuter)
  k.marker('wait', px0 + 6, yp + 0.45, sx, 'IND platform bench');
  k.marker('hide', px0 + 1.0, yp, isl1 - 0.6, 'the dark end of the platform');
  S.transitFloor(k, [px0 + 0.4, yp, isl0 + 0.35, px1 - 0.4, yp + Hp, isl1 - 0.35]);
  return plat;
}

/** Leaflets in the ticket-window racks and fare cards inside the glass (invented operators; real places). */
const LEAFLETS = ['AMBLETRAK|NORTHEAST CORRIDOR|TIMETABLE', 'LI RAILWAY|BABYLON BRANCH|WEEKDAYS', 'AMBLETRAK|METROFLYER|RESERVED SEATS', 'LI RAILWAY|PORT WASHINGTON|SCHEDULE', 'AMBLETRAK|NIGHT HERON|SLEEPING CARS', 'LI RAILWAY|HUNTINGTON|PORT JEFFERSON', 'AMBLETRAK|CHICAGO|ST. LOUIS', 'LI RAILWAY|SUMMER|TO THE BEACHES'];
const FARES = ['FARES|NEW HAVEN 6.50|PHILA 7.75|WASH 15.50', 'FARES|BABYLON 2.25|HUNTINGTON 2.60|RONK 3.10', 'FARES|BOSTON 14.00|PROV 12.25|HARTFORD 8.40', 'FARES|PT WASH 1.60|GREAT NECK 1.45|MONTAUK 5.05'];

