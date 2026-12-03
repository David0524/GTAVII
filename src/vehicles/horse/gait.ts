/**
 * Procedural horse animation (ours): no clips. Footfall tables per gait drive the hooves, two-bone IK
 * plus a swinging upper bone solves each leg, the trunk bobs and rocks with the gait, and the neck,
 * head, ears, jaw and tail follow the state.
 *
 * Gaits by speed (blended): walk (4-beat, ~1.5 m/s), trot (diagonal 2-beat, ~3.2 m/s), canter (3-beat,
 * ~5.5 m/s), gallop (4-beat transverse, 7+ m/s; the sim's 'bolt'). States (the sim's horse views):
 * stand (weight on three legs, one hind cocked; looks about, ear flicks, tail swish), graze (neck to
 * the ground, nibbling, a front leg forward), walk, trot, bolt (head up, ears pinned, tail up), eat
 * (muzzle at hand height, chewing) and led (walk, head low and turned to the leader).
 *
 * Model space: horse faces -z, +y up, +x its right; the root sits on the ground under the horse.
 * Output: model-space rotation and position per bone (q, p); `apply` turns them into local transforms.
 */
import * as THREE from 'three/webgpu';
import { bones, B, LEG_BONES, LEGS, headStretch, type HorseBuild, type LegId, type BoneDef } from './rig';

export type HorseState = 'stand' | 'graze' | 'walk' | 'trot' | 'bolt' | 'eat' | 'led' | 'soothe' | 'look';
export interface GaitInput {
  /** ground speed, m/s (forward) */
  speed: number;
  state: HorseState;
  /** yaw rate, rad/s (positive = turning left, as yaw grows) */
  yawRate?: number;
  /** turn the head this much (rad, positive = to its left) - e.g. toward a leader or a noise; for 'look', its sign picks the side */
  look?: number;
  /** muzzle height to reach when eating from a hand (m) */
  handY?: number;
  /** ground height (m) under a model-space point (x, z), relative to the root; absent = flat */
  ground?: (x: number, z: number) => number;
}

