/**
 * Eating at a counter: the right hand holds a fork, loads it at the plate and brings it to the mouth; it lays the fork down, takes the cup by its handle,
 * drinks and sets it back. Written down as places for the thing in the hand; the hand follows the thing, the arm the hand, and the trunk comes to meet the
 * food as people do (the last hand's breadth is the head's, not the hand's). The things' frames are food's (docs/food/USE.md, "Pieces for a hand"):
 * origin where it is held; fork +z to the tines, +y out of the hollow side; cup +y up, +z from the handle to the cup's axis.
 */
import * as THREE from 'three/webgpu';

export interface MealPlace {
  /** the plate's middle on the counter */ plate: THREE.Vector3;
  /** the cup's held point where it stands, and which way its axis lies from there */ cup: THREE.Vector3; cupZ: THREE.Vector3;
  /** whom he looks at while he chews: heads in the world, asked when he does (default: out over the counter) */ others?: () => readonly THREE.Vector3[];
  /** seconds between one bite in the mouth and the hand setting off again */ chew?: number;
  /** what he does, in order (default: bite, bite, sip, bite, sip) */ order?: ('bite' | 'sip')[];
}
export type MealMoment = 'bite' | 'mouth' | 'sip' | 'cup_down' | 'done';
type Held = 'fork' | 'cup' | null;
interface Tool { p: THREE.Vector3; q: THREE.Quaternion }
interface Step { to: string; s: number; /** what is in the hand on the way */ held: Held; /** rises on the way (m) */ arc?: number; at?: MealMoment; lean?: number; look?: 'plate' | 'cup' | 'ahead' }

/** the fork's tines from where it is held, along it; the cup's rim: from the held point to the cup's axis, up, its radius */
const TINES = 0.108, AXIS = 0.05, RIM = 0.036, RADIUS = 0.042;
const BITE = (chew: number): Step[] => [
  { to: 'load', s: 0.75, held: 'fork', arc: 0.02, lean: 5, look: 'plate' }, { to: 'scoop', s: 0.45, held: 'fork', lean: 6, look: 'plate', at: 'bite' }, { to: 'lifted', s: 0.4, held: 'fork', lean: 8, look: 'plate' },
  { to: 'mouth', s: 0.75, held: 'fork', lean: 13, look: 'plate' }, { to: 'mouth', s: 0.28, held: 'fork', lean: 13, at: 'mouth' }, { to: 'away', s: 0.35, held: 'fork', lean: 9 }, { to: 'hover', s: 0.75, held: 'fork', lean: 3, look: 'ahead' }, { to: 'hover', s: chew, held: 'fork', lean: 2, look: 'ahead' }];
const SIP: Step[] = [
  { to: 'laid', s: 0.65, held: 'fork', lean: 3, look: 'plate' }, { to: 'cup', s: 0.85, held: null, arc: 0.065, lean: 3, look: 'cup' }, { to: 'cup', s: 0.15, held: null, lean: 3, look: 'cup' }, { to: 'drink', s: 1.0, held: 'cup', lean: 5, look: 'ahead' },
  { to: 'tilt', s: 0.5, held: 'cup', lean: 4, at: 'sip' }, { to: 'tilt', s: 0.75, held: 'cup', lean: 4 }, { to: 'drink', s: 0.4, held: 'cup', lean: 4 }, { to: 'cup', s: 0.95, held: 'cup', lean: 3, look: 'cup', at: 'cup_down' }, { to: 'cup', s: 0.2, held: null, lean: 3 }, { to: 'laid', s: 1.05, held: null, arc: 0.07, lean: 3, look: 'plate' }];
const ease = (u: number) => u * u * u * (10 - 15 * u + 6 * u * u), clamp = (x: number) => Math.min(1, Math.max(0, x));

