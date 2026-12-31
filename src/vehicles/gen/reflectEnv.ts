import * as THREE from 'three/webgpu';
import { paintStreet, scanStreet, EYE, type StreetRay, type StreetScan, type Vec } from './streetScan';

/**
 * Vehicle reflection environment: a static, prefiltered street-canyon panorama that every car
 * material reflects (paint clearcoat, glass, chrome), whatever the scene's own environment is.
 * Cheap on every tier: one 1024x512 canvas, PMREM-filtered once, sampled like any env map.
 *
 * Layout (equirect, the street runs along the panorama's 0/180 degree azimuths):
 *  - a bright sky strip over the street, crossing the zenith: the long specular streak that runs
 *    along the body lines and the roof as the car drives down a street;
 *  - facades on both sides up to about 38 degrees (the shoulder crease reflects their skyline), dark masonry with bright and dark window grids,
 *    cornices and fire escapes: the city in the glass and the doors;
 *  - a bright gap at the street ends near the horizon; a dark asphalt ground with kerb lines.
 * Drawn procedurally (ours, no licence). Seeded, so every run is identical.
 */
/** The street panorama as linear HDR floats (bottom-up rows), day (0) or night (1: lit windows, the street lamps). */
function panoramaData(night: number): { f: Float32Array; W: number; H: number } {
  const W = 1024, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  let seed = 9173;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const mixHex = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
  // sky: near-neutral haze at the horizon (not a period print's cream; HDR audit), deeper blue overhead
  const sky = g.createLinearGradient(0, 0, 0, H / 2);
  sky.addColorStop(0, mixHex([150, 178, 214], [40, 52, 96], night));
  sky.addColorStop(0.75, mixHex([210, 216, 222], [214, 132, 80], night));
  sky.addColorStop(1, mixHex([238, 238, 234], [236, 168, 104], night));
  g.fillStyle = sky; g.fillRect(0, 0, W, H / 2);
  // facades: two walls (azimuth 90 and 270 degrees), up to ~55 degrees, lower toward the street ends
  const horizon = H / 2;
  const wallTop = (x: number) => {
    const az = (x / W) * Math.PI * 2; // 0 = down the street
    const side = Math.abs(Math.sin(az)); // 1 = facing a wall
    const elev = Math.atan(Math.tan((38 * Math.PI) / 180) * side ** 1.3); // walls recede toward the street ends
    return horizon - (elev / (Math.PI / 2)) * horizon;
  };
  let x = 0;
  while (x < W) {
    const w = 18 + rnd() * 46;
    const tone = 40 + rnd() * 50, warm = rnd() * 18;
    const top = Math.min(wallTop(x), wallTop(x + w)) - rnd() * 14;
    if (top < horizon - 6) {
      g.fillStyle = `rgb(${tone + warm},${tone * 0.86 + warm * 0.5},${tone * 0.76})`;
      g.fillRect(x, top, w + 1, horizon - top + 1);
      g.fillStyle = `rgba(230,224,210,${0.35 + rnd() * 0.3})`; g.fillRect(x, top, w + 1, 2); // cornice catching the sky
      // windows: a grid, some lit (day: sky reflections, bright), some dark
      const ww = 3 + rnd() * 2, wh = 4 + rnd() * 3, gx = ww + 2 + rnd() * 3, gy = wh + 3 + rnd() * 3;
      for (let wy = top + 5; wy < horizon - 4; wy += gy) for (let wx = x + 3; wx < x + w - ww - 1; wx += gx) {
        const r = rnd();
        // day: glass shows the sky opposite, a grey-blue a little over the wall, all much alike (bright ones here and
        // there read as squares stuck on a flat door or roof through the lacquer)
        g.fillStyle = night > 0.5 ? (r < 0.24 ? '#b89458' : '#141418') : r < 0.5 ? '#4c5663' : '#434c58';
        g.fillRect(wx, wy, ww, wh);
      }
      if (rnd() < 0.3) { g.strokeStyle = 'rgba(20,18,16,0.8)'; g.lineWidth = 1; for (let fy = top + 10; fy < horizon - 6; fy += gy * 2) g.strokeRect(x + w * 0.3, fy, w * 0.4, gy * 1.6); } // fire escape
    }
    x += w;
  }
  // ground: asphalt, a kerb line and sidewalks toward the walls, darker straight down
  const ground = g.createLinearGradient(0, H / 2, 0, H);
  ground.addColorStop(0, mixHex([86, 85, 82], [30, 28, 30], night)); ground.addColorStop(0.25, mixHex([55, 54, 52], [18, 17, 19], night)); ground.addColorStop(1, mixHex([27, 26, 25], [8, 8, 9], night));
  g.fillStyle = ground; g.fillRect(0, H / 2, W, H / 2);
  g.fillStyle = mixHex([116, 114, 110], [36, 34, 34], night);
  for (const cx of [W * 0.25, W * 0.75]) g.fillRect(cx - W * 0.12, H / 2, W * 0.24, 10); // sidewalks at the walls' feet
  // to HDR: the canvas is 8-bit; real sky is several times brighter than a lit facade, and that
  // range is what makes a sharp highlight run along the body lines. Sky pixels (above the
  // facades) are scaled up, most toward the zenith strip over the street.
  const img = g.getImageData(0, 0, W, H).data;
  const f = new Float32Array(W * H * 4);
  const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  for (let y = 0; y < H; y++) for (let x2 = 0; x2 < W; x2++) {
    const i = (y * W + x2) * 4;
    const isSky = y < H / 2 && y < wallTop(x2) - 0.5 - (y > H / 2 - 30 ? 0 : 0);
    // the sky as a whole only a little over a lit wall (it also lights the diffuse fill: a bright
    // sky everywhere washed the paint out); a narrow strip at the zenith, small in solid angle,
    // carries the hot highlight along the roof and body lines
    const zen = 1 - y / (H / 2);
    const k = isSky ? (1.25 + 3.2 * Math.max(0, (zen - 0.8) / 0.2) ** 2) * (1 - night * 0.75) : 1;
    // equirect rows are stored bottom-up in a DataTexture (flipY is not applied to data)
    const o = ((H - 1 - y) * W + x2) * 4;
    f[o] = lin(img[i]) * k; f[o + 1] = lin(img[i + 1]) * k; f[o + 2] = lin(img[i + 2]) * k; f[o + 3] = 1;
  }
  const h = night > 0.5 ? street.haze : null;
  // by night under the scene's own sky: its haze at the horizon, darker and bluer overhead (a fixed orange glow stood in
  // every windshield under a violet evening)
  if (h) for (let y = 0; y < H / 2; y++) for (let x2 = 0; x2 < W; x2++) if (y < wallTop(x2) - 0.5) {
    const o = ((H - 1 - y) * W + x2) * 4, q = Math.min(1, (1 - y / (H / 2)) * 1.7);
    f[o] = h[0] * (1 - 0.5 * q); f[o + 1] = h[1] * (1 - 0.45 * q); f[o + 2] = h[2] * (1 - 0.3 * q);
  }
  if (night > 0.5) streetLamps(f, W, H);
  return { f, W, H };
}

