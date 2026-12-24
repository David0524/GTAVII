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
import { mixSig } from './view';
import { soak } from './wet';
import {
  attribute, vec2, vec3, vec4, float, texture, cameraPosition, normalize, atan, fract, floor, mod, hash,
  screenCoordinate, varying, mix, select, cos, sin, cameraViewMatrix, max, length, dFdx, dFdy, log2, dot, pow,
  positionWorld, smoothstep, abs, int, ivec2, textureLoad,
} from 'three/tsl';
import type { TreeKit } from './TreeKit';
import { leafSpeck, vegUniforms, treeHue, SKY_THRU } from './TreeKit';
import { LEAF_OLD } from './foliage';
import { whereBaked } from './gi';
import type { QualityName } from '../render/textureTiers';

export const FRAMES = 8;
/** silhouette card: K height bands; per variant, K+1 half-widths + the card's top (uniform array, K+2 floats) */
const K = 6;
export const IMPOSTOR_PX: Record<QualityName, number> = { ultra: 256, high: 256, medium: 192, low: 128 };

/** leaf gain per tier so the cards match Ultra's trees at equal building brightness (street view, HDR look, overcast, after
 *  engine's exposure fix c24bc65a: tools/vegetation/foliagelook.ts). Low: 128 px cells and clustered crowns read darker */
const TIER_GAIN: Record<QualityName, number> = { ultra: 1, high: 1, medium: 1, low: 1.1 };

export interface ImpostorRow { variant: number; row: number; size: number }

export class Impostors {
  readonly mesh: THREE.Mesh;
  readonly rows = new Map<number, ImpostorRow>();
  private geo: THREE.InstancedBufferGeometry;
  private iPos: THREE.InstancedBufferAttribute; private iSize: THREE.InstancedBufferAttribute;
  private albedoRT!: THREE.RenderTarget; private normalRT!: THREE.RenderTarget;
  count = 0;
  /** per atlas row: K+1 half-widths (card units, 0..0.5) at levels j/K of the card's used height, then that height */
  private ext = new Float32Array(0); private extTex: THREE.DataTexture | null = null;

