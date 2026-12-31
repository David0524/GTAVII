/**
 * Separable screen-space subsurface scattering for skin (Jimenez et al., "Separable Subsurface Scattering", 2015).
 *
 * Two 1D passes (horizontal, vertical) over the HDR scene colour, only on pixels the skin materials flag in an MRT
 * output (`sss`: the skin weight), with:
 *  - a kernel fitted to measured skin (d'Eon & Luebke's six-Gaussian diffusion profile: red scatters ~3x as far
 *    as blue, so a light's terminator goes soft and warm and pores soften in red but stay crisp in blue),
 *  - a world-space width: the kernel spans SSS_WIDTH_MM of skin whatever the distance (offsets scale with
 *    projection / view depth), so a face across the street gets a pixel-sized blur and a close-up a wide one,
 *  - follow-surface: a sample whose depth is far from the centre's (an ear in front of the cheek, the nose's
 *    edge) is pulled back to the centre colour, so light never bleeds across silhouettes.
 *
 * Wiring (engine PostFX, or the characters test with ?sss=1):
 *   const sp = pass(scene, camera); sp.setMRT(mrt({ output, sss: vec4(0) }));
 *   const hdr = skinSSS(sp.getTextureNode('output'), sp.getTextureNode('sss'), sp.getTextureNode('depth'), camera);
 * The character skin materials add their `sss` output themselves (SkinNodeMaterial.mrtNode), so nothing else
 * in the scene changes; pixels with no skin pay one mask fetch per pass.
 *
 * Honest limits: the scene colour includes specular, so the blur softens skin highlights slightly (the paper
 * keeps specular in its own target; we have one colour target). The kernel is 1D-separable, which is exact
 * only for a Gaussian profile; for skin's sum of Gaussians it's the paper's accepted approximation.
 */
import * as THREE from 'three/webgpu';
import { RenderTarget, Vector2, NodeMaterial, RendererUtils, QuadMesh, Node, NodeUpdateType } from 'three/webgpu';
import { Fn, If, mix, float, uv, uniform, vec2, vec3, vec4, passTexture, texture, abs, max, perspectiveDepthToViewZ } from 'three/tsl';

type N = any;
const _quad = new (QuadMesh as any)();
let _state: any;

/** d'Eon & Luebke skin profile: variances (mm²) and RGB weights */
const PROFILE: [number, [number, number, number]][] = [
  [0.0064, [0.233, 0.455, 0.649]], [0.0484, [0.1, 0.336, 0.344]], [0.187, [0.118, 0.198, 0]],
  [0.567, [0.113, 0.007, 0.007]], [1.99, [0.358, 0.004, 0]], [7.41, [0.078, 0, 0]],
];
export const SSS_SAMPLES = 11;
/** kernel half-width on the skin (mm) */
export const SSS_WIDTH_MM = 2.4;

/** offsets (mm, ±, denser near 0) and per-channel weights, each channel summing to 1 */
export function sssKernel(n = SSS_SAMPLES, range = SSS_WIDTH_MM) {
  const offs: number[] = [], w: [number, number, number][] = [];
  const half = (n - 1) / 2;
  for (let i = 0; i < n; i++) { const t = (i - half) / half; offs.push(range * Math.sign(t) * t * t); }
  for (let i = 0; i < n; i++) {
    const a = i > 0 ? Math.abs(offs[i] - offs[i - 1]) : 0, b = i < n - 1 ? Math.abs(offs[i + 1] - offs[i]) : 0;
    const area = (a + b) / 2 || 1e-3;
    const x = offs[i];
    const c: [number, number, number] = [0, 0, 0];
    for (const [v, rgb] of PROFILE) { const g = Math.exp(-(x * x) / (2 * v)) / Math.sqrt(2 * Math.PI * v); for (let k = 0; k < 3; k++) c[k] += rgb[k] * g * area; }
    w.push(c);
  }
  const sum = [0, 1, 2].map((k) => w.reduce((s, c) => s + c[k], 0));
  // the measured profile alone, on a picture as contrasty as a sunlit street, drew a glowing red band at every shadow's edge: a few percent
  // of the sun outweigh the shade, in red only. The three channels are drawn together, so the edge stays soft and warm, not red. ?redsss
  const even = typeof location !== 'undefined' && location.search.includes('redsss') ? 0 : 0.62;
  return { offs, w: w.map((c) => { const q = c.map((x, k) => x / sum[k]), m = (q[0] + q[1] + q[2]) / 3; return q.map((x) => x + (m - x) * even) as [number, number, number]; }) };
}

