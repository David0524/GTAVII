/**
 * Climbing a ladder, as places in the world: which rung each hand and foot is on, and where the body hangs between them, for any height
 * up it. Everything follows from one number, `s` (rungs climbed), so going up, down, stopping halfway and turning back are the same
 * movement; Character.setClimb puts the body there and solves the limbs onto the rungs.
 *
 * How people do it (docs/refs/movement-climb.md): face the ladder, hands on the rungs, not the rails; three points hold while one moves;
 * a hand goes with the opposite foot, the hand a little first going up and last coming down; each hand and foot passes one rung and takes
 * the next, so every step lifts the body one rung; the hips hang an arm's bend out and swing toward the standing foot.
 */
import * as THREE from 'three/webgpu';

export interface LadderSpec {
  /** the middle of the ladder at its foot: x, y of the ladder's lowest point, z */
  foot: [number, number, number];
  /** the height one gets off at (the roof, the platform, the parapet's top) */
  top: number;
  /** from the ladder toward the climber, unit length on the ground (x, z) */
  out: [number, number];
  /** the ground under it, where the foot hangs free of it (a fire escape's ladder); else the foot */
  ground?: number;
  /** between rungs, and the first over the foot (m) */
  rung?: number; first?: number;
  /** rungs or rails go on over the top this far, to hold while getting off (m) */
  over?: number;
  /** the floor behind the top when that is a parapet (y) */
  land?: number;
  /** where one stands after getting off (x, z), when that is not straight ahead over the ladder's top: a ledge or a roof beside it */
  exit?: [number, number];
  /** a ladder that leans away from the climber, a fire escape's steep stair: meters in for each meter up (0.3: about 73 degrees) */
  lean?: number;
  /** how far past the top one ends up standing (m), when the place is small */
  past?: number;
}
export interface Limb { p: THREE.Vector3; /** 0: hangs free */ w: number }
export interface ClimbPose {
  root: THREE.Vector3; yaw: number; feet: Record<'l' | 'r', Limb>; hands: Record<'l' | 'r', Limb>;
  /** the trunk toward the ladder, turned to the reaching hand, tipped to the standing foot (rad) */
  lean: number; twist: number; tip: number;
  /** 0 on the ladder .. 1 standing on the floor (the ordinary body again) */
  free: number;
  /** the hands begin to let go: what they return to is the standing body's arms, not the raised ones */
  loose: boolean;
}
/** seconds a rung: calm, in a hurry, hurt; hand over hand with the feet hanging */
export const PACE = { calm: 0.62, hurry: 0.42, hurt: 1.05, hang: 0.95 };
/** hips out from the rungs, toes on them, feet apart, hands apart (m) */
const HIPS = 0.37, STANCE = 0.105, GRIP = 0.15, OFF = 1.25, JUMP = 1.5, AWAY = 0.5;
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

export type ClimbPhase = 'on' | 'off' | /** back on the ground, letting go */ 'away' | 'jump' | 'drop' | 'done';
export class LadderClimb {
  readonly rung: number; private first: number; readonly out: THREE.Vector3; private side: THREE.Vector3; private ground: number; private hold: number;
  /** the state at the foot (both feet on the ground, or hanging from the lowest rungs) and the last one before getting off */
  readonly s0: number; readonly s1: number;
  s: number; phase: ClimbPhase = 'on'; /** seconds into getting off or on at the top, the jump or the drop */ t = 0;
  /** where it ended: 'top' or 'foot' (null while climbing) */
  ended: 'top' | 'foot' | null = null;
  private pose: ClimbPose = { root: new THREE.Vector3(), yaw: 0, feet: { l: { p: new THREE.Vector3(), w: 1 }, r: { p: new THREE.Vector3(), w: 1 } }, hands: { l: { p: new THREE.Vector3(), w: 1 }, r: { p: new THREE.Vector3(), w: 1 } }, lean: 0, twist: 0, tip: 0, free: 0, loose: false };

