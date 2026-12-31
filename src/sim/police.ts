/**
 * Police agents: locomotion only. Gameplay owns the decisions (reports, recognition, bribes, arrests,
 * stamina); it calls spawnPolice / setPoliceGoal and reads PoliceView back for its sight cones.
 *
 *  Cars drive the lane graph with a planned route (Dijkstra over lane groups). With the siren on they
 *  run reds carefully (slow to a crawl, go only when no crossing traffic or pedestrians are in the
 *  way) and civilians pull over for them. They never drive against a one-way: the lane graph has no
 *  wrong-way lanes, so pursuits stay period-legal and readable.
 *  Modes: patrol (cruise inside a radius), goto (urgent or not), search (slow cruise to random points
 *  in a radius), pursue (keep routing to a moving target), boxIn (close on the target and stop next to
 *  it), roadblock (stop across the street and close every lane of that direction).
 *  Foot cops walk the sidewalk graph (urgent = cross against the light when traffic allows) and use the
 *  same modes; Gameplay passes maxSpeed for stamina.
 */
import { gapWay } from './fares';
import { projectOnPoly, sampleAt, hyp } from './geom';
import { simEdge as edgeDistance } from './simBounds';
import { LinkKind, WalkKind } from './laneFormat';
import { considerContraflow, considerRam } from './contraflow';
import type { SimCore, CopState, Vehicle, Ped, Actor } from './state';
import { despawnVehicle, makeVehicle } from './traffic';
import { noCarWithinStopping, despawnPed, goFree, pedOutOfView, setPedGoal, spawnPedNear } from './peds';

export type PoliceGoal =
  | { kind: 'patrol'; around: [number, number]; radius: number; maxSpeed?: number }
  | { kind: 'goto'; x: number; z: number; urgent?: boolean; maxSpeed?: number; /** on arrival, park across the lanes (a cutoff car's roadblock) */ block?: boolean }
  | { kind: 'search'; x: number; z: number; radius: number; maxSpeed?: number }
  | { kind: 'pursue'; target: string; maxSpeed?: number }
  | { kind: 'boxIn'; target: string; maxSpeed?: number }
  /** PIT: tail the target and, when it's fast and the way is clear, drive into its rear quarter (contraflow.ts) */
  | { kind: 'ram'; target: string; maxSpeed?: number }
  | { kind: 'roadblock'; x: number; z: number; yaw?: number; maxSpeed?: number }
  /** on foot: stand and face this point (a man he is looking at, or talking to) */
  | { kind: 'stand'; x: number; z: number; maxSpeed?: number };
export interface PoliceView { id: number; kind: 'foot' | 'car'; x: number; z: number; yaw: number; speed: number; mode: string; siren: boolean; agentId: number; /** at the place it was sent to */ arrived: boolean; /** called off, going back */ done: boolean }

const tmp = [0, 0, 0, 0];

// ------------------------------------------------------------------ lane-group routing
interface GroupGraph { /** lane groups that only lead off the map */ out: Set<number>; succ: Map<number, { to: number; len: number }[]>; mid: Map<number, [number, number]>; lanes: number[][] }
const graphs = new WeakMap<object, GroupGraph>();
function groupGraph(S: SimCore): GroupGraph {
  let G = graphs.get(S.net);
  if (G) return G;
  const net = S.net;
  G = { out: new Set(), succ: new Map(), mid: new Map(), lanes: [] };
  for (const [g, lanes] of net.groups) {
    const l0 = lanes[0];
    const set = new Map<number, number>();
    for (const l of lanes) for (const c of net.g.links[l].next) { const t = net.g.links[net.g.links[c].next[0]].group; set.set(t, net.len[l0] + net.len[c]); }
    G.lanes.push(lanes);
    G.succ.set(g, [...set].map(([to, len]) => ({ to, len })));
    sampleAt(net.g.links[l0].pts, net.cum[l0], net.len[l0] / 2, tmp);
    G.mid.set(g, [tmp[0], tmp[1]]);
  }
  for (let more = true; more;) { more = false; for (const [g, q] of G.succ) if (!G.out.has(g) && q.every((t) => G!.out.has(t.to))) { G.out.add(g); more = true; } }
  graphs.set(S.net, G);
  return G;
}
/** Lane nearest to a point, with arc position. */
export function nearestLane(S: SimCore, x: number, z: number): { lane: number; s: number; d: number } {
  const net = S.net;
  let best = -1, bs = 0, bd = Infinity;
  const cand = net.lanesNear(x, z, 60, new Set());
  const pool = cand.size ? cand : new Set(net.laneIds);
  for (const l of pool) {
    const p = net.g.links[l].pts, cum = net.cum[l];
    for (let k = 2; k < p.length; k += 2) {
      const ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = hyp(ax + dx * t - x, az + dz * t - z);
      if (d < bd) { bd = d; best = l; bs = cum[(k >> 1) - 1] + t * Math.sqrt(l2); }
    }
  }
  return { lane: best, s: bs, d: bd };
}
/** Expected siren travel time (s) from a lane group to the lane group nearest (gx,gz). */
export function sirenTimeTo(S: SimCore, fromGroup: number, gx: number, gz: number): number {
  const to = goalGroupFrom(S, gx, gz, fromGroup).group;
  if (to < 0) return Infinity;
  const path = routeGroups(S, fromGroup, to, true);
  if (!path.length) return Infinity;
  let t = 0;
  for (let i = 1; i < path.length; i++) t += sirenCost(S, path[i], S.net.len[S.net.groups.get(path[i])![0]]);
  return t;
}
/** A free lane spot whose siren travel time to (x,z) is close to `targetSec` (a unit already on patrol nearby). */
export function responderStart(S: SimCore, x: number, z: number, targetSec = 20): { lane: number; s: number } | null {
  let best: { lane: number; s: number } | null = null, bd = Infinity, bestLoop: { lane: number; s: number } | null = null, bdLoop = Infinity;
  for (let tries = 0; tries < 100; tries++) {
    const a = S.rng.next() * Math.PI * 2, r = S.rng.range(80, 260);
    const near = nearestLane(S, x + Math.cos(a) * r, z + Math.sin(a) * r);
    if (near.lane < 0 || near.d > 45) continue;
    const len = S.net.len[near.lane];
    if (len < 20) continue; // too short to start on (stubs between close junctions)
    // units on patrol cruise the open corridors (avenues, major streets), not side streets parked solid
    if ((tries < 90 || best) && (S.net.groups.get(S.net.g.links[near.lane].group) ?? [near.lane]).some((l) => S.parked?.occupied(l, 0, S.net.len[l], undefined, true))) continue; // (a truck loading on a no-standing avenue doesn't make it a parked-solid street)
    const s = Math.max(6, Math.min(len - 10, near.s));
    if (S.occ[near.lane].some((o) => Math.abs(o.s - s) < o.len / 2 + 9)) continue;
    sampleAt(S.net.g.links[near.lane].pts, S.net.cum[near.lane], s, tmp);
    if (edgeDistance(tmp[0], tmp[1]) < 8) continue; // (edge-entry lanes start beyond the playable edge)
    if (S.vehicles.some((o) => hyp(o.x - tmp[0], o.z - tmp[1]) < o.len / 2 + 7)) continue;
    // never a start that must loop round the one-way grid (empty avenues can look 'faster' than the queues near the
    // scene); kept only as a last resort
    const straight = hyp(tmp[0] - x, tmp[1] - z);
    const loop = goalGroupFrom(S, x, z, S.net.g.links[near.lane].group).cost > Math.max(350, straight * 2.5);
    const t = sirenTimeTo(S, S.net.g.links[near.lane].group, x, z) + (len - s) / 15;
    const dev = Math.abs(t - targetSec);
    if (loop) { if (dev < bdLoop) { bdLoop = dev; bestLoop = { lane: near.lane, s }; } continue; }
    if (dev < bd) { bd = dev; best = { lane: near.lane, s }; }
    if (dev < 4) break;
  }
  const b = best ?? bestLoop; if (!b) return null;
  // ... in the lane of its first turn, if there is room there (a patrol going that way would be in it)
  const from = S.net.g.links[b.lane].group, path = routeGroups(S, from, goalGroupFrom(S, x, z, from).group, true);
  if (path.length > 1) for (const l of S.net.groups.get(from)!) {
    if (!S.net.g.links[l].next.some((c) => S.net.g.links[S.net.g.links[c].next[0]].group === path[1])) continue; if (l === b.lane) return b;
    const s = b.s * (S.net.len[l] / S.net.len[b.lane]); sampleAt(S.net.g.links[l].pts, S.net.cum[l], s, tmp);
    if (!S.vehicles.some((o) => hyp(o.x - tmp[0], o.z - tmp[1]) < o.len / 2 + 7)) return { lane: l, s };
  }
  return b;
}
/** Driving distance (m) along the legal shortest route between two lane groups (Infinity if unreachable). */
export function routeCost(S: SimCore, from: number, to: number): number {
  const path = routeGroups(S, from, to);
  if (!path.length) return Infinity;
  let d = 0; for (const g of path) d += S.net.len[S.net.groups.get(g)![0]];
  return d;
}
/** Expected traversal time (s) of a lane group for a siren unit: length at speed, plus queues it must
 *  gutter-run past and a few seconds per signalised junction it must check before crossing. */
