/**
 * Delivery stops (docs/DELIVERY_STOPS.md): box trucks and step vans double-park beside a shopfront with their
 * hazards on, and the driver wheels a hand truck of cartons between the tailgate and the shop door a few times,
 * then climbs back in and the truck pulls out. Traffic squeezes past or changes lanes (traffic.ts: the stop is a
 * 'doubleParked' vehicle, passable on a wide lane).
 *
 * Near the camera only (300 m): further out trucks keep the plain timed double-park. Capped per block (lane group:
 * 1 on streets of two lanes or fewer, 2 on wider ones, never two within 25 m) and per tier (Low 3, High 8). The
 * driver is spawned only within 120 m of the camera; out there the stop is a timed dwell.
 */
import { LinkKind, SpotKind, type Link } from './laneFormat';
import { hyp, projectOnPolyQ, sampleAt } from './geom';
import { hiddenSpawn, type Ped, type SimCore, type Vehicle } from './state';
import { makeVehicle } from './traffic';
import type { Bay } from './freight';
import { despawnPed, spawnPedNear } from './peds';

/** spotOwner value for a storefront taken by a delivery (not a ped id; anything >= 0 reads as taken) */
export const SPOT_DELIVERY = 0x7fffffe0;
const NEAR_R = 300, DRIVER_R = 120, KEEP_CLEAR = 40;
/** what the driver carries out and back: a carton on his shoulder until characters' hand-truck prop and clips land
 *  (then 'hand_truck_loaded' / 'hand_truck') */
export const DRIVER_CARRY = { loaded: 'box', empty: '' };
/** an active mission marker or role car (gameplay's keep-clear points, vehicle actors) within 40 m: no new stop there */
function missionNear(S: SimCore, x: number, z: number): boolean {
  if (S.keepClear) for (const k of S.keepClear) if (hyp(k.x - x, k.z - z) < KEEP_CLEAR) return true;
  for (const a of S.actors) if (a.kind === 'vehicle' && hyp(a.x - x, a.z - z) < KEEP_CLEAR) return true;
  // (nor beside a live siren run or a wrong-way pursuit: nobody pulls in to unload with a chase coming down the street)
  for (const a of S.sirens) if (hyp(a.x - x, a.z - z) < KEEP_CLEAR * 2) return true;
  for (const a of S.contraActors) if (hyp(a.x - x, a.z - z) < KEEP_CLEAR * 2) return true;
  return false;
}

interface Place { x: number; z: number; heading: number; edge: number }
interface Delivery {
  v: Vehicle; spot: number; ped: Ped | null;
  /** at a loft building's freight entrance: that door, instead of the shopfront `spot`; the man who hands things down at the tailgate*/
  at?: Place; bay?: Bay; mate?: Ped | null;
  /** 0 approaching, 1 stopped (settling to the kerb line), 2 driver working, 3 driver walking back to the cab, 9 timed dwell */
  phase: number; trips: number; leg: number; timer: number;
  tgx: number; tgz: number; kx: number; kz: number; cx: number; cz: number;
}
const placeOf = (S: SimCore, d: Delivery): Place => d.at ?? S.net.g.spots[d.spot];
const recs = new WeakMap<SimCore, Delivery[]>();
function list(S: SimCore): Delivery[] { let l = recs.get(S); if (!l) recs.set(S, (l = [])); return l; }
export function activeDeliveries(S: SimCore): readonly { v: number; spot: number; ped: number; phase: number }[] {
  return list(S).map((d) => ({ v: d.v.id, spot: d.spot, ped: d.ped?.id ?? -1, phase: d.phase }));
}

/** storefront spots per road (spots aren't spatially indexed; a road has a few dozen) */
const byRoad = new WeakMap<object, Map<number, number[]>>();
function storefronts(S: SimCore, road: number): number[] {
  let m = byRoad.get(S.net);
  if (!m) {
    m = new Map(); const g = S.net.g;
    g.spots.forEach((q, i) => { if (q.kind !== SpotKind.Storefront || q.edge < 0) return; const r = g.walkEdges[q.edge].owner; (m!.get(r) ?? m!.set(r, []).get(r)!).push(i); });
    byRoad.set(S.net, m);
  }
  return m.get(road) ?? [];
}

