/** Dev check (interiors request 9): a white sphere lit by an irradiance volume only, next to a city sun + hemi that must
 *  not reach it. Left half of the volume warm lamp light, right half window light. Reports pixel values on window.__vl. */
import * as THREE from 'three/webgpu';
import { lightPropsByVolume, volumeLitMaterial, volumeTexture, type IrradianceVolume } from '../../src/render/irradianceVolume';

const W = 256, H = 128;
const renderer = new THREE.WebGPURenderer({ forceWebGL: !location.search.includes('webgpu') });
renderer.setSize(W, H); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
document.body.appendChild(renderer.domElement);
await renderer.init();
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0x8899ff, 0x223311, 3));
const sun = new THREE.DirectionalLight(0xffffff, 8); sun.position.set(3, 5, 2); scene.add(sun);
const frame = new THREE.Group(); frame.position.set(10, 0, 0); frame.rotation.y = Math.PI / 2; scene.add(frame);
// volume over local x in [-2, 2]: x < 0 lamp (0.4, 0.25, 0.1), x >= 0 window only (A = 0.5)
const dims: [number, number, number] = [9, 3, 3], data = new Float32Array(9 * 3 * 3 * 4);
for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) data.set(i < 4 ? [0.4, 0.25, 0.1, 0] : i > 4 ? [0, 0, 0, 0.5] : [0.2, 0.125, 0.05, 0.25], ((k * 3 + j) * 9 + i) * 4);
const vol: IrradianceVolume = { origin: [-2, -1, -1], cell: 0.5, dims, data };
const look = { lampPower: 1, lampTint: new THREE.Color(1, 1, 1), window: new THREE.Color(0.6, 0.62, 0.66), ambient: 0 };
const base = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
const mat = volumeLitMaterial(base, vol, volumeTexture(vol), { frame, look: () => look });
// left sphere: volumeLitMaterial directly; right sphere: the one-call helper on a stand-in cell mesh (as interiors would)
const left = new THREE.Mesh(new THREE.SphereGeometry(0.4, 48, 24), mat); left.position.set(-1.5, 0, 0); frame.add(left);
const cellMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicNodeMaterial()); cellMesh.userData.interior = look; frame.add(cellMesh);
const right = new THREE.Mesh(new THREE.SphereGeometry(0.4, 48, 24), base); right.position.set(1.5, 0, 0); cellMesh.add(right);
lightPropsByVolume(cellMesh, vol);
const ref = new THREE.Mesh(new THREE.SphereGeometry(0.4, 48, 24), base); ref.position.set(10, 0, 3.2); scene.add(ref);   // sun-lit control
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 50); cam.position.set(10, 0, 5.5); cam.lookAt(10, 0, 0); // looking down -z; frame x maps to world -z
cam.position.set(16, 0, 0); cam.lookAt(10, 0, 0);
const px = async () => {
  renderer.render(scene, cam);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(renderer.domElement, 0, 0);
  const at = (x: number, y: number) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3).map((v) => v / 255);
  return { left: at(W / 2 - 44, H / 2), right: at(W / 2 + 44, H / 2), centre: at(W / 2, H / 2) };
};
await renderer.compileAsync(scene, cam); renderer.render(scene, cam);
const a = await px();
look.lampPower = 0; const off = await px();
sun.intensity = 0; scene.children[0].visible = false; look.lampPower = 1; const noSun = await px();
(window as any).__vl = { a, off, noSun };
