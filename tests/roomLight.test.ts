import test from 'node:test'; import assert from 'node:assert/strict';
import { packCharts, rimmed } from '../src/interiors/roomLight';
/** a cell with n flat faces of mixed sizes, as the kit records them */
const cell = (n: number) => { const charts: number[] = [], pos: number[] = []; for (let i = 0; i < n; i++) { const w = 0.3 + (i * 37 % 23) / 6, h = i % 5 ? 0.2 + (i * 13 % 17) / 7 : 0.02; charts.push(0, 0, i, w, 0, 0, 0, h, 0, 0, 0, 1, i * 4, 1, 1); for (let v = 0; v < 12; v++) pos.push(0); } return { opaque: { position: new Float32Array(pos), charts } } as never; };
test('new layout: no block of 4 x 4 texels holds two charts, and thin moldings are in', () => { const a = packCharts([cell(300)], 0.05, true)!; assert.ok(a.charts.length > 290); const own = new Map<string, number>();
  a.charts.forEach((q, i) => { assert.equal((q.x - 1) % 4, 0); assert.equal((q.y - 1) % 4, 0); for (let y = q.y - 1; y < q.y - 1 + rimmed(q.th, true); y += 4) for (let x = q.x - 1; x < q.x - 1 + rimmed(q.tw, true); x += 4) { const k = `${x},${y}`; assert.ok(!own.has(k), `charts ${own.get(k)} and ${i} share ${k}`); own.set(k, i); assert.ok(x + 4 <= a.W && y + 4 <= a.H); } }); });
test('files made before keep their layout: one texel of rim, thin moldings left out', () => { const a = packCharts([cell(300)], 0.05)!; assert.equal(a.charts.length, 240); assert.equal(rimmed(9, false), 11); });