/** chance per second of a truck near the camera starting a delivery: the business day, with a morning peak */
export function deliveryRate(minute: number): number {
  if (minute >= 7 * 60 && minute < 11 * 60) return 0.16;
  if (minute >= 11 * 60 && minute < 15 * 60) return 0.11;
  if ((minute >= 5 * 60 && minute < 7 * 60) || (minute >= 15 * 60 && minute < 19 * 60)) return 0.04;
  // evening drops to bars and restaurants (beer, linen, the late produce run) until 21:30
  if (minute >= 19 * 60 && minute < 21 * 60 + 30) return 0.04;
  return 0;
}
/** nobody unloading anywhere near: on a working day there's always one somewhere */
export function noDeliveries(S: SimCore): boolean { return list(S).length === 0; }
export function deliveryCap(S: SimCore): number { return S.maxVehicles <= 110 ? 3 : 8; }

const tmp = [0, 0, 0, 0];
/** a truck in the kerb lane near the camera: try to claim a shopfront ahead on its kerb side. True if it did. */
/**
 * Oversight: a delivery stop never sits over a crosswalk, in a hydrant's zone or on a bus stop. The truck's footprint
 * where it will stand (lane 0 at s, its length and width): no crosswalk stripe within 5 m, no kerb hydrant within
 * 15 ft (4.6 m) of its ends along the kerb, no bus-stop zone within 3 m.
 */
