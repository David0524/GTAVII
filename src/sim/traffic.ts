/**
 * Vehicle agents: IDM car-following along lanes and junction connectors, signals (no right on
 * red: a red is a red for every movement), junction conflict + yield rules, don't-block-the-box,
 * lane changes (mandatory for routes/stops, discretionary around slow or stopped vehicles),
 * and the 1974 period behaviours: double-parked trucks, cabs cutting to the curb for fares,
 * buses at stops, horns.
 */
import { projectOnPoly, projectOnPolyQ, sampleAt, hyp, empty } from './geom';
import { LinkFlag, LinkKind, RoadFlag, Turn, type Link } from './laneFormat';
import { Sig, GQ } from './network';
import type { SimCore, Vehicle, Hail } from './state';
import { vehDensity, viewWeight, hiddenSpawn, edgeDistanceCoarse } from './state';
import type { VehicleKind, ArchetypeRt } from './archetypes';
import type { VehicleClass } from '../shared/traffic';
import { VEHICLE_CLASSES } from '../shared/traffic';
import { EDGE } from '../shared/bounds';
import { districtLift } from './districts';
import { simEdge as edgeDistance } from './simBounds';
import { policeConnector, policeVehicleTick } from './police';
import { stepContraflow, stepRam } from './contraflow';
import { stepChase } from './chasedrive';
import { deliveryArrived, deliveryEnded, deliveryRate, hurryDriver, noDeliveries, tryDelivery } from './deliveries';
import { destConnector, rideBehaviour, rideStopStarted, rideTurnCallout, responderLeave, serviceBehaviour, serviceStopStarted } from './service';

/** Body length/width by shared vehicle class (src/shared/traffic.ts). */
const DIMS: Record<VehicleClass, [number, number]> & Record<string, [number, number]> = {
  sedan: [5.4, 2.0], hardtop: [5.3, 2.0], compact: [4.6, 1.8], wagon: [5.6, 2.0], taxi: [5.3, 2.0], police: [5.4, 2.0],
  bus: [12.0, 2.6], box_truck: [8.0, 2.5], step_van: [6.5, 2.3], garbage: [9.0, 2.5],
  // engine roster additions
  ambulance: [5.8, 2.1], fire_engine: [10.0, 2.5], ladder_truck: [14.0, 2.5], mail_truck: [5.6, 2.2], ice_cream: [6.0, 2.2],
  tow_truck: [6.8, 2.4], street_sweeper: [6.0, 2.4],
  motorcycle: [2.2, 0.8], police_motorcycle: [2.3, 0.9], bicycle: [1.8, 0.6],
  pickup: [5.3, 2.0], panel_van: [5.4, 2.0], // vehicles request 16 (spawned once src/shared/traffic.ts lists them)
};
/** vehicles request 16: in the class list yet? (the engine merge adds them alongside this) */
const HAS_WORK = (['pickup', 'panel_van'] as const).every((c) => (VEHICLE_CLASSES as readonly string[]).includes(c));
/** Sim-side spawn mix inside each driver kind (models are the vehicles workstream's job). */
export function pickClass(S: SimCore, kind: VehicleKind, arch?: ArchetypeRt): VehicleClass {
  if ((kind === 'service' || kind === 'emergency') && arch?.def.vclass) return arch.def.vclass as VehicleClass;
  const r = S.rng.next();
  if (kind === 'cab') return 'taxi';
  if (kind === 'bus') return 'bus';
  if (kind === 'truck') return S.minute < 9 * 60 && r < 0.12 ? 'garbage' : r < 0.68 ? 'box_truck' : 'step_van';
  if (HAS_WORK && r >= 0.92) return (r < 0.95 ? 'pickup' : 'panel_van') as VehicleClass; // ~3% pickups, ~5% panel vans of private traffic
  return r < 0.55 ? 'sedan' : r < 0.75 ? 'hardtop' : r < 0.87 ? 'wagon' : 'compact';
}
const tmp = [0, 0, 0, 0], tmp2 = [0, 0, 0, 0];
const B_MAX = 8; // emergency braking, m/s^2

// ------------------------------------------------------------------ helpers
export function linkOf(S: SimCore, l: number): Link { return S.net.g.links[l]; }

export function occInsertV(S: SimCore, v: Vehicle) { occInsert(S, v); }
export function occRemoveV(S: SimCore, v: Vehicle) { occRemove(S, v); }
export function chooseRouteFor(S: SimCore, v: Vehicle) { chooseRoute(S, v); }
function occInsert(S: SimCore, v: Vehicle) {
  const list = S.occ[v.link];
  if (!list.length) S.occDirty.push(v.link);
  let i = 0; while (i < list.length && list[i].s < v.s) i++;
  list.splice(i, 0, v);
}
function occRemove(S: SimCore, v: Vehicle) {
  const list = S.occ[v.link]; const i = list.indexOf(v); if (i >= 0) list.splice(i, 1);
}
// a wrong-way unit still in its own lane, before the run's path starts, is traffic there: lane changers see it
export function rebuildOcc(S: SimCore) {
  for (let k = 0; k < S.occDirty.length; k++) empty(S.occ[S.occDirty[k]]);
  empty(S.occDirty);
  for (let k = 0; k < S.vehicles.length; k++) { const v = S.vehicles[k]; if (v.state === 'contraflow' || v.state === 'ramming') continue; const list = S.occ[v.link]; if (!list.length) S.occDirty.push(v.link); list.push(v); } // (a wrong-way run is off the lane graph)
  // (insertion sort in place: the lists are a handful long, and Array.sort allocates a work buffer per call; the
  //  order is the same total order, by s then id)
  const dirty = S.occDirty;
  for (let k = 0; k < dirty.length; k++) {
    const L = S.occ[dirty[k]];
    for (let i = 1; i < L.length; i++) { const v = L[i]; let j = i - 1; while (j >= 0 && (L[j].s > v.s || (L[j].s === v.s && L[j].id > v.id))) { L[j + 1] = L[j]; j--; } L[j + 1] = v; }
  }
}

// ------------------------------------------------------------------ siren gutter run
/** Siren units run past queues in the empty parking lane: left kerb on one-way streets (traffic pulls to
 *  the right), right kerb on two-way streets. Returns lateral offset of the gutter from lane L's centre
 *  (signed, + = right), or 0 if this road has no parking lane or L is not the kerb-side lane. */
export function gutterLat(S: SimCore, L: Link): number {
  const R = S.net.g.roads[L.owner];
  if (L.kind !== LinkKind.Lane || R.flags & RoadFlag.Link || S.net.g.names[R.name] === '') return 0;
  const side = R.oneway !== 0 ? -1 : 1;
  const idx = side > 0 ? 0 : L.laneCount - 1;
  if (L.laneIndex !== idx || !(L.flags & (side > 0 ? LinkFlag.RightKerbRoom : LinkFlag.LeftKerbRoom))) return 0;
  return side * (L.width / 2 + 1.2);
}
export function gutterSideOf(S: SimCore, L: Link): number { return S.net.g.roads[L.owner].oneway !== 0 ? -1 : 1; }

/** The same place on a neighbouring lane: project the point at `s` on `from` onto `to` (lanes of different
 *  lengths near junctions don't map proportionally). */
const mapTmp = [0, 0, 0, 0];
function mapS(S: SimCore, from: number, s: number, to: number): number {
  const net = S.net;
  sampleAt(net.g.links[from].pts, net.cum[from], s, mapTmp);
  return Math.max(0, Math.min(net.len[to], projectOnPolyQ(net.g.links[to].pts, mapTmp[0], mapTmp[1]).s));
}

/** Point at arc distance d ahead (d<0: behind) of the vehicle's position along its path. */
function pathPoint(S: SimCore, v: Vehicle, d: number, out: number[]) {
  const net = S.net;
  let link = v.link, s = v.s + d;
  for (let k = 0; k < 3; k++) {
    if (s > net.len[link]) {
      const L = net.g.links[link];
      const nx = L.kind === LinkKind.Lane ? (link === v.link && v.next >= 0 ? v.next : L.next[0]) : L.next[0];
      if (nx === undefined || nx < 0) break;
      s -= net.len[link]; link = nx;
    } else if (s < 0) {
      if (link !== v.link || v.prevLink < 0) break;
      link = v.prevLink; s += net.len[link];
    } else break;
  }
  const cl = Math.max(0, Math.min(net.len[link], s));
  sampleAt(net.g.links[link].pts, net.cum[link], cl, out);
  const extra = s - cl; out[0] += out[2] * extra; out[1] += out[3] * extra;
}

/** World position of a vehicle (centre of the chord between its axles), including lateral offset and lane-change blend. */
export function placeVehicle(S: SimCore, v: Vehicle) {
  const net = S.net;
  const ax = v.len * 0.35;
  pathPoint(S, v, ax, tmp); const fx0 = tmp[0], fz0 = tmp[1];
  pathPoint(S, v, -ax, tmp2);
  let dx = fx0 - tmp2[0], dz = fz0 - tmp2[1]; const dl = hyp(dx, dz) || 1; dx /= dl; dz /= dl;
  let x = (fx0 + tmp2[0]) / 2 - dz * v.lat, z = (fz0 + tmp2[1]) / 2 + dx * v.lat;
  // a bus or truck through a turn: its chord centre cuts well inside the curve (0.5 m on a 12 m bus), over the kerb of
  // an island the turn's path skirts (Flatiron); keep the body's centre on the path, the axles still set its heading
  // (blended in over the turn, none at either end: at the line the body still lines up with the lanes beside it)
  if (v.len > LONG && net.g.links[v.link].kind !== LinkKind.Lane) { const w = Math.sin(Math.PI * Math.max(0, Math.min(1, v.s / net.len[v.link]))); if (w > 0.01) { pathPoint(S, v, 0, tmp); x += (tmp[0] - dz * v.lat - x) * w; z += (tmp[1] + dx * v.lat - z) * w; } }
  if (v.lcT < 1 && v.lcFrom >= 0) {
    sampleAt(net.g.links[v.lcFrom].pts, net.cum[v.lcFrom], mapS(S, v.link, v.s, v.lcFrom), tmp2);
    sampleAt(net.g.links[v.link].pts, net.cum[v.link], v.s, tmp);
    const e = v.lcT * v.lcT * (3 - 2 * v.lcT);
    x = tmp2[0] + (tmp[0] - tmp2[0]) * e; z = tmp2[1] + (tmp[1] - tmp2[1]) * e;
    const over = v.s - net.len[v.link]; if (over > 0) { x += dx * over; z += dz * over; } // (an exit lane, on past its end to the map's edge)
  }
  v.x = x; v.z = z; v.yaw = Math.atan2(-dx, -dz) + (v.state === 'roadblock' ? Math.PI / 2 : 0);
}

/** Is this walker still one to wait for, where my path crosses the crosswalk at x,z? Not once they're past the fender and walking on away from it. */
function inFront(p: { x: number; z: number; yaw: number; v: number }, x: number, z: number, r: number): boolean {
  const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz); if (d >= r) return false;
  return d < 2.1 || p.v < 0.5 || -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz < d * 0.7;
}
/** Connector chosen by default from a lane: matching turn, else straight, else first. */
function defaultConn(S: SimCore, lane: number, turn: number): number {
  const L = linkOf(S, lane);
  let best = L.next[0], bs = -1;
  for (const c of L.next) {
    const C = linkOf(S, c); let sc = C.turn === turn ? 3 : C.turn === Turn.Straight ? 2 : 1;
    if (S.closedRoads.has(linkOf(S, C.next[0]).owner)) sc -= 2; if (S.net.deadTurns.has(c)) sc -= 2.5;
    if (sc > bs) { bs = sc; best = c; }
  }
  return best;
}

function chooseRoute(S: SimCore, v: Vehicle) {
  const L = linkOf(S, v.link);
  if (L.kind !== LinkKind.Lane || !L.next.length) { v.next = -1; v.want = -1; return; } // (an exit lane off the annex edge: straight on and out)
  if (v.dest && !v.cop) {
    const cn = destConnector(S, v);
    if (cn >= 0) { v.want = cn; v.next = S.srcLane[cn] === v.link ? cn : defaultConn(S, v.link, linkOf(S, cn).turn); rideTurnCallout(S, v); return; }
  }
  if (v.cop && v.cop.mode !== 'idle') {
    const cn = policeConnector(S, v);
    if (cn >= 0) { v.want = cn; v.next = S.srcLane[cn] === v.link ? cn : defaultConn(S, v.link, linkOf(S, cn).turn); return; }
  }
  const grp = S.net.groups.get(L.group)!;
  const opts: number[] = [], w: number[] = [];
  let total = 0;
  for (const lane of grp) for (const c of linkOf(S, lane).next) {
    const C = linkOf(S, c);
    let p = C.turn === Turn.Straight ? 0.7 : 0.15;
    if (v.kind === 'bus') p = (C.turn === Turn.Straight ? 0.97 : 0.015) * (linkOf(S, C.next[0]).laneIndex === 0 ? 6 : 1);
    // spread straight choices over the lanes; small preference for keeping the current lane
    p /= C.turn === Turn.Straight ? grp.length : 1;
    if (lane === v.link) p *= 1.6;
    if (S.closedRoads.has(linkOf(S, C.next[0]).owner)) p *= 0.001; if (S.net.deadTurns.has(c)) p *= 1e-6;
    opts.push(c); w.push(p); total += p;
  }
  let r = S.rng.next() * total, pick = opts[0];
  for (let i = 0; i < opts.length; i++) { r -= w[i]; if (r <= 0) { pick = opts[i]; break; } }
  v.want = pick;
  v.next = S.srcLane[pick] === v.link ? pick : defaultConn(S, v.link, linkOf(S, pick).turn);
}

// ------------------------------------------------------------------ spawning
/**
 * Density-targeted placement (VISUAL_BAR "Life"). The budget is spread at a target density per metre of
 * lane around the focus, not over a fixed ring: the radius R is where the lane-metres within it hold the
 * budget at FILL, so a dense part of town (Herald Square has 2.5 km of lane within 120 m) gets a smaller,
 * fuller disc and a smaller budget (phones) shrinks the disc, not the street. Spawns go into 20 m bands
 * that are below target: at the rim (0.55 R–R) where they can't be seen arriving, and anywhere beyond 30 m
 * that the camera isn't looking (`setView`), so the near field doesn't wait for traffic to drive in.
 */
const FILL = 0.065; // vehicles per lane-metre at full density (about one per 15 m of every lane; denser gridlocks Herald Square at rush hour)
const BAND = 20;
/** daytime share of the fill by road kind: avenues fuller, side streets lighter (the total budget is the same) */
const AVENUE_DAY = 1.45, STREET_DAY = 0.8;
interface Field { x: number; z: number; R: number; lanes: number[]; laneM: Float32Array }
let field: Field | null = null;
function vehicleField(S: SimCore): Field {
  const f = S.focus;
  if (field && field.lanes.length && hyp(field.x - f.x, field.z - f.z) < 12 && (field as any).net === S.net && (field as any).max === S.maxVehicles) return field;
  const net = S.net, RMAX = 320;
  const lanes = [...net.lanesNear(f.x, f.z, RMAX, new Set())].filter((l) => net.g.links[l].kind === LinkKind.Lane);
  const nb = Math.ceil(RMAX / BAND), laneM = new Float32Array(nb);
  for (const l of lanes) {
    const p = net.g.links[l].pts;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const mx = (p[k] + p[k + 2]) / 2, mz = (p[k + 1] + p[k + 3]) / 2, b = Math.floor(hyp(mx - f.x, mz - f.z) / BAND);
      if (b < nb) laneM[b] += hyp(p[k + 2] - p[k], p[k + 3] - p[k + 1]);
    }
  }
  let cum = 0, R = RMAX;
  for (let b = 0; b < nb; b++) { cum += laneM[b]; if (cum * FILL >= S.maxVehicles) { R = (b + 1) * BAND; break; } }
  R = Math.max(110, Math.min(RMAX, R));
  field = { x: f.x, z: f.z, R, lanes, laneM };
  (field as any).net = S.net; (field as any).max = S.maxVehicles;
  return field;
}
/** Is (x,z) outside the camera's view cone (or no view given → false)? */
function outOfView(S: SimCore, x: number, z: number): boolean { return hiddenSpawn(S, x, z, 30); }

