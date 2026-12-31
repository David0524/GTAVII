/** Dev check: the street pole models in neutral light, near / mid / far step side by side. ?view= picks a framing.
 *  `npx vite --port 5199`, then /tools/dev/poles.html?view=all (tools/dev/polesShot.ts takes the pictures). */
import * as THREE from 'three/webgpu';
import { buildLampPole, buildPedSignal, buildSignPole, buildVehicleSignal, poleMaterial, BLADE_H, BLADE_W, BLADE_Y, HEAD_OUT, HEAD_Y } from '../../src/world/streets/poleKit';
import { SignalHeads } from '../../src/world/SignalHeads';
import type { SignalHead } from '../../src/sim';

const VIEWS: Record<string, { cam: [number, number, number]; at: [number, number, number]; fov: number; w?: number; h?: number }> = {
  all: { cam: [-10, 3.4, -24], at: [-10.5, 4.3, 0], fov: 30, w: 1500, h: 760 },
  foot: { cam: [1.6, 1.5, -2.2], at: [-0.6, 0.95, 0], fov: 48 }, head: { cam: [1.6, 7.2, -4.4], at: [0, 8.45, -1.8], fov: 34 }, headmid: { cam: [-1.6, 7.2, -4.4], at: [-3.4, 8.45, -1.8], fov: 34 },
  signal: { cam: [-8.6, 2.6, -2.2], at: [-9.6, 3.75, 0], fov: 50 }, ped: { cam: [-15, 1.8, -4], at: [-15.6, 2.4, 0], fov: 38 }, sign: { cam: [-19.6, 2.2, -2.4], at: [-20.4, 2.9, 0], fov: 50 },
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`worn${i}`, { cam: [101.3 + 27 * i, 1.6, -2.1] as [number, number, number], at: [100 + 27 * i, 1.15, 0] as [number, number, number], fov: 62, w: 500, h: 900 }])), // four lamps as far apart as on an avenue: each worn its own way
  street25: { cam: [0, 1.7, -25], at: [-9, 4, 0], fov: 50 }, street90: { cam: [-9, 1.7, -90], at: [-9, 4, 0], fov: 20 },
};
const q = new URLSearchParams(location.search), v = VIEWS[q.get('view') ?? 'all'] ?? VIEWS.all, W = v.w ?? 1200, H = v.h ?? 800;
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: true });
renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement); await renderer.init();
const scene = new THREE.Scene(); scene.background = new THREE.Color(0.42, 0.45, 0.48);
scene.add(new THREE.HemisphereLight(0xdfe6ee, 0x6b6357, 1.6));
const sun = new THREE.DirectionalLight(0xfff2e0, 3.4); sun.position.set(6, 16, -11); sun.target.position.set(-9, 0, 0); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 2048); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 14, bottom: -10, near: 1, far: 60 }); sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8b8984, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);

const add = (g: THREE.BufferGeometry, x: number, m: THREE.Material = poleMaterial()) => { const o = new THREE.Mesh(g, m); o.position.x = x; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
for (let i = 0; i < 4; i++) add(i < 3 ? buildLampPole().near : buildVehicleSignal().near, 100 + 27 * i);
const steps = ['near', 'mid', 'far'] as const, counts: Record<string, number[]> = {};
const glass = new THREE.MeshStandardMaterial({ color: 0x8a8f8c, roughness: 0.25 }), bowl = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.165, 0.11, 0.36).translate(0, HEAD_Y + 0.1, -HEAD_OUT); // StreetLights' bowl
const blade = new THREE.MeshStandardMaterial({ color: 0xe3b72a, roughness: 0.5, side: THREE.DoubleSide });
const lens = new SignalHeads(([['vehicle', -8.2], ['vehicle', -9.6], ['vehicle', -11], ['ped', -14.4], ['ped', -15.6], ['ped', -16.8]] as const).map(([kind, x], index) => ({ index, kind, x, z: 0, faceYaw: 0 })) as unknown as SignalHead[]);
lens.update(0, Uint8Array.from([1, 2, 3, 4, 6, 4]));
const lift = new THREE.Vector3(); lens.root.children.filter((o) => /^(signalLens|pedPanel)$/.test(o.name)).forEach((o) => { const m = new THREE.Matrix4(); (o as THREE.InstancedMesh).getMatrixAt(0, m); lift.setFromMatrixPosition(m); o.position.y = -lift.y; scene.add(o); });
for (const [name, geo, x0, gap] of [['lamp', buildLampPole(), 0, 3.4], ['signal', buildVehicleSignal(), -8.2, 1.4], ['ped', buildPedSignal(), -14.4, 1.2], ['sign', buildSignPole(), -19.2, 1.2]] as const) steps.forEach((s, k) => {
  const x = x0 - k * gap; add(geo[s], x); (counts[name] ??= []).push(geo[s].index!.count / 3);
  if (name === 'lamp') add(bowl, x, glass);
  if (name === 'sign') BLADE_Y.forEach((y, i) => { const b = add(new THREE.PlaneGeometry(BLADE_W, BLADE_H), x, blade); b.position.y = y; b.rotation.y = i === 0 ? Math.PI / 2 : Math.PI; });
});
const cam = new THREE.PerspectiveCamera(v.fov, W / H, 0.1, 300); cam.position.set(...v.cam); cam.lookAt(...v.at);
await renderer.compileAsync(scene, cam); renderer.render(scene, cam); renderer.render(scene, cam);
(window as unknown as Record<string, unknown>).__poles = counts;
