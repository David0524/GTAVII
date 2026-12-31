/**
 * Baked indirect light in the world (docs/BAKED_GI.md). One light in the scene stands in for the hemisphere fill and the
 * street-bounce directional:
 *   inside the baked block   irradiance from the light volume at the surface (3 reads of one 3D texture, any hour), by
 *                            position and normal, so every material gets it: walls, ground, props, cars, people, any LOD
 *   outside it               the same analytic fill as before (hemisphere, plus the bounce as a plain cosine term),
 *                            faded over EDGE metres at the border
 * (three's normalWorldGeometry would add a varying of its own, and garments are at WebGPU's limit of 16: not used here.)
 * No UV2, no vertex attribute, no varying beyond the world position and normal that lit materials already use.
 *
 * The volume is remixed in a worker (relight.ts) when the light has changed enough, and uploaded a few slices a frame.
 * ?gi=0, or no bake file: none of this is made and the old lights stay in the scene.
 */
import * as THREE from 'three/webgpu';
import { cameraViewMatrix, cameraWorldMatrix, clamp, dot, exp2, float, Fn, If, max, min, mix, normalViewGeometry, normalWorld, positionView, positionWorld, reflectVector, renderGroup, roughness, smoothstep, texture3D, uniform, vec3, vec4 } from 'three/tsl';
import type { Atmosphere } from '../../world/Atmosphere';
import { exactMinutes } from '../../world/Clock';
import { beamIrradiance, hasCarBeams } from '../own/beams';
import { PAINT_MIRROR, paintMirror, streetMirror } from '../own/mirrors';
import { hasShopLight, shopIrradiance } from '../own/shopLight';
import { hasLampField, lampIrradiance, lampUniforms } from '../lampLight';
import type { GiReply, GiRequest } from './relightWorker';
import { heightAt } from '../../shared/terrain';
import { A_MIN, A_STOPS, BACK, LEAN, type GiLight } from './relight';
import { shadeStops, sunAhead } from '../dayEye';
import { BOXES, eyeStops, hasLight, sampleBox, sampleGround, FADE_W, footprint, Lead, nightStops, placeAt, RADIUS, TEX, type Box, type BoxName, type Place } from './window';
import { GROUND_MIN, GROUND_RANGE } from './format';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** refills a newly loaded file takes to blend in */
const STEPS = 6;
/** the boxes move when the camera is this far off their middle (m); they move in steps of 32 */
const MOVE = 24;
const dist = (b: BlockInfo, x: number, z: number) => Math.hypot(Math.max(b.box[0] - x, 0, x - b.box[2]), Math.max(b.box[1] - z, 0, z - b.box[3]));
/** how far off the surface a lookup sits, per level: half a cell, so filtering takes no more from behind a wall than in front */
const OFFSET: Record<BoxName, number> = { near: 0.55, far: 1.6, walls: 1.6, high: 3.2 };
/** a block's boot file is fetched this near its box (m), its full file this near, and both go again beyond DROP */
const LOW_AT = 330, FULL_AT = 150, DROP = 90;
/** data/gi/blocks.json: the baked blocks and their boxes on the map */
export interface BlockInfo { id: string; box: [x0: number, z0: number, x1: number, z1: number] }
/** a car's street panorama has its walls painted in: this share of the open fill already shows it at full strength */
const PANORAMA = 0.5;
/** the two levels cross over between these heights above the ground */
const BLEND: [number, number] = [6.6, 7.9];

class GiLightSource extends THREE.Light { constructor(readonly gi: BakedLight) { super(0xffffff, 1); this.name = 'baked-light'; } }

/**
 * People, vehicles and the lamp posts get lamp light from the few real spots round the camera alone (render/lampSpots.ts); two blocks on they stood dark in a lit pool.
 * (three shares one compiled shader between materials it can't tell apart, so what decides here must show in the material's cache key: main.ts gives the posts' one.)
 * They read the same field the street does: a lamp that holds a spot is faded out of it by as much as the spot is in, so nothing counts twice. Nine reads, at night only.
 */
const underLamps = (o: THREE.Object3D | null | undefined): boolean => { for (let q = o; q; q = q.parent) if ((q as THREE.SkinnedMesh).isSkinnedMesh || q.name === 'crowd' || q.name === 'vehicle-traffic' || q.name === 'vehicle-parked' || q.userData.underLamps) return true; return false; };

