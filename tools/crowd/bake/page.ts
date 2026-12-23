/**
 * Crowd identity bake, browser side (tools/crowd/bake/run.ts drives it). window.bake(seed, archetype, preview distances) builds the
 * full-detail person in the rest pose and renders orthographic views under an even white light: folds and soft shading
 * stay, sun direction doesn't.
 */
import * as THREE from 'three/webgpu';
import { attribute, float, mix, texture, uv } from 'three/tsl';
import { collect, lowMesh, type View } from './lowmesh';
import { createCharacterFactory } from '../../../src/characters/index';
import { generateAppearance } from '../../../src/characters/body/appearance';
import { generateOutfit } from '../../../src/characters/wardrobe/outfit';
import { NPC_MH_HAIR, loadMhHair, mhHairFor } from '../../../src/characters/build/hairMap';
import { tintFor } from '../../../src/characters/heads/rocketbox';

const renderer = new THREE.WebGPURenderer({ antialias: false, alpha: true, forceWebGL: true });
await renderer.init(); renderer.toneMapping = THREE.NoToneMapping;
const factory = await createCharacterFactory({ quality: 'high', baseUrl: '/', renderer: renderer as never }) as any;
const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
const hemi = new THREE.HemisphereLight(0xffffff, 0x9a9a9a, Math.PI); scene.add(hemi);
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

/** the atlas of one identity: four body views, four head views */
const AW = 512, AH = 384;
const viewsFor = (H: number, hp: THREE.Vector3): View[] => {
  const v: View[] = []; let x = 0;
  for (const [, yaw] of DIRS) { const side = Math.abs(Math.sin(yaw)) > 0.5, w = side ? 88 : 152; v.push({ yaw, cx: [0, H / 2 + 0.03, 0], half: [1.07 * w / 256, 1.07], rect: [x, 0, w, 256], head: false }); x += w; }
  DIRS.forEach(([, yaw], k) => v.push({ yaw, cx: [hp.x, hp.y + 0.08, hp.z], half: [0.19, 0.19], rect: [k * 128, 256, 128, 128], head: true }));
  return v;
};
/** outline alpha: opaque everywhere but the space connected to the picture's edge (blended hair leaves see-through texels inside) */
function outline(im: ImageData, r: [number, number, number, number]) {
  const [X, Y, W, H] = r, d = im.data, out = new Uint8Array(W * H), q: number[] = []; const push = (x: number, y: number) => { if (x < 0 || y < 0 || x >= W || y >= H || out[y * W + x] || d[((Y + y) * im.width + X + x) * 4 + 3] > 100) return; out[y * W + x] = 1; q.push(x, y); };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); } for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  while (q.length) { const y = q.pop()!, x = q.pop()!; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  return out;
}
/** spreads the picture's edge colours into the empty texels (mips and simplified edges read past the outline); alpha stays */
function bleed(im: ImageData, r: [number, number, number, number]) {
  const [X, Y, W, H] = r, d = im.data, at = (x: number, y: number) => ((Y + y) * im.width + X + x) * 4, ok = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ok[y * W + x] = d[at(x, y) + 3] > 127 ? 1 : 0;
  for (let it = 0; it < 24; it++) { const add: number[] = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (ok[y * W + x]) continue; let n = 0; const c = [0, 0, 0]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= W || b >= H || !ok[b * W + a]) continue; n++; for (let k = 0; k < 3; k++) c[k] += d[at(a, b) + k]; } if (n) { for (let k = 0; k < 3; k++) d[at(x, y) + k] = c[k] / n; add.push(y * W + x); } } if (!add.length) break; for (const a of add) ok[a] = 1; }
}
async function atlas(views: View[]) {
  const c = new OffscreenCanvas(AW, AH), x = c.getContext('2d', { willReadFrequently: true })!, im = new ImageData(AW, AH);
  for (const v of views) { const q = await view(v.yaw, v.cx, v.half, [v.rect[2], v.rect[3]]), s = q.getContext('2d')!.getImageData(0, 0, v.rect[2], v.rect[3]); for (let y = 0; y < v.rect[3]; y++) im.data.set(s.data.subarray(y * v.rect[2] * 4, (y + 1) * v.rect[2] * 4), ((v.rect[1] + y) * AW + v.rect[0]) * 4); bleed(im, v.rect); const o = outline(im, v.rect); for (let y = 0; y < v.rect[3]; y++) for (let k = 0; k < v.rect[2]; k++) { const a = ((v.rect[1] + y) * AW + v.rect[0] + k) * 4 + 3; if (!o[y * v.rect[2] + k]) im.data[a] = 255; } }
  x.putImageData(im, 0, 0); return { c, im };
}
const lights = () => { const g = new THREE.Group(); g.add(new THREE.HemisphereLight(0xcfdcf0, 0x6a6258, 1.6)); const s = new THREE.DirectionalLight(0xfff4e6, 2.4); s.position.set(3, 5, 4); g.add(s); return g; };
async function persp(root: THREE.Object3D, dist: number, yaw: number, H: number) {
  // the game's view: 50 degrees tall at 900 px, eye 1.65 m; a crop round the person
  const pc = new THREE.PerspectiveCamera(50, 1, 0.05, 100), S = 2, ch = Math.min(900, Math.round(900 * 2.3 / (2 * dist * Math.tan(25 * Math.PI / 180)))), cw = Math.round(ch * 0.62);
  pc.position.set(Math.sin(yaw) * dist, 1.65, Math.cos(yaw) * dist); pc.lookAt(0, H * 0.53, 0); pc.fov = 2 * Math.atan(ch / 900 * Math.tan(25 * Math.PI / 180)) * 180 / Math.PI; pc.aspect = cw / ch; pc.updateProjectionMatrix(); void root;
  const rt = new THREE.RenderTarget(cw * S, ch * S, { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace }); renderer.setRenderTarget(rt); renderer.setClearColor(0x8b9096, 1); await renderer.renderAsync(scene, pc);
  const p = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, cw * S, ch * S) as Uint8Array; renderer.setRenderTarget(null); rt.dispose(); const o = new ImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) for (let k = 0; k < 4; k++) { let t = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) t += p[((y * S + j) * cw * S + x * S + i) * 4 + k]; o.data[((ch - 1 - y) * cw + x) * 4 + k] = t / (S * S); }
  const c = new OffscreenCanvas(cw, ch); c.getContext('2d')!.putImageData(o, 0, 0); return c;
}

