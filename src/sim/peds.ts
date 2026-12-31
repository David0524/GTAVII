/**
 * Pedestrian agents on the sidewalk walk graph: path-space local avoidance (ORCA-lite: keep
 * right, slow behind, sidestep oncoming, separation), crosswalks with WALK/DON'T WALK and gap
 * checks, 1974 jaywalking (against the light and mid-block), loiter spots, vendors, beat cops,
 * subway entrances, cab hails, bus stops, and flee/cower reactions to threats.
 */
import { projectOnPoly, projectOnPolyQ, sampleAt, sampleAtQ, SA, hyp, hash2, empty } from './geom';
import { GQ, NQ, PED_SPEED } from './network';
import { JuncFlag, LinkKind, SpotKind, WalkKind, type WalkEdge } from './laneFormat';
import { stepBumpState } from './bump';
import { roundOrBack, stepOut } from './standingCars';
import type { Vehicle, SimCore, Ped, PedGoal } from './state';
import { blankFront, pedDensity, viewWeight, hiddenSpawn, stairUsable, edgeDistanceCoarse, inOffCut } from './state';
import type { ArchetypeRt } from './archetypes';
import { EDGE } from '../shared/bounds';
import { simEdge as edgeDistance } from './simBounds';
import { DEUCE, deuceHour, deuceWalks, districtLift, districtPick, sidewalkFull } from './districts';

const tmp = [0, 0, 0, 0];
const cellBuf: number[] = [];
function adjHas(adj: readonly (readonly number[])[], e: number) { for (let k = 0; k < adj.length; k++) if (adj[k][0] === e) return true; return false; }
function fitsBand(g: number, lo: number, hi: number) { return g <= hi - 0.15 && g >= lo + 0.15; }
function vehicleById(S: SimCore, id: number | undefined) { const vs = S.vehicles; for (let k = 0; k < vs.length; k++) if (vs[k].id === id) return vs[k]; return undefined; }
const SIDEWALK_Y = 0.15;

function edgePoint(S: SimCore, p: Ped) {
  const e = S.net.g.walkEdges[p.edge];
  SA[0] = p.s; sampleAtQ(e.pts, S.net.walkCum[p.edge], tmp);
  const fx = tmp[2] * p.dir, fz = tmp[3] * p.dir;
  // lat is in edge frame (+ = right of the edge polyline direction)
  p.x = tmp[0] - tmp[3] * p.lat; p.z = tmp[1] + tmp[2] * p.lat;
  EP[0] = fx; EP[1] = fz; // (the heading out through a reused typed array: a returned [fx, fz] allocated per walker per step)
}
const EP = new Float64Array(2);
const TURN_RATE = 7;

export function placeOnEdge(S: SimCore, p: Ped) {
  edgePoint(S, p); const fx = EP[0], fz = EP[1];
  { const mx = p.x - p.px, mz = p.z - p.pz;
    if (mx * mx + mz * mz > 1e-4) { // facing the way on: turned to at up to 7 rad/s (half a turn in 0.45 s), never in a frame (from a shop window,
      // a stop, a step back onto the sidewalk: a body that snaps round reads as a robot)
      const want = Math.atan2(-fx, -fz); let d = want - p.yaw; if (d > Math.PI || d < -Math.PI) d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
      p.yawGoal = want; const m = TURN_RATE * DTS[p.lodN && p.lodN < DTS.length ? p.lodN : 1]; p.yaw = m <= 0 || Math.abs(d) <= m ? want : p.yaw + Math.sign(d) * m; // (m 0: placed before the first step, at spawn)
    } }
  const e = S.net.g.walkEdges[p.edge];
  if (e.kind === WalkKind.Crosswalk) {
    p.onRoad = S.net.offCurb(p.edge, p.s, p.lat); /* (the drawn curb: a fixed 0.9 m from the end sank them into the sidewalk for a step) */ p.y = p.onRoad ? 0 : SIDEWALK_Y;
  } else { p.onRoad = false; p.y = SIDEWALK_Y; }
}

// ------------------------------------------------------------------ separation
/**
 * Bodies never overlap: after each step, any two people closer than SEP push apart by half the overlap each
 * (position-based, like a crowd solver), so a crowd at a kerb spreads instead of stacking. People on a
 * sidewalk move within their walking band (lat/s), everyone else (waiting, queueing, watching, stepping)
 * moves freely; stall vendors and crews hold their place (the other one yields).
 */
const SEP = 0.62, SEP_WAIT = 0.8, SEP_PAL = 0.5; // (walkers 0.6 m apart centre to centre at the least, couples and friends closer: oversight, from the street pictures)
/** The walking band at s along walk edge e (lat, edge frame) -> BAND[0]..BAND[1]: sidewalks reach from near the kerb to near
 *  the buildings (lanes.bin's per-side widths), tapering to the path at the corners. */
/** bandAt's result [lo, hi] (a typed array: a module `let` holding a double allocates a HeapNumber on every write) */
export const BAND = new Float64Array(2);
/** building side of the walking band right at a corner node: room for two people to pass each other (the corner square
 * is open pavement; a 0.6 m throat made one file of two-way traffic and the corners by Penn and Herald Sq jammed) */
const CORNER_MIN = 0.75;
/** half-width of the way onto a crosswalk straight ahead (crosswalks are ~2.4 m wide) */
const XWALK_IN = 1.0;
/** people waiting to cross stand at least this far back from the corner point (the walkway round the corner) */
const WAIT_BACK = 1.2;
/** a walk node where two or more sidewalks meet: a block corner, open pavement on the building side (433 of the
 *  graph's nodes; the other ~120 are stub ends at a wall, a pier or the map's edge) */
const openCache = new WeakMap<object, Int8Array>();
function openCorner(net: SimCore['net'], node: number): boolean {
  let c = openCache.get(net); if (!c) { c = new Int8Array(net.g.walkNodes.length).fill(-1); openCache.set(net, c); }
  if (c[node] < 0) c[node] = sidewalksAt(net, node) >= 2 ? 1 : 0;
  return c[node] === 1;
}
/** (its own function: a callback in openCorner would capture `net` and allocate a context on every call) */
function sidewalksAt(net: SimCore['net'], node: number): number { return net.walkAdj[node].filter(([e]) => net.g.walkEdges[e].kind === WalkKind.Sidewalk).length; }
/** bandAt for a person on their own edge: p.s read here (a double passed to a call that isn't inlined is boxed;
 *  walk is too big to inline it) */
function bandAtP(S: SimCore, p: Ped, toCross: 0 | 1 | 2 = 0) {
  BS[0] = p.s; bandAtQ(S, p.edge, toCross);
  if (p.goal !== null && p.goal.balked === 2 && Math.min(p.s, S.net.walkLen[p.edge] - p.s) < 3) { BAND[0] -= 0.5; BAND[1] += 0.5; } // (someone planted right on the corner: round him by the lip of the kerb, or just outside the crosswalk's line)
}
export function bandAt(S: SimCore, e: number, s: number, toCross: 0 | 1 | 2 = 0) { BS[0] = s; bandAtQ(S, e, toCross); }
/** A crowd doesn't keep between a crosswalk's painted lines: from the second step on it spills up to 0.9 m over them (the cars stop 2 m short of the paint). s through SA[0]. */
function spill(S: SimCore, e: number): number {
  if (!S.edgeOcc || !(S.edgeOcc[e] > 10) || S.net.g.walkEdges[e].kind !== WalkKind.Crosswalk || S.net.walkHi[e] < 1.2) return 0;
  const s = SA[0]; return Math.min(0.9, (S.edgeOcc[e] - 10) * 0.09) * Math.max(0, Math.min(1, (Math.min(s, S.net.walkLen[e] - s) - 1) / 2));
}
const BS = new Float64Array(1);
function bandAtQ(S: SimCore, e: number, toCross: 0 | 1 | 2) {
  const s = BS[0];
  const net = S.net; let lo = net.walkLo[e], hi = net.walkHi[e];
  const E = net.g.walkEdges[e];
  if (E.kind === WalkKind.Sidewalk) {
    // kerb side: the rounded kerb cuts the corner, so that side still narrows to the path; building side: open pavement
    // right up to the corner of the block where another sidewalk goes on round it (the corner square: people turning
    // there are handed on where they stand, enterEdge); a stub end narrows on both sides
    const len = net.walkLen[e], r = Math.min(s, len - s) * 0.6, tK = Math.max(0.3, r);
    const open = openCorner(net, s > len - s ? E.b : E.a);
    let tB = !open ? tK : toCross ? CORNER_MIN + r : Infinity; // (someone stepping onto the crosswalk lines up with it; a stub's end is as narrow as its kerb side)
    if (toCross === 1) tB = Math.max(tB, XWALK_IN); // (going straight over: the crosswalk's width on the building side; the kerb's curve stays the kerb's)
    if (E.side > 0) { lo = Math.max(lo, -tK); hi = Math.min(hi, tB); } else { lo = Math.max(lo, -tB); hi = Math.min(hi, tK); }
  } else { SA[0] = s; const over = spill(S, e); lo -= over; hi += over; }
  BAND[0] = lo; BAND[1] = hi;
}
/** The nearest point on a sidewalk's walking band (people standing about never end up in the road or a wall). */
const clampTmp = [0, 0, 0, 0];
const OSW: [number, number] = [0, 0], oswNear = new Set<number>();
/** (writes OSW and returns it: no tuple or Set per call; read both before the next call) */
function onSidewalk(S: SimCore, x: number, z: number): [number, number] {
  const net = S.net; let best = -1, bd = 6, bs = 0;
  oswNear.clear(); net.sidewalksNear(x, z, 6, oswNear);
  for (const e of oswNear) { if (net.g.walkEdges[e].kind !== WalkKind.Sidewalk) continue; const pr = projectOnPoly(net.g.walkEdges[e].pts, x, z); if (pr.d < bd) { bd = pr.d; best = e; bs = pr.s; } }
  if (best < 0) { OSW[0] = NaN; OSW[1] = NaN; return OSW; } // no sidewalk near: the caller keeps the old position
  const E = net.g.walkEdges[best]; sampleAt(E.pts, net.walkCum[best], bs, clampTmp);
  const nx = -clampTmp[3], nz = clampTmp[2]; // lat axis
  bandAt(S, best, bs); // corners: the band tapers to the path, like walkers'
  const off = (x - clampTmp[0]) * nx + (z - clampTmp[1]) * nz;
  const o = Math.max(Math.min(BAND[0], 0), Math.min(Math.max(BAND[1], 0), off));
  OSW[0] = clampTmp[0] + nx * o; OSW[1] = clampTmp[1] + nz * o; return OSW;
}
/**
 * Never end a step inside a big piece of street furniture (r > 0.6: a subway stair's railed well, engine's newsstand):
 * on a sidewalk, the lateral that walks past it at body clearance, the nearest one free of every such footprint at
 * this s inside the band. The look-ahead (clearOfObstacles) steers round them; this is the last word when a jostle,
 * the corner taper or a slow drift alongside would put someone through the railing (exteriors' board 6). No free lateral:
 * left as is (the look-ahead stops them short).
 */
const SOLID_BODY = 0.25;
function outOfSolidLat(S: SimCore, p: Ped) {
  if (!S.obsBig) return;
  const net = S.net, E = net.g.walkEdges[p.edge];
  if (!E || E.kind !== WalkKind.Sidewalk) return;
  sampleAt(E.pts, net.walkCum[p.edge], p.s, solTmp);
  const tx = solTmp[2], tz = solTmp[3], nx = -tz, nz = tx, x0 = solTmp[0], z0 = solTmp[1];
  GQ[0] = x0 + nx * p.lat; GQ[1] = z0 + nz * p.lat; GQ[2] = 3.6; const OG = S.obsGrid, nc = OG.cellsNearQ(cellBuf), oIds = OG.ids, oSt = OG.start, oCnt = OG.count, nb = S.obsBase.length;
  let n = 0, inside = false;
  for (let ci = 0; ci < nc; ci++) { const h = cellBuf[ci]; for (let cj = oSt[h], ce = cj + oCnt[h]; cj < ce && n < 30; cj++) {
    if (oIds[cj] >= nb) continue; // (furniture only: carts and stands are for queueing at)
    const o = S.obstacles[oIds[cj]]; if (o.r <= 0.6) continue;
    const R = o.r + SOLID_BODY, a = (o.x - x0) * tx + (o.z - z0) * tz; if (Math.abs(a) >= R) continue;
    const hw = Math.sqrt(R * R - a * a), ob = (o.x - x0) * nx + (o.z - z0) * nz;
    SIV[n++] = ob - hw; SIV[n++] = ob + hw;
    if (p.lat > ob - hw && p.lat < ob + hw) inside = true;
  } }
  if (!inside) return;
  bandAtP(S, p);
  let best = NaN, bd = 1e9;
  for (let k = 0; k < n; k++) {
    const c = Math.max(BAND[0], Math.min(BAND[1], SIV[k] + (k & 1 ? 1e-3 : -1e-3)));
    let free = true; for (let m = 0; m < n; m += 2) if (c > SIV[m] && c < SIV[m + 1]) { free = false; break; }
    if (free && Math.abs(c - p.lat) < bd) { bd = Math.abs(c - p.lat); best = c; }
  }
  if (best === best) p.lat = best;
}
const solTmp = [0, 0, 0, 0], SIV = new Float64Array(30);
const FIXED = new Set(['vendor', 'dead', 'external', 'act', 'hold', 'bench', 'stumble', 'down', 'getUp', 'angry']);
/** doesn't move over for anybody (someone who stopped to stare or hold their face does: they're on the sidewalk like the rest) */
const fixed = (p: Ped) => FIXED.has(p.state) && !(p.state === 'act' && p.rk !== '' && p.rk !== 'gather' && p.actName !== 'dive');
/** Push one person (mx, mz) metres, keeping them on their sidewalk band (separatePeds). */
/** a push that doesn't take them farther off the sidewalk (x, z: the nearest place on it from where the push would put them): in a line at a cart, never on into a wall */
function nearer(S: SimCore, p: Ped, x: number, z: number, mx: number, mz: number): boolean {
  const d = hyp(x - p.x - mx, z - p.z - mz), o = onSidewalk(S, p.x, p.z); return !Number.isNaN(o[0]) && d <= hyp(o[0] - p.x, o[1] - p.z) + 0.005;
}
export function nudge(S: SimCore, p: Ped, mx: number, mz: number) {
  const net = S.net;
  if (p.state === 'act') {
    const E = net.g.walkEdges[p.edge]; if (!E) return; const x = p.x + mx, z = p.z + mz, pr = projectOnPoly(E.pts, x, z); sampleAt(E.pts, net.walkCum[p.edge], pr.s, tmp);
    const lat = (x - tmp[0]) * -tmp[3] + (z - tmp[1]) * tmp[2]; if (pr.s < 0.02 || pr.s > net.walkLen[p.edge] - 0.02 || lat < net.walkLo[p.edge] || lat > net.walkHi[p.edge]) return;
    if (E.kind === WalkKind.Crosswalk && p.onRoad !== net.offCurb(p.edge, pr.s, lat)) return; // (standing at a crosswalk's end: not brushed off it into the road)
    p.x = x; p.z = z; p.s = pr.s; p.lat = lat; return;
  }
    if (p.state === 'waitCross' && (p.slotS ?? -1) < 0) return; // no slot: hold the node
    if (p.state === 'walk' || p.state === 'flee' || p.state === 'pause' || p.state === 'loiter' || p.state === 'hail' || p.state === 'waitBus' || p.state === 'waitCross') {
      const E = net.g.walkEdges[p.edge];
      if (!E) return;
      sampleAt(E.pts, net.walkCum[p.edge], p.s, tmp);
      const ds = mx * tmp[2] + mz * tmp[3], dr = mx * -tmp[3] + mz * tmp[2]; // along the edge, and across it (lat's own axis: (-dz, dx))
      const len = net.walkLen[p.edge];
      p.s = Math.max(0, Math.min(len, p.s + ds));
      if (p.state === 'waitCross' && E.kind === WalkKind.Crosswalk) p.s = p.dir > 0 ? Math.max(p.s, len - 0.85) : Math.min(p.s, 0.85); // stay on the island, off the roadway
      else if (p.state === 'waitCross' && len > 6 && openCorner(net, p.dir > 0 ? E.b : E.a)) p.s = p.dir > 0 ? Math.min(p.s, len - WAIT_BACK) : Math.max(p.s, WAIT_BACK); // jostled, but not into the corner where everyone walks through
      bandAtP(S, p); // corners taper, like walkers
      if (p.onRoad && E.kind === WalkKind.Crosswalk) { BAND[0] = Math.min(BAND[0], p.lat); BAND[1] = Math.max(BAND[1], p.lat); } // (out round a stopped truck: a jostle didn't put them back on the crosswalk in one step, under it)
      const kerbside = p.wideT > S.t && !p.onRoad; if (kerbside) { BAND[0] = Math.min(BAND[0], p.lat); BAND[1] = Math.max(BAND[1], p.lat); } // (nor someone going by along the kerb, back into what they're passing)
      p.lat = Math.max(BAND[0], Math.min(BAND[1], p.lat + dr));
      if (!kerbside) outOfSolidLat(S, p);
      if (p.state === 'waitCross' && !(p.timer < 6 && hyp(p.slotS! - p.s, (p.slotLat ?? 0) - p.lat) > 0.3)) { p.slotS = p.s; p.slotLat = p.lat; } // (still on the way to their place: brushing past somebody doesn't make them stop there)
      placeOnEdge(S, p);
    } else if (p.state === 'free' && (p.then === 'bench' || p.then === 'feed')) { p.x += mx; p.z += mz; // (crossing the park's lawn to a bench: not pulled back onto a sidewalk)
    } else {
      const sw = onSidewalk(S, p.x + mx, p.z + mz), x = sw[0], z = sw[1];
      if (Number.isNaN(x)) return;
      if (p.state === 'free' && hyp(x - p.x, z - p.z) > hyp(mx, mz) + 0.3) { if (!inSolid(S, p.x + mx, p.z + mz) && (p.onRoad || kerbside(S, p.x + mx, p.z + mz) || roadway(S, p.x, p.z) || nearer(S, p, x, z, mx, mz))) { p.x += mx; p.z += mz; } return; } // (out behind a car or in a doorway, on their way back: a brush doesn't set them down on the sidewalk)
      p.x = x; p.z = z;
      if (p.state === 'free' && !p.jaywalking && p.rk !== 'gather') { const sw = onSidewalk(S, p.tx + mx, p.tz + mz), tx = sw[0], tz = sw[1]; if (!Number.isNaN(tx)) { p.tx = tx; p.tz = tz; } } // two stepping to one point: give them two (a place in a ring stays: pushed along, it ended on the one lying there)
    }
  }
const sepCells: number[] = [];
export function separatePeds(S: SimCore, parity = -1) {
  const net = S.net;

  for (let pi = 0; pi < S.peds.length; pi++) {
    if (parity >= 0 && (pi & 1) !== parity) continue; // half the crowd each step (each person every other step)
    const p = S.peds[pi];
    if (!p.alive || fixed(p) || p.cop2 || p.onRoad) continue; // (in the road: jaywalking, crossing — not pushed about)
    const waiting = p.state === 'waitCross';
    // (plain loops over the grid cells: a query callback per person allocated a closure and its context each time)
    GQ[0] = p.x; GQ[1] = p.z; GQ[2] = waiting ? SEP_WAIT : 0.62; const mate = p.mate ?? -1; const G = S.pGrid, nc = G.cellsNearQ(sepCells), gi = G.ids, gs = G.start, gc = G.count;
    for (let ci = 0; ci < nc; ci++) { const h = sepCells[ci]; for (let cj = gs[h], ce = cj + gc[h]; cj < ce; cj++) {
      const q = S.peds[gi[cj]];
      if (!q || q === p || !q.alive || q.state === 'dead' || q.state === 'external' || (parity < 0 && q.id < p.id && !fixed(q))) continue;
      let sep = q.id === mate || q.mate === p.id || (mate >= 0 && q.mate === mate) ? SEP_PAL : waiting ? (q.state === 'waitCross' ? SEP_WAIT : q.state === 'walk' ? 0.62 : SEP) : q.state === 'waitCross' && p.state === 'walk' ? 0.62 : SEP; if (sep > SEP_PAL && (p.jamT > 1.5 || q.jamT > 1.5) && !(waiting && q.state === 'waitCross')) sep = p.wideT > S.t || q.wideT > S.t || (p.scriptId && p.jamT > 2) || (q.scriptId && q.jamT > 2) ? 0.3 : SEP_PAL; // (stuck in a crush: turned sideways and squeezing by; chest to chest where something fills the sidewalk)
      const bk = p.then === 'agent' || q.then === 'agent' ? 2 : Math.max(p.goal?.balked ?? 0, q.goal?.balked ?? 0); /* ('agent': running straight at the player: shoulders through a row of people waiting) */ if (bk) sep = Math.min(sep, bk === 2 ? 0.28 : SEP_PAL); // (someone squeezing past the player: nobody holds him in there)
      const pr = p.v > 3 && p.goal !== null && p.goal.dash === true, qr = q.v > 3 && q.goal !== null && q.goal.dash === true; if ((pr || qr) && sep > SEP_PAL) sep = SEP_PAL; // (someone running for it: brushes by, and the others are the ones who give way)
      // a corner crowd: a loose cluster, not a scrum
      let dx = p.x - q.x, dz = p.z - q.z; const dd = dx * dx + dz * dz; if (dd >= sep * sep) continue; let d = Math.sqrt(dd);
      if (d < 1e-4) { const a = (p.id * 2.399) % (Math.PI * 2); dx = Math.cos(a); dz = Math.sin(a); d = 1e-4; } else { dx /= d; dz /= d; }
      const over = sep - d;
      if (fixed(q) || q.cop2 || q.onRoad) nudge(S, p, dx * over, dz * over);
      else { const mine = pr === qr ? 0.5 : pr ? 0.15 : 0.85; nudge(S, p, dx * over * mine, dz * over * mine); nudge(S, q, -dx * over * (1 - mine), -dz * over * (1 - mine)); }
    } }
  }
  // the player is a body too: nobody stands in him (corner crowds, waiting slots, people walking past)
  for (const a of S.actors) {
    if (a.kind !== 'player') continue;
    const R0 = a.radius + 0.3;
    S.pGrid.query(a.x, a.z, R0 + 3, (i) => { // (the grid is from before this step's moves: wide enough for a walker who rounded a corner onto him)
      const p = S.peds[i];
      if (!p || !p.alive || FIXED.has(p.state) || p.cop2) return;
      // (in the road, not pushed about; except stepping up off a crosswalk onto the corner he stands on)
      if (p.onRoad && !(net.g.walkEdges[p.edge]?.kind === WalkKind.Crosswalk && Math.min(p.s, net.walkLen[p.edge] - p.s) < 1.2)) return;
      let dx = p.x - a.x, dz = p.z - a.z, d = hyp(dx, dz);
      const R = p.goal?.balked === 2 ? Math.min(0.3, a.radius) : R0; if (d >= R) return; // (nor there: he squeezes past)
      if (d < 1e-4) { const t = (p.id * 2.399) % (Math.PI * 2); dx = Math.cos(t); dz = Math.sin(t); d = 1e-4; } else { dx /= d; dz /= d; }
      if (p.state === 'waitCross' && (p.slotS ?? -1) < 0) { p.slotS = p.s; p.slotLat = p.lat; } // (holding the corner node: step aside from it)
      const x0 = p.x, z0 = p.z;
      nudge(S, p, dx * (R - d), dz * (R - d));
      if (p.goal?.balked === 2 && p.jamT > 0.5) { // (round him, not straight at the middle of him: he was pushed back as fast as he walked, for 10 s)
        const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), k = fx * dx + fz * dz; let tx = fx - k * dx, tz = fz - k * dz; const l = hyp(tx, tz);
        if (l < 0.05) { tx = -dz; tz = dx; } else { tx /= l; tz /= l; }
        const k2 = p.jamT > 4 ? -0.04 : 0.04; nudge(S, p, tx * k2, tz * k2); return; // (that side doesn't work: the other)
      }
      // pinned against the edge of the band (the corner tapers to a path): step back along the sidewalk instead
      if (hyp(p.x - a.x, p.z - a.z) < R - 0.05 && hyp(p.x - x0, p.z - z0) < (R - d) * 0.5) {
        const E = S.net.g.walkEdges[p.edge];
        if (E) {
          sampleAt(E.pts, S.net.walkCum[p.edge], p.s, tmp);
          let al = (p.x - a.x) * tmp[2] + (p.z - a.z) * tmp[3];
          if (Math.abs(al) < 0.05) al = p.s < S.net.walkLen[p.edge] / 2 ? 1 : -1;
          const sg = Math.sign(al), need = R - hyp(p.x - a.x, p.z - a.z) + 0.05;
          nudge(S, p, tmp[2] * sg * need, tmp[3] * sg * need);
        }
      }
    });
  }
}

// ------------------------------------------------------------------ spawning
/** The crowd renderer's hash (src/characters/util/rng.ts hash2): it dresses a ped from hash(variant, k). */
function crowdHash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x85ebca6b, 0xc2b2ae35) ^ Math.imul(b + 0x27d4eb2f, 0x165667b1);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return h >>> 0;
}
/** What a variant looks like, coarsely: outfit template bucket and clothing hue bucket (renderer's h(1)). */
const lookOf = (v: number) => (crowdHash(v, 0x51) % 6) * 8 + Math.floor(((crowdHash(v >>> 0, 1) % 10000) / 10000) * 8);
const nearLooks: number[] = [], varTmp = [0, 0, 0, 0];
/** A variant (~16M looks) unlike the people around (x, z): no matching outfits in one visible group. */
function pickVariant(S: SimCore, x: number, z: number, arch: ArchetypeRt): number {
  empty(nearLooks);
  S.pGrid.query(x, z, 12, (i) => { const q = S.peds[i]; if (q && q.alive && q.arch === arch) nearLooks.push(lookOf(q.variant)); });
  let best = S.rng.int(1 << 24); if (!nearLooks.length) return best;
  let bs = Infinity;
  for (let k = 0; k < 8; k++) {
    const v = k ? S.rng.int(1 << 24) : best, l = lookOf(v);
    let sc = 0; for (const o of nearLooks) { if (o === l) sc += 2; else if ((o & 7) === (l & 7) || (o >> 3) === (l >> 3)) sc += 1; }
    if (sc < bs) { bs = sc; best = v; if (!sc) break; }
  }
  return best;
}
/** rain level (0..1) at which this person puts an umbrella up, each at their own (0.1 to 0.5); 9: hasn't got one (two in five) */
function umbrellaAt(id: number): number { const h = crowdHash(id, 0x6b) >>> 0; return h % 5 < 2 ? 9 : 0.1 + ((h >>> 8) % 1000) / 2500; }
/** pace in the rain: under an umbrella, their own; without one, brisker, and some of the younger-legged jog (from a real shower on) */
function rainPace(S: SimCore, p: Ped): number { const r = Math.min(1, (S.rain - 0.15) / 0.4); if (r <= 0 || p.umb < 9) return 1; return p.id % 6 === 0 && S.rain > 0.4 && p.mate === undefined && !p.mates ? Math.max(1.2, 2.6 / Math.max(0.8, p.speed)) : 1 + 0.25 * r; }
function newPed(S: SimCore, arch: ArchetypeRt, edge: number, s: number): Ped {
  bandAt(S, edge, s);
  const p: Ped = {
    id: S.nextId++, arch, variant: 0, alive: true, edge, s, dir: S.rng.chance(0.5) ? 1 : -1,
    lat: S.rng.range(BAND[0], BAND[1]) * 0.9, latGoal: 0, speed: arch.walkSpeed * S.rng.range(0.75, 1.26), v: 0,
    state: 'walk', timer: 0, node: -1, prevEdge: -1, x: 0, z: 0, y: SIDEWALK_Y, yaw: 0, px: 0, pz: 0, pyaw: 0,
    tx: 0, tz: 0, toEdge: -1, toS: 0, spot: -1, goalSpot: -1, jayCd: S.rng.range(1, 10), hailCd: S.rng.range(5, 60), hail: null,
    wordT: -1e9, fleeX: 0, fleeZ: 0, onRoad: false, jaywalking: false, then: '', fleeSpeed: 0, cop: arch.behaviour === 'beat_cop', goal: null, path: [], nerve: Math.max(0, Math.min(1, arch.nerve + S.rng.range(-0.15, 0.15))), cop2: null, actName: '', actPrev: '', doorId: '',
    // (every optional field up front: one object shape for the whole crowd keeps the hot loops monomorphic)
    laneF: undefined, hug: undefined, space: 0.6, latGoalT: -1, mate: undefined, mateSide: undefined, mates: undefined, grpNode: undefined, grpEdge: undefined,
    crowded: false, kerbT: 0, jamT: 0, wideT: 0, got: 0, wx: 0, wz: 0, turnTo: undefined, turnNode: undefined, detourV: undefined, detourT: undefined, legs: null, castId: undefined, scriptId: undefined, regular: undefined, bench: undefined, directions: undefined, door: undefined, incidentCar: undefined, walkFrom: undefined, slotS: -1, slotLat: 0, leanS: -1, leanL: 0, crossNext: -1, yOff: undefined, bumpCd: undefined, bumpPrev: undefined, bumpResponse: undefined,
    umb: umbrellaAt(S.nextId - 1), vendor: undefined, carry: undefined, carryUntil: undefined, buyCd: undefined, memKind: undefined, memT: undefined, greetCd: undefined, grudge: undefined, grudgeT: undefined, forgive: undefined,
    rk: '', why: '', rp: 0, rq: -1, srcX: 0.5, srcZ: 0.5, shakenT: -1.5, gunT: -1.5, toldT: -1.5, startT: -1e9, diveV: 0.5, diveS: 0.5,
    lodN: 0, lodT: 0, eyesT: -1, shunT: -1e9, vi: 0, slideV: 0, slideT: 0, goHold: 0, faceYaw: undefined, stool: false, cutTurn: undefined, yawGoal: undefined, deliverV: undefined, roadLeg: false, kx: undefined, kz: undefined, // (set later in some lives: declared here, or each new order of them is a new hidden class and the hot loops go megamorphic: every number read then boxes)
  };
  // where across the sidewalk: slow walkers browse along the shop windows, a few keep to the kerb, the rest keep
  // right (two-way flow), fast ones nearer the middle where they can pass
  const f = p.speed / arch.walkSpeed, u = S.rng.next();
  if (u < (f < 0.92 ? 0.55 : 0.12)) { p.hug = 1; p.laneF = S.rng.range(0.55, 0.95); }
  else if (u > 0.9) { p.hug = -1; p.laneF = S.rng.range(0.5, 0.9); }
  else p.laneF = f > 1.08 ? S.rng.range(-0.35, 0.45) : S.rng.range(-0.1, 0.9);
  p.space = S.rng.range(0.7, 0.95);
  { const E = S.net.g.walkEdges[edge]; sampleAt(E.pts, S.net.walkCum[edge], s, varTmp); p.variant = pickVariant(S, varTmp[0], varTmp[1], arch); }
  p.latGoal = 0;
  return p;
}

