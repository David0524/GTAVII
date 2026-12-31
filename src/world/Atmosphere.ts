import * as THREE from 'three/webgpu';
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';
import { CachedCSM } from '../render/CachedCSM';
import { HdriSky } from '../render/HdriSky';
import { preetham, hemisphereMean, sunTint, clearSkyFill, duskSky, sunOverSky } from './skyModel';
import { moonAt, type Moon } from './moon';
/** a street lamp gives its foot some 30 lux and 2.46 here: the brightest night of that summer (0.09 lux) is 0.01, seen on roofs and in the park, never beside a lamp */
const MOON_PER_LUX = 0.11;
/** ?sunwarm=1, a trial (31 Dec): the high sun as warm as tools/weather/sunColor.py calculates it for an ordinary summer haze and an eye adapted to sun and sky together:
 *  red against blue 1.22 at 70 degrees (ours 1.08), 1.56 at 27 (1.47); at 15 ours is right. Its brightness stays, and so does the shade */
const SUNWARM = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('sunwarm') ?? 0) || 0 : 0;
const LOWSUN = typeof location === 'undefined' || !/[?&]lowsun=0/.test(location.search);
import { uniform, positionLocal, normalize, vec3, mix, smoothstep, max, dot, float } from 'three/tsl';
import { TRUE_NORTH } from '../shared/geo';
import { worldClock, exactMinutes, sunPosition } from './Clock';
import { sunShadowLayers } from '../render/warmup';

