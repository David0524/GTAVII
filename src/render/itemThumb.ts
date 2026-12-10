/**
 * Studio render of a pickup / inventory item for the UI (UI's request, accepted 2026-12-03): the same `itemModel` the
 * street draws, rendered off-screen with the game's renderer (WebGPU or WebGL2 backend), transparent background,
 * framed to the model's bounds, read back and encoded as WebP. Mirrors vehicles' `renderThumbnail` (same studio light,
 * same readback), without the contact shadow (it is a ground decal, meaningless on a transparent card).
 *
 *   const blob = await itemThumb(renderer, 'weapon.revolver_38');           // three-quarter, 512 px
 *   const blob = await itemThumb(renderer, 'item.postcard', Math.PI / 2);   // turned 90°
 *
 * `angle` is the turntable yaw in radians (0 = the default three-quarter view). Cached per id / angle / size.
 */
import * as THREE from 'three/webgpu';
import { itemModel } from './itemModels';

const cache = new Map<string, Promise<Blob>>();
let queue: Promise<unknown> = Promise.resolve();

export function itemThumb(renderer: THREE.WebGPURenderer, id: string, angle = 0, size = 512): Promise<Blob> {
  const key = `${id}|${angle.toFixed(3)}|${size}`;
  let p = cache.get(key);
  if (!p) {
    const next: Promise<Blob> = queue.catch(() => undefined).then(() => render(renderer, id, angle, size)); // one at a time
    queue = next; p = next;
    cache.set(key, p);
    p.catch(() => cache.delete(key));
  }
  return p;
}

/** camera direction for a yaw: from front-right, 32° above (an item seen on a table) */
export function thumbDirection(angle: number) {
  const el = THREE.MathUtils.degToRad(32), az = angle + 0.75;
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
}

/**
 * Camera distance along `dir` (unit, from the target `c`) at which every corner of `box` lies inside `fill` of a square
 * frame with vertical fov `fovDeg`: per corner, solve |offset| / (d - depth) = tan(fov/2) * fill. Long thin items (a
 * rifle, a crowbar) fill the card across its diagonal instead of shrinking inside a bounding sphere.
 */
export function thumbDistance(box: THREE.Box3, c: THREE.Vector3, dir: THREE.Vector3, fovDeg: number, fill = 0.88) {
  const t = Math.tan(THREE.MathUtils.degToRad(fovDeg / 2)) * fill;
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize(), up = new THREE.Vector3().crossVectors(dir, right);
  let d = 0;
  const p = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c);
    d = Math.max(d, Math.max(Math.abs(p.dot(right)), Math.abs(p.dot(up))) / t + p.dot(dir));
  }
  return d;
}

async function render(renderer: THREE.WebGPURenderer, id: string, angle: number, w: number): Promise<Blob> {
  const h = w;
  const scene = new THREE.Scene();
  const item = itemModel(id);
  item.getObjectByName('contactShadow')?.removeFromParent();
  scene.add(item);
  // neutral studio light (as vehicles' thumbnails): soft sky/ground, key from front-left above, rim from behind
  scene.add(new THREE.HemisphereLight(0xf4f2ee, 0x5a5650, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-4, 6, 5);
  const rim = new THREE.DirectionalLight(0xdfe6ff, 1.4); rim.position.set(3, 3, -6);
  const fill = new THREE.DirectionalLight(0xfff4e6, 0.6); fill.position.set(6, 1.5, 1);
  scene.add(key, rim, fill);
  let env: THREE.Texture | null = null;
  try {
    // a small studio reflection environment so blued steel, chrome and glass read
    const es = new THREE.Scene();
    es.background = new THREE.Color(0x3a3a3c);
    const panel = (y: number, z: number, s: number, c: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.4), new THREE.MeshBasicNodeMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(0, y, z); m.lookAt(0, 0, 0); es.add(m); };
    panel(6, 2, 12, 0xffffff); panel(2, -8, 10, 0xc8ccd4); panel(-1, 8, 8, 0x8a8680);
    const pm = new THREE.PMREMGenerator(renderer);
    env = pm.fromScene(es, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.8;
    pm.dispose();
  } catch { /* lights alone are fine */ }

  // frame the projected bounds: every item fills the card, a 5 cm apple as much as a rifle
  const box = new THREE.Box3().setFromObject(item), c = box.getCenter(new THREE.Vector3()), dir = thumbDirection(angle);
  const r = box.getSize(new THREE.Vector3()).length() / 2;
  const cam = new THREE.PerspectiveCamera(24, 1, Math.max(0.005, r * 0.05), r * 60);
  cam.position.copy(c).addScaledVector(dir, thumbDistance(box, c, dir, cam.fov));
  cam.lookAt(c);
  cam.updateMatrixWorld();

  const rt = new THREE.RenderTarget(w, h, { samples: 4, type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace });
  // The renderer's target and clear colour are the game's: set, draw and restore them synchronously, before any await.
  // Held across the readback, the game loop's frames went into this target with a transparent clear, and two thumbs in
  // flight restored each other's (disposed) target: 5 concurrent thumbs left the renderer on a stale 512x512 target
  // (oversight 9.3, the suspect for UI's black world after the weapon wheel). The readback reads `rt` itself.
  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  try {
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, cam);
  } finally {
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClear, prevAlpha);
  }
  try {
    const px = (await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h)) as Uint8Array;
    const img = new ImageData(w, h), row = w * 4;
    // WebGL reads bottom-up; WebGPU top-down
    const flip = !(renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend;
    for (let y = 0; y < h; y++) { const s = (flip ? h - 1 - y : y) * row; img.data.set(px.subarray(s, s + row), y * row); }
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d')!.putImageData(img, 0, 0);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), 'image/webp', 0.9));
  } finally {
    rt.dispose();
    env?.dispose();
    // geometry is not disposed: guns share weaponMesh's geometry with the guns in hands
  }
}