function sirenCost(S: SimCore, g: number, len: number): number {
  const net = S.net, lanes = net.groups.get(g)!, L = net.g.links[lanes[0]];
  let queued = 0;
  for (const l of lanes) for (const w of S.occ[l]) if (w.v < 2) queued++;
  // a gutter to run in: not on link roads, and the kerb lane's parking lane clear of parked cars
  const gside: 1 | -1 = net.g.roads[L.owner].oneway !== 0 ? -1 : 1; // the siren gutter: left kerb on one-ways, right on two-way streets
  const gutter = (net.g.roads[L.owner].flags & 4) === 0 && !lanes.some((l) => S.parked?.occupied(l, 0, net.len[l], gside));
  // a stopped queue head at the line: a siren unit coming out of the gutter waits beside it until it moves
  let head = 0;
  for (const l of lanes) { const h = S.occ[l][S.occ[l].length - 1]; if (h && h.v < 1 && net.len[l] - h.s < h.len / 2 + 3) head = 1; }
  // no gutter and a single lane: nobody can get out of the way, the unit rides the queue at traffic pace
  const stuck = !gutter && lanes.length < 2;
  return len / (L.speed * (stuck ? 0.6 : 1.2)) + queued * (gutter ? 0.4 : stuck ? 6 : 2.5) + (stuck ? 12 : 0) + (net.isSignal(L.endJ) ? 4 : 1) + head * (net.isSignal(L.endJ) ? 10 : 3);
}
/** Group path from `from` to `to` (inclusive), or [] if unreachable. `siren`: weigh by expected time. */
function routeGroups(S: SimCore, from: number, to: number, siren = false): number[] {
  if (from === to) return [from];
  const G = groupGraph(S);
  const dist = new Map<number, number>([[from, 0]]), via = new Map<number, number>(), done = new Set<number>();
  const open = [from];
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (dist.get(open[i])! < dist.get(open[bi])!) bi = i;
    const u = open.splice(bi, 1)[0];
    if (u === to) break;
    if (done.has(u)) continue; done.add(u);
    for (const { to: w, len } of G.succ.get(u) ?? []) {
      const nd = dist.get(u)! + (siren ? sirenCost(S, w, len) : len);
      if (nd < (dist.get(w) ?? Infinity)) { dist.set(w, nd); via.set(w, u); open.push(w); }
    }
  }
  if (!via.has(to)) return [];
  const path = [to];
  for (let g = to; g !== from;) { g = via.get(g)!; path.unshift(g); }
  return path;
}

// ------------------------------------------------------------------ targets
/**
 * The lane group a unit drives to for a scene at (gx, gz). A siren unit doesn't drive into a side street
 * (parked solid, one lane): it stops on the nearest open corridor within ~75 m and the crew walks in
 * (arrival radius widened to match). Shared by routing and by choosing where responders start.
 */
