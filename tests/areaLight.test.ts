import test from 'node:test'; import assert from 'node:assert/strict';
import { RECT_CELL, RECT_SLOTS, buildRectGrid, gridLux, luminance, rectLux, type Rect, type V3 } from '../src/render/own/areaLight';
import { fromRgb9e5, packShopGrid, readShopFile, rgb9e5 } from '../src/render/own/shopFile';
const near = (a: number, b: number, share: number, what = '') => assert.ok(Math.abs(a - b) <= share * Math.max(Math.abs(b), 1e-3), `${what} ${a} against ${b}`);
/** the same by counting small pieces: L cos cos dA / d2 */
function counted(r: Rect, p: V3, n: V3, N = 400) { let e = 0; const area = 4 * Math.hypot(...r.u) * Math.hypot(...r.v) / (N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = (2 * (i + 0.5)) / N - 1, b = (2 * (j + 0.5)) / N - 1, d = [0, 1, 2].map((k) => r.p[k] + a * r.u[k] + b * r.v[k] - p[k]), l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, l = Math.sqrt(l2), c1 = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / l, c2 = -(d[0] * r.n[0] + d[1] * r.n[1] + d[2] * r.n[2]) / l; if (c1 > 0 && c2 > 0) e += (c1 * c2 * area) / l2; } return e; }
const shop: Rect = { p: [0, 1.6, 0], u: [1.5, 0, 0], v: [0, 1.1, 0], n: [0, 0, 1], rgb: [65, 65, 65] };

test('the formula agrees with counting, on the ground, on a wall across, on a face, also where the horizon cuts the window', () => {
  const h = Math.SQRT1_2; for (const [p, n] of [[[0, 0, 1], [0, 1, 0]], [[2, 0, 0.6], [0, 1, 0]], [[-4, 0, 5], [0, 1, 0]], [[1, 1.6, 6], [0, 0, -1]], [[0.5, 1.7, 1.2], [h, 0, -h]], [[0, 1.2, 1], [0, 1, 0]], [[0, 1.2, 1], [0, -1, 0]]] as [V3, V3][]) near(rectLux(shop, p, n), counted(shop, p, n), 0.01, JSON.stringify([p, n]));
});
test('a window gives nothing behind itself, and nothing to a surface turned away', () => { assert.equal(rectLux(shop, [0, 0, -1], [0, 1, 0]), 0); assert.equal(rectLux(shop, [0, 1.6, 3], [0, 0, 1]), 0); });
test('close before a very large glowing wall it is pi x luminance', () => { near(rectLux({ ...shop, u: [500, 0, 0], v: [0, 500, 0] }, [0, 0, 0.1], [0, 0, -1]), Math.PI, 0.001); });
const row = Array.from({ length: 24 }, (_, k): Rect => ({ ...shop, p: [k * 3.5, 1.6, 0], rgb: [10 + ((k * 37) % 60), 30, 0] })), UP: V3 = [0, 1, 0];
const all = (p: V3, n: V3) => row.reduce((s, r) => s + rectLux(r, p, n) * luminance(r.rgb), 0);
test('a cell keeps the strongest, and what found no place is not lost: on the ground at most a tenth off', () => {
  const g = buildRectGrid(row), used = new Set(g.cells); assert.ok(used.size > 20);
  for (let x = 5; x < 75; x += 1.7) for (const z of [1, 3, 6, 9, 13]) near(luminance(gridLux(g, row, [x, 0.02, z], UP)), all([x, 0.02, z], UP), 0.1, `${x} ${z}`);
});
test('no seam between cells: under 2% along the axes; on a diagonal face the six directions are only close, under 10%', () => {
  const g = buildRectGrid(row); for (let k = 1; k < 18; k++) for (const n of [UP, [0, 0, -1], [1, 0, 0], [0.6, 0, -0.8]] as V3[]) for (const z of [2, 6, 11]) { const x = g.ox + (10 + k) * RECT_CELL, y = n === UP ? 0.02 : 1.6, a = luminance(gridLux(g, row, [x - 1e-4, y, z], n)), b = luminance(gridLux(g, row, [x + 1e-4, y, z], n)); assert.ok(Math.abs(a - b) < (n[0] && n[2] ? 0.1 : 0.02) * Math.max(a, b) + 0.1, `${x} ${z} ${n}: ${a} ${b}`); }
});
test('a window behind a house is not in the list', () => { const g = buildRectGrid([shop], { sees: (_, to) => to[2] < 10 }), at = (z: number) => luminance(gridLux(g, [shop], [1, 0.02, z], UP)); assert.ok(at(5) > 0); assert.equal(at(20), 0); });
test('the file gives back what went in', () => { const g = buildRectGrid(row), f = readShopFile(packShopGrid(g, row)); assert.equal(f.nx * f.nz * 7, f.cells.length); const c = [...Array(g.nx * g.nz).keys()].find((k) => f.cells[k * 7 + 6] > 3)!, b = f.cells[c * 7 + 6]; assert.deepEqual([...f.cells.slice(c * 7, c * 7 + 6)], [...g.cells.slice(c * 6, c * 6 + 6)]); for (let k = 0; k < 4; k++) for (let d = 0; d < 6; d++) { const o = c * 72 + k * 18 + d * 3, got = fromRgb9e5(f.rest[b * 24 + d * 4 + k]), m = Math.max(g.rest[o], g.rest[o + 1], g.rest[o + 2]); for (let e = 0; e < 3; e++) assert.ok(Math.abs(got[e] - g.rest[o + e]) <= m / 500 + 1e-6); } near(f.table[16], 3.5, 1e-6); });
test('three colors in one number', () => { for (const c of [[0, 0, 0], [1, 0.5, 0.25], [511.6, 3, 0], [0.013, 0.02, 0.001], [1023, 1023, 1023], [60000, 1, 1]] as V3[]) { const g = fromRgb9e5(rgb9e5(...c)), m = Math.max(...c); c.forEach((v, k) => assert.ok(Math.abs(g[k] - v) <= m / 500, `${c} ${g}`)); } });
