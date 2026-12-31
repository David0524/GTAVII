/**
 * Getting into and out of a car on screen. The rules (theft, missions, the sim) take the car the moment `use` is pressed, as before; this
 * only carries the body there: along the car to the nearest free door, the door open, in, the door shut, and across the bench if it was the
 * passenger's. Until the lead sits, Driving holds the car. If a door can't be reached, `begin` says no and the lead is simply seated.
 */
import * as THREE from 'three/webgpu';
import type { Vehicle } from '../vehicles';

export type SeatClip = { clip: string; speed?: number; blendIn?: number };
type Side = 'driver' | 'passenger';
export interface DoorBody {
  /** the body on foot: where it stands (ground), which way it faces (0 = +z), how fast it goes */
  walk(x: number, y: number, z: number, yaw: number, vx: number, vz: number): void;
  /** the body in a seat; without a clip: as people sit there */
  seat(m: THREE.Matrix4, side: Side, c?: SeatClip): void;
  /** the hand next to the door on the door's grip (told every frame, the door moves); null: let go */
  hand?(which: 'l' | 'r', at: THREE.Vector3 | null, what?: string): void;
}
export interface DoorWorld { ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number | null; ground(x: number, z: number): number }

/** seconds in the clips car_enter_* and car_exit_* (tools/characters/moves-keyed.ts): the hips are on the seat, the end, and while the body goes from the road's height to the floor's */
const IN = { seated: 1.72, end: 1.95, rise: [1.12, 1.5] }, OUT = { end: 1.45, rise: [0.3, 0.6] };
/** where the clips stand: this far out from the seat and behind it, facing the car */
export const STAND = { out: 1.04, back: 0.42 };
/** the longest walk to a door, then the rest is made up in SLIP seconds */
const WALK_MAX = 1.5, SLIP = 0.2, SEAT_DROP = 0.514, SLIDE = 0.55;
/** how far the door goes open (of its whole swing); it moves as an arm moves it, not on a spring: seconds in the clips over which it is pulled open and drawn or sent shut */
const WIDE = 0.68, SWING = { in: [0.18, 0.62, 1.1, 1.66], out: [0.08, 0.5, 0.98, 1.44] };
/** taken away meanwhile (a mission's car, one that fell through the street): nothing more is asked of it */
const gone = (v: Vehicle) => (v as unknown as { disposed?: boolean }).disposed === true;
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class CarDoor {
  private phase: 'walk' | 'in' | 'slide' | 'out' | null = null; private t = 0; private side: Side = 'driver'; private v: Vehicle | null = null; private speed = 1;
  private path: { x: number; z: number }[] = []; private gone = 0; private length = 0; private pace = 2; private at = new THREE.Vector3(); private yaw = 0; private clock = 0; private closing: { v: Vehicle; side: Side; at: number }[] = [];
  constructor(private body: DoorBody, /** a seat as a place to sit, facing ahead (Driving.seatFacing) */ private seatOf: (v: Vehicle, side: Side) => THREE.Matrix4, private world: (v: Vehicle) => DoorWorld) {}

  /** on the way in: the car must wait */
  get entering() { return this.phase === 'walk' || this.phase === 'in' || this.phase === 'slide'; }
  /** on the way out: the body is not yet the player's */
  get leaving() { return this.phase === 'out'; }
  /** still outside: this can be called off, and the body stands at `spot` */
  get outside() { return this.phase === 'walk' || (this.phase === 'in' && this.t < 0.75); }
  /** the car he is getting into or out of, and how much of his weight it carries by now (0..1) */
  get car() { return this.v; }
  get weight() { return this.phase === 'in' ? ease(IN.rise[0], IN.seated, this.t) : this.phase === 'slide' ? 1 : this.phase === 'out' ? 1 - ease(OUT.rise[0], OUT.rise[1] + 0.15, this.t) : 0; }
  get spot() { return { x: this.at.x, y: this.at.y, z: this.at.z, yaw: this.yaw }; }

  private static local(v: Vehicle) {
    const inv = v.object.matrixWorld.clone().invert(), a = v.asset.lod0, seat = (s: Side) => new THREE.Vector3().setFromMatrixPosition(v.seatPose(s)).applyMatrix4(inv);
    return { inv, hw: a.halfW, z0: a.minZ, z1: a.maxZ, driver: seat('driver'), passenger: seat('passenger') };
  }

  /** Start getting in from (x, z). False if the car has no such doors or none can be reached. */
  begin(v: Vehicle, from: { x: number; y: number; z: number; yaw: number }, hurry: boolean): boolean {
    this.stop(); v.object.updateMatrixWorld(); const L = CarDoor.local(v), W = this.world(v), p = new THREE.Vector3(from.x, from.y, from.z).applyMatrix4(L.inv), M = 0.4;
    let best: { side: Side; pts: THREE.Vector3[]; d: number } | null = null;
    for (const side of ['driver', 'passenger'] as const) {
      const s = L[side], sg = Math.sign(s.x) || 1; if (v.doorOpen(side) === null || s.y > 0.85) continue; // a truck's or a bus's cab is climbed into: not these clips
      const stand = new THREE.Vector3(s.x + sg * STAND.out, 0, s.z + STAND.back);
      if (Math.abs(stand.x) < L.hw + 0.3) stand.x = sg * (L.hw + 0.3);
      const ways: THREE.Vector3[][] = [];
      if (p.x * sg > L.hw) ways.push([stand]);
      else for (const [zc, out] of [[L.z0 - M, p.z < L.z0], [L.z1 + M, p.z > L.z1]] as const) { const c2 = new THREE.Vector3(sg * (L.hw + M), 0, zc); ways.push(out ? [c2, stand] : [new THREE.Vector3(Math.sign(p.x || -sg) * (L.hw + M), 0, zc), c2, stand]); }
      for (const w of ways) {
        const pts = [p.clone().setY(0), ...w]; let d = side === 'passenger' ? 1.2 : 0; for (let i = 1; i < pts.length; i++) d += pts[i].distanceTo(pts[i - 1]);
        if (best && best.d <= d) continue; if (!this.free(v, W, pts, L.hw * sg, s.z)) continue; best = { side, pts, d };
      }
    }
    if (!best) return false;
    const out = best.pts.map((q) => q.applyMatrix4(v.object.matrixWorld)); this.path = out.map((q) => ({ x: q.x, z: q.z })); this.length = 0; for (let i = 1; i < out.length; i++) this.length += Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z);
    this.v = v; this.side = best.side; this.phase = 'walk'; this.t = 0; this.gone = 0; this.speed = hurry ? 1.3 : 1; this.at.set(from.x, from.y, from.z); this.yaw = from.yaw; this.pace = Math.min(4.6, Math.max(hurry ? 2.6 : 1.7, this.length / 1.15));
    return true;
  }
  /** nothing in the way of the walk, and room for the door and a body beside it */
  private free(v: Vehicle, W: DoorWorld, pts: THREE.Vector3[], skin: number, z: number) {
    const m = v.object.matrixWorld, a = new THREE.Vector3(), b = new THREE.Vector3();
    const clear = (p: THREE.Vector3, q: THREE.Vector3, skip: number) => { a.copy(p).applyMatrix4(m); b.copy(q).applyMatrix4(m); const y = W.ground(a.x, a.z) + 0.7; b.sub(a).setY(0); const n = b.length(); if (n <= skip + 0.05) return true; b.divideScalar(n); return W.ray(a.x + b.x * skip, y, a.z + b.z * skip, b.x, 0, b.z, n - skip) === null; };
    for (let i = 1; i < pts.length; i++) if (!clear(pts[i - 1], pts[i], i === 1 ? 0.45 : 0)) return false;
    const sg = Math.sign(skin); return clear(new THREE.Vector3(skin + 0.05 * sg, 0, z), new THREE.Vector3(skin + 0.75 * sg, 0, z), 0) && clear(new THREE.Vector3(skin + 0.05 * sg, 0, z + STAND.back), new THREE.Vector3(skin + 0.75 * sg, 0, z + STAND.back), 0);
  }

  /** Start getting out by the driver's door. False: put the lead beside the car at once. */
  leave(v: Vehicle, hurry: boolean): boolean {
    this.stop(); v.object.updateMatrixWorld(); const s = CarDoor.local(v).driver; if (v.doorOpen('driver') === null || s.y > 0.85) return false;
    this.v = v; this.side = 'driver'; this.phase = 'out'; this.t = 0; this.speed = hurry ? 1.3 : 1; return true;
  }
  /** where the clip out ends, on the ground */
  exitSpot(v: Vehicle) { const s = v.seatPose('driver'), p = new THREE.Vector3(-STAND.out, 0, STAND.back).applyMatrix4(s); return p.setY(v.movementAnchors().doors[0].stand.y); }

  /**
   * The hand on the door. In: on the handle while it opens, along its rear edge as he goes round it, on the inside pull, which he draws after him as he drops into the seat.
   * Out: the pull, pushing; the edge as he gets up; and he sends it shut by the edge.
   */
  private grip(v: Vehicle, side: Side, t: number, getIn: boolean) {
    if (!this.body.hand || !v.onDoor) return; const d = v.doorData?.find((x) => x.seat === side), a = v.doorOpen(side) ?? 0; if (!d) return;
    const edge: [number, number, number] = [d.handle[0], d.handle[1] + 0.1, d.opening.z1 - 0.04];
    const what = getIn ? (t < 0.06 ? null : t < 0.62 ? 'handle' as const : t < 0.98 ? edge : t < 1.9 && (t < 1.6 || a > 0.07) ? 'pull' as const : null) : t < 0.02 ? null : t < 0.52 ? 'pull' as const : t < 1.2 ? edge : null;
    this.body.hand(side === 'driver' ? 'l' : 'r', what && v.onDoor(side, what), typeof what === 'string' ? what : 'edge');
  }
  /** he sits already, and the hand is still at the pull until the door is shut */
  private after: { v: Vehicle; side: Side; t: number } | null = null;
  /** On the way out the player already stands at the exit spot. If he is somewhere else (a scene, a chapter, a trip took him), or the car is gone, the body follows him: true, and it is over. */
  elsewhere(p: { x: number; z: number }): boolean {
    const v = this.v; if (this.phase !== 'out' || !v) return false; if (!gone(v)) { const s = this.exitSpot(v); if (Math.hypot(p.x - s.x, p.z - s.z) < 0.8) return false; }
    this.stop(); return true;
  }
  private letGo() { this.body.hand?.('l', null); this.body.hand?.('r', null); }
  /** Drop it at once; the doors shut by themselves. */
  stop() { this.letGo(); this.after = null; if (this.v && this.phase && !gone(this.v)) this.closing.push({ v: this.v, side: this.side, at: this.clock }); this.phase = null; this.v = null; }

  /** a seat clip's root: on the road while the feet are on the road, on the car's floor once they are in it */
  private place(v: Vehicle, up: number) {
    const m = this.seatOf(v, this.side), e = m.elements, floor = e[13] - SEAT_DROP, road = v.movementAnchors().doors[0].stand.y; e[13] -= (floor - road) * (1 - up); return m;
  }

  /** Each frame. Returns 'seated' in the frame the lead can drive off, 'out' when the body is the player's again. */
  update(dt: number): 'seated' | 'out' | null {
    const r = this.step(dt), A = this.after;
    if (this.v && (this.phase === 'in' || this.phase === 'out')) this.grip(this.v, this.side, this.t, this.phase === 'in');
    else if (A) { A.t += dt * this.speed; A.v.setDoor(A.side, WIDE * (1 - ease(SWING.in[2], SWING.in[3], A.t))); this.grip(A.v, A.side, A.t, true); if (A.t > 2.1) { this.after = null; this.letGo(); } }
    else if (this.phase !== 'walk') this.letGo();
    return r;
  }
  private step(dt: number): 'seated' | 'out' | null {
    this.clock += dt; for (let i = this.closing.length - 1; i >= 0; i--) if (this.clock >= this.closing[i].at) { const c = this.closing.splice(i, 1)[0]; if (!gone(c.v)) c.v.setDoor(c.side, 0); }
    if (this.after && gone(this.after.v)) { this.after = null; this.letGo(); }
    const v = this.v; if (!v || !this.phase) return null; this.t += dt * (this.phase === 'walk' ? 1 : this.speed);
    const side = this.side === 'driver' ? 'l' : 'r';
    if (this.phase === 'walk') {
      const left0 = this.length - this.gone, late = this.t > WALK_MAX, v0 = late ? Math.max(this.pace, left0 / SLIP) : Math.min(this.pace, 1.2 + this.t * 12, 1.1 + left0 * 4); this.gone = Math.min(this.length, this.gone + v0 * dt);
      let d = this.gone, i = 1; for (; i < this.path.length - 1; i++) { const n = Math.hypot(this.path[i].x - this.path[i - 1].x, this.path[i].z - this.path[i - 1].z); if (d <= n) break; d -= n; }
      const a = this.path[i - 1], b = this.path[i], n = Math.hypot(b.x - a.x, b.z - a.z) || 1, u = Math.min(1, d / n), dx = (b.x - a.x) / n, dz = (b.z - a.z) / n, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, left = this.length - this.gone;
      // turning in to the car over the last step
      const door = v.movementAnchors().doors.find((q) => q.seat === this.side)!, face = left < 0.6 ? door.standYaw : Math.atan2(dx, dz), pace = Math.min(v0, 4.6);
      let turn = face - this.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.at.set(x, this.world(v).ground(x, z), z); this.yaw += Math.sign(turn) * Math.min(Math.abs(turn), 7.5 * dt); this.body.walk(x, this.at.y, z, this.yaw, dx * pace, dz * pace);
      if (left < 0.02) { this.phase = 'in'; this.t = 0; }
      return null;
    }
    if (this.phase === 'in') {
      v.setDoor(this.side, WIDE * (ease(SWING.in[0], SWING.in[1], this.t) - ease(SWING.in[2], SWING.in[3], this.t)));
      if (this.t < IN.end) { this.body.seat(this.place(v, ease(IN.rise[0], IN.rise[1], this.t)), this.side, { clip: `car_enter_${side}`, speed: this.speed, blendIn: 0.3 }); if (this.side === 'driver' && this.t >= IN.seated) { /* the wheel is his while the door still shuts */ this.after = { v, side: this.side, t: this.t }; this.phase = null; this.v = null; return 'seated'; } return null; }
      this.phase = 'slide'; this.t = 0;
    }
    if (this.phase === 'slide') {
      // across the bench to the wheel
      const k = ease(0, SLIDE, this.t), a = this.seatOf(v, 'passenger'), b = this.seatOf(v, 'driver'), m = b.clone(); for (const i of [12, 13, 14]) m.elements[i] = a.elements[i] + (b.elements[i] - a.elements[i]) * k; m.elements[13] += 0.035 * Math.sin(Math.PI * k);
      this.body.seat(m, this.t < SLIDE * 0.5 ? 'passenger' : 'driver'); if (this.t < SLIDE) return null; this.phase = null; this.v = null; return 'seated';
    }
    v.setDoor(this.side, WIDE * (ease(SWING.out[0], SWING.out[1], this.t) - ease(SWING.out[2], SWING.out[3], this.t)));
    this.body.seat(this.place(v, 1 - ease(OUT.rise[0], OUT.rise[1], this.t)), this.side, { clip: `car_exit_${side}`, speed: this.speed, blendIn: 0.2 });
    if (this.t < OUT.end) return null; this.phase = null; this.v = null; v.setDoor(this.side, 0); return 'out';
  }
}
