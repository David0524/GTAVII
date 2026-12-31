/**
 * Crowd identity bake, browser side (tools/crowd/bake/run.ts drives it). window.bake(seed, archetype, preview distances) builds the
 * full-detail person in the rest pose and renders orthographic views under an even white light: folds and soft shading
 * stay, sun direction doesn't.
 */
import * as THREE from 'three/webgpu';
import { attribute, float, mix, normalView, vec3, texture, uv } from 'three/tsl';
import { JOINTS } from '../../../src/characters/rig';
import { packMesh } from '../../../src/characters/crowd/bakedPool';
import { collect, lowMesh, type Soup, type View } from './lowmesh';
import { createCharacterFactory } from '../../../src/characters/index';
import { generateAppearance, streetCut } from '../../../src/characters/body/appearance';
import { generateOutfit } from '../../../src/characters/wardrobe/outfit';
import { NPC_MH_HAIR, loadMhHair, mhHairFor } from '../../../src/characters/build/hairMap';
import { loadHairAtlas } from '../../../src/characters/hair/material';
import { kitFor } from '../../../src/characters/wardrobe/kits';
import { SHELL_STYLES, tintFor } from '../../../src/characters/heads/rocketbox';
import { cutFor } from '../../../src/characters/face/cuts';
import { YOUNG_HEADS } from '../../../src/characters/body/adult';

const renderer = new THREE.WebGPURenderer({ antialias: false, alpha: true, forceWebGL: true });
await renderer.init(); renderer.toneMapping = THREE.NoToneMapping;
const factory = await createCharacterFactory({ quality: (new URLSearchParams(location.search).get('quality') ?? 'high') as never, baseUrl: '/', renderer: renderer as never }) as any;
await loadHairAtlas('/characters/'); // (a beard photographed before its texture is in is a soft smudge)
const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
const Q = new URLSearchParams(location.search);
// the same light from everywhere: the picture is the surface's own colour, and the game lights it once (0x9a9a9a from below darkened it, then the game shaded it again: ?softbake)
const hemi = new THREE.HemisphereLight(0xffffff, Q.has('softbake') ? 0x9a9a9a : 0xffffff, Math.PI); scene.add(hemi);
export const DIRS: [string, number][] = [['front', 0], ['right', Math.PI / 2], ['back', Math.PI], ['left', -Math.PI / 2]];

async function build(seed: number, archetype: string, paint?: [string, string], /** this scanned head (null: our own face); left out: the one that fits best */ headId?: string | null) {
  const app = generateAppearance(seed), o = generateOutfit(seed ^ 0x5bd1e995, { sex: app.sex, age: app.age, archetype });
  // (a common head is only offered once the cut that goes on it is here)
  if (!SHELL_STYLES.has(app.hair.style) && cutFor('', app)) for (let k = 0; k < 300 && !factory.heads?.cutReady?.(app); k++) await new Promise((r) => setTimeout(r, 50));
  const id = headId !== undefined ? headId : factory.heads?.pick(app, new Set(YOUNG_HEADS)) ?? null, head = id ? await factory.heads.load(id) : null;
  const hid = !head && NPC_MH_HAIR ? mhHairFor(app.hair.style, app.sex < 0.5, !!o.glasses) : null; if (hid) await loadMhHair(hid);
  const g = new THREE.Group(); scene.add(g);
  // the garment the near ring puts on this person (buildWorker.ts), at full detail: without it the bake wore our generated pieces, another cut
  const k = Q.has('nokit') ? null : kitFor(o, app.sex, seed);
  // paint: the upper and the lower garment in one plain colour each (clothMask)
  const plain = (f: object, c: string) => ({ fabric: { ...f, color: c, color2: c, pattern: 'solid' } }), ow = paint ? { ...(o.outer ? { outer: plain(o.outer.fabric, paint[0]) } : { top: plain(o.top.fabric, paint[0]) }), bottom: plain(o.bottom.fabric, paint[1]) } : {};
  const ch = await factory.spawnAsync(g, { seed, archetype, overrides: { ...ow, ...(head ? { rbHead: head, headTint: tintFor(head, app.skin.tone) } : {}), ...(k ? { modelled: { id: k.id, keep: k.keep, style: k.style } } : {}) } });
  return { ch, g, app, o, headId: id };
}

/** A skirt hangs from the hips over legs that stand; here the legs are parted, and thighs came through it: painted into the picture as holes. The
 *  legs end `above` m over the hem (the picture: just there, so that all of the skirt is cloth; the mesh: a hand higher, for a hem that swings up).
 *  What hangs on bones the crowd doesn't know is the skirt (lowmesh.ts collect) */
const BONE = new Map(JOINTS.map((j, i) => [j.name, i])), LEG = new Set(['thigh_l', 'thigh_r', 'calf_l', 'calf_r'].map((n) => BONE.get(n)!));
function endLegs(root: THREE.Object3D, above: number) {
  root.updateMatrixWorld(true); const v = new THREE.Vector3(), parts: { m: THREE.SkinnedMesh; y: Float32Array; leg: Uint8Array }[] = []; let hem = Infinity;
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !m.visible || !m.geometry.index) return; const g = m.geometry, p = g.attributes.position, si = g.attributes.skinIndex as any, sw = g.attributes.skinWeight as any, B = m.skeleton.bones.map((b) => BONE.get(b.name) ?? -1), y = new Float32Array(p.count), leg = new Uint8Array(p.count);
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); m.applyBoneTransform(k, v); y[k] = v.applyMatrix4(m.matrixWorld).y; let loose = 0, l = 0; for (let c = 0; c < 4; c++) { const j = B[si.getComponent(k, c)] ?? -1, w = sw.getComponent(k, c); if (j < 0) loose += w; else if (LEG.has(j)) l += w; } if (loose > 0.5) hem = Math.min(hem, y[k]); leg[k] = l > 0.5 ? 1 : 0; }
    parts.push({ m, y, leg });
  });
  if (hem === Infinity) return;
  for (const { m, y, leg } of parts) { const ix = m.geometry.index!, I = ix.array as Uint32Array; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (leg[a] && leg[b] && leg[c] && Math.min(y[a], y[b], y[c]) > hem + above) I[t + 1] = I[t + 2] = a; } ix.needsUpdate = true; }
}

