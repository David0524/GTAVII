/**
 * Grand Central Terminal, Main Concourse, 1974 (content/interiors.json interior.grand_central_concourse; Phase 1 of
 * docs/interiors/GRAND_CENTRAL_PLAN.md). Built inside the terminal's head house (building 3960, 89 E 42nd St: 91 x 87 m
 * and 46 m tall in the data), entered from the E 42nd St doors. Local frame: x = s along E 42nd St, z = d inward (north).
 *   42nd St doors -> oak-and-bronze vestibules -> the main waiting room (Phase 2: 60 m under a coffered ceiling, five
 *   chandeliers, benches, tall street windows with engine sun shafts) -> the passage, ramping down 1.4 m (tv.gc_ramp) ->
 *   the Main Concourse, 84 x 37 m with an elliptical barrel vault to 38 m: soot-dark sky ceiling (cleaned only in 1996-98)
 *   with gilt stars, bare bulbs along the cornices, three great windows at each end with their catwalks, three more
 *   over the waiting room on the south side.
 *   Centre: the information booth and its four-faced clock (opal dials, hands at the 5:52).
 *   South wall: the ticket windows in bronze grilles, two banks either side of the passage, and the split-flap
 *   departures board over the passage (24 rows of narrative's copy, content/grand_central.json).
 *   North wall: the upper-level track gates 23-34, each with its number plate and a time and destination indicator;
 *   coin lockers on the piers; Gate 30 Shine by gate 30; the redcaps' stand.
 *   East balcony: the Kodger Color Window (giant backlit transparency; our brand, never the real one), reached by the
 *   east stair; west balcony dark (offices). Under the east balcony: Eastbound Cigar & Pipe at the mouth of the
 *   Lexington passage (shuttered for Phase 1) and the stair down to the lower level, where The Commuter's Counter and
 *   Last Train Liquors face its foot. Under the west balcony: the telephone bank. South-east corner: Western Reunion.
 *   Floor kiosks: Trackside News and Platform Flowers.
 * Grade WORN: Penn Central is bankrupt; the marble is grubby and worn into paths, the vault near-black.
 * vs RDR2 (Saint Denis station): a walk-in landmark hall with no load at the door, at true scale; the bar for density
 * is RDR2's station, for light GTA VI's interiors. Sun shafts and volumetrics are engine work (ENGINE_REQUESTS 11).
 */
import { M, Pat, tint, type Mat } from '../../kit/materials';
import type { Kit, Opening } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import { phoneBooth } from '../../kit/dress';
import { clerkStool } from '../../kit/seventies';
import { wornLane } from './pennDress';
import { gcLower, corridorX, RAMP_DOOR } from './gcLower';
import { type GenCtx } from '../common';

const FLOOR = tint(M.marble, '#b8ab96');          // Tennessee marble, grubby
const MARBLE_W = tint(M.marble, '#c8b896');       // Botticino wainscot
const FLOOR_W = tint(M.marble, '#a8987f', { wear: 0.12 });   // the waiting room's floor: waxed, the wear is in the lanes
const BULB27 = tint(M.bulb, '#ffb36a', { e: 4.5 });   // bare 2700K lamps: over the bloom threshold, so they flare and halo
const GLOBE = tint(M.enamelWhite, '#fbe8c8', { e: 1.3 });   // frosted opal globes, lit from inside
const STONE = tint(M.plasterCream, '#b4a284');    // Caen stone (cast) above, smoke-browned
const VAULT = tint(M.plasterBlue, '#32463f');     // the sky ceiling under fifty years of tar
const GILT = tint(M.chrome, '#a8884a');
const BRONZE = tint(M.chrome, '#6a5634');
const BRASS = tint(M.chrome, '#b08a4a');
const IRON = tint(M.paintDarkGreen, '#2a302a');
const DARK = tint(M.black, '#0e0e0c');
const COFFER = tint(M.ceilingPlaster, '#b8a888');

/** narrative's board copy (content/grand_central.json): station names are real geography, times are flavour */
const LINES: Record<string, string[]> = {
  'NEW HAVEN': ['MOUNT VERNON', 'PELHAM', 'NEW ROCHELLE', 'LARCHMONT', 'MAMARONECK', 'HARRISON', 'RYE', 'PORT CHESTER', 'GREENWICH', 'STAMFORD', 'DARIEN', 'NORWALK', 'WESTPORT', 'BRIDGEPORT', 'NEW HAVEN'],
  HARLEM: ['BRONXVILLE', 'SCARSDALE', 'WHITE PLAINS', 'NORTH WHITE PLAINS', 'PLEASANTVILLE', 'CHAPPAQUA', 'MOUNT KISCO', 'KATONAH', 'BREWSTER'],
  HUDSON: ['YONKERS', 'TARRYTOWN', 'OSSINING', 'CROTON-HARMON', 'PEEKSKILL', 'POUGHKEEPSIE'],
};
/** 24 evening departures, 5:02 to 7:40 (the board at dusk); each line ends at its terminal station */
function departures(r: { int(a: number, b: number): number }): { time: string; dest: string; track: number }[] {
  const out: { time: string; dest: string; track: number }[] = []; let m = 17 * 60 + 2;
  const keys = Object.keys(LINES);
  for (let i = 0; i < 24; i++) {
    const line = LINES[keys[i % 3]], dest = line[Math.min(line.length - 1, Math.floor(line.length * 0.45) + r.int(0, Math.ceil(line.length * 0.55) - 1))];
    if (i === 7) { out.push({ time: '5:52', dest: 'STAMFORD', track: 30 }); m = 17 * 60 + 52; continue; }   // Platform Flowers' "FOR THE 5:52"
    out.push({ time: `${Math.floor(m / 60) - 12}:${String(m % 60).padStart(2, '0')}`, dest, track: 15 + r.int(0, 27) });
    m += r.int(3, 9);
  }
  return out;
}

