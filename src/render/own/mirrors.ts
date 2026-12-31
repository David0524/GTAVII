/**
 * What panes, paint and chrome mirror: the real street, taken from up to six points round the camera (docs/engine/STEP3.md). Each point is drawn as six small pictures in
 * the scene pass's own format, so that no material has to be compiled again, one picture every few frames, without people and cars; folded into one flat texture with four
 * levels of softness. Taken again when the light changes. WebGPU, Medium and up; elsewhere streetMirror gives 0 and reads nothing.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, attributeArray, float, sampler, screenCoordinate, texture, uniform, vec2, vec4, wgslFn } from 'three/tsl';
import { hasShopLight } from './shopLight';
import { MIRROR_ATLAS, MIRROR_BLOCK, MIRROR_COLUMNS, MIRROR_LEVELS, MIRROR_POINTS, MIRROR_SIZE, boxFrom, openAllRound, wanted } from './mirrorMap';
import { MIRROR_FOLD, MIRROR_LOOK, MIRROR_READ, MIRROR_SOFT, MIRROR_TAKE, MIRROR_UNFOLD } from './mirrorWgsl';

type N = any;
const fold = wgslFn(MIRROR_FOLD), unfold = wgslFn(MIRROR_UNFOLD), take = wgslFn(MIRROR_TAKE, [unfold] as any), soften = wgslFn(MIRROR_SOFT, [unfold, fold] as any), look = wgslFn(MIRROR_LOOK, [fold, wgslFn(MIRROR_READ)] as any);
let live: Mirrors | null = null;
export const hasStreetMirror = () => live !== null;
/** paint and chrome were set up for the painted panorama, which is about half as bright as the real street by day */
export const PAINT_MIRROR = 0.5;
/** for car paint: it has 15 textures of its own, and the shop light takes the sixteenth */
export const paintMirror = () => live !== null && !hasShopLight();
/** the street's radiance (scene units, before exposure) along `dir` from the world position P, softness 0 to 3; a: how valid, 0 without */
export const streetMirror = (dir: N, P: N, soft: N = float(0)): N => (live ? live.at(dir, P, soft) : vec4(0));

/** what the class needs from the game */
export interface MirrorHost {
  /** the scene pass's target and settings: PostFX */ pass: () => { renderTarget: THREE.RenderTarget; mrt: unknown; context: unknown } | null;
  /** free way from a point along a level direction, m */ free: (x: number, y: number, z: number, dx: number, dz: number, most: number) => number;
  ground: (x: number, z: number) => number; /** what must not be in the picture: people, cars, rain */ hide: () => (THREE.Object3D | null | undefined)[];
  /** nothing being built or linked near the camera */ calm: () => boolean; /** a number that changes when the light has changed enough to take all again */ light: () => number;
  /** holds shadow maps still while a small picture is drawn */ hold: (on: boolean) => void;
}
interface Slot { id: number; fade: number; ready: boolean; light: number; x: number; y: number; z: number; box: [number, number, number, number] }
const FACES: [THREE.Vector3, THREE.Vector3][] = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]].map((d) => [new THREE.Vector3(...d), d[1] ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)]), CONES = [0, 0.05, 0.14, 0.35];