export function goalGroupFor(S: SimCore, gx: number, gz: number, siren: boolean): { group: number; arriveR?: number } {
  const net = S.net, goal = nearestLane(S, gx, gz); if (goal.lane < 0) return { group: -1 };
  const g0 = net.g.links[goal.lane].group;
  if (!siren || groupMajor(S, g0)) return { group: g0 };
  let bd = 75, alt = -1;
  for (const l of net.lanesNear(gx, gz, 75, new Set())) {
    if (net.g.links[l].kind !== LinkKind.Lane || !groupMajor(S, net.g.links[l].group) || groupParked(S, net.g.links[l].group)) continue;
    const p = net.g.links[l].pts; let d = Infinity;
    for (let k = 0; k < p.length; k += 2) d = Math.min(d, hyp(p[k] - gx, p[k + 1] - gz));
    if (d < bd) { bd = d; alt = l; }
  }
  return alt >= 0 ? { group: net.g.links[alt].group, arriveR: Math.max(45, bd + 20) } : { group: g0 };
}
/**
 * For a siren unit coming from lane group `from`: the best group to stop on near the scene, weighing the drive
 * there against the walk in (route metres + 3 x metres from the scene). The nearest lane can be a one-block
 * one-way only reachable by a loop round the grid (7th Ave between 43rd and 42nd), when the two-way street
 * 60 m away is a straight run. `cost` = that route's metres.
 */
export function goalGroupFrom(S: SimCore, gx: number, gz: number, from: number): { group: number; arriveR?: number; cost: number } {
  const net = S.net, base = goalGroupFor(S, gx, gz, true);
  if (base.group < 0) return { group: -1, cost: Infinity };
  let best = { group: base.group, arriveR: base.arriveR, cost: routeCost(S, from, base.group) };
  let bestScore = best.cost + 3 * groupDist(S, base.group, gx, gz);
  const seen = new Set<number>([base.group]);
  for (const l of net.lanesNear(gx, gz, 70, new Set())) {
    const L = net.g.links[l]; if (L.kind !== LinkKind.Lane || seen.has(L.group)) continue;
    seen.add(L.group);
    if (!groupMajor(S, L.group) || groupParked(S, L.group)) continue;
    const d = groupDist(S, L.group, gx, gz); if (d > 70) continue;
    const cost = routeCost(S, from, L.group), score = cost + 3 * d;
    if (score < bestScore) { bestScore = score; best = { group: L.group, arriveR: Math.max(45, d + 20), cost }; }
  }
  return best;
}
function groupDist(S: SimCore, g: number, x: number, z: number): number {
  const p = S.net.g.links[S.net.groups.get(g)![0]].pts; let d = Infinity;
  for (let k = 0; k < p.length; k += 2) d = Math.min(d, hyp(p[k] - x, p[k + 1] - z));
  return d;
}
function actorPos(S: SimCore, id: string | null): Actor | null {
  if (!id) return null;
  return S.actors.find((a) => a.id === id || (id === 'player' && a.kind === 'player')) ?? null;
}
function goalPoint(S: SimCore, c: CopState): [number, number] {
  if ((c.mode === 'pursue' || c.mode === 'boxIn' || c.mode === 'ram') && c.target) { const a = actorPos(S, c.target); if (a) return [a.x, a.z]; }
  return [c.x, c.z];
}
function pickInRadius(S: SimCore, c: CopState, cx: number, cz: number) {
  const a = S.rng.next() * Math.PI * 2, r = Math.sqrt(S.rng.next()) * c.radius;
  c.x = cx + Math.cos(a) * r; c.z = cz + Math.sin(a) * r; c.arrived = false; c.route = [];
}

// ------------------------------------------------------------------ cars
/** Connector a police car takes at the end of its current lane (route following), or -1 for default. */
export function policeConnector(S: SimCore, v: Vehicle): number {
  const c = v.cop!, L = S.net.g.links[v.link];
  if (L.kind !== LinkKind.Lane || c.mode === 'idle') return -1;
  if (c.flee) return fleeConnector(S, v);
  const [gx, gz] = goalPoint(S, c);
  const r = routeConnectorTo(S, v, gx, gz);
  c.route = r.path; c.soon = 0;
  // the next turn on the way, this block's or the one after's: which side to keep to
  for (let k = 0; k < 2 && k + 1 < r.path.length && !c.soon; k++) for (const l of S.net.groups.get(r.path[k])!) for (const cn of S.net.g.links[l].next) if (S.net.g.links[S.net.g.links[cn].next[0]].group === r.path[k + 1]) c.soon = S.net.g.links[cn].turn;
  return r.conn;
}

/** Too late to change lanes for the turn: of the ways out of this lane, the one with the shortest way on to the goal
 *  (never one that only leads off the map). */
export function ownLaneConnector(S: SimCore, v: Vehicle, gx: number, gz: number): number {
  const net = S.net, gg = goalGroupFor(S, gx, gz, false).group; let best = -1, bl = Infinity;
  if (gg >= 0) for (const cn of net.g.links[v.link].next) {
    const eg = net.g.links[net.g.links[cn].next[0]].group, n = eg === gg ? 1 : routeGroups(S, eg, gg, false).length || Infinity;
    if (n < bl) { bl = n; best = cn; }
  }
  return best;
}

/** A fleeing car's next turn: three blocks ahead, the way that ends furthest from whoever is after it, off their
 *  blocks, round standing traffic, never into a dead end or off the map. */
export function fleeConnector(S: SimCore, v: Vehicle): number {
  const G = groupGraph(S), net = S.net, f = v.cop!.flee!;
  const px = f.x + f.vx * 2, pz = f.z + f.vz * 2;
  const look = (g: number, depth: number): number => {
    const m = G.mid.get(g)!, d = hyp(m[0] - px, m[1] - pz);
    let load = 0, room = 0; for (const l of net.groups.get(g)!) { room += net.len[l]; for (const w of S.occ[l]) load += w.v < 2 ? w.len + 3 : 2; }
    const here = (d < 45 ? -60 : 0) - 50 * Math.min(1, load / Math.max(1, room));
    const succ = G.succ.get(g)!; if (G.out.has(g)) return here - 2000;
    if (depth <= 0) return here + d;
    let best = -Infinity; for (const s of succ) best = Math.max(best, look(s.to, depth - 1));
    return here * 0.7 + best;
  };
  // (it keeps to the gutter side, where it can get past a queue: only the ways out of the lane it's in)
  let best = -1, bs = -Infinity;
  const own = net.g.links[v.link].next, ways = !v.chase && own.some((c) => !G.out.has(net.g.links[net.g.links[c].next[0]].group)) ? own : net.groups.get(net.g.links[v.link].group)!.flatMap((l) => net.g.links[l].next);
  for (const cn of ways) {
    const q = look(net.g.links[net.g.links[cn].next[0]].group, 2) + (cn === v.want ? 12 : 0);
    if (q > bs) { bs = q; best = cn; }
  }
  return best;
}

