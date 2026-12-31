import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { buildChunk } from '../src/world/meshBuilder';
import { applyHeroCuts, cutMesh } from '../src/world/heroCut';
import { heroCuts } from '../src/world/ExteriorHeroes';
import { HERO_BUILDINGS, HERO_GROUPS, SHELL_HEIGHT } from '../src/world/exteriors/buildings';
import { setTerrainData, heightAt } from '../src/shared/terrain';
import { heroBaseY } from '../src/world/heroBase';
import { splitMassing } from './massing';

// Exteriors hero-block hook (oversight 9.4): the chunk worker cuts each hero's procedural shell, props, plugs and
// detail out of the drawn chunk meshes, and hands the cut shell triangles back for physics.
setTerrainData(fs.readFileSync('public/data/terrain.bin').buffer as ArrayBuffer);
const world = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8'));
const S = world.chunkSize as number;
const chunkAt = (x: number, z: number) => {
  const i = Math.floor(x / S), j = Math.floor(z / S), key = `${i}_${j}`;
  const data = readChunk(fs.readFileSync(`public/data/chunks/${key}.bin`).buffer as ArrayBuffer);
  const ox = (i + 0.5) * S, oz = (j + 0.5) * S;
  return { data, ox, oz, mesh: () => buildChunk(splitMassing(data, S), S, (x2, z2) => heightAt(ox + x2, oz + z2), ox, { oz }) };
};
const tris = (m: { index: Uint32Array }) => m.index.length / 3;

test('cutMesh drops only triangles with every corner inside a rect', () => {
  const m = { position: new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1, 5, 0, 5]), normal: new Float32Array(12), color: new Float32Array(12), index: new Uint32Array([0, 1, 2, 1, 3, 2]) };
  const r = cutMesh(m, [[-0.5, 1.5, -0.5, 1.5]]);
  assert.deepEqual([...r.m.index], [1, 3, 2]);
  assert.deepEqual(r.removed, [0, 1, 2]);
});

