/**
 * Service and emergency traffic, and player cab rides.
 *
 *  - Mail trucks stop mid-block at the kerb with hazards (15-30 s), block after block.
 *  - The summer soft-serve truck crawls the side streets chiming; where people are about it pulls in
 *    for half a minute or so and a few passers-by walk over.
 *  - Ambulances and fire engines are dispatched (Gameplay/Narrative: `dispatch()`; plus occasional ambient
 *    ambulance runs) with sirens on, run reds carefully like police, work the scene with hazards, then
 *    leave with the siren off and despawn out of range like any car.
 *  - Player cab rides: `callCab` sends the nearest free cab to the kerb by the player; it waits
 *    (`cabReady`); `boardCab` drives the fare to a destination by the legal shortest route, calling out
 *    each turn ahead (`cabTurnAhead`, for "Call Your Turns"); `cabRideArrived` at the kerb; `leaveCab`.
 */
import { projectOnPoly, sampleAt, hyp } from './geom';
import { LinkFlag, LinkKind, Turn, WalkKind } from './laneFormat';
import { Sig } from './network';
import { simEdge as edgeDistance } from './simBounds';
import type { CabWay, SimCore, Vehicle, Hail, CopState } from './state';
import { clearKerb, makeVehicle, pickClass } from './traffic';
import { hiddenSpawn } from './state';
import { nearestLane, responderStart, routeConnectorTo, setCopGoalCar } from './police';
import { setPedGoal } from './peds';
import type { VehicleClass } from '../shared/traffic';

// ------------------------------------------------------------------ service stops (mail, soft-serve)
export function serviceBehaviour(S: SimCore, v: Vehicle, dt: number) {
  const net = S.net, L = net.g.links[v.link];
  if (L.kind !== LinkKind.Lane || v.state !== 'drive') return;
  v.svcT -= dt;
  const len = net.len[v.link];
  if (v.vclass === 'ice_cream' && Math.floor(S.t / 15) !== Math.floor((S.t - dt) / 15)) S.emit('iceCreamChime', { id: v.id, x: v.x, z: v.z });
  if (v.svcT > 0 || v.stopLink >= 0 || len < 50 || len - v.s < 30) return;
  const lane0 = net.groups.get(L.group)![0];
  if (!(net.g.links[lane0].flags & LinkFlag.RightKerbRoom)) return;
  if (v.vclass === 'mail_truck') {
    v.stopLink = lane0; v.stopAt = Math.min(net.len[lane0] - 15, v.s * (net.len[lane0] / len) + 20); v.stopKind = 'mail'; v.kerb = 1;
  } else if (v.vclass === 'ice_cream' && !net.isAvenue(L.owner)) {
    let people = 0;
    S.pGrid.query(v.x, v.z, 30, (i) => { if (S.peds[i].alive && S.peds[i].state !== 'dead') people++; });
    if (people >= 3) { v.stopLink = lane0; v.stopAt = Math.min(net.len[lane0] - 15, v.s * (net.len[lane0] / len) + 15); v.stopKind = 'icecream'; v.kerb = 1; }
    else v.svcT = 8;
  }
}

/** A service vehicle just pulled in at the kerb. */
export function serviceStopStarted(S: SimCore, v: Vehicle) {
  if (v.stopKind === 'mail') { v.dwell = S.rng.range(15, 30); S.emit('mailStop', { id: v.id, x: v.x, z: v.z }); }
  if (v.stopKind === 'icecream') {
    v.dwell = S.rng.range(35, 70);
    S.emit('iceCreamStop', { id: v.id, x: v.x, z: v.z });
    let n = 0;
    S.pGrid.query(v.x, v.z, 25, (i) => {
      const p = S.peds[i];
      if (n >= 3 || !p.alive || p.goal || p.cop2 || p.state !== 'walk' || (p.arch.behaviour !== 'walker' && p.arch.behaviour !== 'loiterer')) return;
      if (!S.rng.chance(0.45)) return;
      setPedGoal(S, p, { kind: 'goto', x: v.x, z: v.z, until: S.t + v.dwell }); n++;
    });
  }
  v.svcT = S.rng.range(20, 60);
}

