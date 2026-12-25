/**
 * Vegetation lab (veglab.html): species turntables and groves under a sun/sky rig, for boards and budgets.
 *   ?species=plane|elm|locust|pinoak|all  ?mode=single|grove  ?quality=low|medium|high|ultra  ?webgl=1
 *   ?eye=<m from the axis>,<pitch deg>[,<azimuth deg>[,<eye height>]]: standing at the tree  ?tone=agx (the HDR look's curve)
 *   ?sun=<elevation deg>  ?az=<deg>  ?view=close|mid|far|<orbit deg>  ?wind=<0..3>  ?lod=0|1 (single: force a LOD)
 * window.__veg = { ready, stats } for the capture tool (tools/vegetation/boards.ts).
 */
import { ViewSet } from './view';
import * as THREE from 'three/webgpu';
import { TreeField, TREE_LOD } from './TreeField';
import { vegUniforms } from './TreeKit';
import { SPECIES } from './gen/species';
import { Shrubs } from './Shrubs';
import { loadTexture } from '../render/Textures';
import type { QualityName } from '../render/textureTiers';

const P = new URLSearchParams(location.search);
const quality = (P.get('quality') ?? 'high') as QualityName;
const species = P.get('species') ?? 'plane';
const mode = P.get('mode') ?? 'single';
const sunEl = Number(P.get('sun') ?? 38), sunAz = Number(P.get('az') ?? 215);
const view = P.get('view') ?? 'mid';
vegUniforms.wind.value = Number(P.get('wind') ?? 1);
if (P.get('lod') === '1') TREE_LOD[quality] = { ...TREE_LOD[quality], lod0: 0, lod1: 5000 }; // LOD1 at any distance
if (P.get('lod') === '0') TREE_LOD[quality] = { ...TREE_LOD[quality], lod0: 5000 };
if (P.get('lod') === 'imp') TREE_LOD[quality] = { ...TREE_LOD[quality], lod0: 0, lod1: 0 }; // impostors only (tone checks)

let links = 0; { const G = WebGL2RenderingContext.prototype, l = G.linkProgram; G.linkProgram = function (p) { links++; l.call(this, p); }; } // programs ever compiled (the bake's are freed again)
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: P.has('webgl') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = P.get('tone') === 'agx' ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = quality !== 'low'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
await renderer.init();

const scene = new THREE.Scene();
const dusk = sunEl < 8;
const skyTop = new THREE.Color(dusk ? 0x2a3550 : 0x6f93bd), skyHor = new THREE.Color(dusk ? 0xd89a6a : 0xcdd6dc);
{ // sky gradient dome
  const g = new THREE.SphereGeometry(3000, 32, 16), c: number[] = []; const P2 = g.attributes.position;
  for (let i = 0; i < P2.count; i++) { const t = Math.max(0, P2.getY(i) / 3000); const col = skyHor.clone().lerp(skyTop, Math.pow(t, 0.6)); c.push(col.r, col.g, col.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
}
scene.fog = new THREE.Fog(skyHor, 300, 2200);
const el = THREE.MathUtils.degToRad(sunEl), az = THREE.MathUtils.degToRad(sunAz);
const sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
const sun = new THREE.DirectionalLight(dusk ? 0xffb070 : 0xfff1dc, dusk ? 2.2 : 3.2);
sun.position.copy(sunDir).multiplyScalar(80); sun.castShadow = renderer.shadowMap.enabled;
sun.shadow.mapSize.set(quality === 'ultra' ? 4096 : 2048, quality === 'ultra' ? 4096 : 2048);
const sc = mode === 'grove' ? 60 : 22; Object.assign(sun.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc, near: 1, far: 250 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(skyTop.clone().lerp(new THREE.Color(1, 1, 1), 0.3), new THREE.Color(0x3a3a28), dusk ? 0.5 : 1.1));
// lawn
const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3f4a26, roughness: 0.95 }));
ground.receiveShadow = true; scene.add(ground);