function addPed(S: SimCore, p: Ped) {
  placeOnEdge(S, p);
  p.px = p.x; p.pz = p.z; p.pyaw = p.yaw;
  S.peds.push(p); S.pedById.set(p.id, p); S.stats.spawnedP++;
}

function freeSpot(S: SimCore, x: number, z: number, r: number, kinds: number[]): number {
  const g = S.net.g;
  let best = -1, bd = r;
  // spots are not spatially indexed (few thousand); sample deterministically
  for (let k = 0; k < 40; k++) {
    const i = S.rng.int(g.spots.length), sp = g.spots[i];
    if (S.spotOwner[i] >= 0 || !kinds.includes(sp.kind)) continue;
    const d = hyp(sp.x - x, sp.z - z);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

export function goFree(p: Ped, x: number, z: number, then: string) { p.state = 'free'; p.tx = x; p.tz = z; p.then = then; }

/**
 * Same density-targeted placement as traffic (see spawnVehicles): the ped budget is spread at FILL_P per
 * metre of sidewalk band around the focus, so the disc shrinks with the budget instead of the crowd
 * thinning, and spawns go into under-filled 15 m bands at the rim or out of the camera's view.
 */
const FILL_P = 0.45, BAND_P = 15, POOL_BASE = 400; // peds per sidewalk-band metre at full density (rush-hour Midtown: one every ~2 m each side)
interface PField { x: number; z: number; R: number; edges: number[]; walkM: Float32Array; max: number; net: unknown }
let pfield: PField | null = null;
function pedField(S: SimCore): PField {
  const f = S.focus, net = S.net, RMAX = 180;
  if (pfield && pfield.net === net && pfield.max === S.maxPeds && hyp(pfield.x - f.x, pfield.z - f.z) < 10) return pfield;
  const edges = [...net.sidewalksNear(f.x, f.z, RMAX, new Set())].filter((e) => net.g.walkEdges[e].kind === WalkKind.Sidewalk);
  const nb = Math.ceil(RMAX / BAND_P), walkM = new Float32Array(nb);
  for (const e of edges) {
    const p = net.g.walkEdges[e].pts;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const b = Math.floor(hyp((p[k] + p[k + 2]) / 2 - f.x, (p[k + 1] + p[k + 3]) / 2 - f.z) / BAND_P);
      if (b < nb) walkM[b] += hyp(p[k + 2] - p[k], p[k + 3] - p[k + 1]);
    }
  }
  let cum = 0, R = RMAX;
  // (the field is sized for a pool of up to POOL_BASE; a bigger pool (High: 650) makes the same field denser rather
  //  than wider, since nobody sees people 170 m off: oversight wanted the street fuller, not the radius longer)
  for (let b = 0; b < nb; b++) { cum += walkM[b]; if (cum * FILL_P >= Math.min(S.maxPeds, POOL_BASE)) { R = (b + 1) * BAND_P; break; } }
  R = Math.max(75, Math.min(RMAX, R));
  return (pfield = { x: f.x, z: f.z, R, edges, walkM, max: S.maxPeds, net });
}
/** inside a cutscene's lens corridor (pad metres wider) */
export function inCutLens(S: SimCore, x: number, z: number, pad: number): boolean {
  const L = S.cut?.lens; if (!L) return false;
  for (let i = 0; i < L.length; i++) {
    const c = L[i], ux = c.bx - c.ax, uz = c.bz - c.az, l2 = ux * ux + uz * uz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - c.ax) * ux + (z - c.az) * uz) / l2)) : 0;
    const dx = x - c.ax - ux * t, dz = z - c.az - uz * t, r = c.half + pad;
    if (dx * dx + dz * dz < r * r) return true;
  }
  return false;
}
/** on a cutscene mark or in its lens corridor (pad metres wider) */
export function inCut(S: SimCore, x: number, z: number, pad: number): boolean {
  const M = S.cut?.marks; if (!M) return false;
  for (let i = 0; i < M.length; i++) { const m = M[i], dx = x - m.x, dz = z - m.z, r = m.r + pad; if (dx * dx + dz * dz < r * r) return true; }
  return inCutLens(S, x, z, pad);
}
export function pedOutOfView(S: SimCore, x: number, z: number): boolean { return hiddenSpawn(S, x, z, 20); }
/** Budget-neutral view bias for people (see cullBehindView in traffic.ts). */
/**
 * Behind the camera and walking the way it looks: about to walk past it into view. These are the half of the street
 * walking away from the camera; new walkers only appear beyond the fade distance, so if the cull takes them, everyone
 * on screen walks toward the camera in one file (oversight board 110b, W 22nd St at 15:00: 100% one way within 60 m).
 */
function headingWithView(S: SimCore, p: Ped): boolean {
  const v = S.view!; const dx = p.x - v.x, dz = p.z - v.z, d = hyp(dx, dz) || 1;
  return (-Math.sin(p.yaw) * v.dx - Math.cos(p.yaw) * v.dz) > 0.3 && (dx * v.dx + dz * v.dz) / d < 0 && d < 90;
}
/**
 * The field's edge (GTA-style recycling): a plain walker heading out past the ped field's radius, out of sight, turns
 * around and walks back instead of walking off to be despawned. New walkers are scattered over the whole field, so
 * without this a long block (W 22nd St: 286 m, its far end outside the field) is fed from one end only and its
 * sidewalk walks one way.
 */
/** Out of sight, a single walker just turned round may fall in with another single going the same way a few metres off:
 *  company forms on the street too, not only at spawn (at the hour's group rate; groups otherwise drain away once
 *  the crowd is at its target and few new walkers appear). */