// ------------------------------------------------------------------ emergency dispatch
const ROLE_CLASS: Record<string, VehicleClass[]> = { ambulance: ['ambulance'], fire: ['fire_engine', 'ladder_truck'] };

/** Send responders to a scene from 150-250 m away. Returns vehicle ids. */
export function dispatchResponders(S: SimCore, role: 'ambulance' | 'fire', x: number, z: number): number[] {
  const ids: number[] = [];
  const archId = role === 'fire' ? 'npc.fire_driver' : 'npc.emt_driver';
  const arch = S.reg.list.find((a) => a.def.id === archId);
  if (!arch) return ids;
  for (const vclass of ROLE_CLASS[role]) {
    {
      const st = responderStart(S, x, z, vclass === 'ladder_truck' ? 28 : 20);
      if (!st) continue;
      const near = { lane: st.lane }, s = st.s;
      const v = makeVehicle(S, 'emergency', vclass, arch, near.lane, s);
      const c: CopState = { id: v.id, kind: 'car', role, precinct: '', mode: 'idle', x, z, cx: x, cz: z, radius: 0, yaw: 0, target: null, urgent: true, siren: true,
        maxSpeed: 18, route: [], arrived: false, stuckT: 0, blockIds: 0 };
      v.cop = c;
      setCopGoalCar(S, c, v, { kind: 'goto', x: x + S.rng.range(-6, 6), z: z + S.rng.range(-6, 6), urgent: true });
      ids.push(v.id);
      S.emit('dispatched', { id: v.id, role, vclass, x, z });
    }
  }
  return ids;
}

/** Responder finished at the scene: siren off, back into traffic (despawns out of range). */
export function responderLeave(S: SimCore, v: Vehicle) {
  const c = v.cop!;
  c.mode = 'idle'; c.siren = false; c.urgent = false;
  v.state = 'drive'; v.dwell = 0; v.latTarget = 0;
  S.emit('responderLeft', { id: v.id, role: c.role });
}

