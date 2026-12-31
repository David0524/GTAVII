/**
 * ?interiors=1 : the interiors workstream's own test scene (engine wires the real thing later).
 *
 *   ?interiors=1                         walk the Corwin block (W 31st St, Broadway-6th Ave): every door works
 *   &at=x,z,deg                          start elsewhere on foot
 *   &t=HH:MM                             clock (default 14:00)        &power=dim|off   area brownout
 *   &gallery=<kind>&n=<0..29>            generator gallery: one seeded interior of <kind>, camera at the door
 *   &cam=x,y,z,yaw,pitch                 free camera pose (capture rig)
 *   &quality=low|medium|high|ultra  &webgl=1
 * Keys: 1 portals overlay · 2 streaming overlay · 3 collider view · P free cam · H hud
 */
import { sunPosition } from '../../world/Clock';
import { compassToWorld } from '../../world/Atmosphere';
import { ART_TEXT, type ArtText } from '../artText';
import * as THREE from 'three/webgpu';
import { pass, min, vec3, vec4, mix, luminance, renderOutput, lights } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import RAPIER from '../../shared/rapier';
import { createRenderer } from '../../engine/renderer';
import { qualityFromUrl } from '../../engine/quality';
import { Atmosphere } from '../../world/Atmosphere';
import { loadSkyline } from '../../world/Skyline';
import { buildChunk, SIDEWALK_H } from '../../world/meshBuilder';
import { readChunk } from '../../shared/chunkFormat';
import { loadTerrain, heightAt } from '../../shared/terrain';
import { Physics } from '../../physics/Physics';
import { PlayerController } from '../../player/PlayerController';
import { StandInBody } from '../../player/StandInBody';
import { OrbitCamera } from '../../camera/OrbitCamera';
import { FlyCamera } from '../../camera/FlyCamera';
import { Input } from '../../input/Input';
import { FrameStats } from '../../engine/debug/DebugHud';
import { createInteriors, useLightBlocks } from '../index';
import { daylight, isTraced, windowLight } from '../runtime/daylight';
import { useCompressedRooms } from '../runtime/roomTextures';
import { placeModels, cellLights, setDayLights } from '../runtime/models';
import { buildShell, type ShellArrays, type WindowArrays } from './testShell';
import { createWindowRoomMaterial } from '../windowRooms';
import { roofHatchesWorld } from '../layout';
import { validateBuilt } from '../validate';
import { buildInterior } from '../build';
import type { BuildingIdx, UnitRec } from '../indexFormat';
import { createSunMaterial, createInteriorMaterial, createGlassMaterial, type InteriorLook, screenLook, dayLampLook, filmUniforms, houseLights, HOUSE_UP, viewInside } from '../runtime/material';
import { startFineTextures, fineStats } from '../../render/fineTextures';
import { allocLightmap } from '../runtime/lightmaps';
import { artCardTexture, slatCardTexture, acquireCardTexture, isLitSign, paperFontsReady } from '../runtime/artCards';
import { picOf, picVerts, acquireSheet } from '../runtime/roomArt';
import { loadTexture } from '../../render/Textures';
import { pageTextures } from '../runtime/cardPainter';
import { atlasCard, cardVerts, syncCardAtlas, cardAtlasSize, cardAtlasInfo, nearAtlasBegin, nearAtlasStart, nearAtlasStep } from '../runtime/cardAtlas';
import type { BuiltInterior, MeshArrays } from '../spec';
import { hm, isOpen } from '../catalog';
import { isCoreKind } from '../indexFormat';

const CORWIN_START = { x: -296, z: -673.5, deg: 0 };

