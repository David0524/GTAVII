/** The Library's terrace as collision boxes, from the numbers it is drawn with: npx tsx tools/exteriors/north_terrace.ts > docs/exteriors/library_terrace.json */
import fs from 'node:fs'; import { LIBRARY, terraceSolids } from '../../src/world/exteriors/midtown42/library'; import { heightAt, loadTerrain } from '../../src/shared/terrain';
const real = globalThis.fetch; globalThis.fetch = (async (u: string) => (String(u).startsWith('file:') ? new Response(fs.readFileSync(new URL(u))) : real(u))) as typeof fetch;
await loadTerrain(new URL('../../public/data/terrain.bin', import.meta.url).href);
const base = LIBRARY.seat!.reduce((n, [x, z]) => n + heightAt(x, z), 0) / LIBRARY.seat!.length + 0.15 /* the kerb, as heroBase.ts */, f = (v: number) => +v.toFixed(3);
const boxes = terraceSolids().map((b) => ({ name: b.name, min: [f(Math.min(...b.x)), f(base + b.y[0]), f(Math.min(...b.z))], max: [f(Math.max(...b.x)), f(base + b.y[1]), f(Math.max(...b.z))], ...(b.walk ? { walk: true } : {}) }));
const note = `Building 5110. World metres, axis-aligned, y up. 'walk': the top is ground for the player and the crowd. The terrace and the 8 step boxes make 9 risers of 15 cm, each tread 40 cm deep; as one ramp instead: from x ${f(-52 + 3.6)}, y ${f(base)} up to x -52, y ${f(base + 1.35)}. When it is solid, set TERRACE_SOLID in src/world/exteriors/midtown42/library.ts to true.`;
console.log(`{\n "note": ${JSON.stringify(note)},\n "base": ${f(base)},\n "boxes": [\n  ${boxes.map((b) => JSON.stringify(b)).join(',\n  ')}\n ]\n}`);
