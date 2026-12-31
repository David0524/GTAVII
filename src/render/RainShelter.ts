/**
 * What is over your head (weather, 2026-12-23): the height of the topmost static surface, seen from straight above. The
 * ground stays dry under awnings, marquees and scaffolds, and no drop falls below a roof (so none in a shop seen through
 * its window). Two maps: `roofs` (everything, for the drops) and `canopies` (cut off 9 m up, for the ground: a cornice
 * twenty metres overhead keeps no sidewalk dry, and it must not hide the awning below it either).
 *
 * The maps are 3 x 3 tiles of 64 m that stay put in the world: a tile is drawn once, when the camera first comes near, and
 * again only if the city under it changed. One tile, one map, every few frames at most, so driving fast never
 * redraws the neighbourhood in one go. Nothing is drawn while it is dry.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, abs, float, fract, floor, int, mix, positionWorld, smoothstep, step, texture, uniform, uniformArray, vec2, vec4 } from 'three/tsl';

const TILE = 64, RES = 256, SIDE = 3, SPAN = TILE * SIDE, N = RES * SIDE, TOP = 420, CUT = 9;
/** frames between two tiles: a car at 20 m/s needs six every ~190 frames */
const PACE = 6;
const target = (name: string, n: number, depthBuffer: boolean) => { const t = new THREE.RenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer }); t.texture.name = name; return t; };
const roofs = target('rainRoofs', N, false), canopies = target('rainCanopies', N, false);
const roofMap: any = texture(roofs.texture), canopyMap: any = texture(canopies.texture);
/** which tile each slot holds: x, z tile index, y its base height, w 1 once drawn */
const slots = Array.from({ length: SIDE * SIDE }, () => new THREE.Vector4(1e6, 0, 1e6, 0)), slotU: any = uniformArray(slots, 'vec4');
const baseY = uniform(0);

/** the topmost surface over world xz (absolute height); far below everything where no tile is ready */
const topAt = (map: any, xz: any): any => {
  const t: any = floor(xz.div(TILE)), m: any = t.sub(floor(t.div(SIDE)).mul(SIDE)), s: any = slotU.element(int(m.x.add(m.y.mul(SIDE)).add(0.5)));
  const ok: any = step(abs(s.x.sub(t.x)).add(abs(s.z.sub(t.y))), 0.5).mul(s.w);
  return mix(float(-1e3), map.sample(fract(xz.div(SPAN))).level(0).r.add(s.y), ok);
};
export const roofAt = (xz: any): any => topAt(roofMap, xz);
/** the topmost surface below 9 m: awnings, marquees, scaffolds */
export const canopyAt = (xz: any): any => topAt(canopyMap, xz);
/** 0 open sky .. 1 covered, for a point on the ground. Asked 35 cm to all four sides: a sill or a sign on the wall keeps
 *  nothing dry, an awning does */
export const shelterAt = Fn(([xz, y]: any[]) => {
  const at = (dx: number, dz: number): any => step(y.add(1.6), topAt(canopyMap, xz.add(vec2(dx, dz)))), r = 0.35;
  return smoothstep(0.7, 1, at(r, r).add(at(-r, r)).add(at(r, -r)).add(at(-r, -r)).mul(0.25));
});