// ------------------------------------------------------------------ player cab rides
const c4 = [0, 0, 0, 0];
/** curbs the caller can walk to in half a minute with room to pull in: their own first (`pen`: seconds another place counts against it) */
function cabCurbs(S: SimCore, x: number, z: number, road: number, side: number): CabWay[] {
  const net = S.net, out: CabWay[] = [], seen = new Set<number>();
  for (const l0 of net.lanesNear(x, z, 60, new Set<number>())) {
    const L0 = net.g.links[l0]; if (L0.kind !== LinkKind.Lane || seen.has(L0.group) || S.closedRoads.has(L0.owner)) continue; seen.add(L0.group); // (no cab comes into a street that's closed for a march)
    const G = net.groups.get(L0.group)!, one = net.g.roads[L0.owner].oneway !== 0;
    for (const k of one ? [1, -1] as const : [1] as const) {
      const l = k > 0 ? G[0] : G[G.length - 1], N = net.g.links[l], len = net.len[l]; if (len < 34 || !(N.flags & (k > 0 ? LinkFlag.RightKerbRoom : LinkFlag.LeftKerbRoom))) continue;
      const p = projectOnPoly(N.pts, x, z), stop = Math.max(Math.min(26, len / 2), Math.min(len - 12, p.s)); sampleAt(N.pts, net.cum[l], stop, c4); // (a caller on the corner: he pulls in clear of it)
      const d = hyp(c4[0] - x, c4[1] - z); if (d > 38) continue;
      out.push({ lanes: [], conns: [], lane: l, stop, kerb: k, pen: d * 0.6 + (N.owner === road && (one ? (p.side > 0) === (k > 0) : N.dir === side) ? 0 : 14) });
    }
  }
  return out;
}
const intos = new WeakMap<object, Map<number, number[]>>();
/** the turns that end in each lane */
function into(S: SimCore): Map<number, number[]> {
  let m = intos.get(S.net); if (m) return m; m = new Map(); intos.set(S.net, m);
  S.net.g.links.forEach((c, i) => { if (c.kind !== LinkKind.Lane && c.next.length && !S.net.deadTurns.has(i)) { const q = m!.get(c.next[0]); if (q) q.push(i); else m!.set(c.next[0], [i]); } });
  return m;
}
/** every way there of up to three turns, lane by lane */
function cabWays(S: SimCore, curbs: CabWay[]): CabWay[] {
  const net = S.net, out: CabWay[] = [];
  const back = (w: CabWay, to: number, need: number, depth: number) => { // blocks he could come from, to be in lane `to` with `need` metres of it left
    const A = net.g.links[to];
    for (const e of net.groups.get(A.group)!) {
      const over = Math.abs(net.g.links[e].laneIndex - A.laneIndex); if (over > 2 || need < 22 + 26 * over) continue;
      for (const c of into(S).get(e) ?? []) {
        const from = S.srcLane[c]; if (from < 0 || net.g.links[from].kind !== LinkKind.Lane || S.closedRoads.has(net.g.links[from].owner)) continue;
        const n: CabWay = { ...w, lanes: [from, ...w.lanes], conns: [c, ...w.conns] }; out.push(n);
        if (depth < 3) back(n, from, net.len[from], depth + 1);
      }
    }
  };
  for (const w of curbs) { out.push(w); back(w, w.lane, w.stop, 1); }
  return out;
}
/** Seconds from (lane, s) by way w: driving, cars standing ahead, and the lights as they'll be. */
function cabTime(S: SimCore, w: CabWay, s: number): number {
  const net = S.net; let t = 4;
  for (let k = 0; k <= w.lanes.length; k++) {
    const last = k === w.lanes.length, l = last ? w.lane : w.lanes[k], a = k ? 0 : s, b = last ? w.stop : net.len[l]; let q = 0;
    for (const o of S.occ[l]) if (o.s > a && o.s < b && o.v < 2) q++;
    t += Math.max(0, b - a) / 6 + (last ? 0 : q > 9 ? 45 : 0); if (last && !q) break; // (more than one green lets through: the next one)
    let r = 0; while (r < 100 && net.laneSignal(l, S.t + t + r) === Sig.Red) r += 3;
    if (last) { t += r + q * 2.5 + (q > 9 ? 45 : 0); break; } // (they stand there for the light at the end of the block)
    t += r + q * 2.5 + (net.g.links[w.conns[k]].turn === Turn.Straight ? 2 : 9);
  }
  return t;
}
/** where a cab can come round the corner from: out of sight, a clear piece of lane, about three quarters of a minute away */
function cabStart(S: SimCore, x: number, z: number, ways: CabWay[], max: number, /** how far off he'd best be, seconds */ aim = 40): { lane: number; s: number; t: number; way: CabWay } | null {
  const net = S.net; let best: { lane: number; s: number; t: number; way: CabWay } | null = null, bw = Infinity;
  for (const w of ways) {
    const l = w.lanes.length ? w.lanes[0] : w.lane, L = net.g.links[l], end = w.lanes.length ? net.len[l] - 10 : w.stop - 24;
    for (let s = 8; s < end; s += 4) {
      sampleAt(L.pts, net.cum[l], s, c4); const X = c4[0], Z = c4[1], d = hyp(X - x, Z - z);
      if (d > 230 || edgeDistance(X, Z) < 8 || (S.view ? !hiddenSpawn(S, X, Z, 30) : d < 60)) continue;
      const t = cabTime(S, w, s), v = Math.abs(t - aim) + w.pen + w.lanes.length * 8; if (t < 18 || t > max || v >= bw) continue; // (not there the moment he hangs up)
      if (S.occ[l].some((o) => Math.abs(o.s - s) < o.len / 2 + 9) || S.vehicles.some((o) => hyp(o.x - X, o.z - Z) < o.len / 2 + 6)) continue;
      best = { lane: l, s, t, way: w }; bw = v;
    }
  }
  return best;
}
function cabAt(S: SimCore, at: { lane: number; s: number }): Vehicle | null {
  const arch = S.reg.list.find((a) => a.behaviour === 'driver' && a.vehicle === 'cab'); if (!arch) return null;
  return makeVehicle(S, 'cab', pickClass(S, 'cab', arch), arch, at.lane, at.s);
}
function sendCab(S: SimCore, cab: Vehicle, h: Hail) {
  h.claimedBy = cab.id; cab.fare = false; cab.offDuty = false; cab.hail = h; cab.hailFrom = -1; cab.dest = { x: h.x, z: h.z };
  if (S.net.g.links[cab.link].kind === LinkKind.Lane) { const cn = destConnector(S, cab); if (cn >= 0) { cab.want = cn; if (S.srcLane[cn] === cab.link) cab.next = cn; } }
}
const watch = new WeakMap<SimCore, number>();
/** Called cabs, once a second: gives up on a caller who doesn't come; one held up in traffic where nobody sees it comes by a quicker way. */
export function cabWatch(S: SimCore) {
  if ((watch.get(S) ?? -1) > S.t) return; watch.set(S, S.t + 1);
  for (const v of S.vehicles) {
    const r = v.ride, h = v.hail; if (!r || !v.alive) continue;
    if (r.phase === 'waiting' && S.t - r.t > 90) { S.emit('cabGaveUp', { cabId: v.id, x: v.x, z: v.z }); leaveCab(S, v.id); continue; }
    const been = Math.floor(S.t - r.t); if (r.phase !== 'pickup' || !h || v.state !== 'drive' || S.net.g.links[v.link].kind !== LinkKind.Lane || been < 20 || been % 8 !== 0) continue;
    if (S.view ? !hiddenSpawn(S, v.x, v.z, 30) : hyp(v.x - h.x, v.z - h.z) < 60) continue;
    const ways = cabWays(S, cabCurbs(S, h.x, h.z, h.road, h.side)); let now = Infinity;
    for (const w of ways) if ((w.lanes.length ? w.lanes[0] : w.lane) === v.link && (w.lanes.length || v.s < w.stop)) now = Math.min(now, cabTime(S, w, v.s));
    if (now < 30 || (v.stopLink >= 0 && hyp(v.x - h.x, v.z - h.z) < 50 && been < 90)) continue;
    const at = cabStart(S, h.x, h.z, ways, been > 50 ? 60 : 80, 20); if (!at || at.t > now - 15) continue;
    const w = cabAt(S, at); if (!w) continue;
    const id = v.id; v.id = w.id; w.id = id; // (it's the same cab to whoever called it; the one held up there drives on as any other)
    w.variant = v.variant; w.ride = { ...r, way: at.way }; v.ride = null; v.hail = null; v.dest = null; v.want = -1; v.stopLink = -1; v.stopAt = -1; sendCab(S, w, h);
  }
}

