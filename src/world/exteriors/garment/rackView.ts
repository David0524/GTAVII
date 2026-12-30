/**
 * Draws what sim's pushboys move through the Garment District (`sim.racks()`, src/sim/freight.ts): dress racks, hand trucks, cloth carts. One mesh
 * a thing, never more than MAX: each kind and look is one shared geometry in the fronts' own plain material ('roofkit'), so nothing new compiles
 * and nothing is built on the street. 'box' and 'flowers' are carried in the arms: crowd's.
 *
 *   const racks = new GarmentRacks(scene, (k) => world.heroes.material(k), heightAt); await racks.ready;   // behind the loading screen
 *   racks.update(sim.racks(), camera.position, dt, sim.tailgates());                                                  // once a frame, after the sim
 */
import * as THREE from 'three/webgpu';
import type { Arrays, MatKey } from '../kit';
import { buildLoad } from './bales';
import { buildClothCart } from './cart';
import { buildDressRack, buildHandTruck } from './goods';

/** one entry of sim.racks(); the list and its entries are reused between frames */
export interface RackEntry { id: number; kind: string; x: number; z: number; yaw: number; ped: number; variant: number }
type Lod = 0 | 1;
const MAX = 20, LOOKS = 4, SHOW = 110, NEAR = 24, NEAR_OFF = 28;
const BUILD: Record<string, (lod: Lod, variant: number) => Arrays> = {
  garment_rack: buildDressRack, cloth_cart: buildClothCart, hand_truck_loaded: (l, v) => buildHandTruck(l, v, true), hand_truck: (l) => buildHandTruck(l, 0, false),
  tailgate_bales: (l, v) => buildLoad(l, v, 'bales'), tailgate_cartons: (l, v) => buildLoad(l, v, 'cartons'),
};
export const DRAWN = Object.keys(BUILD);
interface Shown { mesh: THREE.Mesh; id: number; kind: string; look: number; lod: Lod; x: number; z: number; yaw: number; y: number; pitch: number; seen: number }

export class GarmentRacks {
  readonly root = new THREE.Group();
  readonly ready: Promise<void>;
  private geo = new Map<string, THREE.BufferGeometry>();
  private material: THREE.Material | null = null;
  private shown: Shown[] = [];
  private frame = 0;
  constructor(parent: THREE.Object3D, material: (key: MatKey) => Promise<THREE.Material>, private ground: (x: number, z: number) => number, /** Low: the far versions only */ private far = false) {
    this.root.name = 'garment_racks'; parent.add(this.root);
    for (const kind of DRAWN) for (let v = 0; v < (kind === 'hand_truck' ? 1 : LOOKS); v++) for (const lod of far ? [1] as Lod[] : [0, 1] as Lod[]) this.geo.set(`${kind}${v}${lod}`, geometry(BUILD[kind](lod, v)));
    this.ready = material('roofkit').then((m) => { this.material = m; });
  }
  private shape(s: Shown) { return this.geo.get(`${s.kind}${s.kind === 'hand_truck' ? 0 : s.look}${s.lod}`)!; }

  private loads: RackEntry[] = [];
  /** `gates`: sim.tailgates(), the trucks being unloaded now; their bales or cartons stand behind the tailgate */
  update(racks: readonly RackEntry[], eye: { x: number; z: number }, dt: number, gates: readonly { vehicle: number; x: number; z: number; yaw: number; load: string }[] = []) {
    if (!this.material) return; const f = ++this.frame; this.loads.length = 0;
    for (const g of gates) if (g.load !== 'flowers' && Math.hypot(g.x - eye.x, g.z - eye.z) < SHOW) this.loads.push({ id: -1 - g.vehicle, kind: g.load === 'cartons' ? 'tailgate_cartons' : 'tailgate_bales', x: g.x, z: g.z, yaw: g.yaw, ped: -1, variant: g.vehicle });
    for (const list of [this.loads, racks]) for (const r of list) {
      if (!BUILD[r.kind]) continue; const d = Math.hypot(r.x - eye.x, r.z - eye.z); if (d > SHOW) continue;
      let s = this.shown.find((q) => q.id === r.id && q.seen >= 0);
      const fresh = !s || s.kind !== r.kind || Math.hypot(s.x - r.x, s.z - r.z) > 3; // (a new one, or one that sim put somewhere else)
      if (!s) {
        s = this.shown.find((q) => q.seen < 0);
        if (!s) { if (this.shown.length >= MAX) continue; const mesh = new THREE.Mesh(this.geo.values().next().value!, this.material); mesh.name = 'garment_rack'; mesh.castShadow = mesh.receiveShadow = true; this.root.add(mesh); s = { mesh, id: 0, kind: '', look: 0, lod: 1, x: 0, z: 0, yaw: 0, y: 0, pitch: 0, seen: -1 }; this.shown.push(s); }
      }
      // sim steps 30 times a second: ease over one of its steps, so that the thing rolls with the person pushing it
      const k = fresh ? 1 : 1 - Math.exp(-dt * 30), turn = Math.atan2(Math.sin(r.yaw - s.yaw), Math.cos(r.yaw - s.yaw));
      s.id = r.id; s.kind = r.kind; s.look = ((r.variant % LOOKS) + LOOKS) % LOOKS; s.seen = f; s.x += (r.x - s.x) * k; s.z += (r.z - s.z) * k; s.yaw += turn * k;
      s.lod = this.far || d > (s.lod === 0 && !fresh ? NEAR_OFF : NEAR) ? 1 : 0;
      const g = this.shape(s), m = s.mesh; if (m.geometry !== g) m.geometry = g; m.visible = true;
      // sim's forward is (-sin yaw, -cos yaw), the models' +z; the thing leans with the sidewalk's slope along its length
      const h = 0.6, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), y0 = this.ground(s.x - fx * h, s.z - fz * h), y1 = this.ground(s.x + fx * h, s.z + fz * h);
      const e = fresh ? 1 : 1 - Math.exp(-dt * 12); s.y += ((y0 + y1) / 2 - s.y) * e; s.pitch += (Math.max(-0.16, Math.min(0.16, Math.atan2(y1 - y0, 2 * h))) - s.pitch) * e; // (over a curb it rolls, it doesn't jump)
      m.position.set(s.x, s.y, s.z); m.rotation.set(-s.pitch, s.yaw + Math.PI, 0, 'YXZ');
    }
    for (const s of this.shown) if (s.seen !== f && s.seen >= 0) { s.seen = -1; s.mesh.visible = false; }
  }
  dispose() { this.root.removeFromParent(); for (const g of this.geo.values()) g.dispose(); this.geo.clear(); this.shown.length = 0; }
}
function geometry(a: Arrays): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3)); g.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(a.color, 3));
  g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
