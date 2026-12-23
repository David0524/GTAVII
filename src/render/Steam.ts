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
import { Break, Fn, If, Loop, clamp, dot, exp, float, getViewPosition, int, ivec2, max, min, mix, normalize, passTexture, pow, screenCoordinate, smoothstep, sqrt, texture3D, uniform, uniformArray, uv, varying, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STEAM_VENTS, STACK_H, steamAmount, type SteamVent } from '../world/steamVents';
import { heightAt } from '../shared/terrain';
import { roofAt } from './RainShelter';
import type { Lamp } from '../world/lampField';
import type { PlannedSign } from '../world/storefrontText';
import { MERCURY_RGB, SODIUM_RGB, lampUniforms } from './lampLight';

const MAX = 4, RANGE = 95, N = 40;
const arr = () => Array.from({ length: MAX }, () => new THREE.Vector4());
const at = arr(), shape = arr(), glow = arr(), side = arr();
const U = { at: uniformArray(at, 'vec4'), shape: uniformArray(shape, 'vec4'), glow: uniformArray(glow, 'vec4'), side: uniformArray(side, 'vec4') } as any;
/** plumes in view this frame; 0: no pass, one compare in the post graph */
export const steamCount = uniform(0, 'int');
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
    // does the sun reach a plume? Over the roof map towards the sun, for its foot and its head: once per corner of the quad, not per pixel
    const sunny = (up: number): any => varying(Fn(() => {
      const v: any = vec4(0).toVar();
      If(sunC.r.greaterThan(0.01), () => { for (let k = 0; k < MAX; k++) If(steamCount.greaterThan(k), () => {
        const a: any = U.at.element(int(k)).toVar(), H: any = U.shape.element(int(k)).z, o: any = float(1).toVar();
        for (const t of [3, 7, 12, 19, 28, 40, 54, 70, 88, 108, 130]) { const q: any = a.xyz.add(vec3(0, H.mul(up), 0)).add(vec3(sunD as any).mul(t)); o.mulAssign(smoothstep(1.5, -1.5, roofAt(q.xz).sub(q.y))); }
        v[(['x', 'y', 'z', 'w'] as const)[k]].assign(o);
      }); });
      return v;
    })()), sunFoot = sunny(0.14), sunHead = sunny(0.8);
    this.mat.fragmentNode = Fn(() => {
      const p: any = uv(), V: any = getViewPosition(p, depth.sample(p).r, projInv), far: any = V.length().toVar(), D: any = normalize(world.mul(vec4(V, 0)).xyz).toVar(), out: any = vec4(0).toVar();
      // a 4 x 4 pattern of start offsets, coarse steps between pairs of texels and fine ones inside them: over()'s 4 x 4 blur averages it away, so no grain is left
      const cell: any = ivec2(screenCoordinate.xy as any), order = (b: any): any => b.x.mul(2).add(b.y.mul(3)).bitAnd(3), jitter: any = float(order(cell.shiftRight(ivec2(1)).bitAnd(ivec2(1))).mul(4).add(order(cell.bitAnd(ivec2(1))))).add(0.5).div(16);
      (Loop as any)({ start: int(0), end: steamCount, type: 'int', condition: '<', name: 'plume' }, ({ plume: i }: any) => { // nearest first (named: a nested loop's own `i` would index these arrays)
        const a: any = U.at.element(i).toVar(), s: any = U.shape.element(i).toVar(), H: any = s.z, wind: any = s.xy;
        // bounds: a ball round the leaning column
        const C: any = a.xyz.add(vec3(wind.x.mul(0.5), H.mul(0.5), wind.y.mul(0.5))), R: any = sqrt(H.mul(H).mul(0.25).add(dot(wind, wind).mul(0.25))).add(a.w.add(H.mul(0.42)));
        const oc: any = eye.sub(C), b: any = dot(oc, D), q: any = b.mul(b).sub(dot(oc, oc)).add(R.mul(R));
        If(q.greaterThan(0), () => {
          const h: any = sqrt(q), t0: any = max(b.negate().sub(h), 0.05), t1: any = min(b.negate().add(h), far);
          If(t1.greaterThan(t0), () => {
            const pick = (v: any): any => v.dot(vec4(i.equal(0), i.equal(1), i.equal(2), i.equal(3))), sunLow: any = pick(sunFoot).toVar(), sunHigh: any = pick(sunHead).toVar();
            const dt: any = t1.sub(t0).div(steps), g: any = U.glow.element(i).toVar(), L: any = U.side.element(i).toVar(), from: any = t0.toVar(), step_: any = dt.toVar();
            (Loop as any)({ start: int(0), end: int(steps), type: 'int', condition: '<', name: 'march' }, ({ march: k }: any) => {
              const P: any = eye.add(D.mul(from.add(float(k).add(jitter).mul(step_)))), y: any = P.y.sub(a.y), u: any = clamp(y.div(H), 0, 1);
              const roll: any = vec3(P.x.div(4.6), P.y.sub(time.mul(0.8)).div(5.2), P.z.div(4.6)), // the whole column tumbles, more the higher it gets
                  sway: any = vec2(n3(roll), n3(roll.add(0.5))).sub(0.5).mul(u.mul(3.4).add(0.25));
                const c: any = P.xz.sub(a.xz).sub(wind.mul(pow(u, 1.4))).sub(sway).toVar(), r: any = a.w.add(y.max(0).mul(0.3)), d: any = c.length().div(r).toVar();
              If(d.lessThan(1.7).and(y.greaterThan(-0.15)), () => {
                const flow: any = vec3(P.x.sub(wind.x.mul(time).mul(0.28)), P.y.sub(time.mul(1.15)), P.z.sub(wind.y.mul(time).mul(0.28)));
                const f: any = n3(flow.div(3.1)).mul(0.62).add(n3(flow.mul(vec3(1, 0.8, 1)).div(1.05).add(0.37)).mul(0.38));
                const body: any = exp(d.mul(d).mul(-1.25)).mul(smoothstep(-0.1, 0.55, y)).mul(smoothstep(1, 0.25, u)); // thins as it warms and mixes
                const dens: any = smoothstep(0.34, 0.82, body.mul(0.8).add(f.sub(0.5).mul(2.1)).add(0.1)).mul(body.sqrt()).mul(s.w).mul(a.w.div(r).mul(0.8).add(0.22));
                // the side of the column towards the light is brighter; thick parts keep some of their own shade
                const face: any = dot(normalize(vec3(c.x, 0.35, c.y)), L.xyz).mul(0.5).add(0.5), sunFace: any = dot(normalize(vec3(c.x, 0.2, c.y)), sunD as any).mul(0.5).add(0.5), lit: any = g.rgb.mul(mix(float(0.45), float(1.35), face)).add(vec3(sunC as any).mul(mix(sunLow, sunHigh, u)).mul(mix(float(0.25), float(1.2), sunFace))).mul(mix(float(1), float(0.72), dens));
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
      return out;
    })().context(builder.getSharedContext());
    this.mat.needsUpdate = true;
    return this.out;
  }
  /** lay the steam over the picture; `px`: one texel of the steam target, for a small blur that hides the march's grain */
  over(hdr: any): any {
    return Fn(() => {
      const c: any = vec4(hdr).toVar();
      If(steamCount.greaterThan(0), () => {
        const p: any = uv(), t: any = vec2(1).div(vec2(this.out.size())), s: any = vec4(0).toVar();
        for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.addAssign(this.out.sample(p.add(t.mul(vec2(x, y)))));
        s.mulAssign(0.25); c.assign(vec4(c.rgb.mul(s.a.oneMinus()).add(s.rgb), c.a));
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
  private ground = STEAM_VENTS.map((v) => heightAt(v.x, v.z)); private light = STEAM_VENTS.map(() => ({ c: new THREE.Color(), d: new THREE.Vector3(0, 1, 0), t: -1 }));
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
  hide() { steamCount.value = this.stats.inView = 0; }
  get material() { return this.object.material as THREE.MeshStandardNodeMaterial; }
  /** solid cylinders for physics */
  static posts() { return STEAM_VENTS.filter((v) => v.kind === 'stack').map((v) => ({ x: v.x, y: heightAt(v.x, v.z), z: v.z, r: 0.34, h: STACK_H })); }

  update(dt: number, cam: THREE.PerspectiveCamera, w: { minutes: number; wet: number; rain: number; wind: THREE.Vector2; lampsOn: number; sun: THREE.DirectionalLight; sunDir: THREE.Vector3; sky: THREE.Color; fog: THREE.Fog; signs: readonly PlannedSign[]; cars: readonly { x: number; y: number; z: number; yaw: number }[] }) {
    time.value = (time.value + dt) % 3600; this.gust += dt;
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const seen: { v: SteamVent; i: number; d: number }[] = [];
    if (this.enabled) STEAM_VENTS.forEach((v, i) => { const d = Math.hypot(v.x - cam.position.x, v.z - cam.position.z); if (d > RANGE) return; this.ball.center.set(v.x, this.ground[i] + 4, v.z); this.ball.radius = 8; if (this.frustum.intersectsSphere(this.ball)) seen.push({ v, i, d }); });
    seen.sort((a, b) => a.d - b.d); seen.length = Math.min(seen.length, this.max, MAX); steamCount.value = this.stats.inView = seen.length;
    if (!seen.length) return;
    haze.value.copy(w.fog.color); (hazeRange.value as THREE.Vector2).set(w.fog.near, w.fog.far);
    const amount = steamAmount(w.minutes, w.wet, w.rain), breeze = 0.75 + 0.35 * Math.sin(this.gust * 0.31) + 0.2 * Math.sin(this.gust * 0.83 + 1.7);
    (sunC.value as THREE.Color).copy(w.sun.color).multiplyScalar(w.sun.intensity * 0.2); (sunD.value as THREE.Vector3).copy(w.sunDir);
    seen.forEach(({ v, i, d }, k) => {
      const stack = v.kind === 'stack', H = (stack ? 8 : 7) * (0.7 + 0.45 * amount) * (0.8 + 0.2 * v.strength), y = this.ground[i] + (stack ? STACK_H - 0.1 : 0);
      at[k].set(v.x, y, v.z, 0.34); shape[k].set(w.wind.x * breeze * 2.1, w.wind.y * breeze * 2.1, H, amount * amount * v.strength * (stack ? 3 : 2.7) * Math.min(1, (RANGE - d) / 15));
      const L = this.light[i]; if (L.t < 0 || time.value - L.t > 0.12 || time.value < L.t) { L.t = time.value; this.lightAt(v.x, y + 1.6, v.z, w, L.c, L.d); }
      glow[k].set(L.c.r, L.c.g, L.c.b, 0); side[k].set(L.d.x, L.d.y, L.d.z, 0);
    });
  }
  /** what lights a plume: steam scatters nearly everything it gets, evenly, a quarter of a sphere's worth towards the eye */
  private lightAt(x: number, y: number, z: number, w: Parameters<Steam['update']>[2], out: THREE.Color, dir: THREE.Vector3) {
    const c = new THREE.Color(), add = (r: number, g: number, b: number, dx: number, dy: number, dz: number) => { out.r += r; out.g += g; out.b += b; const l = (r + g + b) / 3; dir.x += dx * l; dir.y += dy * l; dir.z += dz * l; };
    out.copy(w.sky).multiplyScalar(0.62); dir.set(0, 0.25 * (w.sky.r + w.sky.g + w.sky.b), 0);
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
