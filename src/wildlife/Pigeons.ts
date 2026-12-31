/**
 * Draws the sim's pigeons (vegetation stream, 2026-12-24). The sim (src/sim/wildlife.ts) decides where each bird is and whether it
 * pecks, walks, flies or perches; this gives it a body: head held still and thrust forward at every step, pecks in short bursts,
 * looks round between them, wings that clap up hard at take-off, then row and glide, brake with the body upright to land.
 *
 *   const pigeons = new Pigeons(quality); scene.add(pigeons.root);   each frame: pigeons.sync(sim.wildlife, dt, camera);
 *
 * One material and one instanced draw per distance: up to 9 m, 32 m, 130 m (Low 5 / 18 / 70). Nothing is drawn, and nothing costs,
 * while no bird is near. References: docs/refs/wildlife.md. ?nopigeons turns it off.
 */
import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cos, dot, float, max, mix, mx_noise_float, normalLocal, normalView, normalize, positionView, sin, smoothstep, step, varyingProperty, vec3, vec4 } from 'three/tsl';
import { applyLampLight } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';
import { pigeonGeometry } from './pigeonMesh';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface AnimalView { id: number; species: string; x: number; y: number; z: number; yaw: number; speed: number; state: string; variant: number; banded?: boolean }
const REACH: Record<QualityName, [number, number, number]> = { ultra: [12, 40, 160], high: [9, 32, 130], medium: [7, 25, 100], low: [5, 18, 70] };
/** a house sparrow, 15.5 cm, is drawn as a stouter pigeon at this size, with its own colors, hop and beat (morphs 5 cock, 6 hen) */
const SPARROW = 0.47;
const CAP = 160, STEP_M = 0.095; // birds per distance; ground covered per step (one head bob each)

/** what we remember of a bird between frames */
interface Bird { seen: number; fly: number; peck: number; walk: number; flap: number; amp: number; pitch: number; bank: number; look: number; lookTo: number; timer: number; bout: number; yaw: number; y: number; air: number; seed: number;
  /** where it is drawn beside the sim's place (m), so no two stand in each other; how fast that moves; a quarrel: seconds left, + lunges, - gives way */ ox: number; oz: number; side: number; row: number; ax: number; az: number }
const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** the head keeps its place in the world while the body walks on under it, then darts ahead: offset in metres, -1..1 over a step */
export const bob = (phase: number) => { const f = phase - Math.floor(phase), H = 0.7; if (f < H) return 1 - (2 * f) / H; const t = (f - H) / (1 - H); return -1 + 2 * t * t * (3 - 2 * t); };

/** a bird's reach towards another, seen from above: an oval 32 cm long and 15 cm wide */
const reachOf = (yaw: number, dx: number, dz: number) => { const f = -Math.sin(yaw) * dx - Math.cos(yaw) * dz; return Math.sqrt(0.0256 * f * f + 0.0056 * (1 - f * f)); };

export class Pigeons {
  readonly root = new THREE.Group();
  private meshes: THREE.Mesh<THREE.InstancedBufferGeometry>[] = []; private bufs: THREE.InstancedInterleavedBuffer[] = [];
  private birds = new Map<number, Bird>(); private frame = 0; private reach: [number, number, number];
  private off = typeof location !== 'undefined' && location.search.includes('nopigeons');
  constructor(quality: QualityName) {
    this.root.name = 'wildlife:pigeons'; this.reach = REACH[quality]; if (this.off) return;
    const mat = material();
    for (const lv of [0, 1, 2] as const) {
      // one interleaved buffer for everything a bird has: 6 per-vertex buffers and this one (WebGPU promises 8)
      const g = new THREE.InstancedBufferGeometry().copy(pigeonGeometry(quality === 'low' && lv === 0 ? 1 : lv) as never) as THREE.InstancedBufferGeometry, ib = new THREE.InstancedInterleavedBuffer(new Float32Array(CAP * 20), 20);
      for (let k = 0; k < 5; k++) g.setAttribute(`iBird${k}`, new THREE.InterleavedBufferAttribute(ib, 4, k * 4)); g.instanceCount = 0;
      const im = new THREE.Mesh(g, mat); im.visible = false; im.frustumCulled = false; im.castShadow = lv < 2 && quality !== 'low'; im.receiveShadow = true; im.name = `wildlife:pigeons:${lv}`;
      this.meshes.push(im); this.bufs.push(ib); this.root.add(im);
    }
  }
  get count() { return this.meshes.reduce((n, m) => n + m.geometry.instanceCount, 0); }

