/**
 * Photographic sky (look step 2b, RENDER_TARGET_GTA6 row "physical sky + HDRI blend per time/weather").
 *
 * Keyframes are CC0 Poly Haven "pure sky" HDRIs baked by tools/textures/hdri.py (sun removed, upper hemisphere, 8-bit
 * with a linear scale). For the current weather set, the two keyframes nearest the real sun elevation (morning and
 * evening kept apart) are cross-faded on a sphere drawn over the analytic SkyMesh:
 *   - rotated so each photograph's sun sits at our sun's azimuth (its aureole and warm horizon line up with the light),
 *   - each scaled so its cosine-weighted mean matches the analytic sky's at this moment (preetham() on the CPU, plus the
 *     twilight dome), so the exposure already tuned against the analytic sky holds; the photograph brings colour,
 *     gradients and cloud,
 *   - below the horizon, the horizon colour darkened towards a warm street bounce (for the IBL capture),
 *   - our own sun disc drawn on top at the true position.
 * The same sphere is what Atmosphere.updateEnvironment captures into the PMREM, so reflections and IBL follow it.
 */
import * as THREE from 'three/webgpu';
import { uniform, texture, normalize, vec2, vec3, float, atan, acos, clamp, mix, smoothstep, max, min, dot, pow, PI, positionWorld, cameraPosition, fract, Fn, If } from 'three/tsl';
import { hazeTint } from './haze';
import { cloudAtSun } from './cloudShade';
import { flashSky, shelf } from './flash';

interface Keyframe { id: string; file: string; scale: number; mean: number[]; horizon: number[]; away?: number[]; toward?: number[]; sun: { found: boolean; u: number } }
interface SetEntry { id: string; el: number; side: 'am' | 'pm' | 'any' }
interface Index { keyframes: Record<string, Keyframe>; sets: Record<string, SetEntry[]> }

/** u of the sun in the photographs whose sun was not detected (dawn/dusk/night/overcast): the series' median */
const DEFAULT_SUN_U = 0.6;
const lum = (c: ArrayLike<number>) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;

export class HdriSky {
  readonly mesh: THREE.Mesh;
  /** 0 = analytic sky only, 1 = photograph only (eased in as textures arrive) */
  readonly amount = uniform(0);
  /** the brightest a cloud before the sun gets in its middle, in the sky's own units (its aureole is far brighter) */
  readonly cloudLight = uniform(1);
  private readonly gainA = uniform(1);
  private readonly gainB = uniform(1);
  private readonly offA = uniform(0);
  private readonly offB = uniform(0);
  private readonly t = uniform(0);
  readonly saturation = uniform(1.3);
  /** horizon haze: the sky sinks into the fog colour over the last few degrees, so the far ground (all fog) meets it
   *  without an edge (oversight 12-23: a bright strip under the night sky). 0 in the film look, 1 in the HDR look */
  readonly hazeK = uniform(0);
  readonly haze = uniform(new THREE.Color(0.5, 0.5, 0.5));
  /** ceiling on `amount` (Atmosphere lowers it at twilight and night, where the analytic sky's colour shows through) */
  maxAmount = 1;
  /** the photographs of a dry day: 'clear', or weather's 'high' and 'broken' (world/air.ts). Nights are the same picture in all */
  clouds: 'clear' | 'high' | 'broken' = 'clear';
  readonly sunDir = uniform(new THREE.Vector3(0, 1, 0));
  readonly sunDisc = uniform(new THREE.Color(0, 0, 0));
  /** how bright the sky round a low sun may stand, in the sky's own units: above it the light is held back and the colour kept, as an eye sees a sunset */
  readonly glareCap = uniform(1e6);
  /** 1: the sun stands near the horizon */
  readonly lowSun = uniform(0);
  /** 1: a sun is up (or just down), and round it the photograph covers the analytic sky altogether */
  readonly ownSun = uniform(0);
  /** the moon: where, and how bright its lit part stands on the screen (0: none) */
  readonly moonDir = uniform(new THREE.Vector3(0, -1, 0)); readonly moonK = uniform(0); /** its light's hue: amber near the horizon */ readonly moonC = uniform(new THREE.Color(1, 0.96, 0.87)); /** its light against the full moon's: the glare goes with it */ readonly moonLit = uniform(0);
  /** the light the air round it scatters, added to the photograph */
  readonly goldC = uniform(new THREE.Color(0, 0, 0)); goldK = 4; discK = 14;
  readonly ground = uniform(new THREE.Color(0.3, 0.22, 0.16));
  private index: Index | null = null;
  private loader = new THREE.TextureLoader();
  private cache = new Map<string, THREE.Texture | 'loading'>();
  private curA = ''; private curB = '';
  /** set when the pair or a texture changed: Atmosphere re-captures the environment */
  dirty = false;
  /** linear horizon colour of the current blend (fog follows it) */
  readonly horizon = new THREE.Color();
  /** the horizon's light away from the sun and towards it, over its mean (tools/textures/skyRim.py): haze.ts colours the air with them */
  readonly rimAway = new THREE.Color(1, 1, 1);
  readonly rimToward = new THREE.Color(1, 1, 1);
  /** what is shown, for the smoke/perf readout */
  readonly info = { a: '', b: '', t: 0, gainA: 1, gainB: 1, target: 0 };
  enabled = true;
  /** soft limit on the sky's exposed mean brightness (?skyknee=) */
  knee = 0.6;

