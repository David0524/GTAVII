/**
 * Post stack: the 1974 film look (docs/STYLE_GUIDE.md §1, targets measured from 87 DOCUMERICA frames).
 *
 *   scene pass ─┬─ bloom (lamps, neon, lit windows)
 *               └─ halation (tight red-orange bleed around bright edges: emulsion back-scatter)
 *   → filmic tonemap + sRGB (renderOutput) → GRADE (display-referred):
 *       split-tone: shadows toward warm maroon #2e171d, highlights toward cream
 *       hue-selective saturation: reds/oranges/yellows keep, greens/blues drop (olive/teal-grey)
 *       warm lifted black, highlight roll-off below clip (nothing pure white)
 *   → vignette (≤12%) → grain (luminance-weighted, mids strongest) → FXAA
 * Every stage is toggled by the quality preset; all parameters are uniforms for tuning.
 * (TSL node graphs are typed loosely here: the three.js TSL typings are stricter than the runtime.)
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import {
  pass, renderOutput, uniform, vec3, vec4, float, luminance, mix, smoothstep, clamp, screenUV, screenSize, hash,
  length, sub, vec2, Fn, max, min, abs, mrt, output, normalView, velocity, builtinAOContext,
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { glow, type GlowNode } from './glow';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import type { QualitySettings } from '../engine/quality';

export const postUniforms = {
  gradeAmount: uniform(1),
  shadowTint: uniform(new THREE.Color(1.1, 0.88, 0.9)),
  highlightTint: uniform(new THREE.Color(1.05, 0.95, 0.8)), // cream highlights (target #d1b59e; the noon sky read grey-blue)
  coolDesat: uniform(0.58), // saturation kept on greens/blues
  warmSat: uniform(1.06),
  blackLift: uniform(new THREE.Color(0.03, 0.015, 0.018)),
  vignette: uniform(0.12),
  grain: uniform(0.035),
  frame: uniform(0),
  bloomStrength: uniform(0.38),
  midTint: uniform(new THREE.Color(1.12, 0.95, 0.86)), // rose-brown mids (target #794d44)
  halation: uniform(0.55),
  /** cutscene film controls (UI PostHost): exposure as a linear multiplier (2^EV), a grade tint and a contrast scale */
  exposure: uniform(1),
  filmTint: uniform(new THREE.Color(1, 1, 1)),
  filmContrast: uniform(1),
  /** HDR look: deep shade lifted before the tone curve, as an eye used to it sees it; 0 in the film look (shadowLift) */
  lift: uniform(0),
  /** the renderer's tone-mapping exposure, so the lift works on what is seen */
  viewExposure: uniform(1),
};

export type FilmGrade = 'auto' | 'dawn' | 'day' | 'dusk' | 'night' | 'tungsten' | 'fluorescent' | 'neon';
/** per-grade tint (display-referred multiplier) and contrast about mid-grey */
const GRADES: Record<Exclude<FilmGrade, 'auto'>, { tint: [number, number, number]; contrast: number }> = {
  dawn: { tint: [1.04, 0.98, 1.0], contrast: 0.94 },
  day: { tint: [1, 1, 1], contrast: 1 },
  dusk: { tint: [1.1, 0.94, 0.86], contrast: 1.04 },
  night: { tint: [0.86, 0.93, 1.08], contrast: 1.06 },
  tungsten: { tint: [1.14, 0.97, 0.76], contrast: 1.12 }, // warm amber, deep shadows
  fluorescent: { tint: [0.93, 1.06, 1.0], contrast: 0.88 }, // green-cyan cast, flat
  neon: { tint: [1.06, 0.9, 1.1], contrast: 1.08 },
};

/** The gain on a pixel of exposed scene luminance `x`: 1 + a well under `knee`, 1 far above it. Monotonic for a < 8, so nothing changes order. */
export const LIFT_KNEE = 0.03;
export const shadowGain = (x: number, a: number) => 1 + a / (1 + (x / LIFT_KNEE) ** 2);
/** how much (look critic and baked lighting, 24 Dec, measured with the baked light: paving under trees 45, darkest 1% 14 of 255; 1.5 made recesses gray) */
export const LIFT = 0.7;