export function genGrandCentral(c: GenCtx) { const k = c.k, t0 = k.tess; k.tess = k.low ? 3.0 : Math.max(t0, 1.5); try { return body(c); } finally { k.tess = t0; } }
function body(c: GenCtx) {
  const { k, unit: u, r } = c;
  const text = (t: string) => { const a = k.art[k.art.length - 1]; if (a) a.text = t; };
  const W = Math.max(60, Math.min(84, u.w)), cx = W / 2;
  // the east end: the building's s axis points west when ux < 0 (the hero frame runs along E 42nd St)
  const eastAt0 = u.ux < 0, ex = (d: number) => (eastAt0 ? d : W - d), eSgn = eastAt0 ? 1 : -1;   // eSgn: +x points away from the east wall
  const yC = -1.4, Z0 = 24, Z1 = 61, ZC = (Z0 + Z1) / 2, SPR = yC + 21, RISE = 17.5, HALF = (Z1 - Z0) / 2, APEX = SPR + RISE;
  k.haze = Math.max(k.haze, 0.012);   // tobacco smoke in a 38 m hall (1974)

  // ------------------------------------------------ the main waiting room (Phase 2): 42nd St doors through bronze-and-oak
  // vestibules into a 60 m hall under a flat coffered ceiling, five big chandeliers, benches in rows (sleepers at night,
  // adults only), tall windows over the street that take engine's sun shafts (BuiltInterior.shafts, lightShaft sunGated)
  const WX0 = Math.max(4, cx - 30), WX1 = Math.min(W - 4, cx + 30), WZ0 = 2.6, WZ1 = 16, WH = 14;   // its street wall and glass stand clear behind exteriors' front (terminal.ts: nothing above 6.7 m nearer than 1.6 m to the building line, 0.5 m below)
  const wait = k.cell('interior.grand_central_waiting_room', [WX0, 0, WZ0, WX1, WH, WZ1], 0); k.fillOf(wait, 0.45, 0.9);
  k.floor(WX0 - 0.06, WZ0 - 0.06, WX1 + 0.06, WZ1 + 0.06, 0, FLOOR_W);
  const vx0 = cx - 6.5, vx1 = cx + 6.5, vz0 = 0.5, vz1 = 4.2, VH = 4.6;
  k.floor(vx0, 0, vx1, WZ0, 0, FLOOR_W);
  const doorsAt = [cx - 4.2, cx, cx + 4.2];
  // v2b (oversight 10 Dec, against period photos of the 42nd St waiting room): bays between pilasters, each a tall arched
  // window in a deep reveal with thin dark-bronze tracery; ashlar above a bold marble wainscot; a heavy entablature under the
  // coffers; big gilt chandeliers hung low; an eared stone surround on the vestibule mouth; slatted oak benches with lamps
  const ASH = tint(M.ashlar, '#b8a486'), MARB = tint(M.marble, '#c8b896', { p: 3 }), DBRONZE = tint(M.chrome, '#3e3020');
  const EB = WH - 1.4;                                               // entablature bottom
  const bayX = [cx - 17.4, cx, cx + 17.4], pilX = [cx - 26.1, cx - 8.7, cx + 8.7, cx + 26.1];   // on the centers of the front's three great arches
  const winR = 3.9, winTop = EB - 0.2, winSpring = winTop - winR, sillOf = (x: number) => (Math.abs(x - cx) < 1 ? VH + 1.4 : 5.2);
  const opsWS: Opening[] = bayX.map((x) => ({ s0: x - winR - WX0, s1: x + winR - WX0, y0: sillOf(x), y1: winTop, depth: 1.2, revealMat: ASH }));
  const wband = (ax: number, az: number, bx: number, bz: number, ops: Opening[]) => { k.wall(ax, az, bx, bz, 0, 3.6, MARB, 1, ops, { collide: true }); k.wall(ax, az, bx, bz, 3.6, WH, ASH, 1, ops, { collide: true }); };
  wband(WX0, WZ0, WX1, WZ0, [...opsWS, { s0: vx0 - WX0, s1: vx1 - WX0, y0: 0, y1: VH, depth: 0.3 }]);
  wband(WX1, WZ1, WX0, WZ1, [{ s0: WX1 - (cx + 5), s1: WX1 - (cx - 5), y0: 0, y1: 5.5, depth: 0.6, revealMat: ASH }]);
  wband(WX1, WZ0, WX1, WZ1, []); wband(WX0, WZ1, WX0, WZ0, []);
  for (const [ax, az, bx, bz, nx, nz] of [[WX0, WZ0, WX1, WZ0, 0, 1], [WX1, WZ1, WX0, WZ1, 0, -1], [WX1, WZ0, WX1, WZ1, -1, 0], [WX0, WZ1, WX0, WZ0, 1, 0]] as number[][]) {
    k.sweep(ax, az, bx, bz, nx, nz, [[0, 3.5], [0.08, 3.54], [0.08, 3.66], [0.03, 3.7], [0, 3.72]], MARB);   // wainscot cap
    // the entablature: architrave in two fasciae, a plain frieze, a dentil band and a cornice on its bed mould
    k.sweep(ax, az, bx, bz, nx, nz, [[0, EB], [0.12, EB], [0.12, EB + 0.25], [0.2, EB + 0.28], [0.2, EB + 0.5], [0.14, EB + 0.55], [0.14, EB + 0.95], [0.3, EB + 1.0], [0.3, EB + 1.08], [0.75, EB + 1.2], [0.85, EB + 1.3], [0.85, WH], [0, WH]], ASH);
    k.sweep(ax, az, bx, bz, nx, nz, [[0.13, EB + 0.72], [0.17, EB + 0.72], [0.17, EB + 0.74], [0.13, EB + 0.74]], GILT);   // a gilt fillet in the frieze
  }
  // pilasters: on the long walls at the bay lines, and on the end walls; a base, a fluted shaft, a gilt capital
  const pilaster = (x: number, z: number, nx: number, nz: number) => {
    const ax = Math.abs(nz) > 0.5 ? 0.55 : 0.2, az = Math.abs(nz) > 0.5 ? 0.2 : 0.55, ox = nx * 0.2, oz = nz * 0.2;
    k.box(x + ox - ax - 0.06, 3.6, z + oz - az - 0.06, x + ox + ax + 0.06, 4.1, z + oz + az + 0.06, MARB, { occlude: false });
    k.box(x + ox - ax, 4.1, z + oz - az, x + ox + ax, EB - 0.55, z + oz + az, ASH, { occlude: false });
    if (!k.low) for (const f of [-0.3, -0.1, 0.1, 0.3]) { const fx = Math.abs(nz) > 0.5 ? f : 0, fz = Math.abs(nz) > 0.5 ? 0 : f; k.box(x + ox + fx - (Math.abs(nz) > 0.5 ? 0.025 : 0) + nx * 0.2, 4.3, z + oz + fz - (Math.abs(nz) > 0.5 ? 0 : 0.025) + nz * 0.2, x + ox + fx + (Math.abs(nz) > 0.5 ? 0.025 : 0.005) + nx * 0.205, EB - 0.75, z + oz + fz + (Math.abs(nz) > 0.5 ? 0.005 : 0.025) + nz * 0.205, tint(ASH, '#9a8a6e'), { occlude: false }); }   // flutes
    k.box(x + ox - ax - 0.1, EB - 0.55, z + oz - az - 0.1, x + ox + ax + 0.1, EB, z + oz + az + 0.1, GILT, { occlude: false });
  };
  for (const x of pilX) { pilaster(x, WZ0, 0, 1); if (Math.abs(x - cx) > 5.5) pilaster(x, WZ1, 0, -1); }
  // the passage mouth on the north wall: an eared marble surround with a cornice and a gilt clock above (v2b)
  { const zf = WZ1 - 0.24, m0 = cx - 5, m1 = cx + 5, SURR = tint(M.marble, '#d0c2a4', { p: 3 });
    for (const [xa, xb] of [[m0 - 0.6, m0], [m1, m1 + 0.6]]) k.box(xa, 0, zf, xb, 5.5, WZ1, SURR, { collide: true });
    k.box(m0 - 0.95, 5.5, zf - 0.02, m1 + 0.95, 6.4, WZ1, SURR, { occlude: false });
    for (const [xa, xb] of [[m0 - 0.95, m0 - 0.6], [m1 + 0.6, m1 + 0.95]]) k.box(xa, 5.1, zf - 0.02, xb, 5.5, WZ1, SURR, { occlude: false });
    k.sweep(m1 + 1.1, zf - 0.02, m0 - 1.1, zf - 0.02, 0, -1, [[0, 6.4], [0.1, 6.46], [0.1, 6.55], [0.36, 6.72], [0.36, 6.8], [0, 6.8]], SURR);
    k.box(m0 - 0.1, 5.32, zf - 0.04, m1 + 0.1, 5.5, zf, GILT, { occlude: false });
    k.box(cx - 0.75, 6.8, zf - 0.12, cx + 0.75, 8.3, WZ1, GILT, { occlude: false });                         // the clock's gilt case, on the wall
    wallClock(k, cx, 7.55, zf - 0.12, 0.6); }
  for (const z of [WZ0 + 4.0, WZ1 - 4.0]) { pilaster(WX0, z, 1, 0); pilaster(WX1, z, -1, 0); }
  // coffered ceiling: a gilt-edged grid of beams every 4 m
  k.ceiling(WX0 - 0.06, WZ0 - 0.06, WX1 + 0.06, WZ1 + 0.06, WH, COFFER);
  for (let x = WX0 + 4; x < WX1 - 0.5; x += 4) k.box(x - 0.25, WH - 0.6, WZ0 + 0.85, x + 0.25, WH, WZ1 - 0.85, COFFER, { occlude: false });
  for (let z = WZ0 + 4; z < WZ1 - 0.5; z += 4) k.box(WX0 + 0.85, WH - 0.6, z - 0.25, WX1 - 0.85, WH, z + 0.25, COFFER, { occlude: false });
  // the street windows: tall arched openings, stone spandrels over the arch, a curved soffit, dark-bronze tracery
  const SEG = k.low ? 8 : 16, gz = WZ0 - 1.0;
  for (const x of bayX) {
    const y0 = sillOf(x);
    k.portal(wait, -1, [[x + winR, y0, WZ0], [x - winR, y0, WZ0], [x - winR, winTop, WZ0], [x + winR, winTop, WZ0]]);
    k.box(x - winR, y0, gz - 0.01, x + winR, winTop, gz + 0.01, M.glass, { glass: true, occlude: false });
    archInfill(k, x, winSpring, winR, WZ0, gz, SEG, ASH);
    const arcY = (dx: number) => winSpring + Math.sqrt(Math.max(0, winR * winR - dx * dx));
    for (const f of [-0.6, -0.2, 0.2, 0.6]) { const dx = f * winR; k.box(x + dx - 0.04, y0, gz + 0.02, x + dx + 0.04, arcY(dx) - 0.02, gz + 0.1, DBRONZE, { occlude: false }); }   // mullions
    for (let y = y0 + 1.5; y < winSpring - 0.2; y += 1.5) k.box(x - winR, y - 0.03, gz + 0.02, x + winR, y + 0.03, gz + 0.09, DBRONZE, { occlude: false });
    k.box(x - winR, winSpring - 0.06, gz + 0.02, x + winR, winSpring + 0.06, gz + 0.11, DBRONZE, { occlude: false });   // the transom at the spring
    for (let q = 0; q < SEG; q++) { const a0 = Math.PI * (q / SEG), a1 = Math.PI * ((q + 1) / SEG); k.tube([x + Math.cos(a0) * (winR - 0.06), winSpring + Math.sin(a0) * (winR - 0.06), gz + 0.06], [x + Math.cos(a1) * (winR - 0.06), winSpring + Math.sin(a1) * (winR - 0.06), gz + 0.06], 0.04, DBRONZE, 4); }   // the arch rim
    if (!k.low) for (const a of [0.2, 0.4, 0.6, 0.8]) { const t = Math.PI * a; k.tube([x, winSpring, gz + 0.06], [x + Math.cos(t) * (winR - 0.08), winSpring + Math.sin(t) * (winR - 0.08), gz + 0.06], 0.025, DBRONZE, 4); }   // the fan
    k.box(x - winR - 0.35, y0 - 0.35, WZ0, x + winR + 0.35, y0, WZ0 + 0.4, MARB, { occlude: false });   // sill
    const sl = Math.cos(35 * Math.PI / 180), sd = -Math.sin(35 * Math.PI / 180);
    k.shafts.push({ cell: wait, from: [x, (y0 + winTop) / 2, WZ0], normal: [0, 0, 1], dir: [0, sd, sl], length: 18, box: [winR * 2, winTop - y0], color: [1.0, 0.9, 0.74], density: 0.045, sunGated: true });
  }
  // five chandeliers down the middle: three tiers of gilt rings of bare bulbs, about 6.5 m across, hung low
  for (let q = 0; q < 5; q++) bigChandelier(k, cx - 24 + q * 12, 8.65, WH);
  // the floor (oversight v2b polish: "clean, uniform cream"): waxed marble with a soft reflection of each chandelier, worn
  // matte lanes from the street doors up the centre aisle to the passage, along the aisles between the bench rows, and
  // scuffed patches where feet rest in front of the seats (shader decals in the glass pass: no hard edges)
  if (!k.low) for (let q = 0; q < 5; q++) { const gx = cx - 24 + q * 12, gz = 8.65, R = 3.0; k.quad([gx - R, 0.009, gz - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Glint, p: R, wear: 0.1 }, { glass: true, tess: 99, uv0: [-R, -R] }); }
  for (const d of doorsAt) wornLane(k, d, WZ0 + 0.3, cx + (d - cx) * 0.35, vz1 + 1.2, 1.5, 0);
  wornLane(k, cx, vz1 + 0.6, cx, WZ1 - 0.4, k.low ? 2.6 : 3.0, 0);
  for (const z of k.low ? [8.8, 11.8] : [5.6, 8.8, 11.8, 14.9]) for (const [xa, xb] of [[WX0 + 1.8, cx - 2.6], [cx + 2.6, WX1 - 1.8]]) wornLane(k, xa, z, xb, z, z === 8.8 ? 1.4 : 1.15, 0);
  if (!k.low) for (let q = 0; q < 30; q++) {   // scuffs at the seat fronts
    const side = r.chance(0.5) ? -1 : 1, row = [7.2, 10.4, 13.2][r.int(0, 2)], x = r.chance(0.5) ? r.range(WX0 + 3, cx - 4) : r.range(cx + 4, WX1 - 3), z = row + side * 0.82, L = r.range(1.0, 2.4);
    wornLane(k, x - L / 2, z, x + L / 2, z + r.range(-0.15, 0.15), r.range(0.6, 0.9), 0);
  }
  // benches: slatted oak, back to back, bronze arm dividers, bronze lamp standards at the row ends (sleepers after midnight)
  for (const [x0, x1] of [[WX0 + 2.5, cx - 3.0], [cx + 3.0, WX1 - 2.5]]) for (const z of [7.2, 10.4, 13.2]) {
    for (let x = x0; x + 5.6 <= x1; x += 6.4) {
      hallBench(k, x, x + 5.6, z);
      k.at(0, () => { k.benchSlots('commuter', { x: x + 5.6, z: z - 0.32, yaw: Math.PI }, 5.6, { hours: ['06:00', '23:00'] }); k.benchSlots('commuter', { x, z: z + 0.32, yaw: 0 }, 5.6, { hours: ['06:00', '23:00'] }); });
      if (r.chance(0.35)) k.slot('sleeper', x + 2.8, 0.47, z + 0.32, Math.PI / 2, { pose: 'lie', hours: ['00:30', '05:30'] });   // on the seat (root = its top)
    }
    for (const lx of k.low ? [x0 < cx ? x0 - 0.5 : x1 + 0.5] : [x0 - 0.5, x1 + 0.5]) lampStandard(k, lx, z);   // Low: the outer ends only
  }
  // the vestibule: an oak-and-bronze box inside the street wall, its mouth to the hall
  const vest = k.cell('gc_42nd_vestibule', [vx0, 0, vz0, vx1, VH, vz1], 0);
  const OAK = tint(M.woodDark, '#5a3a22');
  k.room(vx0, vz0, vx1, vz1, 0, VH, { floor: null, wall: OAK, ceiling: COFFER }, { z0: doorsAt.map((d) => ({ s0: d - 1.5 - vx0, s1: d + 1.5 - vx0, y0: 0, y1: 3.6 })), z1: [{ s0: 1.5, s1: 11.5, y0: 0, y1: 3.8 }] }, { collide: true });
  for (const x of [vx0, vx1]) k.box(x - 0.12, 0, vz0, x + 0.12, VH + 0.3, vz1 + 0.12, OAK, { collide: true });   // its sides, seen from the hall
  k.box(vx0 - 0.12, 3.8, vz1, vx1 + 0.12, VH + 0.3, vz1 + 0.12, OAK, { occlude: false }); k.box(vx0 - 0.12, VH, vz0, vx1 + 0.12, VH + 0.3, vz1 + 0.12, OAK, { occlude: false });
  for (const x of [vx0 + 1.5 - 0.12, vx1 - 1.5]) k.box(x, 0, vz1, x + 0.12, 3.8, vz1 + 0.12, OAK, { collide: true });
  k.box(vx0 + 1.5, 3.62, vz1 + 0.12, vx1 - 1.5, 3.8, vz1 + 0.16, BRONZE, { occlude: false });
  // the mouth's eared stone surround: jambs, a lintel whose ears run past them, a cornice on top (v2b)
  { const zf = vz1 + 0.12, m0 = vx0 + 1.5, m1 = vx1 - 1.5, SURR = tint(M.marble, '#d0c2a4', { p: 3 });
    for (const [xa, xb] of [[m0 - 0.55, m0], [m1, m1 + 0.55]]) k.box(xa, 0, zf, xb, 3.8, zf + 0.22, SURR, { collide: true });
    k.box(m0 - 0.85, 3.8, zf, m1 + 0.85, 4.55, zf + 0.24, SURR, { occlude: false });                     // lintel with ears
    for (const [xa, xb] of [[m0 - 0.85, m0 - 0.55], [m1 + 0.55, m1 + 0.85]]) k.box(xa, 3.45, zf, xb, 3.8, zf + 0.24, SURR, { occlude: false });   // the ears' drop
    k.sweep(m0 - 1.0, zf + 0.24, m1 + 1.0, zf + 0.24, 0, 1, [[0, 4.55], [0.1, 4.6], [0.1, 4.68], [0.32, 4.82], [0.32, 4.9], [0, 4.9]], SURR);
    k.box(m0 - 0.1, 3.65, zf + 0.22, m1 + 0.1, 3.8, zf + 0.26, GILT, { occlude: false }); }
  k.portalRect(vest, wait, vx0 + 1.5, vz1, vx1 - 1.5, vz1, 0, 3.8);
  doorsAt.forEach((d, i) => {
    k.portalRect(vest, -1, d - 1.5, vz0, d + 1.5, vz0, 0, 2.5);
    k.door(`${u.id}:street${i ? `_${i}` : ''}`, d - 1.5, 0, vz0 + 0.05, 1.5, 2.5, 0, -1, { street: i === 1, glazed: true, push: true, cellA: vest, cellB: -1, mat: BRONZE });
    k.door(`${u.id}:street_${i}b`, d + 1.5, 0, vz0 + 0.05, 1.5, 2.5, Math.PI, 1, { glazed: true, push: true, cellA: vest, cellB: -1, mat: BRONZE });
    k.box(d - 1.5, 2.5, vz0, d + 1.5, 2.62, vz0 + 0.12, BRONZE, { occlude: false });   // transom bar
    k.box(d - 1.5, 2.62, vz0 + 0.05, d + 1.5, 3.6, vz0 + 0.07, M.glass, { glass: true, occlude: false });
    for (let q = 1; q < 6; q++) k.box(d - 1.5 + q * 0.5 - 0.02, 2.62, vz0, d - 1.5 + q * 0.5 + 0.02, 3.6, vz0 + 0.12, BRONZE, { occlude: false });   // transom grille
  });
  k.use(vest); for (const x of [cx - 3, cx + 3]) P.globeLight(k, x, 2.1, VH, 2.0); k.use(wait);
  k.marker('prop', cx, 0, (WZ0 + WZ1) / 2, 'the main waiting room');

  // ------------------------------------------------ the passage and its ramp (42nd St level down to the concourse)
  const px0 = cx - 5, px1 = cx + 5, pz0 = WZ1, pz1 = Z0, rz0 = 16.6, rz1 = 23.4, PH = 6.5;
  const pas = k.cell('gc_42nd_passage', [px0, yC, pz0, px1, PH, pz1], 0);
  k.portalRect(wait, pas, px0, WZ1, px1, WZ1, 0, 5.5);
  k.floor(px0, pz0, px1, rz0, 0, FLOOR); k.floor(px0, rz1, px1, pz1, yC, FLOOR);
  rampFloor(k, px0, px1, rz0, rz1, 0, yC, FLOOR);
  for (const [wx, side] of [[px0, -1], [px1, 1]] as [number, 1 | -1][]) {
    k.wall(wx, pz0, wx, pz1, yC, yC + 3.2, MARBLE_W, side, [], { collide: true });
    k.wall(wx, pz0, wx, pz1, yC + 3.2, PH, STONE, side);
    k.box(wx - 0.08, yC + 3.15, pz0, wx + 0.08, yC + 3.3, pz1, MARBLE_W, { occlude: false });   // wainscot cap
    for (const [z0r, z1r] of [[rz0, rz1]]) { const L = z1r - z0r, n = 3; for (let q = 0; q < n; q++) { const za = z0r + (q / n) * L, zb = z0r + ((q + 1) / n) * L, ya = 0.88 + (yC * (za - rz0)) / (rz1 - rz0), yb = 0.88 + (yC * (zb - rz0)) / (rz1 - rz0); k.tube([wx - side * 0.06, ya, za], [wx - side * 0.06, yb, zb], 0.025, BRASS, 8); } }   // handrail down the ramp
  }
  k.ceiling(px0, pz0, px1, pz1, PH, COFFER);
  for (let z = pz0 + 2.5; z < pz1 - 2.6; z += 2.5) k.box(px0, PH - 0.35, z - 0.15, px1, PH, z + 0.15, COFFER, { occlude: false });
  for (let x = px0 + 2.5; x < px1; x += 2.5) k.box(x - 0.15, PH - 0.35, pz0 + 1.0, x + 0.15, PH, pz1 - 0.3, COFFER, { occlude: false });   // stop short of the end walls (their ends showed through the hall's wall)
  k.wall(px1, Z0 - 0.3, px0, Z0 - 0.3, yC + 5.5, PH, STONE, 1);   // the passage's end above the concourse arch (30 cm off the concourse wall's back)
  k.box(px0, yC + 5.3, Z0 - 0.4, px1, yC + 5.5, Z0, STONE, { occlude: false });   // the arch's soffit band
  k.wall(px0, WZ1, px1, WZ1, 5.5, PH, STONE, 1);   // above the hall's mouth, seen from the passage
  for (const z of [18.2, 21.2]) P.chandelier(k, cx, z, PH, 3.2);
  k.marker('prop', cx, yC / 2, (rz0 + rz1) / 2, 'tv.gc_ramp');

  // ------------------------------------------------ the Main Concourse
  const main = k.cell('interior.grand_central_concourse', [0, yC, Z0, W, APEX + 0.5, Z1], 0); k.fillOf(main, 0.4, 0.9);
  k.portalRect(pas, main, px0, Z0, px1, Z0, yC, yC + 5.5);
  k.floor(-0.06, Z0 - 0.06, W + 0.06, Z1 + 0.06, yC, FLOOR);
  // worn paths in the marble: darker lanes from the passage to the gates and round the booth (decals over the floor)
  for (const [ax, az, bx, bz] of [[cx, Z0, cx, Z1], [cx - 14, Z0 + 2, cx - 20, Z1], [cx + 14, Z0 + 2, cx + 20, Z1], [6, ZC, W - 6, ZC]] as number[][]) {
    // a soft lane: three overlapping strips, each a shade darker toward the middle, so the edge fades
    const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
    const seg = (t0: number, t1: number) => { for (const [w, c, dy] of [[2.6, '#b2a590', 0.001], [1.7, '#ab9e89', 0.002], [0.9, '#a69882', 0.003]] as [number, string, number][]) { const mx = ax + (bx - ax) * (t0 + t1) / 2, mz = az + (bz - az) * (t0 + t1) / 2; k.obox(mx, yC + dy / 2, mz, w / 2, dy / 2, (L * (t1 - t0)) / 2, yaw, tint(FLOOR, c), { occlude: false }); } };
    // break the lane round the booth
    const tb = ((cx - ax) * (bx - ax) + (ZC - az) * (bz - az)) / (L * L), db = Math.hypot(ax + (bx - ax) * tb - cx, az + (bz - az) * tb - ZC);
    if (db < 4.2 && tb > 0 && tb < 1) { const h = Math.sqrt(4.2 * 4.2 - db * db) / L; seg(0, tb - h); seg(tb + h, 1); } else seg(0, 1);
  }
  // ---- walls: marble wainscot to 3.6 m, stone above; long walls to the spring line, end walls to the apex (the vault hides
  // the corners above its curve)
  const gates = Array.from({ length: 12 }, (_, i) => 9 + i * 6);
  const winS = [cx - 20, cx, cx + 20];
  const opsS: Opening[] = [
    { s0: px0, s1: px1, y0: yC, y1: yC + 5.5 },
    ...winS.map((x) => ({ s0: x - 5, s1: x + 5, y0: yC + 11, y1: SPR - 0.6, depth: 1.2 })),
  ];
  const banks: [number, number][] = [[13, cx - 7], [cx + 7, W - 13]];   // the bays beyond are the doorways down the two ramps (gcLower.ts)
  const winX = (t0: number, t1: number) => { const n = Math.floor((t1 - t0) / 2); return Array.from({ length: n }, (_, i) => t0 + 1 + i * ((t1 - t0 - 2) / Math.max(1, n - 1))); };
  for (const [t0, t1] of banks) for (const x of winX(t0, t1)) opsS.push({ s0: x - 0.55, s1: x + 0.55, y0: yC + 1.1, y1: yC + 2.3, depth: 0.3 });
  const wrX = ex(4.2); opsS.push({ s0: wrX - 3.0, s1: wrX + 3.0, y0: yC + 1.1, y1: yC + 2.4, depth: 0.3 });
  const opsN: Opening[] = gates.map((x) => ({ s0: W - x - 1.3, s1: W - x + 1.3, y0: yC, y1: yC + 3.2, depth: 0.6 }));   // z1 wall runs x1 -> x0
  for (const e of [1, -1]) { const a = cx + e * RAMP_DOOR.d0, b = cx + e * RAMP_DOOR.d1; opsS.push({ s0: Math.min(a, b), s1: Math.max(a, b), y0: yC, y1: yC + RAMP_DOOR.h }); }
  const stairDownX = ex(3.5), lexZ = [Z0 + 2.2, Z0 + 6.2];
  opsN.push({ s0: W - stairDownX - 2.2, s1: W - stairDownX + 2.2, y0: yC, y1: yC + 3.0 });
  const endWin = [ZC - 11.5, ZC, ZC + 11.5];
  const opsEnd = (x: number): Opening[] => {
    const toS = (z: number) => (x === 0 ? Z1 - z : z - Z0);   // x0 wall runs z1 -> z0, x1 wall z0 -> z1
    const res: Opening[] = endWin.map((z) => { const a = toS(z - 4.5), b = toS(z + 4.5); return { s0: Math.min(a, b), s1: Math.max(a, b), y0: yC + 13, y1: yC + 31, depth: 1.4 }; });
    // balcony arcade: three openings behind the balcony (the balcony corridor), and at floor level the Lexington passage (east)
    for (const z of endWin) { const a = toS(z - 3.6), b = toS(z + 3.6); res.push({ s0: Math.min(a, b), s1: Math.max(a, b), y0: yC + 6.5, y1: yC + 11.5, depth: 1.0 }); }
    if (x === ex(0)) { const a = toS(lexZ[0]), b = toS(lexZ[1]); res.push({ s0: Math.min(a, b), s1: Math.max(a, b), y0: yC, y1: yC + 3.4, depth: 1.0 }); }
    return res;
  };
  const band = (ax: number, az: number, bx: number, bz: number, top: number, ops: Opening[]) => {
    k.wall(ax, az, bx, bz, yC, yC + 3.6, MARBLE_W, 1, ops, { collide: true });
    k.wall(ax, az, bx, bz, yC + 3.6, top, STONE, 1, ops, { collide: true });
  };
  band(0, Z0, W, Z0, SPR, opsS);
  // the ticket clerks' offices behind the windows (and Western Reunion's back counter): dim, warm, a desk lamp glow each
  const offices = [[cx - RAMP_DOOR.d0 + 0.35, px0 - 0.3], [px1 + 0.3, cx + RAMP_DOOR.d0 - 0.35], [wrX - 3.2, wrX + 3.2]].map(([o0, o1], i) => {
    const oc = k.cell(`gc_ticket_office_${i}`, [o0, yC, Z0 - 1.6, o1, yC + 2.8, Z0], 0);
    k.portalRect(main, oc, o1, Z0, o0, Z0, yC + 1.1, yC + 2.4);
    k.room(o0, Z0 - 1.6, o1, Z0 - 0.3, yC, yC + 2.8, { floor: tint(M.lino, '#5a5040'), wall: tint(M.plasterCream, '#8a7a5a'), ceiling: tint(M.ceilingPlaster, '#9a8a6a') }, {}, { collide: true, skip: ['z1'] });
    for (let x = o0 + 2; x < o1 - 1; x += 5) k.light(x, yC + 2.4, Z0 - 0.9, [1, 0.84, 0.6], 0.9, 'bulb');
    k.use(main); return oc;
  }); band(W, Z1, 0, Z1, SPR, opsN);
  band(W, Z0, W, Z1, APEX, opsEnd(W)); band(0, Z1, 0, Z0, APEX, opsEnd(0));
  // wainscot cap and the cornice at the spring line, bare bulbs along it (the concourse's signature string of lamps)
  for (const [ax, az, bx, bz, nx, nz] of [[0, Z0, W, Z0, 0, 1], [W, Z1, 0, Z1, 0, -1], [W, Z0, W, Z1, -1, 0], [0, Z1, 0, Z0, 1, 0]] as number[][]) {
    k.sweep(ax, az, bx, bz, nx, nz, [[0, yC + 3.55], [0.06, yC + 3.58], [0.06, yC + 3.68], [0, yC + 3.72]], MARBLE_W);
    k.sweep(ax, az, bx, bz, nx, nz, [[0, SPR - 1.4], [0.25, SPR - 1.2], [0.25, SPR - 0.9], [0.7, SPR - 0.5], [0.95, SPR - 0.2], [0.95, SPR], [0, SPR]], STONE);
  }
  const bulbStep = k.low ? 2.4 : 1.2;
  for (const [z, nz] of [[Z0, 1], [Z1, -1]] as number[][]) {
    k.box(0, SPR - 0.2, Math.min(z, z + nz * 0.95), W, SPR, Math.max(z, z + nz * 0.95), STONE, { occlude: false });
    if (!k.low) for (let x = 2; x < W - 1; x += bulbStep) k.cyl(x, SPR, z + nz * 0.8, 0.06, 0.12, M.bulb, 6);   // Low: the lamps' light stays, the 140 bulb meshes go
    for (let x = 5; x < W; x += 9.5) k.light(x, SPR - 0.6, z + nz * 4.0, [1.0, 0.82, 0.58], 14, 'bulb');
    for (let x = 6; x < W; x += 12) k.light(x, SPR + 0.6, z + nz * 1.2, [0.95, 0.85, 0.66], 60, 'tube');   // the cornice floods: up into the vault (oversight v1: it read as a void; the soot stays)
  }
  // pilasters between the bays (stone, gilt capitals)
  for (const [z, nz] of [[Z0, 1], [Z1, -1]] as number[][]) for (const x of [cx - 30, cx - 10, cx + 10, cx + 30]) {
    const z0 = nz > 0 ? z : z - 0.5, z1 = nz > 0 ? z + 0.5 : z;
    k.box(x - 0.9, yC + 3.7, z0, x + 0.9, SPR - 1.4, z1, STONE, { occlude: false });
    k.box(x - 1.05, SPR - 2.2, nz > 0 ? z : z - 0.65, x + 1.05, SPR - 1.4, nz > 0 ? z + 0.65 : z, GILT, { occlude: false });
  }
  // ---- the vault: an elliptical barrel from the spring line to the apex, dark, with gilt stars
  const NS = k.low ? 11 : k.ultra ? 36 : 22;
  const arc = (t: number): [number, number] => { const a = Math.PI * (1 - t); return [ZC + HALF * Math.cos(a), SPR + RISE * Math.sin(a)]; };
  for (let i = 0; i < NS; i++) {
    const [za, ya] = arc(i / NS), [zb, yb] = arc((i + 1) / NS), [zm, ym] = arc((i + 0.5) / NS);
    const nzz = -(zm - ZC) / (HALF * HALF), nyy = -(ym - SPR) / (RISE * RISE), nl = Math.hypot(nzz, nyy);
    k.quad([0, ya, za], [W, 0, 0], [0, yb - ya, zb - za], [0, nyy / nl, nzz / nl], VAULT);
  }
  k.collider({ c: [cx, APEX + 0.3, ZC], h: [W / 2, 0.3, HALF], yaw: 0 });
  // the zodiac band and stars: small gilt squares (Low: the bright ones only)
  const nStars = k.low ? 20 : 140;
  for (let i = 0; i < nStars; i++) {
    const t = 0.12 + 0.76 * r.next(), x = 4 + (W - 8) * r.next(), [z, y] = arc(t), s = 0.12 + 0.18 * r.next();
    const a = Math.PI * (1 - t), nz = -Math.cos(a) / HALF, ny = -Math.sin(a) / RISE, nl = Math.hypot(nz, ny), Nz = nz / nl, Ny = ny / nl;
    k.quad([x - s / 2, y + Ny * 0.03 - Nz * s / 2 * 0, z + Nz * 0.03], [s, 0, 0], [0, -Nz * s, Ny * s], [0, Ny, Nz], GILT);
  }
  // the zodiac band: a gilt line along the vault crown at two heights
  for (const t of [0.42, 0.58]) { const [z, y] = arc(t), a = Math.PI * (1 - t), nz = -Math.cos(a) / HALF, ny = -Math.sin(a) / RISE, nl = Math.hypot(nz, ny); k.quad([2, y + (ny / nl) * 0.03, z + (nz / nl) * 0.03], [W - 4, 0, 0], [0, (-nz / nl) * 0.08, (ny / nl) * 0.08], [0, ny / nl, nz / nl], GILT); }

  // ---- windows: the three great windows at each end (with their catwalks) and three over the waiting room (south)
  const glassPane = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => k.box(x0, y0, z0, x1, y1, z1, M.glass, { glass: true, occlude: false });
  for (const xw of [0, W]) {
    const out = xw === 0 ? -1 : 1, gx = xw + out * 1.2;
    for (const z of endWin) {
      k.portal(main, -1, [[xw, yC + 13, z - 4.5], [xw, yC + 13, z + 4.5], [xw, yC + 31, z + 4.5], [xw, yC + 31, z - 4.5]]);
      glassPane(gx - 0.01, yC + 13, z - 4.5, gx + 0.01, yC + 31, z + 4.5);
      for (let q = 1; q < 6; q++) k.box(gx - 0.06, yC + 13, z - 4.5 + q * 1.5 - 0.05, gx + 0.06, yC + 31, z - 4.5 + q * 1.5 + 0.05, IRON, { occlude: false });   // mullions
      for (let y = yC + 15; y < yC + 31; y += 2.2) k.box(gx - 0.06, y - 0.05, z - 4.5, gx + 0.06, y + 0.05, z + 4.5, IRON, { occlude: false });
      for (const y of [yC + 19.3, yC + 25.6]) {   // catwalks inside the glass (the famous walkways between the two skins)
        k.box(xw + out * 0.15, y - 0.06, z - 4.5, xw + out * 1.1, y, z + 4.5, IRON, { occlude: false });
        k.box(xw + out * 0.15, y + 1.0, z - 4.5, xw + out * 0.2, y + 1.04, z + 4.5, IRON, { occlude: false });
      }
      k.light(xw - out * 1.5, yC + 22, z, [0.75, 0.82, 1.0], 0.1, 'window');
    }
  }
  for (const x of winS) {
    k.portal(main, -1, [[x + 5, yC + 11, Z0], [x - 5, yC + 11, Z0], [x - 5, SPR - 0.6, Z0], [x + 5, SPR - 0.6, Z0]]);
    glassPane(x - 5, yC + 11, Z0 - 1.21, x + 5, SPR - 0.6, Z0 - 1.19);
    for (let q = 1; q < 7; q++) k.box(x - 5 + q * (10 / 7) - 0.05, yC + 11, Z0 - 1.26, x - 5 + q * (10 / 7) + 0.05, SPR - 0.6, Z0 - 1.14, IRON, { occlude: false });
    for (let y = yC + 13; y < SPR - 0.6; y += 2.1) k.box(x - 5, y - 0.05, Z0 - 1.26, x + 5, y + 0.05, Z0 - 1.14, IRON, { occlude: false });
    // north twins: blind windows (dark glass over the offices behind), framed and gridded like the south ones
    k.box(x - 5, yC + 11, Z1 - 0.06, x + 5, SPR - 0.6, Z1 - 0.03, tint(M.glass, '#4a4c40'), { occlude: false });   // grimy glass, the offices' lamps faint behind
    k.box(x - 5.35, yC + 10.7, Z1 - 0.35, x + 5.35, yC + 11, Z1, STONE, { occlude: false });   // sill
    for (const sx of [-1, 1]) k.box(x + sx * 5.175 - 0.175, yC + 11, Z1 - 0.3, x + sx * 5.175 + 0.175, SPR - 0.6, Z1, STONE, { occlude: false });   // jambs
    for (let q = 1; q < 7; q++) k.box(x - 5 + q * (10 / 7) - 0.05, yC + 11, Z1 - 0.12, x - 5 + q * (10 / 7) + 0.05, SPR - 0.6, Z1 - 0.06, IRON, { occlude: false });
    for (let y = yC + 13; y < SPR - 0.6; y += 2.1) k.box(x - 5, y - 0.05, Z1 - 0.12, x + 5, y + 0.05, Z1 - 0.06, IRON, { occlude: false });
  }

  // ---- the balconies (at 6.5 m) and their stairs; the Kodger Color Window on the east one
  const BY = yC + 6.5, BD = 8;
  for (const east of [true, false]) {
    const wx = east ? ex(0) : ex(W), inX = east ? eSgn : -eSgn, bx0 = Math.min(wx, wx + inX * BD), bx1 = Math.max(wx, wx + inX * BD);
    k.box(bx0, BY - 0.6, Z0, bx1, BY, Z1, MARBLE_W, { collide: true });
    k.floor(bx0, Z0, bx1, Z1, BY, FLOOR);
    const edge = wx + inX * BD, sw = 11, sz0 = ZC - sw / 2, sz1 = ZC + sw / 2;
    // balustrade along the edge, broken where the stair lands
    for (const [za, zb] of [[Z0, sz0], [sz1, Z1]]) {
      k.box(edge - 0.2, BY, za, edge + 0.2, BY + 0.15, zb, MARBLE_W, { collide: true });
      k.box(edge - 0.25, BY + 0.95, za, edge + 0.25, BY + 1.1, zb, MARBLE_W, { collide: true });
      if (!k.low) for (let z = za + 0.3; z < zb - 0.1; z += 0.3) k.cyl(edge, BY + 0.15, z, 0.07, 0.8, MARBLE_W, 8, { r1: 0.05 });
      else k.box(edge - 0.12, BY + 0.15, za, edge + 0.12, BY + 0.95, zb, MARBLE_W, { occlude: false });   // Low: a solid balustrade
    }
    // the grand stair, from the concourse floor up to the balcony edge
    const n = Math.round(6.5 / 0.19), run = 0.3, L = n * run;
    k.stair(edge + inX * L, inX > 0 ? sz1 : sz0 /* the flight's right-hand edge: with the other one it stood 11 m beside the gap in the balustrade */, -inX, 0, sw, yC, BY, MARBLE_W, { run, rail: 'both', railMat: BRASS });
    for (const z of [sz0 - 0.3, sz1 + 0.3]) { k.box(edge + inX * L - 0.4, yC, z - 0.3, edge + inX * L + 0.4, yC + 1.4, z + 0.3, MARBLE_W, { collide: true }); P.globeLight(k, edge + inX * L, z, yC + 2.3, 0.0); k.cyl(edge + inX * L, yC + 1.4, z, 0.03, 0.55, BRASS, 6); }
    k.light(edge + inX * L, yC + 1.95, ZC, [1, 0.85, 0.62], 2.5, 'bulb');
    // under the balcony: the soffit and a strip of lamps
    for (const z of [Z0 + 6, ZC, Z1 - 6]) P.bareBulb(k, (bx0 + bx1) / 2, z, BY - 0.6, 2.4);
    // balcony arcade lamps
    for (const z of endWin) k.light(wx + inX * 2.5, BY + 3.5, z, [1, 0.84, 0.6], 3.5, 'bulb');
    if (east) {
      // the Kodger Color Window: an 18 x 5.5 m backlit transparency on the balcony's back wall (brand.komodo_color)
      const fx = wx + inX * 0.5;
      k.box(Math.min(wx, fx), BY + 0.6, ZC - 9.4, Math.max(wx, fx), BY + 6.5, ZC + 9.4, DARK, { collide: true });
      k.artSlot('poster', fx + inX * 0.02, BY + 3.55, ZC, 18, 5.5, inX, 0, undefined, 'brand.komodo_color');
      for (let z = ZC - 7.5; z <= ZC + 7.5; z += 5) k.light(fx + inX * 1.2, BY + 3.5, z, [1.0, 0.95, 0.86], 5, 'tube');
      k.marker('prop', fx + inX * 3, BY, ZC, 'the Kodger Color Window (east balcony)');
    } else {
      // dark: offices behind closed doors
      for (const z of endWin) k.box(Math.min(wx, wx + inX * 0.6), BY, z - 1.0, Math.max(wx, wx + inX * 0.6), BY + 2.6, z + 1.0, tint(M.woodDark, '#4a3624'), { collide: true });
    }
  }

  // ---- the information booth and its clock
  infoBooth(k, cx, ZC, yC);
  k.marker('prop', cx + 5, yC, ZC, 'tv.gc_clock_crowd');
  k.marker('hide', cx, yC, ZC - 4.2, 'behind the information booth');

  // ---- ticket windows (south wall), two banks either side of the passage
  const cards = ['int.gc.window_next_window', 'int.gc.window_commutation', 'int.gc.window_information', 'int.gc.window_closed', 'int.gc.window_fare_notice_1', 'int.gc.window_fare_notice_2'];
  let wn = 0;
  for (const [t0, t1] of banks) {
    const z = Z0;
    k.box(t0 - 0.3, yC, z, t1 + 0.3, yC + 1.05, z + 0.55, MARBLE_W, { collide: 'cover' });           // counter
    k.box(t0 - 0.3, yC + 1.05, z, t1 + 0.3, yC + 1.1, z + 0.6, tint(M.marble, '#8a7a62'), { collide: false, occlude: false });
    k.box(t0 - 0.3, yC + 2.3, z, t1 + 0.3, yC + 2.9, z + 0.25, BRONZE, { occlude: false });          // grille cornice
    for (const x of winX(t0, t1)) {
      const card = cards[wn % cards.length];
      for (let q = 0; q <= (k.low ? 2 : 10); q++) k.box(x - 0.55 + q * (1.1 / (k.low ? 2 : 10)) - 0.008, yC + 1.1, z + 0.12, x - 0.55 + q * (1.1 / (k.low ? 2 : 10)) + 0.008, yC + 2.3, z + 0.14, BRONZE, { occlude: false });
      k.box(x - 0.6, yC + 1.1, z + 0.1, x - 0.55, yC + 2.3, z + 0.2, BRONZE, { occlude: false }); k.box(x + 0.55, yC + 1.1, z + 0.1, x + 0.6, yC + 2.3, z + 0.2, BRONZE, { occlude: false });
      k.artSlot('notice', x, yC + 1.45, z + 0.15, 0.35, 0.2, 0, 1, undefined, undefined, card);
      if (card !== 'int.gc.window_closed') { k.use(offices[t0 < cx ? 0 : 1]); k.at(yC, () => { const seat = clerkStool(k, x, z - 0.42, 0); k.slot('ticket_clerk', x, 0, z - 0.42, 0, { hours: ['05:30', '01:30'], serves: `gc_window_${wn}`, pose: 'sit', seat }); }); k.use(main); k.at(yC, () => k.queueSlots('commuter', `gc_window_${wn}`, x, z + 1.2, 0, 1, 3)); }
      wn++;
    }
    for (let x = t0 + 2; x < t1; x += 5) k.light(x, yC + 2.7, z + 0.8, [1, 0.86, 0.66], 1.6, 'tube');
    k.marker('shop', (t0 + t1) / 2, yC, z + 1.8, 'ticket windows');
  }
  // the split-flap departures board over the passage: 3 columns x 8 rows (time, destination, track)
  departuresBoard(k, cx, yC + 6.4, Z0, departures(r), text);
  k.marker('prop', cx, yC + 7.2, Z0 + 0.2, 'tv.gc_board');   // audio anchors the flap clatter here

  // ---- the track gates (north wall)
  gates.forEach((x, i) => {
    const track = 34 - i, z = Z1;
    // the dark gateway beyond, a bronze folding gate half drawn
    k.box(x - 1.3, yC, z + 0.6, x + 1.3, yC + 3.2, z + 0.65, DARK, { occlude: false });
    k.floor(x - 1.3, z, x + 1.3, z + 0.6, yC, FLOOR);
    k.ceiling(x - 1.3, z, x + 1.3, z + 0.6, yC + 3.2, DARK);
    const shut = r.chance(0.35);
    for (let q = 0; q <= (shut ? 12 : 4); q++) { const gx = x - 1.25 + q * (shut ? 2.5 / 12 : 0.12); k.box(gx - 0.012, yC + 0.05, z + 0.25, gx + 0.012, yC + 2.9, z + 0.28, BRONZE, { occlude: false }); }
    if (shut) k.collider({ c: [x, yC + 1.5, z + 0.27], h: [1.3, 1.5, 0.05], yaw: 0 });
    // the gate's indicator: number plate, departure time and destination on a black board above the arch
    k.box(x - 0.95, yC + 3.3, z - 0.06, x + 0.95, yC + 4.25, z, DARK, { occlude: false });
    k.box(x - 1.0, yC + 3.25, z - 0.08, x + 1.0, yC + 3.3, z, BRASS, { occlude: false });
    k.artSlot('sign', x, yC + 4.0, z - 0.07, 0.45, 0.3, 0, -1, undefined, undefined, 'int.gc.gate_plate_blank'); text(`TRACK ${track}`);
    const dep = track === 30 ? { time: '5:52', dest: 'STAMFORD' } : { time: `${5 + Math.floor((i * 7) / 60)}:${String(10 + ((i * 17) % 50)).padStart(2, '0')}`, dest: Object.values(LINES)[i % 3][r.int(2, 5)] };
    k.artSlot('sign', x - 0.72 + 0.2, yC + 3.55, z - 0.07, 0.4, 0.12, 0, -1, undefined, undefined, 'int.gc.slat_time_blank'); text(dep.time);
    k.artSlot('sign', x + 0.25, yC + 3.55, z - 0.07, 1.2, 0.12, 0, -1, undefined, undefined, 'int.gc.slat_blank'); text(dep.dest);
    k.light(x, yC + 4.6, z - 0.6, [1, 0.86, 0.62], 1.4, 'shade');
    k.marker('prop', x, yC, z - 1.0, `gate, track ${track}`);
  });
  // coin lockers on four piers between the gates (stash marker on one)
  [1, 4, 7, 10].forEach((g, i) => {
    const x = (gates[g] + gates[g + 1]) / 2, z = Z1;
    lockerBank(k, x, z, yC);
    k.artSlot('notice', x, yC + 1.95, z - 0.47, 0.3, 0.2, 0, -1, undefined, undefined, 'int.gc.locker_plate');
    if (i === 2) k.marker('stash', x - 0.6, yC + 0.9, z - 0.5, 'Grand Central coin locker');
  });
  // Gate 30 Shine: a raised stand of three chairs on the pier east of gate 30
  { const gi = gates.findIndex((_, i) => 34 - i === 30), x = gates[gi] + eSgn * -3, z = Z1 - 1.1;
    k.box(x - 1.6, yC, z - 0.55, x + 1.6, yC + 0.45, z + 0.55, tint(M.woodDark, '#4a3220'), { collide: 'cover' });
    for (const dx of [-1.0, 0, 1.0]) { k.at(yC + 0.45, () => P.barberChair(k, { x: x + dx, z: z + 0.1, yaw: 0 })); k.box(x + dx - 0.12, yC + 0.45, z - 0.52, x + dx + 0.12, yC + 0.6, z - 0.36, BRASS, { occlude: false }); }   // the customers face the concourse, their shoes on the brass rests
    k.artSlot('sign', x, yC + 2.6, Z1 - 0.02, 1.6, 0.4, 0, -1, undefined, undefined, 'int.gc.sign_gate_shine');
    k.slot('shoeshine', x - 1.0, yC, z - 0.9, Math.PI, { hours: ['06:30', '19:00'] });
    k.marker('shop', x, yC, z - 1.6, 'Gate Thirty Shine', { shop: 'biz.gc_gate_shine' }); }
  // the redcaps' stand, centre north
  { const x = cx, z = Z1 - 2.4;
    k.box(x - 0.5, yC, z - 0.35, x + 0.5, yC + 1.1, z + 0.35, tint(M.woodDark, '#3a2a1a'), { collide: 'cover' });
    k.box(x - 0.55, yC + 1.1, z - 0.4, x + 0.55, yC + 1.14, z + 0.4, BRASS, { occlude: false });
    k.at(yC, () => { G.bb(k, { x: x + 2.0, z, yaw: 0 }, -0.5, 0.15, -0.3, 0.5, 0.25, 0.3, IRON, 0.01); for (const [wx2, wz2] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) k.cyl(x + 2.0 + wx2, 0, z + wz2, 0.075, 0.15, M.rubber, 8); k.tube([x + 2.5, 0.25, z - 0.28], [x + 2.5, 1.0, z - 0.28], 0.015, IRON, 6); k.tube([x + 2.5, 0.25, z + 0.28], [x + 2.5, 1.0, z + 0.28], 0.015, IRON, 6); k.tube([x + 2.5, 1.0, z - 0.28], [x + 2.5, 1.0, z + 0.28], 0.015, IRON, 6); });   // a baggage cart
    for (const dx of [-1.2, 1.2]) k.slot('npc.gc_redcap', x + dx, yC, z - 0.6, Math.PI);
    k.marker('prop', x + 2.0, yC, z, 'tv.gc_redcap_cart'); }

  // ---- kiosks: Trackside News and Platform Flowers
  kiosk(k, cx + eSgn * -15, ZC + 8, yC, 3.2, 1.8, tint(M.paintDarkGreen, '#2e3a2c'), 'int.gc.sign_trackside_news', 2.4, 0.5);
  k.marker('shop', cx + eSgn * -15, yC, ZC + 6.3, 'Trackside News', { shop: 'biz.gc_trackside_news' });
  for (let q = 0; q < 6; q++) k.box(cx + eSgn * -15 - 1.4 + q * 0.47, yC + 0.9, ZC + 7.05, cx + eSgn * -15 - 1.05 + q * 0.47, yC + 1.3, ZC + 7.1, k.wr.pick([M.newsprint, tint(M.paper, '#c84a3a'), tint(M.paper, '#3a6a9a')]), { occlude: false });
  kiosk(k, cx + eSgn * 15, ZC + 8, yC, 2.4, 1.6, tint(M.paintDarkGreen, '#3a4a30'), 'int.gc.sign_platform_flowers', 1.4, 0.4);
  for (let q = 0; q < 7; q++) { const fx = cx + eSgn * 15 - 1.0 + q * 0.33; k.cyl(fx, yC, ZC + 6.9, 0.13, 0.5, tint(M.steel, '#5a5a52'), 8); k.cyl(fx, yC + 0.5, ZC + 6.9, 0.17, 0.25, k.wr.pick([tint(M.fabricRust, '#c83a3a'), tint(M.paper, '#e8d040'), tint(M.paper, '#f0e8e0'), tint(M.fabricOlive, '#5a7a3a')]), 8); }
  k.marker('shop', cx + eSgn * 15, yC, ZC + 6.3, 'Platform Flowers', { shop: 'biz.gc_platform_flowers' });

  // ---- south-east corner: Western Reunion (telegrams)
  { const x = ex(4.2), z = Z0;
    k.box(x - 3.2, yC, z, x + 3.2, yC + 1.1, z + 0.6, tint(M.woodDark, '#4a3424'), { collide: 'cover' });
    k.box(x - 3.0, yC + 1.1, z + 0.02, x + 3.0, yC + 2.4, z + 0.04, M.glass, { glass: true, occlude: false });
    for (let q = 0; q < 4; q++) k.box(x - 2.4 + q * 1.6 - 0.25, yC + 1.1, z + 0.15, x - 2.4 + q * 1.6 + 0.25, yC + 1.12, z + 0.5, M.paper, { occlude: false });   // blank pads on the counter
    k.artSlot('sign', x, yC + 2.8, z + 0.05, 2.6, 0.5, 0, 1, undefined, undefined, 'int.gc.sign_atlas_wire');
    k.use(offices[2]); k.at(yC, () => { const seat = clerkStool(k, x, z - 0.42, 0); k.slot('clerk', x, 0, z - 0.42, 0, { hours: ['07:00', '23:00'], pose: 'sit', seat }); }); k.use(main);
    k.light(x, yC + 2.4, z + 0.9, [1, 0.9, 0.7], 1.2, 'tube');
    k.marker('shop', x, yC, z + 1.6, 'Western Reunion Telegrams', { shop: 'biz.gc_atlas_wire' }); }

  // ---- under the east balcony: the Lexington passage mouth (shuttered) and Eastbound Cigar & Pipe
  { const wx = ex(0), inX = eSgn;
    k.box(Math.min(wx, wx - inX * 1.0), yC, lexZ[0], Math.max(wx, wx - inX * 1.0), yC + 3.4, lexZ[1], tint(M.steel, '#5a5a52'), { collide: true });   // rolling shutter, down for Phase 1
    for (let y = yC + 0.1; y < yC + 3.4; y += 0.12) k.box(wx - inX * 0.02 - 0.01, y, lexZ[0], wx - inX * 0.02 + 0.01, y + 0.02, lexZ[1], tint(M.steel, '#3a3a36'), { occlude: false });
    const cz = Z0 + 10;
    k.box(Math.min(wx, wx + inX * 0.6), yC, cz - 2.2, Math.max(wx, wx + inX * 0.6), yC + 2.2, cz + 2.2, tint(M.woodDark, '#3a2616'), { collide: true });   // back shelves
    for (let y = yC + 0.9; y < yC + 2.1; y += 0.3) k.box(Math.min(wx + inX * 0.6, wx + inX * 0.62), y, cz - 2.0, Math.max(wx + inX * 0.6, wx + inX * 0.62), y + 0.18, cz + 2.0, k.wr.pick([tint(M.paper, '#b8402a'), tint(M.paper, '#d8c890'), tint(M.paper, '#3a5a8a')]), { occlude: false });
    k.at(yC, () => G.bb(k, { x: wx + inX * 2.0, z: cz, yaw: Math.PI / 2 }, -2.0, 0, -0.3, 2.0, 1.05, 0.3, tint(M.woodDark, '#4a3222'), 0.02, { collide: 'cover' }));
    k.box(Math.min(wx + inX * 1.7, wx + inX * 2.3), yC + 1.05, cz - 1.9, Math.max(wx + inX * 1.7, wx + inX * 2.3), yC + 1.08, cz + 1.9, M.glass, { glass: true, occlude: false });
    k.artSlot('sign', wx + inX * 0.04, yC + 2.75, cz, 2.0, 0.45, inX, 0, undefined, undefined, 'int.gc.sign_eastbound_cigar');
    k.slot('counterman', wx + inX * 1.2, yC, cz, eSgn > 0 ? Math.PI / 2 : -Math.PI / 2);
    k.marker('shop', wx + inX * 3.2, yC, cz, 'Eastbound Cigar & Pipe', { shop: 'biz.gc_eastbound_cigar' });
    k.marker('prop', wx + inX * 1.5, yC, (lexZ[0] + lexZ[1]) / 2, 'tv.gc_shuttle_turnstiles'); }

  // ---- under the west balcony: the telephone bank (eight wooden booths)
  { const wx = ex(W), inX = -eSgn;
    for (let q = 0; q < 8; q++) {
      const z = Z0 + 3 + q * 1.0;
      phoneBooth(k, { x: wx + inX * 0.5, z, yaw: inX > 0 ? -Math.PI / 2 : Math.PI / 2 }, 'Grand Central telephone bank');
      k.artSlot('sign', wx + inX * 0.97, yC + 2.08, z, 0.5, 0.15, inX, 0, undefined, undefined, 'int.gc.phone_door');
    } }
  // benches: a few along the north wall piers (the waiting room proper is Phase 2)
  for (const g of [2, 5, 8]) { const x = (gates[g] + gates[g + 1]) / 2; k.at(yC, () => P.bench(k, { x, z: Z1 - 0.7, yaw: Math.PI }, 2.4, tint(M.wood, '#5a4028'))); k.at(yC, () => k.benchSlots('commuter', { x, z: Z1 - 0.7, yaw: Math.PI }, 2.4, { hours: ['06:00', '01:00'] })); }

  // ---- stair down to the lower level (under the east balcony) and its landing: The Commuter's Counter, Last Train Liquors
  const land = lowerLanding(k, main, stairDownX, Z1, yC, eSgn, corridorX(stairDownX, cx));
  gcLower(k, { cx, W, yC, Z0, Z1, main, stairX: stairDownX, landing: land.cell, landZ: land.z });
  for (const e of [1, -1]) { const x = cx + e * (RAMP_DOOR.d0 + RAMP_DOOR.d1) / 2; k.box(x - 1.95, yC + RAMP_DOOR.h, Z0, x + 1.95, yC + RAMP_DOOR.h + 0.3, Z0 + 0.12, BRONZE, { occlude: false }); k.artSlot('sign', x, yC + RAMP_DOOR.h + 0.15, Z0 + 0.13, 3.0, 0.26, 0, 1, undefined, undefined, 'int.gc.ramp_down'); text('LOWER LEVEL TRAINS'); }

  // crowds by hour (rush 07:30-09:30 and 16:30-18:30 are densest): standing slots across the floor
  for (let i = 0; i < (k.low ? 24 : 48); i++) {
    const x = 12 + (W - 24) * r.next(), z = Z0 + 3 + (Z1 - Z0 - 6) * r.next(); if (Math.hypot(x - cx, z - ZC) < 4.5) continue;
    k.slot('npc.gc_commuter', x, yC, z, r.next() * Math.PI * 2, { hours: i % 3 ? ['07:30', '09:30'] : ['16:30', '18:30'] });
  }
  k.patrol('gc_transit_cop', [['booth', cx, ZC - 5], ['gates', cx, Z1 - 3], ['east stair', ex(22), ZC], ['tickets', cx - 12, Z0 + 3], ['west stair', ex(W - 22), ZC]]);
  // cell-level light balance: the hall reads by its lamps and the windows' dusk; no flat fill washes the vault
  k.lampDayOf(main, 0.7);
}