/** Avenues and the major crosstown streets: the corridors kept clear by day (Parking.rule). */
function groupMajor(S: SimCore, grp: number): boolean {
  const lanes = S.net.groups.get(grp); if (!lanes?.length) return false;
  const road = S.net.g.links[lanes[0]].owner, name = S.net.roadName(road);
  return S.net.isAvenue(road) || /^(East|West) (14th|23rd|34th|42nd|57th) Street$/.test(name);
}
function groupParked(S: SimCore, grp: number): boolean {
  return (S.net.groups.get(grp) ?? []).some((l) => S.parked?.occupied(l, 0, S.net.len[l], undefined, true)); // (trucks loading don't count: the gutter side is kept open)
}

/** Connector at the end of v's current lane on the shortest legal route to (gx,gz); -1 when already on the goal block. */
export function routeConnectorTo(S: SimCore, v: Vehicle, gx: number, gz: number, goalGroup = -1): { conn: number; path: number[] } {
  const siren = !!v.cop?.siren;
  const net = S.net, L = net.g.links[v.link];
  if (L.kind !== LinkKind.Lane) return { conn: -1, path: [] };
  if (goalGroup < 0) {
    const c = v.cop!;
    if (siren && c.mode === 'goto' && c.goalGroup !== undefined) goalGroup = c.goalGroup; // chosen once per scene
    else {
      const gg = siren && c.mode === 'goto' ? goalGroupFrom(S, gx, gz, L.group) : goalGroupFor(S, gx, gz, siren);
      if (gg.group < 0) return { conn: -1, path: [] };
      goalGroup = gg.group; if (gg.arriveR) c.arriveR = gg.arriveR;
      if (siren && c.mode === 'goto') c.goalGroup = gg.group;
    }
  }
  const path = routeGroups(S, L.group, goalGroup, siren);
  if (path.length < 2) return { conn: -1, path };
  const nextG = path[1];
  // prefer a connector from the current lane, else any lane of the group (forces a lane change)
  let best = -1;
  for (const lane of net.groups.get(L.group)!) for (const cn of net.g.links[lane].next) {
    if (net.g.links[net.g.links[cn].next[0]].group !== nextG) continue;
    if (lane === v.link) return { conn: cn, path };
    if (best < 0) best = cn;
  }
  return { conn: best, path };
}