/**
 * Night: the street's lamps in the panorama, so chrome, glass and the clearcoat pick up hot points and
 * streaks at night instead of a dimmed day street. Cobra heads on both kerbs (3 m in over the road, 7 m over a
 * car's roofline) every 30 m down the street, sodium with an odd mercury head, as HDR discs sized to the
 * head's angular size; plus the pools they throw on the asphalt.
 */
function streetLamps(f: Float32Array, W: number, H: number, at: Vec | null = lampCenter, along = 0) {
  const add = lampSplat(f, W, H);
  const SODIUM: [number, number, number] = [1, 0.55, 0.22], MERCURY: [number, number, number] = [0.78, 0.86, 1];
  if (worldLamps && at) {
    // the city's real heads near the player (engine: StreetLights lampsOf), world-aligned like the env map:
    // three's equirect u = atan2(z, x) / 2pi + 0.5, so the splat's azimuth is atan2(dz, dx) + pi
    const c = at, near: { d: number; l: VehLamp }[] = [];
    for (const l of worldLamps) { const d = Math.hypot(l.x - c.x, l.z - c.z); if (d < LAMP_R) near.push({ d, l }); }
    near.sort((a, b) => a.d - b.d);
    for (const { d, l } of near.slice(0, 64)) {
      const dx = l.x - c.x, dz = l.z - c.z, up = l.y - c.y, az = Math.atan2(dz, dx) + Math.PI;
      // one panorama serves every car within REBAKE_M of the bake point, so a head next to that point is drawn as
      // if NEAR_D off: at 1-3 m its haze glow (2.2/dist rad) covered the whole sphere at 4x and every car's side
      // glass within 100 m went flat orange-white
      const dh = Math.max(NEAR_D, d), dist = Math.hypot(dh, up), col = l.kind === 1 ? SODIUM : MERCURY;
      add(az, Math.atan2(up, dh), HEAD_R / dist, col, 700);
      add(az, Math.atan2(up, dh), HAZE_R / dist, col, HAZE_K);
      add(az, -Math.atan2(1.0, dh), 4 / dh, col, 0.35);
    }
    return;
  }
  procLamps(add, SODIUM, MERCURY, along);
}
/**
 * A lamp's size in the panorama (m) and its glow in the haze. A splat this hot shows out to twice its radius: at 0.35 m
 * (and a 2.2 m glow four times a lit wall) a head 7 m up filled 12 degrees, a broad white band down a curved back window.
 */
