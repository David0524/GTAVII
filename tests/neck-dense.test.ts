/** The finer neck (build/neckDense.ts): no gap at the region's border or at a seam of doubled vertices, no triangle turned over, old numbers kept. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { denseNeck, easeNormals } from '../src/characters/build/neckDense';
import type { GeoArrays } from '../src/characters/build/MeshBuilder';

test('a neck halved twice stays closed, round and turned outward', () => {
  const R = 0.06, A = 12, H = 10, P: number[] = [], N: number[] = [], I: number[] = []; // a tube with a seam of doubled vertices
  for (let h = 0; h <= H; h++) for (let a = 0; a <= A; a++) { const t = (a / A) * Math.PI * 2; P.push(Math.sin(t) * R, h * 0.02, Math.cos(t) * R); N.push(Math.sin(t), 0, Math.cos(t)); }
  for (let h = 0; h < H; h++) for (let a = 0; a < A; a++) { const i = h * (A + 1) + a; I.push(i, i + 1, i + A + 2, i, i + A + 2, i + A + 1); }
  const n = P.length / 3, f = (s: number) => new Float32Array(n * s), w = f(4); for (let v = 0; v < n; v++) w[v * 4] = 1;
  const g: GeoArrays = { position: Float32Array.from(P), normal: Float32Array.from(N), uv: f(2), uv1: f(3), skinIndex: new Uint16Array(n * 4), skinWeight: w, cA: f(3), cB: f(3), m0: f(4), m1: f(4), slot: f(1), index: Uint32Array.from(I), vertexCount: n, triangleCount: I.length / 3 };
  const before = Float32Array.from(g.position); for (let k = 0; k < 2; k++) assert.ok(denseNeck(g, 0, (_x, y) => y > 0.05 && y < 0.15) > 0);
  assert.deepEqual(g.position.slice(0, n * 3), before); assert.equal(g.position.length, g.vertexCount * 3); assert.equal(g.skinIndex.length, g.vertexCount * 4);
  const key = (v: number) => [0, 1, 2].map((c) => Math.round(g.position[v * 3 + c] * 1e5)).join(), sides = new Map<string, number>(); let worst = 0;
  for (let t = 0; t < g.index.length; t += 3) {
    const v = [...g.index.slice(t, t + 3)], p = v.map((i) => [0, 1, 2].map((c) => g.position[i * 3 + c])), u = p[1].map((x, c) => x - p[0][c]), q = p[2].map((x, c) => x - p[0][c]), nr = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]];
    assert.ok(nr[0] * p[0][0] + nr[2] * p[0][2] > 0, 'turned over');
    for (let c = 0; c < 3; c++) { const k = [key(v[c]), key(v[(c + 1) % 3])].sort().join('|'); sides.set(k, (sides.get(k) ?? 0) + 1); }
  }
  for (const [k, c] of sides) if (c === 1) assert.ok(k.split('|').every((e) => ['0', '20000'].includes(e.split(',')[1])), `open side ${k}`);
  for (let v = n; v < g.vertexCount; v++) if (g.position[v * 3 + 1] > 0.07 && g.position[v * 3 + 1] < 0.13) worst = Math.max(worst, Math.abs(Math.hypot(g.position[v * 3], g.position[v * 3 + 2]) - R));
  g.normal[(5 * 13 + 3) * 3 + 1] = 2; easeNormals(g, 0, (_x, y) => y > 0.05 && y < 0.15, 10); assert.ok(Math.abs(g.normal[(5 * 13 + 3) * 3 + 1]) < 0.15, 'a stray normal eased'); assert.ok(Math.hypot(...g.normal.slice(600, 603)) > 0.99);
  assert.ok(worst < 0.0007, `off the round by ${worst * 1000} mm`);
});