/** what passes into the glow, in scene units, and how strong it is by day (the lamps bring it up) */
export function glowLevels(night: number, lightsOn: number, exposure: number) {
  const threshold = (2 / Math.max(0.05, exposure)) * (1 - night) + 0.35 * night;
  return { threshold, ceiling: Math.max(3, threshold * 3), strength: 0.24 + 0.76 * lightsOn };
}

export class PostFX {
  readonly post: THREE.PostProcessing;
  private glowNode: GlowNode | null = null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private scenePass: any;
  private q: QualitySettings;
  /** what the graph was built with (auto-quality turns glow off and on) */
  readonly glow = { bloom: false, halation: false };

  /** Ultra (U1 "the frame"): GTAO on indirect light only (a normal/depth pre-pass) and TRAA in place of FXAA */
  readonly ultra: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private aoNode: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private aoCtx: any = null;
  /** Ultra passes that are on (the bench turns them off one at a time to price them). */
  readonly ultraOn = { ao: true, traa: true };
  constructor(private renderer: THREE.WebGPURenderer, scene: THREE.Scene, private camera: THREE.Camera, q: QualitySettings, forceUltra = false) {
    this.post = new THREE.PostProcessing(renderer);
    this.q = q;
    // Ultra is WebGPU-first (docs/plans/ultra_tier.md section 2); forceUltra (?ultrapost=1) builds it on WebGL2 for testing only
    this.ultra = q.name === 'ultra' && (forceUltra || !!(renderer as unknown as { backend?: { isWebGPUBackend?: boolean } }).backend?.isWebGPUBackend);
    // Ultra's temporal AA replaces MSAA. It keeps last frame's depth by copying it, and WebGPU can't copy a 4-sample depth
    // into its single-sample history: the copy failed every frame and the history test read nothing (oversight 23 Dec)
    const ss = this.ultra ? { samples: 0 } : {};
    this.scenePass = pass(scene, camera, ss);
    if (this.ultra) {
      // pre-pass: view normals + depth for GTAO (half resolution, temporally filtered under TRAA)
      const pre = pass(scene, camera, ss); pre.setMRT(mrt({ output: normalView }));
      this.aoNode = ao(pre.getTextureNode('depth'), pre.getTextureNode(), camera);
      this.aoNode.resolutionScale = 0.5; this.aoNode.useTemporalFiltering = true;
      this.aoNode.radius.value = 0.6; this.aoNode.distanceExponent.value = 1.2; this.aoNode.thickness.value = 1.5; this.aoNode.samples.value = 12;
      // the occlusion reaches indirect light only (sky fill, bounce, env), never the sun or the lamps
      this.aoCtx = builtinAOContext(this.aoNode.getTextureNode().sample(screenUV).r);
      this.scenePass.contextNode = this.aoCtx;
      this.scenePass.setMRT(mrt({ output, velocity }));
    }
    this.build(q.bloom, q.halation);
  }

  /** Vehicles 23(b): compile `object` for the scene pass's own render context (its target, MRT and context node), so the
   *  NodeBuilderState cache key matches the frame's and the first real draw finds the programs built. three's
   *  compileAsync takes the renderer's target/MRT synchronously when called, so they are set, the compile started and the
   *  renderer restored in one synchronous block (nothing is held across an await: the itemThumb lesson, 9.3). */
  compileForFrame(renderer: THREE.WebGPURenderer, object: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene): Promise<void> {
    const sp = this.scenePass, r = renderer as unknown as { contextNode: unknown; getMRT(): unknown; setMRT(m: unknown): void; compileAsync(o: THREE.Object3D, c: THREE.Camera, s?: THREE.Scene): Promise<void> };
    const rt = renderer.getRenderTarget(), m = r.getMRT(), ctx = r.contextNode, vis = object.visible;
    let p: Promise<void>;
    try {
      object.visible = true;   // compileAsync gathers synchronously and skips invisible roots (vehicles ca1015db)
      renderer.setRenderTarget(sp.renderTarget); r.setMRT(sp._mrt ?? null);
      if (sp.contextNode) r.contextNode = sp._getContextNode ? sp._getContextNode(renderer) : sp.contextNode;
      p = r.compileAsync(object, camera, scene);
    } finally { renderer.setRenderTarget(rt); r.setMRT(m); r.contextNode = ctx; object.visible = vis; }
    return p.catch(() => undefined);
  }

