/**
 * Cascaded sun shadows with cached far cascades (RENDER_TARGET_GTA6 row 1; Spawn 7's "cascades remade only where
 * something moved").
 *
 * three's CSMShadowNode fits every cascade to the view frustum and re-renders all of them every frame. Here the near
 * cascade (characters, cars, everything that moves up close) still does that. The far cascades (whole blocks, towers'
 * long shadows down the cross streets) are instead squares centred on the camera position, so turning the camera
 * never invalidates them. A far cascade re-renders only when:
 *   - the camera has moved a quarter of its half-width from where it was rendered, or
 *   - the light has turned more than ~0.15° (the sun moves ~0.25°/min, so about once every 40 game-seconds), or
 *   - invalidate() was called (time skip, interior exit, teleport), or
 *   - it is older than `maxAgeFrames` × its index (streaming fills the city in behind a still camera; doors, cars and
 *     trees change). Ages are staggered so two cached cascades never re-render in the same frame.
 * Between refreshes the cascade's light camera stays frozen, so the cached map stays registered to the world.
 *
 * The cost is resolution: a far square is ~1.6x wider than the frustum fit. That only shows on the far cascades,
 * where texels are already large.
 */
import * as THREE from 'three/webgpu';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { SHADOW_NEAR_LAYER, SHADOW_FAR_LAYER, sunShadowLayers } from './warmup';

const _dir = new THREE.Vector3();

export class CachedCSM extends CSMShadowNode {
  /** cascades with index >= this are cached */
  cachedFrom = 1;
  /** a cached cascade i re-renders at least every maxAgeFrames × i frames (cascade 1: ~0.5 s, cascade 2: ~1 s at 60 Hz) */
  maxAgeFrames = 30;
  /** refresh counters (perf overlay / smoke) */
  readonly stats = { refreshes: 0, frames: 0 };
  private cascadeCache: { x: number; z: number; dir: THREE.Vector3; pos: THREE.Vector3; tgt: THREE.Vector3; valid: boolean; age: number }[] = [];