async function view(yaw: number, cx: [number, number, number], half: [number, number], px: [number, number], S = 3, data = false) {
  const rt = new THREE.RenderTarget(px[0] * S, px[1] * S, { type: THREE.UnsignedByteType, colorSpace: data ? THREE.NoColorSpace : THREE.SRGBColorSpace });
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
/** the strip right of the body pictures holds the things in the hands, each photographed alone from its broadest side */
function heldViews(s: Soup): View[] {
  const n = Math.max(0, ...s.carry), out: View[] = [], slot = Math.floor(256 / Math.max(1, n));
  for (let c = 1; c <= n; c++) {
    const tri: number[] = []; for (let t = 0; t < s.idx.length; t += 3) if (s.carry[s.idx[t]] === c) tri.push(s.idx[t], s.idx[t + 1], s.idx[t + 2]); if (!tri.length) continue;
    const at = (v: number) => new THREE.Vector3(s.pos[v * 3], s.pos[v * 3 + 1], s.pos[v * 3 + 2]), bb = new THREE.Box3(); for (const v of tri) bb.expandByPoint(at(v));
    let yaw = 0, best = 0; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); let q = 0; for (let t = 0; t < tri.length; t += 3) { const p = at(tri[t]); q += Math.max(0, at(tri[t + 1]).sub(p).cross(at(tri[t + 2]).sub(p)).dot(d)); } if (q > best * 1.01) { best = q; yaw = a; } }
    const o = bb.getCenter(new THREE.Vector3()); let w = 0, h = 0; for (const v of tri) { const p = at(v).sub(o); w = Math.max(w, Math.abs(p.x * Math.cos(yaw) - p.z * Math.sin(yaw))); h = Math.max(h, Math.abs(p.y)); }
    const px = Math.min(28 / (2 * w), (slot - 4) / (2 * h), 160), W = Math.min(32, Math.ceil(2 * w * px) + 4), R = Math.min(slot, Math.ceil(2 * h * px) + 4);
    out.push({ yaw, cx: [o.x, o.y, o.z], half: [W / px / 2, R / px / 2], rect: [480, (c - 1) * slot, W, R], head: false, carry: c });
  }
  return out;
}
async function atlas(views: View[], root: THREE.Object3D, show: (carry: number) => void) {
  const c = new OffscreenCanvas(AW, AH), x = c.getContext('2d', { willReadFrequently: true })!, im = new ImageData(AW, AH);
  for (const v of views) { show(v.carry ?? 0); const q = await view(v.yaw, v.cx, v.half, [v.rect[2], v.rect[3]]), s = q.getContext('2d')!.getImageData(0, 0, v.rect[2], v.rect[3]); for (let y = 0; y < v.rect[3]; y++) im.data.set(s.data.subarray(y * v.rect[2] * 4, (y + 1) * v.rect[2] * 4), ((v.rect[1] + y) * AW + v.rect[0]) * 4); bleed(im, v.rect); const o = outline(im, v.rect); for (let y = 0; y < v.rect[3]; y++) for (let k = 0; k < v.rect[2]; k++) { const a = ((v.rect[1] + y) * AW + v.rect[0] + k) * 4 + 3; if (!o[y * v.rect[2] + k]) im.data[a] = 255; } }
  show(0);
  // head pictures' alpha is the hair alone (what shows of it), which cuts the hull; everything else draws opaque
  const undo: (() => void)[] = []; root.traverse((q: any) => { if (!q.isMesh) return; if (q.userData.hh) q.geometry.setAttribute('hh', new THREE.BufferAttribute(q.userData.hh, 1)); /* attached now: an unused attribute is emptied with the hair's arrays at its first draw */ const m = q.material, b = new THREE.MeshBasicNodeMaterial({ side: m.side, transparent: m.transparent, alphaTest: m.alphaTest, depthWrite: m.depthWrite, map: m.map }); b.colorNode = q.geometry.attributes.hh ? vec3(attribute('hh', 'float') as any) : vec3(0); b.opacityNode = m.opacityNode; { const src = m.userData.src ?? m; b.positionNode = src.positionNode; grown(b, src); } q.material = b; undo.push(() => { q.material = m; b.dispose(); }); });
  for (const v of views) if (v.head) { const q = await view(v.yaw, v.cx, v.half, [v.rect[2], v.rect[3]]), W = v.rect[2], R = v.rect[3], s = q.getContext('2d')!.getImageData(0, 0, W, R).data; const cov = new Float32Array(W * R); for (let k = 0; k < W * R; k++) cov[k] = (s[k * 4] / 255) * (s[k * 4 + 3] / 255);
    // thin curly hair covers half a texel here and half there: the mask is the local maximum, so it reads as one mass
    for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) { let m = 0, t = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = cov[Math.min(R - 1, Math.max(0, y + j)) * W + Math.min(W - 1, Math.max(0, x + i))]; m = Math.max(m, c); t += c; } im.data[((v.rect[1] + y) * AW + v.rect[0] + x) * 4 + 3] = Math.min(255, 255 * 1.6 * (m + t / 9) / 2); } }
  undo.forEach((f) => f());
  if (Q.get('folds') !== '0') await folds(im, views, root, +(Q.get('folds') ?? 0.95));
  // two opaque files: a PNG with alpha drops the colour where the alpha is 0
  const rgb = new ImageData(new Uint8ClampedArray(im.data), AW, AH), c2 = new OffscreenCanvas(AW, AH), mk = new ImageData(AW, AH); for (let k = 0; k < im.data.length; k += 4) { rgb.data[k + 3] = mk.data[k + 3] = 255; mk.data[k] = mk.data[k + 1] = mk.data[k + 2] = im.data[k + 3]; }
  x.putImageData(rgb, 0, 0); c2.getContext('2d')!.putImageData(mk, 0, 0); return { c, c2, im };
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