const XW_CLEAR = 5, HYD_CLEAR = 4.6, BUS_CLEAR = 3;
const xwCache = new WeakMap<SimCore, number[]>();
function slotClear(S: SimCore, v: { link: number; len: number; wid: number }, L: Link, s: number): boolean {
  const net = S.net, o = [0, 0, 0, 0];
  sampleAt(L.pts, net.cum[v.link], s, o);
  const cx = o[0], cz = o[1], fx = o[2], fz = o[3], hl = v.len / 2, hw = v.wid / 2;
  // a point's distance outside the footprint (0 inside)
  const out = (x: number, z: number) => { const a = Math.abs((x - cx) * fx + (z - cz) * fz) - hl, b = Math.abs((x - cx) * -fz + (z - cz) * fx) - hw; return Math.hypot(Math.max(0, a), Math.max(0, b)); };
  // crosswalks: the stripes are the crosswalk edge's line ± its half width
  let xw = xwCache.get(S);
  if (!xw) { xw = []; net.g.walkEdges.forEach((e, i) => { if (e.kind === 1) xw!.push(i); }); xwCache.set(S, xw); }
  for (const i of xw) {
    const P = net.g.walkEdges[i].pts, hwX = (net.g.walkEdges[i] as { half?: number }).half ?? 1.5;
    if (hyp(P[0] - cx, P[1] - cz) > 40) continue;
    for (let j = 0; j + 3 < P.length; j += 2) for (let t = 0; t <= 1.001; t += 0.125) if (out(P[j] + (P[j + 2] - P[j]) * t, P[j + 1] + (P[j + 3] - P[j + 1]) * t) < XW_CLEAR + hwX) return false;
  }
  // hydrants: by the kerb beside the truck, its ends 15 ft clear of each along the street
  if (S.hydrantsNear) for (const h of S.hydrantsNear(cx, cz, hl + 12)) { const a = Math.abs((h.x - cx) * fx + (h.z - cz) * fz), b = Math.abs((h.x - cx) * -fz + (h.z - cz) * fx); if (b < 8 && a < hl + HYD_CLEAR) return false; }
  // bus stops: the zone (busStopsNear's: the 25 m before the stop's sign, at the kerb)
  for (const b of net.g.busStops) {
    const BL = net.g.links[b.link]; if (!BL || BL.group !== L.group) continue;
    const bl = net.len[b.link], zl = Math.min(25, bl), sc = Math.max(zl / 2, Math.min(bl - zl / 2, b.s - zl / 2 + 2));
    for (let t = -0.5; t <= 0.5; t += 0.125) { sampleAt(BL.pts, net.cum[b.link], sc + t * zl, o); if (out(o[0], o[1]) < BUS_CLEAR + 3) return false; } // (+3: the zone's kerb line is beyond the truck's lane)
  }
  return true;
}
export function tryDelivery(S: SimCore, v: Vehicle, L: Link): boolean {
  const net = S.net, all = list(S), len = net.len[v.link];
  if (hyp(v.x - S.focus.x, v.z - S.focus.z) > NEAR_R || L.kind !== LinkKind.Lane || L.laneIndex !== 0) return false;
  let near = 0, onBlock = 0;
  for (const d of all) { if (hyp(d.v.x - S.focus.x, d.v.z - S.focus.z) < NEAR_R) near++; if (net.g.links[d.v.link].group === L.group) onBlock++; }
  if (near >= deliveryCap(S) || onBlock >= (L.laneCount <= 2 ? 1 : 2)) return false;
  let best = -1, bs = 0, bd = Infinity;
  for (const i of storefronts(S, L.owner)) {
    if (S.spotOwner[i] >= 0) continue;
    const q = net.g.spots[i];
    if (hyp(q.x - v.x, q.z - v.z) > 80 || hyp(q.x - S.focus.x, q.z - S.focus.z) > S.ringV[1]) continue; // (further out it's removed before it gets there)
    const pr = projectOnPolyQ(L.pts, q.x, q.z), s = pr.s;
    if (s < v.s + 20 || s > v.s + 70 || s < 15 || s > len - 18) continue;
    // kerb side, across the parking lane: +lat (placeVehicle's sign) from the lane's centre line
    sampleAt(L.pts, net.cum[v.link], s, tmp);
    const lat = (q.x - tmp[0]) * -tmp[3] + (q.z - tmp[1]) * tmp[2];
    if (lat < L.width / 2 + 1.5 || lat > L.width / 2 + 14) continue;
    let crowded = false; for (const d of all) { const o = placeOf(S, d); if (hyp(o.x - q.x, o.z - q.z) < 25) { crowded = true; break; } }
    if (crowded) continue;
    const dd = s - v.s; if (dd < bd) { bd = dd; best = i; bs = s; }
  }
  if (best < 0) return false;
  if (!slotClear(S, v, L, bs)) return false;
  { const q = net.g.spots[best]; if (missionNear(S, q.x, q.z) || missionNear(S, v.x, v.z)) return false; } // (oversight: mission routes stay clear)
  S.spotOwner[best] = SPOT_DELIVERY;
  v.stopLink = v.link; v.stopAt = bs; v.stopKind = 'delivery'; v.kerb = 1; v.dpDone = true; v.dvDone = true;
  all.push({ v, spot: best, ped: null, phase: 0, trips: 0, leg: 0, timer: 0, tgx: 0, tgz: 0, kx: 0, kz: 0, cx: 0, cz: 0 });
  return true;
}

/** traffic.ts: the truck reached its stop. Double-park beside the shop with hazards on. */
export function deliveryArrived(S: SimCore, v: Vehicle, L: Link) {
  const d = list(S).find((r) => r.v === v); if (!d) { v.stopKind = ''; return; }
  v.state = 'doubleParked'; v.v = 0; v.stopLink = -1; v.stopAt = -1;
  v.passable = L.width >= 5;
  v.latTarget = v.passable ? (L.width - v.wid) / 2 - 0.2 : 0.4;
  v.dwell = L.laneCount <= 1 ? 45 : 150; // (a one-lane street isn't held for long)
  d.phase = 1; d.timer = L.laneCount <= 1 ? 45 : 150;
  S.stats.doubleParks++;
  S.emit('doubleParked', { id: v.id, x: v.x, z: v.z, until: S.t + v.dwell });
  S.emit('deliveryStart', { id: v.id, x: v.x, z: v.z, spot: d.spot });
}

