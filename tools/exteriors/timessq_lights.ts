/** The lit signs of Times Square (exteriors/timessq; those still in midtown42/square.ts are in north_lights.ts's list) as rectangles for the light bake: npx tsx tools/exteriors/timessq_lights.ts
 *  { x, y, z, u, v, n, rgb } in world metres; made by building the signs, so it always matches what is drawn. */
import fs from 'node:fs'; import { signLights } from '../../src/world/exteriors/timessq'; import { heightAt, loadTerrain } from '../../src/shared/terrain';
const real = globalThis.fetch; globalThis.fetch = (async (u: string) => (String(u).startsWith('file:') ? new Response(fs.readFileSync(new URL(u))) : real(u))) as typeof fetch;
await loadTerrain(new URL('../../public/data/terrain.bin', import.meta.url).href);
const list = signLights((h) => h.seat!.reduce((n, [x, z]) => n + heightAt(x, z), 0) / h.seat!.length + 0.15 /* the kerb, as heroBase.ts */), f = (v: number) => +v.toFixed(3);
for (const [i, q] of list.entries()) { const dot = (a: number[], b: number[]) => Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]); if (dot(q.u, q.n) > 0.01 || dot(q.v, q.n) > 0.01) throw new Error(`light ${i} at ${q.x}, ${q.y}, ${q.z}: its sides must lie across the way it shines`); }
const text = JSON.stringify(list.map((q) => ({ x: f(q.x), y: f(q.y), z: f(q.z), u: q.u.map(f), v: q.v.map(f), n: q.n.map(f), rgb: q.rgb.map(f), ...(q.flood ? { flood: true } : {}) })), null, 1) + '\n';
fs.mkdirSync('tools/gi/glows', { recursive: true }); fs.writeFileSync('tools/gi/glows/timessq.json', text); console.log(list.length, 'lit rectangles -> tools/gi/glows/timessq.json'); // (the bake reads every file in that folder)