class GiLightNode extends THREE.AnalyticLightNode<GiLightSource> {
  constructor(light?: GiLightSource | null) { super(light ?? null); }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  override setup(builder: any): undefined {
    const c = builder.context, gi = (this.light as GiLightSource).gi;
    // A material with its own reflection map (cars: one fixed street panorama) also gets that map's diffuse light from three,
    // the same everywhere: a second sky on top of the baked one, three times the shade of a street. In the block the baked
    // light stands alone, and the reflections follow the light that comes from where they look. The environment's node runs
    // after the lights and adds to these variables, so what it adds is scaled there.
    if (builder.material?.envMap && c.radiance && c.iblIrradiance) {
      const E: N = gi.irradiance(reflectVector).toVar(), scale = (v: N, k: N) => { if (!v) return; const add = v.addAssign.bind(v); v.addAssign = (x: N) => add(x.mul(k)); };
      c.irradiance.addAssign(E.xyz); scale(c.iblIrradiance, (float(1) as N).sub(gi.weight(viewWorld())));
      let painted: N = E.w;
      if (paintMirror()) { // the real street in paint, chrome and glass (own/mirrors.ts), by each surface's own roughness; the painted panorama steps back by as much
        const P: N = viewWorld().toVar(), base: N = streetMirror(reflectVector, P, (roughness as N).mul(5).min(3)).toVar(); painted = E.w.mul(float(1).sub(base.a)); c.radiance.addAssign(base.rgb.mul(base.a).mul(PAINT_MIRROR));
        const coat = c.lightingModel?.clearcoatRadiance; if (coat) { const m: N = streetMirror(reflectVector, P, float(0.3)); coat.addAssign(m.rgb.mul(m.a).mul(PAINT_MIRROR)); }
      }
      scale(c.radiance, painted); scale(c.lightingModel?.clearcoatRadiance, painted);
    } else c.irradiance.addAssign(gi.irradiance());
    if (gi.lampPeople && hasLampField() && (underLamps(builder.object) || builder.material?.name === 'streetPoles')) c.irradiance.addAssign(gi.lampsOnPeople());
    if (hasCarBeams()) c.irradiance.addAssign(beamIrradiance(viewWorld(), normalWorld)); // headlights
    if (hasShopLight()) c.irradiance.addAssign(shopIrradiance(viewWorld(), normalWorld)); // our own renderer's step 2: windows and signs as real lights
    return undefined;
  }
}
(GiLightSource as unknown as { registerNode(c: unknown): void }).registerNode(GiLightNode);

/** 0 outside the baked blocks (or with no bake), 1 inside: for terms the bake replaces (facade canyon occlusion, groundSkyView) */
let weightFn: (() => N) | null = null;
export const bakedWeight = (): N => (weightFn ? weightFn() : float(0));
/** `v` where the light is analytic, 1 where it is baked */
export const unlessBaked = (v: N): N => (weightFn ? mix(v, float(1), weightFn()) : v);

/** world position from the view position: no varying of its own */
const viewWorld = (): N => (cameraWorldMatrix as N).mul(vec4(positionView, 1)).xyz;
/** the lamp intensity (render/lampLight.ts) the bake was made with: its bounce follows when that changes */
const LAMP_BAKED = 520;
const smooth01 = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const LUM: [number, number, number] = [0.2126, 0.7152, 0.0722];
/** Shared per-frame uniforms, like three's own lights: three does not refresh a plain material's own uniforms while its mesh
 *  stands still, and the far skyline kept the noon light all night. */
const perFrame = (v: unknown): N => (uniform as N)(v).setGroup(renderGroup);

export class BakedLight {
  readonly light: GiLightSource;
  readonly stats = { downloadMB: 0, gpuMB: 0, unpackMs: 0, relights: 0, relightMs: 0, slices: 0, uploadMs: 0, workerMB: 0, ready: false };
  private on: N = perFrame(0); private dim: N = perFrame(1); private sunShare = 0;
  /** the part of each box the texture holds for sure now: x0, z0, x1, z1 (the overlap of old and new while a move goes up) */
  private trust: Record<BoxName, N> = { near: perFrame(new THREE.Vector4()), far: perFrame(new THREE.Vector4()), walls: perFrame(new THREE.Vector4()), high: perFrame(new THREE.Vector4()) };
  private eye: N = perFrame(new THREE.Vector2()); // the camera, x and z
  private sky: N = perFrame(new THREE.Color()); private ground: N = perFrame(new THREE.Color()); private bounce: N = perFrame(new THREE.Color()); private bounceDir: N = perFrame(new THREE.Vector3());
  private tex!: THREE.Data3DTexture; private worker!: Worker;
  private spare: ArrayBuffer | null = null; private pending: Uint8Array | null = null; private z = 0;
  private busy = false; private last: GiLight | null = null;
  private place: Place | null = null; private going: Place | null = null; private openBits: Uint8Array | null = null; private nextOpen: Uint8Array | null = null;
  private state = new Map<string, { low?: 'loading' | 'in' | 'failed'; full?: 'loading' | 'in' | 'failed' }>();
  /** picture rigs that draw a frame a second say how long a frame is meant to last */
  rigDt = 0;
  private lead = new Lead(); private clock = 0; private cut = false; private show = 0;
  /** ?gifine=0: boot files only */
  fine = true;
  /** z slices uploaded a frame (each is width × height × 4 B: 50 KB) */
  slices = 7; // (0.5 ms a frame is PERF's budget; at 7 a refill is up in about 1.1 s at 60 frames a second)
  /** relight when any light has moved by this share of the scene's current level */
  threshold = 0.02;