/** Stone over a semicircular arch in a rectangular wall opening (spring height ys, radius R, centre x): the two
 *  spandrels as triangle fans on the wall plane z (facing +z) and the curved soffit back to the glass plane zg. */
function archInfill(k: Kit, x: number, ys: number, R: number, z: number, zg: number, seg: number, mat: Mat) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], top = ys + R;
  const v = (px: number, py: number, pz: number, nx: number, ny: number, nz: number) => { pos.push(px, py, pz); nor.push(nx, ny, nz); col.push(mat.c[0], mat.c[1], mat.c[2]); return pos.length / 3 - 1; };
  for (const side of [-1, 1]) {
    const corner = v(x + side * R, top, z + 0.002, 0, 0, 1);
    for (let q = 0; q < seg / 2; q++) {
      const a0 = side < 0 ? Math.PI - (q / seg) * Math.PI : (q / seg) * Math.PI, a1 = side < 0 ? Math.PI - ((q + 1) / seg) * Math.PI : ((q + 1) / seg) * Math.PI;
      const p0 = v(x + Math.cos(a0) * R, ys + Math.sin(a0) * R, z + 0.002, 0, 0, 1), p1 = v(x + Math.cos(a1) * R, ys + Math.sin(a1) * R, z + 0.002, 0, 0, 1);
      if (side < 0) idx.push(corner, p1, p0); else idx.push(corner, p0, p1);
    }
  }
  k.rawMesh({ positions: pos, normals: nor, colors: col, indices: idx }, 0, 0, 0, 0, 1, mat.pat);
  for (let q = 0; q < seg; q++) {   // the soffit: quads between consecutive arch points, from the wall plane back to the glass
    const a0 = Math.PI * (q / seg), a1 = Math.PI * ((q + 1) / seg), am = (a0 + a1) / 2;
    k.quad([x + Math.cos(a0) * R, ys + Math.sin(a0) * R, z], [Math.cos(a1) * R - Math.cos(a0) * R, Math.sin(a1) * R - Math.sin(a0) * R, 0], [0, 0, zg - z], [-Math.cos(am), -Math.sin(am), 0], mat);
  }
}
/** A waiting-room bench pair: slatted oak seats back to back on cast legs, a panelled high back, bronze arm dividers. */
function hallBench(k: Kit, x0: number, x1: number, z: number) {
  const OAKB = tint(M.wood, '#8a5a32'), OAKD = tint(M.wood, '#6a4224'), L = x1 - x0;
  for (const s of [-1, 1]) {
    const zs = z + s * 0.32;
    if (k.low) k.box(x0, 0.42, zs - 0.21, x1, 0.47, zs + 0.21, OAKB, { collide: true });
    else { for (let q = 0; q < 5; q++) { const za = zs - 0.21 + q * 0.086; k.box(x0, 0.42, za, x1, 0.47, za + 0.07, q % 2 ? OAKB : tint(OAKB, '#93623a'), { occlude: false }); } k.collider({ c: [(x0 + x1) / 2, 0.445, zs], h: [L / 2, 0.025, 0.21], yaw: 0 }); }
    if (!k.low) { k.box(x0, 0.39, zs - 0.21, x1, 0.42, zs - 0.17, OAKD, { occlude: false }); k.box(x0, 0.39, zs + 0.17, x1, 0.42, zs + 0.21, OAKD, { occlude: false }); }   // rails under the slats
    const nd = k.low ? 1 : Math.round(L / 1.4);   // Low: legs and dividers at the ends only
    for (let q = 0; q <= nd; q++) { const ax = x0 + (q / nd) * L;
      k.box(ax - 0.04, 0, zs - 0.18, ax + 0.04, 0.42, zs + 0.18, tint(M.black, '#1e1a16'), { occlude: false });   // cast leg
      k.box(ax - 0.03, 0.47, zs - 0.2, ax + 0.03, 0.72, zs + 0.18, DBR, { occlude: false }); k.box(ax - 0.04, 0.72, zs - 0.22, ax + 0.04, 0.75, zs + 0.2, DBR, { occlude: false }); }   // bronze arm dividers
  }
  k.box(x0, 0, z - 0.06, x1, 1.1, z + 0.06, OAKD, { collide: true });   // the shared back, a panel down to the floor
  if (!k.low) for (const s of [-1, 1]) for (let y = 0.6; y < 1.08; y += 0.12) k.box(x0, y, z + s * 0.06, x1, y + 0.08, z + s * 0.075, OAKB, { occlude: false });   // back slats
  k.box(x0 - 0.04, 1.1, z - 0.09, x1 + 0.04, 1.15, z + 0.09, OAKB, { occlude: false });   // the top rail
}
const DBR = tint(M.chrome, '#3e3020');
/** A bronze lamp standard: a fluted post on a stepped base with a cluster of three globes, lit. */
function lampStandard(k: Kit, x: number, z: number) {
  k.cyl(x, 0, z, 0.22, 0.12, DBR, 12, { collide: true }); k.cyl(x, 0.12, z, 0.14, 0.1, DBR, 12);
  k.cyl(x, 0.22, z, 0.055, 2.2, DBR, 10, { r1: 0.04 });
  // oversight v2b polish: round frosted globes (not drums), each on a short bronze collar
  for (let q = 0; q < (k.low ? 0 : 3); q++) { const a = (q / 3) * Math.PI * 2, gx = x + Math.cos(a) * 0.32, gz = z + Math.sin(a) * 0.32; k.tube([x, 2.3, z], [gx, 2.42, gz], 0.015, DBR, 4); k.cyl(gx, 2.42, gz, 0.045, 0.06, DBR, 8); globe(k, gx, 2.6, gz, 0.13, GLOBE, 12, 6); }
  { const rows = k.low ? 3 : 6, gy = 2.64, bot = gy - 0.15 * Math.cos(Math.PI / rows); k.cyl(x, 2.42, z, 0.05, bot - 2.42 + 0.01, DBR, k.low ? 6 : 8); globe(k, x, gy, z, 0.15, GLOBE, k.low ? 6 : 12, rows); }
  if (!k.low) globe(k, x, 2.6, z, 0.6, HALO(0.1), 14, 7, true);   // the cluster's glow
  k.light(x, 2.5, z, [1, 0.86, 0.62], 1.6, 'bulb');
}
/** A waiting-room chandelier: a long rod, two brass rings of bare bulbs and a bowl, about 2.6 m across. */
function bigChandelier(k: Kit, x: number, z: number, ceil: number) {
  // v2b (oversight: "they read tiny"): about 2.5x, three tiers of gilt rings of bare bulbs, the bottom tier ~5.5 m under the coffers
  const drop = 5.6, y = ceil - drop, segs = k.low ? 10 : 32;
  k.cyl(x, ceil - 0.12, z, 0.5, 0.12, GILT, 16);
  k.cyl(x, y + 1.3, z, 0.05, drop - 1.42, GILT, 8, { top: false });
  k.cyl(x, y - 0.5, z, 0.55, 1.8, GILT, 16, { r1: 0.18 });   // the central bowl and stem
  k.cyl(x, y - 0.8, z, 0.12, 0.3, GILT, 10, { r1: 0.5 });
  for (const [rr, yy, nn] of [[3.2, y, segs], [2.2, y + 0.55, Math.round(segs * 0.75)], [1.2, y + 1.05, Math.round(segs * 0.5)]] as number[][]) {
    const ring: [number, number, number][][] = [];
    const rs = k.low ? 12 : 24;
    for (let a = 0; a <= 1; a++) ring.push(Array.from({ length: rs }, (_, i) => { const t = (i / rs) * Math.PI * 2; return [x + Math.cos(t) * (rr + a * 0.08), yy + a * 0.1, z + Math.sin(t) * (rr + a * 0.08)] as [number, number, number]; }));
    k.loft(ring, GILT);
    for (let i = 0; i < nn; i++) { const t = (i / nn) * Math.PI * 2; k.cyl(x + Math.cos(t) * rr, yy + 0.1, z + Math.sin(t) * rr, 0.06, 0.14, BULB27, 6); }
    if (!k.low) halo(k, (t) => [x + Math.cos(t) * rr, yy + 0.17, z + Math.sin(t) * rr], 0.24, 28, 6, 0.13);   // the ring's glow (Low: on its tri cap, none)
    for (let i = 0; i < (k.low ? 3 : 6); i++) { const t = (i / (k.low ? 3 : 6)) * Math.PI * 2 + 0.3; k.tube([x, y + 0.6, z], [x + Math.cos(t) * rr, yy + 0.04, z + Math.sin(t) * rr], 0.025, GILT, 4); }
  }
  k.light(x, y + 0.3, z, [1.0, 0.76, 0.48], 22, 'bulb');
  k.light(x, y + 1.4, z, [1.0, 0.74, 0.46], 7, 'bulb');   // the top tier washes the coffers above it (oversight v2b polish)
}
/** A lathed sphere (frosted globes): seg around, rows from pole to pole. */
function globe(k: Kit, x: number, y: number, z: number, r: number, mat: Mat, seg: number, rows: number, glass = false) {
  const rings: [number, number, number][][] = [];
  for (let i = 1; i < rows; i++) { const ph = -Math.PI / 2 + (i / rows) * Math.PI, rr = Math.cos(ph) * r, yy = y + Math.sin(ph) * r; rings.push(Array.from({ length: seg }, (_, j) => { const a = (j / seg) * Math.PI * 2; return [x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr] as [number, number, number]; })); }
  k.loft(rings, mat, { capStart: true, capEnd: true, glass });
}
/** A warm 2700K glow (Pat.Halo, glass pass) of the given strength. */
const HALO = (k0: number): Mat => ({ c: [1.0, 0.78, 0.55], pat: Pat.Halo, p: k0, wear: 0 });
/** A halo tube along a closed path (a ring of bulbs): radius r, seg along, sides round. */
function halo(k: Kit, at: (t: number) => [number, number, number], r: number, seg: number, sides: number, k0: number) {
  const rings: [number, number, number][][] = [];
  for (let i = 0; i < sides; i++) { const ph = (i / sides) * Math.PI * 2, ox = Math.cos(ph) * r, oy = Math.sin(ph) * r;
    rings.push(Array.from({ length: seg }, (_, j) => { const t = (j / seg) * Math.PI * 2, [px, py, pz] = at(t), [cx0, , cz0] = at(t + Math.PI), dx = px - cx0, dz = pz - cz0, l = Math.hypot(dx, dz) || 1; return [px + (dx / l) * ox, py + oy, pz + (dz / l) * ox] as [number, number, number]; })); }
  rings.push(rings[0]);
  k.loft(rings, HALO(k0), { glass: true });
}
/** A wall clock facing -z in the plane z: a round gilt bezel, an opal dial with Roman numerals and minute ticks, two hands at 5:52. */
function wallClock(k: Kit, x: number, y: number, z: number, R: number) {
  const seg = k.low ? 16 : 40, ring = (r: number, zz: number) => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, zz] as [number, number, number]; });
  if (!k.low) k.loft([ring(R + 0.1, z), ring(R + 0.1, z - 0.04), ring(R + 0.04, z - 0.07), ring(R, z - 0.04)], GILT, { flip: true });   // the bezel, a rounded gilt ring
  k.loft(k.low ? [ring(0.002, z - 0.03), ring(R, z - 0.03), ring(R, z)] : [ring(0.002, z - 0.03), ring(R, z - 0.03)], tint(M.enamelWhite, '#f2ead6', { e: 0.35 }));   // the opal dial (Low: its rim runs back to the case)
  const zi = z - 0.032, stroke = (ax: number, ay: number, bx: number, by: number, w: number, zz = zi, mat: Mat = DARK) => {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 1e-4) return; const nx = (-dy / L) * w, ny = (dx / L) * w;
    k.quad([ax - nx / 2, ay - ny / 2, zz], [dx, dy, 0], [nx, ny, 0], [0, 0, -1], mat);
  };
  // the dial is seen from -z: its clockwise runs toward -x at the top, so a dial angle a maps to (x - sin a, y + cos a)
  const at = (a: number, r: number) => [x - Math.sin(a) * r, y + Math.cos(a) * r] as [number, number];
  if (!k.low) for (let m = 0; m < 60; m++) { if (m % 5 === 0) continue; const a = (m / 60) * Math.PI * 2, [ax, ay] = at(a, R * 0.86), [bx, by] = at(a, R * 0.92); stroke(ax, ay, bx, by, 0.008); }
  const GL: Record<string, [number, [number, number, number, number][]]> = {   // glyph width, strokes in a unit-height box
    I: [0.22, [[0.11, 0, 0.11, 1]]], V: [0.62, [[0, 1, 0.31, 0], [0.31, 0, 0.62, 1]]], X: [0.62, [[0, 0, 0.62, 1], [0, 1, 0.62, 0]]],
  };
  const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], h = R * 0.15;
  for (let n = 0; n < 12; n++) {
    const a = (n / 12) * Math.PI * 2, [px, py] = at(a, R * 0.72), txt = NUM[n];
    const wsum = [...txt].reduce((s2, ch) => s2 + GL[ch][0], 0) * h + (txt.length - 1) * h * 0.08;
    // upright numerals; the -x side of the world is the dial's right as it is read, so glyphs advance toward -x
    let ox = px + wsum / 2;
    if (!k.low) for (const ch of txt) { const [gw, ss] = GL[ch]; for (const [u0, v0, u1, v1] of ss) stroke(ox - u0 * h, py - h / 2 + v0 * h, ox - u1 * h, py - h / 2 + v1 * h, h * 0.13); ox -= gw * h + h * 0.08; }
    const [ax, ay] = at(a, R * 0.86), [bx, by] = at(a, R * 0.95); stroke(ax, ay, bx, by, 0.02);   // hour bar
  }
  // the hands, tapered (a wide root, a narrow tip) and dark bronze, the minute hand proud of the hour hand
  const hand = (a: number, len: number, w: number, zz: number) => { const [tx, ty] = at(a, len), [bx, by] = at(a + Math.PI, len * 0.18); stroke(bx, by, x + (tx - x) * 0.6, y + (ty - y) * 0.6, w, zz); stroke(x + (tx - x) * 0.55, y + (ty - y) * 0.55, tx, ty, w * 0.45, zz); };
  hand(((5 + 52 / 60) / 12) * Math.PI * 2, R * 0.52, 0.045, z - 0.036);
  hand((52 / 60) * Math.PI * 2, R * 0.8, 0.03, z - 0.04);
  stroke(x - 0.03, y, x + 0.03, y, 0.06, z - 0.042, GILT);   // the centre boss
}

