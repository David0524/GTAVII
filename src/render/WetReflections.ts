/**
 * Reflections on wet ground (weather, 2026-12-23): High and Ultra.
 *
 * The ground is the only reflector, and it is level, so this needs no normal or roughness target: the ground material
 * writes how mirror-like it is into the scene pass's spare alpha (1 = not wet), and the surface is "up" plus the drops'
 * ripples. Whatever is drawn over the ground (people, cars, decals) restores alpha 1 by itself.
 *   trace      half resolution, wet pixels only: a screen-space march to the ray's exit from the screen (24 steps, 4
 *              bisections). A ray that finds nothing takes the picture where it leaves the frame (sky, or the wall
 *              going on upwards), and the sky's horizon colour if something nearer stands there; the shops and lamps
 *              out there come from a short list (render/streetGlow.ts).
 *   smear      half resolution, wet pixels only: a vertical blur (mips) that grows with the film's roughness (wet asphalt smears
 *              lights into streaks towards the viewer). 19 samples a pixel: at full size it was a tenth of the frame.
 *   resolve    in the post graph, wet pixels only: one sample of the smear, then Fresnel over the shaded ground.
 * Dry: no pass is drawn and the resolve is one uniform compare.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import {
  Break, Fn, If, Loop, abs, clamp, dot, float, getViewPosition, int, max, min, mix, mx_noise_float, mx_noise_vec3, normalize, passTexture, reflect,
  select, smoothstep, texture, uniform, uv, vec2, vec3, vec4,
} from 'three/tsl';
import { skyK } from './flash';
import { offscreenGlow } from './streetGlow';
import { lampUniforms } from './lampLight';
import { rippleSlope, waterFresnel, wetU } from './wetness';

const STEPS = 24, REFINE = 4, TAPS = 9;
const quad = /*@__PURE__*/ new (THREE.QuadMesh as any)(), size = /*@__PURE__*/ new THREE.Vector2();
let state: any;

/** how mirror-like (0 film .. 1 standing water) and how covered the ground is, from the mask it wrote */
export const FILM_MASK = 0.35;
const sharpOf = (m: any): any => smoothstep(FILM_MASK, 0.95, m);
const coverOf = (m: any): any => clamp(m.div(FILM_MASK), 0, 1); // (in step with the film: with a curve that was full at a third, every puddle wore a flat ring, like paper on paper)

/** the sky along a world direction, as rgb and how much of it is up: set by main before the post graph is built */
export const mirrorSky: { at: ((d: any) => { rgb: any; amount: any }) | null } = { at: null };
const Base = THREE.Node as any, NodeMaterial = THREE.NodeMaterial as any;
export class WetReflectionNode extends Base {
  static get type() { return 'WetReflectionNode'; }
  readonly target = new THREE.RenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  /** the blurred mirror */
  readonly soft = new THREE.RenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  private rows: any = uniform(540);
  private softMat: any = new NodeMaterial();
  scale = 0.5;
  /** passes drawn so far (tests: it must stand still on a dry street) */
  passes = 0;
  private mat: any = new NodeMaterial();
  private proj: any; private projInv: any; private view: any; private camWorld: any; private near: any;
  private out: any;
  /** the graph is rebuilt per output pass, the trace material once */
  constructor(private color: any, private depth: any, private camera: THREE.PerspectiveCamera) {
    super('vec4');
    this.updateBeforeType = 'frame';
    this.target.texture.name = 'WetReflections';
    this.proj = uniform(camera.projectionMatrix); this.projInv = uniform(camera.projectionMatrixInverse);
    this.view = uniform(camera.matrixWorldInverse); this.camWorld = uniform(camera.matrixWorld); this.near = uniform(camera.near);
    this.out = passTexture(this as any, this.soft.texture); // (the picture's only link to these passes: without a read of it nothing is drawn)
    this.mat.name = 'WetReflections.Trace'; this.soft.texture.name = 'WetReflections.Smear'; this.softMat.name = 'WetReflections.Smear';
  }
  setSize(w: number, h: number) { for (const t of [this.target, this.soft]) t.setSize(Math.max(1, Math.round(w * this.scale)), Math.max(1, Math.round(h * this.scale))); }