/** two walkers going on together from here (they met: linger.ts); q falls in with p */
export function joinUp(S: SimCore, p: Ped, q: Ped) {
  if (p.mate !== undefined || p.mates || q.mate !== undefined || q.mates) return;
  q.dir = p.dir; q.mate = p.id; q.mateSide = S.rng.chance(0.5) ? 1 : -1; q.speed = p.speed = Math.min(p.speed, q.speed); q.hug = undefined; p.mates = 1; p.mateSide = q.mateSide; p.laneF = 0; p.hug = undefined;
}
function pairUp(S: SimCore, p: Ped) {
  if (p.mate !== undefined || p.mates || !S.rng.chance(groupChance(S.minute))) return;
  let best: Ped | null = null, bd = 8;
  S.pGrid.query(p.x, p.z, 8, (i) => { const q = S.peds[i]; if (!q || q === p || !q.alive || q.state !== 'walk' || q.goal || q.cop || q.cop2 || q.vendor || q.mate !== undefined || q.mates || q.edge !== p.edge || q.dir !== p.dir) return; const d = hyp(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } });
  const q = best as Ped | null; if (!q) return;
  q.mate = p.id; q.mateSide = S.rng.chance(0.5) ? 1 : -1; q.speed = p.speed = Math.min(p.speed, q.speed); q.hug = undefined;
  p.mates = 1; p.mateSide = q.mateSide; p.laneF = 0; p.hug = undefined;
}
export function recyclePedsAtEdge(S: SimCore) {
  const R = S.ringP[1], fx = S.focus.x, fz = S.focus.z;
  let lead: Set<number> | null = null;
  for (const p of S.peds) {
    if (!p.alive || p.state !== 'walk' || p.goal || p.cop2 || p.cop || p.mate !== undefined || p.onRoad) continue; // (a group turns with its leader)
    const dx = p.x - fx, dz = p.z - fz;
    if (dx * dx + dz * dz < R * R) continue;
    if (S.net.g.walkEdges[p.edge]?.kind === WalkKind.Crosswalk) continue; // (never on a crossing: turned at each end of one along the rim, they went to and fro over it in front of the cars for minutes)
    if ((-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) <= 0.35 * hyp(dx, dz) || !pedOutOfView(S, p.x, p.z)) continue; // (heading back in already / someone could see it turn)
    p.dir = -p.dir; p.yaw += Math.PI; p.pyaw = p.yaw;
    if (p.mates) (lead ??= new Set()).add(p.id); else pairUp(S, p);
  }
  if (lead) for (const q of S.peds) if (q.alive && q.mate !== undefined && lead.has(q.mate) && q.state === 'walk') { q.dir = -q.dir; q.yaw += Math.PI; q.pyaw = q.yaw; }
}
export function cullPedsBehindView(S: SimCore, dt: number) {
  const view = S.view; if (!view || !S.peds.length) return;
  if (S.peds.length > S.maxPeds) shedOverCap(S, view);
  const target = pedTarget(S), nEff = pedCountEff(S);
  // over the hour's crowd (trains emptying, buses, cab fares, scenes all add people; nobody leaves on their own):
  // ordinary walkers out of sight go home, so 11 pm is quieter than noon even under a busy station
  if (nEff > target * 1.08 && S.rng.chance(Math.min(1, dt * 8))) {
    const p = S.peds[S.rng.int(S.peds.length)];
    if (p.alive && !p.castId && !p.scriptId && (p.state === 'walk' || p.state === 'waitCross') && !p.goal && !p.cop2 && !p.cop && !p.vendor && !p.carry && p.mate === undefined && !p.mates
      && hyp(p.x - view.x, p.z - view.z) > 30 && pedOutOfView(S, p.x, p.z) && !headingWithView(S, p)) { despawnPed(S, p); S.stats.despawnedP++; return; }
  }
  if (nEff < target * 0.95 || !S.rng.chance(dt * 4)) return;
  const p = S.peds[S.rng.int(S.peds.length)];
  if (!p.alive || p.castId || p.scriptId || p.state !== 'walk' || p.goal || p.cop2 || p.vendor || p.carry || p.mate !== undefined || p.mates) return; // (company stays company; cast never)
  const dx = p.x - view.x, dz = p.z - view.z, d = hyp(dx, dz);
  if (d < 30 || (dx * view.dx + dz * view.dz) / d > -0.3) return;
  if (headingWithView(S, p)) return;
  // walking away behind the camera, out of sight: turn round and walk back into view (the half of the street walking
  // away from the camera comes from here; despawning them left one direction on screen)
  if ((-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d > 0.3 && !p.onRoad && S.net.g.walkEdges[p.edge]?.kind !== WalkKind.Crosswalk && pedOutOfView(S, p.x, p.z)) { p.dir = -p.dir; p.yaw += Math.PI; p.pyaw = p.yaw; pairUp(S, p); return; }
  despawnPed(S, p); S.stats.despawnedP++;
  if (hyp(dx, dz) < 120 && S.rng.chance(0.6)) shopDebt.set(S, Math.min(12, (shopDebt.get(S) ?? 0) + 1)); // (back out of a shop in view: spawnPeds)
}
const shopDebt = new WeakMap<SimCore, number>();
/** inside a solid piece of furniture (r >= 0.4: a bench, a mailbox, a newsstand, a subway well), with a little room */
export function inSolid(S: SimCore, x: number, z: number): boolean {
  GQ[0] = x; GQ[1] = z; GQ[2] = 2.5; const OG = S.obsGrid, nc = OG.cellsNearQ(cellBuf), oIds = OG.ids, oSt = OG.start, oCnt = OG.count;
  for (let ci = 0; ci < nc; ci++) { const h = cellBuf[ci]; for (let cj = oSt[h], ce = cj + oCnt[h]; cj < ce; cj++) { const o = S.obstacles[oIds[cj]]; if (o.r >= 0.4 && hyp(o.x - x, o.z - z) < o.r + 0.3) return true; } }
  return false;
}
/**
 * After a fresh spawn (load, a jump): nobody starts inside solid furniture. Ordinary people there are simply not
 * there (out of sight: this runs before the first frame is drawn); regulars, cast and cops step along their sidewalk
 * clear of it.
 */
export function evictFromSolids(S: SimCore) {
  if (!S.obsBig && !S.obstacles.length) return;
  for (const p of [...S.peds]) {
    if (!p.alive || !inSolid(S, p.x, p.z)) continue;
    if (p.deliverV !== undefined) continue;
    if (!p.castId && !p.scriptId && !p.regular && !p.cop && !p.cop2 && !p.vendor) { despawnPed(S, p); continue; }
    if (p.state !== 'walk') continue;
    const len = S.net.walkLen[p.edge], s0 = p.s;
    for (let k = 1; k <= 6; k++) { p.s = Math.max(0, Math.min(len, s0 + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 1.5)); placeOnEdge(S, p); if (!inSolid(S, p.x, p.z)) break; }
    p.px = p.x; p.pz = p.z;
  }
}
/** freeAround's direction (in and out), distance to the target (in) */
const FA = new Float64Array(3);
/**
 * Off the walk graph (to a vendor's queue, back to the sidewalk, to a stoop): round the big street furniture (r > 0.6:
 * a subway well, engine's newsstand) instead of through it. A target inside one moves out to its rim; heading into one, aim
 * past its near side; already inside (pushed there): out the shortest way.
 */
function freeAround(S: SimCore, p: Ped) {
  const d = FA[2];
  GQ[0] = p.x; GQ[1] = p.z; GQ[2] = 3.5; const OG = S.obsGrid, nc = OG.cellsNearQ(cellBuf), oIds = OG.ids, oSt = OG.start, oCnt = OG.count, nb = S.obsBase.length;
  for (let ci = 0; ci < nc; ci++) { const h = cellBuf[ci]; for (let cj = oSt[h], ce = cj + oCnt[h]; cj < ce; cj++) {
    if (oIds[cj] >= nb) continue; // (furniture only: vendors' carts and stands are for queueing at)
    const o = S.obstacles[oIds[cj]]; if (o.r <= 0.6) continue;
    const R = o.r + 0.35;
    { const tx = p.tx - o.x, tz = p.tz - o.z, td = hyp(tx, tz); if (td < R) { const k = (R + 0.05) / (td || 1); p.tx = o.x + (td ? tx : 1) * k; p.tz = o.z + (td ? tz : 0) * k; } }
    const rx = o.x - p.x, rz = o.z - p.z, rd = hyp(rx, rz);
    if (rd < R - 0.05) { const st = Math.min(R - rd, 0.25) / (rd || 1); p.x -= (rd ? rx : 1) * st; p.z -= rz * st; continue; } // (standing in it: out of it on their feet, not in one frame)
    const fx = FA[0], fz = FA[1], ahead = rx * fx + rz * fz, side = rx * -fz + rz * fx;
    if (ahead <= 0 || ahead > Math.min(d, 3) + R || Math.abs(side) >= R) continue;
    // aim at the point beside it on my side: its rim plus a little, square to my heading
    const s = side > 0 ? -1 : 1, ax = o.x + -fz * s * (R + 0.1) - p.x, az = o.z + fx * s * (R + 0.1) - p.z, ad = hyp(ax, az) || 1;
    FA[0] = ax / ad; FA[1] = az / ad;
  } }
}
/** clearOfObstacles' numbers: target (in: wanted lateral, out: the nearest free one), speed (in, out), myRight, then
 *  fx, fz, loR, hiR, clearance (in; through here, not arguments: doubles passed to a call are boxed) */
const OB = new Float64Array(8), IV = new Float64Array(64);
/** people standing in my way (crowdAround), for the way round (clearOfObstacles): lateral place, how far ahead */
const STD = new Float64Array(24); let stdN = 0;
/**
 * Sidewalk furniture across my way (band coordinates): every obstacle in the window blocks [ob - r - c, ob + r + c];
 * the target moves to the nearest point of [loR, hiR] that no interval covers. No free point: stop short of the
 * nearest one ahead. `now`: only what I'm alongside or about to touch (the last word after the corner taper, the
 * crowd and the crosswalk queue had their say), else the look-ahead. Returns whether a solid one (r >= 0.4: a subway
 * well, a newsstand, a bench, a mailbox) was in it.
 */
/** how far past the strip's left and right edge the way round goes (clearOfObstacles) */
const WIDE = [0, 0];
function clearOfObstacles(S: SimCore, p: Ped, now: boolean): boolean {
  WIDE[0] = WIDE[1] = 0; const target = OB[0], mr = OB[2], r0 = p.lat * p.dir, fx = OB[3], fz = OB[4], loR = OB[5], hiR = OB[6], c = OB[7];
  let n = 0, big = false, hit = false, stopAt = 1e9;
  GQ[0] = p.x + fx * (now ? 1 : 2); GQ[1] = p.z + fz * (now ? 1 : 2); GQ[2] = now ? 2.5 : 3; const OG = S.obsGrid, nc = OG.cellsNearQ(cellBuf), oIds = OG.ids, oSt = OG.start, oCnt = OG.count;
  for (let ci = 0; ci < nc; ci++) { const h = cellBuf[ci]; for (let cj = oSt[h], ce = cj + oCnt[h]; cj < ce && n < 32; cj++) {
    const o = S.obstacles[oIds[cj]]; if (now && o.r < 0.4) continue;
    const rx = o.x - p.x, rz = o.z - p.z, ahead = rx * fx + rz * fz, ob = r0 + (rx * -fz + rz * fx);
    if (now ? Math.abs(ahead) > o.r + 0.4 : ahead <= -o.r - 0.2 || ahead >= 2.2 + o.r * 1.4) continue;
    if (Math.abs(ob - mr) < o.r + 0.45 + (now ? 0 : 1)) hit = true; // (in my way, or near enough that its neighbour might be)
    IV[n++] = ob - o.r; IV[n++] = ob + o.r;
    if (o.r >= 0.4) big = true;
    if (ahead > 0) stopAt = Math.min(stopAt, ahead - o.r);
  } }
  // people standing about (someone chatting by the wall): the same choice of a gap wide enough, not the side each one alone suggests
  const nS = n;
  for (let k = 0; k < stdN && n < 62 && p.goal?.balked !== 2; k += 2) { const at = STD[k], ahead = STD[k + 1]; if (now) break; if (Math.abs(at - mr) < 1.7) hit = true; IV[n++] = at - 0.22; IV[n++] = at + 0.22; if (ahead > 0) stopAt = Math.min(stopAt, ahead - 0.22); }
  if (!hit) return false;
  // the nearest free point to the target: the target itself, or an interval's edge
  // (a narrow gap: with the clearance that's left there, turned sideways, rather than standing before it for good; and
  //  after some seconds with no gap at all, past the end of it over the kerb line's edge)
  let best = NaN, bd = 1e9;
  for (let t = 0; t < 3 && best !== best; t++) { if (t === 2 && p.jamT < 4 && p.wideT <= S.t) break; const m0 = t === 0 ? c : t === 1 ? Math.min(c, 0.22) : -0.12;
    const E = S.net.g.walkEdges[p.edge], kr = t === 2 && E.kind === WalkKind.Sidewalk ? -E.side * p.dir : 0, lo = loR - (kr < 0 ? 0.28 : 0), hi = hiR + (kr > 0 ? 0.28 : 0);
  for (let k = -2; k < n; k += 2) {
    const mk = k >= nS ? Math.max(m0, 0.31) : m0, cand = k < 0 ? target : IV[k] - mk, cand2 = k < 0 ? target : IV[k + 1] + mk;
    for (let e = 0; e < 2; e++) {
      const x = Math.max(lo, Math.min(hi, e ? cand2 : cand)); let free = true;
      for (let m = 0; m < n; m += 2) { const mm = m >= nS ? Math.max(m0, 0.31) : m0; if (x > IV[m] - mm + 1e-6 && x < IV[m + 1] + mm - 1e-6) { free = false; break; } }
      if (free && Math.abs(x - target) < bd) { bd = Math.abs(x - target); best = x; }
    }
  } }
  if (best === best && S.net.g.walkEdges[p.edge].half < 0.5) best = Math.max(loR - 0.2, Math.min(hiR + 0.2, best)); // (the tip of an island, two people wide: the next step out is the road)
  if (best === best) { OB[0] = best; WIDE[0] = Math.max(0, loR - best); WIDE[1] = Math.max(0, best - hiR); if (WIDE[0] + WIDE[1] > 0) p.wideT = S.t + 3; }
  else if (stopAt < 0.6) { OB[1] = 0; p.jamT = Math.min(8, p.jamT + 0.1); }
  return big;
}
/**
 * maxPeds is a hard ceiling on everyone in S.peds: regulars, police, vendors, cast and scene people count against it
 * (oversight, 9.4: the renderer is sized pool + occupants). Over it, ordinary walkers go: the farthest one out of
 * sight first, the farthest one at all once 3 over (a fade-distance pop beats a renderer overflow). Never cast,
 * script, cops, vendors, regulars, incident drivers or anyone on an errand. One per step, so a burst (a train
 * emptying) drains over a second or two.
 */
function shedOverCap(S: SimCore, view: NonNullable<SimCore['view']>) {
  let best: Ped | null = null, bd = -1, hid: Ped | null = null, hd = -1;
  for (const p of S.peds) {
    if (!p.alive || p.onRoad || p.castId || p.scriptId || p.goal || p.cop || p.cop2 || p.vendor || p.regular || p.incidentCar !== undefined || p.door !== undefined || p.deliverV !== undefined || p.arch.def.id === 'npc.dog_walker') continue; // (nobody mid-crossing; a dog walker takes the dog with them)
    const d = hyp(p.x - view.x, p.z - view.z);
    if (d > bd) { bd = d; best = p; }
    if (d > hd && d > 30 && pedOutOfView(S, p.x, p.z)) { hd = d; hid = p; }
  }
  const p = hid ?? (S.peds.length > S.maxPeds + 2 ? best : null);
  if (p) { despawnPed(S, p); S.stats.despawnedP++; }
}

/** a patrolman's beat: two or three in sight of a busy avenue, never two on one corner */
function copRoom(S: SimCore, x: number, z: number): boolean {
  let n = 0; for (const p of S.peds) if (p.alive && p.arch.behaviour === 'beat_cop') { if (hyp(p.x - x, p.z - z) < 70) return false; n++; }
  return n < Math.max(1, Math.round(S.maxPeds / 170));
}
/** a sidewalk of the field, a busy street's oftener than a quiet one's */
function pickStreet(S: SimCore, F: PField, W: Want): number { const c = W.cum, r = S.rng.next() * c[c.length - 1]; let a = 0, b = c.length - 1; while (a < b) { const m = (a + b) >> 1; if (c[m] > r) b = m; else a = m + 1; } return F.edges[a]; }
export function spawnPeds(S: SimCore, budget: number, full: boolean) {
  const net = S.net, g = net.g;
  const F = pedField(S), R = F.R;
  S.ringP[0] = R * 0.6; S.ringP[1] = R;
  const target = pedTarget(S);
  let n = pedCountEff(S);
  if (n >= target || !F.edges.length) return;
  const nb = F.walkM.length, occ = new Float32Array(nb), cutW = S.offCut && S.view ? 1 / (1 - S.offCut) : 1;
  for (const p of S.peds) { if (S.standing && S.standing.has(p.id)) continue; const b = Math.floor(hyp(p.x - S.focus.x, p.z - S.focus.z) / BAND_P); if (b < nb) occ[b] += cutW !== 1 && offCutWalker(p) && inOffCut(S, p.x, p.z) ? cutW : 1; }
  const batch: number[] = [], full_ = sidewalkFull(S), W_ = wanted(S);
  // walkers the behind-view cull took (shopDebt) come back out of a shop in view: the pool stays the same size and the
  // people move from where nobody looks to the near street the camera does see
  const near = S.view && shopDebt.get(S) ? F.edges.filter((e) => { const p = g.walkEdges[e].pts; for (let k = 0; k < p.length; k += 2) if (hyp(p[k] - S.view!.x, p[k + 1] - S.view!.z) < S.view!.fade + 40) return true; return false; }) : [];
  // 42nd Street's evening: up to four in ten of all the people are on that one block while the player is by it
  let deuce = 0, strip: number[] | null = null; if (Math.abs(S.focus.z - DEUCE.z) < 90 && S.focus.x > DEUCE.x0 - 60 && S.focus.x < DEUCE.x1 + 60) { const k = deuceHour(S.minute) * (S.weather === 'rain' ? 0.5 : 1); if (k > 0) { strip = deuceWalks(S); deuce = Math.round(S.maxPeds * 0.4 * k); for (const p of S.peds) if (p.alive && strip.includes(p.edge)) deuce--; if (deuce <= 0 || !strip.length) strip = null; } }
  for (let tries = 0; n < target && tries < budget * 6 && budget > 0; tries++) {
    const pull = strip !== null && deuce > 0 && (tries & 3) !== 0;
    const debt = near.length && (shopDebt.get(S) ?? 0) > 0 && (tries & 1) === 0;
    const edge = pull ? strip![S.rng.int(strip!.length)] : debt ? near[S.rng.int(near.length)] : pickStreet(S, F, W_);
    const len = net.walkLen[edge];
    if (len < 4) continue;
    if (S.edgeOcc && S.edgeOcc.length > edge && S.edgeOcc[edge] > Math.max(SPAWN_OK * Math.max(1, net.walkHi[edge] - net.walkLo[edge]), full_[edge] / 30) * len) continue;
    if (S.nodeOcc && len < 120 && Math.max(S.nodeOcc[g.walkEdges[edge].a], S.nodeOcc[g.walkEdges[edge].b]) > NODE_OK * 1.5) continue; // (nor on the way to a packed corner)
    if (!pull && S.edgeOcc && S.edgeOcc.length > edge && S.edgeOcc[edge] >= Math.max(1, (full_[edge] * len) / 30)) continue; // (as full as that street is at this hour)
    const s = S.rng.range(1, len - 1);
    sampleAt(g.walkEdges[edge].pts, net.walkCum[edge], s, tmp);
    const d = hyp(tmp[0] - S.focus.x, tmp[1] - S.focus.z);
    if (d > R) continue;
    if (S.react && S.react.scares.length && S.react.keptClear(tmp[0], tmp[1])) continue; // (shots were fired here a minute ago)
    // in view inside the fade distance: only stepping out of a shop (at the building line, 15 m or more off), the way
    // GTA V feeds a street the camera stands in from its doorways. Without it the first 60 m in view fill only by walking
    // in, and the cone held 9 + 13 people at 0-30 / 30-60 m against 97 at 60-90 (W 22nd at 15:00)
    let shopDoor = false;
    if (S.cut && inCut(S, tmp[0], tmp[1], 1)) continue; // (nobody steps out into a cutscene's shot or onto its marks)
    if (!full && !pedOutOfView(S, tmp[0], tmp[1]) && (d < R * 0.6 || (S.view && d < S.view.fade))) { if (!S.view || d < 15 || !(debt || S.rng.chance(0.3)) || blankFront(tmp[0], tmp[1])) continue; shopDoor = true; if (debt) shopDebt.set(S, shopDebt.get(S)! - 1); }
    const band = Math.floor(d / BAND_P);
    if (!pull && occ[band] >= Math.max(1, target * W_.ring[band] * 1.1) * (W_.short ? viewWeight(S, tmp[0], tmp[1]) : 1)) continue; // fuller where the camera looks
    const cw = cutW !== 1 && inOffCut(S, tmp[0], tmp[1]) ? cutW : 1; // (a walker out where the cut thins counts for more)
    occ[band] += cw;
    if (S.densityHook && S.rng.next() > S.densityHook(tmp[0], tmp[1], 'ped')) continue;
    // crowds thicken toward the playable edge (BOUNDARIES layer 3)
    const ramp = Math.max(0, Math.min(1, 1 - edgeDistanceCoarse(tmp[0], tmp[1], edgeDistance) / EDGE.RAMP));
    if (!full && S.rng.next() > 0.5 + 0.5 * ramp) continue;
    let arch = districtPick(S, tmp[0], tmp[1], S.dow) ?? S.reg.pick((a) => a.behaviour !== 'driver' && a.behaviour !== 'critter' && a.behaviour !== 'vendor', tmp[0], tmp[1], S.minute, S.rng.next()); // vendors: vendors.ts
    if (arch && arch.behaviour === 'beat_cop' && !copRoom(S, tmp[0], tmp[1])) arch = S.reg.pick((a) => a.behaviour === 'walker' || a.behaviour === 'commuter', tmp[0], tmp[1], S.minute, S.rng.next());
    if (!arch) continue;
    const p = newPed(S, arch, edge, s);
    if (shopDoor) { bandAt(S, edge, s); p.lat = (g.walkEdges[edge].side > 0 ? BAND[1] : BAND[0]) * 0.95; }
    // out of sight behind the camera: mostly walking the way it looks (into view). The camera's own long block is fed
    // from both ends this way; new walkers never appear in view inside the fade, so otherwise everyone it sees walks
    // toward it in one file (oversight board 110b: W 22nd St at 15:00 was 100% one way within 60 m)
    if (S.view && !full && d < 100 && pedOutOfView(S, tmp[0], tmp[1])) {
      const v = S.view, bx = tmp[0] - v.x, bz = tmp[1] - v.z, along = (tmp[2] * v.dx + tmp[3] * v.dz);
      if ((bx * v.dx + bz * v.dz) < 0 && Math.abs(along) > 0.5 && S.rng.chance(0.8)) p.dir = along > 0 ? 1 : -1;
    }
    // personal space from the first frame: not on top of anyone already there or placed in this batch
    { const E = g.walkEdges[edge]; sampleAt(E.pts, net.walkCum[edge], s, tmp); const px = tmp[0] - tmp[3] * p.lat, pz = tmp[1] + tmp[2] * p.lat;
      let close = false; S.pGrid.query(px, pz, 0.8, (i) => { const q = S.peds[i]; if (q && q.alive && hyp(q.x - px, q.z - pz) < 0.8) close = true; });
      if (!close && inSolid(S, px, pz)) close = true; // (never inside a bench, a newsstand or a subway well)
      for (let b = batch.length - 2; b >= 0 && !close; b -= 2) if (hyp(batch[b] - px, batch[b + 1] - pz) < 0.8) close = true;
      if (close) { sampleAt(E.pts, net.walkCum[edge], s, tmp); continue; }
      batch.push(px, pz); sampleAt(E.pts, net.walkCum[edge], s, tmp); }
    if (arch.behaviour === 'vendor') {
      const sp = freeSpot(S, tmp[0], tmp[1], 60, [SpotKind.Storefront, SpotKind.Corner]);
      if (sp < 0) continue;
      const spot = g.spots[sp];
      p.edge = spot.edge; p.s = Math.min(spot.s, net.walkLen[spot.edge]); p.spot = sp; S.spotOwner[sp] = p.id;
      addPed(S, p); p.state = 'vendor'; p.x = spot.x; p.z = spot.z; p.px = p.x; p.pz = p.z; p.yaw = p.pyaw = spot.heading; p.onRoad = false;
    } else if (arch.behaviour === 'commuter' && S.rng.chance(0.25)) {
      // emerge from a subway entrance
      const sp = freeSpot(S, tmp[0], tmp[1], 120, [SpotKind.Subway]);
      if (sp >= 0) { // one at a time up a stair: skip it while someone is still on the top step
        const q = g.spots[sp]; let busy = !stairUsable(S, q.x, q.z);
        S.pGrid.query(q.x, q.z, 1.5, (i) => { const o = S.peds[i]; if (o && o.alive && hyp(o.x - q.x, o.z - q.z) < 1.2) busy = true; });
        for (const o of S.peds) if (!busy && o.alive && o.state === 'free' && hyp(o.x - q.x, o.z - q.z) < 1.2) busy = true; // (spawned this step: not in the grid yet)
        if (busy) continue; // (try again on a later spawn)
      }
      if (sp < 0) { addPed(S, p); }
      else {
        const spot = g.spots[sp];
        // up the stairs a few abreast, heading for different points on the sidewalk (not one file through one spot)
        p.edge = spot.edge; p.s = Math.max(0.1, Math.min(spot.s + S.rng.range(-1.5, 1.5), net.walkLen[spot.edge] - 0.1));
        const e = g.walkEdges[p.edge]; sampleAt(e.pts, net.walkCum[p.edge], p.s, tmp);
        const j = S.rng.range(-0.5, 0.5); // abreast along the sidewalk (never toward the building)
        addPed(S, p); p.x = p.px = spot.x + tmp[2] * j; p.z = p.pz = spot.z + tmp[3] * j;
        p.toEdge = p.edge; p.toS = p.s; goFree(p, tmp[0], tmp[1], 'attach');
        S.emit('subwayExit', { id: p.id, x: spot.x, z: spot.z });
      }
    } else {
      addPed(S, p);
      if (arch.behaviour === 'loiterer' || (arch.behaviour === 'commuter' && S.rng.chance(0.4))) assignGoal(S, p);
      else if (n + 2 < target && S.rng.chance(groupChance(S.minute))) n += spawnGroup(S, p, tmp[0], tmp[1]);
    }
    n += cw; budget--; if (pull) deuce -= 1 + (p.mates ?? 0);
  }
}

/** Share of strollers out with company: couples and friends in the evening, mostly alone at rush hour. */
function groupChance(minute: number): number {
  const h = minute / 60;
  return h >= 18 && h < 23.5 ? 0.4 : h >= 11.5 && h < 14 ? 0.36 : (h >= 7 && h < 9.5) || (h >= 16.5 && h < 18) ? 0.16 : 0.38; // (oversight: 20-30% of the street in twos and threes off-peak)
}
/** One or two companions for `p`, abreast of them and at their pace (followers keep p's id in .mate). */
function spawnGroup(S: SimCore, p: Ped, x: number, z: number): number {
  const k = S.rng.chance(0.3) ? 2 : 1; // (threes nearly as often as twos: friends out shopping)
  bandAtP(S, p);
  const lr0 = p.dir > 0 ? (BAND[0] + BAND[1]) / 2 : -(BAND[0] + BAND[1]) / 2; // leader in the middle of the band (room both sides)
  p.laneF = 0; p.hug = undefined; p.lat = lr0 * p.dir; p.mates = 0;
  p.speed = Math.min(p.speed, p.arch.walkSpeed * 0.95); // company strolls
  let made = 0;
  for (let i = 0; i < k; i++) {
    const arch = S.reg.pick((a) => a.behaviour === 'walker', x, z, S.minute, S.rng.next());
    if (!arch) break;
    const side = i === 0 ? (S.rng.chance(0.5) ? 1 : -1) : -(p.mateSide ?? 1);
    const q = newPed(S, arch, p.edge, Math.max(0.1, Math.min(S.net.walkLen[p.edge] - 0.1, p.s + S.rng.range(-0.25, 0.25))));
    q.dir = p.dir; q.mate = p.id; q.mateSide = side; q.speed = p.speed; q.hug = undefined; q.laneF = Math.max(-0.6, Math.min(0.6, q.laneF ?? 0));
    q.lat = (lr0 + side * 0.78) * p.dir;
    if (i === 0) p.mateSide = side;
    addPed(S, q); p.mates++; made++;
  }
  return made;
}

function assignGoal(S: SimCore, p: Ped) {
  const kinds = p.arch.behaviour === 'commuter' ? [SpotKind.Subway] : p.arch.behaviour === 'loiterer' ? [SpotKind.Stoop, SpotKind.Storefront, SpotKind.Corner, SpotKind.Subway] : [SpotKind.BusStop];
  p.goalSpot = freeSpot(S, p.x, p.z, 220, kinds);
}

/** how many the sidewalks round the player hold when each is as full as its street is at this hour (a pool of POOL_BASE and more; the hour's density divided out: pedTarget puts it back) */
interface Want { t: number; n: number; /** running sum over the field's sidewalks */ cum: Float64Array; /** each ring's share of it */ ring: Float64Array; /** the streets want more people than the pool holds: they stand close where the player is, and thin out past 80 m */ short: boolean }
const wants = new WeakMap<SimCore, Want>();
function streetsWant(S: SimCore): number { return wanted(S).n; }
function wanted(S: SimCore): Want {
  const F = pedField(S); let W = wants.get(S); if (!W) wants.set(S, W = { t: -99, n: 0, cum: new Float64Array(0), ring: new Float64Array(F.walkM.length), short: false }); if (S.t - W.t < 1 && S.t >= W.t && W.cum.length === F.edges.length) return W; W.t = S.t;
  if (W.cum.length !== F.edges.length) W.cum = new Float64Array(F.edges.length); W.ring.fill(0); let i = 0, seen = 0;
  const full = sidewalkFull(S), cum = S.net.walkCum; let n = 0;
  for (const e of F.edges) { const P = S.net.g.walkEdges[e].pts, len = cum[e][cum[e].length - 1]; let inside = 0, near = 0; const m = Math.max(1, Math.round(len / 15)); for (let k = 0; k < m; k++) { sampleAt(P, cum[e], ((k + 0.5) / m) * len, tmp); const d = hyp(tmp[0] - S.focus.x, tmp[1] - S.focus.z); if (d < F.R) { inside++; const b = Math.floor(d / BAND_P), k2 = W.short ? (d < 45 ? 2.2 : d < 80 ? 1 : 0.45) : 1; near += k2; if (b < W.ring.length) W.ring[b] += (full[e] / 30) * (len / m) * k2; } } n += (full[e] / 30) * len * (inside / m); seen += (full[e] / 30) * len * (near / m); W.cum[i++] = seen; }
  for (let b = 0; b < W.ring.length; b++) W.ring[b] /= seen || 1;
  const hour = Math.min(districtLift(S).cap, Math.max(pedDensity(S.minute), districtLift(S).ped));
  W.n = Math.max(S.maxPeds * 0.12, (n * 1.05 * Math.min(1, S.maxPeds / POOL_BASE)) / Math.max(0.1, hour)); W.short = W.n > S.maxPeds; return W; // (some of them on the crosswalks, in doorways, at a cart)
}
/** The hour's crowd (and the weather's). */
function pedTarget(S: SimCore): number { return Math.round(Math.min(S.maxPeds, streetsWant(S)) * Math.min(districtLift(S).cap, Math.max(pedDensity(S.minute), districtLift(S).ped)) * (S.weather === 'rain' ? 0.6 : 1)); }
/** how many people the street counts as holding: with the off-screen cut on, each walker in the cut zone stands for
 *  1 / (1 - cut) of them, so spawning, the hour's target and the cull see the same street as with the cut off and only
 *  the zone nobody sees thins (in view nothing changes: the band caps still find it as full as ever) */
function pedCountEff(S: SimCore): number {
  let n = S.peds.length;
  if (S.standing && S.standing.size) n -= Math.max(0, Math.min(S.standing.size, S.maxPeds - pedTarget(S))); // (the crowd under the marquees comes on top of the street's own, up to the pool)
  if (!S.offCut || !S.view) return n;
  const w = 1 / (1 - S.offCut) - 1;
  for (let i = 0; i < S.peds.length; i++) { const p = S.peds[i]; if (offCutWalker(p) && inOffCut(S, p.x, p.z)) n += w; }
  return n;
}
/** the kind of person the off-screen cut takes: an ordinary walker (no cast, regulars, cops, vendors, company, errands) */
export const ordinaryWalker = offCutWalker;
function offCutWalker(p: Ped): boolean {
  return p.state === 'walk' && !p.castId && !p.regular && !p.goal && !p.cop2 && !p.cop && !p.vendor && !p.carry && p.mate === undefined && !p.mates && p.deliverV === undefined;
}
/** A ped appears at the kerb nearest (x,z): cab drop-offs, bus alighting. */
export function spawnPedAt(S: SimCore, x: number, z: number, reason: string) {
  if (S.react?.keptClear(x, z)) return;
  if (reason !== 'subwayExit') if (S.peds.length >= S.maxPeds || pedCountEff(S) >= pedTarget(S) * 1.15) return; // (a full street at this hour: they went another way)
  const near = S.net.sidewalksNear(x, z, 20, new Set());
  let best = -1, bd = 15, bs = 0;
  for (const e of near) { const pr = projectOnPolyQ(S.net.g.walkEdges[e].pts, x, z); if (pr.d < bd) { bd = pr.d; best = e; bs = pr.s; } }
  if (best < 0) return;
  const arch = S.reg.pick((a) => a.behaviour === 'walker' || a.behaviour === 'commuter', x, z, S.minute, S.rng.next());
  if (!arch) return;
  // people coming up the same stairs don't all stand on one point: spread along and across the band
  const E = S.net.g.walkEdges[best];
  const p = newPed(S, arch, best, Math.max(0.1, Math.min(bs + S.rng.range(-1.2, 1.2), S.net.walkLen[best] - 0.1)));
  bandAt(S, best, p.s); // corners: the band tapers (as for walkers)
  p.lat = S.rng.range(Math.max(BAND[0], -1.2), Math.min(BAND[1], 1.2)); void E;
  addPed(S, p);
  S.emit(reason, { id: p.id, x: p.x, z: p.z });
}

/** A ped of a given archetype on the sidewalk nearest (x,z) (wildlife feeders, scripted spawns). */
/** the point of a sidewalk nearest to (x, z), within r */
export function sidewalkAt(S: SimCore, x: number, z: number, r: number): [number, number] | null {
  let best: [number, number] | null = null, bd = r; const o: [number, number, number, number] = [0, 0, 0, 0];
  for (const e of S.net.sidewalksNear(x, z, r, new Set())) { const pts = S.net.g.walkEdges[e].pts, pr = projectOnPolyQ(pts, x, z); if (pr.d < bd) { bd = pr.d; sampleAt(pts, S.net.walkCum[e], pr.s, o); best = [o[0], o[1]]; } }
  return best;
}

export function spawnPedNear(S: SimCore, x: number, z: number, arch: ArchetypeRt, r: number): Ped | null {
  const near = S.net.sidewalksNear(x, z, r, new Set());
  let best = -1, bd = r, bs = 0;
  for (const e of near) { const pr = projectOnPolyQ(S.net.g.walkEdges[e].pts, x, z); if (pr.d < bd) { bd = pr.d; best = e; bs = pr.s; } }
  if (best < 0) return null;
  const p = newPed(S, arch, best, Math.max(0.1, Math.min(bs, S.net.walkLen[best] - 0.1)));
  p.lat = 0; addPed(S, p);
  return p;
}

export function despawnPed(S: SimCore, p: Ped) {
  p.alive = false;
  if (p.spot >= 0 && S.spotOwner[p.spot] === p.id) S.spotOwner[p.spot] = -1;
  if (p.hail) { const i = S.hails.indexOf(p.hail); if (i >= 0 && p.hail.claimedBy < 0) S.hails.splice(i, 1); else p.hail.ped = -1; p.hail = null; }
}

// ------------------------------------------------------------------ traffic gap checks
/**
 * Is it safe to step onto crosswalk `walkEdge`? Off the walk signal (unsignalled corners, jaywalkers): only with no
 * traffic coming. On the walk signal (walkPhase) people step off unless a car will actually be across the crosswalk
 * before it can stop: drivers still short of the junction see them and yield at the line (traffic.ts gives way to
 * people on a crosswalk), so a turning stream through a big junction no longer holds a corner crowd through its whole
 * Walk. A car already in the junction still has the crosswalk until it's past (stopping in the box gridlocks it).
 */
const NO_IDS: readonly number[] = [];
/** the waiting time handed to trafficClearForCrosswalk */
const PW = new Float64Array(1);
/** A driver standing at the light on lane l who has the green, or will before I'm most of the way over: against the light people
 *  go through cars waiting at red, not in front of ones that may go (that held whole avenues at the line all through their green). */
function aboutToGo(S: SimCore, v: Vehicle, l: number, over: number): boolean {
  if (v.state !== 'drive' || (v.waitT > 12 && v.blockedBy === 'box')) return false;
  const sig = S.net.laneSignalAt(l, S); if (sig === 3) return false; if (sig === 0) return true;
  const L = S.net.g.links[l]; return sig === 2 && S.net.timeToGreen(L.endJ, S.net.g.junctions[L.endJ].arms[L.endArm].phase, S.t) < over * 0.7;
}
function trafficClearForCrosswalk(S: SimCore, walkEdge: number, walkPhase = false): boolean {
  const pedWait = PW[0];
  const net = S.net, e = net.g.walkEdges[walkEdge];
  // a siren coming: nobody steps off the kerb (those already crossing finish)
  if (S.sirens.length) { const mx = (e.pts[0] + e.pts[e.pts.length - 2]) / 2, mz = (e.pts[1] + e.pts[e.pts.length - 1]) / 2; for (let i_sv = 0, a_sv = S.sirens, sv = a_sv[0]; i_sv < a_sv.length; sv = a_sv[++i_sv]) if (hyp(sv.x - mx, sv.z - mz) < 40 && hyp(sv.vx, sv.vz) > 2) return false; } // (a unit parked on scene with its lights going holds nobody)
  const over = net.walkLen[walkEdge] / 1.5; // (s to get across)
  const xc = S.crossConns.get(walkEdge) ?? NO_IDS;
  for (let ck = 0; ck < xc.length; ck++) { const c = xc[ck];
    if (!S.occ[c].length) continue;
    if (!walkPhase) return false;
    const crs = net.g.links[c].crossings; let cr = crs[0]; for (let q = 0; q < crs.length; q++) if (crs[q].walkEdge === walkEdge) { cr = crs[q]; break; }
    // a car in the junction on it or that can't stop short of it (one already past doesn't count; one further back
    // turning slowly yields to people on the walk, and stops for them at the crossing; waiting out a stream of
    // turners would starve the crosswalk)
    for (let i_v = 0, a_v = S.occ[c], v = a_v[0]; i_v < a_v.length; v = a_v[++i_v]) { const nose = cr.s - v.s - v.len / 2; if (nose + v.len > -1 && (nose < 2.5 || v.v > 1 && nose < 3 + (v.v * v.v) / 6)) return false; }
  }
  const lanes = net.approachLanes.get(e.owner * 16 + e.arm) ?? NO_IDS;
  for (let i_l = 0, a_l = lanes, l = a_l[0]; i_l < a_l.length; l = a_l[++i_l]) for (let i_v = 0, a_v = S.occ[l], v = a_v[0]; i_v < a_v.length; v = a_v[++i_v]) {
    const dEnd = net.len[l] - v.s;
    if (!walkPhase && dEnd < 25 && aboutToGo(S, v, l, over)) return false;
    if (walkPhase ? v.v > 1 && dEnd < 3 + (v.v * v.v) / 6 : dEnd < 35 && v.v > 1) return false; // (on the walk: only one that can't stop short at 3 m/s²)
  }
  // vehicles about to turn through it from other arms; and a car that has waited at the line for a
  // while gets to go (New York drivers nudge through a stream of walkers; it also prevents starvation)
  const J = net.g.junctions[e.owner];
  for (let k = 0; k < J.arms.length; k++) for (let i_l = 0, a_l = net.approachLanes.get(e.owner * 16 + k) ?? NO_IDS, l = a_l[0]; i_l < a_l.length; l = a_l[++i_l]) for (let i_v = 0, a_v = S.occ[l], v = a_v[0]; i_v < a_v.length; v = a_v[++i_v]) {
    if (v.next < 0 || !xc.includes(v.next)) continue;
    const dEnd = net.len[l] - v.s;
    if (!walkPhase && dEnd < 18 && aboutToGo(S, v, l, over)) return false;
    if (walkPhase ? v.v > 0.5 && dEnd < 3 + v.v * 1.5 : dEnd < (pedWait > 20 ? 10 : 25) && v.v > 0.5) return false;
    if (dEnd < v.len / 2 + 4 && v.waitT > 6 && v.waitT > pedWait && net.laneSignalAt(l, S) !== 2 /* not red */ && (v.blockedBy === 'peds' || v.blockedBy === '')) return false; // (only a car that's waiting on the walkers alone: one held by the opposing stream can't go anyway, and holding the walk for it starved the prow's crossings)
  }
  return true;
}

/** Running for it: over the crosswalk if every car that could reach it can still stop (reaction 0.75 s, 7 m/s² braking,
 *  2 m to spare), or is standing. */
export function dashClear(S: SimCore, walkEdge: number): boolean {
  const net = S.net, e = net.g.walkEdges[walkEdge];
  for (const c of S.crossConns.get(walkEdge) ?? NO_IDS) {
    const cr = net.g.links[c].crossings.find((q) => q.walkEdge === walkEdge); if (!cr) continue;
    for (const v of S.occ[c]) { const nose = cr.s - v.s - v.len / 2; if (nose + v.len > -1 && nose < 2 + (v.v > 0.5 ? v.v * 0.75 + (v.v * v.v) / 14 : 0)) return false; }
  }
  for (const l of net.approachLanes.get(e.owner * 16 + e.arm) ?? NO_IDS) for (const v of S.occ[l]) if (v.v > 1 && net.len[l] - v.s - v.len / 2 < 2 + v.v * 0.75 + (v.v * v.v) / 14) return false;
  return true;
}

function trafficClearMidblock(S: SimCore, road: number, x: number, z: number): boolean {
  for (const l of S.net.roadLanes[road]) for (const v of S.occ[l]) {
    const d = hyp(v.x - x, v.z - z);
    if (d < 45 && (v.v > 0.5 || d < 8)) {
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      if ((x - v.x) * fx + (z - v.z) * fz > -4) return false; // approaching or alongside
    }
  }
  return true;
}

/** Nobody steps out in front of a car inside its stopping distance (reaction 0.75 s, 7 m/s² braking, 3 m to spare):
 *  the chase's gap check, which accepts a near-miss where the everyday one (trafficClearMidblock) waits for an empty street. */
export function noCarWithinStopping(S: SimCore, road: number, x: number, z: number, needT = 0, between = false): boolean {
  for (const l of S.net.roadLanes[road]) for (const v of S.occ[l]) {
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), ahead = (x - v.x) * fx + (z - v.z) * fz, side = Math.abs((x - v.x) * -fz + (z - v.z) * fx);
    if (side > 14 || ahead < -3) continue; // (behind it, or on another street)
    if (between && v.v < 0.5) continue; // (standing in the queue: they walk through between)
    if (ahead < v.v * 0.75 + (v.v * v.v) / 14 + 3) return false;
    if (needT > 0 && v.v > 0.5 && ahead / v.v < needT) return false; // (here before I'd be over)
  }
  return true;
}
/** Following someone who is across the street: over mid-block instead of round by the corner. A cop chasing does it
 *  whenever the target is over there (a gap in the traffic, near-misses accepted); an escort only when they'd otherwise
 *  fall more than ~8 m behind, and only into an empty street: otherwise they wait for the Walk, as a 1974 New Yorker
 *  with a stranger in tow would. Never into a car's stopping distance. */
function followAcross(S: SimCore, p: Ped): boolean {
  const net = S.net, g = net.g, E = g.walkEdges[p.edge], G = p.goal!;
  if ((p.state !== 'walk' && p.state !== 'hold') || E.kind !== WalkKind.Sidewalk || E.opposite < 0) return false;
  const len = net.walkLen[p.edge]; if (p.s < 3 || p.s > len - 3) return false; // (at the corner: the crosswalk's right there)
  const t = goalTarget(S, p); if (!t) return false;
  const O = g.walkEdges[E.opposite], prT = projectOnPoly(O.pts, t.x, t.z), prMe = projectOnPoly(E.pts, t.x, t.z), prF0 = projectOnPoly(O.pts, p.x, p.z);
  // (they've stepped off my sidewalk into the street between, or are on the far one; not at the block's end, where
  //  they're on the crosswalk and I take it too)
  if (prMe.d < 2.5 || prT.d > prF0.d - 1 || prMe.s < 4 || prMe.s > len - 4) return false;
  // (an escort: only when waiting for the Walk would leave them more than ~8 m behind, i.e. the way round by the corner
  //  is 8 m longer than straight over: 4 m or more from the corner; nearer it, the crosswalk)
  const chase = !!G.urgent;
  if (!chase && Math.min(p.s, len - p.s) < 4) return false;
  const road = E.owner;
  if (!noCarWithinStopping(S, road, p.x, p.z, chase ? 0 : g.roads[road].width / 1.6 + 1.5)) return false; // (an escort: a real gap, nothing arriving before they'd be over and a moment more)
  const lenO = net.walkLen[E.opposite], prF = prF0;
  if (prF.d > g.roads[road].width + 2 * (g.roads[road].sidewalk * 0.42 + 0.5) + 1.5) return false; // (a sidewalk that isn't just across)
  const ts = Math.max(2, Math.min(lenO - 2, prF.s + Math.max(-6, Math.min(6, prT.s - prF.s)))); // (on a slant toward them, as people cut over)
  sampleAt(O.pts, net.walkCum[E.opposite], ts, tmp);
  p.toEdge = E.opposite; p.toS = ts; p.jaywalking = true; p.onRoad = true; p.path = []; G.replanT = 0; // (look again the moment they're over)
  goFree(p, tmp[0], tmp[1], 'attach'); S.stats.jaywalks++;
  S.emit('jaywalk', { id: p.id, x: p.x, z: p.z, midblock: true, follow: true });
  return true;
}
function copNear(S: SimCore, x: number, z: number): boolean {
  let near = false;
  S.pGrid.query(x, z, 30, (i) => { if (S.peds[i].cop) near = true; });
  return near;
}

/** Would stepping `look` metres along (fx,fz) put this ped against a vehicle body? Peds in the road stop rather than walk into cars. */
/**
 * A place to wait at the kerb for the crosswalk `cw`: a loose clump on the sidewalk around the crosswalk's mouth,
 * 2-3 deep and uneven, not a rank along the kerb. Candidate spots on a jittered grid (rows back from the corner,
 * columns across the band, a metre of the building side left free on wide sidewalks) are taken nearest the mouth
 * first, each person with their own jitter on the distance, so the crowd grows outward as a ragged half-disc on the
 * side the crosswalk leaves from. On a traffic island (arrived by crosswalk) they stand in two shallow rows.
 * Also notes the kerb lip nearest the mouth (leanS/leanL): the impatient step up to it after a while.
 */
