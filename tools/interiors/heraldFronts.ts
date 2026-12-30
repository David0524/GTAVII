/**
 * The interiors' half of the Herald Square fronts (claude/exteriors-herald-74). Run it in the merge that brings those fronts in,
 * on whichever branch's index is there; not before, because until then the old walls have openings for what it takes out. It
 * can be run again without harm.
 *   npx tsx tools/interiors/heraldFronts.ts && npx tsx tools/interiors/clearHeroes.ts && npx tsx tools/interiors/bakeCuts.ts
 *   --rooms: only 2 to 4 (before fitBays.ts, which puts real shops behind these fronts)
 *   1. No generated shops in the buildings docs/exteriors/herald_bays.json lists: exteriors' own glass has mapped rooms there.
 *      Story rooms stay.
 *   2. Mercy's lunch counter (Mission 12) moves into Mercy's (1948): behind the middle Broadway entrance, its front 1.6 m in from
 *      the wall, the back of a porch. The room itself does not change, so what is staged in it moves rigidly (MOVE below).
 *      The hotel's lobby (gen/heroes/mcalpin.ts) stands behind its own entrance.
 *   3. The old lunch counter room in the McAlpin stays open as an ordinary coffee shop.
 *   4. The ballroom follows the hotel's Seventh Avenue wall from x -590.32 to -586.70.
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../src/interiors/indexFormat';
import { decodeTerrain } from '../../src/shared/terrain';
const DATA = path.resolve(import.meta.dirname, '../../public/data'), FILE = path.join(DATA, 'interiors/index.json');
const raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex, r2 = (v: number, p = 100) => Math.round(v * p) / p;
type Unit = (number | string)[]; const units = (id: number) => (I.b.find((b) => (b as unknown[])[0] === id) as unknown[])[14] as Unit[];
const tb = fs.readFileSync(path.join(DATA, 'terrain.bin')), T = decodeTerrain(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength) as ArrayBuffer);
const heightAt = (x: number, z: number) => { const fx = Math.min(Math.max((x - T.minX) / T.cell, 0), T.nx - 1.001), fz = Math.min(Math.max((z - T.minZ) / T.cell, 0), T.nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * T.nx + i, h = T.h; return ((h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + T.nx] * (1 - a) + h[k + T.nx + 1] * a) * b) / 100; };
let off = 0;
// exteriors' own list decides: docs/exteriors/herald_bays.json, every front's building, `noShops` and the tower parts
const LIST = path.resolve(import.meta.dirname, '../../docs/exteriors/herald_bays.json');
if (!fs.existsSync(LIST)) { console.error('docs/exteriors/herald_bays.json is not here: run this in the merge that brings the Herald fronts in'); process.exit(2); }
const HB = JSON.parse(fs.readFileSync(LIST, 'utf8')) as { noShops: number[]; towerParts: Record<string, number[]>; fronts: { building: number }[] };
const here = new Set(I.b.map((b) => (b as unknown[])[0] as number)), SHOPS = [...new Set([...HB.noShops, ...Object.values(HB.towerParts).flat(), ...HB.fronts.map((f) => f.building)])].filter((id) => here.has(id));
if (!process.argv.includes('--rooms')) for (const id of SHOPS) units(id).forEach((u, k) => { if (I.kinds[u[0] as number] === 'hero' || (id === 5652 && k === 0) || (u[11] as number) & GONE) return; u[11] = (u[11] as number) | GONE; off++; });
// ---- Mercy's, Broadway: the front runs from W 34th to W 35th; the middle entrance is halfway along it
const LUNCH = 'interior.herald_lunch_counter', A = [-372.27, -933.09], B = [-391.92, -983.66], L = Math.hypot(B[0] - A[0], B[1] - A[1]), IN = 1.6;
const u = [(A[0] - B[0]) / L, (A[1] - B[1]) / L], n = [-u[1], u[0]], door = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], back = [door[0] + n[0] * IN, door[1] + n[1] * IN];   // u along the room's front, n into the building
const old = units(5652)[0];
if (old[13] === LUNCH) {
  const W = old[4] as number, t = old[6] as number, was = { ox: old[1] as number, oz: old[2] as number, a: old[3] as number, y: old[9] as number }, now = [...old], y = heightAt(door[0] - n[0] * 0.5, door[1] - n[1] * 0.5) + 0.15 + 0.015;
  now[1] = r2(back[0] - u[0] * t); now[2] = r2(back[1] - u[1] * t); now[3] = r2(Math.atan2(u[1], u[0]), 10000); now[9] = r2(y); now[10] = I.streets.indexOf('Broadway');
  units(1948).push(now); old[0] = I.kinds.indexOf('coffee_shop'); old[13] = ''; old[5] = 15; void W;
  const da = (now[3] as number) - was.a, c = Math.cos(da), s = Math.sin(da), ox = now[1] as number, oz = now[2] as number;
  console.log(`lunch counter: door ${r2(back[0])}, ${r2(back[1])}, floor ${now[9]}`);
  console.log(`MOVE  x' = ${r2(ox, 1000)} + (x - ${was.ox}) * ${c.toFixed(6)} - (z - ${was.oz}) * ${s.toFixed(6)};  z' = ${r2(oz, 1000)} + (x - ${was.ox}) * ${s.toFixed(6)} + (z - ${was.oz}) * ${c.toFixed(6)};  y' = y + ${r2((now[9] as number) - was.y)};  heading' = heading - ${da.toFixed(5)} rad (atan2(x, z) headings)`);
}
// ---- the Hotel McAlpin's lobby behind its W 34th St doors (exteriors' herald/square.ts ENT0..ENT1: 7.88 m centered on x -273.42)
if (!units(5652).some((q) => q[13] === 'interior.mcalpin_lobby')) { units(5652).push([I.kinds.indexOf('hero'), -283.17, -893.05, -0.0014, 19.5, 29, 9.75, 1.6, 0, r2(heightAt(-273.42, -892.5) + 0.15 + 0.02), I.streets.indexOf('West 34th Street'), 4, 56521912, 'interior.mcalpin_lobby', 0, 1]); console.log('McAlpin lobby placed'); }
const ball = units(4138).find((q) => q[13] === 'interior.pennsylvania_ballroom'); if (ball && (ball[1] as number) < -588) { ball[1] = r2((ball[1] as number) + 3.62); console.log('ballroom origin x', ball[1]); }
fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : '')); console.log(`${off} generated units taken out`);