/** Per-step police car behaviour (called before the vehicle's period behaviour). Returns true if it handled the vehicle. */
export function policeVehicleTick(S: SimCore, v: Vehicle, dt: number): boolean {
  const c = v.cop!, net = S.net, L = net.g.links[v.link];
  if (c.mode === 'roadblock' && v.state === 'roadblock') return true;
  if (c.done && c.mode === 'idle' && hyp(v.x - S.focus.x, v.z - S.focus.z) > 60 && pedOutOfView(S, v.x, v.z)) { despawnVehicle(S, v); return true; }
  const [gx, gz] = goalPoint(S, c);
  const d = hyp(gx - v.x, gz - v.z);
  // speed: urgent with siren runs faster than traffic; maxSpeed caps (gameplay)
  const base = c.mode === 'search' ? 0.6 : c.urgent || c.mode === 'pursue' || c.mode === 'boxIn' || c.mode === 'ram' ? 1.35 : 0.95;
  v.v0f = Math.min(base, c.maxSpeed / Math.max(1, L.speed));
  if (c.role === 'mission') { c.jamT = c.stuckT > (c.urgent ? 1.5 : 10) ? 9 : Math.max(0, (c.jamT ?? 0) - dt); if (!c.urgent) c.siren = c.jamT > 0; v.v0f = Math.min(c.pace ?? 1, c.maxSpeed / Math.max(1, L.speed)); c.stuckT = v.v < (c.urgent ? 5 : 0.3) ? c.stuckT + dt : 0; return false; } // (agents.ts steers it)
  // stuck reporting
  c.stuckT = v.v < 0.3 ? c.stuckT + dt : 0;
  if (c.stuckT > 8) { c.stuckT = -20; S.emit('policeBlocked', { id: c.id }); }
  if (L.kind !== LinkKind.Lane) {
    // stuck in a junction within sight of the scene: the crew gets out and walks (the car stays in the queue)
    if (c.mode === 'goto' && !c.arrived && d < 90 && c.stuckT > 5 && !crewOut(S, c)) arrive(S, c);
    return false;
  }
  if (c.mode === 'pursue' || c.mode === 'boxIn' || c.mode === 'ram') {
    if (c.mode === 'boxIn' && d < 9 && v.v < 3) { v.state = 'boxIn'; v.dwell = Infinity; arrive(S, c); }
    if (c.mode === 'ram' && c.target && considerRam(S, v, c.target)) return true;
    // siren pursuit only: a block against a one-way when the legal way round is much longer
    if ((c.mode === 'pursue' || c.mode === 'ram' || c.mode === 'boxIn') && c.siren && S.allowContraflow !== false && considerContraflow(S, v, gx, gz)) return true;
    return false;
  }
  // a police car racing to cut the suspect off (urgent goto, siren): a block against a one-way when it pays
  if (c.mode === 'goto' && c.urgent && c.siren && (!c.role || c.role === 'police') && !c.arrived && d > 40 && S.allowContraflow !== false && considerContraflow(S, v, gx, gz)) return true;
  // its officer is out already (they stood in a junction): his partner stops at the first place past it
  if (crewOut(S, c) && !c.arrived && v.stopLink !== v.link && v.s + 8 < net.len[v.link]) { v.stopLink = v.link; v.stopAt = v.s + Math.max(5, v.v * v.v / 5); v.stopKind = 'police'; }
  // close enough (goto): pull in right here
  if ((c.mode === 'goto' || c.mode === 'roadblock') && !c.arrived && d < (c.arriveR ?? 45) && v.stopLink !== v.link) {
    const at = v.s + Math.max(4, v.v * v.v / 5);
    if (at < net.len[v.link] - 4) { v.stopLink = v.link; v.stopAt = at; v.stopKind = 'police'; }
    else if (L.kind === LinkKind.Lane && net.len[v.link] - 4 > v.s + 2) { v.stopLink = v.link; v.stopAt = net.len[v.link] - 4; v.stopKind = 'police'; } // brake hard to the end of the block
    else if (v.v < 2 && L.kind === LinkKind.Lane) { v.stopLink = v.link; v.stopAt = Math.max(v.s, Math.min(v.len / 2 + 2, S.net.len[v.link] - 1)); v.stopKind = 'police'; } // no room ahead: this is the spot
    else c.pullInNext = true;
  }
  // passing the scene within sight but routed the long way round (one-ways): pull in here, the crew walks
  if (c.mode === 'goto' && !c.arrived) {
    c.minD = Math.min(c.minD ?? Infinity, d);
    // (past the turn it couldn't get over for, and the way round is long: from this corner on foot)
    if (c.minD >= 90 && c.minD < 170 && d > c.minD + 6 && c.goalGroup !== undefined && c.farL !== v.link) { c.farL = v.link; c.far = routeCost(S, L.group, c.goalGroup) > 500; }
    if ((c.minD < 90 || (c.minD < 170 && c.far)) && d > c.minD + 6 && L.kind === LinkKind.Lane && v.stopLink !== v.link) {
      const at = v.s + Math.max(4, v.v * v.v / 5);
      if (at < net.len[v.link] - 4) { v.stopLink = v.link; v.stopAt = at; v.stopKind = 'police'; } else c.pullInNext = true;
    }
  }
  // stuck in traffic within sight of the scene: stop where it stands, the crew goes the rest on foot
  // (a block away if it's stuck in a side street parked solid: nothing will let it through)
  const goalSide = c.goalGroup !== undefined && c.goalGroup >= 0 && groupParked(S, c.goalGroup) && !groupMajor(S, c.goalGroup); // (in the queue at the corner of a street full of trucks: on foot from there, W 37th took two minutes)
  const walkR = (groupParked(S, L.group) && !groupMajor(S, L.group)) || goalSide ? 140 : 90;
  if (c.mode === 'goto' && !c.role && d < walkR) c.nearT = (c.nearT ?? 0) + dt; // (or creeping along behind trucks for half a minute)
  if ((c.mode === 'goto' || c.role) && c.mode !== 'roadblock' && !c.arrived && d < walkR && v.v < 0.5 && (c.stuckT > 3 || (c.nearT ?? 0) > 25) && v.stopLink !== v.link) {
    v.stopLink = v.link; v.stopAt = Math.max(v.s, Math.min(v.len / 2 + 2, S.net.len[v.link] - 1)); v.stopKind = 'police';
  }
  // held up short of the place it picked (a truck standing in the lane ahead: W 37th, a hundred seconds, 38 m off): here, then
  if (c.mode === 'goto' && !c.arrived && v.stopLink === v.link && v.stopKind === 'police' && v.stopAt > v.s + 3 && v.v < 0.5 && c.stuckT > 4 && d < walkR) v.stopAt = Math.max(v.s, Math.min(v.len / 2 + 2, S.net.len[v.link] - 1));
  // carried over from the previous block: pull in at the start of this one
  if (c.pullInNext && L.kind === LinkKind.Lane && v.stopLink !== v.link && !c.arrived) {
    c.pullInNext = false;
    const at = Math.max(v.s + Math.max(3, v.v * v.v / 6), Math.min(12, net.len[v.link] - 4)); // a spot it can actually stop at from this speed, clear of the junction mouth (turning bodies swing into the lane start)
    if (at < net.len[v.link] - 2) { v.stopLink = v.link; v.stopAt = at; v.stopKind = 'police'; }
  }
  if ((c.mode === 'goto' || c.mode === 'roadblock') && !c.arrived && v.stopLink === v.link && v.s >= v.stopAt - 3 && v.v < 1 && v.s > v.len / 2 + 0.5) { // (never parked with its tail in the junction)
    v.stopLink = -1; v.stopAt = -1; v.v = 0;
    if (c.mode === 'roadblock' || c.block) startRoadblock(S, v); // (goto {block}: a cutoff car parks across the lanes)
    else { v.state = 'onScene'; v.dwell = c.role === 'ambulance' ? S.rng.range(40, 80) : c.role === 'fire' ? S.rng.range(120, 240) : c.role === 'tow' ? S.rng.range(20, 30) : Infinity; v.latTarget = v.lat; } // stay put: the kerb may already be taken
    arrive(S, c);
    return false;
  }
  // arrival on the goal's lane group: stop at the nearest point of the lane (goto/roadblock), or pick a new point (patrol/search)
  const goal = nearestLane(S, gx, gz);
  if (goal.lane >= 0 && net.g.links[goal.lane].group === L.group && !c.arrived) {
    const sHere = goal.s * (net.len[v.link] / net.len[goal.lane]);
    if (c.mode === 'patrol' || c.mode === 'search') {
      if (Math.abs(sHere - v.s) < 12 || sHere < v.s) { arrive(S, c); pickInRadius(S, c, c.cx, c.cz); }
      return false;
    }
    // stop at the goal point; if we entered the block already past it (but close), pull in just ahead
    // (the scene may be inside a park or a block: the nearest kerb of the goal block counts as on scene)
    const target = sHere > v.s + 2 ? Math.max(sHere, Math.min(12, net.len[v.link] - 4)) : d < 140 ? Math.max(v.s + 8, 12) : -1; // (never in the junction mouth)
    if (target > 0 && target < net.len[v.link] - 4 && v.stopLink !== v.link) { v.stopLink = v.link; v.stopAt = target; v.stopKind = 'police'; }
    const sGoal = v.stopLink === v.link ? v.stopAt : sHere;
    if (v.stopLink === v.link && v.s >= sGoal - 3 && v.v < 1 && v.s > v.len / 2 + 0.5) {
      v.stopLink = -1; v.stopAt = -1; v.v = 0;
      if (c.mode === 'roadblock' || c.block) startRoadblock(S, v); // (goto {block}: a cutoff car parks across the lanes)
      else { v.state = 'onScene'; v.dwell = c.role === 'ambulance' ? S.rng.range(40, 80) : c.role === 'fire' ? S.rng.range(120, 240) : c.role === 'tow' ? S.rng.range(20, 30) : Infinity; v.latTarget = v.lat; } // stay put: the kerb may already be taken
      arrive(S, c);
    }
  }
  return false;
}

function arrive(S: SimCore, c: CopState) {
  if (c.arrived) return;
  c.arrived = true;
  if (!c.role || c.role === 'police') S.emit('policeArrived', { id: c.id });
  else S.emit('responderArrived', { id: c.id, role: c.role });
}