const slotTaken: number[] = [], slotCells: number[] = [];
function waitSlot(S: SimCore, p: Ped, cw: number, node: number) {
  const net = S.net, E = net.g.walkEdges[p.edge];
  p.slotS = -1; p.leanS = -1;
  if (!E) return;
  const island = E.kind === WalkKind.Crosswalk; // arrived by crosswalk onto a median: two shallow rows at its end
  const len = net.walkLen[p.edge], atEnd = p.dir > 0 ? len : 0;
  empty(slotTaken);
  { GQ[0] = p.x; GQ[1] = p.z; GQ[2] = 10; const G = S.pGrid, nc = G.cellsNearQ(slotCells), gi = G.ids, gs = G.start, gc = G.count;
    for (let ci = 0; ci < nc; ci++) { const h = slotCells[ci]; for (let cj = gs[h], ce = cj + gc[h]; cj < ce; cj++) {
      const q = S.peds[gi[cj]]; if (q && q !== p && q.alive && q.edge >= 0 && q.state === 'waitCross' && (q.slotS ?? -1) >= 0) { sampleAt(net.g.walkEdges[q.edge].pts, net.walkCum[q.edge], q.slotS!, tmp); const l = q.slotLat ?? 0; slotTaken.push(tmp[0] - tmp[3] * l, tmp[1] + tmp[2] * l); } // (in the street's own coordinates: two sidewalks meet at a corner)
    } } }
  let pl: (typeof S.actors)[number] | undefined;
  for (let k = 0; k < S.actors.length; k++) { const a = S.actors[k]; if (a.kind === 'player' && hyp(a.x - p.x, a.z - p.z) < 12) { pl = a; break; } }
  // (few of them stand well apart, 0.9 to 1.4 m; as it fills they close up)
  const own = h01Of(p.id * 7 + 3); let apart = island ? 0.62 : slotTaken.length < 16 ? 0.9 + 0.5 * own : slotTaken.length < 24 ? 0.85 + 0.2 * own : SEP_WAIT - 0.05;
  const free = (ss: number, lat: number) => {
    sampleAt(E.pts, net.walkCum[p.edge], ss, tmp); const wx = tmp[0] - tmp[3] * lat, wz = tmp[1] + tmp[2] * lat;
    for (let k = 0; k < slotTaken.length; k += 2) if (hyp(slotTaken[k] - wx, slotTaken[k + 1] - wz) < apart) return false;
    if (pl && hyp(wx - pl.x, wz - pl.z) < pl.radius + 0.6) return false; // not where the player stands
    return !inSolid(S, wx, wz); // (nor in a subway well, on a bench)
  };
  if (island) {
    for (let k = 0; k < 8; k++) {
      const row = k >> 2, ss = atEnd - p.dir * (0.15 + row * 0.45);
      if (ss < 0.1 || ss > len - 0.1) break;
      const lim = Math.min(E.half, 1.0), lat = Math.max(-lim, Math.min(lim, ((k % 4) - 1.5) * 0.6));
      if (free(ss, lat)) { p.slotS = ss; p.slotLat = lat; return; }
    }
    p.slotS = p.s; p.slotLat = p.lat; return;
  }
  // the crosswalk's mouth, a metre out from the corner, in this sidewalk's (s, lat)
  const C = net.g.walkEdges[cw], cp = C.pts, atA = C.a === node, cl = net.walkLen[cw];
  sampleAt(cp, net.walkCum[cw], atA ? Math.min(1, cl / 2) : Math.max(cl - 1, cl / 2), tmp);
  const mx = tmp[0], mz = tmp[1];
  const pr = projectOnPoly(E.pts, mx, mz), mS = pr.s;
  sampleAt(E.pts, net.walkCum[p.edge], mS, tmp);
  const mL = (mx - tmp[0]) * -tmp[3] + (mz - tmp[1]) * tmp[2];
  const kerbLat = -E.side || 1; // lat sign toward the kerb
  let best = Infinity, bS = -1, bL = 0, lipD = Infinity;
  for (let pass = 0; pass < 2 && bS < 0; pass++, apart = SEP_WAIT - 0.05) for (let row = 0; row < 10; row++) for (let col = 0; col < 3; col++) { // (along the kerb, two or three deep: the rest of the pavement is for people going by)
    const k = row * 9 + col, hj = hash2(p.id * 131 + row, col * 17 + cw);
    const back = 0.7 + row * 0.75 + ((hj % 1000) / 1000 - 0.5) * 0.3, ss = atEnd - p.dir * back;
    if (ss < 0.1 || ss > len - 0.1) break;
    bandAt(S, p.edge, ss);
    const kExt = kerbLat < 0 ? -BAND[0] : BAND[1], bExt = kerbLat < 0 ? BAND[1] : -BAND[0]; // reach toward the kerb / the buildings
    const off = 0.25 + col * 0.75 + (row & 1) * 0.3 + (((hj >>> 10) % 1000) / 1000 - 0.5) * 0.3; // in from the kerb edge of the band
    if (kExt - off < -bExt + (kExt + bExt > 1.6 ? 1.5 : 0.3) && col > 0) break; // room for two to pass on the building side (a narrow sidewalk: one row along the kerb)
    const lat = kerbLat * (kExt - off);
    const d = hyp(ss - mS, lat - mL);
    if (col === 0 && d < lipD) { lipD = d; p.leanS = ss; p.leanL = kerbLat * (kExt - 0.15); } // the kerb lip by the mouth
    const score = d + (((hash2(p.id, k + 7 * cw) % 1000) / 1000) - 0.5) * 0.9; // (each their own idea of a good spot: ragged, not rings)
    if (score < best && free(ss, lat)) { best = score; bS = ss; bL = lat; }
  }
  if (bS >= 0) { p.slotS = bS; p.slotLat = bL; return; }
  // corner full: wait a step back from where they stand, somewhere across the band (the separation pass spreads them)
  bandAtP(S, p);
  p.slotS = Math.max(0.1, Math.min(len - 0.1, p.s - p.dir * S.rng.range(0, 1.2))); p.slotLat = S.rng.range(BAND[0], BAND[1]);
}

let hitVeh = -1; // (the vehicle vehicleInWay last found)
function vehicleInWay(S: SimCore, x: number, z: number, fx: number, fz: number, look: number): boolean { VW[0] = x; VW[1] = z; VW[2] = fx; VW[3] = fz; VW[4] = look; return vehicleInWayQ(S); }
/** (x, z, fx, fz, look) for vehicleInWayQ (no boxed double arguments: churn) */
const VW = new Float64Array(5), vwCells: number[] = [];
function vehicleInWayQ(S: SimCore): boolean {
  hitVeh = -1;
  const x = VW[0], z = VW[1], qx = x + VW[2] * VW[4], qz = z + VW[3] * VW[4];
  GQ[0] = qx; GQ[1] = qz; GQ[2] = 16;
  const G = S.vGrid, nc = G.cellsNearQ(vwCells), gi = G.ids, gs = G.start, gc = G.count;
  for (let ci = 0; ci < nc; ci++) { const h = vwCells[ci]; for (let cj = gs[h], ce = cj + gc[h]; cj < ce; cj++) {
    const i = gi[cj], v = S.vehicles[i];
    if (!v.alive) continue;
    const vx = -Math.sin(v.yaw), vz = -Math.cos(v.yaw);
    for (let f = 0.5; f <= 1; f += 0.5) {
      const px = x + (qx - x) * f - v.x, pz = z + (qz - z) * f - v.z;
      // moving cars get a generous margin; a stopped car (often waiting for us) only blocks if we'd walk into it
      const m = v.v > 0.3 ? 0.6 : 0.2;
      const along = px * vx + pz * vz; // + = in front of the car: a moving car covers ~1.5 s ahead of it
      if (along > -(v.len / 2 + m) && along < v.len / 2 + m + (v.v > 0.3 ? v.v * 1.5 : 0) && Math.abs(px * vz - pz * vx) < v.wid / 2 + m) { hitVeh = i; return true; }
    }
  } }
  return false;
}

// ------------------------------------------------------------------ navigation
/** people per m² a block takes before others go another way, and how strongly (at 0.15 it was already packed, with the sidewalks across the street empty) */
const CROWD_OK = 0.06, CROWD_W = 30;
/** ...and before nobody new is put on it (new people go to the emptier sidewalks: the same number on the street, spread out) */
const SPAWN_OK = 0.07;
/** people within 6 m of a corner before others keep away from it, and how strongly */
const NODE_OK = 10, NODE_W = 0.2;
/** waiting at one crosswalk: how many before newcomers start going another way, and how strongly */
const QUEUE_SOFT = 4, QUEUE_W = 1.0;
/** how far before a corner people decide where to go from it */
const DECIDE_AT = 3.5;
/** how much farther from what they run from the first 12 m of this way take them */
export function fleeGain(S: SimCore, p: Ped, e: number, node: number): number {
  const net = S.net, E = net.g.walkEdges[e], len = net.walkLen[e], n = net.g.walkNodes[node], at = Math.min(12, len);
  sampleAt(E.pts, net.walkCum[e], E.a === node ? at : len - at, tmp); return hyp(tmp[0] - p.fleeX, tmp[1] - p.fleeZ) - hyp(n.x - p.fleeX, n.z - p.fleeZ);
}
function chooseNext(S: SimCore, p: Ped, node: number, arrivedVia: number): number {
  const net = S.net, adj = net.walkAdj[node];
  const n = net.g.walkNodes[node];
  let best = -1, bw = -Infinity;
  // arrival direction
  const ae = net.g.walkEdges[arrivedVia];
  const other = ae.a === node ? net.g.walkNodes[ae.b] : net.g.walkNodes[ae.a];
  const ax = n.x - other.x, az = n.z - other.z, al = hyp(ax, az) || 1;
  const goal = p.goalSpot >= 0 ? net.g.spots[p.goalSpot] : null;
  // (up and down 42nd Street of an evening: half of them turn at the corner and stroll back past the marquees)
  if (ae.kind === WalkKind.Sidewalk && p.state === 'walk' && !goal && !p.cop && Math.abs(n.z - DEUCE.z) < 30 && n.x > DEUCE.x0 - 25 && n.x < DEUCE.x1 + 25 && p.arch.behaviour === 'walker' && deuceWalks(S).includes(arrivedVia) && S.rng.next() < 0.5 * deuceHour(S.minute)) return arrivedVia;
  for (const [e, o] of adj) {
    if (e === arrivedVia && adj.length > 1) continue;
    const on = net.g.walkNodes[o];
    const dx = on.x - n.x, dz = on.z - n.z, dl = hyp(dx, dz) || 1;
    const straight = (ax * dx + az * dz) / (al * dl);
    let w: number;
    if (p.state === 'flee') w = fleeGain(S, p, e, node) + S.rng.next() * 3;
    else {
      w = Math.log(1.6 + straight) + S.rng.next() * 1.2;
      if (S.cut && S.cut.lens.length) for (let d = 2; d <= 8; d += 3) { const t = Math.min(d, dl) / dl; if (inCutLens(S, n.x + dx * t, n.z + dz * t, 0.5)) { w -= 50; break; } } // (a cutscene's shot that way: another way)
      if (S.react && S.react.scares.length && S.react.leadsTo(e, node)) w -= 12; // (shots down that way a minute ago)
      const isCross = net.g.walkEdges[e].kind === WalkKind.Crosswalk;
      if (isCross) w += Math.log(p.cop ? 0.35 : 0.7);
      // a crowd already waiting at it: past a dozen or so, newcomers go on round the block instead of joining the
      // back of a line strung down the street (nobody queues 50 deep for a Walk sign)
      if (isCross && S.cwWait && S.cwWait[e] > QUEUE_SOFT && !(goal && e === goal.edge)) w -= (S.cwWait[e] - QUEUE_SOFT) * QUEUE_W;
      if (goal) w += (hyp(n.x - goal.x, n.z - goal.z) - hyp(on.x - goal.x, on.z - goal.z)) / 15 + (e === goal.edge ? 3 : 0);
      // stay near the focus: discourage walking out of the ring
      const dNow = hyp(n.x - S.focus.x, n.z - S.focus.z), dNext = hyp(on.x - S.focus.x, on.z - S.focus.z);
      if (dNext > S.ringP[1] * 0.9 && dNext > dNow) w -= 1.5;
      // a dead-end stub (sidewalk ends at a wall or the map's edge): nobody strolls in just to turn round
      if (net.walkAdj[o].length === 1 && !(goal && e === goal.edge)) w -= 6;
      // a packed block ahead (people standing shoulder to shoulder): most take the other way round, as people do
      if (S.edgeOcc && net.g.walkEdges[e].kind === WalkKind.Sidewalk) {
        const wide = Math.max(1, net.walkHi[e] - net.walkLo[e]), dens = S.edgeOcc[e] / (net.walkLen[e] * wide), ok = Math.max(CROWD_OK, sidewalkFull(S)[e] / (30 * wide)); // (a street that's always full doesn't put them off)
        if (dens > ok) w -= (dens - ok) * CROWD_W;
        w += Math.log(Math.max(0.3, sidewalkFull(S)[e])) * 1.2; // (people keep to the streets people are on)
      }
    }
    if (S.nodeOcc && p.state !== 'flee' && S.nodeOcc[o] > NODE_OK) w -= (S.nodeOcc[o] - NODE_OK) * NODE_W; // (a packed corner at the far end)
    if (w > bw) { bw = w; best = e; }
  }
  return best < 0 ? arrivedVia : best;
}

function enterEdge(S: SimCore, p: Ped, e: number, fromNode: number) {
  const E = S.net.g.walkEdges[e];
  if (S.net.g.walkEdges[p.edge]?.kind === WalkKind.Crosswalk) leaveCrosswalk(S, p);
  p.prevEdge = p.edge; p.edge = e;
  p.dir = E.a === fromNode ? 1 : -1;
  p.s = p.dir > 0 ? 0 : S.net.walkLen[e];
  p.lat = Math.max(S.net.walkLo[e], Math.min(S.net.walkHi[e], p.lat));
  if (E.kind === WalkKind.Sidewalk && openCorner(S.net, fromNode)) {
    // round the corner of the block: on from where they stand (the corner square is both sidewalks' pavement), not
    // pulled to the corner point first; everyone funnelled through one point jammed the busy corners
    const net = S.net, len = net.walkLen[e], n = net.g.walkNodes[fromNode];
    sampleAt(E.pts, net.walkCum[e], p.s, tmp);
    const ox = tmp[2] * p.dir, oz = tmp[3] * p.dir, rx = p.x - n.x, rz = p.z - n.z;
    const sIn = Math.max(0, Math.min(Math.min(3, len * 0.4), rx * ox + rz * oz));
    p.s = p.dir > 0 ? sIn : len - sIn;
    sampleAt(E.pts, net.walkCum[e], p.s, tmp);
    bandAt(S, e, p.s);
    p.lat = Math.max(BAND[0], Math.min(BAND[1], (p.x - tmp[0]) * -tmp[3] + (p.z - tmp[1]) * tmp[2]));
  }
  if (E.kind === WalkKind.Sidewalk) S.footCount[E.owner]++;
  if (E.kind === WalkKind.Crosswalk) {
    (S.onWalk.get(e) ?? S.onWalk.set(e, []).get(e)!).push(p); S.stats.crossings++;
    // cross spread over the crosswalk's width (from where they waited), not in single file
    const N = S.net.g.walkNodes[fromNode], o = S.net.g.walkNodes[E.a === fromNode ? E.b : E.a];
    let dx = o.x - N.x, dz = o.z - N.z; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
    const off = (p.x - N.x) * -dz + (p.z - N.z) * dx; // signed offset across the crosswalk (left of travel +)
    const lim = E.half - 0.05, on = (p.x - N.x) * dx + (p.z - N.z) * dz; // (on: how far along it they already stand)
    p.lat = Math.abs(off) > 0.05 ? Math.max(-lim, Math.min(lim, off * p.dir)) : S.rng.range(-lim, lim) * 0.85;
    if (on > 0.05) p.s = p.dir > 0 ? Math.min(0.9, on) : S.net.walkLen[e] - Math.min(0.9, on);
  }
  spreadOnEntry(S, p, e);
}
/** Two people rounding a corner in the same step were handed onto the new edge at one point (the band tapers to the
 *  path at its end, so both clamp to the same lat at s 0): the overlap separatePeds can't undo there (s is clamped at
 *  the node, lat at the taper). Hand the later one on beside or a step behind the first instead. */
const ENTRY_TRY = [0, 0.4, 0, -0.4, 0.3, 0.3, 0.3, -0.3, 0.55, 0, 0.55, 0.45, 0.55, -0.45];
const ENTRY_GAP2 = 0.42 * 0.42;
/** Would p stand on someone at (s, lat) of edge e? (world space: the clash is as often with someone still on the edge
 *  p is leaving, or on the crosswalk beside, as with someone just handed onto the same one) */
function entryClash(S: SimCore, p: Ped, e: number, s: number, lat: number): boolean {
  const net = S.net; sampleAt(net.g.walkEdges[e].pts, net.walkCum[e], s, tmp);
  const wx = tmp[0] - tmp[3] * lat, wz = tmp[1] + tmp[2] * lat;
  const G = S.pGrid; GQ[0] = wx; GQ[1] = wz; GQ[2] = 1.2; const nc = G.cellsNearQ(sepCells), gi = G.ids, gs = G.start, gc = G.count;
  for (let ci = 0; ci < nc; ci++) { const h = sepCells[ci]; for (let cj = gs[h], ce = cj + gc[h]; cj < ce; cj++) {
    const q = S.peds[gi[cj]];
    if (!q || q === p || !q.alive || q.state === 'dead' || q.state === 'external') continue;
    let qx = q.x, qz = q.z;
    if (q.edge === e && (q.state === 'walk' || q.state === 'flee')) { sampleAt(net.g.walkEdges[e].pts, net.walkCum[e], q.s, tmp); qx = tmp[0] - tmp[3] * q.lat; qz = tmp[1] + tmp[2] * q.lat; sampleAt(net.g.walkEdges[e].pts, net.walkCum[e], s, tmp); } // (handed onto it this step too: placed from s and lat later, its x/z still where it was)
    const dx = qx - wx, dz = qz - wz; if (dx * dx + dz * dz < ENTRY_GAP2) return true;
  } }
  return false;
}
/** Handed on at a corner node, the new edge's own frame (the crosswalk's spread, the corner's taper) can put someone
 *  half a metre from where they stood: onto whoever is standing there, or onto someone handed on the same step at the
 *  same clamped point, an overlap separatePeds can't undo there (s is clamped at the node, lat at the taper). Hand them
 *  on beside, from where they actually stand, or a step on instead. */
function spreadOnEntry(S: SimCore, p: Ped, e: number) {
  if (!entryClash(S, p, e, p.s, p.lat)) return;
  const net = S.net, len = net.walkLen[e], E = net.g.walkEdges[e], crossing = E.kind === WalkKind.Crosswalk;
  const lim = crossing ? Math.min(E.half, 1.15) : 0;
  const fits = (s: number, lat: number) => { if (crossing) return Math.abs(lat) <= lim; bandAt(S, e, s); return lat >= BAND[0] && lat <= BAND[1]; };
  // where they stand, in the new edge's frame
  sampleAt(E.pts, net.walkCum[e], p.s, tmp);
  const own = (p.x - tmp[0]) * -tmp[3] + (p.z - tmp[1]) * tmp[2];
  if (fits(p.s, own) && !entryClash(S, p, e, p.s, own)) { p.lat = own; return; }
  for (let k = 0; k < ENTRY_TRY.length; k += 2) {
    const s = Math.max(0, Math.min(len, p.s + ENTRY_TRY[k] * p.dir)), lat = p.lat + ENTRY_TRY[k + 1];
    if (fits(s, lat) && !entryClash(S, p, e, s, lat)) { p.s = s; p.lat = lat; return; }
  }
}
/** Arrived somewhere off the path (free): s and lat on p.edge from where they stand (within `near` m of the s they had),
 *  so the next placeOnEdge doesn't snap them back to a stale spot. */
export function reproject(S: SimCore, p: Ped, near: number) {
  const net = S.net, E = net.g.walkEdges[p.edge]; if (!E) return;
  const pr = projectOnPoly(E.pts, p.x, p.z), len = net.walkLen[p.edge];
  if (Math.abs(pr.s - p.s) <= near) p.s = Math.max(0, Math.min(len, pr.s));
  sampleAt(E.pts, net.walkCum[p.edge], p.s, tmp); bandAtP(S, p);
  p.lat = Math.max(BAND[0], Math.min(BAND[1], (p.x - tmp[0]) * -tmp[3] + (p.z - tmp[1]) * tmp[2]));
}
function leaveCrosswalk(S: SimCore, p: Ped) {
  const l = S.onWalk.get(p.edge); if (l) { const i = l.indexOf(p); if (i >= 0) l.splice(i, 1); }
  p.jaywalking = false;
}

/** Could p step onto crosswalk `cw` now (the signal, an urgent errand, the traffic)? (arriveNode's test) */
function mayCross(S: SimCore, p: Ped, cw: number): boolean {
  if (S.march !== undefined && S.march.holds(cw)) return false;
  const net = S.net, N = net.g.walkEdges[cw];
  const crossT = net.walkLen[cw] / PED_SPEED; // (the Walk sign's own timing: people go when it shows Walk, slow walkers too)
  const sig = (net.g.junctions[N.owner].flags & JuncFlag.Signal) !== 0;
  const walkSig = sig && (NQ[0] = crossT, net.walkAllowedQ(N.owner, N.arm, S));
  return (sig ? walkSig || !!p.goal?.urgent : true) && (PW[0] = 0, trafficClearForCrosswalk(S, cw, walkSig));
}

/** Heading over the crosswalk at the corner ahead (the waiting crowd's pick, an errand's route or the way chosen)?
 *  0 no, 1 straight on over it, 2 turning onto it */
function crossingAhead(S: SimCore, p: Ped): 0 | 1 | 2 {
  const net = S.net, E = net.g.walkEdges[p.edge];
  if (!E || E.kind !== WalkKind.Sidewalk) return 0;
  const node = p.dir > 0 ? E.b : E.a;
  const n = (p.crossNext ?? -1) >= 0 ? p.crossNext! : p.goal && p.path.length ? p.path[0] : p.turnNode === node ? p.turnTo ?? -1 : -1;
  const C = n >= 0 ? net.g.walkEdges[n] : undefined;
  if (!C || C.kind !== WalkKind.Crosswalk) return 0;
  const a = net.g.walkNodes[node], o = net.g.walkNodes[C.a === node ? C.b : C.a], m = net.g.walkNodes[p.dir > 0 ? E.a : E.b];
  const ux = a.x - m.x, uz = a.z - m.z, vx = o.x - a.x, vz = o.z - a.z;
  return (ux * vx + uz * vz) > 0.8 * hyp(ux, uz) * hyp(vx, vz) ? 1 : 2;
}

function arriveNode(S: SimCore, p: Ped) {
  const net = S.net, E = net.g.walkEdges[p.edge];
  const node = p.dir > 0 ? E.b : E.a;
  p.node = node;
  // (a turn still remembered from before this crossing: walked straight back over it, again and again, against the light)
  if (E.kind === WalkKind.Crosswalk && net.walkAdj[node].length > 1) { if (p.crossNext === p.edge) p.crossNext = -1; if (p.turnTo === p.edge) p.turnNode = -1; }
  let next = -1;
  if (S.march !== undefined && p.state === 'walk' && (p.crossNext ?? -1) >= 0 && S.march.holds(p.crossNext!)) p.crossNext = -1; // (a march came up as they stepped to the kerb)
  if ((p.crossNext ?? -1) >= 0 && net.walkAdj[node].some(([e]) => e === p.crossNext)) { next = p.crossNext!; p.crossNext = -1; } // walked up from the waiting crowd: straight onto that crosswalk
  else if (p.goal) {
    if (p.path.length && !net.walkAdj[node].some(([e]) => e === p.path[0])) replan(S, p, node);
    if (p.path.length) next = p.path.shift()!;
    else { goalLegDone(S, p, node); if (!p.goal) next = chooseNext(S, p, node, p.edge); else if (p.path.length) next = p.path.shift()!; else { p.state = 'hold'; p.v = 0; return; } }
  }
  if (next < 0 && p.turnNode === node && net.walkAdj[node].some(([e]) => e === p.turnTo)) next = p.turnTo!; // chosen on the way up
  p.turnNode = -1;
  if (next < 0) {
    // walking together: whoever reaches the corner first picks, the others follow
    const L = p.mate !== undefined ? S.pedById.get(p.mate) : p.mates ? p : undefined;
    if (L && L !== p && L.grpNode === node && L.grpEdge !== p.edge && net.walkAdj[node].some(([e]) => e === L.grpEdge)) next = L.grpEdge!;
    else { next = chooseNext(S, p, node, p.edge); if (L && L.alive && p.state === 'walk') { L.grpNode = node; L.grpEdge = next; } }
  }
  let N = net.g.walkEdges[next];
  if (N.kind === WalkKind.Crosswalk && p.state === 'flee' && !(PW[0] = 0, trafficClearForCrosswalk(S, next))
    && !(p.rk === 'shot' && S.react && S.react.crouching(p.x, p.z) >= 3 && (PW[0] = 3, trafficClearForCrosswalk(S, next, true)))) { // (a few people down behind the corner already: the next ones run over between the cars, before whatever can still stop; a dozen crouched there in one heap)
    // even panicking, people don't run into moving traffic: keep to the sidewalk
    let alt = -1, bd = -Infinity;
    for (const [e] of net.walkAdj[node]) if (net.g.walkEdges[e].kind === WalkKind.Sidewalk) {
      const d = fleeGain(S, p, e, node); if (e === p.edge && p.rk === 'shot') continue; // (never back the way they came: that's where the shot was)
      if (d > bd) { bd = d; alt = e; }
    }
    if (p.rk === 'shot' && S.react && E.kind !== WalkKind.Crosswalk && (alt < 0 || bd < -3)) { S.react.boxedIn(p); return; }
    if (alt < 0 || (alt === p.edge && net.walkLen[alt] < 10)) { if (E.kind === WalkKind.Crosswalk) leaveCrosswalk(S, p); p.state = 'cower'; p.timer = 2; return; } // (cut off on a corner of an island: down where they are, not to and fro on it)
    next = alt; N = net.g.walkEdges[next];
  }
  if (p.state === 'flee' && p.rk === 'shot' && S.react && E.kind !== WalkKind.Crosswalk && hyp(p.x - p.fleeX, p.z - p.fleeZ) < 70 && fleeGain(S, p, next, node) < -3) { S.react.boxedIn(p); return; }
  if (N.kind === WalkKind.Crosswalk && p.state !== 'flee') {
    const crossT = net.walkLen[next] / PED_SPEED; // (the Walk sign's own timing: people go when it shows Walk, slow walkers too)
    const sig = (net.g.junctions[N.owner].flags & JuncFlag.Signal) !== 0;
    const walkSig = sig && (NQ[0] = crossT, net.walkAllowedQ(N.owner, N.arm, S));
    if (!(p.state === 'walk' && S.march?.holds(next)) && (p.goal?.dash ? dashClear(S, next) : (sig ? walkSig || !!p.goal?.urgent : true) && (PW[0] = 0, trafficClearForCrosswalk(S, next, walkSig)))) { enterEdge(S, p, next, node); return; } // (mayCross)
    if (E.kind === WalkKind.Crosswalk) leaveCrosswalk(S, p);
    p.state = 'waitCross'; p.toEdge = next; p.timer = 0; p.v = 0;
    waitSlot(S, p, next, node);
    return;
  }
  // beat cop pauses at corners now and then
  if (p.cop && !p.goal && S.rng.chance(0.25)) { p.state = 'pause'; p.timer = S.rng.range(4, 14); p.toEdge = next; p.v = 0; if (E.kind === WalkKind.Crosswalk) leaveCrosswalk(S, p); return; }
  const qx = p.x, qz = p.z; enterEdge(S, p, next, node); if (p.state === 'flee' && p.rk === 'shot') {
    if (N.kind === WalkKind.Sidewalk) S.react?.corner(p); edgePoint(S, p); // (off the crosswalk beside the new sidewalk's strip: over to it at a run, not in one frame)
    const nx = p.x, nz = p.z; if (hyp(nx - qx, nz - qz) > 0.8) { p.x = qx; p.z = qz; p.toEdge = p.edge; p.toS = p.s; goFree(p, nx, nz, 'flee'); }
  }
}

// ------------------------------------------------------------------ main step
/**
 * Level of detail (budget): people walking well out of sight (off the camera cone, 45 m+ away) with nobody within
 * 1.8 m step every other frame with twice the step. Nothing in view changes; police, scripted and acting peds
 * always run at full rate.
 */
/**
 * Level of detail for a walker (oversight, 9 Dec: full steering near the camera, cheap beyond, rate-limited off
 * screen). 0: full rate, full steering (within 40 m of the camera, anyone crowded, on an errand, police, not walking).
 * 1: on screen beyond 40 m: full rate (no judder in view), path-follow with contact avoidance only (neighbours
 * within 1.1 m, no 2.4 m look-ahead). 2: off screen within 70 m: every 2nd step. 3: off screen beyond 70 m:
 * every 4th step.
 */