export async function runInteriorsTest() {
  const params = new URLSearchParams(location.search);
  const quality = qualityFromUrl();
  // &atlas=1: cards go through the runtime card atlas at the tier's page size (512 Low, 2048 otherwise; &atlasSize= overrides),
  // as in the game, instead of the gallery's own placeholder art (perf 9.4 Low texture gate A/B)
  const useAtlas = params.has('atlas');
  if (useAtlas) cardAtlasSize((+(params.get('atlasSize') ?? 0) || (quality.name === 'low' ? 512 : 2048)) as 512 | 1024 | 2048);
  const app = document.getElementById('app')!;
  const { renderer, backend } = await createRenderer(app, quality.pixelRatio); startFineTextures(); // no menu here: the full maps at once
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.08, 30000);
  const onResize = () => { camera.aspect = innerWidth / innerHeight; camera.fov = +(new URLSearchParams(location.search).get('fov') ?? 0) || (camera.aspect > 2 ? 52 : 60); /* &fov=: a lens match (cutscene boards) */ camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); };
  addEventListener('resize', onResize); onResize();
  const minutes = params.has('t') ? hm(params.get('t')!) : 14 * 60;
  const atmo = new Atmosphere(scene);
  const day = Math.max(0, Math.min(1, (Math.min(minutes - 5 * 60, 20 * 60 - minutes)) / 90));
  atmo.setSun(day > 0 ? 200 + (minutes - 12 * 60) / 6 : 300, day > 0 ? 8 + 55 * Math.sin(Math.PI * Math.max(0, Math.min(1, (minutes - 6 * 60) / (14 * 60)))) : -8);
  atmo.sun.intensity = 0.4 + 2.2 * day; atmo.hemi.intensity = 0.25 + 1.5 * day;
  const base = import.meta.env.BASE_URL + 'data/';
  await loadTerrain();

  useLightBlocks(renderer); pageTextures();   // (this page paints its own cards)
  useCompressedRooms(renderer);
  const interiors = createInteriors({ quality: quality.name, content: { interiors: null, places: null }, propModels: !params.has('noModels') });
  await interiors.ready;
  if (params.get('power')) interiors.setPower('all', params.get('power') as 'dim' | 'off');
  const clock = { minutes, date: '1974-07-19' };
  const hud = document.createElement('pre');
  Object.assign(hud.style, { position: 'fixed', left: '8px', top: '8px', margin: '0', padding: '6px 8px', background: '#0d0b09cc', color: '#efe3c4', font: '11px/1.35 ui-monospace, monospace', zIndex: '10', pointerEvents: 'none', whiteSpace: 'pre' });
  document.body.appendChild(hud);
  document.getElementById('loading')?.remove();
  const frames = new FrameStats();
  const debug: Record<string, unknown> = { fine: fineStats, backend, quality: quality.name, renderer, scene, camera, interiors, frames, ready: false };
  (window as unknown as { __INT: typeof debug }).__INT = debug;

  // ------------------------------------------------------------------ ?shoprooms=1: exteriors' shop-glass room node, one bay per kind
  if (params.has('shoprooms')) {
    const { shopRoomNode } = await import('../windowRooms');
    const T = await import('three/tsl');
    const kinds = (params.get('shoprooms') === '1' ? '4,1,9,14,10,17,6,12' : params.get('shoprooms')!).split(',').map(Number);
    const bw = 3.4, bh = 2.6, open = params.get('open') !== '0' ? 1 : 0;
    kinds.forEach((kd, i) => {
      const g = new THREE.PlaneGeometry(bw, bh), m = new THREE.MeshBasicNodeMaterial();
      const uvA = T.uv(), px = uvA.x.sub(0.5).mul(bw), py = uvA.y.mul(bh);
      const V = T.normalize(T.positionWorld.sub(T.cameraPosition));
      m.colorNode = shopRoomNode({ px, py, view: T.vec3(V.x, V.y, V.z.negate()), halfW: T.float(bw / 2), seed: T.float(params.has('variants') ? ((i % 4) + 0.37) / 4 : (i * 0.137) % 1), kind: T.float(kd), lit: T.float(open), daylight: T.float(day) });
      const me = new THREE.Mesh(g, m); me.position.set((i - (kinds.length - 1) / 2) * (bw + 0.5), 0.55 + bh / 2, 0); scene.add(me);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4, 0.3), new THREE.MeshBasicMaterial({ color: 0x3a2e26 })); pier.position.set(me.position.x + (bw + 0.5) / 2, 2, 0.1); scene.add(pier);
    });
    const cp = params.get('cam')?.split(',').map(Number) ?? [0, 1.6, 9, 0, 0];
    camera.position.set(cp[0], cp[1], cp[2]); camera.rotation.set(THREE.MathUtils.degToRad(cp[4] ?? 0), THREE.MathUtils.degToRad(cp[3] ?? 0), 0, 'YXZ');
    renderer.setAnimationLoop(() => { renderer.render(scene, camera); hud.textContent = `shoprooms kinds ${kinds.join(',')} open ${open}`; });
    debug.whenIdle = () => new Promise((ok) => setTimeout(ok, 1500)); debug.ready = true; (debug as Record<string, unknown>).gallery = { label: 'shoprooms' }; return;
  }
  // ------------------------------------------------------------------ gallery mode: one interior, no city
  const galleryKind = params.get('gallery');
  if (params.get('projector') === 'off') filmUniforms.play.value = 0;   // the projector's off state (screen, beam and spill)
  if (params.get('house') === 'up') houseLights.level = HOUSE_UP;       // house lights up
  if (galleryKind) {
    const mat = createInteriorMaterial({ texSize: quality.name === 'high' || quality.name === 'ultra' ? 1024 : 512, ultra: quality.name === 'ultra', lightmap: quality.name === 'high' || quality.name === 'ultra' }), glass = createGlassMaterial({ low: quality.name === 'low' });
    if (params.has('noon')) daylight.traced = +params.get('noon')!;   // try another daylight strength
    const look: InteriorLook = { lampPower: 1, lampTint: new THREE.Color(1, 1, 1), window: windowLight(new THREE.Color(), day, false), ambient: 0.01, flicker: 0, haze: 0, day };
    const pw = params.get('power'); if (pw === 'dim') { look.lampPower = 0.45; look.flicker = 1; } else if (pw === 'off') look.lampPower = 0;
    if (params.has('amb')) look.ambient = +params.get('amb')!;   // debug fill for review shots of torch-lit spaces (the M19 shaft)
    const holder = new THREE.Group(); scene.add(holder);
    // ?woff=x,z renders the gallery interior at world-scale coordinates (game positions are hundreds to thousands of metres out)
    const WO = (params.get('woff') ?? '0,0').split(',').map(Number), LIFT = +(params.get('lift') ?? 0); holder.position.set(WO[0], LIFT, WO[1]);
    // ?lift=m raises the interior so below-grade spaces (subway) can be viewed: the fly camera is clamped above the terrain
    const fset = (x: number, y: number, z: number, yaw: number, pitch: number) => fly.set(x + WO[0], y + LIFT, z + WO[1], yaw, pitch);
    const streetMat = new THREE.MeshStandardMaterial({ color: 0x3a2f2c, roughness: 1 }), oppMat = new THREE.MeshStandardMaterial({ color: 0x7a3b2c, roughness: 1 });
    const fly = new FlyCamera(camera, new Input(renderer.domElement));
    let label = '';
    /** Show seeded interior n (0..29) of `kind`; picks are spread evenly across the city's units of that kind. */
    let foodRoom: BuiltInterior | null = null, foodLook: InteriorLook | null = null;   // food (src/food): what stands on this room's tables
    const show = async (kind: string, n: number, view: 'door' | 'back' | 'cam' | string = 'door', cond?: number) => {
      const list: { b: BuildingIdx; u: UnitRec }[] = [];
      for (const { b, u } of interiors.allUnits()) if (u.kind === kind) list.push({ b, u });
      const step = Math.max(1, Math.floor(list.length / 30));
      const byId = params.get('unit'); let pick = list[(n * step) % Math.max(1, list.length)];
      if (byId) for (const e of interiors.allUnits()) if (e.u.id === byId) pick = { b: e.b, u: e.u };
      if (params.has('slice') && pick) pick = { b: pick.b, u: { ...pick.u, id: `b${pick.b.id}s9${n}` } };
      // lamps as the runtime drives them (Interiors.tickInterior; oversight: "check that time of day drives the unit lights"):
      // shops at full while open, 0.35 after dusk when shut (the display left on), 0.12 shut by day; cores always on
      if (pick && !params.has('power') && kind !== 'hero') { const open = isOpen(pick.u.hours, minutes), shop = !isCoreKind(pick.u.kind); look.lampPower = shop ? (open ? 1 : day < 0.5 ? 0.35 : 0.12) : 1; }   // ?slice: review a generic unit as a slice shop (window displays, gen/windowDisplay.ts)
      holder.traverse((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); }); holder.clear();
      if (!pick) { label = `no units of kind ${kind}`; return null; }
      const cr = await fetch(`${base}chunks/${pick.b.i}_${pick.b.j}.bin`).then((r) => r.arrayBuffer()).then(readChunk);
      const rec = cr.buildings.find((x) => x.id === pick.b.id);
      const ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? pick.b.j : pick.b.i) + 0.5) * 200) : null;
      const t0 = performance.now();
      // built in the unit's local frame; rendered at the origin (frame ignored)
      // built on the worker pool, as in game (perf P0, 10 Dec: the gallery's main-thread build read as a 3 s stall); ?mainBuild=1 for the old path
      const built = params.has('mainBuild') ? buildInterior({ unit: pick.u, building: { ...pick.b, ...(cond !== undefined ? { cond } : {}) }, quality: quality.name, ring, street: interiors.index.streets[pick.u.street] ?? '', debug: params.has('validate') }) : await interiors.buildAsync(pick.b, pick.u, quality.name, { cond, debug: params.has('validate') });
      const tI0 = performance.now();   // main-thread install starts here (the build ran on the worker)
      { // the sun for window patches: the game date at the gallery's clock, into the unit's frame (?sun=0 turns it off)
        const sp = sunPosition('1974-06-21', minutes), w = compassToWorld(sp.azimuth, sp.elevation), f = built.frame;
        const lx = w.x * f.ux + w.z * f.uz, lz = w.x * f.nx + w.z * f.nz, ln = Math.hypot(lx, w.y, lz) || 1;
        look.sun = new THREE.Vector4(lx / ln, w.y / ln, lz / ln, params.get('sun') === '0' ? 0 : Math.max(0, Math.min(1, sp.elevation / 8)));
      }
      if (look.lampPower === 0.35 && built.cells[0]?.lampShut) look.lampPower = built.cells[0].lampShut;   // as the runtime: lamps left on in a shut shop
      const vIssues = params.has('validate') ? validateBuilt(built) : null;
      if (vIssues) { console.log('[validate]', vIssues); (debug as Record<string, unknown>).validate = vIssues; }
      if (built.tv) { look.tv = new THREE.Vector4(built.tv[0], built.tv[1], built.tv[2], 1); look.tvDir = new THREE.Vector3(built.tv[3], 0, built.tv[4]).normalize(); }
      if (isTraced(built.cells)) { windowLight(look.window, day, true); viewInside.value = 1; }
      look.haze = params.has('haze') ? +params.get('haze')! : (built.haze ?? 0);
      const ms = performance.now() - t0;
      let tris = 0;
      const cellMeshes: THREE.Object3D[] = [];
      const story = params.get('story') ?? 'before';   // ?story=before|after: which foreshadow variants the gallery shows
      const lod = params.get('lod') ?? 'near', date = params.get('date') ?? '1974-07-19', shown = (w?: { lod?: string; show?: string; from?: string; until?: string }) => !w || (w.lod ? w.lod === lod : w.from || w.until ? date >= (w.from ?? '') && date <= (w.until ?? '9') : (w.show ?? 'before') === story);   // ?date=1974-08-14: dated decor
        // ?lod=far: shelf goods as the painted strips
      const sunMat = createSunMaterial(built.sunBoxes);
      // gallery stand-in for the world outside (in game the real street renders through street portals): the facing
      // facade across the street with a sky band, one card per window wall, 16 m out, kept below clipping (?backdrop=0 off)
      if (params.get('backdrop') !== '0') {
        const seen = new Set<string>();
        // the blurred, overexposed day street (Grand Central, the Madison Sq slice: oversight wants no cartoon facade behind the glass
        // until the engine's hook shows the real street); ?backdrop=card forces the old facing-facade card
        const hazy = params.get('backdrop') !== 'card' && (!!built.shafts?.length || /^interior\.mad_/.test(String(params.get('unit'))) || params.get('backdrop') === 'hazy');
        for (const p of built.portals) {
          if (p.b !== -1) continue; const c = built.cells[p.a]; if (!c) continue;
          const ys = p.pts.map((q) => q[1]); if (Math.min(...ys) - c.box[1] < 0.2 || Math.max(...ys) - Math.min(...ys) < 0.05 || c.box[1] < -1) continue;   /* street windows only: no card for floor openings or below-grade cells (one stood across the IND platform) */
          const bot = [...p.pts].sort((a, b) => a[1] - b[1]); let ux = bot[1][0] - bot[0][0], uz = bot[1][2] - bot[0][2]; const L = Math.hypot(ux, uz) || 1; ux /= L; uz /= L;
          let nx = uz, nz = -ux; const cx = (bot[0][0] + bot[1][0]) / 2, cz = (bot[0][2] + bot[1][2]) / 2;
          if (((c.box[0] + c.box[3]) / 2 - cx) * nx + ((c.box[2] + c.box[5]) / 2 - cz) * nz > 0) { nx = -nx; nz = -nz; }   // outward
          const key = `${nx.toFixed(2)},${nz.toFixed(2)},${Math.round((cx * nx + cz * nz) * 2)},${Math.round(c.box[1] / 3)}`; if (seen.has(key)) continue; seen.add(key);
          // a rendered view of the real street from this facade (engine city, captured from just outside it), when there is one
          const u0 = pick.u, wnx = nx * u0.ux + nz * u0.nx, wnz = nx * u0.uz + nz * u0.nz;
          const view = STREET_VIEWS.filter((v) => v.unit === u0.id).map((v) => ({ v, d: v.n[0] * wnx + v.n[1] * wnz })).sort((p2, q2) => q2.d - p2.d)[0];
          if (view && view.d > 0.6 && params.get('backdrop') !== 'hazy') {
            // v6 (oversight mad_v5: "a frosted grey blur" at grazing angles): three square 90-degree faces of the engine city
            // captured from the window (front, left, right), placed as the walls of a cube round the eye, so a view along the
            // street out of a side bay lands on real street; only the cube's outer edges fade (3%) into the haze behind
            const tt = minutes < 6 * 60 ? '2230' : minutes < 11 * 60 + 30 ? '0930' : minutes < 17 * 60 + 30 ? '1400' : minutes < 21 * 60 ? '1940' : '2230', D = 16, ey = c.box[1] + 1.5, lx = nz, lz = -nx;
            const hz = new THREE.Mesh(new THREE.PlaneGeometry(200, 90), new THREE.MeshBasicMaterial({ map: hazyFacade(), color: new THREE.Color(1, 0.97, 0.92).multiplyScalar(0.015 + 0.55 * day), toneMapped: true, fog: false }));
            hz.position.set(cx + nx * (D + 6), c.box[1] + 6, cz + nz * (D + 6)); hz.lookAt(cx, c.box[1] + 6, cz); holder.add(hz);
            for (const [face, ox, oz] of [['F', nx, nz], ['L', lx, lz], ['R', -lx, -lz]] as [string, number, number][]) {
              const vt = new THREE.TextureLoader().load(`${base.replace(/data\/$/, '')}textures/interiors/views/${view.v.name}_${tt}_${face}.jpg`); vt.colorSpace = THREE.SRGBColorSpace; vt.wrapS = vt.wrapT = THREE.ClampToEdgeWrapping;
              const vc = new THREE.Mesh(new THREE.PlaneGeometry(2 * D, 2 * D), new THREE.MeshBasicMaterial({ map: vt, alphaMap: edgeFade(face), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
              vc.position.set(cx + ox * D, ey, cz + oz * D); vc.lookAt(cx, ey, cz); holder.add(vc);
            }
            continue;
          }
          const card = new THREE.Mesh(new THREE.PlaneGeometry(hazy ? 140 : 60, hazy ? 60 : 34), new THREE.MeshBasicMaterial({ map: hazy ? hazyFacade() : facingFacade(), color: new THREE.Color(1, 0.97, 0.92).multiplyScalar(0.015 + (built.shafts?.length ? 1.6 : hazy ? 0.62 : 0.835) * day), toneMapped: true, fog: false }));   // night: near black (the lit sashes still show faintly)
          card.position.set(cx + nx * 16, c.box[1] + 9, cz + nz * 16); card.lookAt(cx, c.box[1] + 9, cz); holder.add(card);
        }
      }
      // ?occ=1 (gallery only, the occupant-anchor board): a mannequin at every slot built to the characters' contract. Seated:
      // root on the floor, hips seat-high and 0.1 m back, thighs forward, shins down, torso and head up. Lying: flat on the
      // mattress top along the slot yaw. Standing: 1.75 m. Facing = (sin yaw, cos yaw).
      if (params.has('occ')) {
        const om = new THREE.MeshStandardMaterial({ color: 0x5a7a9a, roughness: 0.8 }), hm = new THREE.MeshStandardMaterial({ color: 0xc8a080, roughness: 0.7 });
        const limb = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, m: THREE.Material) => { const a0 = new THREE.Vector3(ax, ay, az), b0 = new THREE.Vector3(bx, by, bz), L = a0.distanceTo(b0); const g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), m); g.position.copy(a0).add(b0).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b0.clone().sub(a0).normalize()); holder.add(g); };
        const head = (x: number, y: number, z: number) => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), hm); h.position.set(x, y, z); holder.add(h); };
        // &occ=2: a customer at each shop marker too, facing the nearest slot
        const customers = params.get('occ') === '2' ? built.markers.filter((m) => m.type === 'shop').flatMap((m) => { const n = [...built.slots].sort((p, q) => Math.hypot(p.x - m.x, p.z - m.z, p.y - m.y) - Math.hypot(q.x - m.x, q.z - m.z, q.y - m.y))[0]; return n ? [{ id: '', role: 'customer', x: m.x, y: m.y, z: m.z, yaw: Math.atan2(n.x - m.x, n.z - m.z) } as (typeof built.slots)[number]] : []; }) : [];
        for (const sl of [...built.slots, ...customers]) {
          const fx = Math.sin(sl.yaw), fz = Math.cos(sl.yaw), px = fz, pz = -fx, x = sl.x, y = sl.y, z = sl.z;
          if (sl.pose === 'sit') {
            const hy = y + (sl.seat ?? 0.47) + 0.08, hx = x - fx * 0.1, hz = z - fz * 0.1;
            for (const sd of [-0.11, 0.11]) { const kx = hx + fx * 0.45 + px * sd, kz = hz + fz * 0.45 + pz * sd; limb(hx + px * sd, hy, hz + pz * sd, kx, hy, kz, 0.07, om); limb(kx, hy, kz, kx + fx * 0.04, y + 0.05, kz + fz * 0.04, 0.055, om); }
            limb(hx, hy, hz, hx, hy + 0.58, hz, 0.15, om); head(hx, hy + 0.75, hz);
          } else if (sl.pose === 'lie') {
            limb(x - fx * 0.85, y + 0.12, z - fz * 0.85, x + fx * 0.7, y + 0.12, z + fz * 0.7, 0.15, om); head(x - fx * 1.0, y + 0.15, z - fz * 1.0);
          } else { limb(x, y, z, x, y + 1.45, z, 0.15, om); head(x, y + 1.6, z); limb(x, y + 1.3, z, x + fx * 0.25, y + 1.3, z + fz * 0.25, 0.04, hm); }   // a nose stick shows the facing
        }
      }
      for (const c of built.cells) if (c.sun && !c.variant) { const sm = new THREE.Mesh(geom(c.sun), sunMat); sm.userData.interior = look; sm.renderOrder = 1; holder.add(sm); }   // window sun patches (multiplied onto the floor)
      // Ultra: the interior's lightmap atlas through its own material instance (?lm=0 shows the vertex bake for comparison)
      const ultraG = quality.name === 'ultra' || quality.name === 'high', lmLayer = ultraG && built.lightmap && params.get('lm') !== '0' ? allocLightmap('gallery', built.lightmap) : -1, matI = mat, lmMat = ultraG;
      for (const c of built.cells) for (const [m, mt] of [[c.opaque, matI], [c.glass, glass]] as [MeshArrays | null, THREE.Material][]) if (m && shown(c.variant?.when)) { const me = new THREE.Mesh(geom(m, lmMat && mt === matI), mt); me.userData.lmLayer = lmLayer; me.userData.interior = c.lampDay !== undefined ? dayLampLook(c.screenLit ? screenLook(look) : look, c.lampDay, c) : c.screenLit ? screenLook(look) : look; holder.add(me); tris += m.index.length / 3; if (mt === matI) cellMeshes.push(me); }
      foodRoom = built; foodLook = look;
      debug.installMs = +(performance.now() - tI0).toFixed(1);   // perf trace: the synchronous main-thread slice of entering
      if (!params.has('noModels') && built.models.length) {
        setDayLights(cellLights(built, cellMeshes), day); await placeModels(import.meta.env.BASE_URL ?? '/', built, cellMeshes);
        // gallery stand-in for engine's lightProps hook: props see only the room's lamps and a warm fill, not the outdoor sky light
        // (it lit every Poly Haven prop hot pink: oversight mad_v2)
        const pts: THREE.Light[] = []; holder.traverse((o) => { if ((o as THREE.PointLight).isPointLight) pts.push(o as THREE.Light); });
        const amb = new THREE.AmbientLight(new THREE.Color(1.0, 0.93, 0.82), 0.25 + 0.5 * day); holder.add(amb); pts.push(amb);
        const ln = lights(pts);
        holder.traverse((o) => { if (!o.name.startsWith('props_')) return; o.traverse((q) => { const me = q as THREE.Mesh; if (me.isMesh) for (const m of (Array.isArray(me.material) ? me.material : [me.material]) as THREE.MeshStandardNodeMaterial[]) { m.lightsNode = ln; m.needsUpdate = true; } }); });
      }
      for (const d of built.doors) { if (!params.has('streetDoors') && (d.street || Math.abs(d.hinge[1]) < 1 && Math.hypot(d.hinge[0] - pick.u.door.t, d.hinge[2] - 1.5) < 2.5)) continue; /* ground floor only: upper-floor flat doors above the entry stayed hidden */ const g = new THREE.Group(); g.position.set(...d.hinge); g.rotation.y = d.yaw + d.swing * (params.has('doorsOpen') ? 1.5 : 0); /* closed by default, as in game: open leaves read as floating slabs on boards */ const me = new THREE.Mesh(geom(d.mesh, lmMat), matI); me.userData.lmLayer = -1; me.userData.interior = look; g.add(me); holder.add(g); }
      // gallery only (oversight v4.1): placeholder art in the art slots so boards don't show blank rectangles. The engine
      // draws the real generated art; here each slot gets a period-flavoured card titled from its art id or use
      const nearCards = useAtlas && params.has('near') ? (() => { if (!cardAtlasInfo().pages) cardAtlasSize((+(params.get('atlasSize') ?? 0) || (quality.name === 'low' ? 512 : 2048)) as 512 | 1024 | 2048);
        const texs = built.art.filter((a) => shown(a.when) && !isLitSign(a.art)).map((a) => acquireCardTexture(a)).filter((t): t is THREE.Texture => !!t);
        // timing hook (oversight: time the repack + upload on entry): re-run the repack; the upload lands on the next render
        (window as unknown as { __nearRepack: () => number }).__nearRepack = () => { const t0 = performance.now(); nearAtlasBegin(texs); return performance.now() - t0; };
        // the runtime's sliced path: one nearAtlasStep(3) per call, ms of that call and whether the page is complete
        (window as unknown as { __nearStart: () => void }).__nearStart = () => nearAtlasStart(texs);
        (window as unknown as { __nearStep: () => [number, boolean] }).__nearStep = () => { const t0 = performance.now(), m = nearAtlasStep(3); return [performance.now() - t0, !!m]; };
        return nearAtlasBegin(texs); })() : new Map();
      const merged = new Map<THREE.Material, { pos: number[]; uv: number[]; nrm: number[]; col: number[] }>();
      const pics = new Map<string, { pos: number[]; uv: number[]; nrm: number[]; col: number[] }>();
      for (const a of built.art) {
        if (!shown(a.when)) continue;
        if (useAtlas) {
          if (!cardAtlasInfo().pages) cardAtlasSize((+(params.get('atlasSize') ?? 0) || (quality.name === 'low' ? 512 : 2048)) as 512 | 1024 | 2048);   // after any Interiors ctor has set its own
          const pic = picOf(a);   // the owner's picture, as the game hangs it
          if (pic) { let acc = pics.get(pic.page); if (!acc) pics.set(pic.page, acc = { pos: [], uv: [], nrm: [], col: [] }); picVerts(a, pic, acc, quality.name !== 'low'); continue; }
          const t = acquireCardTexture(a), at = t && atlasCard(t, isLitSign(a.art)); if (!at) continue;
          const nearAt = params.has('near') && !isLitSign(a.art) ? nearCards.get(t!) : undefined;   // &near=1: the 9.5 near page (as the runtime does inside a unit)
          const mt = (nearAt ?? at).mat; let acc = merged.get(mt); if (!acc) merged.set(mt, acc = { pos: [], uv: [], nrm: [], col: [] }); cardVerts(a, (nearAt ?? at).uv, acc);   // merged per page, as the runtime does
          continue;
        }
        const title = (!a.art && a.brand && CAL_NAME[a.brand]) || (a.art ?? a.brand ?? a.use).replace(/^(int|brand)\./, '').split('_').slice(-2).join(' ').toUpperCase();   // exact brand name lines where narrative gave one
        const me = new THREE.Mesh(new THREE.PlaneGeometry(a.w, a.h), new THREE.MeshBasicMaterial({ alphaTest: 0.5, map: a.text && a.art ? slatArt(a.art, a.text, a.w / Math.max(0.05, a.h)) : a.brand && a.use === 'calendar' && (!a.art || a.art === 'int.hoarder_hart_calendar_old') ? giveawayCalendar(a.brand, title, a.w / Math.max(0.05, a.h), a.art === 'int.hoarder_hart_calendar_old') : placeholderArt(a.brand && !a.art && a.use === 'sign' ? 'poster' : a.use, title, a.w / Math.max(0.05, a.h), a.art) }));
        if (a.shade !== undefined) (me.material as THREE.MeshBasicMaterial).color.setScalar(a.shade * 0.74);   // as the runtime card material: the room's light on the paper
        if (a.ny) { me.rotation.x = -Math.PI / 2; me.rotation.z = a.yaw ?? 0; me.position.set(a.x, a.y + 0.004, a.z); }
        else { me.rotation.y = Math.atan2(a.nx, a.nz); me.position.set(a.x + a.nx * 0.006, a.y, a.z + a.nz * 0.006); }
        holder.add(me);
      }
      await Promise.all([...pics].map(async ([page, acc]) => { merged.set(await acquireSheet(page, (b) => loadTexture(renderer, b, { quality: quality.name as never, kind: 'color', fallbackExt: [] })), acc); }));
      for (const [mt, acc] of merged) {
        const pg = new THREE.BufferGeometry(); for (const [nm, arr, n] of [['position', acc.pos, 3], ['uv', acc.uv, 2], ['normal', acc.nrm, 3], ['color', acc.col, 3]] as [string, number[], number][]) pg.setAttribute(nm, new THREE.Float32BufferAttribute(arr, n));
        const me = new THREE.Mesh(pg, mt), c0 = built.cells[0]; me.userData.cardLook = c0?.lampDay !== undefined ? dayLampLook(look, c0.lampDay, c0) : look; holder.add(me);
      }
      const street = new THREE.Mesh(new THREE.PlaneGeometry(80, 30).rotateX(-Math.PI / 2), streetMat); street.position.set(pick.u.w / 2, -0.05, -15); holder.add(street);
      const opp = new THREE.Mesh(new THREE.BoxGeometry(80, 25, 2), oppMat); opp.position.set(pick.u.w / 2, 12, -22); holder.add(opp);
      // the building's own roof (the engine draws it in the game at the roof cell's level): a tar plane over the footprint,
      // so roof heroes' boards show their dressing standing on something
      { const rc = built.cells.find((cc) => cc.outdoor); if (rc) { const tar = new THREE.Mesh(new THREE.PlaneGeometry(pick.u.w, pick.u.d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2e2b28 })); tar.position.set(pick.u.w / 2, rc.box[1] + 0.5 - 0.004, pick.u.d / 2); holder.add(tar); } }
      const cp = params.get('cam')?.split(',').map(Number);
      const oppC = view.startsWith('cell2:');   // the opposite corner of the cell, looking back across the diagonal
      const cellRe = view.startsWith('cell:') || oppC ? new RegExp(view.slice(oppC ? 6 : 5), 'i') : null;
      const vc = cellRe ? built.cells.find((c) => cellRe.test(c.name) && c.box[4] - c.box[1] < 5.5) : undefined;
      if (vc) {
        // inside a named cell: stand in one corner at eye height, look across the diagonal
        const [x0, y0, z0, x1, , z1] = vc.box, ex = oppC ? x1 - 0.35 : x0 + 0.35, ez = oppC ? z1 - 0.35 : z0 + 0.35, tx = oppC ? x0 : x1, tz = oppC ? z0 : z1;
        fset(ex, y0 + +(params.get('ceye') ?? 1.6), ez, Math.atan2(-(tx - ex), -(tz - ez)) + THREE.MathUtils.degToRad(+(params.get('cyaw') ?? 0)), THREE.MathUtils.degToRad(+(params.get('cpitch') ?? -9.2)));   // ceye/cyaw/cpitch: framing overrides
      } else if (view === 'cam' && cp) fset(cp[0], cp[1], cp[2], THREE.MathUtils.degToRad(cp[3]), THREE.MathUtils.degToRad(cp[4] ?? 0));
      else if (view.startsWith('sidewalk:')) fset(pick.u.w / 2, 1.6, -(+view.slice(9) || 2), Math.PI, THREE.MathUtils.degToRad(-4));   // ?view=sidewalk:d: the shopfront from d m out on the sidewalk, as players see it
      else if (view === 'back') fset(Math.min(pick.u.w - 0.6, Math.max(0.6, pick.u.w * 0.75)), 1.65, pick.u.d - 1.0, 0.25 * (pick.u.w > 3 ? 1 : 0), -0.1);
      else fset(pick.u.door.t, 1.6, Math.min(1.8, pick.u.d * 0.18), Math.PI, -0.12);
      label = `${kind} #${n}  b${pick.b.id} ${pick.b.address ?? ''}  ${pick.b.year} use ${pick.b.use} style ${pick.b.style}  ${pick.u.w.toFixed(1)}x${pick.u.d.toFixed(1)} m  ${pick.b.district}  ${interiors.index.streets[pick.u.street] ?? ''}\nbuild ${ms.toFixed(0)} ms (${params.has('mainBuild') ? 'main thread' : 'worker'}, ${quality.name})  verts ${built.stats.verts} tris ${tris} cells ${built.cells.length} slots ${built.slots.length} markers ${built.markers.length} colliders ${built.colliders.length}  [${backend}]${vIssues ? `\nvalidator: floating ${vIssues.filter((i) => i.kind === 'floating').length}  scale ${vIssues.filter((i) => i.kind === 'scale').length}  camera ${vIssues.filter((i) => i.kind === 'camera').length}` : ''}`;
      debug.gallery = { label, stats: built.stats, ms, slots: built.slots.length, markers: built.markers.length, colliders: built.colliders.length, building: pick.b.id, unit: pick.u.id };
      return debug.gallery;
    };
    while (!paperFontsReady()) await new Promise((f) => setTimeout(f, 30));
    debug.show = show;
    await show(galleryKind, +(params.get('n') ?? 0), params.has('cam') ? 'cam' : (params.get('view') as 'door' | 'back') ?? 'door');
    // ?bloom=1: the engine's bloom (PostFX: lamps over the 1.2 threshold flare, strength 0.38), so a board shows bulbs as they read in game
    let post: THREE.PostProcessing | null = null;
    // &look=hdr: the engine's neutral look (render/look.ts at d6e07f26: AgX, contrast power 1.2, saturation 1.25, bloom at 0.6)
    const hdr = params.get('look') === 'hdr'; if (hdr) renderer.toneMapping = THREE.AgXToneMapping;
    if (params.get('bloom') === '1' || hdr) {
      post = new THREE.PostProcessing(renderer);
      const col = pass(scene, camera).getTextureNode('output'), sum = col.add(bloom(min(vec4(col), vec4(3, 3, 3, 1)), 1, 0.45, 1.2).mul(+(params.get('bloomK') ?? (hdr ? 0.228 : 0.38))));
      if (hdr) { post.outputColorTransform = false; const c = renderOutput(sum).rgb.clamp(0, 1).pow(vec3(1.2)); post.outputNode = vec4(mix(vec3(luminance(c)), c, 1.25).clamp(0, 1), 1); } else post.outputNode = sum;
    }
    if (foodRoom && !params.has('noFood')) debug.food = await (await import('../../food/gallery')).galleryFood(foodRoom, foodLook!, String(params.get('unit')), holder, quality.name === 'low');
    renderer.setAnimationLoop(() => { fly.update(1 / 60); (debug.food as { update(dt: number, eye: THREE.Vector3): void } | undefined)?.update(1 / 60, camera.position); if (useAtlas) syncCardAtlas(); if (post) post.render(); else renderer.render(scene, camera); const i = renderer.info.render; hud.textContent = `${label}\ndraws ${i.drawCalls}${useAtlas ? `  card atlas ${cardAtlasInfo().size}² x${cardAtlasInfo().pages}` : ''}`; frames.push(16); });
    debug.ready = true;
    return;
  }

  // ------------------------------------------------------------------ street mode: mini city around the start
  const at = params.get('at')?.split(',').map(Number);
  const start = at ? { x: at[0], z: at[1], deg: at[2] ?? 0 } : CORWIN_START;
  const physics = await Physics.create();
  const skyline = await loadSkyline(base + 'skyline.bin'); scene.add(skyline);
  const cityMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const byBuilding = new Map<number, BuildingIdx>(); for (const b of interiors.index.buildings) byBuilding.set(b.id, b);
  const R = 420, ENTER_R = 260;
  const ci0 = Math.floor((start.x - R) / 200), ci1 = Math.floor((start.x + R) / 200), cj0 = Math.floor((start.z - R) / 200), cj1 = Math.floor((start.z + R) / 200);
  let shellCount = 0, windowCount = 0;
  const wroom = createWindowRoomMaterial();
  wroom.uniforms.minutes.value = minutes; wroom.uniforms.daylight.value = day; wroom.uniforms.power.value = params.get('power') === 'off' ? 0 : params.get('power') === 'dim' ? 0.45 : 1;
  const winAll: WindowArrays = { position: [], normal: [], wuv: [], wtan: [], wdat: [], index: [] };
  await Promise.all(Array.from({ length: (ci1 - ci0 + 1) * (cj1 - cj0 + 1) }, async (_, k) => {
    const i = ci0 + (k % (ci1 - ci0 + 1)), j = cj0 + Math.floor(k / (ci1 - ci0 + 1));
    const r = await fetch(`${base}chunks/${i}_${j}.bin`); if (!r.ok) return;
    const data = readChunk(await r.arrayBuffer()); const ox = (i + 0.5) * 200, oz = (j + 0.5) * 200;
    const hf = (x: number, z: number) => heightAt(ox + x, oz + z);
    const shells: ShellArrays = { position: [], normal: [], color: [], index: [] };
    const keep = data.buildings.filter((rec) => {
      const b = byBuilding.get(rec.id);
      const near = Math.hypot(ox + rec.rings[0][0] - start.x, oz + rec.rings[0][1] - start.z) < ENTER_R;
      if (b && near && rec.minHeight === 0) { const holes = roofHatchesWorld(b).map((r) => r.map((v, q) => v - (q % 2 ? oz : ox))); buildShell(shells, rec, ox, oz, b, hf, holes, winAll); shellCount++; return false; }
      return true;
    });
    const mesh = buildChunk({ ...data, buildings: keep }, 200, hf);
    const g = new THREE.Group(); g.position.set(ox, 0, oz);
    const parts: THREE.BufferGeometry[] = [];
    for (const m of [mesh.buildings, mesh.ground]) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3)); ge.setAttribute('color', new THREE.BufferAttribute(m.color, 3)); ge.setIndex(new THREE.BufferAttribute(m.index, 1)); g.add(new THREE.Mesh(ge, cityMat)); parts.push(ge); }
    if (shells.index.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(shells.position, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(shells.normal, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(shells.color, 3)); ge.setIndex(shells.index); const sm = new THREE.Mesh(ge, cityMat); sm.name = 'shells'; g.add(sm); parts.push(ge); }
    scene.add(g);
    physics.addChunk({ key: `${i}_${j}`, ox, oz, parts });
  }));
  scene.add(interiors.object);
  if (winAll.index.length) {
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(winAll.position, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(winAll.normal, 3));
    wg.setAttribute('wuv', new THREE.Float32BufferAttribute(winAll.wuv, 2)); wg.setAttribute('wtan', new THREE.Float32BufferAttribute(winAll.wtan, 3)); wg.setAttribute('wdat', new THREE.Float32BufferAttribute(winAll.wdat, 4));
    wg.setIndex(winAll.index); const wm = new THREE.Mesh(wg, wroom.material); wm.name = 'tierC_windows'; wm.visible = params.get('tierC') !== '0'; scene.add(wm); debug.tierCMesh = wm; windowCount = winAll.index.length / 6;
  }

  const input = new Input(renderer.domElement);
  const startY = heightAt(start.x, start.z) + SIDEWALK_H;
  const player = new PlayerController(physics, start.x, startY, start.z, THREE.MathUtils.degToRad(start.deg));
  const body = new StandInBody(); scene.add(body.object);
  const orbit = new OrbitCamera(camera, input, physics, player.collider); orbit.snap({ x: start.x, y: startY, z: start.z }, THREE.MathUtils.degToRad(start.deg));
  const fly = new FlyCamera(camera, input);
  let mode: 'onfoot' | 'photo' = 'onfoot';
  const cp = params.get('cam')?.split(',').map(Number);
  if (cp) { fly.set(cp[0], cp[1], cp[2], THREE.MathUtils.degToRad(cp[3]), THREE.MathUtils.degToRad(cp[4] ?? 0)); mode = 'photo'; }

  // ------------------------------------------------------------------ debug overlays
  const overlay = { portals: false, streaming: false, colliders: false };
  const portalLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x40ff80, depthTest: false })); portalLines.renderOrder = 10; scene.add(portalLines);
  const streamPts = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.6, vertexColors: true, depthTest: false })); streamPts.renderOrder = 10; scene.add(streamPts);
  const colLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff5040, depthTest: true })); scene.add(colLines);
  addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.code === 'Digit1') overlay.portals = !overlay.portals;
    if (e.code === 'Digit2') overlay.streaming = !overlay.streaming;
    if (e.code === 'Digit3') overlay.colliders = !overlay.colliders;
    if (e.code === 'KeyH') hud.style.display = hud.style.display === 'none' ? '' : 'none';
  });
  const drawOverlays = () => {
    portalLines.visible = overlay.portals; streamPts.visible = overlay.streaming; colLines.visible = overlay.colliders;
    if (overlay.portals) {
      const p: number[] = [];
      for (const L of (interiors as unknown as { live: Map<string, { built: { portals: { pts: number[][]; b: number }[] }; matrix: THREE.Matrix4 }> }).live.values()) for (const q of L.built.portals) {
        const w = q.pts.map((v) => new THREE.Vector3(v[0], v[1], v[2]).applyMatrix4(L.matrix));
        for (let k = 0; k < 4; k++) p.push(w[k].x, w[k].y, w[k].z, w[(k + 1) % 4].x, w[(k + 1) % 4].y, w[(k + 1) % 4].z);
      }
      portalLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    }
    if (overlay.streaming) {
      const p: number[] = [], c: number[] = []; const live = (interiors as unknown as { live: Map<string, unknown>; pending: Map<string, unknown> });
      for (const d of [...Array(9).keys()].flatMap((k) => interiors.doorsForChunk(Math.floor(player.pos.x / 200) + (k % 3) - 1, Math.floor(player.pos.z / 200) + Math.floor(k / 3) - 1))) {
        p.push(d.x, d.y + 2.6, d.z); const st = live.live.has(d.id) ? [0.2, 1, 0.3] : live.pending.has(d.id) ? [1, 0.8, 0.2] : d.locked ? [1, 0.2, 0.2] : [0.5, 0.5, 0.5]; c.push(...st);
      }
      streamPts.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); streamPts.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    }
    if (overlay.colliders) { const r = physics.world.debugRender(); const v: number[] = []; for (let k = 0; k < r.vertices.length; k += 3) { if (Math.hypot(r.vertices[k] - player.pos.x, r.vertices[k + 2] - player.pos.z) < 30) v.push(r.vertices[k], r.vertices[k + 1], r.vertices[k + 2]); else v.push(0, -1000, 0); } colLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); }
  };

  // ------------------------------------------------------------------ loop
  const timer = new THREE.Timer(); let jump = false, syncT = 0, hudT = 0, overT = 0, frameCount = 0;
  debug.player = player; debug.physics = physics; debug.orbit = orbit; debug.fly = fly; debug.RAPIER = RAPIER; debug.shells = shellCount; debug.windows = windowCount; debug.windowRooms = wroom;
  debug.setMode = (m: 'onfoot' | 'photo') => { mode = m; };
  debug.teleport = (x: number, y: number, z: number, deg: number) => { player.teleport(x, y, z, THREE.MathUtils.degToRad(deg)); orbit.snap({ x, y, z }, THREE.MathUtils.degToRad(deg)); };
  debug.whenIdle = () => new Promise<void>((res) => { const t = () => (frameCount > 20 && interiors.stats.pending === 0 && (mode === 'photo' || player.active) ? requestAnimationFrame(() => requestAnimationFrame(() => res())) : setTimeout(t, 50)); t(); });
  /** Place the player on the door axis of unit `id`, `dist` metres outside (negative = inside), facing in. */
  debug.walkTo = (id: string, dist: number, dy = 0) => {
    const e = interiors.unit(id); if (!e) return null;
    const u = e.u; const dx = u.ox + u.ux * u.door.t, dz = u.oz + u.uz * u.door.t;
    const x = dx - u.nx * dist, z = dz - u.nz * dist, y = (dist > 0.3 ? heightAt(x, z) + SIDEWALK_H : u.y) + dy;
    const yaw = Math.atan2(-u.nx, -u.nz);
    mode = 'onfoot'; player.teleport(x, y, z, yaw); orbit.snap({ x, y, z }, yaw); orbit.pitch = -0.12;
    return { x, y, z, yaw };
  };
  // the engine's title warm pass: the shared interior materials and the card pages are drawn once before any room streams in
  { const g = new THREE.Group(); scene.add(g); const end = interiors.warmProvider(g); renderer.render(scene, camera); scene.remove(g); end(); }
  debug.ready = true;
  renderer.setAnimationLoop((t) => {
    timer.update(t); const dt = Math.min(timer.getDelta(), 0.1); frames.push(dt * 1000);
    input.poll(dt);
    if (input.pressed('photo')) { if (mode === 'onfoot') { const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); fly.set(camera.position.x, camera.position.y, camera.position.z, e.y, e.x); mode = 'photo'; } else { mode = 'onfoot'; orbit.snap(player.pos, orbit.yaw); } }
    if (input.pressed('jump')) jump = true;
    if ((syncT -= dt) <= 0) { physics.sync(player.pos.x, player.pos.z, 200); syncT = 0.2; }
    if (!player.active && physics.readyAround(player.pos.x, player.pos.z, 200)) player.active = true;
    const focus = mode === 'onfoot' ? player.pos : camera.position;
    interiors.update(dt, focus, clock, camera);
    interiors.colliders(physics.world);
    if (mode === 'onfoot') {
      physics.update(dt, (h) => { player.fixedUpdate(h, input, orbit.yaw, jump); jump = false; });
      const rp = player.renderPos(physics.alpha); body.object.position.set(rp.x, rp.y, rp.z); body.setLocomotion(player.loco()); body.update(dt); orbit.update(dt, rp);
    } else { physics.update(dt, () => { jump = false; }); fly.update(dt); }
    input.endFrame();
    if ((overT -= dt) <= 0) { drawOverlays(); overT = 0.25; }
    renderer.render(scene, camera); frameCount++;
    if ((hudT -= dt) <= 0) {
      hudT = 0.25; const s = frames.summary(), i = renderer.info.render, st = interiors.stats;
      const ins = interiors.inside(focus.x, focus.y, focus.z);
      hud.textContent = `INTERIORS TEST  [${backend.toUpperCase()} ${quality.name}]  ${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}\n` +
        `frame ${s.avg.toFixed(1)} ms avg ${s.p95.toFixed(1)} p95   draws ${i.drawCalls} tris ${(i.triangles / 1000).toFixed(0)}k\n` +
        `live ${st.live} pending ${st.pending} built ${st.built}  build avg ${st.buildMsAvg.toFixed(0)} max ${st.buildMsMax.toFixed(0)} ms  door->ready avg ${st.streamMsAvg.toFixed(0)} max ${st.streamMsMax.toFixed(0)} ms\n` +
        `interior cells visible ${st.visibleCells}  interior draws ${st.drawCalls}  cull ${st.cullMs.toFixed(2)} ms  colliders ${st.colliders}  exteriorHidden ${interiors.exteriorHidden}\n` +
        `pos ${focus.x.toFixed(1)}, ${focus.y.toFixed(1)}, ${focus.z.toFixed(1)}  ${ins ? `INSIDE ${ins.interiorId} (${ins.kind}, ${ins.cell}, ${ins.roomVolume} m3, ${ins.reverb})` : 'street'}\n` +
        `1 portals ${overlay.portals ? 'on' : 'off'} · 2 streaming ${overlay.streaming ? 'on' : 'off'} · 3 colliders ${overlay.colliders ? 'on' : 'off'} · P free cam`;
    }
  });
}