export class RainShelter {
  readonly stats = { tiles: 0, lastDraws: 0, maxDraws: 0 };
  private cam = new THREE.OrthographicCamera(-TILE / 2, TILE / 2, TILE / 2, -TILE / 2, 0, TOP + 60);
  private scene = new THREE.Scene();
  private tile = target('rainTile', RES, true);
  private wait = 0; private half: { slot: number; tx: number; tz: number; y: number } | null = null;
  private drawn = slots.map(() => ''); private ready = false;
  constructor(private city: THREE.Object3D, private groundY: (x: number, z: number) => number) {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false, blending: THREE.NoBlending });
    m.fragmentNode = vec4((positionWorld as any).y.sub(baseY), 0, 0, 1) as any;
    this.scene.overrideMaterial = m; this.scene.matrixWorldAutoUpdate = false;
    this.cam.up.set(0, 0, -1);
  }
  /** Per frame while it is wet. `stamp`: what is drawn of the city round a point (World.stamp); a tile is redrawn when its own changes */
  update(renderer: THREE.WebGPURenderer, p: THREE.Vector3, stamp: (x: number, z: number, r: number) => string) {
    if (--this.wait > 0) return;
    if (this.half) { const h = this.half; this.half = null; this.draw(renderer, h.slot, h.tx, h.tz, h.y, canopies, CUT); slots[h.slot].set(h.tx, h.y, h.tz, 1); this.wait = PACE; return; }
    // the nearest tile round the camera that is missing or older than the city
    const cx = Math.floor(p.x / TILE), cz = Math.floor(p.z / TILE), mod = (n: number) => ((n % SIDE) + SIDE) % SIDE;
    let best: { slot: number; tx: number; tz: number; seen: string } | null = null, bd = Infinity;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const tx = cx + dx, tz = cz + dz, slot = mod(tx) + mod(tz) * SIDE, s = slots[slot], here = s.x === tx && s.z === tz && s.w === 1;
      const seen = stamp((tx + 0.5) * TILE, (tz + 0.5) * TILE, TILE / 2);
      if (here && this.drawn[slot] === seen) continue;
      const d = Math.hypot((tx + 0.5) * TILE - p.x, (tz + 0.5) * TILE - p.z) + (here ? 1000 : 0); // missing ones before stale ones
      if (d < bd) { bd = d; best = { slot, tx, tz, seen }; }
    }
    if (!best) { this.wait = PACE; return; }
    const s = slots[best.slot], same = s.x === best.tx && s.z === best.tz && s.w === 1;
    const y = same ? s.y : this.groundY((best.tx + 0.5) * TILE, (best.tz + 0.5) * TILE);
    if (!same) s.w = 0; // open sky until both halves are in
    this.draw(renderer, best.slot, best.tx, best.tz, y, roofs, TOP);
    this.drawn[best.slot] = best.seen; this.half = { ...best, y }; this.wait = PACE;
  }
  /**
   * Absolute heights of the low canopies at three points 25 cm apart round x, z (nothing there: far below everything), or
   * null while the tile is not drawn. Six bytes read back without waiting; ask a few times a second at most (audio).
   */
  async canopyTops(renderer: THREE.WebGPURenderer, x: number, z: number): Promise<number[] | null> {
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), mod = (n: number) => ((n % SIDE) + SIDE) % SIDE, s = slots[mod(tx) + mod(tz) * SIDE];
    if (s.x !== tx || s.z !== tz || s.w !== 1) return null;
    const base = s.y, cell = (v: number) => Math.floor((v / SPAN - Math.floor(v / SPAN)) * N), row = cell(z), gl = !(renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend;
    const px = await renderer.readRenderTargetPixelsAsync(canopies, Math.min(N - 3, Math.max(0, cell(x) - 1)), gl ? N - 1 - row : row, 3, 1) as unknown as Uint16Array;
    return [0, 1, 2].map((i) => THREE.DataUtils.fromHalfFloat(px[i]) + base);
  }
  private draw(renderer: THREE.WebGPURenderer, slot: number, tx: number, tz: number, y: number, into: THREE.RenderTarget, up: number) {
    const x = (tx + 0.5) * TILE, z = (tz + 0.5) * TILE; baseY.value = y;
    if (!this.ready) { this.ready = true; for (const t of [roofs, canopies]) renderer.initRenderTarget(t); }
    this.cam.position.set(x, y + up, z); this.cam.lookAt(x, y, z); this.cam.updateMatrixWorld();
    (this.scene as { children: THREE.Object3D[] }).children = [this.city]; // borrowed: the city keeps its own parent
    const rt = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color() as never) as unknown as THREE.Color, alpha = renderer.getClearAlpha(), glass = renderer.transparent;
    try {
      renderer.transparent = false; // glass, light pools and halos keep nobody dry
      renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(this.tile); renderer.render(this.scene, this.cam);
      this.stats.lastDraws = renderer.info.render.drawCalls;
    } finally { renderer.transparent = glass; renderer.setRenderTarget(rt); renderer.setClearColor(clear, alpha); (this.scene as { children: THREE.Object3D[] }).children = []; }
    const gl = !(renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend; // WebGL keeps render targets bottom-up
    renderer.copyTextureToTexture(this.tile.texture, into.texture, null, new THREE.Vector2((slot % SIDE) * RES, (gl ? SIDE - 1 - Math.floor(slot / SIDE) : Math.floor(slot / SIDE)) * RES) as never);
    this.stats.tiles++;
  }
}