const LOD_NEAR = 40, LOD_OFF_FAR = 70;
/** in view beyond this: path-follow only, every 3rd step (0.13 m a step at a walk: under a pixel at that range) */
const LOD_VIEW_FAR = 80;
function pedLod(S: SimCore, p: Ped): 0 | 1 | 2 | 3 | 4 {
  const v = S.view; if (!v || p.cop2 || p.goal || p.state !== 'walk') return 0;
  const dx = p.x - v.x, dz = p.z - v.z, d2 = dx * dx + dz * dz;
  if (d2 < LOD_NEAR * LOD_NEAR) return 0;
  // anyone close by: full avoidance, so nobody steps through anyone; beyond 70 m every 2nd step (a dense sidewalk has
  // half its people within 1 m of someone: at 650 that held 230 far walkers at full rate)
  if (p.crowded) return d2 > LOD_OFF_FAR * LOD_OFF_FAR ? 2 : 0;
  const d = Math.sqrt(d2);
  if ((dx * v.dx + dz * v.dz) / d >= v.cosHalf - 0.25) return d > LOD_VIEW_FAR ? 4 : 1;
  return d < LOD_OFF_FAR ? 2 : 3;
}
/** a way on from this node (not back the way I came) whose first 8 m stay out of the cutscene's lens */
function cutEscape(S: SimCore, node: number, via: number): boolean {
  const net = S.net, n = net.g.walkNodes[node];
  for (const [e, o] of net.walkAdj[node]) {
    if (e === via) continue;
    const on = net.g.walkNodes[o], dx = on.x - n.x, dz = on.z - n.z, dl = hyp(dx, dz) || 1;
    let ok = !inCutLens(S, n.x, n.z, 0.5);
    for (let d = 2; ok && d <= 8; d += 3) { const t = Math.min(d, dl) / dl; if (inCutLens(S, n.x + dx * t, n.z + dz * t, 0.5)) ok = false; }
    if (ok) return true;
  }
  return false;
}
/** Stop short of a cutscene's lens: a look in the shop window beside me if there is one, else a look about; then turn
 *  back the way I came (stepAct turns them over the last 0.9 s). Groups each do it as they come to it. */
/** off the curb and along the gutter past a car on the sidewalk */
const goRound = (S: SimCore, p: Ped) => (x: number, z: number, legs: number[], s: number) => { void S; p.toEdge = p.edge; p.toS = s; p.legs = legs; p.jaywalking = true; p.onRoad = false; goFree(p, x, z, 'attach'); };
/** (standingCars.ts) */
export function outFromUnderCars(S: SimCore, dt: number) {
  stepOut(S, dt, (p, x, z) => { const E = S.net.g.walkEdges[p.edge], q = projectOnPoly(E.pts, x, z); if (E.kind === WalkKind.Sidewalk) { sampleAt(E.pts, S.net.walkCum[p.edge], q.s, tmp); const lat = (z - tmp[1]) * tmp[2] - (x - tmp[0]) * tmp[3]; if (lat < S.net.walkLo[p.edge] - 0.05 || lat > S.net.walkHi[p.edge] + 0.05) return false; /* (past the edge of the walking strip they'd be set back, into the car again) */ } return kerbside(S, x, z) && !inSolid(S, x, z); }, (p, mx, mz) => nudge(S, p, mx, mz), (p, x, z, leaving) => {
    const E = S.net.g.walkEdges[p.edge], to = projectOnPoly(E.pts, x, z).s, along = E.kind === WalkKind.Sidewalk && Math.abs(to - p.s) > 0.2; if (leaving && !along) return false;
    if (p.spot >= 0 && S.spotOwner[p.spot] === p.id) S.spotOwner[p.spot] = -1; p.spot = -1; p.goalSpot = -1; p.legs = null; p.jaywalking = false;
    if (along) { // (on along the sidewalk, away from it: a push across, back in, was what the walkers' own spacing made of it)
      p.state = 'walk'; p.then = ''; p.s += Math.sign(to - p.s) * Math.min(Math.abs(to - p.s), 1.4 * dt); if (!p.goal) p.dir = to > p.s ? 1 : -1; p.v = 1.2; placeOnEdge(S, p); return true;
    }
    p.toEdge = p.edge; p.toS = to; goFree(p, x, z, 'attach'); return true;
  });
}
function cutPause(S: SimCore, p: Ped, fx: number, fz: number) {
  const g = S.net.g;
  let glass = -1;
  if (!p.carry && p.mate === undefined && !p.mates) { // (window-shopping's own rule: solo, hands free)
    let m = shopSpots.get(g); if (!m) { m = new Map(); g.spots.forEach((q, i) => { if (q.kind === SpotKind.Storefront) { const l = m!.get(q.edge) ?? []; l.push(i); m!.set(q.edge, l); } }); shopSpots.set(g, m); }
    const list = m.get(p.edge);
    if (list) for (const i of list) { const q = g.spots[i]; if (Math.abs(q.s - p.s) < 2.5 && hyp(q.x - p.x, q.z - p.z) < 3 && (S.spotOwner[i] ?? -1) < 0 && !inCutLens(S, q.x, q.z, 0.3)) { glass = i; break; } }
  }
  p.state = 'act'; p.actPrev = 'walk'; p.v = 0;
  if (glass >= 0) { const q = g.spots[glass]; p.actName = 'windowShop'; p.timer = S.rng.range(3, 6); p.faceYaw = Math.atan2(-(q.x - p.x), -(q.z - p.z)); }
  else { p.actName = 'look'; p.timer = S.rng.range(1.4, 3.2); }
  p.dir = -p.dir; p.cutTurn = Math.atan2(fx, fz); // (walking on, the other way: facing -(-f), the sim's yaw convention)
}
/**
 * Window-shopping (RDR2's Saint Denis beat): a solo walker passing a storefront on its side of the sidewalk stops for
 * 4-11 s, facing the glass (state act:windowShop), then walks on. Shopping hours, busiest at lunch and late afternoon;
 * people with somewhere to be (goals, rush hour) don't.
 */
const shopSpots = new WeakMap<object, Map<number, number[]>>();
const sliceBox = new WeakMap<object, { minX: number; maxX: number; minZ: number; maxZ: number } | null>();
function windowShop(S: SimCore, p: Ped) {
  if (p.goal || p.onRoad || p.cop || p.cop2 || p.castId || p.scriptId || p.vendor || p.carry || p.mate !== undefined || p.mates || p.jaywalking) return;
  const h = S.minute / 60; if (h < 10 || h >= 20 || (h >= 16.5 && h < 18 && p.arch.behaviour === 'commuter')) return;
  const g = S.net.g, E = g.walkEdges[p.edge];
  // only someone already walking along the glass, and not in a squeeze: people held up beside a window stopped to look at it, in the middle of the sidewalk, and plugged it for fifty others (Herald, 17:30)
  if (p.jamT > 0.3 || p.v < 0.5 || (E.side > 0 ? S.net.walkHi[p.edge] - p.lat : p.lat - S.net.walkLo[p.edge]) > 0.8) return;
  let m = shopSpots.get(g); if (!m) { m = new Map(); g.spots.forEach((q, i) => { if (q.kind === SpotKind.Storefront) { const l = m!.get(q.edge) ?? []; l.push(i); m!.set(q.edge, l); } }); shopSpots.set(g, m); }
  const list = m.get(p.edge); if (!list) return;
  for (const i of list) {
    const q = g.spots[i];
    if (q.s < 5 || q.s > S.net.walkLen[p.edge] - 5 || Math.abs(q.s - p.s) > 1.5 || hyp(q.x - p.x, q.z - p.z) > 2.4 || (S.spotOwner[i] ?? -1) >= 0) continue;
    let A = sliceBox.get(S); if (A === undefined) { A = S.reg.areas.resolve('madison square') ?? null; sliceBox.set(S, A); }
    const slice = !!A && q.x >= A.minX && q.x <= A.maxX && q.z >= A.minZ && q.z <= A.maxZ; // (the Madison Square slice's shopfronts: Ladies' Mile browsing)
    if (!S.rng.chance((h >= 12 && h < 14 || h >= 15 && h < 17 ? 0.26 : 0.16) * (slice ? 1.8 : 1))) return; // (about one person in 15 on a shopping block at 15:00)
    p.state = 'act'; p.actName = 'windowShop'; p.actPrev = 'walk'; p.timer = S.rng.range(4, 11); p.v = 0;
    p.faceYaw = Math.atan2(-(q.x - p.x), -(q.z - p.z)); // (facing the glass: turned to over the first moments, stepAct)
    S.emit('windowShop', { id: p.id, x: p.x, z: p.z, spot: i, bay: S.shopBay?.(i) ?? '', unit: S.shopUnit?.(i) ?? '' }); // (bay: exteriors' / interiors' shopfront id, when they've given the table)
    return;
  }
}
/** set by stepPeds around walk(): path-follow only (LOD 1) */
let lodCheap = false;
export const pedLodStats = { full: 0, cheap: 0, half: 0, quarter: 0 };
/** the step for each LOD beat (DTS[every] = dt0 * every): the per-state steps read it there, as a number argument
 *  would be boxed each call */
const DTS = new Float64Array(5);
/** A new city starts from nothing (the step times of the one before turned its first people by degrees instead of placing them). */
export function resetStepTimes() { DTS.fill(0); }
// (each state's step its own function: a state's rare branch deoptimizes only that function, not all of stepPeds)
/** gameplay action (call box, payphone, hands up...): hold still, the crowd renderer animates */
/** brought down by a tackle: this long on the ground */
const DOWN_S = 4;
/** brought down at a run: how long the fall carries them on (characters' fall clip is made for it: v0 * (1 - t / SLIDE_S)) */
const SLIDE_S = 0.6;
export function startSlide(p: Ped) { p.slideV = p.v > 2.5 ? Math.min(p.v, 7) : 0; p.slideT = 0; }
function onPavement(S: SimCore, x: number, z: number): boolean {
  const net = S.net; oswNear.clear(); net.sidewalksNear(x, z, 6, oswNear);
  for (const e of oswNear) { const E = net.g.walkEdges[e]; if (E.kind !== WalkKind.Sidewalk) continue; const pr = projectOnPoly(E.pts, x, z); if (pr.s <= 0 || pr.s >= net.walkLen[e]) continue; sampleAt(E.pts, net.walkCum[e], pr.s, tmp); const lat = (x - tmp[0]) * -tmp[3] + (z - tmp[1]) * tmp[2]; if (lat > net.walkLo[e] && lat < net.walkHi[e]) return true; }
  return false;
}
/** the fall's own way on, straight ahead: along the pavement no further than the wall or the kerb, on the roadway no further than a car */
function slide(S: SimCore, p: Ped, dt: number) {
  const net = S.net, E = net.g.walkEdges[p.edge], t0 = p.slideT, t1 = Math.min(SLIDE_S, t0 + dt), mean = p.slideV * (1 - (t0 + t1) / 2 / SLIDE_S), d = mean * (t1 - t0), fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  p.slideT = t1; if (t1 >= SLIDE_S - 1e-6) p.slideV = 0;
  let x = p.x + fx * d, z = p.z + fz * d; const inRoad = p.onRoad || !E || E.kind !== WalkKind.Sidewalk;
  if (inRoad) {
    let hit = vehicleInWay(S, x, z, fx, fz, 0.8); // (lying down he reaches further than on his feet)
    if (!hit && S.parked) for (const c of S.parked.near(x, z, 6)) { const vx = -Math.sin(c.yaw), vz = -Math.cos(c.yaw), px = x + fx * 0.8 - c.x, pz = z + fz * 0.8 - c.z; if (Math.abs(px * vx + pz * vz) < c.len / 2 + 0.2 && Math.abs(px * vz - pz * vx) < c.wid / 2 + 0.2) { hit = true; break; } }
    if (hit || (onPavement(S, x, z) && !onPavement(S, p.x, p.z))) { p.slideV = 0; return; }
  } else {
    const pr = projectOnPoly(E.pts, x, z), s = Math.max(0, Math.min(net.walkLen[p.edge], pr.s)); sampleAt(E.pts, net.walkCum[p.edge], s, tmp);
    const lat = Math.max(net.walkLo[p.edge], Math.min(net.walkHi[p.edge], (x - tmp[0]) * -tmp[3] + (z - tmp[1]) * tmp[2])); x = tmp[0] - tmp[3] * lat; z = tmp[1] + tmp[2] * lat;
    if (hyp(x - p.x, z - p.z) > d + 0.05 || inSolid(S, x, z)) { p.slideV = 0; return; }
    p.s = s; p.lat = lat;
  }
  p.v = t1 > t0 ? hyp(x - p.x, z - p.z) / dt : 0; p.x = x; p.z = z;
}
function stepAct(S: SimCore, p: Ped, every: number) {
  const dt = DTS[every];
  p.v = 0; if (p.slideV > 0) slide(S, p, dt);
  if (p.rk !== '') S.react?.moveAct(p, dt);
  if (p.faceYaw !== undefined) { // (turning to the glass)
    let d = p.faceYaw - p.yaw; if (d > Math.PI || d < -Math.PI) d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    const m = TURN_RATE * dt; if (Math.abs(d) <= m) { p.yaw = p.faceYaw; p.faceYaw = undefined; } else p.yaw += Math.sign(d) * m;
  }
  if (p.faceYaw === undefined && p.cutTurn !== undefined && p.timer < 0.9) { // (turning back short of a cutscene's shot: over the last 0.9 s, not in a frame)
    let d = p.cutTurn - p.yaw; if (d > Math.PI || d < -Math.PI) d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    const k = Math.min(1, dt / Math.max(dt, p.timer)); p.yaw += d * k;
    if (p.timer - dt <= 0) { p.yaw = p.cutTurn; p.cutTurn = undefined; }
  }
  if ((p.timer -= dt) <= 0) {
    const was = p.actName;
    if (p.rk !== '' && !p.goal && S.react?.next_(p)) return;
    if (was === 'tackled') { p.actName = 'getUp'; p.timer = 2.4; return; } // (then on his feet)
    p.state = p.actPrev === 'free' ? 'free' : 'walk'; p.actName = ''; p.goal = null; p.faceYaw = undefined;
    // hands up (carjacked, held up, bluffed): once it's over they back away from the player, fast
    if (was === 'hands_up') { const pl = S.actors.find((a) => a.kind === 'player'); if (pl) threatenOne(S, p, pl.x, pl.z, 2.4); S.emit('pedWitness', { id: p.id, after: 'hands_up', x: p.x, z: p.z }); }
  }
}

/** scripted goal reached / escort waiting: stand, face the target, resume when told */
function stepHold(S: SimCore, p: Ped, every: number) {
  const net = S.net, g = net.g, dt = DTS[every];
  p.v = 0;
  if (p.goal?.kind === 'escort' || p.goal?.kind === 'follow') { const sp = goalSpeed(S, p); if (sp > 0.05 && p.path.length) { const E = g.walkEdges[p.edge]; enterEdge(S, p, p.path.shift()!, p.dir > 0 ? E.b : E.a); p.state = 'walk'; } }
  if (p.goal?.kind === 'follow' && (p.goal.replanT = (p.goal.replanT ?? 0) - dt) <= 0) { p.goal.replanT = 2; if (followAcross(S, p)) return; if (replanHere(S, p) === true && goalSpeed(S, p) > 0.05) { p.state = 'walk'; } } // (same block: walk back along it to them; the path is empty then)
}

/** standing about (a stall, a loiter spot, a cab hail, a bus stop...) till the timer runs out */
function stepStanding(S: SimCore, p: Ped, every: number) {
  const net = S.net, g = net.g, dt = DTS[every];
  p.timer -= dt; p.v = 0;
  if (p.state === 'hail' && p.hail && p.hail.claimedBy >= 0) p.timer = Math.max(p.timer, 2); // wait for the cab
  // nudged off the kerb by people squeezing by: a step or two back to it (two or three who drifted in made a wall across a narrow sidewalk)
  if (p.state === 'hail' && p.hail) {
    const dx = p.hail.x - p.x, dz = p.hail.z - p.z, d = hyp(dx, dz);
    if (d > 0.4 || (p.hail.back && d > 0.05)) { const m = Math.min(d, 0.7 * dt); p.x += dx / d * m; p.z += dz / d * m; p.v = 0.7; p.hail.back = true; reproject(S, p, 3); } else p.hail.back = false;
  }
  if (p.timer <= 0 && p.state !== 'vendor' && !(p.state === 'cower' && p.vendor)) {
    if (p.state === 'queue' || p.state === 'watch') p.vendor = undefined;
    if (p.state === 'pause') { const E = g.walkEdges[p.edge]; enterEdge(S, p, p.toEdge, p.dir > 0 ? E.b : E.a); p.state = 'walk'; return; }
    if (p.hail) { const k = S.hails.indexOf(p.hail); if (k >= 0) S.hails.splice(k, 1); p.hail = null; }
    if (p.spot >= 0 && S.spotOwner[p.spot] === p.id) S.spotOwner[p.spot] = -1;
    p.spot = -1; p.goalSpot = -1;
    const e = g.walkEdges[p.edge]; sampleAt(e.pts, net.walkCum[p.edge], p.s, tmp);
    p.toEdge = p.edge; p.toS = p.s; goFree(p, tmp[0], tmp[1], 'attach');
  }
}

/** at the kerb, waiting to cross */
/**
 * Standing at the kerb: where each person looks, their own and changing every ten seconds or so (across the street
 * at the far kerb, up the street at the oncoming traffic, at the signal, back at someone in the crowd), and the
 * impatient stepping up to the kerb lip by the crosswalk after a while (a hash per person: no draws on the shared rng)
 */
function kerbLook(S: SimCore, p: Ped, every: number) {
  const dt = DTS[every];
  const g = S.net.g, C = g.walkEdges[p.toEdge]; if (!C) return;
  const a = g.walkNodes[p.node], b = g.walkNodes[C.a === p.node ? C.b : C.a];
  const across = Math.atan2(-(b.x - a.x), -(b.z - a.z));
  const beat = Math.floor((p.timer + (p.id % 7)) / 9), h = hash2(p.id * 7 + beat, p.toEdge), c = h % 100, j = ((h >>> 8) % 1000) / 1000 - 0.5, sgn = (h >>> 20) & 1 ? 1 : -1;
  const want = across + (c < 55 ? j * 0.7 : c < 77 ? sgn * (1.15 + j * 0.4) : c < 89 ? sgn * (0.55 + j * 0.3) : sgn * (2.4 + j * 0.6));
  let dy = want - p.yaw; if (dy > Math.PI || dy < -Math.PI) dy -= 2 * Math.PI * Math.round(dy / (2 * Math.PI));
  p.yaw += Math.sign(dy) * Math.min(Math.abs(dy), dt * 2.5);
  // the impatient (and a few others) step up to the kerb lip by the crosswalk, if nobody is standing there
  const hl = hash2(p.id, 911);
  if ((p.leanS ?? -1) >= 0 && p.timer > 7 + (hl % 9) && (p.arch.jaywalk >= 0.45 ? hl % 100 < 45 : hl % 100 < 12)) {
    const ls = p.leanS!, ll = p.leanL ?? 0; p.leanS = -2;
    const on = S.onWalk.get(p.edge);
    if (on) for (let k = 0; k < on.length; k++) { const q = on[k]; if (q !== p && q.alive && q.state === 'waitCross' && hyp((q.slotS ?? q.s) - ls, (q.slotLat ?? q.lat) - ll) < 0.62) return; }
    p.slotS = ls; p.slotLat = ll;
  }
}

/** (its own function: a callback in stepWaitCross would capture its locals and allocate a context on every call) */
function otherSidewalk(S: SimCore, p: Ped): number {
  const g = S.net.g, alt = S.net.walkAdj[p.node].find(([e]) => g.walkEdges[e].kind === WalkKind.Sidewalk && e !== p.toEdge);
  return alt ? alt[0] : -1;
}
const h01Of = (id: number) => (hash2(id, 613) % 1000) / 1000;
const stepOff = (id: number) => 4 * Math.pow((hash2(id, 977) % 1000) / 1000, 1.6);
function stepWaitCross(S: SimCore, p: Ped, every: number) {
  const net = S.net, g = net.g, dt = DTS[every];
  p.timer += dt; p.v = 0;
  if (p.edge >= 0) { const len = net.walkLen[p.edge], end = p.s * 2 > len ? 1 : 0, i = p.edge * 2 + end, back = end ? len - p.s : p.s; net.waitBack[i] = net.waitTill[i] < S.t ? back : Math.max(net.waitBack[i], back); net.waitTill[i] = S.t + 0.7; } // (whoever goes by passes behind them: walk)
  if (S.obsBig && p.edge >= 0 && S.net.g.walkEdges[p.edge].kind === WalkKind.Sidewalk && inSolid(S, p.x, p.z)) { p.state = 'walk'; p.slotS = -1; return; } // (jostled into a subway well or onto a bench: off it, and on)
  if (p.edge >= 0 && g.walkEdges[p.edge].kind === WalkKind.Sidewalk && (p.lat < net.walkLo[p.edge] || p.lat > net.walkHi[p.edge])) { // (stopped a step over the kerb line on a hairline band: wait on the sidewalk)
    p.lat = Math.max(net.walkLo[p.edge], Math.min(net.walkHi[p.edge], p.lat)); if ((p.slotS ?? -1) >= 0) p.slotLat = Math.max(net.walkLo[p.edge], Math.min(net.walkHi[p.edge], p.slotLat ?? 0)); placeOnEdge(S, p);
  }
  if ((p.slotS ?? -1) >= 0) { // shuffle into the waiting slot along the sidewalk (a crowd at the kerb, not one stacked point)
    const ds = p.slotS! - p.s, dl = (p.slotLat ?? 0) - p.lat, d = hyp(ds, dl);
    if (d > 0.02) { const st = Math.min(d, dt * 0.9); p.s += (ds / d) * st; p.lat += (dl / d) * st; }
    placeOnEdge(S, p);
    if (d <= 0.02) kerbLook(S, p, every);
  }
  const N = g.walkEdges[p.toEdge];
  const crossT = net.walkLen[p.toEdge] / PED_SPEED; // (the Walk sign's own timing: people go when it shows Walk, slow walkers too)
  const sig = (g.junctions[N.owner].flags & JuncFlag.Signal) !== 0;
  const walkSig = sig && (NQ[0] = crossT, net.walkAllowedQ(N.owner, N.arm, S));
  PW[0] = p.timer; const clear = trafficClearForCrosswalk(S, p.toEdge, walkSig); // (the wait through PW: a number argument is boxed)
  let go = clear && (!sig || walkSig && net.walkElapsed(N.owner, N.arm, S) >= stepOff(p.id)); // (each their own moment to step off when the Walk comes up, half of them within 1.3 s, the last after 4: a kerb crowd doesn't move as one into the one coming the other way)
  if (p.goal?.dash) go = dashClear(S, p.toEdge);
  else if (!go && sig && p.timer > 2 && p.shakenT > S.t && S.react?.closeBy(p) && (PW[0] = p.timer, trafficClearForCrosswalk(S, p.toEdge, true))) { go = true; p.jaywalking = true; S.stats.jaywalks++; } // (shots a few steps away: across between the cars, before whatever can still stop)
  else if (!go && clear && sig && p.jayCd <= 0) {
    p.jayCd = 1;
    if (S.rng.chance(p.arch.jaywalk * 0.12 * (S.weather === 'rain' ? 1.5 : 1)) && !copNear(S, p.x, p.z)) { go = true; p.jaywalking = true; S.stats.jaywalks++; S.emit('jaywalk', { id: p.id, x: p.x, z: p.z }); }
  }
  // someone on an urgent errand (sent by gameplay, a cop on a call) doesn't stand through a whole red: a few seconds,
  // then over when there's a clear gap (no car moving within 35 m on the approach, none turning across), as jaywalkers do
  if (!go && clear && sig && p.goal?.urgent && p.timer > 3 + (hash2(p.id, 331) % 4)) { go = true; p.jaywalking = true; S.stats.jaywalks++; S.emit('jaywalk', { id: p.id, x: p.x, z: p.z }); }
  if (go && S.march !== undefined && S.march.holds(p.toEdge)) { go = false; p.jaywalking = false; } // (a march going by)
  const Ew = g.walkEdges[p.edge], toEnd = Ew && Ew.kind === WalkKind.Sidewalk ? (p.dir > 0 ? net.walkLen[p.edge] - p.s : p.s) : 0;
  // (a kerb crowd let go at once all closes in on the crosswalk's line at one point: whoever would land on someone there
  // goes a moment later, so they step off in a file, not through each other; a couple of seconds at most)
  if (go && toEnd > 0.4 && !p.jaywalking && Ew && (p.goHold ?? 0) < 2.5) {
    bandAt(S, p.edge, p.s, 1); const tl = Math.max(BAND[0], Math.min(BAND[1], p.lat));
    if (Math.abs(tl - p.lat) > 0.15 && entryClash(S, p, p.edge, Math.max(0, Math.min(net.walkLen[p.edge], p.s + p.dir * 0.4)), tl)) { p.goHold = (p.goHold ?? 0) + dt; go = false; }
  }
  if (go && toEnd > 0.4 && !p.jaywalking) { p.state = 'walk'; p.crossNext = p.toEdge; p.v = p.speed * 0.6; p.goHold = 0; } // step up to the kerb and over
  else if (go) { const j = p.jaywalking; p.state = 'walk'; enterEdge(S, p, p.toEdge, p.node); p.jaywalking = j; }
  else if (p.timer > ((p as any).directions ? 400 : 120)) { // give up: take any sidewalk instead (someone following directions waits it out)
    const alt = otherSidewalk(S, p);
    if (alt >= 0) { p.state = 'walk'; enterEdge(S, p, alt, p.node); } else p.timer = 0;
  }
}

/** Off the path (to a queue, a bench, back onto the sidewalk), heading straight for a point: slow behind anyone
 *  standing or walking in the way, not through them (several sent to one vendor's queue converged on one point at full
 *  pace, faster than separatePeds pushes apart; separatePeds then eases them round, on the sidewalk; steering round
 *  here had no walls to go by). Returns the speed factor. */