  /** `dir`: a subfolder of the keyframe images; Low loads the 1024x256 set in low/ (tools/textures/sky_low.py) */
  constructor(private base: string, private dir = '') {
    // two, never one: three merges texture nodes that hold the same texture when a material is compiled, and the sky then
    // shows one photograph for both halves of every later cross-fade (a game begun at noon had no afternoon clouds)
    const blank = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; };
    const none = this.none = blank(); none.wrapS = THREE.RepeatWrapping; none.needsUpdate = true; // as the photographs: WebGPU could keep the placeholder's edge, a seam in the west
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, transparent: true, fog: false });
    this.nodeA = texture(blank()); this.nodeB = texture(none);
    // from the eye, not from the middle of the dome: that stands at the map's origin, and at 34th Street the sun was 2.6 degrees off its own light
    const ray: any = normalize(positionWorld.sub(cameraPosition)).toVar();
    const { rgb, band } = this.radiance(ray, true);
    m.colorNode = rgb;
    // round a low sun the photograph alone: the analytic sky under it is a hundred times too bright there and burnt a white hole into every sunset
    const nearSun: any = smoothstep(0.55, 0.93, dot(ray, normalize(vec3(this.sunDir)))).mul(this.ownSun as any);
    m.opacityNode = max(max(this.amount as any, band), nearSun); // no mips: the sky is magnified on screen, and atan's wrap would seam a mip chain
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); this.mesh.name = 'Background sky'; // 'Background…': buildBudget never puts it off
    this.mesh.scale.setScalar(20000); this.mesh.renderOrder = -2; this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    void fetch(`${base}index.json`).then((r) => r.json()).then((j: Index) => { this.index = j; }).catch((e) => console.warn('[sky] index', e));
  }
  /** the sky's light along `d` (world, unit). `seen`: as it is drawn, with the disc and the chroma put back for the film grade;
   *  without, for a mirror (the wet street): the photograph's own colour. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  radiance(d: any, seen: boolean): { rgb: any; band: any } {
    const up = max(d.y, 0.0);
    // row 0 of the image is the zenith, its last row the horizon; textures load flipY, so v = 1 at the zenith
    const v = clamp(float(1).sub(acos(up).div(PI.mul(0.5))), 0.002, 0.998);
    const phi = atan(d.z, d.x).div(PI.mul(2)); // the bake's own convention: column u <-> atan2(z, x) / 2pi
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sA = pow((this.nodeA as any).sample(vec2(fract(phi.add(this.offA)), v)).level(0).rgb, vec3(2.2)).mul(this.gainA);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sB = pow((this.nodeB as any).sample(vec2(fract(phi.add(this.offB)), v)).level(0).rgb, vec3(2.2)).mul(this.gainB);
    const mixed = mix(sA, sB, this.t);
    // the film grade (warm, slightly desaturated) greys a photographed sky; give the chroma back before it
    const skyCol = seen ? mix(vec3(dot(mixed, vec3(0.2126, 0.7152, 0.0722))), mixed, this.saturation) : mixed;
    // below the horizon: the horizon colour fading to a warm street bounce over ~6 deg (only the IBL capture sees it)
    const below = smoothstep(0.0, -0.1, d.y);
    // fogged towers reach ~5 deg at the fog's far end; e-fold 3.4 deg. Below the horizon it is all haze
    const band: any = max(d.y, 0.0).div(-0.06).exp().mul(this.hazeK as any);
    const under: any = shelf(d).toVar(), slate: any = mix(vec3(0.93, 0.985, 1.05), vec3(1), under.min(1)); // a thunderhead's base is blue-gray
    const still: any = mix(mix(skyCol, vec3(this.ground as any), below), vec3(this.haze as any).mul(hazeTint(d)), band).mul(under).mul(slate).toVar();
    const col = still.add(flashSky(d, clamp(dot(still, vec3(0.2126, 0.7152, 0.0722)).div(max(this.cloudLight as any, 1e-5)), 0.15, 2))); // lightning in the clouds
    // our sun disc (0.27 deg radius, soft 0.05 deg edge) and a tight glow for bloom to pick up
    const cosT = dot(d, normalize(vec3(this.sunDir)));
    const disc = smoothstep(0.99998, 0.999992, cosT);
    const glow = pow(max(cosT, 0.0), 2000.0).mul(0.04);
    if (!seen) return { rgb: col, band };
    // the cloud that shades the street stands before the sun, lit through where it is thin
    const L0: any = dot(col, vec3(0.2126, 0.7152, 0.0722)).toVar(), cl: any = cloudAtSun(d).toVar(), L: any = min(dot(col, vec3(0.2126, 0.7152, 0.0722)), this.cloudLight as any), glare: any = smoothstep(0.93, 1, cosT).pow(2);
    const over: any = max(L0.div(this.glareCap as any).sub(0.55), 0), held: any = col.div(over.add(1));
    const cloud = vec3(0.975, 0.99, 1.01).mul(L).mul(cl.w.mul(0.3).add(0.52).add(cl.y.mul(glare.mul(1.5).add(0.55))));
    // the gold round a sun near the horizon: wide and flat along it, steep upwards
    const gold: any = vec3(this.goldC as any).mul(max(cosT, 0).pow(900).mul(0.55).add(max(cosT, 0).pow(70).mul(0.45))).mul(max(d.y, 0).mul(-5).exp());
    // gold over blue makes green, which no evening sky has: between the two green stays between red and blue, a pale cream
    const lit: any = held.mul(float(1).sub(max(cosT, 0).pow(120).mul(this.lowSun as any).mul(0.75))).add(gold).add(vec3(this.sunDisc as any).mul(glow).mul(cl.z)).toVar(), eve: any = vec3(lit.r, mix(lit.g, min(lit.g, lit.r.mul(0.65).add(lit.b.mul(0.35))), (this.lowSun as any).mul(2).min(1).mul(smoothstep(0.75, 0.93, cosT))), lit.b);
    // the moon's disc, a quarter of a degree in radius, lit from where the sun really is
    const moon: any = Fn(() => {
      const k: any = float(0).toVar(), m: any = vec3(this.moonDir as any), c: any = dot(d, m);
      // round it the glare every eye sees, tight, and wide in the summer haze
      If((this.moonK as any).greaterThan(0).and(c.greaterThan(0.985)), () => { const deg: any = c.oneMinus().mul(2).sqrt().mul(57.3); k.addAssign(deg.div(-0.45).exp().mul(0.2).add(deg.div(-2.6).exp().mul(0.035)).mul(this.moonLit as any).mul(this.moonK as any)); });
      If((this.moonK as any).greaterThan(0).and(c.greaterThan(0.99998)), () => {
        const o: any = d.sub(m.mul(c)).div(0.00465), r2: any = dot(o, o), n: any = o.sub(m.mul(max(float(1).sub(r2), 0).sqrt()));
        k.addAssign(smoothstep(1, 0.85, r2).mul(smoothstep(-0.03, 0.12, dot(n, normalize(vec3(this.sunDir))))).mul(this.moonK as any));
      });
      return k;
    })();
    return { rgb: mix(eve, cloud, cl.x.mul(band.oneMinus())).add(vec3(this.sunDisc as any).mul(disc).mul(cl.z)).add(vec3(this.moonC as any).mul(moon)), band };
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private nodeA: any; private nodeB: any; private none: THREE.Texture;

  private mixT = 0; private seenT = 0;
  /** Another sky is wanted (the weather changed, or the sun went on): there are two pictures, so first the one that goes fades out, then its place
   *  takes the one that comes. `step`: how far a fade gets this frame */
  private ease(a: string, b: string, t: number, ta: THREE.Texture | null, tb: THREE.Texture | null, step: number) {
    const has = (id: string) => id === this.curA || id === this.curB, to = (x: number) => { const d = x - this.mixT; this.mixT += Math.sign(d) * Math.min(Math.abs(d), step); };
    if (has(a) && has(b)) to(a === b ? (this.curA === a ? 0 : 1) : this.curA === a ? t : 1 - t);
    else {
      const main = t < 0.5 ? a : b, other = t < 0.5 ? b : a, end = has(main) ? (this.curA === main ? 0 : 1) : has(other) ? (this.curA === other ? 0 : 1) : this.mixT < 0.5 ? 0 : 1; to(end);
      const id = has(main) ? other : main, tx = id === a ? ta : tb;
      if (this.mixT === end && tx) { if (end === 0) { this.nodeB.value = tx; this.curB = id; } else { this.nodeA.value = tx; this.curA = id; } this.dirty = true; }
    }
    if (Math.abs(this.mixT - this.seenT) > 0.12) { this.seenT = this.mixT; this.dirty = true; } // the reflections follow in steps
  }

  private get(id: string): THREE.Texture | null {
    const c = this.cache.get(id);
    if (c && c !== 'loading') return c;
    if (!c && this.index) {
      this.cache.set(id, 'loading');
      this.loader.load(`${this.base}${this.dir}${this.index.keyframes[id].file}`, (tx) => {
        tx.name = `sky:${this.dir}${id}`; tx.colorSpace = THREE.NoColorSpace; tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.ClampToEdgeWrapping;
        tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter;
        this.cache.set(id, tx); this.dirty = true;
      }, undefined, () => this.cache.delete(id));
    }
    return null;
  }

  /** Pick and weight the keyframes. `analyticMean` is the analytic sky's cosine-weighted mean (linear rgb). `lit`, `litK`: under
   *  cloud, the mean the sky must have to give the light it does give, and how far to go there (the analytic sky is always a
   *  clear one: at 18:00 the deck showed 2 to 3 times brighter than the light it put on the street, which looked black). */
  update(weather: 'clear' | 'overcast' | 'rain', sunEl: number, morning: boolean, sunAzPhi: number, analyticMean: number[], exposure: number, sunColor: THREE.Color, dt: number, lit = 0, litK = 0, snap = true) {
    const ix = this.index;
    if (!ix || !this.enabled) { this.mesh.visible = false; return; }
    const set = ix.sets[weather === 'clear' ? this.clouds : 'overcast'] ?? ix.sets.clear;
    const side = morning ? 'am' : 'pm';
    const cands = set.filter((k) => k.side === 'any' || k.side === side).sort((a, b) => a.el - b.el);
    let a = cands[0], b = cands[0], t = 0;
    if (sunEl >= cands[cands.length - 1].el) a = b = cands[cands.length - 1];
    else if (sunEl > cands[0].el) {
      for (let i = 0; i < cands.length - 1; i++) if (sunEl >= cands[i].el && sunEl < cands[i + 1].el) { a = cands[i]; b = cands[i + 1]; t = (sunEl - a.el) / (b.el - a.el); break; }
    }
    t = t * t * (3 - 2 * t);
    const ta = this.get(a.id), tb = this.get(b.id);
    // keep the pair and its neighbours (the next pair either way in time) and nothing else: 2048x512 RGBA is 4 MiB each,
    // so at most ~4 resident (phones). Neighbours load in the background once the pair is up.
    const ia = cands.indexOf(a), ib = cands.indexOf(b);
    const keep = new Set([a.id, b.id, cands[Math.max(0, ia - 1)].id, cands[Math.min(cands.length - 1, ib + 1)].id]);
    if (ta && tb) for (const id of keep) if (!this.cache.has(id)) { this.get(id); break; }
    for (const [id, tx] of this.cache) if (!keep.has(id) && tx !== 'loading' && id !== this.curA && id !== this.curB) { tx.dispose(); this.cache.delete(id); }
    if (ta && tb && (snap || !this.curA)) {
      if (this.curA !== a.id || this.curB !== b.id) { this.nodeA.value = ta; this.nodeB.value = tb === ta ? this.none : tb; /* (t is 0 then) */ this.curA = a.id; this.curB = b.id; this.dirty = true; }
      this.mixT = t;
    } else if (this.curA) this.ease(a.id, b.id, t, ta, tb, dt / 25);
    // level: the analytic sky's mean, but soft-limited once exposed (x / (1 + x / knee)). The analytic noon sky is
    // several stops hotter than its twilight and blooms the whole frame white; a photographed noon sky reads blue.
    const x = lum(analyticMean) * exposure;
    const clear = x / (1 + x / this.knee) / exposure, target = Math.max(1e-5, clear + (lit - clear) * litK);
    if (this.curA) t = this.mixT; // from here on what is shown, not what is wanted
    const ka = ix.keyframes[this.curA || a.id], kb = ix.keyframes[this.curB || b.id];
    const ga = target / Math.max(1e-6, lum(ka.mean)), gb = target / Math.max(1e-6, lum(kb.mean));
    this.gainA.value = ga * ka.scale; this.gainB.value = gb * kb.scale; this.t.value = t;
    this.cloudLight.value = target * 1.5;
    // rotate: sample column = our direction's column - our sun's column + the photograph's sun column
    const su = sunAzPhi / (Math.PI * 2);
    this.offA.value = (ka.sun.found ? ka.sun.u : DEFAULT_SUN_U) - su;
    this.offB.value = (kb.sun.found ? kb.sun.u : DEFAULT_SUN_U) - su;
    if (this.curA) this.amount.value = Math.min(this.maxAmount, this.amount.value + dt / 1.5);
    if (this.amount.value > this.maxAmount) this.amount.value = this.maxAmount;
    this.mesh.visible = this.amount.value > 0;
    this.horizon.setRGB(ka.horizon[0] * ga, ka.horizon[1] * ga, ka.horizon[2] * ga).lerp(new THREE.Color(kb.horizon[0] * gb, kb.horizon[1] * gb, kb.horizon[2] * gb), t);
    for (const [out, side] of [[this.rimAway, 'away'], [this.rimToward, 'toward']] as const) {
      const of = (i: number) => ((ka[side] ?? ka.horizon)[i] * ga * (1 - t) + (kb[side] ?? kb.horizon)[i] * gb * t) / Math.max(1e-6, ka.horizon[i] * ga * (1 - t) + kb.horizon[i] * gb * t);
      out.setRGB(of(0), of(1), of(2));
    }
    this.ground.value.copy(this.horizon).multiply(new THREE.Color(0.55, 0.45, 0.36));
    // our sun: visible while above the horizon (the photograph's own was removed)
    const vis = Math.min(1, Math.max(0, (sunEl + 0.6) / 1.2));
    const low = Math.min(1, Math.max(0, (sunEl - 0.5) / 9)); // near the horizon one can look into it: an orange disc, not a hole in the picture
    this.sunDisc.value.copy(sunColor).multiplyScalar((200 * low * low + this.discK / exposure) * vis);
    this.glareCap.value = (0.42 + 60 * Math.max(0, (sunEl - 6) / 10)) / exposure;
    this.ownSun.value = this.curA ? Math.min(1, Math.max(0, (sunEl + 3) / 2.5)) : 0;
    this.lowSun.value = this.curA ? Math.min(1, Math.max(0, (sunEl + 3) / 2.5)) * Math.min(1, Math.max(0, (11 - sunEl) / 6)) : 0;
    this.goldC.value.setRGB(1, 0.43, 0.09).multiplyScalar(this.goldK / exposure * (this.curA ? Math.min(1, Math.max(0, (sunEl + 5) / 5)) * Math.min(1, Math.max(0, (7 - sunEl) / 5)) : 0));
    Object.assign(this.info, { a: this.curA, b: this.curB, t: +t.toFixed(3), gainA: +ga.toFixed(4), gainB: +gb.toFixed(4), target: +target.toFixed(5) });
  }
}