/** A free cab heads for the curb by (x,z): one already near, or one from round the corner. Returns the cab id, or -1: none can be there in about two minutes. */
export function callCab(S: SimCore, x: number, z: number, /** a hotel's own (hotel.ts): no news to anybody else */ house = false): number {
  const net = S.net;
  let edge = -1, bd = 30;
  for (const e of net.sidewalksNear(x, z, 30, new Set())) { const d = projectOnPoly(net.g.walkEdges[e].pts, x, z).d; if (d < bd) { bd = d; edge = e; } }
  if (edge < 0) return -1;
  const E = net.g.walkEdges[edge];
  if (E.kind !== WalkKind.Sidewalk) return -1;
  const ways = cabWays(S, cabCurbs(S, x, z, E.owner, E.side)); let cab: Vehicle | null = null, way: CabWay | null = null, ct = 60;
  for (const v of S.vehicles) {
    if (!v.alive || v.kind !== 'cab' || v.fare || v.offDuty || v.hail || v.ride || v.state !== 'drive' || net.g.links[v.link].kind !== LinkKind.Lane || hyp(v.x - x, v.z - z) > 250) continue;
    for (const w of ways) {
      if ((w.lanes.length ? w.lanes[0] : w.lane) !== v.link || (w.lanes.length ? net.len[v.link] - v.s < 12 : v.s > w.stop - 24)) continue;
      const t = cabTime(S, w, v.s) + w.pen; if (t < ct) { ct = t; cab = v; way = w; }
    }
  }
  // (none within two minutes just now: the slower one sets out, and cabWatch swaps it once there's a quicker way)
  if (!cab) { const at = cabStart(S, x, z, ways, 110) ?? cabStart(S, x, z, ways, 170); if (at) { cab = cabAt(S, at); way = at.way; } }
  if (!cab || !way) return -1;
  cab.ride = { phase: 'pickup', t: S.t, way, house };
  sendCab(S, cab, { ped: -1, road: E.owner, side: E.side, x, z, claimedBy: cab.id, t: S.t, back: false });
  if (!house) S.emit('cabCalled', { cabId: cab.id, x, z });
  return cab.id;
}

