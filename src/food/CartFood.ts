/** What the street carts sell, lying on them: goes where the cart goes, lit by the sky and the sun, shaded by the cart's umbrella. The cart itself is vehicles' (src/vehicles/props). */
import * as THREE from 'three/webgpu';
import { FoodSet } from './FoodSet';
import type { DishLight } from './light';
import type { Placed } from './dish';

/** the customer stands at +x of a cart, so a dish is turned a quarter to face him */
const Q = Math.PI / 2, at = (dish: string, x: number, y: number, z: number, turn = 0): Placed => ({ dish, x, y, z, yaw: Q + turn });
/** meters in the cart's own frame (vehicles' vendorModels.ts: customer +x, handle +z, ground 0) */
export const CART_FOOD: Record<string, readonly Placed[]> = {
  cart_hot_dog: [at('well_franks', 0, 0.95, -0.35), at('well_toppings', 0, 0.95, 0.05), at('frank_onions', 0.16, 0.94, 0.30, 0.15), at('frank', 0.02, 0.94, 0.56, -0.2)],
  cart_pretzel: [
    ...[-0.47, -0.30, -0.13].flatMap((z, i) => [-0.19, 0, 0.19].map((x, k) => at('pretzel', x + 0.012 * ((i + k) % 2), 0.87, z, [0.2, -0.35, 0.5, 2.9, 0.1, -0.2, 0.4, 3.3, -0.1][i * 3 + k]))),
    at('pretzel', -0.09, 0.897, -0.39, 1.2), at('pretzel', 0.11, 0.897, -0.37, -0.7), at('pretzel', -0.08, 0.897, -0.21, 0.5), at('pretzel', 0.10, 0.897, -0.20, 2.2),
    ...[0.09, 0.27].flatMap((z, i) => [-0.18, 0, 0.18].map((x, k) => at('knish', x, 0.87, z, [0.1, -0.15, 0.2, -0.1, 0.12, 0.05][i * 3 + k]))),
  ],
  cart_coffee: [at('buttered_roll', 0.02, 0.97, 0.18, 0.05), at('buttered_roll', 0.22, 0.97, 0.18, -0.08), at('buttered_roll', 0.02, 0.97, 0.42, 0.1), at('buttered_roll', 0.22, 0.97, 0.42, 0.02), at('coffee_paper', 0.29, 0.97, -0.12), at('coffee_paper', 0.25, 0.97, -0.24, 1.9), at('coffee_paper', 0.31, 0.97, -0.35, 0.8)],
};

/** clear cases over the food: middle and size (m). The cart's builder makes their steel frames */
const CASES: Record<string, readonly [number, number, number, number, number, number]> = { cart_pretzel: [0, 0.985, -0.05, 0.65, 0.226, 1.05], cart_coffee: [0.12, 1.06, 0.3, 0.4, 0.178, 0.5] };
let pane: THREE.MeshStandardNodeMaterial | null = null;
function caseOf(prop: string) {
  const c = CASES[prop]; if (!c) return null; pane ??= new THREE.MeshStandardNodeMaterial({ name: 'cart_pane', color: 0x0b0d0c, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.10, depthWrite: false });
  const m = new THREE.Mesh(new THREE.BoxGeometry(c[3], c[4], c[5]), pane); m.position.set(c[0], c[1], c[2]); m.name = 'cart_pane'; m.renderOrder = 2; return m;
}

export interface Umbrella { x: number; z: number; top: number; r: number }
/** the game's outdoor light: a sun (or moon) and a sky over a street, in three's units */
export interface OutdoorLight { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; lightDir: THREE.Vector3; state: { night: number } }
/** is the way from (0, y, 0)+p to the sun through the umbrella's cloth? `d` toward the sun, both in the cart's frame */
export function underUmbrella(p: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, u: Umbrella | null) { if (!u || d.y < 0.05) return false; const t = (u.top - 0.3 - p.y) / d.y; return Math.hypot(p.x + d.x * t - u.x, p.z + d.z * t - u.z) < u.r; }

/**
 * The street's light on a piece of food, in three's units: a white card shows light / pi. The sky picture the rest of the street mirrors carries the other 3 tenths of the sky's light
 * (Atmosphere: hemi is 0.7 of it by day). `d`: toward the sun in the piece's own frame; `open`: how much of the sky it sees; `lamp`: a bulb over it after dark.
 */
