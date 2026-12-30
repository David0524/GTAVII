/** Every camera key of a scene that plays in a room, against the room as it is built now: a lens outside all of its cells sees no room at all (the runtime
 *  draws a room only from inside, or through its street door). Headless:  npx tsx tools/ui/lensInRoom.ts [cutscene id] */
import fs from 'node:fs'; import * as THREE from 'three/webgpu';
import { decodeIndex } from '../../src/interiors/indexFormat'; import { buildInterior } from '../../src/interiors/build'; import { HERO_CHILDREN } from '../../src/interiors/heroChildren'; import { outlineOf } from './footprints';
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), idx = decodeIndex(read('public/data/interiors/index.json'), () => undefined) as any, only = process.argv[1]?.endsWith('lensInRoom.ts') ? process.argv[2] : undefined;
const D = 'content/cutscenes/layout', units = new Map<string, any>(); for (const b of idx.buildings) for (const u of b.units) units.set(u.id, { b, u });
let seen = 0;
/** scene, shot, which way out of the room (m) */
export const outside: { scene: string; shot: string; what: string; m: number; cell: string }[] = [];
for (const f of fs.readdirSync(D).filter((q) => q.endsWith('.layout.json') && (!only || q.startsWith(only)))) {
  const L = read(`${D}/${f}`); if (!L.interior) continue; const e = units.get((HERO_CHILDREN as Record<string, string>)[L.interior] ?? L.interior); if (!e) { outside.push({ scene: L.id, shot: '', what: `no such room: ${L.interior}`, m: 1e9, cell: '' }); continue; }
  const B = buildInterior({ unit: e.u, building: e.b, quality: 'low', ring: outlineOf(e.b.id) /* as the game builds it: without the house's outline room 1112 stood 21 m down the corridor, and M2's film was moved after it, out of the room */, street: '', noBake: true } as never) as any, F = B.frame, cells = B.cells.filter((c: any) => !c.variant);
  const inv = new THREE.Matrix4().makeBasis(new THREE.Vector3(F.ux, 0, F.uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(F.nx, 0, F.nz)).setPosition(F.ox, F.oy ?? e.u.y, F.oz).invert();
  const look = (id: string, what: string, x: number, y: number, z: number, slack: number) => {
    seen++; const p = new THREE.Vector3(x, y, z).applyMatrix4(inv), out = (c: any) => Math.max(...[0, 1, 2].map((i) => Math.max(c.box[i] - p.getComponent(i), p.getComponent(i) - c.box[i + 3])));
    const near = cells.map((c: any) => ({ n: c.name, d: out(c) })).sort((a: any, b: any) => a.d - b.d)[0]; if (near.d > slack) outside.push({ scene: L.id, shot: id, what, m: near.d, cell: near.n });
  };
  for (const [id, s] of Object.entries(L.shots) as [string, any][]) {
    for (const k of s.camera?.keys ?? []) if (k.pos && (k.pos[0] || k.pos[1] || k.pos[2])) look(id, `lens@${k.t}`, k.pos[0], k.pos[1], k.pos[2], 0.05);
    for (const [who, a] of Object.entries(s.actors ?? {}) as [string, any][]) for (const k of a.keys ?? []) if (k.y !== undefined) look(id, `${who}@${k.t}`, k.x, k.y + 0.9, k.z, 0.3);
  }
}
if (process.argv[1]?.endsWith('lensInRoom.ts')) { for (const o of outside) console.log(`${o.scene} ${o.shot} ${o.what}: ${o.m.toFixed(2)} m outside ${o.cell}`); console.log(`${seen} places of lenses and people in rooms, ${outside.length} outside`); }