  updateBefore(frame: any) {
    if (wetU.wet.value <= 0.001 || wetU.ssr.value < 0.5) return;
    const { renderer } = frame;
    renderer.getDrawingBufferSize(size); this.setSize(size.x, size.y); this.rows.value = this.target.height; this.near.value = this.camera.near;
    state = THREE.RendererUtils.resetRendererState(renderer, state);
    quad.material = this.mat; quad.name = 'Wet street [ Reflections ]';
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(this.target); quad.render(renderer); this.passes++;
    quad.material = this.softMat; quad.name = 'Wet street [ Smear ]'; renderer.setRenderTarget(this.soft); quad.render(renderer);
    THREE.RendererUtils.restoreRendererState(renderer, state);
  }

  private worldOf(viewPos: any) { return this.camWorld.mul(vec4(viewPos, 1)).xyz; }

  setup(builder: any) {
    const { color, depth, proj, projInv, view } = this;
    const zAt = (p: any): any => getViewPosition(p, depth.sample(p).r, projInv).z;
    const isSky = (p: any): any => depth.sample(p).r.greaterThanEqual(0.9999999);
    this.mat.fragmentNode = Fn(() => {
      const p: any = uv(), m: any = float(1).sub(color.sample(p).a).toVar(), out: any = vec4(0).toVar();
      If(m.greaterThan(0.02), () => {
        const P: any = getViewPosition(p, depth.sample(p).r, projInv).toVar(), W: any = this.worldOf(P).toVar();
        const dist: any = P.length();
        const rip: any = vec2(0).toVar();
        If(wetU.rain.greaterThan(0.01).and(m.greaterThan(FILM_MASK)).and(dist.lessThan(30)), () => {
          rip.assign(rippleSlope(W.xz, wetU.time, wetU.rain).mul(sharpOf(m)).mul(smoothstep(30, 8, dist)));
        });
        // no road is flat: a slow roll that bends the picture (standing water levels it), and small waves
        const roll: any = (mx_noise_vec3 as any)(vec3(W.x.mul(0.8), W.z.mul(0.8), 4.2)).xy.mul(0.014).add((mx_noise_vec3 as any)(vec3(W.x.mul(0.23), W.z.mul(0.23), 7.7)).xy.mul(0.016)).add((mx_noise_vec3 as any)(vec3(W.x.mul(6), W.z.mul(6), 1.7)).xy.mul(0.012).mul(smoothstep(35, 6, dist)).mul(sharpOf(m))); // (standing water only: on a thin film these 17 cm lumps broke a lamp's streak into specks)
        rip.addAssign(roll.mul(float(0.36).add(sharpOf(m).mul(0.09)))); // (0.03 of slope is three degrees: rays flew over the roof of a taxi and brought back sky. The blur frays the edges now)
        const N: any = normalize(view.mul(vec4(rip.x, 1, rip.y, 0)).xyz), V: any = P.div(dist);
        const R: any = reflect(V, N).toVar();
        // the ray's far end, kept in front of the camera; then its track in clip space, cut where it leaves the screen
        const L: any = select(R.z.greaterThan(-1e-4), min(float(600), P.z.negate().sub(this.near.mul(2)).max(0).div(max(R.z, 1e-4))), float(600));
        const E: any = P.add(R.mul(L));
        const h0: any = proj.mul(vec4(P, 1)), h1: any = proj.mul(vec4(E, 1));
        const toUv = (h: any): any => { const s: any = h.xy.div(h.w).mul(0.5).add(0.5); return vec2(s.x, s.y.oneMinus()); };
        const a: any = toUv(h0).toVar(), dUv: any = toUv(h1).sub(a).toVar();
        const lim = (o: any, d: any): any => select(abs(d).lessThan(1e-5), float(1), max(o.negate().div(d), o.oneMinus().div(d)));
        const tEnd: any = clamp(min(lim(a.x, dUv.x), lim(a.y, dUv.y)), 0, 1).mul(0.998).toVar();
        const k0: any = float(1).div(P.z), k1: any = float(1).div(E.z);
        const rayZ = (t: any): any => float(1).div(mix(k0, k1, t));
        const prev: any = float(0).toVar(), t: any = float(0).toVar(), hit: any = float(0).toVar(), prevZ: any = P.z.toVar();
        Loop({ start: int(0), end: int(STEPS), type: 'int', condition: '<' }, ({ i }: any) => {
          // finer near the foot of the reflection, where cars and people meet the ground
          const s: any = float(i).add(0.85).div(STEPS); t.assign(tEnd.mul(min(s.mul(s).mul(0.5).add(s.mul(0.5)), 1)));
          const q: any = a.add(dUv.mul(t)), rz: any = rayZ(t).toVar(), sz: any = zAt(q).toVar();
          If(sz.greaterThan(rz).and(sz.sub(rz).lessThan(max(abs(rz.sub(prevZ)).mul(1.5), 0.9).add(abs(rz).mul(0.02)))), () => { hit.assign(1); Break(); });
          prev.assign(t); prevZ.assign(rz);
        });
        If(hit.greaterThan(0.5), () => {
          const lo: any = prev.toVar(), hi: any = t.toVar();
          Loop({ start: int(0), end: int(REFINE), type: 'int', condition: '<' }, () => {
            const mid: any = lo.add(hi).mul(0.5).toVar();
            If(zAt(a.add(dUv.mul(mid))).greaterThan(rayZ(mid)), () => { hi.assign(mid); }).Else(() => { lo.assign(mid); });
          });
          t.assign(hi);
        }).Else(() => { t.assign(tEnd); });
        const q: any = clamp(a.add(dUv.mul(t)), 0.001, 0.999).toVar();
        const behind: any = hit.greaterThan(0.5).or(isSky(q)).or(zAt(q).lessThan(rayZ(t).add(4)));
        const c: any = select(behind, color.sample(q).rgb, vec3(wetU.sky as any).mul(0.45)).toVar();
        // open sky: looked up along the mirrored ray, not taken from the frame's edge, so the street has the clouds that are really there
        const dirW: any = normalize(this.camWorld.mul(vec4(R, 0)).xyz).toVar();
        if (mirrorSky.at) { const s = mirrorSky.at(dirW); If(hit.lessThan(0.5).and(isSky(q)), () => {
          c.assign(mix(c, s.rgb, s.amount));
          If((skyK as any).greaterThan(0.001), () => { // a bolt is drawn on the sky, not in it: taken from the frame where the mirrored ray points
            const h: any = proj.mul(vec4(P.add(R.mul(3000)), 1)), f: any = toUv(h); If(h.w.greaterThan(0).and(f.x.greaterThan(0)).and(f.x.lessThan(1)).and(f.y.greaterThan(0)).and(f.y.lessThan(1)), () => { c.assign(max(c, color.sample(f).rgb.mul(isSky(f).select(float(1), float(0))))); });
          });
        }); }
        // left the screen: the shops and lamps it would have met out there
        If(hit.lessThan(0.5), () => {
          const g: any = offscreenGlow(W, dirW).toVar();
          c.assign(select(behind, c, mix(c, vec3(wetU.sky as any).mul(0.1), g.a))); // a wall there, not sky
          c.assign(max(c, g.rgb));
        });
        // a lit shop is some 100 cd/m2 and the wet sidewalk before it about 1; the picture holds them at a few to one, so the
        // mirror gives back what is missing there (not to lamps and neon, which are drawn as bright as they are)
        const lc: any = dot(c, vec3(0.2126, 0.7152, 0.0722)); c.mulAssign(smoothstep(0.04, 0.25, lc).mul(smoothstep(2, 0.8, lc)).mul(hit).mul(lampUniforms.on).mul(2).add(1));
        const lit: any = min(c, vec3(mix(float(2.2), float(12), lampUniforms.on))); // (by day a signal's lens is drawn far brighter than it stands against the sky: a red pool on the road from a lens the eye sees white)
        // alpha: a weight, 1 for walls and sky, up to 8 for what stands close to its own mirror image. A rough mirror is sharp at the foot of a thing and
        // melts with the distance; blurred all alike, a person or a taxi drowned in the bright sky beside it (look critic)
        const met: any = getViewPosition(q, depth.sample(q).r, projInv).toVar(), close: any = hit.mul(smoothstep(15, 4, met.sub(P).length())).mul(smoothstep(3.4, 2.3, this.worldOf(met).y.sub(W.y))), // (what stands on the road, not a signal hanging over it)
          w: any = close.mul(7).add(1);
        out.assign(vec4(lit.mul(w), w));
      });
      return out;
    })().context(builder.getSharedContext());
    this.softMat.fragmentNode = this.smear().context(builder.getSharedContext());
    this.mat.needsUpdate = this.softMat.needsUpdate = true;
    return this.out;
  }

