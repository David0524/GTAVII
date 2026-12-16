/**
 * Board-only injector (tools/exteriors/board.ts adds it to a running game page). Builds a hero building with the
 * pure-data kit (src/world/exteriors/), makes three meshes with the PAGE's three (window.__T74.THREE, so there is one
 * three instance), and collapses the procedural shell it replaces in the streamed chunk meshes.
 *
 * This is a stand-in for engine's hero-block hook (docs/plans/exteriors_slice.md §6): nothing here ships in the game.
 * Lamp light: the street-lamp field reaches these materials through the world's prop material emissive node
 * (vertexColor · E / π), multiplied by the albedo, so hero surfaces take the same analytic lamps as the city.
 */
import { buildHeroBuilding } from '../../src/world/exteriors/facade';
import { HERO_BUILDINGS, HERO_GROUPS, SHELL_HEIGHT } from '../../src/world/exteriors/buildings';
import { EXT_MATS } from '../../src/world/exteriors/materials';
import { buildExtMaterial } from '../../src/world/exteriors/nodes';
import { buildRoadDressing, buildSidewalkDressing, type Street } from '../../src/world/exteriors/road';
import { buildSliceProps, setSubwayCut } from '../../src/world/exteriors/props';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
// interiors' slice.ts (src/interiors/slice.ts on their branch): board.ts copies it here (or a stub) before bundling
// @ts-ignore: generated, gitignored
import { sliceBays } from './scratch/slice';
import type { MatKey } from '../../src/world/exteriors/kit';

/* eslint-disable @typescript-eslint/no-explicit-any */
const W = window as any;

/** Shell collapse regions: the footprint box, or (collapse: 'faces') thin slabs along each street face, so the shell's
 *  roof and court walls stay. A slab is the face's AABB grown by `grow` across it and 0.1 m along it. */
type Rect = [number, number, number, number];
function faceRects(faces: { a: [number, number]; b: [number, number]; kind: string }[], grow: number): Rect[] {
  return faces.filter((f) => f.kind === 'street').map((f) => [Math.min(f.a[0], f.b[0]) - grow, Math.max(f.a[0], f.b[0]) + grow, Math.min(f.a[1], f.b[1]) - grow, Math.max(f.a[1], f.b[1]) + grow]);
}
function collapseShell(T: any, rects: Rect[], topY: number, detailRects: Rect[]) {
  const e = 0.06; let maxY = -Infinity, minY = Infinity, collapsed = 0; const ys: number[] = [];
  const v = new T.THREE.Vector3();
  T.world.root.traverse((o: any) => {
    if (!o.isMesh || !['buildings', 'props', 'plugs', 'spill', 'marquee'].includes(o.name)) return;
    const g = o.geometry, P = g.attributes.position, I = g.index;
    if (!P || !P.array.length || !I || !I.array.length) return;
    o.updateMatrixWorld(true);
    const inside = new Uint8Array(P.count);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
      if (v.y < topY && rects.some(([x0, x1, z0, z1]) => v.x > x0 - e && v.x < x1 + e && v.z > z0 - e && v.z < z1 + e)) { inside[i] = 1; if (o.name === 'buildings') { maxY = Math.max(maxY, v.y); minY = Math.min(minY, v.y); if (ys.length < 400) ys.push(+v.y.toFixed(1)); } }
    }
    const a = I.array as Uint32Array; let n = 0;
    for (let t = 0; t < a.length; t += 3) if (inside[a[t]] && inside[a[t + 1]] && inside[a[t + 2]]) { a[t + 1] = a[t + 2] = a[t]; n++; }
    if (n) { I.needsUpdate = true; collapsed += n; }
  });
  // engine's procedural detail (AC units, its own fire escapes) has released its CPU arrays: hide it inside the
  // footprint (+1.6 m outward for balconies) on the GPU instead, with a clone of the prop material whose vertices
  // collapse there (positionNode also runs in the shadow pass, so no ghost shadows)
  const TSL = T.THREE.TSL; let detailHidden = 0;
  T.world.root.traverse((o: any) => {
    if (!o.isMesh || o.name !== 'detail') return;
    o.updateMatrixWorld(true);
    const ox = o.matrixWorld.elements[12], oz = o.matrixWorld.elements[14];
    const p = TSL.positionLocal, wx = p.x.add(ox), wz = p.z.add(oz);
    const inside = detailRects.map(([x0, x1, z0, z1]) => wx.greaterThan(x0).and(wx.lessThan(x1)).and(wz.greaterThan(z0)).and(wz.lessThan(z1))).reduce((acc: any, c: any) => acc.or(c));
    const mat = o.material.clone(); mat.positionNode = TSL.select(inside, TSL.vec3(0, -1e4, 0), p); o.material = mat; detailHidden++;
  });
  return { maxY, minY, collapsed, detailHidden, ys: [...new Set(ys)].sort((a, b) => a - b) };
}

