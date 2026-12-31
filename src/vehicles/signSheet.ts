import * as THREE from 'three/webgpu';
import { attribute, float, Fn, normalLocal, positionLocal, positionPrevious, varyingProperty, vec4 } from 'three/tsl';
import { partM } from './gen/materials';
import { MAX_PARTS } from './gen/join';
import { objTextureNode, bindTex, boundTex, isLinked } from './gen/objTex';
import { partMatrix } from './partMatrix';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/**
 * A near car's signs on one sheet: lettering, plates and the horn badge were a draw and a texture each (11 on a cab).
 * Their canvases are packed into one atlas and their quads into one mesh of two draws: the solid ones (lit signs,
 * plates, badge) and, over the glass, the ones with see-through edges. As with OneMesh, the sign meshes stay in the
 * scene as the truth about place, visibility, lettering and light, and draw nothing themselves.
 */
export interface Sign { mesh: THREE.Mesh; tex: THREE.Texture; rough: number; metal: number; blend: boolean }

const GUTTER = 8; // texels each sign's edge is stretched outward, so mips never mix two signs
const signE: N = varyingProperty('float', 'vSignE');
const place: N = (Fn((builder: { needsPreviousData?(): boolean }) => {
  const c: N = attribute('vsign', 'vec3'); // part, roughness, metalness
  const m: N = (partM as N).element((c.x as N).add(0.5).toInt()).toVar();
  signE.assign(m.element(0).w); // the sign's own light rides in the matrix's unused corner
  (normalLocal as N).assign(m.mul(vec4(normalLocal as N, 0)).xyz);
  const at: N = m.mul(vec4(positionLocal as N, 1)).xyz.toVar();
  if (builder.needsPreviousData?.()) (positionPrevious as N).assign(at);
  return at;
}) as N)();
let mats: THREE.Material[] | null = null;
export function signMaterials(): THREE.Material[] {
  return (mats ??= [false, true].map((blend) => {
    const m = new THREE.MeshStandardNodeMaterial({ transparent: blend, depthWrite: !blend, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const t: N = objTextureNode(), c: N = attribute('vsign', 'vec3');
    m.positionNode = place; m.colorNode = blend ? t : vec4(t.rgb, float(1)); m.roughnessNode = c.y; m.metalnessNode = c.z; m.emissiveNode = t.rgb.mul(signE);
    m.name = `veh-shared-signs${blend ? '-blend' : ''}`; m.userData.pinBuilds = true;
    return m;
  }));
}

/** Finish of each shared sign material (objTex.ts): roughness, metalness, see-through. */
const KIND: Record<string, [number, number, boolean]> = {
  'veh-shared-decal': [0.4, 0, true], 'veh-shared-decal-lit': [0.5, 0, false], 'veh-shared-plate': [0.45, 0.2, false], 'veh-shared-badge': [0.35, 0.3, false],
};
/** Every sign on a car that draws its own lettering (LOD1's copies draw the originals'). */
export function signsOf(root: THREE.Object3D): Sign[] {
  const out: Sign[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh, tex = boundTex(o), k = m.isMesh && !Array.isArray(m.material) ? KIND[m.material.name] : undefined;
    if (tex && k && !isLinked(o)) out.push({ mesh: m, tex, rough: k[0], metal: k[1], blend: k[2] });
  });
  return out;
}

type Rect = { x: number; y: number; w: number; h: number };
/** Shelf packing, tallest first. */
export function packRects(sizes: { w: number; h: number }[], maxW = 2048): { at: Rect[]; w: number; h: number } {
  const at: Rect[] = new Array(sizes.length); let x = 0, y = 0, row = 0, w = 0;
  for (const i of sizes.map((_, k) => k).sort((a, b) => sizes[b].h - sizes[a].h || sizes[b].w - sizes[a].w)) {
    const W = sizes[i].w + GUTTER * 2, H = sizes[i].h + GUTTER * 2;
    if (x && x + W > maxW) { x = 0; y += row; row = 0; }
    at[i] = { x: x + GUTTER, y: y + GUTTER, w: sizes[i].w, h: sizes[i].h };
    x += W; row = Math.max(row, H); w = Math.max(w, x);
  }
  return { at, w, h: y + row };
}

export class SignSheet {
  readonly mesh: THREE.Mesh;
  private readonly partM = new Float32Array(MAX_PARTS * 16);
  private readonly tex: THREE.CanvasTexture;
  /** Solid and see-through signs both. */
  private readonly mixed: boolean;
  private readonly pages: { tex: THREE.Texture; at: Rect; seen: number }[] = [];

  /** `levels`: it draws while one of these is shown (a car's LOD0 and LOD1).
   * Null when there is nothing to gain (no signs, no canvas). Signs past MAX_PARTS keep drawing themselves. */
  static make(root: THREE.Object3D, levels: THREE.Object3D[], signs: Sign[], later = false): SignSheet | null {
    if (signs.length < 2 || typeof document === 'undefined') return null;
    const c = document.createElement('canvas'), g = c.getContext?.('2d');
    if (!g || typeof g.drawImage !== 'function') return null;
    return new SignSheet(root, levels, signs.slice(0, MAX_PARTS), c, g, later);
  }
  private constructor(private root: THREE.Object3D, private levels: THREE.Object3D[], private signs: Sign[], c: HTMLCanvasElement, private g: CanvasRenderingContext2D, private later: boolean) {
    const texs = [...new Set(signs.map((s) => s.tex))];
    const pack = packRects(texs.map((t) => ({ w: (t.image as HTMLCanvasElement).width, h: (t.image as HTMLCanvasElement).height })));
    c.width = pack.w; c.height = pack.h;
    texs.forEach((t, i) => this.pages.push({ tex: t, at: pack.at[i], seen: -1 }));
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    if (!later) this.paint();
    const pos: number[] = [], nrm: number[] = [], uv: number[] = [], sg: number[] = [], idx: number[][] = [[], []];
    signs.forEach((s, i) => {
      const a = s.mesh.geometry, p = a.getAttribute('position'), n = a.getAttribute('normal'), t = a.getAttribute('uv'), base = pos.length / 3;
      const r = this.pages.find((x) => x.tex === s.tex)!.at;
      for (let v = 0; v < p.count; v++) {
        pos.push(p.getX(v), p.getY(v), p.getZ(v)); nrm.push(n.getX(v), n.getY(v), n.getZ(v)); sg.push(i, s.rough, s.metal);
        uv.push((r.x + t.getX(v) * r.w) / pack.w, 1 - (r.y + (1 - t.getY(v)) * r.h) / pack.h);
      }
      for (let k = 0; k < a.index!.count; k++) idx[s.blend ? 1 : 0].push(a.index!.getX(k) + base);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('vsign', new THREE.Float32BufferAttribute(sg, 3));
    geo.setIndex([...idx[0], ...idx[1]]);
    if (idx[0].length) geo.addGroup(0, idx[0].length, 0);
    if (idx[1].length) geo.addGroup(idx[0].length, idx[1].length, 1);
    this.mixed = geo.groups.length > 1;
    this.mesh = new THREE.Mesh(geo, signMaterials());
    this.mesh.name = 'signs'; this.mesh.renderOrder = 2; this.mesh.frustumCulled = false; // (drawn whenever the car's detail is)
    this.mesh.userData.partM = this.partM; bindTex(this.mesh, this.tex);
    const sync = () => this.sync();
    this.mesh.updateMatrixWorld = function (force?: boolean) { sync(); THREE.Mesh.prototype.updateMatrixWorld.call(this, force); };
    for (const s of signs) s.mesh.layers.mask = 0;
    root.add(this.mesh);
  }
  /** Draw each changed canvas into its place, its edges stretched into the gutter. */
  private paint(most = Infinity): boolean {
    for (const p of this.pages) {
      if (p.seen === p.tex.version) continue;
      if (!most--) return false;
      p.seen = p.tex.version;
      const im = p.tex.image as HTMLCanvasElement, { x, y, w, h } = p.at, G = GUTTER;
      this.g.clearRect(x - G, y - G, w + 2 * G, h + 2 * G);
      this.g.drawImage(im, 0, 0, im.width, 1, x, y - G, w, G); this.g.drawImage(im, 0, im.height - 1, im.width, 1, x, y + h, w, G);
      this.g.drawImage(im, 0, 0, 1, im.height, x - G, y, G, h); this.g.drawImage(im, im.width - 1, 0, 1, im.height, x + w, y, G, h);
      this.g.drawImage(im, x, y, w, h);
      (im as unknown as ImageBitmap).close?.(); // the worker's, painted once
      this.tex.needsUpdate = true;
    }
    return true;
  }
  /** Made with `later`: copies one sign a call, true when all are on the sheet. */
  step(): boolean { const all = this.paint(1); if (all) this.later = false; return all; }
  private sync() {
    this.mesh.visible = this.levels.some((l) => l.visible);
    // far off, one draw for all: the see-through kind draws the solid signs too
    const m = signMaterials(); this.mesh.material = this.mixed && this.levels.length > 1 && !this.levels[0].visible ? m[1] : m;
    this.signs.forEach((s, i) => {
      partMatrix(s.mesh, this.root, this.partM, i * 16);
      this.partM[i * 16 + 3] = (s.mesh.userData.objEmis as number | undefined) ?? 0;
    });
    if (!this.later && this.pages.some((p) => p.seen !== p.tex.version)) this.paint();
  }
  dispose() { this.mesh.geometry.dispose(); this.tex.dispose(); }
}