/** grown hair (a beard, a groom) covers a texel in part, which its own material leaves to the screen's samples: here it is blended over what is behind it */
function grown(b: THREE.MeshBasicNodeMaterial, m: any) { if (!m.alphaToCoverage || m.alphaTest || !m.maskNode) return; b.alphaToCoverage = false; b.transparent = true; b.depthWrite = false; (b as any).maskNode = m.maskNode; if (m.opacityNode) b.opacityNode = m.opacityNode.mul(2.2).clamp(0, 1); /* on screen each lock is several samples deep: once over, a full beard came out as stubble */ }
/** draws the person's own surface colour, unlit: each material's colour and opacity nodes on a basic material. Returns the undo. */
function unlit(root: THREE.Object3D) {
  const undo: (() => void)[] = [];
  root.traverse((o: any) => { if (!o.isMesh || Array.isArray(o.material)) return; const m = o.material, b = new THREE.MeshBasicNodeMaterial({ side: m.side, transparent: m.transparent, alphaTest: m.alphaTest, alphaToCoverage: m.alphaToCoverage, depthWrite: m.depthWrite, map: m.map, color: m.color, vertexColors: m.vertexColors, opacity: m.opacity }); b.userData.src = m; b.colorNode = m.colorNode; b.opacityNode = m.opacityNode; b.alphaTestNode = m.alphaTestNode; b.positionNode = m.positionNode; b.fog = false; grown(b, m); o.material = b; undo.push(() => { o.material = m; b.dispose(); }); });
  return () => undo.forEach((f) => f());
}

/** Folds: how much of an open sky each spot of the cloth sees tilted as it is, against the same spot smoothed over 7 cm. Painted into the body
 *  pictures' colour (folds are what tells cloth from cardboard past the full-detail ring; the simplified mesh has none). The whole keeps its brightness */
async function folds(im: ImageData, views: View[], root: THREE.Object3D, amount: number) {
  const undo: (() => void)[] = [];
  root.traverse((o: any) => { if (!o.isMesh || Array.isArray(o.material)) return; const cur = o.material, m = cur.userData.src ?? cur, b = new THREE.MeshBasicNodeMaterial({ side: m.side, transparent: m.transparent, alphaTest: m.alphaTest }); b.colorNode = ((m.normalNode ?? normalView) as any).normalize().mul(0.5).add(0.5); b.opacityNode = m.opacityNode; b.positionNode = m.positionNode; grown(b, m); o.material = b; undo.push(() => { o.material = cur; b.dispose(); }); });
  // the sky: brighter overhead than at the horizon, a little back from the pavement
  const sky = (x: number, y: number, z: number) => { let t = 0; for (const [ly, r, w] of [[1, 0, 1.4], [0.75, 0.66, 1.1], [0.3, 0.95, 0.8], [-0.6, 0.8, 0.22]]) for (let k = 0; k < 6; k++) { const a = k / 3 * Math.PI, d = x * r * Math.sin(a) + y * ly + z * r * Math.cos(a); if (d > 0) t += d * w; } return t; };
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  for (const v of views) {
    if (v.head || v.carry) continue; const [X, Y, W, H] = v.rect, d = (await view(v.yaw, v.cx, v.half, [W, H], 3, true)).getContext('2d')!.getImageData(0, 0, W, H).data, N = new Float32Array(W * H * 3), ok = new Uint8Array(W * H), facing = new Float32Array(W * H), c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    for (let k = 0; k < W * H; k++) { if (d[k * 4 + 3] < 250) continue; const n = [0, 1, 2].map((q) => d[k * 4 + q] / 127.5 - 1), l = Math.hypot(n[0], n[1], n[2]); if (l < 0.5) continue; ok[k] = 1; { const f = Math.min(1, Math.max(0, (n[2] / l - 0.2) / 0.35)); facing[k] = f * f * (3 - 2 * f); } /* toward the outline it fades: the next picture takes over there */ N[k * 3] = (n[0] * c + n[2] * s) / l; N[k * 3 + 1] = n[1] / l; N[k * 3 + 2] = (n[2] * c - n[0] * s) / l; }
    const R0 = 9, G = Array.from({ length: R0 * 2 + 1 }, (_, i) => Math.exp(-(((i - R0) / 4) ** 2) / 2)), blur = (src: Float32Array, dx: number, dy: number) => { const o = new Float32Array(src.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!ok[y * W + x]) continue; for (let i = -R0; i <= R0; i++) { const a = x + i * dx, b = y + i * dy; if (a < 0 || b < 0 || a >= W || b >= H || !ok[b * W + a]) continue; for (let q = 0; q < 3; q++) o[(y * W + x) * 3 + q] += src[(b * W + a) * 3 + q] * G[i + R0]; } } return o; }, M = blur(blur(N, 1, 0), 0, 1), g = new Float32Array(W * H); let t = 0, n = 0;
    for (let k = 0; k < W * H; k++) { if (!ok[k]) continue; const l = Math.hypot(M[k * 3], M[k * 3 + 1], M[k * 3 + 2]) || 1; g[k] = Math.log(Math.min(1.5, Math.max(0.5, sky(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]) / sky(M[k * 3] / l, M[k * 3 + 1] / l, M[k * 3 + 2] / l)))); t += g[k]; n++; }
    for (let k = 0; k < W * H; k++) if (ok[k]) { const f = Math.exp((g[k] - t / n) * amount * facing[k]), o = ((Y + Math.floor(k / W)) * AW + X + (k % W)) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = Math.round(255 * Math.min(1, srgb(lin(im.data[o + q] / 255) * f))); }
  }
  undo.forEach((f) => f());
}