async function install(id: string, lod: 0 | 1 | 2 = 0, clearGlass = false) {
  const T = W.__T74, THREE = T.THREE, TSL = THREE.TSL;
  const spec = HERO_BUILDINGS[id]; if (!spec) throw new Error(`no hero building ${id}`);
  const t0 = performance.now();
  const bb = (HERO_GROUPS[id] ?? [id]).map((pid) => HERO_BUILDINGS[pid].bbox).reduce((u, b) => [Math.min(u[0], b[0]), Math.max(u[1], b[1]), Math.min(u[2], b[2]), Math.max(u[3], b[3])]);
  const byFaces = spec.collapse === 'faces';
  const rects: Rect[] = byFaces ? faceRects(spec.faces, 0.35) : [bb as Rect];
  const detailRects: Rect[] = byFaces ? faceRects(spec.faces, 1.6) : [[bb[0] - 1.6, bb[1] + 1.6, bb[2] - 1.6, bb[3] + 1.6]];
  const { maxY, minY, collapsed, ys } = collapseShell(T, rects, 1e4, detailRects);
  console.log('[ext] shell ys', minY, maxY, JSON.stringify(ys));
  if (!Number.isFinite(maxY)) throw new Error(`${id}: shell not streamed`);
  const oy = maxY - SHELL_HEIGHT[id] + 0.15; // road + sidewalk kerb height
  // a group (e.g. the Flatiron tower + its prow shop) shares the collapse and the base height; meshes are merged per material
  const parts = (HERO_GROUPS[id] ?? [id]).map((pid) => buildHeroBuilding(HERO_BUILDINGS[pid], oy, { night: true, seed: 7, lod, bays: (f: number) => { try { return (sliceBays as (h: string, f: number) => any)(pid, f) ?? null; } catch { return null; } }, clearGlass, shadowProxy: true }));
  const holes = parts.reduce((a, p) => a + p.holes, 0);
  const st = parts.reduce((a, p) => { const s2 = p.kit.stats(); return { tris: a.tris + s2.tris, verts: a.verts + s2.verts, materials: Math.max(a.materials, s2.materials) }; }, { tris: 0, verts: 0, materials: 0 });
  const arrays: Record<string, any> = {};
  for (const p of parts) for (const [key, a] of Object.entries(p.kit.finish()) as [string, any][]) {
    const b = arrays[key]; if (!b) { arrays[key] = a; continue; }
    const vc = b.position.length / 3, cat = (x: Float32Array, y: Float32Array) => { const o = new Float32Array(x.length + y.length); o.set(x); o.set(y, x.length); return o; };
    const idx = new Uint32Array(b.index.length + a.index.length); idx.set(b.index); for (let i = 0; i < a.index.length; i++) idx[b.index.length + i] = a.index[i] + vc;
    arrays[key] = { position: cat(b.position, a.position), normal: cat(b.normal, a.normal), uv: cat(b.uv, a.uv), color: cat(b.color, a.color), index: idx };
  }
  const group = new THREE.Group(); group.name = `exteriors_${id}`;
  const lampE = T.world.propMat.emissiveNode ?? TSL.vec3(0); // vertexColor · E / π (lampLight.applyLampLight on the prop material)
  const lightsOn = T.lampUniforms.on;
  const texBytes: Record<string, number> = {};
  const tex = async (base: string) => {
    const t = await T.loadTexture(base);
    try { const m = await (await fetch(`${base}.json`)).json(); const tier = Math.max(...m.tiers.filter((x: number) => x <= 2048)); texBytes[base] = m.gpuBytes[tier] ?? 0; } catch { /* no meta */ }
    return t;
  };
  for (const [key, a] of Object.entries(arrays) as [MatKey, any][]) {
    const def = EXT_MATS[key];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(a.color, 3));
    g.setIndex(new THREE.BufferAttribute(a.index, 1));
    g.computeBoundingSphere();
    const maps = def.png ? { albedo: await (async () => { const t = await new THREE.TextureLoader().loadAsync(def.png!); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })(), normal: null, orm: null } : def.set ? await (async () => { const [albedo, normal, orm] = await Promise.all([tex(`${def.set}/albedo`), tex(`${def.set}/normal`), tex(`${def.set}/orm`)]); return { albedo, normal, orm }; })() : null;
    const m = buildExtMaterial(THREE, def, maps, { lampE, lightsOn, simpleGlass: lod === 2 });
    if (key === 'shadow') { (m as any).colorWrite = false; (m as any).depthWrite = false; }
    const mesh = new THREE.Mesh(g, m); mesh.name = `ext_${key}`; mesh.castShadow = key === 'shadow' || key === 'iron'; // the proxy casts for the masonry; fire-escape ironwork keeps its own shadow if (key === 'streak' || key === 'lettering') mesh.renderOrder = 3; mesh.receiveShadow = true;
    group.add(mesh);
  }
  T.scene.add(group);
  const out = { id, lod, oy: +oy.toFixed(2), shellTrisCollapsed: collapsed, holes, ...st, draws: group.children.length, texMB: +(Object.values(texBytes).reduce((a, b) => a + b, 0) / 1048576).toFixed(1), ms: Math.round(performance.now() - t0) };
  console.log('[ext] installed', JSON.stringify(out));
  return out;
}