/** Empty, and going home: about one empty cab in ten, one in three while the day men hand over to the night men (15:30-17:00),
 *  one in five in the small hours. (By id, no draw from S.rng.) */
export function goingHome(S: SimCore, v: Vehicle): boolean {
  if (v.kind !== 'cab' || v.fare || v.hail || v.ride) return false; const m = S.minute, h = Math.sin(v.id * 12.9898) * 43758.5453;
  return h - Math.floor(h) < (m >= 930 && m < 1020 ? 0.34 : m >= 60 && m < 330 ? 0.2 : 0.1);
}
/** Would a car coming into this lane at s find its first light green? Cars from beyond the picture came down with the wave, like everybody;
 *  dropped in at any moment they stood at the first red, and the next street's group with them. */
function onTheWave(S: SimCore, lane: number, s: number): boolean {
  const L = S.net.g.links[lane]; if (!L.next.length || !S.net.isSignal(L.endJ)) return true;
  const t = S.t + (S.net.len[lane] - s) / (L.speed * 0.85); return S.net.laneSignal(lane, t) === Sig.Green && S.net.laneSignal(lane, t + 2) === Sig.Green;
}
export function spawnVehicles(S: SimCore, budget: number, full: boolean) {
  const { net } = S;
  const F = vehicleField(S), R = F.R;
  S.ringV[0] = R * 0.55; S.ringV[1] = R;
  const dens = Math.max(vehDensity(S.minute), districtLift(S).veh) * S.thin * (S.weather === 'rain' ? 0.85 : 1);
  const target = Math.round(S.maxVehicles * dens);
  let n = S.vehicles.length;
  if (n >= target || !F.lanes.length) return;
  // current occupancy per band
  const nb = F.laneM.length, occ = new Float32Array(nb);
  for (const v of S.vehicles) { const b = Math.floor(hyp(v.x - S.focus.x, v.z - S.focus.z) / BAND); if (b < nb) occ[b]++; }
  const rho = FILL * dens;
  for (let tries = 0; n < target && tries < budget * 6 && budget > 0; tries++) {
    const lane = F.lanes[S.rng.int(F.lanes.length)];
    const L = net.g.links[lane], len = net.len[lane];
    if (len < 16) continue;
    const s = S.rng.range(6, len - 9);
    sampleAt(L.pts, net.cum[lane], s, tmp);
    const d = hyp(tmp[0] - S.focus.x, tmp[1] - S.focus.z);
    if (d > R) continue;
    if (!full && !onTheWave(S, lane, s)) continue;
    if (!full && d < R * 0.55 && !outOfView(S, tmp[0], tmp[1])) continue;
    if (!full && S.view && !outOfView(S, tmp[0], tmp[1]) && d < S.view.fade) continue; // in view: never inside the fade distance
    const b = Math.floor(d / BAND);
    const vw = viewWeight(S, tmp[0], tmp[1]);
    if (occ[b] >= F.laneM[b] * rho * vw * 2) continue; // (loose: the per-block cap below spreads them)
    // and per block: a ring's share mustn't all go to one queued street while the next avenue stands empty
    {
      const lanes = net.groups.get(L.group) ?? [lane];
      let n = 0, m = 0; for (const l of lanes) { n += S.occ[l].length; m += net.len[l]; }
      // by day the avenues carry the city (1974 Fifth and Broadway jammed; the side streets lighter)
      const roadF = S.minute >= 7 * 60 && S.minute < 19 * 60 ? (net.isAvenue(L.owner) ? AVENUE_DAY : STREET_DAY) : 1;
      if (n >= m * rho * vw * 1.1 * roadF) continue;
    }
    if (S.march && S.closedRoads.has(L.owner)) continue;
    if (S.densityHook && S.rng.next() > S.densityHook(tmp[0], tmp[1], 'vehicle')) continue;
    const road = net.g.roads[L.owner];
    const arch = S.reg.pick((a) => a.behaviour === 'driver' && (a.vehicle !== 'bus' || (road.flags & RoadFlag.BusRoute) !== 0), tmp[0], tmp[1], S.minute, S.rng.next());
    if (!arch) continue;
    const kind = arch.vehicle!;
    // the city thickens toward the playable edge (BOUNDARIES layer 3): spawn acceptance ramps up
    const ramp = Math.max(0, Math.min(1, 1 - edgeDistanceCoarse(tmp[0], tmp[1], edgeDistance) / EDGE.RAMP));
    if (!full && S.rng.next() > 0.45 + 0.55 * ramp) continue;
    const vclass = pickClass(S, kind, arch);
    const [vl] = DIMS[vclass];
    if (kind === 'bus' && L.laneIndex !== 0 && L.laneCount > 2) continue;
    // free space on the lane
    let ok = true;
    for (const o of S.occ[lane]) if (Math.abs(o.s - s) < (o.len + vl) / 2 + 6) { ok = false; break; }
    if (ok) for (const o of S.vehicles) if (hyp(o.x - tmp[0], o.z - tmp[1]) < (o.len + vl) / 2 + 3) { ok = false; break; }
    // nobody in the roadway there (jaywalkers, people stepping to a cab)
    if (ok) S.pGrid.query(tmp[0], tmp[1], vl / 2 + 4, (i) => { const p = S.peds[i]; if (p && p.alive && p.onRoad && hyp(p.x - tmp[0], p.z - tmp[1]) < vl / 2 + 4) ok = false; });
    if (!ok) continue;
    const nv = makeVehicle(S, kind, vclass, arch, lane, s); nv.offDuty = goingHome(S, nv); n++; budget--; occ[b]++;
    S.stats.spawnedV++;
  }
}

/**
 * Traffic entering the map: lanes that start at the playable edge are fed at a steady rate (cars come in
 * from the city beyond), so blocks near the edge don't run empty when the ring around the focus is cut short.
 */
let edgeLanes: { net: unknown; lanes: number[] } | null = null;
export function feedEdgeLanes(S: SimCore, dt: number) {
  const net = S.net;
  if (!edgeLanes || edgeLanes.net !== net) {
    const lanes: number[] = [];
    // a through route cut off by the map edge: near the edge, and nothing comes straight on into it
    const straightIn = new Set<number>();
    net.g.links.forEach((c) => { if (c.kind !== LinkKind.Lane && c.turn === Turn.Straight && c.next.length) straightIn.add(c.next[0]); });
    for (const l of net.laneIds) { const p = net.g.links[l].pts; if (net.len[l] >= 20 && edgeDistance(p[0], p[1]) < 70 && !straightIn.has(l)) lanes.push(l); }
    edgeLanes = { net, lanes };
  }
  const target = Math.round(S.maxVehicles * Math.max(vehDensity(S.minute), districtLift(S).veh) * S.thin * (S.weather === 'rain' ? 0.85 : 1));
  if (S.vehicles.length >= target) return;
  const R = S.ringV[1], rho = 0.065 * Math.max(vehDensity(S.minute), districtLift(S).veh) * S.thin;
  for (const l of edgeLanes.lanes) {
    const L = net.g.links[l];
    sampleAt(L.pts, net.cum[l], 8, tmp);
    const d = hyp(tmp[0] - S.focus.x, tmp[1] - S.focus.z);
    if (d > R + 20 || !S.rng.chance(dt * 0.8) || !onTheWave(S, l, 8)) continue;
    if (S.view && !outOfView(S, tmp[0], tmp[1]) && d < S.view.fade) continue;
    const lanes = net.groups.get(L.group) ?? [l];
    let n = 0, m = 0; for (const q of lanes) { n += S.occ[q].length; m += net.len[q]; }
    if (n >= m * rho * viewWeight(S, tmp[0], tmp[1]) * 1.1) continue;
    if (S.occ[l].some((o) => o.s < 16) || S.vehicles.some((o) => hyp(o.x - tmp[0], o.z - tmp[1]) < 14)) continue; // clear of anyone (incl. lane-changers)
    const road = net.g.roads[L.owner];
    const arch = S.reg.pick((a) => a.behaviour === 'driver' && (a.vehicle !== 'bus' || (road.flags & RoadFlag.BusRoute) !== 0), tmp[0], tmp[1], S.minute, S.rng.next());
    if (!arch || (arch.vehicle === 'bus' && L.laneIndex !== 0 && L.laneCount > 2)) continue;
    const vclass = pickClass(S, arch.vehicle!, arch);
    makeVehicle(S, arch.vehicle!, vclass, arch, l, 8); S.stats.spawnedV++;
    if (S.vehicles.length >= target) return;
  }
}

/**
 * Budget-neutral view bias: with the pool full, now and then recycle a car far behind the camera (out of
 * sight, nothing special about it) so spawning can put it where the camera looks.
 */
export function cullBehindView(S: SimCore, dt: number) {
  const view = S.view; if (!view || !S.vehicles.length) return;
  const target = Math.round(S.maxVehicles * Math.max(vehDensity(S.minute), districtLift(S).veh) * S.thin);
  if (S.vehicles.length < target * 0.95 || !S.rng.chance(dt * 2)) return;
  const v = S.vehicles[S.rng.int(S.vehicles.length)];
  if (!v.alive || v.state !== 'drive' || v.cop || v.ride || v.dest || v.kind === 'bus' || v.lcT < 1) return;
  const dx = v.x - view.x, dz = v.z - view.z, d = hyp(dx, dz);
  if (d < 50 || (dx * view.dx + dz * view.dz) / d > -0.3) return;
  despawnVehicle(S, v); S.stats.despawnedV++;
}

/** Create and register a vehicle on a lane (ambient spawns, police, scripted). */
export function makeVehicle(S: SimCore, kind: VehicleKind, vclass: VehicleClass, arch: ArchetypeRt, lane: number, s: number): Vehicle {
  const L = S.net.g.links[lane];
  const [vl, vw] = DIMS[vclass];
  const ag = arch.aggression;
  const v: Vehicle = {
    id: S.nextId++, kind, vclass, lights: 0, arch, variant: S.rng.int(1 << 30), alive: true,
    link: lane, prevLink: -1, s, v: L.speed * 0.6, acc: 0, len: vl, wid: vw, next: -1, want: -1,
    v0f: (kind === 'bus' || kind === 'truck' ? 0.85 : 0.92 + 0.2 * ag) * S.rng.range(0.92, 1.08),
    T: kind === 'cab' ? 0.9 : kind === 'bus' ? 1.6 : 1.3 - 0.4 * ag, aMax: kind === 'bus' || kind === 'truck' ? 1.1 : 1.8 + ag * 0.6,
    bComf: 2.4, s0: kind === 'cab' ? 1.5 : 2.0,
    state: 'drive', dwell: 0, lat: 0, latTarget: 0, passable: false, lcFrom: -1, lcT: 1, lcCd: S.rng.range(0, 1),
    stopT: 0, waitT: 0, honkCd: S.rng.range(0, 4), greenWait: 0, force: false, pullT: 0, atLine: false, hailFrom: -1, laneWaitT: 0, slip: 0, pslip: 0, cop: null, owner: -1, kerb: 1, dest: null, ride: null, svcT: S.rng.range(10, 40), svcRole: '',
    x: 0, z: 0, yaw: 0, px: 0, pz: 0, pyaw: 0,
    offDuty: false, fare: kind === 'cab' && S.rng.chance(0.5), fareT: S.rng.range(30, 160), hail: null, stopAt: -1, stopLink: -1, stopKind: '',
    dpDone: kind !== 'truck' || !S.rng.chance(0.45), dvDone: false, busServed: -1, blockedBy: '', why: '', edgeD: 0, edgeT: -1, lodN: 0, lodT: 0, chase: undefined, scaredT: 0, jink: 0, jinkT: 0, _chain: undefined, // (every field up front: one shape)
  };
  if (vclass === 'ice_cream') v.v0f = 0.5;
  chooseRoute(S, v);
  placeVehicle(S, v); v.px = v.x; v.pz = v.z; v.pyaw = v.yaw;
  S.vehicles.push(v); occInsert(S, v);
  S.stats.spawnedV++;
  return v;
}

export function despawnVehicle(S: SimCore, v: Vehicle) {
  v.alive = false; occRemove(S, v);
  if (v.hail) { v.hail.claimedBy = -1; v.hail = null; }
  S.stats.despawnedV++;
}

// ------------------------------------------------------------------ junction permission
function vehiclesBeforePoint(S: SimCore, link: number, sPoint: number, margin: number): boolean {
  for (const w of S.occ[link]) if (w.s - w.len / 2 < sPoint + margin) return true;
  return false;
}

/** Free road (m) from the start of lane `out` to the first vehicle, looking through short lanes into the
 *  next junction when its light is green (a 3 m stub between two junctions must not hold a car in the box). */
function roomFrom(S: SimCore, out: number, eta = 0): number {
  const net = S.net;
  const first = S.occ[out][0], T = net.twins.get(out); let tw = Infinity;
  if (T !== undefined) for (let i = 0; i < T.length; i++) { const w = S.occ[T[i].link][0]; if (w && w.s - w.len / 2 < T[i].to) tw = Math.min(tw, w.s - w.len / 2); }
  if (first) return Math.min(tw, first.s - first.len / 2);
  if (tw < Infinity) return tw;
  const len = net.len[out];
  if (len > 14) return len;
  if (net.laneSignalAt(out, S) === Sig.Red || net.laneSignalAt(out, S) === Sig.Yellow) return len;
  { const then = net.laneSignal(out, S.t + eta); if (then === Sig.Red || then === Sig.Yellow) return len; } // (nor if it'll have turned by the time I'm there: they stood on a 3 m piece between two lights, across the crosswalk behind them)
  let best = 0;
  for (const c of net.g.links[out].next) {
    const fc = S.occ[c][0];
    if (fc) { best = Math.max(best, fc.s - fc.len / 2); continue; }
    const tl = net.g.links[c].next[0], ft = S.occ[tl][0];
    best = Math.max(best, net.len[c] + (ft ? ft.s - ft.len / 2 : net.len[tl]));
  }
  return len + best;
}

/** A siren unit coming out of the gutter waits for the car beside it at the line to go first. */
function gutterBlocked(S: SimCore, v: Vehicle): string {
  if (Math.abs(v.lat) < 0.6 || v.next < 0) return '';
  const net = S.net, L = net.g.links[v.link];
  for (const lane of net.groups.get(L.group)!) for (const w of S.occ[lane]) if (w !== v && w.v > 0.3 && net.len[lane] - w.s < w.len / 2 + 8 && Math.abs(w.s * (net.len[v.link] / net.len[lane]) - v.s) < (w.len + v.len) / 2 + 2) return 'gutterWait';
  for (const w of S.occ[v.next]) if (w.s - w.len / 2 < v.len + 2) return 'gutterWait';
  return '';
}

