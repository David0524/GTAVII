/**
 * Tree impostors (vegetation stream): each species variant is baked at load into 8 azimuth frames (albedo + alpha,
 * and tree-space bent normals), rendered as camera-facing (cylindrical) cards that pick their frame from the view
 * azimuth in the tree's own frame and dither between the two nearest frames. Lit at runtime (Lambert, the scene's
 * sun and shadows), so time of day and the 1974 grade apply to far trees like near ones. One draw for every far tree.
 *
 * Trees are seen from street level or low roofs, so frames are horizontal only (no octahedral elevation): at the
 * distances impostors run (>= 60 m on desktop) the view elevation to a crown stays under ~20 degrees.
 */
import * as THREE from 'three/webgpu';
import {
  attribute, vec2, vec3, vec4, float, uv, texture, cameraPosition, positionLocal, normalize, atan, fract, floor, mod, hash,
  screenCoordinate, varying, mix, select, cos, sin, cameraViewMatrix, max, length, dFdx, dFdy, log2, dot, pow,
  positionWorld, smoothstep, abs,
} from 'three/tsl';
import type { TreeKit } from './TreeKit';
import { vegUniforms } from './TreeKit';
import type { QualityName } from '../render/textureTiers';

export const FRAMES = 8;
export const IMPOSTOR_PX: Record<QualityName, number> = { ultra: 256, high: 256, medium: 192, low: 128 };

export interface ImpostorRow { variant: number; row: number; size: number }

export class Impostors {
  readonly mesh: THREE.Mesh;
  readonly rows = new Map<number, ImpostorRow>();
  private geo: THREE.InstancedBufferGeometry;
  private iPos: THREE.InstancedBufferAttribute; private iSize: THREE.InstancedBufferAttribute;
  private albedoRT!: THREE.RenderTarget; private normalRT!: THREE.RenderTarget;
  count = 0;