  /**
   * Open sky against the hemisphere light's level. 1: the sky gives an open surface what it always did, and what buildings
   * hide is really gone. (1.7 and 2.3 were tried to lift black shade; they put a white card in sun only 2.8 times over one
   * in open shade, where 5 to 8 is real: the shade was black from materials and a weak sun, not a weak sky.)
   */
  skyGain = 1;
  /** how much of the night sky fill goes everywhere (0.55 until the lamps came down from 520 to 170: brick fell to 4/255) */
  nightDim = 0;
  /** how much of the night sky fill is gone by 60 m up: the glow over the city comes from its streets (oversight, m3a/m3b) */
  nightFade = 0.5; // (0.9 left a tenth of the city's sky glow: the park's lawns were at 0)  only as the sky itself goes dark, sun 2 to 11 deg down: with the lamps' switch-on it blacked out tower tops under a bright 20:40 sky

  /** share of the direct sun a passing cloud takes from the block, 0..1 (weather's blockShade). The baked light dims by the sun's average share
   *  of it, one uniform: a cloud never starts a remix (oversight 2026-12-24) */
  sunShade = 0;

  /** radiance of a lit shop window at night (scene units): about 1.2 on the pavement a metre out, half a lamp's pool */
  shopGain = 2;
  /** 0 takes the windows' and signs' direct light out of the volume and leaves what they bounce (blocks baked from 2026-12-30 on): for a renderer that lights with them itself */
  shopsDirect = 1;

