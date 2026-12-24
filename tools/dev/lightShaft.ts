/** Dev check for render/lightShaft.ts: a dim hall with a tall window beam (box, sun-gated) and a lamp cone (round). */
import * as THREE from 'three/webgpu';
import { lightShaft } from '../../src/render/lightShaft';

const W = 960, H = 540;
const renderer = new THREE.WebGPURenderer({ forceWebGL: !location.search.includes('webgpu') });
renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
await renderer.init();
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020202);
const wallMat = new THREE.MeshStandardNodeMaterial({ color: 0x8a7a66, roughness: 0.9 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), wallMat); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), wallMat); back.position.set(0, 10, -12); scene.add(back);
const side = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), wallMat); side.rotation.y = Math.PI / 2; side.position.set(-10, 10, 0); scene.add(side);
scene.add(new THREE.AmbientLight(0xffffff, 0.25));
const patch = new THREE.SpotLight(0xfff0d8, 300, 40, 0.25, 0.6); patch.position.set(-10, 14, -4); patch.target.position.set(2, 0, -2); scene.add(patch, patch.target);
const win = lightShaft({ from: [-9.9, 14, -4], dir: [12, -14, 2], length: 18.6, box: { w: 3.2, h: 4.5, spread: 1.15 }, color: [1, 0.93, 0.8], density: 0.05, sunGated: true });
win.setGate(Number(new URLSearchParams(location.search).get('gate') ?? 1));
scene.add(win.mesh);
const lamp = lightShaft({ from: [5, 8, -6], dir: [0, -1, 0], length: 8, r0: 0.25, r1: 2.2, color: [1, 0.75, 0.45], density: 0.06 });
scene.add(lamp.mesh);
const cam = new THREE.PerspectiveCamera(55, W / H, 0.1, 100); cam.position.set(6, 3.5, 12); cam.lookAt(-1, 5, -4);
renderer.render(scene, cam);
(window as any).__done = true;