/** For a police car running a red with its siren: anything physically in the way inside the junction? */
function sirenBlocked(S: SimCore, v: Vehicle): string {
  const net = S.net, c = v.next;
  if (c < 0) return '';
  const gw = gutterBlocked(S, v); if (gw) return gw;
  const C = net.g.links[c];
  for (const cf of C.conflicts) if (vehiclesBeforePoint(S, cf.link, cf.sOther, v.wid + 1.0)) return 'conflict';
  // long vehicles swing wide: keep the neighbouring turn paths clear (either one long), and don't start a
  // turn with someone at the line in the next lane (the rear swings over them; lower id goes first)
  const long = v.len > LONG;
  for (const o of wideOf(S, c)) for (const w of S.occ[o]) if (long || w.len > LONG) return 'conflict';
  if (!v.cop?.siren && wideTail(S, c, long, v.wid)) return 'conflict';
  if (long && C.turn !== 0) {
    const L = net.g.links[v.link];
    for (const side of [L.left, L.right]) if (side >= 0) for (const w of S.occ[side]) {
      if (w !== v && w.state === 'drive' && net.len[side] - w.s < 8 && (w.len <= LONG || w.id < v.id)) return 'conflict';
    }
  }
  // physically clear: a siren unit doesn't wait for permission, so make sure no body is on its path (a car
  // whose nose is already over a stop line, someone queued at the line where the gutter swing passes)
  if (pathObstructed(S, v, c) || gutterTurnBlocked(S, v, c)) return 'box';
  // never into the junction without room to get all the way through it (a stopped tail in the box sits across the
  // next approach: Flatiron's lanes end 4 m apart); a gutter run past the exit's queue counts as room
  const out = C.next[0];
  if (out >= 0 && roomFrom(S, out) < v.len + 1.5 && !(gutterLat(S, net.g.links[out]) !== 0 && !S.parked?.occupied(out, 0, v.len + 6, gutterSideOf(S, net.g.links[out]) > 0 ? 1 : -1))) return 'box';
  for (const cf of C.conflicts) { // vehicles about to enter on green: let them clear first
    const src = S.srcLane[cf.link];
    for (const w of S.occ[src]) if (w.next === cf.link && net.len[src] - w.s < 12 && w.v > 2) return 'yield';
  }
  for (const cr of C.crossings) { const peds = S.onWalk.get(cr.walkEdge); if (peds?.length) { sampleAt(C.pts, net.cum[c], cr.s, tmp); for (const p of peds) if (inFront(p, tmp[0], tmp[1], 4.5)) return 'peds'; } }
  return '';
}

/** A move that keeps a siren unit's gutter line past the queue at the line: straight on, or turning toward the gutter's own side. */
function gutterKeep(turn: number, lat: number): boolean { return turn === Turn.Straight || (turn === Turn.Right && lat > 0) || (turn === Turn.Left && lat < 0); }

/** A siren unit leaving the gutter swings back across the lane: not while someone is at the line beside it (its rear would sweep over them). */
function gutterTurnBlocked(S: SimCore, v: Vehicle, c: number): boolean {
  if (Math.abs(v.lat) < 1 || gutterKeep(S.net.g.links[c].turn, v.lat)) return false; // straight on (or turning away on the gutter's own side) keeps the gutter line past them
  const len = S.net.len[v.link];
  for (const w of S.occ[v.link]) if (w !== v && len - w.s < w.len / 2 + 3 && Math.abs(w.s - v.s) < (w.len + v.len) / 2 + 1.5) return true;
  return false;
}

/** Any other vehicle's body within the swept path of connector c over its first 18 m (from the gutter offset)? */
/** (pathObstructed's sample points: a typed buffer, so pushing a double never boxes it or regrows a backing store) */
let obsPts = new Float64Array(256);
const obsCand: Vehicle[] = [];
/** sample points (x, z, dirx, dirz every 2 m) along the first 18 m of a connector, cached per network and connector */
const pathCaches = new WeakMap<object, Map<number, Float32Array>>();
function pathSamples(S: SimCore, c: number, full = false): Float32Array {
  let pathCache = pathCaches.get(S.net); if (!pathCache) pathCaches.set(S.net, pathCache = new Map());
  const key = full ? -1 - c : c;
  let a = pathCache.get(key); if (a) return a;
  const net = S.net, lenC = net.len[c], exit = net.g.links[c].next[0];
  // the turn (first 18 m); `full`: the whole connector and the first 8 m of the exit lane (siren units take
  // tight junctions fast, and their body is still swinging round as they straighten)
  const len = full ? lenC + (exit >= 0 ? Math.min(8, net.len[exit]) : 0) : Math.min(18, lenC);
  const out: number[] = [];
  for (let s = 0; s <= len; s += 2) {
    if (s <= lenC) sampleAt(net.g.links[c].pts, net.cum[c], Math.min(s, lenC), tmp); else sampleAt(net.g.links[exit].pts, net.cum[exit], s - lenC, tmp);
    out.push(tmp[0], tmp[1], tmp[2], tmp[3]);
  }
  a = Float32Array.from(out); pathCache.set(key, a); return a;
}
function pathObstructed(S: SimCore, v: Vehicle, c: number): boolean {
  const exit = S.net.g.links[c].next[0], P = pathSamples(S, c, !!v.cop?.siren);
  if (obsPts.length < P.length / 2) obsPts = new Float64Array(P.length);
  let np = 0;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let k = 0, s = 0; k < P.length; k += 4, s += 2) {
    // the offset decays over the first few metres of the connector
    const f = Math.max(0, 1 - s / 6), lat = v.lat * f;
    const px = P[k] - P[k + 3] * lat, pz = P[k + 1] + P[k + 2] * lat;
    obsPts[np++] = px; obsPts[np++] = pz;
    if (px < x0) x0 = px; if (px > x1) x1 = px; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
  }
  // the vehicles near the path, once
  empty(obsCand);
  GQ[0] = (x0 + x1) / 2; GQ[1] = (z0 + z1) / 2; GQ[2] = hyp(x1 - x0, z1 - z0) / 2 + 9;
  const G = S.vGrid, nc = G.cellsNearQ(laCells), gi = G.ids, gs = G.start, gcn = G.count;
  for (let ci = 0; ci < nc; ci++) { const hh = laCells[ci]; for (let cj = gs[hh], ce = cj + gcn[hh]; cj < ce; cj++) { // (a loop, not a query callback: no closure per call)
    const w = S.vehicles[gi[cj]];
    if (!w || w === v || !w.alive || w.link === c || (w.link === v.link && Math.abs(v.lat) < 1) || (w.link === exit && Math.abs(w.lat) < 0.5 && w.lcT >= 1)) continue; // in the gutter, the lane's queue is being passed, not followed; (the exit lane's queue is followed, unless pulled aside or mid lane change into the swing)
    // two at their lines, each waiting for the other's body to clear its path: the lower id goes first
    if (w.blockedBy === 'box' && w.v < 0.3 && w.id > v.id && S.net.g.links[w.link].kind === LinkKind.Lane && S.net.len[w.link] - w.s < w.len / 2 + 3 && S.net.len[w.link] - w.s > w.len / 2 - 1.5) continue; // (not one whose nose is out over its line already: a cab turned through a bus that stood 6 m into the junction)
    obsCand.push(w);
  } }
  for (const w of obsCand) {
    // distance from each sample point to w's axis segment
    const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), h = w.len / 2, r = (w.wid + v.wid) / 2 + 0.3;
    for (let k = 0; k < np; k += 2) {
      const rx = obsPts[k] - w.x, rz = obsPts[k + 1] - w.z;
      if (Math.abs(rx) > h + r || Math.abs(rz) > h + r) continue;
      const along = Math.max(-h, Math.min(h, rx * fx + rz * fz));
      if (hyp(rx - fx * along, rz - fz * along) < r) return true;
    }
  }
  return false;
}

/**
 * Wide-swing neighbours of connector c: other movements through the same junction whose paths pass within
 * 4.8 m but aren't conflicts. A bus or truck on a tight turn cuts across the chord (axles at ±0.35 len)
 * and its ends swing out, so long vehicles treat these as conflicts (cars side by side don't).
 */
const wideCache = new WeakMap<object, number[][]>();
function wideOf(S: SimCore, c: number): number[] {
  const net = S.net, g = net.g;
  let tab = wideCache.get(net);
  if (!tab) {
    tab = g.links.map(() => [] as number[]);
    const byJ = new Map<number, number[]>();
    g.links.forEach((L, i) => { if (L.kind !== LinkKind.Lane) { const a = byJ.get(L.startJ) ?? []; a.push(i); byJ.set(L.startJ, a); } });
    for (const list of byJ.values()) for (const a of list) for (const b of list) {
      if (a >= b || g.links[a].conflicts.some((q) => q.link === b)) continue;
      const pa = g.links[a].pts, pb = g.links[b].pts; let near = false;
      for (let i = 0; i < pa.length && !near; i += 2) for (let k = 0; k < pb.length; k += 2) if (hyp(pa[i] - pb[k], pa[i + 1] - pb[k + 1]) < 4.8) { near = true; break; }
      if (near) { tab[a].push(b); tab[b].push(a); }
    }
    wideCache.set(net, tab);
  }
  return tab[c];
}
const LONG = 7;
/** ...and (either one long, or both wide; never a siren unit) anyone who has just driven off the end of one of those paths: their tail is still over the box (a short
 *  stub lane after a diagonal's dual turn, Broadway at 23rd: a truck at s 0.1 of a 2.9 m lane sits right across the
 *  neighbouring turn) */
function wideTail(S: SimCore, c: number, long: boolean, wid: number): boolean {
  const net = S.net, a_o = wideOf(S, c);
  for (let i_o = 0; i_o < a_o.length; i_o++) {
    const O = net.g.links[a_o[i_o]], M = net.g.links[c]; if (O.turn === Turn.Straight && M.turn === Turn.Straight && O.startArm === M.startArm && Math.abs(net.len[a_o[i_o]] - net.len[c]) < 1.5) continue; // (straight on beside me, lane for lane)
    let nl = O.next[0] ?? -1, off = 0;
    for (let hop = 0; hop < 2 && nl >= 0; hop++) {
      for (let i_w = 0, a_w = S.occ[nl], w = a_w[0]; i_w < a_w.length; w = a_w[++i_w]) if ((long || w.len > LONG || (wid >= 2.2 && w.wid >= 2.2)) && off + w.s < w.len / 2 + 1) return true;
      off += net.len[nl]; if (off > 6) break; nl = net.g.links[nl].next[0] ?? -1;
    }
  }
  return false;
}

/** May vehicle v (on a lane, approaching its stop line) enter its chosen connector now? */
/** The exit lane is a stub shorter than the car, with the next street's light at its end (W 44th and W 46th between Broadway and Seventh): into it only if
 *  the way out of it is open when I get there. An ambulance stood on one across Broadway for two minutes, people on the crosswalk before it. */
function stubShut(S: SimCore, v: Vehicle, c: number, out: number): boolean {
  const net = S.net, O = net.g.links[out]; if (O.endJ < 0 || !net.isSignal(O.endJ) || !O.next.length) return false;
  const eta = net.len[c] / 5 + (v.v < 2 ? 2.5 : 1); if (!v.cop?.siren && (net.laneSignal(out, S.t + eta) !== Sig.Green || net.laneSignal(out, S.t + eta + 2.5) !== Sig.Green)) return true;
  let on = O.next[0]; for (const q of O.next) if (net.g.links[q].turn === Turn.Straight) on = q; const N = net.g.links[on];
  for (let i = 0; i < N.crossings.length; i++) {
    const peds = S.onWalk.get(N.crossings[i].walkEdge); if (!peds?.length) continue; sampleAt(N.pts, net.cum[on], N.crossings[i].s, tmp);
    for (let k = 0; k < peds.length; k++) if (inFront(peds[k], tmp[0], tmp[1], 4.5)) return true;
  }
  return false;
}

function canEnter(S: SimCore, v: Vehicle): string {
  const net = S.net, c = v.next;
  if (c < 0) return '';
  const C = net.g.links[c], out = C.next[0];
  if (v.cop?.siren) { const gw = gutterBlocked(S, v); if (gw) return gw; }
  // safety net for junctions whose geometry the build step's conflict zones miss: a body on my path
  if (pathObstructed(S, v, c) || gutterTurnBlocked(S, v, c)) return 'box';
  if (!v.force && net.len[out] < v.len && stubShut(S, v, c, out)) return 'box';
  // don't block the box: room on the exit lane (siren units go: traffic makes way for them)
  if (!v.force && (!v.cop?.siren || v.len > 7 && net.len[out] < v.len + 9)) { // (nor a fire truck where the street ahead is a stub shorter than it: its tail would stand in the crossing)
    let room = roomFrom(S, out, net.len[c] / 5 + (v.v < 2 ? 2.5 : 1));
// whoever is still crossing ahead of me on my way takes their share of it; behind one that's rolling I follow on across (waiting
    // at the line for each car to clear the junction let one through every 4.5 s of green, where a street manages one every 2)
    for (let i_w = 0, a_w = S.occ[c], w = a_w[0]; i_w < a_w.length; w = a_w[++i_w]) if (w !== v) room = w.v < 1.5 ? Math.min(room, -1) : room - w.len - 2;
    if (room < v.len + 1.5 && !((S.occ[out][0]?.v ?? 0) >= 3 || (v.waitT > 15 && (S.occ[out][0]?.v ?? 0) >= 1.5 && room >= 4))) return 'box'; // (a long wait behind a queue that's moving: a start of room is enough; a bus never gets a whole bus-length)
  }
  // conflicting movements already in the junction
  for (let i_cf = 0, a_cf = C.conflicts, cf = a_cf[0]; i_cf < a_cf.length; cf = a_cf[++i_cf]) if (vehiclesBeforePoint(S, cf.link, cf.sOther, v.wid + 1.0)) return 'conflict';
  // long vehicles swing wide: keep the neighbouring turn paths clear (either one long), and don't start a
  // turn with someone at the line in the next lane (the rear swings over them; lower id goes first)
  const long = v.len > LONG;
  for (let i_o = 0, a_o = wideOf(S, c), o = a_o[0]; i_o < a_o.length; o = a_o[++i_o]) for (let i_w = 0, a_w = S.occ[o], w = a_w[0]; i_w < a_w.length; w = a_w[++i_w]) if (long || w.len > LONG) { const O = net.g.links[o]; if (C.turn === Turn.Straight && O.turn === Turn.Straight && O.startArm === C.startArm) continue; return 'conflict'; } // (both straight on, side by side: neither swings)
  if (!v.cop?.siren && wideTail(S, c, long, v.wid)) return 'conflict';
  if (long && C.turn !== 0) {
    const L = net.g.links[v.link];
    for (const side of [L.left, L.right]) if (side >= 0) for (let i_w = 0, a_w = S.occ[side], w = a_w[0]; i_w < a_w.length; w = a_w[++i_w]) {
      if (w !== v && w.state === 'drive' && net.len[side] - w.s < 8 && (w.len <= LONG || w.id < v.id)) return 'conflict';
    }
  }
  // merges within one approach (lanes funnelling into fewer): zipper. Whoever is nearer the line goes first;
  // a tie goes to the lower id, so two cars never wait for each other
  if (!v.force && !v.cop?.siren) {
    const dMe = net.len[v.link] - v.s - v.len / 2;
    for (let i_cf = 0, a_cf = C.conflicts, cf = a_cf[0]; i_cf < a_cf.length; cf = a_cf[++i_cf]) {
      const O = net.g.links[cf.link]; if (O.startArm !== C.startArm || O.startJ !== C.startJ) continue;
      const src = S.srcLane[cf.link]; if (src === v.link || src < 0) continue;
      for (let i_w = 0, a_w = S.occ[src], w = a_w[0]; i_w < a_w.length; w = a_w[++i_w]) {
        if (w.next !== cf.link) continue;
        const dW = net.len[src] - w.s - w.len / 2;
        if (dW < 3 && (dW < dMe - 0.5 || (Math.abs(dW - dMe) <= 0.5 && w.id < v.id))) return 'merge';
      }
    }
  }
  // pedestrians on crosswalks this connector crosses
  for (let i_cr = 0, a_cr = C.crossings, cr = a_cr[0]; i_cr < a_cr.length; cr = a_cr[++i_cr]) {
    const peds = S.onWalk.get(cr.walkEdge);
    if (!peds?.length) continue;
    sampleAt(C.pts, net.cum[c], cr.s, tmp);
    for (let i_p = 0, a_p = peds, p = a_p[0]; i_p < a_p.length; p = a_p[++i_p]) if (inFront(p, tmp[0], tmp[1], 4.5)) return 'peds';
  }
  // yield to approaching higher-priority movements (permissive left turns, unsignalized junctions)
  if (!v.force && !v.cop?.siren) for (let i_cf = 0, a_cf = C.conflicts, cf = a_cf[0]; i_cf < a_cf.length; cf = a_cf[++i_cf]) {
    const O = net.g.links[cf.link];
    const allWay = net.dark.has(C.owner); // brownout: every approach is equal, first stopped goes first
    if (!allWay && O.prio < C.prio) continue;
    const src = S.srcLane[cf.link];
    const sig = net.laneSignalAt(src, S);
    if (sig === Sig.Red) continue;
    for (let i_w = 0, a_w = S.occ[src], w = a_w[0]; i_w < a_w.length; w = a_w[++i_w]) {
      if (w.next !== cf.link || w.state !== 'drive') continue;
      // only defer to a vehicle that is moving or free to go; yielding to someone who is itself held deadlocks
      if (w.v < 1 && w.blockedBy !== '') continue;
      const dEnd = net.len[src] - w.s;
      const tta = dEnd / Math.max(w.v, 0.5);
      if (tta > 4 || dEnd > 45) continue;
      if (allWay && !w.atLine) continue; // at a dead signal only vehicles that have stopped count
      if ((!allWay && O.prio > C.prio) || w.waitT > v.waitT + 0.01 || (Math.abs(w.waitT - v.waitT) <= 0.01 && w.id < v.id)) return 'yield';
    }
  }
  return '';
}

