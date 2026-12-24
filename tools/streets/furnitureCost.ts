/** Triangles and draws of the street furniture at a crossing, High with and without its near step, Low and Ultra:  npx tsx tools/streets/furnitureCost.ts [x,z ...] */
import fs from 'node:fs'; import * as THREE from 'three/webgpu'; import { StreetFurniture } from '../../src/world/StreetFurniture';
const at = (process.argv.slice(2).length ? process.argv.slice(2) : ['-29,-42', '-560,-436', '-600,-1500', '-300,-820']).map((q) => q.split(',').map(Number)), J = (f: string) => JSON.parse(fs.readFileSync(`public/data/${f}.json`, 'utf8'));
const mat = (k: string) => { const m = new THREE.MeshStandardMaterial(); m.name = k; return m; };
for (const [name, tier, lod, close] of [['High, before (nearprops=0)', 'high', 1, 0], ['High, now (12 m)', 'high', 1, 12], ['Low', 'low', 2, undefined], ['Ultra', 'ultra', 0, undefined]] as const) {
  const F = new StreetFurniture({ name: tier } as never) as any; F.data = J('furniture'); for (const f of ['curbtrash', 'shopwork', 'busstops']) F.data.items.push(...J(f));
  await F.useKits({ lod, close, material: async (k: string) => mat(k), materialWith: async (k: string) => mat(k) });
  for (const [x, z] of at) { F.setTime(840); F.redo(); F.update(1, new THREE.Vector3(x, 1.7, z)); let tris = 0, draws = 0; const by: string[] = [];
    for (const p of F.pools.values()) { let t = 0; for (let i = 0; i < p.n; i++) t += p.mesh.getGeometryRangeAt(p.mesh.getGeometryIdAt(i)).indexCount / 3; if (t) { draws++; by.push(`${p.mesh.name.slice(10)} ${t}`); } tris += t; }
    for (const m of F.farSet.meshes) { const g = m.geometry as THREE.InstancedBufferGeometry; if (g.instanceCount) { draws++; tris += g.instanceCount * (g.getAttribute("position").count / 3); } }
    let cast = 0; for (let i = 0; i < F.caster.n; i++) cast += F.caster.mesh.getGeometryRangeAt(F.caster.mesh.getGeometryIdAt(i)).indexCount / 3;
    console.log(`${name.padEnd(28)} ${x},${z}: ${Math.round(tris)} tris, ${draws} draws; shadow caster ${Math.round(cast)} tris   near: ${by.join(', ')}`); }
}
process.exit();
