/**
 * Draws squirrels, rats, cats and dogs (vegetation stream, 2026-12-30). Someone else moves them (sim.wildlife, or ParkLife.ts for the
 * squirrels); this gives them legs that trot or bound, a neck that looks and sniffs, a tail, and coats of their own.
 *
 *   const beasts = new Beasts(quality); scene.add(beasts.root);   each frame: beasts.sync([...sim.wildlife, ...park.views], dt, camera.position);
 *
 * Two materials (furred close up, plain beyond); one instanced draw for each species and distance that is in range (Ultra 10, 35, 110 m). Costs nothing with none about. ?nobeasts.
 */
import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cos, float, max, mix, mx_noise_float, normalLocal, normalize, sin, smoothstep, step, varyingProperty, vec3, vec4 } from 'three/tsl';
import { applyLampLight, lampUniforms } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';
import { beastGeometry, PLANS, type Species } from './beastMesh';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface BeastView { id: number; species: string; x: number; y: number; z: number; yaw: number; speed: number; state: string; variant: number; /** radians, nose up: on a trunk */ climb?: number; /** and turned about on it: pi, head down */ spin?: number; /** a dog's owner */ leashedTo?: number }
/** whoever may hold a leash */
export interface Holder { id: number; x: number; y?: number; z: number; yaw: number; alive?: boolean }
export const SPECIES: Species[] = ['squirrel', 'rat', 'cat', 'dog'];
const REACH: Record<QualityName, [number, number, number]> = { ultra: [10, 35, 110], high: [8, 28, 90], medium: [6, 20, 65], low: [4, 14, 45] }, CAP = 48, TIES = 16;
/** small ones vanish sooner */
const SIZE: Record<Species, number> = { squirrel: 0.6, rat: 0.45, cat: 0.8, dog: 1.2 };
/** ground covered in one round of all four legs (m), at this speed (m/s) */
const stride = (s: Species, v: number) => ({ squirrel: 0.34 + v * 0.1, rat: 0.11 + v * 0.055, cat: 0.42 + v * 0.13, dog: 0.62 + v * 0.2 })[s];
type C3 = [number, number, number];
/** coats: back, underside, pattern (0 plain, 1 tabby stripes, 2 patches, 3 dark saddle) */
const COATS: Record<Species, [C3, C3, number][]> = {
  squirrel: [[[0.13, 0.115, 0.095], [0.46, 0.44, 0.4], 0], [[0.15, 0.13, 0.1], [0.5, 0.47, 0.42], 0], [[0.022, 0.02, 0.019], [0.03, 0.026, 0.023], 0]],
  rat: [[[0.075, 0.057, 0.042], [0.2, 0.175, 0.145], 0], [[0.055, 0.045, 0.036], [0.15, 0.13, 0.11], 0]],
  cat: [[[0.15, 0.125, 0.095], [0.3, 0.26, 0.21], 1], [[0.018, 0.017, 0.017], [0.022, 0.02, 0.02], 0], [[0.32, 0.15, 0.06], [0.5, 0.38, 0.26], 1], [[0.5, 0.48, 0.44], [0.56, 0.54, 0.5], 2], [[0.12, 0.12, 0.125], [0.2, 0.2, 0.2], 1]],
  dog: [[[0.25, 0.145, 0.07], [0.4, 0.29, 0.18], 3], [[0.026, 0.023, 0.021], [0.24, 0.13, 0.06], 0], [[0.46, 0.42, 0.35], [0.54, 0.5, 0.44], 2], [[0.16, 0.085, 0.045], [0.26, 0.17, 0.1], 0], [[0.33, 0.25, 0.16], [0.45, 0.37, 0.27], 0]],
};
interface Mind { seen: number; phase: number; amp: number; gait: number; head: number; look: number; lookTo: number; timer: number; sit: number; yaw: number; climb: number; tail: number; drop: number; t: number; seed: number }
const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt)), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** dogs come in sizes: 0.62 (a terrier) to 1.12 (a shepherd) */
export const sizeOf = (s: string, variant: number) => (s === 'dog' ? 0.62 + 0.5 * hash(variant * 3.7 + 1) : s === 'cat' ? 0.92 + 0.16 * hash(variant + 2) : 0.9 + 0.2 * hash(variant + 3));