export class Mirrors {
  private atlas = this.target(...MIRROR_ATLAS); private steps = MIRROR_LEVELS.map((l) => this.target(l[2], l[2])); private face: THREE.RenderTarget | null = null;
  private data = new Float32Array(MIRROR_POINTS * 8); private buffer: N = (attributeArray as N)(this.data, 'vec4').toReadOnly();
  private slots: Slot[] = Array.from({ length: MIRROR_POINTS }, () => ({ id: -1, fade: 0, ready: false, light: NaN, x: 0, y: 0, z: 0, box: [0, 0, 0, 0] }));
  private cam = new THREE.PerspectiveCamera(92, 1, 0.3, 1500); private job: { slot: number; face: number } | null = null; private wait = 0; private crossings = new Set<number>(); private quiet = 0; private clock = 0; private want: number[] = [];
  private quad = new THREE.QuadMesh(new THREE.NodeMaterial()); private look = uniform(new THREE.Matrix4()); private takeMat: THREE.NodeMaterial | null = null; private softMats: THREE.NodeMaterial[] = []; private copyMats: THREE.NodeMaterial[] = []; private corner = uniform(new THREE.Vector2());
  /** frames between two small pictures */ every = 8; private last = { x: 0, z: 0, speed: 0 }; /** live switch: false draws no more and gives 0 */ enabled = true;
  readonly stats = { pictures: 0, points: 0, ms: 0, worst: 0, mb: (MIRROR_ATLAS[0] * MIRROR_ATLAS[1] * 8 + MIRROR_SIZE * MIRROR_SIZE * 8 * 1.33) / 1048576 };
  constructor(private renderer: THREE.WebGPURenderer, private scene: THREE.Scene, private points: readonly { x: number; z: number }[], private host: MirrorHost) { live = this; this.atlas.texture.name = 'own:mirrors'; }
  private target(w: number, h: number) { const t = new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, samples: 0, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false }); return t; }
  at(dir: N, P: N, soft: N): N { const t: N = texture(this.atlas.texture); return (look as N)({ t, s: sampler(t), P, r: dir, soft, M: this.buffer }); }
  /** the whole atlas as half floats, to look at (tools/engine) */ async read() { return (this.renderer as N).readRenderTargetPixelsAsync(this.atlas, 0, 0, MIRROR_ATLAS[0], MIRROR_ATLAS[1]); }
  get settled() { return this.want.length > 0 && !this.job && this.want.every((id) => this.slots.some((s) => s.id === id && s.ready && s.fade >= 1 && s.light === this.host.light())); }

  update(dt: number, x: number, z: number) {
    if (dt > 0) { const v = Math.hypot(x - this.last.x, z - this.last.z) / dt; this.last = { x, z, speed: this.last.speed + (Math.min(v, 60) - this.last.speed) * Math.min(1, dt * 2) }; }
    const L = this.host.light(); if ((this.clock -= dt) <= 0 || !this.want.length) { this.clock = 0.5; this.want = wanted(this.points, x, z, MIRROR_POINTS, 110, this.crossings); }
    for (const s of this.slots) { const keep = s.id >= 0 && this.want.includes(s.id); s.fade = keep && s.ready ? Math.min(1, s.fade + dt * 1.2) : Math.max(0, s.fade - dt * 1.2); if (!keep && s.fade <= 0) { s.id = -1; s.ready = false; } }
    this.slots.forEach((s, k) => { this.data.set([s.x, s.y, s.z, this.enabled && s.ready ? s.fade * s.fade * (3 - 2 * s.fade) : 0], k * 4); this.data.set(s.box, (MIRROR_POINTS + k) * 4); }); this.buffer.value.needsUpdate = true;
    this.quiet = this.host.calm() ? this.quiet + 1 : 0; if (!this.enabled || this.quiet < 12 /* the first frames look calm too: nothing asked for yet */ || this.last.speed > 9 /* nobody reads a pane at speed, and a stutter is felt */ || --this.wait > 0) return;
    if (this.job && !this.want.includes(this.slots[this.job.slot].id)) this.job = null;
    if (!this.job) {
      const id = this.want.find((q) => !this.slots.some((s) => s.id === q)); let k = -1;
      if (id !== undefined && (k = this.slots.findIndex((s) => s.id < 0)) >= 0) { const p = this.points[id], y = this.host.ground(p.x, p.z), rays = (dx: number, dz: number) => [-9, -4.5, 0, 4.5, 9].map((o) => this.host.free(p.x + dz * o, y + 7, p.z + dx * o, dx, dz, 120)); const box = boxFrom(p.x, p.z, [rays(-1, 0), rays(1, 0), rays(0, -1), rays(0, 1)]); if (openAllRound(p.x, p.z, box)) { this.crossings.add(id); this.clock = 0; return; }
        this.slots[k] = { id, fade: 0, ready: false, light: NaN, x: p.x, y: y + 5, z: p.z, box }; }
      else k = this.want.map((q) => this.slots.findIndex((s) => s.id === q)).find((q) => q >= 0 && this.slots[q].light !== L) ?? -1; // the light has changed: nearest first
      if (k < 0) return; this.job = { slot: k, face: 0 }; this.slots[k].light = L;
    }
    const pass = this.host.pass(); if (!pass) return; const t0 = performance.now(); this.wait = this.every;
    this.draw(pass, this.job.slot, this.job.face); if (++this.job.face === 6) { this.finish(this.job.slot); this.slots[this.job.slot].ready = true; this.job = null; this.stats.points++; }
    this.stats.pictures++; this.stats.ms = performance.now() - t0; if (this.stats.pictures > 12) this.stats.worst = Math.max(this.stats.worst, this.stats.ms);
  }

  private draw(pass: NonNullable<ReturnType<MirrorHost['pass']>>, k: number, f: number) {
    const r = this.renderer as N, s = this.slots[k], cam = this.cam, n = 288;
    if (!this.face) { this.face = pass.renderTarget.clone(); this.face.samples = pass.renderTarget.samples; this.face.setSize(n, n); }
    cam.position.set(s.x, s.y, s.z); cam.up.copy(FACES[f][1]); cam.lookAt(s.x + FACES[f][0].x, s.y + FACES[f][0].y, s.z + FACES[f][0].z); cam.updateMatrixWorld();
    const hidden = this.host.hide().filter((o): o is THREE.Object3D => !!o?.visible), auto = this.scene.matrixWorldAutoUpdate, rt = r.getRenderTarget(), mrt = r.getMRT(), ctx = r.contextNode, clear = r.autoClear; for (const o of hidden) o.visible = false;
    try { this.host.hold(true); this.scene.matrixWorldAutoUpdate = false; r.setRenderTarget(this.face); r.setMRT(pass.mrt ?? null); if (pass.context) r.contextNode = pass.context; r.autoClear = true; r.render(this.scene, cam); }
    finally { this.host.hold(false); this.scene.matrixWorldAutoUpdate = auto; r.setMRT(mrt); r.contextNode = ctx; r.autoClear = clear; r.setRenderTarget(rt); for (const o of hidden) o.visible = true; }
    // into the unfolded square, where this camera looks
    if (!this.takeMat) { const t: N = texture(this.face.texture), m = (this.takeMat = new THREE.NodeMaterial()); const v: N = (take as N)({ t, s: sampler(t), px: (screenCoordinate as N).xy, look: this.look, size: float(MIRROR_SIZE), most: float(40) }); m.fragmentNode = Fn(() => { const c: N = v.toVar(); c.a.lessThan(0.5).discard(); return c; })(); m.depthTest = m.depthWrite = false; }
    const turn = new THREE.Matrix4().extractRotation(cam.matrixWorldInverse); (this.look.value as THREE.Matrix4).multiplyMatrices(cam.projectionMatrix, turn); this.blit(this.takeMat, this.steps[0]);
  }
  private blit(m: THREE.NodeMaterial, to: THREE.RenderTarget) { const r = this.renderer as N, rt = r.getRenderTarget(), mrt = r.getMRT(), clear = r.autoClear; try { r.setMRT(null); r.setRenderTarget(to); r.autoClear = false; this.quad.material = m; this.quad.render(r); } finally { r.setRenderTarget(rt); r.setMRT(mrt); r.autoClear = clear; } }
  private finish(k: number) {
    const o = [(k % MIRROR_COLUMNS) * MIRROR_BLOCK[0], Math.floor(k / MIRROR_COLUMNS) * MIRROR_BLOCK[1]];
    MIRROR_LEVELS.forEach((l, i) => {
      if (i) { const m = (this.softMats[i] ??= (() => { const t: N = texture(this.steps[i - 1].texture), q = new THREE.NodeMaterial(); q.fragmentNode = (soften as N)({ t, s: sampler(t), px: (screenCoordinate as N).xy, size: float(l[2]), from0: float(MIRROR_LEVELS[i - 1][2]), cone: float(CONES[i]) }); q.depthTest = q.depthWrite = false; return q; })()); this.blit(m, this.steps[i]); }
      const c = (this.copyMats[i] ??= (() => { const q = new THREE.NodeMaterial(); q.fragmentNode = (texture as N)(this.steps[i].texture, (screenCoordinate as N).xy.sub(this.corner).div(vec2(l[2], l[2]))).level(0); q.depthTest = q.depthWrite = false; return q; })());
      this.corner.value.set(o[0] + l[0], o[1] + l[1]); this.atlas.viewport.set(o[0] + l[0], o[1] + l[1], l[2], l[2]); this.atlas.scissor.copy(this.atlas.viewport); this.atlas.scissorTest = true; this.blit(c, this.atlas);
    });
  }
}