export class Meal {
  t = 0; /** 0..1 how far the meal has the arm and trunk */ w = 0; done = false;
  /** how far the trunk leans to the plate (degrees), the jaw works (0..1), and what is looked at */
  lean = 0; chew = 0; /** the jaw behind closed lips while he chews: how far down (0..1), and to which side (-1..1) */ grind = 0; side = 0; look: THREE.Vector3 | null = null;
  readonly fork: Tool = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; readonly cup: Tool = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  /** food on the tines */ loaded = false; held: Held = 'fork';
  /** where the thing in the hand is, or for an empty hand the thing it reaches for */ readonly tool: Tool = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  /** 0..1: the other hand goes to the plate's rim and holds it while the fork loads; between bites it lies on the counter */ steady = 0;
  private steps: Step[] = []; private i = 0; private u = 0; private from: Tool; private leanFrom = 0; private chewing = 0; private ending = false; private events: MealMoment[] = [];
  private f = new THREE.Vector3(); private l = new THREE.Vector3(); private n = 0;
  /** `yaw`: which way he faces (three.js: 0 is +z) */
  constructor(readonly place: MealPlace, yaw: number) {
    this.f.set(Math.sin(yaw), 0, Math.cos(yaw)); this.l.set(this.f.z, 0, -this.f.x);
    const chew = place.chew ?? 4.2; for (const [k, o] of (place.order ?? ['bite', 'bite', 'sip', 'bite', 'sip']).entries()) this.steps.push(...(o === 'bite' ? BITE(chew * (0.85 + 0.3 * ((k * 0.618) % 1))) : SIP));
    this.steps.unshift({ to: 'laid', s: 0.8, held: 'fork', lean: 2, look: 'plate' }); const a = this.goal('laid', null); this.from = { p: a.p.clone(), q: a.q.clone() }; this.fork.p.copy(a.p); this.fork.q.copy(a.q); const c = this.goal('cup', null); this.cup.p.copy(c.p); this.cup.q.copy(c.q); this.tool.p.copy(a.p); this.tool.q.copy(a.q);
  }
  stop() { this.ending = true; }
  drain() { const e = this.events; this.events = []; return e; }
  /** a direction in his frame: to his left, up, ahead */
  private dir(l: number, u: number, f: number) { return new THREE.Vector3().addScaledVector(this.l, l).addScaledVector(this.f, f).setY(u).normalize(); }
  private turned(z: THREE.Vector3, up: THREE.Vector3) { const x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
  /** the fork's tines at a point */
  private tines(p: THREE.Vector3, z: THREE.Vector3, up: THREE.Vector3): Tool { return { p: p.clone().addScaledVector(z, -TINES), q: this.turned(z, up) }; }
  private goal(to: string, mouth: THREE.Vector3 | null): Tool {
    const P = this.place, on = (l: number, u: number, f: number) => P.plate.clone().addScaledVector(this.l, l).addScaledVector(this.f, f).add(new THREE.Vector3(0, u, 0)), k = (this.n % 3) - 1, m = mouth ?? on(0, 0.4, -0.3);
    switch (to) {
      case 'load': return this.tines(on(-0.03 + 0.02 * k, 0.03, -0.035), this.dir(0.55, -0.5, 0.66), this.dir(-0.05, 0.85, 0.5));
      case 'scoop': return this.tines(on(0.02 + 0.02 * k, 0.026, 0.0), this.dir(0.62, -0.3, 0.6), this.dir(0, 1, 0.1));
      case 'lifted': return this.tines(on(0.0, 0.13, -0.06), this.dir(0.85, -0.05, 0.3), this.dir(0, 1, 0));
      case 'mouth': return this.tines(m.clone().addScaledVector(this.f, -0.014).add(new THREE.Vector3(0, -0.003, 0)), this.dir(0.5, 0.06, -0.86), this.dir(0, 1, 0.1));
      case 'away': return this.tines(m.clone().addScaledVector(this.f, 0.1).add(new THREE.Vector3(0, -0.07, 0)), this.dir(0.86, -0.12, 0.05), this.dir(0, 1, 0));
      case 'hover': return this.tines(on(-0.075, 0.05, -0.05), this.dir(0.6, -0.28, 0.7), this.dir(0, 1, 0.2));
      // on the counter to the right of the plate, its tines on the plate's rim
      case 'laid': return this.tines(on(-0.1, 0.028, 0.02), this.dir(0.42, 0.06, 0.9), this.dir(0, 1, 0));
      case 'cup': return { p: P.cup.clone(), q: this.turned(P.cupZ.clone().normalize(), new THREE.Vector3(0, 1, 0)) };
      default: { // the near side of the rim at the lower lip; the handle to his right, a little toward him
        const z = this.dir(0.92, 0, 0.38), a = to === 'tilt' ? 0.5 : 0.12, ax = this.l.clone().negate(), q = new THREE.Quaternion().setFromAxisAngle(ax, a).multiply(this.turned(z, new THREE.Vector3(0, 1, 0))), rim = new THREE.Vector3(0, RIM, AXIS).applyQuaternion(q).add(this.f.clone().applyAxisAngle(ax, a).multiplyScalar(-RADIUS));
        return { p: m.clone().add(new THREE.Vector3(0, -0.006, 0)).addScaledVector(this.f, 0.006).sub(rim), q };
      }
    }
  }
  /** `mouth`: between the lips, in the world, as the head is now */
  update(dt: number, mouth: THREE.Vector3) {
    this.t += dt; if (this.done) return; const last = this.i >= this.steps.length || (this.ending && this.held !== 'cup' && this.steps[Math.min(this.i, this.steps.length - 1)].held === 'fork');
    if (last) { this.w = Math.max(0, this.w - dt / 0.8); this.lean *= Math.exp(-dt * 4); this.look = null; if (this.w <= 0) { this.done = true; this.events.push('done'); } this.jaw(dt); return; }
    this.w = Math.min(1, this.w + dt / 0.8);
    const s = this.steps[this.i], g = this.goal(s.to, mouth); { const on = s.held === 'fork' && (s.to === 'load' || s.to === 'scoop') ? 1 : 0; this.steady += Math.min(dt / 0.55, Math.abs(on - this.steady)) * Math.sign(on - this.steady); } this.u = clamp(this.u + dt / s.s); const e = ease(this.u);
    this.tool.p.copy(this.from.p).lerp(g.p, e); this.tool.p.y += (s.arc ?? 0) * Math.sin(Math.PI * e); this.tool.q.copy(this.from.q).slerp(g.q, e); this.held = s.held;
    if (s.held === 'fork') { this.fork.p.copy(this.tool.p); this.fork.q.copy(this.tool.q); } else if (s.held === 'cup') { this.cup.p.copy(this.tool.p); this.cup.q.copy(this.tool.q); }
    this.lean = this.leanFrom + ((s.lean ?? 0) - this.leanFrom) * e; if (s.look) this.look = s.look === 'plate' ? this.place.plate : s.look === 'cup' ? this.place.cup : this.glance(s, dt);
    if (this.u >= 1) {
      if (s.at) { this.events.push(s.at); if (s.at === 'bite') this.loaded = true; if (s.at === 'mouth') { this.loaded = false; this.chewing = 3.4; this.n++; } }
      this.from.p.copy(g.p); this.from.q.copy(g.q); this.leanFrom = s.lean ?? 0; this.i++; this.u = 0;
    }
    this.jaw(dt);
  }
  /** between two bites he looks up at somebody for a second or two, then at nothing again */
  private seen: THREE.Vector3 | null = null; private seenT = 0;
  private glance(s: Step, dt: number) {
    if (!(s.to === 'hover' && s.held === 'fork')) { this.seen = null; this.seenT = 0; return null; } if (s.lean === 3) return null; const at = this.seenT; this.seenT += dt;
    if (at < 0.35 && this.seenT >= 0.35) { const O = this.place.others?.() ?? []; this.seen = O.length ? O[this.n % O.length] : null; } if (this.seenT > 2.3 + 0.5 * (this.n % 3)) this.seen = null; return this.seen;
  }
  private jaw(dt: number) {
    const s = this.steps[this.i]; let open = 0; if (this.chewing > 0) { this.chewing -= dt; const a = Math.min(1, this.chewing / 0.5);  const u = (3.4 - this.chewing) * 8.8; this.grind = a * (0.5 - 0.5 * Math.cos(u)) * (0.75 + 0.25 * Math.sin(u * 0.31)); this.side = a * Math.sin(u) * (this.n & 1 ? 1 : -1); } else this.grind = this.side = 0; // (about 1.4 times a second; down on one side, up on the other)
    if (s?.held === 'fork' && s.to === 'mouth' && !s.at) open = Math.max(open, 0.5 * clamp((this.u - 0.45) / 0.35)); if (s?.at === 'mouth') open = 0.5 * (1 - clamp((this.u - 0.1) / 0.5)); if (s?.held === 'cup' && (s.to === 'tilt' || (s.to === 'drink' && !this.chewing))) open = Math.max(open, 0.12);
    this.chew += (open - this.chew) * Math.min(1, dt * 14);
  }
}
