/**
 * Street steam (weather, 2026-12-23). No cards: each plume is a small volume of drifting noise, marched against the scene's
 * depth, so it is soft where it meets a car, a person or the road, and one can walk through it.
 *   pass       one, at half resolution (Low a quarter), only while a vent is near and in view, only inside its bounds
 *   light      worked out per plume on the CPU, a few times a second: the nearest street lamps, neon and lit shops, passing
 *              headlights, the sun and the sky. The volume shades itself by which side of the column faces that light.
 *   stacks     the orange and white chimneys: one merged mesh.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Break, abs, Fn, If, Loop, clamp, dot, exp, float, getViewPosition, int, ivec2, max, min, mix, normalize, passTexture, pow, screenCoordinate, smoothstep, sqrt, texture3D, uniform, uniformArray, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { onFilmGround, type FilmGround } from '../shared/filmGround';
import { STEAM_VENTS, STACK_H, steamAmount, type SteamVent } from '../world/steamVents';
import { heightAt } from '../shared/terrain';
import type { Lamp } from '../world/lampField';
import type { PlannedSign } from '../world/storefrontText';
import { MERCURY_RGB, SODIUM_RGB, lampUniforms } from './lampLight';

const MAX = 4, RANGE = 95, N = 40;
const arr = () => Array.from({ length: MAX }, () => new THREE.Vector4());
const at = arr(), shape = arr(), glow = arr(), side = arr(), push = arr();
const U = { at: uniformArray(at, 'vec4'), shape: uniformArray(shape, 'vec4'), glow: uniformArray(glow, 'vec4'), side: uniformArray(side, 'vec4'), push: uniformArray(push, 'vec4') } as any;
/** plumes in view this frame; 0: no pass, one compare in the post graph */
export const steamCount = uniform(0, 'int');
/** where on the screen they are (uv: left, top, right, bottom): outside of it nothing is worked out or read */
const box = uniform(new THREE.Vector4(0, 0, 1, 1)), inBox = (p: any): any => p.x.greaterThan(box.x).and(p.x.lessThan(box.z)).and(p.y.greaterThan(box.y)).and(p.y.lessThan(box.w));
/** the sun (or moon) on its own: a plume in a building's shadow gets none of it */
const sunC = uniform(new THREE.Color(0, 0, 0)), sunD = uniform(new THREE.Vector3(0, 1, 0));
const time = uniform(0), haze = uniform(new THREE.Color(0.5, 0.5, 0.5)), hazeRange = uniform(new THREE.Vector2(250, 3800));

/** tiling value noise, three octaves, one byte a cell: built the first time a plume comes into view */
function noiseVolume(): Uint8Array {
  const out = new Uint8Array(N * N * N), h = (x: number, y: number, z: number, p: number) => { let n = Math.imul(((x % p) + p) % p, 374761393) ^ Math.imul(((y % p) + p) % p, 668265263) ^ Math.imul(((z % p) + p) % p, 1274126177) ^ (p * 7919); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const s = (t: number) => t * t * (3 - 2 * t), L = (a: number, b: number, t: number) => a + (b - a) * t;
  const v = (x: number, y: number, z: number, p: number) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = s(x - X), b = s(y - Y), c = s(z - Z); return L(L(L(h(X, Y, Z, p), h(X + 1, Y, Z, p), a), L(h(X, Y + 1, Z, p), h(X + 1, Y + 1, Z, p), a), b), L(L(h(X, Y, Z + 1, p), h(X + 1, Y, Z + 1, p), a), L(h(X, Y + 1, Z + 1, p), h(X + 1, Y + 1, Z + 1, p), a), b), c); };
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { let f = 0; for (const [p, w] of [[5, 0.55], [10, 0.3], [20, 0.15]] as const) f += w * v((x / N) * p, (y / N) * p, (z / N) * p, p); out[i] = Math.round(f * 255); }
  return out;
}

