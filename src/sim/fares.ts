/**
 * Getting into and out of a cab at the kerb (seen on film: the fare stood beside the cab and was gone).
 *
 * In: the cab stops, the fare steps over to the kerbside rear door (`act:enterCar`, or `act:enterCarL` at a left-hand kerb,
 * IN_T s), the door shuts, a moment for "where to?", and the cab pulls out. Out: they pay, get out (`act:exitCar` /
 * `act:exitCarL`, OUT_T s) and walk off. `carDoor {vehicle, door: 'rear_r' | 'rear_l', ped, act: 'enter' | 'exit', duration}`
 * is the door's cue for vehicles and audio. Someone who runs off isn't picked up.
 */
import { hyp, projectOnPoly, sampleAt } from './geom';
import { kerbside, despawnPed, goFree, reproject, roadway, spawnPedNear } from './peds';
const SIDEWALK_Y = 0.15;
import { goingHome } from './traffic';
import type { Ped, SimCore, Vehicle } from './state';

export const IN_T = 1.6, OUT_T = 1.5;
interface Fare { v: Vehicle; ped: number; phase: 'walk' | 'in' | 'pay' | 'out' | 'away'; t: number; /** still to walk: x, z, x, z... */ way: number[] }

/** Cars parked between this one and the curb (k: 1 on its right): the gap in their row nearest to `from` (m ahead of the car's middle), as two points [by the curb, by the car]; nothing when it's clear. */
export function gapWay(S: SimCore, v: Vehicle, k: 1 | -1, from = -0.5): number[] {
  if (!S.parked?.occupied(v.link, v.s + from - 1.1, v.s + from + 1.1, k)) return [];
  for (let i = 1; i <= 72; i++) {
    const o = (i & 1 ? -1 : 1) * Math.ceil(i / 2) * 0.2 + from; if (S.parked.occupied(v.link, v.s + o - 0.2, v.s + o + 0.2, k)) continue;
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), at = (off: number) => [v.x + fx * o - fz * k * off, v.z + fz * o + fx * k * off];
    return [...at(v.wid / 2 + 3.3), ...at(v.wid / 2 + 0.36)];
  }
  return [];
}

