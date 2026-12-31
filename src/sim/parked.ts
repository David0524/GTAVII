/**
 * Parked cars in the kerb parking lanes (VISUAL_BAR "parked cars on every kerb"; requests item 5).
 *
 * Static: the engine instances them through the vehicles traffic renderer; they never move. They're the
 * sim's so the kerb rules and the cars agree, and so sim traffic can use the gaps:
 *  - a slot every ~6.3 m along each kerb-side lane whose parking lane is on roadway ground (lanes.ts kerb
 *    room), clear of the corners;
 *  - empty where `Parking.rule` says no (hydrants, bus stops, corners, avenue rush-hour no-standing, the
 *    alternate-side cleaning window) — the same rules the traffic agents ticket by;
 *  - otherwise occupied ~88% (busier at night), deterministic per slot and day; class/variant by slot.
 * Traffic uses `occupied(lane, s0, s1)`: siren gutter runs, pull-overs and kerb stops only where there's a gap
 * (otherwise cabs and vans stop at the lane edge: double-parked, 1974-style).
 */
import { LinkFlag, LinkKind } from './laneFormat';
import { sampleAt, projectOnPoly, hyp } from './geom';
import type { SimCore } from './state';
import type { KerbPlace, Parking } from './parking';
import type { VehicleClass } from '../shared/traffic';

export interface ParkedCar { x: number; z: number; yaw: number; vclass: VehicleClass; variant: number; len: number; wid: number; lane: number; s: number; side: 1 | -1; /** a hotel's cab rank (waiting taxi) */ stand?: boolean; /** a truck loading at an avenue kerb (business day: rear doors open, a man with a hand truck) */ loading?: boolean;
  /** unit vector (world x/z) from the car's centre toward the kerb, and the kerb line's distance along it from (x, z) (engine places by width: kerb line − (W/2 + gap)) */ kerbX: number; kerbZ: number; kerbOff: number }

interface Slot { s: number; x: number; z: number; yaw: number; vclass: VehicleClass; variant: number; len: number; wid: number; h: number; /** what never changes about the spot (parking.ts) */ place?: KerbPlace; stand?: boolean;
  /** a truck loading (avenue kerb, business day) in place of the slot's own car, which `base` keeps */ loading?: boolean; /** a truck's place taken by a car for the night */ swap?: boolean; /** by an open freight hall */ hall?: boolean; base?: [VehicleClass, number, number, number] }
interface LaneSlots { side: 1 | -1; slots: Slot[]; bucket: number; occ: Uint8Array; /** a garment street */ trucks: boolean; /** things standing in this parking lane (setKerbBlocks), m along the lane */ blocks: number[] }

const CAR_PITCH = 6.3, TRUCK_PITCH = 8.7, END_CLEAR = 8;
/** the kerb line from a slot's centre (measured over the map: road polygon edge 1.20 m, p10-p90 1.20-1.25) */
export const KERB_FROM_SLOT = 1.2;
/** share of the one-way avenues' right-kerb slots with a truck loading through the business day */
const LOADING_FILL = 0.6;
export const CLASSES: [VehicleClass, number, number, number][] = [ // class, weight, len, wid
  ['sedan', 0.34, 5.4, 2.0], ['hardtop', 0.22, 5.3, 2.0], ['compact', 0.15, 4.6, 1.8], ['wagon', 0.12, 5.6, 2.0],
  ['taxi', 0.04, 5.3, 2.0], ['step_van', 0.05, 6.5, 2.3], ['box_truck', 0.04, 8.0, 2.5], ['motorcycle', 0.04, 2.2, 0.8],
];
const tmp = [0, 0, 0, 0];
/** room between two parked bumpers with their middles `pitch` apart */
export const bumpersApart = (a: number, b: number, pitch: number) => (a + b) / 2 <= pitch - 0.2;
export function hash(a: number, b: number) { let h = (Math.imul(a | 0, 2246822519) ^ Math.imul(b | 0, 3266489917)) >>> 0; h = Math.imul(h ^ (h >>> 15), 668265263) >>> 0; return (h ^ (h >>> 13)) >>> 0; }

/** clear parking lane either side of something standing in it (weather's steam stacks) */
const BLOCK_CLEAR = 4;
/** kerb kept clear either side of a hero door's opening (m) */
const KEEP_CLEAR = 3;
export class ParkedCars {
  private lanes = new Map<number, LaneSlots[]>();