  constructor(private kit: TreeKit, private quality: QualityName, capacity: number) {
    // a ladder of K bands (2(K+1) vertices): the vertex shader sets each level's half-width from the variant's
    // silhouette (impostor overdraw: full square cards were most of Low's vegetation fragments, profile 2026-12-17)
    const slot: number[] = [], pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= K; j++) for (const side of [0, 1]) { slot.push(j * 2 + side); pos.push(side ? 0.5 : -0.5, j / K, 0); }
    for (let j = 0; j < K; j++) { const a = 2 * j; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    this.geo = new THREE.InstancedBufferGeometry();
    this.geo.setIndex(idx); this.geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.geo.setAttribute('slot', new THREE.Float32BufferAttribute(slot, 1));
    this.iPos = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4); // not DynamicDrawUsage: three sends such a buffer again every frame, changed or not
    this.iSize = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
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
    this.ext = new Float32Array(rows * (K + 2));
    variants.forEach((variant, row) => {
      const kind = this.kit.variants[variant].kind, g = this.kit.geometry(variant, 'lod0');
      g.bark.computeBoundingBox(); g.leaves.computeBoundingBox();
      const bb = g.bark.boundingBox!.clone().union(g.leaves.boundingBox!);
      const half = Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x), Math.abs(bb.min.z), Math.abs(bb.max.z));
      const size = Math.max(bb.max.y + 0.4, half * 2) * 1.02;
      this.rows.set(variant, { variant, row, size });
      // silhouette over all azimuths: per band, the largest horizontal radius of any triangle spanning it (radius peaks
      // at a triangle's corners, so this is conservative), padded ~3% of the card for the coarser mips
      const top = Math.min(1, (bb.max.y + 0.3) / size + 0.02), band = new Float32Array(K).fill(0);
      for (const geo of [g.bark, g.leaves]) {
        const P = geo.getAttribute('position').array as ArrayLike<number>, I = geo.index ? (geo.index.array as ArrayLike<number>) : null;
        const n = I ? I.length : P.length / 3;
        for (let t = 0; t < n; t += 3) {
          let rMax = 0, v0 = 1e9, v1 = -1e9;
          for (let c = 0; c < 3; c++) {
            const vi = I ? I[t + c] : t + c, x = P[vi * 3], y = P[vi * 3 + 1], z = P[vi * 3 + 2];
            rMax = Math.max(rMax, Math.hypot(x, z)); const v = (y + 0.3) / size; v0 = Math.min(v0, v); v1 = Math.max(v1, v);
          }
          const b0 = Math.max(0, Math.floor((v0 / top) * K)), b1 = Math.min(K - 1, Math.floor((v1 / top) * K));
          for (let b = b0; b <= b1; b++) band[b] = Math.max(band[b], rMax / size);
        }
      }
      const o = row * (K + 2);
      for (let j = 0; j <= K; j++) this.ext[o + j] = Math.min(0.5, Math.max(band[Math.max(0, j - 1)], band[Math.min(K - 1, j)]) + 0.03);
      this.ext[o + K + 1] = top;
      if (typeof location !== 'undefined' && location.search.includes('vegimpquad')) { this.ext.fill(0.5, o, o + K + 1); this.ext[o + K + 1] = 1; } // A/B: full square cards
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
      // the depth buffer only serves this one render: own it explicitly and free it straight after, so a bake holds one
      // depth buffer at a time and none afterwards
      const depth = new THREE.DepthTexture(W, H, renderer.reversedDepthBuffer ? THREE.FloatType : THREE.UnsignedIntType);
      rt.depthTexture = depth;
      renderer.render(scene, cam);
      renderer.setRenderTarget(prev.rt);
      rt.depthTexture = null; rt.depthBuffer = false; // false: nothing may allocate it again (the atlases are only sampled now)
      // WebGL2: three (r187) keeps the target's framebuffer, and a texture attached to a live framebuffer keeps its memory
      // after deleteTexture, so the framebuffer goes first (three makes a new one if the target is ever drawn to again)
      (renderer.backend as unknown as { textureUtils?: { deallocateRenderBuffers?(rt: THREE.RenderTarget): void } }).textureUtils?.deallocateRenderBuffers?.(rt);
      depth.dispose();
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
    sp.ext = this.ext; sp.extTex = this.extTex;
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
    // the silhouette card: level j of the ladder at height j/K of the variant's used height, half-width from the bake
    const sl = attribute('slot', 'float'), lvl = floor(sl.div(2)), side = sl.sub(lvl.mul(2)).mul(2).sub(1);
    // the outlines in a small texture, sent once: a uniform array is a buffer three sends whole again with every draw
    const E = this.extTex ??= new THREE.DataTexture(this.ext as never, K + 2, this.ext.length / (K + 2), THREE.RedFormat, THREE.FloatType); E.needsUpdate = true; E.name = 'vegetation:outlines';
    const at = (i: unknown) => textureLoad(E, ivec2(int((i as ReturnType<typeof vec2>['x']).add(0.5)), int(is.z.add(0.5)))).r, topV = at(float(K + 1)), halfW = at(lvl);
    const p = vec3(side.mul(halfW), lvl.div(K).mul(topV), 0);
    const cardUv = varying(vec2(p.x.add(0.5), p.y), 'v_impUv');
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
    const u = cardUv;
    // render-target textures read top-down (three keeps the WebGPU convention on both backends): row 0 is v = 0
    const auv = vec2(f.add(u.x).div(FRAMES), row.add(float(1).sub(u.y)).div(rows));
    // explicit mip from the continuous card uv: the per-pixel frame dither makes auv jump between frames, so
    // hardware derivatives would pick the smallest mip (a speckled square around every far tree)
    const dUV = max(length(dFdx(u.mul(px))), length(dFdy(u.mul(px))));
    const mip = log2(max(dUV, 1)).max(0);
    const ta = texture(this.albedoRT.texture, auv).level(mip), tn = texture(this.normalRT.texture, auv).level(mip);
    // keep holes in far crowns: weaker mip boost and a higher cut than the 0.5 alpha test (sky shows through the silhouette)
    // leaf-sized specks, as on the near cards (16 cm cells)
    const speck = leafSpeck(u.mul(varying(is.x, 'v_impSize').div(0.16)), yaw);
    mat.opacityNode = ta.a.mul(float(1).add(mip.mul(0.12))).sub(0.08).add(speck.x.mul(0.6).mul(smoothstep(0.98, 0.7, ta.a)));
    mat.maskShadowNode = ta.a.greaterThan(0.5);
    const hue = treeHue(tint);
    // tone match to LOD1 at the switch distance (vegUniforms.impTone, fitted with tools/vegetation/deltae.py)
    // saturation + gain (vegUniforms.impTone = (saturation, gain, unused)): the bake is leaf albedo lit flat, while LOD1 at
    // the switch distance mixes in dark bark and shadowed crown interior, so it reads greyer and darker
    const raw = ta.rgb.mul(hue).mul(U.leafTint), lum = dot(raw, vec3(0.2126, 0.7152, 0.0722));
    const leafAlb = mix(vec3(lum), raw, U.impTone.x).mul(U.impTone.y).mul(LEAF_OLD ? 1 : TIER_GAIN[this.quality]);
    // the leaf tone, tint and glow are for leaves: bark (red as strong as green) keeps its own colour
    const isLeaf = LEAF_OLD ? float(1) : smoothstep(1.06, 1.25, ta.g.div(ta.r.max(0.004)));
    const albedo = mix(ta.rgb.mul(soak(0.62)), leafAlb.mul(speck.y).mul(soak(0.8)), isLeaf);
    mat.colorNode = albedo;
    // tree-space normal -> world (yaw about Y) -> view
    const nl = tn.xyz.mul(2).sub(1);
    const cy = cos(yaw), sy = sin(yaw);
    const nw = normalize(vec3(nl.x.mul(cy).add(nl.z.mul(sy)), nl.y, nl.x.negate().mul(sy).add(nl.z.mul(cy))));
    mat.normalNode = normalize(cameraViewMatrix.mul(vec4(nw, 0)).xyz);
    const V = normalize(positionWorld.sub(cameraPosition)), L = normalize(U.sunDir);
    mat.emissiveNode = (albedo.mul(LEAF_OLD ? vec3(1) : vec3(0.78, 1.15, 0.42)).mul(U.sunColor).mul(pow(max(dot(V, L), 0), 3).mul(0.4).add(0.04)).mul(smoothstep(0.0, 0.6, abs(nl.x).add(abs(nl.z))))
      .add(albedo.mul(vec3(1.05, 1.12, 0.6)).mul(U.skyColor).mul(whereBaked(SKY_THRU, SKY_THRU * 0.4)))).mul(isLeaf);
    this.mesh.material = mat;
  }

  /** start writing instances for this frame's re-sort */
  begin() { this.count = 0; this.sig = 7; }
  private sig = 0; private sent = 0;
  add(variant: number, x: number, y: number, z: number, yaw: number, s: number, sw: number, tint: number) {
    const r = this.rows.get(variant); if (!r || this.count >= this.iPos.count) return;
    const i = this.count++; this.sig = mixSig(mixSig(this.sig, x * 100), z * 100 + variant);
    this.iPos.setXYZW(i, x, y - 0.3 * s, z, yaw); // frames start 0.3 m below the tree's base
    this.iSize.setXYZW(i, r.size * sw, r.size * s, r.row, tint);
  }
  end() {
    this.geo.instanceCount = this.count; this.mesh.visible = this.count > 0;
    if (this.sig === this.sent) return; // the same cards in the same order: nothing to send
    this.sent = this.sig;
    this.iPos.needsUpdate = true; this.iSize.needsUpdate = true;
    this.iPos.clearUpdateRanges(); this.iPos.addUpdateRange(0, this.count * 4);
    this.iSize.clearUpdateRanges(); this.iSize.addUpdateRange(0, this.count * 4);
  }
  /** debug: the baked atlases */
  get atlases() { return { albedo: this.albedoRT?.texture, normal: this.normalRT?.texture }; }
  get textureBytes() { return this.albedoRT ? this.albedoRT.width * this.albedoRT.height * 4 * 1.33 * 2 : 0; }
}