  sync(views: readonly AnimalView[], dt: number, cam: THREE.Vector3) {
    if (this.off) return; const n = [0, 0, 0]; this.frame++; this.spread(views, dt, cam);
    for (const v of views) {
      const small = v.species === 'sparrow'; if (v.species !== 'pigeon' && !small) continue;
      const d = Math.hypot(v.x - cam.x, v.y - cam.y, v.z - cam.z) * (small ? 2 : 1), lv = d < this.reach[0] ? 0 : d < this.reach[1] ? 1 : 2; if (d > this.reach[2] || n[lv] >= CAP) continue;
      const b = this.step(v, dt), o = n[lv]++ * 20, a = this.bufs[lv].array as Float32Array, go = Math.max(v.speed, b.side), walking = Math.min(1, go / 0.2) * (1 - b.fly);
      // flight 0..1, wing stroke (rad), its phase, head bob (m) · peck 0..1, step phase, head turn, walking 0..1 · morph, seed, band, tail spread · place, yaw · pitch, bank
      a.set([b.fly, b.amp, b.flap % (Math.PI * 2), (small ? 0 : bob(b.walk)) * 0.021 * Math.min(1, go / 0.25) * (1 - b.fly), b.peck, b.walk % 2, b.look, walking, small ? 5 + (v.variant & 1) : morph(v.variant, b.seed), b.seed, v.banded ? 1 : 0, b.fly * Math.min(1, Math.max(0.25, b.pitch * 1.6)), v.x + b.ox, v.y, v.z + b.oz, b.yaw, b.pitch, b.bank, small ? SPARROW : 1, 0], o);
    }
    this.meshes.forEach((im, lv) => { im.geometry.instanceCount = n[lv]; im.visible = n[lv] > 0; if (n[lv]) { const ib = this.bufs[lv]; ib.clearUpdateRanges(); ib.addUpdateRange(0, n[lv] * 20); ib.needsUpdate = true; } });
    if (this.frame % 240 === 0) for (const [id, b] of this.birds) if (this.frame - b.seen > 240) this.birds.delete(id);
  }

  /** where a bird is drawn (tests) */
  placeOf(v: AnimalView) { const b = this.birds.get(v.id); return { x: v.x + (b?.ox ?? 0), z: v.z + (b?.oz ?? 0), yaw: b?.yaw ?? v.yaw }; }