  /** hero interiors' street doors (outward = (-sin yaw, -cos yaw)): their kerb stays clear (gameplay, 9 Dec: a parked car
   *  walled off the Corwin's door and the camera framed a car door instead of the hotel) */
  private heroDoors: { x: number; z: number; yaw: number; width: number; hotel: boolean }[] = [];
  setHeroDoors(doors: { id?: string; x: number; z: number; yaw: number; width?: number }[]) {
    this.heroDoors = doors.map((d) => ({ x: d.x, z: d.z, yaw: d.yaw, width: d.width ?? 1.6, hotel: /lobby|hotel/.test(d.id ?? '') }));
    for (const ks of this.lanes.values()) for (const ls of ks) ls.bucket = -1;
  }
  /** Things standing in the parking lane itself (weather's steam stacks): no car parks within BLOCK_CLEAR m either side,
   *  and nothing pulls in there (`occupied` and `nextAhead` count them) */
  /** curb kept free in front of the open freight halls on these streets: that's where the carts go in and out of the road */
  private halls: { x: number; z: number }[] = [];
  setHalls(h: { x: number; z: number }[]) { this.halls = h; this.lanes.clear(); this.warmed = 0; }
  private kerbBlocks: { x: number; z: number }[] = [];
  setKerbBlocks(points: { x: number; z: number }[]) { this.kerbBlocks = points.map((p) => ({ x: p.x, z: p.z })); this.lanes.clear(); this.warmed = 0; }
  /** Would a car in this slot stand within KEEP_CLEAR m (either side) of a hero door's opening, at its kerb? */
  private nearHeroDoor(sl: { x: number; z: number; yaw: number; len: number }): boolean {
    for (const d of this.heroDoors) {
      const ox = -Math.sin(d.yaw), oz = -Math.cos(d.yaw), rx = sl.x - d.x, rz = sl.z - d.z;
      const out = rx * ox + rz * oz, along = Math.abs(rx * oz - rz * ox); // (out from the facade; along it)
      if (out > 0 && out < 12.7 && along < sl.len / 2 + d.width / 2 + KEEP_CLEAR) return true;
    }
    return false;
  }
  /** vehicles' distinctVariant (src/vehicles/variety.ts), injected by the engine so the sim doesn't import the vehicle
   *  registry: each slot's variant steps until its look differs from the car behind it (no identical neighbours) */
  private variety: ((vclass: VehicleClass, variant: number, neighbours: readonly (readonly [VehicleClass, number])[]) => number) | null = null;
  setVariety(fn: ParkedCars['variety']) { this.variety = fn; this.lanes.clear(); this.warmed = 0; }
  /** The kerb just past a hotel door's clear zone (either side, up to 12 m past it): the hotel's cab rank (vehicles: a row of
   *  waiting cabs is a 1974 hotel front; the renderer draws parked taxis). */
  private atCabStand(sl: { x: number; z: number; yaw: number; len: number }): boolean {
    for (const d of this.heroDoors) {
      if (!d.hotel) continue;
      const ox = -Math.sin(d.yaw), oz = -Math.cos(d.yaw), rx = sl.x - d.x, rz = sl.z - d.z;
      const out = rx * ox + rz * oz, along = rx * oz - rz * ox, clear = sl.len / 2 + d.width / 2 + KEEP_CLEAR;
      if (out > 0 && out < 12 && Math.abs(along) > clear && Math.abs(along) < clear + 12) return true;
    }
    return false;
  }
  constructor(private S: SimCore, private parking: Parking) { parking.onReserve = () => { for (const ks of this.lanes.values()) for (const ls of ks) ls.bucket = -1; }; }

  /** Kerb sides of lane l that have a parking lane: right (lane 0), and left on one-ways (last lane);
   *  a single-lane one-way street has both. */
  private sidesOf(l: number): (1 | -1)[] {
    const g = this.S.net.g, L = g.links[l];
    if (L.kind !== LinkKind.Lane) return [];
    const R = g.roads[L.owner];
    if (g.names[R.name] === '') return [];
    const out: (1 | -1)[] = [];
    if (L.laneIndex === 0 && (L.flags & LinkFlag.RightKerbRoom)) out.push(1);
    if (R.oneway !== 0 && L.laneIndex === L.laneCount - 1 && (L.flags & LinkFlag.LeftKerbRoom)) out.push(-1);
    return out;
  }