/** Rear-most vehicle on a link, including vehicles still blending out of it after a lane change. */
function firstOn(S: SimCore, link: number): { s: number; len: number; v: number; passable: boolean } | null {
  // (the rear-most one in the way: a cab stopped at the kerb is passed, and mustn't hide the bus queued behind it)
  let best: { s: number; len: number; v: number; passable: boolean } | null = S.occ[link].find((w) => !w.passable) ?? S.occ[link][0] ?? null;
  for (const w of S.lcList) if (w.lcFrom === link && w.lcT < 0.8) {
    const ws = w.s * (S.net.len[link] / S.net.len[w.link]);
    if (!best || ws < best.s) best = { s: ws, len: w.len, v: w.v, passable: false };
  }
  // (two streets that start on top of each other, Broadway and Fifth past 24th: whoever still stands across both starts is in the way of both)
  const T = S.net.twins.get(link); if (T !== undefined) for (let i = 0; i < T.length; i++) { const l = S.occ[T[i].link]; for (let k = 0; k < l.length; k++) { const w = l[k]; if (w.s - w.len / 2 > T[i].to) break; if (!best || w.s < best.s) best = { s: w.s, len: w.len, v: w.v, passable: false }; } }
  return best;
}

// ------------------------------------------------------------------ IDM
/** IDM acceleration toward free speed YA[0] behind the obstacle in `obs`, written back to YA[0] (numbers in and out
 *  through scratch, not arguments/return: those are boxed when the call isn't inlined) */
function idmQ(v: Vehicle, obs: Obs) { YA[0] = idm(v, YA[0], obs.gap, obs.vl); }
function idm(v: Vehicle, v0: number, gap: number, vLead: number): number {
  const free = 1 - Math.pow(Math.max(v.v, 0) / Math.max(v0, 0.1), 4);
  if (gap === Infinity) return v.aMax * free;
  const ss = v.s0 + Math.max(0, v.v * v.T + (v.v * (v.v - vLead)) / (2 * Math.sqrt(v.aMax * v.bComf)));
  const g = Math.max(gap, 0.05);
  return v.aMax * (free - (ss / g) * (ss / g));
}

export interface Obs { gap: number; vl: number; why: string; hard: number }

/** Walks the path ahead and returns the most constraining obstacle(s); also returns hard stop limit (s on current link). */
/** lookAhead's nearest obstacle so far: the closest gap (ties: the slower one) */
function consider(out: Obs, gap: number, vl: number, why: string) { if (gap < out.gap || (gap === out.gap && vl < out.vl)) { out.gap = gap; out.vl = vl; out.why = why; } }
const squeezes = (v: Vehicle, w: Vehicle, lat: number) => w.lat - w.wid / 2 - (lat + v.wid / 2) > 0.15;
const laCells: number[] = [];
export function lookAhead(S: SimCore, v: Vehicle, out: Obs) {
  const net = S.net;
  out.gap = Infinity; out.vl = 0; out.why = ''; out.hard = Infinity;
  const L = net.g.links[v.link], len = net.len[v.link];
  // same link leader
  const list = S.occ[v.link];
  let passSlow = Infinity, passing = 0;
  // (a car goes by with room to spare; a van, a truck or a bus keeps close to the far edge and creeps past with a hand's breadth or two, if it fits)
  const wide = v.wid > 2.1, passLat = -Math.max(0, L.width / 2 - v.wid / 2 - (wide ? 0.1 : 0.5));
  for (let k = 0; k < list.length; k++) { const w = list[k]; if (w.passable && w !== v && w.s - v.s > -(w.len + v.len) / 2 - 1.5 && w.s - v.s < 30 && (!wide || squeezes(v, w, passLat))) passing = passLat; }
  const gutter = !!v.cop?.siren && L.kind === LinkKind.Lane && Math.abs(v.lat) > L.width / 2;
  let firstAhead = Infinity;
  for (let k = 0; k < list.length; k++) { const w = list[k]; if (!(w !== v && w.s > v.s)) continue;
    // (by bumper gap, not centre: a 12 m bus's tail can be nearer than a car's whose centre is nearer)
    if (w.s - firstAhead > 8) break;
    if (gutter && Math.abs(w.lat - v.lat) > (w.wid + v.wid) / 2 + 0.3) continue; // in the gutter: lane traffic isn't in the way
    if (w.passable && (!wide || squeezes(v, w, passLat))) {
      if (w.s - v.s < 30) { passing = passLat; if (v.lat <= passLat + (wide ? 0.05 : 0.1)) { if (w.s - v.s < 16) passSlow = wide ? 1.6 : 3; continue; } }
    }
    consider(out, w.s - v.s - (w.len + v.len) / 2, w.v, w.state === 'drive' ? 'queue' : w.state);
    out.hard = Math.min(out.hard, w.s - (w.len + v.len) / 2 - 0.3);
    if (firstAhead === Infinity) firstAhead = w.s;
  }
  if (v.cop?.siren && v.state === 'drive') {
    // siren: take the gutter when anything slow is ahead in this lane (stay there to the end of the lane)
    const gl = gutterLat(S, L);
    if (gl !== 0 && L.kind === LinkKind.Lane) {
      let slowAhead = gutter;
      for (let k = 0; k < list.length; k++) { const w = list[k]; if (w !== v && w.s > v.s && w.s - v.s < 70 && w.v < 6 && Math.abs(w.lat - v.lat) < 1.5) slowAhead = true; }
      if (slowAhead && (gutter || !S.parked?.occupied(v.link, v.s - v.len, len, gl > 0 ? 1 : -1))) v.latTarget = gl; // the gutter must be clear of parked cars to the end of the block
    } else if (L.kind !== LinkKind.Lane) v.latTarget = L.turn === Turn.Straight && v.s < v.len / 2 + 2 ? v.lat : 0; // straight on: keep the gutter line until the rear is past the queue head's nose
  } else if (passing < 0) v.latTarget = passing;
  else if (v.jink && v.state === 'drive') { if (v.jinkT! > S.t && L.kind === LinkKind.Lane) v.latTarget = v.jink * Math.max(0, L.width / 2 - v.wid / 2 - 0.15); else { v.jink = 0; v.latTarget = 0; } }
  else if (v.state === 'drive' && v.latTarget < 0) v.latTarget = 0;
  if (passSlow < Infinity && v.v > passSlow) consider(out, Math.max(4, v.v * 2), passSlow, 'passing');
  // while blending out of a lane, its vehicles ahead still matter
  if (v.lcT < 0.8 && v.lcFrom >= 0) {
    const ms = mapS(S, v.link, v.s, v.lcFrom);
    const lf = S.occ[v.lcFrom];
    for (let k = 0; k < lf.length; k++) { const w = lf[k]; if (w.s > ms) { const past = w.v < 0.5 ? 1.2 + 5 * Math.max(0, (v.lcT - 0.4) / 0.3) : 0; /* (nosing out round someone standing: right up to them, and by once it's far enough over) */ consider(out, w.s - ms - (w.len + v.len) / 2 + past, w.v, 'queue'); if (v.lcT < 0.66) out.hard = Math.min(out.hard, mapS(S, v.lcFrom, Math.max(0, w.s - (w.len + v.len) / 2 - 0.3), v.link)); break; } }
  }
  // vehicles still blending out of this lane (lane change in progress) remain obstacles here
  for (let k = 0; k < S.lcList.length; k++) { const w = S.lcList[k]; if (!(w !== v && w.lcT < 0.8 && (w.lcFrom === v.link || (v.lcT < 0.8 && w.lcFrom >= 0 && w.lcFrom === v.lcFrom)))) continue; // (or out of the lane I'm leaving too, to its other side)
    const ws = mapS(S, w.link, w.s, v.link);
    if (ws > v.s) { consider(out, ws - v.s - (w.len + v.len) / 2, w.v, 'queue'); out.hard = Math.min(out.hard, ws - (w.len + v.len) / 2 - 0.3); }
  }
  // out in the parking lane (pulled in to the kerb, gutter run): the parked cars there are in the way
  if (L.kind === LinkKind.Lane && Math.abs(v.lat) + v.wid / 2 > L.width / 2 + 0.3 && S.parked) { // its body reaches into the parking lane
    const rear = S.parked.nextAhead(v.link, v.s - v.len / 2, v.lat > 0 ? 1 : -1);
    if (rear < Infinity) { consider(out, rear - v.s - v.len / 2 - 0.5, 0, 'parked'); out.hard = Math.min(out.hard, rear - v.len / 2 - 0.3); }
  }
  // lane blocks
  for (let k = 0; k < S.blocks.length; k++) { const b = S.blocks[k]; if (b.link === v.link && b.s > v.s) { consider(out, b.s - v.s - v.len / 2 - 1, 0, 'blocked'); out.hard = Math.min(out.hard, b.s - v.len / 2 - 1); } }
  // curb / bus stop target
  if (v.stopLink === v.link && v.stopAt > v.s - 0.5) consider(out, v.stopAt - v.s + v.s0, 0, 'stopping');
  // a called cab beside its place but a lane out: slows and waits for a gap to get over, for a while, rather than go round the block
  if (v.ride && v.ride.phase === 'pickup' && v.stopLink >= 0 && v.stopLink !== v.link && v.laneWaitT < 25 && L.kind === LinkKind.Lane && S.net.g.links[v.stopLink].group === L.group) {
    const at = mapS(S, v.stopLink, v.stopAt, v.link) - 9; if (at > v.s - 4) { consider(out, Math.max(0.1, at - v.s + v.s0), 0, 'stopping'); if (v.v < 0.3) v.laneWaitT += 1 / 30; }
  }
  if (L.kind === LinkKind.Lane) laJunction(S, v, out); else laConnector(S, v, out);
  laCorridor(S, v, out);
}

/** lookAhead, on a lane: the signal, the junction ahead and the queue on the far side (split out: each piece optimizes and deopts on its own) */
function laJunction(S: SimCore, v: Vehicle, out: Obs) {
  const net = S.net, L = net.g.links[v.link], len = net.len[v.link];
  const reach = Math.max(35, v.v * 5 + 15);
  const dEnd = len - v.s;
  const stopS = len - v.len / 2 - 0.4;
  let must = '';
  const sig = net.laneSignalAt(v.link, S);
  const siren = !!v.cop?.siren;
  if ((siren || v.scaredT > S.t) && (sig === Sig.Red || sig === Sig.Yellow)) {
    // emergency: crawl up to the line and go only when no crossing traffic or pedestrians are in the way
    // (a virtual leader a little ahead moving at crawl speed: slows to ~4 m/s through the junction, never stops it)
    if (dEnd < 25) { const c = sirenBlocked(S, v); if (c) must = c; else consider(out, Math.max(4, v.v * 1.5 + 2), 4.0, 'siren'); }
  } else if (sig === Sig.Red) must = 'red';
  else if (sig === Sig.Yellow && dEnd - v.len / 2 > (v.v * v.v) / (2 * 3.5) + 1) must = 'red';
  // routed vehicles hold at the line until they've merged into the lane for their turn (25 s at most)
  if (!must && (v.dest || (v.cop && (!v.cop.siren || (v.cop.quiet && !v.cop.flee) || (v.cop.mode === 'goto' && !v.cop.arrived && v.want >= 0 && net.g.links[v.want].turn !== Turn.Straight)) && v.cop.mode !== 'idle')) && v.want >= 0 && v.s > v.len / 2 + 1 && S.srcLane[v.want] !== v.link && dEnd < 15 && v.laneWaitT < (v.cop?.quiet ? 90 : siren ? 12 : 25)
    && net.g.links[S.srcLane[v.want]].group === L.group) { must = 'laneWait'; if (v.v < 0.3) v.laneWaitT += 1 / 30; }
  if (net.dark.has(L.endJ)) { // dead signal = all-way stop: come to a full stop at the line first
    if (dEnd - v.len / 2 < 3 && v.v < 0.3) v.atLine = true;
    if (!v.atLine) must = 'stopSign';
  }
  // a siren unit waiting to cross: civilians whose movement crosses it hold at the line (if they can still stop)
  if (!must && !siren && v.next >= 0 && S.sirenWant.size && dEnd - v.len / 2 > (v.v * v.v) / (2 * 4.5) + 0.5) {
    for (let i_cf = 0, a_cf = net.g.links[v.next].conflicts, cf = a_cf[0]; i_cf < a_cf.length; cf = a_cf[++i_cf]) if (S.sirenWant.has(cf.link)) { must = 'siren'; break; }
  }
  if (!must && L.next.length && dEnd < Math.max(18, (v.v * v.v) / (2 * v.bComf) + 10)) must = canEnter(S, v);
  if (must && !L.next.length && dEnd < v.len / 2) must = ''; // over the line of an exit lane already: carry on out
  if (must) {
    consider(out, dEnd - v.len / 2 - 0.4, 0, must);
    out.hard = Math.min(out.hard, Math.max(stopS, v.s));
    v.blockedBy = must;
  } else v.blockedBy = '';
  // look through the connector and onto the exit lane
  if (v.next >= 0 && dEnd < reach) {
    // someone turning off another way out of this lane, their tail still in it (a bus held by people on the crosswalk: a cab ran up into it)
    const ways = L.next; if (ways.length > 1) for (let i = 0; i < ways.length; i++) { if (ways[i] === v.next) continue; const l = S.occ[ways[i]]; if (l.length) { const w = l[0]; if (w.s < w.len / 2 + 0.3) consider(out, dEnd + w.s - (w.len + v.len) / 2, w.v, 'queue'); } }
    let off = dEnd;
    const c = v.next, cl = net.len[c];
    const lc = S.occ[c];
    if (lc.length) { const w = lc[0]; consider(out, off + w.s - (w.len + v.len) / 2, w.v, 'queue'); }
    else {
      off += cl;
      const w = firstOn(S, net.g.links[c].next[0]);
      if (w && off < reach && !w.passable) consider(out, off + w.s - (w.len + v.len) / 2, w.v, 'queue');
    }
  }
}

/** lookAhead, on a connector: the exit lane's queue and people on the crossings */
function laConnector(S: SimCore, v: Vehicle, out: Obs) {
  const net = S.net, L = net.g.links[v.link], len = net.len[v.link];
  // on a connector: exit lane
  const w = firstOn(S, L.next[0]);
  if (w && !w.passable) consider(out, len - v.s + w.s - (w.len + v.len) / 2, w.v, 'queue');
  // pedestrians at crossing points ahead (they may have stepped out after we entered)
  for (let i_cr = 0, a_cr = L.crossings, cr = a_cr[0]; i_cr < a_cr.length; cr = a_cr[++i_cr]) {
    if (cr.s < v.s + v.len / 2 - 0.5) continue;
    const peds = S.onWalk.get(cr.walkEdge); if (!peds?.length) continue;
    sampleAt(L.pts, net.cum[v.link], cr.s, tmp);
    for (let i_p = 0, a_p = peds, p = a_p[0]; i_p < a_p.length; p = a_p[++i_p]) if (inFront(p, tmp[0], tmp[1], 3.2)) { consider(out, cr.s - v.s - v.len / 2 - 2.0, 0, 'peds'); break; }
  }
}