type Gait = 'walk' | 'trot' | 'canter' | 'gallop';
interface GaitDef { off: Record<LegId, number>; duty: number; hindBack?: number; f: (v: number) => number; lift: [number, number]; flex: [number, number]; bob: number; beats: 1 | 2; rock: number; nod: number; sink: number }
const GAITS: Record<Gait, GaitDef> = {
  walk: { off: { HL: 0, FL: 0.25, HR: 0.5, FR: 0.75 }, duty: 0.62, f: (v) => 0.62 + 0.16 * v, lift: [0.1, 0.08], flex: [1.0, 0.7], bob: 0.012, beats: 2, rock: 0.0, nod: 0.07, sink: 0.12 },
  trot: { off: { FL: 0, HR: 0, FR: 0.5, HL: 0.5 }, duty: 0.42, f: (v) => 1.25 + 0.07 * v, lift: [0.2, 0.15], flex: [1.5, 1.0], bob: 0.03, beats: 2, rock: 0.0, nod: 0.025, sink: 0.22 },
  canter: { off: { HL: 0, HR: 0.3, FL: 0.3, FR: 0.56 }, duty: 0.4, hindBack: 0.05, f: (v) => 1.55 + 0.05 * v, lift: [0.24, 0.18], flex: [1.6, 1.1], bob: 0.05, beats: 1, rock: 0.07, nod: 0.13, sink: 0.28 },
  gallop: { off: { HL: 0, HR: 0.1, FL: 0.44, FR: 0.55 }, duty: 0.3, hindBack: 0.08, f: (v) => 1.85 + 0.04 * v, lift: [0.28, 0.22], flex: [1.7, 1.2], bob: 0.06, beats: 1, rock: 0.08, nod: 0.16, sink: 0.32 },
};
/** Gait weights by speed (m/s): bands with short blends between. */
export function gaitWeights(v: number, bolt: boolean): Record<Gait, number> {
  const ramp = (a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  let walk = 1 - ramp(2.0, 2.4), trot = ramp(2.0, 2.4) * (1 - ramp(4.4, 4.9)), canter = ramp(4.4, 4.9) * (1 - ramp(6.6, 7.1)), gallop = ramp(6.6, 7.1);
  if (bolt && v > 3) { canter += trot; trot = 0; }
  const s = walk + trot + canter + gallop || 1;
  walk /= s; trot /= s; canter /= s; gallop /= s;
  return { walk, trot, canter, gallop };
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const qx = (a: number) => new THREE.Quaternion().setFromAxisAngle(X, a);
const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
const smooth = (cur: number, want: number, rate: number, dt: number) => cur + (want - cur) * (1 - Math.exp(-rate * dt));
const GRAZE_HEAD = 0.25, EAT_HEAD = 0.1;
const frac = (x: number) => x - Math.floor(x);

export class HorseGait {
  readonly bd: BoneDef[];
  readonly rest: THREE.Vector3[];
  /** model-space rotation and position per bone (after update) */
  readonly q: THREE.Quaternion[];
  readonly p: THREE.Vector3[];
  /** fetlock targets and the solved fetlocks (tests: planted feet) */
  readonly target: Record<LegId, THREE.Vector3>;
  readonly toe: Record<LegId, THREE.Vector3>;
  /** smoothed values */
  v = 0; phase = 0; t = 0;
  /** smoothed ground under the fore and hind hooves (m, relative to the root) and the trunk's slope pitch */
  gF = 0; gH = 0; slope = 0;
  private femPrev: Record<'HL' | 'HR', number | null> = { HL: null, HR: null };
  /** the hooves that touched down this update (footfall events) */
  readonly footfalls: LegId[] = [];
  private planted: Record<LegId, boolean> = { FL: true, FR: true, HL: true, HR: true };
  private groundFn: ((x: number, z: number) => number) | null = null;
  weights: Record<Gait, number> = { walk: 1, trot: 0, canter: 0, gallop: 0 };
  /** 0..1 how far the neck is down (graze) */
  private neckP = 0; private headP = 0; private neckY = 0; private tailLift = 0; private earBack = 0; private bend = 0;
  private cock = 0; private cockLeg: 'HL' | 'HR' = 'HL'; private cockT = 6;
  private lookT = 3; private lookWant = 0; private lookCur = 0;
  private earT = [1.5, 2.3]; private earFlick = [0, 0];
  private swishT = 4; private swish = 0; private swishPh = 0;
  private grazeStep = 0; private grazeLeg: 'FL' | 'FR' = 'FL'; private fwd = { FL: 0, FR: 0 }; private fwdV = { FL: 0, FR: 0 };
  private still = 1;
  private rng: () => number;

  constructor(readonly build: HorseBuild, seed = 1) {
    this.bd = bones(build);
    this.rest = this.bd.map((b) => new THREE.Vector3(...b.pos));
    this.q = this.bd.map(() => new THREE.Quaternion());
    this.p = this.rest.map((r) => r.clone());
    this.target = { FL: new THREE.Vector3(), FR: new THREE.Vector3(), HL: new THREE.Vector3(), HR: new THREE.Vector3() };
    this.toe = { FL: new THREE.Vector3(), FR: new THREE.Vector3(), HL: new THREE.Vector3(), HR: new THREE.Vector3() };
    let s = (seed * 2654435761) >>> 0 || 1;
    this.rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    this.update(0, { speed: 0, state: 'stand' });
  }

  private dt = 0;
  update(dt: number, inp: GaitInput) {
    this.t += dt; this.dt = dt;
    const st = inp.state;
    // speed: horses don't teleport between gaits
    const want = Math.max(0, inp.speed);
    const acc = st === 'bolt' ? 7 : 3.5;
    this.v = dt > 0 ? this.v + Math.max(-acc * 1.4 * dt, Math.min(acc * dt, want - this.v)) : want;
    const v = this.v;
    const W = gaitWeights(v, st === 'bolt');
    for (const g of Object.keys(W) as Gait[]) this.weights[g] = dt > 0 ? smooth(this.weights[g], W[g], 6, dt) : W[g];
    const w = this.weights;
    const mix = (f: (g: GaitDef) => number) => w.walk * f(GAITS.walk) + w.trot * f(GAITS.trot) + w.canter * f(GAITS.canter) + w.gallop * f(GAITS.gallop);
    const freq = mix((g) => g.f(v));
    this.phase = frac(this.phase + freq * dt);
    const moving = Math.min(1, Math.max(0, (v - 0.08) / 0.5));
    this.still = dt > 0 ? smooth(this.still, 1 - moving, 4, dt) : 1 - moving;
    const amp = 1 - this.still;
    const stride = v / Math.max(freq, 0.3);
    const yawRate = inp.yawRate ?? 0;

    // ------------------------------------------------ idle behaviour timers
    if (st === 'stand' && v < 0.1) {
      this.cockT -= dt;
      if (this.cockT <= 0) { this.cockT = 5 + this.rng() * 8; if (this.cock > 0.5) this.cock = 0; else { this.cockLeg = this.rng() < 0.5 ? 'HL' : 'HR'; this.cock = 1; } }
    } else this.cock = 0;
    this.lookT -= dt;
    if (this.lookT <= 0) { this.lookT = 2 + this.rng() * 4; this.lookWant = st === 'stand' ? (this.rng() - 0.5) * 0.9 : st === 'graze' ? (this.rng() - 0.5) * 0.3 : 0; }
    const lookBack = st === 'look' ? (Math.sign(inp.look ?? 1) || 1) * 1.75 : 0;
    this.lookCur = smooth(this.lookCur, (st === 'look' || st === 'soothe' ? 0 : this.lookWant) + lookBack + (st === 'look' ? 0 : inp.look ?? 0), st === 'look' ? 3 : 2.5, dt);
    for (let e = 0; e < 2; e++) {
      this.earT[e] -= dt;
      if (this.earT[e] <= 0) { this.earT[e] = 0.8 + this.rng() * 3; this.earFlick[e] = (this.rng() - 0.5) * 1.4; }
      this.earFlick[e] *= Math.exp(-dt * 1.2);
    }
    this.swishT -= dt;
    if (this.swishT <= 0) { this.swishT = 2 + this.rng() * 6; this.swish = 1; }
    this.swish *= Math.exp(-dt * 1.1); this.swishPh += dt * 7;
    if (st === 'graze') { this.grazeStep -= dt; if (this.grazeStep <= 0) { this.grazeStep = 6 + this.rng() * 6; this.grazeLeg = this.grazeLeg === 'FL' ? 'FR' : 'FL'; } }

    // ------------------------------------------------ trunk
    const ph = this.phase;
    let bobR = 0, bobF = 0;
    for (const g of Object.keys(GAITS) as Gait[]) {
      const G = GAITS[g], k = w[g] * amp;
      if (k < 1e-4) continue;
      if (G.beats === 2) { bobR += -G.bob * Math.cos(4 * Math.PI * (ph - G.off.HL - G.duty * 0.5)) * k; bobF += -G.bob * Math.cos(4 * Math.PI * (ph - G.off.FL - G.duty * 0.5)) * k; }
      else {
        bobR += -G.bob * Math.cos(2 * Math.PI * (ph - G.off.HR - G.duty * 0.5)) * k;
        bobF += -G.bob * Math.cos(2 * Math.PI * (ph - G.off.FR - G.duty * 0.5)) * k;
        bobF += G.rock * 0.5 * Math.sin(2 * Math.PI * (ph - 0.15)) * k; // rocking-horse pitch
      }
    }
    const grazeK = this.neckP;
    bobF -= grazeK * 0.07;
    const cockK = this.cock ? 1 : 0;
    const roll = (this.cockLeg === 'HL' ? -1 : 1) * cockK * 0.035;
    this.bend = smooth(this.bend, Math.max(-0.5, Math.min(0.5, yawRate * 0.18)), 5, dt || 1);
    // the ground: the trunk rides the slope (pitched from the hind to the fore hooves, raised with the hind ones),
    // smoothed so a kerb under one pair of feet is stepped onto rather than popped
    this.groundFn = inp.ground ?? null;
    if (this.groundFn) {
      const R0 = this.rest, g = this.groundFn;
      const zF = (R0[LEG_BONES.FL[5]].z + R0[LEG_BONES.FR[5]].z) / 2, zH = (R0[LEG_BONES.HL[5]].z + R0[LEG_BONES.HR[5]].z) / 2;
      const xs = Math.abs(R0[LEG_BONES.FL[5]].x);
      const gF = (g(-xs, zF) + g(xs, zF)) / 2, gH = (g(-xs, zH) + g(xs, zH)) / 2;
      const k = dt > 0 ? 1 - Math.exp(-dt * 7) : 1;
      this.gF += (gF - this.gF) * k; this.gH += (gH - this.gH) * k;
      this.slope = Math.atan2(this.gF - this.gH, zH - zF);
    } else { this.gF = this.gH = this.slope = 0; }
    const pitch = Math.atan2(bobF - bobR, 0.92) + this.slope;
    const P = this.p, Q = this.q, R = this.rest, bd = this.bd;
    Q[B.root].identity(); P[B.root].set(0, 0, 0);
    P[B.pelvis].copy(R[B.pelvis]).add(tmpV.set(0, bobR - cockK * 0.02 + this.gH, 0));
    Q[B.pelvis].setFromEuler(new THREE.Euler(pitch, -this.bend * 0.3, roll, 'YXZ'));
    const fk = (b: number, local: THREE.Quaternion) => {
      const pa = bd[b].parent;
      P[b].copy(R[b]).sub(R[pa]).applyQuaternion(Q[pa]).add(P[pa]);
      Q[b].copy(Q[pa]).multiply(local);
    };
    const yq = (a: number) => new THREE.Quaternion().setFromAxisAngle(Y, a);
    fk(B.spine1, yq(this.bend * 0.25));
    fk(B.spine2, yq(this.bend * 0.25));
    fk(B.chest, yq(this.bend * 0.25).multiply(qx(-roll * 0.5)));

    // ------------------------------------------------ neck and head
    let nWant = 0, hWant = 0;
    const nod = mix((g) => g.nod) * amp;
    const nodWave = Math.sin(2 * Math.PI * (w.walk + w.trot > 0.5 ? 2 * ph : ph));
    if (st === 'graze') nWant = this.grazeNeck();
    else if (st === 'eat') nWant = this.eatNeck(inp.handY ?? 1.05);
    else if (st === 'bolt') { nWant = 0.22; hWant = -0.25; }
    else if (st === 'led') nWant = -0.18;
    else if (st === 'stand') nWant = -0.05 + Math.sin(this.t * 0.4) * 0.03;
    else if (st === 'soothe') nWant = -0.38 + Math.sin(this.t * 0.5) * 0.02; // head lowered, relaxed
    else if (st === 'look') nWant = 0.12; // head up, looking back over the shoulder
    else if (st === 'trot') nWant = 0.06;
    nWant += nod * nodWave;
    if (st === 'graze') hWant = GRAZE_HEAD + Math.sin(this.t * 5) * 0.05;
    if (st === 'eat') hWant = EAT_HEAD;
    this.neckP = smooth(this.neckP, st === 'graze' ? 1 : 0, 1.8, dt || 1);
    this.headP = smooth(this.headP, nWant, st === 'graze' || st === 'eat' ? 2.2 : 5, dt || 1);
    const nh = this.headP;
    this.neckY = smooth(this.neckY, this.lookCur + this.bend * 0.6, 3, dt || 1);
    const neckQ = (f: number) => yq(this.neckY * f).multiply(qx(nh * f));
    const nd = this.neckDist(this.neckP);
    fk(B.neck1, neckQ(nd[0]));
    fk(B.neck2, neckQ(nd[1]));
    fk(B.neck3, neckQ(nd[2]));
    fk(B.head, yq(this.neckY * 0.2).multiply(qx(-nh * 0.35 + hWant)));
    const chew = st === 'eat' || st === 'graze' ? Math.max(0, Math.sin(this.t * 9)) * 0.09 : 0;
    fk(B.jaw, qx(-chew));
    this.earBack = smooth(this.earBack, st === 'bolt' ? 1 : 0, 6, dt || 1);
    for (const [e, b] of [[0, B.earL], [1, B.earR]] as const) {
      const prick = st === 'walk' || st === 'trot' ? -0.2 : st === 'graze' || st === 'eat' ? 0.25 : st === 'soothe' || st === 'look' ? -0.35 : -0.1;
      const back = this.earBack * 1.1;
      fk(b, yq((e === 0 ? 1 : -1) * (this.earFlick[e] * 0.6 + this.earBack * 0.3)).multiply(qx(prick + back + this.earFlick[e] * 0.3)));
    }

    // ------------------------------------------------ tail
    const liftWant = st === 'bolt' ? 0.7 : w.trot * amp * 0.25 + (w.canter + w.gallop) * amp * 0.55;
    this.tailLift = smooth(this.tailLift, liftWant, 3, dt || 1);
    const sway = this.swish * 0.32;
    for (let i = 0; i < 5; i++) {
      const b = B.tail1 + i;
      const ang = Math.sin(this.swishPh - i * 0.7) * sway * (0.4 + i * 0.25) + Math.sin(2 * Math.PI * ph * 2 - i * 0.6) * 0.03 * amp - this.bend * 0.2;
      fk(b, yq(ang).multiply(qx(i === 0 ? -this.tailLift : -this.tailLift * 0.25)));
    }

    // ------------------------------------------------ legs
    this.footfalls.length = 0;
    for (const leg of LEGS) this.solveLeg(leg, ph, amp, stride, cockK);
  }

  /** Neck pitch that brings the muzzle to the grass (numeric: a few secant steps on the FK). */
  private grazeNeck() { return this.reachNeck(0.06, -2.2, -0.4, GRAZE_HEAD); }
  private eatNeck(y: number) { return this.reachNeck(y, -1.2, 0.3, EAT_HEAD, 0); }
  /** How the neck pitch is shared out: evenly when carried, mostly at the base when reaching down. */
  private neckDist(k: number): [number, number, number] { return [0.4 + 0.32 * k, 0.35 - 0.17 * k, 0.25 - 0.15 * k]; }
  private reachNeck(y: number, lo: number, hi: number, head = 0, dist = 1) {
    const R = this.rest;
    const [mdy, mdz] = headStretch(-0.47, -0.31);
    const muzzleRest = new THREE.Vector3(0, R[B.head].y + mdy, R[B.head].z + mdz);
    const drop = this.neckP * 0.07;
    const at = (n: number) => {
      let q = new THREE.Quaternion(), p = R[B.neck1].clone(); p.y -= drop;
      const nd = this.neckDist(dist);
      for (const [b, k] of [[B.neck1, nd[0]], [B.neck2, nd[1]], [B.neck3, nd[2]]] as const) {
        q = q.clone().multiply(qx(n * k));
        const next = b === B.neck3 ? B.head : b + 1;
        p = p.clone().add(R[next].clone().sub(R[b]).applyQuaternion(q));
      }
      q.multiply(qx(-n * 0.35 + head));
      return p.add(muzzleRest.clone().sub(R[B.head]).applyQuaternion(q));
    };
    // scan (the reach is not monotonic once the neck curls under): nearest height with the muzzle ahead of the chest
    let best = 0, bestE = Infinity;
    for (let n = hi; n >= lo; n -= 0.02) {
      const m = at(n);
      const e = Math.abs(m.y - y) + Math.max(0, m.z - (R[B.neck1].z - 0.35)) * 3;
      if (e < bestE) { bestE = e; best = n; }
    }
    return best;
  }

  private solveLeg(leg: LegId, ph: number, amp: number, stride: number, cockK: number) {
    const fore = leg[0] === 'F';
    const [b0, b1, b2, b3, b4, b5] = LEG_BONES[leg];
    const P = this.p, Q = this.q, R = this.rest, w = this.weights;
    // toe trajectory and hoof pitch, blended across gaits
    const coronetR = R[b5], fetR = R[b4];
    const toeRest = new THREE.Vector3(coronetR.x, 0, coronetR.z - (fore ? 0.045 : 0.035));
    let dz = 0, lift = 0, alpha = 0, beta = 0, hock = 0;
    for (const g of Object.keys(GAITS) as Gait[]) {
      const G = GAITS[g], k = w[g];
      if (k < 1e-4) continue;
      const p = frac(ph - G.off[leg]);
      const exc = stride * G.duty;
      // canter and gallop drive from behind: the hind stride sits further back (a long push-off extension)
      if (!fore) dz += k * (G.hindBack ?? 0);
      if (p < G.duty) {
        const u = p / G.duty;
        dz += k * exc * (u - 0.5);
        beta += k * Math.sin(Math.PI * u) * G.sink;
        if (u > 0.78) alpha += k * -((u - 0.78) / 0.22) * 0.45;
        // the hock in stance: loaded a little mid-stance, opening right out at push-off
        hock += k * (150 - 14 * Math.sin(Math.PI * u) + 15 * u * u * u);
      } else {
        const s = (p - G.duty) / (1 - G.duty);
        dz += k * exc * 0.5 * Math.cos(Math.PI * s);
        lift += k * G.lift[fore ? 0 : 1] * Math.pow(Math.sin(Math.PI * s), 0.9) * Math.min(1, stride / 1.2 + 0.4);
        const fl = -G.flex[fore ? 0 : 1] * Math.sin(Math.PI * Math.min(1, s * 1.15));
        alpha += k * (fl - (s < 0.15 ? 0.45 * (1 - s / 0.15) : 0));
        // ... and in the swing: folding as the foot comes through (deeper the faster the gait), open again to land
        hock += k * (165 + (150 - 165) * s - 65 * (G.flex[1] / 1.2) * Math.sin(Math.PI * Math.min(1, s * 1.1)));
      }
    }
    dz *= amp; lift *= amp; alpha *= amp; beta *= amp;
    const hockDeg = hock;
    // standing details: a cocked hind leg (resting on the toe), a front leg forward when grazing
    if (!fore && cockK && leg === this.cockLeg) { dz += -0.1; lift += 0.03; alpha += -0.55; beta += -0.4; }
    if (fore) {
      // grazing: one front leg steps forward (and swaps now and then), with a small lift while it moves
      const L = leg as 'FL' | 'FR';
      const want = this.neckP > 0.3 && leg === this.grazeLeg ? -0.28 * this.neckP : 0;
      const prev = this.fwd[L];
      this.fwd[L] = this.dt > 0 ? smooth(prev, want, 2.5, this.dt) : want;
      this.fwdV[L] = this.dt > 0 ? Math.abs(this.fwd[L] - prev) / this.dt : 0;
      dz += this.fwd[L];
      lift += Math.min(0.09, this.fwdV[L] * 0.35);
    }
    // on uneven ground the hoof lands on it; in the air it clears what's just ahead (a kerb's edge)
    let gy = 0;
    if (this.groundFn) {
      const zt = toeRest.z + dz;
      gy = this.groundFn(toeRest.x, zt);
      if (lift > 0.005) gy = Math.max(gy, this.groundFn(toeRest.x, zt - 0.12));
    }
    const toe = this.toe[leg].copy(toeRest).add(tmpV.set(0, Math.max(0, lift) + gy, dz));
    // a touchdown: the hoof was in the air (more than 1.5 cm up) and is down again
    const down = toe.y - gy < 0.004;
    if (down && !this.planted[leg]) this.footfalls.push(leg);
    if (toe.y - gy > 0.015) this.planted[leg] = false; else if (down) this.planted[leg] = true;
    const qa = qx(alpha);
    const coronet = coronetR.clone().sub(toeRest).applyQuaternion(qa).add(toe);
    const qb = qx(beta + alpha * 0.7);
    const fet = fetR.clone().sub(coronetR).applyQuaternion(qb).add(coronet);
    this.target[leg].copy(fet);
    // upper chain
    const pa = this.bd[b0].parent;
    const yqI = new THREE.Quaternion();
    const set = (b: number, from: THREE.Vector3, dirRest: THREE.Vector3, dirNew: THREE.Vector3) => {
      Q[b].setFromUnitVectors(dirRest.clone().normalize(), dirNew.clone().normalize());
      P[b].copy(from);
    };
    if (fore) {
      // scapula swings about its top with the leg; the humerus follows; forearm + cannon by IK
      P[b0].copy(R[b0]).sub(R[pa]).applyQuaternion(Q[pa]).add(P[pa]);
      const restAng = Math.atan2(R[b4].z - R[b0].z, R[b0].y - R[b4].y);
      const top = P[b0];
      const ang = Math.atan2(fet.z - top.z, top.y - fet.y);
      const d = ang - restAng;
      Q[b0].copy(Q[pa]).multiply(qx(-d * 0.35));
      P[b1].copy(R[b1]).sub(R[b0]).applyQuaternion(Q[b0]).add(P[b0]);
      let hum = -d * 0.45;
      let elbow = new THREE.Vector3();
      const l1 = R[b3].distanceTo(R[b2]), l2 = R[b4].distanceTo(R[b3]);
      for (let it = 0; it < 6; it++) {
        tmpQ.copy(Q[b0]).multiply(qx(hum));
        elbow = R[b2].clone().sub(R[b1]).applyQuaternion(tmpQ).add(P[b1]);
        const dd = elbow.distanceTo(fet);
        if (dd <= l1 + l2 - 0.004) break;
        // too far: swing the humerus toward the target
        const a1 = Math.atan2(fet.z - P[b1].z, P[b1].y - fet.y), a0 = Math.atan2(elbow.z - P[b1].z, P[b1].y - elbow.y);
        hum += -(a1 - a0) * 0.6 - Math.sign(fet.z - elbow.z) * 0.02;
      }
      Q[b1].copy(Q[b0]).multiply(qx(hum));
      P[b2].copy(elbow);
      const knee = twoBone(elbow, fet, l1, l2, new THREE.Vector3(0, 0.15, -1));
      set(b2, elbow, R[b3].clone().sub(R[b2]), knee.clone().sub(elbow));
      set(b3, knee, R[b4].clone().sub(R[b3]), fet.clone().sub(knee));
    } else {
      // femur swings about the hip; tibia + cannon by IK (hock points back)
      P[b1].copy(R[b1]).sub(R[B.pelvis]).applyQuaternion(Q[B.pelvis]).add(P[B.pelvis]);
      const hip = P[b1];
      const restAng = Math.atan2(R[b4].z - R[b1].z, R[b1].y - R[b4].y);
      const ang = Math.atan2(fet.z - hip.z, hip.y - fet.y);
      let fem = -(ang - restAng) * 0.6;
      const l1 = R[b3].distanceTo(R[b2]), l2 = R[b4].distanceTo(R[b3]);
      let stifle = new THREE.Vector3();
      // the femur is set so the hock takes the angle the stride wants (a profile over the cycle, not whatever the
      // foot's distance leaves it): extended at push-off, folded in the swing, the rest angle standing. A 1-D search
      // over the femur's swing, kept near last frame's so the leg never snaps between solutions.
      const restHock = angleAt(R[b2], R[b3], R[b4]);
      const want = (restHock + (hockDeg - restHock) * amp) * Math.PI / 180;
      const dWant = Math.min(l1 + l2 - 0.004, Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(want)));
      const stifleAt = (f: number) => { tmpQ.copy(Q[B.pelvis]).multiply(qx(f)); return R[b2].clone().sub(R[b1]).applyQuaternion(tmpQ).add(hip); };
      const prev = this.femPrev[leg as 'HL' | 'HR'];
      let best = fem, bestE = Infinity;
      for (let f = -1.5; f <= 1.0; f += 0.02) {
        const d = stifleAt(f).distanceTo(fet);
        const e = Math.abs(d - dWant) + (d > l1 + l2 - 0.004 ? 10 * (d - l1 - l2) : 0) + (prev === null ? 0 : 0.04 * Math.abs(f - prev));
        if (e < bestE) { bestE = e; best = f; }
      }
      // refine, then make sure the foot is in reach
      for (let it = 0; it < 6; it++) {
        const e0 = Math.abs(stifleAt(best).distanceTo(fet) - dWant), ep = Math.abs(stifleAt(best + 0.004).distanceTo(fet) - dWant), em = Math.abs(stifleAt(best - 0.004).distanceTo(fet) - dWant);
        if (ep < e0) best += 0.004; else if (em < e0) best -= 0.004; else break;
      }
      fem = best;
      for (let it = 0; it < 20 && stifleAt(fem).distanceTo(fet) > l1 + l2 - 0.004; it++) {
        const a = stifleAt(fem + 0.02).distanceTo(fet), b = stifleAt(fem - 0.02).distanceTo(fet); fem += a < b ? 0.02 : -0.02;
      }
      this.femPrev[leg as 'HL' | 'HR'] = fem;
      stifle = stifleAt(fem);
      Q[b1].copy(Q[B.pelvis]).multiply(qx(fem));
      P[b2].copy(stifle);
      const hockP = twoBone(stifle, fet, l1, l2, new THREE.Vector3(0, -0.1, 1));
      set(b2, stifle, R[b3].clone().sub(R[b2]), hockP.clone().sub(stifle));
      set(b3, hockP, R[b4].clone().sub(R[b3]), fet.clone().sub(hockP));
    }
    set(b4, fet, coronetR.clone().sub(fetR), coronet.clone().sub(fet));
    Q[b5].copy(qa); P[b5].copy(coronet);
    void yqI; void tmpQ2; void tmpV2; void Z;
  }

  /** Write the pose into three.js bones (local transforms from the model-space pose). */
  apply(bonesOut: THREE.Bone[]) {
    const inv = new THREE.Quaternion();
    for (let b = 0; b < bonesOut.length; b++) {
      const pa = this.bd[b].parent, bone = bonesOut[b];
      if (pa < 0) { bone.position.copy(this.p[b]); bone.quaternion.copy(this.q[b]); continue; }
      inv.copy(this.q[pa]).invert();
      bone.quaternion.copy(inv).multiply(this.q[b]);
      bone.position.copy(this.p[b]).sub(this.p[pa]).applyQuaternion(inv);
    }
  }
}

/** The angle at b (degrees) between a and c. */
function angleAt(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) { const u = a.clone().sub(b).normalize(), w = c.clone().sub(b).normalize(); return Math.acos(Math.max(-1, Math.min(1, u.dot(w)))) * 180 / Math.PI; }

/** Two-bone IK: the middle joint for root a, end target t, lengths l1, l2, bending toward `pole`. */
export function twoBone(a: THREE.Vector3, t: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3): THREE.Vector3 {
  const dir = t.clone().sub(a);
  let d = dir.length();
  dir.divideScalar(d || 1);
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const pv = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  return a.clone().add(dir.multiplyScalar(x)).add(pv.multiplyScalar(h));
}