  /** Bench/ladder: switch Ultra's GTAO or TRAA. GTAO off drops the pre-pass and the AO pass from the frame; TRAA off
   *  falls back to FXAA (and the camera jitter goes with the pipeline). Rebuilds the graph. */
  setUltraPasses(p: { ao?: boolean; traa?: boolean; aoSamples?: number }) {
    if (!this.ultra) return;
    if (p.aoSamples !== undefined) this.aoNode.samples.value = p.aoSamples; // a uniform: no rebuild
    const ao = p.ao ?? this.ultraOn.ao, tr = p.traa ?? this.ultraOn.traa;
    if (ao === this.ultraOn.ao && tr === this.ultraOn.traa) return; // the ladder re-applies whole levels: skip the recompile
    if (ao !== this.ultraOn.ao) { this.ultraOn.ao = ao; this.scenePass.contextNode = ao ? this.aoCtx : null; }
    this.ultraOn.traa = tr;
    this.build(this.glow.bloom, this.glow.halation);
  }

  /** Auto-quality: drop (or restore) bloom and halation. Nothing is rebuilt: the glow's passes stop and its strength goes to 0 (a rebuild here, seconds
   *  into play, was the empty picture of B31). The preset's own setting is the ceiling. */
  setGlow(on: boolean) { if (on === this.glowOn) return; this.glowOn = on; if (this.glowNode) this.glowNode.on = on; this.applyFilm(); }
  private glowOn = true;