/** lookAhead: the corridor ahead (people in the road, bodies in the junction, external actors) */
function laCorridor(S: SimCore, v: Vehicle, out: Obs) {
  const L = S.net.g.links[v.link];
  // corridor: jaywalkers, pedestrians in the road, external actors
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
  const front = v.len / 2, corr = Math.min(22, 4 + v.v * 2.2);
  const cx = v.x + fx * (corr / 2), cz = v.z + fz * (corr / 2);
  // (plain loops over the grid cells, no query callbacks: a closure would put this function's locals in a heap
  //  context, and number writes to them allocate)
  { GQ[0] = cx; GQ[1] = cz; GQ[2] = corr / 2 + front + 2; const G = S.pGrid, nc = G.cellsNearQ(laCells), gi = G.ids, gs = G.start, gc = G.count;
    for (let ci = 0; ci < nc; ci++) { const h = laCells[ci]; for (let cj = gs[h], ce = cj + gc[h]; cj < ce; cj++) {
      const p = S.peds[gi[cj]]; if (!p.onRoad) continue;
      const rx = p.x - v.x, rz = p.z - v.z, ahead = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
      const cart = p.roadLeg && p.v < 0.1 && p.carry !== undefined; if (cart && ahead < front + 0.2 && side > v.wid / 2 - 0.2) continue; // (a man with a cart, standing beside me to let me by: on, or we'd both wait)
      if (ahead > -v.len / 2 && ahead < front + corr && side < v.wid / 2 + (cart ? 0.3 : 0.8)) {
         consider(out, Math.max(0, ahead - front - 1.2), 0, 'ped'); if (ahead - front < 1.5) out.hard = Math.min(out.hard, v.s); }
    } } }
  // in a junction: any other body on the path ahead (lane data can put a connector right beside a lane, e.g. at
  // Flatiron where Broadway crosses Fifth at a shallow angle; conflicts only cover connector pairs)
  // (siren units: they take junctions fast and without permission. Anyone on a long way over an open crossing (Madison Square, 45 m): someone who has
  //  left it and stopped behind a queue with their car still across my path, after I'd set out)
  const unit = !!v.cop?.siren;
  if (L.kind !== LinkKind.Lane && (unit || S.net.len[v.link] > 30)) {
    GQ[0] = cx; GQ[1] = cz; GQ[2] = corr / 2 + front + 3; const G = S.vGrid, nc = G.cellsNearQ(laCells), gi = G.ids, gs = G.start, gc = G.count;
    for (let ci = 0; ci < nc; ci++) { const h = laCells[ci]; for (let cj = gs[h], ce = cj + gc[h]; cj < ce; cj++) {
      const w = S.vehicles[gi[cj]]; if (!w || w === v || !w.alive || w.link === v.link || w.link === L.next[0] || (!unit && (w.v > 2 || S.net.g.links[w.link].kind !== LinkKind.Lane))) continue;
      const rx = w.x - v.x, rz = w.z - v.z, ahead = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
      if (ahead > 0 && ahead < front + corr + w.len / 2 && side < (v.wid + w.wid) / 2 + 0.3) consider(out, Math.max(0, ahead - front - w.len / 2 - 1), 0, 'box');
    } }
  }
  for (let k = 0, na = S.actors.length, nt = na + S.contraActors.length; k < nt; k++) { const a = k < na ? S.actors[k] : S.contraActors[k - na];
    if (v.cop?.ghost === a.id) continue; // (standing in for the player's own cab: agents.ts)
    const rx = a.x - v.x, rz = a.z - v.z, ahead = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
    const avl = a.vx * fx + a.vz * fz;
    if (k >= na && L.kind !== LinkKind.Lane && rx * rx + rz * rz < 400) for (let d = 1, net = S.net, len = net.len[v.link]; d < front + 7; d += 1.5) { // (turning: along the bend, not just straight ahead)
      const q = v.s + d, r = q - len; if (r > 0 && L.next.length === 0) break; sampleAt(r > 0 ? net.g.links[L.next[0]].pts : L.pts, r > 0 ? net.cum[L.next[0]] : net.cum[v.link], Math.max(0, r > 0 ? r : q), ARC);
      if (hyp(a.x - ARC[0], a.z - ARC[1]) < v.wid / 2 + a.radius + 0.3) { consider(out, Math.max(0, d - front - 0.8), 0, 'actor'); break; }
    }
    if (ahead > 0 && ahead < front + corr + 6 + Math.max(0, -avl) * 2.5 && side < v.wid / 2 + a.radius + 0.4) { // (head-on: a wrong-way unit closing fast is seen further off)
      consider(out, ahead - front - a.radius - 1.0, Math.max(0, avl), a.kind === 'player' ? 'player' : 'actor');
    }
  }
}

// ------------------------------------------------------------------ lane changes
function gapsOn(S: SimCore, lane: number, s: number, me: Vehicle): [number, number, Vehicle | null, Vehicle | null] {
  let ahead = Infinity, behind = Infinity, lead: Vehicle | null = null, foll: Vehicle | null = null;
  for (const w of S.occ[lane]) {
    if (w === me) continue;
    const d = w.s - s;
    if (d >= 0) { const g = d - (w.len + me.len) / 2; if (g < ahead) { ahead = g; lead = w; } }
    else { const g = -d - (w.len + me.len) / 2; if (g < behind) { behind = g; foll = w; } }
  }
  return [ahead, behind, lead, foll];
}

/** a siren within 60 m: whoever's in its way moves over at once, rolling or not */
function sirenNear(S: SimCore, v: Vehicle): boolean { for (let k = 0; k < S.sirens.length; k++) { const q = S.sirens[k]; if ((q.x - v.x) ** 2 + (q.z - v.z) ** 2 < 3600) return true; } return false; }
/** halfway over, and a chase car's in the way: hold it there */
function chaseBeside(S: SimCore, v: Vehicle): boolean {
  if (v.lcFrom < 0) return false; const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), right = S.net.g.links[v.link].laneIndex < S.net.g.links[v.lcFrom].laneIndex ? 1 : -1;
  for (const a of S.contraActors) { const rx = a.x - v.x, rz = a.z - v.z, sd = (rx * -fz + rz * fx) * right; if (Math.abs(rx * fx + rz * fz) < v.len / 2 + a.radius + 0.4 && sd > 0 && sd < v.wid / 2 + a.radius + 0.5) return true; }
  return false;
}
function tryLaneChange(S: SimCore, v: Vehicle, toLane: number, aggressive: boolean): boolean {
  const net = S.net;
  const s2 = mapS(S, v.link, v.s, toLane);
  if (Math.abs(v.lat) > 0.2 || Math.abs(v.latTarget) > 0.35) return false; // mid pull-over / pass: finish it first
  const slowRouted = (v.dest || v.cop) && v.v < 2;
  if (s2 < 3 || s2 > net.len[toLane] - (slowRouted ? v.len / 2 + 0.5 : 6)) return false;
  for (const b of S.blocks) if (b.link === toLane && Math.abs(b.s - s2) < 10) return false;
  if (!v.cop?.siren) for (const sr of S.sirens) if (sr.id !== v.id && (sr.x - v.x) ** 2 + (sr.z - v.z) ** 2 < 2025 && (v.stopT < 5 || hyp(sr.vx, sr.vz) > 1)) return false; // (a siren close by: hold your lane, it's working round you; it's stuck too: get out of its way)
  for (const a of S.contraActors) if ((a.x - v.x) ** 2 + (a.z - v.z) ** 2 < 196) return false; // (nor beside a wrong-way unit or a chase car)
  let [ahead, behind, lead, foll] = gapsOn(S, toLane, s2, v);
  // vehicles still in the junction, about to enter the target lane from behind
  if (s2 < 45) for (const c of S.preds[toLane]) for (const w of S.occ[c]) {
    const g = s2 + (net.len[c] - w.s) - (w.len + v.len) / 2;
    if (g < behind) { behind = g; foll = w; }
  }
  const needA = aggressive ? Math.max(2.0, v.v * 0.6) : 3 + v.v * 0.4; // a pushy merge still needs room to stop
  const needB = aggressive ? Math.max(2.0, (foll?.v ?? 0) * 0.35) : Math.max(3, (foll?.v ?? 0) * 0.9);
  if (ahead < needA || behind < needB) return false;
  if (!v.dest && !v.cop) { // room on the other side to roll right across, or it'd stand over two lanes (just before a turn it has to make: for the car itself and a metre)
    const turn = v.want >= 0 && S.srcLane[v.want] !== v.link && net.len[v.link] - v.s < 40;
    if (ahead < (turn && v.stopT > 6 ? v.len + 1 : lead && lead.v < 3 ? 14 : 9)) return false;
    if (v.stopT < 6) for (const w of S.occ[v.link]) if (w.s > v.s && w.v < 3 && w.s - v.s - (w.len + v.len) / 2 < 8) return false; // (nor right up behind someone here: held up a while, it noses out)
  }
  // vehicles in the lane we leave that are alongside or just ahead would overlap during the blend
  const toLeft = net.g.links[toLane].laneIndex > net.g.links[v.link].laneIndex ? 1 : -1; // (a siren unit in the gutter on my other side isn't in the way: it's waiting for me to go)
  for (const w of S.occ[v.link]) if (w !== v && Math.abs(w.s - v.s) < (w.len + v.len) / 2 + 1 && !(w.cop && w.lat * toLeft > 1.5)) return false;
  for (const w of S.lcList) if (w !== v && w.lcFrom === toLane && Math.abs(w.s - s2) < (w.len + v.len) / 2 + 2) return false;
  // near the line: someone just turning out of either lane still has their rear over it (long ones swing)
  if (s2 > net.len[toLane] - 14) for (const ln of [v.link, toLane]) for (const c of net.g.links[ln].next) for (const w of S.occ[c]) if (w.s < w.len / 2 + 3) return false;
  occRemove(S, v);
  v.lcFrom = v.link; v.lcT = 0; v.link = toLane; v.s = s2; v.prevLink = -1; v.latTarget = 0;
  occInsert(S, v);
  S.lcList.push(v);
  S.stats.laneChanges++;
  if (foll && behind < (foll.v * foll.v) / 8 + 2) { // cut someone off
    foll.v = Math.min(foll.v, Math.max(0, foll.v - 3));
    honk(S, foll, 'cutOff', 0.9);
  }
  // keep the route consistent: next must start from the current lane
  if (v.want >= 0 && S.srcLane[v.want] === v.link) v.next = v.want;
  else v.next = defaultConn(S, v.link, v.want >= 0 ? net.g.links[v.want].turn : Turn.Straight);
  return true;
}

function laneChangeLogic(S: SimCore, v: Vehicle, obs: Obs) {
  const net = S.net, L = net.g.links[v.link];
  if (L.kind !== LinkKind.Lane || v.state !== 'drive' || v.lcT < 1 || L.laneCount < 2) return;
  const dEnd = net.len[v.link] - v.s;
  const routed = !!(v.dest || v.cop);
  if (Math.abs(v.lat) > 0.2) return; // still pulling out from the kerb (or passing): finish that first
  if (!routed && v.v < 2 && v.stopT < 6 && obs.gap < 6) return; // no room to roll across: it'd stand across two lanes (held up for a while: noses out)
  // no lane changes into the stop-line queue / junction mouth; routed vehicles (ride cabs, police,
  // responders) may still squeeze over slowly right up to the line rather than miss their turn
  if (dEnd < (routed && v.v < 3 ? 4 : 12)) { if (!(routed && dEnd >= 4 && v.v < 3)) return; }
  // cabs, aggressive drivers, and buses pulling in to their stop (buses muscle in) accept tight gaps
  const aggressive = v.kind === 'cab' || v.arch.aggression > 0.7 || (v.kind === 'bus' && v.stopLink >= 0) || !!v.cop?.quiet;
  // mandatory: curb lane for stops, desired turn lane
  let target = -1;
  if (v.pullT > 0 && L.right >= 0 && gutterSideOf(S, L) < 0 && v.v > 3) { if (tryLaneChange(S, v, L.right, false)) return; } // one-way: civilians pull right (while still moving)
  // (a mission car after someone: only while it's going straight on; one that's fleeing: always, it turns from there)
  const turnSoon = !!v.cop && !v.cop.quiet && v.cop.mode === 'goto' && !v.cop.arrived && !!v.cop.soon && (v.cop.soon === Turn.Left ? gutterSideOf(S, L) >= 0 : gutterSideOf(S, L) < 0); // (a radio car on a call: over to the lane of its turn; one lane out it missed W 37th and came round by Sixth, 2 km)
  const squeeze = !!v.cop?.siren && ((!v.cop.quiet && !turnSoon) || !!v.cop.flee || (dEnd > 55 && (v.want < 0 || net.g.links[v.want].turn === Turn.Straight)));
  if (squeeze && v.lcT >= 1) { // sirens move across to the gutter-side lane
    const step = gutterSideOf(S, L) < 0 ? L.left : L.right;
    if (step >= 0 && (!v.cop!.quiet || gapsOn(S, step, mapS(S, v.link, v.s, step), v)[0] > obs.gap - 4) && tryLaneChange(S, v, step, true)) return; // (a mission car: not in behind something worse)
  }
  if (v.stopLink === v.link && v.stopAt > v.s && v.kind === 'cab') return; // (coming in to the curb: it doesn't go back out for its next turn)
  if (v.stopLink >= 0 && v.stopLink !== v.link && net.g.links[v.stopLink].group === L.group) target = v.stopLink;
  else if (v.want >= 0 && (!squeeze || (v.cop!.flee && L.next.indexOf(v.want) < 0)) && S.srcLane[v.want] !== v.link && net.g.links[S.srcLane[v.want]].group === L.group) target = S.srcLane[v.want];
  if (target >= 0) {
    const step = net.g.links[target].laneIndex > L.laneIndex ? L.left : L.right;
    if (step >= 0 && tryLaneChange(S, v, step, aggressive || dEnd < 40)) return;
    if (dEnd < 22 && v.want >= 0 && S.srcLane[v.want] !== v.link && target === S.srcLane[v.want] && (!routed || v.laneWaitT > 20)) v.want = v.next; // give up the turn
    return;
  }
  // a called cab in the lane it needs (for its turn, or the caller's curb) stays in it: it went round the car ahead and never got back in
  if (v.ride && v.ride.phase === 'pickup' && (v.stopLink >= 0 || dEnd < 150)) return;
  // discretionary: stuck behind slow/stopped vehicle (not at the light)
  const blocked = (obs.why === 'queue' || obs.why === 'doubleParked' || obs.why === 'busStop' || obs.why === 'curb' || obs.why === 'blocked') // (not 'stopping': that's its own stop, and it would overtake it)
    && obs.gap < 30 && obs.vl < Math.max(v.cop?.quiet && v.cop.urgent ? 6 : 2, v.v * 0.6) && dEnd > (v.cop?.flee ? 14 : 30);
  if (!blocked && !(v.cop?.quiet && (obs.why === 'player' || obs.why === 'incident') && obs.gap < 30 && dEnd > 15)) return; // (a mission car goes round someone standing in its way)
  if (v.cop?.quiet && !v.cop.flee && obs.why === 'queue' && v.want >= 0 && S.srcLane[v.want] === v.link && dEnd < (net.g.links[v.want].turn !== Turn.Straight ? 150 : v.cop.urgent ? 45 : 110)) return; // (in its turn lane: stay there)
  if (v.cop?.hold) return; // (right behind the car it's after: not out of its lane)
  const myGap = obs.gap;
  for (const cand of [L.left, L.right]) {
    if (cand < 0) continue;
    const s2 = v.s * (net.len[cand] / net.len[v.link]);
    const [ahead] = gapsOn(S, cand, s2, v);
    if (ahead > myGap + 8 && tryLaneChange(S, v, cand, aggressive)) return;
  }
}