  constructor(private kit: TreeKit, private quality: QualityName, capacity: number) {
    const q = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    this.geo = new THREE.InstancedBufferGeometry();
    this.geo.index = q.index; this.geo.setAttribute('position', q.attributes.position); this.geo.setAttribute('uv', q.attributes.uv);
    this.iPos = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4); this.iPos.setUsage(THREE.DynamicDrawUsage);
    this.iSize = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4); this.iSize.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('iPos', this.iPos); this.geo.setAttribute('iSize', this.iSize);
    this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshLambertNodeMaterial());
    this.mesh.frustumCulled = false; this.mesh.name = 'tree:impostors'; this.mesh.receiveShadow = true; this.mesh.castShadow = false;
  }

  /** Bake every variant's frames. Call once after the kit's textures are loaded. */
  bake(renderer: THREE.Renderer, variants: number[]) {
    const px = IMPOSTOR_PX[this.quality], rows = variants.length;
    const W = px * FRAMES, H = px * rows;
    const opts = { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true };
    this.albedoRT = new THREE.RenderTarget(W, H, opts); this.normalRT = new THREE.RenderTarget(W, H, opts);
    this.albedoRT.texture.colorSpace = THREE.SRGBColorSpace; // tested: linear vs sRGB flag makes no measurable difference
    // One render per atlas, no viewports (sub-rect viewports/scissors on render targets differ between the WebGL and
    // WebGPU backends): every frame is a copy of the variant, scaled to a unit cell and turned by -angle (turning the
    // tree, not the camera, keeps normalLocal in tree space), laid out on a grid under one orthographic camera.
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(0, FRAMES, rows, 0, -10, 10); // 1 world unit per cell, y up from the bottom row
    cam.position.set(0, 0, 5); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const prev = { rt: renderer.getRenderTarget(), autoClear: renderer.autoClear, clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), tone: renderer.toneMapping };
    renderer.toneMapping = THREE.NoToneMapping;
    const copies: { bark: THREE.Mesh; leaves: THREE.Mesh; kind: number }[] = [];
    variants.forEach((variant, row) => {
      const kind = this.kit.variants[variant].kind, g = this.kit.geometry(variant, 'lod0');
      g.bark.computeBoundingBox(); g.leaves.computeBoundingBox();
      const bb = g.bark.boundingBox!.clone().union(g.leaves.boundingBox!);
      const half = Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x), Math.abs(bb.min.z), Math.abs(bb.max.z));
      const size = Math.max(bb.max.y + 0.4, half * 2) * 1.02;
      this.rows.set(variant, { variant, row, size });
      const k = 1 / size, cellY = rows - 1 - row; // row 0 at the top of the atlas
      for (let f = 0; f < FRAMES; f++) {
        const a = (f / FRAMES) * Math.PI * 2;
        const grp = new THREE.Group();
        const bark = new THREE.Mesh(g.bark), leaves = new THREE.Mesh(g.leaves);
        bark.frustumCulled = leaves.frustumCulled = false;
        grp.add(bark, leaves);
        // camera at azimuth a sees the tree's side (sin a, cos a); turning the tree by -a brings that side to +z
        grp.rotation.y = -a; grp.scale.setScalar(k); grp.position.set(f + 0.5, cellY + 0.3 * k, 0);
        scene.add(grp); copies.push({ bark, leaves, kind });
      }
    });
    renderer.autoClear = true;
    for (const [rt, pass, c] of [[this.albedoRT, 'albedo', new THREE.Color(0.1, 0.14, 0.05)], [this.normalRT, 'normal', new THREE.Color(0.5, 0.5, 1)]] as const) {
      for (const cp of copies) {
        const m = this.kit.bakeMaterials(cp.kind);
        cp.bark.material = pass === 'albedo' ? m.barkAlbedo : m.barkNormal; cp.leaves.material = pass === 'albedo' ? m.leafAlbedo : m.leafNormal;
      }
      renderer.setRenderTarget(rt); renderer.setClearColor(c, 0);
      renderer.render(scene, cam);
    }
    renderer.setRenderTarget(prev.rt); renderer.autoClear = prev.autoClear; renderer.setClearColor(prev.clear, prev.alpha); renderer.toneMapping = prev.tone;
    this.buildMaterial(rows, px);
  }

  private rowsN = 0; private pxN = 0;
  /**
   * A second set of cards that shares this bake and casts shadows only (the main pass draws nothing: no colour, no
   * depth). In the shadow pass `cameraPosition` is the light's, so the cards turn to the sun and pick the sun-side
   * frame: a tree-shaped, dappled shadow for 2 tris per tree, in place of the full mesh in every cascade.
   */
  shadowProxy(capacity: number): Impostors {
    const sp = new Impostors(this.kit, this.quality, capacity);
    sp.albedoRT = this.albedoRT; sp.normalRT = this.normalRT;
    for (const [k, v] of this.rows) sp.rows.set(k, v);
    sp.buildMaterial(this.rowsN, this.pxN);
    const m = sp.mesh.material as THREE.Material;
    m.colorWrite = false; m.depthWrite = false;
    sp.mesh.castShadow = true; sp.mesh.receiveShadow = false; sp.mesh.name = 'tree:shadow-proxies';
    return sp;
  }

  private buildMaterial(rows: number, px: number) {
    this.rowsN = rows; this.pxN = px;
    const U = vegUniforms;
    const ip = attribute('iPos', 'vec4'), is = attribute('iSize', 'vec4');
    const p = positionLocal;
    // billboard around the trunk axis, tilted toward an elevated camera about mid-crown: from a rooftop an upright card is
    // foreshortened and lit like a wall (a dark streak); tilting 80% of the way to spherical keeps the crown over the trunk
    const toCam = normalize(vec2(cameraPosition.x.sub(ip.x), cameraPosition.z.sub(ip.z)));
    const right = vec3(toCam.y, 0, toCam.x.negate());
    const mid = ip.xyz.add(vec3(0, is.y.mul(0.5), 0));
    const d = normalize(cameraPosition.sub(mid));
    const upT = normalize(vec3(0, 1, 0).sub(d.mul(d.y.mul(0.8))));
    const world = mid.add(right.mul(p.x.mul(is.x))).add(upT.mul(p.y.sub(0.5).mul(is.y)));
    const mat = new THREE.MeshLambertNodeMaterial({ alphaTest: 0.5, side: THREE.DoubleSide });
    mat.positionNode = world;
    // camera azimuth in the tree's frame -> continuous frame coordinate
    const az = atan(toCam.x, toCam.y).sub(ip.w);
    const frameF = varying(fract(az.div(Math.PI * 2)).mul(FRAMES), 'v_impFrame');
    const row = varying(is.z, 'v_impRow');
    const yaw = varying(ip.w, 'v_impYaw');
    const tint = varying(is.w, 'v_impTint');
    const f0 = floor(frameF), t = fract(frameF);
    const pick = select(t.greaterThan(hash(screenCoordinate.xy.floor().dot(vec2(1, 157)))), f0.add(1), f0);
    const f = mod(pick, FRAMES);
    const u = uv();
    // render-target textures read top-down (three keeps the WebGPU convention on both backends): row 0 is v = 0
    const auv = vec2(f.add(u.x).div(FRAMES), row.add(float(1).sub(u.y)).div(rows));
    // explicit mip from the continuous card uv: the per-pixel frame dither makes auv jump between frames, so
    // hardware derivatives would pick the smallest mip (a speckled square around every far tree)
    const dUV = max(length(dFdx(u.mul(px))), length(dFdy(u.mul(px))));
    const mip = log2(max(dUV, 1)).max(0);
    const ta = texture(this.albedoRT.texture, auv).level(mip), tn = texture(this.normalRT.texture, auv).level(mip);
    // keep holes in far crowns: weaker mip boost and a higher cut than the 0.5 alpha test (sky shows through the silhouette)
    mat.opacityNode = ta.a.mul(float(1).add(mip.mul(0.12))).sub(0.08);
    mat.maskShadowNode = ta.a.greaterThan(0.5);
    const hue = mix(vec3(0.92, 1.0, 0.86), vec3(1.06, 1.02, 0.9), tint);
    // tone match to LOD1 at the switch distance (vegUniforms.impTone, fitted with tools/vegetation/deltae.py)
    // saturation + gain (vegUniforms.impTone = (saturation, gain, unused)): the bake is leaf albedo lit flat, while LOD1 at
    // the switch distance mixes in dark bark and shadowed crown interior, so it reads greyer and darker
    const raw = ta.rgb.mul(hue).mul(U.leafTint), lum = dot(raw, vec3(0.2126, 0.7152, 0.0722));
    const albedo = mix(vec3(lum), raw, U.impTone.x).mul(U.impTone.y);
    mat.colorNode = albedo;
    // tree-space normal -> world (yaw about Y) -> view
    const nl = tn.xyz.mul(2).sub(1);
    const cy = cos(yaw), sy = sin(yaw);
    const nw = normalize(vec3(nl.x.mul(cy).add(nl.z.mul(sy)), nl.y, nl.x.negate().mul(sy).add(nl.z.mul(cy))));
    mat.normalNode = normalize(cameraViewMatrix.mul(vec4(nw, 0)).xyz);
    const V = normalize(positionWorld.sub(cameraPosition)), L = normalize(U.sunDir);
    mat.emissiveNode = albedo.mul(U.sunColor).mul(pow(max(dot(V, L), 0), 3).mul(0.4).add(0.04)).mul(smoothstep(0.0, 0.6, abs(nl.x).add(abs(nl.z))));
    this.mesh.material = mat;
  }

  /** start writing instances for this frame's re-sort */
  begin() { this.count = 0; }
  add(variant: number, x: number, y: number, z: number, yaw: number, s: number, sw: number, tint: number) {
    const r = this.rows.get(variant); if (!r || this.count >= this.iPos.count) return;
    const i = this.count++;
    this.iPos.setXYZW(i, x, y - 0.3 * s, z, yaw); // frames start 0.3 m below the tree's base
    this.iSize.setXYZW(i, r.size * sw, r.size * s, r.row, tint);
  }
  end() {
    this.geo.instanceCount = this.count; this.mesh.visible = this.count > 0;
    this.iPos.needsUpdate = true; this.iSize.needsUpdate = true;
    this.iPos.clearUpdateRanges(); this.iPos.addUpdateRange(0, this.count * 4);
    this.iSize.clearUpdateRanges(); this.iSize.addUpdateRange(0, this.count * 4);
  }
  /** debug: the baked atlases */
  get atlases() { return { albedo: this.albedoRT?.texture, normal: this.normalRT?.texture }; }
  get textureBytes() { return this.albedoRT ? this.albedoRT.width * this.albedoRT.height * 4 * 1.33 * 2 : 0; }
}