export class Beasts {
  readonly root = new THREE.Group(); private bufs: THREE.InstancedInterleavedBuffer[] = []; private meshes: THREE.Mesh<THREE.InstancedBufferGeometry>[] = []; private minds = new Map<string, Mind>(); private frame = 0;
  private off = typeof location !== 'undefined' && (location.search.includes('nobeasts') || location.search.includes('vegnew=0'));
  constructor(private quality: QualityName) {
    this.root.name = 'wildlife:beasts'; if (this.off) return; const furred = quality === 'ultra' || quality === 'high', plain = material(false), hairy = furred ? material(true) : plain;
    for (const s of SPECIES) for (const lv of [0, 1, 2] as const) {
      const g = new THREE.InstancedBufferGeometry().copy(beastGeometry(s, quality === 'low' && lv === 0 ? 1 : lv, lv ? 0 : { ultra: 12, high: 8, medium: 0, low: 0 }[quality]) as never) as THREE.InstancedBufferGeometry, ib = new THREE.InstancedInterleavedBuffer(new Float32Array(CAP * 28), 28);
      const hip = PLANS[s].back.pts[0], neck = PLANS[s].body.find((r) => r[4] > 0) ?? PLANS[s].body[0]; // what the shader turns about, the same for the whole species
      const n = g.attributes.position.count, pivot = new Float32Array(n * 4); for (let k = 0; k < n; k++) pivot.set([hip[0], hip[1], neck[0], neck[1]], k * 4); g.setAttribute('aPivot', new THREE.BufferAttribute(pivot, 4));
      for (let k = 0; k < 7; k++) g.setAttribute(`iBeast${k}`, new THREE.InterleavedBufferAttribute(ib, 4, k * 4)); g.instanceCount = 0;
      const m = new THREE.Mesh(g, lv ? plain : hairy); m.visible = false; m.frustumCulled = false; m.castShadow = lv < 2 && quality !== 'low'; m.receiveShadow = true; m.name = `wildlife:${s}:${lv}`; this.meshes.push(m); this.bufs.push(ib); this.root.add(m);
    }
    this.makeLeash();
  }
  private leash: THREE.Mesh<THREE.InstancedBufferGeometry> | null = null; private tie: THREE.InstancedInterleavedBuffer | null = null;
  /** leather straps, one draw: a thin three-sided cord hung between two points, slack when the dog is near */
  private makeLeash() {
    const g = new THREE.InstancedBufferGeometry(), at: number[] = [], ix: number[] = [], N = 14; for (let i = 0; i <= N; i++) for (let k = 0; k < 3; k++) at.push(i / N, k * 2.0944, 0); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = i * 3 + ((k + 1) % 3); ix.push(a, b, a + 3, b, b + 3, a + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix); this.tie = new THREE.InstancedInterleavedBuffer(new Float32Array(TIES * 8), 8); g.setAttribute('iTie0', new THREE.InterleavedBufferAttribute(this.tie, 4, 0)); g.setAttribute('iTie1', new THREE.InterleavedBufferAttribute(this.tie, 4, 4)); g.instanceCount = 0;
    const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.6, side: THREE.DoubleSide });
    m.positionNode = Fn(() => {
      const p = attribute('position', 'vec3') as any, A = (attribute('iTie0', 'vec4') as any).xyz, B = (attribute('iTie1', 'vec4') as any).xyz, d = B.sub(A), L = d.length(), slack = max(float(1.55).sub(L), 0.03), t = p.x, sag = slack.mul(1.5).min(A.y.sub(B.y).mul(0.5).add(0.32)).max(0.02), c = A.add(d.mul(t)).sub((vec3 as any)(0, sag.mul(t.mul(t.oneMinus())).mul(4), 0));
      const side: any = normalize((vec3 as any)(d.z, 0.001, d.x.negate())); normalLocal.assign(normalize(side.mul(cos(p.y)).add(vec3(0, 1, 0).mul(sin(p.y))))); return c.add(side.mul(cos(p.y)).add(vec3(0, 1, 0).mul(sin(p.y))).mul(0.0085));
    })();
    m.colorNode = vec3(0.045, 0.026, 0.016); applyLampLight(m as never); const mesh = new THREE.Mesh(g, m); mesh.name = 'wildlife:leash'; mesh.frustumCulled = false; mesh.visible = false; mesh.castShadow = this.quality !== 'low'; this.leash = mesh; this.root.add(mesh);
  }
  get count() { return this.meshes.reduce((n, m) => n + m.geometry.instanceCount, 0); }
  /** people: to find who holds a dog's leash. A dog on nobody's leash is not drawn (oversight, 2026-12-30) */
  sync(views: readonly BeastView[], dt: number, cam: THREE.Vector3, people: readonly Holder[] = []) {
    if (this.off) return; let ties = 0; const n = new Array(this.meshes.length).fill(0), R = REACH[this.quality]; this.frame++;
    for (const v of views) {
      const s = SPECIES.indexOf(v.species as Species); if (s < 0) continue; const sp = SPECIES[s], d = Math.hypot(v.x - cam.x, v.y - cam.y, v.z - cam.z) / SIZE[sp], lv = d < R[0] ? 0 : d < R[1] ? 1 : d < R[2] ? 2 : 3, k = s * 3 + lv; if (lv === 3 || n[k] >= CAP) continue;
      const who = sp === 'dog' ? people.find((p) => p.id === v.leashedTo && p.alive !== false) : undefined; if (sp === 'dog' && !who) continue;
      const m = this.think(v, sp, dt), [coat, under, pattern] = COATS[sp][(v.variant >>> 0) % COATS[sp].length], z = sizeOf(v.species, v.variant);
      (this.bufs[k].array as Float32Array).set([v.x, v.y, v.z, m.yaw, m.phase % 1, m.amp, m.gait, m.head, m.look, m.tail, m.sit, m.climb, ...coat, pattern, ...under, m.seed, z, m.t % 1000, m.drop, SPECIES.indexOf(sp), v.spin ?? 0, who ? 1 : 0, 0, 0], n[k]++ * 28);
      if (who && lv < 2 && ties < TIES) { // from the owner's right hand to the ring under the dog's neck
        const c = Math.cos(who.yaw), h = Math.sin(who.yaw), a = Math.sin(m.yaw), b = Math.cos(m.yaw), ny = 0.475 - 0.2 * Math.min(1, m.head), nz = 0.33 + 0.08 * Math.min(1, m.head);
        (this.tie!.array as Float32Array).set([who.x + c * 0.27 - h * 0.12, (who.y ?? v.y) + 0.86, who.z - h * 0.27 - c * 0.12, 0, v.x - a * nz * z, v.y + ny * z, v.z - b * nz * z, 0], ties++ * 8);
      }
    }
    if (this.leash) { this.leash.geometry.instanceCount = ties; this.leash.visible = ties > 0; if (ties) this.tie!.needsUpdate = true; }
    this.meshes.forEach((m, k) => { m.geometry.instanceCount = n[k]; m.visible = n[k] > 0; if (n[k]) { const ib = this.bufs[k]; ib.clearUpdateRanges(); ib.addUpdateRange(0, n[k] * 28); ib.needsUpdate = true; } });
    if (this.frame % 240 === 0) for (const [id, m] of this.minds) if (this.frame - m.seen > 240) this.minds.delete(id);
  }
  private think(v: BeastView, sp: Species, dt: number): Mind {
    const key = `${sp}${v.id}`; let m = this.minds.get(key); if (!m) { const seed = hash(v.id + 0.61); m = { seen: 0, phase: seed, amp: 0, gait: 0, head: 0, look: 0, lookTo: 0, timer: seed, sit: 0, yaw: v.yaw, climb: v.climb ?? 0, tail: 0, drop: 0, t: seed * 50, seed }; this.minds.set(key, m); }
    m.seen = this.frame; const h = Math.min(dt, 0.1); if (h <= 0) return m; m.t += h; m.yaw += wrap(v.yaw - m.yaw) * (1 - Math.exp(-10 * h)); m.climb = ease(m.climb, v.climb ?? 0, 9, h);
    const z = sizeOf(v.species, v.variant), go = v.speed > 0.05; if (go) m.phase += (v.speed * h) / (stride(sp, v.speed / z) * z);
    m.amp = ease(m.amp, go ? Math.min(1, 0.35 + v.speed / ({ squirrel: 2, rat: 1.2, cat: 2.4, dog: 3 })[sp]) : 0, go ? 12 : 9, h);
    const bound = sp === 'squirrel' ? 1 : v.speed > ({ rat: 1.6, cat: 2.6, dog: 3.6 })[sp] ? 1 : 0; m.gait = ease(m.gait, bound, 6, h);
    m.timer -= h; if (m.timer <= 0) { m.lookTo = go ? (hash(m.t) - 0.5) * 0.4 : (hash(m.t) - 0.5) * 1.7; m.timer = 0.4 + hash(m.t + 3) * 1.8; }
    const sniff = v.state === 'sniff' || v.state === 'forage' ? 1 : 0; m.head = ease(m.head, sniff * ({ squirrel: 0.85, rat: 0.12, cat: 0.95, dog: 1.4 })[sp] * (1 + 0.1 * Math.sin(m.t * 9)), 7, h); m.look = ease(m.look, sniff ? m.lookTo * 0.4 : m.lookTo, 9, h);
    m.sit = ease(m.sit, v.state === 'sit' ? 1 : 0, 7, h); m.tail = ease(m.tail, sp === 'dog' && !go ? 1 : 0.35, 4, h);
    // a squirrel's tail lies over its back at rest and streams out behind on the run; a frightened dog's goes down
    m.drop = ease(m.drop, sp === 'squirrel' ? (go ? 1.05 : v.state === 'sit' ? -0.12 : 0.25) : v.state === 'flee' ? 0.6 : 0, 6, h);
    return m;
  }
}

