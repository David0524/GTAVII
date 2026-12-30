/** Ground lab: the real chunks, ground material and street map under one sun and a plain sky, a few seconds a look.
 *  Not a game picture: for tuning only. Driven by lab-shot.ts through window.lab. */
import { FIT_SITES, siteFence } from '../../src/world/streets/siteFence';
import { SHEDS, sidewalkShed } from '../../src/world/streets/sidewalkShed';
import { WONDER_BUILDERS } from '../../src/world/streets/wonderKit';
import { FallingSilk } from '../../src/world/streets/fallingSilk';
import { Kit, frame } from '../../src/world/exteriors/kit'; import { ironPaint } from '../../src/world/streets/ironPaint'; import { plywood } from '../../src/world/streets/plywood'; import { CONTACT, contactMaterial, FRUIT, fruitMaterial } from '../../src/world/streets/fruitPile'; import { duffyIsland } from '../../src/world/streets/duffyIsland'; import { onSlope } from '../../src/world/streets/propPool'; import { TWIN_LAMPS, twinLamp } from '../../src/world/streets/twinLamps'; import { SQUARE_LAMPS, squareLamp } from '../../src/world/streets/squareLamp'; import { PROP_BUILDERS } from '../../src/world/exteriors/props'; import { WORK_BUILDERS } from '../../src/world/streets/workKit'; import { FLOWER_BUILDERS, floraMaterial } from '../../src/world/streets/flowerKit'; import { LITTER_BUILDERS } from '../../src/world/streets/litterKit'; import { phoneStalls } from '../../src/world/streets/phoneStalls'; import { HEAP, heapMaterial, PRODUCE_BUILDERS , HEAP_FROM, PLAIN_FROM, PLAIN_STEP } from '../../src/world/streets/produceKit';
import { vec3 } from 'three/tsl';
import * as THREE from 'three/webgpu';
import { readChunk } from '../../src/shared/chunkFormat';
import { buildChunk, type MeshArrays } from '../../src/world/meshBuilder';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
import { createGroundMaterial } from '../../src/render/GroundMaterial';
import { createStreetDecalMaterial } from '../../src/render/streetDecals';
import { buildDressing, type Mark } from '../../src/world/streets/dressing';
import { acDrips } from '../../src/world/props';
import { STEAM_VENTS } from '../../src/world/steamVents';
import { edgeOpenings, loadOpenings } from '../../src/world/openings';
import { WetMap, wetU } from '../../src/render/wetness';
const q = new URLSearchParams(location.search), get = async (u: string) => (await fetch(`/data/${u}`));
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: q.get('gpu') !== '1' }); await renderer.init();
renderer.setSize(+(q.get('w') ?? 960), +(q.get('h') ?? 540)); document.body.append(renderer.domElement);
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0.35, 0.45, 0.6);
const sun = new THREE.DirectionalLight(0xfff2e0, 5.2), sky = new THREE.HemisphereLight(0xbfd0e8, 0x6b6258, 1.5); scene.add(sun, sun.target, sky);
await loadTerrain('/data/terrain.bin');
const world = await (await get('world.json')).json(), streets = await (await get('streets.json')).json(), S = world.chunkSize;
const ground = createGroundMaterial(), wall = new THREE.MeshStandardMaterial({ color: 0x8a7f72, roughness: 0.9 }), wet = new WetMap(streets);
await ground.detail.load(renderer as never, 'high'); const decal = createStreetDecalMaterial(ground.detail); await decal.load(renderer as never, 'high'); await loadOpenings('/data/interiors/index.json'); ground.side = decal.side = q.has('two') ? THREE.DoubleSide : THREE.FrontSide;
const furn = (await (await get('furniture.json')).json()).items as [string, number, number][], avoid = [...furn.map(([, x, z]) => ({ x, z, r: 0.35 })), ...((await (await get('parks.json')).json()).trees as number[][]).map(([x, z]) => ({ x, z, r: 0.9 }))], marks = [...furn, ...(await (await get('curbtrash.json')).json()) as [string, number, number][]].filter(([t]) => ['hydrant', 'busstop', 'bags', 'trashcan'].includes(t)).map(([kind, x, z]) => ({ x, z, kind: kind as Mark['kind'] }));
const have = new Set<string>(), geo = (m: MeshArrays) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3)); if (m.facade) g.setAttribute('facade', new THREE.BufferAttribute(m.facade, 4)); g.setIndex(new THREE.BufferAttribute(m.index, 1)); return g; };
export const extra: ((x: number, z: number, scene: THREE.Scene, sources: { data: ReturnType<typeof readChunk>; ox: number; oz: number; key: string }[]) => Promise<void> | void)[] = [];
const fresh: { data: ReturnType<typeof readChunk>; ox: number; oz: number; key: string }[] = [];
async function around(x: number, z: number, r = 130) {
  for (const c of world.chunks) { const ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S; if (have.has(c.key) || Math.abs(x - ox) > S / 2 + r || Math.abs(z - oz) > S / 2 + r) continue; have.add(c.key);
    const data = readChunk(await (await get(`chunks/${c.key}.bin`)).arrayBuffer()), m = buildChunk(data, S, (a, b) => heightAt(ox + a, oz + b), ox, { oz });
    const g = new THREE.Mesh(geo(m.ground), ground), b = new THREE.Mesh(geo(m.buildings), wall); for (const o of [g, b]) { o.position.set(ox, 0, oz); o.receiveShadow = o.castShadow = true; scene.add(o); } { const t0 = performance.now(), d = buildDressing(data, S, (a, b) => heightAt(ox + a, oz + b), ox, oz, { streets, avoid, marks, drips: acDrips, ground: m.ground, vents: STEAM_VENTS.filter((v) => v.kind === 'manhole'), openings: edgeOpenings }); console.log('TSLinfo', c.key, `${(performance.now() - t0) | 0} ms, curb ${d.curb.index.length / 3} tris, decals ${d.decals.index.length / 3}`, JSON.stringify(d.counts));
      const cg = new THREE.Mesh(geo(d.curb), ground), dg = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['decal', 4]] as const) dg.setAttribute(k, new THREE.BufferAttribute(d.decals[k], n)); dg.setIndex(new THREE.BufferAttribute(d.decals.index, 1));
      const dm = new THREE.Mesh(dg, decal); dm.renderOrder = 1; for (const o of [cg, dm]) { o.position.set(ox, 0, oz); o.receiveShadow = true; scene.add(o); } }
    fresh.push({ data, ox, oz, key: c.key }); }
}
const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 2000);
let silk: FallingSilk | null = null;
(window as unknown as { lab: unknown }).lab = {
  /** mean drawn reflectance (linear r, g, b and luminance, percent) of a 10 x 6 m piece of ground seen from straight above */
  /** `coarse`: meters a pixel covers, as seen from far (0.01 up close); lo and hi then mean nothing */
  async albedo(x: number, z: number, wetness = 0, coarse = 0.01) { const PW = Math.round(10 / coarse), PH = Math.round(6 / coarse);
    await around(x, z); wet.update(x, z, true); wetU.wet.value = wetness;
    const flat = new THREE.MeshBasicNodeMaterial({ fog: false }); flat.colorNode = ground.colorNode; const meshes = scene.children.filter((o) => (o as THREE.Mesh).material === ground) as THREE.Mesh[]; for (const m of meshes) m.material = flat;
    const c = new THREE.OrthographicCamera(-5, 5, 3, -3, 0.1, 50), rt = new THREE.RenderTarget(PW, PH, { type: THREE.FloatType, colorSpace: THREE.NoColorSpace }); c.position.set(x, heightAt(x, z) + 20, z); c.up.set(0, 0, -1); c.lookAt(x, 0, z);
    renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(scene, c); const px = (await renderer.readRenderTargetPixelsAsync(rt, 0, 0, PW, PH)) as Float32Array; renderer.setRenderTarget(null); renderer.toneMapping = THREE.AgXToneMapping; for (const m of meshes) m.material = ground;
    const s = [0, 0, 0]; let n = 0; for (let k = 0; k + 3 < px.length; k += 4) { if (px[k + 3] < 0.5) continue; for (let q = 0; q < 3; q++) s[q] += px[k + q]; n++; } const [r, g, b] = s.map((v) => (v / n) * 100);
    const rb: number[] = []; for (let k = 0; k + 3 < px.length; k += 4) if (px[k + 3] >= 0.5) rb.push(px[k] / Math.max(px[k + 2], 1e-4)); rb.sort((a, b) => a - b); const lum: number[] = []; if (coarse === 0.01) for (let j = 0; j < 60; j++) for (let i = 0; i < 100; i++) { let t = 0; for (let v = 0; v < 10; v++) for (let u = 0; u < 10; u++) { const k = ((j * 10 + v) * 1000 + i * 10 + u) * 4; t += 0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2]; } lum.push(t); } lum.sort((a, b) => a - b); const q = (f: number) => rb[Math.floor(f * (rb.length - 1))];
    return { lo: lum[600], hi: lum[5400], rbMid: q(0.5), rbHigh: q(0.95), r, g, b, y: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  },
  /** 1 where the shader shows worn-through Belgian block, 24 x 24 points half a meter apart, for the check of world/streets/surface.ts */
  async block(x: number, z: number) {
    await around(x, z); wet.update(x, z, true); const flat = new THREE.MeshBasicNodeMaterial({ fog: false }); flat.colorNode = vec3((ground as unknown as { relief: { block: never } }).relief.block); const meshes = scene.children.filter((o) => (o as THREE.Mesh).material === ground) as THREE.Mesh[]; for (const m of meshes) m.material = flat;
    const c = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 50), rt = new THREE.RenderTarget(960, 960, { type: THREE.FloatType, colorSpace: THREE.NoColorSpace }); c.position.set(x, heightAt(x, z) + 20, z); c.up.set(0, 0, -1); c.lookAt(x, 0, z);
    renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(scene, c); const px = (await renderer.readRenderTargetPixelsAsync(rt, 0, 0, 960, 960)) as Float32Array; renderer.setRenderTarget(null); renderer.toneMapping = THREE.AgXToneMapping; for (const m of meshes) m.material = ground;
    return Array.from({ length: 576 }, (_, k) => px[((Math.floor(k / 24) * 40 + 20) * 960 + (k % 24) * 40 + 20) * 4]); // drawn finely: a coarse picture reads a blurred mip
  },
  /** sets out the goods of shopwork.json within 60 m (this file's own materials: close to the game's, not the same) */
  async stand(x: number, z: number, lod: 0 | 1 | 2 = 0) {
    const all = { ...WORK_BUILDERS, ...PRODUCE_BUILDERS, ...LITTER_BUILDERS, ...FLOWER_BUILDERS }, flora = await floraMaterial(renderer as never, 'high' as never), heap = await heapMaterial(renderer as never, 'high' as never), fruits = await fruitMaterial(renderer as never, 'high' as never), dark = contactMaterial(), plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    ((await (await get('shopwork.json')).json()) as [string, number, number, number][]).forEach(([t, px, pz, yaw], i) => { if (!all[t] || Math.hypot(px - x, pz - z) > 60) return; const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); const far = Math.hypot(px - x, pz - z), more = t === 'produce' || t === 'stalllitter'; all[t](k, (lod ? lod : more ? (far < PLAIN_FROM ? 0 : far < HEAP_FROM ? PLAIN_STEP : 1) : far < 12 ? 0 : 1) as 0, i % (t === 'produce' ? 9 : 4));
      for (const [key, a] of Object.entries(k.finish())) { const g = geo(a as never), q = a as unknown as { uv: Float32Array; color: Float32Array }; g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(q.color, 3)); const m = new THREE.Mesh(g, key === 'flora' ? flora : key === HEAP ? heap : key === FRUIT ? fruits : key === CONTACT ? dark : plain); m.position.set(px, heightAt(px, pz) + 0.15, pz); m.rotation.y = yaw; m.updateMatrix(); m.matrixAutoUpdate = false; if (/produce|stalllitter|crates|cartons|bags|stack|flower/.test(t)) onSlope(m.matrix, { x: px, y: 0, z: pz, yaw, rx: (heightAt(px + 0.7, pz) - heightAt(px - 0.7, pz)) / 1.4, rz: (heightAt(px, pz + 0.7) - heightAt(px, pz - 0.7)) / 1.4 }); m.castShadow = m.receiveShadow = true; scene.add(m); } });
  },
  /** the falling silk, t seconds after the start: x, y, z of the sill, the way the wall faces, t, wind */
  silk(q: number[]) { silk ??= new FallingSilk(); scene.add(silk.root); silk.start({ x: q[0], y: q[1] + heightAt(q[0], q[2]), z: q[2], out: [q[3], q[4]], ground: heightAt(q[0], q[2]) + 0.15 }); silk.show(q[5], q[6]); },
  /** the given kinds in a row, four seeds each, two up close and two of the middle step (`trashcan*6`: six seeds, all up close), for a look at the shapes */
  /** a building site's fence where it will stand (siteFence.ts); `near` false: the plain skin */
  async fence(id: string, near = true) {
    const k = new Kit(), g = (x: number, z: number) => heightAt(x, z) + 0.15, shed = SHEDS.find((q) => `shed_${q.id}` === id), twin = TWIN_LAMPS.find((q) => `twin_${q.id}` === id); if (shed) sidewalkShed(k, shed, g, near); else if (twin) twinLamp(k, twin, g, near); else if (id === 'duffy') duffyIsland(k, g); else if (id!.startsWith('square_')) squareLamp(k, SQUARE_LAMPS.find((q) => `square_${q.id}` === id)!, g, near); else siteFence(k, FIT_SITES.find((q) => q.id === id)!, g, near); const papers = await new THREE.TextureLoader().loadAsync('/textures/exteriors/signs/papers.png').catch(() => null); if (papers) { papers.colorSpace = THREE.SRGBColorSpace; papers.anisotropy = 8; } let tris = 0;
    for (const [key, a] of Object.entries(k.finish())) { const g = geo(a as never), q = a as unknown as { color: Float32Array; uv: Float32Array; index: Uint32Array }; tris += q.index.length / 3; g.setAttribute('color', new THREE.BufferAttribute(q.color, 3)); g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2)); const m = new THREE.Mesh(g, key === 'paint' ? ironPaint() : key === 'woodpaint' ? plywood() : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, map: key === 'papers' ? papers : null })); m.castShadow = m.receiveShadow = true; scene.add(m); } return tris;
  },
  async row(x: number, z: number, kinds: string[]) {
    const all: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { ...PROP_BUILDERS, ...WORK_BUILDERS, ...PRODUCE_BUILDERS, ...LITTER_BUILDERS, ...FLOWER_BUILDERS, ...WONDER_BUILDERS, stalls: phoneStalls }, plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }), iron = ironPaint(), flora = await floraMaterial(renderer as never, 'high' as never), heap = await heapMaterial(renderer as never, 'high' as never), print = Object.fromEntries(await Promise.all(['papers', 'propsigns'].map(async (n) => { const map = await new THREE.TextureLoader().loadAsync(`/textures/exteriors/signs/${n}.png`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return [n, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, map })]; })));
    kinds.forEach((kind, j) => { const [t, near] = kind.split('*'); for (let s = 0; s < (near ? +near : 4); s++) { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); all[t](k, near || s < 2 ? 0 : 1, s); for (const [key, a] of Object.entries(k.finish())) { const g = geo(a as never), q = a as unknown as { color: Float32Array; uv: Float32Array }; g.setAttribute('color', new THREE.BufferAttribute(q.color, 3)); g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2)); const m = new THREE.Mesh(g, key === 'paint' ? iron : key === 'flora' ? flora : key === HEAP ? heap : print[key] ?? (key === 'bag' ? gloss : plain)); m.position.set(x + s * 1.75, heightAt(x + s * 1.75, z + j * 1.7) + 0.15, z + j * 1.7); m.castShadow = m.receiveShadow = true; scene.add(m); } } });
  },
  async look(at: number[], to: number[], o: { sun?: number[]; k?: number; wet?: number; shade?: boolean; fov?: number } = {}) {
    await around(at[0], at[2]); for (const f of extra) await f(at[0], at[2], scene, fresh.splice(0));
    wet.update(at[0], at[2], true); wetU.wet.value = o.wet ?? 0;
    const d = new THREE.Vector3(...((o.sun ?? [0.5, 0.75, 0.45]) as [number, number, number])).normalize(); sun.position.set(at[0], 0, at[2]).addScaledVector(d, 300); sun.target.position.set(at[0], 0, at[2]); sun.intensity = 5.2 * (o.k ?? 1);
    sun.castShadow = !!o.shade; const s = sun.shadow.camera; s.left = s.bottom = -90; s.right = s.top = 90; s.far = 700; sun.shadow.mapSize.set(2048, 2048); s.updateProjectionMatrix();
    cam.fov = o.fov ?? 60; cam.updateProjectionMatrix(); cam.position.set(at[0], at[1] + heightAt(at[0], at[2]), at[2]); cam.lookAt(to[0], to[1] + heightAt(to[0], to[2]), to[2]);
    renderer.render(scene, cam); await new Promise((r) => requestAnimationFrame(r)); renderer.render(scene, cam); return renderer.info.render.triangles;
  },
};
