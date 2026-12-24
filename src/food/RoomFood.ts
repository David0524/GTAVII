/** Food in the game's rooms: when a room is built its dishes load and stand in it, when it goes they go. Engine: three lines in main.ts. */
import * as THREE from 'three/webgpu';
import { FoodSet } from './FoodSet';
import type { DishLight } from './light';
import { FOOD_PLACES } from './places';

interface Frame { ox: number; oy: number; oz: number; ux: number; uz: number; nx: number; nz: number }
/** a set is loaded when the eye is this near one of its dishes, and let go well beyond (m) */
const LOAD = 22, DROP = 32;
export class RoomFood {
  private rooms = new Map<string, { at: THREE.Matrix4; inv: THREE.Matrix4; set: FoodSet | null; pause: number }>(); private v = new THREE.Vector3(); private l: DishLight & Record<string, unknown>;
  constructor(private scene: THREE.Object3D, private lightAt: (x: number, y: number, z: number, out: never) => boolean, blank: () => object, private o: { low?: boolean } = {}) { this.l = blank() as never; }
  shown(id: string, frame: Frame) {
    this.hidden(id); if (!FOOD_PLACES[id]?.length) return; const f = frame, at = new THREE.Matrix4().set(f.ux, 0, f.nx, f.ox, 0, 1, 0, f.oy, f.uz, 0, f.nz, f.oz, 0, 0, 0, 1); this.rooms.set(id, { at, inv: at.clone().invert(), set: null, pause: 0 });
  }
  hidden(id: string) { this.rooms.get(id)?.set?.dispose(); this.rooms.delete(id); }
  update(dt: number, eye: THREE.Vector3) {
    for (const [id, r] of this.rooms) {
      const e = this.v.copy(eye).applyMatrix4(r.inv), places = FOOD_PLACES[id]; let d = Infinity; for (const p of places) d = Math.min(d, Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z));
      if (!r.set) {
        if (d > LOAD || (r.pause -= dt) > 0) continue; const w = new THREE.Vector3();
        const set = r.set = new FoodSet(places, (x, y, z) => { w.set(x, y, z).applyMatrix4(r.at); if (!this.lightAt(w.x, w.y, w.z, this.l as never)) return null; w.set(this.l.dir[0], this.l.dir[1], this.l.dir[2]).transformDirection(r.inv); return { fillUp: this.l.fillUp, fillDown: this.l.fillDown, key: this.l.key, dir: [w.x, w.y, w.z] }; }, this.o);
        set.object.matrixAutoUpdate = false; set.object.matrix.copy(r.at); set.object.updateMatrixWorld(true); this.scene.add(set.object);
        set.ready.catch((err) => { console.warn('[food]', id, err); if (r.set === set) { set.dispose(); r.set = null; r.pause = 20; } });   // a lost download: try again later, the plate stays empty
      } else if (d > DROP) { r.set.dispose(); r.set = null; } else r.set.update(dt, eye);
    }
  }
  get stats() { return [...this.rooms].map(([id, r]) => ({ id, ...(r.set?.stats ?? {}) })); }
}
