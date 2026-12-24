/**
 * What the game really draws for each front of one exteriors area: stories, bays, walls, cornice, fire escape, read from the building code itself.
 *   npx tsx tools/research/game_fronts.ts garment > fronts.json                              the facts, for tools
 *   npx tsx tools/research/game_fronts.ts garment docs/research/buildings/761.json          those facts beside each record of a block, to read
 * Run it on the branch whose fronts are to be judged (area = folder in src/world/exteriors: garment, herald, midtown42, tenderloin).
 * The first floor is the shop floor and counts as a story. Fronts the game draws from map data alone are not in here: "not built".
 * It compares nothing by itself: a person reads both lines. It reads the plan, not the picture: nothing was measured in the running game.
 * Landmarks with drawing code of their own (Macy's, the Garden) say so: their bays and stories can't be read out here, look at a picture.
 */
import { readFileSync } from 'node:fs';
const [area, recordFile] = process.argv.slice(2);
if (!area) { console.error('usage: game_fronts.ts <area> [record.json]'); process.exit(1); }
const mod: any = await import(`../../src/world/exteriors/${area}/index.ts`);
const list: any = mod.AREA_BUILDINGS ?? Object.assign({}, ...Object.values(mod).filter((v: any) => v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some((b: any) => b?.gameId && b?.floors)));
const len = (q: any) => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
const fronts = Object.values(list).filter((s: any) => s?.gameId && s.floors?.length && s.faces).map((s: any) => ({
  id: s.gameId, key: s.id, addr: s.address, lift: s.lift, roofH: s.roofH, crown: s.crown, cornice: s.cornice?.h, tint: s.tint,
  floors: s.floors.map((f: any) => [f.kind, +f.h.toFixed(2), f.mat]),
  faces: s.faces.map((q: any) => { const L = len(q), m = q.margin ?? 0.8; return { a: q.a, b: q.b, L: +L.toFixed(1), bays: Math.max(1, Math.round((L - 2 * m) / (q.bay ?? 3.7))), fe: !!q.fireEscape, kind: q.kind }; }),
}));
if (!recordFile) console.log(JSON.stringify(fronts));
else for (const r of JSON.parse(readFileSync(recordFile, 'utf8'))) {
  const ids = (String(Array.isArray(r.gameId) ? r.gameId.join(' ') : r.gameId ?? '').match(/\d+/g) ?? []).map(Number);
  const mine = fronts.filter((f: any) => ids.includes(f.id) && f.faces.length && f.floors.reduce((n: number, q: any) => n + q[1], 0) > 0.11);
  console.log(`\n${r.address}  [${ids.join(', ') || 'no game id'}]  verdict: ${r.verdict}${r.grade ? `, grade ${r.grade}` : ''}, confidence ${r.confidence}`);
  console.log(`  real: ${r.storeys ?? '?'} stories; ${typeof r.front === 'string' ? r.front : Object.entries(r.front ?? {}).map(([k, v]) => `${k}: ${v}`).join(' ')}`.slice(0, 420));
  if (!mine.length) console.log('  game: not built here, or drawn from map data alone');
  for (const f of mine as any[]) if (f.floors.length === 1 && f.floors[0][0] !== 'shop') console.log(`  game: ${f.key}: own drawing code, look at a picture`); else console.log(`  game: ${f.key}: ${f.floors.filter((q: any) => q[1] > 0.5).length} stories, ${f.floors[1]?.[2] ?? f.floors[0][2]}, ${f.crown ?? 'own'} top; ` + f.faces.map((q: any) => `${q.L} m ${q.bays} bays${q.fe ? ' + fire escape' : ''}`).join('; '));
}