const quad = /*@__PURE__*/ new (THREE.QuadMesh as any)(), size = /*@__PURE__*/ new THREE.Vector2();
let state: any;
export class SteamNode extends (THREE.Node as any) {
  static get type() { return 'SteamNode'; }
  readonly target = new THREE.RenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  passes = 0;
  private mat: any = new (THREE.NodeMaterial as any)();
  private projInv: any; private world: any; private eye: any; private out: any; private vol: THREE.Data3DTexture; private filled = false;
  constructor(private depth: any, private camera: THREE.PerspectiveCamera, private scale: number, private steps: number) {
    super('vec4'); this.updateBeforeType = 'frame'; this.mat.name = 'Steam.March'; this.target.texture.name = 'Steam';
    this.projInv = uniform(camera.projectionMatrixInverse); this.world = uniform(camera.matrixWorld); this.eye = uniform(new THREE.Vector3());
    this.vol = new THREE.Data3DTexture(new Uint8Array(N * N * N), N, N, N); this.vol.format = THREE.RedFormat; this.vol.type = THREE.UnsignedByteType; this.vol.name = 'steam:noise';
    this.vol.wrapS = this.vol.wrapT = this.vol.wrapR = THREE.RepeatWrapping; this.vol.minFilter = this.vol.magFilter = THREE.LinearFilter; this.vol.unpackAlignment = 1; this.vol.needsUpdate = true;
    this.out = passTexture(this as any, this.target.texture);
  }
  updateBefore(frame: any) {
    if (!steamCount.value) return;
    if (!this.filled) { this.filled = true; (this.vol.image.data as Uint8Array).set(noiseVolume()); this.vol.needsUpdate = true; }
    const { renderer } = frame; renderer.getDrawingBufferSize(size);
    this.target.setSize(Math.max(1, Math.round(size.x * this.scale)), Math.max(1, Math.round(size.y * this.scale))); this.eye.value.setFromMatrixPosition(this.camera.matrixWorld);
    state = THREE.RendererUtils.resetRendererState(renderer, state); quad.material = this.mat; quad.name = 'Street steam';
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(this.target); quad.render(renderer); this.passes++;
    THREE.RendererUtils.restoreRendererState(renderer, state);
  }
  setup(builder: any) {
    const { depth, projInv, world, eye, vol, steps } = this;
    const n3 = (p: any): any => (texture3D as any)(vol, p).level(0).r;
    this.mat.fragmentNode = Fn(() => {
      const p: any = uv(), out: any = vec4(0).toVar();
      If(inBox(p), () => {
      const V: any = getViewPosition(p, depth.sample(p).level(0).r, projInv), far: any = V.length().toVar(), D: any = normalize(world.mul(vec4(V, 0)).xyz).toVar();
      // four start offsets, one per 2 x 2 texels in a 4 x 4 pattern: over()'s blur always weighs the four alike, so no grain is left
      const cell: any = (ivec2(screenCoordinate.xy as any) as any).shiftRight(ivec2(1)).bitAnd(ivec2(1)), jitter: any = float(cell.x.mul(2).add(cell.y.mul(3)).bitAnd(3)).add(0.5).div(4);
      (Loop as any)({ start: int(0), end: steamCount, type: 'int', condition: '<', name: 'plume' }, ({ plume: i }: any) => { // nearest first (named: a nested loop's own `i` would index these arrays)
        const a: any = U.at.element(i).toVar(), s: any = U.shape.element(i).toVar(), H: any = s.z, wind: any = s.xy;
        // bounds: a ball round the leaning column
        const C: any = a.xyz.add(vec3(wind.x.mul(0.5), H.mul(0.5), wind.y.mul(0.5))), R: any = sqrt(H.mul(H).mul(0.25).add(dot(wind, wind).mul(0.25))).add(a.w.add(H.mul(0.42)));
        const oc: any = eye.sub(C), b: any = dot(oc, D), q: any = b.mul(b).sub(dot(oc, oc)).add(R.mul(R));
        If(q.greaterThan(0), () => {
          // the ball, and in it the column itself: a leaning cone. The steps fall where steam is, not in the air round it (look critic)
          const h: any = sqrt(q), flat: any = max(D.xz.length(), 0.05), g0: any = eye.xz.sub(a.xz), tc: any = dot(g0, D.xz).negate().div(flat.mul(flat)), yc: any = clamp(eye.y.add(D.y.mul(tc)).sub(a.y).div(H), 0, 1);
          const g1: any = g0.sub(wind.mul(pow(yc, 1.25))), tm: any = dot(g1, D.xz).negate().div(flat.mul(flat)), top: any = clamp(yc.add(abs(D.y).div(flat).mul(3).div(H)), 0, 1);
          const cone: any = a.w.add(top.mul(H).mul(0.21)).mul(1.7).mul(float(1).add(top.mul(wind.length().mul(0.45).min(1.6)))).add(top.mul(1.7)).add(0.35).div(flat);
          const t0: any = max(max(b.negate().sub(h), tm.sub(cone)), 0.05), t1: any = min(min(b.negate().add(h), tm.add(cone)), far);
          If(t1.greaterThan(t0), () => {
            const dt: any = t1.sub(t0).div(steps), g: any = U.glow.element(i).toVar(), L: any = U.side.element(i).toVar(), sunHead: any = g.a, sunFoot: any = L.w, p4: any = U.push.element(i).toVar(), W2: any = wind.div(max(wind.length(), 0.05)).toVar(), stretch: any = wind.length().mul(0.45).min(1.6), from: any = t0.toVar(), step_: any = dt.toVar();
            (Loop as any)({ start: int(0), end: int(steps), type: 'int', condition: '<', name: 'march' }, ({ march: k }: any) => {
              const P: any = eye.add(D.mul(from.add(float(k).add(jitter).mul(step_)))), y: any = P.y.sub(a.y), u: any = clamp(y.div(H), 0, 1);
              const roll: any = vec3(P.x.div(4.6), P.y.sub(time.mul(0.8)).div(5.2), P.z.div(4.6)), // the whole column tumbles, more the higher it gets
                  sway: any = vec2(n3(roll), n3(roll.add(0.5))).sub(0.5).mul(u.mul(3.2).add(0.15));
              // a passing car drags the low steam after it and leaves a gap; the wind carries the top away and stretches it
              const wake: any = exp(y.sub(0.7).mul(y.sub(0.7)).mul(-0.35)), lean: any = pow(u, 1.25);
              const c: any = P.xz.sub(a.xz).sub(wind.mul(lean)).sub(sway).sub(p4.xy.mul(wake)).toVar();
              const along: any = dot(c, W2), across: any = dot(c, vec2(W2.y.negate(), W2.x)), r: any = a.w.add(y.max(0).mul(0.21)).toVar(), long: any = float(1).add(u.mul(stretch));
              const d: any = vec2(along.div(long), across).length().div(r).toVar();
              If(d.lessThan(1.7).and(y.greaterThan(-0.15)), () => {
                const flow: any = vec3(P.x.sub(wind.x.mul(time).mul(0.28)), P.y.sub(time.mul(1.15)), P.z.sub(wind.y.mul(time).mul(0.28)));
                const f: any = n3(flow.div(3.1)).mul(0.62).add(n3(flow.mul(vec3(1, 0.8, 1)).div(1.05).add(0.37)).mul(0.38));
                const body: any = exp(d.mul(d).mul(-1.25)).mul(smoothstep(-0.1, 0.3, y)).mul(smoothstep(1, 0.3, u)); // thins as it warms and mixes
                // a chimney's column leaves whole; out of a cover's small holes it seeps in wisps and gathers only over the first metres
                const seep: any = p4.w.mul(smoothstep(2.2, 0.1, y)).toVar(), tear: any = max(smoothstep(0.12, 0.95, u), seep.mul(0.75)); // torn to shreds at the top
                const dens: any = smoothstep(float(0.3).add(tear.mul(0.12)), float(0.8), body.mul(0.8).add(f.sub(0.5).mul(tear.mul(1.9).add(0.8))).add(0.12)).mul(body.sqrt()).mul(s.w).mul(a.w.div(r).mul(0.8).add(0.2))
                  .mul(mix(float(1.35), float(0.9), smoothstep(0, 3, y))).mul(float(1).sub(seep.mul(0.72))).mul(float(1).sub(p4.z.mul(wake).mul(0.75))).toVar();
                // the side of the column towards the light is brighter; thick parts keep some of their own shade
                const face: any = dot(normalize(vec3(c.x, 0.35, c.y)), L.xyz).mul(0.5).add(0.5), sunFace: any = dot(normalize(vec3(c.x, 0.2, c.y)), sunD as any).mul(0.5).add(0.5), lit: any = g.rgb.mul(mix(float(0.45), float(1.35), face)).add(vec3(sunC as any).mul(mix(sunFoot, sunHead, u)).mul(mix(float(0.25), float(1.2), sunFace))).mul(mix(float(1), float(0.72), dens));
                const al: any = float(1).sub(exp(dens.mul(step_).mul(-2.6)));
                out.addAssign(vec4(lit.mul(al), al).mul(out.a.oneMinus()));
                If(out.a.greaterThan(0.97), () => { Break(); });
              });
            });
          });
        });
      });
      const f: any = smoothstep(hazeRange.x, hazeRange.y, far.min(200)); // (they are near: a touch of haze)
      out.rgb.assign(mix(out.rgb, vec3(haze as any).mul(out.a), f));
      });
      return out;
    })().context(builder.getSharedContext());
    this.mat.needsUpdate = true;
    return this.out;
  }
  /** lay the steam over the picture; `px`: one texel of the steam target, for a small blur that hides the march's grain */
  over(hdr: any): any {
    return Fn(() => {
      const c: any = vec4(hdr).toVar();
      const p: any = uv();
      If(steamCount.greaterThan(0).and(inBox(p)), () => {
        const t: any = vec2(1).div(vec2(this.out.size())), s: any = vec4(0).toVar();
        // (the wide ring melts what the march missed between two steps: steam has no grain)
        for (const [x, y, w] of [[-1, -1, 0.14], [1, -1, 0.14], [-1, 1, 0.14], [1, 1, 0.14], [-3, 1, 0.055], [-3, -1, 0.055], [3, 1, 0.055], [3, -1, 0.055], [1, 3, 0.055], [-1, 3, 0.055], [1, -3, 0.055], [-1, -3, 0.055]]) s.addAssign(this.out.sample(p.add(t.mul(vec2(x, y)))).level(0).mul(w)); c.assign(vec4(c.rgb.mul(s.a.oneMinus()).add(s.rgb), c.a));
      });
      return c;
    })();
  }
}

