import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scanStreet, paintStreet, azimuth, COLS, dayHaze, type StreetRay } from '../src/vehicles/gen/streetScan';

// a street along z: walls at x = +-10, 30 m tall on +x and 12 m on -x, open at both ends; flat ground
const ray: StreetRay = (ox, oy, oz, dx, dy, dz, max) => {
  let best = max, n = [0, 0, 0];
  for (const [x, h, nx] of [[10, 30, -1], [-10, 12, 1]]) { const t = (x - ox) / dx; if (t > 1e-4 && t < best && oy + dy * t < h && oy + dy * t > 0 && Math.abs(oz + dz * t) < 200) { best = t; n = [nx, 0, 0]; } }
  if (dy < 0 && -oy / dy < best) { best = -oy / dy; n = [0, 1, 0]; }
  return best < max ? { d: best, nx: n[0], ny: n[1], nz: n[2] } : null;
};
const run = <T>(g: Generator<void, T>) => { let steps = 0; for (;;) { const r = g.next(); if (r.done) return { v: r.value, steps }; steps++; } };
const colOf = (az: number) => Math.floor((((az / (Math.PI * 2) + 0.5) % 1) + 1) % 1 * COLS);

test('the street scan finds the skyline, the wall distances, the sunny side and which way the street runs', () => {
  const l = Math.hypot(1, 1), { v: s, steps } = run(scanStreet(ray, { x: 0, y: 1, z: 0 }, { x: -1 / l, y: 1 / l, z: 0 }));
  assert.ok(steps >= 40, 'made in slices');
  const e = colOf(0), w = colOf(Math.PI - 0.01);
  assert.ok(Math.abs(s.top[e] - Math.atan(29 / 10)) < 0.03, `tall side ${s.top[e]}`);
  assert.ok(Math.abs(s.top[w] - Math.atan(11 / 10)) < 0.03, `low side ${s.top[w]}`);
  assert.ok(Math.abs(s.dist[e * 10] - 10) < 0.1);
  assert.ok(Math.abs(Math.cos(s.along)) < 0.1, 'along z');
  assert.equal(s.sun[e * 3 + 1], 1, 'the wall facing the sun over the low roofs is lit'); assert.equal(s.sun[w * 3], 0, 'the wall backing onto it is not');
  assert.notEqual(s.id[e], s.id[w]);
});

test('the painted panorama: sky over walls over ground, sun side brighter, finite everywhere, lit windows at night', () => {
  const l = Math.SQRT2, s = run(scanStreet(ray, { x: 0, y: 1, z: 0 }, { x: -1 / l, y: 1 / l, z: 0 })).v, W = 512, H = 256;
  const day = run(paintStreet(s, 0, 1, W, H)), night = run(paintStreet(s, 1, 0, W, H)).v, f = day.v;
  assert.ok(day.steps >= 20);
  for (const a of [f, night]) for (let i = 0; i < a.length; i++) assert.ok(Number.isFinite(a[i]) && a[i] >= 0 && a[i] < 8);
  const mean = (a: Float32Array, az: number, lo: number, hi: number) => { let t = 0, n = 0; const x0 = Math.floor((az / (Math.PI * 2) + 0.5) * W); for (let x = x0 - 12; x <= x0 + 12; x++) for (let r = Math.floor((lo / 180 + 0.5) * H); r < (hi / 180 + 0.5) * H; r++) { const o = (r * W + ((x + W) % W)) * 4; t += a[o] + a[o + 1] + a[o + 2]; n++; } return t / n / 3; };
  const sky = mean(f, 0, 78, 84), tall = mean(f, 0, 35, 65), low = mean(f, Math.PI * 0.94, 20, 42), road = mean(f, 0, -80, -60);
  assert.ok(sky > 0.9 && tall < sky * 0.6 && low < tall && road < 0.05, `sky ${sky} tall ${tall} low ${low} road ${road}`);
  assert.ok(mean(night, 0, 2, 12) > 0.05, 'shops and windows lit at night');
  assert.ok(Math.abs(azimuth(0.5)) < 1e-9);
});

test('the mirrored day sky takes the scene\'s hue and keeps its brightness', () => {
  const lum = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const gold = dayHaze([0.84, 0.75, 0.67]), dim = dayHaze([0.11, 0.108, 0.107]);
  assert.ok(gold[0] > gold[2] * 1.2, 'gold before sunset');
  for (const c of [gold, dim, dayHaze(null)]) assert.ok(Math.abs(lum(c) - 0.855) < 0.02, `${lum(c)}`);
});

test('a lamp post by the car gives way to the wall behind it, a building does not', async () => {
  const { COLS, ELEV, dropPosts } = await import('../src/vehicles/gen/streetScan');
  const NE = ELEV.length, top = new Float32Array(COLS).fill(0.5), dist = new Float32Array(COLS * NE), norm = new Float32Array(COLS * NE);
  for (let c = 0; c < COLS; c++) for (let e = 0; e < 5; e++) dist[c * NE + e] = c >= 200 && c < 280 ? 12 : 30;
  for (let c = 100; c < 106; c++) for (let e = 0; e < 8; e++) dist[c * NE + e] = 5;
  for (let c = 100; c < 106; c++) top[c] = 1.1;
  dropPosts(top, dist, norm);
  for (let c = 98; c < 108; c++) { assert.equal(dist[c * NE], 30); assert.equal(dist[c * NE + 7], 0); assert.ok(top[c] < 0.8, `skyline ${top[c]}`); }
  assert.equal(dist[240 * NE], 12);
});