function material(shells: boolean) {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.92, side: THREE.DoubleSide }), vP = varyingProperty('vec3', 'vBeastP') as any, vS = varyingProperty('vec4', 'vBeastS') as any, vC = varyingProperty('vec4', 'vBeastC') as any, vU = varyingProperty('vec4', 'vBeastU') as any, vF = varyingProperty('vec4', 'vBeastF') as any;
  /** turn about the side axis through (y, z) */
  const rx = (p: any, y: any, z: any, a: any) => { const c = cos(a), s = sin(a), Y = p.y.sub(y), Z = p.z.sub(z); return vec3(p.x, y.add(Y.mul(c).sub(Z.mul(s))), z.add(Y.mul(s).add(Z.mul(c)))); };
  const ry = (p: any, z: any, a: any) => { const c = cos(a), s = sin(a), Z = p.z.sub(z); return vec3(p.x.mul(c).add(Z.mul(s)), p.y, z.add(Z.mul(c).sub(p.x.mul(s)))); };
  m.positionNode = Fn(() => {
    const A = attribute('iBeast0', 'vec4') as any, G = attribute('iBeast1', 'vec4') as any, H = attribute('iBeast2', 'vec4') as any, C = attribute('iBeast3', 'vec4') as any, U = attribute('iBeast4', 'vec4') as any, E = attribute('iBeast5', 'vec4') as any, spin = (attribute('iBeast6', 'vec4') as any).x;
    const leg = attribute('aLeg', 'vec4') as any, part = attribute('aPart', 'vec4') as any, pv = attribute('aPivot', 'vec4') as any, p0 = attribute('position', 'vec3') as any, n0 = attribute('normal', 'vec3') as any, O = float(0), TAU = 6.2832;
    const fur = attribute('aFur', 'vec2') as any, comb = normalize(vec3(0, -0.45, 1)); // hair lies back and down, and lifts less toward its tip
    const p = p0.add(n0.mul(fur.x).mul(fur.y).mul(float(1).sub(fur.x.mul(0.35)))).add(comb.mul(fur.x.mul(fur.x)).mul(fur.y).mul(0.75)).toVar(), n = n0.toVar(), isLeg = step(0.00005, leg.x), hind = step(0, leg.z).mul(isLeg), down = leg.w, amp = G.y, bound = G.z;
    // legs: a trot sets diagonal pairs down together; in a bound the hind feet push off together, then the front ones land one after the other
    const place = mix(leg.x, hind.mul(0.5).add(step(0, p0.x).mul(0.07)), bound), ph = G.x.add(place).mul(TAU), sw = sin(ph).mul(amp).mul(mix(float(0.5), float(0.85), bound)).mul(isLeg).toVar(), fold = max(cos(ph), 0).mul(amp).mul(isLeg);
    const swung = rx(p, leg.y, leg.z, sw.negate()).toVar(); swung.y.addAssign(fold.mul(down.mul(down)).mul(leg.y).mul(0.24)); swung.z.addAssign(fold.mul(down).mul(float(1).sub(down)).mul(leg.y).mul(-0.3)); p.assign(mix(p, swung, isLeg)); n.assign(mix(n, rx(n, O, O, sw.negate()), isLeg));
    // the trunk rides: twice a round in a trot, once in a bound, when the back also arches and stretches
    const body = float(1).sub(down), beat = G.x.mul(TAU), along = p0.z.sub(pv.y).div(pv.x.mul(4)).add(0.5);
    p.y.addAssign(body.mul(amp).mul(pv.x).mul(mix(sin(beat.mul(2)).mul(0.025), sin(beat.add(0.9)).mul(0.3).add(0.22), bound))); p.y.addAssign(sin(along.clamp(0, 1).mul(3.1416)).mul(sin(beat.add(2.2))).mul(bound).mul(amp).mul(body).mul(pv.x).mul(0.16));
    p.assign(mix(p, rx(p, pv.x, pv.y.mul(0.2), sin(beat.sub(0.5)).mul(0.2).mul(bound).mul(amp)), body)); // rocks: nose up as it takes off, down as it lands
    // neck and head: down to sniff, about to look
    const nk = part.x, dip = nk.mul(H.x.mul(0)).add(nk.mul(G.w)).mul(1.05); p.assign(rx(p, pv.z, pv.w, dip.negate())); n.assign(rx(n, O, O, dip.negate())); const tn = nk.mul(nk).mul(H.x); p.assign(ry(p, pv.w, tn)); n.assign(ry(n, O, tn));
    // tail: swings from its root, more toward the tip; a frightened one goes down
    const tl = part.y, wag = sin(E.y.mul(mix(float(1.7), float(17), step(0.8, H.y))).sub(tl.mul(1.6))).mul(tl.mul(tl)).mul(mix(float(0.16), float(0.55), step(0.8, H.y))), root = pv.y.mul(1.45); p.assign(ry(p, root, wag)); p.assign(mix(p, rx(p, pv.x, root, E.z.mul(smoothstep(0, 0.22, tl))), step(0.001, tl))); n.assign(mix(n, rx(n, O, O, E.z), step(0.001, tl)));
    // sitting up: everything but the hind legs turns up about the hips, forepaws to the chest, the tail stays up behind
    const up = H.z.mul(float(1).sub(hind)).mul(float(1).sub(step(0.001, tl))), fore = isLeg.mul(float(1).sub(hind)).mul(H.z); p.assign(mix(p, rx(p, leg.y, leg.z, fore.mul(-0.9)), fore)); const lift = up.mul(1.02); p.assign(rx(p, pv.x.mul(0.55), pv.y, lift)); n.assign(rx(n, O, O, lift)); const back = nk.mul(H.z).mul(-0.85); p.assign(mix(p, rx(p, pv.x.mul(0.55).add(pv.w.sub(pv.y).abs().mul(0.86)), pv.y.sub(pv.x.mul(0.5)), back), nk.mul(H.z))); n.assign(rx(n, O, O, back));
    p.y.subAssign(H.z.mul(pv.x).mul(0.38).mul(float(1).sub(down))); // haunches down
    vP.assign(p0); vF.assign(vec4(fur, E.w, (attribute('iBeast6', 'vec4') as any).y)); vS.assign(part); vC.assign(C); vU.assign(U);
    const world = (q: any) => ry(rx(ry(q, O, spin), O, O, H.w), O, A.w); normalLocal.assign(normalize(world(n))); return world(p.mul(E.x)).add(A.xyz);
  })();
  // coat: clumps and hairs laid along the body, a pale underside that blends in, then the markings. fine = hairs to the meter: a squirrel's are finer than a dog's
  const seed = vU.w, kind = vC.w, near = (v: any, k: number) => step(abs(v.sub(k)), 0.5), is = (k: number) => near(kind, k), sk = (k: number) => near(vS.z, k), q = vP, fine = mix(float(1500), float(1050), smoothstep(0, 3, vF.z)), big = mx_noise_float(q.mul(9).add(seed.mul(31)));
  const strand = mx_noise_float(q.mul(fine)).mul(0.5).add(0.5), clump = mx_noise_float(q.mul(fine.mul(vec3(0.16, 0.16, 0.05)))), hair = clump.mul(0.3).add(mx_noise_float(q.mul(fine.mul(vec3(0.5, 0.5, 0.1)))).mul(0.24)).add(1);
  const legs = smoothstep(0.1, 0.3, float(0.2).sub(q.y)), warp = mx_noise_float(q.mul(11).add(seed.mul(9))), stripes = smoothstep(0.05, 0.75, sin(q.z.mul(mix(float(190), float(40), legs)).add(q.y.mul(legs).mul(190)).add(warp.mul(5)).add(abs(q.x).mul(60))).add(mx_noise_float(q.mul(26)).mul(1.3)).add(mx_noise_float(q.mul((vec3 as any)(7, 30, 9)).add(seed.mul(5))).mul(1.1)).sub(0.12)).mul(is(1)).max(smoothstep(0.012, 0.004, abs(q.x)).mul(smoothstep(0.24, 0.26, q.y)).mul(is(1)).mul(0.7));
  const patches = smoothstep(0, 0.09, mx_noise_float(q.mul(5.5).add(seed.mul(57))).add(clump.mul(0.06))).mul(is(2)), saddle = smoothstep(0.4, 0.52, q.y.add(big.mul(0.07)).add(clump.mul(0.03))).mul(smoothstep(0.35, 0.05, vS.x)).mul(is(3));
  let c: any = mix(vC.xyz, vU.xyz, smoothstep(0.35, 1.05, sk(1).add(big.mul(0.2)).add(clump.mul(0.15)))); c = mix(c, vC.xyz.mul(0.3), stripes.mul(0.62)); c = mix(c, vec3(0.05, 0.037, 0.029), patches); c = mix(c, vec3(0.04, 0.032, 0.027), saddle);
  // gray squirrels are grizzled, rust along the flank and brow; the tail is dark within and edged in silver
  const sq = near(vF.z, 0).mul(step(0.05, vC.x)); c = mix(c, vec3(0.2, 0.11, 0.05), sq.mul(smoothstep(0.55, 0.95, abs(vS.w))).mul(step(vS.y, 0.001)).mul(0.18)); c = c.mul(mix(float(1), strand.mul(1.2).add(0.4), sq)); c = mix(c, vec3(0.5, 0.48, 0.45), sq.mul(step(0.001, vS.y)).mul(smoothstep(0.45, 1, vF.x)).mul(0.75));
  // between the hairs it is dark; the tips take the light
  c = c.mul(hair).mul(mix(float(1), mix(float(0.42), float(1.12), vF.x), step(0.0005, vF.y).mul(shells ? 1 : 0))); c = mix(c, vec3(0.3, 0.17, 0.14).mul(hair), sk(3)); c = mix(c, vC.xyz.mul(0.45).mul(hair), sk(5)); c = mix(c, vec3(0.012, 0.01, 0.01), sk(2)); c = mix(c, vec3(0.55, 0.53, 0.5), sk(6)); c = mix(c, vec3(0.3, 0.27, 0.05), sk(4)); c = mix(c, vec3(0.01, 0.01, 0.01), sk(4).mul(smoothstep(0.0022, 0.0014, abs(q.z.add(0.2655)))));
  if (shells) m.maskNode = vF.x.lessThan(0.001).or(strand.add(clump.mul(0.18)).greaterThan(vF.x.mul(0.5).add(0.26))) as never;
  c = mix(c, mix(vec3(0.05, 0.028, 0.016), vec3(0.3, 0.02, 0.018), step(0.6, seed)), vF.w.mul(step(abs(vS.x.sub(0.3)), 0.075)).mul(step(vS.y, 0.001)).mul(step(vP.z, 0))); // a leashed dog's collar
  m.emissiveNode = vec3(0.1, 0.16, 0.05).mul(sk(4)).mul(lampUniforms.on) as never;
  m.colorNode = c; m.roughnessNode = mix(float(0.92), float(0.12), sk(2).max(sk(4))); applyLampLight(m as never); return m;
}