/** A sloped floor quad from (x0..x1, za) at height ya to (.., zb) at yb, with one pitched collider slab. */
function rampFloor(k: Kit, x0: number, x1: number, za: number, zb: number, ya: number, yb: number, mat: Mat) {
  k.quad([x0, ya, za], [x1 - x0, 0, 0], [0, yb - ya, zb - za], [0, 1, 0], mat);
  const L = Math.hypot(zb - za, yb - ya), pitch = Math.atan2(yb - ya, zb - za);
  k.collider({ c: [(x0 + x1) / 2, (ya + yb) / 2 - 0.1 * Math.cos(pitch), (za + zb) / 2], h: [(x1 - x0) / 2, 0.1, L / 2 + 0.05], yaw: 0, pitch });
}

/** The octagonal information booth (marble base, bronze grilles, gilt cornice) and the four-faced clock on its top. */
function infoBooth(k: Kit, x: number, z: number, y0: number) {
  // oversight 10 Dec (v1 board): 10% larger so it reads from 18 m across the hall
  const S = 1.1, R = 3.3, seg = 8, ring = (r: number, y: number) => Array.from({ length: seg }, (_, i) => { const a = (i + 0.5) * (Math.PI * 2 / seg); return [x + Math.cos(a) * r, y, z + Math.sin(a) * r] as [number, number, number]; });
  // base, window band, cornice, cap (lofted octagons: the faces stay flat)
  k.loft([ring(R + 0.05, y0), ring(R + 0.05, y0 + 0.15 * S), ring(R, y0 + 0.15 * S), ring(R, y0 + 1.05 * S), ring(R + 0.08, y0 + 1.05 * S), ring(R + 0.08, y0 + 1.12 * S)], MARBLE_W);
  k.loft([ring(R - 0.15, y0 + 1.12 * S), ring(R - 0.15, y0 + 2.35 * S)], tint(M.paper, '#5a4a30'));   // the clerks' lit interior seen through the grilles
  k.loft([ring(R + 0.1, y0 + 2.35 * S), ring(R + 0.22, y0 + 2.55 * S), ring(R + 0.22, y0 + 2.9 * S), ring(R + 0.05, y0 + 3.0 * S), ring(R - 0.05, y0 + 3.05 * S)], GILT, { capEnd: true });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.cyl(x + Math.cos(a) * (R - 0.25), y0 + 3.05 * S, z + Math.sin(a) * (R - 0.25), 0.025, 0.3 * S + 0.01, BRASS, 6); }   // the rail round the top
  k.loft([ring(R - 0.22, y0 + 3.33 * S), ring(R - 0.28, y0 + 3.37 * S)], BRASS);
  for (let i = 0; i < seg; i++) {
    const a = i * (Math.PI * 2 / seg), cx = x + Math.cos(a) * R * 0.94, cz = z + Math.sin(a) * R * 0.94;
    k.obox(cx, y0 + 1.75 * S, cz, 0.06, 0.62 * S, 0.06, -a, BRONZE);   // posts at the corners... (between faces)
    const fa = a + Math.PI / seg, fx = x + Math.cos(fa) * (R * Math.cos(Math.PI / seg) + 0.02), fz = z + Math.sin(fa) * (R * Math.cos(Math.PI / seg) + 0.02);
    for (let q = -4; q <= 4; q++) { const t = q * 0.2; k.obox(fx - Math.sin(fa) * t, y0 + 1.75 * S, fz + Math.cos(fa) * t, 0.008, 0.6 * S, 0.008, -fa, BRONZE); }
    if (i % 2 === 0) { // the fascia: INFORMATION · TIMETABLES on four faces
      const ax = x + Math.cos(fa) * (R + 0.23), az = z + Math.sin(fa) * (R + 0.23);
      k.artSlot('sign', ax, y0 + 2.72 * S, az, 2.0, 0.3, Math.cos(fa), Math.sin(fa), undefined, undefined, 'int.gc.booth_fascia');
    }
    k.slot('info_clerk', x + Math.cos(fa) * (R - 0.7), y0, z + Math.sin(fa) * (R - 0.7), Math.atan2(Math.cos(fa), Math.sin(fa)), { hours: ['05:30', '01:30'] });
  }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; k.light(x + Math.cos(a) * 1.6, y0 + 2.2 * S, z + Math.sin(a) * 1.6, [1, 0.86, 0.62], 2.2, 'bulb'); }
  for (let i = 0; i < seg; i++) { const fa = (i + 0.5) * (Math.PI * 2 / seg) + Math.PI / seg - Math.PI / seg, fr = R * Math.cos(Math.PI / seg); k.collider({ c: [x + Math.cos(fa) * fr, y0 + 1.5 * S, z + Math.sin(fa) * fr], h: [R * Math.sin(Math.PI / seg) + 0.05, 1.5, 0.12], yaw: -fa - Math.PI / 2 }); }
  // the clock: a brass drum on a pedestal, four opal dials 0.6 m across, a gilt acorn finial
  const cy = y0 + 4.35 * S, seg2 = k.low ? 10 : 20;
  k.cyl(x, y0 + 3.05 * S, z, 0.5 * S, 0.15 * S, BRASS, 16, { r1: 0.36 * S }); k.cyl(x, y0 + 3.2 * S, z, 0.16 * S, 0.7 * S, BRASS, 12, { r1: 0.1 * S });
  const lathe: [number, number][] = [[0.12, -0.45], [0.36, -0.42], [0.42, -0.3], [0.44, 0], [0.42, 0.3], [0.36, 0.42], [0.14, 0.48], [0.06, 0.7]].map(([r, dy]) => [r * S, dy * S] as [number, number]);
  k.loft(lathe.map(([rr, dy]) => Array.from({ length: seg2 }, (_, i) => { const a = (i / seg2) * Math.PI * 2; return [x + Math.cos(a) * rr, cy + dy, z + Math.sin(a) * rr] as [number, number, number]; })), BRASS, { capEnd: true });
  k.cyl(x, cy + 0.7 * S, z, 0.09 * S, 0.22 * S, GILT, 10, { r1: 0.02 });
  for (let i = 0; i < 4; i++) {
    const nx = [1, 0, -1, 0][i], nz = [0, 1, 0, -1][i], dx = x + nx * 0.475, dz = z + nz * 0.475;   // on the 10%-larger drum (0.484)
    k.box(Math.min(dx, dx + nx * 0.02) - Math.abs(nz) * 0.31, cy - 0.31, Math.min(dz, dz + nz * 0.02) - Math.abs(nx) * 0.31, Math.max(dx, dx + nx * 0.02) + Math.abs(nz) * 0.31, cy + 0.31, Math.max(dz, dz + nz * 0.02) + Math.abs(nx) * 0.31, BRASS, { occlude: false });   // bezel
    k.artSlot('sign', dx + nx * 0.025, cy, dz + nz * 0.025, 0.6, 0.6, nx, nz, undefined, undefined, 'int.gc.clock_dial');
    // hands at 5:52 (hour just short of 6, minute at 52), drawn just proud of the dial
    const hx = dx + nx * 0.03, hz = dz + nz * 0.03, tx = -nz, tz = nx;   // tx,tz: the dial's right-hand direction seen from outside
    const mAng = (52 / 60) * Math.PI * 2, hAng = ((5 + 52 / 60) / 12) * Math.PI * 2;
    for (const [ang, len, w] of [[hAng, 0.16, 0.012], [mAng, 0.25, 0.008]] as number[][]) {
      const steps = 6;
      for (let q = 0; q < steps; q++) { const t = (q + 0.5) / steps * len, px = hx + tx * Math.sin(ang) * t, py = cy + Math.cos(ang) * t, pz = hz + tz * Math.sin(ang) * t; k.box(px - w - Math.abs(nx) * 0.004, py - w, pz - w - Math.abs(nz) * 0.004, px + w + Math.abs(nx) * 0.004, py + w, pz + w + Math.abs(nz) * 0.004, DARK, { occlude: false }); }
    }
  }
  k.light(x, cy, z, [1.0, 0.94, 0.8], 1.6, 'bulb');   // the opal dials glow from inside
}

