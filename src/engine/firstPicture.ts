/**
 * A scene's first picture is whole before anybody sees it: everything in the lens (its room, its cars and props, its people, the street
 * within 60 m) has been built, linked and drawn once (render/buildBudget.ts `track`). A count of shaders to go could not say that: M6
 * opened on a table standing in the street while its room was one of the last ten, M25 on a car without a body.
 */
import * as THREE from 'three/webgpu';
import { NEAR_M, type Track } from './nearStreet';

const STREET = /^(ground|buildings|lod1|plugs|props|detail|ext_\w+|glass|storefrontSigns|farGround)$/;
type Mesh = THREE.Mesh & { count?: number };

export class FirstPicture {
  private mine: Track | null = null; private at = 0; private eye = ''; private inLens: Mesh[] = [];
  private fr = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private s = new THREE.Sphere();
  constructor(private h: { scene: THREE.Object3D; camera: THREE.Camera; budget: { track?: Track | null }; now?(): number }) {}

  /** What is in the lens and not drawn yet, one name a kind; `roots`: the scene's own (room, props, people), whole */
  missing(roots: readonly (THREE.Object3D | null | undefined)[], street: boolean): string[] {
    this.h.camera.updateMatrixWorld(); const b = this.h.budget, t = (this.h.now ?? (() => performance.now()))();
    if (!b.track) { b.track = this.mine = new Map(); this.at = 0; } // (the near-street hold may own one already: then its map is used)
    const e = this.h.camera.matrixWorld.elements, eye = [e[8], e[9], e[10], e[12], e[13], e[14]].map((v) => v.toFixed(2)).join(); // another view: another list
    if (!this.at || t - this.at > 250 || eye !== this.eye) { this.eye = eye; this.at = t; this.list(roots, street); }
    const out = new Set<string>();
    for (const m of this.inLens) if (!b.track.get(m)?.ok) { let n = m.name; for (let o: THREE.Object3D | null = m; o; o = o.parent) if (o.name.startsWith('character:')) n = o.name; out.add(n || m.parent?.name || 'unnamed'); }
    return [...out];
  }
  end() { if (this.mine && this.h.budget.track === this.mine) this.h.budget.track = null; this.mine = null; this.inLens = []; this.at = 0; }

  private list(roots: readonly (THREE.Object3D | null | undefined)[], street: boolean) {
    const c = this.h.camera; this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem);
    this.inLens = []; const seen = new Set<object>(), eye = c.getWorldPosition(new THREE.Vector3());
    const add = (o: THREE.Object3D, near: boolean) => {
      const m = o as Mesh; if (!m.isMesh || seen.has(m) || !m.geometry || m.count === 0 || !m.layers.test(c.layers) || (near && !STREET.test(m.name))) return; seen.add(m);
      const g = m.geometry; if (g.drawRange.count === 0 || (g.index ? g.index.count : g.attributes.position?.count ?? 0) === 0 || [m.material].flat().every((x) => !x || x.visible === false)) return;
      if (m.frustumCulled) { // (three itself culls by this sphere: what it will not draw cannot be waited for)
        const own = (m as unknown as { boundingSphere?: THREE.Sphere | null }).boundingSphere; if (!own && !g.boundingSphere) g.computeBoundingSphere();
        this.s.copy(own ?? g.boundingSphere!).applyMatrix4(m.matrixWorld); if (!this.fr.intersectsSphere(this.s) || (near && this.s.distanceToPoint(eye) > NEAR_M)) return;
      }
      this.inLens.push(m); if (!this.h.budget.track!.has(m)) this.h.budget.track!.set(m, { frame: -1, ok: false });
    };
    for (const r of roots) { let on = !!r; for (let o = r ?? null; o; o = o.parent) if (!o.visible) on = false; if (on) r!.traverseVisible((o) => add(o, false)); }
    if (street) this.h.scene.traverseVisible((o) => add(o, true));
  }
}