  private near: AnimalView[] = [];
  /** The sim lets birds of a flock cross; here they give each other room. Two that meet slide apart, and now and then one lunges and the other hops off. */
  private spread(views: readonly AnimalView[], dt: number, cam: THREE.Vector3) {
    const h = Math.min(dt, 0.1), L = this.near; L.length = 0; if (h <= 0) return;
    for (const v of views) {
      if (v.species !== 'pigeon' || Math.hypot(v.x - cam.x, v.y - cam.y, v.z - cam.z) > this.reach[1]) continue;
      const b = this.birds.get(v.id); if (!b) continue; b.ax = b.ox; b.az = b.oz;
      if (v.state === 'peck' || v.state === 'walk') L.push(v); else { b.ox = ease(b.ox, 0, 2, h); b.oz = ease(b.oz, 0, 2, h); b.row = 0; }
    }
    for (const v of L) { const b = this.birds.get(v.id)!; b.ox = ease(b.ox, 0, 0.25, h); b.oz = ease(b.oz, 0, 0.25, h); b.row = b.row > 0 ? Math.max(0, b.row - h) : Math.min(0, b.row + h); }
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const v = L[i], q = L[j], a = this.birds.get(v.id)!, b = this.birds.get(q.id)!; let dx = q.x + b.ox - v.x - a.ox, dz = q.z + b.oz - v.z - a.oz, d = Math.hypot(dx, dz); if (d > 0.5) continue;
      if (d < 1e-3) { dx = Math.cos(a.seed * 6.28); dz = Math.sin(a.seed * 6.28); d = 1; dx *= 1e-3; dz *= 1e-3; d = 1e-3; }
      const ux = dx / d, uz = dz / d, room = reachOf(a.yaw, ux, uz) + reachOf(b.yaw, ux, uz) + (a.row && b.row ? 0.12 : 0.02), gap = room - d; if (gap <= 0) continue;
      if (!pass && !a.row && !b.row && gap > 0.02 && hash(v.id * 7.1 + q.id * 3.3 + this.frame) < h * 0.5) { a.row = 0.55; b.row = -0.55; }
      // slide past on the same side, as people do, a little faster than they walk
      const m = Math.min(gap, 0.6 * h) / 3, c = 0.82, s = 0.57, px = (ux * c - uz * s) * m, pz = (ux * s + uz * c) * m, wa = b.row < 0 ? 0.1 : a.row < 0 ? 0.9 : 0.5;
      a.ox -= px * wa * 2; a.oz -= pz * wa * 2; b.ox += px * (1 - wa) * 2; b.oz += pz * (1 - wa) * 2;
    }
    for (const v of L) { const b = this.birds.get(v.id)!, r = Math.hypot(b.ox, b.oz); if (r > 0.6) { b.ox *= 0.6 / r; b.oz *= 0.6 / r; } b.side = ease(b.side, Math.hypot(b.ox - b.ax, b.oz - b.az) / h, 10, h); }
  }

  private step(v: AnimalView, dt: number): Bird {
    let b = this.birds.get(v.id);
    if (!b) { const seed = hash(v.id + 0.37); b = { seen: 0, fly: v.state === 'fly' ? 1 : 0, peck: 0, walk: seed * 9, flap: seed * 6, amp: 0, pitch: 0, bank: 0, look: 0, lookTo: 0, timer: seed, bout: 0, yaw: v.yaw, y: v.y, air: 0, seed, ox: 0, oz: 0, side: 0, row: 0, ax: 0, az: 0 }; this.birds.set(v.id, b); }
    b.seen = this.frame; const h = Math.min(dt, 0.1); if (h <= 0) return b;
    const flying = v.state === 'fly' && v.speed > 0.05, climb = (v.y - b.y) / h; b.y = v.y;
    const turn = wrap(v.yaw - b.yaw); b.yaw += turn * (1 - Math.exp(-(flying ? 9 : 12) * h));
    if (flying) {
      b.air += h; b.fly = ease(b.fly, 1, 14, h); b.peck = ease(b.peck, 0, 20, h); b.look = ease(b.look, 0, 8, h);
      // clapping, near-vertical strokes for the first second and a half and to brake; rowing in level flight, with short glides
      const work = Math.min(1, Math.max(0, 1.3 - b.air * 0.7, climb * 0.35)), brake = climb < -0.8 && v.speed < 7 ? 1 : 0;
      const glide = !work && !brake && Math.sin(b.air * 1.9 + b.seed * 40) > 0.45, hz = v.species === 'sparrow' ? 14 : work > 0.3 ? 9 : brake ? 8 : 6;
      b.flap += h * hz * Math.PI * 2; b.amp = ease(b.amp, glide ? 0.06 : work > 0.3 ? 1.15 : brake ? 0.95 : 0.7, 7, h);
      b.pitch = ease(b.pitch, work * 0.6 + brake * 0.75, 6, h); b.bank = ease(b.bank, Math.max(-0.75, Math.min(0.75, turn * 1.6)), 5, h);
      return b;
    }
    b.air = 0; b.fly = ease(b.fly, 0, 7, h); b.amp = ease(b.amp, 0, 9, h); b.flap += h * 8 * Math.PI * 2 * b.fly; b.pitch = ease(b.pitch, 0, 7, h); b.bank = ease(b.bank, 0, 7, h);
    if (b.row > 0) { b.peck = 0.75 * Math.sin(Math.min(1, (0.55 - b.row) / 0.5) * Math.PI); b.amp = 0.5; b.fly = Math.max(b.fly, 0.16); return b; } // a lunge: neck out, wings half up
    const go = Math.max(v.speed, b.side); if (go > 0.06) { b.walk += (go * h) / STEP_M; b.peck = ease(b.peck, 0, 16, h); b.look = ease(b.look, 0, 10, h); b.timer = 0.1; return b; }
    // on the spot: bursts of two to five pecks, and quick looks round in between (perched birds only look)
    b.timer -= h;
    if (b.bout > 0) { // one peck: down in 0.09 s, up in 0.16 s
      const T = 0.34, t = T - b.timer; b.peck = t < 0.09 ? t / 0.09 : Math.max(0, 1 - (t - 0.12) / 0.16); if (b.timer <= 0) { b.bout--; b.timer = b.bout ? T : 0.3 + hash(b.walk + this.frame) * 1.1; }
    } else { b.peck = ease(b.peck, 0, 14, h); if (b.timer <= 0) { const r = hash(v.id * 3.1 + this.frame); if (v.state === 'peck' && r < 0.62) { b.bout = 2 + Math.floor(r * 6); b.timer = 0.34; b.lookTo = 0; } else { b.lookTo = (hash(r * 91) - 0.5) * 2.2; b.timer = 0.4 + r * 1.3; } } }
    b.look = ease(b.look, b.bout ? 0 : b.lookTo, 18, h); return b;
  }
}

