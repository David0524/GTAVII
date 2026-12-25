/**
 * Lens glow and film halation from one small blur chain.
 *
 * three's BloomNode costs 11 full passes, and the film look ran two of them (PERF, 23 Dec: 22 of the 29 queue submits in a
 * frame). This is one pyramid: 5 steps down with a 13-tap filter, 4 steps back up with a tent, 9 passes in all. The wide
 * glow is the top of the way up; halation is the second step of the way down, tight around the source.
 *
 * What goes in is what lies above `threshold`, which the caller keeps in scene units (divided by the exposure): a clear
 * daytime sky must stay under it, or it veils every shaded front. `ceiling` stops the sun's disc flooding the frame. The
 * chain keeps energy: a source loses nothing and gains `strength` times its own light, spread out.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { nodeObject, Fn, uv, passTexture, uniform, texture, luminance, smoothstep, vec2, vec4, float, min, max } from 'three/tsl';

const LEVELS = 5;
/** share of the wide glow each step keeps from the wider ones (0 = tight only) */
const WIDER = 0.62;
/** level weights along the way up: down[i] * (1 - WIDER) + wider * WIDER; they sum to 1 */
export const glowWeights = (levels = LEVELS, wider = WIDER) => Array.from({ length: levels }, (_, i) => (i === levels - 1 ? wider ** i : (1 - wider) * wider ** i));
export const GLOW_PASSES = LEVELS * 2 - 1;

const quad = new THREE.QuadMesh(undefined as never), size = new THREE.Vector2();
let saved: any;

export class GlowNode extends THREE.TempNode {
  static get type() { return 'GlowNode'; }
  readonly threshold = uniform(1.2);
  readonly ceiling = uniform(3);
  private down: THREE.RenderTarget[] = [];
  private up: THREE.RenderTarget[] = [];
  private steps: { mat: THREE.NodeMaterial; to: THREE.RenderTarget; texel?: { value: THREE.Vector2 }; from: THREE.RenderTarget | null }[] = [];
  private wideTex: any; private tightTex: any;

  /** `input` is a texture node: it is sampled at offsets */
  constructor(private input: any) {
    super('vec4');
    const rt = (name: string) => { const t = new THREE.RenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType }); t.texture.name = name; t.texture.generateMipmaps = false; return t; };
    for (let i = 0; i < LEVELS; i++) this.down.push(rt(`glow.down${i}`));
    for (let i = 0; i < LEVELS - 1; i++) this.up.push(rt(`glow.up${i}`));
    this.wideTex = passTexture(this as any, this.up[0].texture); this.tightTex = passTexture(this as any, this.down[1].texture);
    (this as any).updateBeforeType = THREE.NodeUpdateType.FRAME;
  }
  /** the wide glow, energy 1 */
  get wide(): any { return this.wideTex; }
  /** a tight glow (quarter resolution), energy 1 */
  get tight(): any { return this.tightTex; }

  private setSize(w: number, h: number) {
    for (let i = 0; i < LEVELS; i++) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); this.down[i].setSize(w, h); this.up[i]?.setSize(w, h); }
  }

  /** false: its passes are not drawn (the caller takes its strength to 0). The chain it is part of stays as it is: a rebuild in play costs a hitch */
  on = true;

  // @ts-expect-error the typings make this a property
  updateBefore(frame: any) {
    if (!this.on) return;
    const r = frame.renderer; saved = THREE.RendererUtils.resetRendererState(r, saved);
    r.getDrawingBufferSize(size); const w = size.x, h = size.y; this.setSize(w, h);
    for (const s of this.steps) {
      s.texel!.value.set(1 / (s.from?.width ?? w), 1 / (s.from?.height ?? h));
      r.setRenderTarget(s.to); quad.material = s.mat; quad.name = s.mat.name; quad.render(r);
    }
    THREE.RendererUtils.restoreRendererState(r, saved);
  }

  setup(builder: any) {
    const ctx = (THREE as any).TSL.context(builder.getSharedContext()), at = uv();
    for (const s of this.steps) s.mat.dispose();
    this.steps = [];
    const step = (name: string, to: THREE.RenderTarget, from: THREE.RenderTarget | null, body: (texel: any) => any) => {
      const texel = uniform(new THREE.Vector2()), mat = new THREE.NodeMaterial(); (mat as any).contextNode = ctx;
      mat.name = name; (mat as any).fragmentNode = Fn(() => body(texel))(); mat.needsUpdate = true;
      this.steps.push({ mat, to, texel: texel as any, from });
    };
    // 13 taps in five overlapping 4-tap boxes: no shimmer when a lamp is a pixel wide
    const boxes = (s: (o: any) => any, t: any, weigh: (c: any) => any) => {
      const p = (x: number, y: number) => s(at.add(vec2(x, y).mul(t))).toVar();
      const a = p(-2, -2), b = p(0, -2), c = p(2, -2), d = p(-2, 0), e = p(0, 0), f = p(2, 0), g = p(-2, 2), h = p(0, 2), i = p(2, 2), j = p(-1, -1), k = p(1, -1), l = p(-1, 1), m = p(1, 1);
      const sum = vec4(0).toVar();
      for (const [q, w] of [[[j, k, l, m], 0.5], [[a, b, d, e], 0.125], [[b, c, e, f], 0.125], [[d, e, g, h], 0.125], [[e, f, h, i], 0.125]] as [any[], number][]) {
        const box = q[0].add(q[1]).add(q[2]).add(q[3]).mul(0.25).toVar(), k2 = weigh(box).mul(w); sum.addAssign(vec4(box.mul(k2), k2));
      }
      return vec4(sum.rgb.div(max(sum.a, 1e-5)), 1);
    };
    // first step: what is above the threshold, each box weighed down by its brightness so one hot pixel does not sparkle
    step('glow bright', this.down[0], null, (t) => boxes((o) => {
      const c = this.input.sample(o).rgb.max(0).toVar(), l = luminance(c).toVar(), th: any = this.threshold;
      return c.mul(min(float(1), (this.ceiling as any).div(max(l, 1e-4)))).mul(smoothstep(th, th.mul(1.6), l));
    }, t, (c) => float(1).div(luminance(c).add(1))));
    for (let i = 1; i < LEVELS; i++) { const src: any = texture(this.down[i - 1].texture); step(`glow down ${i}`, this.down[i], this.down[i - 1], (t) => boxes((o) => src.sample(o).rgb, t, () => float(1))); }
    for (let i = LEVELS - 2; i >= 0; i--) {
      const from = i === LEVELS - 2 ? this.down[i + 1] : this.up[i + 1], wide: any = texture(from.texture), own: any = texture(this.down[i].texture);
      step(`glow up ${i}`, this.up[i], from, (t) => {
        const p = (x: number, y: number) => wide.sample(at.add(vec2(x, y).mul(t))).rgb;
        const tent = p(-1, -1).add(p(1, -1)).add(p(-1, 1)).add(p(1, 1)).add(p(0, -1).add(p(0, 1)).add(p(-1, 0)).add(p(1, 0)).mul(2)).add(p(0, 0).mul(4)).div(16);
        return vec4(own.sample(at).rgb.mul(1 - WIDER).add(tent.mul(WIDER)), 1);
      });
    }
    return this.wideTex;
  }

  dispose() { super.dispose(); for (const t of [...this.down, ...this.up]) t.dispose(); for (const s of this.steps) s.mat.dispose(); this.steps = []; }
}
export const glow = (input: any): any => nodeObject(new GlowNode(input) as any);