/** Stop across the street: the car turns broadside and every lane of this direction is closed just behind it. */
function startRoadblock(S: SimCore, v: Vehicle) {
  const net = S.net, L = net.g.links[v.link], grp = net.groups.get(L.group)!;
  v.state = 'roadblock'; v.dwell = Infinity; v.v = 0;
  // centre the car on the middle lane of its direction
  const mid = grp[Math.floor((grp.length - 1) / 2)];
  v.latTarget = 0; v.lat = 0;
  if (mid !== v.link) { const ratio = net.len[mid] / net.len[v.link]; const occ = S.occ[v.link]; const i = occ.indexOf(v); if (i >= 0) occ.splice(i, 1); v.s *= ratio; v.link = mid; v.prevLink = -1; S.occ[mid].push(v); S.occ[mid].sort((a, b) => a.s - b.s); }
  for (const lane of grp) {
    const s = v.s * (net.len[lane] / net.len[v.link]) - 4;
    S.blocks.push({ link: lane, s: Math.max(1, s), until: Infinity, owner: v.id });
  }
}
function clearRoadblock(S: SimCore, v: Vehicle) {
  S.blocks = S.blocks.filter((b) => b.owner !== v.id);
  if (v.state === 'roadblock' || v.state === 'onScene' || v.state === 'boxIn') { v.state = 'drive'; v.dwell = 0; v.latTarget = 0; }
}

// ------------------------------------------------------------------ foot cops
export function policePedTick(S: SimCore, p: Ped) {
  const c = p.cop2!;
  if (p.state === 'dead') return;
  const g = p.goal;
  if (c.way) { // round the hood, between the parked cars
    if (p.state !== 'free' || (p.then !== '' && p.then !== 'marquee')) c.way = undefined;
    else { if (p.then === '') along(p, c, c.way, c.done ? 'meet' : 'attach'); return; }
  }
  if (c.done && (c.car ?? -1) >= 0) { backToCar(S, p, c); return; }
  if (c.mode === 'stand') { // turns to face him, no faster than a man turns
    const w = Math.atan2(-(c.x - p.x), -(c.z - p.z)), d = Math.atan2(Math.sin(w - p.yaw), Math.cos(w - p.yaw));
    if (p.state === 'act') { p.pyaw = p.yaw; p.yaw += Math.max(-0.12, Math.min(0.12, d)); p.v = 0; } return;
  }
  if (c.mode === 'patrol' || c.mode === 'search') {
    if (!g || p.state === 'hold') {
      if (g) arrive(S, c);
      pickInRadius(S, c, c.cx, c.cz);
      setPedGoal(S, p, { kind: 'goto', x: c.x, z: c.z, speed: Math.min(c.maxSpeed, c.mode === 'search' ? (c.maxSpeed < 4 ? c.maxSpeed : 1.6) : 1.2), urgent: false });
    }
  } else if ((c.mode === 'goto' || c.mode === 'roadblock' || c.mode === 'boxIn') && g && p.state === 'hold') arrive(S, c);
}

/** A free place on a lane near (x,z): nearest lanes first, sliding along each lane up to ±40 m. */
export function freeLaneSpot(S: SimCore, x: number, z: number, rank?: (lane: number, s: number) => number): { lane: number; s: number } | null {
  const net = S.net;
  const lanes = [...net.lanesNear(x, z, 80, new Set())];
  const cand: { lane: number; s: number; d: number }[] = [];
  for (const l of lanes) {
    const p = net.g.links[l].pts, cum = net.cum[l];
    let bd = Infinity, bs = 0;
    for (let k = 2; k < p.length; k += 2) {
      const ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = hyp(ax + dx * t - x, az + dz * t - z);
      if (d < bd) { bd = d; bs = cum[(k >> 1) - 1] + t * Math.sqrt(l2); }
    }
    cand.push({ lane: l, s: bs, d: rank ? bd + rank(l, bs) : bd }); // (rank: metres of preference, e.g. facing the right way)
  }
  cand.sort((a, b) => a.d - b.d || a.lane - b.lane);
  for (const c of cand) {
    const len = net.len[c.lane];
    if (len < 14) continue;
    for (const off of [0, 8, -8, 16, -16, 24, -24, 32, -32, 40, -40]) {
      const s = c.s + off;
      if (s < 5 || s > len - 7) continue;
      let ok = true;
      for (const o of S.occ[c.lane]) if (Math.abs(o.s - s) < (o.len + 5.4) / 2 + 2.5) { ok = false; break; }
      if (!ok) continue;
      sampleAt(net.g.links[c.lane].pts, net.cum[c.lane], s, tmp);
      for (const o of S.vehicles) if (hyp(o.x - tmp[0], o.z - tmp[1]) < (o.len + 5.4) / 2 + 1.5) { ok = false; break; }
      if (ok) return { lane: c.lane, s };
    }
  }
  return null;
}

// ------------------------------------------------------------------ API helpers (used by Simulation)
export function spawnPolice(S: SimCore, opts: { kind: 'foot' | 'car'; ped?: number; x: number; z: number; precinct?: string; siren?: boolean; respondTo?: { x: number; z: number } }): { cop: CopState; agentId: number } | null {
  const c: CopState = { id: 0, kind: opts.kind, precinct: opts.precinct ?? '', mode: 'idle', x: opts.x, z: opts.z, cx: opts.x, cz: opts.z, radius: 0, yaw: 0, target: null,
    urgent: false, siren: !!opts.siren, maxSpeed: opts.kind === 'car' ? 20 : 4, route: [], arrived: false, stuckT: 0, blockIds: 0 };
  if (opts.kind === 'car') {
    const arch = S.reg.list.find((a) => a.def.id === 'npc.police_driver');
    if (!arch) return null;
    const spot = opts.respondTo ? responderStart(S, opts.respondTo.x, opts.respondTo.z) : freeLaneSpot(S, opts.x, opts.z);
    if (!spot) return null;
    const v = makeVehicle(S, 'police', 'police', arch, spot.lane, spot.s);
    v.cop = c; c.id = v.id;
    return { cop: c, agentId: v.id };
  }
  const arch = S.reg.list.find((a) => a.def.id === 'npc.police_officer');
  if (!arch) return null;
  if (opts.ped !== undefined) { // a cop who is already there (gameplay, 25 Dec: a beat cop a meter off watched a blow and walked on)
    const b = S.peds.find((q) => q.id === opts.ped && q.alive && q.state !== 'dead' && q.state !== 'external'); if (!b) return null;
    c.beat = true; c.id = b.id; if (b.cop2) { if ((b.cop2.car ?? -1) < 0) b.cop2.beat = true; b.cop2.done = false; return { cop: b.cop2, agentId: b.id }; } b.cop2 = c; b.cop = true; return { cop: c, agentId: b.id };
  }
  for (const v of S.vehicles) { // (at the door of a car that has pulled in: one of its two men)
    if (!v.alive || v.cop?.kind !== 'car' || (v.cop.role && v.cop.role !== 'police') || v.v > 0.3 || hyp(v.x - opts.x, v.z - opts.z) > 2.2) continue;
    const p = officerOut(S, v, opts.x, opts.z); if (p) return { cop: p.cop2!, agentId: p.id };
  }
  const p = spawnPedNear(S, opts.x, opts.z, arch, 60);
  if (!p) return null;
  p.cop2 = c; p.cop = true; c.id = p.id;
  return { cop: c, agentId: p.id };
}

