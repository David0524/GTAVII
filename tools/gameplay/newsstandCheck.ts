/**
 * Does every newsstand leave the sidewalk open? The one at 37th & Seventh stood across it: two streams of people met in the 0.8 m by the kerb and none
 * gave way, and the man to follow in mission 4 stood there for good. Measured on the game's own street: from each side of the stand to the nearest wall
 * or kerb. A stand is in the way when, across either direction of walking, neither side leaves `NEED` metres.
 *   node --import tsx tools/gameplay/newsstandCheck.ts [write]     write: turns them along the kerb, front to the walkers, 0.5 m from it, where that
 *   leaves the room, and takes the others out of public/data/furniture.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three/webgpu';
const W = process.cwd(), imp = (f: string) => import(pathToFileURL(path.join(W, f)).href), read = (f: string) => JSON.parse(fs.readFileSync(path.join(W, f), 'utf8'));
const bin = (f: string) => { const b = fs.readFileSync(path.join(W, 'public/data', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const { Physics } = await imp('src/physics/Physics.ts'), { readChunk } = await imp('src/shared/chunkFormat.ts'), { buildChunk } = await imp('src/world/meshBuilder.ts'), { setTerrainData, heightAt } = await imp('src/shared/terrain.ts');
const { setOpeningsIndex, edgeOpenings, unitDoorNear, unitFloorsIn } = await imp('src/world/openings.ts'), { decodeIndex } = await imp('src/interiors/indexFormat.ts');
const SIZE: number = read('public/data/world.json').chunkSize, NEED = 1.6, WIDE = 1.35, DEEP = 0.95;
setTerrainData(bin('terrain.bin')); setOpeningsIndex(decodeIndex(read('public/data/interiors/index.json'), () => undefined).buildings);
const geo = (m: { position: Float32Array; index: Uint32Array }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); g.setIndex(new THREE.BufferAttribute(m.index, 1)); return g; };
const F = read('public/data/furniture.json'), stands = F.items.filter((q: [string]) => q[0] === 'newsstand') as [string, number, number, number][]; const bad: [string, number, number, number][] = []; let turned = 0;
for (const s of stands) {
  const [, x, z, yaw] = s, ph = await Physics.create(); ph.radius = 40;
  for (let i = Math.floor((x - 20) / SIZE); i <= Math.floor((x + 20) / SIZE); i++) for (let j = Math.floor((z - 20) / SIZE); j <= Math.floor((z + 20) / SIZE); j++) {
    const key = `${i}_${j}`; if (!fs.existsSync(path.join(W, `public/data/chunks/${key}.bin`))) continue;
    const ox = (i + 0.5) * SIZE, oz = (j + 0.5) * SIZE, m = buildChunk(readChunk(bin(`chunks/${key}.bin`)), SIZE, (a: number, b: number) => heightAt(ox + a, oz + b), ox, { oz, openings: edgeOpenings, doorNear: unitDoorNear, floors: unitFloorsIn });
    ph.addChunk({ key, ox, oz, parts: [m.buildings, m.ground].filter((p: { index: Uint32Array }) => p.index.length).map(geo) });
  }
  ph.sync(x, z, SIZE, 1e3); for (let k = 0; k < 5000 && !ph.readyAround(x, z, SIZE, 35); k++) ph.pump(1000); ph.world.step();
  const down = (a: number, b: number) => { const h = heightAt(a, b) + 2, d = ph.ray(a, h, b, 0, -1, 0, 4); return d === null ? null : h - d; };
  /** metres of level sidewalk from the stand's side outwards */
  const gap = (dx: number, dz: number, half: number) => { let y = down(x + dx * half, z + dz * half) ?? down(x, z); if (y === null) return 0; const wall = ph.ray(x + dx * half * 0.2, y + 1, z + dz * half * 0.2, dx, 0, dz, half + 4); const max = Math.min(4, wall === null ? 4 : wall + half * 0.2 - half); for (let r = 0.05; r < max; r += 0.05) { const h = down(x + dx * (half + r), z + dz * (half + r)); if (h === null || Math.abs(h - y) > 0.07) return r; y = h; } return Math.max(0, max); };
  const c = Math.cos(yaw), n = Math.sin(yaw), a = [gap(c, -n, WIDE), gap(-c, n, WIDE)], b = [gap(n, c, DEEP), gap(-n, -c, DEEP)], shut = Math.max(...a) < NEED || Math.max(...b) < NEED;
  if (shut) { bad.push(s); console.log(`${x}, ${z}: at its ends ${a.map((v) => v.toFixed(1)).join(' and ')} m, front and back ${b.map((v) => v.toFixed(1)).join(' and ')} m`);
    // the kerb is at the end where the ground drops first (the pipeline sets them 0.6 m from it)
    const k = a[0] > 0.3 && a[0] <= 1 ? 1 : a[1] > 0.3 && a[1] <= 1 ? -1 : 0, far = k === 1 ? a[1] : a[0], room = k ? (k === 1 ? a[0] : a[1]) + far + 2 * WIDE - 2 * DEEP - 0.5 : 0;
    if (process.argv[2] === 'write' && room >= NEED) { const q = WIDE + (k === 1 ? a[0] : a[1]) - 0.5 - DEEP; s[1] = +(x + c * k * q).toFixed(2); s[2] = +(z - n * k * q).toFixed(2); s[3] = +Math.atan2(-c * k, n * k).toFixed(3); bad.pop(); turned++; } }
  ph.world.free();
}
console.log(`\n${stands.length} newsstands, ${bad.length} in the way`);
if (process.argv[2] === 'write') { F.items = F.items.filter((q: unknown) => !bad.includes(q as never)); fs.writeFileSync(path.join(W, 'public/data/furniture.json'), JSON.stringify(F)); console.log(`${turned} turned along the kerb, ${bad.length} taken out of public/data/furniture.json`); }
process.exit(0);