/** The creases a body puts into cloth, drawn as shade into the pictures: what the simplified mesh has no shape for and a slope would only flicker with, seen from 9 to 25 m as dark
 *  lines a pixel or two wide beside a lighter edge (oversight and look critic, 31 Dec: people out there were smooth as mannequins). Across the crook of the arm, from the armpit, over
 *  the belt, from the crotch to the hips, behind and over the knee, where trousers break on the shoe, down a skirt; pressed trousers have their front line. Each person's own (seed) */
function creases(im: ImageData, views: View[], ch: any, cloth: ImageData, seed: number, o: any, amount: number) {
  const J = (n: string) => ch.jointWorld(n) as THREE.Vector3, rnd = (() => { let s = (seed ^ 0x3c6ef372) >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); })(), up = new THREE.Vector3(0, 1, 0);
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), skirt = o.bottom.kind === 'skirt', coat = !!o.outer, long = (coat ? o.outer.sleeve : o.top.sleeve) > 1.3;
  interface Line { a: THREE.Vector3; b: THREE.Vector3; /** how far its middle hangs below or beside the straight line (m) */ sag: number; /** width of the dark (m) */ w: number; k: number; /** upper or lower garment */ on: 1 | -1; /** seen from (outward direction); null: from all sides */ from: THREE.Vector3 | null }
  const L: Line[] = [], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), add = (a: THREE.Vector3, b: THREE.Vector3, sag: number, w: number, k: number, on: 1 | -1, from: THREE.Vector3 | null = null) => L.push({ a, b, sag, w, k, on, from }), j = (n: number) => (rnd() - 0.5) * 2 * n;
  const front = V(0, 0, 1), back = V(0, 0, -1), pel = J('pelvis'), waist = J('spine_01').y + 0.03;
  for (const s of ['l', 'r'] as const) {
    const o1 = s === 'l' ? 1 : -1, sh = J(`upperarm_${s}`), el = J(`lowerarm_${s}`), wr = J(`hand_${s}`), arm = wr.clone().sub(sh).normalize(), across = arm.clone().cross(front).normalize();
    // the crook of the arm and the sleeve above it: short lines across, closer together at the bend
    if (long) for (const t of [-0.1, -0.055, -0.02, 0.012, 0.045, 0.09, 0.14]) { const c = el.clone().addScaledVector(arm, t + j(0.012)), h = 0.036 + rnd() * 0.02, tilt = arm.clone().multiplyScalar(j(0.022) + (t < 0 ? 0.012 : -0.012)); add(c.clone().addScaledVector(across, -h).add(tilt), c.clone().addScaledVector(across, h * (0.5 + rnd() * 0.5)).sub(tilt), 0.006 + rnd() * 0.008, 0.0065, 0.5 - Math.abs(t) * 1.6 + rnd() * 0.12, 1); }
    // from the armpit over the chest and over the shoulder blade
    const pit = sh.clone().add(V(-o1 * 0.03, -0.075, 0)); for (let n = 0; n < 4; n++) { const a = (-0.2 + n * 0.42) + j(0.14), l = 0.085 + rnd() * 0.07; for (const f of [front, back]) add(pit.clone(), pit.clone().add(V(-o1 * Math.cos(a) * l, Math.sin(a) * l * (n < 2 ? -1 : 0.6), 0)), 0.01, 0.0075, 0.4 - n * 0.05, 1, f); }
    if (!skirt) {
      const th = J(`thigh_${s}`), kn = J(`calf_${s}`), an = J(`foot_${s}`), leg = an.clone().sub(kn).normalize(), side = V(1, 0, 0);
      // from the crotch up and out to the hip, and under the seat
      const cr = V(o1 * 0.012, th.y - 0.065, 0); for (let n = 0; n < 3; n++) { const l = 0.09 + rnd() * 0.05, a = 0.15 + n * 0.32 + j(0.1); add(cr.clone(), cr.clone().add(V(o1 * Math.cos(a) * l, Math.sin(a) * l * 0.9, 0)), 0.008, 0.007, 0.42 - n * 0.08, -1, front); } for (let n = 0; n < 2; n++) add(V(o1 * 0.02, th.y - 0.085 - n * 0.03, 0), V(o1 * (0.12 + rnd() * 0.02), th.y - 0.06 - n * 0.035 + j(0.01), 0), 0.012, 0.0075, 0.4 - n * 0.12, -1, back);
      // behind the knee short and deep, before it two soft ones that fall from the outside to the inside
      for (const t of [-0.075, -0.035, 0, 0.035, 0.08]) { const c = kn.clone().add(V(0, -t + j(0.008), 0)), h = 0.045 + rnd() * 0.02; add(c.clone().addScaledVector(side, -h).add(V(0, j(0.02), 0)), c.clone().addScaledVector(side, h).add(V(0, j(0.02), 0)), 0.008, 0.007, 0.52 - Math.abs(t) * 2.5, -1, back); }
      for (const t of [-0.1, 0.07, 0.15]) add(kn.clone().add(V(o1 * 0.055, t + 0.03 + j(0.015), 0)), kn.clone().add(V(-o1 * 0.045, t - 0.02 + j(0.015), 0)), 0.012, 0.008, 0.26, -1, front);
      // the break over the shoe, all round
      if (o.bottom.length > 1.8) for (let n = 0; n < 4; n++) { const c = an.clone().addScaledVector(leg, -0.015 - n * 0.034), h = 0.05 + rnd() * 0.02, d = n & 1 ? 1 : -1; add(c.clone().add(V(-h, d * 0.014 + j(0.006), 0)), c.clone().add(V(h * (0.4 + rnd() * 0.6), -d * 0.012 + j(0.006), 0)), 0.012, 0.0075, 0.5 - n * 0.09, -1); }
      // pressed trousers: one straight line down the front and the back
      if (o.bottom.kind === 'trousers') for (const f of [front, back]) add(th.clone().add(V(0, -0.12, 0)), an.clone().add(V(0, 0.06, 0)), 0, 0.005, 0.2, -1, f);
    }
  }
  // cloth pushed together over the belt (or a jacket's waist), front, back and sides, and across the small of the back
  const tucked = !o.dress; for (let n = 0; n < (tucked ? 15 : 7); n++) { const a = (n / (tucked ? 15 : 7)) * Math.PI * 2 + j(0.2), f = V(Math.sin(a), 0, Math.cos(a)), r = V(f.x * 0.155, 0, f.z * 0.105), l = 0.045 + rnd() * 0.06; add(V(pel.x + r.x, waist + (coat ? -0.02 : 0.012), pel.z + r.z), V(pel.x + r.x * 1.03 + j(0.03), waist + l, pel.z + r.z), j(0.012), 0.0075, 0.34 + rnd() * 0.14, 1, f); }
  for (let n = 0; n < 3; n++) { const y = waist + 0.05 + n * 0.055; add(V(-0.085 + j(0.02), y + 0.012, 0), V(0.085 + j(0.02), y + 0.012 + j(0.015), 0), 0.022, 0.008, 0.34 - n * 0.06, 1, back); }
  // a skirt falls in long soft folds from the hip to the hem
  if (skirt) for (let n = 0; n < 13; n++) { const a = (n / 13) * Math.PI * 2 + j(0.16), f = V(Math.sin(a), 0, Math.cos(a)), hem = J('calf_l').y - o.bottom.length, y0 = pel.y - 0.04 - rnd() * 0.1; add(V(pel.x + f.x * 0.15, y0, pel.z + f.z * 0.11), V(pel.x + f.x * (0.2 + o.bottom.flare), hem + 0.004, pel.z + f.z * (0.16 + o.bottom.flare)), j(0.012), 0.011, 0.38 + rnd() * 0.14, o.dress ? 1 : -1, f); }
  void up;
  for (const v of views) {
    if (v.head || v.carry) continue; const [X, Y, W, H] = v.rect, ex = V(Math.cos(v.yaw), 0, -Math.sin(v.yaw)), ez = V(Math.sin(v.yaw), 0, Math.cos(v.yaw)), mw = (2 * v.half[0]) / W, g = new Float32Array(W * H);
    const P = (p: THREE.Vector3): [number, number] => { const d = p.clone().sub(V(...v.cx)); return [(d.dot(ex) / v.half[0] + 1) * W / 2, (1 - d.y / v.half[1]) * H / 2]; };
    for (const q of L) {
      const see = q.from ? q.from.dot(ez) : 1; if (see < 0.25) continue; const [ax, ay] = P(q.a), [bx, by] = P(q.b), n = Math.max(3, Math.ceil(Math.hypot(bx - ax, by - ay) * 2)), w = Math.max(0.75, (q.w * 1.5) / mw / 2), k = q.k * Math.min(1, (see - 0.25) * 2.2) * amount;
      // the shade: a dark line, a lighter edge on the side the light comes from (above; for an upright fold: one side)
      const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1, flip = ny / nl > 0 ? -1 : 1, ux = (nx / nl) * flip, uy = (ny / nl) * flip, R = Math.ceil(w * 4 + 1), hit = new Map<number, number>();
      for (let i = 0; i <= n; i++) { const t = i / n, bow = Math.sin(t * Math.PI) * (q.sag / mw), x = ax + (bx - ax) * t - ux * bow, y = ay + (by - ay) * t - uy * bow, taper = Math.min(1, Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * 1.5);
        for (let yy = Math.floor(y - R); yy <= y + R; yy++) for (let xx = Math.floor(x - R); xx <= x + R; xx++) { if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const dx = xx + 0.5 - x, dy = yy + 0.5 - y, along = Math.abs(dx * uy - dy * ux); if (along > 0.75) continue; const d = dx * ux + dy * uy, f = (-Math.exp(-((d / w) ** 2)) + 0.5 * Math.exp(-(((d - w * 2.1) / (w * 1.3)) ** 2))) * k * taper, c = yy * W + xx, h = hit.get(c); if (h === undefined || Math.abs(f) > Math.abs(h)) hit.set(c, f); } }
      for (const [c, f] of hit) { const m = cloth.data[((Y + Math.floor(c / W)) * AW + X + (c % W)) * 4]; if (q.on > 0 ? m > 200 : m < 56) g[c] += f; }
    }
    for (let c = 0; c < W * H; c++) { if (!g[c]) continue; const a = ((Y + Math.floor(c / W)) * AW + X + (c % W)) * 4, dark = 0.2126 * lin(im.data[a] / 255) + 0.7152 * lin(im.data[a + 1] / 255) + 0.0722 * lin(im.data[a + 2] / 255), /* on dark cloth a fold is seen by its light edge */ f = Math.exp(Math.max(-1.1, g[c] < 0 ? g[c] : Math.min(1.05, g[c] * Math.min(2.8, Math.max(1, 0.07 / Math.max(0.004, dark)))))); for (let q = 0; q < 3; q++) im.data[a + q] = Math.round(255 * Math.min(1, srgb(lin(im.data[a + q] / 255) * f))); }
  }
}