(window as any).bake = async (seed: number, archetype: string, preview: number[]) => {
  const { ch, g, app, o, headId } = await build(seed, archetype), H = app.stature, hp = ch.jointWorld('Head') as THREE.Vector3;
  ch.object.updateMatrixWorld(true);
  const soup = collect(ch.object, (ch.jointWorld('pelvis') as THREE.Vector3).y); // before the first draw: the hair's CPU arrays are released after it
  await view(0, [0, H / 2, 0], [0.5, 1], [32, 64]); // links the programs
  const t0 = performance.now(), views = viewsFor(H, hp), { c, im } = await atlas(views), t1 = performance.now(), low = await lowMesh(soup, views, AW, AH, { head: 700, body: 1500, hull: [20, 14] }), t2 = performance.now();
  const shots: string[] = [];
  if (preview.length) {
    const tex = new THREE.DataTexture(new Uint8Array(im.data), AW, AH); { const d = tex.image.data as Uint8Array, row = AW * 4, q = new Uint8Array(row); for (let y = 0; y < AH / 2; y++) { const a = y * row, b = (AH - 1 - y) * row; q.set(d.subarray(a, a + row)); d.copyWithin(a, b, b + row); d.set(q, b); } }
    tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(low.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(low.nrm, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(low.uv, 2)); geo.setAttribute('cut', new THREE.BufferAttribute(low.cut, 1)); geo.setIndex(new THREE.BufferAttribute(low.idx, 1));
    const m = new THREE.MeshStandardNodeMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide }); m.opacityNode = mix(float(1), texture(tex, uv()).a, attribute('cut', 'float') as any); m.alphaTest = 0.45; const mesh = new THREE.Mesh(geo, m);
    const L = lights(); hemi.visible = false; scene.add(L);
    for (const which of ['full', 'low']) { ch.object.visible = which === 'full'; if (which === 'low') g.add(mesh); for (const d of preview) for (const yaw of d <= 5 ? [0, 0.9] : [0.45]) shots.push(await b64(await persp(g, d, yaw, H))); }
    hemi.visible = true; L.removeFromParent(); mesh.removeFromParent(); geo.dispose(); m.dispose(); tex.dispose();
  }
  const bytes = low.stats.verts * 24 + low.idx.length * 2; // packed: 16-bit position, 8-bit normal, 16-bit uv, 4 bones + weights, cut
  const r = { png: await b64(c), idx: Array.from(low.idx), meshKB: +(bytes / 1024).toFixed(1), shots, seed, archetype, age: app.age, sex: app.sex, stature: H, headId, hair: app.hair.style, hairColor: app.hair.color, uniform: o.uniform ?? null, viewsMs: Math.round(t1 - t0), meshMs: Math.round(t2 - t1), low: low.stats };
  g.removeFromParent(); ch.dispose(); return r;
};
(window as any).ready = true;
