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
import { toneMappingExposure,
  pass, renderOutput, uniform, vec3, vec4, float, luminance, mix, smoothstep, clamp, screenUV, screenSize, hash,
  length, sub, vec2, Fn, max, min, abs, mrt, output, normalView, velocity, builtinAOContext, sRGBTransferEOTF, sRGBTransferOETF,
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import type { QualitySettings } from '../engine/quality';
import { WetReflectionNode } from './WetReflections';
import { wetU } from './wetness';
import { shimmer } from './Shimmer';
import { SteamNode } from './Steam';

/** HDR look: how strongly the eye opens into shade, day and night (?shadelift=<k> for A/B) */
const SHADE_LIFT = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('shadelift') ?? 0.7) : 0.7;

/** HDR look: how far sunlit whites come up to a real white (postUniforms.white) */
const WHITE = 0.1;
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
  /** the eye's own adjustment to shade (HDR look): how much more of the darkest light is let through, and the exposed scene
   *  luminance where that has halved. Open shade and sunlit street are seen at once, as they are by someone standing there */
  shadeLift: uniform(SHADE_LIFT), shadeKnee: uniform(0.03),
  /** the same by day, when the baked light brings most of it (0.7 made shaded brick gray, 0.2 lost dark skin), and a little of the color the lift takes from shade */
  /** the darkest values only: the curve pressed them to half of what a plain screen shows (green paint in a dark corner went black) */
  darkLift: uniform(1.5), darkNight: uniform(0.7), darkKnee: uniform(0.005),
  dayLift: uniform(0.5), shadeSat: uniform(0.1),
  /** screen luminance between which the HDR look's contrast and color come in */
  punchFrom: uniform(0.2), punchTo: uniform(0.5),
  /** how far a color keeps its own hue through the tone curve, which bleaches everything bright (HDR look) */
  hueKeep: uniform(0.8),
  /** the curve ends a sunlit white shirt at 220 of 255 and a clear day looked dusty: bright things come up to a real white (HDR look).
   *  Nothing in shade or on a sunlit road changes; a sunlit sidewalk moves from about 186 to 193, a white shirt from 222 to 244. Stronger (0.15),
   *  bright clouds burned out. Off under full cloud: no sun, nothing that has to be white (setTimeOfDay) */
  white: uniform(WHITE), whiteFrom: uniform(0.6), whiteTo: uniform(0.9),
  /** 0 by day .. 1 at night, HDR look: in the dark the eye loses color, red first, in whatever no lamp lights (weather, 2026-12-24) */
  rods: uniform(0),
  bloomStrength: uniform(0.38),
  midTint: uniform(new THREE.Color(1.12, 0.95, 0.86)), // rose-brown mids (target #794d44)
  halation: uniform(0.55),
  /** cutscene film controls (UI PostHost): exposure as a linear multiplier (2^EV), a grade tint and a contrast scale */
  exposure: uniform(1),
  filmTint: uniform(new THREE.Color(1, 1, 1)),
  filmContrast: uniform(1),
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

/** part of the HDR look since 2026-12-24 (?daylook=0 without it, =1 with the film look too): the sky stays out of
 *  the glow (it laid a blue veil over every shaded front), halation is not built at strength 0, and the HDR look's extra
 *  contrast is halved */
const DAY = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('daylook') : null;