  private garment: { minX: number; maxX: number; minZ: number; maxZ: number } | null | undefined;
  /** a cross street of the Garment District: on a working day its curbs are trucks loading, box truck behind box truck (Documerica, April 1973), a car here and there */
  private truckStreet(l: number): boolean {
    this.garment ??= this.S.reg.areas.resolve('garment district') ?? null; const A = this.garment, P = this.S.net.g.links[l].pts, n = P.length; if (!A) return false;
    const x = (P[0] + P[n - 2]) / 2, z = (P[1] + P[n - 1]) / 2; return Math.abs(P[n - 2] - P[0]) > 2 * Math.abs(P[n - 1] - P[1]) && x > A.minX && x < A.maxX && z > A.minZ && z < A.maxZ;
  }
  private build(l: number, side: 1 | -1): LaneSlots | null {
    const net = this.S.net, L = net.g.links[l], len = net.len[l], trucks = this.truckStreet(l), PITCH = trucks ? TRUCK_PITCH : CAR_PITCH;
    if (len < 2 * END_CLEAR + PITCH) return null;
    const lat = side * (L.width / 2 + 1.2);
    const slots: Slot[] = [];
    let k = 0;
    for (let s = END_CLEAR + PITCH / 2; s <= len - END_CLEAR - PITCH / 2; s += PITCH, k++) {
      sampleAt(L.pts, net.cum[l], s, tmp);
      const x = tmp[0] - tmp[3] * lat, z = tmp[1] + tmp[2] * lat; // right of travel = (-dz, dx)
      const h = hash(l * 131 + k + (side < 0 ? 7919 : 0), 7741);
      let r = (h % 10000) / 10000, ci = 0;
      for (; ci < CLASSES.length - 1; ci++) { if (r < CLASSES[ci][1]) break; r -= CLASSES[ci][1]; }
      const prev = slots[slots.length - 1];
      const [vclass, , cl, cw] = CLASSES[ci];
      const variant = this.variety ? this.variety(vclass, hash(h, 31) & 0x3fffffff, prev ? [[prev.vclass, prev.variant]] : []) : hash(h, 31) & 0x3fffffff;
      slots.push({ s, x, z, yaw: Math.atan2(-tmp[2], -tmp[3]), vclass, variant, len: cl, wid: cw, h, stand: false, loading: false, swap: false, base: undefined, place: undefined, hall: false });
    }
    const blocks: number[] = [];
    for (const b of this.kerbBlocks) { const p = projectOnPoly(L.pts, b.x, b.z); if (p.s > 0.5 && p.s < len - 0.5 && p.side === side && p.d > L.width / 2 - 0.5 && p.d < L.width / 2 + 2.6) blocks.push(p.s); }
    if (trucks) for (const b of this.halls) { const p = projectOnPoly(L.pts, b.x, b.z); if (p.side === side && p.d < L.width / 2 + 9) for (const q of slots) if (Math.abs(q.s - p.s) < q.len / 2 + 1.2) q.hall = true; }
    return { side, slots, bucket: -1, occ: new Uint8Array(slots.length), blocks, trucks };
  }

