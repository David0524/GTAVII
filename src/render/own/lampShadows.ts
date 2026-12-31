/**
 * Street lamps with shadows: the first part of our own renderer (docs/engine/DESIGN.md, step 1). WebGPU only; ?lamps=old is the way back.
 *
 * Every lamp near the player owns one layer of a depth array, drawn straight down from its head with the casters the sun uses. Houses, posts and
 * street furniture stand still, so a map is drawn once and then only looked over now and then. The nearest lamps get a second layer: a copy of the first
 * with whoever moves drawn over it. A pixel still sums only the four lamps listed for its
 * 8 m cell (lampLight.ts); the lamp table says which map each of them has, so there is one more texture and no more lamps to look at.
 */
import * as THREE from 'three/webgpu';
import { float, samplerComparison, texture, vec4, wgslFn } from 'three/tsl';
import type { Lamp } from '../../world/lampField';
import { nearestLamps } from '../lampSpots';
import { sunShadowLayers } from '../warmup';
import { FAR, NEAR, SPREAD, freeLive, freeSlot, mapCode, nextMap, stepLive, stepMaps, type LiveMap, type MapSlot } from './lampPick';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** `live`: how many of the nearest lamps show people and cars too, `redraw`: how many of those are drawn afresh a frame */
export const LAMP_MAPS = { medium: { maps: 12, size: 512, live: 2, redraw: 1 }, high: { maps: 24, size: 1024, live: 4, redraw: 2 }, ultra: { maps: 28, size: 1024, live: 6, redraw: 3 } } as const;

/**
 * Share of a lamp's light that arrives, 0..1. `code`: lampPick.mapCode. `at`: the point from the head (y negative below it), `n` its normal.
 * The offsets that keep a surface from shading itself are counted in the map's own texels at that distance: 2 along the normal, 1 toward the lamp.
 * First a look at how far before the point the blockers stand: the bowl is some 0.7 m long, so an edge is as sharp as the map allows at a shoe
 * and about 10 cm soft at the end of a person's shadow.
 */
const oneMap = wgslFn(`
fn lampOneMap(t: texture_depth_2d_array, s: sampler_comparison, layer: i32, at0: vec3f, n: vec3f, size: f32) -> f32 {
  let r0 = max(max(abs(at0.x), abs(at0.z)) / ${(SPREAD * 0.985).toFixed(4)}, max(-at0.y, ${(NEAR * 1.02).toFixed(4)}));
  let texel = ${(2 * SPREAD).toFixed(1)} * r0 / size;
  let up = sqrt(max(1.0 - n.y * n.y, 0.0)); // the map looks straight down: level ground has one depth all over and needs no offset (a crate at the curb floated), a wall the most
  let at = at0 + n * (texel * (0.25 + 1.75 * up)) - normalize(at0) * (texel * (0.1 + 0.9 * up));
  let d = max(max(abs(at.x), abs(at.z)) / ${(SPREAD * 0.985).toFixed(4)}, max(-at.y, ${(NEAR * 1.02).toFixed(4)}));
  let uv = vec2f(0.5) + at.xz / (d * ${(2 * SPREAD).toFixed(1)});
  let z = ${(FAR / (FAR - NEAR)).toFixed(7)} - ${((FAR * NEAR) / (FAR - NEAR)).toFixed(7)} / d;
  let look = 0.35 * (d - ${NEAR.toFixed(2)}) / (d * d * ${SPREAD.toFixed(1)});
  var sum = 0.0; var hits = 0.0;
  for (var i = 0; i < 8; i++) {
    let a = 2.39996 * f32(i) + 0.6; let q = uv + vec2f(cos(a), sin(a)) * sqrt((f32(i) + 0.5) / 8.0) * look;
    let c = clamp(vec2i(q * size), vec2i(0), vec2i(i32(size) - 1)); let b = textureLoad(t, c, layer, 0);
    if (b < z) { sum += ${((FAR * NEAR) / (FAR - NEAR)).toFixed(7)} / (${(FAR / (FAR - NEAR)).toFixed(7)} - b); hits += 1.0; }
  }
  if (hits == 0.0) { return textureSampleCompareLevel(t, s, uv, layer, z); }
  let before = sum / hits;
  let wide = clamp(0.35 * (d - before) / (max(before, 0.3) * d * ${(2 * SPREAD).toFixed(1)}), 0.6 / size, 0.03);
  var lit = 0.0;
  for (var i = 0; i < 12; i++) {
    let a = 2.39996 * f32(i); lit += textureSampleCompareLevel(t, s, uv + vec2f(cos(a), sin(a)) * sqrt((f32(i) + 0.5) / 12.0) * wide, layer, z);
  }
  return lit / 12.0;
}`);
/** a lamp's map, and over it, faded in and out by itself, its live map with people and cars; both only while the live one is coming or going */
const seen = wgslFn(`
fn lampSeen(t: texture_depth_2d_array, s: sampler_comparison, code: f32, at0: vec3f, n: vec3f, size: f32, maps: f32) -> f32 {
  if (code < 1.0) { return 1.0; }
  let whole = u32(floor(code)); let live = (whole >> 6u) & 7u; let much = f32(whole >> 9u) / 63.0;
  var lit = 0.0;
  // one call in a loop, not two calls: the compiler works through every copy (loading, December 31)
  for (var k = 0; k < 2; k++) { let w = select(much, 1.0 - much, k == 0); if (w > 0.0) { lit += w * lampOneMap(t, s, select(i32(maps) + i32(live) - 1, i32(whole & 63u) - 1, k == 0), at0, n, size); } }
  return mix(1.0, lit, min(1.0, fract(code) / 0.98));
}`, [oneMap as unknown as Parameters<typeof wgslFn>[1] extends (infer U)[] | undefined ? U : never]);