function freePeople(S: SimCore, p: Ped, dist: number): number {
  const fx = FA[0], fz = FA[1]; let k = 1;
  const G = S.pGrid; GQ[0] = p.x + fx * 0.4; GQ[1] = p.z + fz * 0.4; GQ[2] = 1; const nc = G.cellsNearQ(sepCells), gi = G.ids, gs = G.start, gc = G.count;
  for (let ci = 0; ci < nc; ci++) { const h = sepCells[ci]; for (let cj = gs[h], ce = cj + gc[h]; cj < ce; cj++) {
    const q = S.peds[gi[cj]];
    if (!q || q === p || !q.alive || q.state === 'dead' || q.state === 'external') continue;
    const rx = q.x - p.x, rz = q.z - p.z, ahead = rx * fx + rz * fz;
    if (ahead <= 0.05 || ahead > 0.8 || ahead > dist + 0.3) continue;
    const side = rx * -fz + rz * fx; if (Math.abs(side) > 0.5) continue;
    k = Math.min(k, Math.max(0.25, (ahead - 0.3) / 0.5));
  } }
  return k;
}
/** To a place by someone on the ground (srcX, srcZ): round them, not over them. Turns FA. */
function roundLying(p: Ped, d: number) {
  const bx = p.srcX - p.x, bz = p.srcZ - p.z, ahead = bx * FA[0] + bz * FA[1], side = bx * -FA[1] + bz * FA[0], r = hyp(bx, bz); // (side: + they lie to my right)
  if (ahead <= 0 || ahead > d + 0.3 || Math.abs(side) > 0.9 || r < 0.05 || hyp(p.tx - p.srcX, p.tz - p.srcZ) > r) return;
  const k = side >= 0 ? 1 : -1, tx = (bz / r) * k, tz = (-bx / r) * k, w = r < 1.3 ? 1 : Math.min(1, 1.3 / r), out = r < 1 ? (1 - r) * 0.8 : 0; // along the circle round them, on the side I'm on; inside it a little outward too
  let x = FA[0] * (1 - w) + tx * w - (bx / r) * out, z = FA[1] * (1 - w) + tz * w - (bz / r) * out; const n = hyp(x, z) || 1; x /= n; z /= n; FA[0] = x; FA[1] = z;
}
/** walking straight to a point off the walk graph */
/** Crossing in mid-block, up against a truck that stands there: along its side to the nearer end and round it (they used to stand there, and the street with them). */
function roundStanding(S: SimCore, p: Ped, step: number): boolean {
  let t: SimCore['vehicles'][number] | null = null, a = 0; const hit = hitVeh >= 0 ? S.vehicles[hitVeh] : null;
  for (const v of S.vehicles) {
    if (Math.abs(v.x - p.x) > 9 || Math.abs(v.z - p.z) > 9) continue; const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), dx = p.x - v.x, dz = p.z - v.z, al = dx * fx + dz * fz, si = Math.abs(dz * fx - dx * fz);
    if (v.state === 'doubleParked' || v.state === 'incident' || v.state === 'onScene') { if (Math.abs(al) < v.len / 2 + 0.9 && si < v.wid / 2 + 0.9 + p.speed * 0.8) { // (as far off as they stop for it: 5 cm short of that they stood in the road for minutes, and the street behind them)
         t = v; a = al; } }
    else if (v === hit && v.v < 0.1 && Math.abs(al) < v.len / 2 + 0.3) { t = v; a = al; } // (a car standing in a queue: along it to the nearer bumper, and through between the two)
    else if (v.v > 0.3 && si < v.wid / 2 + 0.5 && al > 0 && al < v.len / 2 + 2 + v.v * 1.5) return false; // (one coming by: against the truck till it's past)
  }
  if (!t && hit && hit.v < 0.1) { t = hit; a = (p.x - hit.x) * -Math.sin(hit.yaw) + (p.z - hit.z) * -Math.cos(hit.yaw); } // (whatever stands in the way, however far from its bumper they stopped: they stood in the road for good, a street's traffic behind them)
  if (!t) return false;
  if (t === hit && t.v < 0.1 && Math.abs(a) > t.len / 2 + 0.02) { // at its bumper: across behind it (or before it), a little away from it; not along it and back again, a step each way, on the spot
    const o = a >= 0 ? 0.5 : -0.5, fx = -Math.sin(t.yaw), fz = -Math.cos(t.yaw), c = (p.tx - p.x) * -fz + (p.tz - p.z) * fx >= 0 ? 0.866 : -0.866, mx = fx * o - fz * c, mz = fz * o + fx * c;
    p.x += mx * step; p.z += mz * step; p.yaw = Math.atan2(-mx, -mz); return true;
  }
  const k = a >= 0 ? 1 : -1; p.x -= Math.sin(t.yaw) * k * step; p.z -= Math.cos(t.yaw) * k * step; p.yaw = Math.atan2(Math.sin(t.yaw) * k, Math.cos(t.yaw) * k); return true;
}
function stepFree(S: SimCore, p: Ped, every: number) {
  const net = S.net, g = net.g, dt = DTS[every];
  const dx = p.tx - p.x, dz = p.tz - p.z, d = hyp(dx, dz);
  const sp = p.then === 'flee' || (p.then === 'react' && p.rk === 'shot') ? p.fleeSpeed : p.jaywalking ? p.speed * 1.3 : p.speed;
  p.v = sp;
  // (a cutscene's shot or an actor's mark right ahead: they wait short of it till it's over)
  if (S.cut && p.then !== 'flee' && !p.castId && !p.goal && !p.jaywalking && !p.roadLeg && !p.cop2 && d > 0.05 && inCut(S, p.x + (dx / d) * Math.min(d, 0.5), p.z + (dz / d) * Math.min(d, 0.5), 0.15) && !inCut(S, p.x, p.z, 0)) { p.v = 0; return; }
// held up by someone standing there (or by the man on the ground himself): stand still, don't walk on the spot; whoever came to look on settles where they've got to
  { const got = Math.min(3, hyp(p.x - p.wx, p.z - p.wz) / dt); p.wx = p.x; p.wz = p.z; p.jamT = got < 0.12 && sp > 0.3 ? Math.min(8, p.jamT + dt) : 0; if (p.jamT > 0.6) p.v = 0; }
  if (p.rk === 'gather' && d >= sp * dt + 0.05 && p.jamT > (d < 0.3 ? 0.2 : 1.5) && hyp(p.x - p.srcX, p.z - p.srcZ) > 0.6) { p.tx = p.x; p.tz = p.z; }
  if (d < sp * dt + 0.05 || (p.tx === p.x && p.tz === p.z)) {
    p.x = p.tx; p.z = p.tz;
    if (p.legs !== null) { // (round a car that closes the sidewalk: along the gutter, then up the curb again)
      if (p.then === 'attach' && p.legs.length >= 2) { p.tx = p.legs.shift()!; p.tz = p.legs.shift()!; if (!p.legs.length) { p.legs = null; p.jaywalking = false; } return; }
      p.legs = null; p.jaywalking = false;
    }
    const then = p.then; p.then = '';
    if (then === 'attach' || then === 'flee') {
      p.edge = p.toEdge; p.s = Math.max(0, Math.min(net.walkLen[p.edge], p.toS)); p.state = then === 'flee' ? 'flee' : 'walk';
      if (then === 'flee') { reproject(S, p, 3); S.react?.away(p); }
      reproject(S, p, 3); // (on from where they stand, not snapped back to the spot first picked or the path's middle, into whoever walks there)
      if (p.jaywalking) { p.jaywalking = false; p.dir = S.rng.chance(0.5) ? 1 : -1; }
      if (p.roadLeg) { p.roadLeg = false; p.speed = Math.min(p.speed, 1.2); p.onRoad = false; p.y = SIDEWALK_Y; } // (a delivery driver left behind: deliveries.ts freeDriver)
      const yawFree = p.yaw; // (placeOnEdge turns them to the way on)
      placeOnEdge(S, p);
      // back on the sidewalk facing away from the way on (stepped back round someone, off a doorstep): a solo walker just
      // goes the way they face; one in a group turns to it over half a second, not in a frame (an about-turn reads as a robot)
      if (then === 'attach' && !p.goal) {
        SA[0] = p.s; sampleAtQ(g.walkEdges[p.edge].pts, net.walkCum[p.edge], tmp);
        const hx = tmp[2] * p.dir, hz = tmp[3] * p.dir, fwd = -Math.sin(yawFree) * hx - Math.cos(yawFree) * hz; // (facing (-sin, -cos) yaw)
        if (fwd < -0.2) {
          if (p.mate === undefined && !p.mates) { p.dir = -p.dir; p.yaw = yawFree; }
          else { p.state = 'act'; p.actName = 'look'; p.actPrev = 'walk'; p.timer = 0.6; p.v = 0; p.cutTurn = Math.atan2(-hx, -hz); p.yaw = yawFree; }
        }
      }
    } else if (then === 'enterDoor') { S.doorStepIn?.(p); despawnPed(S, p); S.stats.despawnedP++; }
    else if (then === 'vanish') { despawnPed(S, p); S.stats.despawnedP++; S.emit('subwayEnter', { id: p.id, x: p.x, z: p.z }); }
    else if (then === 'loiter') { reproject(S, p, 3); p.state = 'loiter'; p.timer = S.rng.range(20, 120) * (S.minute > 20 * 60 || S.minute < 5 * 60 ? 2 : 1); if (p.spot >= 0) p.yaw = g.spots[p.spot].heading; }
    else if (then === 'feed') { p.state = 'feed'; p.timer = S.rng.range(240, 600); }
    else if (then === 'bench') S.benchArrived?.(p);
    else if (then === 'linger') S.lingerArrived?.(p);
    else if (then === 'hall') { reproject(S, p, 3); p.state = 'act'; p.v = 0; } // (freight.ts: at their place by the freight door)
    else if (then === 'bag' || then === 'marquee') { /* bags.ts / marquees.ts see to them (still 'free' until then) */ }
    else if (then === 'deliver') S.deliveryArrived?.(p);
    else if (then === 'react') S.react?.arrived(p);
    else if (then === 'queue' || then === 'watch') { p.state = then; p.timer = then === 'queue' ? S.rng.range(60, 150) : S.rng.range(25, 80); } // at a street vendor (vendors.ts)
    else if (then === 'waitBus') { p.state = 'waitBus'; p.timer = S.rng.range(60, 240); p.yaw = g.spots[p.spot].heading; }
    else if (then === 'meet') { reproject(S, p, 9); p.x = p.tx; p.z = p.tz; p.jaywalking = false; p.v = 0; p.actPrev = 'walk'; p.state = 'act'; p.actName = 'idle'; p.timer = Infinity; p.onRoad = !kerbside(S, p.x, p.z); p.y = p.onRoad ? 0 : SIDEWALK_Y; return; } // stands with whom he came to
    else if (then === 'hail') {
      p.state = 'hail'; p.timer = S.rng.range(45, 100); // people wait a while for a cab
      const E = g.walkEdges[p.edge];
      p.hail = { ped: p.id, road: E.owner, side: E.side, x: p.x, z: p.z, claimedBy: -1, t: S.t, back: false };
      S.hails.push(p.hail); S.stats.hails++;
      S.emit('hail', { id: p.id, x: p.x, z: p.z, archetype: p.arch.def.id });
    }
  } else if (p.jaywalking && vehicleInWay(S, p.x, p.z, dx / d, dz / d, 0.6 + sp * 0.6)) {
    if (!roundStanding(S, p, sp * dt)) p.v = 0; // wait for the car to pass
  } else {
    FA[0] = dx / d; FA[1] = dz / d;
    if (S.obsBig) { FA[2] = d; freeAround(S, p); }
    if (p.rk === 'gather') roundLying(p, d);
    const k = freePeople(S, p, d);
    p.x += FA[0] * sp * k * dt; p.z += FA[1] * sp * k * dt; p.yaw = Math.atan2(-FA[0], -FA[1]);
  }
  // (whoever sets out from the roadway, out of a car or away from it, is on it till they reach the curb; so is one who ducks in between two bumpers)
  if (p.jaywalking && p.then !== 'meet' || p.roadLeg || (p.then === 'meet' ? !kerbside(S, p.x, p.z) : (p.onRoad || p.rk === 'shot' || p.rk === 'gather' || (p.then === 'attach' && (S.net.g.walkEdges[p.edge]?.kind === WalkKind.Crosswalk || S.net.g.walkEdges[p.toEdge]?.kind === WalkKind.Crosswalk))) && roadway(S, p.x, p.z))) { p.onRoad = true; p.y = 0; } else { p.onRoad = false; p.y = SIDEWALK_Y; }
}

/** bumped: stumbling, down, getting up, angry */
function stepBumped(S: SimCore, p: Ped, every: number) {
  const net = S.net, g = net.g, dt = DTS[every];
  stepBumpState(S, p, dt); if (p.slideV > 0) { if (p.state === 'down' && !p.onRoad) { slide(S, p, dt); } else p.slideV = 0; }
  if ((p.state as string) === 'flee') { // frightened: back off, away from whoever bumped them
    const E = g.walkEdges[p.edge], A = g.walkNodes[E.a], B = g.walkNodes[E.b];
    p.dir = hyp(B.x - p.fleeX, B.z - p.fleeZ) > hyp(A.x - p.fleeX, A.z - p.fleeZ) ? 1 : -1;
  }
  const yaw = p.yaw; placeOnEdge(S, p); if (p.state === 'angry' || p.state === 'down' || p.state === 'getUp' || p.state === 'stumble') p.yaw = yaw;
}

export function stepPeds(S: SimCore, dt0: number) {
  const net = S.net, g = net.g;
  for (let k = 1; k <= 4; k++) DTS[k] = dt0 * k;
  const tick = Math.round(S.t / dt0); // per-sim (several sims can share this module)
  { const n = g.walkEdges.length; const occ = S.edgeOcc && S.edgeOcc.length === n ? S.edgeOcc.fill(0) : (S.edgeOcc = new Uint16Array(n));
    const wq = S.cwWait && S.cwWait.length === n ? S.cwWait.fill(0) : (S.cwWait = new Uint16Array(n));
    const nn = g.walkNodes.length, no = S.nodeOcc && S.nodeOcc.length === nn ? S.nodeOcc.fill(0) : (S.nodeOcc = new Uint16Array(nn));
    for (let i_p = 0, a_p = S.peds, p = a_p[0]; i_p < a_p.length; p = a_p[++i_p]) if (p.alive && p.edge >= 0 && p.edge < n) { occ[p.edge]++; { const E = g.walkEdges[p.edge]; if (p.s < 6) no[E.a]++; if (net.walkLen[p.edge] - p.s < 6) no[E.b]++; } if (p.state === 'waitCross' && p.toEdge >= 0 && p.toEdge < n) wq[p.toEdge]++; } }
  for (let i = 0; i < S.peds.length; i++) {
    const p = S.peds[i];
    if (!p.alive) continue;
    const lod = pedLod(S, p);
    if (lod === 0) pedLodStats.full++; else if (lod === 1 || lod === 4) pedLodStats.cheap++; else if (lod === 2) pedLodStats.half++; else pedLodStats.quarter++;
    const every = lod === 3 ? 4 : lod === 4 ? 3 : lod === 2 ? 2 : 1;
    if (every > 1 && (((p.mate ?? p.id) + tick) % every)) continue; // (a group steps on its leader's beat: companions stay abreast)
    const dt = dt0 * every;
    lodCheap = lod === 1 || lod === 4;
    p.px = p.x; p.pz = p.z; p.pyaw = p.yaw; p.lodN = every; p.lodT = S.t; // (the views interpolate over the beat)
    p.jayCd -= dt; p.hailCd -= dt;
    if (p.carry && S.t > (p.carryUntil ?? 0)) { if (S.rng.chance(0.35)) S.emit('litter', { x: p.x, z: p.z, item: 'wrapper', from: p.carry }); p.carry = ''; }
    if (p.goal?.until !== undefined && S.t > p.goal.until && p.state !== 'dead') setPedGoal(S, p, null);
    if (p.state === 'walk' && (p.id + tick) % 20 === 0) { if (S.react && S.react.scares.length) S.react.keepOff(p); if (p.state === 'walk' && p.shakenT < S.t) windowShop(S, p); }
    switch (p.state) {
      case 'external': break; // driven by gameplay (Simulation.releasePed) until reclaimed
      case 'dead': p.v = 0; if ((p.timer -= dt) <= 0) { despawnPed(S, p); S.stats.despawnedP++; } break;
      case 'act': stepAct(S, p, every); break;
      case 'hold': stepHold(S, p, every); break;
      case 'bench': // on a park bench (park.ts): sits until the timer runs out, then walks back to the sidewalk
        p.timer -= dt; p.v = 0;
        if (p.timer <= 0) { const e = g.walkEdges[p.edge]; sampleAt(e.pts, net.walkCum[p.edge], p.s, tmp); p.toEdge = p.edge; p.toS = p.s; goFree(p, tmp[0], tmp[1], 'attach'); S.emit('benchLeave', { id: p.id, x: p.x, z: p.z }); }
        break;
      case 'feed': // pigeon feeder on his bench spot; walks back to the sidewalk when done
        p.timer -= dt; p.v = 0;
        if (p.timer <= 0) { const e = g.walkEdges[p.edge]; sampleAt(e.pts, net.walkCum[p.edge], p.s, tmp); p.toEdge = p.edge; p.toS = p.s; goFree(p, tmp[0], tmp[1], 'attach'); }
        break;
      case 'vendor': case 'loiter': case 'hail': case 'waitBus': case 'cower': case 'pause': case 'queue': case 'watch': stepStanding(S, p, every); break;
      case 'waitCross': stepWaitCross(S, p, every); break;
      case 'free': stepFree(S, p, every); break;
      case 'deliver': p.v = 0; break; // (a delivery driver at the door or the tailgate: deliveries.ts times it)
      case 'stumble': case 'down': case 'getUp': case 'angry': stepBumped(S, p, every); break;
      default: walk(S, p, every);
    }
  }
}

/** crowdAround's numbers: in fx, fz, loR, hiR, r0, want, then speed, goalR, myRight (in and out), rad */
const CW = new Float64Array(10);
/** (crowdAround) in line at a corner behind someone going the same way: they wait their turn, only whoever is in front squeezes through */
let behind = false;
/** walk's look at the people around: personal space, passing, following, giving way. Sets p.crowded; returns
 *  whether someone is right on my nose */
function crowdAround(S: SimCore, p: Ped, every: number, mateId: number, passRoom: boolean): boolean {
  const net = S.net, dt = DTS[every];
  const fx = CW[0], fz = CW[1], loR = CW[2], hiR = CW[3], r0 = CW[4], want = CW[5], rad = CW[9];
  let speed = CW[6], goalR = CW[7], myRight = CW[8];
  // (a plain loop over the grid cells, not a callback: this is the sim's hottest loop)
  let nose = false; stdN = 0; behind = false; const toCorner = (p.dir > 0 ? S.net.walkLen[p.edge] - p.s : p.s) < 10;  // (someone right on my nose: no squeezing through them)
  GQ[0] = p.x; GQ[1] = p.z; GQ[2] = lodCheap ? 1.1 : 2.4; const nCells = S.pGrid.cellsNearQ(cellBuf); // (LOD 1, far in view: only who's within reach, no looking ahead)
  const PG = S.pGrid, gIds = PG.ids, gSt = PG.start, gCnt = PG.count;
  for (let ci = 0; ci < nCells; ci++) { const h = cellBuf[ci]; for (let cj = gSt[h], ce = cj + gCnt[h]; cj < ce; cj++) {
    const q = S.peds[gIds[cj]]; if (q === p || !q.alive) continue;
    const pal = q.id === mateId || q.mate === p.id; // walking together: abreast, close
    const rx = q.x - p.x, rz = q.z - p.z, d2 = rx * rx + rz * rz;
    if (d2 > (lodCheap ? 1.21 : 9.2)) continue; // (the grid cells reach further than any test below: 2.4 m ahead x 1.85 m aside)
    const ahead = rx * fx + rz * fz, side = rx * -fz + rz * fx; // + = to my right
    if (ahead > 0 && ahead < 0.45 && Math.abs(side) < 0.32) nose = true;
    if (toCorner && ahead > 0 && ahead < 0.62 && Math.abs(side) < 0.4 && q.state === 'walk' && !q.goal && (q.edge === p.edge && q.dir === p.dir || (p.crossNext ?? -1) >= 0 && (q.crossNext === p.crossNext || q.edge === p.crossNext))) behind = true;
    const d = Math.sqrt(d2);
    if (d < 1.0 && !pal) p.crowded = true; // (a companion abreast is not a crowd)
    // about to walk through someone (corners funnel everyone through one point): one of the two gives way
    if (d < 0.55 && p.id > q.id && (q.state === 'walk' || q.state === 'flee' && !p.onRoad) && q.v > 0.2) { // (never dawdling in the road)
      const qvx = (q.x - q.px) / dt, qvz = (q.z - q.pz) / dt;
      if (rx * (qvx - fx * p.v) + rz * (qvz - fz * p.v) < -0.05 * d) speed = Math.min(speed, 0.2);
    }
    const sp = p.goal !== null && p.goal.balked === 2 ? 0.28 : pal ? 0.62 : p.space ?? 0.6; // personal space (0.7-0.95 m, each their own); a companion walks closer
    if (d < sp) myRight -= (d > 1e-3 ? (side >= 0 ? 1 : -1) : (p.id > q.id ? 1 : -1)) * (sp - d) * 0.5; // separation (exactly on top of each other: split by id)
    if (pal) { if (ahead > 0 && ahead < 0.6 && Math.abs(side) < 0.45) speed = Math.min(speed, Math.max(0, q.v - 0.2)); continue; } // (never into a companion's back)
    // on top of each other where the band is too narrow to split sideways (corner taper): split along the path too,
    // the one with the higher id easing off (never stopping: a stop froze overlaps)
    // (two crossing paths at a corner node close in from the side, outside the look-ahead box: the same, from 0.45 m)
    if (d < 0.3 && Math.abs(ahead) < 0.3 && p.id > q.id && q.state === 'walk') speed = Math.min(speed, want * 0.5);
    else if (d < 0.45 && q.edge !== p.edge && ahead > -0.1 && ahead < 0.45 && p.id > q.id && q.state === 'walk') speed = Math.min(speed, want * 0.75);
    // on top of someone walking the same way (a narrow band can't split them sideways): one of them waits a beat

    if (q.v < 0.2 && q.state !== 'waitCross' && q.state !== 'walk' && q.state !== 'queue' && ahead > -0.3 && ahead < 2.4 && stdN < 24) { STD[stdN++] = r0 + side; STD[stdN++] = ahead; }
    if (ahead > 0 && ahead < 2.4 && Math.abs(side) < 0.75 + rad) {
      const qf = (q.x - q.px) * fx + (q.z - q.pz) * fz;
      if (qf < 0) goalR = side > 0.15 ? Math.max(loR, Math.min(goalR, r0 + side - 0.85)) : Math.min(hiR, Math.max(goalR, r0 + side + 0.85)); // oncoming: pass on the side that's open (dead ahead: keep right)
      else if (q.v < 0.2) { const lying = q.state === 'act' && (q.actName === 'tackled' || q.actName === 'getUp'), room = lying ? 1.4 : 0.85; if (lying || q.state === 'walk' || q.state === 'waitCross' || q.state === 'queue') goalR = r0 + (side > 0 ? side - room : side + room); if (ahead < 1.2) speed = Math.min(speed, 0.6); } // (stepping round in time: no need to slow) // standing person: step around, never queue behind
      else if (q.v > 0.2 && q.v < speed - 0.15 && passRoom) { // slower walker ahead: pull out and pass on their left (no nose-to-tail files)
        goalR = Math.max(loR, Math.min(hiR, r0 + (side > -0.1 ? side - 0.8 : side + 0.8)));
        if (ahead < 1.3 && Math.abs(side) < 0.55) speed = Math.min(speed, Math.max(0, q.v));
      } else if (q.v < speed && ahead < 1.3) speed = Math.min(speed, Math.max(0, q.v)); // follow slower ped
      const facing = q.state === 'walk' && (-Math.sin(q.yaw) * fx - Math.cos(q.yaw) * fz) < -0.3; // (stopped nose to nose: qf is 0 for both)
      if (facing && q.v < 0.2 && ahead < 1.2) { goalR = r0 + side + ((Math.abs(side) > 0.02 ? side > 0 : p.id > q.id) ? -0.75 : 0.75); if (ahead < 0.55) speed = Math.min(speed, 0.3); } // each steps to the open side (mirror images: they part) and eases by
      else if (ahead < 0.55 && Math.abs(side) < 0.5 && qf >= 0) {
        // never walk into someone's back. Someone moving: drop back (half their pace) till the gap opens. Someone
        // standing is stepped round and eased past, unless they're queueing, or they're the crowd at the corner
        // waiting to cross (then I join them: the kerb rule below), not a chain of walkers stalled behind stalled walkers
        const toCorner = p.dir > 0 ? net.walkLen[p.edge] - p.s : p.s; // (the corner I'm walking to: not the crowd behind me where I just crossed)
        const queue = q.state === 'queue' || (q.state === 'waitCross' && q.edge === p.edge && q.dir === p.dir && toCorner < 4 && (p.crossNext ?? -1) < 0 && !p.goal); // (someone with somewhere to be eases through)
        speed = q.v >= 0.2 ? Math.min(speed, q.v * 0.5) : queue || (Math.abs(side) < 0.45 && q.state !== 'waitCross') ? 0 : Math.min(speed, 0.3); // (a crowd waiting for the light is eased through: "excuse me", they shift) // (step aside first, then edge past)
        if (q.v < 0.2 && !queue && (q.state === 'walk' || q.state === 'waitCross')) goalR = Math.max(loR, Math.min(hiR, r0 + (side >= 0 ? side - 0.7 : side + 0.7)));
      }
    }
  } }
  CW[6] = speed; CW[7] = goalR; CW[8] = myRight;
  return nose;
}

// (walk's rarer parts, each its own function: a branch never taken before deoptimizes only that part, and a small
//  function is optimized again sooner; walk itself is the sim's hottest code)
/** a few metres before the corner: which way from it (people line up for the crosswalk, or go on round the corner) */
function decideCorner(S: SimCore, p: Ped, E: WalkEdge) {
  const net = S.net;
  const node = p.dir > 0 ? E.b : E.a, toEnd = p.dir > 0 ? net.walkLen[p.edge] - p.s : p.s;
  if (toEnd < DECIDE_AT && p.turnNode !== node) {
    const L = p.mate !== undefined ? S.pedById.get(p.mate) : p.mates ? p : undefined;
    if (L && L !== p && L.grpNode === node && adjHas(net.walkAdj[node], L.grpEdge!)) p.turnTo = L.grpEdge!;
    else { p.turnTo = chooseNext(S, p, node, p.edge); if (L && L.alive && p.state === 'walk') { L.grpNode = node; L.grpEdge = p.turnTo; } }
    p.turnNode = node;
  }
}

/** Going over, and already standing in the way onto the crosswalk: onto it from here. (The corner point is a few metres in from the kerb. When the
 *  light changed, everyone went through that one point first, against the people coming off, and the busy corners jammed.) */
function stepOnto(S: SimCore, p: Ped, E: WalkEdge): boolean {
  const net = S.net, g = net.g, toEnd = p.dir > 0 ? net.walkLen[p.edge] - p.s : p.s;
  if (E.kind !== WalkKind.Sidewalk || toEnd > 3.2) return false;
  const node = p.dir > 0 ? E.b : E.a, cw = (p.crossNext ?? -1) >= 0 ? p.crossNext! : p.path.length ? p.path[0] : p.turnNode === node ? p.turnTo ?? -1 : -1;
  if (cw < 0 || g.walkEdges[cw].kind !== WalkKind.Crosswalk || (g.walkEdges[cw].a !== node && g.walkEdges[cw].b !== node)) return false;
  const C = g.walkEdges[cw], N = g.walkNodes[node], o = g.walkNodes[C.a === node ? C.b : C.a]; let dx = o.x - N.x, dz = o.z - N.z; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
  const on = (p.x - N.x) * dx + (p.z - N.z) * dz, off = (p.x - N.x) * -dz + (p.z - N.z) * dx;
  if (on < 0.05 || Math.abs(off) > C.half - 0.05 || !mayCross(S, p, cw)) return false;
  placeOnEdge(S, p); arriveNode(S, p); placeOnEdge(S, p); return true;
}

/** Going on round the corner of the block, and already on the next sidewalk's pavement: along it from here, close by the building, not out to the
 *  corner point at the kerb and back through the people waiting to cross. */
function roundCorner(S: SimCore, p: Ped, E: WalkEdge): boolean {
  const net = S.net, g = net.g, toEnd = p.dir > 0 ? net.walkLen[p.edge] - p.s : p.s;
  if (toEnd > (E.kind === WalkKind.Sidewalk ? 4 : 0.9) || toEnd < 0.1) return false; // (or coming off a crosswalk, up on the pavement)
  const node = p.dir > 0 ? E.b : E.a, e = p.path.length ? p.path[0] : p.turnNode === node ? p.turnTo ?? -1 : -1;
  if (e < 0 || e === p.edge || g.walkEdges[e].kind !== WalkKind.Sidewalk || (g.walkEdges[e].a !== node && g.walkEdges[e].b !== node) || !openCorner(net, node)) return false;
  const F = g.walkEdges[e], fromA = F.a === node, len = net.walkLen[e], n = g.walkNodes[node]; if (len < 10) return false;
  sampleAt(F.pts, net.walkCum[e], fromA ? 0 : len, tmp); const k = fromA ? 1 : -1, on = ((p.x - n.x) * tmp[2] + (p.z - n.z) * tmp[3]) * k;
  if (on < 0.15 || on > 3) return false;
  const s = fromA ? on : len - on; sampleAt(F.pts, net.walkCum[e], s, tmp); const lat = (p.x - tmp[0]) * -tmp[3] + (p.z - tmp[1]) * tmp[2];
  bandAt(S, e, s); if (lat < BAND[0] || lat > BAND[1]) return false;
  placeOnEdge(S, p); arriveNode(S, p); placeOnEdge(S, p); return true;
}

