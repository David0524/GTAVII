/** Food in the game's rooms: when a room is built its dishes load and stand in it, when it goes they go. Engine: three lines in main.ts. */
import * as THREE from 'three/webgpu';
import { FoodSet, updateTogether } from './FoodSet';
import type { DishLight } from './light';
import type { Placed } from './dish';
import { FOOD_BUDGET, FOOD_PLACES, GUEST_BUDGET, ROOM_BUDGET } from './places';
import { Tops } from './tops';
import type { CellOut } from '../interiors/spec';
import type { LightLook, PersonLight } from '../interiors/runtime/peopleLight';
import { skyLight, type OutdoorLight } from './CartFood';

interface Frame { ox: number; oy: number; oz: number; ux: number; uz: number; nx: number; nz: number }
/** a set is loaded when the eye is this near one of its dishes, and let go well beyond (m) */
const LOAD = 22, DROP = 32;
interface Batch { places: readonly Placed[]; set: FoodSet | null; pause: number }
interface Room { at: THREE.Matrix4; inv: THREE.Matrix4; batches: Map<string, Batch>; tops: Tops | null }
export class RoomFood {
  private rooms = new Map<string, Room>(); private staged = new Map<string, Map<string, readonly Placed[]>>(); private v = new THREE.Vector3(); private l: DishLight & Record<string, unknown>;
  constructor(private scene: THREE.Object3D, private lightAt: (x: number, y: number, z: number, out: never) => boolean, blank: () => object, private o: { low?: boolean; /** for pieces held out on the street: the sky, and whether something solid stands between a point and the sun */ sky?: OutdoorLight; shut?: (x: number, y: number, z: number) => boolean; /** how a room's lamps and windows stand at this moment */ look?: (id: string) => LightLook | undefined } = {}) { this.l = blank() as never; }
  /** `cells`: the room just built, for the light on its table tops; must be given while it still holds its arrays (Interiors.onBuilt) */
  shown(id: string, frame: Frame, cells?: CellOut[]) {
    this.hidden(id); const f = frame, at = new THREE.Matrix4().set(f.ux, 0, f.nx, f.ox, 0, 1, 0, f.oy, f.uz, 0, f.nz, f.oz, 0, 0, 0, 1), r: Room = { at, inv: at.clone().invert(), batches: new Map(), tops: cells && this.o.look ? new Tops(cells) : null }; this.rooms.set(id, r);
    for (const [k, places] of Object.entries(FOOD_PLACES)) if (places.length && (k === id || k.startsWith(`${id}#`))) r.batches.set(k.slice(id.length), { places, set: null, pause: 0 }); for (const [k, places] of this.staged.get(id) ?? []) r.batches.set(k, { places, set: null, pause: 0 });
  }
  /** a point of the world in a room's own frame (x, z); null while the room isn't there */
  toRoom(id: string, x: number, z: number): [number, number] | null { const r = this.rooms.get(id); if (!r) return null; this.v.set(x, 0, z).applyMatrix4(r.inv); return [this.v.x, this.v.z]; }
  hidden(id: string) { for (const b of this.rooms.get(id)?.batches.values() ?? []) b.set?.dispose(); this.rooms.delete(id); }
  /**
   * For a scene: puts dishes on a table of a room (metres in the room's own frame, yaw 0 = the eater is at +z), under a name of the caller's.
   * Call again with the next stage's dish ('pie', 'pie_half', 'pie_end') to change the plate; null clears it. May be called before the room exists.
   * A name that begins with # takes the place of the room's own group of that name in places.ts ('#table' at Ma's: her clean plates) until it is cleared.
   * All dishes of one call share a picture sheet (cups and cutlery go with any); use two names for two sheets.
   */
  place(id: string, name: string, places: readonly Placed[] | null) {
    if (!name) throw new Error('food: a scene needs a name'); const m = this.staged.get(id) ?? new Map<string, readonly Placed[]>(); this.staged.set(id, m); const r = this.rooms.get(id), old = r?.batches.get(name);
    if (!places?.length) { m.delete(name); old?.set?.dispose(); r?.batches.delete(name); const own = FOOD_PLACES[id + name]; if (own && r) r.batches.set(name, { places: own, set: null, pause: 0 }); return; }
    m.set(name, places); if (!r) return; r.batches.set(name, { places, set: null, pause: 0 }); if (old?.set) this.fading.push({ set: old.set, room: id, name, left: 5 });   // the old plate stays until the new one is there, 5 s at most
  }
  private fading: { set: FoodSet; room: string; name: string; left: number }[] = [];
  update(dt: number, eye: THREE.Vector3) {
    for (const [id, r] of this.rooms) { const all = ROOM_BUDGET[id], sets: { set: FoodSet; d: number }[] = []; for (const [name, b] of r.batches) {
      const e = this.v.copy(eye).applyMatrix4(r.inv); let d = Infinity; for (const p of b.places) d = Math.min(d, Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z));
      if (!b.set) {
        if (d > LOAD || (b.pause -= dt) > 0) continue; const w = new THREE.Vector3();
        const set = b.set = new FoodSet(b.places, (x, y, z) => { w.set(x, y, z).applyMatrix4(r.at); if (!this.lightAt(w.x, w.y, w.z, this.l as never)) return null; w.set(this.l.dir[0], this.l.dir[1], this.l.dir[2]).transformDirection(r.inv); const l = { fillUp: this.l.fillUp, fillDown: this.l.fillDown, key: this.l.key, dir: [w.x, w.y, w.z] } as PersonLight, look = this.o.look?.(id); return r.tops && look ? r.tops.lift(x, y, z, look, l) : l; }, { ...this.o, budget: FOOD_BUDGET[id + name] ?? (name === 'guests' ? GUEST_BUDGET : undefined) });
        set.object.matrixAutoUpdate = false; set.object.matrix.copy(r.at); set.object.updateMatrixWorld(true); this.scene.add(set.object);
        set.ready.catch((err) => { console.warn('[food]', name, err); if (b.set === set) { set.dispose(); b.set = null; b.pause = 20; } });   // a lost download: try again later, the table stays empty
      } else if (d > DROP) { b.set.dispose(); b.set = null; } else if (all) sets.push({ set: b.set, d }); else b.set.update(dt, eye);
    } if (sets.length) updateTogether(sets, all, dt, eye); }
    for (const h of this.held) if (h.object.visible) h.update(dt, eye);
    this.fading = this.fading.filter((q) => { const b = this.rooms.get(q.room)?.batches.get(q.name); if (b && !b.set?.drawn && (q.left -= dt) > 0) return true; q.set.dispose(); return false; });
  }
  /**
   * A piece in somebody's hand ('fork_held', 'cup_held', 'egg_bite', 'frank_onions'): give it its place in the world every frame with `at`, or null to put it out of sight.
   * Frames of the pieces: docs/food/USE.md. `ready` when it can be shown; `dispose` when the scene is over.
   */
  hold(dish: string) {
    const w = new THREE.Vector3(), inv = new THREE.Matrix4(), set = new FoodSet([{ dish, x: 0, y: 0, z: 0, yaw: 0 }], (x, y, z) => { w.set(x, y, z).applyMatrix4(set.object.matrixWorld); inv.copy(set.object.matrixWorld).invert(); const s = this.o.sky;
      if (!this.lightAt(w.x, w.y, w.z, this.l as never)) { if (!s) return null; const lit = s.sun.intensity > 0.01 && !this.o.shut?.(w.x, w.y, w.z); return skyLight(s, w.copy(s.lightDir).transformDirection(inv), lit, 0.85, 0, { fillUp: [0, 0, 0], fillDown: [0, 0, 0], key: [0, 0, 0], dir: [0, 1, 0] }); }
      w.set(this.l.dir[0], this.l.dir[1], this.l.dir[2]).transformDirection(inv); return { fillUp: this.l.fillUp, fillDown: this.l.fillDown, key: this.l.key, dir: [w.x, w.y, w.z] }; }, { ...this.o, held: true });
    const o = set.object; o.matrixAutoUpdate = false; o.visible = false; this.scene.add(o); const held = { ready: set.ready, at: (m: THREE.Matrix4 | null) => { o.visible = !!m; if (m) { o.matrix.copy(m); o.updateMatrixWorld(true); } }, dispose: () => { this.held.delete(set); set.dispose(); } }; this.held.add(set); return held;
  }
  private held = new Set<FoodSet>();
  get stats() { return [...this.rooms].flatMap(([id, r]) => [...r.batches].map(([name, b]) => ({ id, name, ...(b.set?.stats ?? {}) }))); }
}