/** traffic.ts endDwell: the truck pulls out */
export function deliveryEnded(S: SimCore, v: Vehicle) {
  const all = list(S), i = all.findIndex((r) => r.v === v); if (i < 0) return;
  release(S, all[i], i);
  S.emit('deliveryEnd', { id: v.id, x: v.x, z: v.z });
}
function release(S: SimCore, d: Delivery, i: number) {
  if (d.spot >= 0 && S.spotOwner[d.spot] === SPOT_DELIVERY) S.spotOwner[d.spot] = -1;
  if (d.mate && d.mate.deliverV === d.v.id) freeDriver(S, d.mate);
  if (d.ped) freeDriver(S, d.ped);
  list(S).splice(i, 1);
}
function freeDriver(S: SimCore, p: Ped) {
  const road = p.onRoad; p.deliverV = undefined; p.roadLeg = false; p.carry = undefined; p.carryUntil = undefined;
  if (p.alive && (p.state === 'free' || p.state === 'deliver')) { // (abandoned mid-trip: back to the sidewalk, on foot)
    if (road) { p.roadLeg = true; p.speed = 2.4; } // (still out in the road: quickly, and drivers see him there. stepFree ends it on the sidewalk)
    p.state = 'free'; p.tx = p.kx ?? p.x; p.tz = p.kz ?? p.z; p.then = 'attach'; p.toEdge = p.edge; p.toS = projectOnPolyQ(S.net.g.walkEdges[p.edge].pts, p.tx, p.tz).s;
  }
}

/** the driver's way points for this stop: tailgate (kerb side, behind the truck), kerb, cab door (kerb side) */
function waypoints(S: SimCore, d: Delivery) {
  const v = d.v, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), q = placeOf(S, d);
  // the kerb side: toward the shop
  const rx = -fz, rz = fx, side = (q.x - v.x) * rx + (q.z - v.z) * rz > 0 ? 1 : -1;
  // (the tailgate is right behind the truck, a step toward the kerb: beside it is the parking lane's cars; the cab
  //  door is the kerb-side one, close in to the body)
  const sx = rx * side, sz = rz * side, h = v.len / 2;
  d.tgx = v.x - fx * (h + 0.7) + sx * 0.4; d.tgz = v.z - fz * (h + 0.7) + sz * 0.4;
  d.cx = v.x + fx * (h - 1.3) + sx * (v.wid / 2 + 0.35); d.cz = v.z + fz * (h - 1.3) + sz * (v.wid / 2 + 0.35);
  // the kerb: the shop's sidewalk at the point nearest the tailgate
  const E = S.net.g.walkEdges[q.edge], pr = projectOnPolyQ(E.pts, d.tgx, d.tgz);
  sampleAt(E.pts, S.net.walkCum[q.edge], pr.s, tmp); d.kx = tmp[0]; d.kz = tmp[1];
}