/** street flocks: mostly blue-gray with two wing bars, many checkered, some near black, a few rust or pied (observed mix, not counted) */
const morph = (variant: number, seed: number) => { const r = hash(variant * 7.7 + seed * 13); return r < 0.44 ? 0 : r < 0.74 ? 1 : r < 0.86 ? 2 : r < 0.93 ? 3 : 4; };

function material() {
  const near1 = (v: any) => step(abs(v.sub(1)), 0.5);
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, metalness: 0 });
  const vP = varyingProperty('vec3', 'vBirdP') as any, vS = varyingProperty('vec3', 'vBirdS') as any, vQ = varyingProperty('vec4', 'vBirdQ') as any, vI = varyingProperty('vec4', 'vBirdI') as any;
  const rx = (p: any, o: any, a: any) => { const y = p.y.sub(o.y), z = p.z.sub(o.z), c = cos(a), s = sin(a); return vec3(p.x, o.y.add(y.mul(c).sub(z.mul(s))), o.z.add(y.mul(s).add(z.mul(c)))); };
  const ry = (p: any, oz: number, a: any) => { const z = p.z.sub(oz), c = cos(a), s = sin(a); return vec3(p.x.mul(c).add(z.mul(s)), p.y, float(oz).add(z.mul(c).sub(p.x.mul(s)))); };
  const rz = (p: any, a: any) => { const c = cos(a), q = sin(a); return vec3(p.x.mul(c).sub(p.y.mul(q)), p.x.mul(q).add(p.y.mul(c)), p.z); };
  m.positionNode = Fn(() => {
    const A = attribute('iBird0', 'vec4') as any, Bv = attribute('iBird1', 'vec4') as any, C = attribute('iBird2', 'vec4') as any, part = attribute('aPart', 'vec4') as any, skin = attribute('aSkin', 'vec3') as any;
    const p0 = attribute('position', 'vec3') as any, p1 = attribute('pos2', 'vec3') as any, n0 = attribute('normal', 'vec3') as any, n1 = attribute('nrm2', 'vec3') as any;
    const small = step(4.5, C.x), fly = A.x, neck = part.x, u = abs(part.y), side = part.y.sign(), isWing = step(0.0005, u), leg = part.z, isLeg = abs(leg), tail = part.w;
    const open = max(isWing.mul(fly), tail.greaterThan(0.005).select(C.w, float(0)));
    const p = mix(p0, p1, open).toVar() as any; // a sparrow is stouter, short in the neck and big in the head, its bill a cone
    p.assign(mix(p, vec3(p.x.mul(isWing.mul(fly).oneMinus().mul(0.2).add(1)), p.y.sub(neck.mul(0.036)), p.z.add(neck.mul(0.004))), small)); const crown = smoothstep(0.6, 0.95, neck).mul(small), hd = vec3(0, 0.2, -0.084); p.assign(hd.add(p.sub(hd).mul(crown.mul(0.42).add(1)))); const bill = near1(skin.x).mul(small), bb = vec3(0, 0.215, -0.115); p.assign(bb.add(p.sub(bb).mul(vec3(bill.mul(0.6).add(1), bill.mul(0.6).add(1), bill.mul(-0.25).add(1)))));
    const n = mix(n0, n1, open).toVar() as any;
    // wings: the stroke swings from the shoulder, the hand trailing the arm by a quarter beat and bending on the way up
    const a = sin(A.z.sub(u.mul(1.1))).mul(A.y).mul(u.mul(0.45).add(0.7)).add(0.16).mul(isWing).mul(fly).mul(side), ox = side.mul(0.03), oy = 0.153;
    const wx = p.x.sub(ox) as any, wy = p.y.sub(oy) as any, ca = cos(a) as any, sa = sin(a) as any, w = vec3(ox.add(wx.mul(ca).sub(wy.mul(sa))), wx.mul(sa).add(wy.mul(ca)).add(oy) as any, p.z);
    p.assign(mix(p, w, isWing)); n.assign(mix(n, vec3(n.x.mul(ca).sub(n.y.mul(sa)), n.x.mul(sa).add(n.y.mul(ca)) as any, n.z), isWing));
    // legs: swing about the hip, one half a cycle behind the other; the foot lifts on the way forward; tucked back in flight
    const ph = Bv.y.mul(Math.PI).add(leg.mul(Math.PI / 2)), sw = sin(ph).mul(0.62).mul(Bv.w).mul(small.oneMinus()).add(fly.mul(1.75)).mul(isLeg), hip = vec3(0, 0.078, 0.004);
    const lifted = rx(p, hip, sw.negate()).add(vec3(0, (cos(ph) as any).max(0).mul(0.013).mul(Bv.w).mul(smoothstep(0.075, 0.02, p.y)), 0)); p.assign(mix(p, lifted, isLeg));
    // peck: the body tips over the legs, the neck folds down to the ground
    const tip = Bv.x.mul(0.62).mul(float(1).sub(isLeg)), nk = neck.mul(Bv.x.mul(1.25).add(fly.mul(0.75)));
    p.assign(rx(p, vec3(0, 0.15, -0.058), nk.negate())); n.assign(rx(n, vec3(0, 0, 0), nk.negate()));
    p.assign(rx(p, vec3(0, 0.085, 0), tip.negate())); n.assign(rx(n, vec3(0, 0, 0), tip.negate()));
    // head: turns on the neck; held back or thrust forward with each step
    const tn = smoothstep(0.5, 1, neck).mul(Bv.z); p.assign(ry(p, -0.08, tn)); n.assign(ry(n, 0, tn)); p.addAssign(vec3(0, 0, A.w.mul(neck).negate()));
    vP.assign(p0); vS.assign(skin); vQ.assign(vec4(neck, u, tail, fly)); vI.assign(C);
    // level out for flight, then into the world: roll and pitch about the breast, yaw, place
    const T = attribute('iBird3', 'vec4') as any, R = attribute('iBird4', 'vec4') as any, o = vec3(0, 0.12, 0), lie = R.x.sub(fly.mul(0.28)), turn = (q: any) => ry(rx(rz(q, R.y), vec3(0, 0, 0), lie), 0, T.w);
    normalLocal.assign(normalize(turn(n)));
    return turn(p.sub(o)).add(o).mul(R.z).add(T.xyz);
  })();
  return finish(m, vP, vS, vQ, vI);
}