/** Which cloth is where: the same person built twice more, once with the upper garment green and the lower magenta, once the other way round.
 *  What differs between the two is that cloth, whatever mesh or material it is in; folds, buttons, skin and shoes cancel out.
 *  Returned in red: 255 the upper garment, 0 the lower, 128 neither, spread past the outline as the colours are */
async function clothMask(seed: number, archetype: string, views: View[], hide: THREE.Object3D) {
  const pics: ImageData[] = []; hide.visible = false;
  for (const paint of [['#20c020', '#c020c0'], ['#c020c0', '#20c020']] as [string, string][]) {
    const { ch, g } = await build(seed, archetype, paint), undo = (endLegs(ch.object, 0.005), unlit(ch.object)), body = (ch as any).meshes[0] as THREE.Mesh, ix = body.geometry.index!, I = ix.array as Uint32Array; ch.object.updateMatrixWorld(true);
    for (const r of ((ch as any).asm.carried ?? []) as { v0: number; v1: number }[]) for (let t = 0; t < I.length; t += 3) if (I[t] >= r.v0 && I[t] < r.v1) I[t + 1] = I[t + 2] = I[t]; ix.needsUpdate = true;
    const im = new ImageData(AW, AH); for (const v of views) { if (v.carry) continue; const s = (await view(v.yaw, v.cx, v.half, [v.rect[2], v.rect[3]])).getContext('2d')!.getImageData(0, 0, v.rect[2], v.rect[3]); for (let y = 0; y < v.rect[3]; y++) im.data.set(s.data.subarray(y * v.rect[2] * 4, (y + 1) * v.rect[2] * 4), ((v.rect[1] + y) * AW + v.rect[0]) * 4); }
    pics.push(im); undo(); g.removeFromParent(); ch.dispose();
  }
  hide.visible = true; const [a, b] = pics.map((p) => p.data), m = new ImageData(AW, AH);
  for (let k = 0; k < a.length; k += 4) { const d = a[k + 1] - b[k + 1], top = Math.max(a[k], a[k + 1], b[k], b[k + 1], 24), w = Math.min(1, Math.max(0, (Math.abs(d) / top - 0.12) / 0.5)); m.data[k] = 255 * w; m.data[k + 1] = d > 0 ? 255 : 0; m.data[k + 3] = a[k + 3]; }
  for (let k = 0; k < a.length; k += 4) m.data[k] = 128 + (m.data[k + 1] ? 127 : -128) * m.data[k] / 255;
  // a seam or a hem's edge of up to three texels (2.5 cm) between cloth and cloth goes with the cloth above it: undyed it was a pale line round the waist. A belt is wider
  for (let x = 0; x < AW; x++) for (let y = 1; y < 252; y++) { const at = (j: number) => (j * AW + x) * 4, cloth = (j: number) => m.data[at(j) + 3] > 127 && Math.abs(m.data[at(j)] - 128) > 90; if (cloth(y) || !cloth(y - 1)) continue; let e = y; while (e < y + 4 && !cloth(e) && m.data[at(e) + 3] > 127) e++; if (e < y + 4 && cloth(e)) for (let j = y; j < e; j++) m.data[at(j)] = m.data[at(y - 1)]; }
  for (const v of views) if (!v.carry) bleed(m, v.rect);
  return m;
}

