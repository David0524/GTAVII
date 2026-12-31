/** The Garden's lit lobby and marquees as glowing rectangles for the light bake: npx tsx tools/exteriors/gardenGlow.ts > tools/gi/glows/garden.json
 *  Same numbers as src/world/exteriors/herald/garden.ts; run it again when those change. */
import fs from 'node:fs';
import { heightAt, loadTerrain } from '../../src/shared/terrain';
import { DRUM, GARDEN, over } from '../../src/world/exteriors/herald/garden';

type V3 = [number, number, number];
const file = fs.readFileSync('public/data/terrain.bin'); await loadTerrain(`data:application/octet-stream;base64,${file.toString('base64')}`);
// the level the game seats it at (engine's heroBase.ts: the mean ground under its seat, one 0.15 m curb up)
const seat = GARDEN.seat!, oy = seat.reduce((a, p) => a + heightAt(p[0], p[1]), 0) / seat.length + 0.15, out: { x: number; y: number; z: number; u: V3; v: V3; n: V3; rgb: V3 }[] = [], r3 = (v: number) => Math.round(v * 1000) / 1000 + 0;
const add = (c: V3, u: V3, v: V3, n: V3, rgb: V3) => out.push({ x: r3(c[0]), y: r3(c[1]), z: r3(c[2]), u: u.map((q) => Math.round(q * 1e5) / 1e5 + 0) as V3, v: v.map(r3) as V3, n: n.map((q) => Math.round(q * 1e6) / 1e6 + 0) as V3, rgb });
// the lobby glass, 0.6 to 5.26 m up and 0.7 m behind the drum's face: 24 flat pieces, 10 cm or more outside it, none where a building touches the drum
const N = 24, A = DRUM.r - 0.55, half = A * Math.tan(Math.PI / N);
for (let i = 0; i < N; i++) {
  const a = ((i + 0.5) / N) * Math.PI * 2, n: V3 = [Math.cos(a), 0, Math.sin(a)], t: V3 = [-n[2], 0, n[0]];
  // the open part of this piece, found in steps of a twentieth
  const open = Array.from({ length: 20 }, (_, k) => { const s = ((k + 0.5) / 10 - 1) * half, R = A + 1.15; return !over(DRUM.x + n[0] * R + t[0] * s, DRUM.z + n[2] * R + t[2] * s); });
  for (let k = 0; k < 20; k++) { if (!open[k]) continue; let e = k; while (e + 1 < 20 && open[e + 1]) e++; const s0 = (k / 10 - 1) * half, s1 = ((e + 1) / 10 - 1) * half, m = (s0 + s1) / 2, w = (s1 - s0) / 2; if (w > 0.5) add([DRUM.x + n[0] * A + t[0] * m, oy + 2.93, DRUM.z + n[2] * A + t[2] * m], [t[0] * w, 0, t[2] * w], [0, 2.33, 0], n, [0.85, 0.92, 1]); k = e; }
}
// the bulbs under each marquee, 5.2 m deep and 18 m long
const h = 9 / DRUM.r, L = 2 * DRUM.r * Math.sin(h), D = DRUM.r * Math.cos(h);
for (const sd of [-1, 1]) { const g = heightAt(DRUM.x, DRUM.z + sd * (D + 5.7)), a = 3.9 + Math.max(0, g + 0.15 - oy + 3.1 - 3.9); add([DRUM.x, oy + a - 0.115, DRUM.z + sd * (D + 2.6)], [L / 2, 0, 0], [0, 0, 2.6], [0, -1, 0], [2, 1.4, 0.8]); }
console.log('[\n' + out.map((q) => '  ' + JSON.stringify(q)).join(',\n') + '\n]');
