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
import { SKIRT_BONES, SKIRT_SAMPLES, skirtCoord, type FitResult } from '../build/garmentFit';
import { lapWeight, thighShare, clearLeg, restNeeds, hungNeeds, OLD_SKIRT, OLD_HEM, SKIRT_GAP, SKIRT_FLARE } from '../build/skirtRig';

export { SKIRT_BONES };
const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const _w = new THREE.Vector3(), _m1 = new THREE.Matrix4(), _ml = new THREE.Matrix4(), _mr = new THREE.Matrix4(), _pi = new THREE.Matrix4();
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _ax = new THREE.Vector3();

/** the most a hem travels out (m): for collision, and for the hips' inertia. ?oldskirtcap: the angle limits alone */
const HEM_FLARE = 0.26, HEM_SWING = 0.12;
const OLD_SKIRT_CAP = typeof location !== 'undefined' && location.search.includes('oldskirtcap');
// update()'s scratch: it runs to completion per skirt, so one set serves them all (nothing is allocated per frame)
const _pq = new THREE.Quaternion(), _fr = new THREE.Quaternion(), _fi = new THREE.Quaternion(), _piv = new THREE.Vector3(), _vel = new THREE.Vector3(), _acc = new THREE.Vector3();
const _kn = [new THREE.Vector3(), new THREE.Vector3()] as const, _raw = new Float32Array(12), _floor = new Float32Array(12);
const _k = { k0: 0, k1: 0, w1: 0 };
/** the lower cloth of a long skirt: its furthest swing (rad) and how fast it falls back (rad/s; a hem swings slower than hips) */
/** (the upper cloth takes this much of what a calf asks: all at the joint was a kink, all from the hip a cone) */
const SHARE = 0.55, _far = new Float32Array(12);
const LOW_GAP = 0.045, LOW_MAX = 1.15, LOW_STIFF = 8;
/** the most a hem draws in (rad) where nothing holds it out */
const ROOM = 0.14;
/** the cosine of a thigh's angle from straight down */
function downness(hip: THREE.Bone, knee: THREE.Bone) { _v.setFromMatrixPosition(hip.matrixWorld); const y = _v.y; _w.setFromMatrixPosition(knee.matrixWorld); return (y - _w.y) / (_v.distanceTo(_w) || 1); }
export class SkirtBones {
  readonly bones: THREE.Bone[] = [];
  readonly skeleton: THREE.Skeleton;
  private tOut = new Float32Array(12); private tSide = new Float32Array(12); private room = new Float32Array(12);
  private ang = new Float32Array(24); // out-swing about each bone's tangent (rad), and side-swing (rad)
  private vel = new Float32Array(24);
  private kneeRest: [THREE.Vector3, THREE.Vector3];
  private len: number;
  /** the hem's depth under the pivot (m): flare and swing are limited by how far the hem travels, not by angle */
  private hem: number; private capOut = 0; private capSwing: number;
  private lap: { l: THREE.Matrix4; r: THREE.Matrix4; rest: THREE.Matrix4; sideL: number; need: Float32Array } | null = null; private home = new THREE.Vector3();
  private prevPos = new THREE.Vector3(); private prevVel = new THREE.Vector3(); private started = false;
  /** a long skirt's cloth below the knee: one more bone per direction, hung from the upper one */
  private low: { d: number; len: number; bones: THREE.Bone[]; /** the cloth's radius at the joint; its angle from there to the hem */ rk: Float32Array; f0: Float32Array; need: Float32Array; ang: Float32Array; vel: Float32Array; floor: Float32Array } | null = null;
  private frameQ = new THREE.Quaternion();
  /** a jacket over trousers: how far each point already stands past the cloth's reckoned room at rest (m); only what a stride adds swings it */
  private over: Float32Array | null = null; private short = Infinity;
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
  constructor(body: THREE.Bone[], base: THREE.Skeleton, pivotOffset: [number, number, number], private skin: NonNullable<FitResult['skin']>, lift: number, /** a skirt in the body's own mesh (build/skirtRig.ts): the joint slots its bones take */ slots?: number[], /** skirtRig: the depth of a long skirt's second joint */ low?: number, /** a draped kit (garmentFit.ts hung): cleared and seated as skirtRig's skirts are, on bones of its own */ hung = false) {
    const pelvis = body[JI.pelvis], S = SKIRT_SAMPLES, H = skin.heights, py = skin.pivot[1];
    for (let k = 0; k < skin.bones; k++) {
      const b = new THREE.Bone(); b.name = `skirt_${k}`;
      b.position.set(...pivotOffset);
      pelvis.add(b); this.bones.push(b);
    }
    if (low !== undefined) {
      const rk = new Float32Array(skin.bones), f0 = new Float32Array(skin.bones), dh = py - H[S - 1], hs = Math.max(0, Math.min(S - 1.001, ((py - low - H[0]) / (H[S - 1] - H[0])) * (S - 1))), h0 = Math.floor(hs);
      const bones = this.bones.map((b, k) => {
        rk[k] = skin.radius[h0 * skin.bones + k] * (1 - hs + h0) + skin.radius[(h0 + 1) * skin.bones + k] * (hs - h0); f0[k] = Math.atan2(skin.radius[(S - 1) * skin.bones + k] - rk[k], Math.max(0.05, dh - low));
        const l = new THREE.Bone(); l.name = `skirt_low_${k}`; l.position.set(Math.sin(skin.dirs[k]) * rk[k], -low, Math.cos(skin.dirs[k]) * rk[k]); b.add(l); return l;
      });
      this.low = { d: low, len: dh - low, bones, rk, f0, need: new Float32Array(skin.pts.length / 3), ang: new Float32Array(skin.bones), vel: new Float32Array(skin.bones), floor: new Float32Array(skin.bones) };
      for (let i = 0; i < this.low.need.length; i++) { const x = skin.pts[i * 3] - skin.pivot[0], z = skin.pts[i * 3 + 2] - skin.pivot[2]; this.low.need[i] = Math.max(0, this.lowAsk(x, py - skin.pts[i * 3 + 1], z)); }
    }
    this.home.set(...pivotOffset);
    pelvis.updateMatrixWorld(true);
    const all = this.low ? [...this.bones, ...this.low.bones] : this.bones, inv = all.map((b) => b.matrixWorld.clone().invert());
    if (slots) {
      const bs = [...body], bi = [...base.boneInverses]; slots.forEach((j, k) => { bs[j] = all[k]; bi[j] = inv[k]; });
      this.skeleton = new THREE.Skeleton(bs, bi);
      this.lap = { l: base.boneInverses[JI.thigh_l], r: base.boneInverses[JI.thigh_r], rest: this.bones[0].matrixWorld.clone(), sideL: 1, need: restNeeds(skin) };
      this.maxOut = 0.75; if (!OLD_HEM) this.maxStep = 0.35; // (the sides hang between a front and a back that are out, not halfway with them)
       this.capOut = Math.min(this.maxOut, Math.atan2(SKIRT_FLARE, Math.max(0.2, skin.pivot[1] - Math.min(...skin.heights))));
      this.lap.sideL = Math.sign(this.joint(body, 'thigh_l', new THREE.Vector3()).x) || 1;
    } else this.skeleton = new THREE.Skeleton([...body, ...this.bones], [...base.boneInverses, ...inv]);
    if (hung || skin.hang) {
      // (it was hung on a standing body, bound to the rest pose's parted legs: what those would ask is no measure of its room)
      // so both are taken from how the thighs stood when it was hung (skin.hang): the points' needs, and the lap's thighs
      const turn = (s: 'l' | 'r') => { const hip = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(base.boneInverses[JI[`thigh_${s}`]]).invert()); return new THREE.Matrix4().makeTranslation(hip.x, hip.y, hip.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().fromArray(skin.hang?.[s] ?? [0, 0, 0, 1]))).multiply(new THREE.Matrix4().makeTranslation(-hip.x, -hip.y, -hip.z)); };
      const tl = turn('l'), tr = turn('r'), J = new Float32Array(base.boneInverses.length * 3), p = new THREE.Vector3(); for (const s of ['thigh_l', 'thigh_r']) p.setFromMatrixPosition(new THREE.Matrix4().copy(base.boneInverses[JI[s]]).invert()).toArray(J, JI[s] * 3);
      const need = hungNeeds(skin, J, lift);
      this.lap = { l: new THREE.Matrix4().multiplyMatrices(base.boneInverses[JI.thigh_l], tl.clone().invert()), r: new THREE.Matrix4().multiplyMatrices(base.boneInverses[JI.thigh_r], tr.clone().invert()), rest: this.bones[0].matrixWorld.clone(), sideL: 1, need };
      this.maxOut = 0.75; this.maxStep = 0.35; this.lap.sideL = Math.sign(this.joint(body, 'thigh_l', new THREE.Vector3()).x) || 1;
    }
    this.kneeRest = (['l', 'r'] as const).map((s) => this.joint(body, `calf_${s}`, new THREE.Vector3())) as [THREE.Vector3, THREE.Vector3];
    this.len = Math.max(0.2, -(this.kneeRest[0].y + this.kneeRest[1].y) / 2);
    // each skirt bone is one rigid segment hip to hem: an angle that clears a striding knee swung a floor-length hem out
    // ~0.47 m, a cone (exteriors board 5d, Ultra: a cream long skirt ballooning; mh_women_top_skirt walking). The hem may
    // travel at most HEM_FLARE out for collision and HEM_SWING for inertia; knee-length skirts keep about their old limits
    let hmin = Infinity; for (const h of skin.heights) hmin = Math.min(hmin, h);
    this.hem = Math.max(this.len, skin.pivot[1] - hmin);
    if (hung && !slots) this.capOut = Math.min(this.maxOut, Math.atan2(SKIRT_FLARE, Math.max(0.2, skin.pivot[1] - hmin))); else if (!slots) this.capOut = OLD_SKIRT_CAP ? this.maxOut : Math.min(this.maxOut, Math.atan2(HEM_FLARE, this.hem));
    if (skin.jacket) this.capOut = Math.min(this.capOut, 0.17); // (3 cm at the hem: the trousers under it are not drawn, so it need not clear them)
    this.capSwing = OLD_SKIRT_CAP ? 0.35 : Math.min(0.35, Math.atan2(HEM_SWING, this.hem));
    this.pts = Float32Array.from(skin.pts); for (let i = 1; i < this.pts.length; i += 3) this.pts[i] += lift;
    if (skin.jacket) {
      this.over = new Float32Array(skin.ptsJ.length); const H = skin.heights; this.short = skin.pivot[1] - Math.min(...H) + 0.02; const S = SKIRT_SAMPLES, B = skin.bones;
      for (let i = 0; i < this.over.length; i++) {
        const x = skin.pts[i * 3] - skin.pivot[0], z = skin.pts[i * 3 + 2] - skin.pivot[2], hs = Math.max(0, Math.min(S - 1, ((skin.pts[i * 3 + 1] - H[0]) / ((H[S - 1] - H[0]) || -1)) * (S - 1))), h0 = Math.floor(hs), h1 = Math.min(S - 1, h0 + 1), hf = hs - h0, a = ((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * B, k = Math.round(a) % B, cr = skin.radius[h0 * B + k] * (1 - hf) + skin.radius[h1 * B + k] * hf;
        this.over[i] = Math.max(0, Math.sqrt(x * x + z * z) + this.gap - cr);
      }
    }
    this.ptsJ = skin.ptsJ; this.joints = [...new Set(skin.ptsJ)]; this.jm = body.map(() => new THREE.Matrix4());
  }

  /** how far from its rest angle the lower cloth must swing to clear a leg point (x, depth, z from the pivot), given where the
   *  upper cloth has put the joint; the point's two bones are left in _k. Below zero: it hangs clear, or is out of reach */
  private lowAsk(x: number, d: number, z: number) {
    const L = this.low!, dirs = this.skin.dirs, B = dirs.length, a = skirtCoord(x, z, dirs), k0 = Math.floor(a) % B, k1 = (k0 + 1) % B, w1 = a - Math.floor(a); _k.k0 = k0; _k.k1 = k1; _k.w1 = w1;
    let kx = 0, ky = 0; for (let e = 0; e < 2; e++) { const k = e ? k1 : k0, w = e ? w1 : 1 - w1, q = Math.sqrt(L.rk[k] * L.rk[k] + L.d * L.d), t = Math.atan2(L.rk[k], L.d) + this.ang[k * 2]; kx += w * q * Math.sin(t); ky += w * q * Math.cos(t); }
    const r = Math.sqrt(x * x + z * z) + LOW_GAP - kx, h = d - ky; if (r <= 0 || (h < 0.02 && r < 0.04) || r * r + h * h > (L.len + 0.05) ** 2) return -1;
    return Math.min(LOW_MAX, Math.atan2(r, Math.max(0.01, h))) - (L.f0[k0] * (1 - w1) + L.f0[k1] * w1);
  }
  /** the lower cloth: hangs plumb from the joint unless a leg holds it out, and falls back late behind one that has gone */
  private lowUpdate(piv: THREE.Vector3, finv: THREE.Quaternion, acc: THREE.Vector3, dt: number) {
    const L = this.low!, dirs = this.skin.dirs, B = dirs.length, F = L.floor.fill(0), h = Math.min(dt, 1 / 30);
    for (let i = 0; i < this.ptsJ.length; i++) {
      const p = _v.fromArray(this.pts, i * 3).applyMatrix4(this.jm[this.ptsJ[i]]).sub(piv).applyQuaternion(finv); if (-p.y < L.d * 0.6) continue;
      const ask = this.lowAsk(p.x, -p.y, p.z) - L.need[i] * 0.3; if (ask <= 0) continue;
      const { k0, k1, w1 } = _k, w0 = 1 - w1, s0 = Math.min(1, 2 * w0), s1 = Math.min(1, 2 * w1), span = (dirs[k1] - dirs[k0] + Math.PI * 2) % (Math.PI * 2);
      const ang = Math.min(LOW_MAX, ask / Math.max(0.5, w0 * s0 * Math.cos(w1 * span) + w1 * s1 * Math.cos(w0 * span)));
      F[k0] = Math.max(F[k0], ang * s0); F[k1] = Math.max(F[k1], ang * s1);
    }
    for (let k = 0; k < B; k++) {
      const ux = Math.sin(dirs[k]), uz = Math.cos(dirs[k]), tgt = F[k] - Math.max(-0.2, Math.min(0.2, (acc.x * ux + acc.z * uz) * this.inertia));
      L.vel[k] += (LOW_STIFF * LOW_STIFF * (tgt - L.ang[k]) - 2 * 0.6 * LOW_STIFF * L.vel[k]) * h; L.ang[k] += L.vel[k] * h;
      if (L.ang[k] < F[k]) { L.ang[k] = F[k]; L.vel[k] = Math.max(0, L.vel[k]); }
      L.bones[k].quaternion.setFromAxisAngle(_ax.set(uz, 0, -ux), this.ang[k * 2] - L.ang[k]);
    }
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
    const pq = body[JI.pelvis].getWorldQuaternion(_pq);
    const frame = body[JI.root].getWorldQuaternion(_fr).slerp(pq, this.follow), finv = _fi.copy(frame).invert();
    this.frameQ.copy(frame);
    const kn = _kn; this.joint(body, 'calf_l', kn[0]); this.joint(body, 'calf_r', kn[1]);
    // pivot acceleration in the skirt's frame (inertia: the hem lags the hips)
    const piv = _piv.setFromMatrixPosition(this.bones[0].matrixWorld);
    const vel = _vel.subVectors(piv, this.prevPos).divideScalar(dt);
    const acc = this.started ? _acc.subVectors(vel, this.prevVel).divideScalar(dt) : _acc.set(0, 0, 0);
    this.prevPos.copy(piv); this.prevVel.copy(vel); this.started = true;
    acc.applyQuaternion(finv).clampLength(0, 25);
    // collision: each body point, carried by its joint, pushes the bone it sits under out until the cloth clears it
    const room = this.lap && !OLD_HEM && !this.low ? this.room.fill(ROOM) : undefined;
    _far.fill(0); const tOut = this.tOut.fill(0), tSide = this.tSide, R = this.skin.radius, H = this.skin.heights, S = SKIRT_SAMPLES, B = this.bones.length;
    for (const j of this.joints) this.jm[j].multiplyMatrices(body[j].matrixWorld, this.skeleton.boneInverses[j]);
    for (let i = 0; i < this.ptsJ.length; i++) {
      const p = _v.fromArray(this.pts, i * 3).applyMatrix4(this.jm[this.ptsJ[i]]).sub(piv).applyQuaternion(finv);
      const depth = -p.y; if (depth < 0.03 || (this.over && depth > this.short)) continue; // (a jacket is not pushed by what is under its hem)
      const far = this.low && Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z) > this.low.d + 0.03; // (past the joint: the lower bones')
      if (this.lap) { clearLeg(far ? _far : tOut, this.low ? skirtCoord(p.x, p.z, this.skin.dirs) : ((Math.atan2(p.x, p.z) / (2 * Math.PI) + 1) % 1) * B, Math.sqrt(p.x * p.x + p.z * p.z) + SKIRT_GAP, depth, this.skin.pivot[1], R, H, this.skin.dirs, this.capOut, this.lap.need[i], room); continue; }
      // the cloth radius this point must clear: at its rest height (the cloth over it), round its direction
      const restY = this.skin.pts[i * 3 + 1]; // fit coords, as the heights
      let hs = ((restY - H[0]) / ((H[S - 1] - H[0]) || -1)) * (S - 1); hs = Math.max(0, Math.min(S - 1, hs));
      const h0 = Math.floor(hs), h1 = Math.min(S - 1, h0 + 1), hf = hs - h0;
      const a = ((Math.atan2(p.x, p.z) / (2 * Math.PI) + 1) % 1) * B, k0 = Math.floor(a) % B, k1 = (k0 + 1) % B, kf = a - Math.floor(a);
      const r = Math.sqrt(p.x * p.x + p.z * p.z) + this.gap;
      for (let e = 0; e < 2; e++) {
        const k = e ? k1 : k0, w = e ? kf : 1 - kf; if (w < 0.25) continue;
        const cr = R[h0 * B + k] * (1 - hf) + R[h1 * B + k] * hf;
        const past = this.over ? this.over[i] : 0; if (r > cr + past) tOut[k] = Math.max(tOut[k], Math.atan2(r - cr - past, depth) * Math.min(1, w * 1.6));
      }
    }
    // neighbours may differ by at most maxStep: the hem is ~0.5 m from the pivot, so two bones 0.3 rad apart put 15 cm
    // between cloth blended across them. Raise the lower one (never lower: the collision clearance stays).
    // One pass from the collision targets, not iterated: iterating cascades a lifted knee's push round the whole hem (a disc).
    // Capped at maxOut: cloth rides up over a high knee rather than the skirt lifting as a rigid cone.
    for (let k = 0; k < B; k++) tOut[k] = Math.min(this.capOut, this.low ? Math.max(tOut[k], _far[k] * SHARE) : tOut[k]);
    const raw = _raw; raw.set(tOut);
    if (room) {
      // a hem keeps its length: what a stride pulls out in front and behind, it takes in at the sides, as far as the legs leave
      // room (pushed out only, the skirt stood round her like a cone). ?oldhem
      let out = 0, free = 0; for (let k = 0; k < B; k++) { out += raw[k]; if (raw[k] <= 0) free += room[k]; }
      const f = free > 0 ? Math.min(1, out / free) : 0; for (let k = 0; k < B; k++) if (raw[k] <= 0) raw[k] = -room[k] * f;
      for (let k = 0; k < B; k++) tOut[k] = raw[k];
    }
    if (!this.low) for (let k = 0; k < B; k++) tOut[k] = Math.max(raw[k], raw[(k + 1) % B] - this.maxStep, raw[(k + B - 1) % B] - this.maxStep);
    // what clears the legs, before the hips' sway is taken off: the floor below (the sway took it off the floor too, and the
    // cloth sank into the leg by up to capSwing). ?oldskirt
    const floor = OLD_SKIRT ? tOut : _floor; if (floor !== tOut) floor.set(tOut);
    for (let k = 0; k < B; k++) {
      const th = this.skin.dirs[k], ux = Math.sin(th), uz = Math.cos(th), tx = Math.cos(th), tz = -Math.sin(th);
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
      const th = this.skin.dirs[k], ux = Math.sin(th), uz = Math.cos(th), tx = Math.cos(th), tz = -Math.sin(th);
      // a leg pushes a broad patch of cloth, not one bone: smooth the targets round the hem (less hoop stretch);
      // the collision target itself is a floor (never smoothed below what clears the body)
      const kp = (k + 1) % B, km = (k + B - 1) % B;
      const targetOut = this.low ? tOut[k] : Math.max(tOut[k], 0.25 * tOut[km] + 0.5 * tOut[k] + 0.25 * tOut[kp]), targetSide = 0.25 * tSide[km] + 0.5 * tSide[k] + 0.25 * tSide[kp];
      const w = this.stiff, h = Math.min(dt, 1 / 30);
      for (let c = 0; c < 2; c++) {
        const i = k * 2 + c, tgt = c ? targetSide : targetOut;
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
    if (this.low) this.lowUpdate(piv, finv, acc, dt);
    for (const b of this.bones) b.updateMatrixWorld(true);
    if (this.lap) this.lapPose(body, this.lap);
  }
  /** how far the posture is from standing (lapWeight), as of the last update */
  lapNow = 0;
  /** seated or lying: the cloth goes with the thighs (skirtRig.lapWeight) */
  private lapPose(body: THREE.Bone[], L: NonNullable<SkirtBones['lap']>) {
    const pe = body[JI.pelvis].matrixWorld.elements, up = _m1.fromArray(pe).multiply(this.skeleton.boneInverses[JI.pelvis]).elements[5], s = lapWeight(downness(body[JI.thigh_l], body[JI.calf_l]), downness(body[JI.thigh_r], body[JI.calf_r]), up);
    this.lapNow = s;
    if (s <= 0) { for (const b of this.bones) if (!b.position.equals(this.home)) { b.position.copy(this.home); b.updateMatrixWorld(true); } return; }
    _ml.multiplyMatrices(body[JI.thigh_l].matrixWorld, L.l).multiply(L.rest); _mr.multiplyMatrices(body[JI.thigh_r].matrixWorld, L.r).multiply(L.rest); _pi.copy(body[JI.pelvis].matrixWorld).invert();
    for (let k = 0; k < this.bones.length; k++) {
      const b = this.bones[k], sh = thighShare(Math.sin(this.skin.dirs[k]), L.sideL); if (this.low) this.low.bones[k].quaternion.slerp(_q.identity(), s);
      b.position.copy(this.home); b.updateMatrixWorld(true);
      for (let i = 0; i < 16; i++) _m1.elements[i] = b.matrixWorld.elements[i] * (1 - s) + s * (_ml.elements[i] * sh + _mr.elements[i] * (1 - sh));
      _m1.premultiply(_pi).decompose(b.position, b.quaternion, _w); b.updateMatrixWorld(true);
    }
  }
}
