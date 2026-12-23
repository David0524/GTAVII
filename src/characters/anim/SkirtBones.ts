/**
 * Skirt bones: a fan of SKIRT_BONES bones round the hip centre, children of the pelvis, that carry the
 * loose cloth below the hips (dress skirts, coat skirts; weights from garmentFit.skirtSkin).
 *
 * Why not leave that cloth on the thighs: LBS between two legs that swing opposite ways tears the
 * cloth between them (the dress and trench measured 32 mm p99 edge change in the run, suits 11-15).
 * Why not cloth simulation: 7 leads at 60 fps on phones, and no self-collision budget. This is the
 * usual game answer (spring bones): each bone is pushed out just far enough for the cloth to clear our
 * body's surface under it (~100 points on the legs and seat, carried rigidly by their joints), then
 * follows that target on a damped spring, and the pelvis's acceleration
 * swings the whole hem back (inertia) so a run start or stop shows the skirt lag and settle.
 */
import * as THREE from 'three/webgpu';
import { JOINT_INDEX as JI } from '../rig';
import { SKIRT_BONES, SKIRT_SAMPLES, type FitResult } from '../build/garmentFit';
import { lapWeight, thighShare, clearLeg, restNeeds, OLD_SKIRT, SKIRT_GAP, SKIRT_FLARE } from '../build/skirtRig';

export { SKIRT_BONES };
const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const _w = new THREE.Vector3(), _m1 = new THREE.Matrix4(), _ml = new THREE.Matrix4(), _mr = new THREE.Matrix4(), _pi = new THREE.Matrix4();
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _ax = new THREE.Vector3();

/** the most a hem travels out (m): for collision, and for the hips' inertia. ?oldskirtcap: the angle limits alone */
const HEM_FLARE = 0.26, HEM_SWING = 0.12;
const OLD_SKIRT_CAP = typeof location !== 'undefined' && location.search.includes('oldskirtcap');
export class SkirtBones {
  readonly bones: THREE.Bone[] = [];
  readonly skeleton: THREE.Skeleton;
  private tOut = new Float32Array(12); private tSide = new Float32Array(12);
  private ang = new Float32Array(24); // out-swing about each bone's tangent (rad), and side-swing (rad)
  private vel = new Float32Array(24);
  private kneeRest: [THREE.Vector3, THREE.Vector3];
  private len: number;
  /** the hem's depth under the pivot (m): flare and swing are limited by how far the hem travels, not by angle */
  private hem: number; private capOut = 0; private capSwing: number;
  private lap: { l: THREE.Matrix4; r: THREE.Matrix4; rest: THREE.Matrix4; sideL: number; need: Float32Array } | null = null; private home = new THREE.Vector3();
  private prevPos = new THREE.Vector3(); private prevVel = new THREE.Vector3(); private started = false;
  private frameQ = new THREE.Quaternion();
  private pts: Float32Array; private ptsJ: Uint8Array; private joints: number[]; private jm: THREE.Matrix4[];
  /** 0: the skirt's frame is the heading (the cloth hangs under gravity), 1: the pelvis */
  follow = 0;
  /** spring (rad/s) and damping ratio: a cotton-jersey dress is quicker than a gabardine trench; inertia: rad per m/s² */
  stiff = 11; damp = 0.55; inertia = 0.03;
  /** clearance kept between the cloth and the body surface (m) */
  gap = Number(ENV?.SKIRT_GAP ?? 0.006);
  /** the most two neighbouring bones' out-swing may differ (rad) */
  maxStep = Number(ENV?.SKIRT_STEP ?? 0.2);
  /** the most a bone swings out for collision (rad) */
  maxOut = Number(ENV?.SKIRT_MAXOUT ?? 0.55);