// ------------------------------------------------------------------ horns
/** honks that always sound (an event, not impatience) */
const URGENT_HONK = new Set(['collision', 'nearMiss', 'gunfire', 'threat', 'rage', 'chase']);
export function honk(S: SimCore, v: Vehicle, reason: string, intensity: number) {
  if (v.honkCd > 0) return;
  // the city's horns are occasional, GTA-style (user: "too loud and constant"): impatience honks only near the
  // player, and from a shared budget (~1 per 10 s, bursts of 2); events (collisions, near misses, gunfire, rage) always
  if (!URGENT_HONK.has(reason)) {
    if (hyp(v.x - S.focus.x, v.z - S.focus.z) > 120) { v.honkCd = 6; return; }
    if (reason !== 'chain') { // (a chain was started by a budgeted honk: the drivers behind join it)
      if ((S.honkTokens ?? 2) < 1) { v.honkCd = 3; return; }
      S.honkTokens = (S.honkTokens ?? 2) - 1;
    }
  }
  v.honkCd = 4 + S.rng.next() * 6 * (1 - v.arch.aggression * 0.6);
  S.stats.honks++;
  const ch = S.hornHook?.(v, reason);
  S.emit('honk', { id: v.id, x: v.x, z: v.z, kind: v.kind, archetype: v.arch.def.id, reason, intensity, chain: ch?.chain ?? 0, chainDepth: ch?.depth ?? 0 });
}

// ------------------------------------------------------------------ period behaviours
function periodBehaviour(S: SimCore, v: Vehicle, every: number) {
  const dt = VDT[every];
  const net = S.net, L = net.g.links[v.link];
  if (v.ride) rideBehaviour(S, v);
  if (v.kind === 'service') serviceBehaviour(S, v, dt);
  const len = net.len[v.link];
  // a delivery stop near the camera (deliveries.ts): a shopfront ahead on the kerb side, the driver and his hand truck
  if (v.kind === 'truck' && !v.dvDone && v.state === 'drive' && v.stopLink < 0 && v.vclass !== 'garbage' && L.kind === LinkKind.Lane && L.laneIndex === 0 && !(L.flags & LinkFlag.BusStop)
    && v.lcT >= 1 && (v.x - S.focus.x) ** 2 + (v.z - S.focus.z) ** 2 < 90000) {
    const r = deliveryRate(S.minute) * (noDeliveries(S) ? 6 : 1); // (none about: the next truck that can, does)
    if (r > 0 && S.rng.chance(r * dt)) tryDelivery(S, v, L);
  }
  // double-parked delivery truck (further out: a plain timed stop)
  else if (v.kind === 'truck' && !v.dpDone && v.state === 'drive' && v.stopKind !== 'delivery' && (v.x - S.focus.x) ** 2 + (v.z - S.focus.z) ** 2 >= 90000 && L.kind === LinkKind.Lane && L.laneIndex === 0 && !(L.flags & LinkFlag.BusStop)
    && v.s > 15 && v.s < len - 30 && S.minute > 5 * 60 && S.minute < 20 * 60 && v.lcT >= 1 && S.rng.chance((S.minute >= 7 * 60 && S.minute < 11 * 60 ? 0.14 : 0.06) * dt)) { // (the morning delivery peak: vehicles, double-parked trucks on commercial blocks)
    v.dpDone = true; v.state = 'doubleParked'; v.v = 0;
    const narrow = L.width < 5;
    v.dwell = narrow ? S.rng.range(10, 22) : S.rng.range(25, 80);
    v.passable = L.width >= 5;
    v.latTarget = v.passable ? (L.width - v.wid) / 2 - 0.2 : 0.4;
    S.stats.doubleParks++;
    S.emit('doubleParked', { id: v.id, x: v.x, z: v.z, until: S.t + v.dwell });
  }
  // cab: drop off a fare
  if (v.kind === 'cab' && v.fare && !v.ride && v.state === 'drive') {
    v.fareT -= dt;
    if (v.fareT < 0 && v.stopLink < 0 && L.kind === LinkKind.Lane && len - v.s > 45) {
      const lane0 = net.groups.get(L.group)![0];
      if (net.g.links[lane0].flags & LinkFlag.RightKerbRoom) {
        const k = net.len[lane0] / len, at = clearKerb(S, v, lane0, Math.min(net.len[lane0] - 15, v.s * k + 25), 1, v.s * k + 12, 70), h2 = v.len / 2;
        // ("anywhere here": parked solid, he looks again a bit farther on, and lets them out beside the parked cars only when they've had enough)
        if (v.fareT < -75 || !S.parked?.occupied(lane0, at - h2 - 4.5, at + h2 + 1.1, 1)) { v.stopLink = lane0; v.stopAt = at; v.stopKind = 'dropoff'; }
      }
    }
  }
  // cab: answer hails on this block, or on a block it can turn or continue into (cabbies cruise for fares)
  if (v.kind === 'cab' && !v.fare && !v.offDuty && v.state === 'drive' && L.kind === LinkKind.Lane && v.stopLink < 0) cabHails(S, v, L);
  // bus stop ahead on this block
  if (v.kind === 'bus' && v.state === 'drive' && v.stopLink < 0 && L.kind === LinkKind.Lane) {
    const lane0 = net.groups.get(L.group)![0];
    const L0 = net.g.links[lane0];
    if (L0.flags & LinkFlag.BusStop && v.busServed !== lane0) {
      const bs = S.busStopOf.get(lane0)!;
      if (bs.s > v.s * (net.len[lane0] / len) + 3) { v.stopLink = lane0; v.stopAt = bs.s; v.stopKind = 'bus'; }
      else v.busServed = lane0;
    }
  }
  if (v.stopLink === v.link && v.state === 'drive' && v.stopKind !== 'delivery' && v.stopKind !== 'bus' && L.kind === LinkKind.Lane) pullIn(S, v, L);
  // reached a curb stop?
  if (v.stopLink === v.link && v.state === 'drive' && v.s >= v.stopAt - 3 && v.v < 1.0
    && (stopTaken(S, v) || (v.lcT < 1 && v.stopKind !== 'bus' && v.stopKind !== 'delivery' && !v.ride))) { // (or still halfway across from the next lane: the next place along)
    if (v.hail && !v.ride) { v.hail.claimedBy = -1; v.hail = null; } // (a called cab keeps its caller: the next place along)
    v.stopLink = -1; v.stopAt = -1; if (v.kind === 'bus') v.busServed = v.link;
  } else if (v.stopLink === v.link && v.state === 'drive' && v.s >= v.stopAt - 3 && v.v < 1.0 && (!v.ride || v.lcT >= 1)) {
    if (v.stopKind === 'delivery') deliveryArrived(S, v, L);
    else if (v.stopKind === 'bus') { v.state = 'busStop'; v.dwell = S.rng.range(10, 18); v.latTarget = Math.min(1.6, (L.width - v.wid) / 2 + 1.0); S.stats.busStops++; v.busServed = v.link; S.onBusStop(S.busStopOf.get(v.link)!.spot, v); S.emit('busStop', { id: v.id, x: v.x, z: v.z, stop: S.busStopOf.get(v.link)?.spot }); }
    else {
      v.state = 'curb'; v.dwell = v.stopKind === 'pickup' ? S.rng.range(5, 9) : S.rng.range(4, 7);
      v.latTarget = v.lat; // (it came in on the way, pullIn: a standing car doesn't slide sideways)
      if (v.ride) rideStopStarted(S, v);
      else if (v.kind === 'service') serviceStopStarted(S, v);
      else S.emit(v.stopKind, { id: v.id, x: v.x, z: v.z, kerb: v.kerb });
    }
    v.v = 0;
  } else if (v.stopLink >= 0 && v.stopLink !== v.link && net.g.links[v.stopLink].group !== L.group) {
    // left the block without reaching it
    if (v.hail && !v.ride) { v.hail.claimedBy = -1; v.hail = null; }
    v.stopLink = -1; v.stopAt = -1;
  } else if (v.stopLink === v.link && v.s > v.stopAt + 3) { if (v.hail && !v.ride) { v.hail.claimedBy = -1; v.hail = null; } v.stopLink = -1; }
}

/** a cab without a fare: answer a hail on this block, or route toward one a block or two on (its own function, the
 *  stop test a plain function: a closure here put periodBehaviour's locals in a heap context, allocated per call) */
function cabHails(S: SimCore, v: Vehicle, L: Link) {
  const grp = S.net.groups.get(L.group)!;
  if (v.hail) {
    // a hail claimed from the previous block: stop if it's on this one, else let it go
    const h = v.hail;
    if (v.ride) { /* rideBehaviour picks the place; until then on toward the caller (dest routing) */ }
    else if (L.group === v.hailFrom) { /* still approaching the turn toward the fare: keep the claim */ }
    else if (kerbOK(S, h, L)) { if (!stopHere(S, v, L, grp, h)) { h.claimedBy = -1; v.hail = null; } }
    else { // one more block to go? re-route, else give the fare up
      const via = hailVia(S, L.group, h, 1);
      if (via >= 0) { v.want = via; v.hailFrom = L.group; if (S.srcLane[via] === v.link) v.next = via; } else { h.claimedBy = -1; v.hail = null; }
    }
  } else for (let i_h = 0, a_h = S.hails, h = a_h[0]; i_h < a_h.length; h = a_h[++i_h]) {
    if (hyp(h.x - v.x, h.z - v.z) > 170) continue;
    if (h.claimedBy >= 0) {
      // a cab right on the hail's block beats one still approaching from the next block
      let other: Vehicle | null = null; if (h.claimedBy !== v.id) for (let k = 0; k < S.vehicles.length; k++) if (S.vehicles[k].id === h.claimedBy) { other = S.vehicles[k]; break; } // (a loop: a find() closure would capture h)
      if (!(other && other.stopLink < 0 && kerbOK(S, h, L))) continue;
      if (!stopHere(S, v, L, grp, h)) continue;
      other.hail = null; other.hailFrom = -1;
      S.emit('hailAnswered', { cab: v.id, ped: h.ped, x: h.x, z: h.z }); break;
    }
    if (kerbOK(S, h, L)) { if (stopHere(S, v, L, grp, h)) { S.emit('hailAnswered', { cab: v.id, ped: h.ped, x: h.x, z: h.z }); break; } continue; }
    // within two blocks: route toward the hail's road, on the hail's kerb side
    const via = hailVia(S, L.group, h, 2);
    if (via < 0) continue;
    h.claimedBy = v.id; v.hail = h; v.want = via; v.hailFrom = L.group;
    if (S.srcLane[via] === v.link) v.next = via;
    S.emit('hailAnswered', { cab: v.id, ped: h.ped, x: h.x, z: h.z });
    break;
  }
}
/** how far from its lane's middle a car stands with its wheels by the kerb (0.35 m off it), from the road's own width */
const kerbRoom = new WeakMap<object, Float32Array>();
function kerbLatOf(S: SimCore, v: Vehicle, L: Link): number {
  let m = kerbRoom.get(S.net); if (!m) { m = new Float32Array(S.net.g.links.length); kerbRoom.set(S.net, m); }
  let k = m[v.link];
  if (!k) { sampleAt(L.pts, S.net.cum[v.link], S.net.len[v.link] / 2, tmp); const R = S.net.g.roads[L.owner]; k = m[v.link] = Math.max(0.1, R.width / 2 - projectOnPoly(R.pts, tmp[0], tmp[1]).d); }
  const edge = (L.width - v.wid) / 2; return Math.max(edge + 0.6, Math.min(edge + 2.4, k - v.wid / 2 - 0.35));
}
/** on the way to a stop at the kerb: over towards it while still rolling; beside the parked cars where the way in isn't clear */
function pullIn(S: SimCore, v: Vehicle, L: Link) {
  const run = v.stopAt - v.s; if (run > 26 || run < -3 || v.lcT < 1) return;
  if (v.pullT > -1) { if (v.latTarget * v.kerb > 0.36) v.latTarget = 0; return; } // (a siren coming up: the gutter's its way through)
  for (const w of S.occ[v.link]) if (w !== v && w.state !== 'drive' && w.s > v.s - (w.len + v.len) / 2 - 1 && w.s < v.stopAt + (w.len + v.len) / 2) return; // (someone standing there: past them first)
  const clear = !S.parked?.occupied(v.link, v.s - v.len / 2 - 0.5, v.stopAt + v.len / 2 + 1, v.kerb > 0 ? 1 : -1) && !stopTaken(S, v);
  v.latTarget = v.kerb * (clear ? kerbLatOf(S, v, L) : Math.max(0, (L.width - v.wid) / 2 - (v.kind === 'cab' ? 0.5 : 0.1))); // (a cab leaves room for its door)
  // not enough road left to steer over in (0.3 m aside for each meter on): a few meters farther along, if the curb is free there, rather than stopped halfway out
  if (clear && v.kind === 'cab') { const need = Math.abs(v.latTarget - v.lat) / 0.3; if (run > 0.5 && run < need && v.stopAt + 1 < S.net.len[v.link] - 6 && !S.parked?.occupied(v.link, v.stopAt - 1, v.stopAt + v.len / 2 + 2.1, v.kerb > 0 ? 1 : -1)) v.stopAt += Math.min(1, need - run); }
}
/** a cabbie looks for a free piece of kerb a few steps from where the fare stands, rather than stopping in the lane beside parked cars: that spot, or `p` itself when it's parked solid */
export function clearKerb(S: SimCore, v: Vehicle, lane: number, p: number, side: 1 | -1, lo: number, far = 22): number {
  if (!S.parked) return p; const hi = S.net.len[lane] - 6, half = v.len / 2 + 1.1;
  // (room to swing in behind it first: with a parked car close behind the place he ends up standing out beside it)
  for (const run of [4.5, 0]) for (let k = 0; k <= far; k++) { const q = p + (k & 1 ? (k + 1) / 2 : -k / 2) * 1; if (q < lo || q > hi) continue; if (!S.parked.occupied(lane, q - half - run, q + half, side)) return q; }
  return p;
}
/** stop for hail h from lane group grp, if there's kerb room ahead: claims it */
function stopHere(S: SimCore, v: Vehicle, L: Link, grp: number[], h: Hail): boolean {
  const net = S.net, len = net.len[v.link];
  // right kerb from the kerb lane; on one-way streets the left kerb from the leftmost lane
  const left = h.side !== L.dir, lane = left ? grp[grp.length - 1] : grp[0];
  if (!(net.g.links[lane].flags & (left ? LinkFlag.LeftKerbRoom : LinkFlag.RightKerbRoom))) return false;
  const p = projectS(S, lane, h.x, h.z);
  if (p - v.s * (net.len[lane] / len) < 5 || p > net.len[lane] - 6) return false;
  h.claimedBy = v.id; v.hail = h; v.stopLink = lane; v.stopAt = clearKerb(S, v, lane, p, left ? -1 : 1, v.s * (net.len[lane] / len) + 5); v.stopKind = 'pickup'; v.kerb = left ? -1 : 1;
  return true;
}
/** someone else at the kerb by my stop (parked, dwelling, pulled over) */
function stopTaken(S: SimCore, v: Vehicle): boolean {
  const o = S.occ[v.link];
  for (let i = 0; i < o.length; i++) { const w = o[i]; if (w !== v && (w.state !== 'drive' || w.lat > 0.3) && Math.abs(w.s - v.s) < (w.len + v.len) / 2 + 3) return true; }
  return false;
}

/** Can a cab on lane L pick up this hail from a kerb? Right kerb always; left kerb on one-way streets. */
function kerbOK(S: SimCore, h: Hail, L: Link): boolean {
  return h.road === L.owner && (h.side === L.dir || S.net.g.roads[L.owner].oneway !== 0);
}