  private constructor(private atmosphere: Atmosphere, private base: string, readonly blocks: BlockInfo[]) {
    this.light = new GiLightSource(this);
    weightFn = () => this.weight();
    this.worker = new Worker(new URL('./relightWorker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<GiReply>) => this.reply(e.data); this.worker.onerror = (e) => { console.warn('[gi] worker:', e.message); this.busy = false; };
    const n = TEX.w * TEX.h * TEX.d * 4, t = (this.tex = new THREE.Data3DTexture(new Uint8Array(n), TEX.w, TEX.h, TEX.d)); this.stats.gpuMB = n / 1048576;
    t.name = 'gi:volume'; t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 4; t.needsUpdate = true;
  }

  /**
   * Reads the list of blocks and loads the boot files round (x, z); the full files and further blocks come while playing. Null when there is no
   * bake at all (the caller keeps the old lights). Call it before any lit material is compiled.
   */
  static async load(base: string, atmosphere: Atmosphere, x: number, z: number): Promise<BakedLight | null> {
    const t0 = performance.now();
    try {
      const r = await fetch(`${base}blocks.json`); if (!r.ok || !/json/.test(r.headers.get('content-type') ?? '')) return null; // the dev server answers a missing file with index.html
      const { blocks } = (await r.json()) as { blocks: BlockInfo[] }; if (!blocks.length) return null;
      const gi = new BakedLight(atmosphere, base, blocks); gi.place = placeAt(x, z);
      const near = blocks.filter((b) => dist(b, x, z) < LOW_AT); await Promise.all(near.map((b) => gi.fetchBlock(b, true)));
      if (near.length) await gi.arrived(near.map((b) => b.id)); gi.stats.unpackMs = performance.now() - t0;
      return gi;
    } catch (e) { console.warn('[gi] baked light off:', e); return null; }
  }
  private waiting: { ids: Set<string>; done: () => void } | null = null;
  private arrived(ids: string[]): Promise<void> { return new Promise((res) => { const left = new Set(ids.filter((i) => this.state.get(i)?.low === 'loading')); if (!left.size) res(); else this.waiting = { ids: left, done: res }; }); }
  private async fetchBlock(b: BlockInfo, low: boolean): Promise<void> {
    const st = this.state.get(b.id) ?? {}, k = low ? 'low' : 'full'; this.state.set(b.id, st); if (st[k]) return; st[k] = 'loading';
    try {
      const r = await fetch(`${this.base}${b.id}${low ? '.low' : ''}.bin`, { priority: low ? 'high' : 'low' } as RequestInit); if (!r.ok || !/octet|bin/.test(r.headers.get('content-type') ?? 'bin')) throw new Error(String(r.status));
      const file = await r.arrayBuffer(); this.stats.downloadMB += file.byteLength / 1048576; if (st[k] !== 'loading') return; // (dropped meanwhile)
      this.worker.postMessage({ kind: 'load', id: b.id, low, file, minutes: exactMinutes() } satisfies GiRequest, [file]);
    } catch (e) { st[k] = 'failed'; console.warn(`[gi] ${b.id}${low ? ' (boot file)' : ''} missing: coarser light there`, e); this.landed(b.id); }
  }
  private landed(id: string) { const w = this.waiting; if (w && w.ids.delete(id) && !w.ids.size) { this.waiting = null; w.done(); } }

  /** 1 where a baked block's light counts, 0 outside the blocks and the boxes: one read of the volume's far ground row */
  weight(P: N = positionWorld): N { return this.fade('far', P).mul(this.on).mul(this.column('far', P).y); }
  /** how much a box counts at P: by distance from the camera, so it changes smoothly as one moves; cut to what the texture holds (a teleport, a very fast car) */
  private fade(b: BoxName, P: N): N {
    const t: N = this.trust[b], d: N = P.xz.sub(this.eye).abs(), hold: N = min(min(P.x.sub(t.x), t.z.sub(P.x)) as N, min(P.z.sub(t.y), t.w.sub(P.z)) as N);
    return (smoothstep as N)(float(0), float(FADE_W[b]), float(RADIUS[b]).sub(max(d.x, d.y))).mul((smoothstep as N)(float(0), float(4), hold));
  }
  /** texel of world x, z in a box: the lattice index, wrapped (window.ts) */
  private wrap(B: Box, P: N): N { const q: N = P.xz.div(B.cell[0]).sub(0.5), D = B.dims[0]; return q.sub(q.div(D).floor().mul(D)).add(0.5); }
  /** the ground row under P: x its height code (0..1), y how much of a block's light counts there */
  private column(b: 'near' | 'far', P: N): N {
    const B = BOXES[b], c: N = this.wrap(B, P); return (texture3D(this.tex, vec3(c.x.add(B.base[0]), (b === 'near' ? TEX.groundNear : TEX.groundFar) + 0.5, c.y.add(B.base[2])).div(vec3(TEX.w, TEX.h, TEX.d))) as N).level(0).xy;
  }
  /** light at P (its y from the ground) in one box, for normal n; w: from direction r */
  private sample(b: BoxName, P: N, n: N, r?: N): N {
    const B = BOXES[b], c2: N = this.wrap(B, P), y: N = clamp(P.y.sub(B.y).div(B.cell[1]), 0, B.dims[1] - 1).add(0.5), q: N = vec3(c2.x, y, c2.y).add(vec3(...B.base)).toVar();
    // relight.ts pack(): three texels hold each colour's level and vertical lean, the sideways lean, how red's differs from blue's, c and d
    const tx = (c: number): N => (texture3D(this.tex, q.add(vec3(...(B.step.map((v) => v * c) as [number, number, number]))).div(vec3(TEX.w, TEX.h, TEX.d))) as N).level(0).toVar();
    const R: N = tx(0), G: N = tx(1), U: N = tx(2), a: N = exp2(vec3(R.x, G.x, U.x).mul(A_STOPS).add(A_MIN)).toVar(), lean = (v: N): N => v.sub(127 / 255).mul(LEAN);
    const byc: N = lean(vec4(R.z, G.z, U.z, G.y)).toVar(), side: N = lean(vec4(R.y, R.w, U.y, U.w)).toVar(), long: N = lean(G.w);
    const e = (d: N): N => a.mul(max(byc.xyz.mul(d.y).add(dot(side.xy, d.xz)).add(vec3(1, 0, -1).mul(dot(side.zw, d.xz))).add(byc.w.mul(d.y.mul(d.y).sub(1 / 3))).add(long.mul(d.x.mul(d.x).sub(d.z.mul(d.z)))).add(1), BACK));
    const rgb: N = e(n).toVar(), back: N = r ? dot(e(r), vec3(...LUM)) : float(0);
    return vec4(rgb, back);
  }
  /** ?peoplelamps=0: people have the spots alone, as before 2026-12-25 */
  readonly lampPeople = new URLSearchParams(globalThis.location?.search ?? '').get('peoplelamps') !== '0';
  /** the lamp field on someone out of doors; the field knows no walls, so whoever stands inside a building near the player gets none of it */
  lampsOnPeople(): N {
    return Fn(() => {
      const E: N = vec3(0).toVar();
      If((lampUniforms.on as N).greaterThan(0.001), () => {
        const P: N = viewWorld().toVar(), B = BOXES.near, c: N = this.wrap(B, P), shut: N = (texture3D(this.tex, vec3(c.x.add(B.base[0]), TEX.groundNear + 0.5, c.y.add(B.base[2])).div(vec3(TEX.w, TEX.h, TEX.d))) as N).level(0).z;
        E.assign(lampIrradiance(normalWorld, P).mul(float(1).sub(smoothstep(0.55, 0.9, shut).mul(this.fade('near', P)).mul(this.on))));
      });
      return E;
    })();
  }
  /** the light node's irradiance (added like the hemisphere light's); given a reflected direction, w is how much of a
   *  reflection map shows (the light arriving from there against the open fill; 1 outside the block) */
  irradiance(r?: N): N {
    return Fn(() => {
      // world position from the view position (already passed for shadows and lamps): positionWorld is a varying of its own,
      // one more than the fullest garments can take
      const P: N = viewWorld().toVar();
      const n: N = normalWorld, wf: N = this.fade('far', P).mul(this.on).toVar(), w: N = float(0).toVar(), E: N = vec4(0).toVar();
      If(wf.greaterThan(0.001), () => {
        const ng: N = (normalViewGeometry as N).transformNormalByInverseViewMatrix(cameraViewMatrix).normalize(), up = (g: N): N => vec3(P.x, P.y.sub(g.mul(GROUND_RANGE).add(GROUND_MIN)), P.z);
        // the street box round the player where it holds a block's full file, else the far one; both only where they cross
        const kn: N = this.fade('near', P).toVar(), h: N = float(0).toVar(), cov: N = float(0).toVar(), a: N = vec4(0).toVar(), b: N = vec4(0).toVar(), f: N = vec4(0).toVar();
        If(kn.greaterThan(0.001), () => { const c: N = this.column('near', P).toVar(); kn.mulAssign(c.y); h.assign(c.x); cov.assign(1); });
        If(kn.lessThan(0.999), () => { const c: N = this.column('far', P).toVar(); h.assign(mix(c.x, h, kn)); cov.assign(mix(c.y, 1, kn)); });
        const Q: N = up(h).toVar(), k: N = smoothstep(BLEND[0], BLEND[1], Q.y).toVar();
        If(k.lessThan(0.999), () => {
          If(kn.greaterThan(0.001), () => { a.assign(this.sample('near', Q.add(ng.mul(OFFSET.near)), n, r)); });
          If(kn.lessThan(0.999), () => { f.assign(this.sample('far', Q.add(ng.mul(OFFSET.far)), n, r)); });
        });
        If(k.greaterThan(0.001), () => {
          const kw: N = this.fade('walls', P).toVar(), g: N = vec4(0).toVar();
          If(kw.greaterThan(0.001), () => { b.assign(this.sample('walls', Q.add(ng.mul(OFFSET.walls)), n, r)); });
          If(kw.lessThan(0.999), () => { g.assign(this.sample('high', Q.add(ng.mul(OFFSET.high)), n, r)); });
          b.assign(mix(g, b, kw));
        });
        E.assign(mix(mix(f, a, kn), b, k)); w.assign(wf.mul(cov));
      });
      const fill = (d: N): N => mix(this.ground, this.sky, d.y.mul(0.5).add(0.5)).add(vec3(this.bounce as N).mul(max(dot(d, this.bounceDir), 0)));
      const lit: N = mix(fill(n), E.xyz.mul(this.dim), w);
      return r ? vec4(lit, mix(float(1), clamp(E.w.div(max(dot(fill(r), vec3(...LUM)), 1e-4).mul(PANORAMA)), 0, 1), w)) : lit;
    })();
  }

  /** 1: everything loaded is in the picture. Below: a file that arrived is blending in, in STEPS refills, each uploaded a few slices a frame */
  mix = 1; private fresh = false;
  /** the boot files round the camera are in (or known to be missing) */
  private blocksIn(): boolean { const e = this.eye.value as THREE.Vector2, m = footprint(this.place!, 'near'); return e.x > m[0] && e.x < m[2] && e.y > m[1] && e.y < m[3] && this.mix === 1 && !this.fresh && !this.blocks.some((b) => dist(b, e.x, e.y) < 216 && this.state.get(b.id)?.low === 'loading'); }
  /** everything near the player is loaded and in the picture (picture rigs wait for it) */
  get settled(): boolean { return this.stats.ready && !this.cut && this.show === 1 && this.mix === 1 && !this.fresh && !this.busy && ![...this.state.values()].some((s) => s.low === 'loading' || s.full === 'loading'); }
  private now(): GiLight {
    const A = this.atmosphere, s = A.hemi.color, g = A.hemi.groundColor, i = A.hemi.intensity, day = A.state.sunElevation > -5.5 ? A.sun.intensity : 0, c = A.sun.color; // the moon's bounce is nothing
    const k = i * this.skyGain * (1 - this.nightDim * A.state.lightsOn);
    return { sky: [s.r * k, s.g * k, s.b * k], fill: [s.r * i, s.g * i, s.b * i], ground: [g.r * i, g.g * i, g.b * i], sun: [c.r * day, c.g * day, c.b * day], minutes: exactMinutes(), lamps: A.state.lightsOn * (lampUniforms.intensity.value / LAMP_BAKED), skyFade: this.nightFade * smooth01((-2 - A.state.sunElevation) / 9), shops: this.shopGain * A.state.lightsOn, shopsDirect: this.shopsDirect, dark: this.powerCuts?.() };
  }
  /**
   * Which parts of town are without power now (engine's PowerGrid; main.ts sets it): rectangles with the level they end at, not the flicker's.
   * What changes goes up in one piece as soon as the worker has it, not over a second of slices.
   */
  powerCuts: (() => readonly { readonly rect: readonly [number, number, number, number]; readonly level: number }[]) | null = null;
  /** how far the eye is already open for a street without power, 0..1 (PowerGrid.adapted, which opens it by 1.5 stops itself): the night's own opening gives way to it */
  eyeOpen: (() => number) | null = null;
  private dark = ''; private snap = false;
  private moved(a: GiLight, b: GiLight) {
    const lv = Math.max(0.02, b.sky[1] + b.sun[1] * 0.15), d = (p: number[], q: number[], k: number) => Math.max(...p.map((v, e) => Math.abs(v - q[e]))) * k;
    return Math.max(d(a.sky, b.sky, 1), d(a.sun, b.sun, 0.15), Math.abs(a.lamps - b.lamps) * 0.1, a.shopsDirect !== b.shopsDirect ? 1e3 : 0, Math.abs((a.skyFade ?? 0) - (b.skyFade ?? 0)) * b.sky[1]) / lv > this.threshold || (b.sun[1] > 1e-3 && Math.abs(a.minutes - b.minutes) > 3);
  }
  /** mix again now, whatever has changed (after a gain or a new bake: tools/gi) */
  refresh() { this.last = null; }
  private request(L: GiLight, start = false) { this.last = L; this.busy = true; const buffer = this.spare ?? undefined; this.spare = null; this.worker.postMessage({ kind: 'light', light: L, buffer, mix: this.mix, place: this.going ?? this.place!, start } satisfies GiRequest, buffer ? [buffer] : []); }
  private reply(m: GiReply) {
    if (m.kind === 'error') { console.warn('[gi]', m.error); if (m.id) { const st = this.state.get(m.id); if (st) { if (st.full === 'loading') st.full = 'failed'; else st.low = 'failed'; } this.landed(m.id); } else this.busy = false; return; }
    if (m.kind === 'ready') { const st = this.state.get(m.id); if (st) st[m.low ? 'low' : 'full'] = 'in'; this.fresh = true; this.stats.unpackMs = m.ms; this.stats.workerMB = m.bytes / 1048576; if (m.low) this.landed(m.id); return; }
    this.sunShare = m.sunShare; this.stats.relights++; this.stats.relightMs = m.ms; this.going = m.place; this.nextOpen = m.open;
    const d = new Uint8Array(m.buffer);
    if (!this.stats.ready) { this.stats.ready = true; this.tex.image.data = d; this.tex.needsUpdate = true; this.show = 1; this.on.value = 1; this.settle(); this.busy = false; return; } // the first one goes up whole, before play
    // while it goes up only what both places hold is trusted: there old and new are the same light in the same texels
    for (const n of Object.keys(BOXES) as BoxName[]) { const a = footprint(this.place!, n), b = footprint(m.place, n); (this.trust[n].value as THREE.Vector4).set(Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])); }
    this.pending = d; this.z = 0;
  }
  /** the texture holds the boxes at `going` now */
  private settle() { if (this.going) this.place = this.going; this.going = null; this.openBits = this.nextOpen; for (const n of Object.keys(BOXES) as BoxName[]) (this.trust[n].value as THREE.Vector4).set(...footprint(this.place!, n)); }
  /** blocks come and go with the player */
  private stream(x: number, z: number) {
    for (const b of this.blocks) {
      const d = dist(b, x, z), st = this.state.get(b.id);
      if (d < LOW_AT && !st?.low) void this.fetchBlock(b, true); if (this.fine && d < FULL_AT && !st?.full) void this.fetchBlock(b, false);
      // (a box reaches 128 m, the far one 256: what is dropped has left them)
      if (st?.full && d > FULL_AT + DROP) { delete st.full; this.worker.postMessage({ kind: 'drop', id: b.id, keepLow: true } satisfies GiRequest); }
      if (st?.low && d > LOW_AT + DROP) { this.state.delete(b.id); this.worker.postMessage({ kind: 'drop', id: b.id, keepLow: false } satisfies GiRequest); }
    }
  }