export function boardCab(S: SimCore, cabId: number, dest: { x: number; z: number }): boolean {
  const v = S.vehicles.find((w) => w.id === cabId && w.alive);
  if (!v?.ride || v.ride.phase !== 'waiting') return false;
  v.ride = { phase: 'riding', t: S.t }; v.fare = true; v.hail = null; v.dest = { ...dest };
  v.stopLink = -1; v.stopAt = -1; v.dwell = 0; // pulls out on the next step
  S.emit('cabDeparted', { cabId, x: v.x, z: v.z, dest });
  return true;
}

export function leaveCab(S: SimCore, cabId: number): boolean {
  const v = S.vehicles.find((w) => w.id === cabId && w.alive);
  if (!v?.ride) return false;
  v.ride = null; v.fare = false; v.dest = null; v.hail = null; v.stopLink = -1; v.stopAt = -1;
  if (v.state === 'curb') v.dwell = 4; // let the passenger get out before the cab pulls away
  return true;
}

/** Per-step ride logic (called from the cab's period behaviour). */
export function rideBehaviour(S: SimCore, v: Vehicle) {
  const r = v.ride!, net = S.net, L = net.g.links[v.link];
  // on the block he's coming to, or close to the caller on another: he pulls over as soon as he can get to a curb with room
  // (cabReady reports where; the player walks a few steps, as people did)
  if (r.phase === 'pickup' && v.hail && v.state === 'drive' && v.lcT >= 1 && L.kind === LinkKind.Lane
    && (v.stopLink < 0 || (v.stopLink === v.link && v.v < 1 && S.t - r.t > 45 && v.stopAt - v.s > 18))) { // (held up on the last yards: in at the first gap the caller can walk to)
    const h = v.hail, soon = v.stopLink >= 0, W = r.way, own = !!W && net.g.links[W.lane].group === L.group;
    if (own || hyp(v.x - h.x, v.z - h.z) < 60) {
      const grp = net.groups.get(L.group)!, want = projectOnPoly(L.pts, h.x, h.z).s; let pick = -1, bw = Infinity, at = 0, kerb: 1 | -1 = 1;
      for (const k of [1, -1] as const) {
        const l = k > 0 ? grp[0] : grp[grp.length - 1], N = net.g.links[l]; if (k < 0 && net.g.roads[L.owner].oneway === 0) continue;
        if (!(N.flags & (k > 0 ? LinkFlag.RightKerbRoom : LinkFlag.LeftKerbRoom))) continue;
        const f = net.len[l] / net.len[v.link], p = soon ? v.s * f + 14 + 16 * Math.abs(N.laneIndex - L.laneIndex) : Math.max(own && W!.lane === l ? W!.stop : want * f, 14, v.s * f + 14 + 16 * Math.abs(N.laneIndex - L.laneIndex)); if (p > net.len[l] - 8) continue;
        const q = clearKerb(S, v, l, p, k, v.s * f + 12); sampleAt(N.pts, net.cum[l], q, c4); const d = hyp(c4[0] - h.x, c4[1] - h.z); if (d > 43) continue;
        const w = (soon ? q : d) + (own && W!.lane === l ? 0 : 12) + (S.parked?.occupied(l, q - v.len / 2, q + v.len / 2, k) ? 8 : 0); if (w < bw) { bw = w; pick = l; at = q; kerb = k; }
      }
      if (pick >= 0) { v.stopLink = pick; v.stopAt = at; v.stopKind = 'pickup'; v.kerb = kerb; }
    }
  }
  if (r.phase !== 'riding' || L.kind !== LinkKind.Lane || v.state !== 'drive' || v.stopLink >= 0) return;
  // arrived on the destination block: pull in at the kerb on the destination's side
  const goal = nearestLane(S, v.dest!.x, v.dest!.z);
  if (goal.lane < 0 || net.g.links[goal.lane].group !== L.group) return;
  const grp = net.groups.get(L.group)!;
  const side = projectOnPoly(L.pts, v.dest!.x, v.dest!.z).side; // +1 right of travel
  const left = side < 0 && net.g.roads[L.owner].oneway !== 0;
  const lane = left ? grp[grp.length - 1] : grp[0];
  const sHere = goal.s * (net.len[lane] / net.len[goal.lane]);
  const sNow = v.s * (net.len[lane] / net.len[v.link]);
  if (sHere - sNow < 8) return; // overshot: go round the block (routing keeps aiming at the destination)
  v.stopLink = lane; v.stopAt = Math.min(net.len[lane] - 6, sHere); v.stopKind = 'rideEnd'; v.kerb = left ? -1 : 1;
}