/** First connector from lane group `grp` on a path of <= depth blocks into the hail's road and kerb side, or -1. */
function hailVia(S: SimCore, grp: number, h: Hail, depth: number): number {
  const net = S.net;
  for (let i_lane = 0, a_lane = net.groups.get(grp)!, lane = a_lane[0]; i_lane < a_lane.length; lane = a_lane[++i_lane]) for (let i_c = 0, a_c = net.g.links[lane].next, c = a_c[0]; i_c < a_c.length; c = a_c[++i_c]) {
    const T = net.g.links[net.g.links[c].next[0]];
    if (kerbOK(S, h, T)) return c;
  }
  if (depth > 1) for (let i_lane = 0, a_lane = net.groups.get(grp)!, lane = a_lane[0]; i_lane < a_lane.length; lane = a_lane[++i_lane]) for (let i_c = 0, a_c = net.g.links[lane].next, c = a_c[0]; i_c < a_c.length; c = a_c[++i_c]) {
    const T = net.g.links[net.g.links[c].next[0]];
    if (hailVia(S, T.group, h, depth - 1) >= 0) return c;
  }
  return -1;
}

function projectS(S: SimCore, lane: number, x: number, z: number): number {
  const p = S.net.g.links[lane].pts, cum = S.net.cum[lane];
  let best = Infinity, bs = 0;
  for (let k = 2; k < p.length; k += 2) {
    const ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = hyp(ax + dx * t - x, az + dz * t - z);
    if (d < best) { best = d; bs = cum[(k >> 1) - 1] + t * Math.sqrt(l2); }
  }
  return bs;
}

function endDwell(S: SimCore, v: Vehicle) {
  const st = v.state;
  if (st === 'doubleParked' && v.stopKind === 'delivery') deliveryEnded(S, v);
  v.state = 'drive'; v.latTarget = 0; v.passable = false; v.kerb = 1;
  if (st === 'curb' && (v.ride || v.kind === 'service')) { v.stopLink = -1; v.stopAt = -1; v.stopKind = ''; return; }
  if (st === 'curb') {
    if (v.stopKind === 'pickup' && v.hail) {
      const p = S.pedById.get(v.hail.ped);
      if (p && p.alive && !p.scriptId) { p.alive = false; S.stats.boardings++; }
      const hi = S.hails.indexOf(v.hail); if (hi >= 0) S.hails.splice(hi, 1);
      v.hail = null; v.fare = true; v.fareT = S.rng.range(60, 200);
    } else if (v.stopKind === 'dropoff') { v.fare = false; S.stats.dropoffs++; S.spawnPedAt(v.x, v.z, 'cabAlight'); }
  }
  if (st === 'busStop') S.emit('busDepart', { id: v.id, x: v.x, z: v.z, stop: S.busStopOf.get(v.link)?.spot });
  v.stopLink = -1; v.stopAt = -1; v.stopKind = '';
}

// ------------------------------------------------------------------ lights (VehicleLights bits, src/shared/traffic.ts)
const L_HEAD = 1, L_BRAKE = 2, L_IND_L = 4, L_IND_R = 8, L_HAZARD = 16, L_ROOF = 64, L_OFF = 256;
function updateLights(S: SimCore, v: Vehicle) {
  const net = S.net, L = net.g.links[v.link];
  let m = 0;
  if (S.minute < 6.5 * 60 || S.minute > 19.5 * 60 || S.weather !== 'clear') m |= L_HEAD;
  if (v.state === 'doubleParked' || v.state === 'incident') m |= L_HAZARD;
  else if (v.state === 'curb' || v.state === 'busStop') m |= v.dwell <= 1 ? (v.kerb < 0 ? L_IND_R : L_IND_L) : v.kind === 'cab' || v.kind === 'service' ? L_HAZARD : v.kerb < 0 ? L_IND_L : L_IND_R;
  else {
    if (v.acc < -0.6 || v.v < 0.2) m |= L_BRAKE;
    if (v.pullT > 0) m |= L_IND_R;
    if (v.lcT < 1 && v.lcFrom >= 0) m |= net.g.links[v.lcFrom].laneIndex > L.laneIndex ? L_IND_R : L_IND_L;
    else if (v.stopLink >= 0 && (v.stopLink !== v.link || v.stopAt - v.s < 40)) m |= L_IND_R;
    else if (L.kind === LinkKind.Lane && v.next >= 0 && net.len[v.link] - v.s < 45) { const t = net.g.links[v.next].turn; if (t === Turn.Left) m |= L_IND_L; else if (t === Turn.Right) m |= L_IND_R; }
    else if (L.kind === LinkKind.Connector && L.turn !== Turn.Straight) m |= L.turn === Turn.Left ? L_IND_L : L_IND_R;
  }
  if (v.vclass === 'taxi' && !v.fare) m |= v.offDuty ? L_OFF : L_ROOF;
  if (v.cop?.siren && !v.cop.quiet) m |= 128 | L_HEAD; // Siren bit (VehicleLights.Siren): light bar + siren audio
  if (v.state === 'onScene' || v.state === 'roadblock') m |= L_HAZARD;
  v.lights = m;
}

/** Is the kerb strip to the right of v's lane another movement's path? (At Flatiron Broadway's connectors run
 *  where Fifth's parking lane would be.) Static geometry: worked out once per lane, over every link. */
const pullTmp = [0, 0, 0, 0];
const kerbOnPath = new WeakMap<object, Map<number, boolean>>();
function pullSpotOnAPath(S: SimCore, v: Vehicle, lat: number): boolean {
  const net = S.net;
  let m = kerbOnPath.get(net); if (!m) kerbOnPath.set(net, m = new Map());
  let r = m.get(v.link);
  if (r === undefined) {
    r = false;
    const L = net.g.links[v.link], len = net.len[v.link];
    for (let s = 2; s < len - 2 && !r; s += 4) {
      sampleAt(L.pts, net.cum[v.link], s, pullTmp);
      const px = pullTmp[0] - pullTmp[3] * lat, pz = pullTmp[1] + pullTmp[2] * lat;
      for (let k = 0; k < net.g.links.length && !r; k++) {
        const K = net.g.links[k]; if (K.group === L.group && K.kind === LinkKind.Lane) continue;
        const p = K.pts; let near = false;
        for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i] - px) < 40 && Math.abs(p[i + 1] - pz) < 40) { near = true; break; }
        if (near && k !== v.link && projectOnPolyQ(p, px, pz).d < (K.width || 3) / 2 + 0.9) r = true;
      }
    }
    m.set(v.link, r);
  }
  return r;
}

// ------------------------------------------------------------------ main step
const obs: Obs = { gap: Infinity, vl: 0, why: '', hard: Infinity };

/** Level of detail (budget): civilian cars off the camera cone step at a lower rate: 60 m+ every 2nd step, 150 m+ every 4th (1 = full rate). */
function lodV(S: SimCore, v: Vehicle): 1 | 2 | 4 {
  const w = S.view; if (!w || v.cop || v.chase || v.ride || v.lcT < 1) return 1;
  const dx = v.x - w.x, dz = v.z - w.z, d2 = dx * dx + dz * dz;
  if (d2 < 60 * 60) return 1;
  const d = Math.sqrt(d2);
  if ((dx * w.dx + dz * w.dz) / d >= w.cosHalf - 0.3) return 1;
  return d < 150 ? 2 : 4;
}
/** the step for each LOD beat (VDT[every] = dt0 * every), read by the per-vehicle calls: not passed, as a number
 *  argument is boxed per call */
const VDT = new Float64Array(9), ARC = [0, 0, 0, 0];
export function stepVehicles(S: SimCore, dt0: number) {
  const t = S.t;
  for (let k = 1; k < VDT.length; k++) VDT[k] = dt0 * k;
  S.honkTokens = Math.min(2, (S.honkTokens ?? 2) + dt0 / 10);
  const tick = Math.round(t / dt0);
  // movements siren units are about to take (within 40 m of their line): cross traffic yields to them
  S.sirenWant.clear();
  for (let i_w = 0, a_w = S.vehicles, w = a_w[0]; i_w < a_w.length; w = a_w[++i_w]) if (w.alive && w.scaredT > S.t && w.next >= 0 && S.net.len[w.link] - w.s < 9) S.sirenWant.add(w.next); // (forced out by a chase car: cross traffic brakes for it)
    else if (w.alive && w.cop?.siren && w.state === 'drive' && (w.v > 1.5 || w.stopT < 3) && w.waitT < 20 && w.next >= 0 && S.net.g.links[w.link].kind === LinkKind.Lane && S.net.len[w.link] - w.s < 40) S.sirenWant.add(w.next); // (a siren unit that's stuck itself isn't worth holding the junction for)
  // (the same arrays every step, filled in place: filter().map() made new ones each step even when empty)
  empty(S.sirens); empty(S.contraActors);
  for (let k = 0; k < S.vehicles.length; k++) {
    const w = S.vehicles[k]; if (!w.alive) continue;
    if (w.cop?.siren && (!w.cop.quiet || (w.cop.urgent && w.v < 3))) S.sirens.push({ id: w.id, x: w.x, z: w.z, vx: -Math.sin(w.yaw) * w.v, vz: -Math.cos(w.yaw) * w.v });
    if (w.chase) { const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), e = w.len / 2 - 1.1; for (let k = -1; k < 2; k++) S.contraActors.push({ id: `contra${w.id}`, x: w.x + fx * e * k, z: w.z + fz * e * k, vx: fx * w.v, vz: fz * w.v, radius: 1.1, kind: 'vehicle' as const }); } // (its whole length: traffic runs alongside it)
    else if (w.state === 'contraflow' || w.state === 'ramming') S.contraActors.push({ id: `contra${w.id}`, x: w.x, z: w.z, vx: -Math.sin(w.yaw) * w.v, vz: -Math.cos(w.yaw) * w.v, radius: w.len / 2, kind: 'vehicle' as const });
  }
  // a siren stuck behind a queue at a light: the drivers ahead of it edge out on the red as soon as the crossing is clear, first the one at the line
  for (let k = 0; k < S.vehicles.length; k++) {
    const w = S.vehicles[k]; if (!w.alive || !w.cop?.siren || (w.cop.quiet && !w.cop.urgent) || w.cop.arrived || w.cop.done || w.cop.mode === 'idle' || w.state !== 'drive' || w.v > 2 || w.stopT < 1.5 || S.net.g.links[w.link].kind !== LinkKind.Lane) continue;
    const q = S.occ[w.link]; for (let j = 0; j < q.length; j++) { const u = q[j]; if (u !== w && !u.cop && u.state === 'drive' && u.s > w.s && u.s - w.s < 60 && u.v < 3) u.scaredT = S.t + 1.5; }
  }
  { const lc = S.lcList; let n = 0; for (let k = 0; k < lc.length; k++) { const w = lc[k]; if (w.alive && w.lcT < 1 && w.lcFrom >= 0) lc[n++] = w; } lc.length = n; }
  RAIN[0] = 1 - 0.18 * Math.min(1, S.rain / 0.7);
  for (let i_v = 0, a_v = S.vehicles, v = a_v[0]; i_v < a_v.length; v = a_v[++i_v]) {
    if (!v.alive) continue;
    const every = lodV(S, v);
    if (every > 1 && ((v.id + tick) % every)) continue;
    v.lodN = every; v.lodT = S.t;
    stepVehicle(S, v, every); steerSlip(S, v, every);
  }
}

/** scratch: rain factor for this step; the acceleration handed to and from sirenYield (numbers passed are boxed) */
const RAIN = new Float64Array(1), YA = new Float64Array(1);
/** the body points where it's going, not only along its lane (a lane change, pulling in and out of the kerb): the angle between the two, for the views */
function steerSlip(S: SimCore, v: Vehicle, every: number) {
  v.pslip = v.slip; const dx = v.x - v.px, dz = v.z - v.pz, d2 = dx * dx + dz * dz, dt = VDT[every]; let to = 0;
  if (S.net.g.links[v.link].kind === LinkKind.Lane && !v.chase && v.state !== 'ramming') {
    if (d2 < 1e-4) return; // (standing: as it stopped)
    const a = Math.atan2(-dx, -dz) - v.yaw, w = a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI; if (Math.abs(w) < 0.6) to = Math.max(-0.3, Math.min(0.3, w));
  }
  v.slip += (to - v.slip) * Math.min(1, dt * 6);
}
/** One vehicle's step (its own function: a rare branch deopting here costs one small function, re-optimized within a frame or two, not the whole loop) */
/** The player, or somebody of a mission, on foot beside the car on the side it's steering to (dir: 1 right, -1 left): it stays where it is and pulls over past
 *  him. Drivers looked straight ahead only, and a car coming in to the curb slid over a man standing at the cab line (missions 2, Penn Station). */