const driverArchOf = new WeakMap<SimCore, Ped['arch'] | null>();
/** what comes off the truck: cartons on the shoulder at a shop; at a loft building bolts and bales on a hand truck, off the wholesalers' trucks cartons on one */
function loadOf(d: Delivery): string { return d.bay ? 'hand_truck_loaded' : DRIVER_CARRY.loaded; }
const emptyOf = (d: Delivery): string => (d.bay ? 'hand_truck' : DRIVER_CARRY.empty);
/** the second man, at the tailgate on the street side, where he hands down the next load */
function addMate(S: SimCore, d: Delivery, arch: Ped['arch']) {
  if (S.peds.length >= S.maxPeds + 10) return; const v = d.v, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), h = v.len / 2 + 0.55, away = (d.tgx - v.x) * -fz + (d.tgz - v.z) * fx > 0 ? -1 : 1;
  const x = v.x - fx * h - fz * away * 0.55, z = v.z - fz * h + fx * away * 0.55, m = spawnPedNear(S, x, z, arch, 25); if (!m) return;
  m.x = m.px = x; m.z = m.pz = z; m.y = 0; m.onRoad = true; m.yaw = m.pyaw = v.yaw - away * 0.5; m.v = 0; m.state = 'deliver'; m.timer = Infinity; m.deliverV = v.id; m.kx = d.kx; m.kz = d.kz; m.carry = undefined; d.mate = m;
}
/** the tailgates open now at the loft buildings, for exteriors' bales and cartons: x, z in the middle of the tailgate on the ground, (-sin yaw, -cos yaw) the way the truck faces */
export function dockMen(S: SimCore): Ped[] { const out: Ped[] = []; for (const d of list(S)) if (d.bay && d.ped && d.ped.alive) out.push(d.ped); return out; }
export interface Tailgate { vehicle: number; bay: string; x: number; z: number; yaw: number; load: 'racks' | 'cartons' | 'flowers' }
export function tailgates(S: SimCore): Tailgate[] {
  const out: Tailgate[] = []; for (const d of list(S)) if (d.bay && d.phase === 2) { const v = d.v, h = v.len / 2; out.push({ vehicle: v.id, bay: d.bay.id, x: v.x + Math.sin(v.yaw) * h, z: v.z + Math.cos(v.yaw) * h, yaw: v.yaw, load: d.bay.load ?? 'racks' }); }
  return out;
}
/** a freight entrance on the lane's right-hand curb, and where on the lane a truck stands for it */
interface Dock { bay: Bay; at: Place; lane: number; s: number; group: number }
export function docksOf(S: SimCore, bays: readonly Bay[]): Dock[] {
  const net = S.net, out: Dock[] = [];
  for (const b of bays) {
    let edge = -1, ed = 8; for (const e of net.sidewalksNear(b.x, b.z, 14, new Set())) { const d = projectOnPolyQ(net.g.walkEdges[e].pts, b.x, b.z).d; if (d < ed) { ed = d; edge = e; } } if (edge < 0) continue;
    for (const l of net.lanesNear(b.x, b.z, 16, new Set())) {
      const L = net.g.links[l]; if (L.kind !== LinkKind.Lane || L.laneIndex !== 0 || L.owner !== net.g.walkEdges[edge].owner || L.width < 5) continue; // (only where a car still gets past)
      const s = projectOnPolyQ(L.pts, b.x, b.z).s; sampleAt(L.pts, net.cum[l], s, tmp); const lat = (b.x - tmp[0]) * -tmp[3] + (b.z - tmp[1]) * tmp[2];
      // the tailgate a little short of the door, the truck beyond it
      const at = s + 3; if (lat < L.width / 2 + 1.5 || lat > L.width / 2 + 14 || at < 16 || at > net.len[l] - 20) continue;
      out.push({ bay: b, at: { x: b.x - Math.sin(b.yaw) * 1.0, z: b.z - Math.cos(b.yaw) * 1.0, heading: b.yaw, edge } /* (the load goes to the threshold, not into the wall) */, lane: l, s: at, group: L.group });
    }
  }
  return out;
}
/** Up to `want` trucks a block stand double-parked by the freight entrances, there before anyone comes round the corner; an emptied one drives off and the next has pulled in out of sight. */
export function stepDocks(S: SimCore, docks: readonly Dock[], want: number) {
  if (want <= 0) return;
  const arch = S.reg.list.find((a) => a.def.id === 'npc.delivery_driver'); if (!arch) return;
  const near = docks.filter((k) => hyp(k.at.x - S.focus.x, k.at.z - S.focus.z) < 170); if (!near.length) return;
  for (let i = Math.min(near.length, S.t < 5 ? 40 : 6); i > 0; i--) tryDock(S, near[S.rng.int(near.length)], want, arch);
}
function tryDock(S: SimCore, k: Dock, want: number, arch: Ped['arch']) {
  const net = S.net, all = list(S); if (S.vehicles.length >= S.maxVehicles + 4) return;
  const L = net.g.links[k.lane]; let n = 0, inAll = 0;
  for (const d of all) if (d.bay) { inAll++; if (net.g.links[d.v.link].group === k.group) n++; }
  if (n >= want || inAll >= (S.maxVehicles <= 110 ? 2 : 6)) return;
  for (const d of all) { const o = placeOf(S, d); if (hyp(o.x - k.at.x, o.z - k.at.z) < 28) return; }
  sampleAt(L.pts, net.cum[k.lane], k.s, tmp); const x = tmp[0], z = tmp[1]; if (S.t > 20 && !hiddenSpawn(S, x, z, 35)) return;
  if (S.occ[k.lane].some((o) => Math.abs(o.s - k.s) < 4.8 + o.len / 2) || missionNear(S, x, z) || !slotClear(S, { link: k.lane, len: 8, wid: 2.5 }, L, k.s)) return;
  const v = makeVehicle(S, 'truck', S.rng.next() < 0.75 ? 'box_truck' : 'step_van', arch, k.lane, k.s);
  v.state = 'doubleParked'; v.v = 0; v.passable = true; v.kerb = 1; v.latTarget = v.lat = (L.width - v.wid) / 2 - 0.2; v.dpDone = v.dvDone = true; v.stopKind = 'delivery'; v.dwell = 900;
  all.push({ v, spot: -1, ped: null, phase: 1, trips: 0, leg: 0, timer: S.rng.range(300, 780), tgx: 0, tgz: 0, kx: 0, kz: 0, cx: 0, cz: 0, at: k.at, bay: k.bay, mate: null });
  S.stats.doubleParks++; S.emit('doubleParked', { id: v.id, x: v.x, z: v.z, until: S.t + v.dwell }); S.emit('deliveryStart', { id: v.id, x: v.x, z: v.z, spot: -1, bay: k.bay.id });
}
function goTo(p: Ped, x: number, z: number, road: boolean) { p.state = 'free'; p.tx = x; p.tz = z; p.then = 'deliver'; p.roadLeg = road; }