/** the chimneys, and each frame's plumes */
export class Steam {
  readonly object: THREE.Mesh;
  readonly stats = { inView: 0 };
  enabled = true;
  private ground = STEAM_VENTS.map((v) => heightAt(v.x, v.z)); private light = STEAM_VENTS.map(() => ({ c: new THREE.Color(), d: new THREE.Vector3(0, 1, 0), t: -1, foot: -1, head: 0 })); private wakes = STEAM_VENTS.map(() => new THREE.Vector3());
  private frustum = new THREE.Frustum(); private m = new THREE.Matrix4(); private ball = new THREE.Sphere(); private gust = 0;
  constructor(private lamps: Lamp[], private max: number) {
    const parts: THREE.BufferGeometry[] = [], paint = (g: THREE.BufferGeometry, r: number, gr: number, b: number) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([r, gr, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
    STEAM_VENTS.forEach((v, i) => { if (v.kind !== 'stack') return; const y = this.ground[i], bands = 7, bh = (STACK_H - 0.25) / bands;
      for (let k = 0; k < bands; k++) { const o = k % 2 === 0, dirt = 0.75 + 0.25 * (k / bands); parts.push(paint(new THREE.CylinderGeometry(0.3, 0.3, bh, 20, 1, true).translate(v.x, y + 0.25 + bh * (k + 0.5), v.z), (o ? 0.62 : 0.6) * dirt, (o ? 0.13 : 0.58) * dirt, (o ? 0.025 : 0.52) * dirt)); }
      parts.push(paint(new THREE.CylinderGeometry(0.46, 0.5, 0.25, 20).translate(v.x, y + 0.125, v.z), 0.09, 0.085, 0.08)); // the steel skirt over the hole
      parts.push(paint(new THREE.TorusGeometry(0.3, 0.018, 6, 20).rotateX(Math.PI / 2).translate(v.x, y + STACK_H, v.z), 0.35, 0.34, 0.32));
    });
    const mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
    this.object = new THREE.Mesh(mergeGeometries(parts.map((p) => p.toNonIndexed()))!, mat); this.object.name = 'steam:stacks'; this.object.castShadow = this.object.receiveShadow = true;
  }
  /** indoors, or switched off */
  /** vents on a film's ground (shared/filmGround.ts) send nothing up while it runs, and again only once they are out of the picture */
  film(g: FilmGround | null) { this.filming = !!g; if (g) STEAM_VENTS.forEach((v, i) => { if (onFilmGround(g, v.x, v.z, 2.5)) this.off.add(i); }); }
  private off = new Set<number>(); private filming = false;
  hide() { steamCount.value = this.stats.inView = 0; }
  get material() { return this.object.material as THREE.MeshStandardNodeMaterial; }
  /** solid cylinders for physics */
  static posts() { return STEAM_VENTS.filter((v) => v.kind === 'stack').map((v) => ({ x: v.x, y: heightAt(v.x, v.z), z: v.z, r: 0.34, h: STACK_H })); }

  update(dt: number, cam: THREE.PerspectiveCamera, w: { minutes: number; wet: number; rain: number; wind: THREE.Vector2; lampsOn: number; sun: THREE.DirectionalLight; sunDir: THREE.Vector3; sky: THREE.Color; fog: THREE.Fog; signs: readonly PlannedSign[]; cars: readonly { x: number; y: number; z: number; yaw: number; speed: number }[]; /** does a building stand between this point and the sun? */ sunBlocked: (x: number, y: number, z: number) => boolean }) {
    time.value = (time.value + dt) % 3600; this.gust += dt;
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const seen: { v: SteamVent; i: number; d: number }[] = [];
    if (this.enabled) STEAM_VENTS.forEach((v, i) => { const d = Math.hypot(v.x - cam.position.x, v.z - cam.position.z); if (d > RANGE) return; this.ball.center.set(v.x, this.ground[i] + 4, v.z); this.ball.radius = 8; const sees = this.frustum.intersectsSphere(this.ball); if (this.off.has(i)) { if (this.filming || sees) return; this.off.delete(i); } if (sees) seen.push({ v, i, d }); });
    seen.sort((a, b) => a.d - b.d); seen.length = Math.min(seen.length, this.max, MAX); steamCount.value = this.stats.inView = seen.length;
    if (!seen.length) return;
    haze.value.copy(w.fog.color); (hazeRange.value as THREE.Vector2).set(w.fog.near, w.fog.far);
    const amount = steamAmount(w.minutes, w.wet, w.rain), breeze = 0.75 + 0.35 * Math.sin(this.gust * 0.31) + 0.2 * Math.sin(this.gust * 0.83 + 1.7);
    (sunC.value as THREE.Color).copy(w.sun.color).multiplyScalar(w.sun.intensity * 0.2); (sunD.value as THREE.Vector3).copy(w.sunDir);
    seen.forEach(({ v, i, d }, k) => {
      const stack = v.kind === 'stack', own = Math.abs(Math.sin(v.x * 3.7 + v.z * 1.9)), puff = 0.62 + 0.38 * Math.sin(this.gust * (0.19 + 0.13 * own) + own * 40) + 0.16 * Math.sin(this.gust * (0.9 + 0.5 * own) + own * 11), H = (stack ? 8 : 7) * (0.7 + 0.45 * amount) * (0.42 + 0.62 * v.strength) * (0.86 + 0.2 * puff), y = this.ground[i] + (stack ? STACK_H - 0.1 : 0);
      at[k].set(v.x, y, v.z, stack ? 0.3 : 0.2 + 0.2 * v.strength); shape[k].set((w.wind.x * (0.75 + 0.6 * own) - w.wind.y * (own - 0.5) * 0.9) * breeze * 4.2, (w.wind.y * (0.75 + 0.6 * own) + w.wind.x * (own - 0.5) * 0.9) * breeze * 4.2, H, amount * amount * v.strength ** 1.4 * Math.max(0.12, puff) * (stack ? 3 : 2.7) * Math.min(1, (RANGE - d) / 15));
      const L = this.light[i]; if (L.t < 0 || time.value - L.t > 0.12 || time.value < L.t) { L.t = time.value; this.lightAt(v.x, y + 1.6, v.z, w, L.c, L.d);
        const up = w.sunDir.y > 0.02 && w.sun.intensity > 0, foot = up && !w.sunBlocked(v.x, y + 1.2, v.z) ? 1 : 0, head = up && !w.sunBlocked(v.x + w.wind.x * 1.6, y + H * 0.75, v.z + w.wind.y * 1.6) ? 1 : 0;
        if (L.foot < 0) { L.foot = foot; L.head = head; } else { L.foot += (foot - L.foot) * 0.15; L.head += (head - L.head) * 0.15; } }
      const q = this.wakes[i], fade = Math.exp(-dt / 0.9); q.multiplyScalar(fade); // the last car's pull, x z and how much it tore away
      for (const c of w.cars) {
        if (Math.abs(c.speed) < 1.5) continue; const fx = -Math.sin(c.yaw) * Math.sign(c.speed), fz = -Math.cos(c.yaw) * Math.sign(c.speed), dx = v.x - c.x, dz = v.z - c.z, ahead = dx * fx + dz * fz, off = Math.abs(dx * fz - dz * fx);
        if (ahead > 2.6 || ahead < -4 || off > 2.2) continue; const g = (1 - Math.max(0, off - 0.9) / 1.3) * Math.min(1, dt * 9), pull = Math.min(2.8, Math.abs(c.speed) * 0.28);
        q.x += (fx * pull - q.x) * g; q.y += (fz * pull - q.y) * g; q.z += (1 - q.z) * g;
      }
      push[k].set(q.x, q.y, q.z, stack ? 0 : 1);
      glow[k].set(L.c.r, L.c.g, L.c.b, L.head); side[k].set(L.d.x, L.d.y, L.d.z, L.foot);
    });
    this.bound(cam, seen.length);
  }
  /** the plumes' bounding balls (the march's own) on the screen, with a little to spare for the blur */
  private bound(cam: THREE.PerspectiveCamera, n: number) {
    const b = box.value as THREE.Vector4, P = cam.projectionMatrix.elements, c = this.ball.center; b.set(1, 1, 0, 0);
    for (let k = 0; k < n; k++) {
      const a = at[k], s = shape[k], H = s.z, w2 = s.x * s.x + s.y * s.y, R = Math.sqrt(H * H * 0.25 + w2 * 0.25) + a.w + H * 0.42;
      c.set(a.x + s.x * 0.5, a.y + H * 0.5, a.z + s.y * 0.5).applyMatrix4(cam.matrixWorldInverse); const near = -c.z - R, far = -c.z + R;
      if (near < 0.3) { b.set(0, 0, 1, 1); return; }
      const lo = (v: number, f: number, o: number) => Math.min((v - R) / near, (v - R) / far) * f - o, hi = (v: number, f: number, o: number) => Math.max((v + R) / near, (v + R) / far) * f - o;
      b.x = Math.min(b.x, lo(c.x, P[0], P[8]) * 0.5 + 0.49); b.z = Math.max(b.z, hi(c.x, P[0], P[8]) * 0.5 + 0.51);
      b.y = Math.min(b.y, 0.49 - hi(c.y, P[5], P[9]) * 0.5); b.w = Math.max(b.w, 0.51 - lo(c.y, P[5], P[9]) * 0.5);
    }
  }
  /** what lights a plume: steam scatters nearly everything it gets, evenly, a quarter of a sphere's worth towards the eye */
  private lightAt(x: number, y: number, z: number, w: Parameters<Steam['update']>[2], out: THREE.Color, dir: THREE.Vector3) {
    const c = new THREE.Color(), add = (r: number, g: number, b: number, dx: number, dy: number, dz: number) => { out.r += r; out.g += g; out.b += b; const l = (r + g + b) / 3; dir.x += dx * l; dir.y += dy * l; dir.z += dz * l; };
    const grey = (w.sky.r + w.sky.g + w.sky.b) / 3; out.copy(w.sky).lerp(c.setRGB(grey, grey, grey), 0.65).multiplyScalar(0.46); // the walls hide half the sky, and what comes off them is grey
    dir.set(0, 0.25 * (w.sky.r + w.sky.g + w.sky.b), 0);
    if (w.lampsOn > 0) for (const l of this.lamps) {
      const dx = l.x - x, dz = l.z - z; if (dx * dx + dz * dz > 400) continue; const dy = l.y - y, d2 = Math.max(4, dx * dx + dy * dy + dz * dz), d = Math.sqrt(d2), down = Math.max(0, dy / d);
      const e = (lampUniforms.intensity.value as number) * w.lampsOn * (0.05 + 0.95 * down * down) / d2 / (4 * Math.PI) * 0.6 * (1 - (d / 21) ** 4 > 0 ? 1 - (d / 21) ** 4 : 0); c.copy(l.kind === 1 ? SODIUM_RGB : MERCURY_RGB); add(c.r * e, c.g * e, c.b * e, dx / d, dy / d, dz / d);
    }
    if (w.lampsOn > 0) for (const s of w.signs) {
      const dx = s.x - x, dz = s.z - z, d2 = dx * dx + dz * dz; if (d2 > 500 || dx * s.ox + dz * s.oz > 0) continue; const d = Math.sqrt(d2), k = w.lampsOn * s.w * s.h / Math.max(9, d2) / Math.PI;
      if (s.mode === 1) { c.setHex(s.letters); add(c.r * k * 1.6, c.g * k * 1.6, c.b * k * 1.6, dx / d, 0.2, dz / d); }
      const win = w.lampsOn * s.w * 2.5 / Math.max(9, d2) / Math.PI * 0.5; add(win, win * 0.8, win * 0.56, dx / d, -0.05, dz / d); // the lit window under it
    }
    if (w.lampsOn > 0.2) for (const v of w.cars) {
      const dx = x - v.x, dz = z - v.z, d2 = dx * dx + dz * dz; if (d2 > 900 || d2 < 1) continue; const d = Math.sqrt(d2), ahead = (-Math.sin(v.yaw) * dx - Math.cos(v.yaw) * dz) / d; if (ahead < 0.75) continue;
      const e = w.lampsOn * 60 * ((ahead - 0.75) / 0.25) ** 2 / Math.max(16, d2) / (4 * Math.PI); add(e, e * 0.9, e * 0.7, -dx / d, -0.1, -dz / d);
    }
    if (dir.lengthSq() > 1e-8) dir.normalize(); else dir.set(0, 1, 0);
  }
}
