/**
 * Whole blocks as plain data, for the Unreal version: npx tsx tools/unreal/block_sheet.ts
 * Writes docs/unreal/<place>.json (PLACES below) by building every front (the browser's finest version) and noting what is drawn: outline, height, sidewalk
 * level, materials with their real colors and areas, every word with place, size, color and make, every lit surface, marquees, doors. World meters, y up,
 * x to the east, z to the south (the game's own axes). Nothing here is measured from a photograph; the pages beside it (W42ND_BLOCK.md, EIGHTH_40TH_42ND.md) say what is known.
 */
import fs from 'node:fs'; import { buildHeroBuilding, type BuildingSpec } from '../../src/world/exteriors/facade'; import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings'; import { EXT_MATS } from '../../src/world/exteriors/materials';
import { collectLights, collectPlans, collectWords, type Word } from '../../src/world/exteriors/midtown42/theater'; import { heroBaseY } from '../../src/world/heroBase'; import { loadTerrain } from '../../src/shared/terrain';
const real = globalThis.fetch; globalThis.fetch = (async (u: string) => (String(u).startsWith('file:') ? new Response(fs.readFileSync(new URL(u))) : real(u))) as typeof fetch; await loadTerrain(new URL('../../public/data/terrain.bin', import.meta.url).href);
/** fronts from Seventh Avenue west to Eighth; parts of one house stand together */
const NORTH = [['ballyhoo'], ['house207'], ['house213'], ['twin215'], ['moon'], ['loft233'], ['inn241'], ['shop243'], ['loft245'], ['house249'], ['loft251'], ['house255'], ['low259'], ['corner660']];
const SOUTH = [['corner200'], ['dark206'], ['rotterdam'], ['screen216'], ['stone218'], ['white_base', 'signs5126', 'white_shaft', 'white_crown', 'white_top'], ['house226'], ['arcade228'], ['house234'], ['lyre'], ['loft244'], ['low250'], ['palisade'], ['low258'], ['savings_bank']];
/** looks that the browser makes in shader code: they must be made anew in Unreal, no texture file holds them */
const SHADER = new Set(['window', 'shop', 'streak', 'spill', 'pavespill', 'halo', 'clockhand', 'farwall', 'neon', 'globe', 'gate', 'walkgrime', 'awning', 'paint', 'bag']);
const f = (v: number, n = 2) => +v.toFixed(n), v3 = (v: readonly number[], n = 2) => v.map((q) => f(q, n));
/** letters set one by one become the word they spell; the under-letter of a tube goes */
function join(list: Word[]): (Word & { upright?: boolean })[] {
  const o: (Word & { upright?: boolean })[] = [], near = (a: Word, b: Word) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  for (const q of list) { const p = o[o.length - 1]; if (p && p.text === q.text && near(p, q) < 0.05) { o[o.length - 1] = q; continue; } o.push({ ...q }); }
  const r: (Word & { upright?: boolean; last?: Word; step?: number })[] = [];
  for (const q of o) { const p = r[r.length - 1], same = p && q.text.length === 1 && Math.abs(p.h - q.h) < 0.02 && p.n[0] * q.n[0] + p.n[2] * q.n[2] > 0.6, l = p?.last;
    if (same && l) { const across = Math.hypot(q.x - l.x, q.z - l.z), dy = l.y - q.y; if ((p.upright ?? true) && across < 0.12 && dy > 0.05 && dy < q.h * 4) { p.text += (p.step && dy > p.step * 1.5 ? ' ' : '') + q.text; p.step = Math.min(p.step ?? dy, dy); p.upright = true; p.y = (p.y * (p.text.length - 1) + q.y) / p.text.length; p.last = q; continue; } if (!p.upright && Math.abs(dy) < 0.02 && across < q.h * 2.2) { p.text += q.text; p.w += q.w; p.x = (p.x + q.x) / 2; p.z = (p.z + q.z) / 2; p.last = q; continue; } }
    r.push({ ...q, ...(q.text.length === 1 ? { last: q } : {}) }); }
  return r.filter((q) => q.text.length > 1).map(({ last: _l, step: _s, ...q }) => q); // (letters that go round a corner one by one: their line is noted whole beside them)
}
function sheet(ids: string[], side: string, order: number) {
  const specs = ids.map((i) => { const s = HERO_BUILDINGS[i]; if (!s) throw new Error(`no front ${i}`); return s; }), main = specs[0], words: Word[] = [], lights = specs.flatMap((s) => collectLights(() => buildHeroBuilding(s, heroBaseY(s), { night: true, seed: 7, lod: 2 }))), plans = specs.flatMap((s) => collectPlans(() => buildHeroBuilding(s, heroBaseY(s), { night: true, seed: 7, lod: 2 })));
  const mats: Record<string, { m2: number; tris: number; c: number[] }> = {};
  for (const s of specs) { let kit: ReturnType<typeof buildHeroBuilding>['kit'] | null = null; words.push(...collectWords(() => { kit = buildHeroBuilding(s, heroBaseY(s), { night: true, seed: 7, lod: 0 }).kit; })); const a = kit!.finish() as Record<string, { position: ArrayLike<number>; color: ArrayLike<number>; index: ArrayLike<number> }>;
    for (const [m, g] of Object.entries(a)) { if (m.startsWith('shadow') || m === 'relief') continue; const q = (mats[m] ??= { m2: 0, tris: 0, c: [0, 0, 0] }); for (let t = 0; t < g.index.length; t += 3) { const [i, j, l] = [g.index[t], g.index[t + 1], g.index[t + 2]], P = (n: number) => [g.position[n * 3], g.position[n * 3 + 1], g.position[n * 3 + 2]], A = P(i), B = P(j), C = P(l), u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]), ar = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; q.m2 += ar; q.tris++; for (let k = 0; k < 3; k++) q.c[k] += ar * g.color[i * 3 + k]; } } }
  const pts = main.faces.length ? main.faces.flatMap((q) => [q.a, q.b]) : main.seat!, xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]);
  return { order, side, id: main.id, parts: ids, name: main.name, address: main.address, mapId: main.gameId, x: [f(Math.min(...xs)), f(Math.max(...xs))], z: [f(Math.min(...zs)), f(Math.max(...zs))], sidewalkY: f(heroBaseY(main)), height: f(Math.max(...specs.map((s: BuildingSpec) => s.roofH ?? 0))), walls: main.faces.map((q) => ({ from: v3(q.a), to: v3(q.b), street: q.kind === 'street' })),
    materials: Object.entries(mats).sort((a, b) => b[1].m2 - a[1].m2).map(([m, q]) => { const d = EXT_MATS[m as keyof typeof EXT_MATS]; return { material: m, m2: f(q.m2, 1), textures: d.set ?? d.png ?? null, tileMeters: d.tile, tint: d.tint ? v3(d.tint, 3) : d.color ? v3(d.color, 3) : null, vertexColorMean: v3(q.c.map((c) => c / Math.max(q.m2, 1e-6)), 3), roughness: d.roughness ?? null, ...(d.kind && SHADER.has(d.kind) ? { madeInShader: d.kind } : {}) }; }),
    marquees: plans.filter((p) => p.marquee).map((p) => ({ name: p.name, from: v3(p.marquee!.a), to: v3(p.marquee!.b), out: f(p.marquee!.out) })), doors: plans.flatMap((p) => p.doors.map((d) => ({ at: v3(d.at), width: f(d.width) }))), ticketBooths: plans.filter((p) => p.booth).map((p) => v3(p.booth!)),
    words: join(words).map((q) => ({ text: q.text, made: q.how, face: q.face, ...(q.upright ? { upright: true } : {}), at: v3([q.x, q.y, q.z]), facing: v3(q.n), letterHeight: f(q.h), width: f(q.w), rgb: v3(q.rgb, 3) })),
    lights: lights.map((q) => ({ at: v3([q.x, q.y, q.z]), halfWidth: v3(q.u, 3), halfHeight: v3(q.v, 3), facing: v3(q.n), rgb: v3(q.rgb, 3), ...(q.flood ? { litByLamps: true } : {}) })) };
}
/** each place: its file, what it is, its rows of fronts in walking order */
const PLACES: { file: string; place: string; rows: [side: string, ids: string[][]][] }[] = [
  { file: 'w42nd_seventh_eighth', place: 'W 42nd Street, Seventh to Eighth Avenue, summer 1974', rows: [['north', NORTH], ['south', SOUTH]] },
  { file: 'eighth_40th_42nd', place: 'Eighth Avenue, W 40th to W 42nd Street, with the bus terminal, summer 1974', rows: [['west', [['bus_terminal'], ['eighth_south'], ['royal_board'], ['eighth_north']]], ['east', [['eighth620'], ['eighth630'], ['eighth636'], ['savings_bank'], ['corner660']]]] },
];
for (const P of PLACES) {
  const list = P.rows.flatMap(([side, ids]) => ids.map((q, i) => sheet(q, side, i + 1)));
  fs.writeFileSync(`docs/unreal/${P.file}.json`, JSON.stringify({ place: P.place, axes: 'meters; x east, y up, z south; the game world', colors: 'linear; words and lights of make tube or bulbs, and opal boxes, may exceed 1 (they shine)', lightScale: 'a lit shop window is 1', fronts: list }, null, 1).replace(/\[\s+(-?[\d.]+(?:,\s+-?[\d.]+)*)\s+\]/g, (_m, q: string) => `[${q.replace(/\s+/g, ' ')}]`) + '\n');
  console.log(P.place); for (const q of list) console.log(' ', q.side, q.order, q.id, `h ${q.height} sidewalk ${q.sidewalkY}`, q.words.length, 'words', q.lights.length, 'lights', q.marquees.length, 'marquees'); console.log('  words', list.reduce((n, q) => n + q.words.length, 0));
}