/** Ride cab reached a kerb stop (pickup or destination). */
export function rideStopStarted(S: SimCore, v: Vehicle) {
  const r = v.ride!;
  v.dwell = Infinity;
  if (v.stopKind === 'pickup') { r.phase = 'waiting'; r.t = S.t; if (!r.house) S.emit('cabReady', { cabId: v.id, x: v.x, z: v.z, kerb: v.kerb }); }
  else if (v.stopKind === 'rideEnd') { r.phase = 'arrived'; r.t = S.t; S.emit('cabRideArrived', { cabId: v.id, x: v.x, z: v.z }); }
}

/** Ride cab chose the connector at the end of its lane: call the turn ("left on Thirty-Fourth"). */
export function rideTurnCallout(S: SimCore, v: Vehicle) {
  if (v.ride?.phase !== 'riding' || v.next < 0) return;
  const C = S.net.g.links[v.next];
  if (C.turn === Turn.Straight) return;
  const street = S.net.roadName(S.net.g.links[C.next[0]].owner);
  S.emit('cabTurnAhead', { cabId: v.id, dir: C.turn === Turn.Left ? 'left' : 'right', street, distance: S.net.len[v.link] - v.s });
}

/** Destination routing for ride cabs (and any vehicle with `dest`). */
export function destConnector(S: SimCore, v: Vehicle): number {
  // going to pick someone up: by the way he was sent
  if (v.ride?.phase === 'pickup' && v.ride.way) {
    const w = v.ride.way, g = S.net.g.links[v.link].group; if (S.net.g.links[v.link].kind !== LinkKind.Lane) return -1;
    let c = -1; for (let k = w.lanes.length - 1; k >= 0; k--) if (S.net.g.links[w.lanes[k]].group === g) { c = w.conns[k]; if (w.lanes[k] === v.link) return c; }
    return c >= 0 ? c : routeConnectorTo(S, v, v.hail?.x ?? v.dest!.x, v.hail?.z ?? v.dest!.z, S.net.g.links[w.lane].group).conn;
  }
  return routeConnectorTo(S, v, v.dest!.x, v.dest!.z).conn;
}