/** scales the head pictures' linear brightness: skin by one factor, hair (their alpha) by another */
function calibrate(im: ImageData, views: View[], skin: number, hair: number) {
  const L = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), S = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  for (const v of views) if (v.head) for (let y = 0; y < v.rect[3]; y++) for (let x = 0; x < v.rect[2]; x++) { const o = ((v.rect[1] + y) * AW + v.rect[0] + x) * 4, h = im.data[o + 3] / 255, g = skin + (hair - skin) * h; for (let k = 0; k < 3; k++) im.data[o + k] = Math.round(255 * Math.min(1, S(L(im.data[o + k] / 255) * g))); }
}

/** mean linear luminance of the face, hair, top and trouser regions under the preview light: [front, 3/4] averaged */
async function lum(hp: THREE.Vector3, H: number) {
  const L = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), out: Record<string, number> = {};
  const mean = (c: OffscreenCanvas, x0: number, y0: number, x1: number, y1: number) => { const w = c.width, h = c.height, d = c.getContext('2d')!.getImageData(0, 0, w, h).data; let t = 0, n = 0; for (let y = Math.floor(y0 * h); y < y1 * h; y++) for (let x = Math.floor(x0 * w); x < x1 * w; x++) { const o = (y * w + x) * 4; if (d[o + 3] < 200) continue; n++; t += 0.2126 * L(d[o] / 255) + 0.7152 * L(d[o + 1] / 255) + 0.0722 * L(d[o + 2] / 255); } return n ? t / n : 0; };
  for (const yaw of [0, 0.8]) {
    const hd = await view(yaw, [hp.x, hp.y + 0.08, hp.z], [0.19, 0.19], [128, 128], 1), bd = await view(yaw, [0, H / 2, 0], [0.55, 1.1], [128, 256], 1);
    // head view: 0.38 m a side, centre 8 cm over the head joint
    for (const [k, v] of [['face', mean(hd, 0.36 + (yaw ? 0.12 : 0), 0.45, 0.64 + (yaw ? 0.06 : 0), 0.74)], ['hair', mean(hd, 0.3, 0.12, 0.7, 0.3)], ['top', mean(bd, 0.42, 0.26, 0.58, 0.42)], ['legs', mean(bd, 0.3, 0.55, 0.7, 0.8)]] as const) out[k] = (out[k] ?? 0) + v / 2;
  }
  return out;
}