  /** skin: garmentFit's skirt data; lift: the shoe-sole lift the meshes are built with */
  constructor(body: THREE.Bone[], base: THREE.Skeleton, pivotOffset: [number, number, number], private skin: NonNullable<FitResult['skin']>, lift: number, /** a skirt in the body's own mesh (build/skirtRig.ts): the joint slots its bones take */ slots?: number[]) {
    const pelvis = body[JI.pelvis];
    for (let k = 0; k < skin.bones; k++) {
      const b = new THREE.Bone(); b.name = `skirt_${k}`;
      b.position.set(...pivotOffset);
      pelvis.add(b); this.bones.push(b);
    }
    this.home.set(...pivotOffset);
    pelvis.updateMatrixWorld(true);
    const inv = this.bones.map((b) => b.matrixWorld.clone().invert());
    if (slots) {
      const bs = [...body], bi = [...base.boneInverses]; slots.forEach((j, k) => { bs[j] = this.bones[k]; bi[j] = inv[k]; });
      this.skeleton = new THREE.Skeleton(bs, bi);
      this.lap = { l: base.boneInverses[JI.thigh_l], r: base.boneInverses[JI.thigh_r], rest: this.bones[0].matrixWorld.clone(), sideL: 1, need: restNeeds(skin) };
      this.maxOut = 0.75; this.capOut = Math.min(this.maxOut, Math.atan2(SKIRT_FLARE, Math.max(0.2, skin.pivot[1] - Math.min(...skin.heights))));
      this.lap.sideL = Math.sign(this.joint(body, 'thigh_l', new THREE.Vector3()).x) || 1;
    } else this.skeleton = new THREE.Skeleton([...body, ...this.bones], [...base.boneInverses, ...inv]);
    this.kneeRest = (['l', 'r'] as const).map((s) => this.joint(body, `calf_${s}`, new THREE.Vector3())) as [THREE.Vector3, THREE.Vector3];
    this.len = Math.max(0.2, -(this.kneeRest[0].y + this.kneeRest[1].y) / 2);
    // each skirt bone is one rigid segment hip to hem: an angle that clears a striding knee swung a floor-length hem out
    // ~0.47 m, a cone (exteriors board 5d, Ultra: a cream long skirt ballooning; mh_women_top_skirt walking). The hem may
    // travel at most HEM_FLARE out for collision and HEM_SWING for inertia; knee-length skirts keep about their old limits
    let hmin = Infinity; for (const h of skin.heights) hmin = Math.min(hmin, h);
    this.hem = Math.max(this.len, skin.pivot[1] - hmin);
    if (!slots) this.capOut = OLD_SKIRT_CAP ? this.maxOut : Math.min(this.maxOut, Math.atan2(HEM_FLARE, this.hem));
    this.capSwing = OLD_SKIRT_CAP ? 0.35 : Math.min(0.35, Math.atan2(HEM_SWING, this.hem));
    this.pts = Float32Array.from(skin.pts); for (let i = 1; i < this.pts.length; i += 3) this.pts[i] += lift;
    this.ptsJ = skin.ptsJ; this.joints = [...new Set(skin.ptsJ)]; this.jm = body.map(() => new THREE.Matrix4());
  }

  /** a joint relative to the skirt pivot, in the skirt's frame */
  private joint(body: THREE.Bone[], name: string, out: THREE.Vector3) {
    const piv = _v.setFromMatrixPosition(this.bones[0].matrixWorld);
    _q.copy(this.frameQ).invert();
    return out.setFromMatrixPosition(body[JI[name]].matrixWorld).sub(piv).applyQuaternion(_q);
  }

