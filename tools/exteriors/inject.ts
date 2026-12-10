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
import { HERO_BUILDINGS, SHELL_HEIGHT } from '../../src/world/exteriors/buildings';
import { EXT_MATS } from '../../src/world/exteriors/materials';
import type { MatKey } from '../../src/world/exteriors/kit';

/* eslint-disable @typescript-eslint/no-explicit-any */
const W = window as any;

function collapseShell(T: any, bbox: number[], topY: number) {
  const [x0, x1, z0, z1] = bbox, e = 0.06; let maxY = -Infinity, minY = Infinity, collapsed = 0; const ys: number[] = [];
  const v = new T.THREE.Vector3();
  T.world.root.traverse((o: any) => {
    if (!o.isMesh || !['buildings', 'props', 'plugs', 'spill', 'marquee'].includes(o.name)) return;
    const g = o.geometry, P = g.attributes.position, I = g.index;
    if (!P || !P.array.length || !I || !I.array.length) return;
    o.updateMatrixWorld(true);
    const inside = new Uint8Array(P.count);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
      if (v.x > x0 - e && v.x < x1 + e && v.z > z0 - e && v.z < z1 + e && v.y < topY) { inside[i] = 1; if (o.name === 'buildings') { maxY = Math.max(maxY, v.y); minY = Math.min(minY, v.y); if (ys.length < 400) ys.push(+v.y.toFixed(1)); } }
    }
    const a = I.array as Uint32Array; let n = 0;
    for (let t = 0; t < a.length; t += 3) if (inside[a[t]] && inside[a[t + 1]] && inside[a[t + 2]]) { a[t + 1] = a[t + 2] = a[t]; n++; }
    if (n) { I.needsUpdate = true; collapsed += n; }
  });
  return { maxY, minY, collapsed, ys: [...new Set(ys)].sort((a, b) => a - b) };
}

async function install(id: string) {
  const T = W.__T74, THREE = T.THREE, TSL = THREE.TSL;
  const spec = HERO_BUILDINGS[id]; if (!spec) throw new Error(`no hero building ${id}`);
  const t0 = performance.now();
  const { maxY, minY, collapsed, ys } = collapseShell(T, spec.bbox, 1e4);
  console.log('[ext] shell ys', minY, maxY, JSON.stringify(ys));
  if (!Number.isFinite(maxY)) throw new Error(`${id}: shell not streamed`);
  const oy = maxY - SHELL_HEIGHT[id] + 0.15; // road + sidewalk kerb height
  const { kit, holes } = buildHeroBuilding(spec, oy, { night: true, seed: 7 });
  const arrays = kit.finish(), st = kit.stats();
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
    const m = new THREE.MeshStandardNodeMaterial({ side: def.doubleSide ? THREE.DoubleSide : THREE.FrontSide });
    const vc = TSL.vertexColor();
    let albedo: any;
    if (def.set) {
      const [ca, cn, co] = await Promise.all([tex(`${def.set}/albedo`), tex(`${def.set}/normal`), tex(`${def.set}/orm`)]);
      const uvT = TSL.uv().div(def.tile);
      const tint = def.tint ?? [1, 1, 1];
      albedo = TSL.texture(ca, uvT).rgb.mul(TSL.vec3(...tint));
      const orm = TSL.texture(co, uvT);
      m.colorNode = albedo.mul(vc);
      m.normalNode = TSL.normalMap(TSL.texture(cn, uvT), TSL.vec2(def.normalScale ?? 1, def.normalScale ?? 1));
      m.roughnessNode = def.roughness !== undefined ? TSL.float(def.roughness) : TSL.clamp(orm.g.mul(def.roughMul ?? 1), 0.05, 1);
      m.metalnessNode = TSL.float(def.metalness ?? 0).max(orm.b);
      m.aoNode = orm.r;
      m.emissiveNode = albedo.mul(lampE);
    } else {
      albedo = TSL.vec3(...(def.color ?? [0.5, 0.5, 0.5]));
      m.roughnessNode = TSL.float(def.roughness ?? 0.6); m.metalnessNode = TSL.float(def.metalness ?? 0);
      if (def.litEmissive) {
        // glass: vertex colour is a lit flag; a lit room glows warm once the street lights come on, with a little
        // falloff toward the sash so it doesn't read as a flat card
        m.colorNode = albedo;
        m.emissiveNode = TSL.vec3(...def.litEmissive).mul(vc.r).mul(lightsOn).mul(1.6).add(albedo.mul(lampE));
      } else { m.colorNode = albedo.mul(vc); m.emissiveNode = albedo.mul(lampE); }
    }
    const mesh = new THREE.Mesh(g, m); mesh.name = `ext_${key}`; mesh.castShadow = key !== 'glass' && key !== 'shopglass'; mesh.receiveShadow = true;
    group.add(mesh);
  }
  T.scene.add(group);
  const out = { id, oy: +oy.toFixed(2), shellTrisCollapsed: collapsed, holes, ...st, draws: group.children.length, texMB: +(Object.values(texBytes).reduce((a, b) => a + b, 0) / 1048576).toFixed(1), ms: Math.round(performance.now() - t0) };
  console.log('[ext] installed', JSON.stringify(out));
  return out;
}

W.__EXT = { install };