  /** Per frame, after Atmosphere.update(). */
  update(renderer: THREE.WebGPURenderer, camera: THREE.Camera) {
    const A = this.atmosphere, h = A.hemi, b = A.bounce;
    this.sky.value.copy(h.color).multiplyScalar(h.intensity); this.ground.value.copy(h.groundColor).multiplyScalar(h.intensity);
    this.bounce.value.copy(b.color).multiplyScalar(b.intensity); this.bounceDir.value.copy(b.position).normalize();
    this.dim.value = 1 - Math.min(1, Math.max(0, this.sunShade)) * this.sunShare;
    if (this.pending) this.upload(renderer, this.cut || this.snap);
    const e = camera.matrixWorld.elements, x = e[12], z = e[14]; (this.eye.value as THREE.Vector2).set(x, z);
    const t = performance.now(), dt = this.rigDt || (this.clock ? Math.min(0.5, (t - this.clock) / 1000) : 0); this.clock = t;
    // A jump far from what the boxes hold: the analytic light at once, on the same frame as the cut; then the new place's light, uploaded in one go
    // (nobody sees a long frame there) and faded in over half a second
    if (this.lead.move(x, z, dt) && this.stats.ready && this.place && Math.max(Math.abs(x - (this.place.near[0] + 128)), Math.abs(z - (this.place.near[1] + 128))) > 60) { this.cut = true; this.show = 0; }
    if (!this.cut && this.show < 1 && this.stats.ready) this.show = Math.min(1, this.show + dt / 0.5); this.on.value = this.show * this.show * (3 - 2 * this.show) * (this.stats.ready ? 1 : 0);
    this.stream(x, z);
    if (this.busy) return;
    const L = this.now(), P = this.place!, [ax, az] = this.lead.at(this.stats.relightMs / 1000 + TEX.d / this.slices / 60), far = Math.max(Math.abs(ax - (P.near[0] + 128)), Math.abs(az - (P.near[1] + 128))); // where the camera will be, off the boxes' middle
    if (!this.stats.ready) { this.fresh = false; this.going = placeAt(x, z); this.request(L, true); return; }
    const dark = JSON.stringify(L.dark ?? []), cutNow = dark !== (this.dark || '[]'); this.dark = dark; this.snap = cutNow; // (stays until this mix is up: nothing else is asked for before)
    let start = false; if (this.mix === 1 && this.fresh) { this.fresh = false; this.mix = 0; start = true; }
    if (this.mix < 1) this.mix = this.cut /* nothing to blend from behind a cut */ ? 1 : Math.min(1, this.mix + 1 / STEPS);
    else if (far <= MOVE && !this.cut && !cutNow && this.last && !this.moved(this.last, L)) return;
    this.going = far > MOVE ? placeAt(ax, az) : P; this.request(L, start);
  }
  /** every street and park lamp (main.ts), for the eye at night */
  lamps: { x: number; y: number; z: number; kind: number }[] = [];
  /** is this point in the sun? (main.ts: a ray against the buildings). The volume holds no direct sun, and an eye in shade that looks at a sunlit street does not
   *  open: Fifth at 23rd came out twice as bright as Broadway (integration and streets, 2026-12-24) */
  sunAt: ((x: number, y: number, z: number, dir: THREE.Vector3) => boolean) | null = null;
  /** the most the eye opens by day: 0.3 stops under a high sun (look critic, docs/look/CRITIQUE.md: more brightens the sunlit street too), a stop at golden hour and under cloud */
  private sunnyStops(): number { const A = this.atmosphere; return 1 - 0.7 * smooth01((A.state.sunElevation - 12) / 20) * (1 - A.overcast); }
  /** share of the ground ahead that lies in the sun; null without a sun to speak of */
  private sunAhead(e: ArrayLike<number>, p: THREE.Vector3): number | null { const A = this.atmosphere; return !this.sunAt || A.overcast > 0.5 || A.state.sunElevation < 1 ? null : sunAhead(e, p.x, p.z, heightAt, (x, y, z) => this.sunAt!(x, y, z, A.sunDir)); }
  private ev = 0; private evT = 0;
  /**
   * Exposure multiplier for the light where the camera stands and looks (?adapt=1; at most 0.3 stops in high sun, a stop at golden hour and under cloud, over ~3 s; and up to 1 on top by day when the ground ahead is in shade, dayEye.ts): 1 in the open,
   * outside the block and when `on` is false; at night by up to 1.5 stops away from the lamps (nightStops) (indoors, cutscenes). Read from the volume's CPU copy: no pass, no readback.
   */
  adaptation(cam: THREE.Camera, on: boolean, dt: number): number {
    if ((this.evT -= dt) <= 0) {
      this.evT = 0.2; const e = cam.matrixWorld.elements, p = cam.position, L = this.last, ahead = on ? this.sunAhead(e, p) : null;
      // where one stands, and up to 12 m along the view
      const pts = [0, 3, 6, 9, 12].map((d) => [p.x - e[8] * d, p.y - e[9] * d, p.z - e[10] * d]);
      this.faceWant = on && this.faceStop && this.face ? this.faceStop * smooth01((this.face.share - 1 / 6) * 12) * this.shadeAt(this.face.p) : 0;
      // (while a new mix goes up, which is every few minutes of game time, it holds what it had: going to 0 dipped the exposure for a second each time)
      if (!on || !this.pending) this.evWant = on && L && this.openBits ? (ahead === null ? 0 : shadeStops(ahead, this.atmosphere.state.sunElevation, this.atmosphere.overcast) * (1 - this.atmosphere.state.lightsOn)) + eyeStops(this.tex.image.data as Uint8Array, this.openBits, this.place!, pts, L, this.sunnyStops()) * (1 - this.atmosphere.state.lightsOn) * Math.max(0, 1 - 2 * (ahead ?? 0))
        + (this.lamps.length ? nightStops(this.tex.image.data as Uint8Array, this.place!, pts, this.lamps, lampUniforms.intensity.value as number) * this.atmosphere.state.lightsOn * smooth01((-3 - this.atmosphere.state.sunElevation) / 5) : 0) : 0;
    }
    this.ev += (this.evWant - this.ev) * (1 - Math.exp(-dt / 1)); this.faceEv += (this.faceWant - this.faceEv) * (1 - Math.exp(-dt / 0.4)); // (within a second)
    return 2 ** (this.faceEv + this.ev * (1 - (this.eyeOpen?.() ?? 0) * this.atmosphere.state.lightsOn));
  }
  private evWant = 0; private faceWant = 0; private faceEv = 0;
  /** a talk in play, close up: the middle of the face (world) and the part of the picture's height it fills. Never in a cutscene, which has its own face light */
  face: { p: readonly [number, number, number]; share: number } | null = null;
  /** ?facestop=1: stops more for such a face when it stands in shade (look critic, 2026-12-30); 0, the default, is off */
  faceStop = Number(new URLSearchParams(globalThis.location?.search ?? '').get('facestop') ?? 0) || 0;
  /** how far a point stands in open shade by day, 0..1: 0 in the sun, at night and where nothing is baked; 1 from three stops under level open ground */
  shadeAt(p: readonly [number, number, number]): number {
    const L = this.last, t = this.tex?.image.data as Uint8Array | undefined; if (!L || !this.place || !t || !hasLight(t, BOXES.near, p[0], p[2])) return 0;
    const Y = (c: readonly number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, d = this.atmosphere.sunDir, day = 1 - this.atmosphere.state.lightsOn; if (day <= 0 || Y(L.sun) < 1e-3 || this.sunAt?.(p[0], p[1], p[2], d)) return 0;
    const open = Y(L.sun) * Math.max(0, d.y) + Y(L.sky), E = Y(sampleBox(t, BOXES.near, p[0], Math.max(1, p[1] - sampleGround(t, BOXES.near, p[0], p[2])), p[2], [0, 0, 0])); return day * smooth01((Math.log2(open / Math.max(E, 1e-4)) - 1.5) / 1.5);
  }
  /** a slab of the pending volume straight into the texture (three only uploads a 3D texture whole: 14 MB in one frame) */
  private upload(renderer: THREE.WebGPURenderer, whole = false) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const be = renderer.backend as any, { w, h, d: depth } = TEX, n = Math.min(whole ? depth : this.slices, depth - this.z), row = w * h * 4, t0 = performance.now(), data = this.pending!;
    const td = be.get(this.tex);
    if (be.isWebGPUBackend) { if (!td.texture) return; be.device.queue.writeTexture({ texture: td.texture, origin: [0, 0, this.z] }, data, { offset: this.z * row, bytesPerRow: w * 4, rowsPerImage: h }, [w, h, n]); }
    else {
      const gl = be.gl as WebGL2RenderingContext; if (!td.textureGPU) return;
      // (three's own copy of these: asking the driver waits for it, 2 ms a frame while a refill goes up)
      // every UNPACK value set here goes back to what it was: three sets its own per upload, others may not (engine's review)
      const want: [number, number | boolean][] = [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_IMAGE_HEIGHT, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, 0], [gl.UNPACK_SKIP_IMAGES, 0]];
      const was = want.map(([k]) => be.state.getParameter(k) as number | boolean);
      be.state.bindTexture(gl.TEXTURE_3D, td.textureGPU); for (const [k, v] of want) be.state.pixelStorei(k, v);
      gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, this.z, w, h, n, gl.RGBA, gl.UNSIGNED_BYTE, data, this.z * row);
      want.forEach(([k], e) => be.state.pixelStorei(k, was[e])); be.state.unbindTexture();
    }
    this.z += n; this.stats.slices += n; this.stats.uploadMs = performance.now() - t0;
    if (this.z >= depth) { const old = this.tex.image.data as Uint8Array; this.tex.image.data = data; this.spare = old.buffer as ArrayBuffer; this.pending = null; this.settle(); this.busy = false; if (this.cut && this.blocksIn()) this.cut = false; }
  }
}