export function skyLight(s: OutdoorLight, d: { x: number; y: number; z: number }, lit: boolean, open: number, lamp: number, l: DishLight) {
  const k = 1 / Math.PI, sk = s.hemi.intensity * k * (1 / 0.7), H = s.hemi.color, G = s.hemi.groundColor, S = s.sun.color;
  // in the shade the sky's light still has a side: it comes in from the open side. After dark the vendor's bulb hangs over the pans
  const h = [H.r, H.g, H.b], g = [G.r, G.g, G.b], n = [S.r, S.g, S.b], w = [1, 0.72, 0.42]; for (let i = 0; i < 3; i++) { l.fillUp[i] = h[i] * sk * open * (lit ? 1 : 0.7) + w[i] * lamp * 0.25; l.fillDown[i] = g[i] * sk * 0.8 + w[i] * lamp * 0.1; l.key[i] = (lit ? n[i] * s.sun.intensity * k : h[i] * sk * open * 0.45) + w[i] * lamp; }
  if (lit) { l.dir[0] = d.x; l.dir[1] = d.y; l.dir[2] = d.z; } else { const a = lamp > 0.05 ? [-0.2, 0.97, 0.1] : [0.62, 0.74, 0.26]; l.dir[0] = a[0]; l.dir[1] = a[1]; l.dir[2] = a[2]; }
  return l;
}

const LOAD = 14, DROP = 20, CARTS = 2;
interface Cart { prop: string; matrix: THREE.Matrix4; umbrella: Umbrella | null; set: FoodSet | null; pane: THREE.Mesh | null; pause: number; light: DishLight; age: number; d: number }
export class CartFood {
  private carts = new Map<string, Cart>(); private inv = new THREE.Matrix4(); private v = new THREE.Vector3(); private e = new THREE.Vector3();
  /** `shut`: does something solid stand between this point and the sun? */
  constructor(private scene: THREE.Object3D, private sky: OutdoorLight, private shut: (x: number, y: number, z: number) => boolean, private o: { low?: boolean } = {}) {}
  /** every frame for each cart; `on` null: closed, tipped over or gone */
  show(id: string, prop: string, on: THREE.Object3D | null, umbrella: Umbrella | null) {
    const c = this.carts.get(id); if (!on || !CART_FOOD[prop]) { if (c) { this.drop(c); this.carts.delete(id); } return; }
    on.updateWorldMatrix(true, false); if (c) { c.matrix.copy(on.matrixWorld); c.umbrella = umbrella; } else this.carts.set(id, { prop, matrix: on.matrixWorld.clone(), umbrella, set: null, pane: null, pause: 0, age: 9, d: 99, light: { fillUp: [0, 0, 0], fillDown: [0, 0, 0], key: [0, 0, 0], dir: [0, 1, 0] } });
  }
  update(dt: number, eye: THREE.Vector3) {
    for (const c of this.carts.values()) { c.d = this.e.setFromMatrixPosition(c.matrix).setY(eye.y).distanceTo(eye); c.pause -= dt; }
    for (const c of this.carts.values()) {
      let nearer = 0; for (const q of this.carts.values()) if (q.d < c.d) nearer++;
      if (!c.set) {
        if (c.d > LOAD || nearer >= CARTS || c.pause > 0) continue; this.relight(c);
        const set = c.set = new FoodSet(CART_FOOD[c.prop], () => c.light, { ...this.o, outdoors: true }); set.object.name = 'cart_food'; set.object.matrixAutoUpdate = false; if ((c.pane = caseOf(c.prop))) set.object.add(c.pane); this.scene.add(set.object);
        set.ready.catch((err) => { console.warn('[food]', c.prop, err); if (c.set === set) { this.drop(c); c.pause = 20; } });
      } else if (c.d > DROP || nearer >= CARTS + 1) { this.drop(c); continue; }
      if ((c.age += dt) > 0.4) this.relight(c);
      c.set.object.matrix.copy(c.matrix); c.set.object.updateMatrixWorld(true); c.set.update(dt, eye);
    }
  }
  private drop(c: Cart) { c.pane?.geometry.dispose(); c.pane = null; c.set?.dispose(); c.set = null; }
  private relight(c: Cart) {
    c.age = 0; const p = this.v.set(0.1, 1, 0).applyMatrix4(c.matrix), d = this.e.copy(this.sky.lightDir).transformDirection(this.inv.copy(c.matrix).invert()), lit = this.sky.sun.intensity > 0.01 && !underUmbrella({ x: 0.1, y: 1, z: 0 }, d, c.umbrella) && !this.shut(p.x, p.y, p.z);
    skyLight(this.sky, d, lit, c.umbrella ? 0.62 : 0.85, 0.09 * this.sky.state.night, c.light);
  }
  get stats() { return [...this.carts].map(([id, c]) => ({ id, prop: c.prop, d: c.d, light: c.light, ...(c.set?.stats ?? {}) })); }
  dispose() { for (const c of this.carts.values()) this.drop(c); this.carts.clear(); }
}
