import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readChunk } from '../src/shared/chunkFormat';
import fs from 'node:fs';
import { gaps } from '../tools/exteriors/closed';
import { buildHeroBuilding } from '../src/world/exteriors/facade';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';
import { DEUCE } from '../src/world/exteriors/midtown42/deuce';
import { AREA_BUILDINGS } from '../src/world/exteriors/midtown42';
import { EXT_MATS } from '../src/world/exteriors/materials';
import type { Arrays, MatKey } from '../src/world/exteriors/kit';

test('the movie houses are closed: a ray from the street always meets something solid', () => {
  for (const id of Object.keys(DEUCE)) for (const lod of [0, 1] as const) for (const g of gaps(id, lod, [[0, 0], [2.5, 0], [-1, 1.5]]))
    assert.ok(g.m2 < 0.01, `${id} LOD${lod} face ${g.face}: ${g.m2.toFixed(3)} m2 open along ${g.dir} near ${g.at.join(' ')}`);
});
test('no one-sided triangle is wound against its normal (it would be invisible from the street)', () => {
  for (const id of Object.keys(AREA_BUILDINGS).filter((q) => DEUCE[q] || q.startsWith('signs') || q === 'grand_central' || q === 'public_library' || q === 'grace' || q === 'glass_bank' || q === 'telephone' || q === 'broadway1500' || q === 'nerves' || q === 'zephyrtone' || q.endsWith('_signs') || q === 'pan_amity' || q === 'commodore_signs' || q === 'bus_terminal' || q.startsWith('eighth_') || q === 'royal_board' || q === 'blue_tower' || q === 'corner200' || q === 'dark206' || q === 'hotel592' || q.startsWith('eighth6') || q.startsWith('playhouse') || q === 'folies210' || q === 'astor1537' || q === 'victoria1547' || q.startsWith('biltmore') || q.startsWith('broadway1472') || q.startsWith('vanderbilt_ave') || q.startsWith('liggett') || q.startsWith('madison331') || q === 'east43_48' || q.startsWith('chemical'))) for (const lod of [0, 1, 2] as const) {
    const A = buildHeroBuilding(HERO_BUILDINGS[id], 0, { lod, night: true, seed: 7 }).kit.finish();
    for (const [m, a] of Object.entries(A) as [MatKey, Arrays][]) { if (EXT_MATS[m].doubleSide || m === 'pavespill') continue; const P = a.position, N = a.normal, I = a.index;
      for (let i = 0; i < I.length; i += 3) { const [x, y, z] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((j) => P[y + j] - P[x + j]), v = [0, 1, 2].map((j) => P[z + j] - P[x + j]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c);
        if (l > (m === 'globe' ? 0.01 : 2e-5)) assert.ok([0, 1, 2].reduce((q, j) => q + c[j] * (N[x + j] + N[y + j] + N[z + j]), 0) / (3 * l) > (m === 'globe' ? -0.75 /* goods in a shop window keep normals that look out through the glass (stage.ts); a letter hung backwards would give -1 */ : -0.05), /* the mean of its corners' normals: on a carved, smooth-shaded figure one corner alone may lean away */ `${id} LOD${lod} ${m} near ${[0, 1, 2].map((j) => P[x + j].toFixed(1)).join(', ')}`); } }
  }
});
test('the deep fronts are closed at their own depth; the terminal is open only at its three doorways', () => {
  for (const [id, back, open] of [['public_library', 4, 0], ['grace', 13, 0], ['grand_central', 2.2, 32.5], ['blue_tower', 33, 0]] as [string, number, number][]) for (const lod of [0, 1] as const) for (const g of gaps(id, lod, id === 'grace' || id === 'blue_tower' ? [[0, 0]] : [[0, 0], [2.5, 0], [-1, 1.5]], undefined, back))
    assert.ok(id === 'grand_central' && g.face === 0 ? g.m2 <= open : id === 'blue_tower' ? g.face % 2 === 1 /* its stepped sides: the sky over the steps */ || Math.min(...g.at.map((q) => +/y([-\d.]+)/.exec(q)![1])) > 143 /* the sky between its two ribbed crowns */ : g.m2 < 0.01, `${id} LOD${lod} face ${g.face}: ${g.m2.toFixed(2)} m2 open along ${g.dir} near ${g.at.join(' ')}`); // (Grace's front stands up to 11 m behind its foot, so a slanting ray may fairly pass its end: straight ones only, and none that dips under the pavement. 3 doorways of 3.0 x 3.6 m: interiors' bronze doors stand in them)
});
test('the bus terminal is open only over its low wings and between its parking decks', () => {
  for (const lod of [0, 1] as const) for (const g of gaps('bus_terminal', lod, [[0, 0]], undefined, 45)) {
    const low = Math.min(...g.at.map((q) => +/y([-\d.]+)/.exec(q)![1])), most = g.face % 2 ? 255 : 80; // (faces 1 and 3 run on over the wings, 9 m deep and 10 m high)
    assert.ok(g.m2 < most && low > 9.9, `LOD${lod} face ${g.face}: ${g.m2.toFixed(1)} m2 open, lowest at ${low} m`);
  }
});
test('the houses on Eighth Avenue, and the corner of Seventh between its sign boards, are open only over their own roofs', () => {
  // [front, face, square meters of air under the row's highest roof, the lowest roof]
  for (const [id, face, air, roof] of [['eighth_south', 0, 21.5, 11], ['eighth_south', 1, 0.01, 12.6], ['eighth_north', 0, 72, 5.6], ['eighth_north', 1, 156, 8.2], ['corner200', 0, 45, 9.4], ['corner200', 1, 45, 9.4]] as [string, number, number, number][]) for (const lod of [0, 1] as const) for (const g of gaps(id, lod, [[0, 0]]).filter((q) => q.face === face)) {
    const low = Math.min(...g.at.map((q) => +/y([-\d.]+)/.exec(q)![1])); assert.ok(g.m2 <= air && (g.m2 < 0.01 || low > roof - 0.1), `${id} LOD${lod} face ${face}: ${g.m2.toFixed(1)} m2 open, lowest at ${low} m`);
  }
});
test('no stand-in marquee of the map lies over 42nd Street\'s own signs', () => {
  const left: string[] = []; for (const f of fs.readdirSync('public/data/chunks')) { if (!/^-?\d+_-?\d+\.bin$/.test(f)) continue; const c = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${f}`)).buffer as ArrayBuffer); for (const d of c.doors) { const x = d.x + (c.i + 0.5) * 200, z = d.z + (c.j + 0.5) * 200; if (d.marquee && x < -620 && z < -1390 && z > -1632) left.push(`${d.buildingId} at ${x.toFixed(0)}, ${z.toFixed(0)}`); } }
  assert.deepEqual(left, []);
});
