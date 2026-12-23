/**
 * What is over your head (weather, 2026-12-23): the height of the topmost static surface around the camera, seen from
 * straight above. The ground stays dry under awnings, marquees and scaffolds, and no drop falls below a roof (so none in
 * a shop seen through its window). Drawn only while it is wet, and only when the camera has moved 16 m or the city round
 * it has changed: ~96 m at 0.25 m, one plain material, no cost on the other frames. Two maps: `roofs` (everything, for the
 * drops) and `canopies` (cut off 9 m up, for the ground: a cornice twenty metres overhead keeps no sidewalk dry, and it must
 * not hide the awning below it either).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, float, fract, floor, mix, positionWorld, step, texture, uniform, vec2, vec4 } from 'three/tsl';

const N = 384, SPAN = 96, TOP = 420;
const CUT = 9;
const heightMap = (name: string) => { const t = new THREE.RenderTarget(N, N, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.texture.name = name; return t; };
const roofs = heightMap('rainRoofs'), canopies = heightMap('rainCanopies');
const origin = uniform(new THREE.Vector2(1e6, 1e6)), baseY = uniform(0), roofMap: any = texture(roofs.texture), canopyMap: any = texture(canopies.texture);

/** the topmost surface over world xz (absolute height); far below everything outside the map */
const topAt = (map: any, xz: any): any => {
  const uv: any = xz.sub(origin).div(SPAN), inside: any = step(0, uv.x).mul(step(uv.x, 1)).mul(step(0, uv.y)).mul(step(uv.y, 1));
  return mix(float(-1e3), map.sample(uv).level(0).r.add(baseY), inside);
};
export const roofAt = (xz: any): any => topAt(roofMap, xz);
/** the topmost surface below 9 m: awnings, marquees, scaffolds */
export const canopyAt = (xz: any): any => topAt(canopyMap, xz);
/** 0 open sky .. 1 covered, for a point on the ground; soft over one texel */
export const shelterAt = Fn(([xz, y]: any[]) => {
  const q: any = xz.sub(origin).div(SPAN / N).sub(0.5), f: any = fract(q), c: any = floor(q).add(0.5);
  const at = (dx: number, dz: number): any => step(y.add(1.6), topAt(canopyMap, c.add(vec2(dx, dz)).mul(SPAN / N).add(origin)));
  return mix(mix(at(0, 0), at(1, 0), f.x), mix(at(0, 1), at(1, 1), f.x), f.y);
});

export class RainShelter {
  readonly stats = { refreshes: 0, draws: 0 };
  private cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, TOP + 60);
  private scene = new THREE.Scene();
  private at = new THREE.Vector3(1e9, 0, 0); private seen = ''; private again = 0;
  constructor(private city: THREE.Object3D) {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false, blending: THREE.NoBlending });
    m.fragmentNode = vec4((positionWorld as any).y.sub(baseY), 0, 0, 1) as any;
    this.scene.overrideMaterial = m; this.scene.matrixWorldAutoUpdate = false;
    this.cam.up.set(0, 0, -1);
  }
  /** `version` changes when the city round the camera does (chunks in, a hero building installed) */
  update(renderer: THREE.WebGPURenderer, p: THREE.Vector3, groundY: number, version: string) {
    const still = Math.max(Math.abs(p.x - this.at.x), Math.abs(p.z - this.at.z)) < 16 && version === this.seen;
    // once more a second after a change: a new building's program may not have been linked the first time
    if (still && (this.again === 0 || --this.again > 0)) return;
    if (!still) this.again = 60;
    const t = SPAN / N, x = Math.round(p.x / t) * t, z = Math.round(p.z / t) * t;
    this.at.set(x, 0, z); this.seen = version;
    origin.value.set(x - SPAN / 2, z - SPAN / 2); baseY.value = groundY;
    (this.scene as { children: THREE.Object3D[] }).children = [this.city]; // borrowed: the city keeps its own parent
    const rt = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color() as never) as unknown as THREE.Color, alpha = renderer.getClearAlpha(), glass = renderer.transparent, d0 = renderer.info.render.drawCalls;
    try {
      renderer.transparent = false; // glass, light pools and halos keep nobody dry
      renderer.setClearColor(0x000000, 1);       for (const [t, up] of [[roofs, TOP], [canopies, CUT]] as const) {
        this.cam.position.set(x, groundY + up, z); this.cam.lookAt(x, groundY, z); this.cam.updateMatrixWorld();
        renderer.setRenderTarget(t); renderer.render(this.scene, this.cam);
      }
    } finally { renderer.transparent = glass; renderer.setRenderTarget(rt); renderer.setClearColor(clear, alpha); (this.scene as { children: THREE.Object3D[] }).children = []; }
    this.stats.refreshes++; this.stats.draws = renderer.info.render.drawCalls - d0;
  }
}