// trees
const kinds = species === 'all' ? [0, 1, 2, 3] : [SPECIES.find((s) => s.key === species)?.kind ?? 0];
const trees: number[][] = [];
if (mode === 'single') kinds.forEach((k, i) => { const sp = SPECIES[k]; trees.push([(i - (kinds.length - 1) / 2) * 22, 0, sp.H, sp.crownWidth * sp.H, k, 0]); });
else for (let x = -60; x <= 60; x += 11) for (let z = -60; z <= 60; z += 11) { const k = kinds[Math.abs((x * 7 + z * 13) / 11) % kinds.length | 0]; const sp = SPECIES[k]; trees.push([x + Math.sin(z) * 3, z + Math.cos(x) * 3, sp.H * (0.85 + ((x * z) % 7) / 30), sp.crownWidth * sp.H, k, 0]); }
const field = new TreeField({ name: quality }, trees);
await field.load(import.meta.env.BASE_URL, renderer);
scene.add(field.root);
let hedge: Shrubs | null = null; // ?hedge: a run of the park's hedges along z = 0 (the park is far from the lab's origin: shifted here)
if (P.has('hedge')) {
  const lt = (p: string) => loadTexture(renderer, p, { quality }); hedge = new Shrubs(quality);
  const hv = new ViewSet(); hedge.build([[50, -100, 62, -100], [62, -100, 74, -100]], await lt('vegetation/tex/leaf_privet_albedo'), (_x, z) => z > -100, [], await lt('vegetation/tex/ground_dirt_albedo'), [], hv); hedge.root.userData.view = hv;
  hedge.root.position.set(-62, 0, 100); scene.add(hedge.root); field.root.visible = P.get('hedge') === 'trees';
}
if (P.get('vegdbg')?.startsWith('atlas') && field.impostors) {
  // debug: show the impostor atlas full-screen (2D overlay camera)
  const a = field.impostors.atlases.albedo!;
  const ov = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: a, transparent: true }));
  const os = new THREE.Scene(); os.background = new THREE.Color(0xff00ff); os.add(ov);
  const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  renderer.setAnimationLoop(() => { renderer.render(os, oc); (window as unknown as { __veg: { ready: boolean } }).__veg = { ready: true } as never; });
  await new Promise(() => undefined);
}

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 5000);
const H = Math.max(...kinds.map((k) => SPECIES[k].H)), spread = mode === 'single' ? (kinds.length - 1) * 22 : 0;
const orbit = Number.isFinite(Number(view)) ? Number(view) : 20;
const dist = view === 'close' ? H * 0.75 : view === 'far' ? H * 7 + spread : mode === 'grove' ? 70 : H * 1.9 + spread * 0.8;
const camH = view === 'close' ? 1.7 : view === 'far' ? 3 : mode === 'grove' ? 1.7 : H * 0.35;
const look = new THREE.Vector3(0, view === 'close' ? H * 0.55 : view === 'far' ? H * 0.4 : H * 0.5, 0);
const placeCam = (a: number) => { const r = THREE.MathUtils.degToRad(a); camera.position.set(Math.sin(r) * dist, camH, Math.cos(r) * dist); camera.lookAt(look); };
placeCam(orbit);
if (P.has('eye')) { const [d, pt = 0, az2 = 0, h = 1.65] = P.get('eye')!.split(',').map(Number), a = THREE.MathUtils.degToRad(az2); camera.position.set(Math.sin(a) * d, h, Math.cos(a) * d); camera.rotation.set(THREE.MathUtils.degToRad(pt), a, 0, 'YXZ'); }
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

const hud = document.getElementById('hud')!;
let last = performance.now(), frames = 0, acc = 0, ft = 0, spin = P.has('spin') ? orbit : NaN;
const w = window as unknown as { __veg: { ready: boolean; stats: unknown; ms: number } };
w.__veg = { ready: false, stats: null, ms: 0 };
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (Number.isFinite(spin)) { spin += dt * 10; placeCam(spin); }
  field.update(dt, camera.position);
  hedge?.update(dt, camera.position.clone().add(new THREE.Vector3(62, 0, -100)), hedge.root.userData.view as ViewSet);
  renderer.render(scene, camera);
  frames++; acc += dt; if (acc > 1) { ft = (acc / frames) * 1000; frames = 0; acc = 0; }
  const info = renderer.info.render as unknown as { calls?: number; drawCalls?: number; triangles?: number };
  const st = { ...field.stats, frameMs: +ft.toFixed(1), rendererCalls: info.drawCalls ?? info.calls, rendererTris: info.triangles, programs: (renderer.info as unknown as { memory: { programs?: number } }).memory.programs, links };
  w.__veg.stats = st; w.__veg.ms = ft;
  if (frames > 3 && !w.__veg.ready) w.__veg.ready = true;
  if (!P.has('nohud')) hud.textContent = `${quality} ${renderer.backend.constructor.name}\n${JSON.stringify(st, null, 1)}`;
});