export function setCopGoal(S: SimCore, c: CopState, agent: Vehicle | Ped, goal: PoliceGoal) {
  c.arrived = false; c.route = []; c.stuckT = 0; c.minD = undefined; c.arriveR = undefined; c.goalGroup = undefined; c.far = false; c.farL = -1; c.nearT = 0;
  c.block = goal.kind === 'goto' && !!goal.block;
  c.maxSpeed = goal.maxSpeed ?? (c.kind === 'car' ? 20 : 4);
  c.urgent = goal.kind === 'goto' ? !!goal.urgent : goal.kind === 'pursue' || goal.kind === 'boxIn' || goal.kind === 'ram' || goal.kind === 'roadblock';
  c.target = goal.kind === 'pursue' || goal.kind === 'boxIn' || goal.kind === 'ram' ? goal.target : null;
  c.mode = goal.kind; c.done = false;
  if (goal.kind === 'patrol') { c.cx = goal.around[0]; c.cz = goal.around[1]; c.radius = goal.radius; }
  else if (goal.kind === 'search') { c.cx = goal.x; c.cz = goal.z; c.radius = goal.radius; }
  else if (goal.kind === 'goto' || goal.kind === 'roadblock' || goal.kind === 'stand') { c.x = goal.x; c.z = goal.z; c.radius = 0; c.yaw = goal.kind === 'roadblock' ? goal.yaw ?? 0 : 0; }
  if (c.kind === 'car') {
    const v = agent as Vehicle;
    clearRoadblock(S, v);
    v.stopLink = -1; v.stopAt = -1;
    if (goal.kind === 'patrol' || goal.kind === 'search') pickInRadius(S, c, c.cx, c.cz);
    const L = S.net.g.links[v.link];
    if (L.kind === LinkKind.Lane) { const cn = policeConnector(S, v); if (cn >= 0) { v.want = cn; if (S.srcLane[cn] === v.link) v.next = cn; } }
  } else {
    const p = agent as Ped;
    const speedCap = c.maxSpeed;
    if (goal.kind === 'pursue' || goal.kind === 'ram') setPedGoal(S, p, { kind: 'follow', target: goal.target, maxSpeed: Math.min(speedCap, 5), urgent: true, dash: true }); // (a cop on a call goes over in the first gap and shoulders through a crowd: one stood at the light for 40 s with his man across the street)
    else if (goal.kind === 'boxIn') setPedGoal(S, p, { kind: 'follow', target: goal.target, maxSpeed: Math.min(speedCap, 5), urgent: true });
    else if (goal.kind === 'goto' || goal.kind === 'roadblock') setPedGoal(S, p, { kind: 'goto', x: goal.x, z: goal.z, speed: Math.min(speedCap, c.urgent ? 3.4 : 1.4), urgent: c.urgent, dash: c.urgent });
    else if (goal.kind === 'stand') setPedGoal(S, p, { kind: 'act', name: 'idle' });
    else setPedGoal(S, p, null); // patrol/search pick points in policePedTick
  }
}

export function removePolice(S: SimCore, agent: Vehicle | Ped, car: boolean) {
  if (car) { const v = agent as Vehicle, c = v.cop!; c.next = undefined; if (crewOut(S, c)) c.done = true; else policeLeave(S, v, true); } // (its men first)
  else { const p = agent as Ped, c = p.cop2; if (c && !c.beat) { policeLeave(S, p, false); return; } if (c?.beat) { if (p.regular) { c.mode = 'idle'; c.beat = false; } else p.cop2 = null; setPedGoal(S, p, null); return; } p.cop2 = null; despawnPed(S, p); S.stats.despawnedP++; }
}

