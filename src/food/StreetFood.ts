/** Food in the shop windows of the street (Ninth Avenue's fishmonger, butcher and baker): the fronts are exteriors', who say where each piece lies; here it is loaded, lit and drawn. */
import * as THREE from 'three/webgpu';
import { FoodSet } from './FoodSet';
import { skyLight, type OutdoorLight } from './CartFood';
import type { DishLight } from './light';
import type { Placed } from './dish';

/** world meters; yaw 0 = the customer stands at +z; tilt = the slab rises away from him (radians) */
export interface StreetPiece { piece: string; x: number; y: number; z: number; yaw: number; tilt: number }
/** a window is loaded when the eye is this near one of its pieces, and let go beyond (m); farther off the front's own flat patches do */
const MIX = [0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1];   // which of two trays, so that no pattern shows
const LOAD = 22, DROP = 28, BUDGET = 14000;
interface Window_ { at: THREE.Vector3; places: Placed[]; set: FoodSet | null; pause: number; age: number; light: DishLight }
export class StreetFood {
  private windows: Window_[] = []; private e = new THREE.Vector3();
  constructor(private scene: THREE.Object3D, private sky: OutdoorLight, private o: { low?: boolean } = {}) {}
  get count() { return this.windows.length; }
  /** pieces that lie close together become one window: one draw. The sausages on their rail count for themselves: over the trays' limit they would lose their links */
  add(pieces: readonly StreetPiece[]) {
    const kinds = new Map<string, StreetPiece[]>(); for (const p of pieces) { const k = p.piece.replace(/_(fish|cuts|links|loaves).*/, (_, w: string) => (w === 'fish' ? ':fish' : w === 'loaves' ? ':bread' : w === 'links' ? ':links' : ':meat')); kinds.set(k, [...(kinds.get(k) ?? []), p]); }
    for (const list of kinds.values()) {
      const at = new THREE.Vector3(); for (const p of list) at.add(this.e.set(p.x, p.y, p.z)); at.divideScalar(list.length); let n = 0;
      this.windows.push({ at, set: null, pause: 0, age: 9, light: { fillUp: [0, 0, 0], fillDown: [0, 0, 0], key: [0, 0, 0], dir: [0, 1, 0] }, places: list.map((p) => ({ dish: /_(fish|cuts)$/.test(p.piece) && MIX[n++ % MIX.length] ? `${p.piece}_b` : p.piece, x: p.x - at.x, y: p.y - at.y, z: p.z - at.z, yaw: p.yaw, tilt: p.tilt })) });
    }
  }
  update(dt: number, eye: THREE.Vector3) {
    for (const w of this.windows) {
      const e = this.e.copy(eye).sub(w.at); let d = Infinity; for (const p of w.places) d = Math.min(d, Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z));
      if (!w.set) {
        if (d > LOAD || (w.pause -= dt) > 0) continue; this.relight(w);
        const set = w.set = new FoodSet(w.places, () => w.light, { ...this.o, outdoors: true, budget: BUDGET }); set.object.name = 'street_food'; set.object.matrixAutoUpdate = false; set.object.matrix.setPosition(w.at); set.object.updateMatrixWorld(true); this.scene.add(set.object);
        set.ready.catch((err) => { console.warn('[food]', 'window', err); if (w.set === set) { set.dispose(); w.set = null; w.pause = 20; } });
      } else if (d > DROP) { w.set.dispose(); w.set = null; } else { if ((w.age += dt) > 0.5) this.relight(w); w.set.update(dt, eye); }
    }
  }
  /** behind the glass, under an awning: never the sun itself, a part of the sky from the street's side, and the shop's white tube overhead */
  private relight(w: Window_) {
    w.age = 0; const y = w.places[0].yaw, l = skyLight(this.sky, { x: 0, y: 1, z: 0 }, false, 0.42, 0, w.light), T = [0.30, 0.31, 0.30]; for (let i = 0; i < 3; i++) { l.fillUp[i] += T[i] * 0.45; l.fillDown[i] += T[i] * 0.16; l.key[i] += T[i] * 0.75; }
    const a = [Math.sin(y) * 0.45, 0.85, Math.cos(y) * 0.45], n = Math.hypot(a[0], a[1], a[2]); l.dir[0] = a[0] / n; l.dir[1] = a[1] / n; l.dir[2] = a[2] / n;
  }
  get stats() { return this.windows.map((w) => ({ at: w.at.toArray(), places: w.places.length, ...(w.set?.stats ?? {}) })); }
  dispose() { for (const w of this.windows) w.set?.dispose(); this.windows = []; }
}