/** at the kerb, held up: join the crowd waiting to cross, or go on (true: walk is done for this step) */
function kerbHold(S: SimCore, p: Ped, E: WalkEdge, flee: boolean, every: number): boolean {
  const dt = DTS[every];
  const net = S.net, g = net.g, len = net.walkLen[p.edge]; // (read here, not passed: a number argument is boxed)
  // held up at the kerb behind people waiting to cross: decide at the corner from here and join them in a
  // waiting slot, instead of pressing into the crowd in single file
  const toEnd = p.dir > 0 ? len - p.s : p.s;
  const held = p.v < 0.1 || p.jamT > 2; // (someone creeping along in a jam is held up too: they never joined the people waiting, and pressed into each other through the whole red light)
  if (!flee && !p.goal && (p.crossNext ?? -1) < 0 && E.kind === WalkKind.Sidewalk && toEnd < 4 && held) {
    p.kerbT = (p.kerbT ?? 0) + dt;
    if (p.kerbT > 0.5) {
      p.kerbT = 0; const sKeep = p.s;
      p.s = p.dir > 0 ? len : 0;
      arriveNode(S, p);
      if (p.state === 'waitCross') { p.s = sKeep; placeOnEdge(S, p); } // shuffle into the slot from where they stood
      else { if (g.walkEdges[p.edge] === E && Math.abs(p.lat) > 0.3) p.lat = Math.sign(p.lat) * 0.3; placeOnEdge(S, p); } // turned at the corner: on the tapered band
      return true;
    }
  } else if (!flee && !p.goal && (p.crossNext ?? -1) < 0 && E.kind === WalkKind.Sidewalk && toEnd < 12 && held && p.mate === undefined && !p.mates && !p.cop) {
    // held up further back, behind the crowd waiting for the light, and going over too: one of that crowd now,
    // waiting where they stand (not frozen mid-stride in a file)
    p.kerbT = (p.kerbT ?? 0) + dt;
    if (p.kerbT > 1) {
      p.kerbT = 0; const node = p.dir > 0 ? E.b : E.a;
      p.turnTo = chooseNext(S, p, node, p.edge); p.turnNode = node; // (again: the crowd may have grown since)
      const t = p.turnTo ?? -1;
      if (t >= 0 && g.walkEdges[t].kind === WalkKind.Crosswalk && !mayCross(S, p, t) && !inSolid(S, p.x, p.z)) { // (not standing in a subway well or on a bench)
        p.node = node; p.state = 'waitCross'; p.toEdge = t; p.timer = 0; p.v = 0; p.slotS = p.s; p.slotLat = p.lat; p.turnNode = -1;
        placeOnEdge(S, p); return true;
      }
    }
  } else if (!flee && !p.goal && (p.crossNext ?? -1) < 0 && E.kind === WalkKind.Crosswalk && toEnd < 1.5 && held && openCorner(net, p.dir > 0 ? E.b : E.a)) {
    // held up at the very end of a crosswalk (a crowd, or someone standing on the corner) and going on along a sidewalk:
    // onto it from here (the hand-off is from where they stand), not stood in the road behind them
    p.kerbT = (p.kerbT ?? 0) + dt;
    if (p.kerbT > 0.5) {
      p.kerbT = 0; const node = p.dir > 0 ? E.b : E.a;
      p.turnTo = chooseNext(S, p, node, p.edge); p.turnNode = node; // (again: the crowd may have grown since)
      if (g.walkEdges[p.turnTo ?? -1]?.kind === WalkKind.Sidewalk) { arriveNode(S, p); placeOnEdge(S, p); return true; }
    }
  } else p.kerbT = 0;
  return false;
}

/** over to the far sidewalk in mid-block, if there's a gap in the traffic */
export function crossMidblock(S: SimCore, p: Ped): boolean {
  const net = S.net, g = net.g, E = g.walkEdges[p.edge], road = E.owner;
  if (S.closedRoads.has(road)) return false; // (a march is on it: they wait for it to go by)
  if (E.kind !== WalkKind.Sidewalk || E.opposite < 0 || p.s <= 8 || p.s >= net.walkLen[p.edge] - 8 || !trafficClearMidblock(S, road, p.x, p.z)) return false;
  const O = g.walkEdges[E.opposite], pr = projectOnPoly(O.pts, p.x, p.z);
  if (pr.s <= 2 || pr.s >= net.walkLen[E.opposite] - 2 || pr.d >= g.roads[road].width + 2 * (g.roads[road].sidewalk * 0.42 + 0.5) + 1.5) return false;
  const ts = Math.max(2, Math.min(net.walkLen[E.opposite] - 2, pr.s + S.rng.range(-1.5, 1.5))); // (two crossing together land apart)
  sampleAt(O.pts, net.walkCum[E.opposite], ts, tmp);
  p.toEdge = E.opposite; p.toS = ts; p.jaywalking = true; p.onRoad = true;
  goFree(p, tmp[0], tmp[1], 'attach'); S.stats.jaywalks++;
  S.emit('jaywalk', { id: p.id, x: p.x, z: p.z, midblock: true });
  return true;
}
/** someone's already trying for a cab right here */
function hailedHere(S: SimCore, p: Ped): boolean { for (const q of S.hails) if (hyp(q.x - p.x, q.z - p.z) < 7) return true; return false; }
/** on a sidewalk, about once a second: the goal spot, hailing a cab, a jaywalk, a new goal */
function walkChoices(S: SimCore, p: Ped, E: WalkEdge) {
  const net = S.net, g = net.g, len = net.walkLen[p.edge];
  // reached the goal spot?
  if (p.goalSpot >= 0) {
    const sp = g.spots[p.goalSpot];
    if (sp.edge === p.edge && Math.abs(sp.s - p.s) < 1.0) {
      if (S.spotOwner[p.goalSpot] >= 0 || (sp.kind === SpotKind.Subway && p.arch.behaviour === 'commuter' && !stairUsable(S, sp.x, sp.z))) { p.goalSpot = -1; return; } // (no stair to go down here, and somebody would see)
      p.spot = p.goalSpot; S.spotOwner[p.spot] = p.id;
      goFree(p, sp.x, sp.z, sp.kind === SpotKind.Subway && p.arch.behaviour === 'commuter' ? 'vanish' : sp.kind === SpotKind.BusStop ? 'waitBus' : 'loiter');
      return;
    }
  }
  // decisions, ~once a second
  if (p.jayCd > 0) return;
  p.jayCd = 1;
  const road = E.owner;
  // hail a cab
  if (p.arch.hail > 0 && p.hailCd <= 0 && S.rng.chance(p.arch.hail / 60 * (S.weather === 'rain' ? 3 : 1)) && p.s > 6 && p.s < len - 6 && !hailedHere(S, p)) {
    p.hailCd = 120;
    // step to the kerb edge of the walking band: the road is on the opposite side of E.side
    sampleAt(E.pts, net.walkCum[p.edge], p.s, tmp);
    const lr = -E.side * E.half;
    p.toEdge = p.edge; p.toS = p.s;
    goFree(p, tmp[0] - tmp[3] * lr, tmp[1] + tmp[2] * lr, 'hail');
    return;
  }
  // mid-block jaywalk across to the opposite sidewalk
  if (E.opposite >= 0 && p.s > 8 && p.s < len - 8 && p.arch.jaywalk > 0) {
    const avenue = net.isAvenue(road);
    const ch = p.arch.jaywalk * 0.015 * (avenue ? 0.3 : 1) * (S.weather === 'rain' ? 1.5 : 1);
    if (S.rng.chance(ch) && !copNear(S, p.x, p.z)) crossMidblock(S, p);
  }
  // wandering walkers occasionally pick a bus stop / loiter goal
  if (p.goalSpot < 0 && S.rng.chance(p.arch.behaviour === 'loiterer' ? 0.05 : p.arch.behaviour === 'walker' ? 0.004 : 0)) assignGoal(S, p);
}

function walk(S: SimCore, p: Ped, every: number) {
  const dt = DTS[every];
  const net = S.net, g = net.g, E = g.walkEdges[p.edge];
  const flee = p.state === 'flee';
  if (flee) { p.timer -= dt; if (p.timer <= 0) { p.state = 'walk'; if (p.rk !== '' && S.react?.ranOut(p)) return; p.rk = ''; } }
  // following someone: look again every couple of seconds, walking too, not only at the next corner (a companion handed
  // on facing away, before the player was there to aim at, walked the whole 285 m block away from them)
  else if (p.goal?.kind === 'follow' && (p.goal.replanT = (p.goal.replanT ?? 0) - dt) <= 0) { p.goal.replanT = 2; if (goalTarget(S, p)) { if (followAcross(S, p)) return; replanHere(S, p); } }
  // how fast I'm really getting along (the last step with whatever pushed me back in it): someone held up knows it, and stands rather than walk on the spot
  { sampleAt(E.pts, net.walkCum[p.edge], p.s, tmp); const got = Math.max(-1.5, Math.min(6, ((p.x - p.wx) * tmp[2] + (p.z - p.wz) * tmp[3]) * p.dir / dt)); p.got += (got - p.got) * Math.min(1, dt * 4); p.wx = p.x; p.wz = p.z; if ((!p.goal || p.jamT > 0.4) && !flee && p.goal?.dash !== true && p.v > Math.max(0, p.got) + 0.4) p.v = Math.max(0, p.got) + 0.4;
    if (flee && !p.onRoad && p.got < 0.8) { p.jamT += dt; if (p.jamT > 0.8) { p.jamT = 0; if (p.rk === 'shot' && S.react) { S.react.boxedIn(p); return; } p.dir = -p.dir; } } else if (flee) p.jamT = 0; } // (running into a packed corner: down where they are, or back; never on the spot)
  let want = flee ? p.fleeSpeed : p.speed * (p.onRoad ? 1.15 : 1); if (S.rain > 0.15 && !flee) want *= rainPace(S, p);
  if (p.shakenT > S.t && !flee) want *= 1.2; // (still shaken: quicker than they'd walk)
  if (p.goal && !flee) want = +goalSpeed(S, p); // (+: a number for sure, so the loop below keeps speed unboxed)
  // local frame
  SA[0] = p.s; sampleAtQ(E.pts, net.walkCum[p.edge], tmp);
  const fx = tmp[2] * p.dir, fz = tmp[3] * p.dir;
  // a cutscene's lens corridor 5 m ahead: nobody walks through the shot (one already inside walks on out). With a corner
  // before it, walk on and take another way there (chooseNext); otherwise stop short, at a shop window or looking about,
  // and turn back slowly (an instant about-turn at the frame edge reads as a robot)
  if (S.cut && S.cut.lens.length && !flee && !p.goal && !p.castId && !p.cop2 && !p.onRoad && !inCutLens(S, p.x, p.z, 0)) {
    let hit = 0; for (let d = 1; d <= 5; d++) if (inCutLens(S, p.x + fx * d, p.z + fz * d, 0)) { hit = d; break; } // (every metre: a thin corridor fits between two samples 5 m apart)
    if (hit) {
    const toNode = p.dir > 0 ? net.walkLen[p.edge] - p.s : p.s;
    if (toNode >= hit - 0.5 || E.kind !== WalkKind.Sidewalk || !cutEscape(S, p.dir > 0 ? E.b : E.a, p.edge)) { cutPause(S, p, fx, fz); return; }
    }
  }
  if (S.gust && !flee && !p.goal) { const gx = p.x - S.gust.x, gz = p.z - S.gust.z; if (gx * gx + gz * gz < S.gust.r * S.gust.r) want *= 1 + S.gust.k * (fx * S.gust.dx + fz * S.gust.dz) * 0.3; } // (the Flatiron's corner wind: leaning into it, or blown along)
  // a few metres before the corner: which way from it (people line up for the crosswalk, or go on round the corner)
  if (!flee && !p.goal && (p.crossNext ?? -1) < 0 && E.kind === WalkKind.Sidewalk) decideCorner(S, p, E);
  if (S.shutWalks.length && !flee && !p.castId && roundOrBack(S, p, goRound(S, p), () => cutPause(S, p, fx, fz))) return;
  const xing = crossingAhead(S, p);
  // the band to my right (+) and left (-): sidewalks are lopsided (the path runs nearer the kerb)
  const out = E.kind === WalkKind.Crosswalk && p.goal?.balked === 2 ? 0.5 : E.kind === WalkKind.Crosswalk && !p.goal ? (SA[0] = p.s, spill(S, p.edge)) : 0; // (just outside the line, past someone planted on it)
  const bl = net.walkLo[p.edge] - out, bh = net.walkHi[p.edge] + out;
  const loR = p.dir > 0 ? bl : -bh, hiR = p.dir > 0 ? bh : -bl, midR = (loR + hiR) / 2, wR = (hiR - loR) / 2;
  let speed = want;
  let myRight = p.lat * p.dir; // my lateral offset to my right
  const r0 = myRight; // (where I am: the people around me are at r0 + side)
  // where I like to walk: keep right / along the shop windows / along the kerb (pushed aside or weaving: latGoal)
  let goalR = (p.latGoalT ?? -1) > S.t || p.laneF === undefined ? p.latGoal
    : p.hug && E.side ? midR + p.hug * E.side * p.dir * wR * p.laneF : midR + p.laneF * wR;
  // people waiting for the light at this corner: whoever goes by passes behind them, along the buildings
  if (xing === 0 && !flee && !p.goal && p.mate === undefined && E.side && E.kind === WalkKind.Sidewalk) {
    const len = net.walkLen[p.edge], end = p.s * 2 > len ? 1 : 0, i = p.edge * 2 + end, back = end ? len - p.s : p.s, W = net.waitBack[i];
    if (net.waitTill[i] >= S.t && W > 1.3 && W < 14 && back < W + 5) goalR = midR + E.side * p.dir * wR * (0.72 + 0.2 * h01Of(p.id));
  }
  // walking with someone: abreast of the leader, matching their pace
  let mateId = -1;
  if (p.mate !== undefined && !p.goal) {
    const L = S.pedById.get(p.mate);
    if (!L || !L.alive || L.goal || (L.state !== 'walk' && L.state !== 'waitCross') || hyp(L.x - p.x, L.z - p.z) > 15) { p.mate = undefined; if (L) L.mates = Math.max(0, (L.mates ?? 1) - 1); }
    else {
      mateId = L.id;
      if (L.edge === p.edge && L.dir === p.dir && L.state === 'walk') {
        // abreast where the band (tapered at the corners) has room, else a step behind them
        bandAtP(S, p, xing);
        const lo = p.dir > 0 ? BAND[0] : -BAND[1], hi = p.dir > 0 ? BAND[1] : -BAND[0];
        const lr = L.lat * p.dir, side = p.mateSide ?? 1;
        let behind = 0;
        goalR = lr + side * 0.78; if (!fitsBand(goalR, lo, hi)) { goalR = lr - side * 0.78; if (!fitsBand(goalR, lo, hi)) { goalR = lr; behind = 0.95; } }
        const gap = (L.s - p.s) * p.dir; // + = the leader is ahead
        speed = Math.max(0, Math.min(L.speed * 1.35, L.speed + (gap - behind) * 0.7));
      } else speed = Math.min(want * 1.25, (p.speed + L.speed) * 0.65); // they turned the corner first: catch up
    }
  }
  const props = p.arch.def.props;
  const rad = props?.includes('horse') ? 1.1 : props?.includes('handcart') ? 0.8 : 0.4; // crowds give a horse room
  p.crowded = false;
  const passRoom = hiR - loR > 1.6 && Math.min(p.s, net.walkLen[p.edge] - p.s) > 5; // (overtaking: mid-block, never in a corner's taper)
  // the people around me (its own function: a rare case deoptimizing it no longer sends all of walk back to the
  // interpreter, and a smaller function is optimized again sooner. Numbers in and out through CW, not arguments)
  CW[0] = fx; CW[1] = fz; CW[2] = loR; CW[3] = hiR; CW[4] = r0; CW[5] = want; CW[6] = speed; CW[7] = goalR; CW[8] = myRight; CW[9] = rad;
  const nose = crowdAround(S, p, every, mateId, passRoom);
  speed = CW[6]; goalR = CW[7]; myRight = CW[8];
  if (p.goal !== null && p.goal.kind === 'goto' && p.goal.edge === p.edge && p.goal.s !== undefined && !p.path.length && Math.abs(p.goal.s - p.s) < 10 && !p.onRoad) goalR = Math.max(loR, Math.min(hiR, 0)); // (nearly where they're going: to the place itself, not past it on the far side of a wide sidewalk)
  const dash = p.goal !== null && p.goal.dash === true;
  if (flee && net.walkLen[p.edge] > 10 && speed < want * 0.35) speed = want * 0.35; // (frightened: elbows through a crowd)
  if (dash && speed < want * (want > 4 ? 0.8 : 0.65)) speed = want * (want > 4 ? 0.8 : 0.65); // (running for it: shoulders through, the body push parts them)
  // a knot of walkers stalled on each other (two-way traffic in a narrow throat): after a few seconds people squeeze
  // past ("excuse me"): the body push keeps them apart while they edge through, so the corner always clears
  { const jt = p.jamT; p.jamT = speed < 0.3 || (p.got < 0.15 && p.v > 0.3) ? Math.min(jt + dt, 8) : Math.max(0, jt - dt * 2); const by = p.scriptId ? 1.2 : 3; if (want > 0.05 && (p.scriptId || !p.goal && !behind) && (jt > by && !nose || jt > by + 1.5)) speed = Math.max(speed, jt > by + 1.5 && !nose ? 0.5 : jt > by + 1.5 ? 0.25 : 0.35); } // (not someone standing still on purpose: a companion waiting beside the player crept off and was turned back each re-plan)
  let inWay = 0, wayL = 0, wayR = 0, wayOther = 0; // (someone standing in the way: how wide, and the side not taken)
  const nAct = S.actors.length, racks = S.racks, nAll = nAct + (racks ? racks.length : 0);
  for (let i_a = 0; i_a < nAll; i_a++) {
    const a = i_a < nAct ? S.actors[i_a] : racks![i_a - nAct]; if (i_a >= nAct && (a as unknown as { owner: number }).owner === p.id) continue; // (not my own rack)
    if (i_a < nAct && S.standCars.length && a.kind === 'vehicle' && a.vx * a.vx + a.vz * a.vz < 0.07) continue; // (a car standing there: its body is among the obstacles)
    // people make way: further ahead for someone running at them (crowds part for a sprinting player)
    const rx = a.x - p.x, rz = a.z - p.z, ahead = rx * fx + rz * fz, side = rx * -fz + rz * fx;
    const closing = Math.max(0, -(a.vx * fx + a.vz * fz)), look = 3 + Math.min(5, closing * 0.9);
    if (ahead > 0 && ahead < look && Math.abs(side) < 0.6 + a.radius) {
      const at = r0 + side, L = Math.max(loR, at - a.radius - 0.7), R = Math.min(hiR, at + a.radius + 0.7);
      const left = side > 0 ? at - L > a.radius + 0.3 || at - L >= R - at : R - at <= a.radius + 0.3 && at - L > R - at; // (the nearer side, unless there's no room that way and there is the other)
      goalR = (p.goal?.balked === 2 && p.jamT > 0.5 ? side > 0 === p.jamT <= 4 : left !== (p.goal?.balked === 1)) ? Math.min(hiR, L) : Math.max(loR, R);
      if (ahead < 2 && a.vx * a.vx + a.vz * a.vz < 0.1) { inWay = 1; wayL = at - a.radius - 0.3; wayR = at + a.radius + 0.3; wayOther = goalR <= at ? Math.max(loR, R) : Math.min(hiR, L); } // (no way through there after all, a mailbox or a wall: the other side)
    }
    // right in front and no room to get round yet: wait for the gap rather than walk into them
    if (ahead > 0 && ahead < a.radius + 0.75 && Math.abs(side) < a.radius + 0.35) speed = dash || p.goal?.balked === 2 ? Math.max(speed, want * 0.5) : Math.min(speed, Math.abs(goalR - myRight) < 0.1 ? 0.25 : 0);
  }
  // static obstacles (hydrants, mailboxes, newsstands, trash baskets...): step around them, no stopping
  // (a plain loop, not a query callback: a closure here would put this function's locals in a heap context, and
  //  every write of a number to one of them would allocate: the sim's churn)
  // (all of them at once: a well with a cart beside it leaves one gap, and stepping round each in turn walked into the
  //  other; big ones are stepped round quicker; no gap anywhere across the sidewalk: stop short)
  OB[0] = goalR; OB[1] = speed; OB[2] = myRight; OB[3] = fx; OB[4] = fz; OB[5] = loR; OB[6] = hiR; OB[7] = 0.5;
  const obsLat = clearOfObstacles(S, p, false) ? 1.8 : dash ? 2.6 : 0.9;
  // a hydrant or a mailbox on the side they'd take sent them back to where they were, square behind whoever's standing there: the other side then
  if (inWay && OB[0] > wayL && OB[0] < wayR && (wayOther <= wayL || wayOther >= wayR)) { const g0 = OB[0]; OB[0] = wayOther; clearOfObstacles(S, p, false); if (OB[0] > wayL && OB[0] < wayR) OB[0] = g0; }
  goalR = OB[0]; speed = OB[1];
  goalR = Math.max(loR - WIDE[0], Math.min(hiR + WIDE[1], goalR));
  // a car stopped across the crosswalk (caught in the box, waiting on us): step out round the end of it, the way
  // people do, rather than both sides waiting for ever
  let dLo = 0, dHi = 0;
  const dv = p.onRoad && (p.detourT ?? 0) > S.t && Math.min(p.s, net.walkLen[p.edge] - p.s) > 1.2 ? vehicleById(S, p.detourV) : undefined;
  if (dv && dv.alive && dv.v < 0.5) {
    const cx = dv.x - p.x, cz = dv.z - p.z, side = cx * -fz + cz * fx, vfx = -Math.sin(dv.yaw), vfz = -Math.cos(dv.yaw);
    const c = Math.abs(vfx * fx + vfz * fz), ext = dv.wid / 2 * c + dv.len / 2 * Math.sqrt(Math.max(0, 1 - c * c)) + 0.55;
    const cR = r0 + side;
    let gR = side > 0 ? cR - ext : cR + ext; // (the near side of the car from me)
    if (S.net.g.links[dv.link].kind === LinkKind.Lane) { const fr = vfx * -fz + vfz * fx; gR = cR + (fr >= 0 ? ext : -ext); const lim = dv.stopT > 8 ? 5 : 3; if (Math.abs(gR) > lim) { gR = cR - (fr >= 0 ? ext : -ext); if (Math.abs(gR) > lim || !behindClear(S, dv)) gR = NaN; } } // (one queued on its lane over the crosswalk: round its front, into the empty box, never the rear where the next car in the queue sits; a long one too far out of the crosswalk: wait for it)
    if (gR === gR) { goalR = gR; if (goalR < r0 + side) dLo = Math.min(0, goalR - loR); else dHi = Math.max(0, goalR - hiR); }
  }
  myRight += Math.sign(goalR - myRight) * Math.min(Math.abs(goalR - myRight), dt * obsLat);
  bandAtP(S, p, xing); // corners: taper the band to the path (narrow, but never a single file)
  const cLo = p.dir > 0 ? BAND[0] : -BAND[1], cHi = p.dir > 0 ? BAND[1] : -BAND[0], cl = Math.max(cLo + dLo, Math.min(cHi + dHi, myRight));
  // (back onto the crosswalk at a walk once round it; anywhere else the band is the band)
  if (p.wideT > S.t) { if (Math.abs(goalR - myRight) > 0.01 || goalR === cl) myRight += Math.sign(cl - myRight) * Math.min(Math.abs(cl - myRight), goalR < cLo || goalR > cHi ? 0 : dt * 0.9); if (cl !== myRight) p.wideT = Math.max(p.wideT, S.t + 0.3); } // (along the kerb past something: back into the strip a step at a time)
  else if (p.onRoad && Math.abs(cl - myRight) > 0 && (p.detourT ?? -9) > S.t - 3) {
    // (stepping back in: at a walk, but always on the crosswalk again before its far kerb)
    const back = (dv ? cl : Math.max(cLo, Math.min(cHi, myRight))) - myRight, rem = Math.max(0.3, (p.dir > 0 ? net.walkLen[p.edge] - p.s : p.s) - 0.6);
    myRight += Math.sign(back) * Math.min(Math.abs(back), dt * Math.max(0.9, (Math.abs(back) * Math.max(p.v, 0.5)) / rem));
  } else myRight = cl;
  if (obsLat > 1) { OB[0] = myRight; OB[1] = speed; OB[2] = myRight; OB[3] = fx; OB[4] = fz; OB[5] = loR; OB[6] = hiR; OB[7] = 0.35; clearOfObstacles(S, p, true); { const dm = OB[0] - myRight; myRight += Math.sign(dm) * Math.min(Math.abs(dm), dt * 2); } speed = OB[1]; } // (out of a post's clearance at a sidestep's pace: squeezed into it by a jam, the snap out landed on whoever was beside)
  if (p.wideT > S.t && !p.onRoad) myRight = Math.max(loR - 0.28, Math.min(hiR + 0.28, myRight)); // (on the kerb stone: the strip ends 0.3 m from the road; never over it, whoever pushes)
  if (S.cut && S.cut.marks.length && !p.castId && !p.goal) { const dl = myRight * p.dir - p.lat, sx = -fz * p.dir * dl, sz = fx * p.dir * dl; for (const m of S.cut.marks) { const d0 = hyp(p.x - m.x, p.z - m.z), d1 = hyp(p.x + sx - m.x, p.z + sz - m.z); if (d1 < m.r + 0.1 && d1 < d0) { myRight = p.lat * p.dir; break; } } } // (not sideways onto an actor's mark, whoever pushes)
  p.lat = myRight * p.dir;
  if (S.obsBig && !p.onRoad && p.wideT <= S.t) outOfSolidLat(S, p);
  VW[0] = p.x; VW[1] = p.z; VW[2] = fx; VW[3] = fz; VW[4] = 0.6 + p.v * 0.6;
  if (p.onRoad && vehicleInWayQ(S)) { speed = 0; p.v = 0; carInWay(S, p, E); }
  else if (p.detourT !== undefined && p.detourT > S.t + 1e8) p.detourT = S.t + 2.5; // (past it: a moment more, then back in)
  p.v += Math.sign(speed - p.v) * Math.min(Math.abs(speed - p.v), dt * (dash ? 6 : p.onRoad ? 4 : 2));
  p.s += p.dir * p.v * dt;
  walkOn(S, p, E, flee, every, xing);
}
/** Room for someone to walk between a stopped car's tail and the next one's nose? */
function behindClear(S: SimCore, v: Vehicle): boolean {
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), tx = v.x - fx * (v.len / 2 + 0.7), tz = v.z - fz * (v.len / 2 + 0.7);
  for (let k = 0; k < S.vehicles.length; k++) { const w = S.vehicles[k]; if (w === v || !w.alive || Math.abs(w.x - tx) > 9 || Math.abs(w.z - tz) > 9) continue; const wx = -Math.sin(w.yaw), wz = -Math.cos(w.yaw), rx = tx - w.x, rz = tz - w.z; if (Math.abs(rx * wx + rz * wz) < w.len / 2 + 0.6 + w.v * 2 && Math.abs(rx * wz - rz * wx) < w.wid / 2 + 0.6) return false; }
  return true;
}
/** A car in my way on the roadway (hitVeh): one stopped across a crosswalk mid-junction gets walked round (detour). */
function carInWay(S: SimCore, p: Ped, E: SimCore['net']['g']['walkEdges'][number]) {
  const net = S.net, g = net.g, v = S.vehicles[hitVeh];
  const mid = Math.min(p.s, net.walkLen[p.edge] - p.s) > 1.6; // (at the very end: the kerb's there, wait)
  if (v.v < 0.3 && (v.stopT ?? 0) > (v.link >= 0 && g.links[v.link].kind === LinkKind.Lane ? 3 : 1.5) && E.kind === WalkKind.Crosswalk && mid && v.link >= 0) { if (p.detourV !== v.id || (p.detourT ?? 0) < S.t) { p.detourV = v.id; p.detourT = S.t + 1e9; } }
}
/** walk, after the step: corners, goals, the end of the edge, kerb holds, choices (split out: walk's rarer tails
 *  deoptimizing here don't throw out the whole step, and a smaller walk is optimized again sooner) */
function walkOn(S: SimCore, p: Ped, E: SimCore['net']['g']['walkEdges'][number], flee: boolean, every: number, xing: 0 | 1 | 2) {
  const net = S.net;
  const len = net.walkLen[p.edge];
  // reaching the corner this step: the taper there (the band was clamped where the step began), no corner cut into the road
  if (E.kind === WalkKind.Sidewalk && (p.s >= len || p.s <= 0) && Math.abs(p.lat) > 0.3 && (xing || !openCorner(net, p.dir > 0 ? E.b : E.a))) p.lat = Math.sign(p.lat) * (xing === 1 && Math.sign(p.lat) === E.side ? Math.min(Math.abs(p.lat), XWALK_IN) : 0.3);
  if (p.goal?.kind === 'goto' && p.goal.edge === p.edge && !p.path.length && Math.abs(p.s - (p.goal.s ?? -9)) < 0.8) {
    placeOnEdge(S, p); p.state = 'hold'; p.v = 0; S.emit('goalReached', { id: p.id, x: p.x, z: p.z });
    const dr = (p as any).directions; if (dr) { S.emit('directionsDone', { id: p.id, x: p.x, z: p.z, ...dr }); (p as any).directions = undefined; }
    if (p.goal.then === 'subway') { const tx = p.goal.x!, tz = p.goal.z!; p.goal = null; goFree(p, tx, tz, 'vanish'); }
    else if (p.goal.then === 'door' && p.goal.doorId) { const id = p.goal.doorId; p.goal = null; S.doorArrived?.(p, id); }
    return;
  }
  if ((p.s >= len && p.dir > 0) || (p.s <= 0 && p.dir < 0)) { p.s = Math.max(0, Math.min(len, p.s)); placeOnEdge(S, p); arriveNode(S, p); if (p.state !== 'free') placeOnEdge(S, p); return; } // (the end it's walking to: standing at the start isn't arriving)
  p.s = Math.max(0, Math.min(len, p.s));
  if (!flee && (xing || (p.crossNext ?? -1) >= 0) && stepOnto(S, p, E)) return;
  if (!flee && !xing && (p.crossNext ?? -1) < 0 && roundCorner(S, p, E)) return;
  if (kerbHold(S, p, E, flee, every)) return;
  placeOnEdge(S, p);
  if (flee || E.kind !== WalkKind.Sidewalk || p.goal || p.scriptId || p.shakenT > S.t) return; // (a mission's man, between two orders, doesn't go off shopping or hail a cab)
  walkChoices(S, p, E);
}