const HEAD_R = 0.16, HAZE_R = 1.1, HAZE_K = 0.7;
type Splat = (az: number, elev: number, rad: number, c: [number, number, number], k: number) => void;
function lampSplat(f: Float32Array, W: number, H: number): Splat {
  return (az, elev, rad, c, k) => {
    const cx = (((az / (Math.PI * 2)) % 1) + 1) % 1 * W, cy = (1 - elev / (Math.PI / 2)) * (H / 2); // top-down row
    const rx0 = rad * W / (Math.PI * 2) / Math.max(0.2, Math.cos(elev)), ry0 = rad * H / Math.PI;
    const rx = Math.max(1.2, rx0), ry = Math.max(1.2, ry0);
    // a far head smaller than a texel is drawn at the minimum size with its energy kept (not its radiance): the
    // unscaled minimum disc put up to 10x a far lamp's light into the horizon band, which side glass blew out on
    k *= (rx0 * ry0) / (rx * ry);
    for (let y = Math.floor(cy - ry * 3); y <= Math.ceil(cy + ry * 3); y++) {
      if (y < 0 || y >= H) continue;
      for (let x = Math.floor(cx - rx * 3); x <= Math.ceil(cx + rx * 3); x++) {
        const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (e > 9) continue;
        const w = Math.exp(-e * 1.5) * k, o = ((H - 1 - y) * W + ((x % W) + W) % W) * 4;
        f[o] += c[0] * w; f[o + 1] += c[1] * w; f[o + 2] += c[2] * w;
      }
    }
  };
}
/** The test lot (no city): a generic street's heads, both kerbs every 30 m. */
function procLamps(add: Splat, SODIUM: [number, number, number], MERCURY: [number, number, number], along0: number) {
  let i = 0;
  for (const side of [1, -1]) for (let s = -165; s <= 165; s += 30) {
    const along = s + (side > 0 ? 0 : 15), lat = 3 * side, up = 7, d = Math.hypot(along, lat);
    const az = Math.atan2(lat, along) + along0, elev = Math.atan2(up, d), dist = Math.hypot(d, up);
    const col = (i++ % 5 === 2) ? MERCURY : SODIUM;
    add(az, elev, HEAD_R / dist, col, 700); // the lamp head (0.7 m lens), hot
    add(az, elev, HAZE_R / dist, col, HAZE_K); // its glow in the haze
    // the pool on the road under it (below the horizon)
    add(az, -Math.atan2(1.2, d), 4 / Math.max(4, d), col, 0.35);
  }
}

let envState: { renderer: THREE.Renderer; rt: THREE.RenderTarget; night: boolean } | null = null;

/** A street-lamp head in world space; kind 1 = sodium, 0 = mercury (engine: StreetLights `lampsOf`). */
export interface VehLamp { x: number; y: number; z: number; kind: number }
const LAMP_R = 180, REBAKE_M = 100;
/** The nearest a lamp head is drawn from the bake point (m): a typical car-to-head distance on a lit street. */
const NEAR_D = 8;
let worldLamps: VehLamp[] | null = null;
let lampCenter: { x: number; y: number; z: number } | null = null;
let rebakePending = false;
/** Test hook: the lamp layer alone into an empty panorama (rows bottom-up, as uploaded). */
export function lampLayerForTest(W: number, H: number): Float32Array { const f = new Float32Array(W * H * 4); streetLamps(f, W, H); return f; }
/** Give the reflections the city's lamp heads (once, after the streets are placed; null = back to the generic street). */
export function setVehicleEnvironmentLamps(lamps: VehLamp[] | null) {
  worldLamps = lamps && lamps.length ? lamps : null;
  lampCenter = null; dataCache.delete(1);
}
/**
 * Per frame, cheap: the player's position. The night panorama is rebuilt from the lamps around it when the player
 * has moved REBAKE_M (idle-time build of the floats, then one PMREM filter into the same target; never per frame).
 */