function geom(m: MeshArrays, uv2 = false) {
  const g = new THREE.BufferGeometry();
  if (uv2) g.setAttribute('uv2', new THREE.BufferAttribute(m.uv2 ?? new Float32Array((m.position.length / 3) * 2).fill(-1), 2));
  g.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(m.color, 3)); g.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2));
  g.setAttribute('pat', new THREE.BufferAttribute(m.pat, 4)); g.setAttribute('light', new THREE.BufferAttribute(m.light, 4));
  g.setIndex(new THREE.BufferAttribute(m.index, 1)); return g;
}

/** Gallery placeholder for an art slot: a canvas card (poster / menu / sign / photo / notice) with a title. */
const artCache = new Map<string, THREE.Texture>();
/** Gallery stand-in portrait for a WANTED / MISSING sheet: a drawn adult face (seeded, invented), front-on against a
 *  height chart, printed as newspaper halftone dots. No real people. */
function mugshot(seed: string, w: number, h: number, face?: ArtText['face']): HTMLCanvasElement {
  let s0 = 0; for (const ch of seed) s0 = (s0 * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { s0 = (Math.imul(s0, 1103515245) + 12345) >>> 0; return (s0 >>> 8) / 16777216; };   // imul: a plain multiply overflows 2^53 and every seed collapses
  const src = document.createElement('canvas'); src.width = w; src.height = h; const g = src.getContext('2d')!;
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#555'; g.lineWidth = Math.max(1, h / 120); g.fillStyle = '#444'; g.font = `${Math.round(h / 16)}px Helvetica, sans-serif`;
  for (let i = 0; i < 6; i++) { const y = h * (0.12 + i * 0.13); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.fillText(`${6 - Math.floor(i / 2)}'${i % 2 ? '6' : '0'}`, 2, y - 2); }
  const fem = face?.sex === 'f', cx = w / 2, cy = h * 0.46, fw = w * ((fem ? 0.18 : 0.2) + rnd() * 0.04), fh = h * (0.25 + rnd() * 0.03), skin = (face?.tone === 'dark' ? 95 : face?.tone === 'medium' ? 150 : 190) + Math.floor(rnd() * 20), sk = `rgb(${skin},${skin},${skin})`;
  g.fillStyle = '#2a2a2a'; g.fillRect(cx - w * 0.38, cy + fh * 0.9, w * 0.76, h);   // shoulders, jacket
  g.fillStyle = '#e8e8e8'; g.beginPath(); g.moveTo(cx - fw * 0.55, cy + fh * 0.9); g.lineTo(cx, cy + fh * 1.35); g.lineTo(cx + fw * 0.55, cy + fh * 0.9); g.fill();   // open collar
  g.fillStyle = sk; g.fillRect(cx - fw * 0.42, cy + fh * 0.5, fw * 0.84, fh * 0.55);   // neck
  g.beginPath(); g.ellipse(cx - fw * 1.0, cy, fw * 0.16, fh * 0.2, 0, 0, Math.PI * 2); g.ellipse(cx + fw * 1.0, cy, fw * 0.16, fh * 0.2, 0, 0, Math.PI * 2); g.fill();   // ears
  g.beginPath(); g.ellipse(cx, cy, fw, fh, 0, 0, Math.PI * 2); g.fill();
  const hair = Math.floor(rnd() * 70); g.fillStyle = `rgb(${hair},${hair},${hair})`;
  const style = fem ? 1 : face?.tone === 'dark' ? 2 : Math.floor(rnd() * 2) * 0;
  g.beginPath(); g.ellipse(cx, cy - fh * 0.55, fw * 1.04, fh * (style === 2 ? 0.75 : 0.55), 0, Math.PI, Math.PI * 2); g.fill();
  if (style === 1) { g.fillRect(cx - fw * 1.08, cy - fh * 0.6, fw * 0.25, fh * 1.3); g.fillRect(cx + fw * 0.83, cy - fh * 0.6, fw * 0.25, fh * 1.3); }   // long hair
  if (style === 2) g.fillRect(cx - fw * 1.0, cy - fh * 0.6, fw * 2.0, fh * 0.25);   // afro / full
  const ey = cy - fh * 0.08; g.fillStyle = '#1a1a1a';
  for (const sx of [-1, 1]) { g.fillRect(cx + sx * fw * 0.42 - fw * 0.2, ey - fh * 0.2, fw * 0.4, fh * 0.06); g.beginPath(); g.ellipse(cx + sx * fw * 0.42, ey, fw * 0.12, fh * 0.06, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = `rgb(${skin - 60},${skin - 60},${skin - 60})`; g.lineWidth = Math.max(1.5, w / 60); g.beginPath(); g.moveTo(cx, ey + fh * 0.05); g.lineTo(cx - fw * 0.1, cy + fh * 0.3); g.lineTo(cx + fw * 0.08, cy + fh * 0.32); g.stroke();   // nose
  g.fillStyle = `rgb(${skin - 70},${skin - 70},${skin - 70})`; g.fillRect(cx - fw * 0.32, cy + fh * 0.5, fw * 0.64, fh * 0.07);   // mouth
  if (!fem && (face?.mustache ?? rnd() < 0.3)) { g.fillStyle = `rgb(${hair},${hair},${hair})`; g.fillRect(cx - fw * 0.38, cy + fh * 0.4, fw * 0.76, fh * 0.08); }   // mustache
  if (fem) { g.fillStyle = `rgb(${skin - 90},${skin - 90},${skin - 90})`; g.fillRect(cx - fw * 0.3, cy + fh * 0.5, fw * 0.6, fh * 0.08); }   // darker lips
  const sh = g.createLinearGradient(cx - fw, 0, cx + fw, 0); sh.addColorStop(0, 'rgba(0,0,0,0.25)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = sh; g.beginPath(); g.ellipse(cx, cy, fw, fh, 0, 0, Math.PI * 2); g.fill();
  // halftone: sample luminance on a grid, print black dots sized by darkness on newsprint
  const img = g.getImageData(0, 0, w, h).data, out = document.createElement('canvas'); out.width = w; out.height = h; const o = out.getContext('2d')!;
  o.fillStyle = '#e8e4d8'; o.fillRect(0, 0, w, h); o.fillStyle = '#141414';
  const step = Math.max(3, Math.round(w / 58));
  for (let y = step / 2; y < h; y += step) for (let x = (Math.round(y / step) % 2) * step / 2; x < w; x += step) { const i = (Math.floor(y) * w + Math.floor(x)) * 4, l = (img[i] + img[i + 1] + img[i + 2]) / 765, r = (step * 0.62) * Math.sqrt(1 - l); if (r > 0.3) { o.beginPath(); o.arc(x, y, r, 0, Math.PI * 2); o.fill(); } }
  return out;
}
function textCard(t: ArtText, aspect: number): THREE.Texture {
  // gallery stand-in for an exact-text art slot (src/interiors/artText.ts): the same words the art pack renders, legible
  const H = 512, W = Math.max(64, Math.min(1400, Math.round(H * aspect)));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const paper = t.paper ?? '#ece4cc', INK = parseInt(paper.slice(1, 3), 16) < 90 ? '#ecebe4' : '#1a1612';   // letter boards: white on black
  g.fillStyle = paper; g.fillRect(0, 0, W, H);
  const grd = g.createRadialGradient(W * 0.5, H * 0.5, H * 0.2, W * 0.5, H * 0.5, H * 0.8); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(90,60,20,0.28)'); g.fillStyle = grd; g.fillRect(0, 0, W, H);   // age
  const fit = (txt: string, maxW: number, px: number, face: string) => { g.font = `${face.replace('PX', String(Math.round(px)))}`; const w = g.measureText(txt).width; if (w > maxW) g.font = face.replace('PX', String(Math.round(px * maxW / w))); };
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'top';
  const lines = t.lines ?? [];
  if (t.kind === 'letterboard') return artCardTexture(Object.keys(ART_TEXT).find((k) => ART_TEXT[k] === t)!, aspect)!;   // the runtime renderer (runtime/artCards.ts): the gallery shows exactly what the game draws
  if (t.kind === 'wanted') {
    fit(t.title, W * 0.9, H * 0.15, 'bold PXpx Impact, Helvetica, sans-serif'); g.fillText(t.title, W / 2, H * 0.04);
    const pw = Math.min(W * 0.62, H * 0.36), px0 = (W - pw) / 2, py0 = H * 0.22, ph = pw * 1.15;
    g.drawImage(mugshot(t.title + lines.join('|'), Math.round(pw), Math.round(ph), t.face), px0, py0);
    g.fillStyle = INK; let y = py0 + ph + H * 0.03;
    for (const l of lines) { fit(l, W * 0.9, H * 0.058, 'bold PXpx Courier New, monospace'); g.fillText(l, W / 2, y); y += H * 0.068; }
  } else if (t.kind === 'map') {
    g.fillStyle = '#e8e0c4'; g.fillRect(W * 0.04, H * 0.12, W * 0.92, H * 0.84); g.strokeStyle = '#8a8270'; g.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const y = H * (0.2 + i * 0.14); g.beginPath(); g.moveTo(W * 0.06, y); g.lineTo(W * 0.94, y); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = W * (0.15 + i * 0.24); g.beginPath(); g.moveTo(x, H * 0.14); g.lineTo(x, H * 0.94); g.stroke(); }
    g.fillStyle = 'rgba(200,60,40,0.16)'; g.fillRect(W * 0.15, H * 0.34, W * 0.48, H * 0.42);
    fit(t.title, W * 0.9, H * 0.07, 'bold PXpx Helvetica, sans-serif'); g.fillStyle = INK; g.fillText(t.title, W / 2, H * 0.025);
    g.font = `bold ${Math.round(H * 0.04)}px Helvetica, sans-serif`; lines.forEach((l, i) => { if (i < 3) g.fillText(l, W * 0.06 + g.measureText(l).width / 2 + 4, H * (0.215 + i * 0.28)); else g.fillText(l, W * (0.15 + (i - 3) * 0.24), H * 0.9); });
    let h = 7; for (let i = 0; i < 18; i++) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const x = W * (0.1 + ((h >>> 8) % 1000) / 1250), y = H * (0.2 + ((h >>> 18) % 1000) / 1400); g.fillStyle = ['#c82a1a', '#1a4ac8', '#e8c020', '#1a8a3a'][i % 4]; g.beginPath(); g.arc(x, y, H * 0.014, 0, Math.PI * 2); g.fill(); }
  } else {
    const flyer = t.kind === 'flyer';
    fit(t.title, W * 0.88, H * (flyer ? 0.14 : 0.09), flyer ? 'bold PXpx Impact, Helvetica, sans-serif' : 'bold PXpx Courier New, monospace'); g.fillText(t.title, W / 2, H * 0.07);
    g.fillRect(W * 0.08, H * (flyer ? 0.25 : 0.2), W * 0.84, 3);
    let y = H * (flyer ? 0.32 : 0.27); const step = Math.min(H * 0.1, (H * 0.68) / Math.max(1, lines.length));
    for (const l of lines) { fit(l, W * 0.86, step * (flyer ? 0.72 : 0.62), flyer ? 'bold PXpx Helvetica, sans-serif' : 'PXpx Courier New, monospace'); g.textAlign = flyer ? 'center' : 'left'; g.fillText(l, flyer ? W / 2 : W * 0.07, y); y += step; }
  }
  g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 4; g.strokeRect(2, 2, W - 4, H - 4);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
/** Gallery stand-in for a branded giveaway calendar (1974 grammar): a picture on top, the business name and address,
 *  then the month grid. Parody businesses only. */
/** Giveaway-calendar name lines per brand (narrative-approved copy; the id-derived title is only a fallback). */
const CAL_NAME: Record<string, string> = { 'brand.hoarder_hart': 'HOARDER & HART AUTOMAT', 'brand.ny_tomes': 'MANHATTAN TOMES', 'brand.shafter': 'SHUFFLER', 'brand.cola_coma': 'COLA-COMA' };   // registered names (narrative brands.json)
/**
 * A 1974 giveaway calendar (gallery stand-in for the engine art): picture, business name and address, the month grid.
 * Automat brand (narrative 9 Dec): a generic chrome coin-slot window wall with a slice of pie behind one little glass
 * door, plain Deco sans lettering. old: last December's page, yellowed, never taken down.
 */
let facadeTex: THREE.Texture | null = null;
/** The facing block across the street (gallery backdrop): sky band, cornice, brick, rows of sash windows (some lit, some
 *  shaded, a few open), fire escapes, a shopfront row at street level. */
/** The facing block blurred and washed out (oversight 10 Dec, Grand Central v2): from a tall period hall the street reads as
 *  an overexposed day glare behind the glass, not a crisp card (in game the city itself is there). */
/** Gallery window views (oversight mad_v3: "a photoreal room needs a view out"): the engine's own city rendered from just
 *  outside each Madison Sq slice facade (eye 1.5 m; three square 90-degree faces per window, front, left and right; day / dusk / night), public/textures/interiors/views.
 *  In game the window is a street portal and the live city shows; these stand in for it on the boards. n: outward world normal. */
const STREET_VIEWS: { name: string; unit: string; n: [number, number] }[] = [
  { name: 'tel_fifth', unit: 'interior.mad_telegraph', n: [1, 0] }, { name: 'tel_23rd', unit: 'interior.mad_telegraph', n: [0, -1] },
  { name: 'toy_fifth', unit: 'interior.mad_toy_center', n: [1, 0] },
  { name: 'cig_fifth', unit: 'interior.mad_prow_cigar', n: [-0.992, -0.124] }, { name: 'cig_bway', unit: 'interior.mad_prow_cigar', n: [0.805, -0.594] },
];
/** Alpha masks for the view cube's faces: opaque, the top and bottom 3% fading out, and the cube's outer side edge (the left
 *  face's left, the right face's right) too, so faces join seamlessly and only the far grazing edge melts into the haze. */
const fadeTex = new Map<string, THREE.Texture>();
function edgeFade(face: string): THREE.Texture {
  const hit = fadeTex.get(face); if (hit) return hit;
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d')!, im = g.createImageData(N, N), w = N * 0.03;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let e = Math.min(y, N - 1 - y) / w; if (face === 'L') e = Math.min(e, x / w); if (face === 'R') e = Math.min(e, (N - 1 - x) / w);
    const a = Math.max(0, Math.min(1, e)), v = Math.round(255 * a * a * (3 - 2 * a)); const i = (y * N + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); fadeTex.set(face, t); return t;
}
let hazyTex: THREE.Texture | null = null;
function hazyFacade(): THREE.Texture {
  if (hazyTex) return hazyTex;
  const src = facingFacade().image as HTMLCanvasElement, cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
  const g = cv.getContext('2d')!; g.filter = 'blur(10px) brightness(1.45) saturate(0.55) contrast(0.7)'; g.drawImage(src, 0, 0);
  hazyTex = new THREE.CanvasTexture(cv); hazyTex.colorSpace = THREE.SRGBColorSpace; return hazyTex;
}
function facingFacade(): THREE.Texture {
  if (facadeTex) return facadeTex;
  const W = 1024, H = 580, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  let seed = 7; const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.3); sky.addColorStop(0, '#9ab8d4'); sky.addColorStop(1, '#d8dcd4'); g.fillStyle = sky; g.fillRect(0, 0, W, H * 0.3);
  const blocks = [[0, '#8a5a44'], [W * 0.38, '#a07a5a'], [W * 0.7, '#7a4a3a']] as [number, string][];
  blocks.forEach(([x0, col], bi) => {
    const x1 = bi + 1 < blocks.length ? blocks[bi + 1][0] : W, top = H * (0.12 + bi * 0.07);
    g.fillStyle = col; g.fillRect(x0, top, x1 - x0, H - top);
    g.fillStyle = '#5a4a3a'; g.fillRect(x0, top, x1 - x0, H * 0.025);   // cornice
    for (let y = top + H * 0.06; y < H * 0.82; y += H * 0.085) for (let x = x0 + 18; x + 30 < x1 - 10; x += 52) {
      const r = rnd(); g.fillStyle = '#d8d0b8'; g.fillRect(x - 3, y - 3, 36, 44);   // stone surround
      g.fillStyle = r < 0.12 ? '#e8c880' : r < 0.5 ? '#2a3038' : '#4a5058'; g.fillRect(x, y, 30, 38);
      if (r > 0.6) { g.fillStyle = r > 0.85 ? '#c8b890' : '#e8e0d0'; g.fillRect(x, y, 30, 12 + r * 14); }   // shades half down
      g.fillStyle = '#d8d0b8'; g.fillRect(x, y + 18, 30, 2);
    }
    g.strokeStyle = '#2a2420'; g.lineWidth = 2;   // a fire escape down the block
    const fx = x0 + (x1 - x0) * 0.45; for (let y = top + H * 0.1; y < H * 0.8; y += H * 0.085) { g.strokeRect(fx - 30, y + 40, 90, 4); g.beginPath(); g.moveTo(fx - 26, y + 44); g.lineTo(fx + 50, y + 44 + H * 0.085); g.stroke(); }
  });
  g.fillStyle = '#3a3430'; g.fillRect(0, H * 0.82, W, H * 0.18);   // shopfront row
  for (let x = 10; x < W; x += 120) { g.fillStyle = '#c8b070'; g.fillRect(x, H * 0.84, 96, H * 0.1); g.fillStyle = '#6a2a24'; g.fillRect(x, H * 0.82, 100, H * 0.02); }
  facadeTex = new THREE.CanvasTexture(cv); facadeTex.colorSpace = THREE.SRGBColorSpace; return facadeTex;
}
function giveawayCalendar(brand: string, fallback: string, aspect: number, old = false): THREE.Texture {
  const name = CAL_NAME[brand] ?? fallback;
  const key = `cal:${brand}:${aspect.toFixed(2)}:${old ? 1 : 0}`; const hit = artCache.get(key); if (hit) return hit;
  const H = 768, W = Math.max(256, Math.round(H * aspect)); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  g.fillStyle = old ? '#e6d8b4' : '#f2ecdc'; g.fillRect(0, 0, W, H);
  const px0 = W * 0.05, py0 = H * 0.03, pw = W * 0.9, ph = H * 0.42;
  if (brand === 'brand.hoarder_hart') {
    // the window wall: cream tile surround, a chrome grid of small glazed doors, each with a dish behind it, a coin slot
    // and a knob below; the middle door holds the slice of pie
    g.fillStyle = '#e8dcc0'; g.fillRect(px0, py0, pw, ph);
    g.fillStyle = '#7a8a8c'; g.fillRect(px0 + pw * 0.06, py0 + ph * 0.08, pw * 0.88, ph * 0.84);
    const cols = 4, rows = 3, gx = px0 + pw * 0.08, gy = py0 + ph * 0.1, cw = pw * 0.84 / cols, rh = ph * 0.8 / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = gx + c * cw, y = gy + r * rh, dw = cw * 0.84, dh = rh * 0.62, dx = x + cw * 0.08, dy = y + rh * 0.06;
      const chrome = g.createLinearGradient(dx, dy, dx + dw, dy + dh); chrome.addColorStop(0, '#f4f6f6'); chrome.addColorStop(0.5, '#9aa4a8'); chrome.addColorStop(1, '#e0e4e4');
      g.fillStyle = chrome; g.fillRect(dx, dy, dw, dh);
      g.fillStyle = '#f6eed8'; g.fillRect(dx + dw * 0.1, dy + dh * 0.12, dw * 0.8, dh * 0.76);      // lit compartment behind the glass
      const pie = r === 1 && c === 1, cx = dx + dw / 2, cy = dy + dh * 0.62;
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy + dh * 0.12, dw * 0.3, dh * 0.08, 0, 0, Math.PI * 2); g.fill();   // plate
      if (pie) {   // a wedge of cherry pie: golden crust, red filling at the cut face
        g.fillStyle = '#d8a050'; g.beginPath(); g.moveTo(cx - dw * 0.24, cy + dh * 0.1); g.lineTo(cx + dw * 0.22, cy + dh * 0.1); g.lineTo(cx + dw * 0.04, cy - dh * 0.18); g.closePath(); g.fill();
        g.fillStyle = '#a81e22'; g.fillRect(cx - dw * 0.24, cy + dh * 0.02, dw * 0.46, dh * 0.08);
        g.fillStyle = '#e8b868'; g.fillRect(cx - dw * 0.24, cy - dh * 0.01, dw * 0.46, dh * 0.035);
      } else {
        const kind = (r * 5 + c * 3) % 3;
        g.fillStyle = ['#c89058', '#e8d8a0', '#8a5a3a'][kind];
        if (kind === 1) { g.fillRect(cx - dw * 0.2, cy - dh * 0.06, dw * 0.4, dh * 0.14); g.fillStyle = '#7a9a4a'; g.fillRect(cx - dw * 0.2, cy - dh * 0.01, dw * 0.4, dh * 0.03); }   // sandwich
        else { g.beginPath(); g.ellipse(cx, cy, dw * 0.18, dh * 0.1, 0, 0, Math.PI * 2); g.fill(); }   // a roll, a cake
      }
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.moveTo(dx + dw * 0.14, dy + dh * 0.14); g.lineTo(dx + dw * 0.4, dy + dh * 0.14); g.lineTo(dx + dw * 0.18, dy + dh * 0.84); g.lineTo(dx + dw * 0.1, dy + dh * 0.84); g.fill();   // glass glint
      g.fillStyle = '#2a2a28'; g.fillRect(dx + dw * 0.42, dy + dh + rh * 0.06, dw * 0.16, rh * 0.04);   // coin slot
      g.fillStyle = '#d8dcdc'; g.beginPath(); g.arc(dx + dw * 0.5, dy + dh + rh * 0.2, rh * 0.05, 0, Math.PI * 2); g.fill();   // knob
    }
    g.strokeStyle = '#b8a888'; g.lineWidth = 2; g.strokeRect(px0, py0, pw, ph);
  } else {
    // other brands: a painted lake-and-mountains scene, the staple of 1970s giveaway calendars
    const sky = g.createLinearGradient(0, 0, 0, ph); sky.addColorStop(0, '#6a9ac8'); sky.addColorStop(1, '#e8d0a0'); g.fillStyle = sky; g.fillRect(px0, py0, pw, ph);
    g.fillStyle = '#3a6a8a'; g.fillRect(px0, py0 + ph * 0.75, pw, ph * 0.25);
  }
  if (old) { g.fillStyle = 'rgba(190,150,70,0.18)'; g.fillRect(0, 0, W, H); }   // a year of kitchen air
  // name and address: plain Deco sans (condensed, letter-spaced feel), never a script
  const fit = (t: string, px: number, face: string, maxW: number) => { g.font = face.replace('PX', String(Math.round(px))); const w = g.measureText(t).width; if (w > maxW) g.font = face.replace('PX', String(Math.round(px * maxW / w))); };
  g.fillStyle = '#8a1a14'; g.textAlign = 'center'; g.textBaseline = 'top'; fit(name, H * 0.062, 'bold PXpx "Futura", "Century Gothic", "Avenir", Helvetica, Arial, sans-serif', W * 0.9); g.fillText(name, W / 2, H * 0.475);
  g.fillStyle = '#2a2420'; fit('W 34TH ST NEAR 7TH AVE · NEW YORK', H * 0.032, 'PXpx Helvetica, Arial, sans-serif', W * 0.9); g.fillText('W 34TH ST NEAR 7TH AVE · NEW YORK', W / 2, H * 0.56);
  // the month grid: June 1974 (current), or December 1973 left up; both months start on a Saturday
  const days = old ? 31 : 30;
  g.font = `bold ${Math.round(H * 0.04)}px Helvetica, sans-serif`; g.fillText(old ? 'DECEMBER 1973' : 'JUNE 1974', W / 2, H * 0.61);
  const gx0 = W * 0.07, gw = W * 0.86, gy0 = H * 0.67, cw = gw / 7, ch = H * 0.048; g.font = `${Math.round(H * 0.026)}px Helvetica, sans-serif`;
  'SMTWTFS'.split('').forEach((d, i) => g.fillText(d, gx0 + cw * (i + 0.5), gy0));
  g.strokeStyle = '#8a8070'; g.lineWidth = 1;
  for (let d = 1; d <= days; d++) { const c = (d + 5) % 7, row = Math.floor((d + 5) / 7); const x = gx0 + c * cw, y = gy0 + H * 0.035 + row * ch; g.strokeRect(x, y, cw, ch); g.fillStyle = c === 0 || (old && d === 25) ? '#a01a14' : '#2a2420'; g.fillText(String(d), x + cw / 2, y + ch * 0.2); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; artCache.set(key, tex); return tex;
}
/** ?realArt=1 (boards): swap in the ingested image (narrative's art/interiors/, served under public/art/interiors/ for the
 *  shot) when it exists; the placeholder card stays otherwise. int.gc.x -> gc/x. */
function realArt(t: THREE.Texture, art: string) {
  const name = art.replace(/^int\./, '').replace(/^gc\./, 'gc/');
  const tryExt = (exts: string[]) => { if (!exts.length) return; const img = new Image(); img.onload = () => { const cv = t.image as HTMLCanvasElement; const g = cv.getContext?.('2d'); if (g) { g.drawImage(img, 0, 0, cv.width, cv.height); t.needsUpdate = true; } }; /* drawn into the card's own canvas: the texture keeps its size */ img.onerror = () => tryExt(exts.slice(1)); img.src = `${import.meta.env.BASE_URL ?? '/'}art/interiors/${name}.${exts[0]}`; };
  tryExt(['jpg', 'png']);
}
/** slats and gate plates with their copy (runtime/artCards.ts); ?realArt=1 draws the letters over narrative's blank image */
function slatArt(art: string, text: string, aspect: number): THREE.Texture {
  if (!new URLSearchParams(location.search).has('realArt')) return slatCardTexture(art, text, aspect);
  const t = slatCardTexture(art, text, aspect).clone(); const img = new Image();
  img.onload = () => { const c = slatCardTexture(art, text, aspect, img); t.image = c.image; t.needsUpdate = true; };
  img.src = `/art/interiors/${art.replace(/^int\./, '').replace(/^gc\./, 'gc/')}.jpg`; return t;
}
function placeholderArt(use: string, title: string, aspect: number, art?: string): THREE.Texture {
  const key = `${use}:${title}:${aspect.toFixed(2)}:${art ?? ''}`; const hit = artCache.get(key); if (hit) return hit;
  if (art && !ART_TEXT[art] && new URLSearchParams(location.search).has('realArt')) { const t = placeholderArt(use, title, aspect); realArt(t, art); artCache.set(key, t); return t; }
  if (art && ART_TEXT[art]) { const t = textCard(ART_TEXT[art], aspect); artCache.set(key, t); if (new URLSearchParams(location.search).has('realArt')) realArt(t, art); return t; }
  const H = 256, W = Math.max(32, Math.min(1024, Math.round(H * aspect)));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  let h = 0; for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pal = [['#1c1a18', '#e8c040', '#c83a2a'], ['#f0e8d0', '#1a2a4a', '#b02a24'], ['#2a1a3a', '#e88a4a', '#f0e0c0'], ['#1a3a2a', '#f0d890', '#e8e0c8']][h % 4];
  g.fillStyle = pal[0]; g.fillRect(0, 0, W, H);
  let titleY = use === 'poster' ? H * 0.82 : H * 0.2, drawTitle = true, tcol = pal[1];
  if (use === 'poster') { try {
    // gallery only (oversight v3: "one keyhole motif, recoloured"): six 1970s subway-car-card layouts picked by the title
    // hash: type-led, a product bottle, a face illustration, a cigarette pack, an airline sky, a beer glass
    const P2 = [['#f2ead6', '#1a1a1a', '#c8302a'], ['#1a2a4a', '#f0e8d0', '#e8a830'], ['#c8302a', '#f8f0e0', '#1a1a1a'], ['#2a4a3a', '#f0e0b0', '#d8603a'], ['#e8b830', '#2a1a10', '#b02a24'], ['#3a2a4a', '#f0d8e0', '#e86a8a']][(h >>> 4) % 6];
    let tag = ['Made in New York', 'Ask for it by name', 'Now in the big size', 'Taste the city', 'Always a good time', 'Go further for less', 'Smoother. Cooler. Yours.', 'Fresh from the fountain'][(h >>> 8) % 8];   // no real-slogan echoes
    g.fillStyle = P2[0]; g.fillRect(0, 0, W, H);
    const LAY: Record<string, number> = { 'COLA-COMA': 1, 'MANHATTAN TOMES': 0, SHUFFLER: 5, 'COLA COMA': 1, 'PEP UP': 1, MARLBRAWL: 3, GHOUL: 3, SHAFTER: 5, RHINEGILT: 5, NADINES: 0, 'HOARDER HART': 0, 'HOARDER & HART AUTOMAT': 0, 'CHOCK NERVES': 0, 'NY TOMES': 0, MERCYS: 2, GAMBLES: 2, 'PAN AMITY': 4, 'KOMODO COLOR': 2 };   // layout by product category
    let lay = LAY[title] ?? h % 6, ink = P2[1], acc = P2[2], cx = W * 0.5; tcol = ink;
    if (title === 'PEP UP') { g.fillStyle = '#f2e6c8'; g.fillRect(0, 0, W, H); ink = '#3a2a1a'; acc = '#e8781e'; tcol = ink; tag = 'EST. 1931'; lay = 1; }   // narrative 679ba6d8: orange and cream, clear bottle with an orange label; never red, white and blue or a red bottle
    const sans = (px: number) => `bold ${Math.round(px)}px Helvetica, Arial, sans-serif`;
    const fit = (txt: string, maxW: number, px: number, face = sans) => { g.font = face(px); const w = g.measureText(txt).width; if (w > maxW) g.font = face(px * maxW / w); };   // shrink a line to its column
    if (lay === 0) {   // type-led: stacked words, a rule, the tag
      drawTitle = false; const words = title.split(' '); g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'top';
      const fs = Math.min(H * 0.3, (W * 0.9) / Math.max(3, Math.max(...words.map((w) => w.length)) * 0.62)); g.font = sans(fs);
      words.forEach((w, i) => g.fillText(w, W * 0.07, H * 0.08 + i * fs * 0.95));
      g.fillStyle = acc; g.fillRect(W * 0.07, H * 0.72, W * 0.5, H * 0.03); g.fillStyle = ink; g.font = sans(H * 0.07); g.fillText(tag, W * 0.07, H * 0.8);
    } else if (lay === 1) {   // product: a soda bottle with a highlight, the name on a banner
      const bx = W * 0.72; g.fillStyle = title === 'PEP UP' ? '#cfe0d6' : acc; g.beginPath(); g.moveTo(bx - W * 0.03, H * 0.1); g.lineTo(bx + W * 0.03, H * 0.1); g.lineTo(bx + W * 0.035, H * 0.28); g.quadraticCurveTo(bx + W * 0.09, H * 0.36, bx + W * 0.08, H * 0.52); g.lineTo(bx + W * 0.08, H * 0.9); g.lineTo(bx - W * 0.08, H * 0.9); g.lineTo(bx - W * 0.08, H * 0.52); g.quadraticCurveTo(bx - W * 0.09, H * 0.36, bx - W * 0.035, H * 0.28); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(bx - W * 0.055, H * 0.45, W * 0.018, H * 0.4); g.fillStyle = title === 'PEP UP' ? acc : P2[0]; g.fillRect(bx - W * 0.08, H * 0.6, W * 0.16, H * 0.1);
      g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'middle'; fit(tag, W * 0.56, H * 0.08); g.fillText(tag, W * 0.06, H * 0.62); drawTitle = false; fit(title, W * 0.56, H * 0.15); g.fillText(title, W * 0.06, H * 0.38);
    } else if (lay === 2) {   // face illustration: a woman in profile, hair, lips, the name beside her
      const fx = W * 0.32; g.fillStyle = '#e8b890'; g.beginPath(); g.ellipse(fx, H * 0.46, H * 0.2, H * 0.27, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = ink; g.beginPath(); g.ellipse(fx - H * 0.05, H * 0.33, H * 0.25, H * 0.2, -0.3, Math.PI * 0.9, Math.PI * 2.1); g.fill(); g.fillRect(fx - H * 0.27, H * 0.33, H * 0.1, H * 0.5);
      g.fillStyle = '#2a1a10'; g.beginPath(); g.ellipse(fx + H * 0.07, H * 0.44, H * 0.035, H * 0.014, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = acc; g.beginPath(); g.ellipse(fx + H * 0.08, H * 0.6, H * 0.04, H * 0.016, 0, 0, Math.PI * 2); g.fill();
      drawTitle = false; g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'middle'; fit(title, W * 0.4, H * 0.13, (px) => `italic bold ${Math.round(px)}px Georgia, serif`); g.fillText(title, W * 0.56, H * 0.42); fit(tag, W * 0.4, H * 0.06); g.fillText(tag, W * 0.56, H * 0.58);
    } else if (lay === 3) {   // cigarettes: a tilted pack with three cigarettes out, a chevron band
      g.save(); g.translate(W * 0.3, H * 0.52); g.rotate(-0.18); g.fillStyle = '#f4f0e6'; g.fillRect(-H * 0.16, -H * 0.26, H * 0.32, H * 0.5); g.fillStyle = acc; g.beginPath(); g.moveTo(-H * 0.16, -H * 0.05); g.lineTo(0, H * 0.08); g.lineTo(H * 0.16, -H * 0.05); g.lineTo(H * 0.16, H * 0.06); g.lineTo(0, H * 0.19); g.lineTo(-H * 0.16, H * 0.06); g.fill();
      for (const [ox, hh] of [[-0.08, 0.12], [0, 0.17], [0.08, 0.09]]) { g.fillStyle = '#f8f6f0'; g.fillRect(H * ox - H * 0.025, -H * 0.26 - H * hh, H * 0.05, H * hh); g.fillStyle = '#c8904a'; g.fillRect(H * ox - H * 0.025, -H * 0.26 - H * hh, H * 0.05, H * 0.04); }
      g.restore(); drawTitle = false; g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'middle'; fit(title, W * 0.41, H * 0.14); g.fillText(title, W * 0.55, H * 0.4); fit(tag, W * 0.41, H * 0.06); g.fillText(tag, W * 0.55, H * 0.56); g.fillStyle = '#1a1a1a'; g.fillRect(W * 0.55, H * 0.78, W * 0.4, H * 0.1); g.fillStyle = '#f0f0f0'; fit('Warning: The Surgeon General Has Determined That Cigarette Smoking Is Dangerous to Your Health.', W * 0.38, H * 0.035); g.fillText('Warning: The Surgeon General Has Determined That Cigarette Smoking Is Dangerous to Your Health.', W * 0.56, H * 0.83);
    } else if (lay === 4) {   // airline: a sky gradient, the sun, a jet in silhouette
      const sky = g.createLinearGradient(0, 0, 0, H * 0.7); sky.addColorStop(0, '#2a5a9a'); sky.addColorStop(1, '#f0b870'); g.fillStyle = sky; g.fillRect(0, 0, W, H * 0.7);
      g.fillStyle = '#f8e8b0'; g.beginPath(); g.arc(W * 0.75, H * 0.55, H * 0.12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1a1a24'; g.save(); g.translate(W * 0.38, H * 0.3); g.rotate(-0.12); g.beginPath(); g.ellipse(0, 0, W * 0.2, H * 0.035, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(-W * 0.02, 0); g.lineTo(W * 0.05, H * 0.16); g.lineTo(W * 0.09, H * 0.16); g.lineTo(W * 0.06, 0); g.fill(); g.beginPath(); g.moveTo(-W * 0.17, 0); g.lineTo(-W * 0.2, -H * 0.1); g.lineTo(-W * 0.15, -H * 0.1); g.lineTo(-W * 0.12, 0); g.fill(); g.restore();
      g.fillStyle = ink; g.font = sans(H * 0.06); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tag, cx, H * 0.93);
    } else {   // beer: a pilsner glass with foam, stripes behind
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? P2[0] : acc; g.fillRect(i * W / 6, 0, W / 6, H * 0.7); }
      g.fillStyle = '#e8a830'; g.beginPath(); g.moveTo(cx - W * 0.09, H * 0.18); g.lineTo(cx + W * 0.09, H * 0.18); g.lineTo(cx + W * 0.05, H * 0.66); g.lineTo(cx - W * 0.05, H * 0.66); g.fill();
      g.fillStyle = '#fbf6e8'; g.beginPath(); g.ellipse(cx, H * 0.18, W * 0.1, H * 0.06, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(cx - W * 0.06, H * 0.25, W * 0.012, H * 0.35);
      g.fillStyle = ink; g.font = sans(H * 0.06); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tag, cx, H * 0.93); titleY = H * 0.8;
    }
  } catch (e) { console.error('placeholderArt', (e as Error).message); } } else if (use === 'photo') { g.fillStyle = '#8a7a64'; g.fillRect(W * 0.08, H * 0.08, W * 0.84, H * 0.84); g.fillStyle = '#4a3e30'; g.beginPath(); g.ellipse(W * 0.5, H * 0.42, W * 0.16, H * 0.2, 0, 0, Math.PI * 2); g.fill(); }
  else { g.fillStyle = pal[1]; for (let y = H * 0.38; y < H * 0.92; y += H * 0.09) g.fillRect(W * 0.1, y, W * (0.5 + ((y * 7) % 30) / 100), H * 0.035); }
  g.strokeStyle = tcol; g.lineWidth = Math.max(2, H * 0.02); g.strokeRect(g.lineWidth, g.lineWidth, W - g.lineWidth * 2, H - g.lineWidth * 2);
  g.fillStyle = tcol; g.font = `bold ${Math.round(Math.min(H * 0.13, (W * 1.6) / Math.max(4, title.length)))}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (drawTitle) g.fillText(title, W / 2, titleY);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; artCache.set(key, tex); return tex;
}