/** per frame: settle, spawn the driver, run his trips, abandon if he's gone (fled, shot, culled) */
export function stepDeliveries(S: SimCore, dt: number) {
  const all = list(S);
  for (let i = all.length - 1; i >= 0; i--) {
    const d = all[i], v = d.v;
    if (!v.alive || (d.phase === 0 && (v.stopKind !== 'delivery' || v.state !== 'drive' || v.stopLink < 0)) || (d.phase > 0 && v.state !== 'doubleParked')) {
      if (v.stopKind === 'delivery' && v.state === 'drive') { v.stopKind = ''; v.stopLink = -1; v.stopAt = -1; }
      release(S, d, i); continue;
    }
    if (d.phase === 1) {
      if (Math.abs(v.lat - v.latTarget) > 0.05) continue;
      waypoints(S, d);
      const camD = hyp(v.x - S.focus.x, v.z - S.focus.z);
      let driverArch = driverArchOf.get(S); if (driverArch === undefined) { driverArch = S.reg.list.find((a) => a.def.id === 'npc.delivery_driver') ?? null; driverArchOf.set(S, driverArch); }
      const p = camD < DRIVER_R && driverArch && S.peds.length < S.maxPeds + 10 ? spawnPedNear(S, d.tgx, d.tgz, driverArch, 25) : null;
      if (!p && d.bay && v.dwell > 60) continue; // (it stands there; the men are drawn once someone's near enough to see them)
      if (!p) { d.phase = 9; v.dwell = Math.min(v.dwell, 30 + S.rng.next() * 60); continue; }
      p.x = p.px = d.tgx; p.z = p.pz = d.tgz; p.y = 0; p.onRoad = true; p.speed = 1.0 + S.rng.next() * 0.2;
      p.deliverV = v.id; p.kx = d.kx; p.kz = d.kz; p.carry = loadOf(d); p.carryUntil = Infinity; // (not a shopping bag: it doesn't run out)
      d.ped = p; d.trips = d.bay ? 99 : 2 + S.rng.int(3); if (d.bay) addMate(S, d, driverArch!); d.leg = 0; d.phase = 2;
      v.dwell = d.timer + 60; // (the driver decides when it ends; d.timer caps the trips, this is the backstop)
      goTo(p, d.kx, d.kz, true);
      continue;
    }
    if (d.phase === 2 || d.phase === 3) {
      const p = d.ped!;
      if ((d.timer -= dt) <= 0 && d.phase === 2) { d.trips = 0; } // (out of time: this is the last trip)
      if (!p.alive || p.deliverV !== v.id || (p.state !== 'free' && p.state !== 'deliver')) { d.ped = null; if (p.deliverV === v.id) freeDriver(S, p); d.phase = 9; v.dwell = Math.min(v.dwell, 20); continue; }
      if (d.mate && (!d.mate.alive || d.mate.state !== 'deliver')) { if (d.mate.deliverV === v.id) freeDriver(S, d.mate); d.mate = null; }
      if (p.state === 'deliver' && (p.timer -= dt) <= 0) nextLeg(d, p);
    }
  }
}

