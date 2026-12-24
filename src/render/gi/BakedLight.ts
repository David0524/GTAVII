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
import { cameraViewMatrix, cameraWorldMatrix, clamp, dot, exp2, float, Fn, If, max, min, mix, normalViewGeometry, normalWorld, positionView, positionWorld, reflectVector, renderGroup, smoothstep, texture3D, uniform, vec2, vec3, vec4 } from 'three/tsl';
import type { Atmosphere } from '../../world/Atmosphere';
import { exactMinutes } from '../../world/Clock';
import { lampUniforms } from '../lampLight';
import type { GiReply, GiRequest } from './relightWorker';
import { A_MIN, A_STOPS, adaptStops, type GiAtlas, type GiLight } from './relight';
import { groundAt, GROUND_MIN, GROUND_RANGE, type GiHeader } from './format';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** metres over which the baked light hands over to the analytic fill at the block's edge */
const EDGE = 12;
/** blends from the coarse boot light to the fine one */
const STEPS = 6;
/** how far off the surface a lookup sits, per level: half a cell, so filtering takes no more from behind a wall than in front */
const OFFSET = [0.55, 1.6];
/** a car's street panorama has its walls painted in: this share of the open fill already shows it at full strength */
const PANORAMA = 0.5;
/** the two levels cross over between these heights above the ground */
const BLEND: [number, number] = [6.6, 7.9];

class GiLightSource extends THREE.Light { constructor(readonly gi: BakedLight) { super(0xffffff, 1); this.name = 'baked-light'; } }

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
      c.irradiance.addAssign(E.xyz); scale(c.iblIrradiance, (float(1) as N).sub(gi.weight(viewWorld()))); scale(c.radiance, E.w); scale(c.lightingModel?.clearcoatRadiance, E.w);
    } else c.irradiance.addAssign(gi.irradiance());
    return undefined;
  }
}
(GiLightSource as unknown as { registerNode(c: unknown): void }).registerNode(GiLightNode);