// a group is one building, a tower and its penthouse (a part with base), or a row of houses (exteriors' ROWS), whose houses can lie in
// different chunks: each ground-level part is checked in the chunk that holds it
const chunkOf = (gameId: number, [x0, x1, z0, z1]: number[]) => {
  for (const x of [(x0 + x1) / 2, x0 - 5, x1 + 5, x0 - 30, x1 + 30]) for (const z of [(z0 + z1) / 2, z0 - 5, z1 + 5, z0 - 40, z1 + 40]) { try { const c = chunkAt(x, z); if (c.data.buildings.some((b) => b.id === gameId)) return c; } catch { /* no such chunk */ } }
  return null;
};
/** new buildings on lots the map has empty (docs/exteriors/north_massing.json, "new"): no record and no shell to cut */
const NEW = new Set((JSON.parse(fs.existsSync('docs/exteriors/north_massing.json') ? fs.readFileSync('docs/exteriors/north_massing.json', 'utf8') : '{"buildings":[]}') as { buildings: { building: number; new?: boolean }[] }).buildings.filter((b) => b.new).map((b) => b.building));
const inRing = (r: ArrayLike<number>, x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
/** masses whose shell goes as a whole: held to the full count */
const WHOLE = new Set(['metnorth', 'metsouth', 'mad41']);
/** fronts on a slope, seated level with the street their doors are on instead of on the outline's mean: checked against that sidewalk, in the
 *  middle of the face named here (the street slopes along it) */
const SEATED: Record<string, [[number, number], [number, number]]> = {
  fifth501: [[-8.05,-1511.7], [-8.05,-1533.7]], madison161: [[147.35,-783.95], [147.35,-798.8]], // level with the avenue in front
  madison285: [[143.6,-1395.9], [143.6,-1441.3]], madison340: [[119.8,-1704.7], [119.8,-1644]], madison299: [[144.4,-1474.2], [144.4,-1481.8]], fifth529: [[-7.83,-1704.8], [-7.83,-1677.34]], madison295: [[144.08,-1454.86], [144.08,-1441.19]], park100: [[267.09,-1395.11], [267.09,-1454.74]], e41_18: [[83.11,-1454.33], [67.81,-1454.33]], e40_15: [[76.26,-1394.85], [92.62,-1394.85]], park90: [[267.18,-1358.94], [267.18,-1376.28]], // midtown between Fifth and Park: level with the avenue or street their doors are on
  lex355: [[456.44, -1418.84], [456.44, -1394.65]], lex425n: [[455.01, -1691.86], [455.01, -1673.03]], lex425s: [[458.09, -1657.79], [458.09, -1645.9]], lex437: [[454.51, -1754.76], [454.51, -1724.63]], // and on Lexington
  post450: [[431.1, -1717.75], [431.1, -1784.8]], // its doors stand on Lexington; E 45th climbs three meters behind them
  lordling: [[-36, -1240], [-36, -1285]], telephone: [[-352.4, -1480], [-352.4, -1525]], astor1515: [[-624.3, -1725], [-624.3, -1780]], telephone_wing: [[-439, -1533.7], [-423, -1533.7]], row947: [[-36.5, -1084.9], [-36.5, -1106.6]],
};
const boxOf = (r: [number, number][]) => [Math.min(...r.map((p) => p[0])), Math.max(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[1]))];
for (const [id, parts] of Object.entries(HERO_GROUPS)) for (const part of parts.filter((q, k) => !k || !HERO_BUILDINGS[q].base)) test(`hero ${part === id ? id : `${id}/${part}`}: its shell is cut from the drawn chunk and kept for physics; its base sits on the shell's ground`, () => {
  const spec = HERO_BUILDINGS[part], cut = heroCuts().find((c) => c.id === id)!;
  if (NEW.has(spec.gameId)) { // its lot must really be empty, or the old house would stand inside the new one
    const x = (spec.bbox[0] + spec.bbox[1]) / 2, z = (spec.bbox[2] + spec.bbox[3]) / 2, c = chunkAt(x, z);
    assert.ok(!c.data.buildings.some((b) => b.id === spec.gameId || inRing(b.rings[0], x - c.ox, z - c.oz)), `${part}: its lot is empty in the map`); return;
  }
  if (!spec.faces.length && parts[0] !== part) return; // a sign hung on another building's front: nothing of its own to cut
  const at = (spec.seat && chunkOf(spec.gameId, boxOf(spec.seat))) || chunkOf(spec.gameId, spec.bbox); // (one face of a block-wide store: its record lies with the whole outline)
  assert.ok(at, `game id ${spec.gameId} is in a chunk by its box`);
  const { data, ox, oz, mesh } = at;
  const rec = data.buildings.find((b) => b.id === spec.gameId);
  assert.ok(rec, `game id ${spec.gameId} is in chunk ${data.i}_${data.j}`);
  const plain = mesh(), m = mesh();
  const r = applyHeroCuts(m, [cut], ox, oz);
  assert.deepEqual(r.heroes, [id]);
  // (a side of a building whose main group cuts the whole shell by its outline finds little left to cut)
  const outlined = Object.entries(HERO_GROUPS).some(([o, ps]) => o !== id && ps.some((q) => HERO_BUILDINGS[q].cut && HERO_BUILDINGS[q].gameId === spec.gameId));
  assert.ok(outlined || r.shell && tris(r.shell) >= (spec.mass && !WHOLE.has(part) ? 2 /* (its steps and set-back towers are not walls of the shell; heroShellLeft.test.ts looks for what is left) */ : spec.collapse === 'faces' ? 2 * spec.faces.length : spec.build && spec.cut ? 8 /* (a plain box has fewer than 20; garmentCut.test.ts holds these to their whole shell) */ : 20), `${id}: cut shell ${r.shell ? tris(r.shell) : 0} tris`); // 'faces': the street walls only, one quad each at least
  assert.equal(tris(plain.buildings) - tris(m.buildings), tris(r.shell!), 'every cut building triangle goes to physics');
  if (!cut.distant) assert.equal(tris(m.buildingsLod1), tris(plain.buildingsLod1), 'the lod1 shell (the far LOD) is untouched'); // (a landmark brings its own: tests/landmarkFar.test.ts)
  // nothing of the cut shell is left inside the rects (all three corners inside)
  const again = applyHeroCuts(m, [cut], ox, oz);
  assert.equal(again.shell, null, `${id}: a second cut finds nothing left`);
  // base: the worker's mean ground over the hero footprint + kerb, against the shell's own mean ground under its ring
  // (meshBuilder: roof = mean ground + height) and exteriors' board rule (shell top - LiDAR height + 0.15)
  const ring = rec!.rings[0]; let g = 0; for (let k = 0; k < ring.length; k += 2) g += heightAt(ox + ring[k], oz + ring[k + 1]); g /= ring.length / 2;
  const oy = heroBaseY(spec); // the rule the worker builds by
  const board = g + rec!.height - SHELL_HEIGHT[part] + 0.15;
  const tol = spec.mass ? 0.6 : !spec.roof && spec.collapse === 'faces' ? 0.6 : 0.15; // a row front stands on the pavement along its own face; a deep lot on a slope has another mean; a landmark's block-wide outline likewise
  const own = SEATED[part] ?? SEATED[id];
  if (own) { const y = heightAt((own[0][0] + own[1][0]) / 2, (own[0][1] + own[1][1]) / 2) + 0.15; assert.ok(Math.abs(oy - y) < 0.15, `${id}: base ${oy.toFixed(2)} vs the sidewalk at its doors ${y.toFixed(2)}`); }
  else assert.ok(Math.abs(oy - (g + 0.15)) < tol, `${id}: base ${oy.toFixed(2)} vs shell ground ${(g + 0.15).toFixed(2)}`);
  console.log(`# ${id}: cut ${r.shell ? tris(r.shell) : 0} shell tris; base ${oy.toFixed(2)} m, shell ground + kerb ${(g + 0.15).toFixed(2)}, board rule ${board.toFixed(2)} (rec height ${rec!.height.toFixed(1)}, LiDAR ${SHELL_HEIGHT[part]})`);
});