  /** the smear: half size like the trace, wet pixels only. rgb the blurred mirror, alpha how much of it there is (rgb is multiplied by it, so the edge of a car takes nothing from the car) */
  private smear(): any {
    const { color, depth, projInv } = this;
    return Fn(() => {
      const p: any = uv(), out: any = vec4(0).toVar(), m: any = float(1).sub(color.sample(p).a).toVar();
      If(m.greaterThan(0.02), () => {
        const P: any = getViewPosition(p, depth.sample(p).r, projInv), dir: any = normalize(this.camWorld.mul(vec4(P, 0)).xyz);
        // (rain keeps standing water moving: its mirror smears almost as wet asphalt's does, or a wall's windows are rows of white dots)
        const sharp: any = sharpOf(m).mul(mix(float(1), float(0.4), smoothstep(0, 0.4, wetU.rain))).toVar();
        // wide taps read a coarser mip instead of dithering: small bright signs smear smoothly, with no pattern
        const foot: any = clamp(texture(this.target.texture, p).level(float(2.2)).a.sub(1).div(7), 0, 1).toVar();
        const graze: any = smoothstep(0.24, 0.05, dir.y.negate()).toVar(), reach: any = float(1).sub(foot.mul(0.8)).mul(mix(mix(float(0.1), float(0.16), lampUniforms.on), mix(float(0.0015), float(0.012), graze) /* (0.035 drew a wall's windows as upright stripes in a puddle) */, sharp)), side: any = dir.y.mul(dir.y).mul(0.8), lod: any = mix(side.mul(8).min(1).add(mix(float(2.1), float(2.6), lampUniforms.on)), graze.mul(1.8), sharp.sqrt()).sub(foot.mul(1.5)); // (looking down the taps spread sideways: coarser there, or a lamp is a heap of blobs)
        // looking down the smear is round, along the street it is a thin vertical streak
        // on wet asphalt the mirror has no straight edge: the grain throws it sideways, further the nearer it lies, and each patch of film a little to its own side (standing water keeps it)
        const P2: any = this.camWorld.mul(vec4(P, 1)).xz, rag: any = float(1).sub(sharp).mul(float(1).sub(graze.mul(0.75))).toVar();
        const fray: any = (mx_noise_float as any)(vec3(P2.x.mul(1.7), P2.y.mul(1.7), 5.1)).mul(0.6).add((mx_noise_float as any)(vec3(P2.x.mul(9), P2.y.mul(9), 8.3)).mul(0.4)).mul(mix(float(0.046), float(0.024), lampUniforms.on)).mul(mix(float(1), float(0.4), smoothstep(0, 0.4, wetU.rain))) /* (under rain the film is whole: headlights broke into lumps) */.mul(rag).mul(float(1).sub(foot.mul(0.55))).toVar();
        const wide: any = max(clamp(side, 0.07, 0.9), rag.mul(mix(float(0.62), float(0.3), lampUniforms.on)));
        // never finer than the way from one tap to the next, or a headlight is a row of beads (at 1080 lines it was: vehicles)
        const throwOut: any = mix(mix(float(0.75), float(0.3), smoothstep(0, 0.3, wetU.rain)), float(0.3), lampUniforms.on); // (by dry day wider: the sky's band began at a ruled upright line)
        const coarse: any = max(lod, reach.mul(this.rows).div(TAPS).max(1).log2().add(0.7)).toVar(), sum: any = vec4(0).toVar();
        let weights = 0; for (let i = -TAPS; i <= TAPS; i++) weights += Math.exp(-2.2 * (i / TAPS) ** 2);
        for (let i = -TAPS; i <= TAPS; i++) {
          // (the smear runs further towards the viewer than away: these taps look up the street more than down)
          // (tap spacing ~ one texel of that mip, or a lamp breaks into blobs)
          const f = i / TAPS, g = Math.exp(-2.2 * f * f), o: any = (vec2 as any)(reach.mul(wide).mul(throwOut).mul( Math.sin(i * 2.4)), reach.mul(f - 0.3));
          const tap: any = texture(this.target.texture, p.add(o).add(vec2(fray, 0))).level(coarse);
          sum.addAssign(tap.mul(g));
        }
        // alpha: 1/8 where there is a mirror image at all, up to 1 at the foot of a thing (its weight, blurred along: read by itself it came in blocks)
        const there: any = smoothstep(0, 0.05, sum.a).mul(clamp(sum.a.div(weights), 1, 8)).div(8);
        out.assign(vec4(sum.rgb.div(max(sum.a, 1e-3)).mul(there), there));
      });
      return out;
    })();
  }