/** things that throw none in the sun for its cost there, but lie right under a lamp */
const ALSO = new Set(['furniture.bag']);

let live: LampShadows | null = null;
/** the shader's side: how much of lamp (`code` from the lamp table) reaches a point; 1 where there are no maps */
export function lampSeen(code: N, fromHead: N, normal: N): N { return live ? live.seen(code, fromHead, normal) : float(1); }
export const hasLampShadows = () => live !== null;

interface Host { /** the lamp table's free number for a lamp */ setCode(id: number, code: number): void; /** pipelines still being linked: what waits for one is not drawn, and the map would lack it */ linking(): number; /** another number whenever houses or street pieces have come, gone or changed */ version(): number }

export class LampShadows {
  readonly slots: MapSlot[];
  readonly stats = { drawn: 0, live: 0, waiting: 0, bytes: 0 };
  /** what stands still: only these children of the scene are drawn into the maps */
  still: THREE.Object3D[] = [];
  readonly size: number;
  /** frames between two looks at a finished map */
  refresh = 20;
  private maps: THREE.DepthTexture;
  private target: THREE.RenderTarget;
  private cam = new THREE.PerspectiveCamera((2 * Math.atan(SPREAD) * 180) / Math.PI, 1, NEAR, FAR);
  private depthOnly: THREE.NodeMaterial;
  private want: number[] = [];
  private codes = new Map<number, number>();
  private clock = 0;
  private tries = 0;
  private version = -1;
  private frame = 0;
  readonly lives: LiveMap[];