  /** shoulder: how high this body's shoulders are over its soles (m) */
  constructor(readonly spec: LadderSpec, from: 'foot' | 'top', private shoulder = 1.42) {
    this.rung = spec.rung ?? 0.3; this.first = spec.first ?? this.rung; this.ground = spec.ground ?? spec.foot[1];
    this.out = new THREE.Vector3(spec.out[0], 0, spec.out[1]).normalize(); this.side = new THREE.Vector3(this.out.z, 0, -this.out.x).negate(); // the climber's left
    // the hand that holds is never lower than 32 cm under the shoulder; the other takes the rung after next over it as the body comes up
    this.hold = Math.max(2, Math.ceil((shoulder - 0.32) / this.rung) + 1);
    const hangs = spec.foot[1] - this.ground > 0.5;
    this.s0 = hangs ? 2 - this.hold : 0;
    // the last state: with something to hold above the top, up to its level; without, the edge at the waist, and over it from there
    this.s1 = Math.max(this.s0 + 1, Math.floor((spec.top - Math.max(0, 0.8 - (spec.over ?? 0)) - spec.foot[1] - this.first) / this.rung + 1e-6) + 1);
    this.s = from === 'foot' ? this.s0 : this.s1; if (from === 'top') { this.phase = 'off'; this.t = this.offT; } else if (hangs) this.phase = 'jump';
  }
  /** seconds to get off (over a parapet: longer) */
  private get offT() { return this.spec.exit ? 1.7 : this.spec.top - (this.spec.land ?? this.spec.top) > 0.15 ? 1.9 : OFF; }
  get hanging() { return this.s0 < 0; }
  /** the height of rung r (1 is the lowest) */
  private rungY(r: number) { return this.spec.foot[1] + this.first + (r - 1) * this.rung; }

  /** dt; way: +1 up, -1 down, 0 hold still; pace: seconds a rung. */
  update(dt: number, way: number, pace: number): ClimbPhase {
    if (this.phase === 'done') return 'done';
    if (this.phase === 'away') { this.t += dt; if (way > 0 && this.t < AWAY * 0.4) { this.phase = 'on'; this.t = 0; } else if (this.t >= AWAY) { this.t = AWAY; this.phase = 'done'; this.ended = 'foot'; } return this.phase; }
    if (this.phase === 'jump') { this.t += dt; if (this.t >= JUMP) { this.phase = 'on'; this.t = 0; } return this.phase; }
    if (this.phase === 'drop') { this.t += dt; const h = 0.5 * 9.81 * this.t * this.t; if (this.dropFrom - h <= this.ground) { this.phase = 'done'; this.ended = 'foot'; } return this.phase; }
    if (this.phase === 'off') {
      // once a leg is over it goes through; before that it can be taken back
      const back = way < 0 || (way === 0 && this.t < this.offT * 0.3); this.t += (dt * (back ? -1 : 1) * PACE.calm) / Math.max(0.3, pace) ;
      if (this.t >= this.offT) { if (back) return this.phase; this.t = this.offT; this.phase = 'done'; this.ended = 'top'; } else if (this.t <= 0) { this.t = 0; this.phase = 'on'; }
      return this.phase;
    }
    // nobody hangs with a foot in the air: without a wish to go on, the step begun is finished
    const near = Math.round(this.s); let go = way;
    if (!way) { if (Math.abs(this.s - near) < 1e-3) { this.s = near; return this.phase; } go = Math.sign(near - this.s); }
    const feetless = this.s < 1 && this.hanging, was = this.s; this.s += (go * dt) / (feetless ? Math.max(pace, PACE.hang) : pace);
    if (!way && (was - near) * (this.s - near) <= 0) this.s = near;
    if (this.s >= this.s1) { this.s = this.s1; if (way > 0) { this.phase = 'off'; this.t = 0; } }
    if (this.s <= this.s0) { this.s = this.s0; if (way < 0) { if (this.hanging) this.letGo(); else { this.phase = 'away'; this.t = 0; } } }
    return this.phase;
  }
  private dropFrom = 0;
  /** lets go wherever he is: he falls to the ground (an engine with a ragdoll takes over instead) */
  letGo() { this.dropFrom = this.bodyY(this.s); this.phase = 'drop'; this.t = 0; }

  /** the soles' height under the body at s, the lower leg nearly straight on its rung */
  private bodyY(s: number) {
    const at = (i: number) => (i <= 1 ? (this.hanging ? this.rungY(i - 1) : i < 2 ? this.ground : this.rungY(i - 1)) : this.rungY(i - 1)), i = Math.floor(s), u = s - i;
    return at(i) + (at(i + 1) - at(i)) * (0.35 * u + 0.65 * ease(0.12, 0.95, u));
  }
  private place(o: THREE.Vector3, x: number, y: number, d: number) { return o.set(this.spec.foot[0], y, this.spec.foot[2]).addScaledVector(this.side, x).addScaledVector(this.out, d - (this.spec.lean ?? 0) * Math.max(0, y - this.spec.foot[1])); }