  private build(withBloom: boolean, withHalation: boolean) {
    const P = postUniforms, q = this.q;
    this.glow.bloom = withBloom; this.glow.halation = withHalation;
    this.glowNode?.dispose(); this.glowNode = null;
    let color: any = this.scenePass.getTextureNode('output');
    // Ultra: temporal AA on the linear HDR image (before glow and tone mapping), jittered camera, velocity reprojection
    if (this.ultra && this.ultraOn.traa) color = (traa(color, this.scenePass.getTextureNode('depth'), this.scenePass.getTextureNode('velocity'), this.camera) as any).getTextureNode();
    let hdr: any = vec4(color);
    // Lens glow (and the film look's red halation) from one chain; a look without halation doesn't draw it
    const red = withHalation && this.base.halation > 0;
    if (withBloom || red) {
      const g = this.glowNode = glow(color) as GlowNode; g.on = this.glowOn;
      if (withBloom) hdr = hdr.add(vec4(g.wide.rgb.mul(P.bloomStrength), 0));
      if (red) hdr = hdr.add(vec4(g.tight.rgb.mul(vec3(1.0, 0.3, 0.1)).mul(P.halation), 0));
    }

    if (this.liftK > 0) { const x: any = luminance(hdr.rgb).mul(P.viewExposure).div(LIFT_KNEE).max(0); hdr = vec4(hdr.rgb.mul(float(1).add((P.lift as any).div(x.mul(x).add(1)))), hdr.a); }
    let ldr: any = renderOutput(vec4(hdr.rgb.mul(P.exposure), hdr.a)); // renderer tone mapping (ACES filmic) + sRGB
    if (this.punch) { const c: any = ldr.rgb.clamp(0, 1).pow(vec3(this.punch.pow)); ldr = vec4(mix(vec3(luminance(c)), c, this.punch.sat).clamp(0, 1), ldr.a); }

    const grade = Fn(([c0]: any[]) => {
      let c: any = c0.rgb;
      const l = luminance(c);
      // split-tone
      const ws = float(1).sub(smoothstep(0.0, 0.42, l));
      const wh = smoothstep(0.5, 0.95, l);
      c = mix(c, c.mul((P.shadowTint as any)), ws);
      c = mix(c, c.mul((P.highlightTint as any)), wh);
      c = mix(c, c.mul(P.midTint as any), float(1).sub(ws).sub(wh).max(0)); // rose-brown mids (#794d44 family)
      // hue-selective saturation: warmth = red/yellow dominance over blue
      const warm = clamp(c.r.sub(c.b).mul(3.0).add(0.35), 0, 1);
      const sat = mix(P.coolDesat, P.warmSat, warm);
      c = mix(vec3(luminance(c)), c, sat);
      // warm lifted black + highlight roll-off (p98 target ~0.9: nothing clips to white)
      c = c.mul(float(1).sub((P.blackLift as any).x)).add(P.blackLift as any);
      c = mix(c, min(c, vec3(0.93, 0.9, 0.83)).add(max(c.sub(0.93), 0).mul(0.25)), smoothstep(0.82, 1.0, c));
      c = mix(c0.rgb, c, P.gradeAmount);
      // cutscene grade: tint, then contrast about mid-grey
      c = c.mul(P.filmTint as any).sub(0.45).mul(P.filmContrast).add(0.45).max(0);
      return vec4(c, c0.a);
    });

    // a look without the film stock (HDR, the default) doesn't compute it either: only a cutscene's own tint and contrast stay
    const film = this.base.grade > 0;
    let out: any = q.grade && film ? grade(ldr) : vec4(vec4(ldr).rgb.mul(P.filmTint as any).sub(0.45).mul(P.filmContrast).add(0.45).max(0), 1);
    // vignette
    const d = length(sub(screenUV, vec2(0.5))).mul(1.3);
    if (this.base.vignette > 0) out = vec4(out.rgb.mul(float(1).sub(smoothstep(0.45, 1.0, d).mul(P.vignette))), out.a);
    // grain: luminance-weighted (strongest in mids), new pattern every frame
    if (q.grain && this.base.grain > 0) {
      const px = screenUV.mul(screenSize).floor();
      const n = hash(px.x.add(px.y.mul(1931.7)).add(P.frame.mul(7919.0))).sub(0.5); // both axes (a vec2 hash collapses to x -> stripes)
      const lm = luminance(out.rgb);
      const amp = P.grain.mul(float(1).sub(abs(lm.sub(0.45)).mul(1.6)).max(0.25));
      out = vec4(out.rgb.add(n.mul(amp)), out.a);
    }
    this.post.outputNode = this.ultra && this.ultraOn.traa ? out : q.taa || q.grade ? fxaa(out) : out; // Ultra's TRAA replaces FXAA
    this.post.outputColorTransform = false;
    this.post.needsUpdate = true;
  }

  /** Time-of-day look. Glow: by day only what is far brighter than the sky (sun glints, the sun) passes the threshold;
   *  the old fixed one let the whole sky through, and it veiled every shaded front (baked lighting, 23 Dec). At night it
   *  drops so lamps, neon and lit windows glow. Blue hour relaxes the cool desaturation and the warm shadow tint so cool
   *  fill can sit against warm practicals. */
  setTimeOfDay(night: number, blueHour: number, lightsOn = night) {
    const l = glowLevels(night, lightsOn, this.renderer.toneMappingExposure); this.glowDay = l.strength;
    if (this.glowNode) { this.glowNode.threshold.value = l.threshold; this.glowNode.ceiling.value = l.ceiling; }
    this.applyFilm();
    postUniforms.lift.value = this.liftK * LIFT;
    const P = postUniforms, k = Math.max(blueHour, night * 0.4);
    P.coolDesat.value = 0.58 + 0.37 * k;
    (P.shadowTint.value as THREE.Color).setRGB(1.1 - 0.16 * k, 0.88 + 0.08 * k, 0.9 + 0.16 * k);
  }