/** Threat at a point: flee or cower. */
export function threaten(S: SimCore, x: number, z: number, r: number) {
  const net = S.net, g = net.g;
  S.onThreat?.(x, z, r);
  for (const p of S.peds) {
    if (!p.alive || p.state === 'dead' || p.state === 'act' || p.cop2 || p.state === 'external') continue;
    if (p.rk && S.t - p.startT < 3) continue; // (the shot itself has them already: react.ts)
    if (p.vendor && (p.state === 'vendor' || (p.state === 'cower' && p.vendor))) continue; // the stall's own people: vendors.ts reacts
    const d = hyp(p.x - x, p.z - z);
    if (d > r * 1.6) continue;
    if (p.vendor && (p.state === 'queue' || p.state === 'watch')) p.vendor = undefined;
    if (p.hail) { const k = S.hails.indexOf(p.hail); if (k >= 0 && p.hail.claimedBy < 0) S.hails.splice(k, 1); p.hail = null; }
    p.fleeX = x; p.fleeZ = z; p.fleeSpeed = S.rng.range(3.4, 4.6); p.timer = S.rng.range(6, 12);
    if (d < r * 0.6 && S.rng.chance(0.2) && p.state !== 'free' && !p.onRoad) { p.state = 'cower'; p.timer = S.rng.range(4, 8); continue; }
    if (p.state === 'waitCross' || p.state === 'pause') { p.state = 'flee'; continue; }
    if (p.state === 'free') { p.then = p.then === 'attach' ? 'flee' : p.then === 'vanish' ? 'vanish' : 'flee'; if (p.then === 'flee' && p.toEdge < 0) p.toEdge = p.edge; continue; }
    if (p.state === 'vendor' || p.state === 'loiter' || p.state === 'hail' || p.state === 'waitBus' || p.state === 'cower' || p.state === 'feed' || p.state === 'queue' || p.state === 'watch') {
      if (p.spot >= 0 && S.spotOwner[p.spot] === p.id) S.spotOwner[p.spot] = -1;
      p.spot = -1; p.goalSpot = -1;
      const e = g.walkEdges[p.edge]; sampleAt(e.pts, net.walkCum[p.edge], p.s, tmp);
      p.toEdge = p.edge; p.toS = p.s; goFree(p, tmp[0], tmp[1], 'flee');
      continue;
    }
    // on an edge: run away along it
    p.state = 'flee';
    const E = g.walkEdges[p.edge];
    const A = g.walkNodes[E.a], B = g.walkNodes[E.b];
    p.dir = hyp(B.x - x, B.z - z) > hyp(A.x - x, A.z - z) ? 1 : -1;
  }
}

/** Fast external vehicles, and mission cars in a chase: peds in their path jump aside. */
export function dodgeActors(S: SimCore) {
  for (const a of S.actors) if (a.kind === 'vehicle') dodge(S, a.x, a.z, a.vx, a.vz, a.radius, a.id, false);
}
/** pushing: a car leaning on its horn at the people in front of it, at a crawl */
export function dodge(S: SimCore, x: number, z: number, vx: number, vz: number, radius: number, id: string, pushing: boolean) {
    const sp = hyp(vx, vz); if (sp < 3 && !pushing) return;
    const ux = vx / sp, uz = vz / sp;
    S.pGrid.query(x + ux * 6, z + uz * 6, 8, (i) => {
      const p = S.peds[i];
      if (!p.alive || p.state === 'flee' || p.state === 'cower' || (pushing && !p.onRoad)) return;
      const rx = p.x - x, rz = p.z - z, ahead = rx * ux + rz * uz, side = Math.abs(rx * uz - rz * ux);
      if (ahead > 0 && (pushing || ahead / sp < 1.5) && side < radius + 1.5) {
        if (!pushing && !p.onRoad && S.react) { if (p.actName !== 'dive' && (p.rk !== 'car' || side < radius + 0.4)) { S.react.dive(p, x, z, ux, uz, radius); if (p.rk) S.emit('dodge', { id: p.id, x: p.x, z: p.z, actor: id }); } return; } // (on the sidewalk: jumps aside)
        if (p.state === 'walk' || p.state === 'waitCross' || p.state === 'pause') {
          p.state = 'flee'; p.fleeX = x; p.fleeZ = z; p.fleeSpeed = 4.5; p.timer = S.rng.range(2, 4);
          const E = S.net.g.walkEdges[p.edge], A = S.net.g.walkNodes[E.a], B = S.net.g.walkNodes[E.b];
          p.dir = hyp(B.x - x - vx, B.z - z - vz) > hyp(A.x - x - vx, A.z - z - vz) ? 1 : -1;
          if (pushing) { // out of its way by the near side (to the far end it was across its bumper: they stood there against it, and it waited for them)
            const tx = B.x - A.x, tz = B.z - A.z, out = (tx * uz - tz * ux) / (hyp(tx, tz) || 1), at = rx * uz - rz * ux;
            if (Math.abs(out) > 0.4) p.dir = (at >= 0) === (out > 0) ? 1 : -1;
          }
          S.emit('dodge', { id: p.id, x: p.x, z: p.z, actor: id });
        }
      }
    });
}

// ------------------------------------------------------------------ scripted goals (gameplay / narrative hooks)
/** Nearest walk node to a point. */
export function nearestNode(S: SimCore, x: number, z: number): number {
  const g = S.net.g;
  let best = 0, bd = Infinity;
  for (let i = 0; i < g.walkNodes.length; i++) { const n = g.walkNodes[i], d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
/** Shortest edge path on the walk graph (Dijkstra; ~1k nodes). Crosswalks cost a little extra. */
export function walkPath(S: SimCore, from: number, to: number): number[] {
  const net = S.net, N = net.g.walkNodes.length;
  const dist = new Float64Array(N).fill(Infinity), via = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  dist[from] = 0;
  for (;;) {
    let u = -1, bd = Infinity;
    for (let i = 0; i < N; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; }
    if (u < 0 || u === to) break;
    done[u] = 1;
    for (const [e, o] of net.walkAdj[u]) {
      const w = bd + net.walkLen[e] * (net.g.walkEdges[e].kind === WalkKind.Crosswalk ? 1.3 : 1);
      if (w < dist[o]) { dist[o] = w; via[o] = e; }
    }
  }
  const path: number[] = [];
  for (let n = to; n !== from && via[n] >= 0;) { const e = via[n]; path.unshift(e); const E = net.g.walkEdges[e]; n = E.a === n ? E.b : E.a; }
  return path;
}
function goalTarget(S: SimCore, p: Ped): { x: number; z: number; vx: number; vz: number } | null {
  const G = p.goal!;
  if (G.kind === 'escort' || G.kind === 'follow') {
    const id = G.target ?? 'player';
    if (typeof id === 'string') { const a = S.actors.find((x) => x.id === id || (id === 'player' && x.kind === 'player')); return a ? { x: a.x, z: a.z, vx: a.vx, vz: a.vz } : null; }
    const q = S.pedById.get(id); return q ? { x: q.x, z: q.z, vx: (q.x - q.px) * 30, vz: (q.z - q.pz) * 30 } : null;
  }
  return null;
}
/**
 * Replan from the middle of the current edge: on a sidewalk, pick the end that gets there sooner (or just
 * turn toward a target on this same block) instead of carrying on the way the ped happened to face.
 * Crosswalks keep their direction (nobody turns back mid-crossing).
 */
function replanHere(S: SimCore, p: Ped): boolean | void {
  const net = S.net, E = net.g.walkEdges[p.edge], G = p.goal;
  if (!G || E.kind !== WalkKind.Sidewalk || (G.kind !== 'follow' && G.kind !== 'escort' && G.kind !== 'goto')) { replan(S, p, p.dir > 0 ? E.b : E.a); return; }
  let tx = G.x ?? p.x, tz = G.z ?? p.z;
  if (G.kind === 'escort' && G.waypoints) { const w = G.waypoints[G.segment ?? 0]; tx = w.x; tz = w.z; }
  if (G.kind === 'follow') { const t = goalTarget(S, p); if (t) { tx = t.x; tz = t.z; } }
  if (G.kind === 'goto' && G.edge === undefined) goalSpotOf(S, G, tx, tz); // (a place on this very block: straight there; they went to the corner first and came back, 250 m on a crosstown block)
  if (G.kind === 'goto' && G.edge === p.edge && G.s !== undefined) { p.dir = G.s >= p.s ? 1 : -1; p.path = []; return; }
  const pr = projectOnPoly(E.pts, tx, tz);
  if (G.kind === 'follow') G.abreastE = -1;
  // same block: just walk to them (they're beside this sidewalk, not past its corner: there the projection clamps to
  // the end, and walking to the node and back every re-plan was a shuffle at the corner)
  if (G.kind !== 'goto' && pr.d < 8 && pr.s > 0.3 && pr.s < net.walkLen[p.edge] - 0.3) {
    if (G.kind === 'follow') { G.abreastE = p.edge; G.abreastS = pr.s; G.replanT = Math.min(G.replanT ?? 0.5, 0.5); if (Math.abs(pr.s - p.s) < 0.6) { p.path = []; return true; } } // (abreast already: keep facing as I was, no turn on the spot)
    p.dir = pr.s >= p.s ? 1 : -1; p.path = []; return true;
  }
  const len = net.walkLen[p.edge], tn = nearestNode(S, tx, tz);
  const pa = walkPath(S, E.a, tn), pb = walkPath(S, E.b, tn);
  const cost = (path: number[]) => path.reduce((a, e) => a + net.walkLen[e], 0);
  const la = p.s + cost(pa), lb = len - p.s + cost(pb);
  p.dir = G.kind === 'follow' && Math.abs(la - lb) < 4 ? p.dir : la < lb ? -1 : 1; // (following: no about-turn for a couple of metres' difference; at a corner the two ways round cost nearly the same and the choice flipped each re-plan)
  replan(S, p, p.dir > 0 ? E.b : E.a);
}
/** the spot on a sidewalk nearest where a `goto` leads */
function goalSpotOf(S: SimCore, G: PedGoal, tx: number, tz: number) {
  let be = -1, bd = 40, bs = 0;
  for (const e of S.net.sidewalksNear(tx, tz, 40, new Set())) { const pr = projectOnPoly(S.net.g.walkEdges[e].pts, tx, tz); if (pr.d < bd) { bd = pr.d; be = e; bs = pr.s; } }
  G.edge = be; G.s = bs;
}
function replan(S: SimCore, p: Ped, node: number) {
  const G = p.goal!;
  let tx = G.x ?? p.x, tz = G.z ?? p.z;
  if (G.kind === 'escort' && G.waypoints) { const w = G.waypoints[G.segment ?? 0]; tx = w.x; tz = w.z; }
  if (G.kind === 'follow') { const t = goalTarget(S, p); if (t) { tx = t.x; tz = t.z; } }
  if (G.kind === 'goto') {
    if (G.edge === undefined) goalSpotOf(S, G, tx, tz);
    const ge = G.edge!;
    if (ge >= 0) {
      const E = S.net.g.walkEdges[ge];
      if (node === E.a || node === E.b) { p.path = [ge]; return; }
      const pa = walkPath(S, node, E.a), pb = walkPath(S, node, E.b);
      const la = pa.reduce((a, e) => a + S.net.walkLen[e], 0) + G.s!, lb = pb.reduce((a, e) => a + S.net.walkLen[e], 0) + S.net.walkLen[ge] - G.s!;
      p.path = [...(la <= lb ? pa : pb), ge];
      return;
    }
  }
  if (G.kind === 'follow') { // onto the sidewalk they stand on, not just its nearest corner (15 m along the next block, "arrived" at the corner and held)
    let be = -1, bd = 3, bs = 0; // (standing on it: within 3 m; across the street or out in the road, the corner node nearest them instead)
    for (const e of S.net.sidewalksNear(tx, tz, 6, new Set())) { if (S.net.g.walkEdges[e].kind !== WalkKind.Sidewalk || e === p.edge) continue; const pr = projectOnPoly(S.net.g.walkEdges[e].pts, tx, tz); if (pr.d > 1.5 && (pr.s < 0.3 || pr.s > S.net.walkLen[e] - 0.3)) continue; if (pr.d < bd) { bd = pr.d; be = e; bs = pr.s; } } // (past a sidewalk's end, on a crosswalk or in the road: not on that sidewalk; the corner node then)
    if (be >= 0) {
      const E = S.net.g.walkEdges[be];
      if (node === E.a || node === E.b) { p.path = [be]; return; }
      const pa = walkPath(S, node, E.a), pb = walkPath(S, node, E.b);
      const la = pa.reduce((a, e) => a + S.net.walkLen[e], 0) + bs, lb = pb.reduce((a, e) => a + S.net.walkLen[e], 0) + S.net.walkLen[be] - bs;
      p.path = [...(la <= lb ? pa : pb), be];
      return;
    }
  }
  p.path = walkPath(S, node, nearestNode(S, tx, tz));
}
function goalLegDone(S: SimCore, p: Ped, node: number) {
  const G = p.goal!;
  if (G.kind === 'escort' && G.waypoints) {
    const seg = G.segment ?? 0;
    S.emit('escortProgress', { id: p.id, segment: seg, of: G.waypoints.length });
    if (seg + 1 < G.waypoints.length) { G.segment = seg + 1; replan(S, p, node); return; }
    S.emit('escortDone', { id: p.id }); return; // stays in 'hold' with the goal until cleared
  }
  if (G.kind === 'follow') { G.replanT = 0; return; }
  if (G.kind === 'goto') S.emit('goalReached', { id: p.id, x: p.x, z: p.z });
}
/** Escort pace matching: wait when the lead falls behind, lead when ahead, else match their speed. */
function goalSpeed(S: SimCore, p: Ped): number {
  const G = p.goal!;
  const base = G.speed ?? p.speed;
  if (G.kind !== 'escort' && G.kind !== 'follow') return base;
  const t = goalTarget(S, p);
  if (!t) return base;
  const d = hyp(t.x - p.x, t.z - p.z), wait = G.waitRadius ?? 8, max = G.maxSpeed ?? 2.2;
  if (G.kind === 'follow' && G.abreastE === p.edge && (G.abreastS! - p.s) * p.dir < 0.4) return 0; // (abreast of them on my block: stop, not on past and back: a target across the kerb can be further than 2.5 m and never reached)
  if (G.kind === 'follow') return d < 2.5 ? 0 : Math.min(max, d > 8 ? max : Math.max(hyp(t.vx, t.vz) + 0.3, (d - 2.5) * 0.45)); // ease in to ~2.5 m
  if (d > wait) return 0;
  const wp = G.waypoints?.[G.segment ?? 0];
  const leadAhead = wp ? hyp(t.x - wp.x, t.z - wp.z) < hyp(p.x - wp.x, p.z - wp.z) : false;
  if (leadAhead) return Math.min(max, base * 1.4);
  return Math.max(0.8, Math.min(max, hyp(t.vx, t.vz)));
}
/** On the sidewalk here (and not out in the road). */
export function kerbside(S: SimCore, x: number, z: number): boolean {
  kbNear.clear(); S.net.sidewalksNear(x, z, 6, kbNear);
  for (const e of kbNear) { const E = S.net.g.walkEdges[e]; if (E.kind === WalkKind.Sidewalk && projectOnPoly(E.pts, x, z).d <= E.half + 0.2) return true; }
  return false;
}
const kbNear = new Set<number>();
/** Between the curbs of a street here. */
export function roadway(S: SimCore, x: number, z: number): boolean {
  kbNear.clear(); S.net.sidewalksNear(x, z, 9, kbNear);
  for (const e of kbNear) { const E = S.net.g.walkEdges[e]; if (E.kind !== WalkKind.Sidewalk) continue; const R = S.net.g.roads[E.owner]; if (R && projectOnPolyQ(R.pts, x, z).d < R.width / 2 + 0.2) return true; }
  return false;
}
/** Straight from a to b over sidewalk and roadway only: no house's corner in between. Asked once per walk. */
function openWay(S: SimCore, ax: number, az: number, bx: number, bz: number): boolean {
  const d = hyp(bx - ax, bz - az), n = Math.max(1, Math.ceil(d)); if (d > 20) return false;
  for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (!kerbside(S, x, z) && !S.net.g.roads.some((R) => projectOnPoly(R.pts, x, z).d < R.width / 2 + 1)) return false; }
  return true;
}
export function setPedGoal(S: SimCore, p: Ped, goal: PedGoal | null) {
  if (p.state === 'dead') return;
  p.goal = goal; p.path = [];
  if (!goal) { if (p.state === 'hold') p.state = 'walk'; if (p.state === 'act' && !p.rk) { p.state = p.actPrev === 'free' ? 'free' : 'walk'; p.actName = ''; if (p.state === 'walk' && p.shakenT > S.t && S.t - p.startT < 20) S.react?.run(p, p.srcX, p.srcZ, 3.4, 8); } return; }
  if (goal.kind === 'act') {
    if (goal.name === 'die') { killPed(S, p, goal.duration ?? 120); return; }
    p.actPrev = p.state === 'free' ? 'free' : 'walk'; p.state = 'act'; p.actName = goal.name ?? 'idle'; p.timer = goal.duration ?? (goal.name === 'tackled' ? DOWN_S : Infinity); if (goal.name === 'tackled') startSlide(p); p.v = 0;
    if (goal.name === 'hands_up') { const pl = S.actors.find((a) => a.kind === 'player'); if (pl) p.yaw = p.pyaw = Math.atan2(-(pl.x - p.x), -(pl.z - p.z)); } // facing the gun
    if (goal.name === 'look' && goal.x !== undefined && goal.z !== undefined) { p.yaw = p.pyaw = Math.atan2(-(goal.x - p.x), -(goal.z - p.z)); S.emit('pedAct', { id: p.id, act: 'look', x: goal.x, z: goal.z }); } // head and body toward the point
    return;
  }
  if (goal.kind === 'flee') { threatenOne(S, p, goal.x ?? p.x, goal.z ?? p.z, goal.speed); p.goal = null; return; }
  if (goal.kind === 'goto' && goal.direct && goal.x !== undefined && goal.z !== undefined && openWay(S, p.x, p.z, goal.x, goal.z)) {
    // (M5: 9 m short of the man he came to meet, in the middle of 33rd Street, he was sent round by three crossings and stood at the lights a minute later)
    p.goal = null; p.crossNext = -1; p.turnNode = -1; p.actName = ''; p.jaywalking = true; if (goal.speed) p.speed = goal.speed; goFree(p, goal.x, goal.z, 'meet'); return;
  }
  if (goal.kind === 'flagDownCar') {
    const E = S.net.g.walkEdges[p.edge];
    if (E.kind !== WalkKind.Sidewalk) { p.goal = null; return; }
    sampleAt(E.pts, S.net.walkCum[p.edge], p.s, tmp);
    const lr = -E.side * E.half; p.toEdge = p.edge; p.toS = p.s; p.goal = null;
    goFree(p, tmp[0] - tmp[3] * lr, tmp[1] + tmp[2] * lr, 'hail'); return;
  }
  if (goal.kind === 'escort') goal.segment = 0;
  if (p.state !== 'walk' && p.state !== 'hold') {
    // leave spots / waiting states and get back on the path first
    if (p.spot >= 0 && S.spotOwner[p.spot] === p.id) S.spotOwner[p.spot] = -1;
    p.spot = -1; p.goalSpot = -1;
    if (p.state !== 'free') { const e = S.net.g.walkEdges[p.edge]; sampleAt(e.pts, S.net.walkCum[p.edge], p.s, tmp); p.toEdge = p.edge; p.toS = p.s; goFree(p, tmp[0], tmp[1], 'attach'); }
  }
  replanHere(S, p);
  if (p.state === 'hold') p.state = 'walk';
}
function threatenOne(S: SimCore, p: Ped, x: number, z: number, speed?: number) {
  p.fleeX = x; p.fleeZ = z; p.fleeSpeed = speed ?? S.rng.range(3.4, 4.6); p.timer = S.rng.range(6, 12);
  if (p.state === 'walk' || p.state === 'waitCross' || p.state === 'pause' || p.state === 'hold') {
    p.state = 'flee';
    const E = S.net.g.walkEdges[p.edge], A = S.net.g.walkNodes[E.a], B = S.net.g.walkNodes[E.b];
    p.dir = hyp(B.x - x, B.z - z) > hyp(A.x - x, A.z - z) ? 1 : -1;
  }
}

/** Gunfire: panic that scales with distance. Close: cower or flee hard; mid: flee; far: hurry away. */
export function gunfire(S: SimCore, x: number, z: number, loudness: number) { S.react?.shot(x, z, loudness); }

/** Stop simulating a ped and leave the body for `bodySeconds` (gameplay). */
export function killPed(S: SimCore, p: Ped, bodySeconds: number) {
  if (p.hail) { const k = S.hails.indexOf(p.hail); if (k >= 0) S.hails.splice(k, 1); p.hail = null; }
  if (p.spot >= 0 && S.spotOwner[p.spot] === p.id) S.spotOwner[p.spot] = -1;
  p.goal = null; p.path = []; p.state = 'dead'; p.v = 0; p.timer = bodySeconds; p.jaywalking = false;
}

/** A ped standing off its path (scenario, incident) walks back onto its sidewalk and carries on. */
/** Mission agents (agents.ts): walk or run this path of edges, setting off along p.edge toward `dir`; `s` = stop there on
 *  the last edge (default: its far end). No graph search here (setPedGoal's own replan is O(nodes^2)). */
export function agentWalk(S: SimCore, p: Ped, path: number[], dir: number, speed: number, s?: number) {
  const net = S.net, last = path.length ? path[path.length - 1] : p.edge;
  let end = s;
  if (end === undefined) { // the far end of the last edge, coming from the one before
    if (!path.length) end = dir > 0 ? net.walkLen[last] : 0;
    else { const L = net.g.walkEdges[last], q = net.g.walkEdges[path.length > 1 ? path[path.length - 2] : p.edge], from = path.length > 1 ? (L.a === q.a || L.a === q.b ? L.a : L.b) : (dir > 0 ? q.b : q.a); end = from === L.a ? net.walkLen[last] : 0; }
  }
  p.goal = { kind: 'goto', urgent: true, dash: speed > 2, speed, edge: last, s: end, x: p.x, z: p.z };
  p.path = path; p.crossNext = -1; p.turnNode = -1; p.actName = '';
  if (p.state === 'free') return; // (on its way back to the sidewalk: goes on from there)
  if (net.g.walkEdges[p.edge].kind !== WalkKind.Crosswalk) p.dir = dir;
  p.state = 'walk';
}
/** Mission agents: straight at a point, over kerbs and out into the road (a pursuer in reach). */
export function agentRunAt(p: Ped, x: number, z: number, speed: number, road: boolean) {
  p.goal = null; p.path = []; p.roadLeg = road; p.speed = speed;
  if (speed <= 0) { p.state = 'hold'; p.v = 0; p.goal = { kind: 'goto', x: p.x, z: p.z, edge: p.edge, s: p.s, speed: 0 }; return; }
  p.goal = { kind: 'goto', x, z, urgent: true, speed, edge: p.edge, s: p.s };
  p.state = 'free'; p.then = 'agent'; p.tx = x; p.tz = z;
}
export function rejoinSidewalk(S: SimCore, p: Ped) {
  if (!p.alive || p.state === 'dead') return;
  p.goal = null; p.path = []; p.actName = '';
  // spread out: a group leaving together doesn't converge on one point
  const e = S.net.g.walkEdges[p.edge], L = S.net.walkLen[p.edge];
  p.s = Math.max(0.1, Math.min(L - 0.1, p.s + S.rng.range(-2, 2)));
  sampleAt(e.pts, S.net.walkCum[p.edge], p.s, tmp);
  p.toEdge = p.edge; p.toS = p.s; goFree(p, tmp[0], tmp[1], 'attach'); // (attach puts them on the centre line)
}

/**
 * Walk the directions someone was given (narrative "Which Way's Up?"): steps like [{turn:'straight', blocks:2},
 * {turn:'left', blocks:1}] from where they stand, facing the way they're walking. Each step turns at the corner
 * (left/right = round the corner onto the cross street, straight = carry on, crossing streets as needed) and
 * walks that many block faces. The ped follows exactly that route (right or wrong) and holds at the end;
 * returns the route's end point, or null if the first step leads nowhere. Event `directionsDone {id, x, z, steps,
 * walked}` on arrival (via goalReached). A dead end cuts the route short (walked < steps).
 */
export function walkDirections(S: SimCore, p: Ped, steps: { turn: 'left' | 'right' | 'straight'; blocks: number }[]): { x: number; z: number; walked: number } | null {
  const net = S.net, g = net.g;
  if (p.state !== 'walk' && p.state !== 'hold') return null; // (asked while walking or standing on the sidewalk)
  const E = g.walkEdges[p.edge];
  sampleAt(E.pts, net.walkCum[p.edge], p.s, tmp);
  let hx = tmp[2] * p.dir, hz = tmp[3] * p.dir;
  let node = p.dir > 0 ? E.b : E.a, prev = p.edge;
  const path: number[] = [];
  let walked = 0;
  const dirOf = (e: number, from: number): [number, number] => {
    const W = g.walkEdges[e], fwd = W.a === from, pts = W.pts, n = pts.length;
    const ax = fwd ? pts[0] : pts[n - 2], az = fwd ? pts[1] : pts[n - 1], bx = fwd ? pts[n - 2] : pts[0], bz = fwd ? pts[n - 1] : pts[1];
    const d = hyp(bx - ax, bz - az) || 1; return [(bx - ax) / d, (bz - az) / d];
  };
  for (const st of steps) {
    if (st.turn === 'left') [hx, hz] = [hz, -hx]; // (x, z) plan: left of heading (hx, hz) = (hz, -hx)
    else if (st.turn === 'right') [hx, hz] = [-hz, hx];
    let faces = 0, guard = 0, ok = true;
    while (faces < Math.max(1, st.blocks) && guard++ < 40) {
      let best = -1, bd = 0.55, bnode = -1;
      for (const [e, other] of net.walkAdj[node]) {
        if (e === prev) continue;
        const [dx, dz] = dirOf(e, node), dot = dx * hx + dz * hz;
        const score = dot + (g.walkEdges[e].kind === WalkKind.Sidewalk ? 0.05 : 0);
        if (score > bd) { bd = score; best = e; bnode = other; }
      }
      if (best < 0) { ok = false; break; }
      path.push(best); prev = best; node = bnode;
      const W = g.walkEdges[best];
      if (W.kind === WalkKind.Sidewalk) { const [dx, dz] = dirOf(best, W.a === node ? W.b : W.a); hx = dx; hz = dz; if (net.walkLen[best] > 30) faces++; }
    }
    if (!ok) break;
    walked++;
  }
  if (!path.length) return null;
  const last = path[path.length - 1], L = g.walkEdges[last], endS = L.b === node ? net.walkLen[last] - 0.5 : 0.5;
  sampleAt(L.pts, net.walkCum[last], endS, tmp);
  const dir0 = p.dir;
  setPedGoal(S, p, { kind: 'goto', x: tmp[0], z: tmp[1], edge: last, s: endS } as PedGoal);
  p.dir = dir0; p.path = path.slice(); p.state = 'walk'; // this route, not the shortest one; on the way they were facing
  (p as any).directions = { steps: steps.length, walked };
  return { x: tmp[0], z: tmp[1], walked };
}
