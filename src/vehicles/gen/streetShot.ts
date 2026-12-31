import * as THREE from 'three/webgpu';

/**
 * A photograph of the scene all round a point, as the panorama cars mirror (equirect, rows bottom-up, linear). For
 * tools: six renders and their readback stall the game, so nothing in play calls this.
 */
export async function shootStreet(renderer: THREE.WebGPURenderer, scene: THREE.Scene, at: { x: number; y: number; z: number }, W = 1024, H = 512, size = 512): Promise<Float32Array> {
  const rt = new THREE.RenderTarget(size, size, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace }), cam = new THREE.PerspectiveCamera(90, 1, 0.1, 3000);
  const looks: [number, number, number, number, number, number][] = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, 1]];
  const faces: { d: THREE.Vector3; u: THREE.Vector3; r: THREE.Vector3; px: Float32Array }[] = [];
  const was = renderer.getRenderTarget(), mrt = renderer.getMRT(), flip = (renderer.backend as unknown as { isWebGLBackend?: boolean }).isWebGLBackend ? 1 : -1;
  cam.position.set(at.x, at.y, at.z);
  for (const [dx, dy, dz, ux, uy, uz] of looks) {
    const d = new THREE.Vector3(dx, dy, dz), u = new THREE.Vector3(ux, uy, uz);
    cam.up.copy(u); cam.lookAt(at.x + dx, at.y + dy, at.z + dz); cam.updateMatrixWorld(true);
    renderer.setMRT(null); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(was); renderer.setMRT(mrt);
    const raw = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, size, size) as unknown as ArrayLike<number>;
    const half = !(raw instanceof Float32Array), stride = Math.round(raw.length / size / 4), px = new Float32Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let k = 0; k < size * 4; k++) { const v = raw[y * stride * 4 + k]; px[y * size * 4 + k] = half ? THREE.DataUtils.fromHalfFloat(v) : v; }
    faces.push({ d, u, r: new THREE.Vector3().crossVectors(d, u), px });
  }
  rt.dispose();
  const f = new Float32Array(W * H * 4), v = new THREE.Vector3();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const el = ((y + 0.5) / H - 0.5) * Math.PI, a = ((x + 0.5) / W - 0.5) * Math.PI * 2;
    v.set(Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a));
    let best = faces[0], m = -1; for (const c of faces) { const k = v.dot(c.d); if (k > m) { m = k; best = c; } }
    const X = Math.min(size - 1, Math.floor((v.dot(best.r) / m * 0.5 + 0.5) * size)), Y = Math.min(size - 1, Math.floor((v.dot(best.u) / m * 0.5 * flip + 0.5) * size));
    for (let k = 0; k < 3; k++) f[(y * W + x) * 4 + k] = Math.max(0, best.px[(Y * size + X) * 4 + k]);
    f[(y * W + x) * 4 + 3] = 1;
  }
  return f;
}