/** traffic.ts: an ambulance is stuck behind the truck. The driver drops what he's doing, runs to the cab and pulls off. False: no driver at work here. */
export function hurryDriver(S: SimCore, v: Vehicle): boolean {
  const d = list(S).find((r) => r.v === v); if (!d || !d.ped || (d.phase !== 2 && d.phase !== 3)) return false;
  const p = d.ped; if (p.speed > 2) return true; // (on his way)
  p.speed = 2.6; d.trips = 0; p.timer = 0;
  if (d.leg === 0 && p.onRoad || d.leg === 3) { d.leg = 4; d.phase = 3; p.carry = undefined; goTo(p, d.cx, d.cz, true); }
  else if (d.leg === 1 || d.leg === 0) { d.leg = 2; p.carry = emptyOf(d); goTo(p, d.kx, d.kz, false); }
  return true;
}
/** stepFree reached a way point (then === 'deliver') */
export function driverArrived(S: SimCore, p: Ped) {
  const d = list(S).find((r) => r.ped === p); if (!d) { p.deliverV = undefined; p.roadLeg = false; p.state = 'free'; p.then = 'attach'; p.tx = p.x; p.tz = p.z; p.toEdge = p.edge; p.toS = p.s; return; }
  const q = placeOf(S, d);
  switch (d.leg) {
    case 0: d.leg = 1; goTo(p, q.x, q.z, false); break; // kerb -> the shop door
    case 1: p.state = 'deliver'; p.timer = 3 + S.rng.next() * 3; p.yaw = q.heading + Math.PI; p.v = 0; break; // at the door: wheel the stack in
    case 2: d.leg = 3; goTo(p, d.tgx, d.tgz, true); break; // kerb -> tailgate
    case 3: p.state = 'deliver'; p.timer = 4 + S.rng.next() * 3; p.yaw = d.v.yaw; p.v = 0; break; // at the tailgate: stack the next load
    case 4: { // at the cab: in, and away
      const v = d.v; d.ped = null; p.deliverV = undefined; p.roadLeg = false; p.carry = undefined;
      despawnPed(S, p); S.stats.despawnedP++;
      v.dwell = 0.5; d.phase = 9; break;
    }
  }
}
/** the stand at the door or the tailgate is over */
function nextLeg(d: Delivery, p: Ped) {
  if (d.leg === 1) { d.leg = 2; p.carry = emptyOf(d); goTo(p, d.kx, d.kz, false); return; }
  // at the tailgate
  d.trips--;
  if (d.trips > 0) { d.leg = 0; p.carry = loadOf(d); goTo(p, d.kx, d.kz, true); return; }
  d.leg = 4; d.phase = 3; p.carry = undefined; goTo(p, d.cx, d.cz, true);
}