/** The curb-side front door of a car as the crew uses it: the side nearer (x,z). [x, z, side: 1 right] */
function crewDoor(v: Vehicle, x: number, z: number): [number, number, 1 | -1] {
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), side = (x - v.x) * -fz + (z - v.z) * fx >= 0 ? 1 : -1, off = v.wid / 2 + 0.4;
  return [v.x - fz * off * side + fx * 0.3, v.z + fx * off * side + fz * 0.3, side];
}
/** any of this car's men still out in the street */
export function crewOut(S: SimCore, c: CopState): boolean { if (!c.crew) return false; for (const id of c.crew) if (S.pedById.get(id)?.alive) return true; return false; }
/** A radio car that has pulled in lets its officer out, on the side of (x,z). He is a foot officer from then on; the car waits. */
export function officerOut(S: SimCore, v: Vehicle, x: number, z: number): Ped | null {
  const c = v.cop; if (!c || v.v > 0.3) return null; const out = (c.crew ?? []).filter((id) => S.pedById.get(id)?.alive); if (out.length >= 2) return null; const lane = S.net.g.links[v.link].kind === LinkKind.Lane;
  const arch = S.reg.list.find((a) => a.def.id === 'npc.police_officer'); if (!arch) return null;
  let [dx, dz, side] = crewDoor(v, x, z); const m = out.length ? S.pedById.get(out[0])! : null; if (m && hyp(m.x - dx, m.z - dz) < 1.2) [dx, dz, side] = crewDoor(v, 2 * v.x - x, 2 * v.z - z); // (his partner by the other door)
  const p = spawnPedNear(S, dx, dz, arch, 60); if (!p) return null;
  if (!lane) c.arrived = false; // (held up in a junction: his partner at the wheel brings the car on)
  else if (v.state === 'drive') { v.stopLink = -1; v.stopAt = -1; v.state = 'onScene'; v.dwell = Infinity; v.latTarget = v.lat; c.arrived = true; }
  const wx = p.x, wz = p.z; p.x = p.px = dx; p.z = p.pz = dz; p.yaw = p.pyaw = v.yaw - side * Math.PI / 2; p.onRoad = true;
  // the one on the road's side goes round the hood, not through the car
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), curb = (wx - v.x) * -fz + (wz - v.z) * fx >= 0 ? 1 : -1, f = v.len / 2 + 0.5, w = v.wid / 2 + 0.4;
  p.toEdge = p.edge; p.toS = p.s; const way: number[] = [], gap = gapWay(S, v, curb, curb === side ? 0.3 : f);
  if (curb !== side) way.push(v.x + fx * f - fz * w * side, v.z + fz * f + fx * w * side, v.x + fx * f - fz * w * curb, v.z + fz * f + fx * w * curb);
  if (gap.length) way.push(gap[2], gap[3], gap[0], gap[1]); way.push(wx, wz);
  p.cop = true; p.cop2 = { id: p.id, kind: 'foot', precinct: c.precinct, mode: 'idle', x: dx, z: dz, cx: dx, cz: dz, radius: 0, yaw: 0, target: null, urgent: false, siren: false, maxSpeed: 4, route: [], arrived: false, stuckT: 0, blockIds: 0, car: v.id, done: false };
  along(p, p.cop2, way, 'attach');
  c.crew = [...out, p.id]; c.next = undefined; c.siren = false;
  S.emit('carDoor', { vehicle: v.id, door: side > 0 ? 'front_r' : 'front_l', ped: p.id, act: 'exit', duration: 1.2, x: dx, z: dz });
  return p;
}
/** Called off: the officer walks back to his car and drives away, a man on the beat goes back to it. Nobody vanishes in sight. */
export function policeLeave(S: SimCore, agent: Vehicle | Ped, car: boolean) {
  if (car) { const v = agent as Vehicle, c = v.cop!; clearRoadblock(S, v); v.stopLink = -1; v.stopAt = -1; c.mode = 'idle'; c.siren = false; c.urgent = false; c.done = true; return; }
  const p = agent as Ped, c = p.cop2!, v = S.vehicles.find((q) => q.id === c.car && q.alive);
  if (v) { c.done = true; c.mode = 'idle'; if (hyp(p.x - v.x, p.z - v.z) < 12 && !p.onRoad) { const [dx, dz, k] = crewDoor(v, p.x, p.z); setPedGoal(S, p, null); along(p, c, [...gapWay(S, v, k, 0.3), dx, dz], 'meet'); return; } setPedGoal(S, p, { kind: 'goto', x: v.x, z: v.z, speed: v.cop?.next ? 4 : 1.4, urgent: false }); return; }
  if (p.regular) { setPedGoal(S, p, null); c.mode = 'idle'; return; } // (the man of the 23rd Street post goes on with his round)
  setPedGoal(S, p, null); p.cop2 = null; // (an officer in the street like the others)
}
/** on foot over the roadway point by point; `last`: what they do at the end of it */
function along(p: Ped, c: CopState, way: number[], last: string) { const [x, z] = way.splice(0, 2); c.way = way.length ? way : undefined; goFree(p, x, z, way.length ? 'marquee' : last); }
const AT = [0, 0, 0, 0];
function backToCar(S: SimCore, p: Ped, c: CopState) {
  const v = S.vehicles.find((q) => q.id === c.car && q.alive);
  if (!v) { c.car = -1; policeLeave(S, p, false); return; }
  const [dx, dz, side] = crewDoor(v, p.x, p.z), d = hyp(p.x - dx, p.z - dz);
  if (d < 0.4 && v.v < 0.2) {
    S.emit('carDoor', { vehicle: v.id, door: side > 0 ? 'front_r' : 'front_l', ped: p.id, act: 'enter', duration: 1.2, x: dx, z: dz });
    const vc = v.cop!; despawnPed(S, p); vc.crew = vc.crew?.filter((id) => id !== p.id); if (crewOut(S, vc)) return;
    const next = vc.next; policeLeave(S, v, true); if (next) { vc.next = undefined; setCopGoal(S, vc, v, next); vc.siren = vc.urgent; } return;
  }
  // on either sidewalk of the car's street: along it until level with the car, then over in a gap in the traffic (sent to one side of the street only, they crossed, walked past their own car and round the block)
  const net = S.net, E = net.g.walkEdges[p.edge], road = net.g.links[v.link].owner;
  if ((p.state === 'walk' || p.state === 'hold') && !p.onRoad && E.kind === WalkKind.Sidewalk && net.g.links[v.link].kind === LinkKind.Lane && E.owner === road && d < 120) {
    const pr = projectOnPoly(E.pts, dx, dz);
    if (pr.d < 26) {
      if (Math.abs(pr.s - p.s) < 2) {
        if (d > 7 && !noCarWithinStopping(S, road, p.x, p.z, 0, true)) { if (p.state === 'walk') setPedGoal(S, p, { kind: 'goto', x: p.x, z: p.z, speed: 1.4, urgent: false }); return; }
        const far = d > 7; p.goal = null; along(p, c, far ? [dx, dz] : [...gapWay(S, v, side, 0.3), dx, dz], 'meet'); p.jaywalking = far; return;
      }
      sampleAt(E.pts, net.walkCum[p.edge], pr.s, AT); const G = p.goal;
      if (!G || G.kind !== 'goto' || hyp((G.x ?? 0) - AT[0], (G.z ?? 0) - AT[1]) > 1) setPedGoal(S, p, { kind: 'goto', x: AT[0], z: AT[1], speed: v.cop?.next ? 4 : 1.4, urgent: false });
      return;
    }
  }
  if (p.state === 'hold' || (p.state === 'walk' && d < 4 && !p.onRoad)) { if (d < 14) { p.goal = null; along(p, c, [...gapWay(S, v, side, 0.3), dx, dz], 'meet'); } else setPedGoal(S, p, { kind: 'goto', x: dx, z: dz, speed: v.cop?.next ? 4 : 1.4, urgent: false }); }
  else if (p.state === 'act') { p.state = 'free'; p.tx = dx; p.tz = dz; p.then = 'meet'; }
}

/** Car-only goal setter (responders reuse police routing). */
export function setCopGoalCar(S: SimCore, c: CopState, v: Vehicle, goal: PoliceGoal) { setCopGoal(S, c, v, goal); }
