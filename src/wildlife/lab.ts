/**
 * Wildlife bench (dev only, wildlab.html): birds driven by a small script instead of the sim, at an exact time step, so films run at
 * play speed however slow the machine. ?scene=walk|flock|sheet, or
 * beasts (side by side, on the move)|still|squirrel|rat|cat|dog  window.__wild.step(dt) draws one frame; .ready when it can.
 */
import * as THREE from 'three/webgpu';
import { mx_noise_float, positionWorld, vec3 } from 'three/tsl';
import { Pigeons, type AnimalView } from './Pigeons';
import { Beasts, SPECIES, type BeastView } from './Beasts';

const Q = new URLSearchParams(location.search), kind = Q.get('scene') ?? 'walk';
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: true }); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.5; document.body.appendChild(renderer.domElement);
await renderer.init();
const scene = new THREE.Scene(); scene.background = new THREE.Color(0.42, 0.5, 0.6);
const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.95, 0.86), 3.4); sun.position.set(-5, 9, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); sun.shadow.normalBias = 0.004;
scene.add(sun, new THREE.HemisphereLight(new THREE.Color(0.6, 0.69, 0.84), new THREE.Color(0.36, 0.33, 0.3), 1.5));
const gm = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }); gm.colorNode = vec3(0.16, 0.157, 0.15).mul(mx_noise_float(positionWorld.mul(9)).mul(0.12).add(mx_noise_float(positionWorld.mul(70)).mul(0.2)).add(1));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), gm); ground.receiveShadow = true; scene.add(ground);
const cam = new THREE.PerspectiveCamera(kind === 'flock' ? 40 : 26, innerWidth / innerHeight, 0.02, 100), P = new Pigeons('ultra'), B = new Beasts('ultra'); scene.add(P.root, B.root);

const rnd = (() => { let a = 74; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
interface Actor extends AnimalView { tx: number; tz: number; wait: number; t0: number; vx: number; vz: number }
const N = kind === 'flock' ? 16 : kind === 'sheet' ? 5 : 6, L: Actor[] = [];
for (let i = 0; i < N; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * (kind === 'flock' ? 1.6 : 0.55), x = kind === 'sheet' ? (i - 2) * 0.36 : Math.cos(a) * r, z = kind === 'sheet' ? 0 : Math.sin(a) * r; L.push({ id: i + 1, species: 'pigeon', x, y: 0, z, yaw: kind === 'sheet' ? Math.PI / 2 : rnd() * 6.28, speed: 0, state: kind === 'sheet' ? 'perch' : 'peck', variant: i * 3 + 1, tx: x, tz: z, wait: rnd() * 2, t0: 6 + rnd() * 0.35, vx: 0, vz: 0 }); }
let T = 0;
// four-legged ones run on the spot past a still camera: the ground under them does not move, so watch the legs, not the slip
const one = SPECIES.find((s) => s === kind), herd = kind === 'beasts' || kind === 'still' || !!one, H: BeastView[] = [];
if (herd) { L.length = 0; const size = { squirrel: 0.3, rat: 0.35, cat: 0.62, dog: 1.25 };
  if (one) [['', 0], ['', 0.7], ['', 1.6], ['', 3], ['sniff', 0], ['sit', 0]].forEach(([st, v], k) => H.push({ id: k + 1, species: one, x: (k % 3 - 1) * size[one] * 1.25, y: 0, z: k < 3 ? -size[one] * 0.7 : size[one] * 0.5, yaw: Math.PI / 2 + 0.35, speed: (v as number) * (one === 'dog' ? 1.6 : one === 'cat' ? 1.2 : 1), state: st as string, variant: k }));
  else { let x = -1.25; SPECIES.forEach((s, k) => { x += size[s] / 2; H.push({ id: k + 1, species: s, x, y: 0, z: 0, yaw: Math.PI / 2 + 0.3, speed: kind === 'still' ? 0 : [2, 1, 1.2, 1.4][k], state: '', variant: 0 }); x += size[s] / 2; }); } }
const step = async (dt: number) => {
  T += dt;
  for (const b of L) {
    if (kind === 'sheet') continue;
    if (kind === 'flock' && T > b.t0) { // startled: up and away, the arc the sim flies
      const u = Math.min(1, (T - b.t0) / 5), a = b.id * 0.13, ex = b.tx + 26 * Math.cos(a), ez = b.tz - 30, c = 2 * u * (1 - u), e = u * u, k = (1 - u) * (1 - u), nx = k * b.tx + c * (b.tx + ex) / 2 + e * ex, nz = k * b.tz + c * (b.tz + ez) / 2 + e * ez, ny = c * 13 + e * 7;
      b.speed = Math.hypot(nx - b.x, nz - b.z) / dt; if (b.speed > 0.01) b.yaw = Math.atan2(-(nx - b.x), -(nz - b.z)); b.x = nx; b.y = ny; b.z = nz; b.state = 'fly'; continue;
    }
    if (b.state === 'walk') { const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz); if (d < 0.02) { b.state = 'peck'; b.speed = 0; b.wait = 0.8 + rnd() * 2.4; } else { b.speed = 0.45; b.yaw = Math.atan2(-dx, -dz); const m = Math.min(d, 0.45 * dt); b.x += (dx / d) * m; b.z += (dz / d) * m; } }
    else if ((b.wait -= dt) < 0) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * (kind === 'flock' ? 1.6 : 0.6); b.tx = Math.cos(a) * r; b.tz = Math.sin(a) * r; b.state = 'walk'; }
  }
  if (herd) { const w = one ? { squirrel: 1.15, rat: 1.3, cat: 2.4, dog: 4.6 }[one] : 2.7, d = w / 2 / Math.tan((13 * Math.PI) / 180) / cam.aspect; cam.position.set(0, d * 0.3, d); cam.lookAt(0, one ? w * 0.05 : 0.25, 0); cam.updateMatrixWorld(); B.sync(H, dt, new THREE.Vector3(0, 0.3, 1)); await renderer.renderAsync(scene, cam); return; }
  if (kind === 'flock') { cam.position.set(0.5, 1.6, 6.2); const f = Math.max(0, Math.min(1, (T - 6.2) / 2.2)); cam.lookAt(f * 3.5, 0.3 + f * f * 5, -f * 6); } else if (kind === 'sheet') { cam.position.set(0, 0.42, 4.4); cam.lookAt(0, 0.12, 0); } else { cam.position.set(0.3, 0.5, 2.9); cam.lookAt(0, 0.1, 0); }
  cam.updateMatrixWorld(); P.sync(L, dt, cam.position); await renderer.renderAsync(scene, cam);
};
await renderer.compileAsync(scene, cam); await step(1 / 30);
(window as unknown as { __wild: unknown }).__wild = { ready: true, step };
