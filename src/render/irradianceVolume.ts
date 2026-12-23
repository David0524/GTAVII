/**
 * Irradiance-volume lighting for lit (PBR) props inside interiors (interiors request 9).
 *
 * Interiors bake an irradiance volume per cell (CellOut.irradiance): RGBA probes on a regular grid in the interior's
 * local frame, RGB = lamp light (bounce fill included), A = window light; the same channels and units as the baked
 * vertex light (MeshArrays.light) that the interior material shades with as albedo * (lamp + window * A + ambient).
 *
 * `volumeLitMaterial` clones a glTF MeshStandardNodeMaterial so that it is lit by that volume alone: no city sun, no
 * hemisphere fill, no sky environment. The volume value at the fragment acts as a uniform environment of that radiance
 * (L = lamp * tint * power * flicker + window * A + ambient): diffuse gets E = pi * L through three's IBL path
 * (iblIrradiance) and specular gets L as the reflected radiance (rough metals and lacquer pick up the room's colour).
 * That makes a prop at a point exactly as bright as a white wall baked at the same point, so props stop reading as
 * pasted in. Material AO (aoMap) and the Ultra GTAO pass still apply (three's AONode).
 *
 * All tiers; one 3D texture per cell (half float, trilinear, clamped at the box).
 */
import * as THREE from 'three/webgpu';
import { abs, float, Fn, positionWorld, sin, texture3D, time, uniform, vec3, vec4 } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export interface IrradianceVolume { origin: [number, number, number]; cell: number; dims: [number, number, number]; data: Float32Array }
/** the interior's per-cell look (a subset of interiors' InteriorLook): read every frame */
export interface VolumeLook { lampPower: number; lampTint: THREE.Color; window: THREE.Color; ambient: number; flicker?: number }

/** The 3D texture of a volume (half float RGBA, linear, clamp to edge). Dispose it with the interior. */
export function volumeTexture(v: IrradianceVolume): THREE.Data3DTexture {
  const [nx, ny, nz] = v.dims, n = nx * ny * nz * 4, h = new Uint16Array(n);
  for (let i = 0; i < n; i++) h[i] = THREE.DataUtils.toHalfFloat(v.data[i]);
  const t = new THREE.Data3DTexture(h, nx, ny, nz);
  t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

/** Texture coordinates of a local point: probe i's centre at (i + 0.5) / n (CPU twin of the shader, for tests). */
export function volumeUVW(v: Pick<IrradianceVolume, 'origin' | 'cell' | 'dims'>, p: [number, number, number]): [number, number, number] {
  return [0, 1, 2].map((a) => ((p[a] - v.origin[a]) / v.cell + 0.5) / v.dims[a]) as [number, number, number];
}
/** CPU trilinear sample of a volume at a local point, clamped to the box (reference for tests and probes). */
export function sampleVolume(v: IrradianceVolume, p: [number, number, number]): [number, number, number, number] {
  const [nx, ny, nz] = v.dims, f = [0, 1, 2].map((a) => Math.min(v.dims[a] - 1, Math.max(0, (p[a] - v.origin[a]) / v.cell)));
  const i0 = f.map(Math.floor), i1 = i0.map((q, a) => Math.min(v.dims[a] - 1, q + 1)), t = f.map((q, a) => q - i0[a]);
  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (let c = 0; c < 4; c++) {
    let s = 0;
    for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const x = dx ? i1[0] : i0[0], y = dy ? i1[1] : i0[1], z = dz ? i1[2] : i0[2];
      const w = (dx ? t[0] : 1 - t[0]) * (dy ? t[1] : 1 - t[1]) * (dz ? t[2] : 1 - t[2]);
      s += w * v.data[((z * ny + y) * nx + x) * 4 + c];
    }
    out[c] = s;
  }
  void nz; return out;
}

/** a uniform environment of radiance L: E = pi * L into the IBL irradiance (diffuse), L into the specular radiance */
class VolumeLightNode extends THREE.LightingNode {
  constructor(private L: N, private diffuse = 1) { super(); }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setup(builder: any): any {
    builder.context.iblIrradiance.addAssign(this.L.mul(Math.PI * this.diffuse));
    builder.context.radiance.addAssign(this.L);
  }
}

export interface VolumeLitOptions {
  /** the object whose local frame the volume is in (the interior group or a cell mesh with identity local transform) */
  frame: THREE.Object3D;
  /** the cell's look (interiors: the cell mesh's userData.interior, which follows power, day and brownout) */
  look: () => VolumeLook | undefined;
  /** diffuse scale (default 1: E = pi * L exactly). The probes carry no contact occlusion, so a prop on the floor against
   *  a wall read 1.3-1.8x its surroundings (interiors' Dukes' garage A/B) until the probes baked AO (interiors 39aff4ec);
   *  lightPropsByVolume now passes 1. */
  diffuse?: number;
}

