import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { BuildingSpec } from '../src/world/exteriors/facade';
import { GARMENT_FRONTS } from '../src/world/exteriors/garment/fronts';
import { GARMENT_SETBACKS } from '../src/world/exteriors/garment/setbacks';
import { GARMENT_ROWS } from '../src/world/exteriors/garment/rows';
import { AREA_BUILDINGS } from '../src/world/exteriors/garment';

// The exteriors areas are built on separate branches: one wall, one area. Two fronts on one wall stand in each other (four did at W 40th, December 24).
const NAMES = ['herald', 'tenderloin', 'midtown42', 'garment', 'fifth'], ROOT = new URL('../src/world/exteriors/', import.meta.url);
const here = NAMES.filter((n) => fs.existsSync(new URL(`${n}/index.ts`, ROOT)));
interface Wall { a: number[]; b: number[]; y0: number; y1: number }
const walls = (s: BuildingSpec): Wall[] => { const y0 = (s.base ?? 0) + (s.lift ?? 0), y1 = y0 + s.floors.reduce((n, f) => n + f.h, 0); return s.faces.filter((f) => f.kind === 'street' && (f.minLod ?? 0) < 2).map((f) => ({ a: f.a, b: f.b, y0, y1 })); };
/** the same stretch of wall twice: over half a metre long and a metre high, within half a metre of each other and facing the same way */
const same = (p: Wall, q: Wall): boolean => {
  const L = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), t = [(p.b[0] - p.a[0]) / L, (p.b[1] - p.a[1]) / L], at = (v: number[]) => [(v[0] - p.a[0]) * t[0] + (v[1] - p.a[1]) * t[1], (v[1] - p.a[1]) * t[0] - (v[0] - p.a[0]) * t[1]], [u, v] = [at(q.a), at(q.b)];
  return v[0] - u[0] > 0 && Math.abs(u[1]) < 0.5 && Math.abs(v[1]) < 0.5 && Math.min(L, v[0]) - Math.max(0, u[0]) > 0.5 && Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0) > 1;
};
/** houses with a wall two areas both build (two areas may share a house on a corner, a side each: 276 Fifth) */
export const ownersOf = (areas: [string, Record<string, BuildingSpec>][]): string[] => {
  const by = new Map<number, [string, Wall][]>(), out = new Set<string>();
  for (const [name, specs] of areas) for (const s of Object.values(specs)) if (s.gameId !== undefined) { const l = by.get(s.gameId) ?? []; by.set(s.gameId, l); for (const w of walls(s)) l.push([name, w]); }
  for (const [id, l] of by) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (l[i][0] !== l[j][0] && same(l[i][1], l[j][1])) out.add(`${id}: ${l[i][0]} and ${l[j][0]}`);
  return [...out];
};
test(`no wall of a house is built by two areas (${here.join(', ')})`, async () => {
  const areas = await Promise.all(here.map(async (n): Promise<[string, Record<string, BuildingSpec>]> => [n, (await import(new URL(`${n}/index.ts`, ROOT).href)).AREA_BUILDINGS]));
  assert.ok(areas.every(([, b]) => Object.keys(b).length > 0)); assert.deepEqual(ownersOf(areas), []);
});
test('the check sees a doubled wall, and leaves a side each alone', () => {
  const s = (a: number[], b: number[]) => ({ gameId: 64, floors: [{ kind: 'shop', h: 4 }], faces: [{ a, b, kind: 'street' }] }) as unknown as BuildingSpec;
  assert.deepEqual(ownersOf([['garment', { a: s([0, 0], [8, 0]) }], ['midtown42', { b: s([2, 0.1], [9, 0.1]) }]]), ['64: garment and midtown42']);
  assert.deepEqual(ownersOf([['garment', { a: s([0, 0], [8, 0]) }], ['midtown42', { b: s([8, 0], [8, -9]) }]]), []);
});
test('every house in the Garment District\'s rows is built, the four south of the middle of W 40th too', () => {
  const built = new Set(Object.values(AREA_BUILDINGS).map((s) => s.gameId)), lead = new Map(GARMENT_SETBACKS.flatMap((q) => (q.slices ?? []).map((id) => [id, q.id] as const)));
  const missing = [...new Set(Object.entries(GARMENT_ROWS).filter(([run]) => run.startsWith('g_')).flatMap(([, ids]) => ids))].filter((id) => !built.has(lead.get(id) ?? id) && GARMENT_FRONTS.some((f) => f.id === id && f.faces.length));
  assert.deepEqual(missing, []); for (const id of [64, 1344, 2631, 2653]) assert.ok(built.has(id), `${id} is built`);
});