export function updateVehicleEnvironmentCenter(x: number, y: number, z: number) {
  if (!worldLamps || street.scan) return; // (the street's own panorama draws the lamps)
  if (lampCenter && Math.hypot(x - lampCenter.x, z - lampCenter.z) < REBAKE_M) return;
  if (rebakePending) return;
  lampCenter = { x, y: y + 1.0, z }; // a car's body height
  dataCache.delete(1);
  if (!envState?.night) return; // built ahead at dusk (prepareVehicleEnvironment) or when the night comes on
  rebake();
}
/** Before the city's collision is known: the made-up street's night sky follows the scene's haze color. */
export function followHaze(haze: THREE.Color) {
  const h = street.haze;
  if (street.scan || rebakePending || (h && Math.abs(haze.r - h[0]) + Math.abs(haze.g - h[1]) + Math.abs(haze.b - h[2]) < 0.4 * (h[0] + h[1] + h[2]))) return;
  street.haze = [haze.r, haze.g, haze.b]; dataCache.delete(1);
  if (envState?.night) rebake();
}
/** The made-up night panorama again, when the main thread is idle. */
function rebake() {
  rebakePending = true;
  const run = () => {
    rebakePending = false;
    if (!envState?.night) return;
    try { toPmrem(envState.renderer, 1, envState.rt); } catch (e) { console.warn('[vehicles] lamp rebake', e); }
  };
  const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  if (ric) ric(run, { timeout: 2000 }); else setTimeout(run, 0);
}
const dataCache = new Map<number, { f: Float32Array; W: number; H: number }>();
/** Build a panorama's floats ahead of use, when the main thread is idle (the night one, as dusk comes on). */
export function prepareVehicleEnvironment(night: number) {
  const key = night > 0.5 ? 1 : 0;
  if (dataCache.has(key)) return;
  const run = () => { if (!dataCache.has(key)) dataCache.set(key, panoramaData(key)); };
  const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  if (ric) ric(run, { timeout: 4000 }); else setTimeout(run, 0);
}
let generator: { r: THREE.Renderer; pm: THREE.PMREMGenerator } | null = null;
function toPmrem(renderer: THREE.Renderer, night: number, rt: THREE.RenderTarget | null, given?: { f: Float32Array; W: number; H: number }): THREE.RenderTarget {
  const key = night > 0.5 ? 1 : 0;
  const { f, W, H } = given ?? dataCache.get(key) ?? panoramaData(key);
  if (!given) dataCache.delete(key); // the floats are uploaded below; rebuilt (idle) if the light changes back
  const tex = new THREE.DataTexture(f, W, H, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  // one generator for good: a new one builds its blur materials again, and the street's panorama is redone as you drive
  if (generator?.r !== renderer) generator = { r: renderer, pm: new THREE.PMREMGenerator(renderer as THREE.WebGPURenderer) };
  const { pm } = generator, out = pm.fromEquirectangular(tex, rt as never) as unknown as THREE.RenderTarget;
  tex.dispose();
  return out;
}
/** The cars' panorama, made once a renderer: later calls get the same texture (the mirrors in the shaders hold on to it). */
export function vehicleEnvironmentTexture(renderer: THREE.Renderer, night = 0): THREE.Texture {
  if (envState?.renderer === renderer) return envState.rt.texture;
  const rt = toPmrem(renderer, night, null);
  envState = { renderer, rt, night: night > 0.5 };
  return rt.texture;
}
/**
 * Day or night panorama in the same texture (re-filtered into the same render target, so no car material
 * rebuilds). Called from setVehicleEnvironmentIntensity as the street lights come on and go off.
 */
export function setVehicleEnvironmentNight(on: boolean) {
  if (!envState || envState.night === on) return;
  envState.night = on;
  if (street.scan) { street.dirty = true; return; } // followStreet repaints it over the next frames
  try { toPmrem(envState.renderer, on ? 1 : 0, envState.rt); } catch (e) { console.warn('[vehicles] night panorama', e); }
}

// ------------------------------------------------------------------ the street the player is in
/** `?vehstreet=0`: every car reflects the one made-up street, as before. */
const STREET = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehstreet') !== '0'; } catch { return true; } })();
/** Redone after the camera has moved this far, or the sun has turned this much; a slice per frame of at most this long. */
const STREET_M = 35, SUN_COS = Math.cos(0.2), SLICE_MS = 1;
/** Tools (`?vehtool=1`) keep the last painted panorama to look at. */
const TOOL = /[?&]vehtool=1/.test(globalThis.location?.search ?? '');
const street = { last: null as Float32Array | null, held: false, scan: null as StreetScan | null, job: null as Generator<void, void> | null, dirty: false, sun: new THREE.Vector3(), sunK: 0, haze: null as [number, number, number] | null, tried: null as THREE.Vector3 | null };
const _to = new THREE.Vector3(), _sun = new THREE.Vector3();

function* streetJob(ray: StreetRay, cam: Vec, sun: THREE.DirectionalLight | null, rescan: boolean): Generator<void, void> {
  const st = envState!;
  if (rescan || !street.scan) {
    const down = ray(cam.x, cam.y, cam.z, 0, -1, 0, 60);
    if (!down) return;
    const c = { x: cam.x, y: cam.y - down.d + EYE, z: cam.z };
    if (ray(c.x, c.y, c.z, 0, 1, 0, 25)) return; // indoors, under a deck or an awning: keep what there is
    street.sun.copy(_sun); street.sunK = sun ? Math.min(1, sun.intensity / 2) : 0;
    street.scan = yield* scanStreet(ray, c, sun ? street.sun : null);
  }
  street.dirty = false;
  const night = st.night ? 1 : 0, W = 1024, H = 512, f = yield* paintStreet(street.scan, night, street.sunK, W, H, street.haze);
  if (night) streetLamps(f, W, H, street.scan.center, street.scan.along);
  yield;
  if (TOOL) street.last = f;
  if (envState === st && (st.night ? 1 : 0) === night) toPmrem(st.renderer, night, st.rt, { f, W, H }); else street.dirty = true;
}

/**
 * Per frame: the cars' reflections follow the street the camera is in (High and Ultra). `ray` asks the static city;
 * `sun` is the scene's sun light, `haze` its fog color (the sky at the horizon). Costs at most SLICE_MS on the frames that rebuild it, then one PMREM filter.
 */
export function followStreet(ray: StreetRay, cam: Vec, sun: THREE.DirectionalLight | null, haze: THREE.Color | null = null) {
  if (!STREET || !envState || street.held) return;
  if (!street.job) {
    if (sun) { sun.getWorldPosition(_sun); sun.target.getWorldPosition(_to); _sun.sub(_to).normalize(); }
    const moved = !street.tried || (cam.x - street.tried.x) ** 2 + (cam.z - street.tried.z) ** 2 > STREET_M ** 2;
    const turned = !!street.scan && !!sun && !envState.night && (_sun.dot(street.sun) < SUN_COS || Math.abs(Math.min(1, sun.intensity / 2) - street.sunK) > 0.25);
    // by night the painted sky is the scene's own: again when that has changed by a quarter
    const h = street.haze, faded = !!haze && envState.night && (!h || Math.abs(haze.r - h[0]) + Math.abs(haze.g - h[1]) + Math.abs(haze.b - h[2]) > 0.25 * (h[0] + h[1] + h[2]));
    if (!moved && !turned && !faded && !street.dirty) return;
    if (haze) street.haze = [haze.r, haze.g, haze.b];
    (street.tried ??= new THREE.Vector3()).copy(cam as THREE.Vector3);
    street.job = streetJob(ray, { x: cam.x, y: cam.y, z: cam.z }, sun, moved || turned);
  }
  const t0 = performance.now();
  try { while (performance.now() - t0 < SLICE_MS) if (street.job.next().done) { street.job = null; break; } } catch (e) { street.job = null; street.dirty = false; console.warn('[vehicles] street reflections', e); }
}
/** Tests and the lot: whether the street's own panorama is in use and settled. */
export const streetReady = () => !!street.scan && !street.job && !street.dirty;
/** Tools: mirror this panorama (W x H floats) from now on; `null` goes back to following the street. */
export function holdPanorama(f: Float32Array | null, W = 1024, H = 512) {
  street.held = !!f; street.dirty = true; if (f && envState) { street.job = null; toPmrem(envState.renderer, envState.night ? 1 : 0, envState.rt, { f, W, H }); }
}
/** Tools: the street as last painted, and with how much sun. */
export const paintedStreet = () => ({ f: street.last, sunK: street.sunK, haze: street.haze, scan: street.scan });