/** The departures board: a black housing with 3 columns of 8 rows of split-flap slats (time 0.4, destination 1.2, track 0.25). */
function departuresBoard(k: Kit, cx: number, y0: number, z: number, rows: { time: string; dest: string; track: number }[], text: (t: string) => void) {
  const colW = 0.4 + 0.04 + 1.2 + 0.04 + 0.25, gap = 0.35, cols = 3, perCol = 8, pitch = 0.15, W = cols * colW + (cols - 1) * gap, H = perCol * pitch + 0.42;
  const x0 = cx - W / 2, zf = z + 0.14;
  k.box(x0 - 0.2, y0 - 0.15, z, x0 + W + 0.2, y0 + H + 0.1, z + 0.12, tint(M.black, '#121210'), { occlude: false });
  k.box(x0 - 0.22, y0 + H - 0.24, z, x0 + W + 0.22, y0 + H + 0.12, z + 0.16, BRONZE, { occlude: false });   // header band
  k.box(x0 - 0.22, y0 - 0.17, z, x0 + W + 0.22, y0 - 0.12, z + 0.16, BRONZE, { occlude: false });
  rows.forEach((row, i) => {
    const col = Math.floor(i / perCol), ri = i % perCol, x = x0 + col * (colW + gap), y = y0 + H - 0.42 - (ri + 0.5) * pitch;
    k.artSlot('sign', x + 0.2, y, zf, 0.4, 0.12, 0, 1, undefined, undefined, 'int.gc.slat_time_blank'); text(row.time);
    k.artSlot('sign', x + 0.44 + 0.6, y, zf, 1.2, 0.12, 0, 1, undefined, undefined, 'int.gc.slat_blank'); text(row.dest);
    k.artSlot('sign', x + 1.68 + 0.125, y, zf, 0.25, 0.12, 0, 1, undefined, undefined, 'int.gc.slat_track_blank'); text(String(row.track));
  });
  for (const dx of [-W / 3, 0, W / 3]) k.light(cx + dx, y0 - 0.6, z + 1.2, [1, 0.92, 0.78], 1.4, 'shade');
}