  constructor(private renderer: THREE.WebGPURenderer, private scene: THREE.Scene, private lamps: Lamp[], private host: Host, private conf: { readonly maps: number; readonly size: number; readonly live: number; readonly redraw: number }) {
    const { size, maps, live: near } = conf, count = maps + near; this.size = size;
    this.slots = Array.from({ length: maps }, freeSlot); this.lives = Array.from({ length: near }, freeLive);
    this.maps = new THREE.DepthTexture(size, size, THREE.UnsignedShortType, undefined, undefined, undefined, undefined, undefined, undefined, undefined, count);
    this.maps.name = 'lamp-maps'; this.maps.compareFunction = THREE.LessEqualCompare; (this.maps as N).isArrayTexture = true;
    this.maps.magFilter = this.maps.minFilter = THREE.LinearFilter;
    renderer.initTexture(this.maps);
    this.target = new THREE.RenderTarget(size, size, { format: THREE.RedFormat, generateMipmaps: false });
    this.target.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedShortType);
    this.cam.up.set(0, 0, -1); sunShadowLayers(this.cam.layers, true);
    this.depthOnly = new THREE.NodeMaterial(); this.depthOnly.name = 'lamp-depth'; this.depthOnly.colorNode = vec4(0, 0, 0, 1); (this.depthOnly as N).isShadowPassMaterial = true; this.depthOnly.fog = false; this.depthOnly.blending = THREE.NoBlending;
    this.stats.bytes = size * size * 2 * (count + 1) + size * size;
    live = this;
  }

  seen(code: N, fromHead: N, normal: N): N { const t: N = texture(this.maps); return (seen as N)({ t, s: samplerComparison(t), code, at0: fromHead, n: normal, size: float(this.size), maps: float(this.slots.length) }); }

  /** map number and fade of a lamp for lights that are not in the lamp table (lampSpots.ts) */
  codeOf(id: number) { return this.codes.get(id) ?? 0; }

  /** live switches, for measuring in one page (TIMING). `moving` false: no fresh maps of people and cars, theirs fade out; `enabled` false: no map is drawn at all and no lamp asks for one. Both take effect at the next frame */
  moving = true; enabled = true;

  /** once a frame, before the picture is drawn. `all`: draw every waiting map now (a cut, a new place: nobody sees the wait) */
  update(dt: number, cam: THREE.Vector3, lightsOn: number, all = false) {
    this.frame++;
    if (!this.enabled) { for (const id of this.codes.keys()) this.host.setCode(id, 0); this.codes = new Map(); return; }
    if ((this.clock -= dt) <= 0) { this.clock = 0.25; this.want = lightsOn > 0 ? nearestLamps(this.lamps, cam.x, cam.z, this.slots.length, 120) : []; }
    stepMaps(this.slots, this.want, all ? 100 : dt);
    const v = this.host.version(); if (v !== this.version) { this.version = v; for (const s of this.slots) if (s.drawn) s.stale = true; }
    for (let k = nextMap(this.slots, this.want, this.frame, this.refresh), left = all ? this.slots.length : 1; k >= 0 && left > 0; left--) {
      const s = this.slots[k], first = !s.drawn, before = this.host.linking(); this.draw(this.slots[k].id, k, false); if (first && this.host.linking() > before && this.tries++ < 200) break; // its casters are being linked: once more next frame
      s.drawn = true; s.stale = false; s.age = 0; if (all) s.fade = 1; if (!first) break;
      k = nextMap(this.slots, this.want, 1, 2);
    }
    this.stats.waiting = this.slots.filter((s) => s.id >= 0 && (!s.drawn || s.stale)).length;
    // people and cars: only lamps close enough to tell
    const close = !this.moving ? [] : this.want.filter((id) => { const l = this.lamps[id], dx = l.x - cam.x, dz = l.z - cam.z; return dx * dx + dz * dz < 45 * 45; }).map((id) => this.slots.findIndex((s) => s.id === id && s.drawn)).filter((k) => k >= 0).slice(0, this.lives.length);
    for (const m of this.lives) if (m.of >= 0 && !this.slots[m.of].drawn) { m.of = -1; m.drawn = false; m.fade = 0; } // its lamp's map went to another lamp
    for (const m of stepLive(this.lives, close, all ? this.lives.length : this.conf.redraw, all ? 100 : dt)) { const k = this.lives[m].of; this.draw(this.slots[k].id, k, true, this.slots.length + m); }
    const now = new Map<number, number>(); this.slots.forEach((s, k) => { if (s.id < 0) return; const m = this.lives.findIndex((q) => q.of === k && q.drawn); now.set(s.id, mapCode(k, s.drawn ? s.fade : 0, m, m < 0 ? 0 : this.lives[m].fade)); });
    for (const id of this.codes.keys()) if (!now.has(id)) this.host.setCode(id, 0);
    for (const [id, code] of now) if (this.codes.get(id) !== code) this.host.setCode(id, code);
    this.codes = now;
  }

  /** `movers`: draw what moves over a copy of map `k`, into layer `to`; else what stands still, into `k` itself */
  private draw(id: number, k: number, movers: boolean, to = k) {
    const { renderer: r, scene, cam } = this, l = this.lamps[id], U = THREE.RendererUtils as N; let state: N = {}; // (three's own types for these are behind its code)
    const still = new Set(this.still), hidden: THREE.Object3D[] = []; for (const o of scene.children) if (o.visible && still.has(o) === movers) { o.visible = false; hidden.push(o); }
    if (movers) r.copyTextureToTexture(this.maps, this.target.depthTexture!, new THREE.Box3(new THREE.Vector3(0, 0, k), new THREE.Vector3(this.size, this.size, k + 1)) as N, null);
    cam.position.set(l.x, l.y, l.z); cam.lookAt(l.x, l.y - 1, l.z); cam.updateMatrixWorld(); const auto = scene.matrixWorldAutoUpdate;
    try {
      state = U.resetRendererAndSceneState(r, scene, state);
      scene.overrideMaterial = this.depthOnly; scene.matrixWorldAutoUpdate = false; r.setClearColor(0, 0); r.autoClear = !movers;
      // Both sides of every wall. For shadows three draws a one-sided wall's back; the sun reaches that, a lamp with 24 m does not: the far wall of a
      // tower lies beyond its map, and the light went straight in (found by tools/engine/leaks.js at -869, -1143)
      r.setRenderObjectFunction(((o: THREE.Object3D, s: unknown, c: unknown, g: unknown, m: THREE.Material, ...a: unknown[]) => {
        if (!o.castShadow && !ALSO.has(o.name)) return; const side = m.shadowSide; m.shadowSide = THREE.DoubleSide; try { (r as N).renderObject(o, s, c, g, m, ...a); } finally { m.shadowSide = side; }
      }) as N);
      r.setRenderTarget(this.target); r.render(scene, cam);
    } finally {
      scene.matrixWorldAutoUpdate = auto; for (const o of hidden) o.visible = true;
      U.restoreRendererAndSceneState(r, scene, state);
    }
    r.copyTextureToTexture(this.target.depthTexture!, this.maps, null, new THREE.Vector3(0, 0, to) as N); if (movers) this.stats.live++; else this.stats.drawn++;
  }
}
