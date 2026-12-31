/**
 * A visit to a lunch counter in one line: he walks up from where he stands, backs onto the stool, turns to the counter, eats and drinks, turns out, gets up and pays.
 *
 *   const v = new LunchVisit(ch, { seat, face, floor, plate, cup, told: (m) => ... });
 *   each frame: v.update(dt); ch.update(dt);      // nobody else moves the body until v.done
 *
 * `seat` is the root of somebody sitting there (interiors' slot, its y raised by crowd's seatLift), `face` the yaw he faces the counter with. The things he holds:
 * `ch.eat`'s meal, here `v.meal` (food's `roomFood.hold` pieces go to `v.meal.fork` and `v.meal.cup`). The seat's row must be free on the side he turns through
 * (`side`: +1 comes from his left as he will sit): somebody's knees there are not looked at.
 */
import * as THREE from 'three/webgpu';
import type { Character } from './Character';
import type { Meal, MealMoment, MealPlace } from './Meal';
import { STOOL_TURN, SIT_AHEAD } from './Character';

export type LunchMoment = MealMoment | 'walk' | 'turn' | 'sit' | 'seated' | 'up' | 'pay' | 'left';
export interface LunchOrder {
  seat: THREE.Vector3; face: number; /** the room's floor (world y) */ floor: number; side?: 1 | -1;
  /** the way he sits at the counter: seat_6, seat_8 or seat_10 (seated.ts) */ clip?: string;
  /** what stands before him; without it he only sits */ plate?: THREE.Vector3; cup?: THREE.Vector3; cupZ?: THREE.Vector3; order?: MealPlace['order']; chew?: number; others?: MealPlace['others'];
  /** seconds he goes on sitting afterwards */ stay?: number; /** pays on the way out (default yes) */ pay?: boolean;
  /** m/s on the way there */ pace?: number; told?: (m: LunchMoment) => void;
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** in the aisle, his back to the seat (Character.stoolSpot, for either side) */
export const lunchSpot = (o: Pick<LunchOrder, 'seat' | 'face' | 'side'>) => { const yaw = o.face + (o.side ?? 1) * STOOL_TURN, z = -0.05; return { x: o.seat.x + Math.sin(o.face) * z + Math.sin(yaw) * (SIT_AHEAD - z), z: o.seat.z + Math.cos(o.face) * z + Math.cos(yaw) * (SIT_AHEAD - z), yaw: wrap(yaw) }; };

export class LunchVisit {
  phase: 'walk' | 'turn' | 'down' | 'eat' | 'stay' | 'up' | 'pay' | 'left' = 'walk';
  readonly spot: { x: number; z: number; yaw: number }; meal: Meal | null = null;
  private t = 0; private speed = 0; private yaw: number; private x: number; private z: number; private hurry = false;
  constructor(readonly ch: Character, readonly o: LunchOrder) {
    const p = ch.object.position; this.x = p.x; this.z = p.z; this.yaw = ch.object.rotation.y;
    // the side he comes from, if nobody says: the one that asks for less of a turn when he gets there
    const way = (s: 1 | -1) => { const q = lunchSpot({ ...o, side: s }); return Math.abs(wrap(q.yaw - Math.atan2(q.x - p.x, q.z - p.z))); };
    this.spot = lunchSpot({ ...o, side: o.side ?? (way(1) <= way(-1) ? 1 : -1) }); this.go('walk');
  }
  /** he has left the stool and stands in the aisle at `spot`: the body is the caller's again */
  get done() { return this.phase === 'left'; }
  /** something happened (a shot, the bill, closing time): he puts down what he holds and leaves, without paying */
  leave() { this.hurry = true; if (this.phase === 'walk' || this.phase === 'turn') this.go('left'); else this.meal?.stop(); }
  private go(p: LunchVisit['phase']) { this.phase = p; this.t = 0; const say = ({ walk: 'walk', turn: 'turn', down: 'sit', up: 'up', pay: 'pay', left: 'left' } as Record<string, LunchMoment>)[p]; if (say) this.o.told?.(say); }
  update(dt: number) {
    const o = this.o, S = this.spot, c = this.ch; this.t += dt; let vx = 0, vz = 0;
    if (this.phase === 'walk') {
      const dx = S.x - this.x, dz = S.z - this.z, L = Math.hypot(dx, dz), want = Math.min(o.pace ?? 1.25, Math.sqrt(1.8 * L) + 0.05); this.speed += Math.sign(want - this.speed) * Math.min(Math.abs(want - this.speed), 1.8 * dt); const m = Math.min(L, this.speed * dt);
      if (L > 0.1) { const q = wrap(Math.atan2(dx, dz) - this.yaw); this.yaw += Math.sign(q) * Math.min(Math.abs(q), 2.8 * dt); }
      if (L > 1e-5) { this.x += (dx / L) * m; this.z += (dz / L) * m; vx = ((dx / L) * m) / dt; vz = ((dz / L) * m) / dt; } if (L - m < 0.012) { this.speed = 0; this.go('turn'); }
    } else if (this.phase === 'turn') {
      const q = wrap(S.yaw - this.yaw); this.yaw += Math.sign(q) * Math.min(Math.abs(q), 2.8 * dt);
      if (Math.abs(q) < 0.02 && this.t > 0.3) { this.yaw = S.yaw; this.go('down'); if (!c.sitDown(o.seat, o.clip ?? 'seat_6', () => this.seated(), o.face)) this.go('left'); }
    } else if (this.phase === 'stay') { if (this.hurry || this.t > (o.stay ?? 1.5)) this.rise(); }
    else if (this.phase === 'pay' && this.t > 1.9) this.go('left');
    if (this.phase === 'walk' || this.phase === 'turn' || this.phase === 'pay' || this.phase === 'left') { c.object.position.set(this.x, o.floor, this.z); }
    c.setLocomotion({ velocity: [vx, 0, vz], grounded: true, heading: this.yaw, mode: 'walk' });
  }
  private seated() {
    this.o.told?.('seated'); const o = this.o; if (!o.plate || this.hurry) { this.go('stay'); return; } this.go('eat');
    const r = new THREE.Vector3(-Math.cos(o.face), 0, Math.sin(o.face)); // his right
    this.meal = this.ch.eat({ plate: o.plate, cup: o.cup ?? o.plate.clone().addScaledVector(r, 0.24).setY(o.plate.y + 0.04), cupZ: o.cupZ ?? r, order: o.order, chew: o.chew, others: o.others }, (m) => { o.told?.(m); if (m === 'done') { this.meal = null; this.go('stay'); } }) ?? null;
  }
  private rise() { this.go('up'); this.ch.standUp(() => { this.x = this.spot.x; this.z = this.spot.z; this.yaw = this.spot.yaw; if (this.hurry || this.o.pay === false) { this.go('left'); return; } this.go('pay'); void this.ch.play('pay', { blendIn: 0.55 }).catch(() => {}); }); }
}