  /** the shaded picture with the wet ground's reflections laid over it. `hdr`: the picture to lay them on */
  resolve(hdr: any): any {
    const { color, depth, projInv } = this;
    return Fn(() => {
      const c: any = vec3(hdr.rgb).toVar(), p: any = uv();
      If(wetU.wet.greaterThan(0.001).and(wetU.ssr.greaterThan(0.5)), () => {
        const m: any = float(1).sub(color.sample(p).a).toVar();
        If(m.greaterThan(0.02), () => {
          const P: any = getViewPosition(p, depth.sample(p).r, projInv), dir: any = normalize(this.camWorld.mul(vec4(P, 0)).xyz);
          // (rain keeps standing water moving: its mirror smears almost as wet asphalt's does, or a wall's windows are rows of white dots)
          const sharp: any = sharpOf(m).mul(mix(float(1), float(0.4), smoothstep(0, 0.4, wetU.rain))).toVar(), rough: any = mix(float(0.42), float(0.03), sharp);
          // (far standing water is never flat: its mirror softens and weakens towards the grazing angle)
          const graze: any = smoothstep(0.24, 0.05, dir.y.negate()).toVar(), soft: any = this.out.sample(p).toVar();
          const foot: any = clamp(soft.a.mul(8).sub(1).div(7), 0, 1).toVar(), raw: any = soft.rgb.div(max(soft.a, 1e-3)).toVar(), L: any = dot(raw, vec3(0.2126, 0.7152, 0.0722));
          // next to the film's smear a mirror of the sky round the sun is a white cut-out: its brightest part is held down
          const refl: any = raw.mul(mix(float(1), float(1).div(L.mul(0.3).add(1)), sharp)), F: any = waterFresnel(dir.y.negate(), rough).mul(mix(coverOf(m), coverOf(m).sqrt(), graze)) /* (at a slant one looks over the stones' dry tops into the wet between them: far off even a damp road shines) */.mul(smoothstep(0, 0.1, soft.a)).mul(mix(float(1), float(0.55), sharp.mul(graze)))
            // looked at from above, the grit stands out of a thin film and only specks of it mirror: the sky's band ends a few metres before the feet. Standing water keeps it
            .mul(mix(float(1).sub(smoothstep(0.1, 0.45, dir.y.negate()).mul(mix(float(0.7), float(0.35), lampUniforms.on))), float(1), sharp));
          c.assign(mix(c, refl, min(F.mul(float(1).add(foot.mul(4))), 0.85))); // (close to a thing the grain has no room to scatter its image: the film mirrors it nearly as water does)
        });
      });
      return vec4(c, 1);
    })();
  }
  dispose() { this.target.dispose(); this.mat.dispose(); this.soft.dispose(); this.softMat.dispose(); }
}
void dot;