/** World-space direction for a true-compass azimuth (deg, clockwise from north) and elevation (deg). */
export function compassToWorld(azimuthDeg: number, elevationDeg: number, out = new THREE.Vector3()) {
  const a = THREE.MathUtils.degToRad(azimuthDeg), e = THREE.MathUtils.degToRad(elevationDeg);
  const [nx, nz] = TRUE_NORTH; // true north in world XZ
  const ex = -nz, ez = nx; // true east = north rotated 90 deg clockwise (seen from above)
  const h = Math.cos(e);
  return out.set((Math.cos(a) * nx + Math.sin(a) * ex) * h, Math.sin(e), (Math.cos(a) * nz + Math.sin(a) * ez) * h).normalize();
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const lerpC = (a: THREE.Color, b: THREE.Color, t: number, out: THREE.Color) => out.copy(a).lerp(b, t);

export interface LightState {
  sunElevation: number;
  /** 0 day .. 1 night: drives lit windows. */
  night: number;
  /** 0..1 street/neon lighting level (comes on in a wave just before sunset). */
  lightsOn: number;
  /** Tone-mapping exposure: stopped down at noon, opened up at night (cinematographer's iris). */
  exposure: number;
  /** 0..1 civil-twilight blue hour (sun ~1-9 deg below the horizon): cool sky fill against warm practicals. */
  blueHour: number;
}

/** a cloud deck's mean brightness after exposure. Three times the first value (0.47): open sidewalk at middle gray, the road
 *  a bit darker, the sky bright but with tone (oversight, 2026-12-24; board cloudexp) */
const CLOUD_ON = 1.41;
/** how far the camera opens for the deck at most, so dusk still falls (noon itself needs 3, late afternoon up to 2.6 times that) */
const CLOUD_IRIS = 7.8;

/**
 * Atmosphere driven by the world clock: real NYC solar position for the in-game date and 1974 EDT time,
 * sun colour/intensity by elevation (white noon, golden hour, dusk), moonlight + sodium city glow at
 * night, haze colour following the sky. Weather variety is Phase 6.
 */
export class Atmosphere {
  readonly sky = new SkyMesh();
  readonly sun = new THREE.DirectionalLight(0xffb27a, 2.2);
  readonly hemi = new THREE.HemisphereLight(0x9aa2c4, 0x3a302a, 1.7);
  /**
   * Street bounce: the sunlit facades and pavement across a canyon light the shaded walls facing them. The hemisphere
   * fill has no direction, so before this a north wall at 15:00 got only the (occluded) sky and read near-black
   * (W 22nd St, 2026-12-10: 50:1 sunlit:shaded vertical against ~4-8:1 in photographs). A shadowless directional
   * light from the anti-sun side, nearly horizontal and slightly from below (the pavement), warm (brick, stone,
   * asphalt), scaled with the sun. Faces toward the sun get nothing from it (N.L < 0). Off indoors (bounceScale).
   */
  readonly bounce = new THREE.DirectionalLight(0xffe6cc, 0);
  /** strength of the bounce relative to the sun (?bounce= for A/B) */
  bounceK = 0.45;
  /** eye adaptation the sky is held against (?adapt=2: the street brightens, the sky stays; 1: it shifts with the picture) */
  eye = 1;
  /** sun strength against the shipped 3.1 (?sun= for A/B; tools/gi/levels.mts has the white-card numbers) */
  sunK = 1;
  /** 1 on a very clear day, 0 on an ordinary hazy one (weather sets it from the day's air) */
  clearAir = 1;
  /** 0 indoors, 1 outdoors: set by the host from the interior state (eased there) */
  bounceScale = 1;
  /** Baked indirect light (render/gi) takes over from the sky fill and the street bounce: both leave the scene, and go on
   *  setting the levels it uses. */
  useBaked(light: THREE.Light) { this.scene.remove(this.hemi, this.bounce); this.scene.add(light); }
  readonly sunDir = new THREE.Vector3();
  /** Twilight dome: the sky model renders black once the sun is below the horizon, but blue hour is a
   *  luminous deep-blue sky (lighter and slightly violet at the horizon, a warm glow toward the set sun).
   *  An additive gradient sphere drawn over the sky, scaled by the blue-hour factor. */
  /** tonight's */
  moon: Moon = { azimuth: 0, elevation: -90, lit: 0, lux: 0 }; readonly moonDir = new THREE.Vector3(0, -1, 0);
  private readonly twilight = (() => {
    const amount = uniform(0), sunDir = uniform(new THREE.Vector3(0, -1, 0));
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, fog: false });
    const d = normalize(positionLocal);
    const up = max(d.y, 0);
    const zenith = vec3(0.05, 0.1, 0.32), horizon = vec3(0.22, 0.2, 0.38);
    const sunward = max(dot(vec3(d.x, 0, d.z).normalize(), vec3(sunDir.x, 0, sunDir.z).normalize()), 0).pow(3).mul(float(1).sub(smoothstep(0.0, 0.35, up)));
    m.colorNode = mix(horizon, zenith, smoothstep(0.0, 0.6, up)).add(vec3(0.35, 0.16, 0.08).mul(sunward)).mul(amount);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m); mesh.name = 'Background sun';
    mesh.scale.setScalar(20000); mesh.renderOrder = -1; mesh.frustumCulled = false;
    return { mesh, amount, sunDir };
  })();
  readonly lightDir = new THREE.Vector3();

  constructor(private scene: THREE.Scene) {
    this.sky.scale.setScalar(24000); // box corners (sqrt(3) x 12 km = 20.8 km) must stay inside the 30 km camera far plane, or the sky clips to an ellipse
    this.sky.turbidity.value = 8;
    this.sky.rayleigh.value = 2.2;
    this.sky.mieCoefficient.value = 0.012;
    this.sky.mieDirectionalG.value = 0.9;
    this.sky.cloudCoverage.value = 0.25;
    scene.add(this.sky, this.sun, this.sun.target, this.hemi, this.bounce, this.twilight.mesh);
    scene.fog = new THREE.Fog(0x7a6a66, 250, 3800);
    this.setSun(298, 4); // NYC, late June, ~20:15 EDT
  }

  private tmp = { a: new THREE.Color(), b: new THREE.Color() };

  /** photographic sky keyframes over the analytic one (look step 2b); null until enableHdri() */
  hdri: HdriSky | null = null;
  enableHdri(base: string, dir = '') {
    this.hdri = new HdriSky(base, dir);
    this.scene.add(this.hdri.mesh);
  }
  private analyticMean = [0, 0, 0];
  private meanAge = 1e9;
  /** mean brightness of the analytic sky alone, and of the twilight dome at 1 */
  private bareMean = 0; private domeMean = 0;
  private lastFrame = 0;
  /** 0 clear .. 1 overcast/rain, eased (update) */
  overcast = 0;
  private weatherT = 0; private seenMin = -99;
  /** the analytic sky + twilight dome, cosine-weighted over the upper hemisphere (what the photographs are levelled to) */
  private measureAnalytic(tw = this.twilight.amount.value as number) {
    const s = this.sunDir, p = { turbidity: this.sky.turbidity.value as number, rayleigh: this.sky.rayleigh.value as number, mieCoefficient: this.sky.mieCoefficient.value as number, mieDirectionalG: this.sky.mieDirectionalG.value as number };
    const shx = Math.hypot(s.x, s.z) || 1;
    hemisphereMean((dx, dy, dz, out) => {
      preetham(dx, dy, dz, s.x, s.y, s.z, p, out);
      if (tw > 0) {
        const k = smooth(0, 0.6, Math.max(dy, 0)), hx = Math.hypot(dx, dz) || 1;
        const sw = Math.pow(Math.max(0, (dx * s.x + dz * s.z) / (hx * shx)), 3) * (1 - smooth(0, 0.35, Math.max(dy, 0)));
        out[0] += (0.22 + (0.05 - 0.22) * k + 0.35 * sw) * tw;
        out[1] += (0.2 + (0.1 - 0.2) * k + 0.16 * sw) * tw;
        out[2] += (0.38 + (0.32 - 0.38) * k + 0.08 * sw) * tw;
      }
      return out;
    }, this.analyticMean);
  }

  /** cascaded sun shadows (null: the single map) */
  csm: CachedCSM | null = null;
  /** Shadows. With `cascades` > 1: CachedCSM out to `maxFar` (near cascade fitted every frame, far ones cached and
   *  re-rendered only when the camera or sun has moved). Else one map following the player, 160 m across. */
  enableShadows(renderer: THREE.WebGPURenderer, mapSize: number, cascades = 1, maxFar = 600) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const sh = this.sun.shadow;
    this.sun.castShadow = true;
    sh.mapSize.set(mapSize, mapSize);
    const cam = sh.camera as THREE.OrthographicCamera;
    cam.left = -80; cam.right = 80; cam.top = 80; cam.bottom = -80; cam.near = 10; cam.far = 1200;
    const texel = 160 / mapSize; sh.normalBias = 2 * texel; sh.bias = -texel / (cam.far - cam.near); // in the map's own texels, as CachedCSM does for its cascades
    sunShadowLayers(cam.layers, true); // the single map sees shadow-only casters too
    if (cascades > 1) {
      const csm = new CachedCSM(this.sun, { cascades, maxFar, lightMargin: 250,
        // two maps (Medium): the usual split gave the near one 85 m, 19 cm a texel, and at noon neither people nor lamp posts cast a shadow. 40 m: 9 cm
        ...(cascades === 2 ? { mode: 'custom' as const, customSplitsCallback: (_n: number, _near: number, far: number, out: number[]) => { out.push(40 / far, 1); } } : { mode: 'practical' as const }) });
      csm.fade = true;
      (sh as unknown as { shadowNode: unknown }).shadowNode = csm;
      this.csm = csm;
    }
  }
  /** Keep the shadow frustum centred on the focus (texel-snapped to avoid shimmer). */
  followFocus(x: number, y: number, z: number) {
    const texel = 160 / this.sun.shadow.mapSize.x;
    const sx = Math.round(x / texel) * texel, sz = Math.round(z / texel) * texel;
    this.sun.target.position.set(sx, y, sz);
    this.sun.position.set(sx + this.lightDir.x * 500, y + this.lightDir.y * 500, sz + this.lightDir.z * 500);
    this.sun.target.updateMatrixWorld();
  }
  /** render/look.ts: fill, bounce and haze without the period warm cast (levels kept, hue only) */
  neutralFill = false;
  /** weather's cloud cover, 0..1, set each frame after update() (overcast 1, broken 0.4, thin high cloud 0.25). Between clouds the
   *  sun keeps its strength (cloud shadows are weather's, on the sun light itself); the sky gets a little brighter and whiter. */
  cloudCover = 0;
  /** test (?daylook=1): noon exposure against today's; engine owns the real number (oversight 2026-12-24: 1.8) */
  noonOpen = 1;
  readonly state: LightState = { sunElevation: 0, night: 0, lightsOn: 0, exposure: 1, blueHour: 0 };

  /** Recompute sun, sky, lights and haze from the world clock. Cheap; call every frame. */
  update(): LightState {
    const { azimuth, elevation: el } = sunPosition(worldClock.date, exactMinutes());
    const day = smooth(-4, 12, el), golden = 1 - smooth(2, 18, el), night = smooth(3, -7, el);
    const moonUp = smooth(-3, -8, el);
    // The sky always uses the REAL sun (below the horizon at night = dark sky); only the directional
    // light switches to the moon.
    compassToWorld(azimuth, el, this.sunDir);
    this.sky.sunPosition.value.copy(this.sunDir);
    // the calendar's own moon (world/moon.ts): new on June 20, 1974, full on July 4, never higher than 26 degrees at half past ten
    const moon = this.moon = moonAt(worldClock.date, exactMinutes()); compassToWorld(moon.azimuth, moon.elevation, this.moonDir);
    if (moonUp > 0.5) compassToWorld(moon.azimuth, Math.max(moon.elevation, 0.5), this.lightDir);
    else compassToWorld(azimuth, Math.max(el, 0.5), this.lightDir);
    this.sun.position.copy(this.lightDir).multiplyScalar(1000);
    const lumOf = (c: THREE.Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    // sun / moon light
    lerpC(C(1.0, 0.95, 0.86), C(1.0, 0.62, 0.36), golden, this.sun.color);
    if (this.neutralFill) this.sun.color.setRGB(...sunTint(el)); // HDR look: warm from the air the light crosses, not a film cast
    if (SUNWARM && this.neutralFill) { const lo = Math.min(1, Math.max(0, (el - 15) / 12)), hi = Math.min(1, Math.max(0, (el - 27) / 43)), c = this.sun.color, y = lumOf(c); c.setRGB(c.r * (1 + SUNWARM * (0.031 * lo + 0.016 * hi)), c.g, c.b * (1 - SUNWARM * (0.032 * lo + 0.038 * hi))); c.multiplyScalar(y / lumOf(c)); }
    if (moonUp > 0.5) this.sun.color.set(0.55, 0.62, 0.85);
    this.sun.intensity = moonUp > 0.5 ? MOON_PER_LUX * moon.lux * moonUp * (1 - this.overcast) : 3.1 * this.sunK * day * (1 - 0.45 * golden);
    // street bounce from the anti-sun side (moonlight bounces too little to matter): a lower sun lights more wall
    // area across the street (cos el), a higher one more pavement, which the slight upward tilt carries
    const hx = -this.sunDir.x, hz = -this.sunDir.z, hl = Math.hypot(hx, hz) || 1;
    this.bounce.position.set(hx / hl, -0.12, hz / hl).multiplyScalar(1000);
    this.bounce.color.copy(this.sun.color).lerp(this.neutralFill ? C(0.84, 0.8, 0.75) : C(0.95, 0.78, 0.62), 0.5);
    this.bounce.intensity = moonUp > 0.5 ? 0 : this.bounceK * this.bounceScale * 3.1 * day * (1 - 0.45 * golden) * (0.55 + 0.45 * Math.cos(THREE.MathUtils.degToRad(Math.max(el, 0))));
    // sky / ground fill: blue skylight by day, sodium-lit city glow bouncing up at night
    // Midday fill: hazy summer skylight, less blue than a clean sky (1974 Midtown haze; refs read warm, not blue)
    const nf = this.neutralFill;
    if (nf) lerpC(C(0.6, 0.69, 0.84), C(0.36, 0.41, 0.56), golden, this.tmp.a); else lerpC(C(0.7, 0.68, 0.7), C(0.42, 0.4, 0.52), golden, this.tmp.a);
    lerpC(this.tmp.a, nf ? C(0.13, 0.136, 0.15) : C(0.16, 0.13, 0.13), night, this.hemi.color); // night: sodium-lit sky glow (1974 Midtown never went black)
    // blue hour: the sky fill turns cool while the street lights are already on (the warm/cool split of the look)
    const blue = smooth(-0.5, -3, el) * (1 - smooth(-7, -11, el));
    this.hemi.color.lerp(C(0.22, 0.3, 0.55), blue * 0.85);
    if (nf) lerpC(C(0.36, 0.335, 0.3), C(0.21, 0.198, 0.165), night, this.hemi.groundColor); else lerpC(C(0.42, 0.32, 0.24), C(0.3, 0.18, 0.09), night, this.hemi.groundColor); // warm street / brick bounce
    this.hemi.intensity = (this.envEnabled ? 1.0 : 1.5) * day + 0.9 * night + 0.2;
    // blue hour: the twilight sky is still a big, bright, blue light source; golden hour: low sun, but the
    // whole midsummer sky still lights the canyons (D at 19:30 measured p50 25 against 50..80)
    this.hemi.intensity += 1.1 * blue + 1.4 * golden * day;
    if (nf) { const f = clearSkyFill(el); this.hemi.color.setRGB(...f.rgb); this.hemi.intensity = f.level * (this.envEnabled ? 0.7 : 1);
      // under 9 degrees the sun is measured against that sky, not by the day's level curve, which had it as good as set; from 14 on the curve holds
      if (LOWSUN && moonUp <= 0.5 && el < 14) { const r = sunOverSky(el, this.clearAir), real = r / Math.sqrt(1 + (r / 2.9) ** 2) /* the picture holds noon's sun to 3.7 times its sky, not 8: the low sun must stay under that and still rise */ * f.level * lumOf(this.hemi.color) / Math.max(1e-4, lumOf(this.sun.color)); this.sun.intensity += (real - this.sun.intensity) * (1 - smooth(9, 14, el)); } }
    // sky dome
    // (Tried higher turbidity/mie for a hazier noon: this sky model turns a saturated deep blue instead. Kept.)
    this.sky.turbidity.value = 6 + 4 * golden;
    this.sky.rayleigh.value = 1.6 + 1.2 * golden + 2.8 * blue; // luminous deep-blue twilight dome
    // haze colour follows the sky: bleached day, rose dusk, sodium-brown night
    if (nf) lerpC(C(0.6, 0.638, 0.68), C(0.46, 0.44, 0.44), golden, this.tmp.b); else lerpC(C(0.66, 0.63, 0.6), C(0.52, 0.42, 0.42), golden, this.tmp.b);
    lerpC(this.tmp.b, nf ? C(0.076, 0.079, 0.086) : C(0.09, 0.075, 0.07), night, (this.scene.fog as THREE.Fog).color);
    (this.scene.fog as THREE.Fog).color.lerp(C(0.16, 0.2, 0.32), blue * 0.7);
    // late-night windows thin out between 1:00 and 5:30
    const m = worldClock.minutes, late = m > 60 && m < 330 ? 0.45 : 1;
    this.state.blueHour = blue;
    this.twilight.amount.value = blue + 0.35 * night * (1 - blue) * 0.3; // a faint sky glow lingers at night
    this.twilight.sunDir.value.copy(this.sunDir);
    this.state.sunElevation = el; this.state.night = night * late; this.state.lightsOn = smooth(6, -1, el);
    this.state.exposure = 0.6 + 0.5 * golden + 0.6 * night;
    this.state.exposure *= 1 + (this.noonOpen - 1) * smooth(15, 35, el);
    // weather (oversight 9.4, exteriors' High boards: an overcast sky with a hard sun disc and its glare): under
    // overcast or rain the cloud deck takes the direct sun. The sun light and its street bounce go,
    // the sky fill rises by a third (the deck is a big, even light), and the analytic sun disc goes; the photographed
    // sky's own disc follows below. Eased over ~3 s so a weather change is not a light switch. Every tier.
    const wNow = performance.now(), oTarget = worldClock.weather === 'clear' ? 0 : 1;
    // the boot weather (?weather=, a save) applies at once, and so does any with the clock stopped or jumping (boards, sleep, a mission's start)
    const at = worldClock.minutes, snap = !this.weatherT || worldClock.scale === 0 || Math.abs(at - this.seenMin) > 5 && Math.abs(at - this.seenMin) < 1435; this.seenMin = at;
    if (snap) this.overcast = oTarget;
    else this.overcast += (oTarget - this.overcast) * Math.min(1, Math.min(0.25, (wNow - this.weatherT) / 1000) / 12); // some 40 s: twenty minutes on the city's clocks
    this.weatherT = wNow;
    if (Math.abs(oTarget - this.overcast) < 1e-3) this.overcast = oTarget;
    const oc = this.overcast * (moonUp > 0.5 ? 0 : 1);
    { const rest = moonUp > 0.5 && this.sun.intensity < 0.003; if (rest) this.sun.intensity = 0; if (this.csm) this.csm.asleep = rest; else this.sun.shadow.autoUpdate = !rest; } // no moon worth a shadow: no shadow map either
    // full cloud: no direct sun at all (oversight 2026-12-23: crisp sun patches under an overcast sky). The quarter of it
    // that used to stay goes into the sky fill instead, as the light it gave a level surface.
    const clearSun = this.sun.intensity, clearSky = this.hemi.intensity;
    const kept = 0.25 * oc * this.sun.intensity * Math.max(0, this.lightDir.y) * lumOf(this.sun.color) / Math.max(0.01, lumOf(this.hemi.color));
    this.sun.intensity *= 1 - oc;
    this.bounce.intensity *= 1 - oc;
    this.hemi.intensity = this.hemi.intensity * (1 + 0.33 * oc * day) + kept;
    // How much light: open ground under full cloud gets about a sixth of a clear day's (oversight: a tenth to a fifth), and
    // the camera opens up for it. HDR look only; near sunset the cloud makes less difference, so it fades out below 25 deg.
    let cloudIris = 1, cloudOpen = 0, cloudW = 0; // cloudOpen: the deck's mean brightness, i.e. the light it gives open ground / pi
    if (this.neutralFill) {
      const w = oc * smooth(5, 25, el), sky = lumOf(this.hemi.color), up = Math.max(0, this.lightDir.y), clear = clearSun * up * lumOf(this.sun.color) + clearSky * sky;
      this.hemi.intensity += (0.17 * clear / Math.max(0.01, sky) - this.hemi.intensity) * w;
      cloudOpen = this.hemi.intensity * sky / Math.PI; cloudW = w;
    }
    // a cloud deck is grey, a little cool: the clear sky's blue tint goes with the blue sky (same luminance; by day only)
    if (this.neutralFill) for (const c of [this.hemi.color, this.hemi.groundColor]) { const y = lumOf(c); c.lerp(this.tmp.a.setRGB(0.95 * y, 1.0 * y, 1.09 * y), 0.9 * oc * day); }
    const broken = this.neutralFill ? Math.min(1, Math.max(0, this.cloudCover)) * (1 - this.overcast) * day : 0;
    if (broken > 0) { const c = this.hemi.color, y = lumOf(c); this.hemi.intensity *= 1 + 0.35 * broken; c.lerp(this.tmp.a.setRGB(0.95 * y, 1.0 * y, 1.09 * y), 0.6 * broken); }
    const cloudEv = this.neutralFill ? (1 + 0.2 * day) * (1 + 0.5 * oc * day) : 1;
    // the camera holds the deck at one brightness on screen (CLOUD_ON), so 18:00 is not a stop darker than noon; CLOUD_IRIS at most, so dusk still falls
    if (cloudW > 0) cloudIris = Math.pow(Math.min(CLOUD_IRIS, Math.max(1, CLOUD_ON / Math.max(1e-4, cloudOpen * this.state.exposure * cloudEv))), cloudW);
    this.state.exposure *= cloudIris; // (not in cloudEv: the photographed sky keeps its level on screen)
    this.state.exposure *= cloudEv; // a camera (or an eye) opens up under a cloud deck
    this.sky.showSunDisc.value = 1 - this.overcast;
    if (this.hdri) {
      const now = performance.now(), dt = this.lastFrame ? Math.min(0.1, (now - this.lastFrame) / 1000) : 0;
      this.lastFrame = now;
      const dusk = duskSky(el), seen = (this.state.exposure / cloudEv) * this.eye;
      if (++this.meanAge > 15) {
        this.meanAge = 0; this.measureAnalytic(1); const full = lumOf(this.tmp.a.setRGB(this.analyticMean[0], this.analyticMean[1], this.analyticMean[2])); this.measureAnalytic(0);
        this.bareMean = lumOf(this.tmp.a.setRGB(this.analyticMean[0], this.analyticMean[1], this.analyticMean[2])); this.domeMean = full - this.bareMean; this.measureAnalytic();
      }
      // the twilight dome makes up what the analytic sky lacks of the evening's level, no more (skyModel.duskSky)
      if (dusk.hold > 0 && this.domeMean > 0) this.twilight.amount.value += (Math.max(0, dusk.level / seen - this.bareMean) / this.domeMean - this.twilight.amount.value) * dusk.hold;
      this.hdri.sunDir.value.copy(this.sunDir);
      this.hdri.moonDir.value.copy(this.moonDir); this.hdri.moonLit.value = Math.pow(this.moon.lit, 2.5) * (1 - smooth(-9, -2, el)); this.hdri.moonK.value = this.moon.elevation > -1 && this.moon.lit > 0.01 ? 0.9 / seen * (1 - this.overcast) * 1.15 : 0; // (at 2 degrees the air leaves it a hundredth, some 30 cd/m2: still three to five times the dusk round it)
      { const m = Math.max(0, this.moon.elevation), air = 1 / (Math.sin(m * Math.PI / 180) + 0.50572 * (m + 6.07995) ** -1.6364); this.hdri.moonC.value.setRGB(1, 0.98 * Math.exp(-0.022 * air), 0.92 * Math.exp(-0.055 * air)); } // the air takes the blue first: amber at the end of a cross street, cream overhead
      // by day the photograph alone (the analytic noon is bleached); at twilight and night 45% of the analytic sky's
      // colour (its violet dusk, the twilight dome's blue) shows through the photograph's structure
      this.hdri.maxAmount = 0.55 + 0.45 * Math.max(smooth(-1, 10, el), this.overcast); // (a cloud deck hides the open evening behind it)
      this.hdri.update(worldClock.weather, el, azimuth < 180, Math.atan2(this.sunDir.z, this.sunDir.x), this.analyticMean, seen, this.sun.color, dt, cloudW > 0 ? cloudOpen / this.eye : dusk.level / seen, Math.max(cloudW, dusk.hold), snap); // the sky brightens with the opened exposure
      this.hdri.sunDisc.value.multiplyScalar(1 - this.overcast); this.hdri.goldC.value.multiplyScalar(1 - this.overcast); // the photographed overcast has no sun; ours goes with it
      const k = this.hdri.mesh.visible ? (this.hdri.amount.value as number) : 0;
      // the photographs carry their own twilight; the additive dome would double it
      this.twilight.amount.value = (this.twilight.amount.value as number) * (1 - k) * (1 - this.overcast);
      this.twilight.mesh.visible = k < 1;
      // (drawn after the photograph, the additive dome is scaled by what of the analytic sky still shows)
      // the haze takes on the photograph's horizon (fog is what the distant blocks fade into)
      // (hue only: the haze keeps its hand-tuned level, the sky's units are not the fog's)
      const fog = (this.scene.fog as THREE.Fog).color, fl = fog.r * 0.2126 + fog.g * 0.7152 + fog.b * 0.0722;
      const hz = this.hdri.horizon, hl = hz.r * 0.2126 + hz.g * 0.7152 + hz.b * 0.0722;
      if (hl > 1e-6) fog.lerp(this.tmp.a.copy(hz).multiplyScalar(fl / hl), k * this.fogFromSky);
      // HDR look: the haze's level follows the sky's horizon too (0.7 of the way in stops), so the band is neither darker
      // than the sky by day nor a white glow under it at night
      if (this.neutralFill && hl > 1e-6 && fl > 1e-6) fog.multiplyScalar(Math.pow(hl / fl, 0.7 * k));
      this.hdri.haze.value.copy(fog);
    } // ~0.6 noon, ~1.1 golden, ~1.7 night (night shots: p50 5-9 vs band 12-40)
    return this.state;
  }

  // ---- reflection / image-based environment (vehicles request 2): a PMREM of the live sky only ----
  private envScene = new THREE.Scene();
  private pmrem?: THREE.PMREMGenerator;
  private envRT?: THREE.RenderTarget;
  private envSun = new THREE.Vector3(0, -1, 0);
  /** Strength of sky IBL (diffuse + specular) relative to the hemisphere fill it partly replaces. */
  envIntensity = 0.55;
  envEnabled = true;
  /** re-capture the sky probe when the sun has moved this far (auto-quality's cadence step raises it) */
  envStepDeg = 2;
  /** how far the haze colour follows the photographed horizon (0..1) */
  fogFromSky = 0.5;
  private envAmount = -1;
  /**
   * Re-capture the sky into scene.environment when the sun has moved > 2 deg (about every 16 s of
   * game time at the default day length). Only the sky is captured: buildings are not in the probe,
   * so reflections read as open sky/haze, correct for paint, chrome and glass at street level.
   */
  updateEnvironment(renderer: THREE.WebGPURenderer, force = false) {
    if (!this.envEnabled) return;
    const h = this.hdri, ha = h?.mesh.visible ? (h.amount.value as number) : 0;
    const skyChanged = !!h && (h.dirty || Math.abs(ha - this.envAmount) > 0.2 || (ha === 1 && this.envAmount !== 1));
    if (!force && !skyChanged && this.envRT && this.sunDir.angleTo(this.envSun) < THREE.MathUtils.degToRad(this.envStepDeg)) return;
    if (h) h.dirty = false;
    this.envAmount = ha;
    this.envSun.copy(this.sunDir);
    this.pmrem ??= new THREE.PMREMGenerator(renderer);
    const parent = this.sky.parent;
    this.envScene.add(this.sky);
    if (h && ha > 0) this.envScene.add(h.mesh);
    this.envRT = this.pmrem.fromScene(this.envScene, 0.02, 1, 100000, { size: 128, renderTarget: (this.envRT ?? null) as any }) as unknown as THREE.RenderTarget; // eslint-disable-line @typescript-eslint/no-explicit-any
    parent?.add(this.sky);
    if (h && ha > 0) parent?.add(h.mesh);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = this.envIntensity;
  }

  setSun(azimuthDeg: number, elevationDeg: number) {
    compassToWorld(azimuthDeg, elevationDeg, this.sunDir);
    this.sky.sunPosition.value.copy(this.sunDir);
    this.sun.position.copy(this.sunDir).multiplyScalar(1000);
  }
}