export class PostFX {
  readonly post: THREE.PostProcessing;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private bloomNode: any = null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private scenePass: any;
  private q: QualitySettings;
  /** wet-street reflections (High, Ultra; null below): no pass and one compare while it is dry */
  readonly wet: WetReflectionNode | null = null;
  /** street steam: no pass and one compare unless a vent is near and in view */
  private hot = true;
  readonly steam: SteamNode;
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
    if (q.ssr) this.wet = new WetReflectionNode(this.scenePass.getTextureNode('output'), this.scenePass.getTextureNode('depth'), camera as THREE.PerspectiveCamera);
    wetU.ssr.value = this.wet ? 1 : 0;
    this.hot = q.name !== 'low'; // no boiling air on Low: not in its shader at all
    this.steam = new SteamNode(this.scenePass.getTextureNode('depth'), camera as THREE.PerspectiveCamera, q.name === 'low' ? 0.25 : 0.5, q.name === 'low' ? 16 : q.name === 'medium' ? 12 : 16);
    this.build(q.bloom, q.halation);
  }

  /** the scene pass's target and settings, for pictures its materials are already compiled for (own/mirrors.ts) */
  get like(): { renderTarget: THREE.RenderTarget; mrt: unknown; context: unknown } { const sp = this.scenePass; return { renderTarget: sp.renderTarget, mrt: sp._mrt ?? null, context: sp.contextNode ? (sp._getContextNode ? sp._getContextNode(this.renderer) : sp.contextNode) : null }; }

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

  /** Auto-quality: drop (or restore) bloom and halation. Rebuilds the graph, so it costs one shader compile; the preset's
   *  own setting is the ceiling. */
  setGlow(on: boolean) {
    const b = on && this.q.bloom, h = on && this.q.halation;
    if (b === this.glow.bloom && h === this.glow.halation) return;
    this.build(b, h);
  }

  private build(withBloom: boolean, withHalation: boolean) {
    const P = postUniforms, q = this.q;
    this.glow.bloom = withBloom; this.glow.halation = withHalation;
    this.bloomNode = null;
    let color: any = this.scenePass.getTextureNode('output');
    // Ultra: temporal AA on the linear HDR image (before glow and tone mapping), jittered camera, velocity reprojection
    if (this.ultra && this.ultraOn.traa) color = traa(color, this.scenePass.getTextureNode('depth'), this.scenePass.getTextureNode('velocity'), this.camera);
    // (the scene pass's alpha is the wet ground's mask, so nothing past this point may use it)
    let hdr: any = this.wet ? this.wet.resolve(color) : vec4(vec4(color).rgb, 1);
    if (this.hot) { const src = color.getTextureNode ? color.getTextureNode() : color; hdr = shimmer(hdr, src, this.scenePass.getTextureNode('depth'), this.camera as THREE.PerspectiveCamera); } // hot asphalt
    hdr = this.steam.over(hdr);
    // Clamp what feeds bloom/halation: the sun disc is enormous in HDR and would otherwise flood the whole
    // frame when looking toward the sunset. Lamps, neon and windows (~1-4) still bloom fully.
    let glowIn: any = vec4(min(vec4(color).rgb, vec3(3.0)), 1);
    // the sky writes no depth: what is still at the far plane is sky
    if (DAY === '1' || (this.punch && DAY !== '0')) { glowIn = glowIn.mul(this.scenePass.getTextureNode('depth').r.lessThan(0.9999999).select(float(1), float(0))); if (this.base.halation === 0) withHalation = false; }
    if (withBloom) { this.bloomNode = bloom(glowIn, 1, 0.45, 1.2); hdr = hdr.add(this.bloomNode.mul(P.bloomStrength)); } // threshold above sky by day; lowered at night
    if (withHalation) hdr = hdr.add(vec4(bloom(glowIn, 1, 0.08, 1.0).rgb.mul(vec3(1.0, 0.3, 0.1)).mul(P.halation), 0));

    // a few instructions in the pass that runs anyway: no texture, no pass
    if (this.punch) {
      const x: any = (luminance(hdr.rgb) as any).mul(P.exposure).mul(toneMappingExposure).div(P.shadeKnee);
      hdr = vec4(hdr.rgb.mul(float(1).add(mix(P.dayLift, P.shadeLift, P.rods).div(x.mul(x).add(1))).add((mix(P.darkLift, P.darkNight, P.rods) as any).div((x as any).mul(P.shadeKnee).div(P.darkKnee).pow(2).add(1)))), 1);
    }
    let ldr: any = renderOutput(vec4(hdr.rgb.mul(P.exposure), 1)); // renderer tone mapping (ACES filmic) + sRGB
    // the look's extra contrast and color, on luminance and only from the mid-tones up: on every channel and in the darks too it took a
    // third of the blue out of deep skin in shade (brown went orange) and pressed down what the shade lift had just raised
    if (this.punch) {
      // the curve sets how bright, the scene sets the hue: AgX bleaches whatever is bright, so gold stone, brick and sunlit skin came out chalky.
      // Lights too strong to show in their own color (neon, lamps, the sun) still go pale, as they do in the eye
      const lit: any = hdr.rgb.mul(P.exposure).mul(toneMappingExposure), low: any = (sRGBTransferEOTF as any)(ldr.rgb.clamp(0, 1)), t: any = lit.mul((luminance(low) as any).div((luminance(lit) as any).max(1e-6))).toVar();
      const keep: any = (P.hueKeep as any).mul(smoothstep(0.9, 1.3, max(t.r, max(t.g, t.b))).oneMinus()).toVar();
      const c: any = (sRGBTransferOETF as any)(mix(low, t.clamp(0, 1), keep)).toVar(), l: any = (luminance(c) as any).max(1e-4), k: any = max(smoothstep(P.punchFrom, P.punchTo, l), P.rods as any).toVar() /* at night all the way down: neon streets want their depth */, L0: any = l.pow(float(1).add(k.mul(this.punch.pow - 1))).toVar(), L: any = L0.mul(smoothstep(P.whiteFrom, P.whiteTo, L0).mul(P.white).add(1)).toVar();
      const dim: any = (P.rods as any).div(L.mul(L).mul(30).add(1)); // night: the eye loses color in the dark and sees it bluer
      const q: any = mix(vec3(L).mul(mix(vec3(1), vec3(0.88, 1, 1.2), dim)), c.mul(L.div(l)), dim.mul(-0.6).add(1).mul(float(1).add(k.mul(keep.oneMinus()).mul(this.punch.sat - 1)).add(k.oneMinus().mul(P.shadeSat)))).max(0).toVar(), over: any = max(q.r, max(q.g, max(q.b, 1))).toVar();
      // too bright for the screen: the color goes pale as a whole. Cut off channel by channel, the sky beside the sun turned cyan
      ldr = vec4(mix(q.div(over), vec3(1), over.sub(1).clamp(0, 1)), ldr.a);
    }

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

    // a look without the film stock (HDR) doesn't compute it either: only a cutscene's own tint and contrast stay (engine 9.4.4)
    let out: any = q.grade && this.base.grade > 0 ? grade(ldr) : vec4(vec4(ldr).rgb.mul(P.filmTint as any).sub(0.45).mul(P.filmContrast).add(0.45).max(0), 1);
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

  /** Time-of-day look: night lowers the bloom threshold (lit windows and lamps get a little glow); blue hour
   *  relaxes the cool desaturation and the warm shadow tint so cool fill can sit against warm practicals. */
  setTimeOfDay(night: number, blueHour: number, overcast = 0) {
    postUniforms.white.value = WHITE * (1 - overcast);
    if (this.bloomNode?.threshold) this.bloomNode.threshold.value = 1.2 - 0.85 * night;
    this.applyFilm();
    const P = postUniforms, k = Math.max(blueHour, night * 0.4);
    P.coolDesat.value = 0.58 + 0.37 * k; P.rods.value = Math.max(0, night - 0.35) / 0.65;
    (P.shadowTint.value as THREE.Color).setRGB(1.1 - 0.16 * k, 0.88 + 0.08 * k, 0.9 + 0.16 * k);
  }

  // ---- film controls (UI PostHost.set every cutscene frame; reset at the end) -------------------------------------
  private base = { grade: 1, bloom: postUniforms.bloomStrength.value, vignette: postUniforms.vignette.value, halation: postUniforms.halation.value, grain: postUniforms.grain.value };
  private film = { ev: 0, evShown: 0, bloom: 1, vignette: 1, halation: 1, grain: 1, grade: 'auto' as FilmGrade };
  private lastT = 0;
  /** contrast (a power on the display value) and saturation after the tone curve: AgX alone reads flat */
  private punch: { pow: number; sat: number } | null = null;
  /** the time-of-day bases the film multipliers scale, and the tone curve (render/look.ts). Rebuilds the graph. */
  setBase(b: { grade: number; bloom: number; vignette: number; halation: number; grain: number }, tone: THREE.ToneMapping, punch: { pow: number; sat: number } | null = null) {
    this.punch = punch && DAY !== '0' ? { pow: 1 + (punch.pow - 1) / 2, sat: punch.sat } : punch;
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
    P.bloomStrength.value = b.bloom * f.bloom; P.vignette.value = Math.min(0.6, b.vignette * f.vignette);
    P.halation.value = b.halation * f.halation; P.grain.value = b.grain * f.grain;
    // the cutscenes' tints are film color: only with the film look. In the HDR look warm comes from the lamps in the scene and blue from the sky (oversight, 2026-12-25)
    const g = f.grade === 'auto' || !(this.base.grade > 0) ? GRADES.day : GRADES[f.grade] ?? GRADES.day;
    (P.filmTint.value as THREE.Color).setRGB(...g.tint); P.filmContrast.value = g.contrast;
  }

  render() {
    const now = performance.now(), dt = this.lastT ? Math.min(0.1, (now - this.lastT) / 1000) : 0; this.lastT = now;
    const f = this.film; f.evShown += (f.ev - f.evShown) * (1 - Math.exp(-dt / 0.1)); // ~0.3 s to settle
    postUniforms.exposure.value = Math.pow(2, f.evShown);
    postUniforms.frame.value = (postUniforms.frame.value + 1) % 4096; this.post.render();
  }
}
