/**
 * Does a wall of the building itself stand in a story room? The chunk's own building meshes, cut as the game cuts them, as colliders, and through each
 * room of the story a grid of short level rays at knee and chest height, half a metre from the walls. sceneCheck and fightCheck know the room's own
 * boxes and the neighbours', not this. (Interiors, 24 Dec: half the Shamrock was cut off, and ten more rooms had such walls.)
 *   node --import tsx tools/gameplay/shellCheck.ts [json file]     ends with an error if a room has one
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ringOf } from './ringOf';
import * as THREE from 'three/webgpu';
const W = process.cwd(), imp = (f: string) => import(pathToFileURL(path.join(W, f)).href), read = (f: string) => fs.readFileSync(path.join(W, f), 'utf8'), bin = (f: string) => { const b = fs.readFileSync(path.join(W, 'public/data', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const { Physics } = await imp('src/physics/Physics.ts'), { readChunk } = await imp('src/shared/chunkFormat.ts'), { buildChunk } = await imp('src/world/meshBuilder.ts'), { setTerrainData, heightAt } = await imp('src/shared/terrain.ts');
const { setOpeningsIndex, edgeOpenings, unitDoorNear, unitFloorsIn } = await imp('src/world/openings.ts'), { decodeIndex } = await imp('src/interiors/indexFormat.ts'), { buildInterior } = await imp('src/interiors/build.ts'), { HERO_CHILDREN } = await imp('src/interiors/heroChildren.ts');
interface Unit { id: string; ox: number; oz: number; y: number; ux: number; uz: number; nx: number; nz: number }
setTerrainData(bin('terrain.bin')); const idx = decodeIndex(JSON.parse(read('public/data/interiors/index.json')), () => undefined); setOpeningsIndex(idx.buildings);
// interiors' cuts where a story room runs through a wall, as openings.ts loads them in the game
if (fs.existsSync(path.join(W, 'public/data/interiors/cuts.json')) && fs.existsSync(path.join(W, 'src/interiors/wallCuts.ts'))) { const w = await imp('src/interiors/wallCuts.ts'); w.setWallCuts(JSON.parse(read('public/data/interiors/cuts.json'))); }
const SIZE = JSON.parse(read('public/data/world.json')).chunkSize as number;
const units = new Map<string, { b: unknown; u: Unit }>(); for (const b of idx.buildings) for (const u of b.units) units.set(u.id, { b, u });
const said = ['missions', 'side'].flatMap((d) => fs.readdirSync(path.join(W, 'content', d)).filter((f) => f.endsWith('.json')).map((f) => read(`content/${d}/${f}`))).join(' '), ids = [...new Set((said.match(/interior\.[a-z0-9_]+/g) ?? []).map((q) => (HERO_CHILDREN as Record<string, string>)[q] ?? q))].filter((q) => units.has(q)).sort();
const physics = await Physics.create(); physics.radius = 130; const have = new Set<string>(), geo = (m: { position: Float32Array; index: Uint32Array }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); g.setIndex(new THREE.BufferAttribute(m.index, 1)); return g; };
function city(x: number, z: number) {
  for (let i = Math.floor((x - 130) / SIZE); i <= Math.floor((x + 130) / SIZE); i++) for (let j = Math.floor((z - 130) / SIZE); j <= Math.floor((z + 130) / SIZE); j++) { const key = `${i}_${j}`; if (have.has(key) || !fs.existsSync(path.join(W, `public/data/chunks/${key}.bin`))) continue; have.add(key);
    const ox = (i + 0.5) * SIZE, oz = (j + 0.5) * SIZE, m = buildChunk(readChunk(bin(`chunks/${key}.bin`)), SIZE, (a: number, b: number) => heightAt(ox + a, oz + b), ox, { oz, openings: edgeOpenings, doorNear: unitDoorNear, floors: unitFloorsIn }); physics.addChunk({ key, ox, oz, parts: [m.buildings].filter((p) => p.index.length).map(geo) }); }
  physics.sync(x, z, SIZE, 1e3); for (let k = 0; k < 9000 && !physics.readyAround(x, z, SIZE, 125); k++) physics.pump(1000); physics.world.step();
}
const out: { room: string; cell: string; hits: number; at: string }[] = []; let rays = 0;
for (const id of ids) { const e = units.get(id)!, u = e.u; city(u.ox, u.oz); const B = buildInterior({ unit: u, building: e.b, quality: 'low', ring: ringOf(e.b), street: '', noBake: true }) as { cells: { name: string; variant?: unknown; outdoor?: boolean; box: number[] }[] };
  const world = (x: number, z: number) => [u.ox + u.ux * x + u.nx * z, u.oz + u.uz * x + u.nz * z];
  for (const c of B.cells) { if (c.variant || c.outdoor || c.box[3] - c.box[0] < 1.4 || c.box[5] - c.box[2] < 1.4) continue; let hits = 0, at = '';
    for (const [a, b] of [[1, 0], [0, 1]]) for (let x = c.box[0] + 0.5; x + a * 0.5 <= c.box[3] - 0.5 + 1e-6; x += 0.5) for (let z = c.box[2] + 0.5; z + b * 0.5 <= c.box[5] - 0.5 + 1e-6; z += 0.5) for (const h of [0.5, 1.3]) { const p = world(x, z), q = world(x + a * 0.5, z + b * 0.5), y = u.y + c.box[1] + h; rays++; if (physics.ray(p[0], y, p[1], (q[0] - p[0]) / 0.5, 0, (q[1] - p[1]) / 0.5, 0.5) !== null) { hits++; at ||= `${x.toFixed(1)}, ${z.toFixed(1)}`; } }
    if (hits) out.push({ room: id, cell: c.name, hits, at }); } }
for (const o of out) console.log(`${o.room} / ${o.cell}: ${o.hits} crossings of a building wall, first at ${o.at}`);
console.log(`\n${ids.length} story rooms, ${rays} rays: ${out.length ? `${new Set(out.map((o) => o.room)).size} rooms with a building wall in them` : 'no building wall in any'}`);
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); process.exit(out.length ? 1 : 0);