(window as any).bake = async (seed: number, archetype: string, preview: number[], keep?: string | null) => {
  const { ch, g, app, o, headId } = await build(seed, archetype, undefined, keep), H = app.stature, hp = ch.jointWorld('Head') as THREE.Vector3;
  ch.object.updateMatrixWorld(true);
  const body = (ch as any).meshes[0] as THREE.Mesh, ranges = ((ch as any).asm.carried ?? []) as { v0: number; v1: number }[], held = { mesh: body, ranges };
  endLegs(ch.object, 0.1);
  const soup = collect(ch.object, (ch.jointWorld('pelvis') as THREE.Vector3).y, (ch.jointWorld('eye_l') as THREE.Vector3).clone(), held); // before the first draw: the hair's CPU arrays are released after it
  endLegs(ch.object, 0.005);
  await view(0, [0, H / 2, 0], [0.5, 1], [32, 64]); // links the programs
  // the person with empty hands (0), or one held thing alone
  const ix = body.geometry.index!, all = Uint32Array.from(ix.array), I = ix.array as Uint32Array, seenM = new Map<THREE.Object3D, boolean>(); ch.object.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) seenM.set(o, o.visible); });
  const show = (c: number, whole = false) => {
    for (let t = 0; t < I.length; t += 3) { const n = ranges.findIndex((r) => all[t] >= r.v0 && all[t] < r.v1) + 1, on = whole || n === c; I[t] = all[t]; I[t + 1] = all[on ? t + 1 : t]; I[t + 2] = all[on ? t + 2 : t]; } ix.needsUpdate = true;
    for (const [o, v] of seenM) o.visible = v && (!c || o === body);
  };
  const t0 = performance.now(), views = [...viewsFor(H, hp), ...heldViews(soup)], lit = Q.has('softbake') || Q.has('evenbake') ? () => {} : unlit(ch.object), { c, c2, im } = await atlas(views, ch.object, show), cloth = o.uniform || Q.has('nocloth') ? null : await clothMask(seed, archetype, views, ch.object), t1 = performance.now(), low = await lowMesh(soup, views, AW, AH, { head: 900, body: 1500, held: 160, hull: [20, 14] }), t2 = performance.now();
  if (cloth && Q.get('creases') !== '0') creases(im, views, ch, cloth, seed, o, +(Q.get('creases') ?? 2));
  // the body pictures' alpha: the cloth (nothing there is ever cut out; the head pictures' is the hair)
  for (const v of views) if (!v.head) for (let y = 0; y < v.rect[3]; y++) for (let x = 0; x < v.rect[2]; x++) { const q = ((v.rect[1] + y) * AW + v.rect[0] + x) * 4; im.data[q + 3] = cloth && !v.carry ? cloth.data[q] : 128; }
  { const mk = new ImageData(AW, AH); for (let k = 0; k < im.data.length; k += 4) { mk.data[k] = mk.data[k + 1] = mk.data[k + 2] = im.data[k + 3]; mk.data[k + 3] = 255; } c2.getContext('2d')!.putImageData(mk, 0, 0); }
  lit(); show(0, true);
  const heads: string[] = []; const shots: string[] = []; const light: Record<string, Record<string, number>> = {};
  {
    const fill = (d: Uint8Array) => { d.set(im.data); const row = AW * 4, q = new Uint8Array(row); for (let y = 0; y < AH / 2; y++) { const a = y * row, b = (AH - 1 - y) * row; q.set(d.subarray(a, a + row)); d.copyWithin(a, b, b + row); d.set(q, b); } }; const tex = new THREE.DataTexture(new Uint8Array(im.data.length), AW, AH); fill(tex.image.data as Uint8Array);
    tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(low.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(low.nrm, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(low.uv, 2)); geo.setAttribute('cut', new THREE.BufferAttribute(low.cut, 1)); geo.setIndex(new THREE.BufferAttribute(low.idx, 1));
    const m = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.8, side: THREE.DoubleSide }); m.colorNode = texture(tex, uv()).rgb; // not `map`: its alpha (the hair mask) would cut the face too
    m.opacityNode = mix(float(1), texture(tex, uv()).a, attribute('cut', 'float') as any); m.alphaTest = 0.45; const ct = attribute('cut', 'float') as any; m.roughnessNode = mix(float(0.8), float(1), ct); m.specularIntensityNode = mix(float(1), float(0.15), ct); /* on near-black hair the default 4% reflectance was brighter than the hair */ const mesh = new THREE.Mesh(geo, m);
    const L = lights(); hemi.visible = false; scene.add(L);
    for (const which of ['full', 'low']) { ch.object.visible = which === 'full'; if (which === 'low') g.add(mesh); light[which] = await lum(hp, H);
      if (which === 'low') {
        // skin and hair answer light in ways the crowd's plain material doesn't (sheen, scattering, strand highlights): their average is matched here
        light.uncalibrated = light.low; const gain = (k: string) => (light.full[k] > 1e-4 && light.low[k] > 1e-4 ? Math.min(1.5, Math.max(0.6, light.full[k] / light.low[k])) : 1);
        for (let pass = 0; pass < 2; pass++) { calibrate(im, views, gain('face'), gain('hair')); fill(tex.image.data as Uint8Array); tex.needsUpdate = true; light.low = await lum(hp, H); }
      }
      if (Q.has('heads')) { const row = new OffscreenCanvas(1536, 384), rx = row.getContext('2d')!; let k = 0; const hv = async () => { for (const yaw of [0, 0.8]) rx.drawImage(await view(yaw, [hp.x, hp.y + 0.08, hp.z], [0.19, 0.19], [384, 384]), 384 * k++, 0); }; await hv(); const u: (() => void)[] = []; g.traverse((o: any) => { if (o.isMesh && o.visible) { const m = o.material, b = new THREE.MeshBasicNodeMaterial({ side: 2, transparent: m.transparent, alphaTest: m.alphaTest }); b.colorNode = normalView.mul(0.5).add(0.5) as any; b.opacityNode = m.opacityNode; o.material = b; u.push(() => { o.material = m; }); } }); await hv(); u.forEach((f) => f()); heads.push(await b64(row)); }
      for (const d of preview) for (const yaw of d <= 5 ? [0, 0.9] : [0.45]) shots.push(await b64(await persp(g, d, yaw, H))); }
    hemi.visible = true; L.removeFromParent(); mesh.removeFromParent(); geo.dispose(); m.dispose(); tex.dispose();
  }
  const bytes = low.stats.verts * 24 + low.idx.length * 2; // packed: 16-bit position, 8-bit normal, 16-bit uv, 4 bones + weights, cut
  { const px = new ImageData(new Uint8ClampedArray(im.data), AW, AH); for (let k = 3; k < px.data.length; k += 4) px.data[k] = 255; c.getContext('2d')!.putImageData(px, 0, 0); }
  const webp = async (q: OffscreenCanvas, quality: number) => { const u = new Uint8Array(await (await q.convertToBlob({ type: 'image/webp', quality })).arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); };
  const bin = packMesh(low); let bs = ''; for (let i = 0; i < bin.length; i += 8192) bs += String.fromCharCode(...bin.subarray(i, i + 8192));
  const r = { cloth: cloth ? 1 : 0, game: { bin: btoa(bs), rgb: await webp(c, 0.85), mask: await webp(c2, 0.8) }, png: await b64(c), mask: await b64(c2), idx: Array.from(low.idx), meshKB: +(bytes / 1024).toFixed(1), shots, heads, seed, archetype, age: app.age, sex: app.sex, stature: H, headId, hair: app.hair.style, hairColor: app.hair.color, uniform: o.uniform ?? null, viewsMs: Math.round(t1 - t0), meshMs: Math.round(t2 - t1), low: low.stats, ...Object.fromEntries((['uncalibrated', 'low'] as const).map((w) => [w === 'low' ? 'ratio' : 'ratio0', Object.fromEntries(Object.keys(light.full).map((k) => [k, light.full[k] > 1e-4 ? +(light[w][k] / light.full[k]).toFixed(3) : null]))])) };
  g.removeFromParent(); ch.dispose(); return r;
};
/** a person's head and shoulders from the front and half from the side, as the game's near ring draws them at ?quality= (is anyone who could be taken for a teenager among them?) */
(window as any).portrait = async (seed: number, archetype: string, style?: string) => {
  if (style) streetCut.of = () => style as never;
  const low = Q.get('quality') === 'low', { ch, g, app } = low ? await (async () => { const g = new THREE.Group(); scene.add(g); const ch = factory.spawn(g, { seed, archetype, lod: 1 }); return { ch, g, app: generateAppearance(seed) }; })() : await build(seed, archetype); await new Promise((r) => setTimeout(r, 300));
  const hp = ch.jointWorld('Head') as THREE.Vector3, L = lights(); hemi.visible = false; scene.add(L); renderer.setClearColor(0x8b9096, 1); const c = new OffscreenCanvas(512, 256), x = c.getContext('2d')!; x.fillStyle = '#8b9096'; x.fillRect(0, 0, 512, 256);
  // ?pose=seat_7: doing that, the upper body in view
  const pose = Q.get('pose'); if (pose) { void ch.play(pose, { loop: true, blendIn: 0.01 }); for (let f = 0; f < 40; f++) ch.update(1 / 60, cam); ch.object.updateMatrixWorld(true); }
  const at = Q.get('at'), mid = pose ? (ch.jointWorld(at ?? 'spine_03') as THREE.Vector3) : hp, half = pose ? +(Q.get('half') ?? (at ? 0.16 : 0.48)) : 0.3; // &at=lowerarm_l: that joint, close; &half=0.7: this much round it
  for (const [k, yaw] of [0, 0.8].entries()) x.drawImage(await view(yaw, [mid.x, mid.y - (pose ? 0 : 0.02), mid.z], [half, half], [256, 256]), k * 256, 0);
  hemi.visible = true; L.removeFromParent(); g.removeFromParent(); ch.dispose(); return { png: await b64(c), age: app.age, H: app.stature, hair: app.hair.style };
};
(window as any).ready = true;