  /** after the pose and leg IK (bones' world matrices current) */
  update(body: THREE.Bone[], dt: number) {
    if (dt <= 0) return;
    this.bones[0].updateMatrixWorld(true);
    const pq = body[JI.pelvis].getWorldQuaternion(new THREE.Quaternion());
    const frame = body[JI.root].getWorldQuaternion(new THREE.Quaternion()).slerp(pq, this.follow), finv = frame.clone().invert();
    this.frameQ.copy(frame);
    const kn = (['l', 'r'] as const).map((s) => this.joint(body, `calf_${s}`, new THREE.Vector3()));
    // pivot acceleration in the skirt's frame (inertia: the hem lags the hips)
    const piv = new THREE.Vector3().setFromMatrixPosition(this.bones[0].matrixWorld);
    const vel = piv.clone().sub(this.prevPos).divideScalar(dt);
    const acc = this.started ? vel.clone().sub(this.prevVel).divideScalar(dt) : new THREE.Vector3();
    this.prevPos.copy(piv); this.prevVel.copy(vel); this.started = true;
    acc.applyQuaternion(finv).clampLength(0, 25);
    // collision: each body point, carried by its joint, pushes the bone it sits under out until the cloth clears it
    const tOut = this.tOut.fill(0), tSide = this.tSide, R = this.skin.radius, H = this.skin.heights, S = SKIRT_SAMPLES, B = this.bones.length;
    for (const j of this.joints) this.jm[j].multiplyMatrices(body[j].matrixWorld, this.skeleton.boneInverses[j]);
    for (let i = 0; i < this.ptsJ.length; i++) {
      const p = _v.fromArray(this.pts, i * 3).applyMatrix4(this.jm[this.ptsJ[i]]).sub(piv).applyQuaternion(finv);
      const depth = -p.y; if (depth < 0.03) continue;
      if (this.lap) { clearLeg(tOut, ((Math.atan2(p.x, p.z) / (2 * Math.PI) + 1) % 1) * B, Math.sqrt(p.x * p.x + p.z * p.z) + SKIRT_GAP, depth, this.skin.pivot[1], R, H, this.skin.dirs, this.capOut, this.lap.need[i]); continue; }
      // the cloth radius this point must clear: at its rest height (the cloth over it), round its direction
      const restY = this.skin.pts[i * 3 + 1]; // fit coords, as the heights
      let hs = ((restY - H[0]) / ((H[S - 1] - H[0]) || -1)) * (S - 1); hs = Math.max(0, Math.min(S - 1, hs));
      const h0 = Math.floor(hs), h1 = Math.min(S - 1, h0 + 1), hf = hs - h0;
      const a = ((Math.atan2(p.x, p.z) / (2 * Math.PI) + 1) % 1) * B, k0 = Math.floor(a) % B, k1 = (k0 + 1) % B, kf = a - Math.floor(a);
      const r = Math.sqrt(p.x * p.x + p.z * p.z) + this.gap;
      for (const [k, w] of [[k0, 1 - kf], [k1, kf]] as const) {
        if (w < 0.25) continue;
        const cr = R[h0 * B + k] * (1 - hf) + R[h1 * B + k] * hf;
        if (r > cr) tOut[k] = Math.max(tOut[k], Math.atan2(r - cr, depth) * Math.min(1, w * 1.6));
      }
    }
    // neighbours may differ by at most maxStep: the hem is ~0.5 m from the pivot, so two bones 0.3 rad apart put 15 cm
    // between cloth blended across them. Raise the lower one (never lower: the collision clearance stays).
    // One pass from the collision targets, not iterated: iterating cascades a lifted knee's push round the whole hem (a disc).
    // Capped at maxOut: cloth rides up over a high knee rather than the skirt lifting as a rigid cone.
    for (let k = 0; k < B; k++) tOut[k] = Math.min(this.capOut, tOut[k]);
    const raw = Float32Array.from(tOut);
    for (let k = 0; k < B; k++) tOut[k] = Math.max(raw[k], raw[(k + 1) % B] - this.maxStep, raw[(k + B - 1) % B] - this.maxStep);
    // what clears the legs, before the hips' sway is taken off: the floor below (the sway took it off the floor too, and the
    // cloth sank into the leg by up to capSwing). ?oldskirt
    const floor = OLD_SKIRT ? tOut : Float32Array.from(tOut);
    for (let k = 0; k < B; k++) {
      const th = (k / B) * Math.PI * 2, ux = Math.sin(th), uz = Math.cos(th), tx = Math.cos(th), tz = -Math.sin(th);
      // tangential: cloth over a knee is dragged along with it, by how much the knee faces this bone
      let side = 0;
      for (let i = 0; i < 2; i++) {
        const wgt = Math.max(0, Math.cos(Math.atan2(kn[i].x, kn[i].z) - th)) ** 2;
        side += wgt * ((kn[i].x - this.kneeRest[i].x) * tx + (kn[i].z - this.kneeRest[i].z) * tz);
      }
      tOut[k] -= Math.max(-this.capSwing, Math.min(this.capSwing, (acc.x * ux + acc.z * uz) * this.inertia));
      tSide[k] = Math.atan2(side * 0.5, this.len) - Math.max(-0.25, Math.min(0.25, (acc.x * tx + acc.z * tz) * this.inertia * 0.6));
    }
    for (let k = 0; k < B; k++) {
      const th = (k / B) * Math.PI * 2, ux = Math.sin(th), uz = Math.cos(th), tx = Math.cos(th), tz = -Math.sin(th);
      // a leg pushes a broad patch of cloth, not one bone: smooth the targets round the hem (less hoop stretch);
      // the collision target itself is a floor (never smoothed below what clears the body)
      const kp = (k + 1) % B, km = (k + B - 1) % B;
      const targetOut = Math.max(tOut[k], 0.25 * tOut[km] + 0.5 * tOut[k] + 0.25 * tOut[kp]), targetSide = 0.25 * tSide[km] + 0.5 * tSide[k] + 0.25 * tSide[kp];
      const w = this.stiff, h = Math.min(dt, 1 / 30);
      for (const [c, tgt] of [[0, targetOut], [1, targetSide]] as const) {
        const i = k * 2 + c;
        this.vel[i] += (w * w * (tgt - this.ang[i]) - 2 * this.damp * w * this.vel[i]) * h;
        this.ang[i] += this.vel[i] * h;
      }
      // the cloth may lag a spring, but never sit inside the body: the collision target is a hard floor
      if (this.ang[k * 2] < floor[k]) { this.ang[k * 2] = floor[k]; this.vel[k * 2] = Math.max(0, this.vel[k * 2]); }
      // in the skirt's frame: out-swing about the tangent (down axis toward +u), side-swing about the radial axis;
      // then into the pelvis's frame (the bone's parent)
      _q.setFromAxisAngle(_ax.set(tx, 0, tz), -this.ang[k * 2]).multiply(_q2.setFromAxisAngle(_ax.set(ux, 0, uz), this.ang[k * 2 + 1]));
      this.bones[k].quaternion.copy(pq).invert().multiply(frame).multiply(_q);
    }
    for (const b of this.bones) b.updateMatrixWorld(true);
    if (this.lap) this.lapPose(body, this.lap);
  }
  /** how far the posture is from standing (lapWeight), as of the last update */
  lapNow = 0;
  /** seated or lying: the cloth goes with the thighs (skirtRig.lapWeight) */
  private lapPose(body: THREE.Bone[], L: NonNullable<SkirtBones['lap']>) {
    const down = (s: 'l' | 'r') => { _v.setFromMatrixPosition(body[JI[`thigh_${s}`]].matrixWorld); const y = _v.y; _w.setFromMatrixPosition(body[JI[`calf_${s}`]].matrixWorld); return (y - _w.y) / (_v.distanceTo(_w) || 1); };
    const pe = body[JI.pelvis].matrixWorld.elements, up = _m1.fromArray(pe).multiply(this.skeleton.boneInverses[JI.pelvis]).elements[5], s = lapWeight(down('l'), down('r'), up);
    this.lapNow = s;
    if (s <= 0) { for (const b of this.bones) if (!b.position.equals(this.home)) { b.position.copy(this.home); b.updateMatrixWorld(true); } return; }
    _ml.multiplyMatrices(body[JI.thigh_l].matrixWorld, L.l).multiply(L.rest); _mr.multiplyMatrices(body[JI.thigh_r].matrixWorld, L.r).multiply(L.rest); _pi.copy(body[JI.pelvis].matrixWorld).invert();
    for (let k = 0; k < this.bones.length; k++) {
      const b = this.bones[k], sh = thighShare(Math.sin((k / this.bones.length) * Math.PI * 2), L.sideL);
      b.position.copy(this.home); b.updateMatrixWorld(true);
      for (let i = 0; i < 16; i++) _m1.elements[i] = b.matrixWorld.elements[i] * (1 - s) + s * (_ml.elements[i] * sh + _mr.elements[i] * (1 - sh));
      _m1.premultiply(_pi).decompose(b.position, b.quaternion, _w); b.updateMatrixWorld(true);
    }
  }
}