  /** a filter for each cascade in place of three's five taps (own/sunSoft.ts); set before the first lit material is compiled */
  filter: ((i: number) => { node: unknown; /** right after cascade i's map is drawn */ drawn(renderer: unknown, depth: THREE.DepthTexture, size: number, across: number): void }) | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  _init(builder: any) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (CSMShadowNode.prototype as any)._init.call(this, builder);
    if (this.filter) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const self = this as any; (self.lights as THREE.DirectionalLight[]).forEach((l, i) => {
        const f = this.filter!(i), node = self._shadowNodes[i], update = node.updateShadow, c = l.shadow.camera as THREE.OrthographicCamera; (l.shadow as unknown as { filterNode: unknown }).filterNode = f.node;
        node.updateShadow = function (frame: { renderer: unknown }) { update.call(this, frame); f.drawn(frame.renderer, this.shadowMap.depthTexture, l.shadow.mapSize.width, c.right - c.left); };
      });
    }
  }

  /** Force the far cascades to re-render next frame (time skip, teleport, interior exit). */
  invalidate() { for (const c of this.cascadeCache) if (c) c.valid = false; } // sparse: cascade 0 is never cached

  private held: { auto: boolean; need: boolean }[] | null = null; private near = [0, 0, 0];
  /** Keeps every map as it is while another camera draws (own/mirrors.ts). The nearest cascade holds only what the player sees: meanwhile the next one stands in for it */
  hold(on: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const s = this as any, L = s.lights as THREE.DirectionalLight[], c = s._cascades as THREE.Vector2[]; if (!L?.length || on === !!this.held) return;
    if (on) { this.held = L.map((l) => ({ auto: l.shadow.autoUpdate, need: l.shadow.needsUpdate })); for (const l of L) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = false; } if (c.length > 1) { this.near = [c[0].x, c[0].y, c[1].x]; c[0].set(-9, -8); c[1].x = 0; } }
    else { L.forEach((l, i) => { l.shadow.autoUpdate = this.held![i].auto; l.shadow.needsUpdate = this.held![i].need; }); if (c.length > 1) { c[0].set(this.near[0], this.near[1]); c[1].x = this.near[2]; } this.held = null; }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  override updateBefore(builder: any): boolean | undefined {
    if (this.held) return undefined;
    super.updateBefore(builder); // places every cascade to the frustum (the near one keeps this)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const self = this as any;
    const cam: THREE.Camera | null = self.camera, light: THREE.DirectionalLight = self.light;
    if (!cam || !self.lights?.length) return undefined;
    // every cascade sees layer 0 and the shadow-only layer from its first frame (vehicles' LOD2 casters rely on it), the nearest one the
    // detailed casters and the rest their stand-ins
    (self.lights as THREE.DirectionalLight[]).forEach((l, i) => { const cl = l.shadow.camera.layers; if (!cl.isEnabled(i ? SHADOW_FAR_LAYER : SHADOW_NEAR_LAYER)) sunShadowLayers(cl, i === 0); });
    // what keeps a lit face from striping itself, both parts measured in each cascade's own texels: along the face's normal, and toward the light. They
    // were 0.6 m and, scaled by the light camera's depth, another 0.5 m near by and 3 m far out: whatever is lower cast no shadow on the ground, so
    // cars, people and curbs hovered in full sun. Below 2 and 1 a fine grid shows on skin and cloth in the sun (look critic, 2026-12-25)
    for (const l of self.lights as THREE.DirectionalLight[]) {
      const c = l.shadow.camera as THREE.OrthographicCamera, texel = (c.right - c.left) / l.shadow.mapSize.width;
      l.shadow.normalBias = 2 * texel; l.shadow.bias = -texel / (c.far - c.near);
    }
    this.stats.frames++;
    const far = Math.min((cam as THREE.PerspectiveCamera).far ?? this.maxFar, this.maxFar);
    _dir.subVectors(light.target.position, light.position).normalize();
    const cp = cam.position;
    for (let i = this.cachedFrom; i < self.lights.length; i++) {
      const lw: THREE.DirectionalLight = self.lights[i];
      const sh = lw.shadow, sc = sh.camera as THREE.OrthographicCamera;
      sh.autoUpdate = false;
      // half-width: the cascade's far distance with a margin for the frustum's corners and the drift allowed before a refresh
      const half = this.breaks[i] * far * 1.3;
      const c = (this.cascadeCache[i] ??= { x: NaN, z: NaN, dir: new THREE.Vector3(), pos: new THREE.Vector3(), tgt: new THREE.Vector3(), valid: false, age: 0 });
      const moved = Math.hypot(cp.x - c.x, cp.z - c.z) > half * 0.25;
      const turned = c.dir.angleTo(_dir) > 0.0026;
      c.age++;
      // stale: staggered by index so cascades 1 and 2 don't land on the same frame
      const stale = c.age >= this.maxAgeFrames * i && (this.stats.frames + i) % 2 === 0;
      if (!c.valid || moved || turned || stale || sc.right !== half) {
        c.age = 0;
        // depth: from the light (margin + half behind the centre) to past the square's far edge at a grazing sun
        sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = this.lightMargin + half * 3; sc.updateProjectionMatrix();
        const texel = (2 * half) / sh.mapSize.width;
        const x = Math.round(cp.x / texel) * texel, z = Math.round(cp.z / texel) * texel;
        c.tgt.set(x, cp.y, z);
        c.pos.copy(c.tgt).addScaledVector(_dir, -this.lightMargin - half);
        c.x = cp.x; c.z = cp.z; c.dir.copy(_dir); c.valid = true;
        sh.needsUpdate = true; this.stats.refreshes++;
      }
      lw.position.copy(c.pos); lw.target.position.copy(c.tgt).add(_dir);
      lw.updateMatrixWorld(); lw.target.updateMatrixWorld();
    }
    return undefined;
  }
}