  private kerbs(l: number): LaneSlots[] {
    let ks = this.lanes.get(l);
    if (ks === undefined) { ks = this.sidesOf(l).map((sd) => this.build(l, sd)).filter((x): x is LaneSlots => !!x); this.lanes.set(l, ks); }
    // occupancy is re-evaluated per quarter hour and day (cleaning windows, no-standing hours)
    const S = this.S, bucket = this.parking.dow * 96 + Math.floor(S.minute / 15);
    const L0 = S.net.g.links[l], oneway = S.net.g.roads[L0.owner].oneway !== 0;
    for (const ls of ks) if (ls.bucket !== bucket) {
      ls.bucket = bucket;
      const night = S.minute < 6 * 60 || S.minute >= 20 * 60, fill = night ? 0.93 : 0.86;
      const cabs = S.minute >= 7 * 60 || S.minute < 2 * 60; // (the rank works from breakfast to the late shows)
      ls.slots.forEach((sl, i) => {
        if (ls.blocks.some((b) => Math.abs(sl.s - b) < sl.len / 2 + BLOCK_CLEAR)) { ls.occ[i] = 0; return; }
        const roll = (hash(sl.h, this.parking.dow + 11) % 10000) / 10000;
        if (this.heroDoors.length && this.atCabStand(sl)) { // cab rank: taxis, waiting, most of the day
          sl.stand = true; sl.vclass = 'taxi'; sl.len = 5.3; sl.wid = 2.0;
          ls.occ[i] = cabs && roll < 0.9 && !this.nearHeroDoor(sl) ? 1 : 0; return;
        }
        if (sl.loading || sl.swap) { sl.loading = sl.swap = false; sl.vclass = sl.base![0]; sl.variant = sl.base![1]; sl.len = sl.base![2]; sl.wid = sl.base![3]; }
        // the delivery trucks have gone home by seven, outside the Garment District: cars stand in their places before the hotels, theaters and restaurants till morning
        if (!ls.trucks && (S.minute >= 19 * 60 || S.minute < 6 * 60) && (sl.vclass === 'box_truck' || sl.vclass === 'step_van')) {
          sl.base = [sl.vclass, sl.variant, sl.len, sl.wid]; sl.swap = true; const [vc, , ln, wd] = CLASSES[hash(sl.h, 53) % 4];
          sl.vclass = vc; sl.len = ln; sl.wid = wd; sl.variant = this.variety ? this.variety(vc, hash(sl.h, 59) & 0x3fffffff, []) : hash(sl.h, 59) & 0x3fffffff;
        }
        const rule = this.parking.rule(sl.x, sl.z, S.minute, this.parking.dow, sl.place ??= this.parking.place(sl.x, sl.z)), door = this.heroDoors.length && this.nearHeroDoor(sl);
        ls.occ[i] = roll < fill && rule.allowed && !door ? 1 : 0;
        // "No Standing 7 AM - 7 PM Except Trucks Loading": the avenues' right kerb by day is delivery vans and box
        // trucks loading (and the odd cab), in loose runs. One-ways only: their left kerb is the siren gutter, kept open
        const street = ls.trucks && !door && !rule.reasons.some((q) => /vendor|hydrant|bus stop|corner/.test(q)) && this.parking.dow >= 1 && this.parking.dow <= 5 && S.minute >= 7 * 60 && S.minute < 18 * 60, free = street && (sl.hall || roll > 0.93); if (free) ls.occ[i] = 0;
        if (!free && (street || (!ls.occ[i] && !door && ls.side > 0 && rule.reasons.length === 1 && rule.reasons[0] === 'no standing (business day)' && oneway))) {
          const lr = (hash(sl.h, this.parking.dow * 7 + 3) % 10000) / 10000;
          const k = hash(sl.h, 977) % 100, PITCH = ls.trucks ? TRUCK_PITCH : CAR_PITCH, [vc, ln, wd]: [VehicleClass, number, number] = k < 48 ? ['step_van', 6.5, 2.3] : k < 88 ? ['box_truck', 8.0, 2.5] : ['taxi', 5.3, 2.0];
          const prev = i > 0 && ls.occ[i - 1] === 1 ? ls.slots[i - 1] : null, fits = !prev || (prev.len + ln) / 2 <= PITCH - 0.3; // (bumpers apart)
          if (lr < (street ? 0.74 : LOADING_FILL) && fits) {
            if (!sl.base) sl.base = [sl.vclass, sl.variant, sl.len, sl.wid];
            sl.loading = true; sl.vclass = vc; sl.len = ln; sl.wid = wd; sl.variant = this.variety ? this.variety(vc, hash(sl.h, 41) & 0x3fffffff, []) : hash(sl.h, 41) & 0x3fffffff;
            ls.occ[i] = 1;
          }
        }
      });
      // (an 8 m truck takes more than one place: the one behind it stays empty)
      for (let i = 1; i < ls.slots.length; i++) if (ls.occ[i] && ls.occ[i - 1] && !bumpersApart(ls.slots[i - 1].len, ls.slots[i].len, hyp(ls.slots[i].x - ls.slots[i - 1].x, ls.slots[i].z - ls.slots[i - 1].z))) ls.occ[i] = 0;
    }
    return ks;
  }