/** Road dressing over the slice (gutters, patches, trenches, Broadway tram scars, manholes), every tier. */
async function installRoad(lod: 0 | 1 | 2 = 0) {
  const T = W.__T74, THREE = T.THREE, TSL = THREE.TSL, t0 = performance.now();
  await loadTerrain('data/terrain.bin');
  const streets = (await (await fetch('data/streets.json')).json()) as Street[];
  const kit = buildRoadDressing(streets, heightAt, [-130, 175, -135, 75]);
  const walk = buildSidewalkDressing(streets, heightAt, [-130, 175, -135, 75]);
  const arrays = { ...kit.finish(), ...walk.finish() }, st0 = kit.stats(), st1 = walk.stats(), st = { tris: st0.tris + st1.tris, verts: st0.verts + st1.verts, materials: st0.materials + st1.materials };
  const lampE = T.world.propMat.emissiveNode ?? TSL.vec3(0), lightsOn = T.lampUniforms.on;
  const group = new THREE.Group(); group.name = 'exteriors_road';
  for (const [key, a] of Object.entries(arrays) as [MatKey, any][]) {
    if (lod === 2 && (key === 'roadgrime' || key === 'walkgrime')) continue;
    const g = new THREE.BufferGeometry();
    for (const [n, sz] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) g.setAttribute(n, new THREE.BufferAttribute(a[n], sz));
    g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.computeBoundingSphere();
    const def = EXT_MATS[key];
    const maps = def.set ? { albedo: await T.loadTexture(`${def.set}/albedo`), normal: await T.loadTexture(`${def.set}/normal`), orm: await T.loadTexture(`${def.set}/orm`) } : null; // roadpatch: the photoscan
    const mesh = new THREE.Mesh(g, buildExtMaterial(THREE, def, maps, { lampE, lightsOn })); mesh.name = `ext_${key}`; mesh.receiveShadow = true; mesh.renderOrder = 2;
    if (key === 'vault') { (mesh.material as any).polygonOffset = true; (mesh.material as any).polygonOffsetFactor = -4; (mesh.material as any).polygonOffsetUnits = -4; }
    group.add(mesh);
  }
  T.scene.add(group);
  const out = { road: true, ...st, draws: group.children.length, ms: Math.round(performance.now() - t0) };
  console.log('[ext] road', JSON.stringify(out));
  return out;
}

/** Slice street props (newsstand kiosks, hydrants, wire baskets, mailboxes) at their furniture.json positions; engine's
 *  simple instanced boxes of those types are zero-scaled inside the slice every frame (board only). */
async function installProps(lod: 0 | 1 | 2 = 0) {
  const T = W.__T74, THREE = T.THREE, TSL = THREE.TSL, t0 = performance.now();
  await loadTerrain('data/terrain.bin');
  const items = (await (await fetch('data/furniture.json')).json()).items as [string, number, number, number][];
  const bbox: [number, number, number, number] = [-130, 175, -135, 75];
  // engine's hook cuts the BMT wells out of the sidewalk (7b): drop the stand-in plate over them, or it lids the stair
  if (T.world?.heroes) setSubwayCut(true);
  const { kit, count } = buildSliceProps(items, heightAt, bbox, lod);
  const arrays = kit.finish(), st = kit.stats();
  const lampE = T.world.propMat.emissiveNode ?? TSL.vec3(0), lightsOn = T.lampUniforms.on;
  const group = new THREE.Group(); group.name = 'exteriors_props';
  const tex = (base: string) => T.loadTexture(base);
  for (const [key, a] of Object.entries(arrays) as [MatKey, any][]) {
    const def = EXT_MATS[key];
    const g = new THREE.BufferGeometry();
    for (const [n, sz] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) g.setAttribute(n, new THREE.BufferAttribute(a[n], sz));
    g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.computeBoundingSphere();
    const maps = def.png ? { albedo: await (async () => { const t = await new THREE.TextureLoader().loadAsync(def.png!); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })(), normal: null, orm: null } : def.set ? { albedo: await tex(`${def.set}/albedo`), normal: await tex(`${def.set}/normal`), orm: await tex(`${def.set}/orm`) } : null;
    const mesh = new THREE.Mesh(g, buildExtMaterial(THREE, def, maps, { lampE, lightsOn })); mesh.name = `ext_${key}`; mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
  }
  T.scene.add(group);
  const types = new Set(['newsstand', 'hydrant', 'trash', 'mailbox', 'meter', 'callbox', 'payphone', 'busstop']), zero = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), p = new THREE.Vector3();
  T.scene.traverse((o: any) => {
    if (!o.isInstancedMesh || !types.has(o.name)) return;
    o.onBeforeRender = () => { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (p.x > bbox[0] && p.x < bbox[1] && p.z > bbox[2] && p.z < bbox[3]) o.setMatrixAt(i, zero); } o.instanceMatrix.needsUpdate = true; };
  });
  const out = { props: count, ...st, draws: group.children.length, ms: Math.round(performance.now() - t0) };
  console.log('[ext] props', JSON.stringify(out));
  return out;
}

W.__EXT = { install, installRoad, installProps };