/** 0 outside the baked block (or with no bake), 1 inside: for terms the bake replaces (facade canyon occlusion, groundSkyView) */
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
  private sky: N = perFrame(new THREE.Color()); private ground: N = perFrame(new THREE.Color()); private bounce: N = perFrame(new THREE.Color()); private bounceDir: N = perFrame(new THREE.Vector3());
  private tex!: THREE.Data3DTexture; private worker!: Worker;
  private spare: ArrayBuffer | null = null; private pending: Uint8Array | null = null; private z = 0;
  private busy = false; private last: GiLight | null = null;
  /** z slices uploaded a frame (each is width × height × 4 B: 50 KB) */
  slices = 14;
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
  nightFade = 0.9; // only once the sky itself is dark, sun 6 to 11 deg down: with the lamps' switch-on it blacked out tower tops under a bright 20:40 sky

  /** share of the direct sun a passing cloud takes from the block, 0..1 (weather's blockShade). The baked light dims by the sun's average share
   *  of it, one uniform: a cloud never starts a remix (oversight 2026-12-24) */
  sunShade = 0;

  /** radiance of a lit shop window at night (scene units): about 1.2 on the pavement a metre out, half a lamp's pool */
  shopGain = 2;

  private constructor(private atmosphere: Atmosphere, readonly header: GiHeader, private atlas: GiAtlas, private masks: Uint8Array[], private groundMap: Uint8Array) {
    this.light = new GiLightSource(this);
    weightFn = () => this.weight();
  }

  /** Fetch and unpack the bake; null when it is missing or broken (the caller keeps the old lights). Call it before any lit
   *  material is compiled. */
  static async load(url: string, atmosphere: Atmosphere): Promise<BakedLight | null> {
    const t0 = performance.now();
    try {
      const r = await fetch(url);
      if (!r.ok || !/octet|bin/.test(r.headers.get('content-type') ?? 'bin')) return null; // the dev server answers a missing file with index.html
      const file = await r.arrayBuffer(), bytes = file.byteLength;
      const worker = new Worker(new URL('./relightWorker.ts', import.meta.url), { type: 'module' });
      const ready = await new Promise<Extract<GiReply, { kind: 'ready' }>>((res, rej) => {
        worker.onmessage = (e: MessageEvent<GiReply>) => (e.data.kind === 'ready' ? res(e.data) : rej(new Error(e.data.kind === 'error' ? e.data.error : 'unexpected reply')));
        worker.onerror = (e) => rej(new Error(e.message)); worker.postMessage({ kind: 'load', file, minutes: exactMinutes() } satisfies GiRequest, [file]);
      });
      const gi = new BakedLight(atmosphere, ready.header, ready.atlas, ready.masks, ready.ground), a = ready.atlas, n = a.width * a.height * a.depth * 4;
      gi.worker = worker; worker.onmessage = (e: MessageEvent<GiReply>) => gi.reply(e.data);
      const t = gi.tex = new THREE.Data3DTexture(new Uint8Array(n), a.width, a.height, a.depth);
      t.name = 'gi:volume'; t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 4; t.needsUpdate = true; if (ready.header.fine) gi.mix = 0;
      Object.assign(gi.stats, { workerMB: ready.bytes / 1048576, downloadMB: bytes / 1048576, gpuMB: n / 1048576, unpackMs: performance.now() - t0 });
      return gi;
    } catch (e) { console.warn('[gi] baked light off:', e); return null; }
  }

  private box() { const [a, b] = this.header.grids, hi = (g: typeof a, e: number) => g.origin[e] + (g.dims[e] - 1) * g.cell[e]; return { x0: a.origin[0], x1: hi(a, 0), z0: a.origin[2], z1: hi(a, 2), y0: a.origin[1], top: hi(b ?? a, 1) }; }
  weight(P: N = positionWorld): N {
    const { x0, x1, z0, z1 } = this.box(), F: (v: number) => N = float;
    const d: N = min(min(P.x.sub(x0), F(x1).sub(P.x)) as N, min(P.z.sub(z0), F(z1).sub(P.z)) as N);
    return (smoothstep as N)(F(0), F(EDGE), d).mul(this.on);
  }
  /** height of the ground under P (the grids count from it): one read of the volume's spare row */
  private groundUnder(P: N): N {
    const g = this.header.grids[0], at = this.atlas, c: N = clamp(P.xz.sub(vec2(g.origin[0], g.origin[2])).div(vec2(g.cell[0], g.cell[2])), vec2(0), vec2(g.dims[0] - 1, g.dims[2] - 1)).add(0.5);
    return (texture3D(this.tex, vec3(c.x, at.ground + 0.5, c.y).div(vec3(at.width, at.height, at.depth))) as N).level(0).x.mul(GROUND_RANGE).add(GROUND_MIN);
  }
  private sample(level: number, P: N, n: N, r?: N): N {
    const g = this.header.grids[level], at = this.atlas, S = vec3(at.width, at.height, at.depth), D = g.dims, tex = this.tex;
    // probe coordinates, held to the block's own probes so neighbouring blocks of the atlas never filter in
    const q: N = clamp(P.sub(vec3(...g.origin)).div(vec3(...g.cell)), vec3(0), vec3(D[0] - 1, D[1] - 1, D[2] - 1)).add(vec3(0.5)).add(vec3(...at.base[level])).toVar();
    const ch = (c: number): N => { const s: N = (texture3D(tex, q.add(vec3(...(at.step[level].map((v) => v * c) as [number, number, number]))).div(S)) as N).level(0); const a: N = exp2(s.x.mul(A_STOPS).add(A_MIN)), b: N = s.yzw.sub(127 / 255).mul(255 / 127), e = (d: N): N => a.mul(max((float(1) as N).add(dot(b, d)), 0)); if (r) back.addAssign(e(r).mul(LUM[c])); return e(n); };
    const back: N = float(0).toVar(), rgb: N = vec3(ch(0), ch(1), ch(2)).toVar();
    return vec4(rgb, back);
  }
  /** the light node's irradiance (added like the hemisphere light's); given a reflected direction, w is how much of a
   *  reflection map shows (the light arriving from there against the open fill; 1 outside the block) */
  irradiance(r?: N): N {
    return Fn(() => {
      // world position from the view position (already passed for shadows and lamps): positionWorld is a varying of its own,
      // one more than the fullest garments can take
      const P: N = viewWorld().toVar();
      const n: N = normalWorld, w: N = this.weight(P).toVar(), E: N = vec4(0).toVar();
      If(w.greaterThan(0.001), () => {
        const ng: N = (normalViewGeometry as N).transformNormalByInverseViewMatrix(cameraViewMatrix).normalize(), Q: N = vec3(P.x, P.y.sub(this.groundUnder(P)), P.z).toVar(), k: N = smoothstep(BLEND[0], BLEND[1], Q.y).toVar(), a: N = vec4(0).toVar(), b: N = vec4(0).toVar();
        If(k.lessThan(0.999), () => { a.assign(this.sample(0, Q.add(ng.mul(OFFSET[0])), n, r)); });
        If(k.greaterThan(0.001), () => { b.assign(this.sample(1, Q.add(ng.mul(OFFSET[1])), n, r)); });
        E.assign(mix(a, b, k));
      });
      const fill = (d: N): N => mix(this.ground, this.sky, d.y.mul(0.5).add(0.5)).add(vec3(this.bounce as N).mul(max(dot(d, this.bounceDir), 0)));
      const lit: N = mix(fill(n), E.xyz.mul(this.dim), w);
      return r ? vec4(lit, mix(float(1), clamp(E.w.div(max(dot(fill(r), vec3(...LUM)), 1e-4).mul(PANORAMA)), 0, 1), w)) : lit;
    })();
  }

  /** 0: the coarse boot file's light; 1: the fine one's. It goes there in STEPS whole-volume blends, each uploaded a few slices a frame */
  mix = 1; private fineReady = false;
  /** Fetch the full bake in the background and blend over to it. The coarse light stays if it fails. */
  async loadFine(url: string): Promise<void> {
    if (this.mix === 1) return;
    try {
      const r = await fetch(url, { priority: 'low' } as RequestInit); if (!r.ok || !/octet|bin/.test(r.headers.get('content-type') ?? 'bin')) throw new Error(`${url}: ${r.status}`);
      const file = await r.arrayBuffer(); this.stats.downloadMB += file.byteLength / 1048576; this.worker.postMessage({ kind: 'load', file, minutes: exactMinutes() } satisfies GiRequest, [file]);
    } catch (e) { console.warn('[gi] fine light volume missing, the coarse one stays:', e); }
  }
  private now(): GiLight {
    const A = this.atmosphere, s = A.hemi.color, g = A.hemi.groundColor, i = A.hemi.intensity, day = A.state.sunElevation > -5.5 ? A.sun.intensity : 0, c = A.sun.color; // the moon's bounce is nothing
    const k = i * this.skyGain * (1 - this.nightDim * A.state.lightsOn);
    return { sky: [s.r * k, s.g * k, s.b * k], fill: [s.r * i, s.g * i, s.b * i], ground: [g.r * i, g.g * i, g.b * i], sun: [c.r * day, c.g * day, c.b * day], minutes: exactMinutes(), lamps: A.state.lightsOn * (lampUniforms.intensity.value / LAMP_BAKED), skyFade: this.nightFade * smooth01((-6 - A.state.sunElevation) / 5), shops: this.shopGain * A.state.lightsOn };
  }
  private moved(a: GiLight, b: GiLight) {
    const lv = Math.max(0.02, b.sky[1] + b.sun[1] * 0.15), d = (p: number[], q: number[], k: number) => Math.max(...p.map((v, e) => Math.abs(v - q[e]))) * k;
    return Math.max(d(a.sky, b.sky, 1), d(a.sun, b.sun, 0.15), Math.abs(a.lamps - b.lamps) * 0.1, Math.abs((a.skyFade ?? 0) - (b.skyFade ?? 0)) * b.sky[1]) / lv > this.threshold || (b.sun[1] > 1e-3 && Math.abs(a.minutes - b.minutes) > 3);
  }
  /** mix again now, whatever has changed (after a gain or a new bake: tools/gi) */
  refresh() { this.last = null; }
  private request(L: GiLight) { this.last = L; this.busy = true; const buffer = this.spare ?? undefined; this.spare = null; this.worker.postMessage({ kind: 'light', light: L, buffer, mix: this.mix } satisfies GiRequest, buffer ? [buffer] : []); }
  private reply(m: GiReply) {
    if (m.kind === 'error') { console.warn('[gi]', m.error); this.busy = false; return; }
    if (m.kind === 'ready') { this.masks = m.masks; this.groundMap = m.ground; this.fineReady = true; this.stats.unpackMs = m.ms; this.stats.workerMB = m.bytes / 1048576; return; }
    if (m.kind !== 'lit') return;
    this.sunShare = m.sunShare; this.stats.relights++; this.stats.relightMs = m.ms;
    const d = new Uint8Array(m.buffer);
    if (!this.stats.ready) { this.stats.ready = true; this.tex.image.data = d; this.tex.needsUpdate = true; this.on.value = 1; this.busy = false; return; } // the first one goes up whole, before play
    this.pending = d; this.z = 0;
  }

  /** Per frame, after Atmosphere.update(). */
  update(renderer: THREE.WebGPURenderer) {
    const A = this.atmosphere, h = A.hemi, b = A.bounce;
    this.sky.value.copy(h.color).multiplyScalar(h.intensity); this.ground.value.copy(h.groundColor).multiplyScalar(h.intensity);
    this.bounce.value.copy(b.color).multiplyScalar(b.intensity); this.bounceDir.value.copy(b.position).normalize();
    this.dim.value = 1 - Math.min(1, Math.max(0, this.sunShade)) * this.sunShare;
    if (this.pending) this.upload(renderer);
    if (!this.busy && this.stats.ready && this.fineReady && this.mix < 1) { this.mix = Math.min(1, this.mix + 1 / STEPS); this.request(this.now()); }
    if (!this.busy) { const L = this.now(); if (!this.last || this.moved(this.last, L)) this.request(L); }
  }
  private ev = 0; private evT = 0;
  /**
   * Exposure multiplier for the light where the camera stands and looks (?adapt=1; at most a stop over ~3 s, 1.6 under cloud, where no sunlit ground can burn out: the park was near black): 1 in the open,
   * outside the block, at night and when `on` is false (indoors, cutscenes). Read from the volume's CPU copy: no pass, no readback.
   */
  adaptation(cam: THREE.Camera, on: boolean, dt: number): number {
    if ((this.evT -= dt) <= 0) {
      this.evT = 0.2; const b = this.box(), e = cam.matrixWorld.elements, p = cam.position, L = this.last;
      const inside = Math.min(p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z) > EDGE;
      // where one stands, and up to 12 m along the view
      const pts = [0, 3, 6, 9, 12].map((d) => [p.x - e[8] * d, p.y - e[9] * d, p.z - e[10] * d]).map(([x, y, z]) => [x, Math.max(1.2, y - groundAt(this.header.grids[0], this.groundMap, x, z)), z]);
      this.evWant = on && inside && L && this.stats.ready ? adaptStops(this.header, this.atlas, this.tex.image.data as Uint8Array, this.masks, pts, L, 1 + 0.6 * this.atmosphere.overcast * (1 - this.atmosphere.state.lightsOn)) * (1 - this.atmosphere.state.lightsOn) : 0;
    }
    this.ev += (this.evWant - this.ev) * (1 - Math.exp(-dt / 1));
    return 2 ** this.ev;
  }
  private evWant = 0;
  /** a slab of the pending volume straight into the texture (three only uploads a 3D texture whole: 14 MB in one frame) */
  private upload(renderer: THREE.WebGPURenderer) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const be = renderer.backend as any, { width: w, height: h, depth } = this.atlas, n = Math.min(this.slices, depth - this.z), row = w * h * 4, t0 = performance.now(), data = this.pending!;
    const td = be.get(this.tex);
    if (be.isWebGPUBackend) { if (!td.texture) return; be.device.queue.writeTexture({ texture: td.texture, origin: [0, 0, this.z] }, data, { offset: this.z * row, bytesPerRow: w * 4, rowsPerImage: h }, [w, h, n]); }
    else {
      const gl = be.gl as WebGL2RenderingContext; if (!td.textureGPU) return;
      // every UNPACK value set here goes back to what it was: three sets its own per upload, others may not (engine's review)
      const want: [number, number | boolean][] = [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_IMAGE_HEIGHT, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, 0], [gl.UNPACK_SKIP_IMAGES, 0]];
      const was = want.map(([k]) => gl.getParameter(k) as number | boolean);
      be.state.bindTexture(gl.TEXTURE_3D, td.textureGPU); for (const [k, v] of want) gl.pixelStorei(k, v);
      gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, this.z, w, h, n, gl.RGBA, gl.UNSIGNED_BYTE, data, this.z * row);
      want.forEach(([k], e) => gl.pixelStorei(k, was[e])); be.state.unbindTexture();
    }
    this.z += n; this.stats.slices += n; this.stats.uploadMs = performance.now() - t0;
    if (this.z >= depth) { const old = this.tex.image.data as Uint8Array; this.tex.image.data = data; this.spare = old.buffer as ArrayBuffer; this.pending = null; this.busy = false; }
  }
}
