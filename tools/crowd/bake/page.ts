/**
 * Crowd identity bake, browser side (tools/crowd/bake/run.ts drives it). window.bakeViews(seed, archetype) builds the
 * full-detail person in the rest pose and renders orthographic views under an even white light: folds and soft shading
 * stay, sun direction doesn't.
 */
import * as THREE from 'three/webgpu';
import { createCharacterFactory } from '../../../src/characters/index';
import { generateAppearance } from '../../../src/characters/body/appearance';
import { generateOutfit } from '../../../src/characters/wardrobe/outfit';
import { NPC_MH_HAIR, loadMhHair, mhHairFor } from '../../../src/characters/build/hairMap';
import { tintFor } from '../../../src/characters/heads/rocketbox';

const renderer = new THREE.WebGPURenderer({ antialias: false, alpha: true, forceWebGL: true });
await renderer.init(); renderer.toneMapping = THREE.NoToneMapping;
const factory = await createCharacterFactory({ quality: 'high', baseUrl: '/', renderer: renderer as never }) as any;
const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9a9a, Math.PI));
export const DIRS: [string, number][] = [['front', 0], ['right', Math.PI / 2], ['back', Math.PI], ['left', -Math.PI / 2]];

async function build(seed: number, archetype: string) {
  const app = generateAppearance(seed), o = generateOutfit(seed ^ 0x5bd1e995, { sex: app.sex, age: app.age, archetype });
  const id = factory.heads?.pick(app, new Set()) ?? null, head = id ? await factory.heads.load(id) : null;
  const hid = !head && NPC_MH_HAIR ? mhHairFor(app.hair.style, app.sex < 0.5, !!o.glasses) : null; if (hid) await loadMhHair(hid);
  const g = new THREE.Group(); scene.add(g);
  const ch = await factory.spawnAsync(g, { seed, archetype, overrides: head ? { rbHead: head, headTint: tintFor(head, app.skin.tone) } : undefined });
  return { ch, g, app, o, headId: id };
}

async function view(yaw: number, cx: [number, number, number], half: [number, number], px: [number, number]) {
  const S = 3, rt = new THREE.RenderTarget(px[0] * S, px[1] * S, { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace });
  Object.assign(cam, { left: -half[0], right: half[0], top: half[1], bottom: -half[1] }); cam.updateProjectionMatrix();
  cam.position.set(cx[0] + Math.sin(yaw) * 3, cx[1], cx[2] + Math.cos(yaw) * 3); cam.lookAt(...cx);
  renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); await renderer.renderAsync(scene, cam);
  const p = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, rt.width, rt.height) as Uint8Array; renderer.setRenderTarget(null); rt.dispose();
  // S×S box filter, premultiplied
  const c = new OffscreenCanvas(px[0], px[1]), im = new ImageData(px[0], px[1]);
  for (let y = 0; y < px[1]; y++) for (let x = 0; x < px[0]; x++) { const s = [0, 0, 0, 0]; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = (((y * S + j)) * px[0] * S + x * S + i) * 4, a = p[o + 3]; s[3] += a; for (let k = 0; k < 3; k++) s[k] += p[o + k] * a; } const o = ((px[1] - 1 - y) * px[0] + x) * 4; /* WebGL reads back bottom row first */ for (let k = 0; k < 3; k++) im.data[o + k] = s[3] ? s[k] / s[3] : 0; im.data[o + 3] = s[3] / (S * S); }
  c.getContext('2d')!.putImageData(im, 0, 0); return c;
}
async function b64(c: OffscreenCanvas) { const u = new Uint8Array(await (await c.convertToBlob()).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }

(window as any).bakeViews = async (seed: number, archetype: string) => {
  const t0 = performance.now(), { ch, g, app, o, headId } = await build(seed, archetype), t1 = performance.now();
  const H = app.stature, hp = ch.jointWorld('Head') as THREE.Vector3, out = new OffscreenCanvas(4 * 256 + 4 * 192, 512), x = out.getContext('2d')!;
  ch.object.updateMatrixWorld(true); await view(0, [0, H / 2, 0], [0.5, 1], [32, 64]); // links the programs
  for (let k = 0; k < 4; k++) { x.drawImage(await view(DIRS[k][1], [0, H / 2 + 0.03, 0], [0.525, 1.05], [256, 512]), k * 256, 0); x.drawImage(await view(DIRS[k][1], [hp.x, hp.y + 0.08, hp.z], [0.19, 0.19], [192, 192]), 1024 + k * 192, 0); }
  const meshes: any[] = []; ch.object.traverse((m: any) => { if (m.isMesh) meshes.push({ name: m.name, skinned: !!m.isSkinnedMesh, tris: (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, attrs: Object.keys(m.geometry.attributes), visible: m.visible, mat: m.material.type }); });
  const r = { png: await b64(out), seed, archetype, age: app.age, sex: app.sex, stature: H, headId, hair: app.hair.style, uniform: o.uniform ?? null, buildMs: Math.round(t1 - t0), viewsMs: Math.round(performance.now() - t1), meshes };
  g.removeFromParent(); ch.dispose(); return r;
};
(window as any).ready = true;