  // ---- film controls (UI PostHost.set every cutscene frame; reset at the end) -------------------------------------
  private base = { grade: 1, bloom: postUniforms.bloomStrength.value, vignette: postUniforms.vignette.value, halation: postUniforms.halation.value, grain: postUniforms.grain.value };
  private film = { ev: 0, evShown: 0, bloom: 1, vignette: 1, halation: 1, grain: 1, grade: 'auto' as FilmGrade };
  private lastT = 0;
  private glowDay = 1;
  /** contrast (a power on the display value) and saturation after the tone curve: AgX alone reads flat */
  private punch: { pow: number; sat: number } | null = null;
  /** the time-of-day bases the film multipliers scale, and the tone curve (render/look.ts). Rebuilds the graph. */
  private liftK = 0;
  setBase(b: { grade: number; bloom: number; vignette: number; halation: number; grain: number }, tone: THREE.ToneMapping, punch: { pow: number; sat: number } | null = null, lift = 0) {
    this.punch = punch; this.liftK = lift;
    postUniforms.gradeAmount.value = b.grade; Object.assign(this.base, b); this.applyFilm();
    this.renderer.toneMapping = tone;
    this.build(this.glow.bloom, this.glow.halation);
  }
  /** Cutscene film look. Multipliers scale the time-of-day defaults (1 = unchanged); exposureEV is eased over ~0.3 s.
   *  Not yet: DoF (dofFocusM, fStop, focalMm) and flare; weave and letterbox stay with UI (CSS). */
  setFilm(p: { exposureEV?: number; bloom?: number; vignette?: number; halation?: number; grain?: number; grade?: FilmGrade; /** the picture just cut: no easing, or every cut pumps */ cut?: boolean }) {
    const f = this.film;
    if (p.exposureEV !== undefined) f.ev = p.exposureEV;
    if (p.cut) f.evShown = f.ev;
    if (p.bloom !== undefined) f.bloom = p.bloom;
    if (p.vignette !== undefined) f.vignette = p.vignette;
    if (p.halation !== undefined) f.halation = p.halation;
    if (p.grain !== undefined) f.grain = p.grain;
    if (p.grade !== undefined) f.grade = p.grade;
    this.applyFilm();
  }
  resetFilm() { Object.assign(this.film, { ev: 0, bloom: 1, vignette: 1, halation: 1, grain: 1, grade: 'auto' }); this.applyFilm(); }
  private applyFilm() {
    const P = postUniforms, f = this.film, b = this.base;
    const lit = this.glowOn ? 1 : 0; P.bloomStrength.value = lit * b.bloom * 3 * this.glowDay * f.bloom; // x3: the old chain's five levels summed to 3, this one's to 1
    P.vignette.value = Math.min(0.6, b.vignette * f.vignette);
    P.halation.value = lit * b.halation * 1.5 * f.halation; P.grain.value = b.grain * f.grain;
    const g = f.grade === 'auto' ? GRADES.day : GRADES[f.grade] ?? GRADES.day;
    (P.filmTint.value as THREE.Color).setRGB(...g.tint); P.filmContrast.value = g.contrast;
  }

  render() {
    const now = performance.now(), dt = this.lastT ? Math.min(0.1, (now - this.lastT) / 1000) : 0; this.lastT = now;
    const f = this.film; f.evShown += (f.ev - f.evShown) * (1 - Math.exp(-dt / 0.1)); // ~0.3 s to settle
    postUniforms.exposure.value = Math.pow(2, f.evShown); postUniforms.viewExposure.value = this.renderer.toneMappingExposure;
    postUniforms.frame.value = (postUniforms.frame.value + 1) % 4096; this.post.render();
  }
}
