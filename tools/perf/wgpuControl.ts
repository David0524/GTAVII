// Control for wgpumem.ts: a plain three.js WebGPU scene with about the game's per-frame load (600 moving meshes with their
// own node materials, a shadow map, 24 extra small passes), and nothing of the game's.
import * as THREE from 'three/webgpu';
import { uniform, color, mix, positionWorld, sin } from 'three/tsl';
const r = new THREE.WebGPURenderer({ antialias: false }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; document.body.appendChild(r.domElement); await r.init();
const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 300); c.position.set(0, 12, 40); c.lookAt(0, 0, 0);
const l = new THREE.DirectionalLight(0xffffff, 3); l.position.set(20, 40, 20); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 }); s.add(l, new THREE.AmbientLight(0xffffff, 0.4));
const g = new THREE.BoxGeometry(1, 1, 1), ms: THREE.Mesh[] = [];
for (let i = 0; i < 600; i++) { const m = new THREE.MeshStandardNodeMaterial(), u = uniform(i / 600); m.colorNode = mix(color(0x884422), color(0x2266aa), sin(positionWorld.x.add(u.mul(6))).mul(0.5).add(0.5)); m.userData.u = u; const b = new THREE.Mesh(g, m); b.position.set((i % 30) * 2 - 30, 0, Math.floor(i / 30) * 3 - 30); b.castShadow = b.receiveShadow = true; s.add(b); ms.push(b); }
const rts = Array.from({ length: 24 }, () => new THREE.RenderTarget(480, 270, { type: THREE.HalfFloatType })), q = new THREE.QuadMesh(new THREE.MeshBasicNodeMaterial({ color: 0x335577 }));
(window as any).__drawn = 0;
r.setAnimationLoop((t: number) => { for (const [i, b] of ms.entries()) { b.rotation.y = t / 1000 + i; (b.material as any).userData.u.value = (t / 5000 + i / 600) % 1; } for (const rt of rts) { r.setRenderTarget(rt); q.render(r); } r.setRenderTarget(null); r.render(s, c); (window as any).__drawn++; });