/** A bank of coin lockers on a pier (3 columns x 5 rows of steel doors, about 2.4 m wide), face toward -z. */
function lockerBank(k: Kit, x: number, z: number, y0: number) {
  const STEEL = tint(M.steel, '#7a7e74');
  k.box(x - 1.25, y0, z - 0.45, x + 1.25, y0 + 1.9, z, STEEL, { collide: true });
  k.box(x - 1.27, y0 + 1.9, z - 0.47, x + 1.27, y0 + 2.1, z, tint(M.steel, '#5a5e56'), { occlude: false });
  if (k.low) return;
  for (let c = 0; c < 6; c++) for (let rr = 0; rr < 5; rr++) {
    const lx = x - 1.2 + c * 0.4 + 0.2, ly = y0 + 0.12 + rr * 0.35 + 0.17;
    k.box(lx - 0.18, ly - 0.155, z - 0.465, lx + 0.18, ly + 0.155, z - 0.45, k.wr.chance(0.04) ? tint(M.steel, '#8a3a2a') : STEEL, { occlude: false });
    k.box(lx + 0.1, ly - 0.03, z - 0.475, lx + 0.14, ly + 0.03, z - 0.465, BRASS, { occlude: false });
  }
}

/** A free-standing kiosk (green-painted steel, a counter on its south face, the sign on its roof facing south). */
function kiosk(k: Kit, x: number, z: number, y0: number, w: number, d: number, mat: Mat, art: string, sw: number, sh: number) {
  k.box(x - w / 2, y0, z - d / 2, x + w / 2, y0 + 0.95, z - d / 2 + 0.5, mat, { collide: 'cover' });   // the counter (front), the vendor stands behind it
  for (const sx of [-1, 1]) k.box(x + sx * w / 2 - 0.05, y0, z - d / 2 + 0.5, x + sx * w / 2 + 0.05, y0 + 0.95, z + d / 2, mat, { collide: true });
  k.box(x - w / 2, y0, z + d / 2 - 0.1, x + w / 2, y0 + 0.95, z + d / 2, mat, { collide: true });
  k.floor(x - w / 2 + 0.05, z - d / 2 + 0.5, x + w / 2 - 0.05, z + d / 2 - 0.1, y0 + 0.02, tint(M.planks, '#5a4a36'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(x + sx * (w / 2 - 0.05) - 0.04, y0 + 0.95, z + sz * (d / 2 - 0.05) - 0.04, x + sx * (w / 2 - 0.05) + 0.04, y0 + 2.3, z + sz * (d / 2 - 0.05) + 0.04, mat, { occlude: false });
  k.box(x - w / 2 - 0.15, y0 + 2.3, z - d / 2 - 0.15, x + w / 2 + 0.15, y0 + 2.4, z + d / 2 + 0.15, mat, { occlude: false });
  k.box(x - w / 2 + 0.1, y0 + 0.95, z + d / 2 - 0.3, x + w / 2 - 0.1, y0 + 2.2, z + d / 2 - 0.1, tint(M.wood, '#5a4430'), { occlude: false });   // back shelving
  k.box(x - w / 2, y0 + 0.95, z + d / 2 - 0.1, x + w / 2, y0 + 2.3, z + d / 2, mat, { occlude: false });
  k.box(x - sw / 2 - 0.05, y0 + 2.4, z - d / 2 - 0.06, x + sw / 2 + 0.05, y0 + 2.4 + sh + 0.1, z - d / 2, tint(M.black, '#1a1a18'), { occlude: false });
  k.artSlot('sign', x, y0 + 2.45 + sh / 2, z - d / 2 - 0.07, sw, sh, 0, -1, undefined, undefined, art);
  k.light(x, y0 + 2.1, z, [1, 0.88, 0.66], 1.2, 'bulb');
  k.slot('vendor', x, y0 + 0.02, z + 0.15, Math.PI, { hours: ['06:00', '23:00'] });   // faces the counter (-z)
}

/** Stair down through the north wall to a small lower-level landing (Phase 1 stops here) with two shopfronts at its foot. */
function lowerLanding(k: Kit, main: number, sx: number, z1: number, yC: number, eSgn: number, cor: [number, number]): { cell: number; z: number } {
  const drop = 4.4, yL = yC - drop, n = Math.round(drop / 0.19), run = 0.3, L = n * run, sw = 3.6;
  const lz0 = z1 + L, lz1 = lz0 + 9, lx0 = Math.min(sx - 2.2, sx - 2.2 + eSgn * 8), lx1 = Math.max(sx + 2.2, sx + 2.2 + eSgn * 8);
  const st = k.cell('gc_lower_stair', [sx - 2.2, yL, z1, sx + 2.2, yC + 3.0, lz0], -1);
  const land = k.cell('gc_lower_landing', [lx0, yL, lz0, lx1, yL + 3.6, lz1], -1);
  k.portalRect(main, st, sx + 2.2, z1, sx - 2.2, z1, yC, yC + 3.0);
  k.portalRect(st, land, sx - 2.2, lz0, sx + 2.2, lz0, yL, yC + 3.0);
  k.use(st);
  k.stair(sx + sw / 2, z1, 0, 1, sw, yC, yL, FLOOR, { run, rail: 'both', railMat: BRASS });
  for (const [wx, side] of [[sx - 2.2, 1], [sx + 2.2, -1]] as [number, 1 | -1][]) { k.wall(wx, z1, wx, lz0, yL, yC + 3.0, MARBLE_W, side, [], { collide: true }); }
  k.ceiling(sx - 2.2, z1, sx + 2.2, lz0, yC + 3.0, COFFER);
  P.globeLight(k, sx, z1 + L * 0.5, yC + 3.0, 2.0);
  k.use(land);
  const TILE = tint(M.subway, '#c8b890');
  k.room(lx0, lz0, lx1, lz1, yL, yL + 3.6, { floor: FLOOR, wall: TILE, ceiling: tint(M.subway, '#d0c4a0') }, { z0: [{ s0: sx - 2.2 - lx0, s1: sx + 2.2 - lx0, y0: yL, y1: yC + 3.0 }, { s0: cor[0] - lx0, s1: cor[1] - lx0, y0: yL, y1: yL + 2.9 }] }, { collide: true });
  // The Commuter's Counter on the far wall, Last Train Liquors on the side wall away from the stair
  const fz = lz1, cxm = (lx0 + lx1) / 2;
  k.box(cxm - 3.2, yL, fz - 1.5, cxm + 3.2, yL + 1.05, fz - 0.9, tint(M.formicaCream, '#c8b890'), { collide: 'cover' });
  for (let q = 0; q < 6; q++) k.at(yL, () => P.stool(k, cxm - 2.5 + q, fz - 1.9));
  k.box(cxm - 3.2, yL + 1.05, fz - 0.12, cxm + 3.2, yL + 2.4, fz - 0.02, tint(M.steel, '#8a8a80'), { occlude: false });
  k.artSlot('sign', cxm, yL + 2.85, fz - 0.03, 3.0, 0.55, 0, -1, undefined, undefined, 'int.gc.sign_commuter_counter');
  k.slot('counterman', cxm, yL, fz - 0.45, Math.PI);
  k.marker('shop', cxm, yL, fz - 2.0, "The Commuter's Counter", { shop: 'biz.gc_commuter_counter' });
  const lwx = eSgn > 0 ? lx1 : lx0, inX = -eSgn, lzc = (lz0 + lz1) / 2;
  k.box(Math.min(lwx, lwx + inX * 0.5), yL, lzc - 1.6, Math.max(lwx, lwx + inX * 0.5), yL + 2.3, lzc + 1.6, tint(M.woodDark, '#3a2616'), { collide: true });
  for (let y = yL + 0.4; y < yL + 2.2; y += 0.42) for (let q = 0; q < 9; q++) k.cyl(lwx + inX * 0.6, y, lzc - 1.4 + q * 0.35, 0.04, 0.3, k.wr.pick([tint(M.glass, '#5a3a1a'), tint(M.glass, '#2a4a2a'), tint(M.glass, '#c8c0a0')]), 6, { glass: true });
  k.artSlot('sign', lwx + inX * 0.03, yL + 2.85, lzc, 2.2, 0.5, inX, 0, undefined, undefined, 'int.gc.sign_last_train_liquor');
  k.marker('shop', lwx + inX * 2, yL, lzc, 'Last Train Liquors', { shop: 'biz.gc_last_train_liquor' });
  for (const x of [cxm - 2, cxm + 2]) P.fluorescent(k, x, (lz0 + lz1) / 2, yL + 3.6, 1.22, 2.0, 0);
  k.use(main); return { cell: land, z: lz0 };
}
