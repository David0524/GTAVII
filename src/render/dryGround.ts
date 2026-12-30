/**
 * Two versions of the street's own material (weather, 2026-12-25): the dry one has no water in its shader at all, the wet one is
 * the same ground with rain (GroundMaterial.ts). On a dry day the rain costs the street nothing.
 *
 * The change needs no hitch and leaves no hole: the other version is drawn once behind the title card (or, without that, compiled
 * off the frame as soon as the sky closes, before the first drop), and only when it is ready the chunks change over, a few a frame. At that moment the wet
 * version still draws a dry street, so nobody sees it. ?dryground=0: the wet version always.
 */
import * as THREE from 'three/webgpu';

export class DryGround {
  readonly stats = { swaps: 0, compiles: 0 };
  /** what a chunk made now gets */
  now: THREE.Material;
  private ready = new Set<THREE.Material>();
  private busy = false;
  private todo: THREE.Mesh[] = [];
  private stand = new THREE.Group();
  constructor(readonly dry: THREE.Material, readonly wet: THREE.Material, private enabled = true) { this.now = wet; this.stand.name = 'ground:standin'; }

  /** `compile`: builds an object's programs for the frame's own render context, away from the frame */
  update(root: THREE.Object3D, scene: THREE.Scene, wet: number, overcast: number, start: boolean, compile: (o: THREE.Object3D) => Promise<unknown>): void {
    if (!this.enabled) return;
    const want = wet > 0 ? this.wet : this.dry;
    if (start) { if (this.now !== want) { this.now = want; for (const m of this.meshes(root)) m.material = want; } this.ready.add(want); return; }
    for (let n = 0; n < 6 && this.todo.length; n++) { const m = this.todo.pop()!; m.material = this.now; }
    const next = want !== this.now ? want : overcast > 0.2 ? this.wet : null; // (rain never comes out of a clear sky)
    if (next && !this.ready.has(next)) { this.prepare(next, root, scene, compile); return; }
    if (want !== this.now && !this.todo.length) { this.now = want; this.todo = this.meshes(root).filter((m) => m.material !== want); this.stats.swaps++; }
  }
  private meshes(root: THREE.Object3D): THREE.Mesh[] {
    const out: THREE.Mesh[] = []; root.traverse((o) => { const m = o as THREE.Mesh; if (m.material === this.dry || m.material === this.wet) out.push(m); }); return out;
  }
  /** for the warm pass behind the title card (warmup.ts): the version that is not out is drawn once there, where a driver may take its time */
  warm(group: THREE.Group, root: THREE.Object3D, scene: THREE.Scene): (() => void) | void {
    const other = this.now === this.dry ? this.wet : this.dry; if (!this.enabled || this.ready.has(other)) return;
    const g = this.standIns(other, root); if (!g) return;
    group.add(g); return () => { this.keep(g, scene); this.ready.add(other); };
  }
  private keep(g: THREE.Group, scene: THREE.Scene) { g.visible = false; this.stand.add(g); if (!this.stand.parent) scene.add(this.stand); }
  /** one triangle for each layout the ground comes in; they stay in the scene, undrawn, so that the programs are kept */
  private standIns(mat: THREE.Material, root: THREE.Object3D): THREE.Group | null {
    const kinds = new Map<string, THREE.Mesh>(); for (const m of this.meshes(root)) { const k = Object.keys(m.geometry.attributes).join() + m.receiveShadow; if (!kinds.has(k)) kinds.set(k, m); }
    if (!kinds.size) return null;
    const g = new THREE.Group();
    for (const m of kinds.values()) {
      const geo = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(m.geometry.attributes) as [string, THREE.BufferAttribute][]) geo.setAttribute(k, new THREE.BufferAttribute(new (a.array.constructor as Float32ArrayConstructor)(a.itemSize * 3), a.itemSize, a.normalized));
      if (m.geometry.index) geo.setIndex(new THREE.BufferAttribute(new (m.geometry.index.array.constructor as Uint32ArrayConstructor)([0, 1, 2]), 1));
      const s = new THREE.Mesh(geo, mat); s.name = m.name; s.receiveShadow = m.receiveShadow; s.castShadow = m.castShadow; s.renderOrder = m.renderOrder; s.frustumCulled = false; g.add(s);
    }
    return g;
  }
  private prepare(mat: THREE.Material, root: THREE.Object3D, scene: THREE.Scene, compile: (o: THREE.Object3D) => Promise<unknown>) {
    if (this.busy) return; const g = this.standIns(mat, root); if (!g) return;
    this.keep(g, scene); this.busy = true; this.stats.compiles++;
    void compile(g).finally(() => { this.busy = false; this.ready.add(mat); });
  }
}