  /** One street a step: work out the unchanging part of its parking slots before anyone asks. A siren's route search
   *  asks about hundreds of streets in one frame (a 45 ms hitch at the first ambulance). It changes no result. */
  private warmed = 0;
  warm() {
    const links = this.S.net.g.links;
    for (let tries = 0; this.warmed < links.length && tries < 40; tries++) {
      const l = this.warmed++; if (links[l].kind !== LinkKind.Lane) continue;
      const ks = this.kerbs(l); if (ks.length) { for (const ls of ks) for (const sl of ls.slots) sl.place ??= this.parking.place(sl.x, sl.z); return; }
    }
  }

  /** Is any parked car beside lane l (either kerb it has) between s0 and s1 (m along the lane)? `side`: only that kerb. */
  occupied(l: number, s0: number, s1: number, side?: 1 | -1, parkedOnly = false): boolean {
    if (!parkedOnly && this.halls.length) for (const ls of this.kerbs(l)) if (ls.trucks && (!side || ls.side === side)) for (let i = 0; i < ls.slots.length; i++) { const q = ls.slots[i]; if (q.hall && !ls.occ[i] && q.s + q.len / 2 > s0 && q.s - q.len / 2 < s1) return true; } // (nobody pulls in where the carts come out)
    return this.standing(l, s0, s1, side, parkedOnly);
  }
  /** a way through the parked row there, for a cart */
  gapAt(l: number, s0: number, s1: number, side: 1 | -1): boolean { return !this.standing(l, s0, s1, side); }
  private standing(l: number, s0: number, s1: number, side?: 1 | -1, parkedOnly = false): boolean {
    for (const ls of this.kerbs(l)) {
      if (side && ls.side !== side) continue;
      for (const b of ls.blocks) if (b + BLOCK_CLEAR > s0 && b - BLOCK_CLEAR < s1) return true;
      for (let i = 0; i < ls.slots.length; i++) {
        const sl = ls.slots[i];
        if (ls.occ[i] && !(parkedOnly && sl.loading) && sl.s + sl.len / 2 > s0 && sl.s - sl.len / 2 < s1) return true;
      }
    }
    return false;
  }

  /** Arc position of the rear of the next parked car ahead of s on that kerb of lane l (Infinity if none). */
  nextAhead(l: number, s: number, side: 1 | -1): number {
    let best = Infinity;
    for (const ls of this.kerbs(l)) {
      if (ls.side !== side) continue;
      for (const b of ls.blocks) if (b + 1 > s && b - 1 < best) best = b - 1;
      for (let i = 0; i < ls.slots.length; i++) { const sl = ls.slots[i]; const rear = sl.s - sl.len / 2; if (ls.occ[i] && sl.s + sl.len / 2 > s && rear < best) best = rear; }
    }
    return best;
  }

  /** Parked cars within r of (x, z). */
  near(x: number, z: number, r: number): ParkedCar[] {
    const net = this.S.net, out: ParkedCar[] = [];
    for (const l of net.lanesNear(x, z, r + 10, new Set())) {
      for (const ls of this.kerbs(l)) ls.slots.forEach((sl, i) => {
        if (!ls.occ[i] || hyp(sl.x - x, sl.z - z) > r || this.S.march?.covers(sl.x, sl.z)) return;
        // (the slot line is 1.2 m in from the kerb: a car clears it by 0.2 m. A step van or box truck is wider, so it
        //  stands further out, keeping the same 0.2 m off the kerb, not up on it: engine's 23rd and Broadway shot)
        const dIn = Math.max(0, sl.wid / 2 - 1.0), cx = sl.x - ls.side * Math.cos(sl.yaw) * dIn, cz = sl.z + ls.side * Math.sin(sl.yaw) * dIn;
        out.push({ x: cx, z: cz, yaw: sl.yaw, vclass: sl.vclass, variant: sl.variant, len: sl.len, wid: sl.wid, lane: l, s: sl.s, side: ls.side, stand: sl.stand, loading: sl.loading, kerbX: ls.side * Math.cos(sl.yaw), kerbZ: -ls.side * Math.sin(sl.yaw), kerbOff: KERB_FROM_SLOT + dIn });
      });
    }
    return out;
  }
}