export class Fares {
  private list: Fare[] = []; private busy = new Set<number>(); entered = 0; left = 0;
  constructor(private S: SimCore) {}
  /** the kerbside rear door: where someone using it stands */
  private door(v: Vehicle) {
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), k = v.kerb < 0 ? -1 : 1, off = v.wid / 2 + 0.38;
    return { x: v.x - fz * k * off - fx * 0.55, z: v.z + fx * k * off - fz * 0.55, /** facing the car */ yaw: Math.atan2(-fz * k, fx * k), side: k > 0 ? '' : 'L', name: k > 0 ? 'rear_r' : 'rear_l' };
  }
  /** From the sidewalk to the cab's door, as points to walk: straight over, or, with cars parked between, through the nearest gap in the row. */
  private way(v: Vehicle, d: { x: number; z: number }): number[] {
    return [...gapWay(this.S, v, v.kerb < 0 ? -1 : 1), d.x, d.z];
  }
  step() {
    const S = this.S;
    for (const v of S.vehicles) {
      if (v.kind !== 'cab' || v.state !== 'curb' || v.ride || this.busy.has(v.id)) continue;
      if (v.stopKind === 'pickup' && v.hail) {
        const p = S.pedById.get(v.hail.ped); if (!p || !p.alive || p.scriptId || p.state !== 'hail') continue;
        const d = this.door(v), far = hyp(d.x - p.x, d.z - p.z); if (far > 18) continue;
        const way = this.way(v, d); goFree(p, way[0], way[1], 'marquee'); p.speed = Math.max(p.speed, 1.75); /* (nobody strolls to a cab that's holding up the lane) */ v.dwell = Math.max(v.dwell, (far + way.length) / 1.5 + IN_T + 3); this.add({ v, ped: p.id, phase: 'walk', t: S.t, way: way.slice(2) });
      } else if (v.stopKind === 'dropoff') { v.dwell = Math.max(v.dwell, 5.5); this.add({ v, ped: -1, phase: 'pay', t: S.t + S.rng.range(1, 2.5), way: [] }); }
    }
    if (!this.list.length) return;
    let n = 0; for (const f of this.list) if (this.run(f)) this.list[n++] = f; else this.busy.delete(f.v.id); this.list.length = n;
  }
  private add(f: Fare) { this.list.push(f); this.busy.add(f.v.id); }
  /** off the kerb or not: at the road's own height there, and traffic sees them */
  private level(v: Vehicle, p: Ped) { const g = this.S.net.g, R = g.roads[g.links[v.link].owner], on = projectOnPoly(R.pts, p.x, p.z).d < R.width / 2 + 0.5 || roadway(this.S, p.x, p.z) || (p.then === 'marquee' && hyp(p.tx - v.x, p.tz - v.z) < 3 && hyp(p.x - p.tx, p.z - p.tz) < 1.05 && !kerbside(this.S, p.x, p.z)); /* (the last meter to a cab's door, where the curb stands back from the street's usual width) */ /* (the next street too, where two run side by side) */ p.roadLeg = on; p.onRoad = on; p.y = on ? 0 : SIDEWALK_Y; }
  private act(p: Ped, name: string, yaw: number) { p.state = 'act'; p.actName = name; p.actPrev = 'walk'; p.timer = Infinity; p.v = 0; p.faceYaw = yaw; }
  /** false: done with it */
  private run(f: Fare): boolean {
    const S = this.S, v = f.v, p = f.ped >= 0 ? S.pedById.get(f.ped) : undefined, there = v.alive && v.state === 'curb';
    if (p && p.alive && f.phase !== 'pay' && (p.state === 'act' || p.state === 'free')) this.level(v, p);
    if (f.phase === 'walk') {
      if (!p || !p.alive || !there || p.state !== 'free' || S.t > f.t + 25) { this.drop(v, p); return false; } // (ran, or never got there: the cab goes without them)
      if (p.then !== '') return true;
      if (f.way.length) { goFree(p, f.way[0], f.way[1], 'marquee'); f.way.splice(0, 2); return true; }
      const d = this.door(v); this.act(p, `enterCar${d.side}`, d.yaw); f.phase = 'in'; f.t = S.t + IN_T; v.dwell = IN_T + 1.3;
      S.emit('carDoor', { vehicle: v.id, door: d.name, ped: p.id, act: 'enter', duration: IN_T, x: p.x, z: p.z }); return true;
    }
    if (f.phase === 'in') {
      if (!p || !p.alive || p.state !== 'act' || !there) { this.drop(v, p); return false; }
      if (S.t < f.t) return true;
      const h = v.hail; if (h) { const i = S.hails.indexOf(h); if (i >= 0) S.hails.splice(i, 1); } p.hail = null; v.hail = null; v.fare = true; v.fareT = S.rng.range(60, 200);
      despawnPed(S, p); S.stats.boardings++; this.entered++; return false;
    }
    if (f.phase === 'pay') {
      if (!there || v.stopKind !== 'dropoff') return false;
      if (S.t < f.t) return true;
      const guest = S.hotels?.guestOf(v), arch = guest ? S.reg.list.find((a) => a.def.id === guest) ?? null : S.peds.length < S.maxPeds ? S.reg.pick((a) => a.behaviour === 'walker' || a.behaviour === 'commuter', v.x, v.z, S.minute, S.rng.next()) : null, d = this.door(v);
      const q = arch && spawnPedNear(S, d.x, d.z, arch, 9); v.stopKind = 'dropped'; v.fare = false; v.offDuty = goingHome(S, v); S.stats.dropoffs++; if (!q) return false; if (guest) S.hotels!.out.add(q.id);
      q.x = q.px = d.x; q.z = q.pz = d.z; q.yaw = q.pyaw = d.yaw + Math.PI; this.level(v, q); this.act(q, `exitCar${d.side}`, q.yaw); f.ped = q.id; f.phase = 'out'; f.t = S.t + OUT_T; v.dwell = OUT_T + 0.9; this.left++;
      S.emit('carDoor', { vehicle: v.id, door: d.name, ped: q.id, act: 'exit', duration: OUT_T, x: d.x, z: d.z }); S.emit('cabAlight', { id: q.id, x: d.x, z: d.z }); return true;
    }
    // out: off onto the sidewalk, round the parked cars if there are any
    if (f.phase === 'away') { if (!p || !p.alive || p.state !== 'free') return false; if (p.then !== '') return true; if (f.way.length) { goFree(p, f.way[0], f.way[1], 'marquee'); f.way.splice(0, 2); return true; } this.onto2(p); return false; }
    if (!p || !p.alive || p.state !== 'act') return false;
    if (S.t < f.t) return true;
    p.actName = ''; p.faceYaw = undefined; const w = this.way(v, this.door(v)); // (the same way, backwards)
    if (w.length > 2) { f.phase = 'away'; f.way = [w[0], w[1]]; goFree(p, w[2], w[3], 'marquee'); return true; }
    this.onto2(p); return false;
  }
  private onto2(p: Ped) { const x = p.x, z = p.z; reproject(this.S, p, 9); p.toEdge = p.edge; p.toS = p.s; const s = this.onto(p); p.x = x; p.z = z; goFree(p, s.x, s.z, 'attach'); }
  private onto(p: Ped) { const S = this.S, E = S.net.g.walkEdges[p.edge], o = [0, 0, 0, 0]; sampleAt(E.pts, S.net.walkCum[p.edge], p.s, o); return { x: o[0], z: o[1] }; }
  private drop(v: Vehicle, p?: Ped) {
    const h = v.hail; if (h) { const i = this.S.hails.indexOf(h); if (i >= 0) this.S.hails.splice(i, 1); v.hail = null; }
    if (p && p.alive) { p.hail = null; p.speed = Math.min(p.speed, p.arch.walkSpeed); if (p.state === 'free' && p.then === 'marquee') { p.toEdge = p.edge; p.toS = p.s; p.then = 'attach'; const s = this.onto(p); p.tx = s.x; p.tz = s.z; } }
    if (v.state === 'curb') v.dwell = Math.min(v.dwell, 1.2);
  }
}