export const sssUniforms = {
  /** 0 off, 1 full */
  strength: uniform(1),
  /** kernel width scale (1 = SSS_WIDTH_MM) */
  width: uniform(1),
};

class SkinSSSNode extends Node {
  private hRT = new RenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType });
  private vRT = new RenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType });
  private out: N;
  private hMat: NodeMaterial | null = null; private vMat: NodeMaterial | null = null;
  private proj = uniform(new Vector2(1, 1));
  private near = uniform(0.1); private far = uniform(1000);
  constructor(private color: N, private mask: N, private depth: N, private camera: THREE.Camera) {
    super('vec4');
    this.out = passTexture(this as N, this.vRT.texture);
    (this as N).updateBeforeType = NodeUpdateType.FRAME;
  }
  updateBefore(frame: N): any {
    const { renderer } = frame;
    _state = RendererUtils.resetRendererState(renderer, _state);
    const map = this.color.value;
    const w = map.image.width, h = map.image.height;
    if (this.hRT.width !== w || this.hRT.height !== h) { this.hRT.setSize(w, h); this.vRT.setSize(w, h); }
    const P = (this.camera as THREE.PerspectiveCamera).projectionMatrix.elements;
    this.proj.value.set(P[0], P[5]);
    const cam = this.camera as THREE.PerspectiveCamera; this.near.value = cam.near; this.far.value = cam.far;
    _quad.material = this.hMat!; renderer.setRenderTarget(this.hRT); _quad.render(renderer);
    _quad.material = this.vMat!; renderer.setRenderTarget(this.vRT); _quad.render(renderer);
    RendererUtils.restoreRendererState(renderer, _state);
  }
  setup(builder: N) {
    const { offs, w } = sssKernel();
    const depth = this.depth, mask = this.mask, proj = this.proj, near = this.near, far = this.far;
    const viewZ = (q: N) => perspectiveDepthToViewZ(depth.sample(q).x, near, far);
    const pass = (src: N, dir: [number, number]) => Fn(() => {
      const p = uv();
      const c0 = src.sample(p);
      const m = mask.sample(p).x.mul(sssUniforms.strength);
      const out = vec4(c0).toVar();
      // no skin here (most of the frame): one colour and one mask fetch, no kernel
      If(m.greaterThan(0.002), () => {
      const z0 = viewZ(p);
      const d = abs(z0).max(0.05);
      // uv per metre of skin at this depth, along this pass's axis
      const scale = vec2(proj.x, proj.y).mul(0.5).div(d).mul(vec2(dir[0], dir[1])).mul(sssUniforms.width);
      const acc = vec3(0).toVar();
      for (let i = 0; i < offs.length; i++) {
        const q = p.add(scale.mul(offs[i] / 1000));
        let s: N = src.sample(q).rgb;
        // follow surface: samples off this surface (depth jump of a few cm) fall back to the centre colour; so do
        // samples that aren't skin (a collar, hair: the light mustn't bleed from them into the skin)
        const zq = viewZ(q);
        const off = abs(zq.sub(z0)).mul(60).clamp(0, 1).max(float(1).sub(mask.sample(q).x));
        s = mix(s, c0.rgb, off);
        acc.addAssign(s.mul(vec3(w[i][0], w[i][1], w[i][2])));
      }
      out.rgb.assign(mix(c0.rgb, acc, m.clamp(0, 1)));
      });
      return out;
    })();
    const hSrc = this.color;
    this.hMat = this.hMat ?? new NodeMaterial(); this.hMat.fragmentNode = pass(hSrc, [1, 0]); this.hMat.needsUpdate = true;
    const vSrc = texture(this.hRT.texture, uv());
    this.vMat = this.vMat ?? new NodeMaterial(); this.vMat.fragmentNode = pass(vSrc, [0, 1]); this.vMat.needsUpdate = true;
    void builder; void max;
    return this.out;
  }
  dispose() { this.hRT.dispose(); this.vRT.dispose(); this.hMat?.dispose(); this.vMat?.dispose(); super.dispose(); }
}

/** color: the scene pass's HDR colour texture node; mask: its `sss` MRT texture node; depth: its 'depth' texture node */
export function skinSSS(color: N, mask: N, depth: N, camera: THREE.Camera): N {
  return new SkinSSSNode(color, mask, depth, camera) as N;
}