  /** Where everything is now. The same object every time. */
  at(): ClimbPose {
    const P = this.pose, s = this.s, i = Math.floor(s + 1e-9), u = s - i; P.yaw = Math.atan2(-this.out.x, -this.out.z); P.free = 0; P.loose = this.phase === 'away' || this.phase === 'done' || this.phase === 'drop' || (this.phase === 'off' && this.t > this.offT * 0.3);
    // the foot that moves in the step from i to i+1 leaves rung i-1 for i+1: the left takes the odd rungs, the right the even; the opposite hand goes with it
    const odd = mod(i + 1, 2) === 1;
    for (const q of ['l', 'r'] as const) {
      const left = q === 'l', x = left ? 1 : -1, footMoves = left === odd, handMoves = !footMoves;
      { const r = footMoves ? i - 1 : i, k = footMoves ? ease(0.12, 0.88, u) : 0, a = this.sole(r), b = this.sole(r + 2), arc = footMoves ? Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.12) / 0.76))) : 0;
        P.feet[q].w = a.w + (b.w - a.w) * k; this.place(P.feet[q].p, x * STANCE, a.y + (b.y - a.y) * k + 0.05 * arc * (b.y > a.y ? 1 : 0.4), a.d + (b.d - a.d) * k + 0.11 * arc); }
      { const r = (handMoves ? i - 1 : i) + this.hold - 1, k = handMoves ? ease(0.04, 0.84, u) : 0, lo = this.hanging ? 1 : this.hold - 1, a = this.hand(Math.max(lo, r)), b = this.hand(r + 2), arc = handMoves ? Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.04) / 0.8))) : 0;
        P.hands[q].w = 1; this.place(P.hands[q].p, x * GRIP, a.y + (b.y - a.y) * k + 0.03 * arc, a.d + (b.d - a.d) * k + 0.07 * arc); }
    }
    const sway = Math.sin(Math.PI * u), to = odd ? -1 : 1; // over the foot that stays
    this.place(P.root, to * 0.035 * sway, this.bodyY(s), HIPS + 0.03 * sway); P.lean = 0.13; P.twist = -to * 0.09 * sway; P.tip = to * 0.05 * sway;
    // on one that leans, the body leans with it: the hips in over the feet, the chest farther
    const steep = this.spec.lean ?? 0; if (steep) { const on = ease(0, 1.5, s - this.s0); P.root.addScaledVector(this.out, -steep * 0.6 * on); P.lean += Math.atan(steep) * 0.8 * on; }
    // hand over hand the body is drawn up as far as the reaching arm needs
    if (this.hanging && s < 2) P.root.y = Math.max(P.root.y, Math.max(P.hands.l.p.y, P.hands.r.p.y) - this.shoulder * 1.27);
    if (this.phase === 'off' || (this.phase === 'done' && this.ended === 'top')) this.getOff(P);
    else if (this.phase === 'jump') {
      // a dip, up to the lowest rung on straight arms, a moment's hang, then the body drawn up under the hands
      const t = this.t, y = P.root.y, hang = Math.min(y, this.rungY(1) - this.shoulder * 1.33), dip = 0.24 * Math.sin(Math.PI * Math.min(1, t / 0.4)) ** 2;
      P.root.y = this.ground - (t < 0.4 ? dip : 0) + (hang - this.ground) * ease(0.26, 0.66, t) + (y - hang) * ease(0.85, JUMP, t); const caught = ease(0.5, 0.7, t); P.lean *= caught;
      for (const q of ['l', 'r'] as const) { P.hands[q].w = ease(0.1, 0.62, t); this.place(P.hands[q].p, (q === 'l' ? 1 : -1) * GRIP, this.rungY(1) , 0); const f = P.feet[q], on = 1 - ease(0.3, 0.52, t); if (on > 0) { this.place(f.p, (q === 'l' ? 1 : -1) * 0.1, Math.max(this.ground, P.root.y), HIPS - 0.1); f.w = on; } }
    } else if (this.phase === 'drop' || (this.phase === 'done' && this.ended === 'foot' && this.dropFrom)) {
      const y = Math.max(this.ground, this.dropFrom - 0.5 * 9.81 * this.t * this.t); P.root.y = y; P.root.addScaledVector(this.out, 0.12 * Math.min(1, this.t / 0.3)); for (const q of ['l', 'r'] as const) { P.hands[q].w = 1 - ease(0, 0.12, this.t); P.feet[q].w = 0; } P.lean = 0.05; P.free = ease(0, 0.25, this.t);
    } else if (this.phase === 'away' || this.phase === 'done') { P.free = ease(0.1, 1, this.t / AWAY); for (const q of ['l', 'r'] as const) P.hands[q].w = 1 - ease(q === 'l' ? 0 : 0.1, q === 'l' ? 0.75 : 0.85, this.t / AWAY); }
    return P;
  }
  /** where a foot stands on rung r: on the ground below the first, nowhere where the ladder ends over the ground */
  private sole(r: number) { return r >= 1 ? { y: this.rungY(r), d: 0, w: 1 } : this.hanging ? { y: this.rungY(r), d: 0.2, w: 0 } : { y: this.ground, d: 0.27, w: 1 }; }
  /** where a hand holds rung r: past the last, the edge or the floor it leads to */
  private hand(r: number) { const y = this.rungY(Math.max(1, r)), last = this.spec.top + (this.spec.over ?? 0); return y <= last + 0.02 ? { y, d: 0 } : { y: this.spec.top + (this.spec.over ?? 0), d: this.spec.over ? 0 : -0.14 }; }

  /** Off at the top: the left foot over, the weight on it, the right after, and up; hands press down on the edge or the rails, then let go. */
  private getOff(P: ClimbPose) {
    const sp = this.spec, land = sp.land ?? sp.top, over = sp.top - land > 0.15, T = this.t / this.offT, y0 = this.bodyY(this.s1), root0 = P.root.clone(), far = sp.past !== undefined ? -sp.past : over ? -0.62 : -0.5;
    if (sp.exit) return this.stepAcross(P, sp.exit, land, T, y0, root0);
    // up first, then in, then (behind a parapet) down
    const up = ease(0, 0.55, T), inw = ease(0.22, 0.95, T), y = y0 + (Math.max(sp.top - (over ? 0.45 : 0.06), y0) - y0) * up; P.root.copy(root0); this.place(P.root, 0, y + (land - y) * ease(0.6, 1, T), HIPS - (sp.lean ?? 0) * 0.6 + (far - HIPS + (sp.lean ?? 0) * 0.6) * inw);
    const fold = Math.sin(Math.PI * Math.min(1, T / 0.95)); P.lean = 0.13 + 0.55 * fold * fold; P.twist = 0; P.tip = 0.06 * Math.sin(Math.PI * 2 * T); P.free = ease(0.72, 1, T);
    const step = (q: 'l' | 'r', a: number, b: number) => { const k = ease(a, b, T), f = P.feet[q], p0 = f.p.clone(), arc = Math.sin(Math.PI * Math.min(1, Math.max(0, (T - a) / (b - a)))); this.place(f.p, (q === 'l' ? 1 : -1) * 0.1, land, far - 0.06); f.p.lerp(p0, 1 - k); const clear = sp.top + (over ? 0.12 : 0.06); f.p.y = Math.max(f.p.y, p0.y + (Math.max(clear, land) - p0.y) * Math.min(1, arc * 1.1)); f.w = 1; };
    step('l', 0.05, 0.6); step('r', 0.42, 0.95);
    for (const q of ['l', 'r'] as const) P.hands[q].w = 1 - ease(q === 'l' ? 0.52 : 0.58, q === 'l' ? 0.95 : 1, T);
  }
  /** Off to a place beside the ladder: the near foot across, the body after it and round to face the way it goes, the far foot last; the hands hold until the weight is over. */
  private stepAcross(P: ClimbPose, to: [number, number], land: number, T: number, y0: number, root0: THREE.Vector3) {
    const E = new THREE.Vector3(to[0], land, to[1]), D = E.clone().sub(root0).setY(0).normalize(), yaw0 = P.yaw, turn = Math.atan2(D.x, D.z) - yaw0, round = Math.atan2(Math.sin(turn), Math.cos(turn)), near = D.dot(this.side) >= 0 ? 'l' : 'r', L = new THREE.Vector3(D.z, 0, -D.x);
    P.yaw = yaw0 + round * ease(0.3, 0.9, T); P.root.lerpVectors(root0, E, ease(0.2, 0.92, T)); P.root.y = y0 + (land - y0) * ease(0.05, 0.75, T); P.lean = 0.13 + 0.12 * Math.sin(Math.PI * T); P.twist = P.tip = 0; P.free = ease(0.72, 1, T);
    for (const q of ['l', 'r'] as const) {
      const [a, b] = q === near ? [0.05, 0.5] : [0.45, 0.92], k = ease(a, b, T), f = P.feet[q], goal = E.clone().addScaledVector(L, q === 'l' ? 0.1 : -0.1).addScaledVector(D, q === near ? 0.08 : 0); f.p.lerp(goal, k); f.p.y += 0.12 * Math.sin(Math.PI * Math.min(1, Math.max(0, (T - a) / (b - a)))); f.w = 1;
      const h = P.hands[q]; h.w = 1 - (q === near ? ease(0.35, 0.85, T) : ease(0.45, 0.97, T));
    }
  }
}