/**
 * A copy of `src` lit only by the volume. Textures and geometry stay shared; one copy per (material, cell).
 * The copy's `userData.volumeLit` is true; dispose it (not its textures) when the cell unloads.
 */
export function volumeLitMaterial(src: THREE.Material, vol: IrradianceVolume, tex: THREE.Data3DTexture, o: VolumeLitOptions): THREE.MeshStandardNodeMaterial {
  const mat = ((src as unknown as { isNodeMaterial?: boolean }).isNodeMaterial ? src.clone() : new THREE.MeshStandardNodeMaterial().copy(src)) as unknown as THREE.MeshStandardNodeMaterial;
  const inv = new THREE.Matrix4(), tint = new THREE.Color(1, 1, 1), win = new THREE.Color();
  const uInv = uniform(inv).onRenderUpdate(() => inv.copy(o.frame.matrixWorld).invert());
  const uPow = uniform(1).onRenderUpdate(() => o.look()?.lampPower ?? 1);
  const uTint = uniform(tint).onRenderUpdate(() => tint.copy(o.look()?.lampTint ?? tint.setRGB(1, 1, 1)));
  const uWin = uniform(win).onRenderUpdate(() => win.copy(o.look()?.window ?? win.setRGB(0, 0, 0)));
  const uAmb = uniform(0.02).onRenderUpdate(() => o.look()?.ambient ?? 0.02);
  const uFl = uniform(0).onRenderUpdate(() => o.look()?.flicker ?? 0);
  const org = vec3(...vol.origin), dims = vec3(...vol.dims);
  const L: N = Fn(() => {
    const local = uInv.mul(vec4(positionWorld, 1)).xyz;
    const uvw = local.sub(org).div(vol.cell).add(0.5).div(dims);
    const s = texture3D(tex, uvw);
    // brownout flicker: the same shimmer as the interior material
    const fl = float(1).sub(uFl.mul(abs(sin(time.mul(23))).mul(sin(time.mul(3.7)).mul(0.5).add(0.5)).mul(0.5)));
    return s.rgb.mul(uTint).mul(uPow.mul(fl)).add(uWin.mul(s.a)).add(uAmb);
  })();
  mat.lightsNode = new THREE.LightsNode();   // no scene lights: the city sun, hemi and lamp field stay outside
  const m = mat as unknown as { setupEnvironment: () => unknown; setupLightMap: () => unknown };
  m.setupEnvironment = () => null;            // no sky environment either
  m.setupLightMap = () => new VolumeLightNode(L, o.diffuse ?? 1);
  mat.userData.volumeLit = true;
  mat.name = `${src.name}|volume`;
  return mat;
}

/** The volume of a cell: a story-state variant cell uses its parent's (`variant.of`). */
export function cellVolume<C extends { id: number; irradiance?: IrradianceVolume; variant?: { of: number } }>(cells: C[], i: number): IrradianceVolume | null {
  const c = cells[i]; if (!c) return null;
  if (c.irradiance) return c.irradiance;
  if (c.variant) return cells.find((p) => p.id === c.variant!.of)?.irradiance ?? null;
  return null;
}

/**
 * Light every lit prop under a cell's mesh by the cell's volume (the consumer side of request 9, one call per cell
 * after the models are attached). Swaps MeshStandardMaterial(s) on descendant meshes for volume-lit copies, one copy per
 * source material per cell; the interior's own baked materials (MeshBasicNodeMaterial) are left alone. Returns a
 * disposer for the copies and the 3D texture (call it when the cell unloads; the props' textures stay shared).
 */
export function lightPropsByVolume(cellMesh: THREE.Object3D, vol: IrradianceVolume, o: { frame?: THREE.Object3D; look?: () => VolumeLook | undefined; diffuse?: number } = {}): () => void {
  const tex = volumeTexture(vol), made = new Map<THREE.Material, THREE.MeshStandardNodeMaterial>();
  const frame = o.frame ?? cellMesh.parent ?? cellMesh;
  const look = o.look ?? (() => cellMesh.userData.interior as VolumeLook | undefined);
  const swap = (m: THREE.Material) => {
    const k = m as unknown as { isMeshStandardMaterial?: boolean; isMeshStandardNodeMaterial?: boolean };
    if (!(k.isMeshStandardMaterial || k.isMeshStandardNodeMaterial) || m.userData.volumeLit) return m;
    let c = made.get(m);
    if (!c) { c = volumeLitMaterial(m, vol, tex, { frame, look, diffuse: o.diffuse ?? 1 }); made.set(m, c); }
    return c;
  };
  cellMesh.traverse((x) => {
    const me = x as THREE.Mesh; if (!me.isMesh || me === cellMesh) return;
    me.material = Array.isArray(me.material) ? me.material.map(swap) : swap(me.material);
  });
  return () => { for (const c of made.values()) c.dispose(); tex.dispose(); made.clear(); };
}