function someoneBeside(S: SimCore, v: Vehicle, dir: number): boolean {
  for (let i = 0; i < S.actors.length; i++) {
    const a = S.actors[i]; if (a.radius > 1.2 || v.cop?.ghost === a.id) continue; const rx = a.x - v.x, rz = a.z - v.z; if (rx * rx + rz * rz > 225) continue;
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), ahead = rx * fx + rz * fz, right = (rx * -fz + rz * fx) * dir;
    if (ahead > -v.len / 2 - 0.4 && ahead < v.len / 2 + 0.4 + Math.max(0, v.v) * 1.2 && right > 0 && right < v.wid / 2 + 0.45 + 0.5) return true;
  }
  return false;
}
function stepVehicle(S: SimCore, v: Vehicle, every: number) {
  const net = S.net, t = S.t, dt = VDT[every], rainF = RAIN[0];
  v.px = v.x; v.pz = v.z; v.pyaw = v.yaw;
  v.honkCd -= dt; v.lcCd -= dt;
  if (v.lcT < 1 && !(S.contraActors.length && chaseBeside(S, v)) && !(S.actors.length && v.lcFrom >= 0 && someoneBeside(S, v, net.g.links[v.link].laneIndex < net.g.links[v.lcFrom].laneIndex ? 1 : -1))) v.lcT = Math.min(1, v.lcT + (v.cop ? dt / 2.2 * (v.cop.siren ? 1 : Math.max(0.4, Math.min(1, v.v / 7))) : v.v < 0.05 && v.stopT < 8 ? 0 : Math.max(dt / 3 * Math.max(0.2, Math.min(1, v.v / 9)), (1 - v.lcT) * Math.min(1, v.v * dt / Math.max(0.1, S.net.len[v.link] - v.s - 1))))); // (across as it rolls: a car crawling in a queue eases over in 15 m or so, it doesn't slide across)
  const L = net.g.links[v.link];
  // siren units snap back from the gutter quickly once in the junction
  // nobody out at the kerb or in the gutter swings back into the lane while someone is alongside them
  let holdLat = false;
  if (Math.abs(v.latTarget) < Math.abs(v.lat) && Math.abs(v.lat) > 0.3) {
    for (let i_w = 0, a_w = S.occ[v.link], w = a_w[0]; i_w < a_w.length; w = a_w[++i_w]) if (w !== v && Math.abs(w.s - v.s) < (w.len + v.len) / 2 + 1 && Math.sign(w.lat - v.lat) === Math.sign(v.latTarget - v.lat)) { holdLat = true; break; }
  }
  // a wrong-way unit alongside (contraflow / PIT runs are off the occupancy lists): nobody pulls out or across into it
  if (!holdLat && v.latTarget !== v.lat) for (let i_a = 0, a_a = S.contraActors, a = a_a[0]; i_a < a_a.length; a = a_a[++i_a]) {
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = a.x - v.x, rz = a.z - v.z;
    if (Math.abs(rx * fx + rz * fz) < v.len / 2 + a.radius + 0.5 && Math.abs(rx * fz - rz * fx) < v.wid / 2 + a.radius + 1.2) { holdLat = true; break; }
  }
  if (!holdLat && S.actors.length && v.latTarget !== v.lat && someoneBeside(S, v, v.latTarget > v.lat ? 1 : -1)) holdLat = true;
  if (holdLat && v.state !== 'contraflow' && v.state !== 'ramming' && L.kind === LinkKind.Lane && Math.abs(v.lat) + v.wid / 2 > L.width / 2 + 0.3) v.v = Math.min(v.v, 0.3); // (a wrong-way unit found itself alongside, and crept the whole block at 0.4 m/s)
  // physically: where cars are parked alongside, nobody's body reaches into the parking lane
  if (L.kind === LinkKind.Lane && S.parked && Math.abs(v.lat) + v.wid / 2 > L.width / 2 + 0.2) {
    const side = v.lat > 0 ? 1 : -1, maxLat = Math.max(0, (L.width - v.wid) / 2 + 0.2);
    if (S.parked.occupied(v.link, v.s - v.len / 2, v.s + v.len / 2, side)) { v.lat = side * Math.min(Math.abs(v.lat), maxLat); if (Math.abs(v.latTarget) > maxLat && Math.sign(v.latTarget) === side) v.latTarget = side * maxLat; }
  } // and don't carry on along the kerb into the parked cars
  if (!holdLat) v.lat += Math.sign(v.latTarget - v.lat) * Math.min(Math.abs(v.latTarget - v.lat), dt * (v.cop?.siren && L.kind !== LinkKind.Lane ? Math.max(1.4, Math.min(3.5, v.v * 0.3)) : v.state === 'drive' && !v.cop && !(v.pullT > -0.1) && !v.passable && !sirenNear(S, v) ? Math.min(1.4, 0.1 + v.v * 0.3) : 1.4)); // (steering across as it rolls; out of a siren's way it's a matter of moments) (a siren unit out of the gutter swings across over the first ~6 m of the turn, as pathObstructed checked it: faster cut in past a truck's nose at the line)

  if (v.chase) { stepChase(S, v, dt); updateLights(S, v); return; }
  if (v.state === 'contraflow') { stepContraflow(S, v, dt); updateLights(S, v); return; }
  if (v.state === 'ramming') { stepRam(S, v, dt); updateLights(S, v); if (v.state === 'ramming') return; else { placeVehicle(S, v); return; } }
  if (v.cop) policeVehicleTick(S, v, dt);
  if (v.state === 'onScene' && Number.isFinite(v.dwell) && (v.dwell -= dt) <= 0) responderLeave(S, v);
  if (v.state === 'roadblock' || v.state === 'onScene' || v.state === 'boxIn') { v.v = 0; v.acc = 0; v.lat += Math.sign(v.latTarget - v.lat) * Math.min(Math.abs(v.latTarget - v.lat), dt * 1.4); placeVehicle(S, v); updateLights(S, v); return; }
  if (v.state === 'doubleParked' || v.state === 'curb' || v.state === 'busStop' || v.state === 'incident') {
    v.dwell -= dt; v.v = 0; v.acc = 0;
    if (v.state === 'doubleParked' && v.dwell > 5) for (const sr of S.sirens) if ((sr.x - v.x) ** 2 + (sr.z - v.z) ** 2 < 900 && hyp(sr.vx, sr.vz) < 0.5) { if (!hurryDriver(S, v)) v.dwell = 5; break; } // (an ambulance stuck behind it: the driver runs back and pulls off)
    if (v.dwell <= 0 && Math.abs(v.lat - v.latTarget) < 0.05) {
      // pull out only when nobody is alongside or closing in from behind in this lane
      let clear = true;
      for (let i_w = 0, a_w = S.occ[v.link], w = a_w[0]; i_w < a_w.length; w = a_w[++i_w]) if (w !== v && w.s - v.s > -(w.len + v.len) / 2 - 10 && w.s - v.s < (w.len + v.len) / 2 + 1 && (w.passable === false)) { if (w.lat < -0.2 || w.s < v.s && w.v > 1 || Math.abs(w.s - v.s) < (w.len + v.len) / 2 + 0.3) { clear = false; break; } } // (or a car stopped alongside: a queue crept up past the stopped bus)
      if (clear) endDwell(S, v); else v.dwell = 0.3;
    }
    placeVehicle(S, v); updateLights(S, v);
    return;
  }
  lookAhead(S, v, obs);
  v.why = obs.why;
  // last block before the edge: bumper-to-bumper crawl (TODO: retune when bounds.ts shrinks)
  // (the union outline is a polygon now: refresh each car's distance to it twice a second)
  if (!(v.edgeT! > t)) { v.edgeD = edgeDistance(v.x, v.z); v.edgeT = t + 0.5; }
  const ed = v.edgeD!;
  const edgeF = ed < EDGE.BLOCKERS ? Math.max(0.12, ed / EDGE.BLOCKERS) : 1;
  const v0 = L.speed * v.v0f * rainF * edgeF * (v.speedMul ?? 1);
  YA[0] = v0; idmQ(v, obs); let a = YA[0];
  // sirens: get out of the way. Kerb-lane cars pull into the parking lane and stop; cars in other lanes
  // slow and move right. Nobody stops in the junction mouth, and a siren that isn't moving is ignored
  // (otherwise a stuck police car would freeze everyone around it).
  YA[0] = a; const kerbPull = sirenYield(S, v, L, every); a = YA[0];
  // a kerb offset with no live reason (the siren went by, the stop was cancelled): back to the lane
  if (v.state === 'drive' && !v.cop && !kerbPull && !v.passable && !(v.stopLink === v.link && v.stopAt - v.s < 26) && L.kind === LinkKind.Lane && (Math.abs(v.latTarget) > L.width / 2 || (v.stopLink < 0 && v.latTarget * v.kerb > 0.36))) v.latTarget = 0;
  a = Math.max(-B_MAX, Math.min(v.aMax, a));
  let nv = Math.max(0, v.v + a * dt);
  let ds = v.v * dt + 0.5 * a * dt * dt;
  if (nv === 0 && ds < 0) ds = 0;
  ds = Math.max(0, ds);
  // hard limits: never pass a stop line on red, never overlap the leader
  if (v.s + ds > obs.hard) { ds = Math.max(0, obs.hard - v.s); nv = Math.min(nv, ds / dt); }
  v.acc = a; v.v = nv;
  v.s += ds;

  // impatience bookkeeping
  if (v.v < 0.3) { v.stopT += dt; v.waitT += dt; } else { v.stopT = 0; if (v.v > 2) v.waitT = 0; }
  if (v.v < 0.3 && obs.why && obs.why !== 'red' && obs.why !== 'box') {
    const pat = v.arch.patience * (v.kind === 'cab' ? 0.7 : 1);
    if (v.stopT > pat && obs.gap < 15) honk(S, v, obs.why === 'queue' ? 'queue' : obs.why, Math.min(1, v.stopT / (pat * 3)));
  }
  // green light, nobody moving ahead
  if (L.kind === LinkKind.Lane && net.laneSignalAt(v.link, S) === Sig.Green && v.v < 0.3 && obs.why === 'queue') {
    v.greenWait += dt; if (v.greenWait > 1.8) honk(S, v, 'green', 0.6);
  } else v.greenWait = 0;
  if (obs.why === 'ped' || obs.why === 'player') { if (v.v < 1 && v.stopT > 1.2) honk(S, v, obs.why, 0.8); }
  v.force = v.stopT > 75;

  if (advanceLinks(S, v)) return;
  // lane changes (staggered)
  if (v.lcCd <= 0) { v.lcCd = 0.5; laneChangeLogic(S, v, obs); }
  if (!v.cop) periodBehaviour(S, v, every);
  else if (v.stopLink === v.link && v.stopAt >= 0) { /* police stop target handled by policeVehicleTick */ }
  placeVehicle(S, v); updateLights(S, v);
}

/** Sirens: get out of the way (reads and writes the acceleration in YA[0]; returns whether pulling into the kerb). */
function sirenYield(S: SimCore, v: Vehicle, L: Link, every: number): boolean {
  const net = S.net, dt = VDT[every];
  v.pullT -= dt;
  const dEndP = net.len[v.link] - v.s;
  if (L.kind === LinkKind.Lane && !v.cop && dEndP > 15) for (let k = 0, na = S.actors.length, nt = na + S.sirens.length; k < nt; k++) { const ac: (typeof S.actors)[number] | (typeof S.sirens)[number] = k < na ? S.actors[k] : S.sirens[k - na];
    if (('siren' in ac && !ac.siren) || ac.id === v.id || hyp(ac.vx, ac.vz) < 2) continue;
    const rx = ac.x - v.x, rz = ac.z - v.z, d = hyp(rx, rz);
    if (d > 80) continue;
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), ahead = rx * fx + rz * fz, avf = ac.vx * fx + ac.vz * fz;
    if ((ahead < 8 && avf > 1) || (ahead > 0 && avf < -1 && d < 60)) v.pullT = 2.5;
  }
  let kerbPull = false, a = YA[0];
  if (v.pullT > 0) {
    const gside = gutterSideOf(S, L);
    // only stop for it when it can actually get by: a gutter clear of parked cars beside us, or a gap to pull into;
    // otherwise keep the traffic moving so the siren unit can follow it through
    const gutterFree = gutterLat(S, L) !== 0 && !S.parked?.occupied(v.link, v.s - 45, v.s + v.len, gutterLat(S, L) > 0 ? 1 : -1);
    const kerbGap = L.laneIndex === 0 && gside < 0 && !!(L.flags & LinkFlag.RightKerbRoom) && !S.parked?.occupied(v.link, v.s - v.len / 2 - 2, v.s + v.len / 2 + 2, 1);
    if (L.kind === LinkKind.Lane && v.state === 'drive' && gutterFree) {
      // kerb-side lane next to the siren's gutter: stop and lean away from it
      a = Math.min(a, v.v > 0.2 ? -2.8 : 0); v.blockedBy = 'siren'; if (Math.abs(v.latTarget) <= 0.35) v.latTarget = -gside * 0.3; // (not while passing a double-parker)
    } else if (L.kind === LinkKind.Lane && L.laneIndex === 0 && v.state === 'drive' && gside < 0 && kerbGap) {
      // one-way street: pull right into the parking lane, unless something is parked there (then just stop)
      a = Math.min(a, v.v > 0.2 ? -2.8 : 0); v.blockedBy = 'siren';
      const kerbBusy = S.occ[v.link].some((w) => w !== v && (w.state !== 'drive' || w.passable) && Math.abs(w.s - v.s) < (w.len + v.len) / 2 + 4)
        || !!S.parked?.occupied(v.link, v.s - v.len / 2 - 2, v.s + v.len / 2 + 2, 1);
      if (!kerbBusy && v.latTarget >= 0 && L.flags & LinkFlag.RightKerbRoom && !pullSpotOnAPath(S, v, (L.width - v.wid) / 2 + 1.1)) { v.latTarget = (L.width - v.wid) / 2 + 1.1; kerbPull = true; }
    }
    else if (v.v > 4) a = Math.min(a, -1.5); // slow down
  } else if (v.pullT > -0.1 && (v.latTarget > 0.35 || Math.abs(v.latTarget) <= 0.35) && v.latTarget !== 0 && v.state === 'drive' && !v.cop && !v.passable) v.latTarget = 0; // undo pull-over offsets only (not passing)
  YA[0] = a;
  return kerbPull;
}

/** Advance v through the links it has run past the end of; true if it left the map. */
function advanceLinks(S: SimCore, v: Vehicle): boolean {
  const net = S.net;
  // advance through links
  let guard = 0, gone = false;
  { const cl = net.g.links[v.link]; if (cl.kind === LinkKind.Lane && !cl.next.length && v.s > 2 && edgeDistance(v.x, v.z) < 2) { despawnVehicle(S, v); return true; } } // (an exit lane that runs on past the edge: leave at the edge, not at its end)
  while (v.s >= net.len[v.link] && guard++ < 4) {
    const cur = net.g.links[v.link];
    if (cur.kind === LinkKind.Lane && !cur.next.length) {
      // exit lane (off the annex edge): carry straight on past the end and leave at the edge
      v.lcCd = 99;
      if (edgeDistance(v.x, v.z) < 4 || v.s > net.len[v.link] + 45) { despawnVehicle(S, v); gone = true; }
      break;
    }
    const rem = v.s - net.len[v.link];
    let nextLink: number;
    if (cur.kind === LinkKind.Lane) {
      nextLink = v.next >= 0 ? v.next : cur.next[0];
      if (net.laneSignalAt(v.link, S) === Sig.Red && !v.cop?.siren && !(v.scaredT > S.t)) S.stats.redLight++;
    } else nextLink = cur.next[0];
    occRemove(S, v);
    const midChange = v.lcT < 1 && v.lcFrom >= 0;
    v.prevLink = v.link; v.link = nextLink; v.s = rem; v.lcFrom = -1; v.lcT = 1; v.atLine = false; v.laneWaitT = 0;
    if (midChange) { // (over the line in the middle of a lane change: the rest of the way across is still to go, it snapped 1.3 m sideways)
      sampleAt(net.g.links[nextLink].pts, net.cum[nextLink], rem, tmp); v.lat = Math.max(-3.4, Math.min(3.4, (v.x - tmp[0]) * -tmp[3] + (v.z - tmp[1]) * tmp[2])); v.latTarget = 0;
    }
    occInsert(S, v);
    if (net.g.links[nextLink].kind === LinkKind.Lane) { chooseRoute(S, v); v.busServed = v.busServed === nextLink ? v.busServed : -1; }
    else v.next = -1;
  }
  return gone;
}

/** Collisions / near misses with external actors; vehicle-vehicle overlap audit. */
export function vehicleContacts(S: SimCore, cooldown: Map<string, number>) {
  for (let i_v = 0, a_v = S.vehicles; i_v < a_v.length; i_v++) {
    const v = a_v[i_v]; if (!v.alive) continue;
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    for (let i_a = 0, a_a = S.actors; i_a < a_a.length; i_a++) {
      const a = a_a[i_a]; if (v.cop?.ghost === a.id) continue;
      const rx = a.x - v.x, rz = a.z - v.z;
      const ahead = Math.abs(rx * fx + rz * fz), side = Math.abs(rx * fz - rz * fx);
      // (geometry first: the cooldown key is a new string, only made when someone is actually that close)
      if (!(ahead < v.len / 2 + a.radius + 1.2 && side < v.wid / 2 + a.radius + 1.0)) continue;
      contact(S, v, a, cooldown, ahead, side);
    }
  }
}
function contact(S: SimCore, v: Vehicle, a: SimCore['actors'][number], cooldown: Map<string, number>, ahead: number, side: number) {
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
  const key = `${v.id}:${a.id}`;
  if ((cooldown.get(key) ?? -1) > S.t) return;
  const rel = hyp(a.vx - fx * v.v, a.vz - fz * v.v);
  // somebody on foot (over 1.2 it is a car) is no wider than he is, however wide a berth the drivers are asked to give him: a car that went by a metre off had run him down (M10)
  const r = a.radius <= 1.2 ? Math.min(a.radius, 0.45) : a.radius;
  if (ahead < v.len / 2 + r && side < v.wid / 2 + r) {
    S.emit('collision', { vehicle: v.id, actor: a.id, x: v.x, z: v.z, speed: rel, own: Math.abs(v.v) }); cooldown.set(key, S.t + 2);
    honk(S, v, 'collision', 1);
  } else if (rel > 5) {
    S.emit('nearMiss', { vehicle: v.id, actor: a.id, x: v.x, z: v.z, speed: rel }); cooldown.set(key, S.t + 3);
    const any = `h:${a.id}`; // (one blast from the same car in 12 s, and not every car of a row at the same person: one in 4 s)
    if ((cooldown.get(key + 'h') ?? -1) <= S.t && (cooldown.get(any) ?? -1) <= S.t) { cooldown.set(key + 'h', S.t + 12); cooldown.set(any, S.t + 4); honk(S, v, 'nearMiss', 1); }
  }
}

export { DIMS };
export type { Hail };