function finish(m: THREE.MeshStandardNodeMaterial, vP: any, vS: any, vQ: any, vI: any) {
  const morphN = vI.x, seed = vI.y, u = vS.y, v = vS.z, wing = step(0.0005, vQ.y), tail = step(0.005, vQ.z), neck = vQ.x, is = (k: number) => step(abs(morphN.sub(k)), 0.5), mt = (k: number) => step(abs(vS.x.sub(k)), 0.5);
  const fine = mx_noise_float(vP.mul(150).add(seed.mul(31))), blot = mx_noise_float(vP.mul(vec3(46, 46, 30)).add(seed.mul(57)));
  // blue-gray bird: slate body, paler shield, two black bars across the inner wing, pale rump, dark-ended tail, dark hands
  const slate = vec3(0.11, 0.122, 0.143), shield = vec3(0.225, 0.24, 0.262), dark = vec3(0.028, 0.028, 0.032);
  // spread, the bars run along the inner wing's hind edge; folded, the same feathers stack up and the bars cross the wing
  const across = vP.z.add(vP.y.sub(0.12).mul(0.55)).sub(0.012).div(0.11), place = mix(across, v.add(u.mul(0.12)), vQ.w), inner = mix(float(1), smoothstep(0.62, 0.5, u), vQ.w);
  const bar = (c: number, w: number) => smoothstep(w, w * 0.6, abs(place.sub(c).add(fine.mul(0.02)))).mul(inner).mul(mix(smoothstep(0.02, 0.2, v), float(1), vQ.w));
  const hand = mix(smoothstep(0.72, 0.86, u), smoothstep(0.55, 0.78, u).mul(smoothstep(0.05, 0.3, v)), vQ.w), check = smoothstep(0.02, 0.16, blot).mul(smoothstep(0.66, 0.5, u));
  const wingCol = mix(mix(shield, dark, max(bar(0.27, 0.1), bar(0.68, 0.1)).add(is(1).mul(check).mul(0.85)).min(1)), dark, hand.mul(0.9));
  const back = smoothstep(0.03, 0.06, vP.z).mul(smoothstep(0.1, 0.115, vP.y)).mul(float(1).sub(tail)), tailCol = mix(slate.mul(1.15), dark, smoothstep(0.62, 0.8, vQ.z));
  const plumage = mix(mix(mix(slate, vec3(0.42, 0.43, 0.44), back.mul(0.75)), wingCol, wing), tailCol, tail);
  const spread = mix(vec3(0.03, 0.031, 0.036), vec3(0.05, 0.052, 0.058), wing), rust = mix(vec3(0.12, 0.066, 0.05), vec3(0.24, 0.175, 0.14), wing.mul(float(1).sub(max(bar(0.27, 0.1), bar(0.68, 0.1))))), pied = smoothstep(-0.02, 0.05, mx_noise_float(vP.mul(17).add(seed.mul(77))));
  let col: any = mix(plumage, spread, is(2)); col = mix(col, rust, is(3)); col = mix(col, vec3(0.6, 0.59, 0.56), is(4).mul(pied));
  // house sparrows: streaked brown back and wings over gray-buff; the cock has a gray crown, chestnut nape, pale cheek, black bib and one white bar
  const sp = step(4.5, morphN), cock = is(5), streak = smoothstep(-0.05, 0.22, mx_noise_float(vP.mul(vec3(260, 260, 32)).add(seed.mul(9)))), upper = max(wing, max(tail, smoothstep(0.125, 0.15, vP.y).mul(neck.oneMinus()))), brown = mix(mix(vec3(0.135, 0.095, 0.062), vec3(0.15, 0.078, 0.042), cock.mul(0.6)), vec3(0.035, 0.025, 0.018), streak.mul(0.75));
  let sw: any = mix(vec3(0.33, 0.29, 0.235), brown, upper); sw = mix(sw, vec3(0.6, 0.57, 0.5), wing.mul(smoothstep(0.05, 0.03, abs(place.sub(0.3)))).mul(mix(float(0.35), float(0.9), cock)));
  // rows of feathers with pale edges on the wing, darker quills; streaks run with the body
  const row = sin(place.mul(34).add(u.mul(9)).add(fine.mul(2))); sw = mix(sw, sw.mul(1.7).add(0.03), wing.mul(smoothstep(0.72, 0.97, row)).mul(0.75)); sw = mix(sw, vec3(0.03, 0.023, 0.018), wing.mul(smoothstep(0.55, 0.85, u)).mul(0.6)); sw = sw.mul(mx_noise_float(vP.mul(vec3(420, 420, 60))).mul(0.3).add(1));
  const head = smoothstep(0.35, 0.6, neck).mul(wing.oneMinus()), hi = vP.y, front = smoothstep(-0.085, -0.1, vP.z); let hc: any = mix(vec3(0.36, 0.33, 0.28), vec3(0.17, 0.115, 0.07), smoothstep(0.236, 0.243, hi)); const male = mix(mix(vec3(0.42, 0.4, 0.37), vec3(0.12, 0.055, 0.03), smoothstep(-0.088, -0.078, vP.z).max(smoothstep(0.236, 0.242, hi))), vec3(0.17, 0.17, 0.17), smoothstep(0.243, 0.249, hi));
  hc = mix(hc, male, cock); sw = mix(sw, hc, head); sw = mix(sw, vec3(0.018, 0.016, 0.015), cock.mul(front.max(smoothstep(-0.075, -0.09, vP.z))).mul(smoothstep(0.232, 0.224, hi)).mul(smoothstep(0.17, 0.185, hi)).mul(wing.oneMinus()).mul(smoothstep(0.024, 0.016, abs(vP.x)))); col = mix(col, sw, sp);
  // the neck's sheen: green turning to purple with the angle it is seen at
  const nv = abs(dot(normalize(normalView as any), normalize(positionView))), sheen = mix(vec3(0.115, 0.045, 0.1), vec3(0.035, 0.088, 0.058), smoothstep(0.3, 0.8, nv.add(fine.mul(0.2)).add(smoothstep(0.16, 0.21, vP.y).mul(0.3)).sub(0.12))), collar = sp.oneMinus().mul(smoothstep(0.12, 0.35, neck)).mul(smoothstep(0.98, 0.8, neck)).mul(float(1).sub(wing));
  col = mix(col, sheen, collar.mul(0.72).mul(float(1).sub(is(4).mul(pied).mul(0.8)))); col = mix(col, col.mul(0.72), smoothstep(0.9, 1, neck).mul(sp.oneMinus()));
  col = col.mul(fine.mul(0.16).add(1)).mul(smoothstep(0.02, 0.12, vP.y).mul(0.3).add(0.75)); // barbs; the belly in its own shade
  col = mix(col, vec3(0.05, 0.045, 0.045), mt(1)); col = mix(col, mix(vec3(0.6, 0.57, 0.53), vec3(0.05, 0.045, 0.045), sp), mt(2)); col = mix(col, mix(vec3(0.006), vec3(0.55, 0.16, 0.03), smoothstep(0.42, 0.55, vS.y)), mt(3));
  const band = vI.z.mul(smoothstep(0.004, 0.002, abs(vP.y.sub(0.024)))).mul(step(vP.x, 0)); col = mix(col, mix(mix(vec3(0.33, 0.085, 0.07), vec3(0.17, 0.1, 0.075), sp), vec3(0.03, 0.2, 0.5), band), mt(4)); col = mix(col, mix(vec3(0.004), col, sp.oneMinus()), mt(3)); // a sparrow's legs are dull brown, its eye all dark
  m.colorNode = col; m.roughnessNode = mix(mix(float(0.78), float(0.42), collar), float(0.12), mt(3));
  applyLampLight(m as never); return m;
}
